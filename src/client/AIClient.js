import axios from "axios";

const URL_BASE = "http://localhost:8080/api/ai";

export const preguntarIA = async (prompt, userId = null) => {
  const { data } = await axios.post(`${URL_BASE}/ask`, { prompt, userId });
  return data; // { answer }
};
