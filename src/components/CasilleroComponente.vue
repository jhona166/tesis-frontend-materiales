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
              <div class="badge"
                :class="String(it.fuente || '').toUpperCase() === 'OPENALEX' ? 'badge-external' : 'badge-internal'">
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
              <button class="btn" @click="abrirInvestigacionSeguro(it)" title="Ver recurso">
                Ver recurso
              </button>

              <button class="btn btn-suave" :disabled="deletingIds.has(it.id)" @click="eliminarDeCasillero(it)"
                title="Quitar de tu ruta">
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
import { http } from "../client/http";
import { getUsuarioSesion } from "../client/UserClient.js";
import {
  listarRutaPorSemestreMateriaFachada,
  eliminarUnoFachada,
} from "../client/UserResourceClient.js";
import "../styles/global.css";
import "../styles/Casillero.css";

const API_RECURSOS = "/recursos";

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
      const base = `${it?.id || ""}|${it?.fuente || ""}|${it?.url || ""}|${it?.fecha || ""}|${it?.titulo || ""}`;
      return base !== "||||" ? base : String(idx);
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

    limpiarDoi(doi) {
      if (!doi) return null;
      return String(doi)
        .replace(/^doi:\s*/i, "")
        .replace(/^https?:\/\/doi\.org\//i, "")
        .trim();
    },

    esUrlAbsoluta(url) {
      if (!url) return false;
      const u = String(url).trim().toLowerCase();
      return u.startsWith("http://") || u.startsWith("https://");
    },

    construirUrlInvestigacion(r) {
      const candidatos = [
        r?.url,
        r?.rec_url,
        r?.landingPageUrl,
        r?.landing_page_url,
        r?.landingUrl,
        r?.openalexUrl,
        r?.openalex_url,
        r?.urlOpenAlex,
      ].filter(Boolean);

      for (const c of candidatos) {
        if (this.esUrlAbsoluta(c)) return c;
      }

      const doiLimpio = this.limpiarDoi(r?.doi || r?.rec_doi);
      if (doiLimpio) {
        return `https://doi.org/${doiLimpio}`;
      }

      const pdfCandidatos = [
        r?.pdfUrl,
        r?.pdf_url,
        r?.urlPdf,
        r?.rec_pdf_url,
      ].filter(Boolean);

      for (const c of pdfCandidatos) {
        if (this.esUrlAbsoluta(c)) return c;
      }

      return null;
    },

    normalizarItem({ recurso, rel }) {
      const url = this.construirUrlInvestigacion(recurso);

      const urlPdf = [
        recurso?.pdfUrl,
        recurso?.pdf_url,
        recurso?.urlPdf,
        recurso?.rec_pdf_url,
      ].find(Boolean) || null;

      const urlArchivoRaw =
        recurso?.urlArchivo ||
        recurso?.url_archivo ||
        recurso?.rec_url_archivo ||
        null;

      let fuente =
        recurso?.fuente ||
        recurso?.rec_fuente ||
        null;

      // si tiene url externa válida, forzarlo visualmente a OPENALEX
      if (
        !fuente ||
        (
          String(fuente).trim().toUpperCase() === "INTERNO" &&
          (
            this.esUrlAbsoluta(url) ||
            this.esUrlAbsoluta(urlPdf)
          )
        )
      ) {
        fuente = "OPENALEX";
      }

      return {
        id: recurso?.id ?? recurso?.rec_id ?? recurso?.recursoId,
        fuente,
        url,
        urlPdf,
        urlArchivo: urlArchivoRaw,
        doi: recurso?.doi || recurso?.rec_doi || null,
        landingPageUrl:
          recurso?.landingPageUrl ||
          recurso?.landing_page_url ||
          recurso?.landingUrl ||
          null,
        openalexUrl:
          recurso?.openalexUrl ||
          recurso?.openalex_url ||
          recurso?.urlOpenAlex ||
          null,
        fecha:
          rel?.fecha ||
          rel?.createdAt ||
          rel?.created_at ||
          recurso?.fecha ||
          recurso?.createdAt ||
          null,
        titulo:
          recurso?.titulo ||
          recurso?.rec_titulo ||
          recurso?.title ||
          null,
        anio:
          recurso?.anio ||
          recurso?.year ||
          recurso?.publicationYear ||
          recurso?.publication_year ||
          null,
        tipo:
          recurso?.tipo ||
          recurso?.rec_tipo ||
          recurso?.type ||
          null,
        nivel:
          recurso?.nivel ||
          recurso?.level ||
          null,
        resumen:
          recurso?.resumen ||
          recurso?.abstract ||
          null,

        // importante
        raw: recurso,
      };
    },

    obtenerDestinoInvestigacion(item) {
      const doiLimpio = item?.doi
        ? String(item.doi)
          .replace(/^doi:\s*/i, "")
          .replace(/^https?:\/\/doi\.org\//i, "")
          .trim()
        : null;

      const candidatos = [
        item?.url,
        item?.landingPageUrl,
        item?.openalexUrl,
        item?.urlPdf,

        // por si viene dentro del raw
        item?.raw?.url,
        item?.raw?.landingPageUrl,
        item?.raw?.landing_page_url,
        item?.raw?.openalexUrl,
        item?.raw?.openalex_url,
        item?.raw?.urlOpenAlex,
        item?.raw?.pdfUrl,
        item?.raw?.pdf_url,
        item?.raw?.urlPdf,

        doiLimpio ? `https://doi.org/${doiLimpio}` : null,
      ].filter(Boolean);

      for (const c of candidatos) {
        if (this.esUrlAbsoluta(c)) {
          return c;
        }
      }

      if (
        item?.id &&
        String(item?.fuente || "").trim().toUpperCase() === "INTERNO" &&
        item?.urlArchivo
      ) {
        return `/api/recursos/${item.id}/archivo`;
      }

      return null;
    },

    abrirInvestigacionSeguro(item) {
      const destino = this.obtenerDestinoInvestigacion(item);

      if (!destino) {
        alert("Este recurso no tiene una URL válida guardada.");
        console.log("Recurso sin destino:", item);
        return;
      }

      window.open(destino, "_blank", "noopener,noreferrer");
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
          const rid = r?.recursoId ?? r?.rec_id ?? r?.recId;
          if (rid != null) relMap.set(rid, r);
        });

        const recursos = await Promise.all(
          uniqueIds.map(async (id) => {
            try {
              const { data } = await http.get(`${API_RECURSOS}/${id}`);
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