DROP TRIGGER IF EXISTS on_profile_created_grant_admin ON public.profiles;
DROP FUNCTION IF EXISTS public.grant_pending_admin();
COMMENT ON TABLE public.pending_admins IS 'DEPRECATED: admin invites by username are no longer honored; grant admin directly in user_roles';

DROP POLICY IF EXISTS "Signed-in players can view profiles" ON public.profiles;
CREATE POLICY "Players can view their own profile"
ON public.profiles FOR SELECT TO authenticated
USING (auth.uid() = id);