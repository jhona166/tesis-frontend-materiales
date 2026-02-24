<template>
  <div class="registro-container">
    <div class="card">
      <h2>Registro</h2>
      <p class="subtitulo">Completa el formulario para registrarte</p>

      <!-- USUARIO -->
      <label class="campo">
        <span class="label-text">Usuario</span>
        <input
          type="text"
          v-model="form.usuario"
          
        />
      </label>

      <!-- APELLIDO -->
      <label class="campo">
        <span class="label-text">Apellido</span>
        <input
          type="text"
          v-model="form.apellido"
          
        />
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
          <option value="" disabled>Selecciona tu tipo de usuario</option>
          <option value="ESTUDIANTE">Estudiante</option>
          <option value="DOCENTE">Docente</option>
        </select>
      </label>

      <!-- SEMESTRE (solo si es ESTUDIANTE) -->
      <label
        v-if="form.tipoUsuario === 'ESTUDIANTE'"
        class="campo"
      >
        <span class="label-text">Semestre</span>
        <select v-model="form.semestre">
          <option value="" disabled>Selecciona tu semestre</option>
          <option value="NIVELACION">Nivelación</option>
          <option v-for="n in 10" :key="n" :value="n">
            {{ n }}
          </option>
        </select>
      </label>

      <!-- CONTRASEÑA -->
      <label class="campo">
        <span class="label-text">Contraseña</span>
        <div class="password-container">
          <input
            :type="mostrarPass ? 'text' : 'password'"
            v-model="form.contrasena"
            placeholder="********"
          />
          <span class="toggle-icon" @click="mostrarPass = !mostrarPass">
            {{ mostrarPass ? "⊘" : "🔍" }}
          </span>
        </div>
      </label>

      <!-- CONFIRMAR CONTRASEÑA -->
      <label class="campo">
        <span class="label-text">Confirmar Contraseña</span>
        <div class="password-container">
          <input
            :type="mostrarPass2 ? 'text' : 'password'"
            v-model="form.confirmarContrasena"
            placeholder="********"
          />
          <span class="toggle-icon" @click="mostrarPass2 = !mostrarPass2">
            {{ mostrarPass2 ? "⊘" : "🔍" }}
          </span>
        </div>
      </label>

      <!-- MENSAJES -->
      <p v-if="error" class="error">{{ error }}</p>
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

  // Validación básica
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

  // Si es ESTUDIANTE, semestre obligatorio (incluye opción de Nivelación)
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
    semestre: form.value.tipoUsuario === "ESTUDIANTE" ? form.value.semestre : null,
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
  } catch (e) {
    console.error(e);
    error.value = "Error al registrar el usuario";
  } finally {
    cargando.value = false;
  }
};
</script>

::contentReference[oaicite:0]{index=0}
