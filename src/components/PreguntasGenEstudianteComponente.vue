<template>
  <div class="preguntas-page">
    <main class="page-wrap" :class="{ 'with-sidebar': menuAbierto }">
      <div class="preguntas-container">
        <h1 class="preguntas-titulo">PREGUNTAS DE APOYO</h1>

        <div v-if="errorMsg" class="preguntas-error">
          {{ errorMsg }}
        </div>

        <div class="form-grid">
          <div class="full-col">
            <label class="label-base">Tema</label>
            <input
              v-model="tema"
              class="input-ingrese"
              placeholder="Ejem: Fundamentos de termodinámica cuántica"
              style="font-size: 1.15rem;"
            />
          </div>

          <div>
            <label class="label-base">Área de estudio</label>
            <input
              v-model="areaTexto"
              list="lista-areas-estudio"
              class="input-base"
              placeholder="Escribe o selecciona un área"
              @input="onAreaInput"
            />
            <datalist id="lista-areas-estudio">
              <option v-for="a in areas" :key="a.id" :value="a.nombre" />
            </datalist>
          </div>

          <div>
            <label class="label-base">Área específica</label>
            <input
              v-model="espTexto"
              list="lista-areas-especificas"
              class="input-base"
              placeholder="Escribe o selecciona un área específica"
              @input="onEspInput"
            />
            <datalist id="lista-areas-especificas">
              <option v-for="e in especificas" :key="e.id" :value="e.nombre" />
            </datalist>
          </div>

          <div>
            <label class="label-base">Nivel</label>
            <select v-model="nivel" class="input-base">
              <option value="basico">Básico</option>
              <option value="intermedio">Intermedio</option>
              <option value="avanzado">Avanzado</option>
            </select>
          </div>

          <div>
            <label class="label-base">Tipo</label>
            <select v-model="tipo" class="input-base">
              <option value="desarrollo">Desarrollo</option>
              <option value="abierta">Abierta</option>
              <option value="analisis">Análisis</option>
            </select>
          </div>

          <div>
            <label class="label-base">Cantidad</label>
            <input
              v-model.number="cantidad"
              type="number"
              min="1"
              max="10"
              class="input-base"
              @blur="normalizarCantidadInput"
            />
          </div>
        </div>

        <div class="action-row">
          <button
            @click="generarNormal"
            :disabled="loadingGen"
            :class="['btn-base', 'btn-primary', { 'btn-loading': loadingGen && modoGeneracion === 'normal' }]"
          >
            <span v-if="loadingGen && modoGeneracion === 'normal'" class="typing">
              <span class="typing-text">Generando</span>
              <span class="dot"></span><span class="dot"></span><span class="dot"></span>
            </span>
            <span v-else>Generar preguntas</span>
          </button>

          <button
            @click="generarRapido"
            :disabled="loadingGen"
            :class="['btn-base', 'btn-rapido', { 'btn-loading': loadingGen && modoGeneracion === 'rapido' }]"
            type="button"
          >
            <span v-if="loadingGen && modoGeneracion === 'rapido'" class="typing">
              <span class="typing-text">Generando rápido</span>
              <span class="dot"></span><span class="dot"></span><span class="dot"></span>
            </span>
            <span v-else>Generar rápido</span>
          </button>

          <button @click="crearPreguntaManual" class="btn-base btn-secondary" type="button">
            Mis Apuntes
          </button>

          <button @click="irPreguntasApoyo" class="btn-base btn-secondary" type="button">
            Mis Preguntas
          </button>
        </div>

        <div v-if="raw && !preguntas.length" class="raw-box">
          <b>Ollama devolvió texto no estructurado:</b>
          <pre class="raw-pre">{{ raw }}</pre>
        </div>

        <div v-if="preguntas.length" class="cards-grid">
          <div
            v-for="p in preguntas"
            :key="`${p.numero}-${p.enunciado}`"
            class="question-card"
            :class="{ 'manual-card': p.manual }"
          >
            <div class="question-inline-row">
              <div class="question-content">
                <template v-if="p.manual">
                  <label class="question-manual-label">
                    <strong>{{ p.numero }}.</strong> Comentario
                  </label>

                  <textarea
                    v-model="p.enunciado"
                    class="input-base question-editor"
                    placeholder="Escribe aquí tu comentario"
                    rows="4"
                  ></textarea>

                  <label class="question-manual-label respuesta-label">
                    <strong>R:</strong> Detalles
                  </label>

                  <textarea
                    v-model="p.respuesta"
                    class="input-base question-editor"
                    placeholder="Escribe aquí los detalles"
                    rows="4"
                  ></textarea>
                </template>

                <template v-else>
                  <p class="question-text-inline">
                    <strong>{{ p.numero }}.</strong> {{ p.enunciado }}
                  </p>

                  <p v-if="String(p.respuesta || '').trim()" class="question-answer-inline">
                    <strong>R:</strong> {{ p.respuesta }}
                  </p>
                </template>
              </div>

              <div class="acciones-pregunta">
                <button
                  @click="guardarGenerada(p)"
                  class="btn-base btn-guardar"
                  type="button"
                  :disabled="isGuardando(p.numero) || p.guardada"
                >
                  <span v-if="isGuardando(p.numero)">GUARDANDO...</span>
                  <span v-else-if="p.guardada">GUARDADO</span>
                  <span v-else>GUARDAR</span>
                </button>

                <button
                  @click="expandirConOllama(p)"
                  class="btn-base btn-expandir"
                  type="button"
                >
                  EXPANDIR (IA)
                </button>
              </div>
            </div>
          </div>
        </div>

        <div v-else class="empty-text">Aún no ha generado preguntas.</div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { getUsuarioIdSesion } from "../client/UserClient.js";
