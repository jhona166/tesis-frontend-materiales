import axios from "axios";

const API_BASE = "http://localhost:8080";
const API_HISTORIAL = `${API_BASE}/api/historial`;

export const obtenerHistorialFachada = async (usuarioId, page = 0, size = 20) => {
  try {
    const resp = await axios.get(`${API_HISTORIAL}/usuario/${usuarioId}`, {
      params: { page, size },
    });
    return resp.data;
  } catch (e) {
    console.error("ERROR HISTORIAL:", {
      status: e?.response?.status,
      data: e?.response?.data,
      message: e?.message,
      url: `${API_HISTORIAL}/usuario/${usuarioId}`,
      params: { page, size },
    });
    throw e;
  }
};