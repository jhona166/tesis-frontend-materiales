<template>
  <div class="preguntas-gen-page">
    <div class="page-shell">
      <div class="titulo-wrap">
        
        <h2 class="preguntas-gen-titulo">Generar preguntas</h2>
        <p class="preguntas-gen-subtitulo">
          Crea preguntas con sus respuestas según el área, subárea, tema y nivel de dificultad.
        </p>
      </div>

      <div class="preguntas-gen-card">
        <div class="form-grid">
          <div class="fila">
            <label>Área</label>
            <select v-model="areaId" @change="onAreaChange">
              <option value="">Seleccione un área</option>
              <option
                v-for="a in areas"
                :key="a.id || a.areaId || a.are_id"
                :value="a.id || a.areaId || a.are_id"
              >
                {{ a.nombre || a.are_nombre || a.name }}
              </option>
            </select>
          </div>

          <div class="fila">
            <label>Subárea</label>
            <select v-model="espId">
              <option value="">Seleccione una subárea</option>
              <option
                v-for="e in especificas"
                :key="e.id || e.espId || e.are_esp_id"
                :value="e.id || e.espId || e.are_esp_id"
              >
                {{ e.nombre || e.are_esp_nombre || e.name }}
              </option>
            </select>
          </div>

          <div class="fila fila-full">
            <label>Tema</label>
            <input v-model="tema" type="text" placeholder="Ingrese el tema a evaluar" />
          </div>

          <div class="fila">
            <label>Cantidad</label>
            <input v-model.number="cantidad" type="number" min="1" max="5" />
          </div>

          <div class="fila">
            <label>Dificultad</label>
            <select v-model="nivel">
              <option value="FACIL">Fácil</option>
              <option value="MEDIA">Media</option>
              <option value="DIFICIL">Difícil</option>
            </select>
          </div>
        </div>

        <div class="acciones">
          <button class="btn-principal" @click="generar" :disabled="cargando">
            {{ cargando ? "Generando..." : "Generar preguntas" }}
          </button>
        </div>

        <div v-if="mensaje" class="mensaje">
          {{ mensaje }}
        </div>

        <div v-if="error" class="error">
          {{ error }}
        </div>
      </div>

      <div v-if="preguntas.length" class="resultado-card">
        <div class="resultado-head">
          <div>
            <h3>Preguntas generadas</h3>
            <p>Revise el contenido antes de guardarlo en el sistema.</p>
          </div>

          <div class="resultado-total">
            {{ preguntas.length }} {{ preguntas.length === 1 ? "registro" : "registros" }}
          </div>
        </div>

        <div class="preguntas-lista">
          <div
            v-for="(pregunta, index) in preguntas"
            :key="index"
            class="pregunta-item"
          >
            <div class="pregunta-header">
              <div class="pregunta-numero">
                <span>{{ index + 1 }}</span>
              </div>

              <div class="pregunta-header-texto">
                <h4>Pregunta {{ index + 1 }}</h4>
                <p>Edite el enunciado y la respuesta antes de guardar.</p>
              </div>
            </div>

            <div class="bloque-texto">
              <label>Enunciado</label>
              <textarea
                v-model="pregunta.enunciado"
                rows="4"
                placeholder="Escriba o edite el enunciado de la pregunta"
              ></textarea>
            </div>

            <div class="bloque-texto">
              <label>Respuesta</label>
              <textarea
                v-model="pregunta.respuesta"
                rows="5"
                placeholder="Escriba o edite la respuesta de la pregunta"
              ></textarea>
            </div>

            <div class="acciones-item">
              <button
                class="btn-guardar"
                @click="guardarPregunta(pregunta, index)"
                :disabled="guardandoIndices.has(index)"
              >
                {{ guardandoIndices.has(index) ? "Guardando..." : "Guardar pregunta" }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref, computed } from "vue";
import {
  listarAreasFachada,
  listarAreasEspecificasPorAreaFachada,
} from "../client/AreasClient.js";
import { generarPreguntasConOllamaFachada } from "../client/OllamaClient.js";
import { guardarPreguntaApoyoEstudianteFachada } from "../client/PreguntasApoyoEstudianteClient.js";
import "../styles/Global.css";

const areas = ref([]);
const especificas = ref([]);
const preguntas = ref([]);

const areaId = ref("");
const espId = ref("");
const tema = ref("");
const cantidad = ref(5);
const nivel = ref("MEDIA");

const cargando = ref(false);
const mensaje = ref("");
const error = ref("");
const guardandoIndices = ref(new Set());

const normalizarLista = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

