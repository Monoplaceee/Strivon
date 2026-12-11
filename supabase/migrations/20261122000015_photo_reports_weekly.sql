-- Food photo scan reports (photos that are not food or are inappropriate) and the Sunday weekly-report notification.
-- The photo itself is NEVER stored. Only the verdict, a short neutral note and the time. Server key only.
create table if not exists public.photo_reports (
  id bigserial primary key,
  user_id uuid not null,
  verdict text not null check (verdict in ('not_food', 'inappropriate', 'blocked')),
  note text not null default '' check (length(note) <= 300),
  status text not null default 'open' check (status in ('open', 'dismissed', 'warned', 'banned')),
  action_note text check (action_note is null or length(action_note) <= 300),
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists photo_reports_status on public.photo_reports (status, created_at desc);
create index if not exists photo_reports_user on public.photo_reports (user_id, created_at desc);
alter table public.photo_reports enable row level security;
revoke all on public.photo_reports from anon, authenticated;
revoke all on sequence public.photo_reports_id_seq from anon, authenticated;

-- Writes one report and tells the owner (at most one notification per 30 minutes, so a flood cannot spam the phone).
create or replace function public.photo_report(p_user uuid, p_verdict text, p_note text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare rid bigint;
begin
  insert into public.photo_reports (user_id, verdict, note) values (p_user, p_verdict, left(coalesce(p_note, ''), 300)) returning id into rid;
  if not exists (select 1 from public.push_outbox where title = 'Photo flagged' and created_at > now() - interval '30 minutes') then
    insert into public.push_outbox (user_id, title, body, url)
      select a.user_id, 'Photo flagged', 'A food photo was flagged. Open the admin panel to review it.', '/app/' from public.admin_users a;
  end if;
  return rid;
end $$;

-- How many flagged photos this person sent in the last 24 hours (dismissed ones do not count).
create or replace function public.photo_strikes(p_user uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.photo_reports where user_id = p_user and status <> 'dismissed' and created_at > now() - interval '24 hours'
$$;

-- Workouts finished in the last 7 days, for the weekly notification text.
create or replace function public.push_weekly_count(p_sub uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.docs d join public.push_subscriptions s on s.id = p_sub
  where d.coll = 'data/users/' || s.user_id::text and d.id like 's\_%'
    and case when d.data ->> 'endedAt' ~ '^[0-9]{10,14}$' then (d.data ->> 'endedAt')::numeric end >= extract(epoch from now() - interval '7 days') * 1000
$$;
revoke all on function public.photo_report(uuid, text, text), public.photo_strikes(uuid), public.push_weekly_count(uuid) from public, anon, authenticated;
grant execute on function public.photo_report(uuid, text, text), public.photo_strikes(uuid), public.push_weekly_count(uuid) to service_role;

-- Sunday 18:30 to 21:30 local time: one weekly-report notification per device (people can switch it off).

create or replace function public.push_claim_due() returns table(id uuid, endpoint text, p256dh text, auth text, kind text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  delete from public.push_sent where d < current_date - 7;
  return query
  with b as (
    select s.id, s.endpoint, s.p256dh, s.auth, s.user_id, s.tz, s.prefs, (now() at time zone s.tz) as lt,
           (extract(hour from (now() at time zone s.tz)) * 60 + extract(minute from (now() at time zone s.tz)))::int as mins,
           extract(epoch from (now() at time zone s.tz)::time)::int as secs,
           extract(dow from (now() at time zone s.tz))::int as dow
    from public.push_subscriptions s where s.enabled and s.fails < 5
  ), cand as (
    select b.id, 'workout'::text as kind, b.lt::date as d from b
      where coalesce(b.prefs #>> '{workout,on}', 'true') = 'true'
        and (jsonb_typeof(b.prefs #> '{workout,days}') is distinct from 'array' or (b.prefs #> '{workout,days}') @> to_jsonb(b.dow))
        and b.mins >= public.push_mins(b.prefs #>> '{workout,time}', 1080) and b.mins < public.push_mins(b.prefs #>> '{workout,time}', 1080) + 180
    union all
    select b.id, 'meals', b.lt::date from b
      where b.prefs #>> '{meals,on}' = 'true'
        and b.mins >= public.push_mins(b.prefs #>> '{meals,time}', 1170) and b.mins < public.push_mins(b.prefs #>> '{meals,time}', 1170) + 180
    union all
    select b.id, w.kind, b.lt::date from b cross join (values ('water1', 630), ('water2', 840), ('water3', 1050)) as w(kind, at)
      where b.prefs #>> '{water,on}' = 'true' and b.mins >= w.at and b.mins < w.at + 60
    union all
    select b.id, 'streak', b.lt::date from b
      where coalesce(b.prefs #>> '{streak,on}', 'true') = 'true' and b.mins >= 1200 and b.mins < 1320
        and exists (select 1 from public.docs d where d.coll = 'data/users/' || b.user_id::text and d.id like 's\_%'
                    and case when d.data ->> 'endedAt' ~ '^[0-9]{10,14}$' then (d.data ->> 'endedAt')::numeric end >= extract(epoch from now() - interval '72 hours') * 1000)
        and not exists (select 1 from public.docs d where d.coll = 'data/users/' || b.user_id::text and d.id like 's\_%'
                    and case when d.data ->> 'endedAt' ~ '^[0-9]{10,14}$' then (d.data ->> 'endedAt')::numeric end >= extract(epoch from (date_trunc('day', b.lt) at time zone b.tz)) * 1000)
    union all
    select b.id, w.kind, b.lt::date from b cross join (values ('alarm', 0), ('alarm2', 30), ('alarm3', 60), ('alarm4', 90), ('alarm5', 120), ('alarm6', 150), ('alarm7', 180), ('alarm8', 210), ('alarm9', 240), ('alarm10', 270), ('alarm11', 300), ('alarm12', 330), ('alarm13', 360), ('alarm14', 390), ('alarm15', 420), ('alarm16', 450), ('alarm17', 480), ('alarm18', 510), ('alarm19', 540), ('alarm20', 570), ('alarm21', 600)) as w(kind, off)
      where b.prefs #>> '{alarm,on}' = 'true'
        and (w.kind = 'alarm' or coalesce(b.prefs #>> '{alarm,repeat}', 'true') = 'true')
        and (jsonb_typeof(b.prefs #> '{alarm,days}') is distinct from 'array' or (b.prefs #> '{alarm,days}') @> to_jsonb(b.dow))
        and b.secs >= public.push_mins(b.prefs #>> '{alarm,time}', 420) * 60 + w.off and b.secs < public.push_mins(b.prefs #>> '{alarm,time}', 420) * 60 + w.off + 75
    union all
    select b.id, 'weekly', b.lt::date from b
      where coalesce(b.prefs #>> '{weekly,on}', 'true') = 'true' and b.dow = 0 and b.mins >= 1110 and b.mins < 1290
  ), claimed as (
    insert into public.push_sent (sub_id, kind, d) select c.id, c.kind, c.d from cand c
    on conflict do nothing returning sub_id, kind
  )
  select s.id, s.endpoint, s.p256dh, s.auth, c.kind from claimed c join public.push_subscriptions s on s.id = c.sub_id limit 1000;
end $$;
revoke all on function public.push_claim_due() from public, anon, authenticated;
grant execute on function public.push_claim_due() to service_role;
