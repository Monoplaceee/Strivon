-- Paid subscriptions (Starter / Pro / Elite), webhook idempotency log and monthly AI usage.
-- Only the server (service role) can write any of this. Signed-in users can READ their own subscription and usage.

create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null check (plan in ('starter', 'pro', 'elite')),
  billing_interval text not null check (billing_interval in ('month', 'year')),
  status text not null check (status in ('active', 'trialing', 'past_due', 'unpaid', 'paused', 'canceled', 'expired')),
  provider text not null default 'creem' check (provider in ('creem', 'comp')),
  provider_customer_id text,
  provider_subscription_id text unique,
  current_period_end timestamptz,
  access_until timestamptz,            -- the server decides this on every event; entitlement = plan while now() < access_until
  cancel_at_period_end boolean not null default false,
  last_event_at timestamptz,           -- an older event can never overwrite a newer one
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.subscriptions enable row level security;
drop policy if exists subscriptions_read_own on public.subscriptions;
create policy subscriptions_read_own on public.subscriptions for select to authenticated using (user_id = (select auth.uid()));
drop trigger if exists subscriptions_touch on public.subscriptions;
create trigger subscriptions_touch before update on public.subscriptions for each row execute function public.touch_updated_at();

create table if not exists public.billing_events (
  provider text not null,
  event_id text not null,
  event_type text not null,
  user_id uuid,
  outcome text,
  received_at timestamptz not null default now(),
  primary key (provider, event_id)
);
alter table public.billing_events enable row level security;      -- no policies: service role only

create table if not exists public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  period text not null,                                            -- 'YYYY-MM' (UTC): the allowance resets on the 1st
  kind text not null check (kind in ('generate', 'assist', 'photo')),
  used integer not null default 0 check (used >= 0),
  primary key (user_id, period, kind)
);
alter table public.ai_usage enable row level security;
drop policy if exists ai_usage_read_own on public.ai_usage;
create policy ai_usage_read_own on public.ai_usage for select to authenticated using (user_id = (select auth.uid()));

-- What a person is entitled to right now. Admin = Elite. No row, or access ended = plan null.
create or replace function public.entitlement(p_user uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare s public.subscriptions%rowtype;
begin
  if exists (select 1 from public.admin_users where user_id = p_user) then
    return jsonb_build_object('plan', 'elite', 'status', 'admin', 'interval', null, 'accessUntil', null, 'cancelAtPeriodEnd', false, 'provider', 'admin');
  end if;
  select * into s from public.subscriptions where user_id = p_user;
  if not found then return jsonb_build_object('plan', null, 'status', 'none'); end if;
  return jsonb_build_object(
    'plan', case when s.access_until is not null and s.access_until > now() then s.plan else null end,
    'status', s.status, 'interval', s.billing_interval, 'accessUntil', s.access_until,
    'currentPeriodEnd', s.current_period_end, 'cancelAtPeriodEnd', s.cancel_at_period_end, 'provider', s.provider,
    'customerId', s.provider_customer_id, 'subscriptionId', s.provider_subscription_id, 'planOnRecord', s.plan);
end $$;

-- Adds one use if the monthly limit allows it. Returns the new count, or -1 when the limit is reached. Atomic: parallel requests cannot overshoot.
create or replace function public.ai_consume(p_user uuid, p_kind text, p_limit integer)
returns integer language plpgsql security definer set search_path = '' as $$
declare per text := to_char(now() at time zone 'utc', 'YYYY-MM'); n integer;
begin
  if p_limit <= 0 then return -1; end if;
  insert into public.ai_usage (user_id, period, kind, used) values (p_user, per, p_kind, 1)
    on conflict (user_id, period, kind) do update set used = public.ai_usage.used + 1 where public.ai_usage.used < p_limit
    returning used into n;
  return coalesce(n, -1);
end $$;

-- Gives a use back when the AI call failed on our side, so people are never charged an allowance for an error.
create or replace function public.ai_refund(p_user uuid, p_kind text)
returns void language sql security definer set search_path = '' as $$
  update public.ai_usage set used = greatest(used - 1, 0)
  where user_id = p_user and kind = p_kind and period = to_char(now() at time zone 'utc', 'YYYY-MM');
$$;

create or replace function public.ai_usage_now(p_user uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(kind, used), '{}'::jsonb) from public.ai_usage
  where user_id = p_user and period = to_char(now() at time zone 'utc', 'YYYY-MM');
$$;

-- Applies one payment-provider event to a subscription. Returns true when it changed something (false = older than what we already hold).
create or replace function public.billing_apply(
  p_user uuid, p_plan text, p_interval text, p_status text, p_customer text, p_sub text,
  p_period_end timestamptz, p_access_until timestamptz, p_cancel boolean, p_event_at timestamptz, p_provider text default 'creem')
returns boolean language plpgsql security definer set search_path = '' as $$
declare changed int;
begin
  insert into public.subscriptions as s (user_id, plan, billing_interval, status, provider, provider_customer_id, provider_subscription_id, current_period_end, access_until, cancel_at_period_end, last_event_at)
  values (p_user, p_plan, p_interval, p_status, p_provider, p_customer, p_sub, p_period_end, p_access_until, p_cancel, p_event_at)
  on conflict (user_id) do update set
    plan = excluded.plan, billing_interval = excluded.billing_interval, status = excluded.status, provider = excluded.provider,
    provider_customer_id = coalesce(excluded.provider_customer_id, s.provider_customer_id),
    provider_subscription_id = coalesce(excluded.provider_subscription_id, s.provider_subscription_id),
    current_period_end = excluded.current_period_end, access_until = excluded.access_until,
    cancel_at_period_end = excluded.cancel_at_period_end, last_event_at = excluded.last_event_at
  where s.last_event_at is null or s.last_event_at <= excluded.last_event_at;
  get diagnostics changed = row_count;
  -- An early-access (waitlist) account that pays becomes a full member: same effect as the owner pressing "activate".
  if changed > 0 and p_access_until > now() then
    update auth.users set banned_until = null,
      raw_app_meta_data = (raw_app_meta_data - 'tier' - 'trial_ends_at') || jsonb_build_object('paid', true, 'activated_at', now())
    where id = p_user and raw_app_meta_data ->> 'tier' = 'waitlist';
  end if;
  return changed > 0;
end $$;

revoke all on function public.entitlement(uuid), public.ai_consume(uuid, text, integer), public.ai_refund(uuid, text), public.ai_usage_now(uuid),
  public.billing_apply(uuid, text, text, text, text, text, timestamptz, timestamptz, boolean, timestamptz, text) from public, anon, authenticated;
grant execute on function public.entitlement(uuid), public.ai_consume(uuid, text, integer), public.ai_refund(uuid, text), public.ai_usage_now(uuid),
  public.billing_apply(uuid, text, text, text, text, text, timestamptz, timestamptz, boolean, timestamptz, text) to service_role;
