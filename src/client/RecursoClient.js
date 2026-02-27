// src/client/RecursoClient.js
import axios from "axios";
import { getTokenSesion, cerrarSesionFachada } from "./UserClient.js";

const API_BASE = "http://localhost:8080/api/recursos";

// instancia axios
const api = axios.create({
  baseURL: API_BASE,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  timeout: 15000,
});

// ✅ interceptor: agrega Authorization a esta instancia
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

// ✅ si da 401, limpia sesión (opcional)
api.interceptors.response.use(
  (resp) => resp,
  (error) => {
    if (error?.response?.status === 401) {
      cerrarSesionFachada();
    }
    return Promise.reject(error);
  }
);

// Quita params vacíos (por si usas filtros)
const cleanParams = (params = {}) => {
  const out = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== "") out[k] = v;
  });
  return out;
};

// 🔎 Búsqueda general de recursos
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

// Recomendados para un usuario
const obtenerRecomendados = async (usuarioId) => {
  const response = await api.get("/recomendados", {
    params: cleanParams({ usuarioId }),
  });
  return response.data;
};

// Últimos recursos agregados
const obtenerRecientes = async () => {
  const response = await api.get("/ultimos");
  return response.data;
};

// Obtener recursos por materia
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

// ✅ Guardar un recurso (OpenAlex) -> JSON EN EL BODY
const guardarRecurso = async (recurso) => {
  try {
    const response = await api.post("", recurso);
    return response.data;
  } catch (e) {
    const serverData = e?.response?.data;
    const message = serverData || e.message || "Network Error";
    const err = new Error(typeof message === "string" ? message : JSON.stringify(message));
    err.original = e;
    throw err;
  }
};

// ✅ Obtener recurso por ID (para Casillero / Ruta)
const obtenerRecursoPorId = async (id) => {
  const { data } = await api.get(`/${Number(id)}`);
  return data;
};

// ================== FACHADAS ================== //
export const buscarRecursosFachada = async (params) => await buscarRecursos(params);
export const obtenerRecomendadosFachada = async (usuarioId) => await obtenerRecomendados(usuarioId);
export const obtenerRecientesFachada = async () => await obtenerRecientes();
export const obtenerRecursosPorMateriaFachada = async (materiaId) => await obtenerRecursosPorMateria(materiaId);
export const guardarRecursoFachada = async (recurso) => await guardarRecurso(recurso);
export const obtenerRecursoPorIdFachada = async (id) => await obtenerRecursoPorId(id);