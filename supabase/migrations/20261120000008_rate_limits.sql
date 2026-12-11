-- Abuse protection that lives in the database, so it holds even if someone bypasses the web page entirely.
-- 1) rate_hits + rl_hit(): a small persistent fixed-window counter used by the API routes (no extra service needed).
-- 2) docs_limits trigger: caps the size of one document, the number of documents per person and writes per minute.

create table if not exists public.rate_hits (
  k text not null, w bigint not null, n integer not null default 0,
  primary key (k, w)
);
alter table public.rate_hits enable row level security;          -- no policies: nobody but the server key can touch it
revoke all on public.rate_hits from anon, authenticated;

create or replace function public.rl_hit(p_key text, p_max integer, p_window integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare win bigint := floor(extract(epoch from now()) / greatest(p_window, 1)); c integer;
begin
  if p_key is null or length(p_key) > 200 or p_max < 1 or p_window < 1 then return false; end if;
  insert into public.rate_hits as r (k, w, n) values (p_key, win, 1)
    on conflict (k, w) do update set n = r.n + 1 returning n into c;
  if random() < 0.02 then
    delete from public.rate_hits where w < floor(extract(epoch from now()) / 60) - 2880 and w < win;   -- housekeeping, keeps the table tiny
  end if;
  return c <= p_max;
end $$;
revoke all on function public.rl_hit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.rl_hit(text, integer, integer) to service_role;

create or replace function public.docs_limits() returns trigger language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); win bigint; c integer;
begin
  if uid is null then return new; end if;                           -- server key / migrations are not limited
  if octet_length(new.data::text) > 1500000 then raise exception 'document too large' using errcode = '54000'; end if;
  if (select public.is_admin()) then return new; end if;
  if tg_op = 'INSERT' and (select count(*) from public.docs where owner = uid) >= 500 then
    raise exception 'too many documents' using errcode = '54000';
  end if;
  win := floor(extract(epoch from now()) / 60);                     -- at most 300 writes a minute per person
  insert into public.rate_hits as r (k, w, n) values ('docw:' || uid::text, win, 1)
    on conflict (k, w) do update set n = r.n + 1 returning n into c;
  if c > 300 then raise exception 'too many writes, slow down' using errcode = '54000'; end if;
  return new;
end $$;
revoke all on function public.docs_limits() from public, anon, authenticated;
drop trigger if exists docs_limits on public.docs;
create trigger docs_limits before insert or update on public.docs for each row execute function public.docs_limits();
