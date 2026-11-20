import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { BlookRain } from "@/components/blook-rain";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Whitelet — Play, learn, and win" },
      { name: "description", content: "Whitelet is a fun quiz game for classrooms. Log in to start playing." },
      { property: "og:title", content: "Whitelet — Play, learn, and win" },
      { property: "og:description", content: "A fun quiz game for classrooms. Log in to start playing." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(!!session));
    return () => sub.subscription.unsubscribe();
  }, []);

  return (
    <main className="bg-background relative flex min-h-screen flex-col items-center justify-center gap-8 overflow-hidden px-4">
      <BlookRain />

      <h1 className="text-logo relative z-10 text-6xl text-logo-grey sm:text-7xl">Whitelet</h1>

      <section className="animate-pop-in relative z-10 w-full max-w-sm rounded-3xl border border-border bg-card p-8 text-center text-card-foreground shadow-card">
        <p className="text-2xl font-black">Ready to play?</p>
        <p className="mt-1 font-semibold text-muted-foreground">
          {signedIn ? "You're logged in. Let's go!" : "Log in to join the fun."}
        </p>

        <Link
          to={signedIn ? "/market" : "/auth"}
          className="btn-chunky-grey mt-6 block w-full rounded-2xl bg-btn-grey px-6 py-4 font-display text-2xl text-btn-grey-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-btn-grey/50"
        >
          {signedIn ? "Play" : "Log In"}
        </Link>
      </section>
    </main>
  );
}
