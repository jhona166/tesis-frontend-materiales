<template>
  <div class="principal-page">
    <div class="page-wrap">
      <div class="home-container">

        <header
          class="home-header hero-fiq"
          :style="{ backgroundImage: `url(${facultadImg})` }"
        >
          <div class="hero-fiq-content">
            <div class="hero-fiq-text">
              <h1 class="titulo-principal">
                BIBLIOTECA DIGITAL DE INGENIERÍA EN MATERIALES
              </h1>

              <p class="hero-fiq-subtitle">
                
              </p>

              <div class="hero-fiq-buttons">
                <button class="btn-hero btn-hero-light" @click="irRutaAprendizaje">
                  <span>🧭</span>
                  Ruta de aprendizaje
                </button>

                <button class="btn-hero btn-hero-outline" @click="irPreguntasEstudiante">
                  <span>📘</span>
                  Banco de preguntas
                </button>
              </div>
            </div>

            <!-- <img :src="logoUce" alt="Logo UCE" class="hero-logo-uce" /> -->
          </div>
        </header>

        <p class="frase-elegante">
          Asistente virtual, plantea tus preguntas o dudas generales y recibe apoyo de inmediato
        </p>

        <section class="ollama-section">
          <OllamaComponente :key="`ollama_${usuarioId}`" />
        </section>

        <p class="frase-elegante">
          Realiza tus consultas específicas en OpenAlex: aquí puedes buscar artículos, papers e investigaciones académicas
        </p>

        <section class="buscador-section">
          <div class="buscador-row buscador-row-con-filtros">
            <input
              v-model="searchText"
              type="text"
              class="buscador-input"
              placeholder="Buscar por título, autores, palabra clave..."
              @keyup.enter="buscar"
            />

            <label class="toggle-filtros-inline">
              <input v-model="showOpenAlexFilters" type="checkbox" />
              <span>Mostrar filtros</span>
            </label>

            <div class="buscador-actions">
              <button
                class="btn-buscar"
                @click="buscar"
                :disabled="cargandoBusqueda || cargandoOpenAlex"
              >
                {{ cargandoBusqueda || cargandoOpenAlex ? "Buscando..." : "Buscar" }}
              </button>
            </div>
          </div>

          <label class="toggle-filtros-check">
            <input v-model="showOpenAlexFilters" type="checkbox" />
            <span>Mostrar filtros de búsqueda</span>
          </label>

          <div v-if="showOpenAlexFilters" class="filtros-openalex">
            <div class="filtros-grid">
              <select v-model="openAlexFilters.sort" class="filtro-select">
                <option value="relevance">Más relevantes</option>
                <option value="newest">Más recientes</option>
                <option value="cited">Más citados</option>
              </select>

              <select v-model="openAlexFilters.type" class="filtro-select">
                <option value="">Todo tipo</option>
                <option value="article">Artículos</option>
                <option value="book">Libros</option>
                <option value="dataset">Datasets</option>
                <option value="dissertation">Tesis</option>
                <option value="preprint">Preprints</option>
                <option value="review">Reviews</option>
              </select>

              <input
                v-model="openAlexFilters.fromYear"
                type="number"
                class="filtro-input"
                placeholder="Año desde"
                min="1900"
                max="2100"
              />

              <input
                v-model="openAlexFilters.toYear"
                type="number"
                class="filtro-input"
                placeholder="Año hasta"
                min="1900"
                max="2100"
              />
            </div>

            <div class="filtros-extra">
              <label class="filtro-check">
                <input v-model="openAlexFilters.openAccess" type="checkbox" />
                <span>Open Access</span>
              </label>

              <label class="filtro-check">
                <input v-model="openAlexFilters.onlyPdf" type="checkbox" />
                <span>Solo con PDF</span>
              </label>
            </div>

            <p v-if="openAlexRemainingCredits !== null" class="estado-openalex">
              Créditos restantes: {{ openAlexRemainingCredits }} |
              Modo de búsqueda:
              {{ openAlexMode === "simple" ? "ahorro" : "optimizado" }}
            </p>
          </div>
        </section>

        <section v-if="busquedaRealizada" class="resultados-section">
          <h2 class="titulo-resultados">
            Papers encontrados ({{ resultadosOpenAlex.length }})
          </h2>

          <p v-if="cargandoOpenAlex" class="texto-vacio">Consultando OpenAlex...</p>

          <ul v-if="resultadosOpenAlex.length" class="lista-resultados">
            <li
              v-for="paper in resultadosOpenAlex"
              :key="paper.doi || paper.id || paper.title"
              class="card-recurso"
            >
              <div class="card-header">
                <h3 class="recurso-titulo">{{ paper.title }}</h3>

                <button
                  class="btn-favorito"
                  :class="{ activo: esFavoritoExterno(keyForPaper(paper)) }"
                  @click="toggleFavoritoExterno(keyForPaper(paper), paper.title)"
                  aria-label="Me gusta"
                  title="Me gusta"
                >
                  👍
                </button>
              </div>

              <p class="recurso-meta">
                <span v-if="paper.year">{{ paper.year }} • </span>
                <span v-if="paper.type">{{ paper.type }} • </span>
                <span v-if="paper.sourceName">{{ paper.sourceName }} • </span>
                <span v-if="paper.citedByCount != null">{{ paper.citedByCount }} citas • </span>
                <span v-if="paper.openAccess">Open Access • </span>
                <span v-if="paper.doi">DOI: {{ paper.doi }}</span>
              </p>

              <p v-if="paper.authors?.length" class="recurso-meta">
                <strong>Autores:</strong> {{ paper.authors.join(", ") }}
              </p>

              <p v-if="paper.keywords?.length" class="recurso-meta">
                <strong>Keywords:</strong> {{ paper.keywords.join(", ") }}
              </p>

              <div class="recurso-acciones">
                <button v-if="paper.landingPageUrl || paper.id || paper.doi" @click="abrirOpenAlex(paper)">
                  Abrir recurso
                </button>

                <button v-if="paper.pdfUrl" @click="abrirPdfOpenAlex(paper)">
                  Descargar PDF
                </button>

                <button
                  @click="guardarPaper(paper)"
                  :disabled="savingExternos.has(keyForPaper(paper)) || savedExternos.has(keyForPaper(paper))"
                  :class="[
                    'btn-guardar-paper',
                    {
                      'btn-guardado': savedExternos.has(keyForPaper(paper)),
                      'btn-guardando': savingExternos.has(keyForPaper(paper))
                    }
                  ]"
                >
                  {{
                    savedExternos.has(keyForPaper(paper))
                      ? "Guardado"
                      : savingExternos.has(keyForPaper(paper))
                        ? "Guardando..."
                        : "Guardar"
                  }}
                </button>
              </div>
            </li>
          </ul>

          <p v-else class="texto-vacio">
            No se encontraron papers externos para esta búsqueda.
          </p>

          <div v-if="resultadosOpenAlex.length" style="display:flex; justify-content:center; margin-top:16px;">
            <button
              class="btn-confirmar"
              v-if="openAlexHasNext"
              @click="cargarMasOpenAlex"
              :disabled="cargandoMasOpenAlex || cargandoOpenAlex"
            >
              {{ cargandoMasOpenAlex ? "Cargando..." : "Cargar más" }}
            </button>

            <div v-else style="color:#6b7280; font-size:0.9rem;">
              No hay más resultados.
            </div>
          </div>
        </section>

        <section class="resultados-section">
          <div class="reco-header">
            <h2 class="titulo-resultados">Recomendado para ti</h2>

            <button
              class="btn-actualizar"
              @click="cargarRecomendaciones"
              :disabled="cargandoRecomendaciones"
              title="Actualizar recomendaciones"
            >
              {{ cargandoRecomendaciones ? "Actualizando..." : "Actualizar" }}
            </button>
          </div>

          <p v-if="errorRecomendaciones" class="mensaje-error">
            {{ errorRecomendaciones }}
          </p>

          <p v-else-if="cargandoRecomendaciones" class="texto-vacio">
            Generando recomendaciones...
          </p>

          <p v-else-if="recomendaciones.length === 0" class="texto-vacio">
            Aún no hay recomendaciones. Abre recursos internos o de OpenAlex y se irán personalizando.
          </p>

          <ul v-else class="lista-resultados">
            <li v-for="(it, idx) in recomendaciones" :key="idx" class="card-recurso">
              <div class="card-header">
                <h3 class="recurso-titulo">{{ it.titulo || "Sin título" }}</h3>
              </div>

              <p class="recurso-meta">
                <span v-if="it.anio">{{ it.anio }} • </span>
                <span v-if="it.tipo">Tipo: {{ it.tipo }} • </span>
                <span v-if="it.nivel">Nivel: {{ it.nivel }}</span>
              </p>

              <div class="recurso-acciones">
                <button @click="abrirRecomendacion(it)" :disabled="!it.url">
                  Abrir recurso
                </button>
              </div>
            </li>
          </ul>
        </section>

        <FooterComponente class="app-footer" />
      </div>
    </div>

    <div v-if="modalSeleccionarMateria" class="modal-overlay" @click.self="cancelarGuardarPaper">
      <div class="modal-contenido">
        <h2>Guardando en tu Ruta de Aprendizaje</h2>

        <div class="modal-seccion">
          <h3>Paso 1: Selecciona el Semestre</h3>

          <div class="semestres-lista">
            <button
              v-for="semestre in semestres"
              :key="semestre.key"
              class="semestre-item"
              :class="{ activo: semestreSeleccionado === semestre.key }"
              @click="semestreSeleccionado = semestre.key"
            >
              Semestre {{ semestre.num }}
            </button>
          </div>
        </div>

        <div class="modal-seccion">
          <h3>Paso 2: Selecciona la Materia</h3>

          <div v-if="!semestreSeleccionado" class="texto-ayuda">
            Elige un semestre primero
          </div>

          <div v-else class="materias-lista">
            <div v-if="filtrarMateriasActuales().length === 0" class="sin-items">
              No hay materias disponibles para este semestre.
            </div>

            <button
              v-for="materia in filtrarMateriasActuales()"
              :key="materia.id"
              class="materia-item"
              :class="{ activa: materiaSeleccionada?.id === materia.id }"
              @click="materiaSeleccionada = materia"
            >
              <span class="materia-nombre">{{ materia.nombre }}</span>
            </button>
          </div>
        </div>

        <div class="modal-acciones">
          <button class="btn-cancelar" @click="cancelarGuardarPaper">
            Cancelar
          </button>

          <button
            class="btn-confirmar"
            :disabled="!semestreSeleccionado || !materiaSeleccionada"
            @click="confirmarGuardarPaper"
          >
            Guardar
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import "../styles/Principal.css";

