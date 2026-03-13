<template>
  <div class="casillero-page">
    <main class="page-wrap" :class="{ 'with-sidebar': menuAbierto }">
      <div class="casillero-container">
        <header class="casillero-header">
          <h1 class="titulo-principal casillero-titulo">Casillero</h1>

          <p class="subtitulo casillero-info">
            Semestre: <b>{{ semestre }}</b> • Materia ID: <b>{{ materiaId }}</b> • Guardados:
            <b>{{ items.length }}</b>
          </p>
        </header>

        <div v-if="errorMsg" class="mensaje-error">{{ errorMsg }}</div>

        <div v-else-if="loading" class="texto-vacio">Cargando guardados...</div>

        <div v-else-if="items.length === 0" class="texto-vacio">
          Aún no tienes investigaciones guardadas en esta materia.
        </div>

        <ul v-else class="casillero-lista">
          <li v-for="(it, idx) in items" :key="keyItem(it, idx)" class="card-item">
            <div class="card-top">
              <div
                class="badge"
                :class="it.fuente === 'OPENALEX' ? 'badge-external' : 'badge-internal'"
              >
                {{ it.fuente || "INTERNO" }}
              </div>

              <div class="card-top-right">
                <div v-if="it.fecha" class="fecha">
                  {{ formatearHora(it.fecha) }}
                </div>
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
              <button
                class="btn"
                :disabled="!obtenerDestinoInvestigacion(it)"
                @click="abrirInvestigacionSeguro(it)"
                title="Ver recurso"
              >
                Ver recurso
              </button>

              <button
                class="btn btn-suave"
                :disabled="deletingIds.has(it.id)"
                @click="eliminarDeCasillero(it)"
                title="Quitar de tu ruta"
              >
                {{ deletingIds.has(it.id) ? "Quitando..." : "Eliminar" }}
              </button>
            </div>
          </li>
        </ul>
      </div>
    </main>
  </div>
</template>

