<template>
  <div class="materias-page">
    <main class="page-wrap">
      <div class="materias-container">
        <div class="materias-header">
          <div>
            <h1 class="materias-titulo">Materias de la carrera</h1>
            <p class="materias-subtitulo">
              Administra las asignaturas organizadas por semestre.
            </p>
          </div>

        
        </div>

        <div class="materias-toolbar">
          <input v-model="q" class="materias-input" placeholder="Buscar materia..." />
          <button class="btn-principal" @click="cargarMaterias">Actualizar</button>
          <button class="btn-secundario" @click="abrirModalCrear">Añadir materia</button>
        </div>

        <div v-if="mensajeOk" class="mensaje-ok">
          {{ mensajeOk }}
        </div>

        <div v-if="errorMsg" class="mensaje-error">
          {{ errorMsg }}
        </div>

        <div v-if="loading && materias.length === 0" class="estado-vacio">
          Cargando materias...
        </div>

        <div v-else-if="!loading && agrupadas.length === 0" class="estado-vacio">
          No hay materias registradas.
        </div>

        <div v-else class="semestres-wrap">
          <section v-for="grupo in agrupadas" :key="grupo.key" class="semestre-card">
            <div class="semestre-header">
              <div>
                <h2>{{ grupo.label }}</h2>
                <p>{{ grupo.items.length }} materia(s)</p>
              </div>
            </div>

            <div class="lista-materias">
              <article v-for="item in grupo.items" :key="item.id" class="materia-item">
                <div class="materia-main">
                  <div class="materia-top">
                    <h3>{{ item.nombre }}</h3>
                    <span class="codigo-chip">{{ item.codigo }}</span>
                  </div>

                  <p class="materia-descripcion">
                    {{ obtenerDescripcionTexto(item.descripcion) || "Sin descripción." }}
                  </p>
                </div>

                <div class="materia-actions">
                  <button class="btn-accion btn-editar" @click="abrirEditar(item)">
                    Editar
                  </button>

                  <button class="btn-accion btn-eliminar" @click="eliminarMateria(item)"
                    :disabled="eliminandoId === item.id">
                    {{ eliminandoId === item.id ? "Eliminando..." : "Eliminar" }}
                  </button>
                </div>
              </article>
            </div>
          </section>
        </div>
      </div>
    </main>

    <div v-if="mostrarModal" class="modal-backdrop">
      <div class="modal-card">
        <h2>{{ editandoId ? "Editar materia" : "Nueva materia" }}</h2>

        <div class="form-grid">
          <label class="campo">
            <span>Código</span>
            <input v-model.trim="form.codigo" type="text" placeholder="Ej: MAT101" />
          </label>

          <label class="campo">
            <span>Semestre</span>
            <input v-model.trim="form.nivel" type="text" placeholder="Ej: 1, 2, 3, 4..." />
          </label>

          <label class="campo campo-full">
            <span>Nombre</span>
            <input v-model.trim="form.nombre" type="text" placeholder="Ej: Álgebra Lineal" />
          </label>

          <label class="campo campo-full">
            <span>Descripción</span>
            <textarea v-model.trim="form.descripcion" rows="5" placeholder="Describe la materia..."></textarea>
          </label>
        </div>

        <div class="modal-acciones">
          <button class="btn-cancelar" @click="cerrarModal" :disabled="guardando">
            Cancelar
          </button>

          <button class="btn-guardar" @click="guardarMateria" :disabled="guardando">
            {{ guardando ? "Guardando..." : editandoId ? "Guardar cambios" : "Crear materia" }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import {
  obtenerTodosFachada,
  insertarFachada,
  actualizarFachada,
  eliminarFachada,
  normalizarDescripcion,
} from "../client/Materias.js";

export default {
  name: "MateriasComponente",

  data() {
    return {
      materias: [],
      loading: false,
      guardando: false,
      eliminandoId: null,

      q: "",
      errorMsg: "",
      mensajeOk: "",

      mostrarModal: false,
      editandoId: null,

      form: {
        nombre: "",
        codigo: "",
        nivel: "",
        descripcion: "",
      },
    };
  },

  computed: {
    filtradas() {
      const texto = (this.q || "").toLowerCase().trim();
      if (!texto) return this.materias;

      return this.materias.filter((m) => {
        const nombre = (m.nombre || "").toLowerCase();
        const codigo = (m.codigo || "").toLowerCase();
        const nivel = (m.nivel || "").toLowerCase();
        const descripcion = this.obtenerDescripcionTexto(m.descripcion).toLowerCase();

        return (
          nombre.includes(texto) ||
          codigo.includes(texto) ||
          nivel.includes(texto) ||
          descripcion.includes(texto)
        );
      });
    },

    agrupadas() {
      const mapa = new Map();

      for (const item of this.filtradas) {
        const nivelRaw = (item.nivel || "Sin semestre").toString().trim();
        const key = nivelRaw || "Sin semestre";

        if (!mapa.has(key)) {
          mapa.set(key, []);
        }

        mapa.get(key).push(item);
      }

      return Array.from(mapa.entries())
        .map(([key, items]) => ({
          key,
          label: this.formatearSemestre(key),
          order: this.obtenerOrdenSemestre(key),
          items: [...items].sort((a, b) =>
            (a.nombre || "").localeCompare(b.nombre || "", "es", { sensitivity: "base" })
          ),
        }))
        .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label, "es"));
    },
  },

  mounted() {
    this.cargar();
  },

  methods: {
    limpiarMensajes() {
      this.errorMsg = "";
      this.mensajeOk = "";
    },

    async cargar() {
      this.loading = true;
      this.limpiarMensajes();

      try {
        const data = await obtenerTodosFachada();
        this.materias = Array.isArray(data) ? data : [];
      } catch (error) {
        console.error(error);
        this.errorMsg = "No se pudieron cargar las materias.";
        this.materias = [];
      } finally {
        this.loading = false;
      }
    },

    abrirCrear() {
      this.limpiarMensajes();
      this.editandoId = null;
      this.form = {
        nombre: "",
        codigo: "",
        nivel: "",
        descripcion: "",
      };
      this.mostrarModal = true;
    },

    abrirEditar(item) {
      this.limpiarMensajes();
      this.editandoId = item.id;
      this.form = {
        nombre: item.nombre || "",
        codigo: item.codigo || "",
        nivel: item.nivel || "",
        descripcion: this.obtenerDescripcionTexto(item.descripcion),
      };
      this.mostrarModal = true;
    },

    cerrarModal() {
      this.mostrarModal = false;
      this.editandoId = null;
      this.form = {
        nombre: "",
        codigo: "",
        nivel: "",
        descripcion: "",
      };
    },

    async guardarMateria() {
      this.limpiarMensajes();

      if (!this.form.nombre) {
        this.errorMsg = "El nombre es obligatorio.";
        return;
      }

      if (!this.form.codigo) {
        this.errorMsg = "El código es obligatorio.";
        return;
      }

      if (!this.form.nivel) {
        this.errorMsg = "El semestre es obligatorio.";
        return;
      }

      this.guardando = true;

      try {
        const payload = {
          nombre: this.form.nombre,
          codigo: this.form.codigo,
          nivel: this.form.nivel,
          descripcion: this.form.descripcion,
        };

        if (this.editandoId) {
          await actualizarFachada(this.editandoId, payload);
          this.mensajeOk = "Materia actualizada correctamente.";
        } else {
          await insertarFachada(payload);
          this.mensajeOk = "Materia creada correctamente.";
        }

        this.cerrarModal();
        await this.cargar();
      } catch (error) {
        console.error(error);
        this.errorMsg =
          error?.response?.data?.message ||
          error?.response?.data ||
          "No se pudo guardar la materia.";
      } finally {
        this.guardando = false;
      }
    },

    async eliminarMateria(item) {
      this.limpiarMensajes();

      const confirmado = window.confirm(
        `¿Deseas eliminar la materia "${item.nombre}"?`
      );

      if (!confirmado) return;

      this.eliminandoId = item.id;

      try {
        await eliminarFachada(item.id);
        this.mensajeOk = "Materia eliminada correctamente.";
        await this.cargar();
      } catch (error) {
        console.error(error);
        this.errorMsg =
          error?.response?.data?.message ||
          error?.response?.data ||
          "No se pudo eliminar la materia.";
      } finally {
        this.eliminandoId = null;
      }
    },

    obtenerDescripcionTexto(valor) {
      const normalizado = normalizarDescripcion(valor);

      if (Array.isArray(normalizado)) {
        return normalizado.join(" • ");
      }

      return (normalizado || "").toString().trim();
    },

    formatearSemestre(valor) {
      const limpio = (valor || "").toString().trim();

      if (!limpio) return "Sin semestre";

      const numero = Number(limpio);
      if (!Number.isNaN(numero)) {
        return `${numero}° semestre`;
      }

      return limpio;
    },

    obtenerOrdenSemestre(valor) {
      const limpio = (valor || "").toString().trim().toUpperCase();

      const numero = Number(limpio);
      if (!Number.isNaN(numero)) return numero;

      const mapa = {
        PRIMERO: 1,
        SEGUNDO: 2,
        TERCERO: 3,
        CUARTO: 4,
        QUINTO: 5,
        SEXTO: 6,
        SEPTIMO: 7,
        SÉPTIMO: 7,
        OCTAVO: 8,
        NOVENO: 9,
        DECIMO: 10,
        DÉCIMO: 10,
      };

      return mapa[limpio] || 999;
    },
  },
};
</script>

