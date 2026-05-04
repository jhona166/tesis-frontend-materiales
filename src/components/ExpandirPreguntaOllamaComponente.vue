<template>
  <main class="expandir-page">
    <SidebarMenu />

    <section class="expandir-container">
      <header class="expandir-header">
        <h1>EXPANDIR PREGUNTA</h1>
        <p>
          Esta pantalla permite consultar al asistente local, modificar la respuesta generada
          y guardarla como pregunta de apoyo.
        </p>
      </header>

      <section class="expandir-card">
        <label>Pregunta</label>
        <textarea v-model="pregunta" class="input-area input-mini"></textarea>

        <label>Respuesta original</label>
        <textarea v-model="respuestaOriginal" class="input-area input-mini"></textarea>

        <div class="acciones">
          <button class="btn-primary" @click="consultarOllama" :disabled="cargando">
            {{ cargando ? "Consultando..." : "Consultar asistente virtual" }}
          </button>

          <button
            class="btn-success"
            @click="guardarRespuesta"
            :disabled="guardando || !respuestaOllama.trim()"
          >
            {{ guardando ? "Guardando..." : "Guardar respuesta modificada" }}
          </button>

          <button class="btn-secondary" @click="volver">
            Volver
          </button>
        </div>

        <div v-if="errorMsg" class="error-box">
          {{ errorMsg }}
        </div>

        <label>Respuesta generada / editable</label>
        <textarea
          v-model="respuestaOllama"
          class="input-area respuesta-final"
          placeholder="Aquí aparecerá la respuesta generada por Ollama. Puedes modificarla antes de guardar."
        ></textarea>
      </section>
    </section>
  </main>
</template>

<script setup>
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import SidebarMenu from "./SidebarMenu.vue";
import { generarTexto } from "../client/Ollama.js";
import { getUsuarioIdSesion } from "../client/UserClient.js";
import { guardarPreguntaApoyoEstudianteFachada } from "../client/PreguntasApoyoEstudianteClient.js";

const router = useRouter();

const pregunta = ref("");
const respuestaOriginal = ref("");
const respuestaOllama = ref("");
const tema = ref("");
const areaId = ref(null);
const espId = ref(null);
const nivel = ref("");
const tipo = ref("GENERADA_IA");

const cargando = ref(false);
const guardando = ref(false);
const errorMsg = ref("");

const construirPrompt = () => {
  return `Actúa como asistente académico para estudiantes universitarios.

Amplía y mejora la siguiente respuesta de forma clara, técnica y entendible.

Tema: ${tema.value || "No especificado"}
Nivel: ${nivel.value || "intermedio"}

Pregunta:
${pregunta.value}

Respuesta base:
${respuestaOriginal.value}

Formato obligatorio de respuesta:
Título:
Escribe un título corto y claro.

Explicación:
Redacta la explicación en párrafos normales, sin símbolos Markdown.

Puntos importantes:
Escribe máximo 3 puntos importantes usando guiones simples.

Conclusión:
Redacta una conclusión breve.

Reglas:
- No uses asteriscos.
- No uses Markdown.
- No uses numeración larga.
- No uses ecuaciones si no son necesarias.
- Mantén un lenguaje académico, claro y útil para estudiar.
- No hagas la respuesta demasiado extensa.`;
};

