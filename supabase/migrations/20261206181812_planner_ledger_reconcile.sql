-- Add one net ledger entry after comparing the account snapshot.
-- Inserts already take a key-share lock through the account foreign key.
-- Take the same lock for updates that affect balances without changing that key.
create function planner_ledger_private.lock_entry_balance_accounts()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  perform a.id
  from public.planner_ledger_accounts a
  where a.user_id = new.user_id and a.id in (old.account_id, new.account_id)
  order by a.id for key share;
  return new;
end;
$$;
revoke all on function planner_ledger_private.lock_entry_balance_accounts()
  from public, anon, authenticated, service_role;

create trigger ledger_entry_balance_lock
before update of account_id, amount_cents, kind, voided on public.planner_ledger_entries
for each row when (
  (old.account_id, old.amount_cents, old.kind, old.voided)
  is distinct from (new.account_id, new.amount_cents, new.kind, new.voided)
)
execute function planner_ledger_private.lock_entry_balance_accounts();

create function public.planner_ledger_reconcile(
  p_account uuid, p_currency text, p_expected_cents numeric,
  p_target_cents bigint, p_entry uuid, p_date date, p_notes text default ''
)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  owner_id uuid := (select auth.uid());
  account_currency text;
  current_cents numeric;
  difference numeric;
begin
  if owner_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_account is null or p_entry is null or p_expected_cents is null
    or p_target_cents is null or p_target_cents not between -99999999999 and 99999999999
    or length(coalesce(p_notes, '')) > 5000 then
    raise exception 'ledger_reconcile_amount' using errcode = '23514';
  end if;

  -- Bring due fixed entries up to date before taking the account lock.
  perform public.planner_ledger_refresh();
  select a.currency into account_currency
  from public.planner_ledger_accounts a
  where a.id = p_account and a.user_id = owner_id
  for update;
  if not found or p_currency is distinct from account_currency then
    raise exception 'ledger_balance_changed' using errcode = 'P0001';
  end if;

  -- A retry after losing the response should return the original entry.
  difference := p_target_cents - p_expected_cents;
  if exists (
    select 1 from public.planner_ledger_entries e
    where e.id = p_entry and e.user_id = owner_id and e.account_id = p_account
      and e.currency = account_currency and e.entry_date = p_date
      and e.title = '余额校准' and e.rule_id is null and not e.voided
      and e.amount_cents = abs(difference) and e.notes = coalesce(p_notes, '')
      and e.kind = case when difference > 0 then 'income' else 'expense' end
  ) then
    return p_entry;
  end if;
  if p_date is distinct from (clock_timestamp() at time zone 'Asia/Singapore')::date then
    raise exception 'ledger_balance_changed' using errcode = 'P0001';
  end if;
  select b.balance_cents::numeric into current_cents
  from public.planner_ledger_balances b
  where b.id = p_account and b.user_id = owner_id;
  if current_cents is distinct from p_expected_cents then
    raise exception 'ledger_balance_changed' using errcode = 'P0001';
  end if;

  if difference = 0 then return null; end if;
  if abs(difference) > 99999999999 then
    raise exception 'ledger_reconcile_amount' using errcode = '23514';
  end if;
  insert into public.planner_ledger_entries
    (id, user_id, account_id, title, kind, currency, amount_cents, category, entry_date, notes)
  values (
    p_entry, owner_id, p_account, '余额校准',
    case when difference > 0 then 'income' else 'expense' end,
    account_currency, abs(difference)::bigint, 'other', p_date, coalesce(p_notes, '')
  );
  return p_entry;
end;
$$;
revoke all on function public.planner_ledger_reconcile(uuid, text, numeric, bigint, uuid, date, text)
  from public, anon, authenticated, service_role;
grant execute on function public.planner_ledger_reconcile(uuid, text, numeric, bigint, uuid, date, text)
  to authenticated;
notify pgrst, 'reload schema';
