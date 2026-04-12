<template>
  <div class="banco-page">
    <main class="page-wrap" :class="{ 'with-sidebar': menuAbierto }">
      <div class="banco-container">
        <header class="banco-header">
          <h3 class="banco-titulo">Preguntas de apoyo</h3>
        </header>

        <div v-if="errorMsg" class="banco-error">
          {{ errorMsg }}
        </div>

        <div class="banco-toolbar">
          <div class="banco-toolbar-top">
            <input
              v-model="q"
              class="input-base banco-input"
              placeholder="Buscar por tema, pregunta, respuesta o área..."
            />

            <button
              @click="cargarPreguntas"
              :disabled="loadingBanco"
              :class="[
                'btn-base',
                'btn-primary',
                'banco-btn-actualizar',
                { 'btn-loading': loadingBanco }
              ]"
              type="button"
            >
              <span v-if="loadingBanco" class="typing">
                <span class="typing-text">Cargando</span>
                <span class="dot"></span><span class="dot"></span><span class="dot"></span>
              </span>
              <span v-else>Actualizar</span>
            </button>

            <button
              @click="volverGenerador"
              class="btn-base btn-secondary banco-btn-apoyo"
              type="button"
            >
              Volver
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
          </div>
        </div>

        <div v-if="loadingBanco && banco.length === 0" class="empty-text">
          Cargando preguntas...
        </div>

        <div v-else-if="filtradas.length" class="cards-grid">
          <div
            v-for="b in filtradas"
            :key="b.id"
            class="question-card bank-like-card question-card-toggle"
          >
            <div class="question-inline-row">
              <div class="question-content">
                <p class="question-text-inline">
                  <strong>{{ b.id }}.</strong>
                  {{ b.preguntaTexto || b.tema || "Pregunta de apoyo" }}
                </p>

                <transition name="fade-slide">
                  <div
                    v-if="estaVisible(b.id) && String(b.respuestaTexto || '').trim()"
                    class="question-answer-box"
                  >
                    <p class="question-answer-inline">
                      <strong>R:</strong> {{ b.respuestaTexto }}
                    </p>
                  </div>
                </transition>

                <small class="meta-text card-meta">
                  Área: {{ b.areaNombre || "-" }} / {{ b.espNombre || "-" }}
                  • Nivel: {{ b.nivel || "-" }}
                  <span v-if="b.tipo"> • Tipo: {{ b.tipo }}</span>
                </small>
              </div>

              <div class="card-actions-right">
                <button
                  class="btn-base btn-answer-inline"
                  type="button"
                  @click="toggleRespuesta(b.id)"
                >
                  {{ estaVisible(b.id) ? "Ocultar" : "Respuesta" }}
                </button>

                <button
                  @click="eliminarPregunta(b.id)"
                  class="btn-base btn-secondary btn-inline-save btn-delete-inline"
                  type="button"
                >
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        </div>

        <div v-else class="empty-text">
          No tienes preguntas de apoyo guardadas.
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { getUsuarioIdSesion } from "../client/UserClient.js";
import {
  listarPreguntasApoyoPorUsuarioFachada,
  eliminarPreguntaApoyoEstudianteFachada,
} from "../client/PreguntasApoyoEstudianteClient.js";
import "../styles/Global.css";
import "../styles/PreguntasEstudiante.css";

const router = useRouter();

const menuAbierto = ref(false);
const q = ref("");
const filtroArea = ref("");
const filtroSubarea = ref("");
const errorMsg = ref("");
const banco = ref([]);
const loadingBanco = ref(false);
const respuestasVisibles = ref({});

const usuarioId = ref(getUsuarioIdSesion());

watch(filtroArea, () => {
  filtroSubarea.value = "";
});

const limpiarTexto = (v) => String(v ?? "").trim();

const normalizarRegistro = (item) => {
  return {
    id: item?.id ?? item?.pre_id ?? item?.preguntaId ?? item?.preg_id,
    tema: limpiarTexto(item?.tema ?? item?.pre_tema ?? ""),
    preguntaTexto: limpiarTexto(
      item?.pregunta ??
      item?.enunciado ??
      item?.pre_enunciado ??
      item?.texto ??
      item?.descripcion ??
      ""
    ),
    respuestaTexto: limpiarTexto(
      item?.respuesta ??
      item?.pre_respuesta ??
      item?.answer ??
      item?.solucion ??
      item?.explicacion ??
      ""
    ),
    areaNombre: limpiarTexto(
      item?.areaNombre ??
      item?.area_nombre ??
      item?.nombreArea ??
      item?.area ??
      ""
    ),
    espNombre: limpiarTexto(
      item?.espNombre ??
      item?.esp_nombre ??
      item?.subarea ??
      item?.areaEspecifica ??
      item?.nombreEsp ??
      ""
    ),
    nivel: limpiarTexto(item?.nivel ?? item?.pre_nivel ?? ""),
    tipo: limpiarTexto(item?.tipo ?? item?.pre_tipo ?? ""),
  };
};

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

