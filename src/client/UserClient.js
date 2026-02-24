import axios from "axios";

const URL_BASE = "http://localhost:8080/api/usuarios";
const LOGIN_PATH = "/login";

// ================== HELPERS DE SESIÓN ================== //

const STORAGE_USER_KEY = "auth_user";
const STORAGE_TOKEN_KEY = "auth_token"; // por si luego usas JWT

export const setSesion = (payload) => {
  if (!payload) return;

  // si viene token
  if (payload.token) localStorage.setItem(STORAGE_TOKEN_KEY, payload.token);

  // si viene {user: {...}}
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

// ✅ NUEVO: ID normalizado para todos tus componentes
export const getUsuarioIdSesion = () => {
  const u = getUsuarioSesion();
  // cubre diferentes nombres de campo por si tu backend manda distinto
  const id = u?.id ?? u?.usu_id ?? u?.usuarioId ?? u?.idUsuario ?? null;
  return id ? Number(id) : null;
};

// ✅ NUEVO: Rol normalizado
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

// ================== FUNCIONES INTERNAS ================== //

const obtenerPorId = async (id) => {
  const { data } = await axios.get(`${URL_BASE}/${id}`);
  return data;
};

const insertar = async (body) => {
  const { data } = await axios.post(`${URL_BASE}`, body);
  return data;
};

const actualizar = async (id, body) => {
  const { data } = await axios.put(`${URL_BASE}/${id}`, body);
  return data;
};

const eliminar = async (id) => {
  const { data } = await axios.delete(`${URL_BASE}/${id}`);
  return data;
};

// ✅ LOGIN REAL
const login = async (correo, contrasenia) => {
  try {
    const { data } = await axios.post(`${URL_BASE}${LOGIN_PATH}`, {
      correo,
      contrasenia, // así se llama en tu entidad
    });

    setSesion(data);
    return data;
  } catch (e) {
    const msg =
      e?.response?.data?.message ||
      e?.response?.data ||
      "Credenciales incorrectas o servidor apagado.";
    throw new Error(msg);
  }
};

const validarSesionLocal = async () => {
  const user = getUsuarioSesion();
  if (!user) throw new Error("No hay sesión");
  return user;
};

// ================== FACHADAS EXPORTADAS ================== //

export const obtenerPorIdFachada = async (id) => await obtenerPorId(id);
export const insertarFachada = async (body) => await insertar(body);
export const actualizarFachada = async (id, body) => await actualizar(id, body);
export const eliminarFachada = async (id) => await eliminar(id);

export const loginFachada = async (correo, contrasenia) =>
  await login(correo, contrasenia);

export const validarSesionLocalFachada = async () => await validarSesionLocal();

export const cerrarSesionFachada = () => cerrarSesion();
