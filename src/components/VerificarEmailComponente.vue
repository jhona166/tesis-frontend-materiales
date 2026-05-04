<template>
  <div class="verify-page">
    <div class="verify-card">
      <h1 class="verify-title">Verificación de correo</h1>

      <p v-if="loading" class="verify-text">
        Estamos verificando tu cuenta, por favor espera...
      </p>

      <p v-else-if="success" class="verify-text success">
        {{ mensaje }}
      </p>

      <p v-else class="verify-text error">
        {{ mensaje }}
      </p>

      <div class="verify-actions">
        <button class="btn-primary" @click="irLogin">
          Ir al login
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { verificarEmailFachada } from "../client/RegistroClient.js";

const route = useRoute();
const router = useRouter();

const loading = ref(true);
const success = ref(false);
const mensaje = ref("Verificando correo...");

const irLogin = () => {
  router.push("/login");
};

onMounted(async () => {
  const token = String(route.query.token || "").trim();

  if (!token) {
    loading.value = false;
    success.value = false;
    mensaje.value = "No se encontró el token de verificación.";
    return;
  }

  try {
    const resp = await verificarEmailFachada(token);
    loading.value = false;
    success.value = true;
    mensaje.value =
      typeof resp === "string"
        ? resp
        : (resp?.mensaje || "Correo verificado correctamente.");
  } catch (e) {
    loading.value = false;
    success.value = false;
    mensaje.value =
      e?.response?.data?.mensaje ||
      e?.response?.data ||
      e?.message ||
      "No se pudo verificar el correo.";
  }
});
</script>

<style scoped>
.verify-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background:
    radial-gradient(circle at top left, rgba(84, 174, 226, 0.14), transparent 24%),
    radial-gradient(circle at top right, rgba(0, 118, 189, 0.08), transparent 18%),
    linear-gradient(180deg, #eef3f8 0%, #e9f1f8 100%);
}

.verify-card {
  width: 100%;
  max-width: 560px;
  background: rgba(255, 255, 255, 0.97);
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 28px;
  padding: 38px 28px;
  box-shadow:
    0 18px 38px rgba(15, 23, 42, 0.10),
    0 1px 0 rgba(255, 255, 255, 0.72) inset;
  text-align: center;
}

.verify-title {
  margin: 0 0 14px;
  color: #17315c;
  font-size: clamp(1.8rem, 2.6vw, 2.4rem);
  font-weight: 800;
  letter-spacing: 0.02em;
}

.verify-text {
  margin: 0 auto 24px;
  max-width: 440px;
  font-size: 1rem;
  line-height: 1.7;
  color: #475569;
}

.verify-text.success {
  color: #166534;
}

.verify-text.error {
  color: #b91c1c;
}

.verify-actions {
  display: flex;
  justify-content: center;
}

.btn-primary {
  min-width: 180px;
  border: none;
  border-radius: 16px;
  padding: 14px 20px;
  font-size: 1rem;
  font-weight: 700;
  color: #ffffff;
  cursor: pointer;
  background: linear-gradient(135deg, #3b82f6, #1d4ed8);
}

@media (max-width: 640px) {
  .verify-card {
    padding: 28px 18px;
    border-radius: 22px;
  }

  .btn-primary {
    width: 100%;
  }
}
</style>