const filtradas = computed(() => {
  const s = (q.value || "").toLowerCase().trim();

  return banco.value.filter((b) => {
    const coincideTexto =
      !s ||
      [
        b.tema,
        b.preguntaTexto,
        b.respuestaTexto,
        b.areaNombre,
        b.espNombre,
        b.tipo,
        b.nivel,
      ]
        .join(" ")
        .toLowerCase()
        .includes(s);

    const coincideArea =
      !filtroArea.value || (b.areaNombre || "").trim() === filtroArea.value;

    const coincideSubarea =
      !filtroSubarea.value || (b.espNombre || "").trim() === filtroSubarea.value;

    return coincideTexto && coincideArea && coincideSubarea;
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

const inicializarRespuestasOcultas = (lista) => {
  const estado = {};
  (lista || []).forEach((item) => {
    estado[item.id] = false;
  });
  respuestasVisibles.value = estado;
};

const estaVisible = (id) => {
  return !!respuestasVisibles.value[id];
};

const toggleRespuesta = (id) => {
  respuestasVisibles.value = {
    ...respuestasVisibles.value,
    [id]: !respuestasVisibles.value[id],
  };
};

const cargarPreguntas = async () => {
  loadingBanco.value = true;
  errorMsg.value = "";

  if (!usuarioId.value) {
    errorMsg.value = "No se encontró la sesión del estudiante.";
    loadingBanco.value = false;
    return;
  }

  try {
    const data = await listarPreguntasApoyoPorUsuarioFachada(usuarioId.value);
    const normalizadas = (Array.isArray(data) ? data : []).map(normalizarRegistro);
    banco.value = normalizadas;
    inicializarRespuestasOcultas(normalizadas);
  } catch (e) {
    errorMsg.value = errText(e);
    banco.value = [];
    respuestasVisibles.value = {};
  } finally {
    loadingBanco.value = false;
  }
};

const eliminarPregunta = async (id) => {
  try {
    await eliminarPreguntaApoyoEstudianteFachada(id);
    banco.value = banco.value.filter((x) => Number(x.id) !== Number(id));

    const nuevoEstado = { ...respuestasVisibles.value };
    delete nuevoEstado[id];
    respuestasVisibles.value = nuevoEstado;
  } catch (e) {
    errorMsg.value = errText(e);
  }
};

const volverGenerador = () => {
  router.push("/preguntas-genestudiante");
};

onMounted(async () => {
  await cargarPreguntas();
});
</script>

<style scoped>
.banco-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px 24px 80px;
  box-sizing: border-box;
}

.banco-header {
  margin-bottom: 14px;
}

.banco-titulo {
  font-family: "Playfair Display SC", serif;
  font-size: clamp(2rem, 2.8vw, 2.8rem);
  font-weight: 500;
  color: var(--color-primary-dark);
  margin: 0 0 18px;
  text-align: center;
  letter-spacing: 0.45px;
}

.banco-error {
  margin-bottom: 12px;
  padding: 12px 14px;
  border-radius: 14px;
  background: #fef2f2;
  border: 1px solid rgba(220, 38, 38, 0.16);
  color: #b91c1c;
  font-weight: 600;
  font-size: 0.93rem;
  box-shadow: var(--shadow-sm);
}

.banco-toolbar {
  margin-bottom: 16px;
}

.banco-toolbar-top {
  display: flex;
  gap: 10px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.banco-input {
  flex: 1;
  min-width: 280px;
}

.banco-toolbar-filtros {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.bank-like-card {
  background: #ffffff;
}

.question-card-toggle {
  position: relative;
}

.question-inline-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
}

.question-content {
  flex: 1;
  min-width: 0;
}

.question-text-inline {
  margin: 0;
  color: var(--color-text);
  line-height: 1.6;
  font-size: 0.98rem;
}

.question-answer-box {
  margin-top: 14px;
  padding: 14px 16px;
  border-radius: 14px;
  background: #f8fbff;
  border: 1px solid rgba(0, 118, 189, 0.16);
  box-shadow: var(--shadow-sm);
}

.question-answer-inline {
  margin: 0;
  color: var(--color-text);
  line-height: 1.65;
  white-space: pre-wrap;
}

.card-meta {
  display: block;
  margin-top: 12px;
}

.card-actions-right {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  flex-wrap: wrap;
}

.btn-answer-inline {
  min-width: 110px;
  background: #ffffff;
  color: var(--color-primary);
  border: 1px solid rgba(0, 118, 189, 0.24);
  box-shadow: 0 4px 14px rgba(0, 118, 189, 0.06);
}

.btn-answer-inline:hover {
  background: rgba(0, 118, 189, 0.08);
  border-color: rgba(0, 118, 189, 0.34);
  color: var(--color-primary-dark);
  transform: translateY(-1px);
}

.btn-delete-inline {
  min-width: 110px;
  align-self: flex-start;
}

.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: all 0.22s ease;
}

.fade-slide-enter-from,
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (max-width: 900px) {
  .banco-toolbar-filtros {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .banco-container {
    padding: 16px 16px 72px;
  }

  .banco-toolbar-top {
    flex-direction: column;
    align-items: stretch;
  }

  .banco-input,
  .btn-delete-inline,
  .banco-btn-actualizar,
  .banco-btn-apoyo,
  .btn-answer-inline {
    width: 100%;
  }

  .question-inline-row {
    flex-direction: column;
  }

  .card-actions-right {
    width: 100%;
    flex-direction: column;
  }
}
</style>