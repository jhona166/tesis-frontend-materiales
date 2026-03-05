<template>
  <div class="registro-container">
    <div class="card">
      <h2 class="titulo">Registro</h2>

      <!-- USUARIO -->
      <label class="campo">
        <span class="label-text">Usuario</span>
        <input type="text" v-model="form.usuario" />
      </label>

      <!-- APELLIDO -->
      <label class="campo">
        <span class="label-text">Apellido</span>
        <input type="text" v-model="form.apellido" />
      </label>

      <!-- CORREO -->
      <label class="campo">
        <span class="label-text">Correo Electrónico</span>
        <input
          type="email"
          v-model="form.correo"
          placeholder="usuario@ejemplo.com"
        />
      </label>

      <!-- TIPO USUARIO -->
      <label class="campo">
        <span class="label-text">Tipo de Usuario</span>
        <select v-model="form.tipoUsuario">
          <option value="" disabled>Selecciona el tipo</option>
          <option value="ESTUDIANTE">Estudiante</option>
          <option value="DOCENTE">Docente</option>
        </select>
      </label>

      <!-- SEMESTRE (solo si es ESTUDIANTE) -->
      <label v-if="form.tipoUsuario === 'ESTUDIANTE'" class="campo">
        <span class="label-text">Semestre</span>
        <select v-model="form.semestre">
          <option value="" disabled>Selecciona tu semestre</option>
          <option value="NIVELACION">Nivelación</option>
          <option v-for="n in 10" :key="n" :value="n">{{ n }}</option>
        </select>
      </label>

      <!-- CONTRASEÑA -->
      <label class="campo">
        <span class="label-text">Contraseña</span>

        <div class="input-wrap">
          <input
            :type="mostrarPass ? 'text' : 'password'"
            v-model="form.contrasena"
            placeholder="********"
          />

          <button
            type="button"
            class="eye-btn"
            aria-label="Mostrar contraseña"
            title="Mantén presionado para ver"
            @pointerdown.prevent="mostrarPass = true"
            @pointerup.prevent="mostrarPass = false"
            @pointerleave="mostrarPass = false"
            @pointercancel="mostrarPass = false"
          >
            <!-- Ojo -->
            <svg
              v-if="!mostrarPass"
              class="eye-ico"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                d="M12 5C6.5 5 2.1 8.6 1 12c1.1 3.4 5.5 7 11 7s9.9-3.6 11-7c-1.1-3.4-5.5-7-11-7Zm0 12c-3 0-5.5-2.5-5.5-5.5S9 6 12 6s5.5 2.5 5.5 5.5S15 17 12 17Zm0-9a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"
              />
            </svg>

            <!-- Ojo tachado -->
            <svg
              v-else
              class="eye-ico"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                d="M3.3 2.3 2 3.6l3.1 3.1C2.9 8.6 1.4 10.8 1 12c1.1 3.4 5.5 7 11 7 1.9 0 3.6-.4 5.1-1l3.3 3.3 1.3-1.3L3.3 2.3ZM12 17c-3 0-5.5-2.5-5.5-5.5 0-.7.1-1.3.4-1.9l1.5 1.5a3.5 3.5 0 0 0 4.5 4.5l1.5 1.5c-.6.2-1.2.4-1.9.4Zm0-11c5.5 0 9.9 3.6 11 7-.5 1.4-1.6 3-3.3 4.3l-1.5-1.5a5.5 5.5 0 0 0-7-7L9.7 7.3c.7-.2 1.5-.3 2.3-.3Zm0 3c-.3 0-.6 0-.9.1l3.8 3.8c.1-.3.1-.6.1-.9A3 3 0 0 0 12 9Z"
              />
            </svg>
          </button>
        </div>
      </label>

      <!-- CONFIRMAR CONTRASEÑA -->
      <label class="campo">
        <span class="label-text">Confirmar Contraseña</span>

        <div class="input-wrap">
          <input
            :type="mostrarPass2 ? 'text' : 'password'"
            v-model="form.confirmarContrasena"
            placeholder="********"
          />

          <button
            type="button"
            class="eye-btn"
            aria-label="Mostrar contraseña"
            title="Mantén presionado para ver"
            @pointerdown.prevent="mostrarPass2 = true"
            @pointerup.prevent="mostrarPass2 = false"
            @pointerleave="mostrarPass2 = false"
            @pointercancel="mostrarPass2 = false"
          >
            <!-- Ojo -->
            <svg
              v-if="!mostrarPass2"
              class="eye-ico"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                d="M12 5C6.5 5 2.1 8.6 1 12c1.1 3.4 5.5 7 11 7s9.9-3.6 11-7c-1.1-3.4-5.5-7-11-7Zm0 12c-3 0-5.5-2.5-5.5-5.5S9 6 12 6s5.5 2.5 5.5 5.5S15 17 12 17Zm0-9a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"
              />
            </svg>

            <!-- Ojo tachado -->
            <svg
              v-else
              class="eye-ico"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                d="M3.3 2.3 2 3.6l3.1 3.1C2.9 8.6 1.4 10.8 1 12c1.1 3.4 5.5 7 11 7 1.9 0 3.6-.4 5.1-1l3.3 3.3 1.3-1.3L3.3 2.3ZM12 17c-3 0-5.5-2.5-5.5-5.5 0-.7.1-1.3.4-1.9l1.5 1.5a3.5 3.5 0 0 0 4.5 4.5l1.5 1.5c-.6.2-1.2.4-1.9.4Zm0-11c5.5 0 9.9 3.6 11 7-.5 1.4-1.6 3-3.3 4.3l-1.5-1.5a5.5 5.5 0 0 0-7-7L9.7 7.3c.7-.2 1.5-.3 2.3-.3Zm0 3c-.3 0-.6 0-.9.1l3.8 3.8c.1-.3.1-.6.1-.9A3 3 0 0 0 12 9Z"
              />
            </svg>
          </button>
        </div>
      </label>

      <!-- MENSAJES -->
      <p v-if="error" class="error-msg">{{ error }}</p>
      <p v-if="exito" class="exito">{{ exito }}</p>

      <!-- BOTÓN -->
      <button class="btn-principal" @click="registrar" :disabled="cargando">
        {{ cargando ? "Registrando..." : "Registrarse" }}
      </button>

      <p class="texto-pequeno">
        ¿Ya tienes cuenta?
        <RouterLink to="/login">Inicia sesión aquí</RouterLink>
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { insertarFachada } from "../client/UserClient.js";
import "../styles/RegistroUsuario.css";

