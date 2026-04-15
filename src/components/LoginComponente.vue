<template>
  <div class="login-container">
    <div class="login-card">
       <img :src="selloFiq" alt="Sello Facultad de Ingeniería Química" class="sello-fiq" />
      <h1 class="titulo">BIENVENIDOS FIQ</h1>

      <div class="rol-switch" role="tablist" aria-label="Tipo de cuenta">
        <button
          type="button"
          class="rol-btn"
          :class="{ activo: rolSeleccionado === 'ESTUDIANTE' }"
          @click="rolSeleccionado = 'ESTUDIANTE'"
          :aria-pressed="rolSeleccionado === 'ESTUDIANTE'"
        >
          Estudiante
        </button>

        <button
          type="button"
          class="rol-btn"
          :class="{ activo: rolSeleccionado === 'PROFESOR' }"
          @click="rolSeleccionado = 'PROFESOR'"
          :aria-pressed="rolSeleccionado === 'PROFESOR'"
        >
          Profesor
        </button>

        <button
          type="button"
          class="rol-btn"
          :class="{ activo: rolSeleccionado === 'ADMIN' }"
          @click="rolSeleccionado = 'ADMIN'"
          :aria-pressed="rolSeleccionado === 'ADMIN'"
        >
          Admin
        </button>
      </div>

      <p class="texto-acceso">Si ya tienes una cuenta, inicia sesión</p>

      <label class="campo">
        <span class="label-text">Correo electrónico</span>
        <input
          v-model.trim="correo"
          type="email"
          placeholder="correo institucional o personal"
          @keyup.enter="iniciarSesion"
        />
      </label>

      <label class="campo">
        <span class="label-text">Contraseña</span>

        <div class="input-wrap">
          <input
            v-model="password"
            :type="mostrarPass ? 'text' : 'password'"
            placeholder="********"
            @keyup.enter="iniciarSesion"
          />

          <button
            type="button"
            class="eye-btn"
            aria-label="Mostrar contraseña"
            title="Mantén presionado para ver"
            @mousedown.prevent="mostrarPass = true"
            @mouseup.prevent="mostrarPass = false"
            @mouseleave="mostrarPass = false"
            @touchstart.prevent="mostrarPass = true"
            @touchend.prevent="mostrarPass = false"
            @touchcancel.prevent="mostrarPass = false"
          >
            <svg v-if="!mostrarPass" class="eye-ico" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M12 5C6.5 5 2.1 8.6 1 12c1.1 3.4 5.5 7 11 7s9.9-3.6 11-7c-1.1-3.4-5.5-7-11-7Zm0 12c-3 0-5.5-2.5-5.5-5.5S9 6 12 6s5.5 2.5 5.5 5.5S15 17 12 17Zm0-9a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"
              />
            </svg>

            <svg v-else class="eye-ico" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M3.3 2.3 2 3.6l3.1 3.1C2.9 8.6 1.4 10.8 1 12c1.1 3.4 5.5 7 11 7 1.9 0 3.6-.4 5.1-1l3.3 3.3 1.3-1.3L3.3 2.3ZM12 17c-3 0-5.5-2.5-5.5-5.5 0-.7.1-1.3.4-1.9l1.5 1.5a3.5 3.5 0 0 0 4.5 4.5l1.5 1.5c-.6.2-1.2.4-1.9.4Zm0-11c5.5 0 9.9 3.6 11 7-.5 1.4-1.6 3-3.3 4.3l-1.5-1.5a5.5 5.5 0 0 0-7-7L9.7 7.3c.7-.2 1.5-.3 2.3-.3Zm0 3c-.3 0-.6 0-.9.1l3.8 3.8c.1-.3.1-.6.1-.9A3 3 0 0 0 12 9Z"
              />
            </svg>
          </button>
        </div>
      </label>

      <div class="login-links">
        <RouterLink to="/recuperar-contrasena" class="recuperar-link">
          ¿Olvidaste tu contraseña?
        </RouterLink>
      </div>

      <p v-if="errorMsg" class="error-msg">{{ errorMsg }}</p>

      <Button v-slot="slotProps" asChild :disabled="cargando">
        <button
          type="button"
          v-bind="slotProps.a11yAttrs"
          :disabled="slotProps.disabled"
          @click="iniciarSesion"
          class="btn-principal"
        >
          {{ cargando ? "Ingresando..." : "Iniciar sesión" }}
        </button>
      </Button>

      <RouterLink to="/registro" class="btn-secundario">
        Crear usuario
      </RouterLink>
    </div>
  </div>
</template>

<script setup>
import "../styles/Login.css";
import { ref } from "vue";
import { useRouter } from "vue-router";
import {
  loginFachada,
  getUsuarioSesion,
  getUsuarioIdSesion,
  cerrarSesionFachada,
} from "../client/UserClient.js";
import Button from "primevue/button";
import selloFiq from "../image/selloFiq.png";

const router = useRouter();

const correo = ref("");
const password = ref("");
const cargando = ref(false);
const errorMsg = ref("");
const rolSeleccionado = ref("ESTUDIANTE");
const mostrarPass = ref(false);

const normalizar = (v) => (v ?? "").toString().trim().toUpperCase();

const mapearRolBackendAUI = (rolBackend) => {
  const r = normalizar(rolBackend);

  if (r === "ROLE_ADMIN" || r.includes("ADMIN")) return "ADMIN";
  if (r === "USUARIO" || r === "ESTUDIANTE" || r.includes("ESTUD")) return "ESTUDIANTE";
  if (r === "DOCENTE" || r === "PROFESOR" || r.includes("PROF")) return "PROFESOR";

  return r;
};

const rutaPorRol = (rolUI) => {
  if (rolUI === "ADMIN") return "/admin/profesores";
  if (rolUI === "PROFESOR") return "/profesor/preguntas";
  return "/home";
};

const iniciarSesion = async () => {
  errorMsg.value = "";

  if (!correo.value || !password.value) {
    errorMsg.value = "Completa correo y contraseña.";
    return;
  }

  cargando.value = true;

  try {
    await loginFachada(correo.value, password.value);

    const u = getUsuarioSesion();
    const usuarioId = getUsuarioIdSesion();
    const rolUI = mapearRolBackendAUI(u?.rol);

    const permitido =
      (rolSeleccionado.value === "ESTUDIANTE" && rolUI === "ESTUDIANTE") ||
      (rolSeleccionado.value === "PROFESOR" && rolUI === "PROFESOR") ||
      (rolSeleccionado.value === "ADMIN" && rolUI === "ADMIN");

    if (!permitido) {
      cerrarSesionFachada();
      errorMsg.value = `Esta cuenta pertenece al rol ${rolUI || "DESCONOCIDO"}, no al rol seleccionado.`;
      return;
    }

    if (rolUI === "ADMIN" && usuarioId) {
      localStorage.setItem("adminId", String(usuarioId));
    }

    router.push(rutaPorRol(rolUI));
  } catch (e) {
    console.error(e);
    cerrarSesionFachada();

    errorMsg.value =
      e?.response?.data?.message ||
      e?.response?.data?.mensaje ||
      "No se pudo iniciar sesión. Verifica tus credenciales.";
  } finally {
    cargando.value = false;
  }
};
</script>