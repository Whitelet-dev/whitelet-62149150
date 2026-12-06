import smile from "@/assets/emoji/smile.png.asset.json";
import laughing from "@/assets/emoji/laughing.png.asset.json";
import party from "@/assets/emoji/party.png.asset.json";
import loving from "@/assets/emoji/loving.png.asset.json";
import cold from "@/assets/emoji/cold.png.asset.json";
import hot from "@/assets/emoji/hot.png.asset.json";
import rich from "@/assets/emoji/rich.png.asset.json";
import crying from "@/assets/emoji/crying.png.asset.json";
import sick from "@/assets/emoji/sick.png.asset.json";
import nerd from "@/assets/emoji/nerd.png.asset.json";
import outline from "@/assets/emoji/outline.png.asset.json";
import japan from "@/assets/emoji/japan-glass-ball.png.asset.json";
import phone from "@/assets/emoji/phone.png.asset.json";
import emojicon from "@/assets/emoji/emojicon.png.asset.json";
import type { Rarity } from "@/lib/blooks";

/** Keep the original six IDs so existing collections and profile pictures survive. */
export const EMOJI_BLOOKS = [
  { id: "pebble-pup", feature: "emoji:smile", name: "Smile", rarity: "uncommon", sortOrder: 1, art: smile },
  { id: "moss-mouse", feature: "emoji:laughing", name: "Laughing", rarity: "uncommon", sortOrder: 2, art: laughing },
  { id: "dusty-duck", feature: "emoji:party", name: "Party", rarity: "rare", sortOrder: 3, art: party },
  { id: "puddle-frog", feature: "emoji:loving", name: "Loving", rarity: "rare", sortOrder: 4, art: loving },
  { id: "snowy-owl", feature: "emoji:cold", name: "Cold", rarity: "epic", sortOrder: 5, art: cold },
  { id: "golden-fox", feature: "emoji:hot", name: "Hot", rarity: "legendary", sortOrder: 6, art: hot },
  { id: "emoji-rich", feature: "emoji:rich", name: "Rich", rarity: "legendary", sortOrder: 7, art: rich },
  { id: "emoji-crying", feature: "emoji:crying", name: "Crying", rarity: "chroma", sortOrder: 8, art: crying },
  { id: "emoji-sob", feature: "emoji:sob", name: "Sob", rarity: "chroma", sortOrder: 9, art: crying },
  { id: "emoji-sick", feature: "emoji:sick", name: "Sick", rarity: "chroma", sortOrder: 10, art: sick },
  { id: "emoji-nerd", feature: "emoji:nerd", name: "Nerd", rarity: "chroma", sortOrder: 11, art: nerd },
  { id: "emoji-outline", feature: "emoji:outline", name: "Outline", rarity: "chroma", sortOrder: 12, art: outline },
  { id: "emoji-japan-glass-ball", feature: "emoji:japan-glass-ball", name: "Japan Glass Ball", rarity: "chroma", sortOrder: 13, art: japan },
  { id: "emoji-phone", feature: "emoji:phone", name: "Phone", rarity: "chroma", sortOrder: 14, art: phone },
  { id: "emoji-emojicon", feature: "emoji:emojicon", name: "Emojicon", rarity: "mystical", sortOrder: 15, art: emojicon },
] satisfies Array<{ id: string; feature: string; name: string; rarity: Rarity; sortOrder: number; art: { url: string } }>;

export function emojiBlookArt(feature: string) {
  return EMOJI_BLOOKS.find((blook) => blook.feature === feature);
}