<script>
import axios from "axios";
import { getUsuarioSesion } from "../client/UserClient.js";
import {
  listarRutaPorSemestreMateriaFachada,
  eliminarUnoFachada,
} from "../client/UserResourceClient.js";
import "../styles/global.css";
import "../styles/Casillero.css";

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

    keyItem(it, idx) {
      const base = `${it?.fuente || ""}|${it?.url || ""}|${it?.fecha || ""}|${it?.titulo || ""}`;
      return base !== "|||" ? base : String(idx);
    },

    resumenCorto(t) {
      if (!t) return "";
      return t.length > 220 ? `${t.slice(0, 220)}...` : t;
    },

    formatearHora(fecha) {
      if (!fecha) return "";
      try {
        const d = new Date(fecha);
        if (Number.isNaN(d.getTime())) return "";
        return d.toLocaleTimeString("es-EC", {
          hour: "2-digit",
          minute: "2-digit",
        });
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
      const mime = String(
        recurso?.mimeType || recurso?.contentType || ""
      ).toLowerCase();

      if (mime === "application/pdf") return true;
      if (u.endsWith(".pdf")) return true;
      if (u.includes(".pdf?") || u.includes(".pdf#")) return true;

      return false;
    },

    construirUrlInvestigacion(r) {
      const raw =
        r?.url ||
        r?.rec_url ||
        r?.landingUrl ||
        r?.webUrl ||
        r?.urlOpenAlex ||
        r?.openalexUrl ||
        r?.oa_url ||
        null;

      if (raw && String(raw).trim()) return raw;

      const urlArchivoRaw =
        r?.urlArchivo ||
        r?.url_archivo ||
        r?.pdfUrl ||
        r?.rec_url_archivo ||
        r?.archivoUrl ||
        null;

      if (urlArchivoRaw && String(urlArchivoRaw).trim()) return urlArchivoRaw;

      const openalexId = r?.openalexId || r?.openalex_id || null;
      if (openalexId) return `https://openalex.org/${openalexId}`;

      const doiRaw = r?.doi || r?.rec_doi || null;
      if (!doiRaw) return null;

      const doi = String(doiRaw).replace(/^doi:\s*/i, "").trim();
      if (!doi) return null;

      if (doi.startsWith("http://") || doi.startsWith("https://")) return doi;
      return `https://doi.org/${doi}`;
    },

    normalizarItem({ recurso, rel }) {
      const urlArchivoRaw =
        recurso?.urlArchivo ||
        recurso?.url_archivo ||
        recurso?.pdfUrl ||
        recurso?.rec_url_archivo ||
        recurso?.archivoUrl ||
        null;

      const urlPdf = this.esPdfUrl(urlArchivoRaw, recurso) ? urlArchivoRaw : null;

      let url = this.construirUrlInvestigacion(recurso);
      if (!url && urlPdf) url = urlPdf;

      const titulo =
        recurso?.titulo ||
        recurso?.rec_titulo ||
        recurso?.title ||
        recurso?.nombre ||
        null;

      const anio =
        recurso?.anio ||
        recurso?.year ||
        recurso?.publicationYear ||
        null;

      const tipo = recurso?.tipo || recurso?.type || null;
      const nivel = recurso?.nivel || recurso?.level || null;
      const resumen = recurso?.resumen || recurso?.abstract || null;

      const fecha =
        rel?.fecha ||
        rel?.createdAt ||
        rel?.created_at ||
        recurso?.fecha ||
        recurso?.createdAt ||
        null;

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
        urlPdf,
      };
    },

    obtenerDestinoInvestigacion(item) {
      return item?.url || item?.urlPdf || null;
    },

    async abrirInvestigacionSeguro(item) {
      const destino = this.obtenerDestinoInvestigacion(item);

      if (!destino) {
        alert("Paper no encontrado");
        return;
      }

      const popup = window.open("about:blank", "_blank");

      if (!popup) {
        alert("Paper no encontrado");
        return;
      }

      popup.location.href = destino;

      setTimeout(() => {
        try {
          const sameOrigin = popup.location.origin === window.location.origin;
          const path = popup.location.pathname || "";

          if (
            sameOrigin &&
            (
              path === "/" ||
              path === "/home" ||
              path === "/login" ||
              path.includes("/home") ||
              path.includes("/login") ||
              path.includes("/principal")
            )
          ) {
            popup.close();
            alert("Paper no encontrado");
          }
        } catch {
          // Si el recurso abre en otro dominio o PDF, no hacemos nada
        }
      }, 1500);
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

        const rels = await listarRutaPorSemestreMateriaFachada(
          this.usuarioId,
          this.semestre,
          this.materiaId
        );

        const relList = Array.isArray(rels) ? rels : [];
        const ids = relList.map((x) => x?.recursoId).filter((id) => id != null);

        if (ids.length === 0) return;

        const uniqueIds = Array.from(new Set(ids));

        const relMap = new Map();
        relList.forEach((r) => {
          if (r?.recursoId != null) relMap.set(r.recursoId, r);
        });

        const recursos = await Promise.all(
          uniqueIds.map(async (id) => {
            try {
              const { data } = await axios.get(`${API_RECURSOS}/${id}`);
              return data;
            } catch (e) {
              console.error(
                "No se pudo traer recurso:",
                id,
                e?.response?.status,
                e?.response?.data
              );
              return null;
            }
          })
        );

        const out = [];
        for (const r of recursos.filter(Boolean)) {
          const rid = r?.id ?? r?.rec_id ?? r?.recursoId;
          out.push(this.normalizarItem({ recurso: r, rel: relMap.get(rid) }));
        }

        out.sort(
          (a, b) =>
            (new Date(b?.fecha).getTime() || 0) -
            (new Date(a?.fecha).getTime() || 0)
        );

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

      const ok = confirm("¿Quitar este recurso de tu casillero?");
      if (!ok) return;

      this.deletingIds.add(it.id);
      this.deletingIds = new Set(this.deletingIds);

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
        alert("No se pudo quitar el recurso. Revisa consola / backend.");
      } finally {
        this.deletingIds.delete(it.id);
        this.deletingIds = new Set(this.deletingIds);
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