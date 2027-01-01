import { supabase } from "../lib/db.js";
import cloudinary from "../lib/cloudinary.js";
import { getReceiverRoom, io } from "../lib/socket.js";
import { isUuid, validateMessagePayload } from "../lib/message-validation.js";

const transformMessage = (msg) => ({
  _id: msg.id,
  clientMessageId: msg.client_message_id,
  senderId: msg.sender_id,
  receiverId: msg.receiver_id,
  text: msg.text,
  image: msg.image,
  createdAt: msg.created_at,
  updatedAt: msg.updated_at,
});

const getExistingMessage = async (senderId, clientMessageId) =>
  supabase
    .from("messages")
    .select("*")
    .eq("sender_id", senderId)
    .eq("client_message_id", clientMessageId)
    .maybeSingle();

export const getUsersForSidebar = async (c) => {
  try {
    const loggedInUserId = c.get("user")._id;

    const { data: users, error } = await supabase
      .from("users")
      .select("id, full_name, email, avatar_url")
      .neq("id", loggedInUserId);

    if (error) {
      console.error("Error in getUsersForSidebar:", error.message);
      return c.json({ error: "Internal server error" }, 500);
    }

    // Transform to match frontend expected format
    const transformedUsers = users.map((user) => ({
      _id: user.id,
      fullName: user.full_name,
      email: user.email,
      profilePic: user.avatar_url,
    }));

    return c.json(transformedUsers);
  } catch (error) {
    console.error("Error in getUsersForSidebar: ", error.message);
    return c.json({ error: "Internal server error" }, 500);
  }
};

export const getMessages = async (c) => {
  try {
    const userToChatId = c.req.param("id");
    const myId = c.get("user")._id;
    if (!isUuid(userToChatId)) {
      return c.json({ message: "Invalid recipient" }, 400);
    }

    const { data: messages, error } = await supabase
      .from("messages")
      .select("*")
      .or(
        `and(sender_id.eq.${myId},receiver_id.eq.${userToChatId}),and(sender_id.eq.${userToChatId},receiver_id.eq.${myId})`
      )
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Error in getMessages:", error.message);
      return c.json({ error: "Internal server error" }, 500);
    }

    // Transform to match frontend expected format
    const transformedMessages = messages.map(transformMessage);

    return c.json(transformedMessages);
  } catch (error) {
    console.log("Error in getMessages controller: ", error.message);
    return c.json({ error: "Internal server error" }, 500);
  }
};

export const sendMessage = async (c) => {
  try {
    const receiverId = c.req.param("id");
    const senderId = c.get("user")._id;
    if (!isUuid(receiverId)) {
      return c.json({ message: "Invalid recipient" }, 400);
    }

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
      const { data, error } = await getExistingMessage(senderId, clientMessageId);
      if (error) {
        console.error("Error checking message replay:", error.code);
        return { error };
      }
      if (!data) return { data: null };
      if (data.payload_hash !== payloadHash) {
        return { conflict: true };
      }
      return { data };
    };

    const replay = await findReplay();
    if (replay.error) {
      return c.json({ message: "Internal server error" }, 500);
    }
    if (replay.conflict) {
      return c.json({ message: "Message ID was already used" }, 409);
    }
    if (replay.data) {
      return c.json(transformMessage(replay.data), 200);
    }

    let imageUrl = null;
    if (image) {
      const uploadResponse = await cloudinary.uploader.upload(image);
      imageUrl = uploadResponse.secure_url;
    }

    const { data: newMessage, error } = await supabase
      .from("messages")
      .insert({
        sender_id: senderId,
        receiver_id: receiverId,
        client_message_id: clientMessageId,
        payload_hash: payloadHash,
        text,
        image: imageUrl,
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        const concurrentReplay = await findReplay();
        if (concurrentReplay.error) {
          return c.json({ message: "Internal server error" }, 500);
        }
        if (concurrentReplay.conflict) {
          return c.json({ message: "Message ID was already used" }, 409);
        }
        if (concurrentReplay.data) {
          return c.json(transformMessage(concurrentReplay.data), 200);
        }
      }
      console.error("Error in sendMessage:", error.message);
      return c.json({ error: "Internal server error" }, 500);
    }

    const transformedMessage = transformMessage(newMessage);

    io.to(getReceiverRoom(receiverId)).emit("newMessage", transformedMessage);

    return c.json(transformedMessage, 201);
  } catch (error) {
    console.error("Error in sendMessage controller");
    return c.json({ error: "Internal server error" }, 500);
  }
};