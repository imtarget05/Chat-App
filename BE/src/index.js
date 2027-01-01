import { Hono } from "hono";
import { cors } from "hono/cors";
import { getRequestListener } from "@hono/node-server";
import { getConfig } from "./config.js";
import { connectDB } from "./lib/db.js";
import { httpServer } from "./lib/socket.js";
import authRoutes from "./routes/auth.route.js";
import messageRoutes from "./routes/message.route.js";

const config = getConfig();
const app = new Hono();

// CORS
app.use(
  "/*",
  cors({
    origin: [config.frontendOrigin],
    credentials: true,
  })
);

// Routes
app.route("/api/auth", authRoutes);
app.route("/api/message", messageRoutes);

// Health check
app.get("/", (c) => c.json({ status: "ok" }));

const PORT = config.port;

connectDB();

// Attach Hono request listener to the httpServer (shared with socket.io)
httpServer.on("request", getRequestListener(app.fetch));

httpServer.listen(PORT, () => {
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
});

export default app;