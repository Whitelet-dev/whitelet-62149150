import { useMutation, useQueryClient, useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { adminTargetError } from "@/lib/admin";
import { activeBansQuery, banReasonError } from "@/lib/moderation";

export function AdminBanTools({ userId, target, ownUsername }: { userId: string; target: string; ownUsername: string }) {
  const [reason, setReason] = useState("");
  const [unbanName, setUnbanName] = useState("");
  const queryClient = useQueryClient();
  const { data, hasNextPage, fetchNextPage, isFetchingNextPage } = useSuspenseInfiniteQuery(activeBansQuery(userId));
  const request = useMutation({
    mutationFn: async () => {
      const validation = adminTargetError(target, ownUsername) ?? banReasonError(reason);
      if (validation) throw new Error(validation);
      const { error } = await supabase.rpc("admin_request_ban", { _username: target.trim(), _reason: reason.trim() });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      toast.success("Ban request sent to Owner and Co-Owner badge holders.");
      setReason("");
      void queryClient.invalidateQueries({ queryKey: ["ban-inbox"] });
    },
    onError: (error) => toast.error(error.message),
  });
  const unban = useMutation({
    mutationFn: async (username: string) => {
      if (!username.trim()) throw new Error("Type the username to unban.");
      const { data, error } = await supabase.rpc("admin_unban_player", { _username: username.trim() });
      if (error) throw new Error(error.message);
      return { changed: data, username };
    },
    onSuccess: ({ changed, username }) => {
      toast.success(changed ? `${username} is unbanned.` : "That player has no ban to remove.");
      setUnbanName("");
      void queryClient.invalidateQueries({ queryKey: ["active-bans"] });
    },
    onError: (error) => toast.error(error.message),
  });
  function submit(event: FormEvent) { event.preventDefault(); request.mutate(); }
  return <section className="mt-8 border-t border-border py-6" aria-labelledby="bans-title">
    <h2 id="bans-title" className="font-display text-2xl">Bans</h2>
    <p className="mt-2 font-semibold text-muted-foreground">Requests do not ban anyone until a current Owner or Co-Owner badge holder accepts them in their inbox.</p>
    <form onSubmit={submit} className="mt-5">
      <label htmlFor="ban-reason" className="font-bold">Reason for banning {target.trim() || "the selected player"}</label>
      <textarea id="ban-reason" rows={4} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Explain what happened and why they should be banned." className="mt-2 block w-full rounded-2xl border border-input bg-background px-4 py-3" />
      <div className="mt-4 flex flex-wrap gap-3"><Button type="submit" disabled={request.isPending}>Request ban</Button><Button asChild variant="outline"><Link to="/inbox">Open inbox</Link></Button></div>
    </form>
    <p className="mt-3 text-sm text-muted-foreground">An account ban cannot reliably stop someone signing up with a different account.</p>
    <h3 className="mt-8 font-display text-xl">Unban a player</h3>
    <form className="mt-3 flex flex-wrap gap-3" onSubmit={(event) => { event.preventDefault(); unban.mutate(unbanName); }}>
      <label className="min-w-0 flex-1 font-bold">Username to unban<input value={unbanName} onChange={(event) => setUnbanName(event.target.value)} className="mt-2 block w-full rounded-xl border border-input bg-background px-3 py-2" /></label>
      <Button type="submit" className="self-end" disabled={unban.isPending}>Unban player</Button>
    </form>
    <h3 className="mt-8 font-display text-xl">Active bans</h3>
    {data.pages.flat().length === 0 && <p className="mt-3 text-muted-foreground">No active bans.</p>}
    <ul className="mt-3 divide-y divide-border">{data.pages.flat().map((ban) => <li key={ban.username} className="py-4">
      <p className="break-words font-bold">{ban.username}</p><p className="mt-1 whitespace-pre-wrap break-words">{ban.reason}</p>
      <p className="mt-1 text-sm text-muted-foreground">{ban.expires_at ? `Ends ${new Date(ban.expires_at).toLocaleString()}` : "Until unbanned"}</p>
      <Button variant="outline" className="mt-3" disabled={unban.isPending} onClick={() => unban.mutate(ban.username)}>Unban {ban.username}</Button>
    </li>)}</ul>
    {hasNextPage && <Button variant="outline" className="mt-4" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>Load more bans</Button>}
  </section>;
}