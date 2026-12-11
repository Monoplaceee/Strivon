\set ON_ERROR_STOP off
\pset pager off
create temp table results(name text, pass boolean);
create or replace function pg_temp.check(n text, ok boolean) returns void language sql as $$ insert into results values (n, coalesce(ok,false)) $$;

-- helper: run a statement as a user and report whether it raised
create or replace function pg_temp.raises(sql text) returns boolean language plpgsql as $$
begin execute sql; return false; exception when others then return true; end $$;
create or replace function pg_temp.affected(sql text) returns integer language plpgsql as $$
declare n integer; begin execute sql; get diagnostics n = row_count; return n; end $$;
grant all on results to public;

-- ---- sign-up rules (trigger) ----
select pg_temp.check('under-age signup refused', pg_temp.raises($q$insert into auth.users(email,raw_user_meta_data) values ('kid@x.com', jsonb_build_object('birth_date', (current_date - interval '10 years')::date::text, 'terms_accepted','true'))$q$));
select pg_temp.check('missing birth date refused', pg_temp.raises($q$insert into auth.users(email,raw_user_meta_data) values ('nobd@x.com','{"terms_accepted":"true"}')$q$));
select pg_temp.check('terms not accepted refused', pg_temp.raises($q$insert into auth.users(email,raw_user_meta_data) values ('noterms@x.com', jsonb_build_object('birth_date','1990-01-01'))$q$));
select pg_temp.check('future birth date refused', pg_temp.raises($q$insert into auth.users(email,raw_user_meta_data) values ('fut@x.com', jsonb_build_object('birth_date',(current_date+1)::text,'terms_accepted','true'))$q$));
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','owner@x.com',now(), '{"birth_date":"1990-05-05","terms_accepted":"true","display_name":"Owner","marketing_opt_in":"false"}'),
 ('22222222-2222-2222-2222-222222222222','alice@x.com',now(), '{"birth_date":"1995-01-01","terms_accepted":"true","marketing_opt_in":"true"}'),
 ('33333333-3333-3333-3333-333333333333','bob@x.com',now(),   '{"birth_date":"1988-02-02","terms_accepted":"true"}');
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values ('44444444-4444-4444-4444-444444444444','unconfirmed@x.com',null,'{"birth_date":"1990-01-01","terms_accepted":"true"}');
select pg_temp.check('adult signup ok + profile created', (select count(*) from public.profiles)=4);
select pg_temp.check('birth_date NOT stored', (select count(*) from auth.users where raw_user_meta_data ? 'birth_date')=0);
select pg_temp.check('marketing default off', (select marketing_email from public.email_preferences where user_id='33333333-3333-3333-3333-333333333333')=false);
select pg_temp.check('marketing opt-in only when ticked', (select marketing_email from public.email_preferences where user_id='22222222-2222-2222-2222-222222222222')=true);
select pg_temp.check('consent log written', (select count(*) from public.consents where user_id='22222222-2222-2222-2222-222222222222')=3);

-- ---- admin lock ----
select pg_temp.check('cannot make unconfirmed account admin', pg_temp.raises($q$select public.set_owner_admin('unconfirmed@x.com')$q$));
select public.set_owner_admin('owner@x.com');
select pg_temp.check('owner is admin row', (select user_id from public.admin_users)='11111111-1111-1111-1111-111111111111');
select pg_temp.check('direct insert of 2nd admin blocked (even for table owner)', pg_temp.raises($q$insert into public.admin_users(user_id) values ('22222222-2222-2222-2222-222222222222')$q$));
select pg_temp.check('direct delete of admin blocked', pg_temp.raises($q$delete from public.admin_users$q$));
select pg_temp.check('truncate of admin blocked', pg_temp.raises($q$truncate public.admin_users$q$));
select public.set_owner_admin('owner@x.com');
select pg_temp.check('re-running set_owner_admin keeps exactly one admin', (select count(*) from public.admin_users)=1);

