import axios from "axios";

const API_BASE = "http://localhost:8080/api/user-resources";

// Axios instance (opcional pero recomendado)
const api = axios.create({
  baseURL: API_BASE,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

// Helpers
const normUpper = (v) => (v == null ? null : String(v).trim().toUpperCase());

// ✅ Quita null/undefined para query params (axios no debe mandar semestreId= o materiaId=)
const cleanParams = (params = {}) => {
  const out = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== "") out[k] = v;
  });
  return out;
};

// ✅ POST correcto: backend espera UserResourceRequest
// { usuarioId, recursoId, semestreId, materiaId, tipo }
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

// /api/user-resources/usuario/{usuarioId}?tipo=HISTORIAL
export const listarPorUsuarioYTipoFachada = async (usuarioId, tipo) => {
  const { data } = await api.get(`/usuario/${Number(usuarioId)}`, {
    params: cleanParams({ tipo: tipo ? normUpper(tipo) : undefined }),
  });
  return data;
};

// /api/user-resources/usuario/{usuarioId}/paged?tipo=HISTORIAL&page=0&size=12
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

// /api/user-resources/ruta/usuario/{usuarioId}?semestre=PRIMERO&materiaId=10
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

// DELETE /api/user-resources?usuarioId=..&recursoId=..&semestreId=..&materiaId=..&tipo=RUTA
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

// DELETE /api/user-resources/usuario/{usuarioId}?tipo=HISTORIAL
export const eliminarTodoPorTipoFachada = async (usuarioId, tipo) => {
  await api.delete(`/usuario/${Number(usuarioId)}`, {
    params: cleanParams({ tipo: normUpper(tipo) }),
  });
  return true;
};