import jwt from "jsonwebtoken";
import { getConfig } from "../config.js";

const config = getConfig();

export const generateToken = (userId, c) => {
  try {
    const token = jwt.sign({ userId }, config.jwtSecret, {
      expiresIn: "7d",
    });

    // Set cookie using Hono's setCookie-like approach
    c.header(
      "Set-Cookie",
      `jwt=${token}; Max-Age=${7 * 24 * 60 * 60}; HttpOnly; Secure; SameSite=Strict; Path=/`
    );

    return token;
  } catch (error) {
    console.log("Error in generateToken:", error.message);
    throw error;
  }
};