-- seed some user data
insert into public.user_documents(user_id,key,data) values
 ('22222222-2222-2222-2222-222222222222','plan','{"secret":"alice"}'),
 ('33333333-3333-3333-3333-333333333333','plan','{"secret":"bob"}');

-- ---- act as alice (authenticated) ----
set role authenticated; select set_config('request.jwt.claims','{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',false);
select pg_temp.check('alice sees only her document', (select count(*) from public.user_documents)=1 and (select data->>'secret' from public.user_documents)='alice');
select pg_temp.check('alice sees only her profile', (select count(*) from public.profiles)=1);
select pg_temp.check('alice cannot read admin_users', pg_temp.raises($q$select * from public.admin_users$q$));
select pg_temp.check('alice cannot read audit_log', pg_temp.raises($q$select * from public.audit_log$q$));
select pg_temp.check('alice cannot read app_settings', pg_temp.raises($q$select * from public.app_settings$q$));
select pg_temp.check('alice is not admin', public.is_admin()=false);
select pg_temp.check('alice cannot insert admin', pg_temp.raises($q$insert into public.admin_users(user_id) values ('22222222-2222-2222-2222-222222222222')$q$));
select pg_temp.check('alice cannot call set_owner_admin', pg_temp.raises($q$select public.set_owner_admin('alice@x.com')$q$));
select pg_temp.check('alice cannot write bobs document (insert)', pg_temp.raises($q$insert into public.user_documents(user_id,key,data) values ('33333333-3333-3333-3333-333333333333','x','{}')$q$));
do $$ begin update public.user_documents set data='{"hacked":1}' where user_id='33333333-3333-3333-3333-333333333333'; perform pg_temp.check('alice update of bobs doc changes 0 rows', not found); end $$;
do $$ begin delete from public.user_documents where user_id='33333333-3333-3333-3333-333333333333'; perform pg_temp.check('alice delete of bobs doc deletes 0 rows', not found); end $$;
select pg_temp.check('alice cannot move her doc to bob (update user_id)', pg_temp.raises($q$update public.user_documents set user_id='33333333-3333-3333-3333-333333333333' where user_id='22222222-2222-2222-2222-222222222222'$q$));
select pg_temp.check('alice can write own document', not pg_temp.raises($q$insert into public.user_documents(user_id,key,data) values ('22222222-2222-2222-2222-222222222222','notes','{"a":1}')$q$));
select pg_temp.check('alice can update own display name', not pg_temp.raises($q$update public.profiles set display_name='Al' where id='22222222-2222-2222-2222-222222222222'$q$));
select pg_temp.check('alice cannot change profile age_confirmed_at', pg_temp.raises($q$update public.profiles set age_confirmed_at=now() where id='22222222-2222-2222-2222-222222222222'$q$));
select pg_temp.check('alice cannot delete profile row', pg_temp.raises($q$delete from public.profiles$q$));
select pg_temp.check('alice cannot rewrite or delete consent history', pg_temp.raises($q$update public.consents set granted=false$q$) and pg_temp.raises($q$delete from public.consents$q$));
select pg_temp.check('alice can add a consent for herself', not pg_temp.raises($q$insert into public.consents(user_id,kind,version,granted) values ('22222222-2222-2222-2222-222222222222','analytics_cookies','1',true)$q$));
select pg_temp.check('alice cannot add consent for bob', pg_temp.raises($q$insert into public.consents(user_id,kind,version,granted) values ('33333333-3333-3333-3333-333333333333','analytics_cookies','1',true)$q$));
select pg_temp.check('alice cannot read bobs unsub token', (select count(*) from public.email_preferences)=1);
select pg_temp.check('alice cannot change her unsub token', pg_temp.raises($q$update public.email_preferences set unsub_token = gen_random_uuid()$q$));
select pg_temp.check('alice export only contains her data', (select (public.export_my_data()->'documents') @> '[{"key":"plan"}]'::jsonb) and not ((select public.export_my_data()::text) like '%bob%'));
select pg_temp.check('alice cannot call unsubscribe_by_token', pg_temp.raises($q$select public.unsubscribe_by_token(gen_random_uuid())$q$));

