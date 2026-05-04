import { createRouter, createWebHistory } from "vue-router";

import LoginPage from "../pages/LoginPage.vue";
import RegistroUserPage from "../pages/RegistroUserPage.vue";
import RecuperarContraseniaPage from "../pages/RecuperarContraseniaPage.vue";
import PrincipalPage from "../pages/PrincipalPage.vue";
import RutaAprendizajePage from "../pages/RutaAprendizajePage.vue";
import HistorialPage from "../pages/HistorialPage.vue";
import ProfesorPage from "../pages/ProfesorPage.vue";
import PreguntasEstudiantePage from "../pages/PreguntasEstudiantePage.vue";
import AdminProfesoresViewPage from "../pages/AdminProfesoresViewPage.vue";
import MateriasPage from "../pages/MateriasPage.vue";
import PreguntasGenEstudiantePage from "../pages/PreguntasGenEstudiantePage.vue";
import PreguntasApoyoEstudiantePage from "../pages/PreguntasApoyoEstudiantePage.vue";
import AdminAreasPage from "../pages/AdminAreasPage.vue";
import IaPersistenciaPage from "../pages/IaPersistenciaPage.vue";
import VerificarEmailPage from "../pages/VerificarEmailPage.vue";


import { sesionActiva, getUsuarioSesion } from "../client/UserClient.js";

const norm = (v) => (v ?? "").toString().trim().toUpperCase();

const mapearRol = (rol) => {
  const r = norm(rol);

  if (r === "ROLE_ADMIN" || r.includes("ADMIN")) return "ADMIN";

  if (
    r === "ROLE_PROFESOR" ||
    r === "ROLE_TEACHER" ||
    r === "DOCENTE" ||
    r.includes("PROF")
  ) {
    return "PROFESOR";
  }

  if (
    r === "ROLE_USER" ||
    r === "USUARIO" ||
    r.includes("ESTUD") ||
    r.includes("STUDENT")
  ) {
    return "ESTUDIANTE";
  }

  if (r === "ESTUDIANTE" || r === "PROFESOR" || r === "ADMIN") return r;

  return "";
};

const rolActual = () => mapearRol(getUsuarioSesion()?.rol);

const homePorRol = () => {
  const rol = rolActual();
  if (rol === "ADMIN") return "/admin/profesores";
  if (rol === "PROFESOR") return "/admin/profesores";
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
    path: "/recuperar-contrasena",
    name: "RecuperarContrasenia",
    component: RecuperarContraseniaPage,
    meta: { public: true },
  },

  {
    path: "/home",
    name: "Home",
    component: PrincipalPage,
    meta: { requiresAuth: true, roles: ["ESTUDIANTE"] },
  },
  {
    path: "/ruta-aprendizaje",
    name: "RutaAprendizaje",
    component: RutaAprendizajePage,
    meta: { requiresAuth: true, roles: ["ESTUDIANTE"] },
  },
  {
    path: "/historial",
    name: "Historial",
    component: HistorialPage,
    meta: { requiresAuth: true, roles: ["ESTUDIANTE"] },
  },
  {
    path: "/preguntas-estudiante",
    name: "PreguntasEstudiante",
    component: PreguntasEstudiantePage,
    meta: { requiresAuth: true, roles: ["ESTUDIANTE"] },
  },
  {
    path: "/casillero",
    name: "Casillero",
    component: () => import("../components/CasilleroComponente.vue"),
    meta: { requiresAuth: true, roles: ["ESTUDIANTE"] },
  },
  {
    path: "/preguntas-genestudiante",
    name: "PreguntasGenEstudiante",
    component: PreguntasGenEstudiantePage,
    meta: { requiresAuth: true, roles: ["ESTUDIANTE"] },
  },
  {
    path: "/preguntas-apoyo-estudiante",
    name: "PreguntasApoyoEstudiante",
    component: PreguntasApoyoEstudiantePage,
    meta: { requiresAuth: true, roles: ["ESTUDIANTE"] },
  },

  {
    path: "/profesor",
    name: "Profesor",
    component: ProfesorPage,
    meta: { requiresAuth: true, roles: ["PROFESOR", "ADMIN"] },
  },
  {
    path: "/profesor/preguntas",
    name: "PreguntasProfesor",
    component: () => import("../components/PreguntasProfesorComponente.vue"),
    meta: { requiresAuth: true, roles: ["PROFESOR", "ADMIN"] },
  },
  {
    path: "/profesor/banco-preguntas",
    name: "BancoPreguntas",
    component: () => import("../components/BancoPreguntasComponente.vue"),
    meta: { requiresAuth: true, roles: ["PROFESOR", "ADMIN"] },
  },
  {
    path: "/profesor/estudiante/:usuarioId/historial",
    name: "ProfesorHistorialEstudiante",
    component: HistorialPage,
    meta: { requiresAuth: true, roles: ["PROFESOR", "ADMIN"] },
  },



  {
    path: "/admin/areas",
    name: "AdminAreas",
    component: AdminAreasPage,
    meta: { requiresAuth: true, roles: ["PROFESOR", "ADMIN"] },
  },

  {
    path: "/verificar-email",
    name: "VerificarEmail",
    component: VerificarEmailPage,
    meta: { public: true },
  },


  {
    path: "/admin/profesores",
    name: "AdminProfesores",
    component: AdminProfesoresViewPage,
    meta: { requiresAuth: true, roles: ["ADMIN", "PROFESOR"] },
  },
  {
    path: "/admin/materias",
    name: "AdminMaterias",
    component: MateriasPage,
    meta: { requiresAuth: true, roles: ["ADMIN"] },
  },

  {
    path: "/preguntas-genestudiante/expandir-ollama",
    name: "ExpandirPreguntaOllama",
    component: () => import("../components/ExpandirPreguntaOllamaComponente.vue"),
    meta: { requiresAuth: true, roles: ["ESTUDIANTE"] },
  },


  {
    path: "/admin/ia-persistencia",
    name: "IaPersistencia",
    component: IaPersistenciaPage,
    meta: { requiresAuth: true, roles: ["ADMIN"] },
  },




  { path: "/profesor-preguntas", redirect: "/profesor/preguntas" },
  { path: "/:pathMatch(.*)*", redirect: "/login" },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL || "/"),
  routes,
});

router.beforeEach((to, from, next) => {
  const isPublic = !!to.meta?.public;
  const needsAuth = !!to.meta?.requiresAuth;

  if (isPublic) {
    if (
      (to.path === "/login" || to.path === "/registro") &&
      sesionActiva()
    ) {
      return next(homePorRol());
    }
    return next();
  }

  if (needsAuth && !sesionActiva()) {
    return next("/login");
  }

  const r = rolActual();
  if (!r) {
    return next("/login");
  }

  const roles = to.meta?.roles || [];
  if (roles.length && !tieneRol(roles)) {
    return next(homePorRol());
  }

  return next();
});

export default router;