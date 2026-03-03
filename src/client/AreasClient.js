

import { http } from "./http";

export const listarAreasFachada = async () => {
  const { data } = await http.get("/api/areas");
  return data;
};

export const listarEspecificasFachada = async (areaId) => {
  const { data } = await http.get(`/api/areas/${Number(areaId)}/especificas`);
  return data;
};

export const crearAreaFachada = async (nombre) => {
  const { data } = await http.post("/api/areas", { nombre });
  return data;
};

export const crearEspecificaFachada = async (areaId, nombre) => {
  const { data } = await http.post("/api/areas/especifica", {
    areaId: Number(areaId),
    nombre,
  });
  return data;
};

export const eliminarAreaFachada = async (areaId) => {
  await http.delete(`/api/areas/${Number(areaId)}`);
  return true;
};

export const eliminarEspecificaFachada = async (espId) => {
  await http.delete(`/api/areas/especifica/${Number(espId)}`);
  return true;
};