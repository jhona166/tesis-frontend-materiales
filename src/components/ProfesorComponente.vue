<template>
  <div style="padding:24px;">
    <h1>Panel Profesor</h1>
    <p style="margin: 6px 0 14px;">
      Trazabilidad del sistema: <b>último login</b>, <b>última actividad</b> y estado.
    </p>

    <!-- ✅ Barra superior sin "Activo si actividad en" -->
    <div style="display:flex; gap:10px; align-items:center; margin-bottom:14px;">
      <input
        v-model="q"
        placeholder="Buscar por nombre o correo..."
        style="flex:1; padding:10px; border:1px solid #e5e7eb; border-radius:10px;"
      />

      <button
        @click="cargar"
        :disabled="loading"
        style="padding:10px 14px; border-radius:10px; border:none; background:#2563eb; color:white;"
      >
        {{ loading ? "Cargando..." : "Actualizar" }}
      </button>
    </div>

    <small style="display:block; margin-bottom:12px; color:#64748b;">
      Se actualiza automáticamente cada 5 minutos.
    </small>

    <div v-if="errorMsg" style="color:#b91c1c; margin-bottom:10px;">
      {{ errorMsg }}
    </div>

    <div v-if="loading && rows.length === 0">Cargando...</div>

    <table v-else style="width:100%; border-collapse: collapse;">
      <thead>
        <tr style="text-align:left;">
          <th style="border-bottom:1px solid #e5e7eb; padding:10px;">Estudiante</th>
          <th style="border-bottom:1px solid #e5e7eb; padding:10px;">Correo</th>
          <th style="border-bottom:1px solid #e5e7eb; padding:10px;">Último login</th>
          <th style="border-bottom:1px solid #e5e7eb; padding:10px;">Última actividad</th>
          <th style="border-bottom:1px solid #e5e7eb; padding:10px;">Estado</th>
          <th style="border-bottom:1px solid #e5e7eb; padding:10px;">Acciones</th>
        </tr>
      </thead>

      <tbody>
        <tr v-for="r in filtrados" :key="r.usuId" style="border-bottom:1px solid #f1f5f9;">
          <td style="padding:10px;">{{ r.nombre }} {{ r.apellido }}</td>
          <td style="padding:10px;">{{ r.correo }}</td>
          <td style="padding:10px;">{{ fmt(r.lastLoginAt) }}</td>
          <td style="padding:10px;">{{ fmt(r.lastSeenAt) }}</td>

          <td style="padding:10px;">
            <span :style="badgeStyle(r.estado)">
              {{ etiquetaEstado(r.estado) }}
            </span>
          </td>

          <td style="padding:10px;">
            <button
              @click="verHistorial(r.usuId)"
              style="padding:8px 12px; border-radius:10px; border:1px solid #e5e7eb; background:white; cursor:pointer;"
            >
              Ver historial
            </button>
          </td>
        </tr>
      </tbody>
    </table>

    <div v-if="!loading && filtrados.length === 0" style="margin-top:12px;">
      No hay datos para mostrar.
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount, ref } from "vue";
import { useRouter } from "vue-router";
import { resumenEstudiantesTraceFachada } from "../client/TraceClient.js";

const router = useRouter();

const rows = ref([]);
const loading = ref(false);
const errorMsg = ref("");
const q = ref("");

let timer = null;

// ✅ fijo: 5 minutos
const ONLINE_MINUTES = 5;

const cargar = async () => {
const data = await resumenEstudiantesTraceFachada(ONLINE_MINUTES);
rows.value = Array.isArray(data) ? data : [];
};

const filtrados = computed(() => {
  const s = (q.value || "").toLowerCase().trim();
  if (!s) return rows.value;

  return rows.value.filter((r) => {
    const full = `${r.nombre || ""} ${r.apellido || ""} ${r.correo || ""}`.toLowerCase();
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

const badgeStyle = (e) => {
  const base = {
    padding: "6px 10px",
    borderRadius: "999px",
    fontWeight: "800",
    fontSize: "12px",
    border: "1px solid #e5e7eb",
    display: "inline-block",
  };
  if (e === "EN_LINEA") return { ...base, background: "rgba(16,185,129,.12)", color: "#065f46" };
  if (e === "INACTIVO") return { ...base, background: "rgba(59,130,246,.12)", color: "#1e3a8a" };
  return { ...base, background: "rgba(148,163,184,.14)", color: "#334155" };
};

const verHistorial = (usuId) => {
  router.push(`/profesor/estudiante/${Number(usuId)}/historial`);
};

onMounted(async () => {
  await cargar();

  // ✅ auto refresh cada 5 min
  timer = setInterval(() => {
    // evita spamear si ya está cargando
    if (!loading.value) cargar();
  }, 300000);
});

onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
});
</script>