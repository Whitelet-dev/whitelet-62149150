CREATE TABLE public.pending_admins (
  username text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.pending_admins TO service_role;
ALTER TABLE public.pending_admins ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.grant_pending_admin()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.pending_admins pa WHERE lower(pa.username) = lower(NEW.username)) THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT (user_id, role) DO NOTHING;
    DELETE FROM public.pending_admins pa WHERE lower(pa.username) = lower(NEW.username);
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.grant_pending_admin() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_profile_created_grant_admin
AFTER INSERT ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.grant_pending_admin();