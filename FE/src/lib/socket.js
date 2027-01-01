import { io } from "socket.io-client";

export function createChatSocket(token) {
  const socketUrl =
    import.meta.env.VITE_SOCKET_URL ||
    (import.meta.env.MODE === "development" ? "http://localhost:5001" : null);

  if (!socketUrl) return null;

  return io(socketUrl, {
    auth: { token },
    withCredentials: true,
  });
}