-- ---- act as the owner/admin ----
select set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',false);
select pg_temp.check('owner is_admin() true', public.is_admin()=true);
select pg_temp.check('admin STILL cannot read other users documents via the API role', (select count(*) from public.user_documents)=0);
reset role;
update public.app_settings set value='true' where key='admin_require_mfa';
set role authenticated; select set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal1"}',false);
select pg_temp.check('MFA required: aal1 admin rejected', public.is_admin()=false);
select set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal2"}',false);
select pg_temp.check('MFA required: aal2 admin accepted', public.is_admin()=true);

-- ---- anonymous ----
reset role; set role anon; select set_config('request.jwt.claims','{"role":"anon"}',false);
select pg_temp.check('anon cannot read documents', pg_temp.raises($q$select * from public.user_documents$q$));
select pg_temp.check('anon cannot read profiles', pg_temp.raises($q$select * from public.profiles$q$));
select pg_temp.check('anon cannot call is_admin', pg_temp.raises($q$select public.is_admin()$q$));
reset role;

-- ---- app documents (docs table) ----
reset role; set role authenticated; select set_config('request.jwt.claims','{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',false);
insert into public.docs(coll,id,data) values ('data/users/22222222-2222-2222-2222-222222222222','core','{"a":1}');
select pg_temp.check('docs: user writes own private doc', (select count(*) from public.docs where coll like 'data/users/2222%')=1);
select pg_temp.check('docs: user cannot write into another user''s private area', pg_temp.raises($q$insert into public.docs(coll,id,data) values ('data/users/33333333-3333-3333-3333-333333333333','core','{}')$q$));
select pg_temp.check('docs: user cannot write a ban', pg_temp.raises($q$insert into public.docs(coll,id,data) values ('bans','x','{}')$q$));
select pg_temp.check('docs: user cannot write another user''s directory entry', pg_temp.raises($q$insert into public.docs(coll,id,data) values ('directory','33333333-3333-3333-3333-333333333333','{}')$q$));
reset role;
insert into public.docs(coll,id,owner,data) values ('bans','22222222-2222-2222-2222-222222222222','11111111-1111-1111-1111-111111111111','{"bannedAt":1}');
set role authenticated; select set_config('request.jwt.claims','{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',false);
select pg_temp.check('ban: banned user cannot write app data', pg_temp.raises($q$insert into public.docs(coll,id,data) values ('data/users/22222222-2222-2222-2222-222222222222','after-ban','{}')$q$));
select pg_temp.check('ban: banned user can still send an appeal', not pg_temp.raises($q$insert into public.docs(coll,id,data) values ('appeals','22222222-2222-2222-2222-222222222222','{"items":{}}')$q$));
reset role; delete from public.docs where coll='bans' and id='22222222-2222-2222-2222-222222222222';
set role authenticated; select set_config('request.jwt.claims','{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',false);
select pg_temp.check('ban: lifted ban restores writing', not pg_temp.raises($q$insert into public.docs(coll,id,data) values ('data/users/22222222-2222-2222-2222-222222222222','after-lift','{}')$q$));
reset role; delete from public.docs where id in ('after-lift') or (coll='appeals' and id='22222222-2222-2222-2222-222222222222');
set role authenticated; select set_config('request.jwt.claims','{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',false);
set role authenticated; select set_config('request.jwt.claims','{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',false);
insert into public.docs(coll,id,data) values ('directory','22222222-2222-2222-2222-222222222222','{"n":"alice"}'), ('appeals','22222222-2222-2222-2222-222222222222','{"items":{}}'), ('chats/22222222-2222-2222-2222-222222222222/logins','k1','{"msgs":[]}');
select pg_temp.check('docs: user writes own directory/appeal/chat docs', (select count(*) from public.docs)=4);
select pg_temp.check('docs: oversize doc refused', pg_temp.raises($q$insert into public.docs(coll,id,data) values ('data/users/22222222-2222-2222-2222-222222222222','big', jsonb_build_object('x', repeat('a',1100000)))$q$));
select pg_temp.check('docs: bad collection path refused', pg_temp.raises($q$insert into public.docs(coll,id,data) values ('data/users/22222222-2222-2222-2222-222222222222/../x','a','{}')$q$));
select pg_temp.check('docs: coll/id cannot be changed', pg_temp.raises($q$update public.docs set id='zzz' where id='core'$q$));
reset role; set role authenticated; select set_config('request.jwt.claims','{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}',false);
select pg_temp.check('docs: another user sees none of alice''s docs', (select count(*) from public.docs)=0);
select pg_temp.check('docs: another user cannot update alice''s doc', pg_temp.affected($q$update public.docs set data='{"hack":1}' where coll like 'data/users/2222%'$q$)=0);
select pg_temp.check('docs: another user cannot delete alice''s doc', pg_temp.affected($q$delete from public.docs where coll like 'data/users/2222%'$q$)=0);
reset role; set role authenticated; select set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal2"}',false);
select pg_temp.check('docs: admin reads directory, appeals and chats', (select count(*) from public.docs)=3);
select pg_temp.check('docs: admin can NOT read private user data', (select count(*) from public.docs where coll like 'data/users/%')=0);
insert into public.docs(coll,id,data) values ('bans','33333333-3333-3333-3333-333333333333','{"reason":"test"}'), ('bans','22222222-2222-2222-2222-222222222222__k1','{"reason":"login"}'), ('bans','55555555-5555-5555-5555-555555555555','{"reason":"other"}');
select pg_temp.check('docs: admin writes bans', (select count(*) from public.docs where coll='bans')=3);
reset role; set role authenticated; select set_config('request.jwt.claims','{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}',false);
select pg_temp.check('docs: a user reads only their own ban', (select count(*) from public.docs where coll='bans')=1);
select pg_temp.check('docs: a banned user cannot delete their ban', pg_temp.affected($q$delete from public.docs where coll='bans'$q$)=0);
reset role; set role authenticated; select set_config('request.jwt.claims','{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',false);
select pg_temp.check('docs: login-scoped ban id (uid__key) visible to that user only', (select count(*) from public.docs where coll='bans')=1);
select pg_temp.check('docs: export includes app documents', jsonb_array_length(public.export_my_data()->'app_documents')=4);
reset role; set role anon; select set_config('request.jwt.claims','{"role":"anon"}',false);
select pg_temp.check('docs: anonymous cannot read', pg_temp.raises($q$select * from public.docs$q$));
reset role;

