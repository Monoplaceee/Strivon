-- =============================================================================
-- 001  SCHEMA
-- Run order: 001 -> 002 -> 003 -> 004   (Supabase CLI: `supabase db push`, or paste in SQL editor)
-- Data minimisation: we keep only what the product needs. No date of birth is stored (only the fact
-- that the age check passed), no IP addresses, no free-text profile fields beyond a display name.
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;

-- Settings that the app reads in SQL (change min_age if your legal advice says so: 15 default; stricter countries need 16).
create table if not exists public.app_settings (
  key   text primary key,
  value text not null
);
insert into public.app_settings(key, value) values ('min_age', '15') on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- profiles: one row per user, created by trigger on sign-up
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id               uuid primary key references auth.users(id) on delete cascade,
  display_name     text check (display_name is null or char_length(display_name) between 1 and 60),
  age_confirmed_at timestamptz not null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- user_documents: generic per-user JSON store (workouts, settings, plans...). One row per (user, key).
-- ---------------------------------------------------------------------------
create table if not exists public.user_documents (
  user_id    uuid not null references auth.users(id) on delete cascade,
  key        text not null check (char_length(key) between 1 and 80),
  data       jsonb not null default '{}'::jsonb check (pg_column_size(data) <= 1048576),
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

-- ---------------------------------------------------------------------------
-- consents: append-only log of what the user agreed to (proof of consent). No update, no delete for users.
-- ---------------------------------------------------------------------------
create table if not exists public.consents (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  kind       text not null check (kind in ('terms','privacy','marketing_email','analytics_cookies')),
  version    text not null check (char_length(version) <= 40),
  granted    boolean not null,
  created_at timestamptz not null default now()
);
create index if not exists consents_user_idx on public.consents(user_id, kind, created_at desc);

-- ---------------------------------------------------------------------------
-- email_preferences: marketing opt-in is OFF by default. unsub_token powers one-click unsubscribe.
-- ---------------------------------------------------------------------------
create table if not exists public.email_preferences (
  user_id         uuid primary key references auth.users(id) on delete cascade,
  marketing_email boolean not null default false,
  unsub_token     uuid not null unique default gen_random_uuid(),
  updated_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- admin_users: ONLY the owner. Locked down further in 003.
-- ---------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- audit_log: admin actions and deletions. Contains no personal data (hashed ids only).
-- ---------------------------------------------------------------------------
create table if not exists public.audit_log (
  id         bigint generated always as identity primary key,
  actor_hash text not null,
  action     text not null,
  detail     jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- updated_at helper
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

create trigger profiles_touch  before update on public.profiles          for each row execute function public.touch_updated_at();
create trigger documents_touch before update on public.user_documents    for each row execute function public.touch_updated_at();
create trigger emailpref_touch before update on public.email_preferences for each row execute function public.touch_updated_at();
