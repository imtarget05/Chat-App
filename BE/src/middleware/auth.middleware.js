import jwt from "jsonwebtoken";
import { supabase } from "../lib/db.js";

export const protectRoute = async (c, next) => {
  try {
    const cookieHeader = c.req.header("Cookie");
    let token = null;

    if (cookieHeader) {
      const cookies = cookieHeader.split(";").reduce((acc, cookie) => {
        const [key, value] = cookie.trim().split("=");
        acc[key] = value;
        return acc;
      }, {});
      token = cookies.jwt;
    }

    if (!token) {
      return c.json(
        { message: "Unauthorized - No Token Provided" },
        401
      );
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded) {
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
    console.log("Error in protectRoute middleware: ", error.message);
    return c.json({ message: "Internal server error" }, 500);
  }
};