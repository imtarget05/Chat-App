import { createClient } from "@supabase/supabase-js";
import { getConfig } from "../config.js";

const config = getConfig();

export const supabase = createClient(
  config.supabaseUrl,
  config.supabaseServiceKey,
);

export const connectDB = () => {
  try {
    console.log("✅ Supabase configuration loaded");
  } catch (error) {
    console.error("❌ Supabase connection error:", error.message);
    process.exit(1);
  }
};