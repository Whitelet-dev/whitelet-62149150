import { createFileRoute } from "@tanstack/react-router";

import { ProfilePage } from "@/components/market/profile-page";
import { PlayerPageError } from "@/components/market/player-shell";
import { ensurePlayerData, statsQuery } from "@/lib/player-queries";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [
    { title: "Profile — Whitelet" },
    { name: "description", content: "Your Whitelet profile, blook picture, collection and lifetime stats." },
    { property: "og:title", content: "Profile — Whitelet" },
    { property: "og:description", content: "Your blooks, packs opened and coins collected in Whitelet." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: ({ context }) => Promise.all([
    ensurePlayerData(context.queryClient, context.user.id),
    context.queryClient.ensureQueryData(statsQuery(context.user.id)),
  ]),
  component: ProfilePage,
  errorComponent: PlayerPageError,
  notFoundComponent: () => <PlayerPageError error={new Error("That profile doesn't exist.")} />,
});