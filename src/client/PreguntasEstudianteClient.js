import { http } from "./http";

const clean = (p = {}) => {
  const out = {};
  Object.entries(p).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== "") out[k] = v;
  });
  return out;
};

export const listarPreguntasEstudianteFachada = async (filtros = {}) => {
  const { data } = await http.get("/api/preguntas/estudiante", {
    params: clean(filtros),
  });
  return data;
};