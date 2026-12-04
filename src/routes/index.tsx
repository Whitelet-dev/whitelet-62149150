import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { BlookRain } from "@/components/blook-rain";
import { supabase } from "@/integrations/supabase/client";
import { statsQuery, walletQuery } from "@/lib/player-queries";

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

/** Sizes are pixels from the owner's 945x708 Scratch screenshot, scaled to the screen. */
const u = (n: number) => `calc(var(--u) * ${n})`;

/** The panel's diagonal edge leans the same way as the Scratch screen. */
const SKEW = "skewX(8.76deg)";
const OFFSCREEN = "1000px";
const PANEL_WIDTH = 416;

const bigButton = "scratch-btn scratch-text block w-full whitespace-nowrap text-left font-scratch font-extrabold tracking-[-0.075em]";
const smallButton = "scratch-btn scratch-text flex items-center justify-center whitespace-nowrap font-scratch font-extrabold tracking-[-0.07em]";

const NEWS = ["The Market is open — spend tokens on boxes!", "Collect them all on the Blooks page.", "More games are coming soon."];

function comingSoon() {
  toast("Coming soon!");
}

/** One skewed band behind the panel (dark edge, grey line, soft glow). */
function EdgeBand({ extra, className }: { extra: number; className: string }) {
  return (
    <div
      aria-hidden="true"
      className={`absolute inset-y-0 origin-top-left ${className}`}
      style={{ left: `-${OFFSCREEN}`, width: `calc(${OFFSCREEN} + ${u(PANEL_WIDTH + extra)})`, transform: SKEW }}
    />
  );
}

