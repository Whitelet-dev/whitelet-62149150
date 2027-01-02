import newYearArt from "@/assets/collectibles/2027.svg.asset.json";

/** Pure helpers for boxes, blooks and rarities (no network, safe to unit test). */
export const MARKET_ICONS = {
  "2027": { name: "2027", price: 750, rarity: "mystical", feature: "icon:2027", art: newYearArt },
} as const;

export function marketIcon(id: string) {
  return id === "2027" ? MARKET_ICONS["2027"] : undefined;
}

export function marketIconArt(feature: string) {
  return feature === MARKET_ICONS["2027"].feature ? MARKET_ICONS["2027"] : undefined;
}

export type Rarity = "uncommon" | "rare" | "epic" | "legendary" | "chroma" | "mystical";

export const RARITY_LABEL: Record<Rarity, string> = {
  uncommon: "Uncommon",
  rare: "Rare",
  epic: "Epic",
  legendary: "Legendary",
  chroma: "Chroma",
  mystical: "Mystical",
};

/** Full class names so Tailwind can see them. */
export const RARITY_TEXT: Record<Rarity, string> = {
  uncommon: "text-rarity-uncommon",
  rare: "text-rarity-rare",
  epic: "text-rarity-epic",
  legendary: "text-rarity-legendary",
  chroma: "text-rarity-chroma",
  mystical: "text-rarity-mystical",
};

export const RARITY_BG: Record<Rarity, string> = {
  uncommon: "bg-rarity-uncommon",
  rare: "bg-rarity-rare",
  epic: "bg-rarity-epic",
  legendary: "bg-rarity-legendary",
  chroma: "bg-rarity-chroma",
  mystical: "bg-rarity-mystical",
};

export function asRarity(value: string): Rarity {
  return value in RARITY_LABEL ? (value as Rarity) : "uncommon";
}

/** Chance (0–100) of pulling each blook from a box, based on its weight. */
export function boxOdds<T extends { id: string; weight: number }>(blooks: T[]): Record<string, number> {
  const total = blooks.reduce((sum, b) => sum + Math.max(0, b.weight), 0);
  const odds: Record<string, number> = {};
  for (const b of blooks) odds[b.id] = total > 0 ? (Math.max(0, b.weight) / total) * 100 : 0;
  return odds;
}

/** "28%", "4%", "0.9%", "0.1%" */
export function formatChance(percent: number): string {
  if (percent >= 10) return `${Math.round(percent)}%`;
  if (percent > 0 && percent < 0.1) return `${Number(percent.toPrecision(2))}%`;
  return `${Number(percent.toFixed(1))}%`;
}

export function canAfford(tokens: number, price: number): boolean {
  return tokens >= price;
}
