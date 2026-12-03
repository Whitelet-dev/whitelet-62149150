import { describe, expect, it } from "vitest";
import { asRarity } from "@/lib/blooks";
import { SPACE_BLOOKS, spaceBlookArt } from "@/lib/space-blooks";

const expected = [
  ["Earth", "uncommon"], ["Moon", "uncommon"], ["Saturn", "uncommon"],
  ["Black hole", "rare"], ["Meteor", "rare"], ["Astronaut", "epic"],
  ["Alien", "legendary"], ["UFO", "legendary"], ["Spaceship", "chroma"],
  ["Stars", "chroma"], ["Tom in a ship", "chroma"], ["red Astronaut", "chroma"],
  ["orange Astronaut", "chroma"], ["yellow Astronaut", "chroma"], ["lime Astronaut", "chroma"],
  ["green Astronaut", "chroma"], ["teal Astronaut", "chroma"], ["Blue Astronaut", "chroma"],
  ["Purple Astronaut", "chroma"], ["Tim the alien", "mystical"],
];

describe("Space Box replacements", () => {
  expected.forEach(([name, rarity], index) => {
    it(`places ${name} at position ${index + 1} with rarity ${rarity}`, () => {
      const blook = SPACE_BLOOKS[index];
      expect(blook?.name).toBe(name);
      expect(blook?.rarity).toBe(rarity);
      if (!blook) throw new Error("Missing collectible");
      expect(spaceBlookArt(blook.feature)?.id).toBe(blook.id);
    });
  });
  it("contains exactly 20 collectibles and excludes the pink astronaut", () => {
    expect(SPACE_BLOOKS).toHaveLength(20);
    expect(spaceBlookArt("space:pink-astronaut")).toBeUndefined();
  });
  it("recognizes Tim's Mystical rarity", () => {
    expect(asRarity("mystical")).toBe("mystical");
  });
});