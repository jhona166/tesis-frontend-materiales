<template>
    <div class="banco-page">
        <main class="page-wrap" :class="{ 'with-sidebar': menuAbierto }">
            <div class="banco-container">
                <header class="banco-header">
                    <h3 class="banco-titulo">Banco de Preguntas</h3>
                </header>

                <div v-if="errorMsg" class="banco-error">
                    {{ errorMsg }}
                </div>

                <div class="banco-toolbar">
                    <div class="banco-toolbar-top">
                        <input v-model="q" class="input-base banco-input"
                            placeholder="Buscar por tema, enunciado o área..." />

                        <button @click="buscarBanco" :disabled="loadingBanco"
                            :class="['btn-base', 'btn-primary banco-btn-actualizar', { 'btn-loading': loadingBanco }]">
                            <span v-if="loadingBanco" class="typing">
                                <span class="typing-text">Cargando</span>
                                <span class="dot"></span><span class="dot"></span><span class="dot"></span>
                            </span>
                            <span v-else>Actualizar</span>
                        </button>
                    </div>



                    <div class="banco-toolbar-filtros">
                        <select v-model="filtroArea" class="input-base banco-select">
                            <option value="">Todas las áreas</option>
                            <option v-for="area in areasDisponibles" :key="area" :value="area">
                                {{ area }}
                            </option>
                        </select>

                        <select v-model="filtroSubarea" class="input-base banco-select"
                            :disabled="subareasDisponibles.length === 0">
                            <option value="">Todas las subáreas</option>
                            <option v-for="subarea in subareasDisponibles" :key="subarea" :value="subarea">
                                {{ subarea }}
                            </option>
                        </select>
                    </div>
                </div>

                <div v-if="loadingBanco && banco.length === 0" class="empty-text">
                    Cargando banco de preguntas...
                </div>

                <div v-else-if="filtradas.length" class="cards-grid">
                    <div v-for="b in filtradas" :key="b.id" class="bank-card">
                        <div class="question-head">
                            <b>{{ b.id }}.  {{ b.tema }}</b>

                            <div class="mini-actions">
                                <button @click="abrirEditar(b)" class="btn-base btn-light">
                                    Editar
                                </button>

                                <button @click="eliminar(b.id)" :disabled="borrandoIds.has(String(b.id))"
                                    :class="['btn-base', 'btn-delete', { 'btn-loading': borrandoIds.has(String(b.id)) }]">
                                    <span v-if="borrandoIds.has(String(b.id))" class="typing">
                                        <span class="typing-text">Eliminando</span>
                                        <span class="dot"></span><span class="dot"></span><span class="dot"></span>
                                    </span>
                                    <span v-else>Eliminar</span>
                                </button>
                            </div>
                        </div>

                        <p class="question-text">{{ b.enunciado }}</p>

                        <small class="meta-text">
                            Área: {{ b.areaNombre || "-" }} / {{ b.espNombre || "-" }}
                            • Nivel: {{ b.nivel || "-" }}
                            • Creado: {{ fmtFecha(b.creadoAt) }}
                        </small>
                    </div>
                </div>

                <div v-else class="empty-text">
                    No hay preguntas guardadas.
                </div>

                <div v-if="editOpen" class="modal-overlay" @click.self="cerrarEditar">
                    <div class="modal">
                        <h3 class="modal-title">Editar pregunta #{{ edit.id }}</h3>

                        <div class="modal-grid">
                            <div class="full-col">
                                <label class="label-base"><b>Tema</b></label>
                                <input v-model="edit.tema" class="input-base" />
                            </div>

                            <div>
                                <label class="label-base"><b>Nivel</b></label>
                                <select v-model="edit.nivel" class="input-base">
                                    <option value="basico">Básico</option>
                                    <option value="intermedio">Intermedio</option>
                                    <option value="avanzado">Avanzado</option>
                                </select>
                            </div>

                            <div>
                                <label class="label-base"><b>Tipo</b></label>
                                <select v-model="edit.tipo" class="input-base">
                                    <option value="desarrollo">Desarrollo</option>
                                    <option value="abierta">Abierta</option>
                                    <option value="analisis">Análisis</option>
                                </select>
                            </div>

                            <div class="full-col">
                                <label class="label-base"><b>Enunciado</b></label>
                                <textarea v-model="edit.enunciado" class="input-base textarea-base" rows="5"></textarea>
                            </div>
                        </div>

                        <div class="modal-actions">
                            <button @click="cerrarEditar" class="btn-base btn-light">
                                Cancelar
                            </button>

                            <button @click="guardarEdicion"
                                :class="['btn-base', 'btn-primary', { 'btn-loading': savingEdit }]"
                                :disabled="savingEdit">
                                <span v-if="savingEdit" class="typing">
                                    <span class="typing-text">Guardando</span>
                                    <span class="dot"></span><span class="dot"></span><span class="dot"></span>
                                </span>
                                <span v-else>Guardar cambios</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from "vue";
