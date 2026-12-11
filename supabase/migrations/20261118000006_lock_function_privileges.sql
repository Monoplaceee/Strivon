-- Supabase grants EXECUTE on new functions to anon/authenticated by default. Lock down everything except what the app calls.
revoke all on function public.after_user_created()   from public, anon, authenticated;
revoke all on function public.before_user_created()  from public, anon, authenticated;
revoke all on function public.guard_admin_users()    from public, anon, authenticated;
revoke all on function public.guard_admin_truncate() from public, anon, authenticated;
revoke all on function public.touch_updated_at()     from public, anon, authenticated;
revoke all on function public.docs_guard()           from public, anon, authenticated;
revoke all on function public.set_owner_admin(text)  from public, anon, authenticated;
revoke all on function public.unsubscribe_by_token(uuid) from public, anon, authenticated;
revoke all on function public.is_admin()             from public, anon;
revoke all on function public.export_my_data()       from public, anon;
revoke all on function public.docs_user_may_write(text, text) from public, anon;
grant execute on function public.is_admin(), public.export_my_data(), public.docs_user_may_write(text, text) to authenticated;
grant execute on function public.unsubscribe_by_token(uuid) to service_role;
