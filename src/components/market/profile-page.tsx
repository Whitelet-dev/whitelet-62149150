import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, useRouteContext } from "@tanstack/react-router";
import { Award, Check, Coins, ImagePlus, PackageOpen, UserRound } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { BlookArt, BoxArt } from "@/components/market/blook-art";
import { PlayerShell } from "@/components/market/player-shell";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { asRarity, RARITY_LABEL, RARITY_TEXT } from "@/lib/blooks";
import { catalogQuery, ownedQuery, profileQuery, statsQuery } from "@/lib/player-queries";
import { canUseProfileBlook, collectionCounts, packCounts } from "@/lib/player-stats";
import { cn } from "@/lib/utils";

export function ProfilePage({ title = "Profile" }: { title?: string }) {
  const { user } = useRouteContext({ from: "/_authenticated" });
  const { data: profile } = useSuspenseQuery(profileQuery(user.id));
  const { data: stats } = useSuspenseQuery(statsQuery(user.id));
  const { data: catalog } = useSuspenseQuery(catalogQuery);
  const { data: owned } = useSuspenseQuery(ownedQuery(user.id));
  const queryClient = useQueryClient();
  const [pickerOpen, setPickerOpen] = useState(false);
  const avatar = catalog.blooks.find((blook) => blook.id === profile?.avatar_blook_id);
  const collection = collectionCounts(owned);
  const packs = packCounts(stats?.packs_opened);
  const packsTotal = Object.values(packs).reduce((sum, count) => sum + count, 0);
  const available = catalog.blooks.filter((blook) => canUseProfileBlook(owned, blook.id));

  const savePicture = useMutation({
    mutationFn: async (blookId: string) => {
      if (!canUseProfileBlook(owned, blookId)) throw new Error("Choose a blook you own.");
      const { data, error } = await supabase
        .from("profiles")
        .update({ avatar_blook_id: blookId })
        .eq("id", user.id)
        .select("username, avatar_blook_id")
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(profileQuery(user.id).queryKey, data);
      setPickerOpen(false);
      toast.success("Profile picture saved!");
    },
  });

  return (
    <PlayerShell>
      <main className="market-tiles min-h-full px-4 pb-12 pt-16 sm:px-8">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-logo font-display text-4xl text-logo-grey sm:text-5xl">{title}</h1>

          <section className="mt-8 flex flex-col items-center text-center" aria-label="Player profile">
            <Button
              variant="ghost"
              className="scratch-tile relative h-36 w-36 p-3 hover:bg-transparent"
              aria-label="Change profile picture"
              title="Change profile picture"
              onClick={() => { savePicture.reset(); setPickerOpen(true); }}
            >
              {avatar ? <BlookArt hue={avatar.hue} feature={avatar.feature} className="h-full! w-full!" /> : <UserRound className="size-20! text-menu-ink" />}
              <span className="absolute -bottom-2 -right-2 flex size-9 items-center justify-center rounded-md border border-border bg-card text-menu-ink">
                <ImagePlus className="size-5!" aria-hidden="true" />
              </span>
            </Button>
            <p className="mt-5 w-full break-all font-scratch text-2xl font-extrabold text-scratch-ink">{profile?.username ?? "Player"}</p>
            {avatar && <p className={cn("mt-1 font-bold", RARITY_TEXT[asRarity(avatar.rarity)])}>{avatar.name}</p>}
            <Button variant="secondary" disabled className="scratch-btn mt-5 font-scratch font-bold text-scratch-ink">
              <Award aria-hidden="true" /> Achievements
            </Button>
          </section>

          <section className="mt-10 border-y border-border py-6" aria-label="Player stats">
            <dl className="grid grid-cols-1 gap-6 text-center min-[600px]:grid-cols-3">
              <Stat label="Coins collected" value={stats?.coins_collected ?? 0} icon={<Coins className="size-6 text-primary-shade" />} />
              <Stat label="Packs opened" value={packsTotal} icon={<PackageOpen className="size-6 text-accent" />} />
              <Stat label="Blooks owned" value={collection.total} icon={<span className="size-6 rounded-sm bg-logo-grey" />} detail={`${collection.unique} / ${catalog.blooks.length} unique`} />
            </dl>
          </section>

          <section className="mt-8" aria-labelledby="pack-heading">
            <h2 id="pack-heading" className="font-display text-2xl text-menu-ink">Packs opened</h2>
            <ul className="mt-3 divide-y divide-border">
              {catalog.boxes.map((box) => (
                <li key={box.id} className="flex items-center gap-3 py-4">
                  <span className="size-12 shrink-0"><BoxArt hue={box.hue} /></span>
                  <span className="min-w-0 flex-1 break-words font-scratch font-bold text-scratch-ink">{box.name}</span>
                  <span className="font-display text-2xl text-menu-ink" aria-label={`${box.name} packs opened: ${packs[box.id] ?? 0}`}>{(packs[box.id] ?? 0).toLocaleString()}</span>
                </li>
              ))}
            </ul>
            {stats?.tracking_since && <p className="mt-4 text-sm font-semibold text-muted-foreground">Coins and packs tracked since {new Date(stats.tracking_since).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}</p>}
          </section>
        </div>
      </main>

      <Dialog open={pickerOpen} onOpenChange={(open) => { if (!savePicture.isPending) setPickerOpen(open); }}>
        <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg bg-card" onEscapeKeyDown={(event) => { if (savePicture.isPending) event.preventDefault(); }} onInteractOutside={(event) => { if (savePicture.isPending) event.preventDefault(); }}>
          <DialogTitle className="font-display text-2xl">Profile picture</DialogTitle>
          <DialogDescription>Your blooks</DialogDescription>
          {available.length === 0 ? (
            <div className="py-8 text-center">
              <p className="font-bold text-muted-foreground">No blooks yet!</p>
              <Button asChild variant="secondary" className="scratch-btn mt-4 font-scratch font-bold text-scratch-ink">
                <Link to="/market">Go to Market</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-5">
              {catalog.boxes.map((box) => {
                const blooks = available.filter((blook) => blook.box_id === box.id);
                if (blooks.length === 0) return null;
                return (
                  <section key={box.id}>
                    <h3 className="mb-2 font-scratch font-bold">{box.name}</h3>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {blooks.map((blook) => (
                        <Button
                          key={blook.id}
                          variant="outline"
                          aria-label={`Use ${blook.name} as profile picture`}
                          aria-pressed={blook.id === profile?.avatar_blook_id}
                          disabled={savePicture.isPending}
                          onClick={() => savePicture.mutate(blook.id)}
                          className={cn("relative h-auto min-h-36 flex-col whitespace-normal border-border bg-card p-3 hover:bg-secondary hover:text-foreground", blook.id === profile?.avatar_blook_id && "ring-2 ring-accent")}
                        >
                          <span className="size-16 shrink-0"><BlookArt hue={blook.hue} feature={blook.feature} className="h-full! w-full!" /></span>
                          <span className="w-full break-words text-center font-bold">{blook.name}</span>
                          <span className={cn("text-xs font-bold", RARITY_TEXT[asRarity(blook.rarity)])}>{RARITY_LABEL[asRarity(blook.rarity)]}</span>
                          {blook.id === profile?.avatar_blook_id && <Check className="absolute right-2 top-2 text-accent" aria-hidden="true" />}
                        </Button>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
          {savePicture.isPending && <p role="status" className="text-center font-bold text-muted-foreground">Saving…</p>}
          {savePicture.error && <p role="alert" className="font-bold text-destructive">{savePicture.error.message}</p>}
        </DialogContent>
      </Dialog>
    </PlayerShell>
  );
}

function Stat({ label, value, icon, detail }: { label: string; value: number; icon: ReactNode; detail?: string }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center justify-center gap-2 font-scratch text-sm font-bold text-menu-ink">{icon}{label}</dt>
      <dd className="mt-2 break-all font-display text-3xl text-scratch-ink">{value.toLocaleString()}</dd>
      {detail && <dd className="mt-1 text-sm font-bold text-muted-foreground">{detail}</dd>}
    </div>
  );
}