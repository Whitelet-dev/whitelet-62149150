ALTER TABLE public.profiles ADD COLUMN avatar_blook_id text REFERENCES public.blooks(id);
CREATE TABLE public.player_stats (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  coins_collected bigint NOT NULL DEFAULT 0 CHECK (coins_collected >= 0),
  packs_opened jsonb NOT NULL DEFAULT '{}'::jsonb,
  tracking_since timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.player_stats TO authenticated;
GRANT ALL ON public.player_stats TO service_role;
ALTER TABLE public.player_stats ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players see their own stats" ON public.player_stats FOR SELECT TO authenticated USING (auth.uid() = user_id);
INSERT INTO public.player_stats (user_id) SELECT id FROM public.profiles;

CREATE FUNCTION public.validate_profile_blook() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.avatar_blook_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.player_blooks WHERE user_id = NEW.id AND blook_id = NEW.avatar_blook_id AND quantity > 0
  ) THEN RAISE EXCEPTION 'Choose a blook you own'; END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER validate_profile_blook BEFORE INSERT OR UPDATE OF avatar_blook_id ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.validate_profile_blook();
REVOKE EXECUTE ON FUNCTION public.validate_profile_blook() FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.track_collected_coins() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE gained bigint;
BEGIN
  IF TG_OP = 'INSERT' THEN gained := NEW.tokens; ELSE gained := greatest(NEW.tokens::bigint - OLD.tokens, 0); END IF;
  INSERT INTO public.player_stats AS s (user_id, coins_collected) VALUES (NEW.user_id, gained)
  ON CONFLICT (user_id) DO UPDATE SET coins_collected = s.coins_collected + gained;
  RETURN NEW;
END;
$$;
CREATE TRIGGER track_collected_coins AFTER INSERT OR UPDATE OF tokens ON public.wallets FOR EACH ROW EXECUTE FUNCTION public.track_collected_coins();
REVOKE EXECUTE ON FUNCTION public.track_collected_coins() FROM PUBLIC, anon, authenticated;

DO $migration$
DECLARE definition text;
BEGIN
  SELECT pg_get_functiondef('public.open_box(text)'::regprocedure) INTO definition;
  IF position('RETURN QUERY SELECT _picked, _tokens, (_qty = 1);' in definition) = 0 THEN
    RAISE EXCEPTION 'Unexpected open_box definition';
  END IF;
  definition := replace(definition, 'RETURN QUERY SELECT _picked, _tokens, (_qty = 1);', $patch$
  INSERT INTO public.player_stats AS s (user_id, packs_opened)
  VALUES (_uid, jsonb_build_object(_box_id, 1))
  ON CONFLICT (user_id) DO UPDATE SET packs_opened = jsonb_set(
    s.packs_opened, ARRAY[_box_id], to_jsonb(coalesce((s.packs_opened ->> _box_id)::bigint, 0) + 1)
  );
  RETURN QUERY SELECT _picked, _tokens, (_qty = 1);
  $patch$);
  EXECUTE definition;
END;
$migration$;