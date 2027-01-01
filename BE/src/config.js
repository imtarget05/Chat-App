import "dotenv/config";

const REQUIRED_VARIABLES = [
  "SUPABASE_URL",
  "SUPABASE_SERVICE_KEY",
  "JWT_SECRET",
  "GOOGLE_CLIENT_ID",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
];

const PLACEHOLDER_MARKERS = [
  "YOUR_",
  "REPLACE_WITH_",
];

export function validateConfig(env = process.env) {
  const missing = REQUIRED_VARIABLES.filter((name) => !env[name]?.trim());
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  for (const name of REQUIRED_VARIABLES) {
    const value = env[name].trim();
    if (PLACEHOLDER_MARKERS.some((marker) => value.includes(marker))) {
      throw new Error(`Environment variable ${name} contains a placeholder value`);
    }
  }

  if (env.JWT_SECRET.trim().length < 32) {
    throw new Error("JWT_SECRET must contain at least 32 characters");
  }

  let supabaseUrl;
  try {
    supabaseUrl = new URL(env.SUPABASE_URL);
  } catch {
    throw new Error("SUPABASE_URL must be a valid URL");
  }
  if (!["http:", "https:"].includes(supabaseUrl.protocol)) {
    throw new Error("SUPABASE_URL must use http or https");
  }

  const frontendOrigin = env.FRONTEND_ORIGIN?.trim() || "http://localhost:5173";
  let parsedFrontendOrigin;
  try {
    parsedFrontendOrigin = new URL(frontendOrigin);
  } catch {
    throw new Error("FRONTEND_ORIGIN must be a valid URL");
  }

  const port = env.PORT ? Number(env.PORT) : 5001;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }

  return {
    supabaseUrl: supabaseUrl.toString().replace(/\/$/, ""),
    supabaseServiceKey: env.SUPABASE_SERVICE_KEY.trim(),
    jwtSecret: env.JWT_SECRET.trim(),
    googleClientId: env.GOOGLE_CLIENT_ID.trim(),
    cloudinaryCloudName: env.CLOUDINARY_CLOUD_NAME.trim(),
    cloudinaryApiKey: env.CLOUDINARY_API_KEY.trim(),
    cloudinaryApiSecret: env.CLOUDINARY_API_SECRET.trim(),
    frontendOrigin: parsedFrontendOrigin.toString().replace(/\/$/, ""),
    port,
  };
}

export function getConfig(env = process.env) {
  return validateConfig(env);
}
