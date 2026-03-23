import { http } from "./http";

export const listarHistorialFachada = async (usuarioId) => {
  const { data } = await http.get(`/historial/usuario/${Number(usuarioId)}`);
  return data;
};

export const obtenerHistorialFachada = async (usuarioId) => {
  return await listarHistorialFachada(usuarioId);
};

export const guardarHistorialFachada = async (payload) => {
  const { data } = await http.post("/historial", payload);
  return data;
};