import axios from "axios";
import { getTokenSesion, cerrarSesionFachada } from "./UserClient.js";

const API_BASE = "/api/recursos";

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  timeout: 15000,
});

api.interceptors.request.use(
  (config) => {
    const token = getTokenSesion();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (resp) => resp,
  (error) => {
    if (error?.response?.status === 401) {
      cerrarSesionFachada();
    }
    return Promise.reject(error);
  }
);

const cleanParams = (params = {}) => {
  const out = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== "") out[k] = v;
  });
  return out;
};

const buscarRecursos = async (params = {}) => {
  const { query, categoria, tipo, nivel, anio } = params;

  const response = await api.get("", {
    params: cleanParams({
      query: query || "",
      categoria: categoria || "",
      tipo: tipo || "",
      nivel: nivel || "",
      anio: anio || "",
    }),
  });

  return response.data;
};

const obtenerRecomendados = async (usuarioId) => {
  const response = await api.get("/recomendados", {
    params: cleanParams({ usuarioId }),
  });
  return response.data;
};

const obtenerRecientes = async () => {
  const response = await api.get("/ultimos");
  return response.data;
};

const obtenerRecursosPorMateria = async (materiaId) => {
  try {
    const response = await api.get("/por-materia", {
      params: cleanParams({ materiaId }),
    });
    return response.data || [];
  } catch (e) {
    console.error("Error obteniendo recursos por materia:", e?.response?.data || e.message || e);
    return [];
  }
};

const guardarRecurso = async (recurso) => {
  try {
    const response = await api.post("", recurso);
    return response.data;
  } catch (e) {
    console.error("Error POST /api/recursos:", e?.response?.data || e.message || e);
    throw e;
  }
};

const obtenerRecursoPorId = async (id) => {
  const { data } = await api.get(`/${Number(id)}`);
  return data;
};

export const buscarRecursosFachada = async (params) => await buscarRecursos(params);
export const obtenerRecomendadosFachada = async (usuarioId) => await obtenerRecomendados(usuarioId);
export const obtenerRecientesFachada = async () => await obtenerRecientes();
export const obtenerRecursosPorMateriaFachada = async (materiaId) => await obtenerRecursosPorMateria(materiaId);
export const guardarRecursoFachada = async (recurso) => await guardarRecurso(recurso);
export const obtenerRecursoPorIdFachada = async (id) => await obtenerRecursoPorId(id);