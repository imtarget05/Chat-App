import jwt from "jsonwebtoken";
import { getConfig } from "../config.js";
import { supabase } from "../lib/db.js";

const config = getConfig();

export const protectRoute = async (c, next) => {
  try {
    const authHeader = c.req.header("Authorization");
    let token = null;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.substring(7);
    }

    if (!token) {
      return c.json(
        { message: "Unauthorized - No Token Provided" },
        401
      );
    }

    const decoded = jwt.verify(token, config.jwtSecret);

    if (
      typeof decoded !== "object" ||
      decoded === null ||
      typeof decoded.userId !== "string" ||
      decoded.userId.trim().length === 0
    ) {
      return c.json(
        { message: "Unauthorized - Invalid Token" },
        401
      );
    }

    const { data: user, error } = await supabase
      .from("users")
      .select("*")
      .eq("id", decoded.userId)
      .single();

    if (error || !user) {
      return c.json({ message: "User not found" }, 404);
    }

    // Set user in context (transform to match frontend expected format)
    c.set("user", {
      _id: user.id,
      fullName: user.full_name,
      email: user.email,
      profilePic: user.avatar_url,
      createdAt: user.created_at,
      updatedAt: user.updated_at,
    });

    await next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return c.json(
        { message: "Unauthorized - Invalid Token" },
        401
      );
    }
    console.log("Error in protectRoute middleware: ", error.message);
    return c.json({ message: "Internal server error" }, 500);
  }
};