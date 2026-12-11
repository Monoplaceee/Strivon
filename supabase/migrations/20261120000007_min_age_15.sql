-- Minimum sign-up age is 15 (was 16). The before_user_created trigger reads this setting.
insert into public.app_settings(key, value) values ('min_age', '15')
on conflict (key) do update set value = excluded.value;
