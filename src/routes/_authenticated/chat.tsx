import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import { MessageCircle, Send, Smile, Trash2, Users, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { PlayerAvatar } from "@/components/market/player-avatar";
import { BadgeInfo } from "@/components/market/badge-info";
import { badgesByPlayer, chatBadgesQuery } from "@/lib/badges";
import { PlayerPageError, PlayerShell } from "@/components/market/player-shell";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { canSendChat, CHAT_MAX_LENGTH, chatMessageError, chatMessagesQuery, chatMutesQuery, onlinePlayersQuery } from "@/lib/chat";
import { catalogQuery, ensurePlayerData, isAdminQuery } from "@/lib/player-queries";
import { useChatLive } from "@/hooks/use-chat-live";
import { cn } from "@/lib/utils";

const EmojiPicker = lazy(() => import("emoji-picker-react"));

export const Route = createFileRoute("/_authenticated/chat")({
  head: () => ({ meta: [
    { title: "Chat — Whitelet" },
    { name: "description", content: "Chat live with online Whitelet players, share emoji and meet fellow collectors." },
    { property: "og:title", content: "Chat — Whitelet" },
    { property: "og:description", content: "Join the Whitelet player chat." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: ({ context }) => Promise.all([
    ensurePlayerData(context.queryClient, context.user.id),
    context.queryClient.ensureQueryData(chatMessagesQuery(context.user.id)),
    context.queryClient.ensureQueryData(chatMutesQuery(context.user.id)),
    context.queryClient.ensureQueryData(onlinePlayersQuery(context.user.id)),
    context.queryClient.ensureQueryData(chatBadgesQuery),
  ]),
  component: ChatPage,
  errorComponent: PlayerPageError,
});

function ChatPage() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const { data: messages } = useSuspenseQuery(chatMessagesQuery(user.id));
  const { data: mutes } = useSuspenseQuery(chatMutesQuery(user.id));
  const { data: players } = useSuspenseQuery(onlinePlayersQuery(user.id));
  const { data: isAdmin } = useSuspenseQuery(isAdminQuery(user.id));
  const { data: catalog } = useSuspenseQuery(catalogQuery);
  const { data: earnedBadges } = useSuspenseQuery(chatBadgesQuery);
  const playerBadges = badgesByPlayer(earnedBadges);
  const connected = useChatLive(user.id);
  const muted = mutes.some((m) => m.user_id === user.id);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [moderating, setModerating] = useState(false);
  const [target, setTarget] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [hasNew, setHasNew] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const stickBottom = useRef(true);
  const lastMessage = useRef<string | undefined>(undefined);

  useEffect(() => {
    const latest = messages.at(-1)?.id;
    if (latest !== lastMessage.current) {
      if (stickBottom.current && scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
      else if (latest) setHasNew(true);
    }
    lastMessage.current = latest;
  }, [messages]);

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: chatMessagesQuery(user.id).queryKey });
    void queryClient.invalidateQueries({ queryKey: chatMutesQuery(user.id).queryKey });
  }

  async function send(e: FormEvent) {
    e.preventDefault();
    if (sending || muted) return;
    const errorText = chatMessageError(draft);
    if (errorText) return void toast.error(errorText);
    setSending(true);
    try {
      const { error } = await supabase.rpc("chat_send", { _body: draft.trim() });
      if (error) throw error;
      setDraft("");
      stickBottom.current = true;
      refresh();
      textarea.current?.focus();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : (error as { message?: string }).message ?? "Message wasn't sent. Try again.");
      refresh();
    } finally { setSending(false); }
  }

  async function setMute(username: string, active: boolean) {
    if (moderating || !isAdmin) return;
    setModerating(true);
    const { error } = await supabase.rpc("chat_set_mute", { _username: username.trim(), _muted: active });
    setModerating(false);
    if (error) return void toast.error(error.message);
    toast.success(`${username} ${active ? "muted" : "unmuted"}.`);
    setTarget("");
    refresh();
  }

  async function deleteMessage(id: string) {
    if (moderating || !isAdmin) return;
    setModerating(true);
    const { error } = await supabase.rpc("chat_delete_message", { _message_id: id });
    setModerating(false);
    if (error) return void toast.error(error.message);
    refresh();
  }

  async function clearChat() {
    if (moderating || !isAdmin) return;
    setModerating(true);
    const { error } = await supabase.rpc("chat_clear");
    setModerating(false);
    if (error) return void toast.error(error.message);
    setClearOpen(false);
    toast.success("Chat cleared.");
    refresh();
  }

  function insertEmoji(emoji: string) {
    const field = textarea.current;
    const start = field?.selectionStart ?? draft.length;
    const end = field?.selectionEnd ?? draft.length;
    const next = draft.slice(0, start) + emoji + draft.slice(end);
    if (chatMessageError(next)) return void toast.error("Your message is full.");
    setDraft(next);
    setEmojiOpen(false);
    requestAnimationFrame(() => {
      field?.focus();
      field?.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  }

  function avatar(id: string | null, imagePath: string | null = null) {
    const blook = catalog.blooks.find((b) => b.id === id);
    return <PlayerAvatar imagePath={imagePath} alt="Player profile picture" hue={blook?.hue ?? 0} feature={blook?.feature ?? "plain"} />;
  }

  return <PlayerShell>
    <main className="flex h-full min-w-0 flex-col pt-12 text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 pb-4 sm:px-6">
        <div>
          <h1 className="flex items-center gap-2 font-display text-3xl text-logo-grey"><MessageCircle className="size-7" /> Chat</h1>
          <p role="status" className="mt-1 flex items-center gap-2 text-xs font-bold text-muted-foreground">
            <span className={cn("size-2 rounded-full", connected ? "bg-accent" : "bg-muted-foreground")} />
            {connected ? "Live · Everyone" : "Connecting · Updates every 15s"}
          </p>
        </div>
        <Popover>
          <PopoverTrigger asChild><Button variant="outline" aria-label={`${players.length} players online`}><Users /> <span>{players.length} online</span></Button></PopoverTrigger>
          <PopoverContent align="end" className="w-64">
            <h2 className="mb-3 font-extrabold">Online players · {players.length}</h2>
            <ul className="max-h-60 space-y-3 overflow-y-auto">
              {players.map((p) => <li key={p.user_id} className="flex items-center gap-2"><span className="size-8 shrink-0">{avatar(p.avatar_blook_id)}</span><span className="min-w-0 break-all text-sm font-bold">{p.username}{p.user_id === user.id ? " (you)" : ""}</span></li>)}
            </ul>
            {!players.length && <p className="text-sm text-muted-foreground">No players online yet.</p>}
          </PopoverContent>
        </Popover>
      </header>

      {isAdmin && <details className="shrink-0 border-b border-border bg-secondary/40 px-4 py-2 sm:px-6">
        <summary className="cursor-pointer text-sm font-extrabold">Admin moderation</summary>
        <div className="mt-3 flex flex-wrap items-center gap-2 pb-2">
          <form className="flex min-w-0 flex-1 gap-2" onSubmit={(e) => { e.preventDefault(); void setMute(target, true); }}>
            <input aria-label="Player to mute" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="Player username" className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-2 text-sm" />
            <Button type="submit" variant="outline" disabled={moderating || !target.trim()} title="Mute player"><VolumeX /><span className="hidden sm:inline">Mute</span></Button>
          </form>
          <Button variant="destructive" onClick={() => setClearOpen(true)} disabled={moderating}><Trash2 /> Clear chat</Button>
        </div>
        {mutes.length > 0 && <ul className="mb-2 flex flex-wrap gap-2">{mutes.map((m) => <li key={m.user_id} className="flex items-center gap-2 text-xs font-bold"><span>{m.username}</span><Button size="sm" variant="outline" disabled={moderating} onClick={() => void setMute(m.username, false)} aria-label={`Unmute ${m.username}`} title={`Unmute ${m.username}`}><Volume2 /></Button></li>)}</ul>}
      </details>}

      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6" role="log" aria-label="Chat messages" aria-live="polite" aria-relevant="additions removals" onScroll={() => {
        const el = scroller.current;
        if (!el) return;
        stickBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        if (stickBottom.current) setHasNew(false);
      }}>
        {messages.length === 0 && <div className="flex h-full min-h-32 flex-col items-center justify-center gap-3 text-center text-muted-foreground"><MessageCircle className="size-12 text-logo-grey" /><p className="font-display text-xl">No messages yet</p><p className="text-sm font-bold">Say hello to Whitelet!</p></div>}
        <div className="space-y-5">{messages.map((m) => {
          const isMe = m.user_id === user.id;
          const isPlayerMuted = mutes.some((mute) => mute.user_id === m.user_id);
          return <article key={m.id} data-message-id={m.id} className="group flex min-w-0 gap-2 sm:gap-3">
            <div className="mt-1 size-9 shrink-0 sm:size-10">{avatar(m.avatar_blook_id, m.avatar_image_path)}</div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2 text-xs">
                <span className="break-all font-extrabold text-foreground">{m.username}{isMe ? " (you)" : ""}</span>
                {(playerBadges.get(m.user_id) ?? []).map((earned) => <BadgeInfo key={earned.badge_id} badge={earned.badge} />)}
                <time dateTime={m.created_at} title={new Date(m.created_at).toLocaleString()} className="text-muted-foreground">{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time>
                {isPlayerMuted && <span className="text-destructive">Muted</span>}
              </div>
              <p className={cn("mt-1 whitespace-pre-wrap break-words rounded-md px-3 py-2 text-sm leading-relaxed [overflow-wrap:anywhere]", isMe ? "bg-secondary text-secondary-foreground" : "bg-muted/50")}>{m.body}</p>
              {isAdmin && <div className="mt-1 flex gap-1">
                <Button size="sm" variant="ghost" className="h-7 text-muted-foreground" title={`Delete message by ${m.username}`} aria-label={`Delete message by ${m.username}`} disabled={moderating} onClick={() => void deleteMessage(m.id)}><Trash2 /></Button>
                {!isMe && <Button size="sm" variant="ghost" className="h-7 text-muted-foreground" title={`${isPlayerMuted ? "Unmute" : "Mute"} ${m.username}`} aria-label={`${isPlayerMuted ? "Unmute" : "Mute"} ${m.username}`} disabled={moderating} onClick={() => void setMute(m.username, !isPlayerMuted)}>{isPlayerMuted ? <Volume2 /> : <VolumeX />}</Button>}
              </div>}
            </div>
          </article>;
        })}</div>
      </div>
      {hasNew && <Button variant="secondary" className="mx-auto mb-2" onClick={() => { if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight; stickBottom.current = true; setHasNew(false); }}>New messages ↓</Button>}
      <form onSubmit={send} className="shrink-0 border-t border-border bg-background px-3 py-3 sm:px-6 sm:py-4">
        {muted && <p role="alert" className="mb-2 text-sm font-bold text-destructive">You're muted. You can read chat, but an admin must unmute you to post.</p>}
        <label htmlFor="chat-draft" className="sr-only">Message</label>
        <textarea id="chat-draft" ref={textarea} rows={2} value={draft} disabled={muted || sending} onChange={(e) => setDraft(e.target.value)} placeholder={muted ? "You are muted" : "Message everyone…"} className="block w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm leading-relaxed focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60" onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (canSendChat(muted, draft)) void send(e); }
        }} />
        <div className="mt-2 flex items-center gap-2">
          <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
            <PopoverTrigger asChild><Button variant="outline" size="icon" type="button" disabled={muted || sending} aria-label="Choose emoji" title="Choose emoji"><Smile /></Button></PopoverTrigger>
            <PopoverContent align="start" side="top" className="w-[min(350px,calc(100vw-24px))] p-0" onCloseAutoFocus={(e) => e.preventDefault()}>
              {emojiOpen && <Suspense fallback={<p className="p-6 text-sm">Loading emoji…</p>}><EmojiPicker width="100%" height={360} lazyLoadEmojis onEmojiClick={(data) => insertEmoji(data.emoji)} /></Suspense>}
            </PopoverContent>
          </Popover>
          <span className={cn("text-xs tabular-nums", Array.from(draft.trim()).length > CHAT_MAX_LENGTH ? "text-destructive" : "text-muted-foreground")}>{Array.from(draft.trim()).length}/{CHAT_MAX_LENGTH}</span>
          <Button type="submit" disabled={sending || !canSendChat(muted, draft)} className="ml-auto bg-btn-grey text-btn-grey-foreground hover:bg-btn-grey/90"><Send />{sending ? "Sending…" : "Send"}</Button>
        </div>
      </form>
      <AlertDialog open={clearOpen} onOpenChange={setClearOpen}>
        <AlertDialogContent className="max-w-[calc(100vw-32px)] sm:max-w-md">
          <AlertDialogTitle>Clear the entire chat?</AlertDialogTitle>
          <AlertDialogDescription>Every existing message will disappear for all players. This cannot be undone.</AlertDialogDescription>
          <AlertDialogFooter><AlertDialogCancel disabled={moderating}>Cancel</AlertDialogCancel><Button variant="destructive" disabled={moderating} onClick={() => void clearChat()}>{moderating ? "Clearing…" : "Clear all messages"}</Button></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  </PlayerShell>;
}