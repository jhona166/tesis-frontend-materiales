// src/router/index.js
import { createRouter, createWebHistory } from "vue-router";

import PrincipalPage from "../pages/PrincipalPage.vue";
import LoginPage from "../pages/LoginPage.vue";
import RegistroUserPage from "../pages/RegistroUserPage.vue";
import RutaAprendizajePage from "../pages/RutaAprendizajePage.vue";
import HistorialPage from "../pages/HistorialPage.vue";
import ProfesorPage from "../pages/ProfesorPage.vue";

import { sesionActiva, getUsuarioSesion } from "../client/UserClient.js";

const normalizarRol = (rol) => (rol ?? "").toString().trim().toUpperCase();

// ✅ Mapea roles del backend/BD a los roles de la UI
const mapearRol = (rol) => {
  const r = normalizarRol(rol);

  // por si en BD tienes "USUARIO"
  if (r === "USUARIO") return "ESTUDIANTE";

  // caso típico: profesor en BD como DOCENTE
  if (r === "DOCENTE") return "PROFESOR";

  if (r === "ESTUDIANTE") return "ESTUDIANTE";
  if (r === "PROFESOR") return "PROFESOR";
  if (r === "ADMIN") return "ADMIN";
  return r;
};

const tieneRol = (rolesPermitidos = []) => {
  if (!rolesPermitidos.length) return true;

  const user = getUsuarioSesion();
  const rolUser = mapearRol(user?.rol);

  const permitidos = rolesPermitidos.map(mapearRol);
  return permitidos.includes(rolUser);
};

const routes = [
  { path: "/", redirect: "/login" },

  {
    path: "/login",
    name: "Login",
    component: LoginPage,
    meta: { public: true },
  },

  {
    path: "/registro",
    name: "Registro",
    component: RegistroUserPage,
    meta: { public: true },
  },

  // ✅ Home estudiante (si profesor entra aquí, igual está protegido por rol dentro de componentes)
  {
    path: "/home",
    name: "Home",
    component: PrincipalPage,
    meta: { requiresAuth: true, roles: ["ESTUDIANTE"] },
  },

  {
    path: "/historial",
    name: "Historial",
    component: HistorialPage,
    meta: { requiresAuth: true, roles: ["ESTUDIANTE"] },
  },

  {
    path: "/ruta-aprendizaje",
    name: "RutaAprendizaje",
    component: RutaAprendizajePage,
    meta: { requiresAuth: true, roles: ["ESTUDIANTE"] },
  },

  {
    path: "/casillero",
    name: "Casillero",
    component: () => import("../components/CasilleroComponente.vue"),
    meta: { requiresAuth: true, roles: ["ESTUDIANTE"] },
  },

  // ✅ Panel profesor
  {
    path: "/profesor",
    name: "Profesor",
    component: ProfesorPage,
    meta: { requiresAuth: true, roles: ["PROFESOR", "ADMIN"] },
  },

  // ✅ Profesor puede ver historial de un estudiante (por ruta)
  {
    path: "/profesor/estudiante/:usuarioId/historial",
    name: "ProfesorHistorialEstudiante",
    component: HistorialPage,
    meta: { requiresAuth: true, roles: ["PROFESOR", "ADMIN"] },
  },

{
  path: "/profesor/preguntas",
  name: "PreguntasProfesor",
  component: () => import("../components/PreguntasProfesorComponente.vue"),
  meta: { requiresAuth: true, roles: ["PROFESOR", "ADMIN"] },
},

  { path: "/:pathMatch(.*)*", redirect: "/login" },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach((to, from, next) => {
  const isPublic = !!to.meta?.public;
  const needsAuth = !!to.meta?.requiresAuth;

  // públicas
  if (isPublic) {
    // si ya hay sesión y quiere ir a login => redirige por rol
    if (to.path === "/login" && sesionActiva()) {
      const rol = mapearRol(getUsuarioSesion()?.rol);
      return next(rol === "PROFESOR" || rol === "ADMIN" ? "/profesor" : "/home");
    }
    return next();
  }

  // protegidas
  if (needsAuth && !sesionActiva()) return next("/login");

  // rol
  const roles = to.meta?.roles || [];
  if (roles.length && !tieneRol(roles)) return next("/login");

  next();
});

export default router;