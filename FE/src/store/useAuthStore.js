import { create } from "zustand";
import { axiosInstance } from "../lib/axios.js";
import toast from "react-hot-toast";
import { createChatSocket } from "../lib/socket.js";
import { useChatStore } from "./useChatStore.js";

export const useAuthStore = create((set, get) => ({
  authUser: null,
  isLoggingIn: false,
  isUpdatingProfile: false,
  isCheckingAuth: true,
  onlineUsers: [],
  socket: null,

  checkAuth: async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      get().disconnectSocket();
      set({ authUser: null, isCheckingAuth: false });
      return;
    }

    try {
      const res = await axiosInstance.get("/auth/check");
      set({ authUser: res.data });
      get().connectSocket();
    } catch (error) {
      console.log("Error in checkAuth:", error);
      localStorage.removeItem("token");
      get().disconnectSocket();
      set({ authUser: null });
    } finally {
      set({ isCheckingAuth: false });
    }
  },

  googleLogin: async (credential) => {
    set({ isLoggingIn: true });
    try {
      const res = await axiosInstance.post("/auth/google", { credential });
      const { token, ...userData } = res.data;
      localStorage.setItem("token", token);
      set({ authUser: userData });
      get().connectSocket();
      toast.success("Logged in successfully");
    } catch (error) {
      toast.error(error.response?.data?.message || "Google login failed");
    } finally {
      set({ isLoggingIn: false });
    }
  },

  logout: async () => {
    try {
      await axiosInstance.post("/auth/logout");
      localStorage.removeItem("token");
      get().disconnectSocket();
      set({ authUser: null });
      toast.success("Logged out successfully");
    } catch (error) {
      localStorage.removeItem("token");
      get().disconnectSocket();
      set({ authUser: null });
      toast.error(error.response?.data?.message);
    }
  },

  updateProfile: async (data) => {
    set({ isUpdatingProfile: true });
    try {
      const res = await axiosInstance.put("/auth/update-profile", data);
      set({ authUser: res.data });
      toast.success("Profile updated successfully");
    } catch (error) {
      console.log("error in update profile:", error);
      toast.error(error.response?.data?.message);
    } finally {
      set({ isUpdatingProfile: false });
    }
  },

  connectSocket: () => {
    const token = localStorage.getItem("token");
    if (!token || get().socket?.connected) return;

    get().socket?.disconnect();
    const socket = createChatSocket(token);
    if (!socket) return;

    socket.on("getOnlineUsers", (onlineUsers) => set({ onlineUsers }));
    socket.on("newMessage", (message) => {
      const { selectedUser } = useChatStore.getState();
      if (selectedUser?._id !== message.senderId) return;

      useChatStore.setState((state) => ({
        messages: state.messages.some((item) => item._id === message._id)
          ? state.messages
          : [...state.messages, message],
      }));
    });
    socket.on("connect_error", () => {
      set({ onlineUsers: [] });
    });
    set({ socket });
  },

  disconnectSocket: () => {
    get().socket?.disconnect();
    set({ socket: null, onlineUsers: [] });
  },
}));