import { registrarInteraccionIa } from "../client/IaPersistenciaClient.js";

import {
  listarAreasFachada,
  listarEspecificasFachada,
} from "../client/AreasClient.js";

import { generarPreguntasFachada } from "../client/OllamaClient.js";
import { guardarPreguntaApoyoEstudianteFachada } from "../client/PreguntasApoyoEstudianteClient.js";

import "../styles/Global.css";
import "../styles/ProfesorPreguntas.css";

const router = useRouter();
const menuAbierto = ref(false);
const errorMsg = ref("");

const CANTIDAD_DEFAULT = 5;
const CANTIDAD_MIN = 1;
const CANTIDAD_MAX = 10;
const MAX_INTENTOS_GENERACION = 4;

const usuarioId = ref(getUsuarioIdSesion());

const areas = ref([]);
const especificas = ref([]);
const areaId = ref(null);
const espId = ref(null);

const areaTexto = ref("");
const espTexto = ref("");

const tema = ref("");
const nivel = ref("intermedio");
const tipo = ref("desarrollo");
const cantidad = ref(CANTIDAD_DEFAULT);

const loadingGen = ref(false);
const modoGeneracion = ref("normal");
const preguntas = ref([]);
const raw = ref(null);

const guardandoIds = ref(new Set());

const k = (v) => String(v ?? "");
const isGuardando = (numero) => guardandoIds.value.has(k(numero));

const clampCantidad = (valor) => {
  const n = Number(valor);
  if (!Number.isFinite(n)) return CANTIDAD_DEFAULT;
  return Math.max(CANTIDAD_MIN, Math.min(CANTIDAD_MAX, Math.trunc(n)));
};

const normalizarCantidadInput = () => {
  cantidad.value = clampCantidad(cantidad.value);
};

const errText = (e) => {
  const status = e?.response?.status;
  const data = e?.response?.data;

  if (typeof data === "string" && data.trim()) return `HTTP ${status || "?"}: ${data}`;
  if (data?.mensaje) return `HTTP ${status || "?"}: ${data.mensaje}`;
  if (data?.message) return `HTTP ${status || "?"}: ${data.message}`;
  if (data?.error) return `HTTP ${status || "?"}: ${data.error}`;

  return e?.message || "Ocurrió un error inesperado.";
};

const buscarAreaPorNombre = (nombre) => {
  const texto = String(nombre || "").trim().toLowerCase();
  return areas.value.find(
    (a) => String(a.nombre || "").trim().toLowerCase() === texto
  );
};

