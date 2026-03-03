<template>
  <div style="padding:24px; max-width: 1200px; margin: 0 auto;">
    <h1>Preguntas (Profesor)</h1>

    <!-- DEBUG CONEXIÓN -->
    <div style="display:flex; gap:10px; align-items:center; margin-bottom:14px;">
      <button @click="probarConexion" :disabled="probando"
        style="padding:10px 14px; border-radius:10px; border:1px solid #e5e7eb; background:white;">
        {{ probando ? "Probando..." : "Probar conexión" }}
      </button>
      <small style="color:#64748b;">
        Si falla: revisa Network (401/403/404/500).
      </small>
    </div>

    <div v-if="errorMsg" style="color:#b91c1c; margin-bottom:12px;">
      {{ errorMsg }}
    </div>

    <!-- PANEL AREAS -->
    <details style="margin-bottom:16px; border:1px solid #e5e7eb; border-radius:12px; padding:12px; background:#fff;">
      <summary style="cursor:pointer; font-weight:800;">Administrar áreas</summary>

      <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-top:12px;">
        <div style="border:1px solid #e5e7eb; border-radius:12px; padding:12px;">
          <b>Área de estudio</b>
          <div style="display:flex; gap:8px; margin-top:10px;">
            <input v-model="nuevaArea" placeholder="Ej: Matemática"
              style="flex:1; padding:10px; border:1px solid #e5e7eb; border-radius:10px;" />
            <button @click="crearArea"
              style="padding:10px 14px; border:none; border-radius:10px; background:#2563eb; color:white;">
              Agregar
            </button>
          </div>

          <ul style="margin-top:12px; padding-left:18px;">
            <li v-for="a in areas" :key="a.id" style="margin:6px 0;">
              {{ a.nombre }}
              <button @click="eliminarArea(a.id)"
                style="margin-left:8px; border:none; background:transparent; color:#ef4444; cursor:pointer;">
                Eliminar
              </button>
            </li>
          </ul>
        </div>

        <div style="border:1px solid #e5e7eb; border-radius:12px; padding:12px;">
          <b>Área específica</b>

          <select v-model.number="areaSelAdmin" @change="cargarEspecificasAdmin"
            style="width:100%; margin-top:10px; padding:10px; border:1px solid #e5e7eb; border-radius:10px;">
            <option :value="null">Selecciona un área</option>
            <option v-for="a in areas" :key="a.id" :value="a.id">{{ a.nombre }}</option>
          </select>

          <div style="display:flex; gap:8px; margin-top:10px;">
            <input v-model="nuevaEsp" placeholder="Ej: Álgebra"
              style="flex:1; padding:10px; border:1px solid #e5e7eb; border-radius:10px;" />
            <button @click="crearEspecifica" :disabled="!areaSelAdmin"
              style="padding:10px 14px; border:none; border-radius:10px; background:#16a34a; color:white;">
              Agregar
            </button>
          </div>

          <ul style="margin-top:12px; padding-left:18px;">
            <li v-for="e in especificasAdmin" :key="e.id" style="margin:6px 0;">
              {{ e.nombre }}
              <button @click="eliminarEspecifica(e.id)"
                style="margin-left:8px; border:none; background:transparent; color:#ef4444; cursor:pointer;">
                Eliminar
              </button>
            </li>
          </ul>
        </div>
      </div>
    </details>

    <!-- FORM GENERAR -->
    <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:14px;">
      <div style="grid-column: 1 / -1;">
        <label style="font-weight:800;">Tema</label>
        <input v-model="tema"
          style="width:100%; padding:10px; border:1px solid #e5e7eb; border-radius:10px;"
          placeholder="Ej: OpenAlex, recomendación..." />
      </div>

      <div>
        <label style="font-weight:800;">Área de estudio</label>
        <select v-model.number="areaId" @change="cargarEspecificas(areaId)"
          style="width:100%; padding:10px; border:1px solid #e5e7eb; border-radius:10px;">
          <option :value="null">— Seleccionar —</option>
          <option v-for="a in areas" :key="a.id" :value="a.id">{{ a.nombre }}</option>
        </select>
      </div>

      <div>
        <label style="font-weight:800;">Área específica</label>
        <select v-model.number="espId"
          style="width:100%; padding:10px; border:1px solid #e5e7eb; border-radius:10px;">
          <option :value="null">— Seleccionar —</option>
          <option v-for="e in especificas" :key="e.id" :value="e.id">{{ e.nombre }}</option>
        </select>
      </div>

      <div>
        <label style="font-weight:800;">Nivel</label>
        <select v-model="nivel" style="width:100%; padding:10px; border:1px solid #e5e7eb; border-radius:10px;">
          <option value="basico">Básico</option>
          <option value="intermedio">Intermedio</option>
          <option value="avanzado">Avanzado</option>
        </select>
      </div>

      <div>
        <label style="font-weight:800;">Tipo</label>
        <select v-model="tipo" style="width:100%; padding:10px; border:1px solid #e5e7eb; border-radius:10px;">
          <option value="desarrollo">Desarrollo</option>
          <option value="abierta">Abierta</option>
          <option value="analisis">Análisis</option>
        </select>
      </div>

      <div>
        <label style="font-weight:800;">Cantidad</label>
        <input v-model.number="cantidad" type="number" min="1" max="20"
          style="width:100%; padding:10px; border:1px solid #e5e7eb; border-radius:10px;" />
      </div>
    </div>

    <div style="display:flex; gap:10px; margin-bottom:16px;">
      <button @click="generar" :disabled="loadingGen"
        style="padding:10px 14px; border-radius:10px; border:none; background:#2563eb; color:white;">
        {{ loadingGen ? "Generando..." : "Generar preguntas" }}
      </button>

      <button @click="buscarBanco" :disabled="loadingBanco"
        style="padding:10px 14px; border-radius:10px; border:1px solid #e5e7eb; background:white;">
        {{ loadingBanco ? "Cargando..." : "Actualizar banco" }}
      </button>
    </div>

    <div v-if="raw" style="margin-bottom:12px; padding:12px; border:1px solid #fde68a; background:#fffbeb; border-radius:12px;">
      <b>Ollama devolvió texto no estructurado:</b>
      <pre style="white-space: pre-wrap; margin-top:8px;">{{ raw }}</pre>
    </div>

    <!-- GENERADAS -->
    <h2>Generadas</h2>
    <div v-if="preguntas.length" style="display:grid; gap:12px; margin-top:10px;">
      <div v-for="p in preguntas" :key="p.numero"
        style="padding:14px; border:1px solid #e5e7eb; border-radius:12px; background:white;">
        <div style="display:flex; justify-content:space-between; gap:10px; align-items:center;">
          <b>#{{ p.numero }} — {{ p.tipo }}</b>
          <button @click="guardarGenerada(p)"
            :disabled="guardandoIds.has(p.numero)"
            style="padding:8px 12px; border-radius:10px; border:none; background:#16a34a; color:white;">
            {{ guardandoIds.has(p.numero) ? "Guardando..." : "Guardar" }}
          </button>
        </div>
        <p style="margin:8px 0 10px;">{{ p.enunciado }}</p>
      </div>
    </div>
    <div v-else style="color:#64748b;">Aún no generas preguntas.</div>

    <!-- BANCO -->
    <h2 style="margin-top:22px;">Banco guardado</h2>
    <div v-if="banco.length" style="display:grid; gap:12px; margin-top:10px;">
      <div v-for="b in banco" :key="b.id"
        style="padding:14px; border:1px solid #e5e7eb; border-radius:12px; background:#f8fafc;">
        <div style="display:flex; justify-content:space-between; gap:10px; align-items:center;">
          <b>#{{ b.id }} — {{ b.tema }} ({{ b.tipo }})</b>
          <div style="display:flex; gap:8px;">
            <button @click="abrirEditar(b)"
              style="padding:8px 12px; border-radius:10px; border:1px solid #e5e7eb; background:white;">
              Editar
            </button>
            <button @click="eliminar(b.id)" :disabled="borrandoIds.has(b.id)"
              style="padding:8px 12px; border-radius:10px; border:none; background:#ef4444; color:white;">
              {{ borrandoIds.has(b.id) ? "Eliminando..." : "Eliminar" }}
            </button>
          </div>
        </div>
        <p style="margin:8px 0 10px;">{{ b.enunciado }}</p>
        <small style="color:#64748b;">
          Área: {{ b.areaNombre || "-" }} / {{ b.espNombre || "-" }}
          • Nivel: {{ b.nivel || "-" }}
          • Creado: {{ fmtFecha(b.creadoAt) }}
        </small>
      </div>
    </div>
    <div v-else style="color:#64748b;">Aún no guardas preguntas.</div>

    <!-- MODAL EDITAR -->
    <div v-if="editOpen" class="modal-overlay" @click.self="cerrarEditar">
      <div class="modal">
        <h3 style="margin-top:0;">Editar pregunta #{{ edit.id }}</h3>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px;">
          <div style="grid-column:1/-1;">
            <label><b>Tema</b></label>
            <input v-model="edit.tema" class="inp" />
          </div>

          <div>
            <label><b>Nivel</b></label>
            <select v-model="edit.nivel" class="inp">
              <option value="basico">Básico</option>
              <option value="intermedio">Intermedio</option>
              <option value="avanzado">Avanzado</option>
            </select>
          </div>

          <div>
            <label><b>Tipo</b></label>
            <select v-model="edit.tipo" class="inp">
              <option value="desarrollo">Desarrollo</option>
              <option value="abierta">Abierta</option>
              <option value="analisis">Análisis</option>
            </select>
          </div>

          <div style="grid-column:1/-1;">
            <label><b>Enunciado</b></label>
            <textarea v-model="edit.enunciado" class="inp" rows="5"></textarea>
          </div>
        </div>

        <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:12px;">
          <button @click="cerrarEditar" class="btn">Cancelar</button>
          <button @click="guardarEdicion" class="btn primary" :disabled="savingEdit">
            {{ savingEdit ? "Guardando..." : "Guardar cambios" }}
          </button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { onMounted, ref } from "vue";
