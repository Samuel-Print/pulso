import axios from "axios";
// The token lives inside the session saved at login (localStorage or sessionStorage)
import { getToken } from "../../auth/services/authStorage";

// Same base URL and fallback as auth/services/authApi.ts: it already includes "/api",
// so the paths used with this client look like "/catalog/productos" (no "/api" prefix).
export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000/api";

export const api = axios.create({
  baseURL: API_URL,
});

// Protected endpoints identify the user through the Bearer token, so it travels with every request
api.interceptors.request.use((config) => {
  const token = getToken();

  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }

  return config;
});