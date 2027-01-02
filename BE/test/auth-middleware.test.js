import assert from "node:assert/strict";
import test from "node:test";
import jwt from "jsonwebtoken";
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

const { protectRoute } = await import("../src/middleware/auth.middleware.js");

test("malformed, expired, and identity-less bearer tokens return 401", async () => {
  const app = new Hono();
  let protectedHandlerCalls = 0;
  app.get("/protected", protectRoute, (c) => {
    protectedHandlerCalls += 1;
    return c.json({ ok: true });
  });

  const secret = syntheticConfig.JWT_SECRET;
  const tokens = [
    "not-a-jwt",
    jwt.sign({ userId: "synthetic-user" }, secret, { expiresIn: -1 }),
    jwt.sign({ role: "user" }, secret),
  ];

  for (const token of tokens) {
    const response = await app.request("/protected", {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { message: "Unauthorized - Invalid Token" });
  }

  assert.equal(protectedHandlerCalls, 0);
});
