import axios from "axios";

const API_BASE = "http://localhost:8080";
const API_REC = `${API_BASE}/api/recomendaciones`;

export const obtenerRecomendacionesFachada = async (usuarioId, n = 10, epsilon = 0.2) => {
  const resp = await axios.get(`${API_REC}/usuario/${usuarioId}`, {
    params: { n, epsilon },
  });
  return resp.data;
};
