# Repository guidance

- Preserve the existing React/Hono/Supabase/Cloudflare architecture.
- Never commit `.env` files, API keys, OAuth secrets, or service credentials.
- Before deploying message changes, apply the database migration in
  `BE/migrations/` to an authorized environment.
- Run backend unit tests with `cd BE && npm test`; build the frontend with
  `cd FE && npm run build`.
- Do not claim exactly-once network delivery or production verification without
  database, browser, and deployment evidence.
- Keep media uploads within the backend's validated MIME and size limits.