<style scoped>
:root {
  --color-primary: #0076BD;
  --color-primary-dark: #084771;
  --color-primary-soft: #54AEE2;
  --color-bg: #EEF3F8;
  --color-surface: rgba(255, 255, 255, 0.96);
  --color-border: rgba(148, 163, 184, 0.24);
  --color-text: #0F172A;
  --color-text-soft: #475569;
  --color-text-muted: #64748B;
  --shadow-sm: 0 8px 18px rgba(15, 23, 42, 0.05);
  --shadow-md: 0 14px 30px rgba(15, 23, 42, 0.08);
  --shadow-lg: 0 20px 40px rgba(15, 23, 42, 0.10);
  --radius-xl: 22px;
  --radius-lg: 18px;
  --radius-md: 14px;
  --radius-sm: 12px;
}

.materias-page {
  min-height: 100vh;
  background: var(--color-bg);
  color: var(--color-text);
}

.page-wrap {
  width: 100%;
  min-height: 100vh;
  background: transparent;
}

.materias-container {
  max-width: 1220px;
  margin: 0 auto;
  padding: 2.2rem 1.4rem 3.2rem;
  box-sizing: border-box;
}

/* ===== Header ===== */
.materias-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-bottom: 18px;
  text-align: center;
}

.materias-titulo {
  margin: 0;
  font-family: "Playfair Display SC", serif;
  font-size: clamp(2rem, 2.8vw, 2.8rem);
  font-weight: 500;
  color: var(--color-primary-dark);
  letter-spacing: 0.45px;
  text-align: center;
  width: 100%;
}

