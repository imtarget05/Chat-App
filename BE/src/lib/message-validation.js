export const MAX_MESSAGE_LENGTH = 5000;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const IMAGE_PATTERN =
  /^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/;

export function isUuid(value) {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export async function validateMessagePayload(body, recipientId) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, status: 400, message: "Invalid message payload" };
  }
  if (!isUuid(recipientId)) {
    return { ok: false, status: 400, message: "Invalid recipient" };
  }

  const { text, image, clientMessageId } = body;
  if (
    (text !== undefined && text !== null && typeof text !== "string") ||
    (image !== undefined && image !== null && typeof image !== "string") ||
    !isUuid(clientMessageId)
  ) {
    return { ok: false, status: 400, message: "Invalid message payload" };
  }

  const normalizedText = typeof text === "string" ? text.trim() : "";
  const normalizedImage = image || null;

  if (normalizedText.length > MAX_MESSAGE_LENGTH) {
    return { ok: false, status: 413, message: "Message is too long" };
  }

  if (!normalizedText && !normalizedImage) {
    return { ok: false, status: 400, message: "Message cannot be empty" };
  }

  if (normalizedImage) {
    const match = IMAGE_PATTERN.exec(normalizedImage);
    if (!match) {
      return { ok: false, status: 400, message: "Unsupported image format" };
    }

    const encodedImage = match[1];
    if (encodedImage.length % 4 === 1) {
      return { ok: false, status: 400, message: "Unsupported image format" };
    }
    const padding = encodedImage.endsWith("==")
      ? 2
      : encodedImage.endsWith("=")
        ? 1
        : 0;
    const imageBytes = Math.floor((encodedImage.length * 3) / 4) - padding;
    if (imageBytes > MAX_IMAGE_BYTES) {
      return { ok: false, status: 413, message: "Image exceeds the 5 MB limit" };
    }
  }

  const hashBuffer = await globalThis.crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(
      JSON.stringify([recipientId, normalizedText, normalizedImage]),
    ),
  );
  const payloadHash = [...new Uint8Array(hashBuffer)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  return {
    ok: true,
    value: {
      text: normalizedText || null,
      image: normalizedImage,
      clientMessageId,
      payloadHash,
    },
  };
}
