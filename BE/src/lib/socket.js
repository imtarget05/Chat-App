import { Server } from "socket.io";
import { createServer } from "http";
import { getConfig } from "../config.js";

const config = getConfig();
import { getSocketUserId } from "./socket-auth.js";

const httpServer = createServer();

const io = new Server(httpServer, {
  cors: {
    origin: [config.frontendOrigin],
    credentials: true,
  },
});

export function getReceiverRoom(userId) {
  return `user:${userId}`;
}

const userSocketMap = new Map();

io.use((socket, next) => {
  const userId = getSocketUserId(
    socket.handshake.auth?.token,
    config.jwtSecret,
  );
  if (!userId) return next(new Error("unauthorized"));

  socket.data.userId = userId;
  next();
});

io.on("connection", (socket) => {
  const userId = socket.data.userId;
  const sockets = userSocketMap.get(userId) ?? new Set();
  sockets.add(socket.id);
  userSocketMap.set(userId, sockets);
  socket.join(getReceiverRoom(userId));

  io.emit("getOnlineUsers", [...userSocketMap.keys()]);

  socket.on("disconnect", () => {
    const activeSockets = userSocketMap.get(userId);
    activeSockets?.delete(socket.id);
    if (activeSockets?.size === 0) userSocketMap.delete(userId);
    io.emit("getOnlineUsers", [...userSocketMap.keys()]);
  });
});

export { io, httpServer };