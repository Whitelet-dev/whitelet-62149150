import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Award, Check, LockKeyhole } from "lucide-react";

import { BadgeArt } from "@/components/market/badge-art";
import { PlayerPageError, PlayerShell } from "@/components/market/player-shell";
import { supabase } from "@/integrations/supabase/client";
import { badgeCatalogQuery, playerBadgesQuery } from "@/lib/badges";
import { ensurePlayerData } from "@/lib/player-queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/badges")({
  head: () => ({ meta: [
    { title: "Badges — Whitelet" },
    { name: "description", content: "See every Whitelet badge, how to earn it, and the badges you have unlocked." },
    { property: "og:title", content: "Badges — Whitelet" },
    { property: "og:description", content: "Explore Whitelet badges and learn how to earn each one." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: async ({ context }) => {
    const { error } = await supabase.rpc("sync_my_badges");
    if (error) throw error;
    return Promise.all([
      ensurePlayerData(context.queryClient, context.user.id),
      context.queryClient.ensureQueryData(badgeCatalogQuery),
      context.queryClient.ensureQueryData(playerBadgesQuery(context.user.id)),
    ]);
  },
  component: BadgesPage,
  errorComponent: PlayerPageError,
  notFoundComponent: () => <PlayerPageError error={new Error("That badge page doesn't exist.")} />,
});

function BadgesPage() {
  const { user } = Route.useRouteContext();
  const { data: badges } = useSuspenseQuery(badgeCatalogQuery);
  const { data: earned } = useSuspenseQuery(playerBadgesQuery(user.id));
  const earnedById = new Map(earned.map((row) => [row.badge_id, row]));

  return (
    <PlayerShell>
      <main className="market-tiles min-h-full px-4 pb-12 pt-16 sm:px-8">
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-logo font-display text-4xl text-logo-grey sm:text-5xl">Badges</h1>
              <p className="mt-2 font-bold text-muted-foreground">Every badge and how to earn it.</p>
            </div>
            <p className="font-display text-2xl text-menu-ink" aria-label={`${earned.length} of ${badges.length} badges earned`}>
              {earned.length} / {badges.length} earned
            </p>
          </div>

          {badges.length === 0 ? (
            <div className="mt-8 rounded-lg border border-border bg-card p-8 text-center shadow-card">
              <Award className="mx-auto size-12 text-logo-grey" aria-hidden="true" />
              <p className="mt-3 font-display text-2xl">No badges have been added yet.</p>
            </div>
          ) : (
            <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {badges.map((badge) => {
                const unlocked = earnedById.get(badge.id);
                return (
                  <li key={badge.id} className={cn("rounded-lg border border-border bg-card p-5 text-center shadow-card", !unlocked && "bg-secondary/60")}>
                    <div className="mx-auto size-24"><BadgeArt artKey={badge.art_key} name={badge.name} locked={!unlocked} /></div>
                    <h2 className="mt-3 break-words font-display text-2xl text-scratch-ink">{badge.name}</h2>
                    <p className="mt-2 text-sm font-bold text-muted-foreground">{badge.how_to_get}</p>
                    <p className={cn("mt-4 flex items-center justify-center gap-2 text-sm font-extrabold", unlocked ? "text-accent" : "text-muted-foreground")}>
                      {unlocked ? <Check aria-hidden="true" /> : <LockKeyhole aria-hidden="true" />}
                      {unlocked ? `Earned ${new Date(unlocked.earned_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}` : "Not earned yet"}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </main>
    </PlayerShell>
  );
}
