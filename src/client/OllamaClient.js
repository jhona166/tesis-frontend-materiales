import { http } from "./http";

export const generarPreguntasFachada = async (payload) => {
  const { data } = await http.post("/api/ollama/preguntas", payload);
  return data; // { preguntas: [...], raw?: "..." }
};