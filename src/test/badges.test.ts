import { describe, expect, it } from "vitest";

import { badgesByPlayer, type EarnedBadge } from "@/lib/badges";
import { BADGE_ART } from "@/lib/badge-art";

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
  it("keeps all original artwork keys when adding Bot so earned badges still resolve", () => {
    const originalIds = ["moderator", "silly-moderator", "admin", "silly-admin", "owner", "co-owner", "whitelet-plus", "developer", "developer-v2", "artist", "pack-artist", "orange", "recognized", "one-month", "three-months", "six-months", "nine-months", "one-year", "original", "content-creator", "veteran", "picklet", "pride", "iblooket-artist", "epic-iblooket-artist", "featured-iblooket-artist"];
    expect(Object.keys(BADGE_ART).sort()).toEqual([...originalIds, "bot", "tester", "staff", "top-staff", "exclusive-staff", "advertiser", "10k-coins", "100k-coins", "1m-coins", "helper", "birthday", "booster"].map((id) => `badge:${id}`).sort());
    expect(new Set(Object.values(BADGE_ART)).size).toBe(38);
  });

  it("preserves every existing award ID and timestamp while displaying Bot alongside them", () => {
    const previous = [earned("player", "owner", 5), earned("player", "developer", 8)];
    const withBot = [...previous, earned("player", "bot", 28)];
    const grouped = badgesByPlayer(withBot).get("player");
    expect(grouped?.map(({ badge_id, earned_at }) => ({ badge_id, earned_at }))).toEqual([
      { badge_id: "owner", earned_at: "2026-12-08T00:00:00Z" },
      { badge_id: "developer", earned_at: "2026-12-08T00:00:00Z" },
      { badge_id: "bot", earned_at: "2026-12-08T00:00:00Z" },
    ]);
    expect(previous).toHaveLength(2);
  });

  it("shows all earned badges next to the correct player's name in catalog order", () => {
    const grouped = badgesByPlayer([earned("one", "second", 2), earned("two", "other", 1), earned("one", "first", 1)]);
    expect(grouped.get("one")?.map((row) => row.badge_id)).toEqual(["first", "second"]);
    expect(grouped.get("two")?.map((row) => row.badge_id)).toEqual(["other"]);
    expect(grouped.get("missing")).toBeUndefined();
  });
});
