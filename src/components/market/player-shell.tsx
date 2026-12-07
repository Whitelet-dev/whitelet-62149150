import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, useNavigate, useRouteContext } from "@tanstack/react-router";
import { Coins, LogOut, MessageCircle, ShieldCheck, UserRound, Users } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { isAdminQuery, walletQuery } from "@/lib/player-queries";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { onlinePlayersQuery } from "@/lib/chat";
import { usePlayerActivity } from "@/hooks/use-player-activity";

/** Sizes are pixels from the owner's 945x708 Scratch market screen, scaled to the window. */
export const u = (n: number) => `calc(var(--u) * ${n})`;

const SIDEBAR_WIDTH = 268;
const EDGE_WIDTH = 13;
const ROW_TOP = 103;
const ROW_HEIGHT = 72;

function comingSoon() {
  toast("Coming soon!");
}

/** Sidebar + page area shared by every signed-in page. */
export function PlayerShell({
  children,
  backdrop,
  className,
}: {
  children: ReactNode;
  backdrop?: ReactNode;
  className?: string;
}) {
  return (
    <div className="market-stage flex h-dvh overflow-hidden bg-background">
      <PlayerSidebar />
      <div className="relative min-w-0 flex-1">
        {backdrop && <div className="pointer-events-none absolute inset-0 overflow-hidden">{backdrop}</div>}
        <div className={cn("relative h-full overflow-y-auto", className)}>{children}</div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-30 bg-gradient-to-r from-[var(--sidebar-shadow)] to-transparent"
          style={{ width: u(28) }}
        />
        <PlayerCorner />
      </div>
    </div>
  );
}

type Row = { label: string; icon: ReactNode; to?: "/profile" | "/stats" | "/market" | "/blooks" | "/admin" | "/chat" };

