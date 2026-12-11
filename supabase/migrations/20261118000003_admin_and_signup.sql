-- =============================================================================
-- 003  ADMIN LOCK + SIGN-UP RULES
-- =============================================================================

-- ---------------------------------------------------------------------------
-- A. THE ONE ADMIN
--    * admin_users can hold at most ONE row (unique index on a constant).
--    * No role (not even service_role code) can change it except through set_owner_admin(), which only the
--      database owner / service_role may call, and only for an account whose e-mail is already CONFIRMED.
--    * Admin status is NEVER read from user_metadata (users can edit that themselves).
-- ---------------------------------------------------------------------------
create unique index if not exists admin_users_single_row on public.admin_users ((true));

create or replace function public.guard_admin_users() returns trigger
language plpgsql set search_path = '' as $$
begin
  if coalesce(current_setting('app.allow_admin_change', true), '') <> 'on' then
    raise exception 'admin_users can only be changed with set_owner_admin()' using errcode = '42501';
  end if;
  return coalesce(new, old);
end $$;

drop trigger if exists admin_users_guard on public.admin_users;
create trigger admin_users_guard before insert or update or delete on public.admin_users
  for each row execute function public.guard_admin_users();
-- TRUNCATE bypasses row triggers, so guard it too.
create or replace function public.guard_admin_truncate() returns trigger
language plpgsql set search_path = '' as $$
begin raise exception 'admin_users cannot be truncated' using errcode = '42501'; end $$;
drop trigger if exists admin_users_no_truncate on public.admin_users;
create trigger admin_users_no_truncate before truncate on public.admin_users
  for each statement execute function public.guard_admin_truncate();

-- Run this ONCE, after you have signed up AND confirmed your e-mail:
--     select public.set_owner_admin('you@example.com');
create or replace function public.set_owner_admin(owner_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  select id into uid from auth.users
   where lower(email) = lower(trim(owner_email)) and email_confirmed_at is not null;
  if uid is null then
    raise exception 'No CONFIRMED account with that e-mail. Sign up and confirm the e-mail first.';
  end if;
  perform set_config('app.allow_admin_change', 'on', true);   -- true = this transaction only
  delete from public.admin_users;
  insert into public.admin_users(user_id) values (uid);
  insert into public.audit_log(actor_hash, action) values ('system', 'owner_admin_set');
end $$;

-- is_admin(): used by RLS-free server checks (middleware calls it with the visitor's own token).
-- Returns false for anyone who is not the single admin, for anonymous visitors, and (optionally) when MFA is missing.
create or replace function public.is_admin() returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare ok boolean; need_mfa boolean;
begin
  if (select auth.uid()) is null then return false; end if;
  select exists(select 1 from public.admin_users where user_id = (select auth.uid())) into ok;
  if not ok then return false; end if;
  select coalesce((select value = 'true' from public.app_settings where key = 'admin_require_mfa'), false) into need_mfa;
  if need_mfa and coalesce((select auth.jwt()) ->> 'aal', '') <> 'aal2' then return false; end if;
  return true;
end $$;

insert into public.app_settings(key, value) values ('admin_require_mfa', 'false') on conflict (key) do nothing;
-- After you enrol an authenticator app (Supabase MFA / TOTP) on your admin account, turn this on:
--     update public.app_settings set value = 'true' where key = 'admin_require_mfa';

-- ---------------------------------------------------------------------------
-- B. SIGN-UP RULES (enforced in the database, so they cannot be bypassed from the browser)
--    The sign-up form sends birth_date, terms_accepted and marketing_opt_in as user metadata.
--    * under min_age        -> sign-up is refused (COPPA / GDPR-K)
--    * terms not accepted   -> sign-up is refused
--    * birth_date is removed from the stored metadata (data minimisation): we only keep "age confirmed at".
--    Note: OAuth providers (Google etc.) send no birth_date; add an age gate screen before enabling them.
-- ---------------------------------------------------------------------------
create or replace function public.before_user_created() returns trigger
language plpgsql security definer set search_path = '' as $$
declare bd date; need int; meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  if coalesce(new.is_anonymous, false) then return new; end if;
  select coalesce((select value::int from public.app_settings where key = 'min_age'), 15) into need;
  begin bd := (meta ->> 'birth_date')::date; exception when others then bd := null; end;
  if bd is null then raise exception 'Please enter your date of birth.' using errcode = 'P0001'; end if;
  if bd > current_date or bd < date '1900-01-01' then raise exception 'That date of birth is not valid.' using errcode = 'P0001'; end if;
  if extract(year from age(current_date, bd)) < need then
    raise exception 'You must be at least % years old to create an account.', need using errcode = 'P0001';
  end if;
  if coalesce(meta ->> 'terms_accepted', '') <> 'true' then
    raise exception 'You must accept the Terms and the Privacy Policy.' using errcode = 'P0001';
  end if;
  new.raw_user_meta_data := meta - 'birth_date';
  return new;
end $$;

drop trigger if exists on_auth_user_before_created on auth.users;
create trigger on_auth_user_before_created before insert on auth.users
  for each row execute function public.before_user_created();

create or replace function public.after_user_created() returns trigger
language plpgsql security definer set search_path = '' as $$
declare meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
        ver text := left(coalesce(nullif(meta ->> 'legal_version', ''), '1'), 40);
        mk boolean := coalesce((meta ->> 'marketing_opt_in') = 'true', false);
begin
  insert into public.profiles(id, display_name, age_confirmed_at)
    values (new.id, nullif(left(trim(coalesce(meta ->> 'display_name', '')), 60), ''), now());
  insert into public.email_preferences(user_id, marketing_email) values (new.id, mk);
  insert into public.consents(user_id, kind, version, granted) values
    (new.id, 'terms', ver, true), (new.id, 'privacy', ver, true);
  if mk then insert into public.consents(user_id, kind, version, granted) values (new.id, 'marketing_email', ver, true); end if;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.after_user_created();

-- ---------------------------------------------------------------------------
-- C. Who may call what
-- ---------------------------------------------------------------------------
revoke all on function public.set_owner_admin(text) from public, anon, authenticated;
revoke all on function public.is_admin()            from public, anon;
grant  execute on function public.is_admin()        to authenticated;
