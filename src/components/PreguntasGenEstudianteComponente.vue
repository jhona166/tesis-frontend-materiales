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
              placeholder="Ingresa el tema de la pregunta."
            />
          </div>

          <div>
            <label class="label-base">Área de estudio</label>
            <select
              v-model.number="areaId"
              @change="cargarEspecificas(areaId)"
              class="input-base"
            >
              <option :value="null">Selecciona un área</option>
              <option v-for="a in areas" :key="a.id" :value="a.id">
                {{ a.nombre }}
              </option>
            </select>
          </div>

          <div>
            <label class="label-base">Área específica</label>
            <select v-model.number="espId" class="input-base">
              <option :value="null">Selecciona un área específica</option>
              <option v-for="e in especificas" :key="e.id" :value="e.id">
                {{ e.nombre }}
              </option>
            </select>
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
              max="20"
              class="input-base"
            />
          </div>
        </div>

        <div class="action-row">
          <button
            @click="generar"
            :disabled="loadingGen"
            :class="['btn-base', 'btn-primary', { 'btn-loading': loadingGen }]"
          >
            <span v-if="loadingGen" class="typing">
              <span class="typing-text">Generando</span>
              <span class="dot"></span><span class="dot"></span><span class="dot"></span>
            </span>
            <span v-else>Generar preguntas</span>
          </button>

          <button
            @click="crearPreguntaManual"
            class="btn-base btn-secondary"
            type="button"
          >
            Crear pregunta
          </button>

          <button
            @click="irPreguntasApoyo"
            class="btn-base btn-secondary"
            type="button"
          >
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
                    <strong>{{ p.numero }}.</strong> Pregunta
                  </label>
                  <textarea
                    v-model="p.enunciado"
                    class="input-base question-editor"
                    placeholder="Escribe aquí la pregunta"
                    rows="4"
                  ></textarea>

                  <label class="question-manual-label respuesta-label">
                    <strong>R:</strong> Respuesta
                  </label>
                  <textarea
                    v-model="p.respuesta"
                    class="input-base question-editor"
                    placeholder="Escribe aquí la respuesta"
                    rows="4"
                  ></textarea>
                </template>

                <template v-else>
                  <p class="question-text-inline">
                    <strong>{{ p.numero }}.</strong> {{ p.enunciado }}
                  </p>

                  <p
                    v-if="String(p.respuesta || '').trim()"
                    class="question-answer-inline"
                  >
                    <strong>R:</strong> {{ p.respuesta }}
                  </p>
                </template>
              </div>

              <button
                @click="guardarGenerada(p)"
                :disabled="isGuardando(p.numero) || !!p.guardada"
                :class="[
                  'btn-base',
                  'btn-inline-save',
                  p.guardada
                    ? 'saved-btn'
                    : (isGuardando(p.numero) ? 'saving-btn' : 'success-btn')
                ]"
              >
                <span v-if="p.guardada">Guardada</span>
                <span v-else-if="isGuardando(p.numero)">Guardando...</span>
                <span v-else>Guardar</span>
              </button>
            </div>
          </div>
        </div>

        <div v-else class="empty-text">Aún no generas preguntas.</div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { getUsuarioIdSesion } from "../client/UserClient.js";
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

const usuarioId = ref(getUsuarioIdSesion());

const areas = ref([]);
const especificas = ref([]);
const areaId = ref(null);
const espId = ref(null);

const tema = ref("");
const nivel = ref("intermedio");
const tipo = ref("desarrollo");
const cantidad = ref(5);

const loadingGen = ref(false);
const preguntas = ref([]);
const raw = ref(null);

const guardandoIds = ref(new Set());

const k = (v) => String(v ?? "");
const isGuardando = (numero) => guardandoIds.value.has(k(numero));

const errText = (e) => {
  const status = e?.response?.status;
  const data = e?.response?.data;

  if (typeof data === "string" && data.trim()) {
    return `HTTP ${status || "?"}: ${data}`;
  }

  if (data?.mensaje) {
    return `HTTP ${status || "?"}: ${data.mensaje}`;
  }

  if (data?.message) {
    return `HTTP ${status || "?"}: ${data.message}`;
  }

  if (data?.error) {
    return `HTTP ${status || "?"}: ${data.error}`;
  }

  return e?.message || "Ocurrió un error inesperado.";
};

const cargarAreas = async () => {
  const data = await listarAreasFachada();
  areas.value = Array.isArray(data) ? data : [];
};

const cargarEspecificas = async (aId) => {
  espId.value = null;

  if (!aId) {
    especificas.value = [];
    return;
  }

  const data = await listarEspecificasFachada(aId);
  especificas.value = Array.isArray(data) ? data : [];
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

    if (depth > 0) {
      buffer += ch;
    }
  }

  return objetos;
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

  return [];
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

const generar = async () => {
  errorMsg.value = "";
  raw.value = null;
  preguntas.value = [];

  if (!tema.value.trim()) {
    errorMsg.value = "Ingresa un tema para continuar.";
    return;
  }

  loadingGen.value = true;

  try {
    const objetivo = Number(cantidad.value || 5);
    const acumuladas = [];
    let ultimoRaw = null;

    for (let intento = 0; intento < 3 && acumuladas.length < objetivo; intento++) {
      const resp = await generarPreguntasFachada({
        tema: tema.value,
        nivel: nivel.value,
        tipo: tipo.value,
        cantidad: objetivo,
        areaId: areaId.value,
        espId: espId.value,
        incluirRespuestas: true,
      });

      const lista = normalizarPreguntasDesdeRespuesta(resp);
      ultimoRaw =
        typeof resp?.raw === "string"
          ? resp.raw
          : (typeof resp?.textoCrudo === "string" ? resp.textoCrudo : null);

      for (const item of lista) {
        const existe = acumuladas.some(
          (x) =>
            String(x.enunciado || "").trim().toLowerCase() ===
            String(item.enunciado || "").trim().toLowerCase()
        );

        if (!existe && String(item.enunciado || "").trim()) {
          acumuladas.push({
            ...item,
            guardada: false,
            manual: false,
          });
        }

        if (acumuladas.length >= objetivo) break;
      }
    }

    preguntas.value = acumuladas
      .slice(0, objetivo)
      .map((p, index) => ({
        numero: index + 1,
        enunciado: p.enunciado || "",
        respuesta: p.respuesta || "",
        tipo: p.tipo || tipo.value,
        guardada: false,
        manual: false,
      }));

    raw.value = ultimoRaw;

    if (!preguntas.value.length && !raw.value) {
      errorMsg.value = "No se obtuvieron preguntas en este intento.";
      return;
    }

    if (preguntas.value.length < objetivo) {
      errorMsg.value = `Solo se pudieron generar ${preguntas.value.length} de ${objetivo} preguntas.`;
    }
  } catch (e) {
    errorMsg.value = errText(e);
  } finally {
    loadingGen.value = false;
  }
};

const guardarGenerada = async (p) => {
  const key = k(p.numero);

  if (p.guardada) return;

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

onMounted(async () => {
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
</style>