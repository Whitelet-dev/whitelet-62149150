CREATE OR REPLACE FUNCTION public.current_user_has_role(_role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT public.has_role(auth.uid(), _role)
$function$;

REVOKE EXECUTE ON FUNCTION public.current_user_has_role(public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_user_has_role(public.app_role) TO authenticated, service_role;

DROP POLICY "Players read own mute and admins read all" ON public.chat_mutes;
CREATE POLICY "Players read own mute and admins read all"
ON public.chat_mutes
FOR SELECT
TO authenticated
USING (user_id = (select auth.uid()) OR (select public.current_user_has_role('admin')));

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO service_role;

CREATE OR REPLACE FUNCTION public.admin_give_tokens(_username text, _amount integer)
RETURNS TABLE(player_username text, tokens_now integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
#variable_conflict use_column
DECLARE
  _target uuid;
  _name text;
  _tokens integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins can do that' USING ERRCODE = '42501';
  END IF;
  IF _amount IS NULL OR _amount < 1 OR _amount > 1000000 THEN
    RAISE EXCEPTION 'Amount must be between 1 and 1,000,000';
  END IF;

  SELECT p.id, p.username INTO _target, _name
  FROM public.profiles p WHERE lower(p.username) = lower(btrim(_username));
  IF _target IS NULL THEN
    RAISE EXCEPTION 'No player called "%"', btrim(_username);
  END IF;
  IF _target = auth.uid() THEN
    RAISE EXCEPTION 'Choose another player, not yourself';
  END IF;

  INSERT INTO public.wallets (user_id) VALUES (_target) ON CONFLICT (user_id) DO NOTHING;
  UPDATE public.wallets w
  SET tokens = least(w.tokens::bigint + _amount, 2000000000)::integer, updated_at = now()
  WHERE w.user_id = _target
  RETURNING w.tokens INTO _tokens;

  RETURN QUERY SELECT _name, _tokens;
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_give_blook(_username text, _blook_id text, _quantity integer)
RETURNS TABLE(player_username text, blook_name text, quantity_now integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
#variable_conflict use_column
DECLARE
  _target uuid;
  _name text;
  _blook text;
  _qty integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins can do that' USING ERRCODE = '42501';
  END IF;
  IF _quantity IS NULL OR _quantity < 1 OR _quantity > 1000 THEN
    RAISE EXCEPTION 'Quantity must be between 1 and 1,000';
  END IF;

  SELECT p.id, p.username INTO _target, _name
  FROM public.profiles p WHERE lower(p.username) = lower(btrim(_username));
  IF _target IS NULL THEN
    RAISE EXCEPTION 'No player called "%"', btrim(_username);
  END IF;
  IF _target = auth.uid() THEN
    RAISE EXCEPTION 'Choose another player, not yourself';
  END IF;

  SELECT b.name INTO _blook FROM public.blooks b WHERE b.id = _blook_id;
  IF _blook IS NULL THEN
    RAISE EXCEPTION 'That blook does not exist';
  END IF;

  INSERT INTO public.player_blooks AS pb (user_id, blook_id, quantity)
  VALUES (_target, _blook_id, _quantity)
  ON CONFLICT (user_id, blook_id) DO UPDATE SET quantity = least(pb.quantity::bigint + _quantity, 2000000000)::integer
  RETURNING pb.quantity INTO _qty;

  RETURN QUERY SELECT _name, _blook, _qty;
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_give_badge(_username text, _badge_id text)
RETURNS TABLE(player_username text, badge_name text, newly_awarded boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _target uuid;
  _name text;
  _badge text;
  _already boolean;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins can do that' USING ERRCODE = '42501';
  END IF;

  SELECT p.id, p.username INTO _target, _name
  FROM public.profiles p WHERE lower(p.username) = lower(btrim(_username));
  IF _target IS NULL THEN
    RAISE EXCEPTION 'No player called "%"', btrim(_username);
  END IF;
  IF _target = auth.uid() THEN
    RAISE EXCEPTION 'Choose another player, not yourself';
  END IF;

  SELECT b.name INTO _badge FROM public.badges b WHERE b.id = _badge_id;
  IF _badge IS NULL THEN
    RAISE EXCEPTION 'That badge does not exist';
  END IF;

  SELECT EXISTS (SELECT 1 FROM public.player_badges WHERE user_id = _target AND badge_id = _badge_id) INTO _already;
  INSERT INTO public.player_badges (user_id, badge_id) VALUES (_target, _badge_id) ON CONFLICT DO NOTHING;
  RETURN QUERY SELECT _name, _badge, NOT _already;
END;
$function$;

CREATE OR REPLACE FUNCTION public.chat_online_count()
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT CASE WHEN auth.uid() IS NULL THEN 0 ELSE (
    SELECT count(*)::integer FROM public.player_activity
    WHERE last_seen_at > now() - interval '75 seconds'
  ) END
$function$;

REVOKE EXECUTE ON FUNCTION public.chat_online_count() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.chat_online_count() TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.chat_online_players() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.chat_online_players() TO service_role;

CREATE OR REPLACE FUNCTION public.protect_profile_created_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Account creation date cannot be changed';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER profiles_protect_created_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.protect_profile_created_at();

DROP POLICY "Signed in players can see earned chat badges" ON public.player_badges;
CREATE POLICY "Players see their own badges"
ON public.player_badges
FOR SELECT
TO authenticated
USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.chat_visible_badges()
RETURNS TABLE(user_id uuid, badge_id text, earned_at timestamp with time zone)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT pb.user_id, pb.badge_id, pb.earned_at
  FROM public.player_badges pb
  WHERE EXISTS (
    SELECT 1 FROM public.chat_messages cm
    WHERE cm.user_id = pb.user_id AND cm.deleted_at IS NULL
  )
$function$;

REVOKE EXECUTE ON FUNCTION public.chat_visible_badges() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.chat_visible_badges() TO authenticated, service_role;

DROP POLICY "Signed in players can view profile pictures" ON storage.objects;
CREATE POLICY "Players can view their own profile pictures"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'profile-pictures'::text
  AND (storage.foldername(name))[1] = (select auth.uid())::text
);