import {
  listarAreasFachada,
  listarEspecificasFachada,
  crearAreaFachada,
  crearEspecificaFachada,
  eliminarAreaFachada,
  eliminarEspecificaFachada
} from "../client/AreasClient.js";
import {
  crearPreguntaBancoFachada,
  listarPreguntasBancoFachada,
  eliminarPreguntaBancoFachada,
  actualizarPreguntaBancoFachada
} from "../client/PreguntasBancoClient.js";
import { generarPreguntasFachada } from "../client/OllamaClient.js";

const errorMsg = ref("");
const probando = ref(false);

// áreas
const areas = ref([]);
const especificas = ref([]);
const areaId = ref(null);
const espId = ref(null);

// admin áreas
const nuevaArea = ref("");
const areaSelAdmin = ref(null);
const nuevaEsp = ref("");
const especificasAdmin = ref([]);

// preguntas
const tema = ref("");
const nivel = ref("intermedio");
const tipo = ref("desarrollo");
const cantidad = ref(5);

const loadingGen = ref(false);
const preguntas = ref([]);
const raw = ref(null);

const banco = ref([]);
const loadingBanco = ref(false);

const guardandoIds = ref(new Set());
const borrandoIds = ref(new Set());

// editar
const editOpen = ref(false);
const savingEdit = ref(false);
const edit = ref({
  id: null, tema: "", nivel: "intermedio", tipo: "desarrollo", enunciado: "",
  areaId: null, espId: null
});
const fmtFecha = (v) => {
  if (!v) return "-";
  try {
    const d = new Date(v);
    return d.toLocaleString("es-EC", { year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit" });
  } catch { return "-"; }
};

const errText = (e) => {
  const status = e?.response?.status;
  const data = e?.response?.data;
  const msg = data || e?.message || "Error";
  return `HTTP ${status || "?"}: ${typeof msg === "string" ? msg : JSON.stringify(msg)}`;
};

const cargarAreas = async () => {
  const data = await listarAreasFachada();
  areas.value = Array.isArray(data) ? data : [];
};

const cargarEspecificas = async (aId) => {
  espId.value = null;
  if (!aId) { especificas.value = []; return; }
  const data = await listarEspecificasFachada(aId);
  especificas.value = Array.isArray(data) ? data : [];
};

const cargarEspecificasAdmin = async () => {
  if (!areaSelAdmin.value) { especificasAdmin.value = []; return; }
  const data = await listarEspecificasFachada(areaSelAdmin.value);
  especificasAdmin.value = Array.isArray(data) ? data : [];
};

const crearArea = async () => {
  errorMsg.value = "";
  if (!nuevaArea.value.trim()) return;
  try {
    await crearAreaFachada(nuevaArea.value.trim());
    nuevaArea.value = "";
    await cargarAreas();
  } catch (e) {
    errorMsg.value = errText(e); // ✅ muestra el error REAL
  }
};

const crearEspecifica = async () => {
  errorMsg.value = "";
  if (!areaSelAdmin.value || !nuevaEsp.value.trim()) return;
  try {
    await crearEspecificaFachada(areaSelAdmin.value, nuevaEsp.value.trim());
    nuevaEsp.value = "";
    await cargarEspecificasAdmin();
  } catch (e) {
    errorMsg.value = errText(e);
  }
};

const eliminarArea = async (id) => {
  errorMsg.value = "";
  try {
    await eliminarAreaFachada(id);
    await cargarAreas();
  } catch (e) {
    errorMsg.value = errText(e);
  }
};

const eliminarEspecifica = async (id) => {
  errorMsg.value = "";
  try {
    await eliminarEspecificaFachada(id);
    await cargarEspecificasAdmin();
  } catch (e) {
    errorMsg.value = errText(e);
  }
};

const generar = async () => {
  errorMsg.value = "";
  raw.value = null;
  preguntas.value = [];
  if (!tema.value.trim()) { errorMsg.value = "Ingresa un tema."; return; }

  loadingGen.value = true;
  try {
    const resp = await generarPreguntasFachada({
      tema: tema.value,
      nivel: nivel.value,
      tipo: tipo.value,
      cantidad: Number(cantidad.value || 5),
    });

    preguntas.value = Array.isArray(resp?.preguntas) ? resp.preguntas : [];
    raw.value = resp?.raw || null;

    if (!preguntas.value.length && !raw.value) errorMsg.value = "No se generaron preguntas.";
  } catch (e) {
    errorMsg.value = errText(e);
  } finally {
    loadingGen.value = false;
  }
};

const guardarGenerada = async (p) => {
  const key = p.numero;
  guardandoIds.value.add(key);
  try {
    await crearPreguntaBancoFachada({
      tema: tema.value,
      nivel: nivel.value,
      tipo: p.tipo || tipo.value,
      enunciado: p.enunciado,
      areaId: areaId.value,
      espId: espId.value,
    });
    await buscarBanco();
  } catch (e) {
    errorMsg.value = errText(e);
  } finally {
    guardandoIds.value.delete(key);
    guardandoIds.value = new Set(guardandoIds.value);
  }
};

const buscarBanco = async () => {
  loadingBanco.value = true;
  try {
    const data = await listarPreguntasBancoFachada({});
    banco.value = Array.isArray(data) ? data : [];
  } catch (e) {
    errorMsg.value = errText(e);
  } finally {
    loadingBanco.value = false;
  }
};

const eliminar = async (id) => {
  borrandoIds.value.add(id);
  try {
    await eliminarPreguntaBancoFachada(id);
    await buscarBanco();
  } catch (e) {
    errorMsg.value = errText(e);
  } finally {
    borrandoIds.value.delete(id);
    borrandoIds.value = new Set(borrandoIds.value);
  }
};

const abrirEditar = (b) => {
  edit.value = {
    id: b.id,
    tema: b.tema,
    nivel: b.nivel,
    tipo: b.tipo,
    enunciado: b.enunciado,
    areaId: b.areaId ?? null,
    espId: b.espId ?? null,
  };
  editOpen.value = true;
};

const cerrarEditar = () => { editOpen.value = false; };

const guardarEdicion = async () => {
  savingEdit.value = true;
  try {
    await actualizarPreguntaBancoFachada(edit.value.id, {
      tema: edit.value.tema,
      nivel: edit.value.nivel,
      tipo: edit.value.tipo,
      enunciado: edit.value.enunciado,
      areaId: edit.value.areaId,
      espId: edit.value.espId,  
    });
    editOpen.value = false;
    await buscarBanco();
  } catch (e) {
    errorMsg.value = errText(e);
  } finally {
    savingEdit.value = false;
  }
};

const probarConexion = async () => {
  probando.value = true;
  errorMsg.value = "";
  try {
    const a = await listarAreasFachada();
    const total = Array.isArray(a) ? a.length : 0;
    errorMsg.value = `✅ Conectado a /api/areas. Total áreas: ${total}`;
  } catch (e) {
    errorMsg.value = errText(e);
  } finally {
    probando.value = false;
  }
};

onMounted(async () => {
  await Promise.all([
    cargarAreas().catch((e) => { errorMsg.value = errText(e); }),
    buscarBanco().catch((e) => { errorMsg.value = errText(e); }),
  ]);
});
</script>

<style scoped>
.modal-overlay{
  position: fixed; inset: 0; background: rgba(0,0,0,.35);
  display:flex; align-items:center; justify-content:center;
  z-index: 9999;
}
.modal{
  width: min(720px, 92vw);
  background: #fff; border-radius: 14px; padding: 16px;
  border: 1px solid #e5e7eb;
}
.inp{
  width:100%;
  padding:10px;
  border:1px solid #e5e7eb;
  border-radius:10px;
}
.btn{
  padding:10px 14px;
  border-radius:10px;
  border:1px solid #e5e7eb;
  background:white;
}
.btn.primary{
  border:none;
  background:#2563eb;
  color:white;
}
</style>