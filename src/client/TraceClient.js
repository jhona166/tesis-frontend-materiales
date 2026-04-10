import { http } from "./http";

export const registrarTrazaFachada = async (payload) => {
  const { data } = await http.post("/trace", payload);
  return data;
};

export const listarTrazasPorUsuarioFachada = async (usuarioId) => {
  const { data } = await http.get(`/trace/usuario/${Number(usuarioId)}`);
  return data;
};

export const heartbeatFachada = async (payload = {}) => {
  const { data } = await http.post("/trace/heartbeat", payload);
  return data;
};

export const resumenEstudiantesTraceFachada = async (onlineMinutes = 5) => {
  const { data } = await http.get("/trace/estudiantes", {
    params: { onlineMinutes },
  });
  return data;
};