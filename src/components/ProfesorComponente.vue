<template>
  <div class="profesor-page">
    <main class="page-wrap">
      <div class="profesor-container">
        <h3 class="titulo-principal profesor-titulo">Panel del Profesor</h3>

        <p class="profesor-subtitulo">
          Actividad de los estudiantes en la plataforma:
        </p>

        <div class="profesor-toolbar">
          <input
            v-model="q"
            class="profesor-input"
            placeholder="Buscar por nombre o correo"
          />

          <button
            @click="cargar"
            :disabled="loading"
            class="profesor-btn-actualizar"
          >
            {{ loading ? "Cargando..." : "Actualizar" }}
          </button>
        </div>

        <div v-if="errorMsg" class="profesor-error">
          {{ errorMsg }}
        </div>

        <div v-if="loading && rows.length === 0" class="profesor-loading">
          Cargando...
        </div>

        <div v-else class="profesor-table-wrap">
          <table class="profesor-table">
            <thead>
              <tr>
                <th>Estudiante</th>
                <th>Correo</th>
                <th>Último login</th>
                <th>Última actividad</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="r in filtrados" :key="r.usuId">
                <td>{{ r.nombre }} {{ r.apellido }}</td>
                <td>{{ r.correo }}</td>
                <td>{{ fmt(r.lastLoginAt) }}</td>
                <td>{{ fmt(r.lastSeenAt) }}</td>
                <td>
                  <span class="estado-badge" :class="badgeClass(r.estado)">
                    {{ etiquetaEstado(r.estado) }}
                  </span>
                </td>
                <td class="profesor-acciones">
                  <button
                    @click="verHistorial(r.usuId)"
                    class="profesor-btn-historial"
                  >
                    Ver historial
                  </button>

                  <button
                    @click="darDeBaja(r)"
                    class="profesor-btn-baja"
                  >
                    Dar de baja
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="!loading && filtrados.length === 0" class="profesor-empty">
          No hay datos para mostrar.
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount, ref } from "vue";
import { useRouter } from "vue-router";
import { resumenEstudiantesTraceFachada } from "../client/TraceClient.js";
import { http } from "../client/http.js";
import "../styles/Global.css";
import "../styles/Profesor.css";

const router = useRouter();

const rows = ref([]);
const loading = ref(false);
const errorMsg = ref("");
const q = ref("");

let timer = null;

const ONLINE_MINUTES = 5;

const cargar = async () => {
  loading.value = true;
  errorMsg.value = "";

  try {
    const data = await resumenEstudiantesTraceFachada(ONLINE_MINUTES);
    rows.value = Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Error cargando resumen de estudiantes:", error);
    errorMsg.value =
      error?.response?.data?.mensaje ||
      error?.response?.data?.message ||
      error?.response?.data ||
      "No se pudo cargar la información.";
    rows.value = [];
  } finally {
    loading.value = false;
  }
};

const filtrados = computed(() => {
  const s = (q.value || "").toLowerCase().trim();
  if (!s) return rows.value;

  return rows.value.filter((r) => {
    const full =
      `${r.nombre || ""} ${r.apellido || ""} ${r.correo || ""}`.toLowerCase();
    return full.includes(s);
  });
});

const fmt = (v) => {
  if (!v) return "-";
  try {
    const d = new Date(v);
    return d.toLocaleString("es-EC", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "-";
  }
};

const etiquetaEstado = (e) => {
  if (e === "EN_LINEA") return "Activo";
  if (e === "INACTIVO") return "Inactivo";
  return "Sin actividad";
};

const badgeClass = (e) => {
  if (e === "EN_LINEA") return "estado-activo";
  if (e === "INACTIVO") return "estado-inactivo";
  return "estado-sin-actividad";
};

const verHistorial = (usuId) => {
  router.push(`/profesor/estudiante/${Number(usuId)}/historial`);
};

const darDeBaja = async (row) => {
  const nombreCompleto =
    `${row?.nombre || ""} ${row?.apellido || ""}`.trim() || "este estudiante";

  const ok = window.confirm(
    `¿Estás seguro de dar de baja a ${nombreCompleto}? Esta acción eliminará el estudiante de la base de datos.`
  );

  if (!ok) return;

  try {
    const usuId = Number(row?.usuId);

    if (!usuId) {
      alert("No se encontró el identificador del estudiante.");
      return;
    }

    await http.delete(`/usuarios/${usuId}`);

    rows.value = rows.value.filter((item) => Number(item.usuId) !== usuId);

    alert("Estudiante dado de baja correctamente.");
  } catch (error) {
    console.error("Error al dar de baja:", error);
    alert(
      error?.response?.data?.mensaje ||
        error?.response?.data?.message ||
        "No se pudo dar de baja al estudiante."
    );
  }
};

onMounted(async () => {
  await cargar();

  timer = setInterval(() => {
    if (!loading.value) cargar();
  }, 300000);
});

onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
});
</script>