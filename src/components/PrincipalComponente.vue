<template>
  <div class="principal-page">
    <!-- Botón hamburguesa -->
    <button class="menu-btn" @click="toggleMenu" aria-label="Abrir menú">☰</button>

    <!-- Overlay -->
    <div v-if="menuAbierto" class="overlay" @click="cerrarMenu"></div>

    <!-- Menú Lateral -->
    <aside :class="['sidebar', { open: menuAbierto }]" aria-label="Menú lateral">
      <nav class="menu-content">
        <router-link to="/home">Inicio</router-link>
        <router-link to="/ruta-aprendizaje">Ruta de aprendizaje</router-link>
        <router-link to="/historial">Historial</router-link>
        <router-link to="/contacto">Contacto</router-link>
      </nav>
    </aside>

    <!-- Contenido -->
    <div :class="['page-wrap', { 'with-sidebar': menuAbierto }]">
      <div class="home-container">
        <!-- ENCABEZADO -->
        <header class="home-header">
          <div>
            <h1>Libreria Digital de Ingeniería en materiales</h1>
            <p class="subtitulo">
              Busca artículos, papers y recursos con recomendaciones personalizadas.
            </p>
          </div>
        </header>

        <!-- BUSCADOR -->
        <section class="buscador-section">
          <div class="buscador-row">
            <input
              v-model="searchText"
              type="text"
              class="buscador-input"
              placeholder="Buscar por título, autores, palabra clave..."
              @keyup.enter="buscar"
            />

            <div class="buscador-actions">
              <button
                class="btn-buscar"
                @click="buscar"
                :disabled="cargandoBusqueda || cargandoOpenAlex"
              >
                {{ cargandoBusqueda || cargandoOpenAlex ? "Buscando..." : "Buscar" }}
              </button>

              <button class="btn-buscar" @click="irRutaAprendizaje">
                Ruta de aprendizaje
              </button>
            </div>
          </div>

          <!-- ✅ clave por usuario para reiniciar conversación -->
          <section class="ollama-section">
            <OllamaComponente :key="`ollama_${usuarioId}`" />
          </section>
        </section>

        <!-- RESULTADOS INTERNOS -->
        <section v-if="busquedaRealizada" class="resultados-section">
          <h2 class="titulo-resultados">
            Resultados en la biblioteca UCE ({{ resultadosInternos.length }})
          </h2>

          <p v-if="resultadosInternos.length === 0" class="texto-vacio">
            No se encontraron recursos internos.
          </p>

          <ul v-else class="lista-resultados">
            <li v-for="recurso in resultadosInternos" :key="recurso.id" class="card-recurso">
              <div class="card-header">
                <h3 class="recurso-titulo">{{ recurso.titulo }}</h3>
                <button
                  class="btn-favorito"
                  :class="{ activo: esFavorito(recurso.id) }"
                  @click="toggleFavorito(recurso.id)"
                  aria-label="Me gusta"
                  title="Me gusta"
                >
                  👍
                </button>
              </div>

              <p class="recurso-meta">
                <span v-if="recurso.autores">{{ recurso.autores }} • </span>
                <span v-if="recurso.anio">{{ recurso.anio }} • </span>
                <span v-if="recurso.tipo">Tipo: {{ recurso.tipo }} • </span>
                <span v-if="recurso.nivel">Nivel: {{ recurso.nivel }}</span>
              </p>

              <p class="recurso-resumen">{{ resumenCorto(recurso.resumen) }}</p>

              <div class="recurso-acciones">
                <button @click="abrirRecursoInterno(recurso)">Ver recurso</button>
              </div>
            </li>
          </ul>
        </section>

        <!-- RESULTADOS EXTERNOS -->
        <section v-if="busquedaRealizada" class="resultados-section">
          <h2 class="titulo-resultados">
            Papers externos (OpenAlex) ({{ resultadosOpenAlex.length }})
          </h2>

          <p v-if="cargandoOpenAlex" class="texto-vacio">Consultando OpenAlex...</p>

          <ul v-if="resultadosOpenAlex.length" class="lista-resultados">
            <li v-for="paper in resultadosOpenAlex" :key="paper.doi || paper.title" class="card-recurso">
              <div class="card-header">
                <h3 class="recurso-titulo">{{ paper.title }}</h3>
                <button
                  class="btn-favorito"
                  :class="{ activo: esFavoritoExterno(paper.doi || paper.title) }"
                  @click="toggleFavoritoExterno(paper.doi || paper.title, paper.title)"
                  aria-label="Me gusta"
                  title="Me gusta"
                >
                  👍
                </button>
              </div>

              <p class="recurso-meta">
                <span v-if="paper.year">{{ paper.year }} • </span>
                <span v-if="paper.doi">DOI: {{ paper.doi }}</span>
              </p>

              <div class="recurso-acciones">
                <button v-if="paper.landingPageUrl" @click="abrirOpenAlex(paper)">Ver en OpenAlex</button>
                <button v-if="paper.pdfUrl" @click="abrirPdfOpenAlex(paper)">Descargar PDF</button>

                <button
                  @click="guardarPaper(paper)"
                  :disabled="savingExternos.has(keyForPaper(paper)) || savedExternos.has(keyForPaper(paper))"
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

          <p v-else class="texto-vacio">No se encontraron papers externos para esta búsqueda.</p>

          <div v-if="resultadosOpenAlex.length" style="display:flex; justify-content:center; margin-top:16px;">
            <button
              v-if="openAlexHasNext"
              @click="cargarMasOpenAlex"
              :disabled="cargandoMasOpenAlex || cargandoOpenAlex"
              style="padding:10px 16px; border-radius:8px; border:1px solid #e5e7eb; background:#fff; cursor:pointer;"
            >
              {{ cargandoMasOpenAlex ? "Cargando..." : "Cargar más" }}
            </button>

            <div v-else style="color:#6b7280; font-size:0.9rem;">No hay más resultados.</div>
          </div>
        </section>

        <!-- RECOMENDACIONES (RL) -->
        <section class="resultados-section">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:12px;">
            <h2 class="titulo-resultados">Recomendado para ti</h2>

            <button
              style="border:none; padding:10px 14px; border-radius:999px; cursor:pointer; font-weight:700;"
              @click="cargarRecomendaciones"
              :disabled="cargandoRecomendaciones"
              title="Actualizar recomendaciones"
            >
              {{ cargandoRecomendaciones ? "Actualizando..." : "Actualizar" }}
            </button>
          </div>

          <p v-if="errorRecomendaciones" class="mensaje-error">{{ errorRecomendaciones }}</p>
          <p v-else-if="cargandoRecomendaciones" class="texto-vacio">Generando recomendaciones...</p>

          <p v-else-if="recomendaciones.length === 0" class="texto-vacio">
            Aún no hay recomendaciones. Abre recursos (internos o OpenAlex) y se irán personalizando.
          </p>

          <ul v-else class="lista-resultados">
            <li v-for="(it, idx) in recomendaciones" :key="idx" class="card-recurso">
              <div class="card-header">
                <h3 class="recurso-titulo">{{ it.titulo || "Sin título" }}</h3>
                <span class="btn-favorito" style="cursor:default; border:none; background:#f3f4f6;" :title="it.fuente">
                  {{ it.fuente === "OPENALEX" ? "🌐" : "🏛️" }}
                </span>
              </div>

              <p class="recurso-meta">
                <span v-if="it.anio">{{ it.anio }} • </span>
                <span v-if="it.tipo">Tipo: {{ it.tipo }} • </span>
                <span v-if="it.nivel">Nivel: {{ it.nivel }}</span>
              </p>

              <div class="recurso-acciones">
                <button @click="abrirRecomendacion(it)" :disabled="!it.url">
                  {{ it.fuente === "OPENALEX" ? "Ver en OpenAlex" : "Abrir recurso" }}
                </button>
              </div>
            </li>
          </ul>
        </section>
      </div>
    </div>

    <!-- Modal: Seleccionar Semestre y Materia para guardar Paper -->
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
          <div v-if="!semestreSeleccionado" class="texto-ayuda">Elige un semestre primero</div>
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
              <span class="materia-codigo">({{ materia.codigo }})</span>
            </button>
          </div>
        </div>

        <div class="modal-acciones">
          <button class="btn-cancelar" @click="cancelarGuardarPaper">Cancelar</button>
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
import axios from "axios";
import "../styles/Principal.css";
import OllamaComponente from "./OllamaComponente.vue";
import { guardarRecursoFachada } from "../client/RecursoClient.js";
import { obtenerTodosFachada } from "../client/Materias.js";
import { obtenerRecomendacionesFachada } from "../client/RecommendationClient.js";
import { getUsuarioSesion } from "../client/UserClient.js";
import { guardarUserResourceFachada } from "../client/UserResourceClient.js"; // ✅ NUEVO

