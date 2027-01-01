import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const CHAT_MAX_LENGTH = 1000;
export function chatMessageError(body: string) {
  const length = Array.from(body.trim()).length;
  if (!length) return "Write a message first.";
  if (length > CHAT_MAX_LENGTH) return "Messages can have up to 1,000 characters.";
  return null;
}

export function canSendChat(isMuted: boolean, body: string) {
  return !isMuted && chatMessageError(body) === null;
}

/** Keep anything typed while the previous message is being sent. */
export function draftAfterSend(currentDraft: string, sentDraft: string) {
  return currentDraft === sentDraft ? "" : currentDraft;
}

export const chatMessagesQuery = (userId: string) => queryOptions({
  queryKey: ["chat-messages", userId],
  queryFn: async () => {
    const { data, error } = await supabase.from("chat_messages")
      .select("id, user_id, username, avatar_blook_id, avatar_image_path, body, created_at")
      .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(100);
    if (error) throw error;
    return data.reverse();
  },
  staleTime: 10_000,
});

export const chatMutesQuery = (userId: string) => queryOptions({
  queryKey: ["chat-mutes", userId],
  queryFn: async () => {
    const { data, error } = await supabase.from("chat_mutes").select("user_id, username, active").eq("active", true);
    if (error) throw error;
    return data;
  },
  staleTime: 10_000,
});

export const onlineCountQuery = (userId: string) => queryOptions({
  queryKey: ["online-count", userId],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("chat_online_count");
    if (error) throw error;
    return data;
  },
  staleTime: 10_000,
  refetchInterval: 15_000,
});