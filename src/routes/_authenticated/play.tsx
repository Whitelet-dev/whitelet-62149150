import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { BlookRain } from "@/components/blook-rain";
import { supabase } from "@/integrations/supabase/client";

const myProfileQuery = (userId: string) =>
  queryOptions({
    queryKey: ["profile", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("username")
        .eq("id", userId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

export const Route = createFileRoute("/_authenticated/play")({
  head: () => ({
    meta: [
      { title: "Play — Whitelet" },
      { name: "description", content: "Your Whitelet player home. Get ready to play quiz games." },
      { property: "og:title", content: "Play — Whitelet" },
      { property: "og:description", content: "Your Whitelet player home." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(myProfileQuery(context.user.id)),
  component: PlayPage,
});

function PlayPage() {
  const { user } = Route.useRouteContext();
  const { data: profile } = useSuspenseQuery(myProfileQuery(user.id));
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function handleLogOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <main className="bg-background relative flex min-h-screen flex-col items-center justify-center gap-8 overflow-hidden px-4">
      <BlookRain />
      <h1 className="text-logo relative z-10 text-6xl text-logo-grey sm:text-7xl">Whitelet</h1>

      <section className="animate-pop-in relative z-10 w-full max-w-sm rounded-3xl border border-border bg-card p-8 text-center text-card-foreground shadow-card">
        <p className="text-2xl font-black">Hi, {profile?.username ?? "player"}!</p>
        <p className="mt-1 font-semibold text-muted-foreground">You're logged in. Games are coming soon.</p>

        <button
          type="button"
          onClick={handleLogOut}
          className="btn-chunky-grey mt-6 w-full rounded-2xl bg-btn-grey px-6 py-3 font-display text-xl text-btn-grey-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-btn-grey/50"
        >
          Log Out
        </button>
      </section>
    </main>
  );
}
