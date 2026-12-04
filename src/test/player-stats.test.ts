import { describe, expect, it } from "vitest";

import { canUseProfileBlook, collectionCounts, packCounts } from "@/lib/player-stats";

describe("profile stats", () => {
  it("counts every blook copy and also counts distinct unlocked blooks", () => {
    expect(collectionCounts({ earth: 3, moon: 2, alien: 1, locked: 0 })).toEqual({ total: 6, unique: 3 });
    expect(collectionCounts({})).toEqual({ total: 0, unique: 0 });
  });

  it("preserves each box's pack count, including boxes with no openings", () => {
    const counts = packCounts({ critter: 4, snack: 0, space: 7 });
    expect(counts).toEqual({ critter: 4, snack: 0, space: 7 });
    expect(Object.values(counts).reduce((sum, count) => sum + count, 0)).toBe(11);
    expect(packCounts({ space: -1, snack: "8", critter: 1.5 })).toEqual({});
  });

  it("only offers profile pictures for blooks the player owns", () => {
    const owned = { earth: 1, moon: 0 };
    expect(canUseProfileBlook(owned, "earth")).toBe(true);
    expect(canUseProfileBlook(owned, "moon")).toBe(false);
    expect(canUseProfileBlook(owned, "alien")).toBe(false);
  });
});