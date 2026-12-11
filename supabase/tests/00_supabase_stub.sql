-- TEST ONLY: a minimal imitation of Supabase's auth schema, so the migrations can be exercised on plain Postgres.
-- Do NOT run this on a real Supabase project.
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema if not exists auth; create schema if not exists extensions;
grant usage on schema public, auth to anon, authenticated, service_role;
create extension if not exists pgcrypto with schema extensions;
create table auth.users (
  id uuid primary key default gen_random_uuid(), email text unique, email_confirmed_at timestamptz,
  raw_user_meta_data jsonb default '{}'::jsonb, is_anonymous boolean not null default false);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
-- gen_random_uuid() is built in on PG13+; make the extensions-schema call path work too

-- Supabase gives service_role full access to public tables by default
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;
