<template>
  <main class="ia-page">
    <SidebarMenu />

    <section class="ia-content">
      <header class="ia-header">
       
        <h3 class="titulo-principal" >PANEL DE ADMINISTRACIÓN</h3>
         <p>Monitoreo multiplataforma de Ollama, banco de preguntas y OpenAlex</p>
      </header>

      <section class="ia-card">
        <div class="ia-actions">
          <button class="btn-primary" @click="cargarDatos">
            🔄 Actualizar Lista
          </button>

          <button class="btn-secondary" @click="limpiarFiltros">
            🧹 Limpiar filtros
          </button>

          <span class="ia-pill">
            {{ interaccionesFiltradas.length }} registros visualizados
          </span>
        </div>

        <div class="ia-filtros">
          <div class="filtro-grupo">
            <label>Fecha desde</label>
            <input type="date" v-model="fechaDesde" />
          </div>

          <div class="filtro-grupo">
            <label>Fecha hasta</label>
            <input type="date" v-model="fechaHasta" />
          </div>

          <div class="filtro-grupo">
            <label>Filtrar por tiempo</label>
            <select v-model="filtroTiempo">
              <option value="TODOS">Todos los tiempos</option>
              <option value="ASISTENTE">T. Asistente</option>
              <option value="PREGUNTAS">T. Preguntas</option>
              <option value="OPENALEX">T. OpenAlex</option>
            </select>
          </div>
        </div>

        <div class="column-toggle">
          <button
            class="btn-toggle-columnas"
            type="button"
            @click="mostrarColumnas = !mostrarColumnas"
          >
            Columnas {{ mostrarColumnas ? "▾" : "▸" }}
          </button>
        </div>

        <div v-show="mostrarColumnas" class="column-tabs">
          <button
            v-for="col in columnas"
            :key="col.key"
            type="button"
            class="column-tab"
            :class="{ active: columnasVisibles[col.key] }"
            @click="toggleColumna(col.key)"
          >
            {{ columnasVisibles[col.key] ? "✓" : "×" }} {{ col.label }}
          </button>
        </div>

        <div class="ia-kpis">
          <div class="kpi">
            <span>Total registros</span>
            <strong>{{ resumenFiltrado.totalInteracciones }}</strong>
          </div>

          <div class="kpi">
            <span>Prom. asistente</span>
            <strong>{{ formatearMs(resumenFiltrado.promedioAsistenteMs) }}</strong>
          </div>

          <div class="kpi">
            <span>Prom. preguntas</span>
            <strong>{{ formatearMs(resumenFiltrado.promedioPreguntasMs) }}</strong>
          </div>

          <div class="kpi">
            <span>Prom. OpenAlex</span>
            <strong>{{ formatearMs(resumenFiltrado.promedioOpenalexMs) }}</strong>
          </div>

          <div class="kpi">
            <span>Prom. cant. preguntas</span>
            <strong>{{ resumenFiltrado.promedioCantidadPreguntas.toFixed(2) }}</strong>
          </div>

          <div class="kpi">
            <span>Prom. resultados OpenAlex</span>
            <strong>{{ resumenFiltrado.promedioResultadosOpenalex.toFixed(2) }}</strong>
          </div>
        </div>

        <div class="ia-table-wrap">
          <table class="ia-table">
            <thead>
              <tr>
                <th v-if="columnasVisibles.usuario">Usuario</th>
                <th v-if="columnasVisibles.rol">Rol</th>
                <th v-if="columnasVisibles.modulo">Módulo</th>
                <th v-if="columnasVisibles.tipo">Tipo</th>
                <th v-if="columnasVisibles.tiempoAsistente">T. Asistente</th>
                <th v-if="columnasVisibles.tiempoPreguntas">T. Preguntas</th>
                <th v-if="columnasVisibles.tiempoOpenalex">T. OpenAlex</th>
                <th v-if="columnasVisibles.preguntas">Preg.</th>
                <th v-if="columnasVisibles.resultados">Result.</th>
                <th v-if="columnasVisibles.fecha">Fecha/Hora</th>
                <th v-if="columnasVisibles.detalle">Detalle</th>
                <th v-if="columnasVisibles.prompt">Prompt</th>
              </tr>
            </thead>

            <tbody>
              <tr v-if="cargando">
                <td :colspan="totalColumnasVisibles" class="empty">
                  Cargando datos...
                </td>
              </tr>

              <tr v-else-if="interaccionesFiltradas.length === 0">
                <td :colspan="totalColumnasVisibles" class="empty">
                  No hay datos que coincidan con los filtros aplicados.
                </td>
              </tr>

              <tr v-for="item in interaccionesFiltradas" :key="item.id">
                <td v-if="columnasVisibles.usuario">
                  {{ item.usuario || "Sin usuario" }}
                </td>

                <td v-if="columnasVisibles.rol">
                  {{ item.rol || "Sin rol" }}
                </td>

                <td v-if="columnasVisibles.modulo">
                  <span class="modulo" :class="claseModulo(item.modulo)">
                    {{ item.modulo || "IA" }}
                  </span>
                </td>

                <td v-if="columnasVisibles.tipo">
                  {{ item.tipo || "Sin tipo" }}
                </td>

                <td v-if="columnasVisibles.tiempoAsistente">
                  {{ formatearMs(item.tiempoAsistenteMs) }}
                </td>

                <td v-if="columnasVisibles.tiempoPreguntas">
                  {{ formatearMs(item.tiempoPreguntasMs) }}
                </td>

                <td v-if="columnasVisibles.tiempoOpenalex">
                  {{ formatearMs(item.tiempoOpenalexMs) }}
                </td>

                <td v-if="columnasVisibles.preguntas">
                  {{ item.cantidadPreguntas || 0 }}
                </td>

                <td v-if="columnasVisibles.resultados">
                  {{ item.cantidadResultados || 0 }}
                </td>

                <td v-if="columnasVisibles.fecha">
                  {{ formatearFecha(item.fechaHora) }}
                </td>

                <td v-if="columnasVisibles.detalle" class="detalle-cell">
                  {{ item.detalle || "Sin detalle" }}
                </td>

                <td v-if="columnasVisibles.prompt" class="prompt-cell">
                  {{ item.promptConsulta || "Sin prompt registrado" }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </section>
  </main>
</template>

<script>
import SidebarMenu from "./SidebarMenu.vue";
import {
  listarInteraccionesIa,
  obtenerResumenIa,
} from "../client/IaPersistenciaClient";

export default {
  name: "IaPersistenciaComponente",

  components: {
    SidebarMenu,
  },

  data() {
    return {
      interacciones: [],
      resumen: {
        totalInteracciones: 0,
        promedioAsistenteMs: 0,
        promedioPreguntasMs: 0,
        promedioOpenalexMs: 0,
        promedioCantidadPreguntas: 0,
        promedioResultadosOpenalex: 0,
      },
      fechaDesde: "",
      fechaHasta: "",
      filtroTiempo: "TODOS",
      cargando: false,
      mostrarColumnas: true,

      columnas: [
        { key: "usuario", label: "Usuario" },
        { key: "rol", label: "Rol" },
        { key: "modulo", label: "Módulo" },
        { key: "tipo", label: "Tipo" },
        { key: "tiempoAsistente", label: "T. Asistente" },
        { key: "tiempoPreguntas", label: "T. Preguntas" },
        { key: "tiempoOpenalex", label: "T. OpenAlex" },
        { key: "preguntas", label: "Preg." },
        { key: "resultados", label: "Result." },
        { key: "fecha", label: "Fecha/Hora" },
        { key: "detalle", label: "Detalle" },
        { key: "prompt", label: "Prompt" },
      ],

      columnasVisibles: {
        usuario: true,
        rol: true,
        modulo: true,
        tipo: true,
        tiempoAsistente: true,
        tiempoPreguntas: true,
        tiempoOpenalex: true,
        preguntas: true,
        resultados: true,
        fecha: true,
        detalle: true,
        prompt: true,
      },
    };
  },

  computed: {
    totalColumnasVisibles() {
      const total = Object.values(this.columnasVisibles).filter(Boolean).length;
      return total > 0 ? total : 1;
    },

    interaccionesFiltradas() {
      return this.interacciones.filter((item) => {
        const fechaItem = item.fechaHora ? new Date(item.fechaHora) : null;

        if (!fechaItem) return false;

        if (this.fechaDesde) {
          const desde = new Date(`${this.fechaDesde}T00:00:00`);
          if (fechaItem < desde) return false;
        }

        if (this.fechaHasta) {
          const hasta = new Date(`${this.fechaHasta}T23:59:59`);
          if (fechaItem > hasta) return false;
        }

        if (this.filtroTiempo === "ASISTENTE") {
          return Number(item.tiempoAsistenteMs || 0) > 0;
        }

        if (this.filtroTiempo === "PREGUNTAS") {
          return Number(item.tiempoPreguntasMs || 0) > 0;
        }

        if (this.filtroTiempo === "OPENALEX") {
          return Number(item.tiempoOpenalexMs || 0) > 0;
        }

        return true;
      });
    },

    resumenFiltrado() {
      const lista = this.interaccionesFiltradas;
      const total = lista.length;

      if (total === 0) {
        return {
          totalInteracciones: 0,
          promedioAsistenteMs: 0,
          promedioPreguntasMs: 0,
          promedioOpenalexMs: 0,
          promedioCantidadPreguntas: 0,
          promedioResultadosOpenalex: 0,
        };
      }

      const sumaAsistente = lista.reduce(
        (acc, item) => acc + Number(item.tiempoAsistenteMs || 0),
        0
      );

      const sumaPreguntas = lista.reduce(
        (acc, item) => acc + Number(item.tiempoPreguntasMs || 0),
        0
      );

      const sumaOpenAlex = lista.reduce(
        (acc, item) => acc + Number(item.tiempoOpenalexMs || 0),
        0
      );

      const sumaCantidadPreguntas = lista.reduce(
        (acc, item) => acc + Number(item.cantidadPreguntas || 0),
        0
      );

      const sumaResultados = lista.reduce(
        (acc, item) => acc + Number(item.cantidadResultados || 0),
        0
      );

      return {
        totalInteracciones: total,
        promedioAsistenteMs: sumaAsistente / total,
        promedioPreguntasMs: sumaPreguntas / total,
        promedioOpenalexMs: sumaOpenAlex / total,
        promedioCantidadPreguntas: sumaCantidadPreguntas / total,
        promedioResultadosOpenalex: sumaResultados / total,
      };
    },
  },

  mounted() {
    this.cargarDatos();
  },

  methods: {
    async cargarDatos() {
      try {
        this.cargando = true;

        const [lista, resumen] = await Promise.all([
          listarInteraccionesIa(),
          obtenerResumenIa(),
        ]);

        this.interacciones = Array.isArray(lista) ? lista : [];
        this.resumen = resumen || {};
      } catch (error) {
        console.error("Error al cargar datos IA:", error);
        alert("No se pudieron cargar los datos de persistencia IA.");
      } finally {
        this.cargando = false;
      }
    },

    limpiarFiltros() {
      this.fechaDesde = "";
      this.fechaHasta = "";
      this.filtroTiempo = "TODOS";
    },

    toggleColumna(key) {
      const visibles = Object.values(this.columnasVisibles).filter(Boolean).length;

      if (visibles === 1 && this.columnasVisibles[key]) {
        alert("Debe mantenerse al menos una columna visible.");
        return;
      }

      this.columnasVisibles[key] = !this.columnasVisibles[key];
    },

    formatearMs(valor) {
      const ms = Number(valor || 0);

      if (ms <= 0) return "0 ms";
      if (ms < 1000) return `${ms.toFixed(0)} ms`;

      return `${(ms / 1000).toFixed(2)} s`;
    },

    formatearFecha(fecha) {
      if (!fecha) return "Sin fecha";

      return new Date(fecha).toLocaleString("es-EC", {
        dateStyle: "short",
        timeStyle: "short",
      });
    },

    claseModulo(modulo) {
      const m = String(modulo || "").toUpperCase();

      if (m === "OPENALEX") return "modulo-openalex";
      if (m === "PREGUNTAS") return "modulo-preguntas";

      return "modulo-ia";
    },
  },
};
</script>

<style scoped>
.ia-page {
  min-height: 100vh;
  background: #eef3f8;
  color: #102033;
}

.ia-content {
  padding: 20px;
}

.ia-header {
  text-align: center;
  margin-bottom: 20px;
}

.ia-header p {
  
  text-align: left;
  margin: 0 0 8px;
  font-size: 14px;
  color: #5e7288;
}

.ia-header h1 {
  
  font-family: Georgia, "Times New Roman", serif;
  font-size: 24px;
  letter-spacing: 1px;
  font-weight: 500;
  color: #071629;
}

.ia-card {
  background: #ffffff;
  border-radius: 8px;
  padding: 18px;
  box-shadow: 0 12px 25px rgba(22, 42, 70, 0.08);
}

.ia-actions {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.btn-primary,
.btn-secondary {
  border: none;
  color: #ffffff;
  font-weight: 700;
  font-size: 13px;
  padding: 10px 18px;
  border-radius: 5px;
  cursor: pointer;
}

.btn-primary {
  background: #0787c8;
}

.btn-primary:hover {
  background: #056da3;
}

.btn-secondary {
  background: #64748b;
}

.btn-secondary:hover {
  background: #475569;
}

.ia-pill {
  background: #eef8ff;
  color: #0072ad;
  padding: 9px 16px;
  border-radius: 999px;
  font-size: 13px;
}

.ia-filtros {
  display: grid;
  grid-template-columns: repeat(3, minmax(180px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
  padding: 14px;
  border: 1px solid #dce6f0;
  border-radius: 8px;
  background: #f9fcff;
}

.filtro-grupo {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.filtro-grupo label {
  font-size: 12px;
  font-weight: 700;
  color: #38536d;
}

.filtro-grupo input,
.filtro-grupo select {
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 9px 10px;
  font-size: 13px;
  color: #102033;
  background: #ffffff;
  outline: none;
}

.filtro-grupo input:focus,
.filtro-grupo select:focus {
  border-color: #0787c8;
  box-shadow: 0 0 0 3px rgba(7, 135, 200, 0.12);
}

.column-toggle {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 6px;
}

.btn-toggle-columnas {
  background: transparent;
  border: none;
  font-size: 12px;
  color: #64748b;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
}

.btn-toggle-columnas:hover {
  background: #eef3f8;
  color: #0f172a;
}

.column-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
  padding: 12px;
  border: 1px solid #dce6f0;
  border-radius: 8px;
  background: #f8fbff;
  transition: all 0.2s ease;
}

.column-tab {
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #334155;
  font-size: 12px;
  font-weight: 700;
  padding: 7px 11px;
  border-radius: 999px;
  cursor: pointer;
}

.column-tab.active {
  background: #0787c8;
  color: #ffffff;
  border-color: #0787c8;
}

.column-tab:hover {
  transform: translateY(-1px);
}

.ia-kpis {
  display: grid;
  grid-template-columns: repeat(6, minmax(150px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.kpi {
  border: 1px solid #dce6f0;
  border-radius: 8px;
  padding: 12px;
  background: #f9fcff;
}

.kpi span {
  display: block;
  font-size: 12px;
  color: #63758a;
  margin-bottom: 6px;
}

.kpi strong {
  font-size: 18px;
  color: #0c263f;
}

.ia-table-wrap {
  overflow-x: auto;
  border: 1px solid #d8e1eb;
  border-radius: 6px;
}

.ia-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 1550px;
}

.ia-table th {
  background: #f8fafc;
  color: #000;
  font-size: 13px;
  text-align: left;
  padding: 13px 10px;
  border-bottom: 1px solid #d8e1eb;
}

.ia-table td {
  padding: 12px 10px;
  font-size: 13px;
  border-bottom: 1px solid #edf2f7;
  color: #1f3349;
  vertical-align: top;
}

.empty {
  text-align: center;
  color: #8296ad;
  padding: 18px !important;
}

.modulo {
  display: inline-block;
  padding: 5px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
}

.modulo-ia {
  background: #edf6ff;
  color: #075985;
}

.modulo-preguntas {
  background: #f3f0ff;
  color: #5b21b6;
}

.modulo-openalex {
  background: #ecfdf5;
  color: #047857;
}

.prompt-cell,
.detalle-cell {
  max-width: 280px;
  white-space: normal;
  word-break: break-word;
  color: #334155;
  font-size: 12px;
}

@media (max-width: 1100px) {
  .ia-kpis {
    grid-template-columns: repeat(3, 1fr);
  }

  .ia-filtros {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 700px) {
  .ia-kpis,
  .ia-filtros {
    grid-template-columns: 1fr;
  }

  .ia-actions {
    flex-direction: column;
    align-items: flex-start;
  }

  .ia-header h1 {
    font-size: 19px;
  }
}

.ia-content {
  margin-top: 35px !important;
}
</style>