import { describe, expect, it } from "vitest";

import { adminTargetError, blookGiftError, tokenGiftError } from "@/lib/admin";

describe("admin token gifts", () => {
  it("allows 1 up to 1,000,000 tokens", () => {
    expect(tokenGiftError(1)).toBeNull();
    expect(tokenGiftError(1_000_000)).toBeNull();
  });
  it("rejects zero, negative, fractional and over-the-limit amounts", () => {
    expect(tokenGiftError(0)).not.toBeNull();
    expect(tokenGiftError(-5)).not.toBeNull();
    expect(tokenGiftError(2.5)).not.toBeNull();
    expect(tokenGiftError(1_000_001)).not.toBeNull();
  });
});

describe("admin blook gifts", () => {
  it("allows 1 up to 1,000 of a blook", () => {
    expect(blookGiftError(1)).toBeNull();
    expect(blookGiftError(1000)).toBeNull();
    expect(blookGiftError(1001)).not.toBeNull();
    expect(blookGiftError(0)).not.toBeNull();
  });
});

describe("admin reward recipients", () => {
  it("rejects the admin's own username regardless of capitalization", () => {
    expect(adminTargetError("BaguetteCat7_", "baguettecat7_")).toBe("Choose another player, not yourself.");
  });

  it("allows another player's username and rejects an empty recipient", () => {
    expect(adminTargetError("GageGibbons", "BaguetteCat7_")).toBeNull();
    expect(adminTargetError("  ", "BaguetteCat7_")).not.toBeNull();
  });
});
