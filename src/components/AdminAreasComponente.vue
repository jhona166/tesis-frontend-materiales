<template>
  <div class="admin-areas-page">
    <div class="admin-areas-container">
      <header class="admin-areas-header ">
        <h3 class="admin-areas-title titulo-principal"  >ÁREAS DE ESTUDIO</h3>
        <p>Gestiona áreas de estudio y áreas específicas.</p>
      </header>

     
      <section class="admin-section">
        <div class="section-title-row">
          <div>
            <h2 class="section-title">Áreas de estudio</h2>
            <p class="section-subtitle">Administra las áreas generales de estudio.</p>
          </div>
          <span class="section-badge">{{ areasFiltradas.length }} áreas</span>
        </div>

        <div class="top-tools-merged">
          <div class="merged-col merged-col-add">
            <h3 class="tool-title">Agregar materia</h3>
            <div class="tool-inline">
              <input
                v-model="nuevaArea"
                type="text"
                placeholder="Ej: Matemática"
                class="input-base"
                @keyup.enter="agregarArea"
              />
              <button
                class="btn-base btn-primary"
                @click="agregarArea"
                :disabled="loadingAreas"
                type="button"
              >
                {{ loadingAreas ? "Guardando..." : "Agregar" }}
              </button>
            </div>
          </div>

          <div class="merged-divider"></div>

          <div class="merged-col merged-col-search">
            <h3 class="tool-title">Buscar materia</h3>
            <input
              v-model="busquedaArea"
              type="text"
              placeholder="Buscar materia por nombre"
              class="input-base"
            />
          </div>
        </div>

        <div v-if="areasFiltradas.length" class="cards-grid">
          <article
            v-for="area in areasFiltradas"
            :key="area.id"
            class="resource-card"
            :class="{ active: Number(areaSeleccionada) === Number(area.id) }"
          >
            <h3 class="resource-title resource-title-center">{{ area.nombre }}</h3>

            <p class="resource-note">
              N.º de áreas específicas: <strong>{{ contarEspecificas(area.id) }}</strong>
            </p>

            <div class="card-actions card-actions-footer-left">
              <button
                class="btn-mini btn-select"
                @click="seleccionarArea(area.id)"
                type="button"
              >
                {{ Number(areaSeleccionada) === Number(area.id) ? "Seleccionada" : "Ver específicas" }}
              </button>

              <button
                class="btn-mini btn-edit"
                @click="editarArea(area)"
                :disabled="loadingAreas"
                type="button"
                title="Modificar nombre"
              >
                Modificar
              </button>

              <button
                class="btn-mini btn-delete"
                @click="eliminarArea(area.id)"
                :disabled="loadingAreas"
                type="button"
              >
                Eliminar
              </button>
            </div>
          </article>
        </div>

        <div v-else class="empty-state">
          No se encontraron materias con ese nombre.
        </div>
      </section>

      <section ref="bloqueEspecificas" class="admin-section admin-section-bottom">
        <div class="section-title-row">
          <div>
            <h2 class="section-title">Áreas específicas</h2>
            <p class="section-subtitle">
              <span v-if="areaActualNombre">
                Mostrando las áreas específicas de <strong>{{ areaActualNombre }}</strong>.
              </span>
              <span v-else>
                Selecciona primero un área de estudio.
              </span>
            </p>
          </div>
          <span class="section-badge">{{ subareas.length }} específicas</span>
        </div>

        <div class="top-form-card">
          <div class="custom-select" ref="selectRef">
            <button
              type="button"
              class="input-base custom-select-trigger"
              @click="toggleDropdown"
            >
              <span>{{ areaActualNombre || "Selecciona un área" }}</span>
              <span class="custom-select-arrow" :class="{ open: dropdownAbierto }">⌄</span>
            </button>

            <div v-if="dropdownAbierto" class="custom-select-menu">
              <button
                type="button"
                class="custom-select-option"
                @click="seleccionarAreaDesdeDropdown('')"
              >
                Selecciona un área
              </button>

              <button
                v-for="area in areas"
                :key="area.id"
                type="button"
                class="custom-select-option"
                :class="{ selected: Number(areaSeleccionada) === Number(area.id) }"
                @click="seleccionarAreaDesdeDropdown(area.id)"
              >
                {{ area.nombre }}
              </button>
            </div>
          </div>

          <input
            v-model="nuevaSubarea"
            type="text"
            placeholder="Ej: Álgebra"
            class="input-base"
            :disabled="!areaSeleccionada"
            @keyup.enter="agregarSubarea"
          />

          <button
            class="btn-base btn-success"
            @click="agregarSubarea"
            :disabled="!areaSeleccionada || loadingSubareas"
            type="button"
          >
            {{ loadingSubareas ? "Guardando..." : "Agregar" }}
          </button>
        </div>

        <div v-if="!areaSeleccionada" class="empty-state">
          Selecciona un área de estudio para visualizar y registrar áreas específicas.
        </div>

        <div v-else-if="subareas.length" class="cards-grid">
          <article
            v-for="sub in subareas"
            :key="sub.id"
            class="resource-card specific-card"
          >
            <h3 class="resource-title resource-title-center">{{ sub.nombre }}</h3>

            <div class="card-actions card-actions-footer-left">
              <button
                class="btn-mini btn-edit"
                @click="editarSubarea(sub)"
                :disabled="loadingSubareas"
                type="button"
                title="Modificar nombre"
              >
                Modificar
              </button>

              <button
                class="btn-mini btn-delete"
                @click="eliminarSubarea(sub.id)"
                :disabled="loadingSubareas"
                type="button"
              >
                Eliminar
              </button>
            </div>
          </article>
        </div>

        <div v-else class="empty-state">
          No existen áreas específicas registradas para esta área.
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount, ref, nextTick } from "vue";
import {
  listarAreasFachada,
  listarAreasEspecificasPorAreaFachada,
  crearAreaFachada,
  crearAreaEspecificaFachada,
  eliminarAreaFachada,
  eliminarAreaEspecificaFachada,
  actualizarAreaFachada,
  actualizarAreaEspecificaFachada,
} from "../client/AreasClient.js";

