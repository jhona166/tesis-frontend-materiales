<template>
  <!-- Botón hamburguesa (solo PC/laptop) -->
  <button
    v-if="mostrar && esPC"
    class="menu-btn"
    @click="toggleMenu"
    aria-label="Abrir menú"
  >
    ☰
  </button>

  <!-- Overlay (solo PC/laptop) -->
  <div
    v-if="mostrar && menuAbierto && esPC"
    class="overlay"
    @click="cerrarMenu"
  ></div>

  <!-- Menú Lateral (solo PC/laptop) -->
  <aside
    v-if="mostrar && esPC"
    :class="['sidebar', { open: menuAbierto }]"
    aria-label="Menú lateral"
  >
    <div class="sidebar-inner">
      <nav class="menu-content">
        <router-link
          v-for="(l, idx) in links"
          :key="idx"
          :to="l.to"
          @click="cerrarMenu"
        >
          {{ l.label }}
        </router-link>
      </nav>

      <div class="logout-zone">
        <button class="logout-btn" @click="cerrarSesion">
          Cerrar sesión
        </button>
      </div>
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

const BP = 900; // laptops + PC
const esPC = ref(window.innerWidth >= BP);

/**Mapeo robusto (igual que el router) */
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

const esProfesor = computed(() => ["PROFESOR"].includes(rolRef.value));
const esAdmin = computed(() => ["ADMIN"].includes(rolRef.value));
const mostrar = computed(() => !!route.meta?.requiresAuth && sesionActiva());

/**  Rutas libreria digital*/
const links = computed(() => {
  if (esProfesor.value) {
    return [
      
      { label: "Administración Preguntas", to: "/profesor/preguntas" },
      { label: "Panel Profesor", to: "/profesor" },
      { label: "Banco de Preguntas", to: "/profesor/banco-preguntas" },
      { label: "Administrar Áreas", to: "/admin/areas" },
      
    ];
  } if (esAdmin.value) {
    return [
      
      { label: "Administración Profesores", to: "/admin/profesores" },
      { label: "Administración Materias", to: "/admin/materias" },
      { label: "Panel Profesor", to: "/profesor" },
      { label: "Administración Preguntas", to: "/profesor/preguntas" },
      { label: "Banco de Preguntas", to: "/profesor/banco-preguntas" },
      { label: "Administrar Áreas", to: "/admin/areas" },
      { label: "Panel IA - Persistencia", to: "/admin/ia-persistencia" },

    
    ];
  }
  return [
    { label: "Inicio", to: "/home" },
    { label: "Ruta de aprendizaje", to: "/ruta-aprendizaje" },
    { label: "Historial", to: "/historial" },
    { label: "Banco de preguntas", to: "/preguntas-estudiante" },
  ];
});

const aplicarEmpuje = () => {
  const activo = esPC.value && menuAbierto.value;
  document.body.classList.toggle("has-sidebar-open", activo);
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
  if (!esPC.value) menuAbierto.value = false;
  aplicarEmpuje();
};

watch(
  () => route.fullPath,
  () => {
    syncRol();
    cerrarMenu(); //importante para quitar sidebar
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