import { http } from "./http";

const API_BASE_URL = "/ai";
const DEFAULT_MODEL = "llama3.2:3b";

const normalizarTextoRespuesta = (payload) => {
  if (payload == null) return "";
  if (typeof payload === "string") return payload;
  if (typeof payload?.response === "string") return payload.response;
  if (typeof payload?.text === "string") return payload.text;
  if (typeof payload?.answer === "string") return payload.answer;
  return JSON.stringify(payload);
};

export const heartbeatOllamaFachada = async () => {
  const { data } = await http.get(`${API_BASE_URL}/heartbeat`);
  return data;
};

export const generarTexto = async (prompt, model = DEFAULT_MODEL) => {
  const promptLimpio = (prompt ?? "").toString().trim();

  if (!promptLimpio) {
    throw new Error("El prompt no puede estar vacío.");
  }

  try {
    const payload = {
      prompt: promptLimpio,
      model: model || DEFAULT_MODEL,
    };

    const { data } = await http.post(`${API_BASE_URL}/generate`, payload, {
      timeout: 300000,
    });

    return normalizarTextoRespuesta(data);
  } catch (error) {
    const status = error?.response?.status;
    const backendMsg =
      error?.response?.data?.mensaje ||
      error?.response?.data?.detalle ||
      error?.response?.data?.message ||
      error?.message;

    if (status === 401) {
      throw new Error("Tu sesión expiró. Vuelve a iniciar sesión.");
    }

    if (status === 404) {
      throw new Error(
        backendMsg || "El modelo no existe en Ollama o la ruta no fue encontrada."
      );
    }

    if (status === 502) {
      throw new Error(
        backendMsg || "Ollama respondió con error. Revisa el modelo configurado."
      );
    }

    if (status === 504) {
      throw new Error(
        backendMsg || "La generación tardó demasiado. Revisa Ollama o aumenta el timeout."
      );
    }

    throw new Error(backendMsg || "Sin respuesta del servidor");
  }
};

export const enviarMensajeFachada = async (messages, model = DEFAULT_MODEL) => {
  const promptSimple = (Array.isArray(messages) ? messages : [])
    .filter((m) => m?.role !== "system")
    .map((m) => `${m?.role === "user" ? "Usuario" : "Asistente"}: ${m?.content ?? ""}`)
    .join("\n")
    .trim();

  return await generarTexto(promptSimple, model || DEFAULT_MODEL);
};

export const obtenerRecomendacion = async (query) => {
  const prompt = `Recomiéndame recursos relacionados con: ${query}`;
  return await generarTexto(prompt, DEFAULT_MODEL);
};