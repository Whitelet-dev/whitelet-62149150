import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, useNavigate, useRouteContext } from "@tanstack/react-router";
import { Coins, LogOut, ShieldCheck, Sparkles, Store } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { isAdminQuery, profileQuery, walletQuery } from "@/lib/player-queries";

const tabClass =
  "flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2 font-display text-base transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-btn-grey/40 sm:flex-none sm:gap-2 sm:px-4 sm:text-lg";

export function PlayerNav() {
  const { user } = useRouteContext({ from: "/_authenticated" });
  const { data: tokens } = useSuspenseQuery(walletQuery(user.id));
  const { data: profile } = useSuspenseQuery(profileQuery(user.id));
  const { data: isAdmin } = useSuspenseQuery(isAdminQuery(user.id));
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function handleLogOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
        <Link to="/" className="text-logo text-3xl text-logo-grey">
          Whitelet
        </Link>

        <nav aria-label="Player menu" className="order-last flex w-full gap-1 sm:order-none sm:w-auto sm:gap-2">
          <Link
            to="/market"
            className={tabClass}
            activeProps={{ className: "bg-btn-grey text-btn-grey-foreground" }}
            inactiveProps={{ className: "text-muted-foreground hover:bg-secondary" }}
          >
            <Store className="h-5 w-5" aria-hidden="true" /> Market
          </Link>
          <Link
            to="/blooks"
            className={tabClass}
            activeProps={{ className: "bg-btn-grey text-btn-grey-foreground" }}
            inactiveProps={{ className: "text-muted-foreground hover:bg-secondary" }}
          >
            <Sparkles className="h-5 w-5" aria-hidden="true" /> Blooks
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              className={tabClass}
              activeProps={{ className: "bg-btn-grey text-btn-grey-foreground" }}
              inactiveProps={{ className: "text-muted-foreground hover:bg-secondary" }}
            >
              <ShieldCheck className="h-5 w-5" aria-hidden="true" /> Admin
            </Link>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <span className="hidden font-bold text-muted-foreground md:inline">{profile?.username}</span>
          <span
            className="flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 font-display text-lg text-primary-foreground"
            aria-label={`${tokens} tokens`}
          >
            <Coins className="h-5 w-5" aria-hidden="true" />
            {tokens.toLocaleString()}
          </span>
          <button
            type="button"
            onClick={handleLogOut}
            aria-label="Log out"
            title="Log out"
            className="rounded-xl p-2 text-muted-foreground hover:bg-secondary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-btn-grey/40"
          >
            <LogOut className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}

export function PlayerPageError({ error }: { error: unknown }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div role="alert" className="max-w-sm rounded-3xl border border-border bg-card p-8 text-center shadow-card">
        <p className="text-2xl font-black">Oops!</p>
        <p className="mt-2 font-semibold text-muted-foreground">
          {error instanceof Error ? error.message : "Something went wrong loading this page."}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="btn-chunky-grey mt-6 w-full rounded-2xl bg-btn-grey px-6 py-3 font-display text-xl text-btn-grey-foreground"
        >
          Try again
        </button>
      </div>
    </main>
  );
}