const nuevaArea = ref("");
const nuevaSubarea = ref("");
const busquedaArea = ref("");
const areaSeleccionada = ref("");
const areas = ref([]);
const subareas = ref([]);
const todasLasEspecificas = ref([]);
const loadingAreas = ref(false);
const loadingSubareas = ref(false);
const bloqueEspecificas = ref(null);

const dropdownAbierto = ref(false);
const selectRef = ref(null);

const errorMsg = ref("");

const obtenerMensajeError = (error, fallback = "Ocurrió un error inesperado.") => {
  const status = error?.response?.status;
  const data = error?.response?.data;

  if (typeof data === "string" && data.trim()) {
    return status ? `HTTP ${status}: ${data}` : data;
  }

  if (data?.message) {
    return status ? `HTTP ${status}: ${data.message}` : data.message;
  }

  if (data?.error) {
    return status ? `HTTP ${status}: ${data.error}` : data.error;
  }

  return error?.message || fallback;
};

const areaActualNombre = computed(() => {
  const encontrada = areas.value.find(
    (a) => Number(a.id) === Number(areaSeleccionada.value)
  );
  return encontrada?.nombre || "";
});

const areasFiltradas = computed(() => {
  const texto = String(busquedaArea.value || "").trim().toLowerCase();
  if (!texto) return areas.value;

  return areas.value.filter((area) =>
    String(area.nombre || "").toLowerCase().includes(texto)
  );
});

const normalizarAreas = (data) => {
  return (Array.isArray(data) ? data : []).map((item) => ({
    id: item?.id ?? item?.areaId ?? item?.area_id,
    nombre: item?.nombre ?? item?.areaNombre ?? item?.area_nombre ?? "",
  }));
};