const form = ref({
  usuario: "",
  apellido: "",
  correo: "",
  tipoUsuario: "",
  semestre: "",
  contrasena: "",
  confirmarContrasena: "",
});

const mostrarPass = ref(false);
const mostrarPass2 = ref(false);

const error = ref("");
const exito = ref("");
const cargando = ref(false);

const registrar = async () => {
  error.value = "";
  exito.value = "";

  if (
    !form.value.usuario ||
    !form.value.apellido ||
    !form.value.correo ||
    !form.value.tipoUsuario ||
    !form.value.contrasena ||
    !form.value.confirmarContrasena
  ) {
    error.value = "Todos los campos son obligatorios";
    return;
  }

  if (form.value.tipoUsuario === "ESTUDIANTE" && !form.value.semestre) {
    error.value = "Selecciona el semestre";
    return;
  }

  if (form.value.contrasena !== form.value.confirmarContrasena) {
    error.value = "Las contraseñas no coinciden";
    return;
  }

  const body = {
    nombre: form.value.usuario,
    apellido: form.value.apellido,
    correo: form.value.correo,
    rol: form.value.tipoUsuario,
    contrasenia: form.value.contrasena,
    semestre:
      form.value.tipoUsuario === "ESTUDIANTE" ? form.value.semestre : null,
  };

  try {
    cargando.value = true;
    await insertarFachada(body);

    exito.value = "Usuario registrado correctamente";

    form.value = {
      usuario: "",
      apellido: "",
      correo: "",
      tipoUsuario: "",
      semestre: "",
      contrasena: "",
      confirmarContrasena: "",
    };

    mostrarPass.value = false;
    mostrarPass2.value = false;
  } catch (e) {
    console.error(e);
    error.value = "Error al registrar el usuario";
  } finally {
    cargando.value = false;
  }
};
</script>