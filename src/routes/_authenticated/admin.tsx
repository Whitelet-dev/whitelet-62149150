import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Award, Coins, ShieldCheck, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { BlookArt } from "@/components/market/blook-art";
import { AdminBanTools } from "@/components/market/admin-ban-tools";
import { BadgeArt } from "@/components/market/badge-art";
import { Button } from "@/components/ui/button";
import { badgeCatalogQuery, chatBadgesQuery, playerBadgesQuery } from "@/lib/badges";
import { PlayerPageError, PlayerShell } from "@/components/market/player-shell";
import { supabase } from "@/integrations/supabase/client";
import { adminTargetError, blookGiftError, MAX_BLOOK_GIFT, MAX_TOKEN_GIFT, tokenGiftError } from "@/lib/admin";
import { asRarity, RARITY_LABEL, RARITY_TEXT } from "@/lib/blooks";
import {
  catalogQuery,
  ensurePlayerData,
  isAdminQuery,
  ownedQuery,
  profileQuery,
  walletQuery,
} from "@/lib/player-queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin — Whitelet" },
      { name: "description", content: "Whitelet admin tools: manage player rewards, request bans, and unban players." },
      { property: "og:title", content: "Admin — Whitelet" },
      { property: "og:description", content: "Whitelet owner tools." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: ({ context }) => Promise.all([ensurePlayerData(context.queryClient, context.user.id), context.queryClient.ensureQueryData(badgeCatalogQuery)]),
  component: AdminPage,
  errorComponent: PlayerPageError,
  notFoundComponent: () => <PlayerPageError error={new Error("That page doesn't exist.")} />,
});

const TOKEN_PRESETS = [100, 500, 1000, 10000];

const inputClass =
  "w-full rounded-2xl border-2 border-input bg-background px-4 py-3 font-bold text-foreground focus-visible:border-btn-grey focus-visible:outline-none";
const giveButtonClass =
  "btn-chunky-grey flex w-full items-center justify-center gap-2 rounded-2xl bg-btn-grey px-6 py-3 font-display text-xl text-btn-grey-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-btn-grey/50 disabled:cursor-not-allowed disabled:opacity-60";

function AdminPage() {
  const { user } = Route.useRouteContext();
  const { data: isAdmin } = useSuspenseQuery(isAdminQuery(user.id));

  return (
    <PlayerShell>
      <main className="relative z-10 mx-auto max-w-5xl px-4 pb-8 pt-14 sm:pl-8">{isAdmin ? <AdminTools /> : <NotAdmin />}</main>
    </PlayerShell>
  );
}

function NotAdmin() {
  return (
    <div className="mx-auto mt-10 max-w-sm rounded-3xl border border-border bg-card p-8 text-center shadow-card">
      <ShieldCheck className="mx-auto h-12 w-12 text-muted-foreground" aria-hidden="true" />
      <p className="mt-3 text-2xl font-black">Admins only</p>
      <p className="mt-1 font-semibold text-muted-foreground">This page is just for the owner of Whitelet.</p>
      <Link
        to="/market"
        className="btn-chunky-grey mt-6 inline-block rounded-2xl bg-btn-grey px-6 py-3 font-display text-lg text-btn-grey-foreground"
      >
        Back to Market
      </Link>
    </div>
  );
}

