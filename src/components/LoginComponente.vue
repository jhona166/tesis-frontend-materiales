<template>
  <div class="registro-container">
    <div class="card">
      <h1 class="titulo">BIENVENIDO</h1>

      <!-- Selector de rol -->
      <div class="rol-switch" role="tablist" aria-label="Tipo de cuenta">
        <button
          type="button"
          class="rol-btn"
          :class="{ activo: rolSeleccionado === 'ESTUDIANTE' }"
          @click="rolSeleccionado = 'ESTUDIANTE'"
          aria-pressed="rolSeleccionado === 'ESTUDIANTE'"
        >
          Estudiante
        </button>

        <button
          type="button"
          class="rol-btn"
          :class="{ activo: rolSeleccionado === 'PROFESOR' }"
          @click="rolSeleccionado = 'PROFESOR'"
          aria-pressed="rolSeleccionado === 'PROFESOR'"
        >
          Profesor
        </button>
      </div>

      <label class="campo">
        <span class="label-text">Correo electrónico</span>
        <input
          v-model.trim="correo"
          type="email"
          placeholder="usuario@ejemplo.com"
          autocomplete="email"
        />
      </label>

      <label class="campo">
        <span class="label-text">Contraseña</span>
        <input
          v-model="password"
          type="password"
          placeholder="********"
          autocomplete="current-password"
          @keyup.enter="iniciarSesion"
        />
      </label>

      <p v-if="errorMsg" class="error-msg">{{ errorMsg }}</p>

      <button class="btn-principal" :disabled="cargando" @click="iniciarSesion">
        {{ cargando ? "Ingresando..." : "Iniciar sesión" }}
      </button>

      <p class="texto-pequeno">
        ¿No tienes cuenta?
        <RouterLink to="/registro">Regístrate aquí</RouterLink>
      </p>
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
  cerrarSesionFachada
} from "../client/UserClient.js";

const router = useRouter();

const correo = ref("");
const password = ref("");
const cargando = ref(false);
const errorMsg = ref("");

// UI: lo que el usuario elige
const rolSeleccionado = ref("ESTUDIANTE");

const normalizar = (v) => (v ?? "").toString().trim().toUpperCase();

// ✅ Mapea roles del backend a roles de tu UI
// Ajusta si tu BD usa otros nombres (ej: "ALUMNO")
const mapearRolBackendAUI = (rolBackend) => {
  const r = normalizar(rolBackend);
  if (r === "USUARIO") return "ESTUDIANTE";   // <-- CLAVE (tu caso típico)
  if (r === "ESTUDIANTE") return "ESTUDIANTE";
  if (r === "PROFESOR") return "PROFESOR";
  return r; // por si mañana agregas ADMIN, etc.
};

const iniciarSesion = async () => {
  errorMsg.value = "";

  if (!correo.value || !password.value) {
    errorMsg.value = "Completa correo y contraseña.";
    return;
  }

  cargando.value = true;
  try {
    // login -> guarda en localStorage (auth_user)
    await loginFachada(correo.value, password.value);

    const u = getUsuarioSesion();
    const rolUI = mapearRolBackendAUI(u?.rol);

    if (!rolUI) {
      cerrarSesionFachada();
      errorMsg.value = "No se detectó el rol del usuario. Revisa backend/UserClient.";
      return;
    }

    // ✅ valida contra lo que eligió el usuario
    if (rolUI !== rolSeleccionado.value) {
      // importante: cierra sesión para evitar que el guard lo deje pasar
      cerrarSesionFachada();

      errorMsg.value =
        rolSeleccionado.value === "ESTUDIANTE"
          ? `Tu cuenta no es de Estudiante (rol detectado: ${rolUI}).`
          : `Tu cuenta no es de Profesor (rol detectado: ${rolUI}).`;

      return;
    }

    // ✅ Limpia el chat individual (ollama) al entrar
    const id = getUsuarioIdSesion();
    if (id) localStorage.removeItem(`ollamaChatHistory_${id}`);

    router.push("/home");
  } catch (e) {
    console.error(e);

    // si algo falla, aseguro no dejar sesión “a medias”
    cerrarSesionFachada();

    errorMsg.value =
      e?.response?.status === 401
        ? "Correo o contraseña incorrectos."
        : "No se pudo iniciar sesión. Verifica que el backend esté encendido.";
  } finally {
    cargando.value = false;
  }
};
</script>

<style scoped>
.titulo {
  text-align: center;
  margin-bottom: 18px;
}

.rol-switch {
  display: flex;
  justify-content: center;
  gap: 10px;
  margin: 10px 0 18px;
}

.rol-btn {
  border: none;
  padding: 8px 14px;
  border-radius: 999px;
  cursor: pointer;
  font-weight: 700;
  background: #e5e7eb;
  color: #0f172a;
  transition: transform 0.12s ease, background 0.12s ease, opacity 0.12s ease;
}

.rol-btn:hover {
  transform: translateY(-1px);
}

.rol-btn.activo {
  background: linear-gradient(135deg, #2563eb, #0ea5e9);
  color: #fff;
}
</style>
