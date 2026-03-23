import { http } from "./http";

export const generarPreguntasConOllamaFachada = async (payload) => {
  const { data } = await http.post("/ollama/preguntas", payload);
  return data;
};

export const generarPreguntasFachada = async (payload) => {
  return await generarPreguntasConOllamaFachada(payload);
};