const normalizarSubareas = (data, areaIdActual = null) => {
  return (Array.isArray(data) ? data : []).map((item) => ({
    id: item?.id ?? item?.espId ?? item?.esp_id,
    nombre: item?.nombre ?? item?.espNombre ?? item?.esp_nombre ?? "",
    areaId: item?.areaId ?? item?.area_id ?? areaIdActual,
  }));
};

const contarEspecificas = (areaId) => {
  return todasLasEspecificas.value.filter(
    (item) => Number(item.areaId) === Number(areaId)
  ).length;
};

const cargarTodasLasEspecificas = async () => {
  const acumulado = [];

  for (const area of areas.value) {
    try {
      const data = await listarAreasEspecificasPorAreaFachada(area.id);
      const lista = normalizarSubareas(data, area.id);
      acumulado.push(...lista);
    } catch {
      //
    }
  }

  todasLasEspecificas.value = acumulado;
};

const refrescarVista = async () => {
  await cargarAreas();
  await cargarTodasLasEspecificas();

  if (areaSeleccionada.value) {
    const existe = areas.value.some(
      (a) => Number(a.id) === Number(areaSeleccionada.value)
    );

    if (existe) {
      await cargarEspecificas();
    } else {
      areaSeleccionada.value = "";
      subareas.value = [];
    }
  }
};

const cargarAreas = async () => {
  loadingAreas.value = true;
  try {
    const data = await listarAreasFachada();
    areas.value = normalizarAreas(data);
  } catch (error) {
    areas.value = [];
    errorMsg.value = obtenerMensajeError(error, "No se pudieron cargar las áreas.");
  } finally {
    loadingAreas.value = false;
  }
};

const cargarEspecificas = async () => {
  if (!areaSeleccionada.value) {
    subareas.value = [];
    return;
  }

  loadingSubareas.value = true;
  try {
    const data = await listarAreasEspecificasPorAreaFachada(areaSeleccionada.value);
    subareas.value = normalizarSubareas(data, areaSeleccionada.value);
  } catch (error) {
    subareas.value = [];
    errorMsg.value = obtenerMensajeError(error, "No se pudieron cargar las áreas específicas.");
  } finally {
    loadingSubareas.value = false;
  }
};

const irABloqueEspecificas = async () => {
  await nextTick();
  bloqueEspecificas.value?.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
};

const seleccionarArea = async (id) => {
  errorMsg.value = "";
  areaSeleccionada.value = id;
  await cargarEspecificas();
  await irABloqueEspecificas();
};

const toggleDropdown = () => {
  dropdownAbierto.value = !dropdownAbierto.value;
};

const seleccionarAreaDesdeDropdown = async (id) => {
  errorMsg.value = "";
  dropdownAbierto.value = false;
  areaSeleccionada.value = id || "";
  await cargarEspecificas();
};

const handleClickOutside = (event) => {
  if (selectRef.value && !selectRef.value.contains(event.target)) {
    dropdownAbierto.value = false;
  }
};

const agregarArea = async () => {
  errorMsg.value = "";

  const nombre = String(nuevaArea.value || "").trim();
  if (!nombre) return;

  loadingAreas.value = true;
  try {
    await crearAreaFachada({ nombre });
    nuevaArea.value = "";
  } catch (error) {
    errorMsg.value = obtenerMensajeError(error, "No se pudo crear el área.");
  } finally {
    await refrescarVista();
    loadingAreas.value = false;
  }
};

const editarArea = async (area) => {
  errorMsg.value = "";

  const actual = String(area?.nombre || "").trim();
  const nuevo = window.prompt("Modificar nombre del área de estudio:", actual);

  if (nuevo === null) return;

  const nombre = String(nuevo || "").trim();
  if (!nombre || nombre === actual) return;

  loadingAreas.value = true;
  try {
    await actualizarAreaFachada(Number(area.id), { nombre });
    await refrescarVista();
  } catch (error) {
    errorMsg.value = obtenerMensajeError(error, "No se pudo modificar el área.");
  } finally {
    loadingAreas.value = false;
  }
};

