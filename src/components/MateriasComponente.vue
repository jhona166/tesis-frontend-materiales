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

          <button class="btn-principal" @click="abrirCrear">
            + Añadir materia
          </button>
        </div>

        <div class="materias-toolbar">
          <input
            v-model="q"
            class="materias-input"
            placeholder="Buscar por nombre, código o semestre"
          />

          <button
            class="btn-secundario"
            @click="cargar"
            :disabled="loading"
          >
            {{ loading ? "Cargando..." : "Actualizar" }}
          </button>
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
          <section
            v-for="grupo in agrupadas"
            :key="grupo.key"
            class="semestre-card"
          >
            <div class="semestre-header">
              <div>
                <h2>{{ grupo.label }}</h2>
                <p>{{ grupo.items.length }} materia(s)</p>
              </div>
            </div>

            <div class="lista-materias">
              <article
                v-for="item in grupo.items"
                :key="item.id"
                class="materia-item"
              >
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

                  <button
                    class="btn-accion btn-eliminar"
                    @click="eliminarMateria(item)"
                    :disabled="eliminandoId === item.id"
                  >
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
            <input
              v-model.trim="form.codigo"
              type="text"
              placeholder="Ej: MAT101"
            />
          </label>

          <label class="campo">
            <span>Semestre</span>
            <input
              v-model.trim="form.nivel"
              type="text"
              placeholder="Ej: 1, 2, 3, 4..."
            />
          </label>

          <label class="campo campo-full">
            <span>Nombre</span>
            <input
              v-model.trim="form.nombre"
              type="text"
              placeholder="Ej: Álgebra Lineal"
            />
          </label>

          <label class="campo campo-full">
            <span>Descripción</span>
            <textarea
              v-model.trim="form.descripcion"
              rows="5"
              placeholder="Describe la materia..."
            ></textarea>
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
.materias-page {
  min-height: 100vh;
  background: #eef5ff;
  color: #1f2937;
}

.page-wrap {
  width: 100%;
  min-height: 100vh;
}

.materias-container {
  max-width: 1220px;
  margin: 0 auto;
  padding: 24px;
}

.materias-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 18px;
}

.materias-titulo {
  margin: 0 0 8px 0;
  font-size: clamp(2rem, 3vw, 3rem);
  color: #123c69;
  font-weight: 800;
}

.materias-subtitulo {
  margin: 0;
  color: #5f7ea3;
  font-size: 15px;
}

.materias-toolbar {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-bottom: 18px;
  flex-wrap: wrap;
}

.materias-input {
  flex: 1;
  min-width: 260px;
  padding: 11px 14px;
  border: 1px solid #d7e6fb;
  border-radius: 12px;
  outline: none;
  font-size: 14px;
  background: #fff;
}

.materias-input:focus {
  border-color: #66aee8;
  box-shadow: 0 0 0 3px rgba(102, 174, 232, 0.12);
}

.btn-principal,
.btn-secundario,
.btn-accion,
.btn-cancelar,
.btn-guardar {
  border: none;
  border-radius: 12px;
  padding: 10px 16px;
  font-weight: 700;
  cursor: pointer;
  transition: 0.2s ease;
}

.btn-principal {
  background: #1f6fb2;
  color: white;
}

.btn-principal:hover {
  background: #185b92;
}

.btn-secundario {
  background: #7bb6e6;
  color: white;
}

.btn-secundario:hover {
  background: #68a6d8;
}

.mensaje-ok {
  background: #e7f4ff;
  color: #1565c0;
  border: 1px solid #b9dcff;
  padding: 12px 14px;
  border-radius: 12px;
  margin-bottom: 14px;
}

.mensaje-error {
  background: #fff1f2;
  color: #c62828;
  border: 1px solid #ffcdd2;
  padding: 12px 14px;
  border-radius: 12px;
  margin-bottom: 14px;
}

.estado-vacio {
  text-align: center;
  color: #6b89ad;
  padding: 36px 12px;
  background: #ffffff;
  border-radius: 14px;
  border: 1px solid #dbeafe;
}

.semestres-wrap {
  display: grid;
  gap: 18px;
}

.semestre-card {
  background: #ffffff;
  border: 1px solid #d7e6fb;
  border-radius: 18px;
  padding: 18px;
  box-shadow: 0 10px 28px rgba(84, 126, 176, 0.10);
}

.semestre-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}

.semestre-header h2 {
  margin: 0;
  font-size: 22px;
  color: #174f86;
}

.semestre-header p {
  margin: 4px 0 0 0;
  color: #6c88ab;
  font-size: 14px;
}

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
  border-radius: 14px;
  background: #f7fbff;
  border: 1px solid #e2eefc;
  flex-wrap: wrap;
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
  color: #174f86;
  font-size: 18px;
}

.codigo-chip {
  display: inline-flex;
  align-items: center;
  background: #dff1ff;
  color: #27527e;
  padding: 6px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 800;
}

.materia-descripcion {
  margin: 0;
  color: #5c7798;
  line-height: 1.5;
  font-size: 14px;
}

.materia-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.btn-editar {
  background: #4aa3df;
  color: white;
}

.btn-editar:hover {
  background: #3a8fc8;
}

.btn-eliminar {
  background: #eef4fb;
  color: #59779b;
  border: 1px solid #d7e4f2;
  font-weight: 600;
}

.btn-eliminar:hover {
  background: #e4eef9;
  color: #416586;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(25, 56, 92, 0.35);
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
  box-shadow: 0 18px 50px rgba(67, 105, 149, 0.18);
  border: 1px solid #d9e9fb;
}

.modal-card h2 {
  margin: 0 0 16px 0;
  color: #174f86;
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
  font-size: 14px;
  font-weight: 700;
  color: #45698f;
}

.campo input,
.campo textarea {
  width: 100%;
  border: 1px solid #cfe2f6;
  border-radius: 14px;
  padding: 12px;
  outline: none;
  font-size: 14px;
  box-sizing: border-box;
}

.campo input:focus,
.campo textarea:focus {
  border-color: #4aa3df;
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

.btn-cancelar {
  background: #e9f3ff;
  color: #24598b;
}

.btn-guardar {
  background: #1f6fb2;
  color: white;
}

button:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .materias-container {
    padding: 14px;
  }

  .materias-titulo {
    font-size: 28px;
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
}
</style>