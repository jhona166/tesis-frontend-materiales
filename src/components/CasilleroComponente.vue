<template>
  <div class="casillero-page">
    <header class="casillero-header">
      <h1>Casillero</h1>
      <p class="subtitulo">
        Investigaciones guardadas en tu Ruta (por semestre y materia).
      </p>
      <p class="subtitulo" style="margin-top:6px;">
        Semestre: <b>{{ semestre }}</b> • Materia ID: <b>{{ materiaId }}</b> • Guardados: <b>{{ items.length }}</b>
      </p>
    </header>

    <!-- Estados -->
    <div v-if="errorMsg" class="mensaje-error">
      {{ errorMsg }}
    </div>

    <div v-else-if="loading" class="texto-vacio">
      Cargando guardados...
    </div>

    <div v-else-if="items.length === 0" class="texto-vacio">
      Aún no tienes investigaciones guardadas en esta materia.
    </div>

    <!-- Lista (cards) -->
    <ul v-else class="lista-casillero">
      <li v-for="(it, idx) in items" :key="keyItem(it, idx)" class="card-item">
        <div class="card-top">
          <div class="badge badge-internal">
            RUTA
          </div>
        </div>

        <h3 class="titulo">{{ it.titulo || "Sin título" }}</h3>

        <p class="meta">
          <span v-if="it.autores">{{ it.autores }}</span>
          <span v-if="it.anio"> • {{ it.anio }}</span>
          <span v-if="it.tipo"> • {{ it.tipo }}</span>
          <span v-if="it.nivel"> • {{ it.nivel }}</span>
        </p>

        <p v-if="it.resumen" class="resumen">
          {{ resumenCorto(it.resumen) }}
        </p>

        <div class="acciones">
          <button class="btn" :disabled="!it.urlArchivo" @click="abrirUrl(it.urlArchivo)">
            Ver PDF / Archivo
          </button>

          <button
            class="btn btn-danger"
            :disabled="deletingIds.has(it.id)"
            @click="eliminarDeCasillero(it)"
            title="Quitar de tu ruta"
          >
            {{ deletingIds.has(it.id) ? "Eliminando..." : "Eliminar" }}
          </button>
        </div>
      </li>
    </ul>
  </div>
</template>

<script>
import "../styles/Historial.css"; // reutiliza estilos tipo cards
import { getUsuarioSesion } from "../client/UserClient.js";
import { listarRutaPorSemestreMateriaFachada, eliminarUnoFachada } from "../client/UserResourceClient.js";
import { obtenerRecursoPorIdFachada } from "../client/RecursoDetalleClient.js";

export default {
  name: "CasilleroPage",

  data() {
    return {
      usuarioId: null,
      semestre: "",
      materiaId: null,

      items: [],
      loading: false,
      errorMsg: "",

      deletingIds: new Set(),
    };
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
      // /casillero?semestre=PRIMERO&materiaId=10
      this.semestre = String(this.$route.query.semestre || "");
      this.materiaId = Number(this.$route.query.materiaId || 0);
    },

    keyItem(it, idx) {
      return it?.id != null ? String(it.id) : String(idx);
    },

    resumenCorto(t) {
      if (!t) return "";
      return t.length > 220 ? t.slice(0, 220) + "..." : t;
    },

    abrirUrl(url) {
      if (!url) return;
      window.open(url, "_blank", "noopener");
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

        // 1) Traer relaciones (ruta) del usuario
        const rels = await listarRutaPorSemestreMateriaFachada(
          this.usuarioId,
          this.semestre,
          this.materiaId
        );

        const ids = (rels || [])
          .map((x) => x.recursoId)
          .filter((id) => id != null);

        // 2) Traer detalle de recursos para mostrar cards
        const recursos = await Promise.all(
          ids.map((id) => obtenerRecursoPorIdFachada(id).catch(() => null))
        );

        const map = new Map();
        recursos.filter(Boolean).forEach((r) => {
          // normaliza nombres por si vienen en snake_case
          const urlArchivo = r.urlArchivo || r.url_archivo || r.pdfUrl || null;
          map.set(r.id, { ...r, urlArchivo });
        });

        this.items = Array.from(map.values());
      } catch (e) {
        console.error(e);
        this.errorMsg = "No se pudo cargar el casillero. Revisa backend y endpoints.";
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
          semestreId: this.semestre,     // PRIMERO/SEGUNDO...
          materiaId: this.materiaId,
          tipo: "RUTA",
        });

        // ✅ quitar de la vista sin recargar todo
        this.items = this.items.filter((x) => x.id !== it.id);
      } catch (e) {
        console.error("Error eliminando de casillero:", e?.response?.data || e.message || e);
        alert("No se pudo eliminar. Revisa consola / backend.");
      } finally {
        this.deletingIds.delete(it.id);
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
/* Extra para botón eliminar */
.btn-danger {
  border: 1px solid #fecaca;
  background: #fff;
  color: #b91c1c;
}
.btn-danger:hover {
  background: #fee2e2;
}
</style>