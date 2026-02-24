<template>
  <div class="ruta-page">
    <!-- Botón hamburguesa -->
    <button class="menu-btn" @click="toggleMenu" aria-label="Abrir menú">☰</button>

    <!-- Overlay -->
    <div v-if="menuAbierto" class="overlay" @click="cerrarMenu"></div>

    <!-- Sidebar -->
    <aside :class="['sidebar', { open: menuAbierto }]">
      <nav class="menu-content">
        <router-link to="/home" @click="cerrarMenu">Inicio</router-link>
        <router-link to="/ruta-aprendizaje" @click="cerrarMenu">Ruta de aprendizaje</router-link>
        <router-link to="/proyectos" @click="cerrarMenu">Proyectos</router-link>
        <router-link to="/servicios" @click="cerrarMenu">Servicios</router-link>
        <router-link to="/contacto" @click="cerrarMenu">Contacto</router-link>
      </nav>
    </aside>

    <!-- Contenido -->
    <main :class="['page-wrap', { 'with-sidebar': menuAbierto }]">
      <div class="ruta-container">
        <!-- HERO -->
        <header class="hero">
          <div class="hero-top">
            <div>
              <h1 class="hero-title">Ruta de aprendizaje</h1>
              <p class="hero-sub">Selecciona un semestre y revisa tus asignaturas y guardados.</p>
            </div>

            <div class="hero-actions">
              <div class="search-wrap">
                <span class="search-ico">🔎</span>
                <input
                  v-model="textoFiltro"
                  class="input-filtro"
                  type="text"
                  placeholder="Buscar por nombre o código…"
                />
              </div>
            </div>
          </div>

          <!-- Segment Tabs -->
          <div class="segment">
            <button
              v-for="s in semestres"
              :key="s.key"
              class="seg-btn"
              :class="{ active: semestreActivo === s.key }"
              @click="semestreActivo = s.key"
              type="button"
            >
              <span class="seg-label">Semestre {{ s.num }}</span>
             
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
              <span class="badge">Obligatoria</span>
              <span class="codigo">{{ m.codigo }}</span>
            </div>

            <h3 class="materia-titulo">{{ m.nombre }}</h3>

            <div class="meta">
              <span class="meta-chip">Nivel: {{ m.nivel }}</span>
              <span class="meta-chip soft">
                Guardados: {{ guardadosCount(m.id) }}
              </span>
            </div>

            <!-- ✅ LISTA de guardados (por usuario y por materia) -->
            <div class="guardados-mini" v-if="guardadosCount(m.id) > 0">
              <p class="mini-title">Tus recursos guardados:</p>
              <ul class="mini-list">
                <li v-for="r in guardadosPreview(m.id)" :key="r.id">
                  • {{ r.titulo || "Sin título" }}
                </li>
              </ul>
            </div>

            <div class="card-foot">
              <button
                class="btn-detalles"
                @click="abrirDetalles(m)"
                type="button"
                :disabled="cargandoDetalle && materiaSeleccionada?.id === m.id"
              >
                {{
                  cargandoDetalle && materiaSeleccionada?.id === m.id
                    ? "Cargando..."
                    : "Ver detalles"
                }}
                <span class="arrow">→</span>
              </button>

              <button
                class="btn-detalles secondary"
                type="button"
                :disabled="guardadosCount(m.id) === 0"
                @click="abrirGuardadosMateria(m)"
                title="Ver guardados de esta materia"
              >
                Ver guardados
                <span class="arrow">→</span>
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
      <div v-if="modalAbierto" class="modal-backdrop" @click="cerrarModal"></div>

      <div v-if="modalAbierto" class="modal" role="dialog" aria-modal="true">
        <div class="modal-header">
          <div class="modal-title-wrap">
            <h3 class="modal-title">{{ materiaSeleccionada?.nombre }}</h3>
            <p class="modal-sub">
              <span class="tag">{{ materiaSeleccionada?.codigo }}</span>
              <span class="tag soft">{{ materiaSeleccionada?.nivel }}</span>
            </p>
          </div>

          <button class="modal-close" @click="cerrarModal" aria-label="Cerrar">✕</button>
        </div>

        <div class="modal-body">
          <p class="section-title">Descripción</p>

          <ul v-if="descripcionLista.length" class="desc-list">
            <li v-for="(d, i) in descripcionLista" :key="i">{{ d }}</li>
          </ul>

          <p v-else-if="descripcionTexto" class="desc-text">{{ descripcionTexto }}</p>

          <p v-else class="muted">No hay descripción registrada para esta asignatura.</p>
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

                  <button
                    class="btn-detalles secondary"
                    type="button"
                    :disabled="!resourceUrl(r)"
                    @click="abrirUrl(resourceUrl(r))"
                  >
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

