import { describe, expect, it } from "vitest";
import { banDurationError, banReasonError } from "@/lib/moderation";

describe("ban requests", () => {
  it("requires a reason before requesting a ban", () => {
    expect(banReasonError("   ")).toBe("Write why this player should be banned.");
    expect(banReasonError("Repeated harassment in chat")).toBeNull();
    expect(banReasonError("x".repeat(2001))).not.toBeNull();
  });
  it("allows permanent bans or a custom whole-number duration", () => {
    expect(banDurationError(null)).toBeNull();
    expect(banDurationError(1)).toBeNull();
    expect(banDurationError(1440)).toBeNull();
    expect(banDurationError(5_256_000)).toBeNull();
    for (const value of [0, -1, 1.5, NaN, 5_256_001]) expect(banDurationError(value)).not.toBeNull();
  });
});