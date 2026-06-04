import { http } from "./http";

export const listarAreasFachada = async () => {
  const { data } = await http.get("/areas");
  return data;
};

export const listarAreasEspecificasPorAreaFachada = async (areaId) => {
  const { data } = await http.get(`/areas/${Number(areaId)}/especificas`);
  return data;
};

export const listarEspecificasFachada = async (areaId) => {
  return await listarAreasEspecificasPorAreaFachada(areaId);
};

export const crearAreaFachada = async (nombre) => {
  const payload =
    typeof nombre === "object" && nombre !== null ? nombre : { nombre };
  const { data } = await http.post("/areas", payload);
  return data;
};

export const crearAreaEspecificaFachada = async (areaId, nombre) => {
  const payload =
    typeof areaId === "object" && areaId !== null
      ? areaId
      : {
          areaId: Number(areaId),
          nombre,
        };

  const { data } = await http.post("/areas/especifica", payload);
  return data;
};

export const crearEspecificaFachada = async (areaId, nombre) => {
  return await crearAreaEspecificaFachada(areaId, nombre);
};

export const eliminarAreaFachada = async (areaId) => {
  await http.delete(`/areas/${Number(areaId)}`);
  return true;
};

export const eliminarAreaEspecificaFachada = async (espId) => {
  await http.delete(`/areas/especifica/${Number(espId)}`);
  return true;
};

export const eliminarEspecificaFachada = async (espId) => {
  return await eliminarAreaEspecificaFachada(espId);
};

export const actualizarAreaFachada = async (areaId, nombre) => {
  const payload = typeof nombre === "object" && nombre !== null ? nombre : { nombre };
  const { data } = await http.put(`/areas/${Number(areaId)}`, payload);
  return data;
};

export const actualizarAreaEspecificaFachada = async (espId, nombre) => {
  const payload = typeof nombre === "object" && nombre !== null ? nombre : { nombre };
  const { data } = await http.put(`/areas/especifica/${Number(espId)}`, payload);
  return data;
};
