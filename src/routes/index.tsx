import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Coins, Heart } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { BlookRain } from "@/components/blook-rain";
import { supabase } from "@/integrations/supabase/client";
import { walletQuery } from "@/lib/player-queries";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Whitelet — Play, learn, and win" },
      { name: "description", content: "Whitelet is a fun quiz game for classrooms. Make an account or log in to start playing." },
      { property: "og:title", content: "Whitelet — Play, learn, and win" },
      { property: "og:description", content: "A fun quiz game for classrooms. Make an account or log in to start playing." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const SLANT = "[clip-path:polygon(0_0,92%_0,100%_100%,0_100%)] sm:[clip-path:polygon(0_0,82%_0,100%_100%,0_100%)]";

const bigButton = "menu-btn text-outline block w-full px-5 py-2.5 text-left text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl";
const smallButton = "menu-btn text-outline rounded-sm px-2 py-1 text-[11px] font-black [--menu-depth:4px]";

const NEWS = ["The Market is open — spend tokens on boxes!", "Collect them all on the Blooks page.", "More games are coming soon."];

function comingSoon() {
  toast("Coming soon!");
}

function Index() {
  const [userId, setUserId] = useState<string | null>(null);
  const signedIn = userId !== null;

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  return (
    <main className="relative min-h-screen overflow-hidden bg-background">
      <BlookRain />

      {/* Slanted side panel with a dark edge and a soft shadow band */}
      <div className="relative z-10 flex min-h-screen w-full flex-col sm:w-[min(560px,60vw)]">
        <div aria-hidden="true" className={`absolute inset-y-0 left-0 w-[calc(100%+40px)] bg-panel-edge-soft ${SLANT}`} />
        <div aria-hidden="true" className={`absolute inset-y-0 left-0 w-[calc(100%+12px)] bg-panel-edge ${SLANT}`} />

        <div className={`relative flex min-h-screen w-full flex-col bg-panel pb-3 ${SLANT}`}>
          <header className="px-6 pt-5 sm:px-8">
            <h1 className="text-logo-white text-6xl sm:text-7xl">Whitelet</h1>
            <p className="mt-2 max-w-[8rem] text-2xl font-black leading-tight text-foreground">Knock&#8209;off of Blooket</p>
          </header>

          <nav aria-label="Main menu" className="mt-3 flex flex-col gap-5">
            {signedIn ? (
              <Link to="/market" className={bigButton}>
                Play
              </Link>
            ) : (
              <>
                <Link to="/auth" search={{ mode: "signup" }} className={bigButton}>
                  Create an Account
                </Link>
                <Link to="/auth" className={bigButton}>
                  Log In
                </Link>
              </>
            )}
            <button type="button" onClick={comingSoon} className={bigButton}>
              See Updates/News
            </button>
          </nav>

          <section aria-labelledby="short-news" className="mt-8 px-6 sm:px-9">
            <h2 id="short-news" className="text-xl font-black text-foreground">
              Short News:
            </h2>
            <ul className="mt-1 space-y-1 pr-16 font-bold text-foreground">
              {NEWS.map((item) => (
                <li key={item} className="flex gap-2">
                  <span aria-hidden="true" className="font-black">*</span>
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <footer className="mt-auto pt-8">
            <div className="flex gap-1.5">
              <button type="button" onClick={comingSoon} className={smallButton}>
                Downgrade to Starter
              </button>
              <button type="button" onClick={comingSoon} className={smallButton}>
                Upgrade to Plus
              </button>
            </div>
            <p className="mt-2 text-sm font-black text-foreground">Copyright ©2026 LLC. Whitelet</p>
          </footer>
        </div>
      </div>

      {/* Bottom-right tray */}
      <div className="relative z-10 flex items-end justify-end gap-1 p-3 sm:absolute sm:bottom-0 sm:right-0">
        <CoinTile userId={userId} />
        <button type="button" onClick={comingSoon} className={`${smallButton} w-[5.5rem] py-2 text-sm`}>
          Credits
        </button>
        <button type="button" onClick={comingSoon} className={`${smallButton} w-[5.5rem] py-2 text-sm`}>
          Request
        </button>
        <button
          type="button"
          onClick={comingSoon}
          aria-label="Favorite"
          className={`${smallButton} flex h-9 w-10 items-center justify-center`}
        >
          <Heart className="h-5 w-5 text-menu-ink" aria-hidden="true" />
        </button>
      </div>
    </main>
  );
}

type Pop = { id: number; amount: number };

/** The W tile: spins on every tap and gives signed-in players 1–5 tokens. */
function CoinTile({ userId }: { userId: string | null }) {
  const queryClient = useQueryClient();
  const [turns, setTurns] = useState(0);
  const [pops, setPops] = useState<Pop[]>([]);
  const nextPop = useRef(0);
  const { data: tokens } = useQuery({ ...walletQuery(userId ?? ""), enabled: userId !== null });

  async function handleTap() {
    setTurns((t) => t + 1);
    if (!userId) {
      toast("Log in to collect coins!");
      return;
    }
    const { data, error } = await supabase.rpc("tap_for_tokens");
    const row = data?.[0];
    if (error || !row) {
      toast.error("Couldn't collect coins. Try again.");
      return;
    }
    queryClient.setQueryData(walletQuery(userId).queryKey, row.tokens_now);
    if (row.earned > 0) {
      const id = nextPop.current++;
      setPops((p) => [...p, { id, amount: row.earned }]);
      window.setTimeout(() => setPops((p) => p.filter((x) => x.id !== id)), 900);
    }
  }

  return (
    <div className="relative flex flex-col items-center gap-1">
      {userId !== null && tokens !== undefined && (
        <span
          className="flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 font-display text-sm text-primary-foreground"
          aria-live="polite"
          aria-label={`${tokens} tokens`}
        >
          <Coins className="h-4 w-4" aria-hidden="true" />
          {tokens.toLocaleString()}
        </span>
      )}
      {pops.map((p) => (
        <span
          key={p.id}
          aria-hidden="true"
          className="animate-float-up text-outline pointer-events-none absolute -top-2 left-1/2 font-display text-2xl"
        >
          +{p.amount}
        </span>
      ))}
      <div className="transition-transform duration-500 ease-out" style={{ transform: `rotate(${turns * 360}deg)` }}>
        <button
          type="button"
          onClick={handleTap}
          aria-label={userId ? "Tap for coins" : "Tap for coins (log in first)"}
          className="menu-btn flex h-12 w-12 items-center justify-center rounded-md [--menu-depth:4px]"
        >
          <span className="text-logo-white text-3xl" aria-hidden="true">
            W
          </span>
        </button>
      </div>
    </div>
  );
}
