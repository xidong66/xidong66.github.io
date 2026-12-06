-- Lunar month lengths derived from lunar-typescript 1.8.7 (MIT, 6tail).
-- Keep the year codes in sync with js/planner-lunar-data.mjs.
create schema if not exists planner_lunar_private;
revoke all on schema planner_lunar_private from public, anon, authenticated;

create table planner_lunar_private.months (
  lunar_year integer not null,
  lunar_month integer not null,
  leap boolean not null,
  starts_on date not null,
  days integer not null,
  primary key (lunar_year, lunar_month, leap)
);
revoke all on planner_lunar_private.months from public, anon, authenticated;
with year_codes(lunar_year, code) as (
  values
    (1900, '01001011a1101'),
    (1901, '010010101110'),
    (1902, '101001010111'),
    (1903, '01010a1001101'),
    (1904, '110100100110'),
    (1905, '110110010101'),
    (1906, '0110b01010101'),
    (1907, '010101101010'),
    (1908, '100110101101'),
    (1909, '01a0101011101'),
    (1910, '010010101110'),
    (1911, '101001a011011'),
    (1912, '101001001101'),
    (1913, '110100100101'),
    (1914, '11010b0100101'),
    (1915, '101101010100'),
    (1916, '110101101010'),
    (1917, '10a1011011010'),
    (1918, '100101011011'),
    (1919, '0100100b10111'),
    (1920, '010010010111'),
    (1921, '101001001011'),
    (1922, '10110a1001011'),
    (1923, '011010100101'),
    (1924, '011011010100'),
    (1925, '1010b10110101'),
    (1926, '001010110110'),
    (1927, '100101010111'),
    (1928, '01a0100101111'),
    (1929, '010010010111'),
    (1930, '011001a010110'),
    (1931, '110101001010'),
    (1932, '111010100101'),
    (1933, '01101b0101001'),
    (1934, '010110101101'),
    (1935, '001010110110'),
    (1936, '100b001101110'),
    (1937, '100100101110'),
    (1938, '1100100b01101'),
    (1939, '110010010101'),
    (1940, '110101001010'),
    (1941, '110110b001010'),
    (1942, '101101010101'),
    (1943, '010101101010'),
    (1944, '1010b01011011'),
    (1945, '001001011101'),
    (1946, '100100101101'),
    (1947, '11a0100101011'),
    (1948, '101010010101'),
    (1949, '1011010a10101'),
    (1950, '011011001010'),
    (1951, '101101010101'),
    (1952, '01010b0110101'),
    (1953, '010011011010'),
    (1954, '101001011011'),
    (1955, '010b001010111'),
    (1956, '010100101011'),
    (1957, '10101001a1010'),
    (1958, '111010010101'),
    (1959, '011010101010'),
    (1960, '101011a101010'),
    (1961, '101010110101'),
    (1962, '010010110110'),
    (1963, '1010a10101110'),
    (1964, '101001010111'),
    (1965, '010100100110'),
    (1966, '111a100100110'),
    (1967, '110110010101'),
    (1968, '0101101a10101'),
    (1969, '010101101010'),
    (1970, '100101101101'),
    (1971, '01001a1011101'),
    (1972, '010010101101'),
    (1973, '101001001101'),
    (1974, '1101a01001101'),
    (1975, '110100100101'),
    (1976, '11010101a0101'),
    (1977, '101101010100'),
    (1978, '101101101010'),
    (1979, '100101b011010'),
    (1980, '100101011011'),
    (1981, '010010011011'),
    (1982, '1010a10010111'),
    (1983, '101001001011'),
    (1984, '1011001001a11'),
    (1985, '011010100101'),
    (1986, '011011010100'),
    (1987, '101011a110100'),
    (1988, '101010110110'),
    (1989, '100101010111'),
    (1990, '01001a0101111'),
    (1991, '010010010111'),
    (1992, '011001001011'),
    (1993, '011a101001010'),
    (1994, '111010100101'),
    (1995, '01101011a0101'),
    (1996, '010110101100'),
    (1997, '101010110110'),
    (1998, '10010a1101101'),
    (1999, '100100101110'),
    (2000, '110010010110'),
    (2001, '1101a10010101'),
    (2002, '110101001010'),
    (2003, '110110100101'),
    (2004, '01a1101010101'),
    (2005, '010101101010'),
    (2006, '1010101a11011'),
    (2007, '001001011101'),
    (2008, '100100101101'),
    (2009, '11001a0101011'),
    (2010, '101010010101'),
    (2011, '101101001010'),
    (2012, '1011a10101010'),
    (2013, '101011010101'),
    (2014, '010101011a101'),
    (2015, '010010111010'),
    (2016, '101001011011'),
    (2017, '010100b010111'),
    (2018, '010100101011'),
    (2019, '101010010011'),
    (2020, '0111a10010101'),
    (2021, '011010101010'),
    (2022, '101011010101'),
    (2023, '01a0110110101'),
    (2024, '010010110110'),
    (2025, '101001a101110'),
    (2026, '101001001110'),
    (2027, '110100100110'),
    (2028, '11101a0100110'),
    (2029, '110101010011'),
    (2030, '010110101010'),
    (2031, '011a101101010'),
    (2032, '100101101101'),
    (2033, '01001010111a1'),
    (2034, '010010101101'),
    (2035, '101001001101'),
    (2036, '110100b001011'),
    (2037, '110100100101'),
    (2038, '110101010010'),
    (2039, '11011a1010100'),
    (2040, '101101011010'),
    (2041, '010101101101'),
    (2042, '01a0101011011'),
    (2043, '010010011011'),
    (2044, '1010010a10111'),
    (2045, '101001001011'),
    (2046, '101010100101'),
    (2047, '10110b0100101'),
    (2048, '011011010010'),
    (2049, '101011011010'),
    (2050, '010b010110110'),
    (2051, '100100110111'),
    (2052, '01001001a1111'),
    (2053, '010010010111'),
    (2054, '011001001011'),
    (2055, '011010b001010'),
    (2056, '111010100101'),
    (2057, '011010110010'),
    (2058, '1010b01101100'),
    (2059, '101010101110'),
    (2060, '100100101110'),
    (2061, '110a100101110'),
    (2062, '110010010110'),
    (2063, '1101010a10101'),
    (2064, '110101001010'),
    (2065, '110110100101'),
    (2066, '01011a1010101'),
    (2067, '010101101010'),
    (2068, '101001101101'),
    (2069, '0101a01011101'),
    (2070, '010100101101'),
    (2071, '10101001a1011'),
    (2072, '101010010101'),
    (2073, '101101001010'),
    (2074, '101101a101010'),
    (2075, '101011010101'),
    (2076, '010101011010'),
    (2077, '1010a10111010'),
    (2078, '101001011011'),
    (2079, '010100101011'),
    (2080, '101a100100111'),
    (2081, '011010010011'),
    (2082, '0111001a10011'),
    (2083, '011010101010'),
    (2084, '101011010101'),
    (2085, '01001b0110101'),
    (2086, '010010110110'),
    (2087, '101001010111'),
    (2088, '0101a01001110'),
    (2089, '110100010110'),
    (2090, '11101001a0110'),
    (2091, '110101010010'),
    (2092, '110110101010'),
    (2093, '011010b101010'),
    (2094, '010101101101'),
    (2095, '010010101110'),
    (2096, '1010a10011101'),
    (2097, '101000101101'),
    (2098, '110100010101'),
    (2099, '11a1100100101'),
    (2100, '110101010010'),
    (2101, '1101101a10010')
), month_codes as (
  select lunar_year, position,
         count(*) filter (where digit in ('0','1')) over (partition by lunar_year order by position) as lunar_month,
         digit in ('a','b') as leap,
         case when digit in ('1','b') then 30 else 29 end as days
  from year_codes cross join lateral unnest(string_to_array(code, null)) with ordinality as parts(digit, position)
)
insert into planner_lunar_private.months
select lunar_year, lunar_month, leap,
       date '1900-01-31' + coalesce(sum(days) over (order by lunar_year, position rows between unbounded preceding and 1 preceding), 0)::integer,
       days