.materias-subtitulo {
  margin: 0;
  color: var(--color-text-soft);
  font-size: 0.95rem;
  line-height: 1.5;
  text-align: center;
  max-width: 760px;
}

/* ===== Toolbar ===== */
.materias-toolbar {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 10px;
  flex-wrap: nowrap;
  margin-bottom: 18px;
}

.materias-input {
  flex: 1;
  min-width: 260px;
  max-width: 520px;
  padding: 12px 14px;
  border: 1px solid rgba(148, 163, 184, 0.24);
  border-radius: 14px;
  outline: none;
  font-size: 0.95rem;
  background: #fff;
  color: var(--color-text);
  box-shadow: var(--shadow-sm);
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}

.materias-input::placeholder {
  color: #94A3B8;
}

.materias-input:focus {
  border-color: rgba(0, 118, 189, 0.38);
  box-shadow: 0 0 0 4px rgba(0, 118, 189, 0.10);
}

/* ===== Botones ===== */
.btn-principal,
.btn-secundario,
.btn-accion,
.btn-cancelar,
.btn-guardar {
  border-radius: 12px;
  padding: 10px 16px;
  font-weight: 700;
  font-size: 0.84rem;
  cursor: pointer;
  white-space: nowrap;
  transition:
    background-color 0.18s ease,
    color 0.18s ease,
    transform 0.06s ease,
    opacity 0.18s ease,
    box-shadow 0.15s ease,
    border-color 0.18s ease,
    filter 0.15s ease;
}

