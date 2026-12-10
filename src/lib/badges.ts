import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Badge = Tables<"badges">;
export type EarnedBadge = Tables<"player_badges"> & { badge: Badge };

const earnedBadgeSelection = "user_id, badge_id, earned_at, badge:badges(id, name, how_to_get, art_key, unlock_metric, unlock_threshold, sort_order)";

export const badgeCatalogQuery = queryOptions({
  queryKey: ["badges"],
  queryFn: async () => {
    const { data, error } = await supabase.from("badges").select("*").order("sort_order");
    if (error) throw error;
    return data;
  },
  staleTime: 5 * 60_000,
});

export const playerBadgesQuery = (userId: string) => queryOptions({
  queryKey: ["player-badges", userId],
  queryFn: async () => {
    const { data, error } = await supabase.from("player_badges").select(earnedBadgeSelection).eq("user_id", userId);
    if (error) throw error;
    return data as EarnedBadge[];
  },
  staleTime: 10_000,
});

export const chatBadgesQuery = queryOptions({
  queryKey: ["chat-badges"],
  queryFn: async () => {
    const [awards, catalog] = await Promise.all([
      supabase.rpc("chat_visible_badges"),
      supabase.from("badges").select("*"),
    ]);
    if (awards.error) throw awards.error;
    if (catalog.error) throw catalog.error;
    const badges = new Map(catalog.data.map((badge) => [badge.id, badge]));
    const rows: EarnedBadge[] = [];
    for (const award of awards.data) {
      const badge = badges.get(award.badge_id);
      if (badge) rows.push({ ...award, badge });
    }
    return rows;
  },
  staleTime: 10_000,
  refetchInterval: 15_000,
});

/** Groups every earned badge under its player so chat messages can show them. */
export function badgesByPlayer(rows: EarnedBadge[]) {
  const grouped = new Map<string, EarnedBadge[]>();
  for (const row of rows) {
    const existing = grouped.get(row.user_id) ?? [];
    existing.push(row);
    grouped.set(row.user_id, existing);
  }
  for (const badges of grouped.values()) {
    badges.sort((a, b) => a.badge.sort_order - b.badge.sort_order);
  }
  return grouped;
}
