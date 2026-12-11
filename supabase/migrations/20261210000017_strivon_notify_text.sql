-- STRIVON rebrand: only the push-notification wording changes. No tables, columns or triggers are touched.
CREATE OR REPLACE FUNCTION public.docs_notify()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare target uuid; st text; old_st text; n_new int; n_old int;
begin
  if new.coll = 'bans' then
    if new.id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' then target := substr(new.id, 1, 36)::uuid; else return new; end if;
    st := new.data #>> '{appeal,status}';
    if tg_op = 'INSERT' then
      insert into public.push_outbox (user_id, title, body) values (target, 'Your account was suspended', 'Open STRIVON to see why and to send an appeal.');
    elsif st in ('accepted', 'rejected') and st is distinct from (old.data #>> '{appeal,status}') then
      insert into public.push_outbox (user_id, title, body) values (target, case st when 'accepted' then 'Your appeal was accepted' else 'Your appeal was reviewed' end, 'Open STRIVON to read the owner''s note.');
    end if;
  elsif new.coll = 'appeals' then
    n_new := (select count(*) from jsonb_object_keys(case when jsonb_typeof(new.data -> 'items') = 'object' then new.data -> 'items' else '{}'::jsonb end));
    n_old := case when tg_op = 'UPDATE' then (select count(*) from jsonb_object_keys(case when jsonb_typeof(old.data -> 'items') = 'object' then old.data -> 'items' else '{}'::jsonb end)) else 0 end;
    if n_new > n_old then
      insert into public.push_outbox (user_id, title, body) select a.user_id, 'New appeal waiting', 'Someone you banned sent an appeal. Open the admin panel to review it.' from public.admin_users a;
    end if;
  end if;
  return new;
exception when others then
  return new;
end $function$;