// 🔧 AJUSTA si tu endpoint de recursos es distinto:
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

      // ✅ sesión
      usuarioId: null,

      // semestre y filtro
      semestreActivo: "PRIMERO",
      textoFiltro: "",

      // modal detalle materia
      modalAbierto: false,
      materiaSeleccionada: null,

      // ✅ guardados por usuario (RUTA)
      cargandoRuta: false,
      rutaPorMateria: {}, // { materiaId: [resource, resource, ...] }

      // modal guardados
      modalGuardados: false,
      materiaGuardados: null,


      //Es enecesario cargar los semestres para que identifique cuantos existe
      //y automaticamente se eactualiza en el frontEnd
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
      if (!q) return this.materiasPorSemestre;

      return this.materiasPorSemestre.filter((m) => {
        const nombre = (m.nombre || "").toLowerCase();
        const codigo = (m.codigo || "").toLowerCase();
        return nombre.includes(q) || codigo.includes(q);
      });
    },

    // ✅ Normaliza SIEMPRE para el modal (lista o texto)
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

    // ✅ cuando cambie de semestre: vuelve a leer guardados desde BD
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

    // ✅ RESUELVE USUARIO ID REAL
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

    // ✅ CLAVE: cargar desde BD lo guardado por usuario para este semestre (tipo RUTA)
    async cargarRutaUsuarioSemestre() {
      if (!this.usuarioId) return;

      this.cargandoRuta = true;
      try {
        // 1) Trae relaciones usuario_recurso (tipo=RUTA) para el semestre actual
        const rels = await listarRutaPorSemestreMateriaFachada(
          this.usuarioId,
          this.semestreActivo,
          null
        );

        const relaciones = Array.isArray(rels) ? rels : [];

        // 2) Agrupar por materiaId y recolectar recursoIds únicos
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

        // 3) Traer detalles de cada recurso (para mostrar títulos/urls)
        //    Si tienes un endpoint batch, aquí se optimiza. Por ahora: Promise.all
        const recursos = await Promise.all(
          recursoIds.map(async (id) => {
            try {
              const { data } = await axios.get(`${API_RECURSOS}/${id}`);
              return data;
            } catch (e) {
              // si falla, devuelvo placeholder
              return { id, titulo: `Recurso ${id}`, url_archivo: null };
            }
          })
        );

        const mapRec = new Map(recursos.map((x) => [x?.id, x]));

        // 4) Convertir byMateria (ids) -> recursos completos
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
        // no rompas la pantalla, solo limpia
        this.rutaPorMateria = {};
      } finally {
        this.cargandoRuta = false;
      }
    },

    // ===== Helpers de UI para guardados =====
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
      this.materiaGuardados = m;
      this.modalGuardados = true;
    },

    cerrarModalGuardados() {
      this.modalGuardados = false;
      this.materiaGuardados = null;
    },

    // url para abrir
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

    // ✅ trae detalle por ID (incluye descripción real)
    async abrirDetalles(m) {
      this.modalAbierto = true;
      this.materiaSeleccionada = m;
      this.cargandoDetalle = true;

      try {
        const detalle = await obtenerPorIdFachada(m.id);

        const descripcion =
          detalle?.descripcion ??
          detalle?.asig_descripcion ??
          detalle?.asigDescripcion ??
          detalle?.descripcionAsignatura ??
          detalle?.descripcion_asignatura ??
          detalle?.detalles ??
          m?.descripcion ??
          null;

        this.materiaSeleccionada = {
          ...m,
          ...detalle,
          descripcion,
        };
      } catch (e) {
        console.error("Error obteniendo detalle:", e);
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
    await this.cargarRutaUsuarioSemestre(); // ✅ carga guardados por usuario/semestre
  },
};
</script>

<style scoped src="../styles/RutaAprendizaje.css"></style>
