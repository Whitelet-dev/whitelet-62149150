import art0 from "@/assets/space/earth.png.asset.json";
import art1 from "@/assets/space/moon.png.asset.json";
import art2 from "@/assets/space/saturn.png.asset.json";
import art3 from "@/assets/space/black-hole.png.asset.json";
import art4 from "@/assets/space/meteor.png.asset.json";
import art5 from "@/assets/space/astronaut.png.asset.json";
import art6 from "@/assets/space/alien.png.asset.json";
import art7 from "@/assets/space/ufo.png.asset.json";
import art8 from "@/assets/space/spaceship.png.asset.json";
import art9 from "@/assets/space/stars.png.asset.json";
import art10 from "@/assets/space/tom-in-a-ship.png.asset.json";
import art11 from "@/assets/space/red-astronaut.png.asset.json";
import art12 from "@/assets/space/orange-astronaut.png.asset.json";
import art13 from "@/assets/space/yellow-astronaut.png.asset.json";
import art14 from "@/assets/space/lime-astronaut.png.asset.json";
import art15 from "@/assets/space/green-astronaut.png.asset.json";
import art16 from "@/assets/space/teal-astronaut.png.asset.json";
import art17 from "@/assets/space/blue-astronaut.png.asset.json";
import art18 from "@/assets/space/purple-astronaut.png.asset.json";
import art19 from "@/assets/space/tim-the-alien.png.asset.json";
import type { Rarity } from "@/lib/blooks";

/** Ordered custom collectibles; legacy IDs retain previously collected copies. */
export const SPACE_BLOOKS = [
  { id: "space-earth", feature: "space:earth", name: "Earth", rarity: "uncommon", art: art0 },
  { id: "moon-rock", feature: "space:moon", name: "Moon", rarity: "uncommon", art: art1 },
  { id: "ring-planet", feature: "space:saturn", name: "Saturn", rarity: "uncommon", art: art2 },
  { id: "space-black-hole", feature: "space:black-hole", name: "Black hole", rarity: "rare", art: art3 },
  { id: "comet-kid", feature: "space:meteor", name: "Meteor", rarity: "rare", art: art4 },
  { id: "star-captain", feature: "space:astronaut", name: "Astronaut", rarity: "epic", art: art5 },
  { id: "galaxy-whale", feature: "space:alien", name: "Alien", rarity: "legendary", art: art6 },
  { id: "satellite", feature: "space:ufo", name: "UFO", rarity: "legendary", art: art7 },
  { id: "space-spaceship", feature: "space:spaceship", name: "Spaceship", rarity: "chroma", art: art8 },
  { id: "nebula", feature: "space:stars", name: "Stars", rarity: "chroma", art: art9 },
  { id: "space-tom-in-a-ship", feature: "space:tom-in-a-ship", name: "Tom in a ship", rarity: "chroma", art: art10 },
  { id: "space-red-astronaut", feature: "space:red-astronaut", name: "red Astronaut", rarity: "chroma", art: art11 },
  { id: "space-orange-astronaut", feature: "space:orange-astronaut", name: "orange Astronaut", rarity: "chroma", art: art12 },
  { id: "space-yellow-astronaut", feature: "space:yellow-astronaut", name: "yellow Astronaut", rarity: "chroma", art: art13 },
  { id: "space-lime-astronaut", feature: "space:lime-astronaut", name: "lime Astronaut", rarity: "chroma", art: art14 },
  { id: "space-green-astronaut", feature: "space:green-astronaut", name: "green Astronaut", rarity: "chroma", art: art15 },
  { id: "space-teal-astronaut", feature: "space:teal-astronaut", name: "teal Astronaut", rarity: "chroma", art: art16 },
  { id: "space-blue-astronaut", feature: "space:blue-astronaut", name: "Blue Astronaut", rarity: "chroma", art: art17 },
  { id: "space-purple-astronaut", feature: "space:purple-astronaut", name: "Purple Astronaut", rarity: "chroma", art: art18 },
  { id: "space-tim-the-alien", feature: "space:tim-the-alien", name: "Tim the alien", rarity: "mystical", art: art19 },
] satisfies Array<{ id: string; feature: string; name: string; rarity: Rarity; art: { url: string } }>;

export function spaceBlookArt(feature: string) {
  return SPACE_BLOOKS.find((blook) => blook.feature === feature);
}