function AdminTools() {
  const { user } = Route.useRouteContext();
  const { data: profile } = useSuspenseQuery(profileQuery(user.id));
  const { data: catalog } = useSuspenseQuery(catalogQuery);
  const { data: badges } = useSuspenseQuery(badgeCatalogQuery);
  const queryClient = useQueryClient();
  const myName = profile?.username ?? "";

  const [target, setTarget] = useState("");
  const [tokens, setTokens] = useState("500");
  const [blookId, setBlookId] = useState(catalog.blooks[0]?.id ?? "");
  const [quantity, setQuantity] = useState("1");
  const [busy, setBusy] = useState<"tokens" | "blook" | "badge" | "take-badge" | "take-tokens" | null>(null);
  const [badgeId, setBadgeId] = useState(badges[0]?.id ?? "");
  const selectedBadge = badges.find((badge) => badge.id === badgeId);

  const isMe = target.trim().toLowerCase() === myName.toLowerCase();
  const blook = catalog.blooks.find((b) => b.id === blookId);

  function refreshMine(name: string) {
    if (name.toLowerCase() !== myName.toLowerCase()) return;
    queryClient.invalidateQueries({ queryKey: walletQuery(user.id).queryKey });
    queryClient.invalidateQueries({ queryKey: ownedQuery(user.id).queryKey });
  }

  function checkTarget(): string | null {
    const name = target.trim();
    const error = adminTargetError(name, myName);
    if (error) {
      toast.error(error);
      return null;
    }
    return name;
  }

  async function giveTokens(e: FormEvent) {
    e.preventDefault();
    const name = checkTarget();
    if (!name) return;
    const amount = Number(tokens);
    const err = tokenGiftError(amount);
    if (err) return void toast.error(err);
    setBusy("tokens");
    const { data, error } = await supabase.rpc("admin_give_tokens", { _username: name, _amount: amount });
    setBusy(null);
    const row = data?.[0];
    if (error || !row) return void toast.error(error?.message ?? "Couldn't give tokens.");
    toast.success(
      `Gave ${amount.toLocaleString()} tokens to ${row.player_username}. They now have ${row.tokens_now.toLocaleString()}.`,
    );
    refreshMine(row.player_username);
  }

  async function giveBlook(e: FormEvent) {
    e.preventDefault();
    const name = checkTarget();
    if (!name) return;
    const qty = Number(quantity);
    const err = blookGiftError(qty);
    if (err) return void toast.error(err);
    if (!blookId) return void toast.error("Pick a blook to give.");
    setBusy("blook");
    const { data, error } = await supabase.rpc("admin_give_blook", {
      _username: name,
      _blook_id: blookId,
      _quantity: qty,
    });
    setBusy(null);
    const row = data?.[0];
    if (error || !row) return void toast.error(error?.message ?? "Couldn't give that blook.");
    toast.success(`Gave ${qty} × ${row.blook_name} to ${row.player_username}. They now have ${row.quantity_now}.`);
    refreshMine(row.player_username);
  }

  async function takeTokens() {
    const name = checkTarget();
    if (!name || busy) return;
    const amount = Number(tokens);
    const validation = tokenGiftError(amount);
    if (validation) return void toast.error(validation);
    setBusy("take-tokens");
    try {
      const { data, error } = await supabase.rpc("admin_take_tokens", { _username: name, _amount: amount });
      if (error) throw new Error(error.message);
      const result = data?.[0];
      if (!result) throw new Error("Couldn't take away tokens.");
      toast.success(`Took ${result.tokens_taken.toLocaleString()} tokens from ${result.player_username}. They now have ${result.tokens_now.toLocaleString()}.`);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Couldn't take away tokens."); }
    finally { setBusy(null); }
  }

  async function takeBadge() {
    const name = checkTarget();
    if (!name || !badgeId || busy) return;
    setBusy("take-badge");
    try {
      const { data, error } = await supabase.rpc("admin_take_badge", { _username: name, _badge_id: badgeId });
      if (error) throw new Error(error.message);
      const result = data?.[0];
      if (!result) throw new Error("Couldn't remove that badge.");
      toast.success(result.was_removed ? `Removed ${result.badge_name} from ${result.player_username}.` : `${result.player_username} doesn't have ${result.badge_name}. Automatic awards are blocked until you award it again.`);
      void queryClient.invalidateQueries({ queryKey: chatBadgesQuery.queryKey });
      void queryClient.invalidateQueries({ queryKey: ["player-badges"] });
      void queryClient.invalidateQueries({ queryKey: ["ban-reviewer"] });
    } catch (error) { toast.error(error instanceof Error ? error.message : (error as { message?: string }).message ?? "Couldn't remove that badge."); }
    finally { setBusy(null); }
  }

  async function giveBadge(event: FormEvent) {
    event.preventDefault();
    const name = checkTarget();
    if (!name || !badgeId || busy) return;
    setBusy("badge");
    try {
      const { data, error } = await supabase.rpc("admin_give_badge", { _username: name, _badge_id: badgeId });
      if (error) throw error;
      const result = data?.[0];
      if (!result) throw new Error("Couldn't award that badge.");
      toast.success(result.newly_awarded ? `Awarded ${result.badge_name} to ${result.player_username}.` : `${result.player_username} already has ${result.badge_name}.`);
      void queryClient.invalidateQueries({ queryKey: chatBadgesQuery.queryKey });
      void queryClient.invalidateQueries({ queryKey: playerBadgesQuery(user.id).queryKey });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : (error as { message?: string }).message ?? "Couldn't award that badge.");
    } finally { setBusy(null); }
  }

  return (
    <>
      <h1 className="text-logo text-5xl text-logo-grey">Admin</h1>
      <p className="mt-2 font-semibold text-muted-foreground">Manage another player's tokens and badges, request bans, and unban players.</p>

      <section className="mt-8 rounded-3xl border border-border bg-card p-6 shadow-card">
        <label htmlFor="admin-target" className="font-display text-xl">
          Give to
        </label>
        <div className="mt-2">
          <input
            id="admin-target"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="Another player's username"
            autoComplete="off"
            className={inputClass}
          />
        </div>
        <p className="mt-2 text-sm font-bold text-muted-foreground">
          {isMe ? "Choose another player, not yourself." : `You're giving to ${target.trim() || "…"}.`}
        </p>
      </section>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <form onSubmit={giveTokens} className="rounded-3xl border border-border bg-card p-6 shadow-card">
          <h2 className="flex items-center gap-2 font-display text-2xl">
            <Coins className="h-6 w-6" aria-hidden="true" /> Tokens
          </h2>
          <label htmlFor="admin-tokens" className="mt-4 block font-bold">
            How many?
          </label>
          <input
            id="admin-tokens"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_TOKEN_GIFT}
            value={tokens}
            onChange={(e) => setTokens(e.target.value)}
            className={cn(inputClass, "mt-2")}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {TOKEN_PRESETS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setTokens(String(n))}
                className={cn(
                  "rounded-full px-3 py-1 font-display",
                  Number(tokens) === n ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground",
                )}
              >
                {n.toLocaleString()}
              </button>
            ))}
          </div>
          <button type="submit" disabled={busy !== null} className={cn(giveButtonClass, "mt-6")}>
            {busy === "tokens" ? "Giving…" : "Give tokens"}
          </button>
          <Button type="button" variant="destructive" disabled={busy !== null} className="mt-3 w-full" onClick={() => void takeTokens()}>{busy === "take-tokens" ? "Taking…" : "Take away coins"}</Button>
        </form>

        <form onSubmit={giveBlook} className="rounded-3xl border border-border bg-card p-6 shadow-card">
          <h2 className="flex items-center gap-2 font-display text-2xl">
            <Sparkles className="h-6 w-6" aria-hidden="true" /> Blooks
          </h2>
          <div className="mt-4 flex items-start gap-4">
            <div className="h-20 w-20 shrink-0">
              {blook && <BlookArt hue={blook.hue} feature={blook.feature} />}
            </div>
            <div className="min-w-0 flex-1">
              <label htmlFor="admin-blook" className="block font-bold">
                Which blook?
              </label>
              <select
                id="admin-blook"
                value={blookId}
                onChange={(e) => setBlookId(e.target.value)}
                className={cn(inputClass, "mt-2")}
              >
                {catalog.boxes.map((box) => (
                  <optgroup key={box.id} label={box.name}>
                    {catalog.blooks
                      .filter((b) => b.box_id === box.id)
                      .map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({RARITY_LABEL[asRarity(b.rarity)]})
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
              {blook && (
                <p className={cn("mt-1 text-sm font-black", RARITY_TEXT[asRarity(blook.rarity)])}>
                  {RARITY_LABEL[asRarity(blook.rarity)]}
                </p>
              )}
            </div>
          </div>
          <label htmlFor="admin-qty" className="mt-4 block font-bold">
            How many?
          </label>
          <input
            id="admin-qty"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_BLOOK_GIFT}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className={cn(inputClass, "mt-2")}
          />
          <button type="submit" disabled={busy !== null} className={cn(giveButtonClass, "mt-6")}>
            {busy === "blook" ? "Giving…" : "Give blook"}
          </button>
        </form>
      </div>
      <form onSubmit={giveBadge} className="mt-6 border-t border-border py-6">
        <h2 className="flex items-center gap-2 font-display text-2xl"><Award aria-hidden="true" /> Badges</h2>
        <div className="mt-4 flex items-center gap-4">
          <span className="size-20 shrink-0">{selectedBadge && <BadgeArt artKey={selectedBadge.art_key} name={selectedBadge.name} />}</span>
          <div className="min-w-0 flex-1">
            <label htmlFor="admin-badge" className="block font-bold">Which badge?</label>
            <select id="admin-badge" className={cn(inputClass, "mt-2")} value={badgeId} onChange={(event) => setBadgeId(event.target.value)}>
              {badges.map((badge) => <option key={badge.id} value={badge.id}>{badge.name}</option>)}
            </select>
            {selectedBadge && <p className="mt-2 text-sm font-bold text-muted-foreground">{selectedBadge.how_to_get}</p>}
          </div>
        </div>
        <Button type="submit" disabled={busy !== null || !badgeId} className={cn(giveButtonClass, "mt-5 h-auto")}>{busy === "badge" ? "Awarding…" : "Award badge"}</Button>
        <Button type="button" variant="destructive" disabled={busy !== null || !badgeId} className="mt-3 w-full" onClick={() => void takeBadge()}>{busy === "take-badge" ? "Removing…" : "Take away badge"}</Button>
      </form>
      <AdminBanTools userId={user.id} target={target} ownUsername={myName} />
    </>
  );
}
