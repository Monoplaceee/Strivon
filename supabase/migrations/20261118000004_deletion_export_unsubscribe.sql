-- =============================================================================
-- 004  EXPORT, DELETION SUPPORT, ONE-CLICK UNSUBSCRIBE
-- =============================================================================

-- A user can download everything we hold about them (GDPR Art. 15 / 20). Runs as the caller, so RLS applies.
create or replace function public.export_my_data() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'exported_at',       now(),
    'profile',           (select to_jsonb(p) from public.profiles p where p.id = (select auth.uid())),
    'email_preferences', (select jsonb_build_object('marketing_email', e.marketing_email, 'updated_at', e.updated_at)
                            from public.email_preferences e where e.user_id = (select auth.uid())),
    'consents',          coalesce((select jsonb_agg(to_jsonb(c) order by c.created_at) from public.consents c where c.user_id = (select auth.uid())), '[]'::jsonb),
    'documents',         coalesce((select jsonb_agg(jsonb_build_object('key', d.key, 'data', d.data, 'updated_at', d.updated_at)) from public.user_documents d where d.user_id = (select auth.uid())), '[]'::jsonb)
  )
$$;
revoke all on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;

-- One-click unsubscribe (RFC 8058). Called by the /api/unsubscribe route with the service role.
-- It needs no login: the secret token in the e-mail link is the proof.
create or replace function public.unsubscribe_by_token(tok uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  update public.email_preferences set marketing_email = false where unsub_token = tok and marketing_email;
  get diagnostics n = row_count;
  if n > 0 then
    insert into public.consents(user_id, kind, version, granted)
      select user_id, 'marketing_email', 'unsubscribe-link', false from public.email_preferences where unsub_token = tok;
  end if;
  return exists(select 1 from public.email_preferences where unsub_token = tok);
end $$;
revoke all on function public.unsubscribe_by_token(uuid) from public, anon, authenticated;
grant  execute on function public.unsubscribe_by_token(uuid) to service_role;

-- Account deletion is done by the /api/account/delete route with auth.admin.deleteUser().
-- Every table above references auth.users(id) ON DELETE CASCADE, so profiles, documents, consents and
-- e-mail preferences disappear with the account. audit_log keeps only a salted hash, no personal data.
