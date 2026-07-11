import { supabase } from "../lib/db.js";
import cloudinary from "../lib/cloudinary.js";
import { getReceiverSocketId, io } from "../lib/socket.js";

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
    const transformedMessages = messages.map((msg) => ({
      _id: msg.id,
      senderId: msg.sender_id,
      receiverId: msg.receiver_id,
      text: msg.text,
      image: msg.image,
      createdAt: msg.created_at,
      updatedAt: msg.updated_at,
    }));

    return c.json(transformedMessages);
  } catch (error) {
    console.log("Error in getMessages controller: ", error.message);
    return c.json({ error: "Internal server error" }, 500);
  }
};

export const sendMessage = async (c) => {
  try {
    const { text, image } = await c.req.json();
    const receiverId = c.req.param("id");
    const senderId = c.get("user")._id;

    let imageUrl;
    if (image) {
      // Upload base64 image to cloudinary
      const uploadResponse = await cloudinary.uploader.upload(image);
      imageUrl = uploadResponse.secure_url;
    }

    const { data: newMessage, error } = await supabase
      .from("messages")
      .insert({
        sender_id: senderId,
        receiver_id: receiverId,
        text: text || null,
        image: imageUrl || null,
      })
      .select()
      .single();

    if (error) {
      console.error("Error in sendMessage:", error.message);
      return c.json({ error: "Internal server error" }, 500);
    }

    const transformedMessage = {
      _id: newMessage.id,
      senderId: newMessage.sender_id,
      receiverId: newMessage.receiver_id,
      text: newMessage.text,
      image: newMessage.image,
      createdAt: newMessage.created_at,
      updatedAt: newMessage.updated_at,
    };

    const receiverSocketId = getReceiverSocketId(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("newMessage", transformedMessage);
    }

    return c.json(transformedMessage, 201);
  } catch (error) {
    console.log("Error in sendMessage controller: ", error.message);
    return c.json({ error: "Internal server error" }, 500);
  }
};