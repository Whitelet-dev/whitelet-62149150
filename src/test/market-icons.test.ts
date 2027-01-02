import { describe, expect, it } from "vitest";
import { boxOdds, canAfford, marketIcon, marketIconArt } from "@/lib/blooks";

describe("2027 Market icon", () => {
  it("requires 750 coins", () => {
    const icon = marketIcon("2027");
    expect(icon?.price).toBe(750);
    expect(canAfford(749, icon!.price)).toBe(false);
    expect(canAfford(750, icon!.price)).toBe(true);
  });
  it("is Mystical and uses the supplied art everywhere", () => {
    expect(marketIcon("2027")?.rarity).toBe("mystical");
    expect(marketIconArt("icon:2027")?.art.url).toMatch(/2027\.svg$/);
    expect(marketIconArt("icon:2027")?.name).toBe("2027");
  });
  it("guarantees 2027 as the only item in its purchase", () => {
    expect(boxOdds([{ id: "2027", weight: 1 }])["2027"]).toBe(100);
  });
});