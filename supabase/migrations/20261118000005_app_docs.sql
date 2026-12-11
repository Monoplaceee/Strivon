-- =============================================================================
-- 005  APP DOCUMENTS  (the FORGE AI app's own storage: plans, workouts, progress, ban/appeal/directory docs)
-- One row = one document. "coll" is the collection path, "id" the document id.
--   data/users/<uid>      private to that user (NOT readable by the admin, on purpose)
--   directory             one summary doc per user, written by the user, readable by the admin
--   appeals / chats/...   written by the user, readable by the admin
--   bans                  written ONLY by the admin; a user can read only their own ban records
-- =============================================================================
create table public.docs (
  coll       text  not null check (coll ~ '^[A-Za-z0-9_/-]{1,200}$'),
  id         text  not null check (id   ~ '^[A-Za-z0-9_.-]{1,200}$'),
  owner      uuid  not null references auth.users(id) on delete cascade default auth.uid(),
  data       jsonb not null check (octet_length(data::text) <= 1000000),
  updated_at timestamptz not null default now(),
  primary key (coll, id)
);
create index docs_owner_idx on public.docs(owner);
alter table public.docs enable row level security;
alter table public.docs force row level security;

-- Is this (coll, id) a place the caller may write to as an ordinary user?
create or replace function public.docs_user_may_write(c text, i text) returns boolean
language sql stable set search_path = '' as $$
  select (select auth.uid()) is not null and (
       c = 'data/users/' || (select auth.uid())::text
    or (c = 'directory' and i = (select auth.uid())::text)
    or (c = 'appeals'   and i = (select auth.uid())::text)
    or c = 'chats/' || (select auth.uid())::text || '/logins'
  )
$$;

-- READ: own private data; own ban records; admin reads everything except other people's private data/users.
create policy docs_select on public.docs for select to authenticated using (
     coll = 'data/users/' || (select auth.uid())::text
  or (coll = 'bans' and (id = (select auth.uid())::text or id like (select auth.uid())::text || '\_\_%'))
  or (coll in ('directory','appeals') and id = (select auth.uid())::text)
  or coll = 'chats/' || (select auth.uid())::text || '/logins'
  or (coll <> 'data/users' and coll not like 'data/users/%' and (select public.is_admin()))
);
-- WRITE (insert/update/delete): users into their own places; admin into the admin-managed collections.
create policy docs_insert on public.docs for insert to authenticated with check (
  owner = (select auth.uid()) and (
    public.docs_user_may_write(coll, id)
    or (coll in ('bans','appeals','directory') or coll like 'chats/%') and (select public.is_admin()))
);
create policy docs_update on public.docs for update to authenticated
  using (public.docs_user_may_write(coll, id) or ((coll in ('bans','appeals','directory') or coll like 'chats/%') and (select public.is_admin())))
  with check (public.docs_user_may_write(coll, id) or ((coll in ('bans','appeals','directory') or coll like 'chats/%') and (select public.is_admin())));
create policy docs_delete on public.docs for delete to authenticated using (
  public.docs_user_may_write(coll, id) or ((coll in ('bans','appeals','directory') or coll like 'chats/%') and (select public.is_admin()))
);

-- A user must not take over a row another person owns: owner can never change, updated_at is server-set.
create or replace function public.docs_guard() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.owner <> old.owner and new.owner <> (select auth.uid()) then new.owner := old.owner; end if;
    if new.coll <> old.coll or new.id <> old.id then raise exception 'coll and id cannot change'; end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger docs_guard before insert or update on public.docs for each row execute function public.docs_guard();

grant select, insert, update, delete on public.docs to authenticated;
revoke all on public.docs from anon;

-- Data export now includes the app documents (GDPR access / portability).
create or replace function public.export_my_data() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'exported_at',       now(),
    'profile',           (select to_jsonb(p) from public.profiles p where p.id = (select auth.uid())),
    'email_preferences', (select jsonb_build_object('marketing_email', e.marketing_email, 'updated_at', e.updated_at)
                            from public.email_preferences e where e.user_id = (select auth.uid())),
    'consents',          coalesce((select jsonb_agg(to_jsonb(c) order by c.created_at) from public.consents c where c.user_id = (select auth.uid())), '[]'::jsonb),
    'documents',         coalesce((select jsonb_agg(jsonb_build_object('key', d.key, 'data', d.data, 'updated_at', d.updated_at)) from public.user_documents d where d.user_id = (select auth.uid())), '[]'::jsonb),
    'app_documents',     coalesce((select jsonb_agg(jsonb_build_object('collection', x.coll, 'id', x.id, 'data', x.data, 'updated_at', x.updated_at)) from public.docs x where x.owner = (select auth.uid())), '[]'::jsonb)
  )
$$;
revoke all on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;
