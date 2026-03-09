import axios from "axios";

// ✅ cambia si tu backend no está en 8080
const API_HOST = import.meta.env.VITE_API_HOST || "http://localhost:8080";

export const http = axios.create({
  baseURL: API_HOST,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  //Se realizan pruebas de eficiencia y se ha determinado que 80 segundos
  //  es un tiempo adecuado para esperar una respuesta del servidor, especialmente en casos donde se procesan solicitudes complejas o se manejan grandes volúmenes de datos. Este ajuste permite que el cliente tenga suficiente.
  timeout: 80000,
});

const getTokenSafe = () => {
  return (
    localStorage.getItem("auth_token") ||
    localStorage.getItem("token") ||
    localStorage.getItem("authToken") ||
    ""
  );
};

//Manda el token en cada request
http.interceptors.request.use((config) => {
  const token = getTokenSafe()?.trim();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401) {
      localStorage.removeItem("auth_token");
      localStorage.removeItem("auth_user");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);