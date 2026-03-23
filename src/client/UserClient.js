import { http } from "./http";

const URL_BASE = "/usuarios";
const LOGIN_PATH = "/login";

const STORAGE_USER_KEY = "auth_user";
const STORAGE_TOKEN_KEY = "auth_token";

export const setSesion = (payload) => {
  if (!payload) return;

  if (payload.token) {
    localStorage.setItem(STORAGE_TOKEN_KEY, payload.token);
  }

  const user = payload.user ? payload.user : payload;
  localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
};

export const getUsuarioSesion = () => {
  const raw = localStorage.getItem(STORAGE_USER_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const getUsuarioIdSesion = () => {
  const u = getUsuarioSesion();
  const id = u?.id ?? u?.usu_id ?? u?.usuarioId ?? u?.idUsuario ?? null;
  return id ? Number(id) : null;
};

export const getRolSesion = () => {
  const u = getUsuarioSesion();
  return (u?.rol ?? u?.role ?? "").toString().trim().toUpperCase();
};

export const getTokenSesion = () => localStorage.getItem(STORAGE_TOKEN_KEY);

export const cerrarSesion = () => {
  localStorage.removeItem(STORAGE_USER_KEY);
  localStorage.removeItem(STORAGE_TOKEN_KEY);
  localStorage.removeItem("adminId");
  localStorage.removeItem("token");
  localStorage.removeItem("authToken");
};

export const cerrarSesionFachada = () => cerrarSesion();

export const sesionActiva = () => !!getUsuarioSesion() || !!getTokenSesion();

export const loginFachada = async (correo, contrasenia) => {
  const { data } = await http.post(`${URL_BASE}${LOGIN_PATH}`, {
    correo,
    contrasenia,
  });
  setSesion(data);
  return data;
};

export const obtenerPorIdFachada = async (id) => {
  const { data } = await http.get(`${URL_BASE}/${Number(id)}`);
  return data;
};

export const buscarPorRolFachada = async (rol) => {
  const { data } = await http.get(`${URL_BASE}/por-rol`, {
    params: { rol },
  });
  return data;
};