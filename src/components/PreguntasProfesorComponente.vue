<template>
  <div class="preguntas-page">
    <main class="page-wrap" :class="{ 'with-sidebar': menuAbierto }">
      <div class="preguntas-container">
        <h1 class="preguntas-titulo">Administrador de Preguntas</h1>


        
        <details class="admin-panel" open>
          <summary class="admin-summary">Administrar áreas</summary>

          <div class="admin-grid">
            <div class="admin-card">
              <b>Área de estudio</b>

              <div class="admin-actions">
                <input
                  v-model="nuevaArea"
                  placeholder="Ej: Matemática"
                  class="input-base"
                />
                <button @click="crearArea" class="btn-base btn-primary">
                  Agregar
                </button>
              </div>

              <ul class="admin-list">
                <li v-for="a in areas" :key="a.id" class="admin-item">
                  <span>{{ a.nombre }}</span>
                  <button @click="eliminarArea(a.id)" class="btn-link-danger">
                    Eliminar
                  </button>
                </li>
              </ul>
            </div>

            <div class="admin-card">
              <b>Área específica</b>

              <select
                v-model.number="areaSelAdmin"
                @change="cargarEspecificasAdmin"
                class="input-base admin-select"
              >
                <option :value="null">Selecciona un área</option>
                <option v-for="a in areas" :key="a.id" :value="a.id">
                  {{ a.nombre }}
                </option>
              </select>

              <div class="admin-actions">
                <input
                  v-model="nuevaEsp"
                  placeholder="Ej: Álgebra"
                  class="input-base"
                />
                <button
                  @click="crearEspecifica"
                  :disabled="!areaSelAdmin"
                  class="btn-base btn-success"
                >
                  Agregar
                </button>
              </div>

              <ul class="admin-list">
                <li v-for="e in especificasAdmin" :key="e.id" class="admin-item">
                  <span>{{ e.nombre }}</span>
                  <button @click="eliminarEspecifica(e.id)" class="btn-link-danger">
                    Eliminar
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </details>

        <div class="form-grid">
          <div class="field-block field-full">
            <label class="field-label">Tema</label>
            <input
              v-model="tema"
              type="text"
              class="input-base"
              placeholder="Ingresa el tema de la pregunta."
            />
          </div>

          <div class="field-block">
            <label class="field-label">Área de estudio</label>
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

          <div class="field-block">
            <label class="field-label">Área específica</label>
            <select v-model.number="espId" class="input-base">
              <option :value="null">Selecciona un área específica</option>
              <option v-for="e in especificas" :key="e.id" :value="e.id">
                {{ e.nombre }}
              </option>
            </select>
          </div>

          <div class="field-block">
            <label class="field-label">Nivel</label>
            <select v-model="nivel" class="input-base">
              <option value="basico">Básico</option>
              <option value="intermedio">Intermedio</option>
              <option value="avanzado">Avanzado</option>
            </select>
          </div>

          <div class="field-block">
            <label class="field-label">Tipo</label>
            <select v-model="tipo" class="input-base">
              <option value="desarrollo">Desarrollo</option>
              <option value="opcion_multiple">Opción múltiple</option>
              <option value="verdadero_falso">Verdadero / Falso</option>
            </select>
          </div>

          <div class="field-block">
            <label class="field-label">Cantidad</label>
            <input
              v-model.number="cantidad"
              type="number"
              min="1"
              max="20"
              class="input-base"
            />
          </div>
        </div>

        <div class="actions-row">
          <button
            @click="generar"
            :disabled="loadingGen"
            class="btn-base btn-primary"
            type="button"
          >
            {{ loadingGen ? "Generando..." : "Generar preguntas" }}
          </button>

          <button
            @click="crearPreguntaManual"
            class="btn-base btn-secondary"
            type="button"
          >
            Crear pregunta
          </button>

          <button
            @click="irBancoPreguntas"
            class="btn-base btn-outline"
            type="button"
          >
            Banco de Preguntas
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
                type="button"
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
import {
  listarAreasFachada,
  listarEspecificasFachada,
  crearAreaFachada,
  crearEspecificaFachada,
  eliminarAreaFachada,
  eliminarEspecificaFachada
} from "../client/AreasClient.js";
import { crearPreguntaBancoFachada } from "../client/PreguntasBancoClient.js";
import { generarPreguntasFachada } from "../client/OllamaClient.js";
import "../styles/Global.css";
import "../styles/ProfesorPreguntas.css";

const router = useRouter();
const menuAbierto = ref(false);
const errorMsg = ref("");

const areas = ref([]);
const especificas = ref([]);
const areaId = ref(null);
const espId = ref(null);

