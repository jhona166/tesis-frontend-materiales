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

        <div v-if="raw" class="raw-box">
          <b>Ollama devolvió texto no estructurado:</b>
          <pre class="raw-pre">{{ raw }}</pre>
        </div>

       

        <div v-if="preguntas.length" class="cards-grid">
          <div
            v-for="p in preguntas"
            :key="p.numero"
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
  const msg = data || e?.message || "Error";
  return `HTTP ${status || "?"}: ${typeof msg === "string" ? msg : JSON.stringify(msg)}`;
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
      tema: tema.value,
      nivel: nivel.value,
      tipo: tipo.value,
      cantidad: Number(cantidad.value || 5),
      areaId: areaId.value,
      espId: espId.value,
    });

    preguntas.value = Array.isArray(resp?.preguntas)
      ? resp.preguntas.map((p, index) => ({
          numero: p.numero || index + 1,
          enunciado: p.enunciado || "",
          respuesta: p.respuesta || "",
          tipo: p.tipo || tipo.value,
          guardada: false,
          manual: false,
        }))
      : [];

    raw.value = resp?.raw || null;

    if (!preguntas.value.length && !raw.value) {
      errorMsg.value = "No se obtuvieron preguntas en este intento.";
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
      tema: tema.value,
      nivel: nivel.value,
      tipo: p.tipo || tipo.value,
      enunciado: p.enunciado,
      respuesta: p.respuesta,
      areaId: areaId.value,
      espId: espId.value,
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