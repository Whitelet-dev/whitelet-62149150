import { describe, expect, it } from "vitest";

import { boxOdds, canAfford, formatChance } from "@/lib/blooks";

describe("box odds", () => {
  const critterBox = [
    { id: "pebble-pup", weight: 280 },
    { id: "moss-mouse", weight: 280 },
    { id: "dusty-duck", weight: 280 },
    { id: "puddle-frog", weight: 110 },
    { id: "snowy-owl", weight: 40 },
    { id: "golden-fox", weight: 10 },
  ];

  it("gives each blook a chance proportional to its weight", () => {
    const odds = boxOdds(critterBox);
    expect(odds["pebble-pup"]).toBeCloseTo(28);
    expect(odds["golden-fox"]).toBeCloseTo(1);
  });

  it("adds up to 100%", () => {
    const sum = Object.values(boxOdds(critterBox)).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(100);
  });

  it("shows tiny chances with one decimal", () => {
    expect(formatChance(27.6)).toBe("28%");
    expect(formatChance(0.9)).toBe("0.9%");
    expect(formatChance(0.1)).toBe("0.1%");
    expect(formatChance(0.000087)).toBe("0.000087%");
  });
});

describe("buying a box", () => {
  it("needs at least the box price in tokens", () => {
    expect(canAfford(20, 20)).toBe(true);
    expect(canAfford(19, 20)).toBe(false);
  });
});
