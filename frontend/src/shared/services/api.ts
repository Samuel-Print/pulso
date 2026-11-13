import axios from "axios";
// The token lives inside the session saved at login (localStorage or sessionStorage)
import { getToken } from "../../auth/services/authStorage";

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
