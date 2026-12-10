/** Limits for admin gifts. Must match the admin_give_tokens / admin_give_blook database functions. */
export const MAX_TOKEN_GIFT = 1_000_000;
export const MAX_BLOOK_GIFT = 1_000;

export function adminTargetError(target: string, ownUsername: string): string | null {
  const name = target.trim();
  if (!name) return "Type the username of the player to give to.";
  if (name.toLowerCase() === ownUsername.trim().toLowerCase()) return "Choose another player, not yourself.";
  return null;
}

/** Returns an error message, or null when the amount is OK. */
export function tokenGiftError(amount: number): string | null {
  if (!Number.isInteger(amount) || amount < 1) return "Enter a whole number of tokens, at least 1.";
  if (amount > MAX_TOKEN_GIFT) return `You can give at most ${MAX_TOKEN_GIFT.toLocaleString("en-US")} tokens at a time.`;
  return null;
}

export function blookGiftError(quantity: number): string | null {
  if (!Number.isInteger(quantity) || quantity < 1) return "Enter a whole number, at least 1.";
  if (quantity > MAX_BLOOK_GIFT) return `You can give at most ${MAX_BLOOK_GIFT.toLocaleString("en-US")} at a time.`;
  return null;
}