const areaSeleccionada = computed(() =>
  areas.value.find((a) => String(a.id || a.areaId || a.are_id) === String(areaId.value))
);

const especificaSeleccionada = computed(() =>
  especificas.value.find((e) => String(e.id || e.espId || e.are_esp_id) === String(espId.value))
);

const cargarAreas = async () => {
  try {
    error.value = "";
    const data = await listarAreasFachada();
    areas.value = normalizarLista(data);
  } catch (e) {
    console.error(e);
    error.value = "No se pudieron cargar las áreas.";
  }
};

const cargarEspecificas = async (aid) => {
  try {
    if (!aid) {
      especificas.value = [];
      return;
    }

    const data = await listarAreasEspecificasPorAreaFachada(aid);
    especificas.value = normalizarLista(data);
  } catch (e) {
    console.error(e);
    especificas.value = [];
    error.value = "No se pudieron cargar las subáreas.";
  }
};

const onAreaChange = async () => {
  espId.value = "";
  await cargarEspecificas(areaId.value);
};

const generar = async () => {
  try {
    error.value = "";
    mensaje.value = "";
    cargando.value = true;
    preguntas.value = [];

    if (!tema.value.trim()) {
      error.value = "Debe ingresar un tema.";
      return;
    }

    const payload = {
      areaId: areaId.value || null,
      espId: espId.value || null,
      areaNombre:
        areaSeleccionada.value?.nombre ||
        areaSeleccionada.value?.are_nombre ||
        areaSeleccionada.value?.name ||
        "",
      espNombre:
        especificaSeleccionada.value?.nombre ||
        especificaSeleccionada.value?.are_esp_nombre ||
        especificaSeleccionada.value?.name ||
        "",
      tema: tema.value,
      cantidad: cantidad.value,
      nivel: nivel.value,
    };

    const data = await generarPreguntasConOllamaFachada(payload);

    const lista = Array.isArray(data?.preguntas) ? data.preguntas : [];
    preguntas.value = lista.map((p) => ({
      enunciado: p?.enunciado || "",
      respuesta: p?.respuesta || "",
    }));

    if (!preguntas.value.length) {
      mensaje.value = "No se generaron preguntas.";
    } else {
      mensaje.value = `Se generaron ${preguntas.value.length} pregunta(s).`;
    }
  } catch (e) {
    console.error(e);
    error.value =
      e?.response?.data?.mensaje ||
      e?.response?.data?.error ||
      "No se pudieron generar las preguntas.";
  } finally {
    cargando.value = false;
  }
};

const guardarPregunta = async (pregunta, index) => {
  try {
    error.value = "";
    mensaje.value = "";

    const nuevoSet = new Set(guardandoIndices.value);
    nuevoSet.add(index);
    guardandoIndices.value = nuevoSet;

    const payload = {
      pregunta: pregunta.enunciado,
      respuesta: pregunta.respuesta,
      tema: tema.value,
      areaId: areaId.value || null,
      espId: espId.value || null,
      nivel: nivel.value,
      tipo: "GENERADA_IA",
    };

    await guardarPreguntaApoyoEstudianteFachada(payload);
    mensaje.value = "Pregunta guardada correctamente.";
  } catch (e) {
    console.error(e);
    error.value =
      e?.response?.data?.mensaje ||
      e?.response?.data?.error ||
      "No se pudo guardar la pregunta.";
  } finally {
    const nuevoSet = new Set(guardandoIndices.value);
    nuevoSet.delete(index);
    guardandoIndices.value = nuevoSet;
  }
};

onMounted(async () => {
  await cargarAreas();
});
</script>

<style scoped>
:global(body) {
  background: linear-gradient(180deg, #eef4fb 0%, #f7faff 100%);
}

.preguntas-gen-page {
  min-height: 100vh;
  padding: 32px 18px 56px;
  box-sizing: border-box;
}

.page-shell {
  max-width: 1120px;
  margin: 0 auto;
}

.titulo-wrap {
  text-align: center;
  margin-bottom: 24px;
}

.titulo-badge {
  display: inline-block;
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(11, 79, 138, 0.1);
  color: #0b4f8a;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  margin-bottom: 12px;
}

.preguntas-gen-titulo {
  margin: 0;
  font-size: clamp(28px, 4vw, 38px);
  font-weight: 800;
  color: #123b63;
  line-height: 1.1;
}

.preguntas-gen-subtitulo {
  max-width: 760px;
  margin: 10px auto 0;
  color: #5d6b7a;
  font-size: 15px;
  line-height: 1.6;
}

.preguntas-gen-card,
.resultado-card {
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid rgba(180, 197, 214, 0.35);
  border-radius: 24px;
  box-shadow: 0 18px 45px rgba(15, 23, 42, 0.08);
  overflow: hidden;
}

.preguntas-gen-card {
  padding: 28px;
  margin-bottom: 28px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(260px, 1fr));
  gap: 18px 20px;
}

