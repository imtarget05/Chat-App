import jwt from "jsonwebtoken";

export function getSocketUserId(token, secret) {
  if (typeof token !== "string" || !token || typeof secret !== "string" || !secret) {
    return null;
  }

  try {
    const decoded = jwt.verify(token, secret);
    return typeof decoded === "object" &&
      decoded !== null &&
      typeof decoded.userId === "string" &&
      decoded.userId.length > 0
      ? decoded.userId
      : null;
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) return null;
    throw error;
  }
}
