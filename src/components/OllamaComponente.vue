<template>
  <div class="ollama-component">
    <div class="ollama-header">
      <button type="button" class="ollama-tab" @click="togglePanel">
        Asistente virtual
        <span class="tab-icon">{{ panelAbierto ? "▾" : "▸" }}</span>
      </button>
    </div>

    <div v-show="panelAbierto" class="ollama-body">
      <div class="input-group">
        <input
          v-model="query"
          type="text"
          placeholder="Hola, ¿en qué puedo ayudarte?"
          @keyup.enter="generarRespuestaNormal"
          :disabled="loading"
        />

        <button
          class="btn-generar"
          @click="generarRespuestaNormal"
          :disabled="loading || !query.trim()"
        >
          {{ loading && modoActual === "normal" ? "Generando..." : "Buscar" }}
        </button>

        <button
          class="btn-rapida"
          @click="generarRespuestaRapida"
          :disabled="loading || !query.trim()"
        >
          {{ loading && modoActual === "rapida" ? "Buscando..." : "Búsqueda rápida" }}
        </button>

        <button class="btn-limpiar" @click="limpiarChat">
          Limpiar
        </button>
      </div>

      <div class="height-tabs">
        <span class="height-tabs-label">Vista del chat</span>

        <button
          class="height-tab"
          type="button"
          @click="disminuirAltura"
          title="Reducir altura del chat"
        >
          Reducir
        </button>

        <button
          class="height-tab"
          type="button"
          @click="aumentarAltura"
          title="Ampliar altura del chat"
        >
          Ampliar
        </button>
      </div>

      <div
        class="chat-container"
        ref="chatContainer"
        :style="{ maxHeight: chatHeight + 'px' }"
      >
        <div
          v-for="(msg, index) in chatHistory"
          :key="index"
          class="message-row"
          :class="msg.from === 'user' ? 'from-user' : 'from-bot'"
        >
          <div
            class="message-bubble"
            :class="msg.from === 'user' ? 'user-message' : 'bot-message'"
          >
            <div v-if="msg.pending" class="typing">
              {{ modoActual === "rapida" ? "Generando respuesta rápida..." : "Pensando..." }}
            </div>

            <div
              v-else
              class="msg-text"
              v-html="formatText(msg.text)"
            ></div>
          </div>
        </div>
      </div>

      <div v-if="error" class="error-message">
        {{ error }}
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
      query: "",
      chatHistory: [],
      loading: false,
      error: "",
      model: "llama3.2:3b",
      panelAbierto: true,
      modoActual: "normal",
      storageKey: "ollamaChatHistory",
      chatHeight: 420,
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
      this.chatHistory = [];
    }

    this.chatHistory = this.chatHistory.map((m) => ({
      ...m,
      pending: false,
    }));

    this.$nextTick(() => this.scrollToBottom());
  },

  methods: {
    togglePanel() {
      this.panelAbierto = !this.panelAbierto;
      if (this.panelAbierto) {
        this.$nextTick(() => this.scrollToBottom());
      }
    },

    aumentarAltura() {
      if (this.chatHeight < 1200) {
        this.chatHeight += 120;
      }
      this.$nextTick(() => this.scrollToBottom());
    },

    disminuirAltura() {
      if (this.chatHeight > 220) {
        this.chatHeight -= 120;
      }
      this.$nextTick(() => this.scrollToBottom());
    },

    generarRespuestaNormal() {
      this.generarRespuesta("normal");
    },

    generarRespuestaRapida() {
      this.generarRespuesta("rapida");
    },

    async generarRespuesta(modo) {
      if (!this.query.trim() || this.loading) return;

      this.modoActual = modo;
      this.error = "";

      const preguntaOriginal = this.query.trim();

      const prompt =
        modo === "rapida"
          ? `Responde de forma breve, directa y académica. Máximo 5 líneas. Evita explicaciones largas. Pregunta: ${preguntaOriginal}`
          : preguntaOriginal;

      this.chatHistory.push({
        from: "user",
        text: preguntaOriginal,
      });

      const pendingIndex = this.chatHistory.length;

      this.chatHistory.push({
        from: "bot",
        text: "",
        pending: true,
      });

      this.query = "";
      this.loading = true;
      this.persistirHistorial();

      this.$nextTick(() => this.scrollToBottom());

      try {
        let respuesta = await enviarMensajeFachada(
          [{ role: "user", content: prompt }],
          this.model
        );

        if (!respuesta || String(respuesta).trim() === "") {
          respuesta = "No se recibió respuesta del asistente.";
        }

        this.chatHistory[pendingIndex].text = respuesta;
        this.chatHistory[pendingIndex].pending = false;
      } catch (e) {
        console.error("Error en Ollama:", e);
        this.error = "Error al conectar con el asistente virtual.";
        this.chatHistory[pendingIndex].text =
          "No se pudo generar la respuesta. Verifica que el backend y Ollama estén activos.";
        this.chatHistory[pendingIndex].pending = false;
      } finally {
        this.loading = false;
        this.modoActual = "normal";
        this.persistirHistorial();
        this.$nextTick(() => this.scrollToBottom());
      }
    },

    limpiarChat() {
      this.chatHistory = [];
      this.error = "";
      localStorage.removeItem(this.storageKey);
    },

    persistirHistorial() {
      localStorage.setItem(this.storageKey, JSON.stringify(this.chatHistory));
    },

    scrollToBottom() {
      const el = this.$refs.chatContainer;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    },

    formatText(text) {
      return String(text || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\n/g, "<br>");
    },
  },
};
</script>

