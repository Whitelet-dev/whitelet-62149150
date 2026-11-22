ALTER TABLE public.wallets ADD COLUMN IF NOT EXISTS last_tap_at timestamptz;

CREATE OR REPLACE FUNCTION public.tap_for_tokens()
RETURNS TABLE(earned integer, tokens_now integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
#variable_conflict use_column
DECLARE
  _uid uuid := auth.uid();
  _last timestamptz;
  _tokens integer;
  _earned integer;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Not signed in' USING ERRCODE = '28000';
  END IF;

  INSERT INTO public.wallets (user_id) VALUES (_uid) ON CONFLICT (user_id) DO NOTHING;
  SELECT w.tokens, w.last_tap_at INTO _tokens, _last FROM public.wallets w WHERE w.user_id = _uid FOR UPDATE;

  IF _last IS NOT NULL AND clock_timestamp() - _last < interval '100 milliseconds' THEN
    RETURN QUERY SELECT 0, _tokens;
    RETURN;
  END IF;

  _earned := 1 + floor(random() * 5)::integer;
  UPDATE public.wallets w
  SET tokens = least(w.tokens::bigint + _earned, 2000000000)::integer,
      last_tap_at = clock_timestamp(),
      updated_at = now()
  WHERE w.user_id = _uid
  RETURNING w.tokens INTO _tokens;

  RETURN QUERY SELECT _earned, _tokens;
END;
$function$;

REVOKE ALL ON FUNCTION public.tap_for_tokens() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.tap_for_tokens() TO authenticated;