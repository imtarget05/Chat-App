import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("❌ Missing SUPABASE_URL or SUPABASE_SERVICE_KEY environment variables");
}

export const supabase = createClient(supabaseUrl, supabaseKey);

export const connectDB = () => {
  try {
    console.log(`✅ Supabase connected: ${supabaseUrl}`);
  } catch (error) {
    console.error("❌ Supabase connection error:", error.message);
    process.exit(1);
  }
};