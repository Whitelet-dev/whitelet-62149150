CREATE TYPE public.app_role AS ENUM ('admin');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players see their own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_give_tokens(_username text, _amount integer)
RETURNS TABLE (player_username text, tokens_now integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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

  INSERT INTO public.wallets (user_id) VALUES (_target) ON CONFLICT (user_id) DO NOTHING;
  UPDATE public.wallets w
  SET tokens = least(w.tokens::bigint + _amount, 2000000000)::integer, updated_at = now()
  WHERE w.user_id = _target
  RETURNING w.tokens INTO _tokens;

  RETURN QUERY SELECT _name, _tokens;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.admin_give_tokens(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_give_tokens(text, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_give_blook(_username text, _blook_id text, _quantity integer)
RETURNS TABLE (player_username text, blook_name text, quantity_now integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
$$;
REVOKE EXECUTE ON FUNCTION public.admin_give_blook(text, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_give_blook(text, text, integer) TO authenticated;