<template>
  <div class="ollama-component">
    <!-- ✅ PESTAÑA (TAB) -->
    <div class="ollama-header">
      <button
        type="button"
        class="ollama-tab"
        @click="togglePanel"
        :aria-expanded="panelAbierto ? 'true' : 'false'"
        aria-controls="ollamaBody"
        title="Mostrar / Ocultar asistente"
      >
        Asistente virtual
        <span class="tab-icon">{{ panelAbierto ? "▾" : "▸" }}</span>
      </button>
    </div>

    <!-- ✅ CUERPO (se muestra/oculta) -->
    <div id="ollamaBody" v-show="panelAbierto" class="ollama-body">
      <!-- Campo de texto -->
      <div class="input-group">
        <input
          v-model="query"
          type="text"
          placeholder="Hola, ¿en qué puedo ayudarte?"
          @keyup.enter="generarRespuesta"
          :disabled="loading"
        />

        <button
          @click="generarRespuesta"
          :disabled="loading || !query.trim()"
          class="btn-generar"
        >
          {{ loading ? "Generando..." : "Generar Respuesta" }}
        </button>

        <button type="button" @click="limpiarChat" class="btn-limpiar">
          Limpiar
        </button>
      </div>

      <!-- Chat -->
      <div class="chat-container" ref="chatContainer">
        <div
          v-for="(msg, index) in chatHistory"
          :key="index"
          class="message"
          :style="{
            display: 'flex',
            justifyContent: msg.from === 'user' ? 'flex-end' : 'flex-start',
            margin: '6px 0'
          }"
        >
          <div
            :class="[
              'message-bubble',
              { 'user-message': msg.from === 'user', 'bot-message': msg.from === 'bot' }
            ]"
          >
            <div v-if="msg.pending" class="typing">
              <span class="typing-text">Pensando</span>
              <span class="dot"></span>
              <span class="dot"></span>
              <span class="dot"></span>
            </div>

            <div
              v-else
              class="msg-text"
              v-html="formatText(msg.text || '')"
            ></div>
          </div>
        </div>
      </div>

      <!-- Error -->
      <div v-if="error" class="error-message">
        <p>{{ error }}</p>
      </div>
    </div>
  </div>
</template>

<script>
import { enviarMensajeFachada } from "../client/Ollama.js";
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
      model: "llama3.1:8b",

      // ✅ controlar mostrar/ocultar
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

      // si se abre, baja al final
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
        let responseText = await enviarMensajeFachada(
          [{ role: "user", content: prompt }],
          this.model
        );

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
/* =========================================================
   PANEL SERIO (tesis)
========================================================= */
.ollama-component{
  width: 100%;
  box-sizing: border-box;
  border-radius: 18px;
  border: 1.5px solid rgba(37, 99, 235, 0.18);
  background: rgba(255, 255, 255, 0.96);
  box-shadow:
    0 12px 28px rgba(15, 23, 42, 0.06),
    0 1px 0 rgba(255, 255, 255, 0.7) inset;
  padding: 14px;
}

/* ✅ Header con pestaña alineada a la izquierda */
.ollama-header{
  display: flex;
  justify-content: flex-start;
  align-items: center;
  margin-bottom: 10px;
}

/* ✅ Pestaña: tamaño del texto, sin degradado */
.ollama-tab{
  -webkit-appearance: none;
  appearance: none;

  display: inline-flex;
  align-items: center;
  gap: 8px;

  padding: 8px 12px;
  border-radius: 12px;
  border: 1px solid rgba(37, 99, 235, 0.30);

  background: rgba(37, 99, 235, 0.12); /* azul bajito */
  color: #1d4ed8;

  font-weight: 800;
  font-size: 0.98rem;
  letter-spacing: 0.2px;

  cursor: pointer;
  user-select: none;
  transition: background-color .15s ease, transform .06s ease, border-color .15s ease;
}

.ollama-tab:hover{
  background: rgba(37, 99, 235, 0.16);
  border-color: rgba(37, 99, 235, 0.38);
}

.ollama-tab:active{
  transform: translateY(1px);
}

.ollama-tab:focus-visible{
  outline: 3px solid rgba(37, 99, 235, 0.18);
  outline-offset: 3px;
}

.tab-icon{
  font-size: 1.05rem;
  line-height: 1;
  opacity: 0.95;
}

