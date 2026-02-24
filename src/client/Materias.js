import axios from "axios";

const URL_BASE = "http://localhost:8080/api/asignaturas";

// ================== HELPERS ================== //

/**
 * Normaliza la descripción para que soporte:
 * - Array: ["a","b"]
 * - String JSON: '["a","b"]'
 * - String con saltos de línea: "a\nb"
 * - String tipo PostgreSQL array guardado en TEXT: {"a","b"}
 * - Null/undefined
 *
 * Retorna:
 * - array (si detecta lista)
 * - string (si es texto)
 * - "" / [] según corresponda
 */
export const normalizarDescripcion = (descripcion) => {
  if (descripcion == null) return "";

  // 1) Ya es array
  if (Array.isArray(descripcion)) {
    return descripcion
      .map((x) => (x == null ? "" : String(x)).trim())
      .filter(Boolean);
  }

  // 2) Si viene como objeto raro (por ejemplo {items:[...]})
  if (typeof descripcion === "object") {
    if (Array.isArray(descripcion.items)) return normalizarDescripcion(descripcion.items);
    return JSON.stringify(descripcion);
  }

  // 3) Si viene como string
  let s = String(descripcion).trim();
  if (!s || s === "{}") return "";

  // ✅ 3.1) Si viene como array de PostgreSQL en texto: {"a","b"}
  // (Tu caso más probable según pgAdmin)
  if (s.startsWith("{") && s.endsWith("}")) {
    const inner = s.slice(1, -1).trim(); // quita llaves
    if (!inner) return "";

    // separa respetando comillas (caso simple estándar {"a","b"})
    // 1) quitamos comillas externas y separamos
    const parts = inner
      .split('","')
      .map((p) => p.replace(/^"|"$/g, "").trim())
      .filter(Boolean);

    // si realmente era lista, devuélvela
    if (parts.length) return parts;

    // fallback si no separó bien
    return s;
  }

  // 3.2) Intenta parsear como JSON si parece JSON
  if ((s.startsWith("[") && s.endsWith("]")) || (s.startsWith("{") && s.endsWith("}"))) {
    try {
      const parsed = JSON.parse(s);
      if (Array.isArray(parsed)) return normalizarDescripcion(parsed);
      if (typeof parsed === "string") return parsed.trim();
      return JSON.stringify(parsed);
    } catch {
      // sigue abajo
    }
  }

  // 3.3) Si tiene saltos de línea, mejor como lista
  if (s.includes("\n")) {
    const arr = s
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean);
    return arr.length ? arr : s;
  }

  // 3.4) texto normal
  return s;
};

// ================== FUNCIONES INTERNAS ================== //

const obtenerTodos = async () => {
  const { data } = await axios.get(URL_BASE);

  // 🔎 DEBUG opcional: descomenta 1 vez para ver qué llega
  // console.log("obtenerTodos -> ejemplo item:", data?.[0]);

  return data;
};

const obtenerPorId = async (id) => {
  const { data } = await axios.get(`${URL_BASE}/${id}`);

  // 🔎 DEBUG opcional: descomenta para ver el detalle real
  // console.log("obtenerPorId ->", data);

  return data;
};

const buscarPorNombre = async (nombre) => {
  const { data } = await axios.get(`${URL_BASE}/por-nombre`, { params: { nombre } });
  return data;
};

const buscarPorCodigo = async (codigo) => {
  const { data } = await axios.get(`${URL_BASE}/por-codigo/${codigo}`);
  return data;
};

const insertar = async (body) => {
  const { data } = await axios.post(URL_BASE, body);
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

// ================== FACHADAS EXPORTADAS ================== //

export const obtenerTodosFachada = async () => {
  return await obtenerTodos();
};

export const obtenerPorIdFachada = async (id) => {
  return await obtenerPorId(id);
};

export const buscarPorNombreFachada = async (nombre) => {
  return await buscarPorNombre(nombre);
};

export const buscarPorCodigoFachada = async (codigo) => {
  return await buscarPorCodigo(codigo);
};

export const insertarFachada = async (body) => {
  return await insertar(body);
};

export const actualizarFachada = async (id, body) => {
  return await actualizar(id, body);
};

export const eliminarFachada = async (id) => {
  return await eliminar(id);
};
