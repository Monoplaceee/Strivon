-- Sign-ups only count when they come through our server: it adds a secret "gate" value (kept in app_settings
-- and in the SIGNUP_GATE env var). Calls straight to Supabase without it are refused. Invited users are exempt.
create or replace function public.before_user_created()
returns trigger language plpgsql security definer set search_path = '' as $$
declare bd date; need int; gate text; meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  if coalesce(new.is_anonymous, false) then return new; end if;
  if new.invited_at is null then
    select value into gate from public.app_settings where key = 'signup_gate';
    if gate is null or gate = '' or coalesce(meta ->> 'gate', '') <> gate then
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
