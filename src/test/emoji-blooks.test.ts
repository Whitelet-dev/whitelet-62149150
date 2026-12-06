import { describe, expect, it } from "vitest";
import { EMOJI_BLOOKS, emojiBlookArt } from "@/lib/emoji-blooks";

const expected = [
  ["Smile", "uncommon", 1], ["Laughing", "uncommon", 2],
  ["Party", "rare", 3], ["Loving", "rare", 4], ["Cold", "epic", 5],
  ["Hot", "legendary", 6], ["Rich", "legendary", 7], ["Crying", "chroma", 8],
  ["Sob", "chroma", 9],
  ["Sick", "chroma", 10], ["Nerd", "chroma", 11], ["Outline", "chroma", 12],
  ["Japan Glass Ball", "chroma", 13], ["Phone", "chroma", 14], ["Emojicon", "mystical", 15],
] as const;

describe("Emoji Pack catalog", () => {
  it("includes all 15 named emojis and uses the crying drawing for Sob", () => {
    expect(EMOJI_BLOOKS).toHaveLength(15);
    expect(emojiBlookArt("emoji:sob")?.art.url).toBe(emojiBlookArt("emoji:crying")?.art.url);
  });
  expected.forEach(([name, rarity, sortOrder], index) => {
    it(`keeps ${name} at position ${sortOrder} with ${rarity} rarity`, () => {
      const blook = EMOJI_BLOOKS[index];
      expect(blook?.name).toBe(name);
      expect(blook?.rarity).toBe(rarity);
      expect(blook?.sortOrder).toBe(sortOrder);
      if (!blook) throw new Error("Missing emoji");
      expect(emojiBlookArt(blook.feature)?.id).toBe(blook.id);
    });
  });
  it("preserves the six formerly owned Critter blook IDs", () => {
    expect(EMOJI_BLOOKS.slice(0, 6).map((b) => b.id)).toEqual([
      "pebble-pup", "moss-mouse", "dusty-duck", "puddle-frog", "snowy-owl", "golden-fox",
    ]);
  });
});