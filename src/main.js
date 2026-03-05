// src/main.js
import { createApp } from "vue";
import "./style.css";
import App from "./App.vue";
import router from "./router/index.js";

import axios from "axios";
import { getTokenSesion, cerrarSesionFachada } from "./client/UserClient.js";

/* =========================
   ✅ PRIMEVUE (GLOBAL)
   ========================= */
import PrimeVue from "primevue/config";
import Button from "primevue/button";
import "primeicons/primeicons.css";
import "./styles/Global.css";
/*
  ✅ Estilos de tema (elige UNO según tu versión)
  ------------------------------------------------
  Si usas PrimeVue v3:
  import "primevue/resources/themes/aura-light-blue/theme.css";
  import "primevue/resources/primevue.min.css";

  Si usas PrimeVue v4 (PrimeOne UI Kit v4):
  (El tema se configura distinto con @primevue/themes)
  Déjalo por ahora y luego te ajusto según tu package.json.
*/

// ✅ Envia token en TODAS las requests si existe
axios.interceptors.request.use(
  (config) => {
    const token = getTokenSesion();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ✅ Si backend responde 401 => cerrar sesión y volver al login
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      cerrarSesionFachada();
      if (router.currentRoute.value?.path !== "/login") {
        router.push("/login");
      }
    }
    return Promise.reject(error);
  }
);

const app = createApp(App);

app.use(router);

/* ✅ activar PrimeVue */
app.use(PrimeVue);

/* ✅ registrar Button global para usar <Button> en cualquier componente */
app.component("Button", Button);

app.mount("#app");