const buscarEspecificaPorNombre = (nombre) => {
  const texto = String(nombre || "").trim().toLowerCase();
  return especificas.value.find(
    (e) => String(e.nombre || "").trim().toLowerCase() === texto
  );
};

const cargarAreas = async () => {
  const data = await listarAreasFachada();
  areas.value = Array.isArray(data) ? data : [];
};

const cargarEspecificas = async (aId) => {
  if (!aId) {
    especificas.value = [];
    return;
  }

  const data = await listarEspecificasFachada(aId);
  especificas.value = Array.isArray(data) ? data : [];
};

const onAreaInput = async () => {
  const encontrada = buscarAreaPorNombre(areaTexto.value);

  if (encontrada) {
    const cambioDeArea = Number(areaId.value) !== Number(encontrada.id);
    areaId.value = encontrada.id;

    if (cambioDeArea) {
      espId.value = null;
      espTexto.value = "";
      await cargarEspecificas(encontrada.id);
    }
  } else {
    areaId.value = null;
    espId.value = null;
    especificas.value = [];
  }
};

const onEspInput = () => {
  const encontrada = buscarEspecificaPorNombre(espTexto.value);
  espId.value = encontrada ? encontrada.id : null;
};

const siguienteNumero = () => {
  if (!preguntas.value.length) return 1;
  const max = Math.max(...preguntas.value.map((p) => Number(p.numero) || 0));
  return max + 1;
};

const crearPreguntaManual = () => {
  preguntas.value.unshift({
    numero: siguienteNumero(),
    enunciado: "",
    respuesta: "",
    tipo: tipo.value,
    guardada: false,
    manual: true,
  });
};

const limpiarTexto = (valor) => String(valor ?? "").trim();

const intentarParsearJson = (texto) => {
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
};