.btn-principal,
.btn-guardar {
  border: 1px solid transparent;
  background: linear-gradient(180deg, #0B84CE 0%, #0076BD 100%);
  color: #fff;
  box-shadow: 0 10px 20px rgba(0, 118, 189, 0.18);
}

.btn-principal:hover,
.btn-guardar:hover {
  filter: brightness(0.98);
  box-shadow: 0 14px 24px rgba(8, 71, 113, 0.22);
}

.btn-secundario,
.btn-editar {
  border: 1px solid rgba(0, 118, 189, 0.24);
  background: #fff;
  color: var(--color-primary);
}

.btn-secundario:hover,
.btn-editar:hover {
  background: var(--color-primary);
  color: #fff;
  border-color: transparent;
  box-shadow: 0 10px 18px rgba(0, 118, 189, 0.16);
}

.btn-eliminar,
.btn-cancelar {
  background: #ffffff;
  color: #475569;
  border: 1px solid rgba(148, 163, 184, 0.34);
  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.04);
}

.btn-eliminar:hover,
.btn-cancelar:hover {
  background: #f8fafc;
  color: #0f172a;
  border-color: #94a3b8;
  box-shadow: 0 8px 18px rgba(148, 163, 184, 0.14);
}

button:disabled {
  opacity: 0.65;
  cursor: not-allowed;
  box-shadow: none;
  transform: none;
}

/* ===== Mensajes ===== */
.mensaje-ok {
  background: #ecfdf5;
  color: #166534;
  border: 1px solid rgba(22, 163, 74, 0.16);
  padding: 12px 14px;
  border-radius: 14px;
  margin-bottom: 14px;
  box-shadow: var(--shadow-sm);
}

.mensaje-error {
  background: #fef2f2;
  color: #b91c1c;
  border: 1px solid rgba(220, 38, 38, 0.16);
  padding: 12px 14px;
  border-radius: 14px;
  margin-bottom: 14px;
  box-shadow: var(--shadow-sm);
}

.estado-vacio {
  text-align: center;
  color: var(--color-text-muted);
  padding: 36px 12px;
  background: #ffffff;
  border-radius: 18px;
  border: 1px solid rgba(148, 163, 184, 0.22);
  box-shadow: var(--shadow-sm);
}

/* ===== Semestres ===== */
.semestres-wrap {
  display: grid;
  gap: 18px;
}

.semestre-card {
  background: var(--color-surface);
  border: 1px solid rgba(148, 163, 184, 0.22);
  border-radius: 20px;
  padding: 18px;
  box-shadow:
    0 10px 24px rgba(15, 23, 42, 0.06),
    0 1px 0 rgba(255, 255, 255, 0.72) inset;
}

.semestre-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
  gap: 12px;
  flex-wrap: wrap;
}

.semestre-header h2 {
  margin: 0;
  font-size: 1.28rem;
  color: var(--color-primary-dark);
  font-weight: 800;
}