from month_codes;

create function planner_lunar_private.solar_date(
  p_year integer, p_month integer, p_day integer, p_leap boolean, p_recurring boolean
) returns date language sql stable security invoker set search_path='' as $$
  select starts_on + least(p_day, days) - 1
  from planner_lunar_private.months
  where lunar_year=p_year and lunar_month=p_month and p_day >= 1
    and (leap=p_leap or (p_recurring and not leap))
    and (p_recurring or p_day <= days)
  order by (leap=p_leap) desc
  limit 1;
$$;
revoke all on function planner_lunar_private.solar_date(integer,integer,integer,boolean,boolean) from public,anon,authenticated;

alter table public.planner_anniversaries
  add column lunar_year smallint,
  add column lunar_month smallint,
  add column lunar_day smallint,
  add column lunar_leap boolean not null default false,
  add constraint planner_anniversaries_lunar_fields_check check (
    (lunar_month is null and lunar_day is null and lunar_year is null and not lunar_leap)
    or (
      lunar_month is not null and lunar_month between 1 and 12
      and lunar_day is not null and lunar_day between 1 and 30
      and ((yearly and lunar_year is null) or (not yearly and lunar_year is not null and lunar_year between 1900 and 2100))
    )
  );

create function planner_lunar_private.set_anniversary_date()
returns trigger language plpgsql security definer set search_path='' as $$
declare
  today date := (clock_timestamp() at time zone 'Asia/Singapore')::date;
  solar date;
