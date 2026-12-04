-- Auth invokes this function through its existing trigger. Client roles do not
-- need permission to invoke the SECURITY DEFINER function directly.
revoke execute on function public.create_profile_for_new_user()
  from public, anon, authenticated;
