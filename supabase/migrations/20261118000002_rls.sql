-- =============================================================================
-- 002  ROW LEVEL SECURITY
-- Principle: RLS ON for every table, then grant the minimum. Anything not allowed is denied.
-- `anon` (not logged in) gets nothing. `authenticated` only ever touches rows where user_id = auth.uid().
-- The service_role key (server only, never in the browser) bypasses RLS by design.
-- =============================================================================

alter table public.app_settings      enable row level security;
alter table public.profiles          enable row level security;
alter table public.user_documents    enable row level security;
alter table public.consents          enable row level security;
alter table public.email_preferences enable row level security;
alter table public.admin_users       enable row level security;
alter table public.audit_log         enable row level security;


-- Start from zero privileges, then grant exactly what is needed.
revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated, public;

-- Future tables must not be exposed by accident.
alter default privileges in schema public revoke all on tables    from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated, public;

-- ---------- profiles: read / update own row. Insert happens only through the sign-up trigger. No delete (use account deletion).
grant select, update (display_name) on public.profiles to authenticated;
create policy profiles_select_own on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- ---------- user_documents: full CRUD on own rows only
grant select, insert, update, delete on public.user_documents to authenticated;
create policy docs_select_own on public.user_documents for select to authenticated using (user_id = (select auth.uid()));
create policy docs_insert_own on public.user_documents for insert to authenticated with check (user_id = (select auth.uid()));
create policy docs_update_own on public.user_documents for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy docs_delete_own on public.user_documents for delete to authenticated using (user_id = (select auth.uid()));

-- ---------- consents: append-only. Users can read and add their own; nobody can edit or delete history.
grant select, insert on public.consents to authenticated;
create policy consents_select_own on public.consents for select to authenticated using (user_id = (select auth.uid()));
create policy consents_insert_own on public.consents for insert to authenticated with check (user_id = (select auth.uid()));

-- ---------- email_preferences: read own; change only the marketing flag
grant select, update (marketing_email) on public.email_preferences to authenticated;
create policy emailpref_select_own on public.email_preferences for select to authenticated using (user_id = (select auth.uid()));
create policy emailpref_update_own on public.email_preferences for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------- app_settings, admin_users, audit_log: NO policies and NO grants for anon/authenticated => invisible via the API.
-- (Only the service_role / postgres roles can touch them.)

-- Realtime and PostgREST never expose these tables to other users: there is no policy that allows it.
