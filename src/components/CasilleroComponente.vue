<template>
  <div class="casillero-page">
    <button class="menu-btn" @click="toggleMenu" aria-label="Abrir menú">☰</button>

    <div v-if="menuAbierto" class="overlay" @click="cerrarMenu"></div>

    <aside :class="['sidebar', { open: menuAbierto }]" aria-label="Menú lateral">
      <nav class="menu-content">
        <router-link to="/home">Inicio</router-link>
        <router-link to="/ruta-aprendizaje">Ruta de aprendizaje</router-link>
        <router-link to="/historial">Historial</router-link>
        <router-link to="/informacion">Información</router-link>
        <router-link to="/contacto">Contacto</router-link>
      </nav>
    </aside>

    <header class="casillero-header">
      <h1>Casillero</h1>
      <p class="subtitulo">Investigaciones guardadas en tu Ruta (por semestre y materia).</p>
      <p class="subtitulo" style="margin-top:6px;">
        Semestre: <b>{{ semestre }}</b> • Materia ID: <b>{{ materiaId }}</b> • Guardados:
        <b>{{ items.length }}</b>
      </p>
    </header>

    <div v-if="errorMsg" class="mensaje-error">{{ errorMsg }}</div>

    <div v-else-if="loading" class="texto-vacio">Cargando guardados...</div>

    <div v-else-if="items.length === 0" class="texto-vacio">
      Aún no tienes investigaciones guardadas en esta materia.
    </div>

    <!-- ✅ reutiliza estilos de Historial: card-item, badge, titulo, meta, acciones, btn -->
    <ul v-else class="lista-historial">
      <li v-for="(it, idx) in items" :key="keyItem(it, idx)" class="card-item">
        <div class="card-top">
          <div
            class="badge"
            :class="it.fuente === 'OPENALEX' ? 'badge-external' : 'badge-internal'"
          >
            {{ it.fuente || "INTERNO" }}
          </div>

          <!-- icono como tu screenshot (solo si tiene url) -->
          <button
            v-if="it.url"
            class="icon-link"
            @click="abrirUrl(it.url)"
            title="Abrir investigación"
            aria-label="Abrir investigación"
          >
            🌐
          </button>

          <div v-if="it.fecha" class="fecha">
            {{ formatearHora(it.fecha) }}
          </div>
        </div>

        <h3 class="titulo">{{ it.titulo || "Sin título" }}</h3>

        <p class="meta">
          <span v-if="it.anio">{{ it.anio }}</span>
          <span v-if="it.tipo"> • {{ it.tipo }}</span>
          <span v-if="it.nivel"> • {{ it.nivel }}</span>
        </p>

        <p v-if="it.resumen" class="resumen">
          {{ resumenCorto(it.resumen) }}
        </p>

        <div class="acciones">
          <!-- ✅ Botón principal igual que Historial -->
          <button
            v-if="it.url"
            class="btn"
            @click="abrirUrl(it.url)"
            :title="it.fuente === 'OPENALEX' ? 'Ver en OpenAlex' : 'Abrir investigación'"
          >
            {{ it.fuente === "OPENALEX" ? "Ver en OpenAlex" : "Abrir recurso" }}
          </button>

          <!-- ✅ SOLO aparece si existe PDF -->
          <button v-if="it.urlPdf" class="btn" @click="abrirUrl(it.urlPdf)">
            Ver PDF
          </button>

          <button
            class="btn btn-danger"
            :disabled="deletingIds.has(it.id)"
            @click="eliminarDeCasillero(it)"
            title="Quitar de tu ruta"
          >
            {{ deletingIds.has(it.id) ? "Eliminando..." : "Eliminar" }}
          </button>

          <button
            class="btn"
            @click="verInvestigacion(it)"
            title="Ver detalles de la investigación"
          >
            Ver Investigación
          </button>
        </div>
      </li>
    </ul>
  </div>
</template>

<script>
import "../styles/Historial.css";
import axios from "axios";
import { getUsuarioSesion } from "../client/UserClient.js";
import {
  listarRutaPorSemestreMateriaFachada,
  eliminarUnoFachada,
} from "../client/UserResourceClient.js";

const API_RECURSOS = "http://localhost:8080/api/recursos";