.fila {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.fila-full {
  grid-column: 1 / -1;
}

.fila label,
.bloque-texto label {
  font-size: 14px;
  font-weight: 700;
  color: #284766;
}

.fila input,
.fila select,
textarea {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid #d9e3ee;
  border-radius: 16px;
  padding: 13px 15px;
  font-size: 14px;
  color: #16324b;
  background: #f9fbfe;
  outline: none;
  transition: all 0.22s ease;
}

.fila input:focus,
.fila select:focus,
textarea:focus {
  border-color: #3a8dde;
  background: #ffffff;
  box-shadow: 0 0 0 4px rgba(58, 141, 222, 0.14);
}

.fila input::placeholder,
textarea::placeholder {
  color: #8ca0b3;
}

.acciones {
  display: flex;
  justify-content: center;
  margin-top: 24px;
}

.btn-principal,
.btn-guardar {
  border: none;
  border-radius: 14px;
  padding: 13px 24px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.22s ease;
}

.btn-principal {
  min-width: 220px;
  background: linear-gradient(135deg, #0b84d8 0%, #0b4f8a 100%);
  color: #ffffff;
  box-shadow: 0 12px 26px rgba(11, 132, 216, 0.24);
}

.btn-principal:hover:not(:disabled),
.btn-guardar:hover:not(:disabled) {
  transform: translateY(-1px);
}

.btn-guardar {
  background: #0b84d8;
  color: #ffffff;
}

button:disabled {
  opacity: 0.7;
  cursor: not-allowed;
  transform: none !important;
}

.mensaje,
.error {
  margin-top: 18px;
  padding: 14px 16px;
  border-radius: 16px;
  font-size: 14px;
  font-weight: 600;
}

.mensaje {
  background: #edf9ef;
  border: 1px solid #b7e0be;
  color: #207245;
}

.error {
  background: #fff1f1;
  border: 1px solid #f0c3c3;
  color: #b42318;
}

.resultado-card {
  padding: 0;
}

.resultado-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 24px 28px;
  border-bottom: 1px solid #edf2f7;
  background: linear-gradient(180deg, #fbfdff 0%, #f6faff 100%);
}

.resultado-head h3 {
  margin: 0;
  font-size: 24px;
  color: #163b63;
}

.resultado-head p {
  margin: 6px 0 0;
  font-size: 14px;
  color: #708294;
}

.resultado-total {
  flex-shrink: 0;
  padding: 10px 16px;
  border-radius: 999px;
  background: #eaf4ff;
  color: #0b4f8a;
  font-weight: 800;
  font-size: 13px;
}

.preguntas-lista {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.pregunta-item {
  border: 1px solid #e6edf5;
  border-radius: 22px;
  background: linear-gradient(180deg, #ffffff 0%, #fbfdff 100%);
  padding: 22px;
  box-shadow: 0 10px 26px rgba(15, 23, 42, 0.04);
}

.pregunta-header {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 18px;
}

.pregunta-numero {
  width: 46px;
  height: 46px;
  min-width: 46px;
  border-radius: 14px;
  background: linear-gradient(135deg, #0b84d8 0%, #0b4f8a 100%);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: 800;
  box-shadow: 0 10px 22px rgba(11, 132, 216, 0.22);
}

.pregunta-header-texto h4 {
  margin: 0;
  font-size: 18px;
  color: #17395b;
}

.pregunta-header-texto p {
  margin: 4px 0 0;
  color: #6e8194;
  font-size: 13px;
}

.bloque-texto {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
}

textarea {
  resize: vertical;
  min-height: 110px;
  line-height: 1.6;
}

.acciones-item {
  display: flex;
  justify-content: flex-end;
  margin-top: 8px;
}

@media (max-width: 768px) {
  .preguntas-gen-page {
    padding: 22px 14px 42px;
  }

  .preguntas-gen-card,
  .resultado-head,
  .preguntas-lista,
  .pregunta-item {
    padding-left: 16px;
    padding-right: 16px;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .fila-full {
    grid-column: auto;
  }

  .resultado-head {
    flex-direction: column;
    align-items: flex-start;
  }

  .pregunta-header {
    align-items: flex-start;
  }

  .acciones-item {
    justify-content: center;
  }

  .btn-guardar,
  .btn-principal {
    width: 100%;
  }
}
</style>