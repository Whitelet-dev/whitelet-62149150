import { describe, expect, it } from "vitest";

import { badgesByPlayer, type EarnedBadge } from "@/lib/badges";

function earned(userId: string, badgeId: string, sortOrder: number): EarnedBadge {
  return {
    user_id: userId,
    badge_id: badgeId,
    earned_at: "2026-12-08T00:00:00Z",
    badge: {
      id: badgeId,
      name: badgeId,
      how_to_get: "Test milestone",
      art_key: badgeId,
      unlock_metric: "messages_sent",
      unlock_threshold: 1,
      sort_order: sortOrder,
    },
  };
}

describe("chat badges", () => {
  it("shows all earned badges next to the correct player's name in catalog order", () => {
    const grouped = badgesByPlayer([earned("one", "second", 2), earned("two", "other", 1), earned("one", "first", 1)]);
    expect(grouped.get("one")?.map((row) => row.badge_id)).toEqual(["first", "second"]);
    expect(grouped.get("two")?.map((row) => row.badge_id)).toEqual(["other"]);
    expect(grouped.get("missing")).toBeUndefined();
  });
});
