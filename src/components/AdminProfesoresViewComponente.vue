<template>
  <div class="admin-profesores-page">
    <header class="page-header">
      <h3 class="titulo-principal profesor-titulo">Administración de Profesores</h3>
      <p class="admin-subtitulo">
        Profesores pendientes y activos.
      </p>
    </header>

    <section class="panel-admin">
      <div class="panel-top">
        <div class="panel-info-admin">
          <span class="badge-admin">Administrador</span>
        </div>

        <button class="btn-refrescar" @click="cargarProfesores" :disabled="loading">
          {{ loading ? "Cargando..." : "Actualizar lista" }}
        </button>
      </div>

      <div v-if="mensajeOk" class="mensaje-ok">
        {{ mensajeOk }}
      </div>

      <div v-if="errorMsg" class="mensaje-error">
        {{ errorMsg }}
      </div>

      <div class="bloques-profesores">
        <!-- PENDIENTES -->
        <div class="bloque-profesores">
          <div class="bloque-header">
            <h2>Profesores pendientes</h2>
            <span class="contador contador-pendientes">{{ pendientes.length }}</span>
          </div>

          <div v-if="loading && pendientes.length === 0" class="estado-vacio">
            Cargando profesores pendientes...
          </div>

          <div v-else-if="!loading && pendientes.length === 0" class="estado-vacio">
            No hay profesores pendientes por aprobar.
          </div>

          <div v-else class="tabla-wrap">
            <table class="tabla-profesores">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Apellido</th>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Comentario</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                <tr v-for="item in pendientes" :key="'pend-' + obtenerId(item)">
                  <td>{{ obtenerId(item) }}</td>
                  <td>{{ item.nombre }}</td>
                  <td>{{ item.apellido }}</td>
                  <td>{{ item.correo }}</td>
                  <td>{{ item.rol }}</td>
                  <td>{{ item.estado }}</td>

                  <td>
                    <textarea
                      v-model="comentariosPendientes[obtenerId(item)]"
                      class="textarea-comentario-tabla"
                      rows="2"
                      placeholder="Escribe un comentario para la aprobación"
                    ></textarea>
                  </td>

                  <td>
                    <div class="acciones">
                      <button
                        class="btn-aprobar"
                        @click="aprobarProfesor(item)"
                        :disabled="procesandoId === obtenerId(item)"
                      >
                        {{ procesandoId === obtenerId(item) ? "Procesando..." : "Aprobar" }}
                      </button>

                      <button
                        class="btn-rechazar"
                        @click="abrirRechazo(item)"
                        :disabled="procesandoId === obtenerId(item)"
                      >
                        Rechazar
                      </button>

                      <button
                        class="btn-eliminar"
                        @click="eliminarProfesor(item)"
                        :disabled="procesandoId === obtenerId(item)"
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- ACTIVOS -->
        <div class="bloque-profesores">
          <div class="bloque-header">
            <h2>Profesores activos</h2>
            <span class="contador contador-activos">{{ activos.length }}</span>
          </div>

          <div v-if="loading && activos.length === 0" class="estado-vacio">
            Cargando profesores activos...
          </div>

          <div v-else-if="!loading && activos.length === 0" class="estado-vacio">
            No hay profesores activos para mostrar.
          </div>

          <div v-else class="tabla-wrap">
            <table class="tabla-profesores">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Apellido</th>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Comentario</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                <tr v-for="item in activos" :key="'act-' + obtenerId(item)">
                  <td>{{ obtenerId(item) }}</td>
                  <td>{{ item.nombre }}</td>
                  <td>{{ item.apellido }}</td>
                  <td>{{ item.correo }}</td>
                  <td>{{ item.rol }}</td>
                  <td>
                    <span class="estado-activo">{{ item.estado }}</span>
                  </td>
                  <td>{{ item.comentario || "-" }}</td>
                  <td>
                    <div class="acciones">
                      <button
                        class="btn-eliminar"
                        @click="eliminarProfesor(item)"
                        :disabled="procesandoId === obtenerId(item)"
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>

    <div v-if="mostrarModalRechazo" class="modal-backdrop">
      <div class="modal-card">
        <h2>Rechazar profesor</h2>
        <p class="modal-texto">
          Ingresa el motivo del rechazo para
          <b>{{ profesorSeleccionado?.nombre }} {{ profesorSeleccionado?.apellido }}</b>.
        </p>

        <textarea
          v-model="motivoRechazo"
          class="textarea-motivo"
          rows="5"
          placeholder="Ejemplo: No cumple con la información requerida."
        ></textarea>

        <div class="modal-acciones">
          <button class="btn-cancelar" @click="cerrarRechazo" :disabled="rechazando">
            Cancelar
          </button>

          <button
            class="btn-confirmar-rechazo"
            @click="confirmarRechazo"
            :disabled="rechazando"
          >
            {{ rechazando ? "Rechazando..." : "Confirmar rechazo" }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import axios from "axios";
import "../styles/Global.css";

export default {
  name: "AdminProfesoresView",
  data() {
    return {
      pendientes: [],
      activos: [],
      loading: false,
      errorMsg: "",
      mensajeOk: "",
      procesandoId: null,

      adminId: localStorage.getItem("adminId") || "",

      mostrarModalRechazo: false,
      profesorSeleccionado: null,
      motivoRechazo: "",
      rechazando: false,
      comentariosPendientes: {},
    };
  },

  mounted() {
    this.cargarProfesores();
  },

  methods: {
    obtenerId(item) {
      return item.id || item.usuId || item.userId;
    },

    limpiarMensajes() {
      this.errorMsg = "";
      this.mensajeOk = "";
    },

    normalizarTexto(valor) {
      return (valor ?? "").toString().trim().toUpperCase();
    },

    esRolProfesor(item) {
      const rol = this.normalizarTexto(item?.rol);
      return rol === "PROFESOR" || rol === "DOCENTE";
    },

    unificarPorId(lista) {
      const mapa = new Map();

      for (const item of lista) {
        const id = this.obtenerId(item);
        if (!mapa.has(id)) {
          mapa.set(id, item);
        }
      }

      return Array.from(mapa.values());
    },

    async cargarProfesores() {
      this.loading = true;
      this.limpiarMensajes();

      try {
        const [pendientesResp, profesoresResp, docentesResp] = await Promise.all([
          axios.get("http://localhost:8080/api/admin/profesores/pendientes"),
          axios.get("http://localhost:8080/api/usuarios/por-rol", {
            params: { rol: "PROFESOR" },
          }),
          axios.get("http://localhost:8080/api/usuarios/por-rol", {
            params: { rol: "DOCENTE" },
          }),
        ]);

        const pendientesData = Array.isArray(pendientesResp.data) ? pendientesResp.data : [];
        const profesoresData = Array.isArray(profesoresResp.data) ? profesoresResp.data : [];
        const docentesData = Array.isArray(docentesResp.data) ? docentesResp.data : [];

        const todosProfes = this.unificarPorId([
          ...profesoresData,
          ...docentesData,
        ]).filter((x) => this.esRolProfesor(x));

        this.pendientes = pendientesData
          .filter((x) => this.esRolProfesor(x))
          .sort((a, b) => this.obtenerId(a) - this.obtenerId(b));

        this.comentariosPendientes = this.pendientes.reduce((acc, profesor) => {
          const id = this.obtenerId(profesor);
          acc[id] = profesor?.comentario || "";
          return acc;
        }, {});

        this.activos = todosProfes
          .filter((x) => this.normalizarTexto(x.estado) === "ACTIVO")
          .sort((a, b) => this.obtenerId(a) - this.obtenerId(b));
      } catch (error) {
        console.error(error);
        this.errorMsg = this.obtenerMensajeError(
          error,
          "No se pudo cargar la lista de profesores."
        );
      } finally {
        this.loading = false;
      }
    },

    async aprobarProfesor(item) {
      this.limpiarMensajes();

      if (!this.adminId) {
        this.errorMsg = "No se encontró el ID del administrador en la sesión.";
        return;
      }

      const id = this.obtenerId(item);
      this.procesandoId = id;

      try {
        const comentario = (this.comentariosPendientes[id] || "").trim();

        const { data } = await axios.post(
          `http://localhost:8080/api/admin/profesores/${id}/aprobar`,
          {
            adminId: Number(this.adminId),
            comentario,
          }
        );

        this.mensajeOk = data?.mensaje || "Profesor aprobado correctamente.";

        const profesorAprobado = {
          ...item,
          estado: "ACTIVO",
          comentario,
        };

        this.pendientes = this.pendientes.filter((x) => this.obtenerId(x) !== id);
        delete this.comentariosPendientes[id];

        const yaExisteEnActivos = this.activos.some((x) => this.obtenerId(x) === id);
        if (!yaExisteEnActivos) {
          this.activos = [...this.activos, profesorAprobado].sort(
            (a, b) => this.obtenerId(a) - this.obtenerId(b)
          );
        }

        localStorage.setItem("adminId", this.adminId);
      } catch (error) {
        console.error(error);
        this.errorMsg = this.obtenerMensajeError(
          error,
          "No se pudo aprobar al profesor."
        );
      } finally {
        this.procesandoId = null;
      }
    },

    abrirRechazo(item) {
      this.limpiarMensajes();
      this.profesorSeleccionado = item;
      this.motivoRechazo = "";
      this.mostrarModalRechazo = true;
    },

    cerrarRechazo() {
      this.mostrarModalRechazo = false;
      this.profesorSeleccionado = null;
      this.motivoRechazo = "";
      this.rechazando = false;
      this.procesandoId = null;
    },

    async confirmarRechazo() {
      this.limpiarMensajes();

      if (!this.adminId) {
        this.errorMsg = "No se encontró el ID del administrador en la sesión.";
        return;
      }

      if (!this.profesorSeleccionado) {
        this.errorMsg = "No se encontró el profesor seleccionado.";
        return;
      }

      const id = this.obtenerId(this.profesorSeleccionado);
      this.rechazando = true;
      this.procesandoId = id;

      try {
        const { data } = await axios.post(
          `http://localhost:8080/api/admin/profesores/${id}/rechazar`,
          {
            adminId: Number(this.adminId),
            motivo: this.motivoRechazo,
          }
        );

        this.mensajeOk = data?.mensaje || "Profesor rechazado correctamente.";
        this.pendientes = this.pendientes.filter((x) => this.obtenerId(x) !== id);
        delete this.comentariosPendientes[id];

        localStorage.setItem("adminId", this.adminId);
        this.cerrarRechazo();
      } catch (error) {
        console.error(error);
        this.errorMsg = this.obtenerMensajeError(
          error,
          "No se pudo rechazar al profesor."
        );
        this.rechazando = false;
        this.procesandoId = null;
      }
    },

    async eliminarProfesor(item) {
      this.limpiarMensajes();

      const id = this.obtenerId(item);
      const nombreCompleto = `${item?.nombre ?? ""} ${item?.apellido ?? ""}`.trim();

      const confirmado = window.confirm(
        `¿Deseas eliminar al profesor ${nombreCompleto || "seleccionado"}?`
      );

      if (!confirmado) return;

      this.procesandoId = id;

      try {
        await axios.delete(`http://localhost:8080/api/usuarios/${id}`);

        this.mensajeOk = "Profesor eliminado correctamente.";
        this.pendientes = this.pendientes.filter((x) => this.obtenerId(x) !== id);
        this.activos = this.activos.filter((x) => this.obtenerId(x) !== id);
        delete this.comentariosPendientes[id];
      } catch (error) {
        console.error(error);
        this.errorMsg = this.obtenerMensajeError(
          error,
          "No se pudo eliminar al profesor."
        );
      } finally {
        this.procesandoId = null;
      }
    },

    obtenerMensajeError(error, fallback) {
      return (
        error?.response?.data?.message ||
        error?.response?.data?.mensaje ||
        error?.response?.data ||
        fallback
      );
    },
  },
};
</script>

<style scoped>
.admin-profesores-page {
  min-height: 100vh;
  background: #eef5ff;
  padding: 24px;
  color: #1e3a5f;
}

.page-header {
  max-width: 1200px;
  margin: 0 auto 20px auto;
}

.page-header h1 {
  margin: 0 0 8px 0;
  font-size: 30px;
  font-weight: 800;
  color: #123c69;
}

.subtitulo {
  margin: 0;
  color: #5f7ea3;
  font-size: 15px;
}

.panel-admin {
  max-width: 1200px;
  margin: 0 auto;
  background: #ffffff;
  border-radius: 18px;
  padding: 20px;
  box-shadow: 0 12px 35px rgba(84, 126, 176, 0.12);
  border: 1px solid #d7e6fb;
}

.panel-top {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 18px;
}

.panel-info-admin {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.badge-admin {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  background: #d9ecff;
  color: #1565c0;
  border-radius: 999px;
  padding: 6px 12px;
  font-size: 13px;
  font-weight: 700;
}

.texto-admin {
  margin: 0;
  color: #4f6f96;
  font-size: 14px;
}

.texto-admin-error {
  color: #c62828;
}

.bloques-profesores {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.bloque-profesores {
  background: #f7fbff;
  border-radius: 16px;
  padding: 16px;
  border: 1px solid #dbeafe;
}

.bloque-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}

.bloque-header h2 {
  margin: 0;
  font-size: 22px;
  color: #174f86;
}

.contador {
  min-width: 34px;
  height: 34px;
  padding: 0 10px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 14px;
}

.contador-pendientes {
  background: #d9efff;
  color: #0f5da8;
}

.contador-activos {
  background: #dff4ff;
  color: #1673b1;
}

.btn-refrescar,
.btn-aprobar,
.btn-rechazar,
.btn-cancelar,
.btn-confirmar-rechazo,
.btn-eliminar {
  border: none;
  border-radius: 12px;
  padding: 10px 16px;
  font-weight: 700;
  cursor: pointer;
  transition: 0.2s ease;
}

.btn-refrescar {
  background: #174f86;
  color: white;
}

.btn-refrescar:hover {
  background: #123f6b;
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
  border: 1px solid #e3f2fd;
}

.tabla-wrap {
  overflow-x: auto;
}

.tabla-profesores {
  width: 100%;
  border-collapse: collapse;
  min-width: 1000px;
  background: white;
  border-radius: 14px;
  overflow: hidden;
}

.tabla-profesores th,
.tabla-profesores td {
  padding: 14px 12px;
  border-bottom: 1px solid #e8f1fb;
  text-align: left;
  font-size: 14px;
  vertical-align: middle;
}

.tabla-profesores th {
  background: #dff1ff;
  color: #27527e;
  font-weight: 800;
}

.acciones {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.btn-aprobar {
  background: #4aa3df;
  color: white;
}

.btn-aprobar:hover {
  background: #3a8fc8;
}

.btn-rechazar {
  background: #7bb6e6;
  color: white;
}

.btn-rechazar:hover {
  background: #68a6d8;
}

.btn-eliminar {
  background: #eef4fb;
  color: #59779b;
  border: 1px solid #d7e4f2;
  font-weight: 600;
  padding: 9px 14px;
}

.btn-eliminar:hover {
  background: #e4eef9;
  color: #416586;
}

.estado-activo {
  display: inline-flex;
  align-items: center;
  background: #dff4ff;
  color: #1565c0;
  padding: 6px 10px;
  border-radius: 999px;
  font-weight: 700;
  font-size: 12px;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(25, 56, 92, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.modal-card {
  width: 100%;
  max-width: 520px;
  background: white;
  border-radius: 20px;
  padding: 22px;
  box-shadow: 0 18px 50px rgba(67, 105, 149, 0.18);
  border: 1px solid #d9e9fb;
}

.modal-card h2 {
  margin: 0 0 10px 0;
  color: #174f86;
}

.modal-texto {
  margin: 0 0 14px 0;
  color: #56779c;
  line-height: 1.5;
}

.textarea-motivo {
  width: 100%;
  border: 1px solid #cfe2f6;
  border-radius: 14px;
  padding: 12px;
  resize: vertical;
  outline: none;
  font-size: 14px;
  box-sizing: border-box;
}

.textarea-motivo:focus {
  border-color: #4aa3df;
}

.modal-acciones {
  display: flex;
  justify-content: end;
  gap: 10px;
  margin-top: 16px;
  flex-wrap: wrap;
}

.btn-cancelar {
  background: #e9f3ff;
  color: #24598b;
}

.btn-confirmar-rechazo {
  background: #4aa3df;
  color: white;
}

button:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.admin-subtitulo {
  margin: 6px 0 14px;
  color: #334155;
  font-size: 1.12rem;
  font-weight: 700;
}

.textarea-comentario-tabla {
  width: 100%;
  min-width: 220px;
  border: 1px solid #cfe2f6;
  border-radius: 12px;
  padding: 10px 12px;
  resize: vertical;
  outline: none;
  font-size: 13px;
  line-height: 1.4;
  box-sizing: border-box;
  background: #fff;
}

.textarea-comentario-tabla:focus {
  border-color: #4aa3df;
}

@media (max-width: 768px) {
  .admin-profesores-page {
    padding: 14px;
  }

  .page-header h1 {
    font-size: 24px;
  }

  .panel-admin {
    padding: 16px;
  }

  .bloque-header h2 {
    font-size: 20px;
  }
}
</style>