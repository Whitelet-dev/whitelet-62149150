ALTER TABLE public.profiles ADD COLUMN avatar_image_path text;
ALTER TABLE public.chat_messages ADD COLUMN avatar_image_path text;

COMMENT ON COLUMN public.profiles.avatar_image_path IS 'Private profile-pictures storage object path owned by this player.';
COMMENT ON COLUMN public.chat_messages.avatar_image_path IS 'Snapshot of the sender profile picture path when the message was posted.';

CREATE TABLE public.badges (
  id text PRIMARY KEY,
  name text NOT NULL,
  how_to_get text NOT NULL,
  art_key text NOT NULL UNIQUE,
  unlock_metric text,
  unlock_threshold bigint,
  sort_order integer NOT NULL DEFAULT 0,
  CONSTRAINT badge_unlock_rule CHECK (
    (unlock_metric IS NULL AND unlock_threshold IS NULL)
    OR (unlock_metric IN ('coins_collected', 'packs_opened', 'blooks_owned', 'messages_sent') AND unlock_threshold > 0)
  )
);
GRANT SELECT ON public.badges TO authenticated;
GRANT ALL ON public.badges TO service_role;
ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed in players can see every badge" ON public.badges FOR SELECT TO authenticated USING (true);

CREATE TABLE public.player_badges (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  badge_id text NOT NULL REFERENCES public.badges(id) ON DELETE CASCADE,
  earned_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, badge_id)
);
GRANT SELECT ON public.player_badges TO authenticated;
GRANT ALL ON public.player_badges TO service_role;
ALTER TABLE public.player_badges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed in players can see earned chat badges" ON public.player_badges FOR SELECT TO authenticated USING (true);

CREATE OR REPLACE FUNCTION public.validate_profile_image()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  IF NEW.avatar_image_path IS NOT NULL AND (
    length(NEW.avatar_image_path) > 200
    OR NEW.avatar_image_path NOT LIKE NEW.id::text || '/%'
  ) THEN
    RAISE EXCEPTION 'Choose a profile picture from your own uploads';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER validate_profile_image_before_save
BEFORE INSERT OR UPDATE OF avatar_image_path ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.validate_profile_image();

CREATE OR REPLACE FUNCTION public.chat_send(_body text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE p public.profiles; message_id uuid; clean text := btrim(_body);
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Log in first'; END IF;
 IF clean IS NULL OR char_length(clean) < 1 OR char_length(clean) > 1000 THEN RAISE EXCEPTION 'Messages must contain 1 to 1000 characters'; END IF;
 SELECT * INTO p FROM public.profiles WHERE id = auth.uid() FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Player not found'; END IF;
 IF EXISTS(SELECT 1 FROM public.chat_mutes WHERE user_id = auth.uid() AND active) THEN RAISE EXCEPTION 'You are muted. An admin must unmute you before you can send messages.'; END IF;
 IF EXISTS(SELECT 1 FROM public.chat_messages WHERE user_id = auth.uid() AND created_at > now() - interval '1 second') THEN RAISE EXCEPTION 'Wait a second before sending another message'; END IF;
 INSERT INTO public.chat_messages(user_id, username, avatar_blook_id, avatar_image_path, body) VALUES(p.id, p.username, p.avatar_blook_id, p.avatar_image_path, clean) RETURNING id INTO message_id;
 RETURN message_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_give_badge(_username text, _badge_id text)
RETURNS TABLE(player_username text, badge_name text, newly_awarded boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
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

  SELECT b.name INTO _badge FROM public.badges b WHERE b.id = _badge_id;
  IF _badge IS NULL THEN
    RAISE EXCEPTION 'That badge does not exist';
  END IF;

  SELECT EXISTS (SELECT 1 FROM public.player_badges WHERE user_id = _target AND badge_id = _badge_id) INTO _already;
  INSERT INTO public.player_badges (user_id, badge_id) VALUES (_target, _badge_id) ON CONFLICT DO NOTHING;
  RETURN QUERY SELECT _name, _badge, NOT _already;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.admin_give_badge(text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_give_badge(text, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.sync_automatic_badges(_player uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  _coins bigint := 0;
  _packs bigint := 0;
  _blooks bigint := 0;
  _messages bigint := 0;
BEGIN
  SELECT COALESCE(s.coins_collected, 0) INTO _coins FROM public.player_stats s WHERE s.user_id = _player;
  SELECT COALESCE(SUM(value::bigint), 0) INTO _packs
  FROM public.player_stats s CROSS JOIN LATERAL jsonb_each_text(s.packs_opened)
  WHERE s.user_id = _player;
  SELECT COALESCE(SUM(pb.quantity), 0) INTO _blooks FROM public.player_blooks pb WHERE pb.user_id = _player;
  SELECT COUNT(*) INTO _messages FROM public.chat_messages cm WHERE cm.user_id = _player;

  INSERT INTO public.player_badges (user_id, badge_id)
  SELECT _player, b.id
  FROM public.badges b
  WHERE b.unlock_metric IS NOT NULL AND CASE b.unlock_metric
    WHEN 'coins_collected' THEN _coins
    WHEN 'packs_opened' THEN _packs
    WHEN 'blooks_owned' THEN _blooks
    WHEN 'messages_sent' THEN _messages
    ELSE 0
  END >= b.unlock_threshold
  ON CONFLICT DO NOTHING;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.sync_automatic_badges(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_automatic_badges(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.sync_my_badges()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Log in first'; END IF;
  PERFORM public.sync_automatic_badges(auth.uid());
END;
$$;
REVOKE EXECUTE ON FUNCTION public.sync_my_badges() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.sync_my_badges() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.sync_badges_after_stats()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  PERFORM public.sync_automatic_badges(NEW.user_id);
  RETURN NEW;
END;
$$;

CREATE TRIGGER sync_badges_after_stats_change
AFTER INSERT OR UPDATE OF coins_collected, packs_opened ON public.player_stats
FOR EACH ROW EXECUTE FUNCTION public.sync_badges_after_stats();

CREATE TRIGGER sync_badges_after_blook_change
AFTER INSERT OR UPDATE OF quantity ON public.player_blooks
FOR EACH ROW EXECUTE FUNCTION public.sync_badges_after_stats();

CREATE TRIGGER sync_badges_after_message
AFTER INSERT ON public.chat_messages
FOR EACH ROW EXECUTE FUNCTION public.sync_badges_after_stats();

CREATE TRIGGER notify_chat_when_badge_earned
AFTER INSERT ON public.player_badges
REFERENCING NEW TABLE AS new_rows
FOR EACH STATEMENT EXECUTE FUNCTION public.notify_chat_change();

CREATE POLICY "Signed in players can view profile pictures"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'profile-pictures');

CREATE POLICY "Players can upload their own profile picture"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'profile-pictures' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Players can replace their own profile picture"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'profile-pictures' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'profile-pictures' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Players can remove their own profile picture"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'profile-pictures' AND (storage.foldername(name))[1] = auth.uid()::text);