-- ---- unsubscribe + deletion ----
set role service_role;
select pg_temp.check('unsubscribe by token returns true', public.unsubscribe_by_token((select unsub_token from public.email_preferences where user_id='22222222-2222-2222-2222-222222222222')));
select pg_temp.check('unsubscribe by token turns marketing off + logs it', (select marketing_email from public.email_preferences where user_id='22222222-2222-2222-2222-222222222222')=false and (select count(*) from public.consents where user_id='22222222-2222-2222-2222-222222222222' and kind='marketing_email' and not granted)=1);
select pg_temp.check('unsubscribe with wrong token returns false', public.unsubscribe_by_token(gen_random_uuid())=false);
reset role;
delete from auth.users where id='22222222-2222-2222-2222-222222222222';
select pg_temp.check('deleting an account removes its app documents', (select count(*) from public.docs where owner='22222222-2222-2222-2222-222222222222')=0);
select pg_temp.check('account deletion cascades everywhere', (select count(*) from public.profiles where id='22222222-2222-2222-2222-222222222222')=0 and (select count(*) from public.user_documents where user_id='22222222-2222-2222-2222-222222222222')=0 and (select count(*) from public.consents where user_id='22222222-2222-2222-2222-222222222222')=0 and (select count(*) from public.email_preferences where user_id='22222222-2222-2222-2222-222222222222')=0);
select pg_temp.check('bobs data untouched by that deletion', (select count(*) from public.user_documents where user_id='33333333-3333-3333-3333-333333333333')=1);

