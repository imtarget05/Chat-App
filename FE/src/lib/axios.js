import axios from "axios";

const API_BASE =
  import.meta.env.MODE === "development"
    ? "http://localhost:5001/api"
    : "https://chat-app-api.tanmainguyenbinh.workers.dev/api";

export const axiosInstance = axios.create({
  baseURL: API_BASE,
});

// Add auth token to every request
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});