.semestre-header p {
  margin: 4px 0 0 0;
  color: var(--color-text-muted);
  font-size: 0.9rem;
}

/* ===== Lista materias ===== */
.lista-materias {
  display: grid;
  gap: 12px;
}

.materia-item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  padding: 16px;
  border-radius: 16px;
  background: #ffffff;
  border: 1px solid rgba(148, 163, 184, 0.18);
  box-shadow: var(--shadow-sm);
  flex-wrap: wrap;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease,
    transform 0.18s ease;
}

.materia-item:hover {
  background: rgba(255, 255, 255, 1);
  border-color: rgba(0, 118, 189, 0.24);
  box-shadow:
    0 14px 28px rgba(8, 71, 113, 0.08),
    0 1px 0 rgba(255, 255, 255, 0.7) inset;
  transform: translateY(-2px);
}

.materia-main {
  flex: 1;
  min-width: 280px;
}

.materia-top {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.materia-top h3 {
  margin: 0;
  color: var(--color-text);
  font-size: 1.05rem;
  font-weight: 800;
}

.codigo-chip {
  display: inline-flex;
  align-items: center;
  background: rgba(0, 118, 189, 0.08);
  color: var(--color-primary);
  padding: 6px 10px;
  border-radius: 999px;
  font-size: 0.76rem;
  font-weight: 800;
  border: 1px solid rgba(0, 118, 189, 0.16);
}

.materia-descripcion {
  margin: 0;
  color: var(--color-text-soft);
  line-height: 1.55;
  font-size: 0.92rem;
}

.materia-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
}

/* ===== Modal ===== */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(1.2px);
  -webkit-backdrop-filter: blur(1.2px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  z-index: 50;
}

.modal-card {
  width: 100%;
  max-width: 700px;
  background: white;
  border-radius: 20px;
  padding: 22px;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.16);
  border: 1px solid rgba(148, 163, 184, 0.22);
}

.modal-card h2 {
  margin: 0 0 16px 0;
  color: var(--color-text);
  font-size: 1.3rem;
  font-weight: 800;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.campo {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.campo span {
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--color-text-soft);
}

.campo input,
.campo textarea {
  width: 100%;
  border: 1px solid rgba(148, 163, 184, 0.24);
  border-radius: 14px;
  padding: 12px;
  outline: none;
  font-size: 0.95rem;
  box-sizing: border-box;
  color: var(--color-text);
  box-shadow: var(--shadow-sm);
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}

.campo input:focus,
.campo textarea:focus {
  border-color: rgba(0, 118, 189, 0.38);
  box-shadow: 0 0 0 4px rgba(0, 118, 189, 0.10);
}

.campo-full {
  grid-column: 1 / -1;
}

.modal-acciones {
  display: flex;
  justify-content: end;
  gap: 10px;
  margin-top: 18px;
  flex-wrap: wrap;
}

/* ===== Responsive ===== */
@media (max-width: 768px) {
  .materias-container {
    padding: 14px;
  }

  .materias-titulo {
    font-size: 1.8rem;
  }

  .materias-toolbar {
    flex-wrap: wrap;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .materia-item {
    flex-direction: column;
  }

  .materia-actions {
    width: 100%;
  }

  .modal-acciones {
    align-items: stretch;
  }

  .btn-principal,
  .btn-secundario,
  .btn-accion,
  .btn-cancelar,
  .btn-guardar {
    width: auto;
  }
}

@media (max-width: 640px) {
  .materias-toolbar {
    flex-direction: column;
    align-items: stretch;
  }

  .materias-input,
  .btn-principal,
  .btn-secundario {
    width: 100%;
    max-width: 100%;
  }

  .btn-principal,
  .btn-secundario,
  .btn-accion,
  .btn-cancelar,
  .btn-guardar {
    width: 100%;
  }
}
</style>