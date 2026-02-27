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
        <input v-model.trim="correo" type="email" placeholder="usuario@ejemplo.com" />
      </label>

      <label class="campo">
        <span class="label-text">Contraseña</span>
        <input
          v-model="password"
          type="password"
          placeholder="********"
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
import { loginFachada, getUsuarioSesion, cerrarSesionFachada } from "../client/UserClient.js";

const router = useRouter();

const correo = ref("");
const password = ref("");
const cargando = ref(false);
const errorMsg = ref("");
const rolSeleccionado = ref("ESTUDIANTE");

const normalizar = (v) => (v ?? "").toString().trim().toUpperCase();

const mapearRolBackendAUI = (rolBackend) => {
  const r = normalizar(rolBackend);
  if (r === "USUARIO") return "ESTUDIANTE";
  if (r === "ESTUDIANTE") return "ESTUDIANTE";
  if (r === "DOCENTE") return "PROFESOR";
  if (r === "PROFESOR") return "PROFESOR";
  if (r === "ADMIN") return "ADMIN";
  return r;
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
    const rolUI = mapearRolBackendAUI(u?.rol);

    // valida rol vs selector
    if (rolUI !== rolSeleccionado.value) {
      cerrarSesionFachada();
      errorMsg.value =
        rolSeleccionado.value === "ESTUDIANTE"
          ? `Tu cuenta no es de Estudiante (rol detectado: ${rolUI}).`
          : `Tu cuenta no es de Profesor (rol detectado: ${rolUI}).`;
      return;
    }

    // ✅ redirige por rol
    router.push(rolUI === "PROFESOR" || rolUI === "ADMIN" ? "/profesor" : "/home");
  } catch (e) {
    console.error(e);
    cerrarSesionFachada();
    errorMsg.value = "No se pudo iniciar sesión. Verifica credenciales y backend.";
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
}
.rol-btn.activo {
  background: linear-gradient(135deg, #2563eb, #0ea5e9);
  color: #fff;
}
</style>
