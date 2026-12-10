<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Shared chat writes and moderation use authenticated, role-checked database RPCs; private data-free broadcasts refetch messages/mutes, and server-timestamped heartbeats count unique online players across signed-in pages. Why: identities, mute enforcement and online counts must not trust browser claims or expose private profiles.

- Profile and Stats share a browser-safe profile view and owner-scoped Query data; profile pictures save an owned blook ID or an owner-folder private upload, with image reads through authenticated server functions instead of signed URLs, while lifetime totals remain database-maintained. Why: both screens must stay consistent without allowing players to edit counters, modify another player's uploads, or retain bearer image links after sign-out.
- Badge artwork uses a shared CDN registry with stable catalog IDs; artwork updates never replace catalog rows or player awards, and missing revised drawings retain previous artwork. Why: gallery, chat, and admin must share art while preserving earned badges.

- Custom collectible drawings use CDN asset pointers keyed by the catalog's feature field in a browser-safe artwork registry, shared by Market, Icons, and Admin; why: every view must render the same collectible without modifying generated database types.

- Accounts: Lovable Cloud auth (username/password, Google, Lovable). Password players never enter an email: `usernameToEmail()` derives a hidden lowercase synthetic email used for every auth call, and email auto-confirm is on because that address can't receive mail (so no email password reset). Usernames live in `public.profiles`, created by the `handle_new_user` trigger from signup metadata; the signup form pre-checks with the `username_available` RPC. Why: players asked to log in by username only.
- Signed-in pages live under `src/routes/_authenticated/` (client-only gate redirecting to `/auth`). Why: the session is in browser storage, so SSR can't check it.
- Username/password rules live in `src/lib/auth-schemas.ts` and must match the database `username_format` check. Why: one source for form validation, covered by tests.
- Tokens and blook ownership change only inside security-definer RPCs (e.g. `open_box`); players have SELECT-only access to `wallets` and `player_blooks`, and box odds come from `blooks.weight`. Why: players must not be able to edit their own tokens or collection.
- Admin powers come from `public.user_roles` (checked with `has_role` inside security-definer RPCs like `admin_give_tokens` / `admin_give_blook`); the client reads only its own role row to show the Admin tab, and gift limits in `src/lib/admin.ts` must match those RPCs. Why: roles on profiles or client checks could be faked. Admin is granted only by inserting a user_roles row directly — never by matching a sign-up username (anyone can pick any name). Profiles are readable only by their owner.