const limpiarRespuesta = (texto) => {
  return String(texto || "")
    .replace(/\*\*/g, "")
    .replace(/\*/g, "")
    .replace(/#{1,6}\s?/g, "")
    .replace(/`/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
};

const cargarDatos = () => {
  const raw = sessionStorage.getItem("preguntaExpandirOllama");

  if (!raw) {
    errorMsg.value = "No se encontró una pregunta para expandir.";
    return;
  }

  const data = JSON.parse(raw);

  pregunta.value = data.pregunta || "";
  respuestaOriginal.value = data.respuesta || "";
  respuestaOllama.value = limpiarRespuesta(data.respuesta || "");
  tema.value = data.tema || "";
  areaId.value = data.areaId || null;
  espId.value = data.espId || null;
  nivel.value = data.nivel || "";
  tipo.value = data.tipo || "GENERADA_IA";
};

const consultarOllama = async () => {
  errorMsg.value = "";

  if (!pregunta.value.trim()) {
    errorMsg.value = "No existe una pregunta para consultar.";
    return;
  }

  try {
    cargando.value = true;
    const prompt = construirPrompt();
    const respuesta = await generarTexto(prompt);
    respuestaOllama.value = limpiarRespuesta(respuesta);
  } catch (e) {
    errorMsg.value = e?.message || "No se pudo consultar Ollama.";
  } finally {
    cargando.value = false;
  }
};

const guardarRespuesta = async () => {
  errorMsg.value = "";

  const usuarioId = getUsuarioIdSesion();

  if (!usuarioId) {
    errorMsg.value = "No se encontró la sesión del estudiante.";
    return;
  }

  if (!pregunta.value.trim() || !respuestaOllama.value.trim()) {
    errorMsg.value = "La pregunta y la respuesta son obligatorias.";
    return;
  }

  try {
    guardando.value = true;

    await guardarPreguntaApoyoEstudianteFachada({
      usuarioId: Number(usuarioId),
      pregunta: pregunta.value.trim(),
      respuesta: limpiarRespuesta(respuestaOllama.value),
      tema: tema.value || "",
      areaId: areaId.value || null,
      espId: espId.value || null,
      nivel: nivel.value || "",
      tipo: "EXPANDIDA_IA",
    });

    alert("Respuesta guardada correctamente.");
    router.push("/preguntas-apoyo-estudiante");
  } catch (e) {
    errorMsg.value = e?.response?.data?.mensaje || e?.message || "No se pudo guardar.";
  } finally {
    guardando.value = false;
  }
};

const volver = () => {
  router.push("/preguntas-genestudiante");
};

onMounted(() => {
  cargarDatos();
});
</script>

<style scoped>
.expandir-page {
  min-height: 100vh;
  background: #eef6ff;
  padding: 30px;
  font-size: 18px;
  color: #0f172a;
}

.expandir-container {
  max-width: 1100px;
  margin: 0 auto;
}

.expandir-header {
  text-align: center;
  margin-bottom: 20px;
}

.expandir-header h1 {
  font-size: 34px;
  font-weight: 800;
  margin: 0 0 10px;
  color: #0f172a;
  letter-spacing: 0.5px;
}

.expandir-header p {
  font-size: 18px;
  color: #475569;
  margin: 0;
}

.expandir-card {
  background: #ffffff;
  border-radius: 20px;
  padding: 28px;
  box-shadow: 0 20px 45px rgba(15, 23, 42, 0.1);
  border: 1px solid #dbeafe;
}

label {
  display: block;
  margin: 14px 0 8px;
  font-size: 18px;
  font-weight: 800;
  color: #1e3a5f;
}

.input-area {
  width: 100%;
  border-radius: 14px;
  padding: 14px;
  font-size: 17px;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #0f172a;
  line-height: 1.6;
  resize: vertical;
  box-sizing: border-box;
  font-family: inherit;
}

.input-area:focus {
  outline: none;
  border-color: #0284c7;
  box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.14);
  background: #ffffff;
}

.input-mini {
  height: 85px;
  min-height: 85px;
}

.respuesta-final {
  min-height: 320px;
  font-size: 18px;
  line-height: 1.75;
  background: #ffffff;
}

.acciones {
  display: flex;
  gap: 12px;
  margin: 18px 0;
  flex-wrap: wrap;
}

.btn-primary,
.btn-success,
.btn-secondary {
  padding: 12px 18px;
  border-radius: 999px;
  font-size: 16px;
  font-weight: 800;
  border: none;
  cursor: pointer;
}

.btn-primary {
  background: #0284c7;
  color: #ffffff;
}

.btn-success {
  background: #059669;
  color: #ffffff;
}

.btn-secondary {
  background: #e2e8f0;
  color: #0f172a;
}

button:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.error-box {
  background: #fee2e2;
  color: #991b1b;
  border: 1px solid #fecaca;
  padding: 12px;
  border-radius: 10px;
  margin: 10px 0;
  font-size: 17px;
}

@media (max-width: 850px) {
  .expandir-page {
    padding: 18px;
    font-size: 16px;
  }

  .expandir-header h1 {
    font-size: 28px;
  }

  .expandir-header p,
  label {
    font-size: 16px;
  }

  .input-area {
    font-size: 16px;
  }

  .acciones {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>