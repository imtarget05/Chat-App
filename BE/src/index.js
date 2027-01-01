import { Hono } from "hono";
import { cors } from "hono/cors";
import { getRequestListener } from "@hono/node-server";
import "dotenv/config";
import { connectDB } from "./lib/db.js";
import { httpServer } from "./lib/socket.js";
import authRoutes from "./routes/auth.route.js";
import messageRoutes from "./routes/message.route.js";

const app = new Hono();

// CORS
app.use(
  "/*",
  cors({
    origin: [process.env.FRONTEND_ORIGIN || "http://localhost:5173"],
    credentials: true,
  })
);

// Routes
app.route("/api/auth", authRoutes);
app.route("/api/message", messageRoutes);

// Health check
app.get("/", (c) => c.json({ status: "ok" }));

const PORT = process.env.PORT || 5001;

connectDB();

// Attach Hono request listener to the httpServer (shared with socket.io)
httpServer.on("request", getRequestListener(app.fetch));

httpServer.listen(PORT, () => {
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
});

export default app;