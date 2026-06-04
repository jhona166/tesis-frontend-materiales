<template>
  <button
    v-if="mostrar && !menuAbierto"
    class="menu-btn"
    @click="toggleMenu"
    aria-label="Abrir menú"
  >
    ☰
  </button>

  <div
    v-if="mostrar && menuAbierto"
    class="overlay"
    @click="cerrarMenu"
  ></div>

  <aside
    v-if="mostrar"
    :class="['sidebar', { open: menuAbierto }]"
    aria-label="Menú lateral"
  >
    <div class="sidebar-header">
      <div class="brand-box">
        <img class="brand-icon-img" src="../image/selloFiq.png" alt="FIQ" />

        <div class="brand-text">
          <span class="brand-title">UCE</span>
          <span class="brand-subtitle">Materiales</span>
        </div>
      </div>

      <button class="close-btn" @click="cerrarMenu">
        ×
      </button>
    </div>

    <div class="sidebar-body">
      <p class="sidebar-section-title">
        {{ esAdmin ? "Administrador" : (esProfesor ? "Docente" : "Portal Estudiante") }}
      </p>

      <nav class="menu-content">
        <router-link
          v-for="(l, idx) in links"
          :key="idx"
          :to="l.to"
          @click="cerrarMenu"
        >
          <span class="menu-icon">{{ iconoMenu(l.label) }}</span>
          <span>{{ l.label }}</span>
        </router-link>
      </nav>
    </div>

    <div class="logout-zone">
      <button class="logout-btn" @click="cerrarSesion">
        <span class="logout-icon">↪</span>
        <span>Cerrar sesión</span>
      </button>
    </div>
  </aside>
</template>

<script setup>
import "../styles/Sidebar.css";
import { computed, ref, watch, onMounted, onBeforeUnmount } from "vue";
import { useRoute, useRouter } from "vue-router";
import { getRolSesion, cerrarSesionFachada, sesionActiva } from "../client/UserClient.js";

const router = useRouter();
const route = useRoute();

const menuAbierto = ref(false);
const rolRef = ref("");

const BP = 900;
const esPC = ref(window.innerWidth >= BP);

const norm = (v) => (v ?? "").toString().trim().toUpperCase();

const mapearRol = (rol) => {
  const r = norm(rol);

  if (r === "ROLE_ADMIN" || r.includes("ADMIN")) return "ADMIN";
  if (r === "ROLE_PROFESOR" || r === "ROLE_TEACHER" || r === "DOCENTE" || r.includes("PROF")) return "PROFESOR";
  if (r === "ROLE_USER" || r === "USUARIO" || r.includes("ESTUD") || r.includes("STUDENT")) return "ESTUDIANTE";

  if (r === "ESTUDIANTE" || r === "PROFESOR" || r === "ADMIN") return r;
  return "";
};

const syncRol = () => {
  rolRef.value = mapearRol(getRolSesion());
};

const esProfesor = computed(() => rolRef.value === "PROFESOR");
const esAdmin = computed(() => rolRef.value === "ADMIN");
const mostrar = computed(() => !!route.meta?.requiresAuth && sesionActiva());

const links = computed(() => {
  if (esProfesor.value) {
    return [
      { label: "Administración Preguntas", to: "/profesor/preguntas" },
      { label: "Panel Profesor", to: "/profesor" },
      { label: "Banco de Preguntas", to: "/profesor/banco-preguntas" },
      { label: "Administrar Áreas", to: "/admin/areas" },
    ];
  }

  if (esAdmin.value) {
    return [
      { label: "Administración Docentes", to: "/admin/profesores" },
      { label: "Administración Materias", to: "/admin/materias" },
      { label: "Panel Docente", to: "/profesor" },
      { label: "Administración Preguntas", to: "/profesor/preguntas" },
      { label: "Banco de Preguntas", to: "/profesor/banco-preguntas" },
      { label: "Administrar Áreas", to: "/admin/areas" },
      { label: "Panel Admin", to: "/admin/ia-persistencia" },
    ];
  }

  return [
    { label: "Inicio", to: "/home" },
    { label: "Ruta de aprendizaje", to: "/ruta-aprendizaje" },
    { label: "Historial", to: "/historial" },
    { label: "Banco de preguntas", to: "/preguntas-estudiante" },
  ];
});

const iconoMenu = (label) => {
  const texto = norm(label);

  if (texto.includes("INICIO")) return "⌂";
  if (texto.includes("RUTA")) return "↔";
  if (texto.includes("HISTORIAL")) return "↺";
  if (texto.includes("BANCO")) return "□";
  if (texto.includes("PREGUNTAS")) return "✎";
  if (texto.includes("PROFESOR")) return "●";
  if (texto.includes("MATERIAS")) return "▤";
  if (texto.includes("ÁREAS") || texto.includes("AREAS")) return "◎";
  if (texto.includes("ADMINISTRACIÓN") || texto.includes("ADMINISTRACION")) return "⚙";

  return "•";
};

const aplicarEmpuje = () => {
  document.body.classList.toggle("has-sidebar-open", esPC.value && menuAbierto.value);
};

const toggleMenu = () => {
  menuAbierto.value = !menuAbierto.value;
  aplicarEmpuje();
};

const cerrarMenu = () => {
  menuAbierto.value = false;
  aplicarEmpuje();
};

const onResize = () => {
  esPC.value = window.innerWidth >= BP;
  aplicarEmpuje();
};

watch(
  () => route.fullPath,
  () => {
    syncRol();
    cerrarMenu();
  },
  { immediate: true }
);

watch(menuAbierto, aplicarEmpuje);
watch(esPC, aplicarEmpuje);

onMounted(() => {
  syncRol();
  window.addEventListener("resize", onResize);
  aplicarEmpuje();
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", onResize);
  document.body.classList.remove("has-sidebar-open");
});

const cerrarSesion = () => {
  cerrarSesionFachada();
  rolRef.value = "";
  cerrarMenu();
  router.replace("/login");
};
</script>