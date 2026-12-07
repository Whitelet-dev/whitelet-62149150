CREATE TABLE public.chat_messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 username text NOT NULL,
 avatar_blook_id text REFERENCES public.blooks(id),
 body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
 created_at timestamptz NOT NULL DEFAULT now(),
 deleted_at timestamptz
);
GRANT SELECT ON public.chat_messages TO authenticated;
GRANT ALL ON public.chat_messages TO service_role;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed in players read visible chat" ON public.chat_messages FOR SELECT TO authenticated USING (deleted_at IS NULL);
CREATE INDEX chat_messages_recent ON public.chat_messages(created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX chat_messages_sender ON public.chat_messages(user_id, created_at DESC);

CREATE TABLE public.chat_mutes (
 user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 username text NOT NULL,
 muted_by uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 active boolean NOT NULL DEFAULT true
);
GRANT SELECT ON public.chat_mutes TO authenticated;
GRANT ALL ON public.chat_mutes TO service_role;
ALTER TABLE public.chat_mutes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players read own mute and admins read all" ON public.chat_mutes FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.player_activity (
 user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 last_seen_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.player_activity TO service_role;
ALTER TABLE public.player_activity ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.chat_heartbeat() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Log in first'; END IF;
 INSERT INTO public.player_activity(user_id, last_seen_at) VALUES(auth.uid(), now())
 ON CONFLICT(user_id) DO UPDATE SET last_seen_at = now();
END $$;
CREATE FUNCTION public.chat_online_players() RETURNS TABLE(user_id uuid, username text, avatar_blook_id text) LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Log in first'; END IF;
 RETURN QUERY SELECT p.id, p.username, p.avatar_blook_id FROM public.player_activity a JOIN public.profiles p ON p.id = a.user_id WHERE a.last_seen_at > now() - interval '75 seconds' ORDER BY lower(p.username);
END $$;
CREATE FUNCTION public.chat_send(_body text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE p public.profiles; message_id uuid; clean text := btrim(_body);
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Log in first'; END IF;
 IF clean IS NULL OR char_length(clean) < 1 OR char_length(clean) > 1000 THEN RAISE EXCEPTION 'Messages must contain 1 to 1000 characters'; END IF;
 SELECT * INTO p FROM public.profiles WHERE id = auth.uid() FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Player not found'; END IF;
 IF EXISTS(SELECT 1 FROM public.chat_mutes WHERE user_id = auth.uid() AND active) THEN RAISE EXCEPTION 'You are muted. An admin must unmute you before you can send messages.'; END IF;
 IF EXISTS(SELECT 1 FROM public.chat_messages WHERE user_id = auth.uid() AND created_at > now() - interval '1 second') THEN RAISE EXCEPTION 'Wait a second before sending another message'; END IF;
 INSERT INTO public.chat_messages(user_id, username, avatar_blook_id, body) VALUES(p.id, p.username, p.avatar_blook_id, clean) RETURNING id INTO message_id;
 RETURN message_id;
END $$;
CREATE FUNCTION public.chat_set_mute(_username text, _muted boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE p public.profiles;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
 IF _muted IS NULL THEN RAISE EXCEPTION 'Choose mute or unmute'; END IF;
 SELECT * INTO p FROM public.profiles WHERE lower(username) = lower(btrim(_username)) FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Player not found'; END IF;
 IF _muted AND public.has_role(p.id, 'admin') THEN RAISE EXCEPTION 'Admins cannot be muted'; END IF;
 INSERT INTO public.chat_mutes(user_id,username,muted_by,active) VALUES(p.id,p.username,auth.uid(),_muted)
 ON CONFLICT(user_id) DO UPDATE SET active = _muted, username = p.username, muted_by = auth.uid(), created_at = now();
END $$;
CREATE FUNCTION public.chat_delete_message(_message_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
 UPDATE public.chat_messages SET deleted_at = now(), body = '[removed]' WHERE id = _message_id AND deleted_at IS NULL;
END $$;
CREATE FUNCTION public.chat_clear() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE removed integer;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
 UPDATE public.chat_messages SET deleted_at = now(), body = '[removed]' WHERE deleted_at IS NULL;
 GET DIAGNOSTICS removed = ROW_COUNT;
 RETURN removed;
END $$;
REVOKE ALL ON FUNCTION public.chat_heartbeat(), public.chat_online_players(), public.chat_send(text), public.chat_set_mute(text,boolean), public.chat_delete_message(uuid), public.chat_clear() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.chat_heartbeat(), public.chat_online_players(), public.chat_send(text), public.chat_set_mute(text,boolean), public.chat_delete_message(uuid), public.chat_clear() TO authenticated;

CREATE FUNCTION public.notify_chat_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF EXISTS (SELECT 1 FROM new_rows) THEN
  PERFORM realtime.send('{}'::jsonb, 'changed', 'whitelet-chat', true);
 END IF;
 RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.notify_chat_change() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER chat_messages_insert_notify AFTER INSERT ON public.chat_messages REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.notify_chat_change();
CREATE TRIGGER chat_messages_update_notify AFTER UPDATE ON public.chat_messages REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.notify_chat_change();
CREATE TRIGGER chat_mutes_insert_notify AFTER INSERT ON public.chat_mutes REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.notify_chat_change();
CREATE TRIGGER chat_mutes_update_notify AFTER UPDATE ON public.chat_mutes REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.notify_chat_change();
CREATE POLICY "Signed in players receive chat updates" ON realtime.messages FOR SELECT TO authenticated USING (realtime.topic() = 'whitelet-chat' AND auth.uid() IS NOT NULL);
