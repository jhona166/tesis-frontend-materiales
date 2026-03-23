import { http } from "./http";

const API_BASE_URL = "/ai";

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

export const generarTexto = async (prompt, model = "llama3.2:3b") => {
  const promptLimpio = (prompt ?? "").toString().trim();

  if (!promptLimpio) {
    throw new Error("El prompt no puede estar vacío.");
  }

  try {
    const payload = {
      prompt: promptLimpio,
      model,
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

    if (status === 504) {
      throw new Error(
        "La generación tardó demasiado. Revisa el modelo de Ollama o aumenta el timeout del proxy."
      );
    }

    if (status === 401) {
      throw new Error("Tu sesión expiró. Vuelve a iniciar sesión.");
    }

    throw new Error(backendMsg || "Sin respuesta del servidor");
  }
};

export const enviarMensajeFachada = async (messages, model = "llama3.2:3b") => {
  const promptSimple = (Array.isArray(messages) ? messages : [])
    .filter((m) => m?.role !== "system")
    .map((m) => `${m?.role === "user" ? "Usuario" : "Asistente"}: ${m?.content ?? ""}`)
    .join("\n")
    .trim();

  return await generarTexto(promptSimple, model);
};

export const obtenerRecomendacion = async (query) => {
  const prompt = `Recomiéndame recursos relacionados con: ${query}`;
  return await generarTexto(prompt, "llama3.2:3b");
};