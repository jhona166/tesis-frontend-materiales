<template>
  <div class="ollama-component">
    <div class="ollama-header">
      <button type="button" class="ollama-tab" @click="togglePanel" :aria-expanded="panelAbierto ? 'true' : 'false'"
        aria-controls="ollamaBody" title="Mostrar / Ocultar asistente">
        Asistente virtual
        <span class="tab-icon">{{ panelAbierto ? "▾" : "▸" }}</span>
      </button>
    </div>

    <div id="ollamaBody" v-show="panelAbierto" class="ollama-body">
      <div class="input-group">
        <input v-model="query" type="text" placeholder="Hola, ¿en qué puedo ayudarte?" @keyup.enter="generarRespuesta"
          :disabled="loading" />

        <button @click="generarRespuesta" :disabled="loading || !query.trim()" class="btn-generar">
          {{ loading ? "Generando..." : "Generar Respuesta" }}
        </button>

        <button type="button" @click="limpiarChat" class="btn-limpiar">
          Limpiar
        </button>
      </div>

      <div class="chat-container" ref="chatContainer">
        <div v-for="(msg, index) in chatHistory" :key="index" class="message-row"
          :class="msg.from === 'user' ? 'from-user' : 'from-bot'">
          <div :class="[
            'message-bubble',
            { 'user-message': msg.from === 'user', 'bot-message': msg.from === 'bot' }
          ]">
            <div v-if="msg.pending" class="typing">
              <span class="typing-text">Pensando</span>
              <span class="dot"></span>
              <span class="dot"></span>
              <span class="dot"></span>
            </div>

            <div v-else class="msg-text" v-html="formatText(msg.text || '')"></div>
          </div>
        </div>
      </div>

      <div v-if="error" class="error-message">
        <p>{{ error }}</p>
      </div>
    </div>
  </div>
</template>

<script>
import { enviarMensajeFachada } from "../client/Ollama.js";
import { registrarInteraccionIa } from "../client/IaPersistenciaClient.js";


import { getUsuarioSesion } from "../client/UserClient.js";

export default {
  name: "OllamaComponente",

  data() {
    return {
      storageKey: "ollamaChatHistory",
      query: "",
      chatHistory: [],
      loading: false,
      error: "",
      model: "llama3.2:3b",
      panelAbierto: true,
    };
  },

  mounted() {
    const u = getUsuarioSesion();
    const id = u?.id ?? u?.usu_id ?? u?.usuarioId ?? null;

    this.storageKey = id ? `ollamaChatHistory_${id}` : "ollamaChatHistory";

    try {
      const raw = localStorage.getItem(this.storageKey);
      this.chatHistory = raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error("Error cargando historial:", e);
      this.chatHistory = [];
    }

    this.chatHistory = this.chatHistory.map((m) => ({ ...m, pending: false }));
    this.$nextTick(() => this.scrollToBottom());
  },

  methods: {
    togglePanel() {
      this.panelAbierto = !this.panelAbierto;
      if (this.panelAbierto) {
        this.$nextTick(() => this.scrollToBottom());
      }
    },

    formatText(text) {
      return (text || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\r\n/g, "\n")
        .replace(/\*\*(Para[^*]+)\*\*/g, "<br><br><strong>$1</strong>")
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/(^|\s)(\d+)\.\s+/g, "$1<br>$2. ")
        .replace(/\n/g, "<br>")
        .replace(/^(<br>\s*)+/, "")
        .replace(/(<br>\s*){3,}/g, "<br><br>");
    },

    scrollToBottom() {
      const el = this.$refs.chatContainer;
      if (!el) return;
      el.scrollTop = el.scrollHeight;
    },

    async generarRespuesta() {
      if (!this.query.trim() || this.loading) return;

      const prompt = this.query.trim();

      this.chatHistory.push({ from: "user", text: prompt });
      this._persistHistory();

      const pendingIndex = this.chatHistory.length;
      this.chatHistory.push({ from: "bot", text: "", pending: true });

      this.loading = true;
      this.error = "";
      this.query = "";

      this.$nextTick(() => this.scrollToBottom());



      try {
        const inicioIa = performance.now();

        let responseText = await enviarMensajeFachada(
          [{ role: "user", content: prompt }],
          this.model
        );

        const finIa = performance.now();

        await registrarInteraccionIa({
          modulo: "IA",
          tipo: "Consulta al asistente virtual",
          tiempoAsistenteMs: Math.round(finIa - inicioIa),
          tiempoPreguntasMs: 0,
          tiempoOpenalexMs: 0,
          cantidadPreguntas: 1,
          cantidadResultados: 0,
          promptConsulta: prompt,
          detalle: "Consulta realizada al asistente virtual Ollama",
        }).catch((e) => {
          console.error("No se pudo registrar interacción IA:", e);
        });





        if (!responseText || String(responseText).trim() === "") {
          responseText =
            "Sin respuesta del servidor. Verifica que el backend esté activo.";
        }

        this.chatHistory[pendingIndex].text = responseText;
        this.chatHistory[pendingIndex].pending = false;

        this._persistHistory();
        this.$nextTick(() => this.scrollToBottom());
      } catch (err) {
        console.error("Error generando respuesta:", err);
        this.error = `Error: ${err?.message || "Sin respuesta del servidor"}`;

        this.chatHistory[pendingIndex].text = "Error al conectar con el backend.";
        this.chatHistory[pendingIndex].pending = false;

        this._persistHistory();
        this.$nextTick(() => this.scrollToBottom());
      } finally {
        this.loading = false;
      }
    },

    limpiarChat() {
      this.chatHistory = [];
      localStorage.removeItem(this.storageKey);
    },

    _persistHistory() {
      try {
        localStorage.setItem(this.storageKey, JSON.stringify(this.chatHistory));
      } catch (e) {
        console.error("Error guardando historial:", e);
      }
    },
  },
};
</script>

