# AI Copilot Instructions for biblioteca-frontend

## Project Overview
Vue 3 + Vite frontend for a digital library system focused on Materials Science resources. The app provides intelligent search across internal resources and external academic papers (OpenAlex API), with user authentication, learning paths, and a chat interface (placeholder for Ollama integration).

## Architecture

### Core Stack
- **Framework**: Vue 3 with `<script setup>` SFC syntax
- **Build Tool**: Vite (dev: `npm run dev`, build: `npm run build`)
- **Routing**: Vue Router v4 with client-side history mode
- **HTTP Client**: Axios for all backend communication
- **Backend**: Expects Spring Boot API at `http://localhost:8080/api/`

### Directory Structure
```
src/
├── components/     # Dumb page components (LoginComponente, PrincipalComponente, etc.)
├── pages/         # Route page containers that import components
├── client/        # API facade layer (UserClient.js, RecursoClient.js, Materias.js)
├── router/        # Vue Router configuration
└── styles/        # Component-specific CSS files
```

### Key Routes
- `/` → redirects to `/home`
- `/home` → Principal page (main search interface)
- `/login` → User authentication
- `/registro` → User registration
- `/ruta-aprendizaje` → Learning paths

## Client Layer Pattern

**Critical**: All API communication goes through **facade functions** in `src/client/`. Never make axios calls directly from components.

### Pattern Example (UserClient.js)
```javascript
// Internal functions prefixed with standard verbs
const obtenerPorId = async (id) => { /* axios call */ };
const insertar = async (body) => { /* axios call */ };

// Export as 'Fachada' (Facade) suffix
export const obtenerPorIdFachada = async (id) => { return await obtenerPorId(id); };
export const insertarFachada = async (body) => { return await insertar(body); };
```

### Existing Clients
- `UserClient.js`: User CRUD (`obtenerPorIdFachada`, `insertarFachada`, `actualizarFachada`, `eliminarFachada`)
- `Materias.js`: Subject/Course management with search by name/code
- `RecursoClient.js`: Search resources by filters + recommendations (`buscarRecursosFachada`, `obtenerRecomendadosFachada`, `obtenerRecientesFachada`)

**When adding new endpoints**: Create client method with internal function + Fachada export pattern.

## Data Flow Pattern

Components use async/await with axios wrapped in Fachada functions:
```javascript
// In PrincipalComponente.vue
async buscar() {
  this.cargandoBusqueda = true;
  try {
    const resp = await axios.get(API_BUSQUEDA_INTELIGENTE, { params });
    this.resultadosInternos = resp.data || [];
  } catch (e) {
    console.error("Error:", e);
  }
  this.cargandoBusqueda = false;
}
```

**Key conventions**:
- Use `cargando*` boolean flags for loading states
- Store results in data properties (`resultados*`, `mensajes`, etc.)
- Always wrap in try/catch with console.error on failure
- Use v-if conditions to show/hide UI based on loading/error states

## Important Context

### Search Feature
PrincipalComponente.vue implements dual search:
1. **Internal DB search**: Via `/api/busqueda/inteligente` with filters (nivel, tipo, anio)
2. **OpenAlex integration**: External academic paper search via `/api/openalex/cards`
3. **Click tracking**: POSTs to `/api/historial/click` to record user interactions

### Chat Interface
Currently UI placeholder in PrincipalComponente (toggleChat, enviarChat methods). Expects Ollama backend integration (commented as "próximo: Ollama").

### Styling
Each page has corresponding CSS file in `src/styles/` (e.g., `PrincipalComponente.vue` imports `../styles/Principal.css`). Use existing CSS files as reference for class naming conventions.

## Development Workflow

1. **Local backend required**: App expects Spring Boot API on `http://localhost:8080/api/`
2. **Start dev server**: `npm run dev`
3. **Add API endpoints**: Create/update Fachada functions in `src/client/`
4. **Component updates**: Import Fachada methods, use async/await, handle loading/error states

## Component Lifecycle Notes

- Page components (in `pages/`) are thin containers that simply import their component counterpart
- Smart logic lives in component files (`components/`), not pages
- Router configuration in `router/index.js` defines all available routes
- Use Vue 3 Composition API (script setup) for new components unless existing code uses Options API

## External Dependencies

- **OpenAlex API**: Used for external paper search
- **Backend Spring Boot API**: Provides search, user management, resource metadata
- **Ollama** (future): Planned for chat/AI responses, currently stubbed

---

**Last updated**: Feb 1, 2026 | Maintaining this file helps future AI agents understand your codebase structure and conventions.
