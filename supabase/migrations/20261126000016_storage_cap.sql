-- Each person (admins excepted) may keep at most 10 MB of app data in total, so nobody can fill the database
-- by writing many large documents. Existing per-document (1.5 MB) and count (500) limits stay.
create or replace function public.docs_limits() returns trigger language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); win bigint; c integer; used bigint;
begin
  if uid is null then return new; end if;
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
  select coalesce(sum(octet_length(d.data::text)), 0) into used from public.docs d
    where d.owner = uid and not (d.coll = new.coll and d.id = new.id);
  if used + octet_length(new.data::text) > 10485760 then
    raise exception 'storage limit reached (10 MB)' using errcode = '54000';
  end if;
  win := floor(extract(epoch from now()) / 60);
  insert into public.rate_hits as r (k, w, n) values ('docw:' || uid::text, win, 1)
    on conflict (k, w) do update set n = r.n + 1 returning n into c;
  if c > 300 then raise exception 'too many writes, slow down' using errcode = '54000'; end if;
  return new;
end $$;
revoke all on function public.docs_limits() from public, anon, authenticated;
