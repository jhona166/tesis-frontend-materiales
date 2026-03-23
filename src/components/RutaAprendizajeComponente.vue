<template>
  <div class="ruta-page">
    <!-- Contenido -->
    <main class="page-wrap">

      <div class="ruta-container">
        <!-- HERO -->

        <header class="home-header">
          <div>
            <h3 class="titulo-principal">
              Ruta de aprendizaje
            </h3>
          </div>
        </header>

        <header class="hero">
          <div class="hero-top">
            <div class="hero-actions">
              <div class="search-wrap">
                <input v-model="textoFiltro" class="input-filtro" type="text"
                  placeholder="Buscar por nombre de la matería" />
                <span class="search-ico">🔎</span>
              </div>
            </div>
          </div>

          <!-- Segment Tabs -->

          <div class="segment">
            <button v-for="s in semestres" :key="s.key" class="seg-btn" :class="{ active: semestreActivo === s.key }"
              @click="semestreActivo = s.key" type="button">
              <span class="seg-icon">{{ s.icon }}</span>

              <span class="seg-text">
                <span class="seg-kicker">Nivel</span>
                <span class="seg-label">Semestre {{ s.num }}</span>
              </span>
            </button>
          </div>




          <!-- mini resumen -->
          <div class="hero-bottom">
            <div class="pill">
              <span class="dot"></span>
              <strong>{{ tituloSemestre }}</strong>

              <span class="muted">•</span>
              <span class="muted">{{ materiasFiltradas.length }} materias</span>
              <span class="muted">•</span>
              <span class="muted">
                Guardados en este semestre: {{ totalGuardadosSemestre }}
              </span>
            </div>
          </div>
        </header>

        <!-- Estados -->
        <section v-if="cargando" class="estado">Cargando asignaturas…</section>
        <section v-else-if="errorMsg" class="estado error">{{ errorMsg }}</section>

        <!-- Grid -->
        <section v-else class="grid-materias">
          <article v-for="m in materiasFiltradas" :key="m.id" class="materia-card">
            <div class="card-head">
              <h3 class="materia-titulo">{{ m.nombre }}</h3>
              <span class="periodo-chip">Semestre: {{ m.nivel }}</span>
            </div>

            <div class="card-foot acciones-materia">
              <button class="btn-detalles secondary" type="button" @click="abrirDetalles(m)"
                title="Ver descripción de esta materia">
                <span class="texto-subrayado1">Ver descripción</span>
                <span class="icon-save">📘</span>
              </button>

              <button class="btn-detalles secondary" type="button" :disabled="guardadosCount(m.id) === 0"
                @click="abrirGuardadosMateria(m)" title="Ver guardados de esta materia">
                <span class="texto-subrayado1">Ver guardados</span>
                <span class="icon-save">🗂️</span>
                <span>{{ guardadosCount(m.id) }}</span>
              </button>
            </div>
          </article>

          <div v-if="materiasFiltradas.length === 0" class="empty">
            <div class="empty-ico">📚</div>
            <h3>No hay materias</h3>
            <p>Prueba cambiando de semestre o ajusta el filtro.</p>
          </div>
        </section>
      </div>

      <!-- Modal Detalle Materia -->
      <!-- Modal Descripción Materia -->
      <div v-if="modalAbierto" class="modal-backdrop" @click="cerrarModal"></div>

      <div v-if="modalAbierto" class="modal" role="dialog" aria-modal="true">
        <div class="modal-header">
          <div class="modal-title-wrap">
            <h3 class="modal-title">
              Descripción • {{ materiaSeleccionada?.nombre }}
            </h3>
            <p class="modal-sub">
              <span class="tag">{{ materiaSeleccionada?.codigo }}</span>
              <span class="tag soft">{{ materiaSeleccionada?.nivel }}</span>
            </p>
          </div>

          <button class="modal-close" @click="cerrarModal" aria-label="Cerrar">✕</button>
        </div>

        <div class="modal-body">
          <p v-if="cargandoDetalle" class="muted">Cargando descripción...</p>

          <div v-else>
            <p class="section-title">Detalle de la asignatura</p>

            <ul v-if="descripcionLista.length" class="desc-list">
              <li v-for="(d, i) in descripcionLista" :key="i">
                {{ d }}
              </li>
            </ul>

            <p v-else-if="descripcionTexto" class="desc-text">
              {{ descripcionTexto }}
            </p>

            <p v-else class="muted">
              No hay descripción registrada para esta asignatura.
            </p>

            <p class="section-title section-gap">Temas relacionados</p>

            <ul v-if="materiaSeleccionada?.temasEspeciales" class="desc-list">
              <li v-for="(tema, i) in materiaSeleccionada.temasEspeciales.split('\n').filter(x => x.trim() !== '')"
                :key="i">
                {{ tema.replace(/^•\s*/, '') }}
              </li>
            </ul>

            <p v-else class="muted">
              No hay temas relacionados registrados para esta asignatura.
            </p>
          </div>
        </div>
      </div>

      <!-- Modal Guardados por Materia -->
      <div v-if="modalGuardados" class="modal-backdrop" @click="cerrarModalGuardados"></div>

      <div v-if="modalGuardados" class="modal" role="dialog" aria-modal="true">
        <div class="modal-header">
          <div class="modal-title-wrap">
            <h3 class="modal-title">
              Guardados • {{ materiaGuardados?.nombre }}
            </h3>
            <p class="modal-sub">
              <span class="tag">{{ materiaGuardados?.codigo }}</span>
              <span class="tag soft">{{ tituloSemestre }}</span>
            </p>
          </div>

          <button class="modal-close" @click="cerrarModalGuardados" aria-label="Cerrar">✕</button>
        </div>

        <div class="modal-body">
          <p v-if="cargandoRuta" class="muted">Cargando guardados...</p>

          <div v-else>
            <p class="section-title">
              Recursos guardados ({{ guardadosCount(materiaGuardados?.id) }})
            </p>

            <p v-if="guardadosCount(materiaGuardados?.id) === 0" class="muted">
              No hay guardados en esta materia.
            </p>

            <ul v-else class="desc-list">
              <li v-for="r in guardadosPorMateria(materiaGuardados?.id)" :key="r.id">
                <div style="display:flex; gap:10px; align-items:center; justify-content:space-between;">
                  <div style="flex:1;">
                    <strong>{{ r.titulo || "Sin título" }}</strong>
                    <div class="muted" style="font-size:0.9rem;">
                      <span v-if="r.anio">{{ r.anio }}</span>
                      <span v-if="r.tipo"> • {{ r.tipo }}</span>
                    </div>
                  </div>

                  <button class="btn-detalles secondary" type="button" :disabled="!resourceUrl(r)"
                    @click="abrirUrl(resourceUrl(r))">
                    Abrir
                  </button>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script>
