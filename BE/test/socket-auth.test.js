import assert from "node:assert/strict";
import test from "node:test";
import jwt from "jsonwebtoken";
import { getSocketUserId } from "../src/lib/socket-auth.js";

const secret = "test-secret-with-sufficient-entropy";

test("socket identity comes only from a valid signed token", () => {
  const token = jwt.sign({ userId: "user-123" }, secret);

  assert.equal(getSocketUserId(token, secret), "user-123");
  assert.equal(getSocketUserId(token, "different-secret"), null);
  assert.equal(getSocketUserId("not-a-token", secret), null);
  assert.equal(getSocketUserId(null, secret), null);
});

test("tokens without a user identity are rejected", () => {
  const token = jwt.sign({ role: "user" }, secret);

  assert.equal(getSocketUserId(token, secret), null);
});