function PlayerSidebar() {
  const { user } = useRouteContext({ from: "/_authenticated" });
  const { data: isAdmin } = useSuspenseQuery(isAdminQuery(user.id));

  const rows: Row[] = [
    { label: "Profile", to: "/profile", icon: <UserRound style={{ width: u(32), height: u(32) }} strokeWidth={3} aria-hidden="true" /> },
    { label: "Market", to: "/market", icon: <MarketIcon style={{ width: u(25), height: u(42) }} /> },
    { label: "Icons", to: "/blooks", icon: <span className="block bg-scratch-ink" style={{ width: u(25), height: u(25) }} /> },
    { label: "Leaderboard", icon: <PodiumIcon style={{ width: u(43), height: u(18) }} /> },
    { label: "Stats", to: "/stats", icon: <StatsIcon style={{ width: u(35), height: u(36) }} /> },
    { label: "Chat", to: "/chat", icon: <MessageCircle style={{ width: u(32), height: u(32) }} strokeWidth={3} aria-hidden="true" /> },
  ];
  if (isAdmin) {
    rows.push({
      label: "Admin",
      to: "/admin",
      icon: <ShieldCheck style={{ width: u(32), height: u(32) }} strokeWidth={3} aria-hidden="true" />,
    });
  }

  const rowClass = "sidebar-row scratch-ink relative flex w-full items-center whitespace-nowrap text-left font-scratch font-bold";
  const rowStyle: CSSProperties = {
    height: u(ROW_HEIGHT),
    paddingLeft: u(6),
    fontSize: u(41),
    letterSpacing: "-0.035em",
  };

  return (
    <aside className="relative z-40 flex h-full shrink-0" aria-label="Player menu">
      <div className="relative h-full bg-sidebar-panel" style={{ width: u(SIDEBAR_WIDTH) }}>
        <Link
          to="/"
          className="scratch-logo absolute whitespace-nowrap focus-visible:outline-none"
          style={{ left: u(5), top: u(25), fontSize: u(55) }}
        >
          Whitelet
        </Link>

        <nav
          className="absolute inset-x-0 bg-gradient-to-r from-[var(--sidebar-band)] to-transparent"
          style={{ top: u(ROW_TOP), backgroundSize: `${u(140)} 100%`, backgroundRepeat: "no-repeat" }}
        >
          <ul>
            {rows.map((row) => (
              <li key={row.label}>
                {row.to ? (
                  <Link to={row.to} className={rowClass} style={rowStyle}>
                    <span className="inline-block origin-left" style={{ transform: "scaleX(0.84)" }}>
                      {row.label}
                    </span>
                    <span className="absolute inset-y-0 flex items-center text-scratch-ink" style={{ right: u(SIDEBAR_WIDTH - 260) }}>
                      {row.icon}
                    </span>
                  </Link>
                ) : (
                  <button type="button" onClick={comingSoon} className={rowClass} style={rowStyle}>
                    <span className="inline-block origin-left" style={{ transform: "scaleX(0.84)" }}>
                      {row.label}
                    </span>
                    <span className="absolute inset-y-0 flex items-center text-scratch-ink" style={{ right: u(SIDEBAR_WIDTH - 260) }}>
                      {row.icon}
                    </span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="absolute text-scratch-ink" style={{ left: u(71), bottom: u(3), width: u(176), height: u(36) }}>
          <BottomButton label="Credits" style={{ left: 0, bottom: 0, width: u(35), height: u(35) }}>
            <CopyrightIcon />
          </BottomButton>
          <BottomButton label="Play" style={{ left: u(71), bottom: u(5), width: u(34), height: u(25) }}>
            <PlayIcon />
          </BottomButton>
          <BottomButton label="News" style={{ left: u(132), bottom: u(3), width: u(44), height: u(29) }}>
            <NewsIcon />
          </BottomButton>
        </div>
      </div>
      <div aria-hidden="true" className="sidebar-edge h-full" style={{ width: u(EDGE_WIDTH) }} />
    </aside>
  );
}

function BottomButton({ label, style, children }: { label: string; style: CSSProperties; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={comingSoon}
      aria-label={label}
      title={label}
      className="absolute transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-scratch-ink active:scale-95"
      style={style}
    >
      {children}
    </button>
  );
}

/** Small coin count and log-out button in the top-right corner. */
function PlayerCorner() {
  const { user } = useRouteContext({ from: "/_authenticated" });
  const { data: tokens } = useSuspenseQuery(walletQuery(user.id));
  usePlayerActivity(user.id);
  const { data: online } = useQuery(onlinePlayersQuery(user.id));
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function handleLogOut() {
    await supabase.rpc("chat_leave");
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const pill = "scratch-btn scratch-ink flex items-center font-scratch font-bold";
  return (
    <div className="absolute z-30 flex items-start" style={{ top: u(8), right: u(10), gap: u(8) }}>
      <Button asChild variant="ghost" className={pill} style={{ height: u(30), paddingInline: u(8), fontSize: u(17) }}>
        <Link to="/chat" title="Online players and chat" aria-label={`${online?.length ?? 0} online — open chat`}><Users aria-hidden="true" /> {online?.length ?? 0}</Link>
      </Button>
      <span
        className={pill}
        style={{ height: u(30), paddingInline: u(10), gap: u(6), fontSize: u(17), ["--depth" as string]: u(3), ["--soft" as string]: u(6) }}
        aria-label={`${tokens} tokens`}
      >
        <Coins style={{ width: u(18), height: u(18) }} aria-hidden="true" />
        {tokens.toLocaleString()}
      </span>
      <button
        type="button"
        onClick={handleLogOut}
        aria-label="Log out"
        title="Log out"
        className={cn(pill, "justify-center")}
        style={{ height: u(30), width: u(34), ["--depth" as string]: u(3), ["--soft" as string]: u(6) }}
      >
        <LogOut style={{ width: u(17), height: u(17) }} aria-hidden="true" />
      </button>
    </div>
  );
}

function MarketIcon({ style }: { style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 24 41" style={style} fill="currentColor" aria-hidden="true">
      <path d="M12 0 L23 11 L23 15 L1 15 L1 11 Z" />
      <rect x="1" y="17" width="22" height="24" />
      <path d="M3 21.5 q4.5 4.5 9 0 q4.5 4.5 9 0" fill="none" stroke="var(--sidebar-panel)" strokeWidth="2.2" />
    </svg>
  );
}

function PodiumIcon({ style }: { style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 43 18" style={style} fill="currentColor" aria-hidden="true">
      <rect x="0" y="7" width="14" height="11" />
      <rect x="13" y="0" width="16" height="18" />
      <rect x="28" y="11" width="15" height="7" />
    </svg>
  );
}

function StatsIcon({ style }: { style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 35 36" style={style} fill="currentColor" aria-hidden="true">
      <rect x="3" y="27" width="4" height="9" />
      <rect x="9" y="23" width="4" height="13" />
      <rect x="15" y="19" width="4" height="17" />
      <rect x="21" y="15" width="4" height="21" />
      <path d="M1 25 L29 6" stroke="currentColor" strokeWidth="3" />
      <polygon points="34,2 23,3.5 31,11" />
    </svg>
  );
}

function CopyrightIcon() {
  return (
    <svg viewBox="0 0 36 36" className="h-full w-full" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="18" cy="18" r="15.5" strokeWidth="3.5" />
      <path d="M23.5 13 A7 7 0 1 0 23.5 23" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 34 25" className="h-full w-full" fill="none" stroke="currentColor" aria-hidden="true">
      <polygon points="3,3 30,12.5 3,22" strokeWidth="4.5" strokeLinejoin="miter" />
    </svg>
  );
}

function NewsIcon() {
  return (
    <svg viewBox="0 0 44 29" className="h-full w-full" fill="none" stroke="currentColor" aria-hidden="true">
      <rect x="7" y="2" width="35" height="25" rx="2" strokeWidth="3.5" />
      <path d="M7 7 H2.5 V24 a3 3 0 0 0 4.5 2.6" strokeWidth="3" />
      <rect x="12" y="8" width="11" height="8" fill="currentColor" stroke="none" />
      <path d="M26 9.5 H37 M26 14.5 H37 M12 21 H37" strokeWidth="3" />
    </svg>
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
