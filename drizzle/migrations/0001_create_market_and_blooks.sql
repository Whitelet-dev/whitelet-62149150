CREATE TABLE public.boxes (
  id text PRIMARY KEY,
  name text NOT NULL,
  price integer NOT NULL CHECK (price > 0),
  hue integer NOT NULL DEFAULT 0,
  sort_order integer NOT NULL DEFAULT 0
);
GRANT SELECT ON public.boxes TO anon, authenticated;
GRANT ALL ON public.boxes TO service_role;
ALTER TABLE public.boxes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can see boxes" ON public.boxes FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.blooks (
  id text PRIMARY KEY,
  box_id text NOT NULL REFERENCES public.boxes(id) ON DELETE CASCADE,
  name text NOT NULL,
  rarity text NOT NULL CHECK (rarity IN ('uncommon','rare','epic','legendary','chroma')),
  weight integer NOT NULL CHECK (weight > 0),
  hue integer NOT NULL DEFAULT 0,
  feature text NOT NULL DEFAULT 'plain',
  sort_order integer NOT NULL DEFAULT 0
);
CREATE INDEX blooks_box_id_idx ON public.blooks(box_id);
GRANT SELECT ON public.blooks TO anon, authenticated;
GRANT ALL ON public.blooks TO service_role;
ALTER TABLE public.blooks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can see blooks" ON public.blooks FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.wallets (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  tokens integer NOT NULL DEFAULT 500 CHECK (tokens >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.wallets TO authenticated;
GRANT ALL ON public.wallets TO service_role;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players see their own wallet" ON public.wallets FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.player_blooks (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blook_id text NOT NULL REFERENCES public.blooks(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity >= 0),
  first_unlocked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, blook_id)
);
GRANT SELECT ON public.player_blooks TO authenticated;
GRANT ALL ON public.player_blooks TO service_role;
ALTER TABLE public.player_blooks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players see their own blooks" ON public.player_blooks FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.create_wallet_for_profile()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.wallets (user_id) VALUES (NEW.id) ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.create_wallet_for_profile() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_profile_created_wallet
AFTER INSERT ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.create_wallet_for_profile();

INSERT INTO public.wallets (user_id) SELECT id FROM public.profiles ON CONFLICT (user_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.open_box(_box_id text)
RETURNS TABLE (blook_id text, tokens_left integer, is_new boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
DECLARE
  _uid uuid := auth.uid();
  _price integer;
  _tokens integer;
  _total integer;
  _roll integer;
  _picked text;
  _qty integer;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Not signed in' USING ERRCODE = '28000';
  END IF;

  SELECT b.price INTO _price FROM public.boxes b WHERE b.id = _box_id;
  IF _price IS NULL THEN
    RAISE EXCEPTION 'That box does not exist';
  END IF;

  INSERT INTO public.wallets (user_id) VALUES (_uid) ON CONFLICT (user_id) DO NOTHING;
  SELECT w.tokens INTO _tokens FROM public.wallets w WHERE w.user_id = _uid FOR UPDATE;
  IF _tokens < _price THEN
    RAISE EXCEPTION 'Not enough tokens';
  END IF;

  SELECT sum(bl.weight) INTO _total FROM public.blooks bl WHERE bl.box_id = _box_id;
  IF _total IS NULL OR _total <= 0 THEN
    RAISE EXCEPTION 'That box is empty';
  END IF;
  _roll := floor(random() * _total)::integer;

  SELECT c.id INTO _picked
  FROM (
    SELECT bl.id, sum(bl.weight) OVER (ORDER BY bl.sort_order, bl.id) AS cum
    FROM public.blooks bl WHERE bl.box_id = _box_id
  ) c
  WHERE c.cum > _roll
  ORDER BY c.cum
  LIMIT 1;

  UPDATE public.wallets w SET tokens = w.tokens - _price, updated_at = now()
  WHERE w.user_id = _uid
  RETURNING w.tokens INTO _tokens;

  INSERT INTO public.player_blooks AS pb (user_id, blook_id) VALUES (_uid, _picked)
  ON CONFLICT (user_id, blook_id) DO UPDATE SET quantity = pb.quantity + 1
  RETURNING pb.quantity INTO _qty;

  RETURN QUERY SELECT _picked, _tokens, (_qty = 1);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.open_box(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.open_box(text) TO authenticated;

INSERT INTO public.boxes (id, name, price, hue, sort_order) VALUES
  ('critter', 'Critter Box', 20, 145, 1),
  ('snack', 'Snack Box', 25, 45, 2),
  ('space', 'Space Box', 30, 285, 3);

INSERT INTO public.blooks (id, box_id, name, rarity, weight, hue, feature, sort_order) VALUES
  ('pebble-pup', 'critter', 'Pebble Pup', 'uncommon', 280, 60, 'ears', 1),
  ('moss-mouse', 'critter', 'Moss Mouse', 'uncommon', 280, 140, 'ears', 2),
  ('dusty-duck', 'critter', 'Dusty Duck', 'uncommon', 280, 95, 'beak', 3),
  ('puddle-frog', 'critter', 'Puddle Frog', 'rare', 110, 155, 'plain', 4),
  ('snowy-owl', 'critter', 'Snowy Owl', 'epic', 40, 230, 'beak', 5),
  ('golden-fox', 'critter', 'Golden Fox', 'legendary', 10, 75, 'crown', 6),
  ('toasty', 'snack', 'Toasty', 'uncommon', 280, 65, 'plain', 1),
  ('jelly-bean', 'snack', 'Jelly Bean', 'uncommon', 280, 350, 'plain', 2),
  ('pretzel-pal', 'snack', 'Pretzel Pal', 'uncommon', 280, 50, 'bow', 3),
  ('sushi-roll', 'snack', 'Sushi Roll', 'rare', 110, 20, 'bow', 4),
  ('cupcake-queen', 'snack', 'Cupcake Queen', 'epic', 40, 330, 'crown', 5),
  ('royal-donut', 'snack', 'Royal Donut', 'legendary', 10, 10, 'crown', 6),
  ('moon-rock', 'space', 'Moon Rock', 'uncommon', 270, 260, 'plain', 1),
  ('comet-kid', 'space', 'Comet Kid', 'uncommon', 270, 200, 'antenna', 2),
  ('satellite', 'space', 'Satellite', 'uncommon', 270, 240, 'antenna', 3),
  ('ring-planet', 'space', 'Ring Planet', 'rare', 130, 40, 'halo', 4),
  ('star-captain', 'space', 'Star Captain', 'epic', 50, 300, 'horn', 5),
  ('galaxy-whale', 'space', 'Galaxy Whale', 'legendary', 9, 275, 'halo', 6),
  ('nebula', 'space', 'Nebula', 'chroma', 1, 320, 'horn', 7);