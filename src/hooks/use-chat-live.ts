import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { chatBadgesQuery } from "@/lib/badges";
import { chatMessagesQuery, chatMutesQuery } from "@/lib/chat";

export function useChatLive(userId: string) {
  const queryClient = useQueryClient();
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    let stopped = false;
    let subscribedBefore = false;
    let debounce: ReturnType<typeof setTimeout> | undefined;
    let channel: ReturnType<typeof supabase.channel> | undefined;
    const keys = [chatMessagesQuery(userId).queryKey, chatMutesQuery(userId).queryKey, chatBadgesQuery.queryKey];
    function refresh() {
      if (stopped) return;
      for (const queryKey of keys) void queryClient.invalidateQueries({ queryKey });
    }
    async function connect() {
      const { data } = await supabase.auth.getSession();
      if (stopped || !data.session) return;
      await supabase.realtime.setAuth(data.session.access_token);
      if (stopped) return;
      channel = supabase.channel("whitelet-chat", { config: { private: true } })
        .on("broadcast", { event: "changed" }, () => {
          clearTimeout(debounce);
          debounce = setTimeout(refresh, 150);
        })
        .subscribe((status) => {
          if (stopped) return;
          setConnected(status === "SUBSCRIBED");
          if (status === "SUBSCRIBED") {
            const stale = keys.some((key) => {
              const state = queryClient.getQueryState(key);
              return state?.fetchStatus !== "fetching" && Date.now() - (state?.dataUpdatedAt ?? 0) > 10_000;
            });
            if (subscribedBefore || stale) refresh();
            subscribedBefore = true;
          }
        });
    }
    void connect().catch(() => { if (!stopped) setConnected(false); });
    // A recovery read also catches missed events and keeps moderation safe if live delivery drops.
    const recovery = setInterval(refresh, 15_000);
    const onFocus = () => refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      stopped = true;
      clearTimeout(debounce);
      clearInterval(recovery);
      window.removeEventListener("focus", onFocus);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [userId, queryClient]);
  return connected;
}