CREATE OR REPLACE FUNCTION public.admin_take_tokens(_username text, _amount integer)
RETURNS TABLE (player_username text, tokens_taken integer, tokens_now integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
DECLARE
  _target uuid;
  _name text;
  _before integer;
  _after integer;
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
  SELECT w.tokens INTO _before FROM public.wallets w WHERE w.user_id = _target FOR UPDATE;
  UPDATE public.wallets w
  SET tokens = greatest(w.tokens - _amount, 0), updated_at = now()
  WHERE w.user_id = _target
  RETURNING w.tokens INTO _after;

  RETURN QUERY SELECT _name, _before - _after, _after;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.admin_take_tokens(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_take_tokens(text, integer) TO authenticated;