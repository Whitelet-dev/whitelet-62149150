import { describe, expect, it } from "vitest";
import { usernameSchema } from "@/lib/auth-schemas";

describe("username rules", () => {
  it("accepts 3–20 letters, numbers and underscores", () => {
    expect(usernameSchema.safeParse("cool_kid99").success).toBe(true);
  });
  it("rejects usernames shorter than 3 characters", () => {
    expect(usernameSchema.safeParse("ab").success).toBe(false);
  });
  it("rejects usernames longer than 20 characters", () => {
    expect(usernameSchema.safeParse("a".repeat(21)).success).toBe(false);
  });
  it("rejects spaces and symbols", () => {
    expect(usernameSchema.safeParse("cool kid!").success).toBe(false);
  });
});
