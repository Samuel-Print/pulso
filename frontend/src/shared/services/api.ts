import axios from "axios";
import { getToken } from "../utils/authStorage";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Protected endpoints identify the user through the Bearer token, so it travels with every request
api.interceptors.request.use((config) => {
  const token = getToken();

  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }

  return config;
});
