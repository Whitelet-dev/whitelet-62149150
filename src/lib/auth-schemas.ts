import { z } from "zod";

/** Usernames: 3–20 letters, numbers or underscores (matches the database rule). */
export const usernameSchema = z
  .string()
  .trim()
  .min(3, { message: "Username needs at least 3 characters" })
  .max(20, { message: "Username can be at most 20 characters" })
  .regex(/^[A-Za-z0-9_]+$/, { message: "Use only letters, numbers and _" });

export const passwordSchema = z
  .string()
  .min(6, { message: "Password needs at least 6 characters" })
  .max(72, { message: "Password is too long" });

export const signUpSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
});

export const logInSchema = z.object({
  username: z.string().trim().min(1, { message: "Enter your username" }),
  password: z.string().min(1, { message: "Enter your password" }),
});

/** Players sign in with a username only; auth still needs an email, so we derive a hidden one. */
export const USERNAME_EMAIL_DOMAIN = "players.whitelet.app";

export function usernameToEmail(username: string): string {
  return `${username.trim().toLowerCase()}@${USERNAME_EMAIL_DOMAIN}`;
}

export function firstError(result: z.SafeParseReturnType<unknown, unknown>): string | null {
  if (result.success) return null;
  return result.error.issues[0]?.message ?? "Something's not right";
}
