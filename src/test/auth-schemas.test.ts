import { describe, expect, it } from "vitest";
import { logInSchema, signUpSchema, usernameSchema, usernameToEmail } from "@/lib/auth-schemas";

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

describe("username login", () => {
  it("maps a username to the same hidden login no matter the capitals", () => {
    expect(usernameToEmail("Cool_Kid99")).toBe(usernameToEmail("cool_kid99"));
  });
  it("sign up only needs a username and password (no email)", () => {
    expect(signUpSchema.safeParse({ username: "cool_kid99", password: "secret1" }).success).toBe(true);
  });
  it("log in asks for a username", () => {
    expect(logInSchema.safeParse({ username: "", password: "secret1" }).success).toBe(false);
  });
});
