import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";

import { BlookRain } from "@/components/blook-rain";
import { supabase } from "@/integrations/supabase/client";
import { firstError, passwordSchema } from "@/lib/auth-schemas";

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Pick a new password — Whitelet" },
      { name: "description", content: "Choose a new password for your Whitelet account." },
      { property: "og:title", content: "Pick a new password — Whitelet" },
      { property: "og:description", content: "Choose a new password for your Whitelet account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = passwordSchema.safeParse(password);
    const msg = firstError(parsed);
    if (msg) return setError(msg);
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setError(error.message);
    navigate({ to: "/play" });
  }

  return (
    <main className="bg-background relative flex min-h-screen flex-col items-center justify-center gap-6 overflow-hidden px-4">
      <BlookRain />
      <h1 className="text-logo relative z-10 text-5xl text-logo-grey sm:text-6xl">Whitelet</h1>
      <section className="animate-pop-in relative z-10 w-full max-w-sm rounded-3xl border border-border bg-card p-8 text-card-foreground shadow-card">
        <h2 className="text-center text-2xl font-black">Pick a new password</h2>
        {ready ? (
          <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3" noValidate>
            <input
              className="w-full rounded-2xl border-2 border-input bg-background px-4 py-3 font-semibold text-foreground placeholder:text-muted-foreground focus-visible:border-btn-grey focus-visible:outline-none"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              autoComplete="new-password"
              aria-label="New password"
              maxLength={72}
            />
            {error ? (
              <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm font-bold text-destructive">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={busy}
              className="btn-chunky-grey mt-2 w-full rounded-2xl bg-btn-grey px-6 py-3 font-display text-xl text-btn-grey-foreground disabled:opacity-60"
            >
              {busy ? "Saving…" : "Save Password"}
            </button>
          </form>
        ) : (
          <p className="mt-3 text-center font-semibold text-muted-foreground">
            Open this page from the reset link in your email.
          </p>
        )}
      </section>
    </main>
  );
}
