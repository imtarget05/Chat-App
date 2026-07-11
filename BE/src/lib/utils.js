import jwt from "jsonwebtoken";

export const generateToken = (userId, c) => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not defined");
    }

    const token = jwt.sign({ userId }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    // Set cookie using Hono's setCookie-like approach
    c.header(
      "Set-Cookie",
      `jwt=${token}; Max-Age=${7 * 24 * 60 * 60}; HttpOnly; SameSite=Strict; Path=/`
    );

    return token;
  } catch (error) {
    console.log("Error in generateToken:", error.message);
    throw error;
  }
};