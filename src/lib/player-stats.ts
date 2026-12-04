/** Counts for the profile; duplicate copies count toward the total collection. */
export function collectionCounts(owned: Record<string, number>) {
  const quantities = Object.values(owned).filter((quantity) => quantity > 0);
  return { unique: quantities.length, total: quantities.reduce((sum, quantity) => sum + quantity, 0) };
}

export function packCounts(value: unknown): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const counts: Record<string, number> = {};
  for (const [id, count] of Object.entries(value)) {
    if (typeof count === "number" && Number.isSafeInteger(count) && count >= 0) counts[id] = count;
  }
  return counts;
}

export function canUseProfileBlook(owned: Record<string, number>, blookId: string) {
  return (owned[blookId] ?? 0) > 0;
}