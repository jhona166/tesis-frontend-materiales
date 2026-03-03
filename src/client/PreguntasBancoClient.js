import { http } from "./http";

const clean = (p = {}) => {
  const out = {};
  Object.entries(p).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== "") out[k] = v;
  });
  return out;
};

export const crearPreguntaBancoFachada = async (payload) => {
  const { data } = await http.post("/api/preguntas", payload);
  return data;
};

export const actualizarPreguntaBancoFachada = async (id, payload) => {
  const { data } = await http.put(`/api/preguntas/${Number(id)}`, payload);
  return data;
};

export const listarPreguntasBancoFachada = async (filtros) => {
  const { data } = await http.get("/api/preguntas", { params: clean(filtros) });
  return data;
};

export const eliminarPreguntaBancoFachada = async (id) => {
  await http.delete(`/api/preguntas/${Number(id)}`);
  return true;
};

export const listarPreguntasFachada = async (params) => {
  const { data } = await http.get("/api/preguntas", { params });
  return data;
};