import axios from "axios";

const API_URL = "http://localhost:8080/api/auth";

export const registrarUsuarioFachada = async (payload) => {
  const { data } = await axios.post(`${API_URL}/registro`, payload);
  return data;
};