import axios from "axios";
import { RouterLink } from "vue-router";
import {
  obtenerTodosFachada,
  obtenerPorIdFachada,
  normalizarDescripcion,
} from "../client/Materias";
import { getUsuarioSesion } from "../client/UserClient.js";
import { listarRutaPorSemestreMateriaFachada } from "../client/UserResourceClient.js";
import "../styles/global.css";
import "../styles/RutaAprendizaje.css";

const API_RECURSOS = "http://localhost:8080/api/recursos";

export default {
  name: "RutaAprendizajeComponente",
  components: { RouterLink },

  data() {
    return {
      menuAbierto: false,
      materias: [],
      cargando: false,
      cargandoDetalle: false,
      errorMsg: "",

      usuarioId: null,

      semestreActivo: "PRIMERO",
      textoFiltro: "",

      modalAbierto: false,
      materiaSeleccionada: null,

      cargandoRuta: false,
      rutaPorMateria: {},

      modalGuardados: false,
      materiaGuardados: null,

      semestres: [
        { key: "PRIMERO", num: 1, icon: "🌱" },
        { key: "SEGUNDO", num: 2, icon: "📘" },
        { key: "TERCERO", num: 3, icon: "🧪" },
        { key: "CUARTO", num: 4, icon: "⚙️" },
        { key: "QUINTO", num: 5, icon: "🔬" },
        { key: "SEXTO", num: 6, icon: "🧱" },
        { key: "SEPTIMO", num: 7, icon: "🏗️" },
        { key: "OCTAVO", num: 8, icon: "🧠" },
        { key: "NOVENO", num: 9, icon: "🎓" },
      ],
    };
  },

  computed: {
    tituloSemestre() {
      const obj = this.semestres.find((x) => x.key === this.semestreActivo);
      return obj ? `Semestre ${obj.num}` : "Semestre";
    },

    materiasPorSemestre() {
      return this.materias.filter((m) => {
        const nivel = (m.nivel || "").toString().trim().toUpperCase();
        return nivel === this.semestreActivo;
      });
    },

    materiasFiltradas() {
      const q = this.textoFiltro.trim().toLowerCase();

      // Si no hay filtro, se queda en el semestre activo
      if (!q) return this.materiasPorSemestre;

      // Si hay filtro, busca en TODOS los semestres
      return this.materias.filter((m) => {
        const nombre = (m.nombre || "").toLowerCase();
        const codigo = (m.codigo || "").toLowerCase();
        const nivel = (m.nivel || "").toString().trim().toUpperCase();

        const semestreObj = this.semestres.find((s) => s.key === nivel);
        const periodoTexto = semestreObj ? `periodo ${semestreObj.num}` : "";
        const numeroPeriodo = semestreObj ? String(semestreObj.num) : "";

        return (
          nombre.includes(q) ||
          codigo.includes(q) ||
          nivel.toLowerCase().includes(q) ||
          periodoTexto.includes(q) ||
          numeroPeriodo === q
        );
      });
    },

    descripcionLista() {
      const desc = this.materiaSeleccionada?.descripcion;
      const out = normalizarDescripcion(desc);
      return Array.isArray(out) ? out : [];
    },

    descripcionTexto() {
      const desc = this.materiaSeleccionada?.descripcion;
      const out = normalizarDescripcion(desc);
      return typeof out === "string" ? out : "";
    },

    totalGuardadosSemestre() {
      const ids = Object.keys(this.rutaPorMateria || {});
      let total = 0;
      for (const k of ids) total += (this.rutaPorMateria[k] || []).length;
      return total;
    },
  },

  watch: {
    $route() {
      this.menuAbierto = false;
    },

    semestreActivo() {
      this.cargarRutaUsuarioSemestre();
    },
  },

  methods: {
    toggleMenu() {
      this.menuAbierto = !this.menuAbierto;
    },

    cerrarMenu() {
      this.menuAbierto = false;
    },

    conteoPorSemestre(key) {
      return this.materias.filter((m) => {
        const nivel = (m.nivel || "").toString().trim().toUpperCase();
        return nivel === key;
      }).length;
    },

    resolverUsuarioId() {
      const u = getUsuarioSesion();
      const id = u?.id ?? u?.usu_id;
      this.usuarioId = id ? Number(id) : null;
    },

    async cargarMaterias() {
      this.cargando = true;
      this.errorMsg = "";
      try {
        const data = await obtenerTodosFachada();
        this.materias = Array.isArray(data) ? data : [];
      } catch (e) {
        console.error(e);
        this.errorMsg = "No se pudo cargar la ruta. Verifica que el backend esté encendido.";
      } finally {
        this.cargando = false;
      }
    },

    async cargarRutaUsuarioSemestre() {
      if (!this.usuarioId) return;

      this.cargandoRuta = true;
      try {
        const rels = await listarRutaPorSemestreMateriaFachada(
          this.usuarioId,
          this.semestreActivo,
          null
        );

        const relaciones = Array.isArray(rels) ? rels : [];

        const byMateria = {};
        const recursoIdsSet = new Set();

        for (const r of relaciones) {
          const materiaId = r?.materiaId;
          const recursoId = r?.recursoId;

          if (!materiaId || !recursoId) continue;

          if (!byMateria[materiaId]) byMateria[materiaId] = [];
          byMateria[materiaId].push(recursoId);
          recursoIdsSet.add(recursoId);
        }

        const recursoIds = Array.from(recursoIdsSet);

        const recursos = await Promise.all(
          recursoIds.map(async (id) => {
            try {
              const { data } = await axios.get(`${API_RECURSOS}/${id}`);
              return data;
            } catch (e) {
              return { id, titulo: `Recurso ${id}`, url_archivo: null };
            }
          })
        );

        const mapRec = new Map(recursos.map((x) => [x?.id, x]));

        const finalMap = {};
        for (const materiaId of Object.keys(byMateria)) {
          const ids = byMateria[materiaId] || [];
          finalMap[materiaId] = ids
            .map((rid) => mapRec.get(rid))
            .filter(Boolean);
        }

        this.rutaPorMateria = finalMap;
      } catch (e) {
        console.error("Error cargando ruta por usuario:", e);
        this.rutaPorMateria = {};
      } finally {
        this.cargandoRuta = false;
      }
    },

    guardadosPorMateria(materiaId) {
      if (!materiaId) return [];
      return this.rutaPorMateria?.[materiaId] || [];
    },

    guardadosCount(materiaId) {
      return this.guardadosPorMateria(materiaId).length;
    },

    guardadosPreview(materiaId) {
      return this.guardadosPorMateria(materiaId).slice(0, 2);
    },

    abrirGuardadosMateria(m) {
      this.$router.push({
        path: "/casillero",
        query: {
          semestre: String(m.nivel || this.semestreActivo).trim().toUpperCase(),
          materiaId: m.id,
        },
      });
    },

    cerrarModalGuardados() {
      this.modalGuardados = false;
      this.materiaGuardados = null;
    },

    resourceUrl(r) {
      return (
        r?.url_archivo ||
        r?.urlArchivo ||
        r?.url ||
        r?.rec_url_archivo ||
        null
      );
    },

    abrirUrl(url) {
      if (!url) return;
      window.open(url, "_blank", "noopener");
    },


    async abrirDetalles(m) {
      this.modalAbierto = true;
      this.materiaSeleccionada = m;
      this.cargandoDetalle = true;

      try {
        const detalle = await obtenerPorIdFachada(m.id);

        const descripcionOriginal =
          detalle?.descripcion ??
          detalle?.asig_descripcion ??
          m?.descripcion ??
          m?.asig_descripcion ??
          "";

        const temasOriginal =
          detalle?.temasEspeciales ??
          detalle?.temas_especiales ??
          m?.temasEspeciales ??
          m?.temas_especiales ??
          "";

        const descripcionFormateada = String(descripcionOriginal)
          .replace(/\s*•\s*/g, "\n• ")
          .replace(/\n{2,}/g, "\n")
          .trim();

        const temasFormateados = String(temasOriginal)
          .replace(/\s*•\s*/g, "\n• ")
          .replace(/\n{2,}/g, "\n")
          .trim();

        this.materiaSeleccionada = {
          ...m,
          ...detalle,
          descripcion: descripcionFormateada,
          temasEspeciales: temasFormateados,
        };
      } catch (e) {
        console.error("Error obteniendo detalle:", e);
        this.materiaSeleccionada = {
          ...m,
          descripcion: "",
          temasEspeciales: "",
        };
      } finally {
        this.cargandoDetalle = false;
      }
    },

    cerrarModal() {
      this.modalAbierto = false;
      this.materiaSeleccionada = null;
    },
  },

  async mounted() {
    this.resolverUsuarioId();

    if (!this.usuarioId) {
      this.$router.push("/login");
      return;
    }

    await this.cargarMaterias();
    await this.cargarRutaUsuarioSemestre();
  },
};
</script>

<style scoped src="../styles/RutaAprendizaje.css"></style>