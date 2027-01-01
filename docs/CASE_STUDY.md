# Case study: idempotent delivery over an authenticated socket

## Problem

An HTTP send can be accepted by the database while the response is lost. A user
who retries then creates a second message. The Node Socket.IO server also
trusted `userId` from a query parameter, allowing a client to claim another
user's online identity and receive that user's direct messages.

## Decision

- Give each user send a UUID that remains stable while the same draft is retried.
- Enforce uniqueness on `(sender_id, client_message_id)` in Supabase and store a
  SHA-256 fingerprint of the normalized message payload and recipient.
- Return the persisted message for the same key and payload; return `409` if the
  same key is reused for different content.
- Derive the Socket.IO identity from the signed JWT auth payload. Put each
  socket in a room keyed by that verified user ID and track multiple active
  sockets per account.
- Share validation and replay behavior with the Cloudflare Worker API rather
  than changing only the local Node server.

## Alternatives and trade-offs

| Option | Result |
| --- | --- |
| Client-only disable-send button | Does not protect refreshes, retries, tabs, or lost HTTP responses. |
| Database unique key plus payload fingerprint | Database is the authority for duplicate message identity; selected. |
| Caller-supplied socket `userId` | Cannot prove account ownership; removed. |
| Signed socket JWT | Reuses the existing auth contract and permits room membership to be server-derived; selected. |

This is not a distributed transaction across Supabase and Cloudinary. A race
between two concurrent image uploads with the same new key can leave an unused
Cloudinary object, although the database still stores only one message. No
exactly-once network guarantee is claimed.

## Changed behavior

- The client keeps a stable idempotency key for an unchanged draft after a
  failed request and clears it only after success.
- Message text is bounded to 5,000 characters; images are limited to JPEG, PNG,
  or WebP and 5 MiB.
- The recipient must be a UUID before it is interpolated into the existing
  Supabase filter expression.
- A second browser tab keeps the account online when the first tab disconnects.
- Replays are not emitted again to the recipient's Socket.IO room.

## Migration and evidence

Apply `BE/migrations/20270101_message_idempotency.sql` before deploying. It
backfills existing rows with their database IDs as client keys and then adds a
unique index.

`cd BE && npm test`: **4 passed**. The suite covers valid/invalid JWTs, missing
identity, stable payload fingerprints, empty and oversized text, unsupported
image types, and the image-size limit. Node syntax checks passed for the API
controller and both runtime entrypoints.

Database concurrency, Cloudinary behavior, browser reconnects, and production
deployment remain unverified because no authorized staging environment was
used. The migration and application flow therefore require staging validation
before release.

## Attribution and AI assistance

The change uses the repository's existing Hono, Supabase, Socket.IO,
`socket.io-client`, and JWT dependencies. No upstream application code or assets
were incorporated. AI assistance was used to inspect, implement, test, and
document this change; the original repository code and this session's changes
remain distinguishable in the branch diff.