const eliminarArea = async (areaId) => {
  errorMsg.value = "";
  loadingAreas.value = true;

  try {
    await eliminarAreaFachada(Number(areaId));

    if (Number(areaSeleccionada.value) === Number(areaId)) {
      areaSeleccionada.value = "";
      subareas.value = [];
    }

    areas.value = areas.value.filter((item) => Number(item.id) !== Number(areaId));
    todasLasEspecificas.value = todasLasEspecificas.value.filter(
      (item) => Number(item.areaId) !== Number(areaId)
    );
  } catch (error) {
    errorMsg.value = obtenerMensajeError(error, "No se pudo eliminar el área.");
    console.error("Error al eliminar área:", error);
  } finally {
    await refrescarVista();
    loadingAreas.value = false;
  }
};

const agregarSubarea = async () => {
  errorMsg.value = "";

  const nombre = String(nuevaSubarea.value || "").trim();
  if (!areaSeleccionada.value || !nombre) return;

  loadingSubareas.value = true;
  try {
    await crearAreaEspecificaFachada(Number(areaSeleccionada.value), nombre);
    nuevaSubarea.value = "";
  } catch (error) {
    errorMsg.value = obtenerMensajeError(error, "No se pudo crear el área específica.");
  } finally {
    await refrescarVista();
    loadingSubareas.value = false;
  }
};

const editarSubarea = async (subarea) => {
  errorMsg.value = "";

  const actual = String(subarea?.nombre || "").trim();
  const nuevo = window.prompt("Modificar nombre del área específica:", actual);

  if (nuevo === null) return;

  const nombre = String(nuevo || "").trim();
  if (!nombre || nombre === actual) return;

  loadingSubareas.value = true;
  try {
    await actualizarAreaEspecificaFachada(Number(subarea.id), { nombre });
    await refrescarVista();
  } catch (error) {
    errorMsg.value = obtenerMensajeError(error, "No se pudo modificar el área específica.");
  } finally {
    loadingSubareas.value = false;
  }
};

const eliminarSubarea = async (espId) => {
  errorMsg.value = "";
  loadingSubareas.value = true;

  try {
    await eliminarAreaEspecificaFachada(Number(espId));

    subareas.value = subareas.value.filter(
      (item) => Number(item.id) !== Number(espId)
    );

    todasLasEspecificas.value = todasLasEspecificas.value.filter(
      (item) => Number(item.id) !== Number(espId)
    );
  } catch (error) {
    errorMsg.value = obtenerMensajeError(error, "No se pudo eliminar el área específica.");
    console.error("Error al eliminar área específica:", error);
  } finally {
    await refrescarVista();
    loadingSubareas.value = false;
  }
};

onMounted(async () => {
  document.addEventListener("click", handleClickOutside);
  await cargarAreas();
  await cargarTodasLasEspecificas();
});

onBeforeUnmount(() => {
  document.removeEventListener("click", handleClickOutside);
});
</script>

