<template>
  <!-- Botón hamburguesa (solo PC) -->
  <button
    v-if="mostrar && esPC"
    class="menu-btn"
    @click="toggleMenu"
    aria-label="Abrir menú"
  >
    ☰
  </button>

  <!-- Overlay (solo PC) -->
  <div v-if="mostrar && menuAbierto && esPC" class="overlay" @click="cerrarMenu"></div>

  <!-- Menú Lateral (solo PC) -->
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
          @click="ir(l.to)"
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

// Rol reactivo
const rolRef = ref("");

const normalizarRol = (r) => (r || "").toString().trim().toUpperCase();

const mapearRol = (rol) => {
  const r = normalizarRol(rol);
  if (r === "USUARIO") return "ESTUDIANTE";
  if (r === "DOCENTE") return "PROFESOR";
  return r;
};

const syncRol = () => {
  rolRef.value = mapearRol(getRolSesion());
};

// inicial
syncRol();

// refresca rol al navegar
watch(
  () => route.fullPath,
  () => {
    syncRol();
    menuAbierto.value = false;
  },
  { immediate: true }
);

const esProfesor = computed(() => ["PROFESOR", "ADMIN"].includes(rolRef.value));

// ✅ esPC debe ser ref (porque lo actualizas con resize)
const esPC = ref(window.innerWidth >= 1024);

const onResize = () => {
  esPC.value = window.innerWidth >= 1024;
};

onMounted(() => {
  window.addEventListener("resize", onResize);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", onResize);
});

const mostrar = computed(() => !!route.meta?.requiresAuth && sesionActiva());

const links = computed(() => {
  if (esProfesor.value) {
    return [
      { label: "Panel Profesor", to: "/profesor" },
      { label: "Administración Preguntas", to: "/profesor/preguntas" },
    ];
  }

  return [
    { label: "Inicio", to: "/home" },
    { label: "Ruta de aprendizaje", to: "/ruta-aprendizaje" },
    { label: "Historial", to: "/historial" },
    { label: "Casillero", to: "/casillero" },
    { label: "Información", to: "/informacion" },
    { label: "Contacto", to: "/contacto" },
  ];
});

const toggleMenu = () => {
  menuAbierto.value = !menuAbierto.value;
};

const cerrarMenu = () => {
  menuAbierto.value = false;
};

const ir = (to) => {
  cerrarMenu();
  router.push(to);
};

const cerrarSesion = () => {
  cerrarSesionFachada();
  rolRef.value = "";
  cerrarMenu();
  router.replace("/login");
};
</script>