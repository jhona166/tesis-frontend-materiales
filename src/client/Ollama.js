import axios from 'axios';

const API_BASE_URL = 'http://localhost:8080/api/ai';

// Función para generar texto con Ollama.
// Envía directamente al endpoint /generate con un prompt simple.
export const generarTexto = async (prompt, model = 'llama3.1:8b') => {
    try {
        const payload = { prompt, model };
        
        console.log('[Ollama] Enviando request a /generate:', {
            url: `${API_BASE_URL}/generate`,
            payload
        });

        const response = await axios.post(`${API_BASE_URL}/generate`, payload);

        console.log('[Ollama] Respuesta recibida:', response.data);

        // Manejar varias posibles formas de respuesta del backend
        if (response && response.data) {
            if (typeof response.data === 'string') return response.data;
            if (response.data.response) return response.data.response;
            if (response.data.text) return response.data.text;
            if (response.data.answer) return response.data.answer;
            if (response.data.choices && response.data.choices[0] && response.data.choices[0].message) {
                return response.data.choices[0].message.content || '';
            }
            // Fallback: stringify
            return JSON.stringify(response.data);
        }
        return '';
    } catch (error) {
        console.error('[Ollama] Error al generar texto:', {
            status: error?.response?.status,
            statusText: error?.response?.statusText,
            data: error?.response?.data,
            message: error?.message
        });
        throw error;
    }
};

// Fachada para enviar mensajes de chat (convierte a prompt simple)
export const enviarMensajeFachada = async (messages, model = 'llama3.1:8b') => {
    // Convertir messages a un prompt legible
    const promptSimple = messages
        .filter(m => m.role !== 'system')
        .map(m => `${m.role === 'user' ? 'Usuario' : 'Asistente'}: ${m.content}`)
        .join('\n');
    return await generarTexto(promptSimple, model);
};

// Ejemplo de uso para obtener la recomendación (mantener compatibilidad)
export const obtenerRecomendacion = async (query) => {
    const prompt = `Recomiéndame recursos relacionados con: ${query}`;
    return await generarTexto(prompt, 'llama3.1:8b');
};
