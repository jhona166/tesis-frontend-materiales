<template>
  <div class="banco-page">
    <main class="page-wrap" :class="{ 'with-sidebar': menuAbierto }">
      <div class="banco-container">
        <header class="banco-header">
          <h3 class="banco-titulo">Banco de Preguntas</h3>
        </header>

        <div v-if="errorMsg" class="banco-error">
          {{ errorMsg }}
        </div>

        <div class="banco-toolbar">
          <div class="banco-toolbar-top">
            <input
              v-model="q"
              class="input-base banco-input"
              placeholder="Buscar por tema, enunciado, respuesta o área..."
            />

            <button
              @click="buscarBanco"
              :disabled="loadingBanco"
              :class="['btn-base', 'btn-primary banco-btn-actualizar', { 'btn-loading': loadingBanco }]"
            >
              <span v-if="loadingBanco" class="typing">
                <span class="typing-text">Cargando</span>
                <span class="dot"></span><span class="dot"></span><span class="dot"></span>
              </span>
              <span v-else>Actualizar</span>
            </button>
          </div>

          <div class="banco-toolbar-filtros">
            <select v-model="filtroArea" class="input-base banco-select">
              <option value="">Todas las áreas</option>
              <option
                v-for="area in areasDisponibles"
                :key="area"
                :value="area"
              >
                {{ area }}
              </option>
            </select>

            <select
              v-model="filtroSubarea"
              class="input-base banco-select"
              :disabled="subareasDisponibles.length === 0"
            >
              <option value="">Todas las subáreas</option>
              <option
                v-for="subarea in subareasDisponibles"
                :key="subarea"
                :value="subarea"
              >
                {{ subarea }}
              </option>
            </select>

            <select v-model="filtroRespuesta" class="input-base banco-select">
              <option value="">Todas</option>
              <option value="con">Con respuesta</option>
              <option value="sin">Sin respuesta</option>
            </select>
          </div>
        </div>

        <div v-if="loadingBanco && banco.length === 0" class="empty-text">
          Cargando preguntas...
        </div>

        <div v-else-if="filtradas.length" class="cards-grid">
          <div v-for="b in filtradas" :key="b.id" class="bank-card">
            <div class="question-head solo-lectura-head">
              <b>{{ b.id }}. {{ b.tema }}</b>
            </div>

            <p class="question-text">{{ b.enunciado }}</p>

            <p
              v-if="b.respuesta && String(b.respuesta).trim()"
              class="respuesta-inline"
            >
              <strong>R:</strong> {{ b.respuesta }}
            </p>

            <small class="meta-text">
              Área: {{ b.areaNombre || "-" }} / {{ b.espNombre || "-" }}
              • Nivel: {{ b.nivel || "-" }}
              <span v-if="b.tipo"> • Tipo: {{ b.tipo }}</span>
            </small>
          </div>
        </div>

        <div v-else class="empty-text">
          No hay preguntas disponibles.
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from "vue";
import { listarPreguntasEstudianteFachada } from "../client/PreguntasEstudianteClient.js";
import "../styles/Global.css";
import "../styles/PreguntasEstudiante.css";

const menuAbierto = ref(false);
const q = ref("");
const filtroArea = ref("");
const filtroSubarea = ref("");
const filtroRespuesta = ref("");
const errorMsg = ref("");
const banco = ref([]);
const loadingBanco = ref(false);

watch(filtroArea, () => {
  filtroSubarea.value = "";
});

const areasDisponibles = computed(() => {
  return [
    ...new Set(
      banco.value
        .map((b) => (b.areaNombre || "").trim())
        .filter(Boolean)
    ),
  ].sort((a, b) => a.localeCompare(b, "es"));
});

const subareasDisponibles = computed(() => {
  return [
    ...new Set(
      banco.value
        .filter(
          (b) =>
            !filtroArea.value ||
            (b.areaNombre || "").trim() === filtroArea.value
        )
        .map((b) => (b.espNombre || "").trim())
        .filter(Boolean)
    ),
  ].sort((a, b) => a.localeCompare(b, "es"));
});

const tieneRespuesta = (b) => {
  return !!(b.respuesta && String(b.respuesta).trim());
};

const filtradas = computed(() => {
  const s = (q.value || "").toLowerCase().trim();

  return banco.value.filter((b) => {
    const coincideTexto =
      !s ||
      [
        b.tema,
        b.enunciado,
        b.respuesta,
        b.areaNombre,
        b.espNombre,
        b.tipo,
        b.nivel,
      ]
        .join(" ")
        .toLowerCase()
        .includes(s);

    const coincideArea =
      !filtroArea.value ||
      (b.areaNombre || "").trim() === filtroArea.value;

    const coincideSubarea =
      !filtroSubarea.value ||
      (b.espNombre || "").trim() === filtroSubarea.value;

    const coincideRespuesta =
      !filtroRespuesta.value ||
      (filtroRespuesta.value === "con" && tieneRespuesta(b)) ||
      (filtroRespuesta.value === "sin" && !tieneRespuesta(b));

    return (
      coincideTexto &&
      coincideArea &&
      coincideSubarea &&
      coincideRespuesta
    );
  });
});

const errText = (e) => {
  const status = e?.response?.status;
  const data = e?.response?.data;
  const msg = data || e?.message || "Error";
  return `HTTP ${status || "?"}: ${
    typeof msg === "string" ? msg : JSON.stringify(msg)
  }`;
};

const buscarBanco = async () => {
  loadingBanco.value = true;
  errorMsg.value = "";

  try {
    const data = await listarPreguntasEstudianteFachada({
      q: q.value || undefined,
    });

    banco.value = Array.isArray(data) ? data : [];
  } catch (e) {
    errorMsg.value = errText(e);
    banco.value = [];
  } finally {
    loadingBanco.value = false;
  }
};

onMounted(async () => {
  await buscarBanco();
});
</script>