-- Sort-only changes should not make a project look newly edited.
drop trigger planner_projects_touch on public.planner_projects;
create trigger planner_projects_touch before update on public.planner_projects
for each row when (
  (to_jsonb(old) - 'sort_order') is distinct from (to_jsonb(new) - 'sort_order')
)
execute function public.planner_touch_updated_at();

create function public.planner_projects_reorder(p_expected uuid[], p_order uuid[])
returns void
language plpgsql security invoker set search_path = '' as $$
declare
  owner_id uuid := (select auth.uid());
  current_order uuid[];
  expected_ids uuid[];
  ordered_ids uuid[];
begin
  if owner_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_expected is null or p_order is null then
    raise exception 'planner_project_order_invalid' using errcode = '22023';
  end if;
  select array(select id from unnest(p_expected) as t(id) order by id),
         array(select id from unnest(p_order) as t(id) order by id)
  into expected_ids, ordered_ids;
  if expected_ids <> ordered_ids or array_position(expected_ids, null) is not null then
    raise exception 'planner_project_order_invalid' using errcode = '22023';
  end if;

  -- Lock in a stable order so two devices cannot save conflicting lists.
  select array(select p.id from (
    select id, sort_order, created_at
    from public.planner_projects
    where user_id = owner_id
    order by id for no key update
  ) p order by p.sort_order, p.created_at, p.id)
  into current_order;
  if current_order = p_order then return; end if;
  if current_order <> p_expected then
    raise exception 'project_order_changed' using errcode = 'P0001';
  end if;

  update public.planner_projects as p
  set sort_order = items.position::integer
  from unnest(p_order) with ordinality as items(id, position)
  where p.user_id = owner_id and p.id = items.id and p.sort_order <> items.position;
end;
$$;

revoke all on function public.planner_projects_reorder(uuid[], uuid[]) from public, anon, authenticated, service_role;
grant execute on function public.planner_projects_reorder(uuid[], uuid[]) to authenticated;
notify pgrst, 'reload schema';
