import assert from "node:assert/strict";
import test from "node:test";
import { Hono } from "hono";

const syntheticConfig = {
  DOTENV_CONFIG_PATH: "/dev/null",
  SUPABASE_URL: "https://synthetic-project.supabase.co",
  SUPABASE_SERVICE_KEY: "synthetic-service-key-for-offline-test",
  JWT_SECRET: "synthetic-jwt-secret-with-at-least-32-characters",
  GOOGLE_CLIENT_ID: "synthetic-client.apps.googleusercontent.com",
  CLOUDINARY_CLOUD_NAME: "synthetic-cloud",
  CLOUDINARY_API_KEY: "synthetic-api-key",
  CLOUDINARY_API_SECRET: "synthetic-api-secret",
};
Object.assign(process.env, syntheticConfig);

const [{ generateToken }, { logout }] = await Promise.all([
  import("../src/lib/utils.js"),
  import("../src/controllers/auth.controller.js"),
]);

test("issued and cleared auth cookies include Secure and matching scope flags", async () => {
  const app = new Hono();
  app.get("/issue", (c) => {
    const token = generateToken("synthetic-user", c);
    return c.json({ tokenIssued: Boolean(token) });
  });
  app.post("/logout", logout);

  const issued = await app.request("/issue");
  const issueCookie = issued.headers.get("set-cookie");
  assert.ok(issueCookie);
  assert.match(issueCookie, /;\s*Secure(?:;|$)/i);
  assert.match(issueCookie, /;\s*HttpOnly(?:;|$)/i);
  assert.match(issueCookie, /;\s*SameSite=Strict(?:;|$)/i);
  assert.match(issueCookie, /;\s*Path=\/(?:;|$)/i);

  const loggedOut = await app.request("/logout", { method: "POST" });
  const clearedCookie = loggedOut.headers.get("set-cookie");
  assert.ok(clearedCookie);
  assert.match(clearedCookie, /^jwt=;/);
  assert.match(clearedCookie, /;\s*Max-Age=0(?:;|$)/i);
  assert.match(clearedCookie, /;\s*Secure(?:;|$)/i);
  assert.match(clearedCookie, /;\s*HttpOnly(?:;|$)/i);
  assert.match(clearedCookie, /;\s*SameSite=Strict(?:;|$)/i);
  assert.match(clearedCookie, /;\s*Path=\/(?:;|$)/i);
});
