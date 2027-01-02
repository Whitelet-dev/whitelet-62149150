import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Coins } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { BlookArt, BoxArt } from "@/components/market/blook-art";
import { MarketStand } from "@/components/market/market-stand";
import { PlayerPageError, PlayerShell, u } from "@/components/market/player-shell";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { asRarity, boxOdds, canAfford, formatChance, marketIcon, RARITY_BG, RARITY_LABEL, RARITY_TEXT } from "@/lib/blooks";
import { catalogQuery, ensurePlayerData, ownedQuery, statsQuery, walletQuery, type Box } from "@/lib/player-queries";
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
  | { box: Box; phase: "preview" }
  | { box: Box; phase: "opening" }
  | { box: Box; phase: "revealed"; blookId: string; isNew: boolean };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Black box slots, in Scratch-screen pixels relative to the page area. */
const SLOT = { left: 28, top: 101, width: 118, height: 138, gap: 14 };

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
      queryClient.invalidateQueries({ queryKey: statsQuery(user.id).queryKey });
    } catch (e) {
      setReveal(null);
      toast.error(e instanceof Error ? e.message : "Couldn't open that box.");
      queryClient.invalidateQueries({ queryKey: walletQuery(user.id).queryKey });
    }
  }

  const openButton =
    "btn-chunky-grey flex w-full items-center justify-center gap-2 rounded-2xl bg-btn-grey px-6 py-3 font-display text-xl text-btn-grey-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-btn-grey/50 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <PlayerShell className="overflow-hidden">
      <main className="market-tiles h-full overflow-hidden">
        <h1 className="scratch-logo absolute whitespace-nowrap" style={{ left: u(33), top: u(20), fontSize: u(53) }}>
          Market
        </h1>

        <ul
          className="absolute flex flex-col flex-wrap content-start"
          style={{ left: u(SLOT.left), top: u(SLOT.top), bottom: u(8), gap: u(SLOT.gap) }}
          aria-label="Boxes"
        >
          {catalog.boxes.map((box) => (
            <li key={box.id}>
              <button
                type="button"
                onClick={() => setReveal({ box, phase: "preview" })}
                aria-label={`${box.name}, ${box.price} tokens`}
                className="market-slot relative flex flex-col items-center justify-between text-market-slot-ink"
                style={{ width: u(SLOT.width), height: u(SLOT.height), padding: u(8) }}
              >
                <span className="w-full truncate text-center font-scratch font-bold" style={{ fontSize: u(14) }}>
                  {box.name}
                </span>
                <span className="block" style={{ width: u(74), height: u(74) }}>
                  {marketIcon(box.id) ? <BlookArt hue={box.hue} feature={marketIcon(box.id)!.feature} /> : <BoxArt hue={box.hue} />}
                </span>
                {marketIcon(box.id) && <span className="font-bold text-rarity-mystical" style={{ fontSize: u(12) }}>Mystical</span>}
                <span className="flex items-center font-scratch font-bold" style={{ fontSize: u(15), gap: u(4) }}>
                  <Coins style={{ width: u(15), height: u(15) }} aria-hidden="true" />
                    {box.price}
                </span>
              </button>
            </li>
          ))}
        </ul>

        <MarketStand className="absolute" style={{ right: 0, top: u(140), width: u(347), height: u(430) }} />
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
          {reveal?.phase === "preview" &&
            (() => {
              const box = reveal.box;
              const blooks = catalog.blooks.filter((b) => b.box_id === box.id);
              const odds = boxOdds(blooks);
              const unlocked = blooks.filter((b) => owned[b.id]).length;
              const affordable = canAfford(tokens, box.price);
              return (
                <>
                  <div className="mx-auto h-24 w-24">
                    {marketIcon(box.id) ? <BlookArt hue={box.hue} feature={marketIcon(box.id)!.feature} /> : <BoxArt hue={box.hue} />}
                  </div>
                  <DialogTitle className="font-display text-2xl">{box.name}</DialogTitle>
                  <DialogDescription className="font-bold text-muted-foreground">
                    {marketIcon(box.id) ? "Mystical · Guaranteed icon" : `${unlocked}/${blooks.length} unlocked`}
                  </DialogDescription>
                  {!marketIcon(box.id) && <ul className="max-h-[40dvh] space-y-1.5 overflow-y-auto text-left" aria-label={`What's inside the ${box.name}`}>
                    {blooks.map((b) => {
                      const rarity = asRarity(b.rarity);
                      const has = !!owned[b.id];
                      return (
                        <li key={b.id} className="flex items-center gap-2 text-sm">
                          <span className="h-7 w-7 shrink-0">
                            <BlookArt hue={b.hue} feature={b.feature} locked={!has} />
                          </span>
                          <span className="min-w-0 flex-1 break-words font-bold">{has ? b.name : "???"}</span>
                          <span className={cn("font-black", RARITY_TEXT[rarity])}>{RARITY_LABEL[rarity]}</span>
                          <span className="w-12 text-right font-bold text-muted-foreground">
                            {formatChance(odds[b.id] ?? 0)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>}
                  <button type="button" onClick={() => openBox(box)} disabled={!affordable} className={cn(openButton, "mt-2")}>
                    {marketIcon(box.id) ? "Buy" : "Open"} <Coins className="h-5 w-5" aria-hidden="true" /> {box.price}
                  </button>
                  {!affordable && <p className="text-sm font-bold text-destructive">Not enough tokens</p>}
                </>
              );
            })()}
          {reveal?.phase === "opening" && (
            <>
              <DialogTitle className="font-display text-2xl">Opening {reveal.box.name}…</DialogTitle>
              <DialogDescription className="sr-only">Your box is opening.</DialogDescription>
              <div className="animate-box-shake mx-auto my-6 h-40 w-40">
                {marketIcon(reveal.box.id) ? <BlookArt hue={reveal.box.hue} feature={marketIcon(reveal.box.id)!.feature} /> : <BoxArt hue={reveal.box.hue} />}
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
                      className={openButton}
                    >
                      {marketIcon(reveal.box.id) ? "Buy another" : "Open another"} <Coins className="h-5 w-5" aria-hidden="true" /> {reveal.box.price}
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
    </PlayerShell>
  );
}
