import { queryOptions, type QueryClient } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Box = Tables<"boxes">;
export type BlookRow = Tables<"blooks">;

export const catalogQuery = queryOptions({
  queryKey: ["catalog"],
  queryFn: async () => {
    const [boxes, blooks] = await Promise.all([
      supabase.from("boxes").select("*").order("sort_order"),
      supabase.from("blooks").select("*").order("sort_order"),
    ]);
    if (boxes.error) throw boxes.error;
    if (blooks.error) throw blooks.error;
    return { boxes: boxes.data, blooks: blooks.data };
  },
  staleTime: 5 * 60_000,
});

export const profileQuery = (userId: string) =>
  queryOptions({
    queryKey: ["profile", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("username, avatar_blook_id, avatar_image_path").eq("id", userId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

export const walletQuery = (userId: string) =>
  queryOptions({
    queryKey: ["wallet", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("wallets").select("tokens").eq("user_id", userId).maybeSingle();
      if (error) throw error;
      return data?.tokens ?? 0;
    },
  });

export const statsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["player-stats", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("player_stats")
        .select("coins_collected, packs_opened, tracking_since")
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

/** blook id -> how many the player owns */
export const ownedQuery = (userId: string) =>
  queryOptions({
    queryKey: ["owned", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("player_blooks")
        .select("blook_id, quantity")
        .eq("user_id", userId);
      if (error) throw error;
      const owned: Record<string, number> = {};
      for (const row of data) if (row.quantity > 0) owned[row.blook_id] = row.quantity;
      return owned;
    },
  });

/** True when this player has the admin role (players can only read their own roles). */
export const isAdminQuery = (userId: string) =>
  queryOptions({
    queryKey: ["is-admin", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .eq("role", "admin")
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
  });

export function ensurePlayerData(queryClient: QueryClient, userId: string) {
  return Promise.all([
    queryClient.ensureQueryData(catalogQuery),
    queryClient.ensureQueryData(profileQuery(userId)),
    queryClient.ensureQueryData(walletQuery(userId)),
    queryClient.ensureQueryData(ownedQuery(userId)),
    queryClient.ensureQueryData(isAdminQuery(userId)),
  ]);
}
