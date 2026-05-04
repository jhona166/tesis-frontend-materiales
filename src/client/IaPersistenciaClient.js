import { http } from "./http";

export const registrarInteraccionIa = async (payload) => {
  const { data } = await http.post("/ia-persistencia/registrar", payload);
  return data;
};

export const listarInteraccionesIa = async () => {
  const { data } = await http.get("/ia-persistencia/listar");
  return data;
};

export const obtenerResumenIa = async () => {
  const { data } = await http.get("/ia-persistencia/resumen");
  return data;
};