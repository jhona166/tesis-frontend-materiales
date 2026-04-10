import { http } from "./http";

export const solicitarRecuperacionFachada = async (correo) => {
  const { data } = await http.post("/auth/recuperar-contrasena", { correo });
  return data;
};

export const restablecerContraseniaFachada = async (token, nuevaContrasenia) => {
  const { data } = await http.post("/auth/restablecer-contrasena", {
    token,
    nuevaContrasenia,
  });
  return data;
};