-- Early-access accounts last 7 days. When the week ends the account is blocked (sign-in and token refresh are refused by Supabase itself),
-- unless the owner activates it after payment. The trial end lives in app_metadata, which a signed-in user cannot edit.
create or replace function public.before_user_created()
returns trigger language plpgsql security definer set search_path = '' as $$
declare bd date; need int; g_full text; g_wl text; got text; meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  if coalesce(new.is_anonymous, false) then return new; end if;
  if new.invited_at is null then
    select value into g_full from public.app_settings where key = 'signup_gate';
    select value into g_wl from public.app_settings where key = 'signup_gate_waitlist';
    got := coalesce(meta ->> 'gate', '');
    if g_full is not null and g_full <> '' and got = g_full then
      null;
    elsif g_wl is not null and g_wl <> '' and got = g_wl then
      new.raw_app_meta_data := coalesce(new.raw_app_meta_data, '{}'::jsonb)
        || jsonb_build_object('tier', 'waitlist', 'trial_ends_at', to_char((now() + interval '7 days') at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'));
    else
      raise exception 'Sign-up is by early-access invitation only.' using errcode = 'P0001';
    end if;
  end if;
  select coalesce((select value::int from public.app_settings where key = 'min_age'), 16) into need;
  begin bd := (meta ->> 'birth_date')::date; exception when others then bd := null; end;
  if bd is null then raise exception 'Please enter your date of birth.' using errcode = 'P0001'; end if;
  if bd > current_date or bd < date '1900-01-01' then raise exception 'That date of birth is not valid.' using errcode = 'P0001'; end if;
  if extract(year from age(current_date, bd)) < need then
    raise exception 'You must be at least % years old to create an account.', need using errcode = 'P0001';
  end if;
  if coalesce(meta ->> 'terms_accepted', '') <> 'true' then
    raise exception 'You must accept the Terms and the Privacy Policy.' using errcode = 'P0001';
  end if;
  new.raw_user_meta_data := meta - 'birth_date' - 'gate';
  return new;
end $$;

-- Blocks early-access accounts whose week is over, and signs them out everywhere.
create or replace function public.expire_waitlist_trials()
returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  with t as (
    update auth.users set banned_until = timestamptz '2999-01-01'
    where raw_app_meta_data ->> 'tier' = 'waitlist'
      and (raw_app_meta_data ->> 'trial_ends_at')::timestamptz < now()
      and (banned_until is null or banned_until < timestamptz '2999-01-01')
    returning id)
  select count(*) into n from t;
  delete from auth.sessions where user_id in (select id from auth.users where raw_app_meta_data ->> 'tier' = 'waitlist' and banned_until >= timestamptz '2999-01-01');
  return n;
end $$;

-- Owner actions: activate (paid: full member), extend (more days), end (block now). Returns the number of accounts changed.
create or replace function public.set_trial(p_email text, p_mode text, p_days int default 7)
returns int language plpgsql security definer set search_path = '' as $$
declare n int := 0;
begin
  if p_mode = 'activate' then
    update auth.users set banned_until = null, raw_app_meta_data = (raw_app_meta_data - 'tier' - 'trial_ends_at') || jsonb_build_object('paid', true, 'activated_at', now())
      where lower(email) = lower(p_email) and raw_app_meta_data ->> 'tier' = 'waitlist';
  elsif p_mode = 'extend' then
    update auth.users set banned_until = null, raw_app_meta_data = raw_app_meta_data || jsonb_build_object('trial_ends_at', to_char((now() + make_interval(days => greatest(1, least(p_days, 60)))) at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))
      where lower(email) = lower(p_email) and raw_app_meta_data ->> 'tier' = 'waitlist';
  elsif p_mode = 'end' then
    update auth.users set raw_app_meta_data = raw_app_meta_data || jsonb_build_object('trial_ends_at', '2000-01-01T00:00:00Z')
      where lower(email) = lower(p_email) and raw_app_meta_data ->> 'tier' = 'waitlist';
    perform public.expire_waitlist_trials();
  else return 0; end if;
  get diagnostics n = row_count;
  return n;
end $$;

-- Early-access accounts for the owner's list.
create or replace function public.admin_trials()
returns table (email text, trial_ends_at timestamptz, blocked boolean, created_at timestamptz, last_sign_in_at timestamptz)
language sql security definer set search_path = '' as $$
  select u.email::text, (u.raw_app_meta_data ->> 'trial_ends_at')::timestamptz, coalesce(u.banned_until >= timestamptz '2999-01-01', false), u.created_at, u.last_sign_in_at
  from auth.users u where u.raw_app_meta_data ->> 'tier' = 'waitlist' order by u.created_at desc limit 500;
$$;

revoke all on function public.expire_waitlist_trials() from public, anon, authenticated;
revoke all on function public.set_trial(text, text, int) from public, anon, authenticated;
revoke all on function public.admin_trials() from public, anon, authenticated;
grant execute on function public.expire_waitlist_trials() to service_role;
grant execute on function public.set_trial(text, text, int) to service_role;
grant execute on function public.admin_trials() to service_role;

create extension if not exists pg_cron;
select cron.unschedule(jobid) from cron.job where jobname = 'strivon-expire-trials';
select cron.schedule('strivon-expire-trials', '*/5 * * * *', $$select public.expire_waitlist_trials()$$);
