import { createFileRoute } from "@tanstack/react-router";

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
  return (
    <main className="bg-playground flex min-h-screen flex-col items-center justify-center gap-8 px-4">
      <h1 className="text-logo text-6xl text-foreground sm:text-7xl">Whitelet</h1>

      <section className="animate-pop-in w-full max-w-sm rounded-3xl bg-card p-8 text-center text-card-foreground shadow-card">
        <p className="text-2xl font-black">Ready to play?</p>
        <p className="mt-1 font-semibold text-muted-foreground">Log in to join the fun.</p>

        <button
          type="button"
          className="btn-chunky mt-6 w-full rounded-2xl bg-primary px-6 py-4 font-display text-2xl text-primary-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
        >
          Log In
        </button>
      </section>
    </main>
  );
}