<style scoped>
.admin-areas-title {
  font-family: "Playfair Display SC", serif;
  font-size: clamp(2rem, 2.8vw, 2.8rem);
  font-weight: 500;
  color: var(--color-primary-dark, #084771);
  margin: 0 0 16px;
  text-align: center;
  letter-spacing: 0.45px;
}

.admin-areas-page {
  min-height: 100vh;
  background:
    radial-gradient(circle at top left, rgba(84, 174, 226, 0.14), transparent 24%),
    radial-gradient(circle at top right, rgba(0, 118, 189, 0.08), transparent 18%),
    linear-gradient(180deg, #eef3f8 0%, #e9f1f8 100%);
  padding: 26px 18px 40px;
}

.admin-areas-container {
  max-width: 1200px;
  margin: 0 auto;
}

.admin-areas-header {
  text-align: center;
  margin-bottom: 24px;
}

.admin-areas-header p {
  margin: 0;
  color: #64748b;
  font-size: 1rem;
}

.alert-banner {
  margin-bottom: 16px;
  padding: 14px 16px;
  border-radius: 16px;
  font-size: 0.94rem;
  font-weight: 600;
  text-align: center;
}

.alert-error {
  background: #f8fafc;
  border: 1px solid #cbd5e1;
  color: #475569;
}

.admin-section {
  margin-bottom: 28px;
}

.admin-section-bottom {
  margin-top: 8px;
  scroll-margin-top: 24px;
}

.section-title-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 14px;
}

.section-title {
  margin: 0 0 6px;
  color: #0f172a;
  font-size: 1.28rem;
}

.section-subtitle {
  margin: 0;
  color: #64748b;
  font-size: 0.95rem;
}

.section-badge {
  background: rgba(0, 118, 189, 0.08);
  color: #084771;
  border: 1px solid rgba(0, 118, 189, 0.16);
  border-radius: 999px;
  padding: 8px 12px;
  font-size: 0.84rem;
  font-weight: 700;
  white-space: nowrap;
}

.top-tools-merged,
.top-form-card {
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 22px;
  padding: 16px;
  box-shadow:
    0 14px 30px rgba(15, 23, 42, 0.08),
    0 1px 0 rgba(255, 255, 255, 0.72) inset;
}

.top-tools-merged {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  gap: 18px;
  align-items: stretch;
  margin-bottom: 18px;
}

.merged-col {
  min-width: 0;
}

.merged-divider {
  width: 1px;
  background: rgba(148, 163, 184, 0.22);
  border-radius: 999px;
}

.tool-title {
  margin: 0 0 12px;
  color: #0f172a;
  font-size: 1rem;
  font-weight: 700;
}

.tool-inline {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 12px;
}

.top-form-card {
  display: grid;
  grid-template-columns: 1fr 1fr auto;
  gap: 12px;
  margin-bottom: 18px;
  position: relative;
  overflow: visible;
  z-index: 1;
}

.custom-select {
  position: relative;
  z-index: 20;
}

.custom-select-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  text-align: left;
}

.custom-select-arrow {
  font-size: 1rem;
  transition: transform 0.18s ease;
  margin-left: 10px;
  flex-shrink: 0;
}

.custom-select-arrow.open {
  transform: rotate(180deg);
}

.custom-select-menu {
  position: absolute;
  top: calc(100% + 22px);
  left: 0;
  width: 100%;
  max-height: 300px;
  overflow-y: auto;
  overflow-x: hidden;
  background: #ffffff;
  border: 1px solid rgba(148, 163, 184, 0.24);
  border-radius: 16px;
  box-shadow: 0 18px 34px rgba(15, 23, 42, 0.12);
  padding: 6px;
  box-sizing: border-box;
  z-index: 50;
}

.custom-select-option {
  width: 100%;
  border: none;
  background: transparent;
  text-align: left;
  padding: 12px 14px;
  border-radius: 12px;
  font-size: 0.95rem;
  color: #0f172a;
  cursor: pointer;
}

.custom-select-option:hover {
  background: rgba(0, 118, 189, 0.08);
}

.custom-select-option.selected {
  background: rgba(0, 118, 189, 0.12);
  color: #084771;
  font-weight: 700;
}

.cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
  gap: 16px;
}

.resource-card {
  background: rgba(255, 255, 255, 0.96);
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 22px;
  padding: 18px;
  box-shadow:
    0 14px 30px rgba(15, 23, 42, 0.08),
    0 1px 0 rgba(255, 255, 255, 0.72) inset;
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease,
    border-color 0.18s ease;
  display: flex;
  flex-direction: column;
  min-height: 200px;
}

.resource-card:hover {
  transform: translateY(-2px);
  box-shadow:
    0 18px 34px rgba(15, 23, 42, 0.1),
    0 1px 0 rgba(255, 255, 255, 0.72) inset;
  border-color: rgba(0, 118, 189, 0.22);
}

