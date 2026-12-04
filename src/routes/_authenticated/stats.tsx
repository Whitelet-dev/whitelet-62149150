import { createFileRoute } from "@tanstack/react-router";

import { ProfilePage } from "@/components/market/profile-page";
import { PlayerPageError } from "@/components/market/player-shell";
import { ensurePlayerData, statsQuery } from "@/lib/player-queries";

export const Route = createFileRoute("/_authenticated/stats")({
  head: () => ({ meta: [
    { title: "Stats — Whitelet" },
    { name: "description", content: "Track your Whitelet coins collected, packs opened and blook collection." },
    { property: "og:title", content: "Stats — Whitelet" },
    { property: "og:description", content: "Your lifetime Whitelet coin, pack and blook totals." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: ({ context }) => Promise.all([
    ensurePlayerData(context.queryClient, context.user.id),
    context.queryClient.ensureQueryData(statsQuery(context.user.id)),
  ]),
  component: () => <ProfilePage title="Stats" />,
  errorComponent: PlayerPageError,
  notFoundComponent: () => <PlayerPageError error={new Error("Those stats don't exist.")} />,
});