import {
    listarPreguntasBancoFachada,
    eliminarPreguntaBancoFachada,
    actualizarPreguntaBancoFachada
} from "../client/PreguntasBancoClient.js";
import "../styles/Global.css";
import "../styles/BancoPreguntas.css";

const menuAbierto = ref(false);
const q = ref("");
const filtroArea = ref("");
const filtroSubarea = ref("");
const errorMsg = ref("");
const banco = ref([]);
const loadingBanco = ref(false);
const borrandoIds = ref(new Set());

const editOpen = ref(false);
const savingEdit = ref(false);
const edit = ref({
    id: null,
    tema: "",
    nivel: "intermedio",
    tipo: "desarrollo",
    enunciado: "",
    areaId: null,
    espId: null
});

const k = (v) => String(v ?? "");

watch(filtroArea, () => {
    filtroSubarea.value = "";
});

const areasDisponibles = computed(() => {
    return [...new Set(
        banco.value
            .map((b) => (b.areaNombre || "").trim())
            .filter(Boolean)
    )].sort((a, b) => a.localeCompare(b, "es"));
});

const subareasDisponibles = computed(() => {
    return [...new Set(
        banco.value
            .filter((b) => !filtroArea.value || (b.areaNombre || "").trim() === filtroArea.value)
            .map((b) => (b.espNombre || "").trim())
            .filter(Boolean)
    )].sort((a, b) => a.localeCompare(b, "es"));
});

const filtradas = computed(() => {
    const s = (q.value || "").toLowerCase().trim();

    return banco.value.filter((b) => {
        const coincideTexto = !s || [
            b.tema,
            b.enunciado,
            b.areaNombre,
            b.espNombre,
            b.tipo,
            b.nivel
        ]
            .join(" ")
            .toLowerCase()
            .includes(s);

        const coincideArea =
            !filtroArea.value || (b.areaNombre || "").trim() === filtroArea.value;

        const coincideSubarea =
            !filtroSubarea.value || (b.espNombre || "").trim() === filtroSubarea.value;

        return coincideTexto && coincideArea && coincideSubarea;
    });
});

const fmtFecha = (v) => {
    if (!v) return "-";
    try {
        const d = new Date(v);
        return d.toLocaleString("es-EC", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit"
        });
    } catch {
        return "-";
    }
};

const errText = (e) => {
    const status = e?.response?.status;
    const data = e?.response?.data;
    const msg = data || e?.message || "Error";
    return `HTTP ${status || "?"}: ${typeof msg === "string" ? msg : JSON.stringify(msg)}`;
};

const buscarBanco = async () => {
    loadingBanco.value = true;
    errorMsg.value = "";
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
    const key = k(id);
    borrandoIds.value.add(key);
    borrandoIds.value = new Set(borrandoIds.value);

    try {
        await eliminarPreguntaBancoFachada(id);
        await buscarBanco();
    } catch (e) {
        errorMsg.value = errText(e);
    } finally {
        borrandoIds.value.delete(key);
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

const cerrarEditar = () => {
    editOpen.value = false;
};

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

onMounted(async () => {
    await buscarBanco();
});
</script>