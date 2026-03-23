import { http } from "./http";

const URL_BASE = "/ai";

export const preguntarIA = async (prompt, userId = null) => {
  const { data } = await http.post(`${URL_BASE}/ask`, { prompt, userId });
  return data;
};

export const heartbeatIAFachada = async () => {
  const { data } = await http.get(`${URL_BASE}/heartbeat`);
  return data;
};