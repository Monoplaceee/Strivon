-- Web push reminders. Everything here is reachable only with the server key (service_role): the browser never talks to this table.
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (length(endpoint) <= 800),
  p256dh text not null check (length(p256dh) <= 200),
  auth text not null check (length(auth) <= 100),
  tz text not null default 'UTC',
  remind_min smallint not null default 1080 check (remind_min between 0 and 1439),   -- minutes after local midnight
  days smallint not null default 127 check (days between 0 and 127),                -- bit 0 = Sunday ... bit 6 = Saturday
  enabled boolean not null default true,
  last_sent date,
  fails smallint not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions(user_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;

create or replace function public.push_upsert(p_user uuid, p_endpoint text, p_p256dh text, p_auth text, p_tz text, p_min integer, p_days integer)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = p_tz) then return false; end if;
  if (select count(*) from public.push_subscriptions where user_id = p_user and endpoint <> p_endpoint) >= 5 then return false; end if;
  insert into public.push_subscriptions as s (user_id, endpoint, p256dh, auth, tz, remind_min, days)
    values (p_user, p_endpoint, p_p256dh, p_auth, p_tz, p_min, p_days)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth,
    tz = excluded.tz, remind_min = excluded.remind_min, days = excluded.days, enabled = true, fails = 0;
  return true;
end $$;

create or replace function public.push_remove(p_user uuid, p_endpoint text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_subscriptions where user_id = p_user and endpoint = p_endpoint $$;

create or replace function public.push_for_user(p_user uuid) returns table(id uuid, endpoint text, p256dh text, auth text)
language sql security definer set search_path = '' as $$
  select id, endpoint, p256dh, auth from public.push_subscriptions where user_id = p_user and enabled $$;

-- Hands out the reminders that are due right now and marks them as sent for today (so two overlapping runs never double-send).
-- A reminder is only sent within 3 hours after its time, never a stale one.
create or replace function public.push_claim_due() returns table(id uuid, endpoint text, p256dh text, auth text)
language plpgsql security definer set search_path = '' as $$
begin
  return query
  with due as (
    select s.id from public.push_subscriptions s
    where s.enabled and s.fails < 5
      and (s.last_sent is null or s.last_sent <> (now() at time zone s.tz)::date)
      and ((s.days >> extract(dow from (now() at time zone s.tz))::int) & 1) = 1
      and (extract(hour from (now() at time zone s.tz)) * 60 + extract(minute from (now() at time zone s.tz))) >= s.remind_min
      and (extract(hour from (now() at time zone s.tz)) * 60 + extract(minute from (now() at time zone s.tz))) < s.remind_min + 180
    for update skip locked
    limit 500
  )
  update public.push_subscriptions u set last_sent = (now() at time zone u.tz)::date
  from due where u.id = due.id
  returning u.id, u.endpoint, u.p256dh, u.auth;
end $$;

create or replace function public.push_result(p_id uuid, p_ok boolean, p_gone boolean) returns void
language sql security definer set search_path = '' as $$
  with g as (delete from public.push_subscriptions where id = p_id and p_gone returning 1)
  update public.push_subscriptions set fails = case when p_ok then 0 else fails + 1 end where id = p_id and not p_gone $$;

revoke all on function public.push_upsert(uuid, text, text, text, text, integer, integer), public.push_remove(uuid, text),
  public.push_for_user(uuid), public.push_claim_due(), public.push_result(uuid, boolean, boolean) from public, anon, authenticated;
grant execute on function public.push_upsert(uuid, text, text, text, text, integer, integer), public.push_remove(uuid, text),
  public.push_for_user(uuid), public.push_claim_due(), public.push_result(uuid, boolean, boolean) to service_role;
