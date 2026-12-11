-- A banned account can no longer write app data, even by calling the API directly (the ban used to be enforced
-- by the page only). The only thing a banned person may still write is their appeal.
create or replace function public.docs_limits() returns trigger language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); win bigint; c integer;
begin
  if uid is null then return new; end if;                           -- server key / migrations are not limited
  if octet_length(new.data::text) > 1500000 then raise exception 'document too large' using errcode = '54000'; end if;
  if (select public.is_admin()) then return new; end if;
  if new.coll <> 'appeals' and exists (
       select 1 from public.docs b
       where b.coll = 'bans' and b.id = uid::text
         and (coalesce(nullif(b.data ->> 'until', ''), '0')::numeric = 0 or (b.data ->> 'until')::numeric > extract(epoch from now()) * 1000)
         and coalesce(b.data #>> '{appeal,status}', '') <> 'accepted') then
    raise exception 'account suspended' using errcode = '42501';
  end if;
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
