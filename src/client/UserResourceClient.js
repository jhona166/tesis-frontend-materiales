import axios from "axios";
import { getTokenSesion, cerrarSesionFachada } from "./UserClient.js";

const API_BASE = "/api/user-resources";

// Axios instance
const api = axios.create({
  baseURL: API_BASE,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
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

// Helpers
const normUpper = (v) => (v == null ? null : String(v).trim().toUpperCase());

// ✅ Quita null/undefined para query params
const cleanParams = (params = {}) => {
  const out = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== "") out[k] = v;
  });
  return out;
};

// ✅ POST correcto: backend espera UserResourceRequest
export const guardarUserResourceFachada = async (payload) => {
  try {
    const body = {
      usuarioId: payload?.usuarioId != null ? Number(payload.usuarioId) : null,
      recursoId: payload?.recursoId != null ? Number(payload.recursoId) : null,
      semestreId: payload?.semestreId != null ? normUpper(payload.semestreId) : null,
      materiaId: payload?.materiaId != null ? Number(payload.materiaId) : null,
      tipo: payload?.tipo != null ? normUpper(payload.tipo) : null,
    };

    const { data } = await api.post("", body);
    return data;
  } catch (error) {
    console.error(
      "Error al guardar relación usuario-recurso:",
      error?.response?.data || error.message || error
    );
    throw error;
  }
};

export const listarPorUsuarioYTipoFachada = async (usuarioId, tipo) => {
  const { data } = await api.get(`/usuario/${Number(usuarioId)}`, {
    params: cleanParams({ tipo: tipo ? normUpper(tipo) : undefined }),
  });
  return data;
};

export const listarPorUsuarioYTipoPaginadoFachada = async (
  usuarioId,
  tipo,
  page = 0,
  size = 12
) => {
  const { data } = await api.get(`/usuario/${Number(usuarioId)}/paged`, {
    params: cleanParams({
      tipo: normUpper(tipo),
      page,
      size,
    }),
  });
  return data;
};

export const listarRutaPorSemestreMateriaFachada = async (
  usuarioId,
  semestre,
  materiaId = null
) => {
  const { data } = await api.get(`/ruta/usuario/${Number(usuarioId)}`, {
    params: cleanParams({
      semestre: normUpper(semestre),
      materiaId: materiaId != null ? Number(materiaId) : undefined,
    }),
  });
  return data;
};

export const eliminarUnoFachada = async ({
  usuarioId,
  recursoId,
  semestreId,
  materiaId,
  tipo,
}) => {
  await api.delete("", {
    params: cleanParams({
      usuarioId: Number(usuarioId),
      recursoId: Number(recursoId),
      semestreId: semestreId != null ? normUpper(semestreId) : undefined,
      materiaId: materiaId != null ? Number(materiaId) : undefined,
      tipo: normUpper(tipo),
    }),
  });
  return true;
};

export const eliminarTodoPorTipoFachada = async (usuarioId, tipo) => {
  await api.delete(`/usuario/${Number(usuarioId)}`, {
    params: cleanParams({ tipo: normUpper(tipo) }),
  });
  return true;
};


export const listarRutaPorUsuarioFachada = async (usuarioId) => {
  const { data } = await http.get(`/user-resources/usuario/${Number(usuarioId)}`);
  return data;
};