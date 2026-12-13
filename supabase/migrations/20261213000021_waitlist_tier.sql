-- Waitlist members who are approved get a LIMITED account: no AI at all, and only the plan they chose.
-- The limit lives in app_metadata ("tier": "waitlist"), which a signed-in user cannot edit (user_metadata they could).
alter table public.waitlist add column if not exists plan_token uuid not null default gen_random_uuid();
alter table public.waitlist add column if not exists approved_at timestamptz;
create unique index if not exists waitlist_plan_token_idx on public.waitlist (plan_token);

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
      null;                                                                   -- full early-access member
    elsif g_wl is not null and g_wl <> '' and got = g_wl then
      new.raw_app_meta_data := coalesce(new.raw_app_meta_data, '{}'::jsonb) || '{"tier":"waitlist"}'::jsonb;   -- limited member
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