begin
  if new.lunar_month is null then return new; end if;
  if new.yearly then
    select min(d) into solar
    from generate_series(extract(year from today)::integer-1, extract(year from today)::integer+1) as y
    cross join lateral (
      select planner_lunar_private.solar_date(y, new.lunar_month, new.lunar_day, new.lunar_leap, true) as d
    ) dates
    where d >= today;
  else
    solar := planner_lunar_private.solar_date(new.lunar_year, new.lunar_month, new.lunar_day, new.lunar_leap, false);
  end if;
  if solar is null or solar > date '2100-12-31' then
    raise exception 'planner_anniversary_lunar_date' using errcode='23514';
  end if;
  new.date := solar;
  return new;
end;
$$;
revoke all on function planner_lunar_private.set_anniversary_date() from public,anon,authenticated;
create trigger planner_anniversary_lunar_date
before insert or update of date, yearly, lunar_year, lunar_month, lunar_day, lunar_leap
on public.planner_anniversaries
for each row execute function planner_lunar_private.set_anniversary_date();

-- Retain the existing mail queue, deduplication and Singapore local time.
create or replace function public.planner_mail_claim(p_now timestamptz default clock_timestamp())
returns table(id uuid,anniversary_id uuid,event_date date,recipient text,title text)
language plpgsql security definer set search_path='' as $$
declare
  local_now timestamp := p_now at time zone 'Asia/Singapore';
  target date := local_now::date + 1;
  target_year integer := extract(year from target)::int;
begin
  if local_now::time < time '09:00' or local_now::time >= time '10:00'
     or not exists (select 1 from public.planner_mail_settings s where s.id and s.enabled) then return; end if;
  return query
    insert into public.planner_mail_deliveries as d(anniversary_id,user_id,event_date,recipient,title)
    select a.id,a.user_id,target,u.email,a.title
    from public.planner_anniversaries a join auth.users u on u.id=a.user_id
    where a.email_reminder and u.email is not null and u.email_confirmed_at is not null
      and case
        when a.mode='countdown' and not a.yearly then a.date=target
        when a.lunar_month is not null then (a.yearly or a.date<=target) and target in (
          planner_lunar_private.solar_date(target_year-1,a.lunar_month,a.lunar_day,a.lunar_leap,true),
          planner_lunar_private.solar_date(target_year,a.lunar_month,a.lunar_day,a.lunar_leap,true)
        )
        else a.date <= target and (case when extract(month from a.date)=2 and extract(day from a.date)=29
          then make_date(target_year,3,1)-1
          else make_date(target_year,extract(month from a.date)::int,extract(day from a.date)::int)
        end)=target
      end
      and not exists (select 1 from public.planner_mail_deliveries x where x.anniversary_id=a.id and x.event_date=target)
    order by a.id limit 5
    on conflict on constraint planner_mail_deliveries_anniversary_id_event_date_key do nothing
    returning d.id,d.anniversary_id,d.event_date,d.recipient,d.title;
end;
$$;
revoke all on function public.planner_mail_claim(timestamptz) from public,anon,authenticated;
grant execute on function public.planner_mail_claim(timestamptz) to service_role;
notify pgrst, 'reload schema';
