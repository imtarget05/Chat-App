# Chat-App

Chat-App is a small web messaging application built with React, Hono, Supabase,
Socket.IO, and Cloudinary. This case study improves message retry behavior and
prevents unauthenticated clients from claiming another user's real-time
identity.

## Engineering case: retry-safe message delivery

HTTP requests can commit while their response is lost. A client retry must not
create a second conversation message. Each send now carries a stable
`clientMessageId`; the database enforces uniqueness per sender, and the server
returns the original row for an identical replay. Reusing the ID with different
content returns `409 Conflict`.

Socket identity is derived from a verified JWT in the Socket.IO auth payload,
not from a caller-controlled `userId` query parameter. A user's concurrent
socket connections join one private delivery room and are tracked independently
so closing one tab does not mark the others offline.

```text
React composer
  ├─ POST /api/message/send/:recipient (stable clientMessageId)
  │    ├─ Hono API / Cloudflare Worker
  │    ├─ validate size, format, recipient UUID, and replay fingerprint
  │    ├─ Supabase messages (unique sender + clientMessageId)
  │    └─ Cloudinary image upload (optional)
  └─ Socket.IO (optional Node service)
       ├─ JWT authentication
       └─ recipient-only user room
```

This provides an **at-least-once request with an idempotent user experience**,
not exactly-once network delivery. See [the case study](docs/CASE_STUDY.md) for
trade-offs and limitations.

## Quick start

1. Copy `BE/.env.example` to `BE/.env` and configure Supabase, JWT, Google OAuth,
   and Cloudinary credentials locally. Never commit `.env`.
   The Node API fails closed at startup unless every required variable is
   present, contains no sample placeholders, and `JWT_SECRET` is at least 32
   characters.
2. Apply [`BE/migrations/20270101_message_idempotency.sql`](BE/migrations/20270101_message_idempotency.sql)
   to the existing Supabase database before deploying the updated API.
3. Start the Node API from `BE/` with `npm install` and `npm run dev`.
4. Start the frontend from `FE/` with `npm install` and `npm run dev`.
   Development Socket.IO defaults to `http://localhost:5001`. Deployments that
   provide a separate Socket.IO service must set `VITE_SOCKET_URL`; the
   Cloudflare Worker API does not host Socket.IO.

The Cloudflare Worker is deployed separately with `cd BE && npm run deploy`.
Configure its secrets with Wrangler; do not put production credentials in
`.env.example`.

## Verification

From `BE/`, run `npm test` for fail-closed configuration,
payload-validation, and authentication tests. A focused offline regression also
confirms malformed, expired, and identity-less HTTP bearer tokens return `401`.
The Node API and Cloudflare Worker share message validation and idempotency
behavior. Tests use synthetic values and do not require database, Cloudinary,
Google, or Cloudflare credentials.

## Limitations and security notes

- The Supabase migration must be applied before the updated message route can
  write records. No live database migration or end-to-end send was run here.
- Socket.IO real-time delivery is available only when a Node Socket.IO endpoint
  is configured. The Cloudflare Worker currently serves HTTP requests only.
- A simultaneous image send using the same new idempotency key may upload an
  extra Cloudinary object before the database uniqueness constraint resolves
  the race. The message row remains unique; external upload cleanup is not
  transactional.
- Existing JWTs are still stored by the frontend in `localStorage`; migrating
  the existing auth contract to cookie-only sessions is outside this change.
- The Node API sets `Secure`, `HttpOnly`, and `SameSite=Strict` on its JWT
  cookie and matching logout deletion. Logout expires the browser cookie but
  does not revoke an already copied stateless bearer JWT before its seven-day
  expiry; server-side session revocation remains a separate design task.
- `BE/.env` is ignored by Git and is absent from the current topic-tip tree.
  The sample file contains placeholders only. Existing remote `main` history
  still contains a previously tracked environment file; this branch does not
  rewrite history. Credentials that were committed must be rotated through
  their provider and removed from history in an authorized follow-up.
- No production deployment, paid service, or copyrighted media was used.

## Attribution

No application source or assets were copied from an upstream project for this
change. Existing dependencies remain under their declared package licenses;
Socket.IO and its client were already dependencies of this repository.