function Index() {
  const [userId, setUserId] = useState<string | null>(null);
  const signedIn = userId !== null;

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  const big = { height: u(66), paddingLeft: u(18), paddingBottom: u(16), fontSize: u(43), ["--depth" as string]: u(11), ["--soft" as string]: u(24) };

  return (
    <main className="scratch-stage relative h-dvh overflow-hidden bg-background">
      <BlookRain />

      {/* Slanted grey panel: soft glow, dark edge, thin grey line, then the panel itself */}
      <div className="absolute inset-y-0 left-0 z-10">
        <EdgeBand extra={29} className="bg-gradient-to-r from-panel-edge-soft from-[calc(100%-var(--u)*12)] to-transparent" />
        <EdgeBand extra={17} className="bg-panel-edge" />
        <EdgeBand extra={5} className="bg-panel-edge-line" />

        <div
          className="absolute inset-y-0 origin-top-left overflow-hidden bg-panel"
          style={{ left: `-${OFFSCREEN}`, width: `calc(${OFFSCREEN} + ${u(PANEL_WIDTH)})`, transform: SKEW }}
        >
          {/* Undo the skew so the contents stand upright; the panel still clips them on the slant */}
          <div
            className="absolute inset-y-0 left-0 origin-top-left"
            style={{ width: `calc(${OFFSCREEN} + ${u(760)})`, paddingLeft: OFFSCREEN, transform: "skewX(-8.76deg)" }}
          >
            <div className="relative h-full">
              <header>
                <h1 className="scratch-logo absolute whitespace-nowrap" style={{ left: u(28), top: u(14), fontSize: u(81) }}>
                  Whitelet
                </h1>
                <p
                  className="scratch-ink absolute font-scratch font-bold tracking-[-0.04em]"
                  style={{ left: u(36), top: u(97), width: u(112), fontSize: u(25), lineHeight: u(29) }}
                >
                  Knock&#8209;off of Blooket
                </p>
              </header>

              <nav aria-label="Main menu" className="absolute inset-x-0 flex flex-col" style={{ top: u(189), gap: u(14) }}>
                {signedIn ? (
                  <Link to="/market" className={bigButton} style={big}>
                    Play
                  </Link>
                ) : (
                  <>
                    <Link to="/auth" search={{ mode: "signup" }} className={bigButton} style={{ ...big, paddingLeft: u(10) }}>
                      Create an Account
                    </Link>
                    <Link to="/auth" className={bigButton} style={big}>
                      Log In
                    </Link>
                  </>
                )}
                <button type="button" onClick={comingSoon} className={bigButton} style={big}>
                  See Updates/News
                </button>
              </nav>

              <section
                aria-labelledby="short-news"
                className="scratch-ink absolute font-scratch font-bold"
                style={{ left: u(34), top: signedIn ? u(374) : u(452), width: u(400) }}
              >
                <h2 id="short-news" className="tracking-[-0.04em]" style={{ fontSize: u(22), lineHeight: u(28) }}>
                  Short News:
                </h2>
                <ul style={{ fontSize: u(17), lineHeight: u(25) }}>
                  {NEWS.map((item) => (
                    <li key={item} className="flex" style={{ gap: u(8) }}>
                      <span aria-hidden="true" className="font-extrabold">
                        *
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </section>

              <footer className="absolute left-0" style={{ bottom: u(4) }}>
                <div className="flex" style={{ gap: u(5), marginBottom: u(10) }}>
                  <button
                    type="button"
                    onClick={comingSoon}
                    className={smallButton}
                    style={{ width: u(122), height: u(30), fontSize: u(12) }}
                  >
                    Downgrade to Starter
                  </button>
                  <button
                    type="button"
                    onClick={comingSoon}
                    className={smallButton}
                    style={{ width: u(122), height: u(30), fontSize: u(16) }}
                  >
                    Upgrade to Plus
                  </button>
                </div>
                <p className="scratch-ink whitespace-nowrap font-scratch font-bold tracking-[-0.03em]" style={{ fontSize: u(16), lineHeight: u(18) }}>
                  Copyright ©2026 LLC. Whitelet
                </p>
              </footer>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom-right tray */}
      <div className="absolute bottom-0 right-0 z-10 flex items-end">
        <div style={{ marginRight: u(15), marginBottom: u(6) }}>
          <CoinTile userId={userId} />
        </div>
        <div className="flex" style={{ gap: u(2), marginBottom: u(13) }}>
          <button type="button" onClick={comingSoon} className={smallButton} style={{ width: u(89), height: u(29), fontSize: u(15) }}>
            Credits
          </button>
          <button type="button" onClick={comingSoon} className={smallButton} style={{ width: u(89), height: u(29), fontSize: u(15) }}>
            Request
          </button>
          <button
            type="button"
            onClick={comingSoon}
            aria-label="Favorite"
            className={smallButton}
            style={{ width: u(46), height: u(29) }}
          >
            <Heart className="text-scratch-ink" style={{ width: u(22), height: u(22) }} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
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
    queryClient.invalidateQueries({ queryKey: statsQuery(userId).queryKey });
    if (row.earned > 0) {
      const id = nextPop.current++;
      setPops((p) => [...p, { id, amount: row.earned }]);
      window.setTimeout(() => setPops((p) => p.filter((x) => x.id !== id)), 900);
    }
  }

  return (
    <div className="relative flex flex-col items-center">
      {pops.map((p) => (
        <span
          key={p.id}
          aria-hidden="true"
          className="animate-float-up scratch-text pointer-events-none absolute left-1/2 font-display"
          style={{ top: u(-12), fontSize: u(26) }}
        >
          +{p.amount}
        </span>
      ))}
      <div className="transition-transform duration-500 ease-out" style={{ transform: `rotate(${turns * 360}deg)` }}>
        <button
          type="button"
          onClick={handleTap}
          aria-label={userId ? "Tap for coins" : "Tap for coins (log in first)"}
          className="scratch-tile flex items-center justify-center"
          style={{ width: u(48), height: u(43) }}
        >
          <span className="scratch-tile-ink" style={{ fontSize: u(34) }} aria-hidden="true">
            W
          </span>
        </button>
      </div>
    </div>
  );
}
