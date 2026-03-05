// src/router/index.js
import { createRouter, createWebHistory } from "vue-router";

import LoginPage from "../pages/LoginPage.vue";
import RegistroUserPage from "../pages/RegistroUserPage.vue";
import PrincipalPage from "../pages/PrincipalPage.vue";
import RutaAprendizajePage from "../pages/RutaAprendizajePage.vue";
import HistorialPage from "../pages/HistorialPage.vue";
import ProfesorPage from "../pages/ProfesorPage.vue";

import { sesionActiva, getUsuarioSesion } from "../client/UserClient.js";

const norm = (v) => (v ?? "").toString().trim().toUpperCase();

/** ✅ Mapeo robusto (acepta variaciones del backend/BD) */
const mapearRol = (rol) => {
  const r = norm(rol);

  // casos comunes tipo Spring Security
  if (r === "ROLE_ADMIN" || r.includes("ADMIN")) return "ADMIN";
  if (r === "ROLE_PROFESOR" || r === "ROLE_TEACHER" || r === "DOCENTE" || r.includes("PROF")) return "PROFESOR";
  if (r === "ROLE_USER" || r === "USUARIO" || r.includes("ESTUD") || r.includes("STUDENT")) return "ESTUDIANTE";

  // si ya viene bien
  if (r === "ESTUDIANTE" || r === "PROFESOR" || r === "ADMIN") return r;

  return ""; // desconocido => mejor forzar login
};

const rolActual = () => mapearRol(getUsuarioSesion()?.rol);

const homePorRol = () => {
  const rol = rolActual();
  if (rol === "PROFESOR" || rol === "ADMIN") return "/profesor";
  if (rol === "ESTUDIANTE") return "/home";
  return "/login";
};

const tieneRol = (rolesPermitidos = []) => {
  if (!rolesPermitidos.length) return true;
  const r = rolActual();
  if (!r) return false;
  return rolesPermitidos.map(mapearRol).includes(r);
};

const routes = [
  { path: "/", redirect: "/login" },

  { path: "/login", name: "Login", component: LoginPage, meta: { public: true } },
  { path: "/registro", name: "Registro", component: RegistroUserPage, meta: { public: true } },

  // ESTUDIANTE
  { path: "/home", name: "Home", component: PrincipalPage, meta: { requiresAuth: true, roles: ["ESTUDIANTE"] } },
  { path: "/ruta-aprendizaje", name: "RutaAprendizaje", component: RutaAprendizajePage, meta: { requiresAuth: true, roles: ["ESTUDIANTE"] } },
  { path: "/historial", name: "Historial", component: HistorialPage, meta: { requiresAuth: true, roles: ["ESTUDIANTE"] } },
  {
    path: "/casillero",
    name: "Casillero",
    component: () => import("../components/CasilleroComponente.vue"),
    meta: { requiresAuth: true, roles: ["ESTUDIANTE"] },
  },

  // PROFESOR / ADMIN
  { path: "/profesor", name: "Profesor", component: ProfesorPage, meta: { requiresAuth: true, roles: ["PROFESOR", "ADMIN"] } },
  {
    path: "/profesor/preguntas",
    name: "PreguntasProfesor",
    component: () => import("../components/PreguntasProfesorComponente.vue"),
    meta: { requiresAuth: true, roles: ["PROFESOR", "ADMIN"] },
  },
  {
    path: "/profesor/estudiante/:usuarioId/historial",
    name: "ProfesorHistorialEstudiante",
    component: HistorialPage,
    meta: { requiresAuth: true, roles: ["PROFESOR", "ADMIN"] },
  },

  // compatibilidad
  { path: "/profesor-preguntas", redirect: "/profesor/preguntas" },

  // 404
  { path: "/:pathMatch(.*)*", redirect: "/login" },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL || "/"),
  routes,
});

/** ✅ Guard sin bucles */
router.beforeEach((to, from, next) => {
  const isPublic = !!to.meta?.public;
  const needsAuth = !!to.meta?.requiresAuth;

  // públicas
  if (isPublic) {
    // si ya hay sesión, no volver a login/registro
    if ((to.path === "/login" || to.path === "/registro") && sesionActiva()) {
      return next(homePorRol());
    }
    return next();
  }

  // protegidas: si no hay sesión => login
  if (needsAuth && !sesionActiva()) return next("/login");

  // si hay "sesión" pero no hay rol válido => login (evita bucle)
  const r = rolActual();
  if (!r) return next("/login");

  // validar rol
  const roles = to.meta?.roles || [];
  if (roles.length && !tieneRol(roles)) {
    // redirige a su home real (no al login siempre)
    return next(homePorRol());
  }

  return next();
});

export default router;