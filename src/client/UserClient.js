// src/client/UserClient.js
import axios from "axios";

const URL_BASE = "http://localhost:8080/api/usuarios";
const LOGIN_PATH = "/login";

// ================== HELPERS DE SESIÓN ================== //

const STORAGE_USER_KEY = "auth_user";
const STORAGE_TOKEN_KEY = "auth_token";

export const setSesion = (payload) => {
  if (!payload) return;

  if (payload.token) localStorage.setItem(STORAGE_TOKEN_KEY, payload.token);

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
};

export const sesionActiva = () => !!getUsuarioSesion() || !!getTokenSesion();

// ================== CRUD ================== //

const obtenerPorId = async (id) => {
  const { data } = await axios.get(`${URL_BASE}/${id}`);
  return data;
};

const insertar = async (body) => {
  const { data } = await axios.post(`${URL_BASE}`, body);
  return data;
};

// ✅ NUEVO: listar por rol (para profesor)
const buscarPorRol = async (rol) => {
  const { data } = await axios.get(`${URL_BASE}/por-rol`, { params: { rol } });
  return data;
};

// ================== LOGIN ================== //

const login = async (correo, contrasenia) => {
  const { data } = await axios.post(`${URL_BASE}${LOGIN_PATH}`, {
    correo,
    contrasenia,
  });

  setSesion(data);
  return data;
};

// ================== FACHADAS EXPORTADAS ================== //

export const obtenerPorIdFachada = async (id) => await obtenerPorId(id);
export const insertarFachada = async (body) => await insertar(body);
export const buscarPorRolFachada = async (rol) => await buscarPorRol(rol);

export const loginFachada = async (correo, contrasenia) =>
  await login(correo, contrasenia);

export const cerrarSesionFachada = () => cerrarSesion();