<style scoped>
.ollama-component {
  width: 100%;
  box-sizing: border-box;
  position: relative;
  border-radius: 22px;
  padding: 18px;
  background: linear-gradient(180deg, #f8f9fb 0%, #eef1f5 100%);
  box-shadow:
    0 12px 24px rgba(15, 23, 42, 0.05),
    inset 0 1px 0 rgba(255, 255, 255, 0.82);
  overflow: hidden;
}

.ollama-component::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 22px;
  padding: 2px;
  background: linear-gradient(135deg,
      rgba(74, 136, 199, 0.55),
      rgba(148, 163, 184, 0.45));
  -webkit-mask:
    linear-gradient(#fff 0 0) content-box,
    linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  pointer-events: none;
}

.ollama-header {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  margin-bottom: 10px;
}

.ollama-tab {
  -webkit-appearance: none;
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 13px;
  border-radius: 12px;
  border: 1px solid rgba(0, 118, 189, 0.24);
  background: rgba(255, 255, 255, 0.88);
  color: #0b63a3;
  font-weight: 800;
  font-size: 0.96rem;
  letter-spacing: 0.1px;
  cursor: pointer;
  user-select: none;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    transform 0.06s ease,
    box-shadow 0.18s ease;
}

.ollama-tab:hover {
  background: rgba(255, 255, 255, 0.98);
  border-color: rgba(0, 118, 189, 0.34);
  box-shadow: 0 8px 18px rgba(0, 118, 189, 0.08);
}

.ollama-tab:active {
  transform: translateY(1px);
}

.ollama-tab:focus-visible {
  outline: 3px solid rgba(0, 118, 189, 0.14);
  outline-offset: 3px;
}

.tab-icon {
  font-size: 1rem;
  line-height: 1;
  opacity: 0.95;
}

.ollama-body {
  padding-top: 2px;
}

.input-group {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  width: 100%;
  align-items: center;
}

.input-group input {
  flex: 1;
  min-width: 260px;
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid rgba(148, 163, 184, 0.38);
  background: rgba(255, 255, 255, 0.95);
  color: #0f172a;
  font-size: 0.94rem;
  transition:
    border-color 0.18s ease,
    box-shadow 0.18s ease,
    background-color 0.18s ease;
}

.input-group input:focus {
  outline: none;
  border-color: #4a88c7;
  box-shadow: 0 0 0 3px rgba(74, 136, 199, 0.14);
}

.input-group input::placeholder {
  color: #94a3b8;
}

button.btn-generar,
button.btn-limpiar {
  -webkit-appearance: none;
  appearance: none;
  padding: 12px 17px;
  border-radius: 12px;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
  transition:
    transform 0.06s ease,
    box-shadow 0.18s ease,
    background-color 0.18s ease,
    color 0.18s ease,
    opacity 0.18s ease,
    border-color 0.18s ease;
}

button.btn-generar {
  border: none;
  background: linear-gradient(180deg, #0b84ce 0%, #0076bd 100%);
  color: #ffffff;
  box-shadow: 0 10px 18px rgba(0, 118, 189, 0.2);
}

button.btn-generar:hover:not(:disabled) {
  box-shadow: 0 14px 24px rgba(0, 118, 189, 0.24);
  filter: brightness(0.98);
}

button.btn-generar:active {
  transform: translateY(1px);
}

button.btn-generar:disabled {
  opacity: 0.65;
  cursor: not-allowed;
  box-shadow: none;
}

button.btn-limpiar {
  background: rgba(255, 255, 255, 0.92);
  border: 1.5px solid rgba(0, 118, 189, 0.68);
  color: #0076bd;
}

button.btn-limpiar:hover:not(:disabled) {
  background: rgba(0, 118, 189, 0.06);
  color: #084771;
}

button.btn-limpiar:active {
  transform: translateY(1px);
}

button.btn-limpiar:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

button.btn-limpiar:focus-visible,
button.btn-generar:focus-visible {
  outline: 3px solid rgba(0, 118, 189, 0.14);
  outline-offset: 3px;
}

.chat-container {
  margin-top: 15px;
  max-height: 460px;
  min-height: 180px;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 14px;
  border-radius: 14px;
  border: 1px solid rgba(88, 140, 198, 0.18);
  background: linear-gradient(180deg, #fbfcfd 0%, #eef2f6 100%);
  scroll-behavior: smooth;
}

.message-row {
  display: flex;
  width: 100%;
  margin: 8px 0;
}

.message-row.from-user {
  justify-content: flex-end;
}

.message-row.from-bot {
  justify-content: flex-start;
}

.message-bubble {
  display: block;
  width: auto;
  max-width: 92%;
  padding: 11px 13px;
  border-radius: 15px;
  line-height: 1.5;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.04);
  box-sizing: border-box;
  overflow: visible;
}

.user-message {
  background: #ffffff;
  border: 1px solid rgba(88, 140, 198, 0.18);
  color: #0f172a;
}

.bot-message {
  background: #e0f2fe;
  border: 1px solid rgba(56, 189, 248, 0.3);
  color: #0f172a;
}

.msg-text {
  display: block;
  width: 100%;
  line-height: 1.55;
  font-size: 0.94rem;
  white-space: pre-wrap;
  word-break: normal;
  overflow-wrap: anywhere;
}

.msg-text :deep(strong) {
  font-weight: 700;
}

.error-message {
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #fee2e2;
  color: #991b1b;
  border: 1px solid rgba(220, 38, 38, 0.22);
}

.error-message p {
  margin: 0;
}

.typing {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.typing-text {
  font-weight: 700;
  color: #334155;
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #64748b;
  opacity: 0.55;
  animation: bounce 1.1s infinite ease-in-out;
}

.dot:nth-child(2) {
  animation-delay: 0.15s;
}

.dot:nth-child(3) {
  animation-delay: 0.3s;
}

.dot:nth-child(4) {
  animation-delay: 0.45s;
}

@keyframes bounce {

  0%,
  80%,
  100% {
    transform: translateY(0);
    opacity: 0.4;
  }

  40% {
    transform: translateY(-4px);
    opacity: 1;
  }
}

.chat-container::-webkit-scrollbar {
  width: 8px;
}

.chat-container::-webkit-scrollbar-track {
  background: transparent;
}

.chat-container::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.55);
  border-radius: 999px;
}

.chat-container::-webkit-scrollbar-thumb:hover {
  background: rgba(100, 116, 139, 0.75);
}

@media (max-width: 768px) {
  .ollama-component {
    padding: 11px;
    border-radius: 18px;
  }

  .message-bubble {
    max-width: 96%;
  }

  .chat-container {
    max-height: 420px;
  }
}

@media (max-width: 480px) {
  .input-group {
    flex-direction: column;
    align-items: stretch;
  }

  .input-group input {
    min-width: unset;
    width: 100%;
  }

  button.btn-generar,
  button.btn-limpiar {
    width: 100%;
  }

  .message-bubble {
    max-width: 100%;
  }
}
</style>