const nuevaArea = ref("");
const areaSelAdmin = ref(null);
const nuevaEsp = ref("");
const especificasAdmin = ref([]);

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
    return `HTTP ${status ?? ""}: ${data}`;
  }

  if (data?.message) {
    return `HTTP ${status ?? ""}: ${data.message}`;
  }

  if (data?.error) {
    return `HTTP ${status ?? ""}: ${data.error}`;
  }

  if (data?.path) {
    return `HTTP ${status ?? ""}: error en ${data.path}`;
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

const cargarEspecificasAdmin = async () => {
  if (!areaSelAdmin.value) {
    especificasAdmin.value = [];
    return;
  }
  const data = await listarEspecificasFachada(areaSelAdmin.value);
  especificasAdmin.value = Array.isArray(data) ? data : [];
};

const crearArea = async () => {
  errorMsg.value = "";

  if (!nuevaArea.value.trim()) {
    errorMsg.value = "Debes ingresar un área de estudio.";
    return;
  }

  try {
    await crearAreaFachada(nuevaArea.value.trim());
    nuevaArea.value = "";
    window.location.reload();
  } catch (e) {
    errorMsg.value = errText(e);
  }
};

const crearEspecifica = async () => {
  errorMsg.value = "";

  if (!areaSelAdmin.value) {
    errorMsg.value = "Debes seleccionar un área de estudio.";
    return;
  }

  if (!nuevaEsp.value.trim()) {
    errorMsg.value = "Debes ingresar el nombre del área específica.";
    return;
  }

  try {
    await crearEspecificaFachada(areaSelAdmin.value, nuevaEsp.value.trim());
    nuevaEsp.value = "";
    await cargarEspecificasAdmin();
  } catch (e) {
    errorMsg.value = errText(e);
  }
};

const eliminarArea = async (id) => {
  errorMsg.value = "";
  try {
    await eliminarAreaFachada(id);
    await cargarAreas();
  } catch (e) {
    errorMsg.value = errText(e);
  }
};

const eliminarEspecifica = async (id) => {
  errorMsg.value = "";
  try {
    await eliminarEspecificaFachada(id);
    await cargarEspecificasAdmin();
  } catch (e) {
    errorMsg.value = errText(e);
  }
};

function marcarGuardada(numero) {
  const key = k(numero);
  const idx = preguntas.value.findIndex((x) => k(x.numero) === key);
  if (idx !== -1) {
    preguntas.value[idx] = {
      ...preguntas.value[idx],
      guardada: true,
      manual: false,
    };
  }
}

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
    if (parsed) {
      return normalizarPregunta(parsed, idx);
    }

    return {
      numero: idx + 1,
      enunciado: limpiarTexto(p),
      respuesta: "",
      tipo: tipo.value,
      guardada: false,
      manual: false,
    };
  }

  if (!p || typeof p !== "object") {
    return null;
  }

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
          const parsedList = construirDesdeTextoCrudo(p);
          if (parsedList.length) return parsedList;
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
    const resp = await generarPreguntasFachada({
      tema: tema.value.trim(),
      nivel: nivel.value,
      tipo: tipo.value,
      cantidad: Number(cantidad.value || 5),
      incluirRespuestas: true,
    });

    preguntas.value = normalizarPreguntasDesdeRespuesta(resp);
    raw.value = typeof resp?.raw === "string" ? resp.raw : null;

    if (!preguntas.value.length && !raw.value) {
      errorMsg.value = "No se obtuvieron preguntas en este intento.";
      return;
    }

    if (!preguntas.value.length && raw.value) {
      errorMsg.value =
        "No se pudo separar correctamente la respuesta de Ollama. Revisa el formato del backend.";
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

  if (!String(p.enunciado || "").trim()) {
    errorMsg.value = "Escribe una pregunta antes de guardar.";
    return;
  }

  guardandoIds.value.add(key);
  guardandoIds.value = new Set(guardandoIds.value);

  try {
    await crearPreguntaBancoFachada({
      tema: tema.value,
      nivel: nivel.value,
      tipo: p.tipo || tipo.value,
      enunciado: p.enunciado,
      respuesta: String(p.respuesta || "").trim() || null,
      areaId: areaId.value,
      espId: espId.value,
    });

    marcarGuardada(key);
  } catch (e) {
    if (e?.response?.status === 409) {
      marcarGuardada(key);
    } else {
      errorMsg.value = errText(e);
    }
  } finally {
    guardandoIds.value.delete(key);
    guardandoIds.value = new Set(guardandoIds.value);
  }
};

const irBancoPreguntas = () => {
  router.push("/profesor/banco-preguntas");
};

onMounted(async () => {
  await cargarAreas().catch((e) => {
    errorMsg.value = errText(e);
  });
});
</script>