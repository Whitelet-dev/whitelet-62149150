import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Coins } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { BlookRain } from "@/components/blook-rain";
import { BlookArt, BoxArt } from "@/components/market/blook-art";
import { PlayerNav, PlayerPageError } from "@/components/market/player-nav";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { asRarity, boxOdds, canAfford, formatChance, RARITY_BG, RARITY_LABEL, RARITY_TEXT } from "@/lib/blooks";
import { catalogQuery, ensurePlayerData, ownedQuery, walletQuery, type Box } from "@/lib/player-queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/market")({
  head: () => ({
    meta: [
      { title: "Market — Whitelet" },
      { name: "description", content: "Spend your tokens on boxes and unlock new blooks in the Whitelet Market." },
      { property: "og:title", content: "Market — Whitelet" },
      { property: "og:description", content: "Open boxes with tokens and unlock new blooks." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => ensurePlayerData(context.queryClient, context.user.id),
  component: MarketPage,
  errorComponent: PlayerPageError,
  notFoundComponent: () => <PlayerPageError error={new Error("That page doesn't exist.")} />,
});

type Reveal =
  | { box: Box; phase: "opening" }
  | { box: Box; phase: "revealed"; blookId: string; isNew: boolean };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function MarketPage() {
  const { user } = Route.useRouteContext();
  const { data: catalog } = useSuspenseQuery(catalogQuery);
  const { data: tokens } = useSuspenseQuery(walletQuery(user.id));
  const { data: owned } = useSuspenseQuery(ownedQuery(user.id));
  const queryClient = useQueryClient();
  const [reveal, setReveal] = useState<Reveal | null>(null);

  const opening = reveal?.phase === "opening";

  async function openBox(box: Box) {
    if (opening) return;
    if (!canAfford(tokens, box.price)) {
      toast.error("Not enough tokens for that box.");
      return;
    }
    setReveal({ box, phase: "opening" });
    try {
      const [res] = await Promise.all([supabase.rpc("open_box", { _box_id: box.id }), wait(1200)]);
      if (res.error) throw new Error(res.error.message);
      const row = res.data?.[0];
      if (!row) throw new Error("Something went wrong. Try again.");
      queryClient.setQueryData(walletQuery(user.id).queryKey, row.tokens_left);
      queryClient.setQueryData(ownedQuery(user.id).queryKey, (prev) => ({
        ...prev,
        [row.blook_id]: (prev?.[row.blook_id] ?? 0) + 1,
      }));
      setReveal({ box, phase: "revealed", blookId: row.blook_id, isNew: row.is_new });
    } catch (e) {
      setReveal(null);
      toast.error(e instanceof Error ? e.message : "Couldn't open that box.");
      queryClient.invalidateQueries({ queryKey: walletQuery(user.id).queryKey });
    }
  }

  return (
    <div className="relative min-h-screen bg-background">
      <div className="pointer-events-none fixed inset-0">
        <BlookRain count={14} />
      </div>
      <PlayerNav />

      <main className="relative z-10 mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-logo text-5xl text-logo-grey">Market</h1>
        <p className="mt-2 font-semibold text-muted-foreground">
          Spend tokens to open a box and get a random blook. Rarer blooks are harder to find!
        </p>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {catalog.boxes.map((box) => {
            const blooks = catalog.blooks.filter((b) => b.box_id === box.id);
            const odds = boxOdds(blooks);
            const unlocked = blooks.filter((b) => owned[b.id]).length;
            const affordable = canAfford(tokens, box.price);
            return (
              <section
                key={box.id}
                className="animate-pop-in flex flex-col rounded-3xl border border-border bg-card p-6 text-card-foreground shadow-card"
              >
                <div className="mx-auto h-28 w-28">
                  <BoxArt hue={box.hue} />
                </div>
                <h2 className="mt-3 text-center font-display text-2xl">{box.name}</h2>
                <p className="text-center text-sm font-bold text-muted-foreground">
                  {unlocked}/{blooks.length} unlocked
                </p>

                <button
                  type="button"
                  onClick={() => openBox(box)}
                  disabled={!affordable || opening}
                  className="btn-chunky-grey mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-btn-grey px-6 py-3 font-display text-xl text-btn-grey-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-btn-grey/50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Open <Coins className="h-5 w-5" aria-hidden="true" /> {box.price}
                </button>
                {!affordable && (
                  <p className="mt-2 text-center text-sm font-bold text-destructive">Not enough tokens</p>
                )}

                <ul className="mt-5 space-y-1.5" aria-label={`What's inside the ${box.name}`}>
                  {blooks.map((b) => {
                    const rarity = asRarity(b.rarity);
                    const has = !!owned[b.id];
                    return (
                      <li key={b.id} className="flex items-center gap-2 text-sm">
                        <span className="h-7 w-7 shrink-0">
                          <BlookArt hue={b.hue} feature={b.feature} locked={!has} />
                        </span>
                        <span className="flex-1 truncate font-bold">{has ? b.name : "???"}</span>
                        <span className={cn("font-black", RARITY_TEXT[rarity])}>{RARITY_LABEL[rarity]}</span>
                        <span className="w-12 text-right font-bold text-muted-foreground">
                          {formatChance(odds[b.id] ?? 0)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      </main>

      <Dialog
        open={!!reveal}
        onOpenChange={(open) => {
          if (!open && !opening) setReveal(null);
        }}
      >
        <DialogContent
          className="max-w-sm rounded-3xl border-border bg-card text-center shadow-card sm:rounded-3xl"
          onInteractOutside={(e) => opening && e.preventDefault()}
          onEscapeKeyDown={(e) => opening && e.preventDefault()}
        >
          {reveal?.phase === "opening" && (
            <>
              <DialogTitle className="font-display text-2xl">Opening {reveal.box.name}…</DialogTitle>
              <DialogDescription className="sr-only">Your box is opening.</DialogDescription>
              <div className="animate-box-shake mx-auto my-6 h-40 w-40">
                <BoxArt hue={reveal.box.hue} />
              </div>
            </>
          )}
          {reveal?.phase === "revealed" &&
            (() => {
              const blook = catalog.blooks.find((b) => b.id === reveal.blookId);
              if (!blook) return null;
              const rarity = asRarity(blook.rarity);
              const affordable = canAfford(tokens, reveal.box.price);
              return (
                <>
                  <div className="relative mx-auto mt-2 h-44 w-44">
                    <div
                      className={cn("animate-reveal-glow absolute inset-0 rounded-full opacity-40 blur-2xl", RARITY_BG[rarity])}
                      aria-hidden="true"
                    />
                    <div className="animate-pop-in relative h-full w-full">
                      <BlookArt hue={blook.hue} feature={blook.feature} />
                    </div>
                  </div>
                  <DialogTitle className="font-display text-3xl">{blook.name}</DialogTitle>
                  <DialogDescription asChild>
                    <div>
                      <p className={cn("font-display text-xl", RARITY_TEXT[rarity])}>{RARITY_LABEL[rarity]}</p>
                      <p className="mt-1 font-bold text-muted-foreground">
                        {reveal.isNew ? (
                          <span className="rounded-full bg-accent px-3 py-0.5 font-display text-accent-foreground">
                            NEW!
                          </span>
                        ) : (
                          `You now have ${owned[blook.id] ?? 1} of these`
                        )}
                      </p>
                    </div>
                  </DialogDescription>
                  <div className="mt-2 grid gap-2">
                    <button
                      type="button"
                      onClick={() => openBox(reveal.box)}
                      disabled={!affordable}
                      className="btn-chunky-grey flex items-center justify-center gap-2 rounded-2xl bg-btn-grey px-6 py-3 font-display text-lg text-btn-grey-foreground disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Open another <Coins className="h-5 w-5" aria-hidden="true" /> {reveal.box.price}
                    </button>
                    <button
                      type="button"
                      onClick={() => setReveal(null)}
                      className="rounded-2xl px-6 py-2 font-display text-lg text-muted-foreground hover:bg-secondary"
                    >
                      Done
                    </button>
                  </div>
                </>
              );
            })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
