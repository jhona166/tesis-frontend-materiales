import { createRouter, createWebHistory } from "vue-router";

import PrincipalPage from "../pages/PrincipalPage.vue";
import LoginPage from "../pages/LoginPage.vue";
import RegistroUserPage from "../pages/RegistroUserPage.vue";
import RutaAprendizajePage from "../pages/RutaAprendizajePage.vue";
import HistorialPage from "../pages/HistorialPage.vue";

import { sesionActiva, getUsuarioSesion } from "../client/UserClient.js";

// ✅ Normaliza roles del backend y del frontend
const normalizarRol = (rol) => (rol ?? "").toString().trim().toUpperCase();

// ✅ Mapea equivalencias (TU CASO CLAVE)
const mapearRol = (rol) => {
  const r = normalizarRol(rol);
  if (r === "USUARIO") return "ESTUDIANTE";   // backend -> UI
  if (r === "ESTUDIANTE") return "ESTUDIANTE";
  if (r === "PROFESOR") return "PROFESOR";
  return r;
};

// ✅ Valida rol con equivalencias
const tieneRol = (rolesPermitidos = []) => {
  if (!rolesPermitidos.length) return true;

  const user = getUsuarioSesion();
  const rolUser = mapearRol(user?.rol);

  // roles permitidos también se mapean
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

  {
    path: "/home",
    name: "Home",
    component: PrincipalPage,
    meta: { requiresAuth: true, roles: ["ESTUDIANTE", "PROFESOR"] }, // ✅ ya con tu UI
  },

  {
    path: "/historial",
    name: "Historial",
    component: HistorialPage,
    meta: { requiresAuth: true, roles: ["ESTUDIANTE", "PROFESOR"] },
  },

  {
    path: "/ruta-aprendizaje",
    name: "RutaAprendizaje",
    component: RutaAprendizajePage,
    meta: { requiresAuth: true, roles: ["ESTUDIANTE", "PROFESOR"] },
  },

{
  path: "/casillero",
  name: "Casillero",
  component: () => import("../components/CasilleroComponente.vue"),
},


  // ✅ fallback
  { path: "/:pathMatch(.*)*", redirect: "/login" },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach((to, from, next) => {
  const isPublic = !!to.meta?.public;
  const needsAuth = !!to.meta?.requiresAuth;

  // 1) públicas -> pasar
  if (isPublic) return next();

  // 2) protegidas -> exige sesión
  if (needsAuth && !sesionActiva()) return next("/login");

  // 3) rol
  const roles = to.meta?.roles || [];
  if (roles.length && !tieneRol(roles)) {
    return next("/login");
  }

  return next();
});

export default router;
