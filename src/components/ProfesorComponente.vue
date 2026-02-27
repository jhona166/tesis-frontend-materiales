<template>
  <div style="padding:24px;">
    <h1>Panel Profesor</h1>
    <p style="margin-bottom:12px;">Selecciona un estudiante para ver su historial.</p>

    <div v-if="errorMsg" style="color:#b91c1c; margin-bottom:10px;">{{ errorMsg }}</div>

    <div style="display:flex; gap:10px; margin-bottom:12px;">
      <input
        v-model="q"
        placeholder="Buscar por nombre o correo..."
        style="flex:1; padding:10px; border:1px solid #e5e7eb; border-radius:10px;"
      />
      <button @click="cargar" :disabled="loading" style="padding:10px 14px; border-radius:10px; border:none; background:#2563eb; color:white;">
        {{ loading ? "Cargando..." : "Recargar" }}
      </button>
    </div>

    <div v-if="loading && estudiantes.length === 0">Cargando estudiantes...</div>

    <table v-else style="width:100%; border-collapse: collapse;">
      <thead>
        <tr style="text-align:left;">
          <th style="border-bottom:1px solid #e5e7eb; padding:10px;">ID</th>
          <th style="border-bottom:1px solid #e5e7eb; padding:10px;">Nombre</th>
          <th style="border-bottom:1px solid #e5e7eb; padding:10px;">Correo</th>
          <th style="border-bottom:1px solid #e5e7eb; padding:10px;">Semestre</th>
          <th style="border-bottom:1px solid #e5e7eb; padding:10px;"></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="e in filtrados" :key="e.id" style="border-bottom:1px solid #f1f5f9;">
          <td style="padding:10px;">{{ e.id }}</td>
          <td style="padding:10px;">{{ e.nombre }} {{ e.apellido }}</td>
          <td style="padding:10px;">{{ e.correo }}</td>
          <td style="padding:10px;">{{ e.semestre || "-" }}</td>
          <td style="padding:10px;">
            <button
              @click="verHistorial(e.id)"
              style="padding:8px 12px; border-radius:10px; border:1px solid #e5e7eb; background:white; cursor:pointer;"
            >
              Ver historial
            </button>
          </td>
        </tr>
      </tbody>
    </table>

    <div v-if="!loading && filtrados.length === 0" style="margin-top:12px;">
      No hay estudiantes para mostrar.
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { buscarPorRolFachada } from "../client/UserClient.js";

const router = useRouter();
const estudiantes = ref([]);
const loading = ref(false);
const errorMsg = ref("");
const q = ref("");

const cargar = async () => {
  loading.value = true;
  errorMsg.value = "";
  try {
    // rol en BD recomendado: ESTUDIANTE
    const data = await buscarPorRolFachada("ESTUDIANTE");
    estudiantes.value = Array.isArray(data) ? data : [];
  } catch (e) {
    console.error(e);
    errorMsg.value = "No se pudieron cargar estudiantes (revisa permisos o backend).";
  } finally {
    loading.value = false;
  }
};

const filtrados = computed(() => {
  const s = (q.value || "").toLowerCase().trim();
  if (!s) return estudiantes.value;

  return estudiantes.value.filter((e) => {
    const full = `${e.nombre || ""} ${e.apellido || ""} ${e.correo || ""}`.toLowerCase();
    return full.includes(s);
  });
});

const verHistorial = (id) => {
  router.push(`/profesor/estudiante/${id}/historial`);
};

onMounted(cargar);
</script>