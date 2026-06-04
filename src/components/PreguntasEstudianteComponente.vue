<template>
  <div class="banco-page">
    <main class="page-wrap" :class="{ 'with-sidebar': menuAbierto }">
      <div class="banco-container">
        <header class="banco-header">
          <h3 class="titulo-principal">BANCO DE PREGUNTAS</h3>
        </header>

        <div v-if="errorMsg" class="banco-error">
          {{ errorMsg }}
        </div>

        <div class="banco-toolbar">
          <div class="banco-toolbar-top">
            <input
              v-model="q"
              class="input-base banco-input"
              placeholder="Buscar por enunciado, respuesta, área o subárea..."
            />

            <button
              @click="buscarBanco"
              :disabled="loadingBanco"
              :class="[
                'btn-base',
                'btn-primary',
                'banco-btn-actualizar',
                { 'btn-loading': loadingBanco }
              ]"
            >
              <span v-if="loadingBanco" class="typing">
                <span class="typing-text">Cargando</span>
                <span class="dot"></span><span class="dot"></span><span class="dot"></span>
              </span>
              <span v-else>Actualizar</span>
            </button>

            <button
              @click="irPreguntasApoyo"
              class="btn-base btn-secondary banco-btn-apoyo"
              type="button"
            >
              Preguntas de apoyo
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
          <div v-for="(b, index) in filtradas" :key="b.id" class="bank-card bank-card-toggle">
            <div class="question-head-inline">
              <div class="question-head-inline-text">
                <p class="question-text">
                  <strong>{{ index + 1 }}.</strong> {{ b.enunciado }}
                </p>
              </div>

              <button
                class="btn-base btn-answer-inline"
                type="button"
                @click="toggleRespuesta(b.id)"
              >
                {{ estaVisible(b.id) ? "Ocultar" : "Respuesta" }}
              </button>
            </div>

            <transition name="fade-slide">
              <div v-if="estaVisible(b.id)" class="answer-box">
                <p class="answer-text" v-if="b.respuesta && String(b.respuesta).trim()">
                  <strong>R:</strong> {{ b.respuesta }}
                </p>

                <p v-else class="answer-text answer-text-empty">
                  <strong>R:</strong> No se ha registrado respuesta
                </p>
              </div>
            </transition>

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
import { useRouter } from "vue-router";
import { listarPreguntasEstudianteFachada } from "../client/PreguntasEstudianteClient.js";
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

const filtradas = computed(() => {
  const s = (q.value || "").toLowerCase().trim();

  return banco.value.filter((b) => {
    const coincideTexto =
      !s ||
      [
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
  return `HTTP ${status || "?"}: ${typeof msg === "string" ? msg : JSON.stringify(msg)}`;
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

const buscarBanco = async () => {
  loadingBanco.value = true;
  errorMsg.value = "";

  try {
    const data = await listarPreguntasEstudianteFachada({
      q: q.value || undefined,
    });

    const lista = Array.isArray(data) ? data : [];
    banco.value = lista;
    inicializarRespuestasOcultas(lista);
  } catch (e) {
    errorMsg.value = errText(e);
    banco.value = [];
    respuestasVisibles.value = {};
  } finally {
    loadingBanco.value = false;
  }
};

const irPreguntasApoyo = () => {
  router.push("/preguntas-genestudiante");
};

onMounted(async () => {
  await buscarBanco();
});
</script>

<style scoped>
.question-head-inline {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.question-head-inline-text {
  flex: 1;
  min-width: 0;
}

.bank-card-toggle {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.btn-answer-inline {
  min-width: 110px;
  background: #ffffff;
  color: var(--color-primary);
  border: 1px solid rgba(0, 118, 189, 0.24);
  box-shadow: 0 4px 14px rgba(0, 118, 189, 0.06);
  flex-shrink: 0;
}

.btn-answer-inline:hover:not(:disabled) {
  background: rgba(0, 118, 189, 0.08);
  border-color: rgba(0, 118, 189, 0.34);
  color: var(--color-primary-dark);
  transform: translateY(-1px);
}

.answer-box {
  margin-top: 4px;
  padding: 14px 16px;
  border-radius: 14px;
  background: #f8fbff;
  border: 1px solid rgba(0, 118, 189, 0.16);
  box-shadow: var(--shadow-sm);
}

.answer-text {
  margin: 0;
  color: var(--color-text);
  line-height: 1.65;
  white-space: pre-wrap;
}

.answer-text-empty {
  color: var(--color-text-muted);
  font-style: italic;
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

@media (max-width: 640px) {
  .question-head-inline {
    flex-direction: column;
    align-items: stretch;
  }

  .btn-answer-inline {
    width: 100%;
  }
.titulo-principal {
  font-family: "Playfair Display", serif;
  font-weight: 500;
  letter-spacing: -0.01em;
  color: var(--color-primary-dark);
  position: relative;
  display: inline-block;
  margin-bottom: 2rem;
}


}

</style>