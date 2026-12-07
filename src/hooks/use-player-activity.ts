import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { onlinePlayersQuery } from "@/lib/chat";

export function usePlayerActivity(userId: string) {
  const queryClient = useQueryClient();
  useEffect(() => {
    let stopped = false;
    async function heartbeat() {
      if (stopped || document.visibilityState === "hidden") return;
      const { error } = await supabase.rpc("chat_heartbeat");
      if (!error && !stopped) void queryClient.invalidateQueries({ queryKey: onlinePlayersQuery(userId).queryKey });
    }
    void heartbeat();
    const interval = window.setInterval(() => void heartbeat(), 25_000);
    const onVisible = () => void heartbeat();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [userId, queryClient]);
}