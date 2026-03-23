import { http } from "./http";
import { getUsuarioIdSesion } from "./UserClient.js";

export const guardarPreguntaApoyoEstudianteFachada = async (payload) => {
  const usuarioIdSesion = getUsuarioIdSesion();

  const body = {
    usuarioId: payload?.usuarioId ?? usuarioIdSesion ?? null,
    pregunta: payload?.pregunta ?? "",
    respuesta: payload?.respuesta ?? "",
    tema: payload?.tema ?? "",
    areaId: payload?.areaId ?? null,
    espId: payload?.espId ?? null,
    nivel: payload?.nivel ?? "",
    tipo: payload?.tipo ?? "GENERADA_IA",
  };

  const { data } = await http.post("/estudiante/preguntas-apoyo", body);
  return data;
};

export const listarPreguntasApoyoPorUsuarioFachada = async (usuarioId) => {
  const id = Number(usuarioId ?? getUsuarioIdSesion());
  const { data } = await http.get(`/estudiante/preguntas-apoyo/usuario/${id}`);
  return data;
};

export const eliminarPreguntaApoyoEstudianteFachada = async (id) => {
  const { data } = await http.delete(`/estudiante/preguntas-apoyo/${Number(id)}`);
  return data;
};