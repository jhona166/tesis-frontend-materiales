<template>
  <!-- Botón hamburguesa (global) -->
  <button
    v-if="mostrar"
    class="menu-btn"
    @click="toggleMenu"
    aria-label="Abrir menú"
  >
    ☰
  </button>

  <!-- Overlay -->
  <div v-if="mostrar && menuAbierto" class="overlay" @click="cerrarMenu"></div>

  <!-- Menú Lateral -->
  <aside
    v-if="mostrar"
    :class="['sidebar', { open: menuAbierto }]"
    aria-label="Menú lateral"
  >
    <div class="sidebar-inner">
      <nav class="menu-content">
        <!-- Links por rol -->
        <router-link
          v-for="(l, idx) in links"
          :key="idx"
          :to="l.to"
          @click="ir(l.to)"
        >
          {{ l.label }}
        </router-link>
      </nav>

      <!-- Botón abajo -->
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
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { getRolSesion, cerrarSesionFachada, sesionActiva } from "../client/UserClient.js";

const router = useRouter();
const route = useRoute();
const menuAbierto = ref(false);

const rol = computed(() => (getRolSesion() || "").toString().trim().toUpperCase());
const esProfesor = computed(() => ["PROFESOR", "DOCENTE", "ADMIN"].includes(rol.value));

/**
 * ✅ Mostrar menú SOLO si:
 * - la ruta requiereAuth
 * - y hay sesión activa
 */
const mostrar = computed(() => !!route.meta?.requiresAuth && sesionActiva());

const links = computed(() => {
  if (esProfesor.value) {
    return [
      { label: "Panel Profesor", to: "/profesor" },
    ];
  }

  // Estudiante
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
  cerrarMenu();
  router.replace("/login");
};

// ✅ si cambias de pantalla, se cierra el menú
watch(
  () => route.fullPath,
  () => {
    cerrarMenu();
  }
);
</script>