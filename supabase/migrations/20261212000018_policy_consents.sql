-- Record every policy a user accepts at sign-up (proof of consent), not only terms + privacy.
alter table public.consents drop constraint if exists consents_kind_check;
alter table public.consents add constraint consents_kind_check check (kind in
  ('terms','privacy','cookies','refunds','health_disclaimer','health_data','marketing_email','analytics_cookies'));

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
  if (meta ->> 'policies_accepted') = 'true' then
    insert into public.consents(user_id, kind, version, granted) values (new.id, 'cookies', ver, true), (new.id, 'refunds', ver, true);
  end if;
  if (meta ->> 'health_ack') = 'true' then
    insert into public.consents(user_id, kind, version, granted) values (new.id, 'health_disclaimer', ver, true);
  end if;
  if (meta ->> 'health_consent') = 'true' then
    insert into public.consents(user_id, kind, version, granted) values (new.id, 'health_data', ver, true);
  end if;
  if mk then insert into public.consents(user_id, kind, version, granted) values (new.id, 'marketing_email', ver, true); end if;
  return new;
end $$;
