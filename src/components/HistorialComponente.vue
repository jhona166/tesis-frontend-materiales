<template>
  <div class="historial-page">
    <button class="menu-btn" @click="toggleMenu" aria-label="Abrir menú">☰</button>

    <!-- Overlay -->
    <div v-if="menuAbierto" class="overlay" @click="cerrarMenu"></div>

    <!-- Menú Lateral -->
    <aside :class="['sidebar', { open: menuAbierto }]" aria-label="Menú lateral">
      <nav class="menu-content">
        <router-link to="/home">Inicio</router-link>
        <router-link to="/ruta-aprendizaje">Ruta de aprendizaje</router-link>
        <router-link to="/historial">Historial</router-link>
        <router-link to="/informacion">Información</router-link>
        <router-link to="/contacto">Contacto</router-link>
      </nav>
    </aside>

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

    <!-- ✅ Grupos por fecha -->
    <div v-else class="grupos-historial">
      <section
        v-for="(g, gidx) in gruposPorFecha"
        :key="g.key || String(gidx)"
        class="grupo-fecha"
      >
        <h2 class="fecha-encabezado">{{ g.label }}</h2>

        <ul class="lista-historial">
          <li v-for="(it, idx) in g.items" :key="keyItem(it, idx)" class="card-item">
            <div class="card-top">
              <div
                class="badge"
                :class="it.fuente === 'OPENALEX' ? 'badge-external' : 'badge-internal'"
              >
                {{ it.fuente || "INTERNO" }}
              </div>

              <!-- ✅ solo hora (la fecha ya está como encabezado del grupo) -->
              <div class="fecha">
                {{ formatearHora(it.fecha) }}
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
      </section>
    </div>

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
      menuAbierto: false,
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

    // ✅ Agrupa por día (YYYY-MM-DD) y genera encabezados de fecha
    gruposPorFecha() {
      const map = new Map();

      const getKey = (fecha) => {
        if (!fecha) return "SIN_FECHA";
        const d = new Date(fecha);
        if (Number.isNaN(d.getTime())) return "SIN_FECHA";
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return `${y}-${m}-${day}`;
      };

      for (const it of this.items) {
        const k = getKey(it?.fecha);
        if (!map.has(k)) map.set(k, []);
        map.get(k).push(it);
      }

      const parseKeyToDate = (k) => {
        if (k === "SIN_FECHA") return null;
        const d = new Date(`${k}T00:00:00`);
        return Number.isNaN(d.getTime()) ? null : d;
      };

      const groups = Array.from(map.entries()).map(([k, arr]) => {
        // ordenar items dentro del grupo (más reciente primero)
        const sortedItems = [...arr].sort((a, b) => {
          const da = new Date(a?.fecha);
          const db = new Date(b?.fecha);
          return (db?.getTime?.() || 0) - (da?.getTime?.() || 0);
        });

        const d = parseKeyToDate(k);
        const label =
          k === "SIN_FECHA"
            ? "Sin fecha"
            : d
            ? d.toLocaleDateString("es-EC", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })
            : "Sin fecha";

        return { key: k, label, items: sortedItems, dateObj: d };
      });

      // ordenar grupos (más reciente arriba; SIN_FECHA al final)
      groups.sort((a, b) => {
        if (!a.dateObj && !b.dateObj) return 0;
        if (!a.dateObj) return 1;
        if (!b.dateObj) return -1;
        return b.dateObj.getTime() - a.dateObj.getTime();
      });

      return groups;
    },
  },

  methods: {
    toggleMenu() {
      this.menuAbierto = !this.menuAbierto;
    },
    cerrarMenu() {
      this.menuAbierto = false;
    },

    resolverUsuarioId() {
      const fromStorage = localStorage.getItem("usuarioId");
      const fromRoute = this.$route?.params?.usuarioId;

      const id = Number(fromStorage || fromRoute || 1);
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

    // ✅ Hora (para mostrar en la tarjeta)
    formatearHora(fecha) {
      if (!fecha) return "";
      try {
        const d = new Date(fecha);
        if (Number.isNaN(d.getTime())) return "";
        return d.toLocaleTimeString("es-EC", { hour: "2-digit", minute: "2-digit" });
      } catch (e) {
        return "";
      }
    },
  },

  mounted() {
    this.resolverUsuarioId();
    this.cargarPrimeraPagina();
  },
};
</script>