select pg_temp.check('docs: oversize document refused', pg_temp.raises($q$insert into public.docs(coll,id,data) values ('data/users/22222222-2222-2222-2222-222222222222','big', jsonb_build_object('x', repeat('a',1600000)))$q$));
set role authenticated; select set_config('request.jwt.claims','{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',false);
select pg_temp.check('docs: write flood refused after 300/min', pg_temp.raises($q$do $d$ begin for i in 1..320 loop insert into public.docs(coll,id,data) values ('data/users/22222222-2222-2222-2222-222222222222','flood','{"a":2}') on conflict (coll,id) do update set data='{"a":3}'; end loop; end $d$$q$));
-- ---- abuse limits (migration 008) ----
reset role;
select pg_temp.check('rl_hit allows up to max then refuses', (select bool_and(r) from (select public.rl_hit('t:a',3,60) r from generate_series(1,3)) q) and not public.rl_hit('t:a',3,60));

-- ---- notifications (migrations 010 + 011) ----
reset role;
select pg_temp.check('push: bad timezone refused', not public.push_upsert('33333333-3333-3333-3333-333333333333','https://fcm.googleapis.com/a','k','a','Mars/Base','{}'));
select pg_temp.check('push: non-object preferences refused', not public.push_upsert('33333333-3333-3333-3333-333333333333','https://fcm.googleapis.com/a','k','a','UTC','[1]'));
select pg_temp.check('push: subscribe ok', public.push_upsert('33333333-3333-3333-3333-333333333333','https://fcm.googleapis.com/a','k','a','UTC',
  format('{"workout":{"on":true,"time":"00:00","days":[0,1,2,3,4,5,6]},"streak":{"on":false}}')::jsonb));
update public.push_subscriptions set prefs = format('{"workout":{"on":true,"time":"%s","days":[0,1,2,3,4,5,6]},"streak":{"on":false}}', to_char((now() at time zone 'UTC') - interval '10 minutes','HH24:MI'))::jsonb;
select pg_temp.check('push: workout reminder due after its time, handed out once per day', (select count(*) from public.push_claim_due() where kind='workout')=1 and (select count(*) from public.push_claim_due())=0);
delete from public.push_sent;
update public.push_subscriptions set prefs='{"workout":{"on":true,"time":"00:00","days":[]}}';
select pg_temp.check('push: not sent on days that are switched off', (select count(*) from public.push_claim_due())=0);
update public.push_subscriptions set prefs=format('{"workout":{"on":false},"meals":{"on":true,"time":"%s"},"water":{"on":false}}', to_char((now() at time zone 'UTC') - interval '10 minutes','HH24:MI'))::jsonb;
select pg_temp.check('push: meals reminder is its own category', (select string_agg(kind,',') from public.push_claim_due())='meals');
delete from public.push_sent;
update public.push_subscriptions set prefs=format('{"workout":{"on":true,"time":"%s"}}', to_char((now() at time zone 'UTC') + interval '2 hours','HH24:MI'))::jsonb where extract(hour from now() at time zone 'UTC') < 21;
select pg_temp.check('push: not sent before its time', (select count(*) from public.push_claim_due())=0 or extract(hour from now() at time zone 'UTC') >= 21);
-- streak nudge: needs the evening window (20:00-22:00 local), so pick a whole-hour zone where it is evening right now
delete from public.push_sent;
update public.push_subscriptions set tz = (select name from pg_catalog.pg_timezone_names where name like 'Etc/GMT%' and extract(hour from now() at time zone name) in (20,21) limit 1),
  prefs = '{"workout":{"on":false},"streak":{"on":true}}';