const API_BUSQUEDA_INTELIGENTE = "http://localhost:8080/api/busqueda/inteligente";
const API_OPENALEX_PAGED = "http://localhost:8080/api/openalex/cards-paged";

export default {
  name: "PrincipalComponente",
  components: { OllamaComponente },

  data() {
    return {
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

      // ✅ favoritos por usuario
      favoritosInternos: new Set(),
      favoritosExternos: new Map(),

      // ✅ guardados por usuario
      savedExternos: new Set(),
      savingExternos: new Set(),

      // modal guardar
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
      ],
    };
  },

  watch: {
    $route() {
      this.menuAbierto = false;
    },
  },

  methods: {
    // ========= keys por usuario =========
    favoritosKey() {
      return this.usuarioId ? `bibliotecaFavoritos_${this.usuarioId}` : "bibliotecaFavoritos";
    },
    guardadosKey() {
      return this.usuarioId ? `bibliotecaGuardados_${this.usuarioId}` : "bibliotecaGuardados";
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
        localStorage.setItem(this.guardadosKey(), JSON.stringify(Array.from(this.savedExternos)));
      } catch (e) {
        console.error("Error guardando guardados:", e);
      }
    },
    cargarGuardados() {
      try {
        const raw = localStorage.getItem(this.guardadosKey());
        if (raw) this.savedExternos = new Set(JSON.parse(raw) || []);
      } catch (e) {
        console.error("Error cargando guardados:", e);
      }
    },

    // ========= navegación/ui =========
    irRutaAprendizaje() {
      this.$router.push("/ruta-aprendizaje");
      this.menuAbierto = false;
    },
    toggleMenu() { this.menuAbierto = !this.menuAbierto; },
    cerrarMenu() { this.menuAbierto = false; },
    resumenCorto(t) { return t && t.length > 220 ? t.slice(0, 220) + "..." : t; },

    // ========= recomendaciones =========
    async cargarRecomendaciones() {
      try {
        if (!this.usuarioId) return;
        this.cargandoRecomendaciones = true;
        this.errorRecomendaciones = "";
        const resp = await obtenerRecomendacionesFachada(this.usuarioId, 12, 0.2);
        this.recomendaciones = Array.isArray(resp?.items) ? resp.items : [];
      } catch (e) {
        console.error("Error cargando recomendaciones:", e);
        this.errorRecomendaciones = "No se pudieron cargar recomendaciones.";
        this.recomendaciones = [];
      } finally {
        this.cargandoRecomendaciones = false;
      }
    },

    // ========= historial clicks =========
    async registrarClickOpenAlex(paper, url, relevancia = 1) {
      try {
        if (!this.usuarioId) return;
        await axios.post("http://localhost:8080/api/historial/click", {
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
      const url = paper?.landingPageUrl || paper?.id || null;
      if (!url) return;
      await this.registrarClickOpenAlex(paper, url, 2);
      window.open(url, "_blank", "noopener");
      await this.cargarRecomendaciones();
    },

    async abrirPdfOpenAlex(paper) {
      const url = paper?.pdfUrl || null;
      if (!url) return;
      await this.registrarClickOpenAlex(paper, url, 3);
      window.open(url, "_blank", "noopener");
      await this.cargarRecomendaciones();
    },

    async abrirRecomendacion(it) {
      if (!it?.url || !this.usuarioId) return;

      if (String(it.fuente || "").toUpperCase() === "OPENALEX") {
        await axios.post("http://localhost:8080/api/historial/click", {
          usuarioId: this.usuarioId,
          fuente: "OPENALEX",
          titulo: it?.titulo || "Paper",
          url: it.url,
          year: it?.anio || null,
          query: this.searchText || null,
          relevancia: 2,
        });
      } else {
        await axios.post("http://localhost:8080/api/historial/click", {
          usuarioId: this.usuarioId,
          recursoId: it?.recursoId || null,
          fuente: "INTERNO",
          query: this.searchText || null,
          relevancia: 2,
        });
      }

      window.open(it.url, "_blank", "noopener");
      await this.cargarRecomendaciones();
    },

    // ========= favoritos =========
    esFavorito(recursoId) { return this.favoritosInternos.has(recursoId); },
    toggleFavorito(recursoId) {
      if (this.favoritosInternos.has(recursoId)) this.favoritosInternos.delete(recursoId);
      else this.favoritosInternos.add(recursoId);
      this.guardarFavoritos();
    },

    esFavoritoExterno(key) { return this.favoritosExternos.has(key); },
    toggleFavoritoExterno(key, titulo) {
      if (this.favoritosExternos.has(key)) this.favoritosExternos.delete(key);
      else this.favoritosExternos.set(key, titulo || key);
      this.guardarFavoritos();
    },

    // ========= búsqueda =========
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
        const resp = await axios.get(API_BUSQUEDA_INTELIGENTE, { params });
        this.resultadosInternos = resp.data || [];
      } catch (e) {
        console.error("Error BD interna:", e);
      }
    },

    async fetchOpenAlexPage(page, append = false) {
      try {
        const resp = await axios.get(API_OPENALEX_PAGED, { params: { q: this.searchText, page } });
        const items = resp.data?.items || [];
        this.resultadosOpenAlex = append ? [...this.resultadosOpenAlex, ...items] : items;
        this.openAlexPage = resp.data?.page || page;
        this.openAlexHasNext = !!resp.data?.hasNext;
      } catch (e) {
        console.error("Error OpenAlex paginado:", e?.response?.data || e.message || e);
      }
    },

    async buscarOpenAlex() {
      this.openAlexPage = 1;
      this.openAlexHasNext = false;
      this.resultadosOpenAlex = [];
      await this.fetchOpenAlexPage(1, false);
    },

    async cargarMasOpenAlex() {
      if (!this.openAlexHasNext) return;
      this.cargandoMasOpenAlex = true;
      try {
        await this.fetchOpenAlexPage((this.openAlexPage || 1) + 1, true);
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

    async abrirRecursoInterno(recurso) {
      const url = recurso.url_archivo || recurso.urlArchivo || recurso.url || null;
      if (url) window.open(url, "_blank", "noopener");

      try {
        if (!this.usuarioId) return;

        await axios.post("http://localhost:8080/api/historial/click", {
          usuarioId: this.usuarioId,
          recursoId: recurso.id,
          fuente: "INTERNO",
          query: this.searchText || null,
          relevancia: 2,
        });
      } catch (e) {
        console.error("Error registrando click interno:", e);
      }

      await this.cargarRecomendaciones();
    },

    // ========= guardar (ruta) =========
    keyForPaper(paper) { return paper.doi || paper.title || JSON.stringify(paper); },

    async abrirModalGuardarPaper(paper) {
      const key = this.keyForPaper(paper);
      if (this.savedExternos.has(key) || this.savingExternos.has(key)) return;
      this.paperEnCurso = paper;
      this.semestreSeleccionado = null;
      this.materiaSeleccionada = null;
      await this.cargarMateriasDelNivel();
      this.modalSeleccionarMateria = true;
    },
    async guardarPaper(paper) {
      await this.abrirModalGuardarPaper(paper);
    },

    // ✅ Logging de semestre y materia seleccionada
    logSeleccion() {
      console.log("Guardando paper con los siguientes datos:");
      console.log("Usuario ID:", this.usuarioId);
      console.log("Semestre seleccionado:", this.semestreSeleccionado);
      console.log("Materia seleccionada:", this.materiaSeleccionada);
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
      return this.todasLasMaterias.filter((m) => (m.nivel || "").toString().trim().toUpperCase() === semestreKey);
    },

    async confirmarGuardarPaper() {
      if (!this.paperEnCurso) {
        console.error("No hay un paper en curso para guardar.");
        return;
      }
      if (!this.materiaSeleccionada) {
        alert("Por favor selecciona una materia");
        console.error("No se seleccionó una materia.");
        return;
      }
      if (!this.semestreSeleccionado) {
        alert("Por favor selecciona un semestre");
        console.error("No se seleccionó un semestre.");
        return;
      }
      if (!this.usuarioId) {
        console.error("No se encontró un usuario válido.");
        return;
      }

      console.log("Semestre seleccionado:", this.semestreSeleccionado);
      console.log("Materia seleccionada:", this.materiaSeleccionada);
      console.log("Usuario ID:", this.usuarioId);
      this.modalSeleccionarMateria = false;
      const key = this.keyForPaper(this.paperEnCurso);
      this.savingExternos.add(key);

      const paper = this.paperEnCurso;

      // 1) Guardar en tabla recursos
      const recursoPayload = {
        titulo: paper.title || paper.display_name || "Sin título",
        autores: (paper.authors || []).map((a) => a.display_name).join(", ") || "Autor desconocido",
        anio: paper.year || paper.publication_year || 0,
        doi: paper.doi || "Sin DOI",
        url: paper.landingPageUrl || paper.id || "Sin URL",
        urlArchivo: paper.pdfUrl || "Sin archivo",
        url_archivo: paper.pdfUrl || "Sin archivo",
        pdfUrl: paper.pdfUrl || "Sin archivo",
        resumen: paper.abstract || paper.abstract_inverted || paper.summary || "Sin resumen",
        tipo: "PAPER",
        fuente: "OPENALEX",
        openAlexRaw: paper,
      };

      console.log("Payload para guardar recurso (con valores nulos si faltan):", recursoPayload);

      try {
        const resp = await guardarRecursoFachada(recursoPayload);
        console.log("Respuesta al guardar recurso:", resp);

        // ✅ obtener id real devuelto por backend
        const recursoId = resp?.id ?? resp?.rec_id ?? resp?.recursoId ?? resp?.data?.id;

        if (!recursoId) {
          console.error("No se recibió recursoId al guardar recurso:", resp);
          alert("No se pudo guardar (no llegó ID del recurso).");
          return;
        }

        // 2) Guardar relación en usuario_recurso (RUTA)
const userResourcePayload = {
  usuarioId: Number(this.usuarioId),
  recursoId: Number(recursoId),
  semestreId: String(this.semestreSeleccionado),
  materiaId: Number(this.materiaSeleccionada.id),
  tipo: "RUTA",
};

        console.log("materiaid", this.materiaSeleccionada?.id);

        console.log("Payload forzado para guardar relación usuario-recurso:", userResourcePayload);

        const userResourceResp = await guardarUserResourceFachada(userResourcePayload);
        console.log("Respuesta al guardar relación usuario-recurso:", userResourceResp);

        // Validar respuesta del backend
        if (!userResourceResp || userResourceResp.error) {
          console.error("Error en la respuesta al guardar relación usuario-recurso:", userResourceResp);
          alert("No se pudo guardar la relación usuario-recurso.");
          return;
        }

        // UI local (solo para deshabilitar botón "Guardado")
        this.savedExternos.add(key);
        this.persistirGuardados();

        await this.registrarClickOpenAlex(paper, paper?.landingPageUrl || paper?.id || null, 5);
        await this.cargarRecomendaciones();
      } catch (e) {
        console.error("Error guardando paper en ruta:", e?.response?.data || e.message || e);
        alert("Ocurrió un error al guardar el recurso. Revisa la consola para más detalles.");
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

  mounted() {
    const u = getUsuarioSesion();
    const uid = u?.id ?? u?.usu_id;

    if (!uid) {
      this.$router.push("/login");
      return;
    }

    this.usuarioId = Number(uid);
    this.rol = (u.rol || "").toString().trim().toUpperCase();

    // ✅ carga por usuario
    this.cargarFavoritos();
    this.cargarGuardados();
    this.cargarRecomendaciones();
  },
};
</script>

<style scoped>
.page-wrap {
  padding-bottom: 270px;
}

.buscador-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
}

.buscador-input {
  flex: 1;
  width: 100%;
  border-radius: 999px;
  border: 1px solid #e5e7eb;
  padding: 12px 16px;
  outline: none;
}

.buscador-actions {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-shrink: 0;
}

.btn-buscar {
  padding: 10px 16px;
  border-radius: 999px;
  border: none;
  background: linear-gradient(135deg, #2563eb, #0ea5e9);
  color: white;
  cursor: pointer;
  font-weight: 700;
}

.btn-buscar:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}

.modal-contenido {
  background: white;
  border-radius: 12px;
  padding: 32px;
  max-width: 600px;
  max-height: 80vh;
  overflow-y: auto;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
}
</style>
