<template>
  <div class="historial-page">
    <header class="historial-header">
      <h1>Historial</h1>
      <p class="subtitulo">
        Aquí verás los recursos que abriste, tanto internos como desde OpenAlex.
      </p>
    </header>

    <!-- Estados -->
    <div v-if="errorMsg" class="mensaje-error">
      {{ errorMsg }}
    </div>

    <div v-else-if="loading && items.length === 0" class="texto-vacio">
      Cargando historial...
    </div>

    <div v-else-if="!loading && items.length === 0" class="texto-vacio">
      Aún no tienes historial. Abre un recurso y aparecerá aquí.
    </div>

    <!-- Lista -->
    <ul v-else class="lista-historial">
      <li v-for="(it, idx) in items" :key="keyItem(it, idx)" class="card-item">
        <div class="card-top">
          <div
            class="badge"
            :class="it.fuente === 'OPENALEX' ? 'badge-external' : 'badge-internal'"
          >
            {{ it.fuente || "INTERNO" }}
          </div>

          <div class="fecha">
            {{ formatearFecha(it.fecha) }}
          </div>
        </div>

        <h3 class="titulo">{{ it.titulo || "Sin título" }}</h3>

        <p class="meta">
          <span v-if="it.anio">{{ it.anio }}</span>
          <span v-if="it.tipo"> • {{ it.tipo }}</span>
          <span v-if="it.nivel"> • {{ it.nivel }}</span>
        </p>

        <div class="acciones">
          <button
            class="btn"
            :disabled="!it.url"
            @click="abrirUrl(it.url)"
            :title="it.fuente === 'OPENALEX' ? 'Ver en OpenAlex' : 'Abrir recurso'"
          >
            {{ it.fuente === "OPENALEX" ? "Ver en OpenAlex" : "Abrir recurso" }}
          </button>
        </div>
      </li>
    </ul>

    <!-- Footer: cargar más -->
    <div class="footer">
      <button
        v-if="puedeCargarMas"
        class="btn-cargar"
        @click="cargarMas"
        :disabled="loadingMore"
      >
        {{ loadingMore ? "Cargando..." : "Cargar más" }}
      </button>

      <p v-else-if="items.length > 0" class="texto-vacio">
        No hay más resultados.
      </p>
    </div>
  </div>
</template>

<script>
import "../styles/Historial.css";
import { obtenerHistorialFachada } from "../client/HistoryClient.js";

const PAGE_SIZE = 12;

export default {
  name: "HistorialComponente",

  data() {
    return {
      // ✅ se resuelve en mounted() desde "sesión"
      usuarioId: null,

      items: [],
      total: 0,
      page: 0,

      loading: false,
      loadingMore: false,
      errorMsg: "",
    };
  },

  computed: {
    puedeCargarMas() {
      return this.items.length < this.total;
    },
  },

  methods: {
    resolverUsuarioId() {
      // ✅ Opción 1 (recomendada): guardas el usuarioId al hacer login
      const fromStorage = localStorage.getItem("usuarioId");

      // ✅ Opción 2: si lo mandas por ruta: /historial/:usuarioId
      const fromRoute = this.$route?.params?.usuarioId;

      const id = Number(fromStorage || fromRoute || 1); // fallback temporal
      this.usuarioId = Number.isFinite(id) ? id : 1;
    },

    keyItem(it, idx) {
      const base = `${it?.fuente || ""}|${it?.url || ""}|${it?.fecha || ""}|${it?.titulo || ""}`;
      return base !== "|||" ? base : String(idx);
    },

    async cargarPrimeraPagina() {
      this.page = 0;
      this.items = [];
      this.total = 0;
      await this.fetchPage({ reset: true });
    },

    async cargarMas() {
      if (this.loadingMore || !this.puedeCargarMas) return;
      this.page += 1;
      await this.fetchPage({ reset: false });
    },

    async fetchPage({ reset }) {
      try {
        if (reset) this.loading = true;
        else this.loadingMore = true;

        this.errorMsg = "";

        const data = await obtenerHistorialFachada(this.usuarioId, this.page, PAGE_SIZE);

        const nuevos = Array.isArray(data?.items) ? data.items : [];
        this.total = Number(data?.total ?? 0);

        // ✅ Evita duplicados si backend repite
        const key = (x) =>
          `${x?.fuente || ""}-${x?.url || ""}-${x?.fecha || ""}-${x?.titulo || ""}`;
        const existentes = new Set(this.items.map(key));

        for (const n of nuevos) {
          const k = key(n);
          if (!existentes.has(k)) {
            this.items.push(n);
            existentes.add(k);
          }
        }
      } catch (e) {
        console.error(e);
        this.errorMsg =
          "No se pudo cargar el historial. Revisa que el backend esté levantado y que el endpoint /api/historial/usuario/{id} funcione.";
      } finally {
        this.loading = false;
        this.loadingMore = false;
      }
    },

    abrirUrl(url) {
      if (!url) return;
      window.open(url, "_blank", "noopener");
    },

    formatearFecha(fecha) {
      if (!fecha) return "";
      try {
        const d = new Date(fecha);
        if (Number.isNaN(d.getTime())) return String(fecha);
        return d.toLocaleString();
      } catch (e) {
        return String(fecha);
      }
    },
  },

  mounted() {
    this.resolverUsuarioId();
    this.cargarPrimeraPagina();
  },
};
</script>