select pg_temp.check('streak: nothing to protect without recent workouts', (select count(*) from public.push_claim_due())=0);
delete from public.push_sent;
insert into public.docs(coll,id,owner,data) values ('data/users/33333333-3333-3333-3333-333333333333','s_old','33333333-3333-3333-3333-333333333333', jsonb_build_object('endedAt', (extract(epoch from now() - interval '26 hours')*1000)::bigint));
select pg_temp.check('streak: nudge when trained recently but not today', (select string_agg(kind,',') from public.push_claim_due())='streak');
delete from public.push_sent;
insert into public.docs(coll,id,owner,data) values ('data/users/33333333-3333-3333-3333-333333333333','s_today','33333333-3333-3333-3333-333333333333', jsonb_build_object('endedAt', (extract(epoch from now() - interval '5 minutes')*1000)::bigint));
select pg_temp.check('streak: no nudge once today has a workout', (select count(*) from public.push_claim_due())=0);
insert into public.docs(coll,id,owner,data) values ('data/users/33333333-3333-3333-3333-333333333333','s_junk','33333333-3333-3333-3333-333333333333','{"endedAt":"banana"}');
select pg_temp.check('streak: garbage in a workout record cannot break the sender', not pg_temp.raises($q$select * from public.push_claim_due()$q$));
delete from public.docs where coll like 'data/users/3333%';
update public.push_subscriptions set tz='UTC';
select public.push_result(id,false,true) from public.push_subscriptions;
select pg_temp.check('push: gone subscription is deleted', (select count(*) from public.push_subscriptions)=0);
select pg_temp.check('push: max 5 per person', (select count(*) filter (where public.push_upsert('33333333-3333-3333-3333-333333333333','https://fcm.googleapis.com/m'||g,'k','a','UTC','{}')) from generate_series(1,7) g)=5);
-- events: ban, appeal decision, new appeal
delete from public.push_outbox;
insert into public.docs(coll,id,owner,data) values ('bans','33333333-3333-3333-3333-333333333333__zz','11111111-1111-1111-1111-111111111111','{"bannedAt":1}');
select pg_temp.check('events: a ban notifies the banned person', (select count(*) from public.push_outbox where user_id='33333333-3333-3333-3333-333333333333' and title like '%suspended%')=1);
update public.docs set data='{"bannedAt":1,"appeal":{"status":"accepted","note":"ok"}}' where coll='bans' and id='33333333-3333-3333-3333-333333333333__zz';
select pg_temp.check('events: an appeal decision notifies them', (select count(*) from public.push_outbox where title like '%appeal was accepted%')=1);
select pg_temp.check('events: queued notifications reach their devices once', (select count(*) from public.push_claim_outbox())>=1 and (select count(*) from public.push_claim_outbox())=0);
delete from public.docs where coll='bans' and id='33333333-3333-3333-3333-333333333333__zz';
select pg_temp.check('events: garbage ban ids never break saving', not pg_temp.raises($q$insert into public.docs(coll,id,owner,data) values ('bans','not-a-uuid','11111111-1111-1111-1111-111111111111','{}')$q$));
delete from public.docs where id='not-a-uuid';
set role authenticated; select set_config('request.jwt.claims','{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}',false);
select pg_temp.check('push: users cannot read push tables or call push functions', pg_temp.raises($q$select * from public.push_subscriptions$q$) and pg_temp.raises($q$select * from public.push_outbox$q$) and pg_temp.raises($q$select * from public.push_claim_due()$q$));
reset role;
delete from public.push_subscriptions; delete from public.push_outbox;
set role authenticated;
select pg_temp.check('anon-style users cannot call rl_hit', pg_temp.raises($q$select public.rl_hit('x',1,60)$q$));
select pg_temp.check('users cannot read rate_hits', pg_temp.raises($q$select * from public.rate_hits$q$));
reset role;

select case when pass then 'PASS' else 'FAIL' end as r, name from results order by pass, name;
select count(*) filter (where pass) as passed, count(*) filter (where not pass) as failed from results;