import OllamaComponente from "./OllamaComponente.vue";
import FooterComponente from "./FooterComponente.vue";

import { registrarInteraccionIa } from "../client/IaPersistenciaClient.js";
import { http } from "../client/http.js";
import { guardarRecursoFachada } from "../client/RecursoClient.js";
import { obtenerTodosFachada } from "../client/Materias.js";
import { obtenerRecomendacionesFachada } from "../client/RecommendationClient.js";
import { getUsuarioSesion } from "../client/UserClient.js";
import {
  guardarUserResourceFachada,
  listarRutaPorUsuarioFachada,
} from "../client/UserResourceClient.js";
import { obtenerRecursoPorIdFachada } from "../client/RecursoClient.js";

import logoUce from "../image/logo_uce.png";
import facultadImg from "../image/facultad.png";

export default {
  name: "PrincipalComponente",
  components: { OllamaComponente, FooterComponente },

  data() {
    return {
      logoUce,
      facultadImg,

      showOpenAlexFilters: false,
      menuAbierto: false,
      searchText: "",
      filtros: { subjectId: null, topicId: null, nivel: "", tipo: "", anio: "" },

      usuarioId: null,
      rol: null,

      recomendaciones: [],
      cargandoRecomendaciones: false,
      errorRecomendaciones: "",

      resultadosInternos: [],
      resultadosOpenAlex: [],
      cargandoBusqueda: false,
      cargandoOpenAlex: false,
      busquedaRealizada: false,

      openAlexPage: 1,
      openAlexHasNext: false,
      cargandoMasOpenAlex: false,

      openAlexFilters: {
        sort: "relevance",
        type: "",
        fromYear: "",
        toYear: "",
        openAccess: false,
        onlyPdf: false,
      },

      openAlexMode: "moderate",
      openAlexRemainingCredits: null,

      favoritosInternos: new Set(),
      favoritosExternos: new Map(),

      savedExternos: new Set(),
      savingExternos: new Set(),

      modalSeleccionarMateria: false,
      todasLasMaterias: [],
      semestreSeleccionado: null,
      paperEnCurso: null,
      materiaSeleccionada: null,

      semestres: [
        { key: "PRIMERO", num: 1 },
        { key: "SEGUNDO", num: 2 },
        { key: "TERCERO", num: 3 },
        { key: "CUARTO", num: 4 },
        { key: "QUINTO", num: 5 },
        { key: "SEXTO", num: 6 },
        { key: "SEPTIMO", num: 7 },
        { key: "OCTAVO", num: 8 },
        { key: "NOVENO", num: 9 },
      ],
    };
  },

  watch: {
    $route() {
      this.menuAbierto = false;
    },
  },

  methods: {
    favoritosKey() {
      return this.usuarioId
        ? `bibliotecaFavoritos_${this.usuarioId}`
        : "bibliotecaFavoritos";
    },

    guardadosKey() {
      return this.usuarioId
        ? `bibliotecaGuardados_${this.usuarioId}`
        : "bibliotecaGuardados";
    },

    guardarFavoritos() {
      localStorage.setItem(
        this.favoritosKey(),
        JSON.stringify({
          internos: Array.from(this.favoritosInternos),
          externos: Array.from(this.favoritosExternos.entries()),
        })
      );
    },

    cargarFavoritos() {
      const data = localStorage.getItem(this.favoritosKey());
      if (!data) return;

      try {
        const parsed = JSON.parse(data);
        this.favoritosInternos = new Set(parsed.internos || []);
        this.favoritosExternos = new Map(parsed.externos || []);
      } catch (e) {
        console.error("Error cargando favoritos:", e);
      }
    },

    persistirGuardados() {
      try {
        localStorage.setItem(
          this.guardadosKey(),
          JSON.stringify(Array.from(this.savedExternos))
        );
      } catch (e) {
        console.error("Error guardando guardados:", e);
      }
    },

    cargarGuardadosLocales() {
      try {
        const raw = localStorage.getItem(this.guardadosKey());
        if (raw) this.savedExternos = new Set(JSON.parse(raw) || []);
      } catch (e) {
        console.error("Error cargando guardados locales:", e);
      }
    },

    async sincronizarGuardadosReales() {
      if (!this.usuarioId) return;

      try {
        const relaciones = await listarRutaPorUsuarioFachada(this.usuarioId);
        const rels = Array.isArray(relaciones) ? relaciones : [];

        const ids = rels
          .map((r) => r?.recursoId ?? r?.rec_id ?? null)
          .filter(Boolean);

        if (!ids.length) {
          this.savedExternos = new Set();
          this.persistirGuardados();
          return;
        }

        const recursos = await Promise.all(
          ids.map(async (id) => {
            try {
              return await obtenerRecursoPorIdFachada(id);
            } catch (e) {
              return null;
            }
          })
        );

        const nuevasClaves = new Set();

        recursos.filter(Boolean).forEach((r) => {
          const posibleClave =
            r?.doi ||
            r?.openalexUrl ||
            r?.url ||
            r?.landingPageUrl ||
            r?.titulo;

          if (posibleClave) {
            nuevasClaves.add(posibleClave);
          }
        });

        this.savedExternos = nuevasClaves;
        this.persistirGuardados();
      } catch (e) {
        console.error("Error sincronizando guardados reales:", e?.response?.data || e.message || e);
      }
    },

    irRutaAprendizaje() {
      this.$router.push("/ruta-aprendizaje");
      this.menuAbierto = false;
    },

    irPreguntasEstudiante() {
      this.$router.push("/preguntas-estudiante");
      this.menuAbierto = false;
    },

    toggleMenu() {
      this.menuAbierto = !this.menuAbierto;
    },

    cerrarMenu() {
      this.menuAbierto = false;
    },

    async cargarRecomendaciones() {
      try {
        if (!this.usuarioId) {
          this.recomendaciones = [];
          return;
        }

        this.cargandoRecomendaciones = true;
        this.errorRecomendaciones = "";

        const resp = await obtenerRecomendacionesFachada(this.usuarioId, 10, 0.2);

        this.recomendaciones = Array.isArray(resp)
          ? resp
          : Array.isArray(resp?.items)
            ? resp.items
            : [];
      } catch (e) {
        console.error("Error cargando recomendaciones:", e?.response?.data || e.message || e);
        this.errorRecomendaciones = "No se pudieron cargar recomendaciones.";
        this.recomendaciones = [];
      } finally {
        this.cargandoRecomendaciones = false;
      }
    },

    async registrarClickOpenAlex(paper, url, relevancia = 1) {
      try {
        if (!this.usuarioId || !url) return;

        await http.post("/historial/click", {
          usuarioId: this.usuarioId,
          fuente: "OPENALEX",
          titulo: paper?.title || paper?.display_name || "Paper",
          url,
          year: paper?.year || paper?.publication_year || null,
          query: this.searchText || null,
          relevancia,
        });
      } catch (e) {
        console.error("Error registrando click OpenAlex:", e?.response?.data || e.message || e);
      }
    },

    async abrirOpenAlex(paper) {
      const doiLimpio = paper?.doi
        ? String(paper.doi).replace(/^https?:\/\/doi\.org\//i, "").trim()
        : null;

      const url =
        paper?.landingPageUrl ||
        paper?.id ||
        (doiLimpio ? `https://doi.org/${doiLimpio}` : null);

      if (!url) return;

      await this.registrarClickOpenAlex(paper, url, 2);
      window.open(url, "_blank", "noopener,noreferrer");
      await this.cargarRecomendaciones();
    },

    async abrirPdfOpenAlex(paper) {
      const url = paper?.pdfUrl || null;
      if (!url) return;

      await this.registrarClickOpenAlex(paper, url, 3);
      window.open(url, "_blank", "noopener,noreferrer");
      await this.cargarRecomendaciones();
    },

    async abrirRecomendacion(it) {
      if (!it?.url || !this.usuarioId) return;

      try {
        if (String(it.fuente || "").toUpperCase() === "OPENALEX") {
          await http.post("/historial/click", {
            usuarioId: this.usuarioId,
            fuente: "OPENALEX",
            titulo: it?.titulo || "Paper",
            url: it.url,
            year: it?.anio || null,
            query: this.searchText || null,
            relevancia: 2,
          });
        } else {
          await http.post("/historial/click", {
            usuarioId: this.usuarioId,
            recursoId: it?.recursoId || null,
            fuente: "INTERNO",
            query: this.searchText || null,
            relevancia: 2,
          });
        }
      } catch (e) {
        console.error("Error registrando click recomendación:", e?.response?.data || e.message || e);
      }

      window.open(it.url, "_blank", "noopener,noreferrer");
      await this.cargarRecomendaciones();
    },

    esFavoritoExterno(key) {
      return this.favoritosExternos.has(key);
    },

    toggleFavoritoExterno(key, titulo) {
      if (this.favoritosExternos.has(key)) this.favoritosExternos.delete(key);
      else this.favoritosExternos.set(key, titulo || key);
      this.guardarFavoritos();
    },

    async buscarInterno() {
      try {
        const params = {
          q: this.searchText || null,
          nivel: this.filtros.nivel || null,
          tipo: this.filtros.tipo || null,
          subjectId: this.filtros.subjectId || null,
          topicId: this.filtros.topicId || null,
          anio: this.filtros.anio || null,
          usuarioId: this.usuarioId,
        };

        const resp = await http.get("/busqueda/inteligente", { params });
        this.resultadosInternos = resp.data || [];
      } catch (e) {
        console.error("Error BD interna:", e?.response?.data || e.message || e);
        this.resultadosInternos = [];
      }
    },

    async fetchOpenAlexPage(page, append = false) {
      const inicioOpenAlex = performance.now();

      try {
        const resp = await http.get("/openalex/cards-paged", {
          params: {
            q: this.searchText,
            page,
            perPage: 20,
            sort: this.openAlexFilters.sort,
            type: this.openAlexFilters.type || null,
            fromYear: this.openAlexFilters.fromYear || null,
            toYear: this.openAlexFilters.toYear || null,
            openAccess: this.openAlexFilters.openAccess || null,
            onlyPdf: this.openAlexFilters.onlyPdf || null,
          },
        });

        const finOpenAlex = performance.now();

        const items = resp.data?.items || [];

        this.resultadosOpenAlex = append
          ? [...this.resultadosOpenAlex, ...items]
          : items;

        this.openAlexPage = resp.data?.page || page;
        this.openAlexHasNext = !!resp.data?.hasNext;
        this.openAlexMode = resp.data?.mode || "moderate";
        this.openAlexRemainingCredits = resp.data?.remainingCredits ?? null;

        await registrarInteraccionIa({
          modulo: "OPENALEX",
          tipo: append ? "Carga de más resultados OpenAlex" : "Consulta académica en OpenAlex",
          tiempoAsistenteMs: 0,
          tiempoPreguntasMs: 0,
          tiempoOpenalexMs: Math.round(finOpenAlex - inicioOpenAlex),
          cantidadPreguntas: 0,
          cantidadResultados: items.length,
          detalle: `Consulta OpenAlex: "${this.searchText || "sin término"}". Resultados obtenidos: ${items.length}`,
        }).catch((e) => {
          console.error("No se pudo registrar consulta OpenAlex:", e);
        });
      } catch (e) {
        console.error("Error OpenAlex:", e?.response?.data || e.message || e);
        if (!append) this.resultadosOpenAlex = [];
      }
    },

    async buscarOpenAlex() {
      this.openAlexPage = 1;
      this.openAlexHasNext = false;
      this.resultadosOpenAlex = [];
      await this.fetchOpenAlexPage(1, false);
      await this.sincronizarGuardadosReales();
    },

    async cargarMasOpenAlex() {
      if (!this.openAlexHasNext) return;

      this.cargandoMasOpenAlex = true;
      try {
        await this.fetchOpenAlexPage((this.openAlexPage || 1) + 1, true);
        await this.sincronizarGuardadosReales();
      } finally {
        this.cargandoMasOpenAlex = false;
      }
    },

    async buscar() {
      if (!this.usuarioId) return;

      this.busquedaRealizada = true;
      this.cargandoBusqueda = true;
      this.cargandoOpenAlex = true;

      await Promise.all([this.buscarInterno(), this.buscarOpenAlex()]);

      this.cargandoBusqueda = false;
      this.cargandoOpenAlex = false;

      await this.cargarRecomendaciones();
    },

    keyForPaper(paper) {
      return (
        paper?.doi ||
        paper?.id ||
        paper?.landingPageUrl ||
        paper?.title ||
        JSON.stringify(paper)
      );
    },

    async abrirModalGuardarPaper(paper) {
      const key = this.keyForPaper(paper);
      if (this.savedExternos.has(key) || this.savingExternos.has(key)) return;

      this.paperEnCurso = paper;
      this.semestreSeleccionado = null;
      this.materiaSeleccionada = null;
      await this.cargarMateriasDelNivel();
      this.modalSeleccionarMateria = true;
    },

    async cargarMateriasDelNivel() {
      try {
        this.todasLasMaterias = await obtenerTodosFachada();
      } catch (e) {
        console.error("Error cargando materias:", e);
        this.todasLasMaterias = [];
      }
    },

    filtrarMateriasActuales() {
      const semestreKey = this.semestreSeleccionado;
      if (!semestreKey) return [];

      return this.todasLasMaterias.filter(
        (m) => (m.nivel || "").toString().trim().toUpperCase() === semestreKey
      );
    },

    async confirmarGuardarPaper() {
      if (
        !this.paperEnCurso ||
        !this.materiaSeleccionada ||
        !this.semestreSeleccionado ||
        !this.usuarioId
      ) return;

      this.modalSeleccionarMateria = false;

      const key = this.keyForPaper(this.paperEnCurso);
      this.savingExternos.add(key);

      const paper = this.paperEnCurso;

      const doiLimpio = paper?.doi
        ? String(paper.doi).replace(/^https?:\/\/doi\.org\//i, "").trim()
        : null;

      const landingUrl =
        paper?.landingPageUrl ||
        paper?.id ||
        (doiLimpio ? `https://doi.org/${doiLimpio}` : null);

      const pdfUrl = paper?.pdfUrl || null;

      const recursoPayload = {
        titulo: paper?.title || paper?.display_name || "Sin título",
        autores:
          (paper?.authors || []).map((a) => a.display_name).join(", ") ||
          "Autor desconocido",
        anio: paper?.year || paper?.publication_year || null,
        doi: doiLimpio || null,
        url: landingUrl,
        landingPageUrl: landingUrl,
        openalexUrl: paper?.id || null,
        pdfUrl,
        urlArchivo: null,
        url_archivo: null,
        resumen:
          paper?.abstract ||
          paper?.abstract_inverted ||
          paper?.summary ||
          null,
        tipo: "PAPER",
        fuente: "OPENALEX",
        openAlexRaw: paper,
      };

      try {
        const resp = await guardarRecursoFachada(recursoPayload);

        const recursoId =
          resp?.id ??
          resp?.rec_id ??
          resp?.recursoId ??
          resp?.data?.id;

        if (!recursoId) {
          alert("No se pudo guardar el recurso.");
          return;
        }

        const userResourcePayload = {
          usuarioId: Number(this.usuarioId),
          recursoId: Number(recursoId),
          semestreId: String(this.semestreSeleccionado).trim().toUpperCase(),
          materiaId: Number(this.materiaSeleccionada.id),
          tipo: "RUTA",
        };

        const userResourceResp = await guardarUserResourceFachada(userResourcePayload);

        if (!userResourceResp || userResourceResp.error) {
          alert("No se pudo guardar la relación usuario-recurso.");
          return;
        }

        this.savedExternos.add(key);
        this.persistirGuardados();

        await this.sincronizarGuardadosReales();
        await this.registrarClickOpenAlex(paper, landingUrl || pdfUrl || null, 5);
        await this.cargarRecomendaciones();
      } catch (e) {
        console.error("Error guardando paper en ruta:", e?.response?.data || e.message || e);
        alert("Ocurrió un error al guardar el recurso.");
      } finally {
        this.savingExternos.delete(key);
        this.paperEnCurso = null;
      }
    },

    cancelarGuardarPaper() {
      this.modalSeleccionarMateria = false;
      this.paperEnCurso = null;
      this.semestreSeleccionado = null;
      this.materiaSeleccionada = null;
    },

    async guardarPaper(paper) {
      await this.abrirModalGuardarPaper(paper);
    },
  },

  async mounted() {
    const u = getUsuarioSesion();
    const uid = u?.id ?? u?.usu_id;

    if (!uid) {
      this.$router.push("/login");
      return;
    }

    this.usuarioId = Number(uid);
    this.rol = (u.rol || "").toString().trim().toUpperCase();

    this.cargarFavoritos();
    this.cargarGuardadosLocales();
    await this.sincronizarGuardadosReales();
    this.cargarRecomendaciones();
  },
};
</script>

<style scoped>
.btn-guardar-paper {
  transition: all 0.2s ease;
}

.btn-guardado {
  background: #16a34a !important;
  color: #ffffff !important;
  border: 1px solid #16a34a !important;
  cursor: default;
  opacity: 1 !important;
}

.btn-guardando {
  background: #94a3b8 !important;
  color: #ffffff !important;
  border: 1px solid #94a3b8 !important;
}

.btn-guardar-paper:disabled {
  opacity: 1;
}

.buscador-row-con-filtros {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.toggle-filtros-inline {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 46px;
  padding: 0 14px;
  border: 1px solid #bfd5ea;
  border-radius: 12px;
  background: #ffffff;
  color: #144a75;
  font-weight: 500;
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
  transition: all 0.2s ease;
}

.toggle-filtros-inline:hover {
  background: #eef6fd;
  border-color: #8fb8dd;
}

.toggle-filtros-inline input[type="checkbox"] {
  width: 16px;
  height: 16px;
  accent-color: #1f7cc1;
  margin: 0;
}

.filtros-openalex {
  margin-top: 14px;
  width: 100%;
  max-width: 880px;
  margin-left: auto;
  margin-right: auto;
  background: transparent;
  border: none;
  border-radius: 0;
  padding: 0;
  box-shadow: none;
}

.filtros-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(220px, 1fr));
  gap: 12px;
  align-items: center;
}

.filtro-select,
.filtro-input {
  width: 100%;
  height: 46px;
  padding: 0 14px;
  border: 1px solid #bfd5ea;
  border-radius: 12px;
  background: #ffffff;
  color: #1f2937;
  font-size: 0.95rem;
  outline: none;
  transition: all 0.2s ease;
  box-sizing: border-box;
}

.filtro-select:focus,
.filtro-input:focus {
  border-color: #1f7cc1;
  box-shadow: 0 0 0 3px rgba(31, 124, 193, 0.12);
}

.filtros-extra {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 12px;
  align-items: center;
}

.filtro-check {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: #ffffff;
  border: 1px solid #bfd5ea;
  border-radius: 999px;
  padding: 10px 14px;
  cursor: pointer;
  color: #144a75;
  font-weight: 500;
  transition: all 0.2s ease;
  user-select: none;
}

.filtro-check:hover {
  background: #eef6fd;
  border-color: #8fb8dd;
}

.filtro-check input[type="checkbox"] {
  width: 16px;
  height: 16px;
  accent-color: #1f7cc1;
  margin: 0;
}

.estado-openalex {
  margin-top: 10px;
  margin-bottom: 0;
  font-size: 0.9rem;
  color: #4b6480;
  text-align: left;
}

.toggle-filtros-check {
  display: none;
}

@media (max-width: 900px) {
  .buscador-row-con-filtros {
    flex-direction: column;
    align-items: stretch;
  }

  .toggle-filtros-inline {
    width: 100%;
    justify-content: flex-start;
  }
}

@media (max-width: 768px) {
  .filtros-grid {
    grid-template-columns: 1fr;
  }

  .filtros-extra {
    flex-direction: column;
    align-items: stretch;
  }

  .filtro-check {
    width: 100%;
    justify-content: flex-start;
  }
}

.reco-header .btn-actualizar {
  padding: 13px 30px !important;
  border-radius: 14px !important;
  border: none !important;

  background: linear-gradient(180deg, #0B84CE 0%, #0076BD 100%) !important;
  color: #ffffff !important;

  cursor: pointer !important;
  font-weight: 700 !important;

  box-shadow: 0 12px 24px rgba(0, 118, 189, 0.22) !important;
}

.reco-header .btn-actualizar:hover:not(:disabled) {
  background: linear-gradient(180deg, #0A6AA7 0%, #084771 100%) !important;
  transform: translateY(-1px);
}

.reco-header .btn-actualizar:disabled {
  opacity: 0.65 !important;
  cursor: not-allowed !important;
}
</style>