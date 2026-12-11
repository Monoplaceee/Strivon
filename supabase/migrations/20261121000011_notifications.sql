-- General notifications: per-category preferences, streak nudges that look at the person's real workouts,
-- and event notifications (ban, appeal decision, new appeal for the owner). Server key only, like migration 010.
alter table public.push_subscriptions add column if not exists prefs jsonb not null default '{}'::jsonb;

create table if not exists public.push_sent (
  sub_id uuid not null references public.push_subscriptions(id) on delete cascade,
  kind text not null, d date not null,
  primary key (sub_id, kind, d)
);
create table if not exists public.push_outbox (
  id bigserial primary key,
  user_id uuid not null, title text not null check (length(title) <= 80), body text not null check (length(body) <= 200),
  url text not null default '/app/', created_at timestamptz not null default now(), sent_at timestamptz
);
create index if not exists push_outbox_pending on public.push_outbox(created_at) where sent_at is null;
alter table public.push_sent enable row level security;
alter table public.push_outbox enable row level security;
revoke all on public.push_sent, public.push_outbox from anon, authenticated;
revoke all on sequence public.push_outbox_id_seq from anon, authenticated;

create or replace function public.push_mins(t text, d integer) returns integer
language sql immutable set search_path = '' as $$
  select case when t ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then substr(t,1,2)::int * 60 + substr(t,4,2)::int else d end $$;

create or replace function public.push_upsert(p_user uuid, p_endpoint text, p_p256dh text, p_auth text, p_tz text, p_prefs jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = p_tz) then return false; end if;
  if jsonb_typeof(p_prefs) is distinct from 'object' or length(p_prefs::text) > 600 then return false; end if;
  if (select count(*) from public.push_subscriptions where user_id = p_user and endpoint <> p_endpoint) >= 5 then return false; end if;
  insert into public.push_subscriptions as s (user_id, endpoint, p256dh, auth, tz, prefs)
    values (p_user, p_endpoint, p_p256dh, p_auth, p_tz, p_prefs)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth,
    tz = excluded.tz, prefs = excluded.prefs, enabled = true, fails = 0;
  return true;
end $$;

-- Which scheduled notifications are due right now. Each (device, kind, local day) is handed out once.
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
  ), claimed as (
    insert into public.push_sent (sub_id, kind, d) select c.id, c.kind, c.d from cand c
    on conflict do nothing returning sub_id, kind
  )
  select s.id, s.endpoint, s.p256dh, s.auth, c.kind from claimed c join public.push_subscriptions s on s.id = c.sub_id limit 1000;
end $$;

-- Event notifications waiting to be sent, one row per device of the person. Marks them sent.
create or replace function public.push_claim_outbox() returns table(outbox_id bigint, id uuid, endpoint text, p256dh text, auth text, title text, body text, url text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  return query
  with o as (
    update public.push_outbox x set sent_at = now() where x.sent_at is null and x.created_at > now() - interval '1 day' returning x.id as oid, x.user_id, x.title, x.body, x.url
  )
  select o.oid, s.id, s.endpoint, s.p256dh, s.auth, o.title, o.body, o.url
  from o join public.push_subscriptions s on s.user_id = o.user_id and s.enabled and s.fails < 5 and coalesce(s.prefs #>> '{account,on}', 'true') = 'true';
end $$;

-- Writes of the app turn into notifications: ban set, appeal decided, new appeal for the owner.
create or replace function public.docs_notify() returns trigger language plpgsql security definer set search_path = '' as $$
declare target uuid; st text; old_st text; n_new int; n_old int;
begin
  if new.coll = 'bans' then
    if new.id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' then target := substr(new.id, 1, 36)::uuid; else return new; end if;
    st := new.data #>> '{appeal,status}';
    if tg_op = 'INSERT' then
      insert into public.push_outbox (user_id, title, body) values (target, 'Your account was suspended', 'Open FORGE AI to see why and to send an appeal.');
    elsif st in ('accepted', 'rejected') and st is distinct from (old.data #>> '{appeal,status}') then
      insert into public.push_outbox (user_id, title, body) values (target, case st when 'accepted' then 'Your appeal was accepted' else 'Your appeal was reviewed' end, 'Open FORGE AI to read the owner''s note.');
    end if;
  elsif new.coll = 'appeals' then
    n_new := (select count(*) from jsonb_object_keys(case when jsonb_typeof(new.data -> 'items') = 'object' then new.data -> 'items' else '{}'::jsonb end));
    n_old := case when tg_op = 'UPDATE' then (select count(*) from jsonb_object_keys(case when jsonb_typeof(old.data -> 'items') = 'object' then old.data -> 'items' else '{}'::jsonb end)) else 0 end;
    if n_new > n_old then
      insert into public.push_outbox (user_id, title, body) select a.user_id, 'New appeal waiting', 'Someone you banned sent an appeal. Open the admin panel to review it.' from public.admin_users a;
    end if;
  end if;
  return new;
exception when others then
  return new;                                                    -- a notification problem must never block saving the data
end $$;
revoke all on function public.docs_notify() from public, anon, authenticated;
drop trigger if exists docs_notify on public.docs;
create trigger docs_notify after insert or update on public.docs for each row when (new.coll in ('bans', 'appeals')) execute function public.docs_notify();

revoke all on function public.push_mins(text, integer), public.push_upsert(uuid, text, text, text, text, jsonb), public.push_claim_due(), public.push_claim_outbox() from public, anon, authenticated;
grant execute on function public.push_upsert(uuid, text, text, text, text, jsonb), public.push_claim_due(), public.push_claim_outbox() to service_role;