const limpiarPrefijosBasura = (texto) => {
  let t = String(texto ?? "").trim();
  t = t.replace(/^\s*\d+\.\s*/, "");
  t = t.replace(/^```json\s*/i, "");
  t = t.replace(/^```\s*/i, "");
  t = t.replace(/\s*```$/i, "");
  return t.trim();
};

const extraerPrimerJsonValido = (texto) => {
  const limpio = limpiarPrefijosBasura(texto);

  const directo = intentarParsearJson(limpio);
  if (directo) return directo;

  const inicioArray = limpio.indexOf("[");
  const finArray = limpio.lastIndexOf("]");

  if (inicioArray !== -1 && finArray !== -1 && finArray > inicioArray) {
    const candidato = limpio.slice(inicioArray, finArray + 1);
    const parsed = intentarParsearJson(candidato);
    if (parsed) return parsed;
  }

  const inicioObj = limpio.indexOf("{");
  const finObj = limpio.lastIndexOf("}");

  if (inicioObj !== -1 && finObj !== -1 && finObj > inicioObj) {
    const candidato = limpio.slice(inicioObj, finObj + 1);
    const parsed = intentarParsearJson(candidato);
    if (parsed) return parsed;
  }

  return null;
};

const extraerObjetosJson = (texto) => {
  const limpio = limpiarPrefijosBasura(texto);
  const objetos = [];

  let buffer = "";
  let depth = 0;
  let inString = false;
  let escape = false;

  for (let i = 0; i < limpio.length; i++) {
    const ch = limpio[i];

    if (escape) {
      if (depth > 0) buffer += ch;
      escape = false;
      continue;
    }

    if (ch === "\\") {
      if (depth > 0) buffer += ch;
      if (inString) escape = true;
      continue;
    }

    if (ch === '"') {
      if (depth > 0) buffer += ch;
      inString = !inString;
      continue;
    }

    if (!inString && ch === "{") {
      depth++;
      buffer += ch;
      continue;
    }

    if (!inString && ch === "}") {
      if (depth > 0) buffer += ch;
      depth--;

      if (depth === 0 && buffer.trim()) {
        const parsed = intentarParsearJson(buffer);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          objetos.push(parsed);
        }
        buffer = "";
      }

      continue;
    }

    if (depth > 0) buffer += ch;
  }

  return objetos;
};

const extraerPreguntasPorLineas = (texto) => {
  const limpio = String(texto ?? "").trim();
  if (!limpio) return [];

  const partes = limpio
    .split(/\n(?=\d+\.\s|Pregunta\s*\d+[:.]?\s*)/i)
    .map((x) => x.trim())
    .filter(Boolean);

  return partes
    .map((bloque, idx) => {
      const lineas = bloque.split("\n").map((x) => x.trim()).filter(Boolean);

      const enunciado = (lineas[0] || "")
        .replace(/^\d+\.\s*/, "")
        .replace(/^Pregunta\s*\d+[:.]?\s*/i, "")
        .trim();

      let respuesta = "";
      const lineaRespuesta = lineas.find((l) =>
        /^R\s*[:：]|^Respuesta\s*[:：]/i.test(l)
      );

      if (lineaRespuesta) {
        respuesta = lineaRespuesta
          .replace(/^R\s*[:：]\s*/i, "")
          .replace(/^Respuesta\s*[:：]\s*/i, "")
          .trim();
      }

      return {
        numero: idx + 1,
        enunciado,
        respuesta,
        tipo: tipo.value,
        guardada: false,
        manual: false,
      };
    })
    .filter((p) => p.enunciado);
};

const normalizarPregunta = (p, idx) => {
  if (typeof p === "string") {
    const parsed = extraerPrimerJsonValido(p);
    if (parsed) return normalizarPregunta(parsed, idx);

    return {
      numero: idx + 1,
      enunciado: limpiarTexto(p),
      respuesta: "",
      tipo: tipo.value,
      guardada: false,
      manual: false,
    };
  }

  if (!p || typeof p !== "object") return null;

  return {
    numero: p.numero ?? idx + 1,
    enunciado: limpiarTexto(p.enunciado ?? p.pregunta ?? p.texto ?? ""),
    respuesta: limpiarTexto(
      p.respuesta ?? p.answer ?? p.solucion ?? p.explicacion ?? ""
    ),
    tipo: p.tipo || tipo.value,
    guardada: false,
    manual: false,
  };
};

const construirDesdeTextoCrudo = (texto) => {
  if (!texto || typeof texto !== "string") return [];

  const jsonGlobal = extraerPrimerJsonValido(texto);

  if (Array.isArray(jsonGlobal)) {
    return jsonGlobal
      .map((p, idx) => normalizarPregunta(p, idx))
      .filter((p) => p && p.enunciado);
  }

  if (Array.isArray(jsonGlobal?.preguntas)) {
    return jsonGlobal.preguntas
      .map((p, idx) => normalizarPregunta(p, idx))
      .filter((p) => p && p.enunciado);
  }

  const objetos = extraerObjetosJson(texto);

  if (objetos.length) {
    return objetos
      .map((p, idx) => normalizarPregunta(p, idx))
      .filter((p) => p && p.enunciado);
  }

  return extraerPreguntasPorLineas(texto);
};

const normalizarPreguntasDesdeRespuesta = (resp) => {
  if (Array.isArray(resp?.preguntas)) {
    const salida = resp.preguntas
      .flatMap((p, idx) => {
        if (typeof p === "string") {
          const lista = construirDesdeTextoCrudo(p);
          if (lista.length) return lista;
        }

        const normal = normalizarPregunta(p, idx);
        return normal ? [normal] : [];
      })
      .filter((p) => p && p.enunciado);

    if (salida.length) return salida;
  }

  if (Array.isArray(resp)) {
    return resp
      .map((p, idx) => normalizarPregunta(p, idx))
      .filter((p) => p && p.enunciado);
  }

  if (typeof resp?.raw === "string" && resp.raw.trim()) {
    const salida = construirDesdeTextoCrudo(resp.raw);
    if (salida.length) return salida;
  }

  if (typeof resp?.textoCrudo === "string" && resp.textoCrudo.trim()) {
    const salida = construirDesdeTextoCrudo(resp.textoCrudo);
    if (salida.length) return salida;
  }

  if (typeof resp === "string" && resp.trim()) {
    const salida = construirDesdeTextoCrudo(resp);
    if (salida.length) return salida;
  }

  return [];
};

const normalizarClavePregunta = (p) => {
  const enunciado = String(p?.enunciado || "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

  const respuesta = String(p?.respuesta || "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

  return `${enunciado}|${respuesta}`;
};

const deduplicarPreguntas = (lista) => {
  const seen = new Set();

  return lista.filter((p) => {
    const key = normalizarClavePregunta(p);
    if (!p?.enunciado || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const renumerarPreguntas = (lista) => {
  return lista.map((p, idx) => ({
    ...p,
    numero: idx + 1,
  }));
};

const generarLote = async (cantidadSolicitada, modo = "normal") => {
  const resp = await generarPreguntasFachada({
    tema: String(tema.value || "").trim(),
    nivel: nivel.value,
    tipo: tipo.value,
    cantidad: cantidadSolicitada,
    areaId: areaId.value,
    espId: espId.value,
    incluirRespuestas: true,
    modoRapido: modo === "rapido",
    instruccionRapida:
      modo === "rapido"
        ? "Genera preguntas breves, claras y directas. Evita explicaciones largas."
        : null,
  });

  return {
    lista: deduplicarPreguntas(normalizarPreguntasDesdeRespuesta(resp)),
    rawTexto:
      typeof resp?.raw === "string"
        ? resp.raw
        : typeof resp?.textoCrudo === "string"
          ? resp.textoCrudo
          : null,
  };
};

const generarNormal = async () => {
  await generar("normal");
};

const generarRapido = async () => {
  await generar("rapido");
};

const generar = async (modo = "normal") => {
  errorMsg.value = "";
  raw.value = null;
  preguntas.value = [];
  modoGeneracion.value = modo;

  if (!tema.value.trim()) {
    errorMsg.value = "Ingresa un tema para continuar.";
    return;
  }

  const cantidadDeseada = clampCantidad(cantidad.value);
  cantidad.value = cantidadDeseada;

  loadingGen.value = true;
  const inicioPreguntas = performance.now();

  try {
    let acumuladas = [];
    const rawPartes = [];
    const maxIntentos = modo === "rapido" ? 1 : MAX_INTENTOS_GENERACION;

    for (let intento = 1; intento <= maxIntentos; intento++) {
      const faltantes = cantidadDeseada - acumuladas.length;
      if (faltantes <= 0) break;

      const lote = await generarLote(faltantes, modo);

      if (lote.rawTexto) rawPartes.push(lote.rawTexto);

      acumuladas = deduplicarPreguntas([...acumuladas, ...lote.lista]);

      if (acumuladas.length >= cantidadDeseada) break;
    }

    acumuladas = renumerarPreguntas(acumuladas.slice(0, cantidadDeseada));
    preguntas.value = acumuladas;
    raw.value = rawPartes.length ? rawPartes.join("\n\n") : null;

    const finPreguntas = performance.now();

    await registrarInteraccionIa({
      modulo: "PREGUNTAS",
      tipo:
        modo === "rapido"
          ? "Generación rápida de preguntas estudiante"
          : "Generación de preguntas estudiante",
      tiempoAsistenteMs: 0,
      tiempoPreguntasMs: Math.round(finPreguntas - inicioPreguntas),
      tiempoOpenalexMs: 0,
      cantidadPreguntas: preguntas.value.length,
      cantidadResultados: 0,
      detalle: `Modo ${modo}. Tema: ${tema.value}. Preguntas obtenidas: ${preguntas.value.length}`,
    }).catch((e) => {
      console.error("No se pudo registrar generación de preguntas:", e);
    });

    if (!preguntas.value.length && !raw.value) {
      errorMsg.value = "No se obtuvieron preguntas en este intento.";
      return;
    }

    if (preguntas.value.length < cantidadDeseada) {
      errorMsg.value = `Se solicitaron ${cantidadDeseada} preguntas, pero solo se pudieron obtener ${preguntas.value.length}. Por favor intenta de nuevo.`;
    }
  } catch (e) {
    errorMsg.value = errText(e);
  } finally {
    loadingGen.value = false;
    modoGeneracion.value = "normal";
  }
};

const guardarGenerada = async (p) => {
  const key = k(p.numero);

  if (p.guardada || isGuardando(p.numero)) return;

  if (!usuarioId.value) {
    errorMsg.value = "No se encontró la sesión del estudiante.";
    return;
  }

  if (!String(p.enunciado || "").trim()) {
    errorMsg.value = "Escribe una pregunta antes de guardar.";
    return;
  }

  if (!String(p.respuesta || "").trim()) {
    errorMsg.value = "Escribe una respuesta antes de guardar.";
    return;
  }

  errorMsg.value = "";
  guardandoIds.value.add(key);
  guardandoIds.value = new Set(guardandoIds.value);

  try {
    await guardarPreguntaApoyoEstudianteFachada({
      usuarioId: Number(usuarioId.value),
      pregunta: String(p.enunciado || "").trim(),
      respuesta: String(p.respuesta || "").trim(),
      tema: String(tema.value || "").trim(),
      areaId: areaId.value || null,
      espId: espId.value || null,
      nivel: nivel.value,
      tipo: p.tipo || tipo.value || "GENERADA_IA",
    });

    const idx = preguntas.value.findIndex((x) => k(x.numero) === key);

    if (idx !== -1) {
      preguntas.value[idx] = {
        ...preguntas.value[idx],
        guardada: true,
        manual: false,
      };
    }
  } catch (e) {
    errorMsg.value = errText(e);
  } finally {
    guardandoIds.value.delete(key);
    guardandoIds.value = new Set(guardandoIds.value);
  }
};

const irPreguntasApoyo = () => {
  router.push("/preguntas-apoyo-estudiante");
};

const expandirConOllama = (p) => {
  const payload = {
    pregunta: p.enunciado || "",
    respuesta: p.respuesta || "",
    tema: tema.value || "",
    areaId: areaId.value || null,
    espId: espId.value || null,
    nivel: nivel.value || "",
    tipo: p.tipo || tipo.value || "GENERADA_IA",
  };

  sessionStorage.setItem("preguntaExpandirOllama", JSON.stringify(payload));
  router.push("/preguntas-genestudiante/expandir-ollama");
};

onMounted(async () => {
  cantidad.value = CANTIDAD_DEFAULT;

  try {
    await cargarAreas();
  } catch (e) {
    errorMsg.value = errText(e);
  }
});
</script>

<style scoped>
.respuesta-label {
  margin-top: 10px;
  display: block;
}

.question-inline-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
}

.question-content {
  flex: 1;
  min-width: 0;
}

.acciones-pregunta {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  min-width: 170px;
}

.btn-guardar {
  background: #08a870 !important;
  color: #ffffff !important;
  border: none !important;
  box-shadow: 0 14px 24px rgba(8, 168, 112, 0.18);
}

.btn-guardar:hover:not(:disabled) {
  background: #079260 !important;
}

.btn-guardar:disabled {
  background: #9ca3af !important;
  color: #ffffff !important;
  cursor: not-allowed;
  box-shadow: none;
  opacity: 0.85;
}

.btn-expandir {
  background: #2563eb !important;
  color: #ffffff !important;
  border: none !important;
  box-shadow: 0 10px 18px rgba(37, 99, 235, 0.18);
}

.btn-expandir:hover {
  background: #1d4ed8 !important;
}

.btn-rapido {
  background: #0ea5e9 !important;
  color: #ffffff !important;
  border: none !important;
  box-shadow: 0 10px 18px rgba(14, 165, 233, 0.18);
}

.btn-rapido:hover:not(:disabled) {
  background: #0284c7 !important;
}

.btn-rapido:disabled {
  background: #9ca3af !important;
  color: #ffffff !important;
  cursor: not-allowed;
  box-shadow: none;
  opacity: 0.85;
}

.acciones-pregunta .btn-base {
  width: 170px;
  min-width: 170px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
}

@media (max-width: 800px) {
  .question-inline-row {
    flex-direction: column;
    align-items: stretch;
  }

  .acciones-pregunta {
    align-items: stretch;
    width: 100%;
  }
}
</style>