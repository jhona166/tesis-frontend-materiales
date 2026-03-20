import { http } from "./http";

export const guardarPreguntaApoyoEstudianteFachada = async (payload) => {
  const { data } = await http.post("/api/estudiante/preguntas-apoyo", payload);
  return data;
};

export const listarPreguntasApoyoPorUsuarioFachada = async (usuarioId) => {
  const { data } = await http.get(
    `/api/estudiante/preguntas-apoyo/usuario/${Number(usuarioId)}`
  );
  return data;
};

export const eliminarPreguntaApoyoEstudianteFachada = async (id) => {
  const { data } = await http.delete(
    `/api/estudiante/preguntas-apoyo/${Number(id)}`
  );
  return data;
};