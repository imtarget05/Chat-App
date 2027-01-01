import test from "node:test";
import assert from "node:assert/strict";

import { validateConfig } from "../src/config.js";

const validSyntheticEnv = {
  SUPABASE_URL: "https://project-ref.supabase.co",
  SUPABASE_SERVICE_KEY: "synthetic-service-role-key",
  JWT_SECRET: "synthetic-jwt-secret-with-at-least-32-characters",
  GOOGLE_CLIENT_ID: "synthetic-google-client.apps.googleusercontent.com",
  CLOUDINARY_CLOUD_NAME: "synthetic-cloud",
  CLOUDINARY_API_KEY: "123456789",
  CLOUDINARY_API_SECRET: "synthetic-cloudinary-secret",
  FRONTEND_ORIGIN: "http://localhost:5173",
  PORT: "5001",
};

test("fail closed when required configuration is absent", () => {
  assert.throws(
    () => validateConfig({}),
    /Missing required environment variables/,
  );
});

test("rejects placeholder credentials from .env.example", () => {
  assert.throws(
    () =>
      validateConfig({
        ...validSyntheticEnv,
        SUPABASE_SERVICE_KEY: "YOUR_SUPABASE_SERVICE_ROLE_KEY",
      }),
    /placeholder/i,
  );
});

test("rejects weak JWT configuration", () => {
  assert.throws(
    () => validateConfig({ ...validSyntheticEnv, JWT_SECRET: "short" }),
    /JWT_SECRET/,
  );
});

test("accepts explicitly synthetic local configuration", () => {
  const config = validateConfig(validSyntheticEnv);
  assert.equal(config.supabaseUrl, validSyntheticEnv.SUPABASE_URL);
  assert.equal(config.frontendOrigin, validSyntheticEnv.FRONTEND_ORIGIN);
  assert.equal(config.port, 5001);
});
