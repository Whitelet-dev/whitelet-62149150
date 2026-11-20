import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { BlookRain } from "@/components/blook-rain";
import { BlookArt } from "@/components/market/blook-art";
import { PlayerNav, PlayerPageError } from "@/components/market/player-nav";
import { asRarity, RARITY_LABEL, RARITY_TEXT } from "@/lib/blooks";
import { catalogQuery, ensurePlayerData, ownedQuery } from "@/lib/player-queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/blooks")({
  head: () => ({
    meta: [
      { title: "My Blooks — Whitelet" },
      { name: "description", content: "See every blook you've unlocked in Whitelet and which ones are still hiding." },
      { property: "og:title", content: "My Blooks — Whitelet" },
      { property: "og:description", content: "Your Whitelet blook collection." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => ensurePlayerData(context.queryClient, context.user.id),
  component: BlooksPage,
  errorComponent: PlayerPageError,
  notFoundComponent: () => <PlayerPageError error={new Error("That page doesn't exist.")} />,
});

function BlooksPage() {
  const { user } = Route.useRouteContext();
  const { data: catalog } = useSuspenseQuery(catalogQuery);
  const { data: owned } = useSuspenseQuery(ownedQuery(user.id));

  const total = catalog.blooks.length;
  const unlocked = catalog.blooks.filter((b) => owned[b.id]).length;

  return (
    <div className="relative min-h-screen bg-background">
      <div className="pointer-events-none fixed inset-0">
        <BlookRain count={14} />
      </div>
      <PlayerNav />

      <main className="relative z-10 mx-auto max-w-5xl px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-logo text-5xl text-logo-grey">Blooks</h1>
            <p className="mt-2 font-semibold text-muted-foreground">Every blook you've collected.</p>
          </div>
          <div className="w-full max-w-xs">
            <p className="text-right font-display text-xl">
              {unlocked}/{total} unlocked
            </p>
            <div
              className="mt-1 h-3 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={unlocked}
              aria-label="Blooks unlocked"
            >
              <div className="h-full rounded-full bg-accent" style={{ width: `${total ? (unlocked / total) * 100 : 0}%` }} />
            </div>
          </div>
        </div>

        {unlocked === 0 && (
          <div className="mt-6 rounded-3xl border border-border bg-card p-6 text-center shadow-card">
            <p className="text-xl font-black">No blooks yet!</p>
            <p className="mt-1 font-semibold text-muted-foreground">Open a box in the Market to get your first one.</p>
            <Link
              to="/market"
              className="btn-chunky-grey mt-4 inline-block rounded-2xl bg-btn-grey px-6 py-3 font-display text-lg text-btn-grey-foreground"
            >
              Go to Market
            </Link>
          </div>
        )}

        {catalog.boxes.map((box) => {
          const blooks = catalog.blooks.filter((b) => b.box_id === box.id);
          const boxUnlocked = blooks.filter((b) => owned[b.id]).length;
          return (
            <section key={box.id} className="mt-10">
              <h2 className="font-display text-2xl">
                {box.name}{" "}
                <span className="text-base font-bold text-muted-foreground">
                  {boxUnlocked}/{blooks.length}
                </span>
              </h2>
              <ul className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {blooks.map((b) => {
                  const qty = owned[b.id] ?? 0;
                  const has = qty > 0;
                  const rarity = asRarity(b.rarity);
                  return (
                    <li
                      key={b.id}
                      className={cn(
                        "relative flex flex-col items-center rounded-2xl border border-border bg-card p-3 text-center shadow-card",
                        !has && "opacity-70",
                      )}
                    >
                      {qty > 1 && (
                        <span className="absolute right-2 top-2 rounded-full bg-btn-grey px-2 py-0.5 text-xs font-black text-btn-grey-foreground">
                          ×{qty}
                        </span>
                      )}
                      <div className="h-20 w-20">
                        <BlookArt hue={b.hue} feature={b.feature} locked={!has} />
                      </div>
                      <p className="mt-2 w-full truncate font-black">{has ? b.name : "???"}</p>
                      <p className={cn("text-sm font-black", has ? RARITY_TEXT[rarity] : "text-muted-foreground")}>
                        {has ? RARITY_LABEL[rarity] : "Locked"}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </main>
    </div>
  );
}
