import { http } from "./http";

export const obtenerRecomendacionesFachada = async (
  usuarioId,
  n = 9,
  epsilon = 0.2
) => {
  const { data } = await http.get(`/recomendaciones/usuario/${Number(usuarioId)}`, {
    params: { n, epsilon },
  });
  return data;
};

export const actualizarRecomendacionesFachada = async (
  usuarioId,
  n = 10,
  epsilon = 0.2
) => {
  return await obtenerRecomendacionesFachada(usuarioId, n, epsilon);
};