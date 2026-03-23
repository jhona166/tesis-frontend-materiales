import { http } from "./http";

export const registrarUsuarioFachada = async (payload) => {
  const { data } = await http.post("/auth/registro", payload);
  return data;
};

export const verificarEmailFachada = async (token) => {
  const { data } = await http.get("/auth/verificar-email", {
    params: { token },
  });
  return data;
};