import { Hono } from "hono";
import { cors } from "hono/cors";
import { createClient } from "@supabase/supabase-js";
import { SignJWT, jwtVerify } from "jose";
import { isUuid, validateMessagePayload } from "./lib/message-validation.js";

const app = new Hono();

// CORS
app.use(
  "/*",
  cors({
    origin: [
      "https://8ff3f67f.chat-app-fe-aou.pages.dev",
      "https://9cd1e067.chat-app-fe-aou.pages.dev",
      "https://aea167b0.chat-app-fe-aou.pages.dev",
      "https://f83c934f.chat-app-fe-aou.pages.dev",
      "https://2adb8a47.chat-app-fe-aou.pages.dev",
      "https://chat-app-fe-aou.pages.dev",
      "http://localhost:5173",
    ],
    credentials: true,
  })
);

// ===== SUPABASE =====
let supabase;
function getSupabase(env) {
  if (!supabase) {
    supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY);
  }
  return supabase;
}

// ===== AUTH CONTROLLERS =====
async function googleAuth(c) {
  try {
    const { credential } = await c.req.json();
    if (!credential) {
      return c.json({ message: "Google credential is required" }, 400);
    }

    // Verify Google ID token using Google's tokeninfo endpoint
    const tokenInfoRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${credential}`
    );

    if (!tokenInfoRes.ok) {
      return c.json({ message: "Invalid Google token" }, 401);
    }

    const payload = await tokenInfoRes.json();

    // Verify audience matches our client ID
    if (payload.aud !== c.env.GOOGLE_CLIENT_ID) {
      return c.json({ message: "Invalid token audience" }, 401);
    }

    const { sub: googleId, email, name, picture } = payload;

    if (!email) {
      return c.json({ message: "Email is required from Google" }, 400);
    }

    const db = getSupabase(c.env);

    // Check if user exists
    let { data: user } = await db
      .from("users")
      .select("*")
      .eq("google_id", googleId)
      .single();

    if (!user) {
      // Check by email
      const { data: emailUser } = await db
        .from("users")
        .select("*")
        .eq("email", email)
        .single();

      if (emailUser) {
        // Update existing user
        const { data: updatedUser, error: updateError } = await db
          .from("users")
          .update({
            google_id: googleId,
            full_name: name,
            avatar_url: picture || emailUser.avatar_url,
            updated_at: new Date().toISOString(),
          })
          .eq("id", emailUser.id)
          .select()
          .single();

        if (updateError || !updatedUser) {
          console.error("Error updating user:", updateError);
          return c.json({ message: "Internal Server Error" }, 500);
        }
        user = updatedUser;
      } else {
        // Create new user
        const { data: newUser, error: createError } = await db
          .from("users")
          .insert({
            email,
            full_name: name,
            avatar_url: picture || "",
            google_id: googleId,
          })
          .select()
          .single();

        if (createError || !newUser) {
          console.error("Error creating user:", createError);
          return c.json({ message: "Internal Server Error" }, 500);
        }
        user = newUser;
      }
    }

    // Generate JWT using jose (Workers-compatible)
    const secret = new TextEncoder().encode(c.env.JWT_SECRET);
    const token = await new SignJWT({ userId: user.id })
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime("7d")
      .sign(secret);

    return c.json({
      _id: user.id,
      fullName: user.full_name,
      email: user.email,
      profilePic: user.avatar_url,
      token: token,
    });
  } catch (error) {
    console.log("Error in googleAuth:", error.message);
    return c.json({ message: "Internal Server Error" }, 500);
  }
}

function logout(c) {
  return c.json({ message: "Logged out successfully" });
}

async function protectRoute(c, next) {
  try {
    // Get token from Authorization header
    const authHeader = c.req.header("Authorization");
    let token = null;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.substring(7);
    }

    if (!token) {
      return c.json({ message: "Unauthorized - No Token Provided" }, 401);
    }

    const { payload: decoded } = await jwtVerify(token, new TextEncoder().encode(c.env.JWT_SECRET));
    if (!decoded) {
      return c.json({ message: "Unauthorized - Invalid Token" }, 401);
    }

    const db = getSupabase(c.env);

    // Update last_seen for online detection
    await db
      .from("users")
      .update({ last_seen: new Date().toISOString() })
      .eq("id", decoded.userId);

    const { data: user } = await db
      .from("users")
      .select("*")
      .eq("id", decoded.userId)
      .single();

    if (!user) {
      return c.json({ message: "User not found" }, 404);
    }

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
    console.log("Error in protectRoute:", error.message);
    return c.json({ message: "Internal server error" }, 500);
  }
}

// ===== AUTH ROUTES =====
app.post("/api/auth/google", googleAuth);
app.post("/api/auth/logout", logout);
app.get("/api/auth/check", protectRoute, (c) => {
  return c.json(c.get("user"));
});

// ===== MESSAGE CONTROLLERS =====
async function getUsersForSidebar(c) {
  try {
    const loggedInUserId = c.get("user")._id;
    const db = getSupabase(c.env);

    const { data: users } = await db
      .from("users")
      .select("id, full_name, email, avatar_url, last_seen")
      .neq("id", loggedInUserId);

    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000).toISOString();

    const transformed = (users || []).map((u) => ({
      _id: u.id,
      fullName: u.full_name,
      email: u.email,
      profilePic: u.avatar_url,
      isOnline: u.last_seen && u.last_seen > twoMinutesAgo,
    }));

    return c.json(transformed);
  } catch (error) {
    console.error("Error in getUsersForSidebar:", error.message);
    return c.json({ error: "Internal server error" }, 500);
  }
}

async function getMessages(c) {
  try {
    const userToChatId = c.req.param("id");
    if (!isUuid(userToChatId)) {
      return c.json({ message: "Invalid recipient" }, 400);
    }
    const myId = c.get("user")._id;
    const db = getSupabase(c.env);

    const { data: messages } = await db
      .from("messages")
      .select("*")
      .or(
        `and(sender_id.eq.${myId},receiver_id.eq.${userToChatId}),and(sender_id.eq.${userToChatId},receiver_id.eq.${myId})`
      )
      .order("created_at", { ascending: true });

    const transformed = (messages || []).map((msg) => ({
      _id: msg.id,
      clientMessageId: msg.client_message_id,
      senderId: msg.sender_id,
      receiverId: msg.receiver_id,
      text: msg.text,
      image: msg.image,
      createdAt: msg.created_at,
      updatedAt: msg.updated_at,
    }));

    return c.json(transformed);
  } catch (error) {
    console.log("Error in getMessages:", error.message);
    return c.json({ error: "Internal server error" }, 500);
  }
}

async function sendMessage(c) {
  try {
    const receiverId = c.req.param("id");
    if (!isUuid(receiverId)) {
      return c.json({ message: "Invalid recipient" }, 400);
    }
    const senderId = c.get("user")._id;
    const db = getSupabase(c.env);

    let body;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ message: "Invalid message payload" }, 400);
    }

    const validation = await validateMessagePayload(body, receiverId);
    if (!validation.ok) {
      return c.json({ message: validation.message }, validation.status);
    }
    const { text, image, clientMessageId, payloadHash } = validation.value;

    const findReplay = async () => {
      const { data, error } = await db
        .from("messages")
        .select("*")
        .eq("sender_id", senderId)
        .eq("client_message_id", clientMessageId)
        .maybeSingle();
      if (error) return { error };
      if (!data) return { data: null };
      if (data.payload_hash !== payloadHash) return { conflict: true };
      return { data };
    };

    const replay = await findReplay();
    if (replay.error) {
      console.error("Error checking message replay:", replay.error.code);
      return c.json({ error: "Internal server error" }, 500);
    }
    if (replay.conflict) {
      return c.json({ message: "Message ID was already used" }, 409);
    }
    if (replay.data) {
      return c.json({
        _id: replay.data.id,
        clientMessageId: replay.data.client_message_id,
        senderId: replay.data.sender_id,
        receiverId: replay.data.receiver_id,
        text: replay.data.text,
        image: replay.data.image,
        createdAt: replay.data.created_at,
        updatedAt: replay.data.updated_at,
      });
    }

    let imageUrl = null;
    if (image) {
      // Upload to Cloudinary via REST API (Workers-compatible)
      const formData = new FormData();
      formData.append("file", image);
      formData.append("upload_preset", "chat-app");

      const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${c.env.CLOUDINARY_CLOUD_NAME}/image/upload`;
      const uploadRes = await fetch(cloudinaryUrl, {
        method: "POST",
        body: formData,
      });
      if (!uploadRes.ok) {
        return c.json({ message: "Image upload failed" }, 502);
      }
      const uploadData = await uploadRes.json();
      if (typeof uploadData.secure_url !== "string") {
        return c.json({ message: "Image upload failed" }, 502);
      }
      imageUrl = uploadData.secure_url;
    }

    const { data: newMessage, error } = await db
      .from("messages")
      .insert({
        sender_id: senderId,
        receiver_id: receiverId,
        client_message_id: clientMessageId,
        payload_hash: payloadHash,
        text: text || null,
        image: imageUrl || null,
      })
      .select()
      .single();

    if (error?.code === "23505") {
      const concurrentReplay = await findReplay();
      if (concurrentReplay.error) {
        console.error("Error checking concurrent message replay:", concurrentReplay.error.code);
        return c.json({ error: "Internal server error" }, 500);
      }
      if (concurrentReplay.conflict) {
        return c.json({ message: "Message ID was already used" }, 409);
      }
      if (concurrentReplay.data) {
        return c.json({
          _id: concurrentReplay.data.id,
          clientMessageId: concurrentReplay.data.client_message_id,
          senderId: concurrentReplay.data.sender_id,
          receiverId: concurrentReplay.data.receiver_id,
          text: concurrentReplay.data.text,
          image: concurrentReplay.data.image,
          createdAt: concurrentReplay.data.created_at,
          updatedAt: concurrentReplay.data.updated_at,
        });
      }
    }
    if (error || !newMessage) {
      console.error("Error inserting message:", error?.code);
      return c.json({ error: "Internal server error" }, 500);
    }

    const transformed = {
      _id: newMessage.id,
      clientMessageId: newMessage.client_message_id,
      senderId: newMessage.sender_id,
      receiverId: newMessage.receiver_id,
      text: newMessage.text,
      image: newMessage.image,
      createdAt: newMessage.created_at,
      updatedAt: newMessage.updated_at,
    };

    return c.json(transformed, 201);
  } catch (error) {
    console.log("Error in sendMessage:", error.message);
    return c.json({ error: "Internal server error" }, 500);
  }
}

// ===== MESSAGE ROUTES =====
app.get("/api/message/users", protectRoute, getUsersForSidebar);
app.get("/api/message/:id", protectRoute, getMessages);
app.post("/api/message/send/:id", protectRoute, sendMessage);

// Health check
app.get("/", (c) => c.json({ status: "ok" }));

export default app;