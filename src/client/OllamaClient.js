import { http } from "./http";

const limpiarTexto = (valor) => String(valor ?? "").trim();

const intentarParsearJson = (texto) => {
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
};

const extraerBloqueJson = (texto) => {
  if (!texto || typeof texto !== "string") return null;

  const inicioObjeto = texto.indexOf("{");
  const finObjeto = texto.lastIndexOf("}");
  if (inicioObjeto !== -1 && finObjeto !== -1 && finObjeto > inicioObjeto) {
    const posible = texto.slice(inicioObjeto, finObjeto + 1);
    const parsed = intentarParsearJson(posible);
    if (parsed) return parsed;
  }

  const inicioArreglo = texto.indexOf("[");
  const finArreglo = texto.lastIndexOf("]");
  if (inicioArreglo !== -1 && finArreglo !== -1 && finArreglo > inicioArreglo) {
    const posible = texto.slice(inicioArreglo, finArreglo + 1);
    const parsed = intentarParsearJson(posible);
    if (parsed) return parsed;
  }

  return null;
};

const normalizarPregunta = (p, idx = 0) => {
  if (typeof p === "string") {
    const parsed = intentarParsearJson(p) || extraerBloqueJson(p);

    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return {
        numero: parsed.numero ?? idx + 1,
        enunciado: limpiarTexto(
          parsed.enunciado ?? parsed.pregunta ?? parsed.texto ?? ""
        ),
        respuesta: limpiarTexto(
          parsed.respuesta ??
            parsed.answer ??
            parsed.solucion ??
            parsed.explicacion ??
            ""
        ),
        tipo: limpiarTexto(parsed.tipo ?? ""),
      };
    }

    return {
      numero: idx + 1,
      enunciado: limpiarTexto(p),
      respuesta: "",
      tipo: "",
    };
  }

  if (typeof p === "object" && p !== null) {
    return {
      numero: p.numero ?? idx + 1,
      enunciado: limpiarTexto(
        p.enunciado ?? p.pregunta ?? p.texto ?? ""
      ),
      respuesta: limpiarTexto(
        p.respuesta ??
          p.answer ??
          p.solucion ??
          p.explicacion ??
          ""
      ),
      tipo: limpiarTexto(p.tipo ?? ""),
    };
  }

  return {
    numero: idx + 1,
    enunciado: "",
    respuesta: "",
    tipo: "",
  };
};

const normalizarRespuestaOllama = (resp) => {
  if (Array.isArray(resp?.preguntas)) {
    return {
      preguntas: resp.preguntas
        .map((p, idx) => normalizarPregunta(p, idx))
        .filter((p) => p.enunciado),
      raw: typeof resp?.raw === "string" ? resp.raw : null,
    };
  }

  if (Array.isArray(resp)) {
    return {
      preguntas: resp
        .map((p, idx) => normalizarPregunta(p, idx))
        .filter((p) => p.enunciado),
      raw: null,
    };
  }

  if (typeof resp?.raw === "string" && resp.raw.trim()) {
    const parsed = intentarParsearJson(resp.raw) || extraerBloqueJson(resp.raw);

    if (Array.isArray(parsed?.preguntas)) {
      return {
        preguntas: parsed.preguntas
          .map((p, idx) => normalizarPregunta(p, idx))
          .filter((p) => p.enunciado),
        raw: resp.raw,
      };
    }

    if (Array.isArray(parsed)) {
      return {
        preguntas: parsed
          .map((p, idx) => normalizarPregunta(p, idx))
          .filter((p) => p.enunciado),
        raw: resp.raw,
      };
    }

    if (parsed && typeof parsed === "object") {
      return {
        preguntas: [normalizarPregunta(parsed, 0)].filter((p) => p.enunciado),
        raw: resp.raw,
      };
    }

    return {
      preguntas: [],
      raw: resp.raw,
    };
  }

  if (typeof resp === "string" && resp.trim()) {
    const parsed = intentarParsearJson(resp) || extraerBloqueJson(resp);

    if (Array.isArray(parsed?.preguntas)) {
      return {
        preguntas: parsed.preguntas
          .map((p, idx) => normalizarPregunta(p, idx))
          .filter((p) => p.enunciado),
        raw: resp,
      };
    }

    if (Array.isArray(parsed)) {
      return {
        preguntas: parsed
          .map((p, idx) => normalizarPregunta(p, idx))
          .filter((p) => p.enunciado),
        raw: resp,
      };
    }

    if (parsed && typeof parsed === "object") {
      return {
        preguntas: [normalizarPregunta(parsed, 0)].filter((p) => p.enunciado),
        raw: resp,
      };
    }

    return {
      preguntas: [],
      raw: resp,
    };
  }

  return {
    preguntas: [],
    raw: null,
  };
};

export const generarPreguntasConOllamaFachada = async (payload) => {
  const body = {
    ...payload,
    incluirRespuestas:
      payload?.incluirRespuestas === undefined
        ? true
        : payload.incluirRespuestas,
  };

  const { data } = await http.post("/ollama/preguntas", body);
  return normalizarRespuestaOllama(data);
};

export const generarPreguntasFachada = async (payload) => {
  return await generarPreguntasConOllamaFachada(payload);
};