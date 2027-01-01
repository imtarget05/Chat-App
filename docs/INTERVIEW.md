# Interview notes

## Walk through the retry path

The composer creates a UUID for the current text/image draft. If the HTTP
request fails, the draft and key remain available for retry. The Node API and
Cloudflare Worker validate the payload, hash its normalized representation,
look for an existing `(sender_id, client_message_id)`, and then insert under a
database uniqueness constraint. Same key and same payload returns the existing
message; same key and changed payload returns `409`.

## Explain the socket security boundary

The old server accepted an arbitrary `userId` from the handshake query. The new
middleware verifies the JWT and writes the signed `userId` claim into
`socket.data`. Only that identity can join its delivery room. Multiple socket
IDs are tracked per account so disconnecting one browser tab does not clear
another tab's presence.

## Be precise about guarantees

This is an idempotent user-visible send flow on top of at-least-once retries. It
does not make the network exactly-once, and the database migration and
Cloudinary side effect have not been tested against a live environment.
Concurrent image upload races can leave an orphaned asset. Cloudflare Worker
HTTP deployment does not itself provide Socket.IO; production real-time
delivery requires a separately configured Node endpoint.

## Evidence and open work

- Focused backend suite: 4 passed.
- API/worker JavaScript syntax checks: passed.
- Live Supabase migration, parallel HTTP requests, Cloudinary upload, browser
  reconnect, and deployed Socket.IO: not run.
- Frontend build depends on successful installation of its lockfile
  dependencies; capture the final result in `HANDOFF.md`.
