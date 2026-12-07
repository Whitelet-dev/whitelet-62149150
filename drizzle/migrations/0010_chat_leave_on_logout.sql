CREATE FUNCTION public.chat_leave() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Log in first'; END IF;
 UPDATE public.player_activity SET last_seen_at = '-infinity'::timestamptz WHERE user_id = auth.uid();
END $$;
REVOKE ALL ON FUNCTION public.chat_leave() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.chat_leave() TO authenticated;