.resource-card.active {
  border-color: rgba(0, 118, 189, 0.34);
  box-shadow:
    0 18px 34px rgba(0, 118, 189, 0.12),
    0 1px 0 rgba(255, 255, 255, 0.72) inset;
}

.specific-card {
  border-left: 4px solid rgba(87, 185, 123, 0.72);
}

.resource-title {
  margin: 0 0 10px;
  color: #0f172a;
  font-size: 1.06rem;
  line-height: 1.45;
  font-weight: 600;
}

.resource-title-center {
  text-align: center;
  margin-top: 8px;
  margin-bottom: 12px;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.resource-note {
  margin: 0 0 16px;
  text-align: center;
  color: #64748b;
  font-size: 0.93rem;
  line-height: 1.4;
}

.card-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.card-actions-footer-left {
  margin-top: auto;
  justify-content: flex-start;
  align-items: flex-end;
}

.empty-state {
  background: rgba(255, 255, 255, 0.88);
  border: 1px dashed rgba(148, 163, 184, 0.28);
  border-radius: 18px;
  padding: 18px;
  color: #64748b;
  text-align: center;
}

.btn-base,
.btn-mini {
  border-radius: 14px;
  border: 1px solid transparent;
  cursor: pointer;
  font-weight: 700;
  transition: transform 0.14s ease, box-shadow 0.18s ease, opacity 0.18s ease;
}

.btn-base {
  padding: 0.82rem 1rem;
  font-size: 0.9rem;
}

.btn-mini {
  padding: 0.58rem 0.86rem;
  font-size: 0.8rem;
}

.btn-base:disabled,
.btn-mini:disabled {
  opacity: 0.72;
  cursor: not-allowed;
}

.btn-primary {
  background: linear-gradient(180deg, #0b84ce 0%, #0076bd 100%);
  color: #ffffff;
  box-shadow: 0 10px 22px rgba(0, 118, 189, 0.18);
}

.btn-success {
  background: linear-gradient(180deg, #67c88e 0%, #58b77b 100%);
  color: #ffffff;
  box-shadow: 0 10px 22px rgba(88, 183, 123, 0.18);
}

.btn-select {
  background: #ffffff;
  color: #084771;
  border-color: rgba(0, 118, 189, 0.18);
}

.btn-edit {
  min-width: 38px;
  background: #ffffff;
  color: #084771;
  border-color: rgba(0, 118, 189, 0.22);
  box-shadow: none;
  font-size: 0.95rem;
}

.btn-edit:hover {
  background: rgba(0, 118, 189, 0.08);
  border-color: rgba(0, 118, 189, 0.34);
}

.btn-delete {
  background: #f8fafc;
  color: #64748b;
  border-color: #cbd5e1;
  box-shadow: none;
}

.btn-delete:hover {
  background: #f1f5f9;
  color: #475569;
  border-color: #bfc9d7;
}

.input-base {
  width: 100%;
  padding: 13px 14px;
  border: 1px solid rgba(148, 163, 184, 0.24);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.98);
  color: #0f172a;
  outline: none;
  font-size: 0.96rem;
  box-sizing: border-box;
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.04);
}

.input-base:focus {
  border-color: rgba(0, 118, 189, 0.36);
  box-shadow: 0 0 0 4px rgba(0, 118, 189, 0.08);
}

@media (max-width: 900px) {
  .top-tools-merged,
  .tool-inline,
  .top-form-card {
    grid-template-columns: 1fr;
  }

  .merged-divider {
    display: none;
  }
}

@media (max-width: 640px) {
  .admin-areas-page {
    padding: 18px 14px 28px;
  }

  .section-title-row {
    flex-direction: column;
    align-items: stretch;
  }

  .section-badge,
  .btn-base,
  .btn-mini {
    width: 100%;
  }

  .card-actions-footer-left {
    flex-direction: column;
    align-items: stretch;
  }

  .resource-card {
    min-height: auto;
  }
}
</style>