/* cuerpo */
.ollama-body{
  padding-top: 4px;
}

/* =========================
   INPUT + BOTONES
========================= */
.input-group{
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  width: 100%;
  align-items: center;
}

.input-group input{
  flex: 1;
  min-width: 260px;
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid rgba(148, 163, 184, 0.55);
  background: #fff;
  color: #0f172a;
  font-size: 0.95rem;
}

.input-group input:focus{
  outline: none;
  border-color: rgb(37, 99, 235);
  box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.16);
}

/* BotonGenerar Respuesta(principal) */
button.btn-generar{
  -webkit-appearance: none;
  appearance: none;
  padding: 12.2px 18px;
  border-radius: 12px;
  border: 2px solid transparent;
  background: #2563eb;
  color: #fff;
  cursor: pointer;
  font-weight: 700;
  white-space: nowrap;
  box-shadow: 0 10px 18px rgba(37, 99, 235, 0.22);
  transition: transform .06s ease, filter .18s ease, box-shadow .18s ease, opacity .18s ease;
}

button.btn-generar:hover:not(:disabled){
  filter: brightness(0.96);
  box-shadow: 0 14px 26px rgba(37, 99, 235, 0.26);
}
button.btn-generar:active{ transform: translateY(1px); }
button.btn-generar:disabled{
  opacity: .65;
  cursor: not-allowed;
  box-shadow: none;
}

/* Limpiar (outline) */
button.btn-limpiar{
  -webkit-appearance: none;
  appearance: none;
  padding: 12.2px 18px;
  border-radius: 12px;
  background: #fff;
  border: 2px solid rgba(37, 99, 235, 0.85);
  color: #2563eb;
  cursor: pointer;
  font-weight: 700;
  white-space: nowrap;
  transition: background-color .18s ease, color .18s ease, transform .06s ease, opacity .18s ease;
}

button.btn-limpiar:hover:not(:disabled){
  background: rgba(37, 99, 235, 0.10);
  color: #1d4ed8;
}
button.btn-limpiar:active{ transform: translateY(1px); }
button.btn-limpiar:disabled{ opacity: .65; cursor: not-allowed; }

button.btn-limpiar:focus-visible{
  outline: 3px solid rgba(37, 99, 235, 0.25);
  outline-offset: 3px;
}

/* =========================
   CHAT
========================= */
.chat-container{
  margin-top: 16px;
  max-height: 350px;
  min-height: 130px;
  overflow-y: auto;
  padding: 14px;
  border-radius: 12px;
  border: 1px solid rgba(37, 99, 235, 0.18);
  background: rgba(239, 246, 255, 0.55);
}

.message-bubble{
  display: inline-block;
  width: fit-content;
  max-width: 75%;
  text-align: left;
  padding: 10px 12px;
  border-radius: 14px;
  word-break: break-word;
}

.user-message{
  background: #ffffff;
  border: 1px solid rgba(37, 99, 235, 0.20);
  color: #0f172a;
}

.bot-message{
  background: #f1f5f9;
  border: 1px solid rgba(148, 163, 184, 0.45);
  color: #0f172a;
}

.msg-text{ line-height: 1.35; }

/* Error */
.error-message{
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #fee2e2;
  color: #991b1b;
  border: 1px solid rgba(220, 38, 38, 0.25);
}

/* Typing */
.typing{ display: inline-flex; align-items: center; gap: 6px; }
.typing-text{ font-weight: 700; color: #334155; }
.dot{
  width: 7px; height: 7px;
  border-radius: 50%;
  background: #64748b;
  opacity: .55;
  animation: bounce 1.1s infinite ease-in-out;
}
.dot:nth-child(2){ animation-delay: .15s; }
.dot:nth-child(3){ animation-delay: .3s; }
.dot:nth-child(4){ animation-delay: .45s; }

@keyframes bounce{
  0%,80%,100%{ transform: translateY(0); opacity: .4; }
  40%{ transform: translateY(-4px); opacity: 1; }
}

/* Responsive */
@media (max-width: 480px){
  .input-group{ flex-direction: column; align-items: stretch; }
  .input-group input{ min-width: unset; width: 100%; }
  button.btn-generar, button.btn-limpiar{ width: 100%; }
}
</style>