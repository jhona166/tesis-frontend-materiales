import axios from "axios";
import { getTokenSesion } from "./UserClient.js";

// ✅ IMPORTANTE: slash al final
const api = axios.create({
  baseURL: "http://localhost:8080/api/trace/",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = getTokenSesion();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ✅ IMPORTANTE: SIN "/" al inicio
export const heartbeatFachada = async () => {
  await api.post("heartbeat", {});
};

// ✅ IMPORTANTE: SIN "/" al inicio
export const resumenEstudiantesTraceFachada = async (onlineMinutes = 5) => {
  const { data } = await api.get("estudiantes", { params: { onlineMinutes } });
  return data;
};