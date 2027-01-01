import { useMutation, useQueryClient, useSuspenseInfiniteQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Mail } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PlayerPageError, PlayerShell } from "@/components/market/player-shell";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { banDurationError, banInboxQuery, banReviewerQuery } from "@/lib/moderation";
import { ensurePlayerData } from "@/lib/player-queries";

export const Route = createFileRoute("/_authenticated/inbox")({
  head: () => ({ meta: [
    { title: "Inbox — Whitelet" },
    { name: "description", content: "Read Whitelet ban requests and review them with your Owner or Co-Owner badge." },
    { property: "og:title", content: "Inbox — Whitelet" },
    { property: "og:description", content: "Your Whitelet moderation inbox." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  loader: ({ context }) => Promise.all([
    ensurePlayerData(context.queryClient, context.user.id),
    context.queryClient.ensureQueryData(banReviewerQuery(context.user.id)),
    context.queryClient.ensureInfiniteQueryData(banInboxQuery(context.user.id)),
  ]),
  component: InboxPage,
  errorComponent: PlayerPageError,
  notFoundComponent: () => <PlayerPageError error={new Error("That inbox doesn't exist.")} />,
});

function InboxPage() {
  const { user } = Route.useRouteContext();
  const { data: canReview } = useSuspenseQuery(banReviewerQuery(user.id));
  const { data, hasNextPage, fetchNextPage, isFetchingNextPage } = useSuspenseInfiniteQuery(banInboxQuery(user.id));
  const requests = canReview ? data.pages.flat() : [];
  return <PlayerShell><main className="mx-auto max-w-3xl px-4 pb-12 pt-16 sm:px-8">
    <h1 className="flex items-center gap-3 font-display text-4xl text-logo-grey"><Mail aria-hidden="true" /> Inbox</h1>
    <p className="mt-3 font-semibold text-muted-foreground">{canReview ? "Review ban requests. Declining leaves the player unchanged; accepting applies your chosen duration." : "Only current Owner and Co-Owner badge holders receive ban requests."}</p>
    {requests.length === 0 && <p className="mt-10 rounded-2xl border border-border bg-card p-6 text-center font-bold">No mail yet.</p>}
    <div className="mt-6 space-y-5">{requests.map((request) => <BanRequestCard key={request.id} request={request} userId={user.id} canReview={canReview} />)}</div>
    {hasNextPage && canReview && <Button className="mt-6" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>Load older mail</Button>}
  </main></PlayerShell>;
}

function BanRequestCard({ request, userId, canReview }: { request: Tables<"ban_requests">; userId: string; canReview: boolean }) {
  const [duration, setDuration] = useState("1440");
  const [permanent, setPermanent] = useState(false);
  const queryClient = useQueryClient();
  const review = useMutation({
    mutationFn: async (accept: boolean) => {
      const minutes = permanent ? null : Number(duration);
      const validation = accept ? banDurationError(minutes) : null;
      if (validation) throw new Error(validation);
      const { error } = await supabase.rpc("review_ban_request", {
        _request_id: request.id, _accept: accept,
        ...(accept && minutes !== null ? { _duration_minutes: minutes } : {}),
      });
      if (error) throw new Error(error.message);
      return accept;
    },
    onSuccess: (accepted) => {
      toast.success(accepted ? `${request.target_username} has been banned.` : "Request declined. The player is unchanged.");
      void queryClient.invalidateQueries({ queryKey: ["ban-inbox"] });
      void queryClient.invalidateQueries({ queryKey: ["active-bans"] });
    },
    onError: (error) => toast.error(error.message),
  });
  const pending = request.status === "pending";
  const self = request.target_id === userId;
  return <article aria-label={`Ban request for ${request.target_username}`} className="rounded-2xl border border-border bg-card p-5 shadow-card">
    <h2 className="break-words font-display text-2xl">Ban {request.target_username}?</h2>
    <p className="mt-1 text-sm font-bold text-muted-foreground">Requested by {request.requester_username} · {new Date(request.created_at).toLocaleString()}</p>
    <p className="mt-4 font-bold">Reason</p><p className="mt-1 whitespace-pre-wrap break-words">{request.reason}</p>
    <p className="mt-3 font-bold capitalize" role="status">{request.status}</p>
    {pending && canReview && !self && <>
      <label className="mt-4 flex items-center gap-2 font-bold"><input type="checkbox" checked={permanent} onChange={(event) => setPermanent(event.target.checked)} disabled={review.isPending} /> Until unbanned</label>
      {!permanent && <label className="mt-3 block font-bold">Ban duration (minutes)<input type="number" min={1} max={5_256_000} step={1} value={duration} onChange={(event) => setDuration(event.target.value)} disabled={review.isPending} className="mt-2 block w-full rounded-xl border border-input bg-background px-3 py-2" /></label>}
      <p className="mt-2 text-sm text-muted-foreground">60 = 1 hour · 1,440 = 1 day · 10,080 = 1 week</p>
      <div className="mt-4 flex flex-wrap gap-3"><Button variant="destructive" disabled={review.isPending} onClick={() => review.mutate(true)}>Accept</Button><Button variant="outline" disabled={review.isPending} onClick={() => review.mutate(false)}>Decline</Button></div>
    </>}
    {pending && self && <p className="mt-4 text-sm text-muted-foreground">Another Owner or Co-Owner must review a request about you.</p>}
    {!pending && request.status === "accepted" && <p className="mt-3 text-sm">{request.duration_minutes === null ? "Approved until unbanned." : `Approved for ${request.duration_minutes.toLocaleString()} minutes.`}</p>}
  </article>;
}