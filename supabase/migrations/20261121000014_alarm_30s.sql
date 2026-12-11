-- Wake-up alarm: a notification at the chosen time (plus optional repeats every 30 seconds for 10 minutes), and a way to stop the repeats.
-- The cron job now runs every minute so the alarm is on time.
drop function if exists public.push_claim_due();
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
  ), claimed as (
    insert into public.push_sent (sub_id, kind, d) select c.id, c.kind, c.d from cand c
    on conflict do nothing returning sub_id, kind
  )
  select s.id, s.endpoint, s.p256dh, s.auth, c.kind from claimed c join public.push_subscriptions s on s.id = c.sub_id limit 1000;
end $$;


create or replace function public.push_alarm_done(p_user uuid, p_endpoint text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.push_sent (sub_id, kind, d)
  select s.id, k, (now() at time zone s.tz)::date from public.push_subscriptions s cross join unnest(array['alarm2', 'alarm3', 'alarm4', 'alarm5', 'alarm6', 'alarm7', 'alarm8', 'alarm9', 'alarm10', 'alarm11', 'alarm12', 'alarm13', 'alarm14', 'alarm15', 'alarm16', 'alarm17', 'alarm18', 'alarm19', 'alarm20', 'alarm21']) as k
  where s.user_id = p_user and s.endpoint = p_endpoint
  on conflict do nothing;
end $$;
revoke all on function public.push_claim_due(), public.push_alarm_done(uuid, text) from public, anon, authenticated;
grant execute on function public.push_claim_due(), public.push_alarm_done(uuid, text) to service_role;
select cron.alter_job((select jobid from cron.job where jobname = 'forge-push-tick'), schedule => '30 seconds');
