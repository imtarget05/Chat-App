import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_IMAGE_BYTES,
  MAX_MESSAGE_LENGTH,
  validateMessagePayload,
} from "../src/lib/message-validation.js";

const clientMessageId = "d9428888-122b-4a2a-a2c7-1223f5b5e001";
const recipientId = "d9428888-122b-4a2a-a2c7-1223f5b5e002";

test("accepts bounded text and computes a stable idempotency fingerprint", async () => {
  const first = await validateMessagePayload(
    { clientMessageId, text: " hello " },
    recipientId,
  );
  const replay = await validateMessagePayload(
    { clientMessageId, text: "hello" },
    recipientId,
  );
  const differentRecipient = await validateMessagePayload(
    { clientMessageId, text: "hello" },
    "d9428888-122b-4a2a-a2c7-1223f5b5e003",
  );

  assert.equal(first.ok, true);
  assert.equal(first.value.text, "hello");
  assert.equal(first.value.payloadHash, replay.value.payloadHash);
  assert.notEqual(first.value.payloadHash, differentRecipient.value.payloadHash);
});

test("rejects malformed, empty, oversized, and unsupported message content", async () => {
  assert.equal((await validateMessagePayload({ text: "hello" }, recipientId)).status, 400);
  assert.equal(
    (
      await validateMessagePayload(
        { clientMessageId, text: " ".repeat(1) },
        recipientId,
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await validateMessagePayload(
        { clientMessageId, text: "x".repeat(MAX_MESSAGE_LENGTH + 1) },
        recipientId,
      )
    ).status,
    413,
  );
  assert.equal(
    (
      await validateMessagePayload(
        { clientMessageId, image: "data:image/svg+xml;base64,PHN2Zz4=" },
        recipientId,
      )
    ).status,
    400,
  );

  const oversizedImage = Buffer.alloc(MAX_IMAGE_BYTES + 1).toString("base64");
  assert.equal(
    (
      await validateMessagePayload(
        {
          clientMessageId,
          image: `data:image/png;base64,${oversizedImage}`,
        },
        recipientId,
      )
    ).status,
    413,
  );
  assert.equal(
    (await validateMessagePayload({ clientMessageId, text: "hi" }, "not-a-uuid"))
      .status,
    400,
  );
});
