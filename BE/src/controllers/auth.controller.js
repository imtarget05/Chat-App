import { OAuth2Client } from "google-auth-library";
import { getConfig } from "../config.js";
import { supabase } from "../lib/db.js";
import { generateToken } from "../lib/utils.js";
import cloudinary from "../lib/cloudinary.js";

const config = getConfig();
const googleClient = new OAuth2Client(config.googleClientId);

export const googleAuth = async (c) => {
  try {
    const { credential } = await c.req.json();

    if (!credential) {
      return c.json({ message: "Google credential is required" }, 400);
    }

    // Verify Google ID token
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: config.googleClientId,
    });

    const payload = ticket.getPayload();
    const {
      sub: googleId,
      email,
      name,
      picture,
    } = payload;

    if (!email) {
      return c.json({ message: "Email is required from Google" }, 400);
    }

    // Check if user exists by google_id
    let { data: user, error: findError } = await supabase
      .from("users")
      .select("*")
      .eq("google_id", googleId)
      .single();

    // If not found by google_id, check by email
    if (!user) {
      const { data: emailUser } = await supabase
        .from("users")
        .select("*")
        .eq("email", email)
        .single();

      if (emailUser) {
        // Update existing user with google_id
        const { data: updatedUser, error: updateError } = await supabase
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

        if (updateError) {
          console.error("Error updating user with google_id:", updateError);
          return c.json({ message: "Internal Server Error" }, 500);
        }
        user = updatedUser;
      } else {
        // Create new user
        const { data: newUser, error: createError } = await supabase
          .from("users")
          .insert({
            email,
            full_name: name,
            avatar_url: picture || "",
            google_id: googleId,
          })
          .select()
          .single();

        if (createError) {
          console.error("Error creating user:", createError);
          return c.json({ message: "Internal Server Error" }, 500);
        }
        user = newUser;
      }
    }

    // Generate JWT token
    const token = generateToken(user.id, c);

    return c.json({
      _id: user.id,
      fullName: user.full_name,
      email: user.email,
      profilePic: user.avatar_url,
      token,
    }, 201);
  } catch (error) {
    console.log("Error in googleAuth controller:", error.message);
    return c.json({ message: "Internal Server Error" }, 500);
  }
};

export const logout = (c) => {
  try {
    c.header(
      "Set-Cookie",
      `jwt=; Max-Age=0; HttpOnly; Secure; SameSite=Strict; Path=/`
    );
    return c.json({ message: "Logged out successfully" });
  } catch (error) {
    console.log("Error in logout controller:", error.message);
    return c.json({ message: "Internal Server Error" }, 500);
  }
};

export const updateProfile = async (c) => {
  try {
    const { profilePic } = await c.req.json();
    const userId = c.get("user")._id;

    if (!profilePic) {
      return c.json({ message: "Profile pic is required" }, 400);
    }

    const uploadResponse = await cloudinary.uploader.upload(profilePic);

    const { data: updatedUser, error } = await supabase
      .from("users")
      .update({
        avatar_url: uploadResponse.secure_url,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)
      .select()
      .single();

    if (error) {
      console.error("Error updating profile:", error);
      return c.json({ message: "Internal server error" }, 500);
    }

    return c.json({
      _id: updatedUser.id,
      fullName: updatedUser.full_name,
      email: updatedUser.email,
      profilePic: updatedUser.avatar_url,
    });
  } catch (error) {
    console.log("error in update profile:", error);
    return c.json({ message: "Internal server error" }, 500);
  }
};

export const checkAuth = (c) => {
  try {
    const user = c.get("user");
    return c.json(user);
  } catch (error) {
    console.log("Error in checkAuth controller:", error.message);
    return c.json({ message: "Internal Server Error" }, 500);
  }
};