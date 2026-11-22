import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { BlookRain } from "@/components/blook-rain";
import { GoogleLogo, LovableMark } from "@/components/auth/provider-buttons";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { firstError, logInSchema, signUpSchema, usernameToEmail } from "@/lib/auth-schemas";

type Mode = "login" | "signup";

export const Route = createFileRoute("/auth")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { mode?: Mode } =>
    search["mode"] === "signup" ? { mode: "signup" } : {},
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/market" });
  },
  head: () => ({
    meta: [
      { title: "Log in or sign up — Whitelet" },
      { name: "description", content: "Log in to Whitelet or make a free player account with a username." },
      { property: "og:title", content: "Log in or sign up — Whitelet" },
      { property: "og:description", content: "Log in to Whitelet or make a free player account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

const inputClass =
  "w-full rounded-2xl border-2 border-input bg-background px-4 py-3 font-semibold text-foreground placeholder:text-muted-foreground focus-visible:border-btn-grey focus-visible:outline-none";

function AuthPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [mode, setMode] = useState<Mode>(search.mode ?? "login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (mode === "signup") {
      const parsed = signUpSchema.safeParse({ username, password });
      const msg = firstError(parsed);
      if (msg || !parsed.success) return setError(msg);
      setBusy(true);
      const { data: free, error: checkError } = await supabase.rpc("username_available", {
        _username: parsed.data.username,
      });
      if (checkError) {
        setBusy(false);
        return setError("Couldn't check that username. Try again.");
      }
      if (!free) {
        setBusy(false);
        return setError("That username is taken. Try another one.");
      }
      const { data, error } = await supabase.auth.signUp({
        email: usernameToEmail(parsed.data.username),
        password: parsed.data.password,
        options: { data: { username: parsed.data.username } },
      });
      setBusy(false);
      if (error) {
        return setError(
          /already registered/i.test(error.message) ? "That username is taken. Try another one." : error.message,
        );
      }
      if (!data.session) return setError("Account made! Switch to Log In to sign in.");
      navigate({ to: "/market" });
      return;
    }

    const parsed = logInSchema.safeParse({ username, password });
    const msg = firstError(parsed);
    if (msg || !parsed.success) return setError(msg);
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: usernameToEmail(parsed.data.username),
      password: parsed.data.password,
    });
    setBusy(false);
    if (error) {
      return setError(
        error.message === "Invalid login credentials" ? "Wrong username or password." : error.message,
      );
    }
    navigate({ to: "/market" });
  }

  async function handleProvider(provider: "google" | "lovable") {
    setError(null);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      toast.error("Couldn't sign you in. Please try again.");
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/market" });
  }

  const title = mode === "signup" ? "Make an account" : "Welcome back!";
  const submitLabel = mode === "signup" ? "Sign Up" : "Log In";

  return (
    <main className="bg-background relative flex min-h-screen flex-col items-center justify-center gap-6 overflow-hidden px-4 py-10">
      <BlookRain />

      <Link to="/" className="text-logo relative z-10 text-5xl text-logo-grey sm:text-6xl">
        Whitelet
      </Link>

      <section className="animate-pop-in relative z-10 w-full max-w-sm rounded-3xl border border-border bg-card p-6 text-card-foreground shadow-card sm:p-8">
        <div className="mb-6 grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1" role="tablist">
          {(["login", "signup"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => switchMode(m)}
              className={`rounded-xl py-2 font-black transition-colors ${
                mode === m ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {m === "login" ? "Log In" : "Sign Up"}
            </button>
          ))}
        </div>

        <h2 className="text-center text-2xl font-black">{title}</h2>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3" noValidate>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-black">Username</span>
            <input
              className={inputClass}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={mode === "signup" ? "cool_player" : "Your username"}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={20}
            />
          </label>

          <div className="flex flex-col gap-1">
            <label htmlFor="auth-password" className="text-sm font-black">
              Password
            </label>
            <input
              id="auth-password"
              className={inputClass}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "signup" ? "At least 6 characters" : "Your password"}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              maxLength={72}
            />
          </div>

          {error ? (
            <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm font-bold text-destructive">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="btn-chunky-grey mt-2 w-full rounded-2xl bg-btn-grey px-6 py-3 font-display text-xl text-btn-grey-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-btn-grey/50 disabled:opacity-60"
          >
            {busy ? "One sec…" : submitLabel}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs font-black uppercase text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          or
          <span className="h-px flex-1 bg-border" />
        </div>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => handleProvider("google")}
            className="google-btn flex h-11 w-full items-center justify-center gap-[10px] rounded-2xl px-3 text-sm font-medium"
          >
            <GoogleLogo />
            Continue with Google
          </button>
          <button
            type="button"
            onClick={() => handleProvider("lovable")}
            className="flex h-11 w-full items-center justify-center gap-[10px] rounded-2xl border border-input bg-background px-3 text-sm font-semibold text-foreground hover:bg-muted [&_svg]:size-[18px]"
          >
            <LovableMark />
            Continue with Lovable
          </button>
        </div>
      </section>
    </main>
  );
}
