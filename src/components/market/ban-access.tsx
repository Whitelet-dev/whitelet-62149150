import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { ShieldX } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { banStatusQuery } from "@/lib/moderation";

/** Covers every page for a signed-in banned account, including the public home. */
export function BanAccess({ userId, children }: { userId: string; children: ReactNode }) {
  const { data: ban, isPending, error, refetch } = useQuery(banStatusQuery(userId));
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  async function logOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }
  if (isPending) return <main className="flex min-h-dvh items-center justify-center bg-background"><p role="status">Checking your account…</p></main>;
  if (error) return <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background"><p role="alert">Couldn't check your account. Please try again.</p><Button onClick={() => void refetch()}>Try again</Button><Button variant="outline" onClick={() => void logOut()}>Log out</Button></main>;
  if (!ban) return children;
  return <main className="flex min-h-dvh items-center justify-center bg-background px-4">
    <section className="w-full max-w-lg rounded-3xl border border-border bg-card p-8 text-center shadow-card">
      <ShieldX className="mx-auto size-16 text-destructive" aria-hidden="true" />
      <h1 className="mt-5 font-display text-4xl">You got banned</h1>
      <h2 className="mt-6 font-bold">Reason</h2>
      <p className="mt-2 whitespace-pre-wrap break-words text-muted-foreground">{ban.reason}</p>
      <p className="mt-6 font-bold">{ban.expires_at ? `Your ban ends on ${new Date(ban.expires_at).toLocaleString()}.` : "This ban lasts until you are unbanned."}</p>
      <p className="mt-2 text-sm text-muted-foreground">Your access returns automatically when the ban ends or you are unbanned.</p>
      <Button variant="outline" className="mt-6" onClick={() => void logOut()}>Log out</Button>
    </section>
  </main>;
}