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

## HTTP session-token rejection

The protected HTTP middleware already rejected a missing bearer token, but a
malformed or expired JWT throws from `jsonwebtoken.verify`. The generic error
handler treated that expected authentication failure as an internal server
error (`500`) instead of an unauthorized response (`401`). A correctly signed
token with no usable `userId` also needed to stop before the database lookup.

The middleware now converts `JsonWebTokenError` failures into a generic `401`
and validates a nonempty string `userId` before querying Supabase. The
in-memory Hono regression uses a malformed token, an immediately expired
synthetic JWT, and a signed identity-less JWT; it asserts `401` for each and
that the protected handler never runs. The test sets synthetic configuration
and directs dotenv to `/dev/null`; it does not inspect a local `.env`, access
Supabase, or make a network request.

Evidence:

- RED: `cd BE && node --test test/auth-middleware.test.js` returned **1 failed**
  because the malformed token produced `500` instead of `401`.
- GREEN: `cd BE && node --test test/auth-middleware.test.js test/socket-auth.test.js`
  returned **3 passed, 0 failed**.
- This is focused middleware evidence only; the complete backend suite and
  browser session behavior were not rerun.

## Cookie transport and logout clearing

A focused offline failure-path check found both the Node API's JWT issuance
cookie and logout deletion omitted the `Secure` attribute. Both `Set-Cookie`
headers now include `Secure` alongside `HttpOnly`, `SameSite=Strict`, and
`Path=/`. `Max-Age=0` remains on the logout cookie.

RED: `cd BE && node --test test/auth-cookie.test.js` failed because the issued
cookie lacked `Secure`. GREEN: the same focused command returned **1 passed**,
checking both issuance and logout deletion using synthetic values and an
in-memory Hono app. Sanitized output and its SHA-256 are recorded in
[`docs/evidence/s6-auth-boundary-test.log`](evidence/s6-auth-boundary-test.log).

**Known session limit:** deleting a cookie does not revoke a copied stateless
JWT sent later as a bearer token. The frontend also retains JWTs in
`localStorage`. This change only secures the Node API cookie transport and
clearing attributes; it does not implement token revocation or prove logout
replay resistance. The complete suite, browser flow, and production HTTPS
behavior were not verified.

## Attribution and AI assistance

The change uses the repository's existing Hono, Supabase, Socket.IO,
`socket.io-client`, and JWT dependencies. No upstream application code or assets
were incorporated. AI assistance was used to inspect, implement, test, and
document this change; the original repository code and this session's changes
remain distinguishable in the branch diff.