<style scoped>
.ollama-component {
  width: 100%;
  border: 1px solid rgba(0, 118, 189, 0.35);
  border-radius: 22px;
  padding: 18px;
  background: rgba(255, 255, 255, 0.55);
}

.ollama-header {
  margin-bottom: 12px;
}

.ollama-tab {
  padding: 10px 18px;
  border-radius: 12px;
  border: 1px solid #8fc5ec;
  background: #ffffff;
  color: #0076BD;
  font-weight: 900;
  cursor: pointer;
}

.tab-icon {
  margin-left: 8px;
}

.input-group {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
}

.input-group input {
  flex: 1;
  min-width: 280px;
  height: 44px;
  padding: 0 16px;
  border-radius: 12px;
  border: 1px solid #bfd5ea;
  outline: none;
}

.btn-generar,
.btn-rapida,
.btn-limpiar {
  height: 42px;
  padding: 0 18px;
  border-radius: 12px;
  font-weight: 900;
  cursor: pointer;
}

.btn-generar {
  border: none;
  background: linear-gradient(180deg, #0B84CE 0%, #0076BD 100%);
  color: #ffffff;
}

.btn-rapida {
  border: 1px solid #0ea5e9;
  background: #e0f2fe;
  color: #075985;
}

.btn-limpiar {
  border: 1px solid #0076BD;
  background: #ffffff;
  color: #0076BD;
}

button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* PESTAÑITAS DISCRETAS */
.height-tabs {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 0;
  margin-top: 12px;
  margin-bottom: -1px;
}

.height-tabs-label {
  font-size: 12px;
  font-weight: 700;
  color: #64748b;
  margin-right: 8px;
}

.height-tab {
  height: 30px;
  padding: 0 12px;
  border: 1px solid #bfd5ea;
  background: #f8fbff;
  color: #0076BD;
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
}

.height-tab:first-of-type {
  border-radius: 10px 0 0 0;
}

.height-tab:last-of-type {
  border-left: none;
  border-radius: 0 10px 0 0;
}

.height-tab:hover {
  background: #eaf6ff;
}

.chat-container {
  margin-top: 0;
  max-height: 420px;
  overflow-y: auto;
  padding: 12px;
  border-radius: 14px 0 14px 14px;
  border: 1px solid #bfd5ea;
  background: #ffffff;
}

.message-row {
  display: flex;
  margin-bottom: 12px;
}

.from-user {
  justify-content: flex-end;
}

.from-bot {
  justify-content: flex-start;
}

.message-bubble {
  max-width: 85%;
  padding: 12px 16px;
  border-radius: 14px;
  line-height: 1.5;
}

.user-message {
  background: #0076BD;
  color: #ffffff;
}

.bot-message {
  background: #dff2ff;
  color: #0f172a;
  border: 1px solid #9bd7f5;
}

.typing {
  font-style: italic;
  color: #475569;
}

.error-message {
  margin-top: 12px;
  padding: 10px 14px;
  border-radius: 10px;
  background: #fee2e2;
  color: #b91c1c;
  font-weight: 700;
}

@media (max-width: 768px) {
  .input-group {
    flex-direction: column;
    align-items: stretch;
  }

  .input-group input,
  .btn-generar,
  .btn-rapida,
  .btn-limpiar {
    width: 100%;
  }

  .height-tabs {
    justify-content: center;
  }
}
</style>