export default {
  name: "CasilleroPage",

  data() {
    return {
      menuAbierto: false,

      usuarioId: null,
      semestre: "",
      materiaId: null,

      items: [],
      loading: false,
      errorMsg: "",

      deletingIds: new Set(),
    };
  },

  watch: {
    "$route.query": {
      handler() {
        this.resolverParams();
        this.cargar();
      },
      deep: true,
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
      const u = getUsuarioSesion();
      const uid = u?.id ?? u?.usu_id;
      if (!uid) return null;
      this.usuarioId = Number(uid);
      return this.usuarioId;
    },

    resolverParams() {
      this.semestre = String(this.$route.query.semestre || "");
      const mid = this.$route.query.materiaId ?? this.$route.query.materialId;
      this.materiaId = Number(mid || 0);
    },

    // ✅ igual estilo Historial: llave robusta
    keyItem(it, idx) {
      const base = `${it?.fuente || ""}|${it?.url || ""}|${it?.fecha || ""}|${it?.titulo || ""}`;
      return base !== "|||" ? base : String(idx);
    },

    resumenCorto(t) {
      if (!t) return "";
      return t.length > 220 ? t.slice(0, 220) + "..." : t;
    },

    abrirUrl(url) {
      if (!url) return;
      window.open(url, "_blank", "noopener");
    },

    formatearHora(fecha) {
      if (!fecha) return "";
      try {
        const d = new Date(fecha);
        if (Number.isNaN(d.getTime())) return "";
        return d.toLocaleTimeString("es-EC", { hour: "2-digit", minute: "2-digit" });
      } catch {
        return "";
      }
    },

    esOpenAlex(url) {
      const u = String(url || "").toLowerCase();
      return u.includes("openalex.org");
    },

    esPdfUrl(url, recurso = null) {
      if (!url) return false;
      const u = String(url).toLowerCase().trim();
      const mime = String(recurso?.mimeType || recurso?.contentType || "").toLowerCase();

      if (mime === "application/pdf") return true;
      if (u.endsWith(".pdf")) return true;
      if (u.includes(".pdf?") || u.includes(".pdf#")) return true;

      return false;
    },

    construirUrlInvestigacion(r) {
      // lo que tengas como url “principal” de la investigación
      const raw =
        r?.url ||
        r?.rec_url ||
        r?.landingUrl ||
        r?.webUrl ||
        r?.urlOpenAlex ||
        r?.openalexUrl ||
        r?.oa_url ||
        null;

      if (raw) return raw;

      // openalexId tipo Wxxxx
      const openalexId = r?.openalexId || r?.openalex_id || null;
      if (openalexId) return `https://openalex.org/${openalexId}`;

      // DOI
      const doiRaw = r?.doi || r?.rec_doi || null;
      if (!doiRaw) return null;
      const doi = String(doiRaw).replace(/^doi:\s*/i, "").trim();
      if (!doi) return null;
      if (doi.startsWith("http://") || doi.startsWith("https://")) return doi;
      return `https://doi.org/${doi}`;
    },

    // ✅ NORMALIZADOR: deja el item con la MISMA estructura que Historial
    normalizarItem({ recurso, rel }) {
      const url = this.construirUrlInvestigacion(recurso);

      const urlArchivoRaw =
        recurso?.urlArchivo ||
        recurso?.url_archivo ||
        recurso?.pdfUrl ||
        recurso?.rec_url_archivo ||
        recurso?.archivoUrl ||
        null;

      const urlPdf = this.esPdfUrl(urlArchivoRaw, recurso) ? urlArchivoRaw : null;

      const titulo = recurso?.titulo || recurso?.rec_titulo || recurso?.title || recurso?.nombre || null;
      const anio = recurso?.anio || recurso?.year || recurso?.publicationYear || null;
      const tipo = recurso?.tipo || recurso?.type || null;
      const nivel = recurso?.nivel || recurso?.level || null;
      const resumen = recurso?.resumen || recurso?.abstract || null;

      // fecha: si la relación trae createdAt/fecha, úsala (sirve si luego quieres agrupar como Historial)
      const fecha =
        rel?.fecha ||
        rel?.createdAt ||
        rel?.created_at ||
        recurso?.fecha ||
        recurso?.createdAt ||
        null;

      // fuente: OPENALEX si url es openalex, caso contrario INTERNO
      const fuente =
        recurso?.fuente ||
        recurso?.rec_fuente ||
        (this.esOpenAlex(url) ? "OPENALEX" : "INTERNO");

      return {
        id: recurso?.id ?? recurso?.rec_id ?? recurso?.recursoId,
        fuente,
        url,
        fecha,
        titulo,
        anio,
        tipo,
        nivel,
        resumen,
        urlPdf, // extra para PDF
      };
    },

    async cargar() {
      try {
        this.loading = true;
        this.errorMsg = "";
        this.items = [];

        if (!this.usuarioId) {
          this.errorMsg = "No hay sesión activa. Inicia sesión nuevamente.";
          return;
        }
        if (!this.semestre || !this.materiaId) {
          this.errorMsg = "Faltan parámetros: semestre o materiaId.";
          return;
        }

        // 1) relaciones usuario-recurso (ideal: aquí viene la fecha guardado)
        const rels = await listarRutaPorSemestreMateriaFachada(
          this.usuarioId,
          this.semestre,
          this.materiaId
        );

        const relList = Array.isArray(rels) ? rels : [];

        const ids = relList.map((x) => x?.recursoId).filter((id) => id != null);
        if (ids.length === 0) return;

        const uniqueIds = Array.from(new Set(ids));

        // mapa rel por recursoId (para tomar fecha guardado)
        const relMap = new Map();
        relList.forEach((r) => {
          if (r?.recursoId != null) relMap.set(r.recursoId, r);
        });

        // 2) traer recursos
        const recursos = await Promise.all(
          uniqueIds.map(async (id) => {
            try {
              const { data } = await axios.get(`${API_RECURSOS}/${id}`);
              return data;
            } catch (e) {
              console.error("No se pudo traer recurso:", id, e?.response?.status, e?.response?.data);
              return null;
            }
          })
        );

        // 3) normalizar a la estructura de Historial
        const out = [];
        for (const r of recursos.filter(Boolean)) {
          const rid = r?.id ?? r?.rec_id ?? r?.recursoId;
          out.push(this.normalizarItem({ recurso: r, rel: relMap.get(rid) }));
        }

        // orden por fecha si existe (más reciente primero)
        out.sort((a, b) => (new Date(b?.fecha).getTime() || 0) - (new Date(a?.fecha).getTime() || 0));

        this.items = out;
      } catch (e) {
        console.error(e);
        const msg =
          e?.response?.data?.message ||
          e?.response?.data?.error ||
          e?.message ||
          "Error desconocido";
        this.errorMsg = `No se pudo cargar el casillero. ${msg}`;
      } finally {
        this.loading = false;
      }
    },

    async eliminarDeCasillero(it) {
      if (!it?.id) return;

      const ok = confirm("¿Eliminar este recurso de tu casillero/ruta?");
      if (!ok) return;

      this.deletingIds.add(it.id);

      try {
        await eliminarUnoFachada({
          usuarioId: this.usuarioId,
          recursoId: it.id,
          semestreId: this.semestre,
          materiaId: this.materiaId,
          tipo: "RUTA",
        });

        this.items = this.items.filter((x) => x.id !== it.id);
      } catch (e) {
        console.error("Error eliminando:", e?.response?.data || e.message || e);
        alert("No se pudo eliminar. Revisa consola / backend.");
      } finally {
        this.deletingIds.delete(it.id);
      }
    },

    verInvestigacion(item) {
      if (item.url) {
        alert(`URL de la investigación: ${item.url}`);
      } else {
        alert("No hay URL disponible para esta investigación.");
      }
    },
  },

  mounted() {
    const uid = this.resolverUsuarioId();
    if (!uid) {
      this.$router.push("/login");
      return;
    }
    this.resolverParams();
    this.cargar();
  },
};
</script>

<style scoped>
/* Botón del ícono 🌐 para parecerse a tu card */
.icon-link {
  border: 1px solid rgba(148, 163, 184, 0.45);
  background: rgba(248, 250, 252, 0.9);
  width: 34px;
  height: 34px;
  border-radius: 999px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
}

.icon-link:hover {
  background: rgba(239, 246, 255, 0.95);
}

.btn-danger {
  border: 1px solid #fecaca;
  background: #fff;
  color: #b91c1c;
}
.btn-danger:hover {
  background: #fee2e2;
}

/* opcional: resumen */
.resumen {
  margin: 0 0 0.9rem;
  font-size: 0.88rem;
  color: #334155;
  line-height: 1.35;
}
</style>