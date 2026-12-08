ALTER TABLE public.badges DROP CONSTRAINT badge_unlock_rule;
ALTER TABLE public.badges ADD CONSTRAINT badge_unlock_rule CHECK (
  (unlock_metric IS NULL AND unlock_threshold IS NULL)
  OR (unlock_metric IN ('coins_collected', 'packs_opened', 'blooks_owned', 'messages_sent', 'account_age_days') AND unlock_threshold > 0)
);

INSERT INTO public.badges (id, name, how_to_get, art_key, sort_order, unlock_metric, unlock_threshold) VALUES
  ('moderator', 'Moderator', 'Awarded by Staff', 'badge:moderator', 1, NULL, NULL),
  ('silly-moderator', 'Silly Moderator', 'Awarded by Owner', 'badge:silly-moderator', 2, NULL, NULL),
  ('admin', 'Admin', 'Awarded by Staff', 'badge:admin', 3, NULL, NULL),
  ('silly-admin', 'Silly Admin', 'Awarded by Owner', 'badge:silly-admin', 4, NULL, NULL),
  ('owner', 'Owner', 'Be the Owner', 'badge:owner', 5, NULL, NULL),
  ('co-owner', 'Co-Owner', 'Be the Co-Owner', 'badge:co-owner', 6, NULL, NULL),
  ('whitelet-plus', 'Whitelet+', 'Get Whitelet+', 'badge:whitelet-plus', 7, NULL, NULL),
  ('developer', 'Developer', 'Awarded by Staff', 'badge:developer', 8, NULL, NULL),
  ('developer-v2', 'Developer v2', 'Awarded by Staff', 'badge:developer-v2', 9, NULL, NULL),
  ('artist', 'Artist', 'Make art', 'badge:artist', 10, NULL, NULL),
  ('pack-artist', 'Pack Artist', 'Make only packs', 'badge:pack-artist', 11, NULL, NULL),
  ('orange', 'Orange.', 'Be orange', 'badge:orange', 12, NULL, NULL),
  ('recognized', 'Recognized', 'Be well known', 'badge:recognized', 13, NULL, NULL),
  ('one-month', 'One Month', 'Play for 1 month', 'badge:one-month', 14, 'account_age_days', 30),
  ('three-months', 'Three Months', 'Play for 3 months', 'badge:three-months', 15, 'account_age_days', 90),
  ('six-months', 'Six Months', 'Play for 6 months', 'badge:six-months', 16, 'account_age_days', 180),
  ('nine-months', 'Nine Months', 'Play for 9 months', 'badge:nine-months', 17, 'account_age_days', 270),
  ('one-year', 'One Year', 'Play for 1 year', 'badge:one-year', 18, 'account_age_days', 365),
  ('original', 'Original', 'Played before the site was made', 'badge:original', 19, NULL, NULL),
  ('content-creator', 'Content Creator', 'Make content about Whitelet', 'badge:content-creator', 20, NULL, NULL),
  ('veteran', 'Veteran', 'Played site while it was in beta', 'badge:veteran', 21, NULL, NULL),
  ('picklet', 'Picklet', 'Come from Picklet', 'badge:picklet', 22, NULL, NULL),
  ('pride', 'Pride', 'Participate in Pride Event', 'badge:pride', 23, NULL, NULL),
  ('iblooket-artist', 'iBlooket Artist', 'Make art that''s in iBlooket', 'badge:iblooket-artist', 24, NULL, NULL),
  ('epic-iblooket-artist', 'Epic iBlooket Artist', 'Make 5 packs that are epic', 'badge:epic-iblooket-artist', 25, NULL, NULL),
  ('featured-iblooket-artist', 'Featured iBlooket Artist', 'Make 5 packs that are featured', 'badge:featured-iblooket-artist', 26, NULL, NULL)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  how_to_get = EXCLUDED.how_to_get,
  art_key = EXCLUDED.art_key,
  sort_order = EXCLUDED.sort_order,
  unlock_metric = EXCLUDED.unlock_metric,
  unlock_threshold = EXCLUDED.unlock_threshold;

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
  _account_age bigint := 0;
BEGIN
  SELECT COALESCE(s.coins_collected, 0) INTO _coins FROM public.player_stats s WHERE s.user_id = _player;
  SELECT COALESCE(SUM(value::bigint), 0) INTO _packs
  FROM public.player_stats s CROSS JOIN LATERAL jsonb_each_text(s.packs_opened)
  WHERE s.user_id = _player;
  SELECT COALESCE(SUM(pb.quantity), 0) INTO _blooks FROM public.player_blooks pb WHERE pb.user_id = _player;
  SELECT COUNT(*) INTO _messages FROM public.chat_messages cm WHERE cm.user_id = _player;
  SELECT GREATEST(0, CURRENT_DATE - p.created_at::date) INTO _account_age FROM public.profiles p WHERE p.id = _player;

  INSERT INTO public.player_badges (user_id, badge_id)
  SELECT _player, b.id
  FROM public.badges b
  WHERE b.unlock_metric IS NOT NULL AND CASE b.unlock_metric
    WHEN 'coins_collected' THEN _coins
    WHEN 'packs_opened' THEN _packs
    WHEN 'blooks_owned' THEN _blooks
    WHEN 'messages_sent' THEN _messages
    WHEN 'account_age_days' THEN _account_age
    ELSE 0
  END >= b.unlock_threshold
  ON CONFLICT DO NOTHING;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.sync_automatic_badges(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_automatic_badges(uuid) TO service_role;