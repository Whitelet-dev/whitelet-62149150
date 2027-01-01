import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function banReasonError(reason: string) {
  if (!reason.trim()) return "Write why this player should be banned.";
  if (Array.from(reason.trim()).length > 2000) return "Reasons can have up to 2,000 characters.";
  return null;
}

export function banDurationError(minutes: number | null) {
  if (minutes === null) return null;
  return Number.isInteger(minutes) && minutes >= 1 && minutes <= 5_256_000
    ? null : "Choose a whole number of minutes from 1 to 5,256,000.";
}

export const banStatusQuery = (userId: string) => queryOptions({
  queryKey: ["ban-status", userId],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("my_ban_status");
    if (error) throw error;
    return data[0] ?? null;
  },
  staleTime: 0,
  refetchInterval: 5_000,
  retry: false,
});

export const banReviewerQuery = (userId: string) => queryOptions({
  queryKey: ["ban-reviewer", userId],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("can_review_bans");
    if (error) throw error;
    return data;
  },
  refetchInterval: 10_000,
});

export const banInboxQuery = (userId: string) => infiniteQueryOptions({
  queryKey: ["ban-inbox", userId],
  initialPageParam: undefined as number | undefined,
  queryFn: async ({ pageParam }) => {
    const { data, error } = await supabase.rpc("ban_inbox", pageParam === undefined ? {} : { _before: pageParam });
    if (error) throw error;
    return data;
  },
  getNextPageParam: (page) => page.length === 50 ? page.at(-1)?.id : undefined,
  refetchInterval: 10_000,
});

export const activeBansQuery = (userId: string) => infiniteQueryOptions({
  queryKey: ["active-bans", userId],
  initialPageParam: undefined as string | undefined,
  queryFn: async ({ pageParam }) => {
    const { data, error } = await supabase.rpc("admin_active_bans", pageParam === undefined ? {} : { _before: pageParam });
    if (error) throw error;
    return data;
  },
  getNextPageParam: (page) => page.length === 50 ? page.at(-1)?.username : undefined,
  refetchInterval: 10_000,
});