<template>
  <div class="registro-container">
    <div class="card">
      <h1 class="titulo">
        {{ token ? "Restablecer contraseña" : "Recuperar contraseña" }}
      </h1>

      <template v-if="!token">
        <label class="campo">
          <span class="label-text">Correo electrónico</span>
          <input
            v-model.trim="correo"
            type="email"
            placeholder="usuario@gmail.com"
          />
        </label>

        <p v-if="mensajeOk" class="ok-msg">{{ mensajeOk }}</p>
        <p v-if="errorMsg" class="error-msg">{{ errorMsg }}</p>

        <button
          type="button"
          class="btn-principal"
          :disabled="cargando"
          @click="solicitar"
        >
          {{ cargando ? "Enviando..." : "Enviar enlace" }}
        </button>
      </template>

      <template v-else>
        <label class="campo">
          <span class="label-text">Nueva contraseña</span>
          <input
            v-model="nuevaContrasenia"
            type="password"
            placeholder="********"
          />
        </label>

        <label class="campo">
          <span class="label-text">Confirmar contraseña</span>
          <input
            v-model="confirmacion"
            type="password"
            placeholder="********"
          />
        </label>

        <p v-if="mensajeOk" class="ok-msg">{{ mensajeOk }}</p>
        <p v-if="errorMsg" class="error-msg">{{ errorMsg }}</p>

        <button
          type="button"
          class="btn-principal"
          :disabled="cargando"
          @click="restablecer"
        >
          {{ cargando ? "Guardando..." : "Cambiar contraseña" }}
        </button>
      </template>

      <p class="texto-pequeno">
        <RouterLink to="/login">Volver al login</RouterLink>
      </p>
    </div>
  </div>
</template>

<script setup>
import "../styles/Login.css";
import { ref, computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  solicitarRecuperacionFachada,
  restablecerContraseniaFachada,
} from "../client/AuthRecoveryClient.js";

const route = useRoute();
const router = useRouter();

const correo = ref("");
const nuevaContrasenia = ref("");
const confirmacion = ref("");
const cargando = ref(false);
const errorMsg = ref("");
const mensajeOk = ref("");

const token = computed(() => (route.query.token || "").toString().trim());

const solicitar = async () => {
  errorMsg.value = "";
  mensajeOk.value = "";

  if (!correo.value) {
    errorMsg.value = "Ingresa tu correo.";
    return;
  }

  cargando.value = true;
  try {
    const resp = await solicitarRecuperacionFachada(correo.value.trim().toLowerCase());
    mensajeOk.value =
      resp?.mensaje ||
      "Si el correo existe, se envió un enlace de recuperación.";
  } catch (e) {
    errorMsg.value =
      e?.response?.data?.mensaje ||
      e?.response?.data?.message ||
      "No se pudo procesar la solicitud.";
  } finally {
    cargando.value = false;
  }
};

const restablecer = async () => {
  errorMsg.value = "";
  mensajeOk.value = "";

  if (!token.value) {
    errorMsg.value = "El enlace de recuperación no es válido.";
    return;
  }

  if (!nuevaContrasenia.value || !confirmacion.value) {
    errorMsg.value = "Completa ambos campos.";
    return;
  }

  if (nuevaContrasenia.value !== confirmacion.value) {
    errorMsg.value = "Las contraseñas no coinciden.";
    return;
  }

  cargando.value = true;
  try {
    const resp = await restablecerContraseniaFachada(
      token.value,
      nuevaContrasenia.value
    );

    mensajeOk.value =
      resp?.mensaje || "La contraseña se actualizó correctamente.";

    setTimeout(() => {
      router.push("/login");
    }, 1500);
  } catch (e) {
    errorMsg.value =
      e?.response?.data?.mensaje ||
      e?.response?.data?.message ||
      "No se pudo restablecer la contraseña.";
  } finally {
    cargando.value = false;
  }
};
</script>

<style scoped>
.ok-msg {
  margin: 0;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(34, 197, 94, 0.1);
  border: 1px solid rgba(34, 197, 94, 0.22);
  color: #166534;
  font-weight: 800;
  font-size: 13px;
}

.login-links {
  display: flex;
  justify-content: flex-end;
}

.recuperar-link {
  font-size: 13px;
}
</style>