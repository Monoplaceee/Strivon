-- Early-access applications. Server-only: RLS is on with NO policies, so the browser can never read or write this table;
-- only our API (service role) can. Emails are stored lower-case; the confirm token is stored only as a hash.
create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and char_length(email) <= 254),
  name text not null check (char_length(name) between 1 and 60),
  plan text not null check (plan in ('calisthenics', 'gym', 'weight_loss')),
  consent_launch_email boolean not null default false,
  consent_at timestamptz,
  token_hash text,
  token_expires_at timestamptz,
  confirmed_at timestamptz,
  last_mail_at timestamptz,
  launch_notified_at timestamptz,
  perks jsonb not null default '{"founding_member": true, "founding_discount": true}'::jsonb,
  unsub_token uuid not null default gen_random_uuid() unique,
  created_at timestamptz not null default now()
);
alter table public.waitlist enable row level security;
revoke all on public.waitlist from anon, authenticated;
create index if not exists waitlist_confirmed_idx on public.waitlist (confirmed_at) where confirmed_at is not null;
