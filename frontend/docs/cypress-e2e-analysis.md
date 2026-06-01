# Análisis E2E con Cypress — Frontend LTI ATS

> Reporte de un Senior QA Automation Engineer. **No se realizaron cambios en el código.**
> Objetivo: comprender el estado actual de la aplicación y preparar la estrategia de automatización E2E con Cypress.
> Fecha: 2026-06-01

---

## 1. Resumen ejecutivo

El frontend es una **SPA de seguimiento de candidatos (ATS) para reclutadores** del proyecto LTI, construida con **React 18 + Create React App** (mezcla de JS y TSX). Es una aplicación pequeña, de **4 rutas y 7 componentes**, **sin autenticación ni autorización**, que consume un backend REST en `http://localhost:3010`.

El dominio funcional cubre tres flujos: (1) **alta de candidatos** con subida de CV y secciones dinámicas de educación/experiencia; (2) **listado de posiciones** con filtros (no funcionales aún); y (3) **tablero Kanban del proceso de entrevistas** con drag & drop de candidatos entre etapas y un panel lateral de detalle/registro de entrevistas.

**Implicaciones clave para la automatización:**

| Aspecto | Estado | Impacto en Cypress |
|---|---|---|
| Autenticación | No existe | ✅ No hay barrera de login; tests entran directo a cualquier ruta |
| Selectores estables | Casi inexistentes (`data-testid`/`data-cy` = 0) | ⚠️ **Riesgo alto**: dependeríamos de texto/clases CSS |
| URL del backend | **Hardcodeada** en cada componente (`http://localhost:3010`) | ⚠️ Difícil parametrizar entornos; ideal para `cy.intercept` |
| Drag & Drop | `react-beautiful-dnd` | ⚠️ Difícil de automatizar de forma nativa |
| Manejo de errores | Mayormente `console.error` (silencioso) | ⚠️ Estados de fallo poco observables desde la UI |

**Recomendación general:** invertir primero en **testabilidad** (agregar `data-cy`) y en una estrategia basada en **interceptación de red (`cy.intercept` + fixtures)** para desacoplar las pruebas del backend y de datos hardcodeados.

---

## 2. Arquitectura general

- **Framework:** React `18.3.1` sobre **Create React App** (`react-scripts 5.0.1`).
- **Lenguaje:** TypeScript `4.9.5` configurado, pero el código es **mixto** — `index.tsx`/`Positions.tsx` en TS y el resto de componentes en JS (`.js`). `strict: true` activado en `tsconfig`.
- **Routing:** `react-router-dom 6.23.1` con `BrowserRouter`.
- **UI:** `react-bootstrap 2.10` + `bootstrap 5.3` + `react-bootstrap-icons`.
- **Drag & Drop:** `react-beautiful-dnd 13.1.1` (también figuran `react-dnd` y `react-dnd-html5-backend` en dependencias, pero el código usa `react-beautiful-dnd`).
- **Fechas:** `react-datepicker 6.9`.
- **HTTP:** mezcla de `fetch` (la mayoría) y `axios` (sólo en `candidateService.js`, no usado por los componentes).
- **Puertos:** frontend `:3000`, backend `:3010`.

### Estructura del proyecto

```
frontend/
├── public/
├── src/
│   ├── index.tsx              # Entry point (ReactDOM.createRoot)
│   ├── App.js                 # Definición de rutas (BrowserRouter)
│   ├── components/
│   │   ├── RecruiterDashboard.js   # Home / dashboard
│   │   ├── AddCandidateForm.js     # Formulario alta de candidato
│   │   ├── FileUploader.js         # Subida de CV
│   │   ├── Positions.tsx           # Listado de posiciones + filtros
│   │   ├── PositionDetails.js      # Tablero Kanban del proceso
│   │   ├── StageColumn.js          # Columna (etapa) del tablero
│   │   ├── CandidateCard.js        # Tarjeta de candidato (draggable)
│   │   └── CandidateDetails.js     # Offcanvas de detalle + alta entrevista
│   ├── services/
│   │   └── candidateService.js     # Wrapper axios (uploadCV, sendCandidateData)
│   └── assets/lti-logo.png
├── package.json
└── tsconfig.json
```

### Patrones arquitectónicos

- **Componentes funcionales con hooks** (`useState`, `useEffect`).
- **Estado local por componente**: no hay Redux/Context/Zustand; el estado se levanta vía props (`PositionDetails` → `StageColumn` → `CandidateCard`).
- **Composición padre→hijo** clásica.
- **Capa de servicios parcial e inconsistente**: existe `candidateService.js` (axios) pero la mayoría de los componentes hacen `fetch` directo. No hay cliente HTTP centralizado.
- **Sin separación de capas** (no hay `api/`, `hooks/`, `store/`, `types/` consolidados).

### Dominios funcionales

1. **Candidatos** — alta, detalle, CV, entrevistas.
2. **Posiciones** — listado, filtros, navegación al detalle.
3. **Proceso de entrevistas (Pipeline/Kanban)** — etapas, movimiento de candidatos, scoring.

---

## 3. Inventario de rutas y navegación

### Tabla de rutas

| Ruta | Vista / Propósito | Componente | Guard / Protección | Tipo de acceso |
|---|---|---|---|---|
| `/` | Dashboard del reclutador (home) | `RecruiterDashboard` | Ninguno | **Pública** |
| `/add-candidate` | Formulario de alta de candidato | `AddCandidateForm` | Ninguno | **Pública** |
| `/positions` | Listado de posiciones | `Positions` | Ninguno | **Pública** |
| `/positions/:id` | Tablero del proceso de entrevistas de una posición | `PositionDetails` | Ninguno | **Pública** (param dinámico) |

- **Rutas lazy-loaded:** ❌ Ninguna. Todo se importa estáticamente en `App.js` (no hay `React.lazy`/`Suspense`).
- **Rutas dinámicas con parámetros:** ✅ `/positions/:id` (consumido vía `useParams`).
- **Guards / mecanismos de protección:** ❌ Ninguno. No hay rutas privadas, redirecciones ni control de sesión.
- **Ruta 404 / fallback:** ❌ No definida (no hay `path="*"`).

### Mapa de navegación

```
                 ┌─────────────────────────┐
                 │   /  RecruiterDashboard  │
                 └───────────┬─────────────┘
              ┌──────────────┴───────────────┐
              ▼                               ▼
   ┌────────────────────┐         ┌────────────────────────┐
   │  /add-candidate    │         │   /positions           │
   │  AddCandidateForm  │         │   Positions (listado)  │
   └────────────────────┘         └───────────┬────────────┘
        (sin retorno explícito;               │ "Ver proceso"
         navegación con botón                 ▼
         del navegador)              ┌──────────────────────────┐
                                     │  /positions/:id          │
                                     │  PositionDetails (Kanban)│
                                     │   └─ Offcanvas:          │
                                     │      CandidateDetails    │
                                     └──────────────────────────┘
```

Transiciones implementadas:
- `/` → `/add-candidate` (botón "Añadir Nuevo Candidato", `<Link>`).
- `/` → `/positions` (botón "Ir a Posiciones", `<Link>`).
- `/positions` → `/` (botón "Volver al Dashboard", `navigate('/')`).
- `/positions` → `/positions/:id` (botón "Ver proceso", `navigate(...)`).
- `/positions/:id` → `/positions` (botón "Volver a Posiciones", `navigate('/positions')`).
- `/add-candidate` → **no tiene botón de retorno** (sólo botón nativo del navegador).

---

## 4. Vistas y flujos de negocio

### 4.1 `RecruiterDashboard` (`/`)
- **Propósito:** punto de entrada; dos accesos directos.
- **Acciones:** navegar a "Añadir Candidato" y a "Posiciones".
- **Formularios/tablas/modales:** ninguno.
- **Datos remotos:** ninguno (vista estática).

### 4.2 `AddCandidateForm` (`/add-candidate`)
- **Propósito:** registrar un candidato nuevo.
- **Formulario (campos):** `firstName`*, `lastName`*, `email`* (type=email), `phone` (tel), `address`. Secciones dinámicas:
  - **Educación** (repetible): institución, título, fecha inicio, fecha fin (DatePicker).
  - **Experiencia laboral** (repetible): empresa, puesto, fecha inicio, fecha fin (DatePicker).
- **Acciones:** añadir/eliminar secciones, subir CV (`FileUploader`), enviar.
- **Overlays:** `Alert` de éxito ("Candidato añadido con éxito") y de error.
- **Datos remotos:** `POST /upload` (CV) y `POST /candidates`.
- **Validación:** sólo `required`/`type=email` nativos del navegador; el resto se delega al backend (400 → mensaje).

### 4.3 `FileUploader` (componente embebido)
- **Propósito:** seleccionar y subir el CV.
- **Acciones:** seleccionar archivo, clic en "Subir Archivo" (muestra `Spinner` mientras carga).
- **Datos remotos:** `POST /upload` (multipart/form-data).
- **Estados:** loading (spinner), nombre de archivo, "Archivo subido con éxito".

### 4.4 `Positions` (`/positions`)
- **Propósito:** listar posiciones en tarjetas.
- **Listado:** grilla de `Card` (título, manager, deadline, badge de estado).
- **Filtros (UI presente, lógica NO implementada):** buscar por título, por fecha, por estado, por manager. ⚠️ **Son controles "muertos"** — no filtran nada.
- **Acciones:** "Ver proceso" (navega al detalle), "Editar" (botón **sin handler**), "Volver al Dashboard".
- **Datos remotos:** `GET /positions`.

### 4.5 `PositionDetails` (`/positions/:id`)
- **Propósito:** tablero Kanban del flujo de entrevistas; mover candidatos entre etapas.
- **Listados:** columnas por etapa (`StageColumn`) con tarjetas de candidato (`CandidateCard`).
- **Acciones:** **drag & drop** de candidatos (dispara `PUT /candidates/:id`), abrir detalle de candidato, volver a posiciones.
- **Overlays:** `Offcanvas` lateral (`CandidateDetails`).
- **Datos remotos:** `GET /positions/:id/interviewFlow`, `GET /positions/:id/candidates`, `PUT /candidates/:id`.

### 4.6 `CandidateDetails` (Offcanvas dentro de `/positions/:id`)
- **Propósito:** ver detalle del candidato y registrar una entrevista.
- **Formulario:** notas (textarea) + puntuación (estrellas 1–5 clicables).
- **Datos remotos:** `GET /candidates/:id`, `POST /candidates/:id/interviews`.
- **Comportamiento:** al enviar, actualiza el estado local y cierra el panel.

### Flujos funcionales más importantes

1. **Alta de candidato completa** (datos + educación + experiencia + CV → guardar).
2. **Subida de CV** (independiente, dentro del alta).
3. **Consulta de posiciones** (carga del listado).
4. **Apertura del proceso de una posición** (Kanban con etapas y candidatos).
5. **Mover candidato de etapa (drag & drop)** → persiste con `PUT`.
6. **Ver detalle de candidato** (Offcanvas con educación, experiencia, CV, solicitudes, entrevistas).
7. **Registrar entrevista** (notas + score) desde el detalle.

---

## 5. Componentes críticos

| Componente | Por qué es crítico | Cobertura E2E recomendada |
|---|---|---|
| `AddCandidateForm` | Formulario complejo, secciones dinámicas, fechas, upload, manejo de errores | **Alta** |
| `PositionDetails` | Orquesta 3 llamadas, drag & drop, estado del tablero, panel lateral | **Alta** |
| `CandidateDetails` | Form anidado, fetch dependiente, mutación de estado tras POST | **Alta** |
| `FileUploader` | Subida multipart, estado de carga, reutilizable | **Media** |
| `Positions` | Carga + render de listado; navegación | **Media** |
| `StageColumn` / `CandidateCard` | Reutilizables; soporte de DnD (droppable/draggable) | **Media** (vía DnD) |
| `RecruiterDashboard` | Navegación base | **Baja** (smoke) |

- **Reutilizables:** `FileUploader`, `StageColumn`, `CandidateCard`.
- **Lógica compleja:** `PositionDetails` (transformación anidada `data.interviewFlow.interviewFlow.interviewSteps`, reconciliación candidatos↔etapas por **título de etapa**), `AddCandidateForm` (formateo de fechas, secciones dinámicas).
- **Alta interacción:** drag & drop (`PositionDetails`), formularios dinámicos (`AddCandidateForm`), estrellas de scoring (`CandidateDetails`).

---

## 6. Inventario de APIs y servicios

Base URL: **`http://localhost:3010`** (hardcodeada en cada componente).

| # | Endpoint | Método | Propósito | Consumidor (vista/componente) | Crítico negocio |
|---|---|---|---|---|---|
| 1 | `/positions` | GET | Listar posiciones | `Positions.tsx` | Alta |
| 2 | `/positions/:id/interviewFlow` | GET | Etapas del flujo de entrevista de una posición | `PositionDetails.js` | Alta |
| 3 | `/positions/:id/candidates` | GET | Candidatos de una posición (con etapa actual y score) | `PositionDetails.js` | Alta |
| 4 | `/candidates` | POST | Crear candidato | `AddCandidateForm.js` (también `candidateService.sendCandidateData`) | **Crítica** |
| 5 | `/candidates/:id` | GET | Detalle de candidato (educación, experiencia, CV, solicitudes, entrevistas) | `CandidateDetails.js` | Alta |
| 6 | `/candidates/:id` | PUT | Actualizar etapa del candidato (drag & drop) | `PositionDetails.js` | **Crítica** |
| 7 | `/candidates/:id/interviews` | POST | Registrar entrevista (notas + score) | `CandidateDetails.js` | Alta |
| 8 | `/upload` | POST | Subir CV (multipart/form-data) | `FileUploader.js` (también `candidateService.uploadCV`) | Media |

> ⚠️ **Hallazgo de consistencia:** el frontend llama `POST /candidates/:id/interviews`, pero las rutas del backend revisadas (`candidateRoutes.ts`) sólo exponen `POST /`, `GET /:id` y `PUT /:id`. **El endpoint de entrevistas podría no estar implementado** → el flujo "Registrar Nueva Entrevista" es candidato a fallar y a ser **mockeado** en E2E.
>
> ⚠️ El frontend usa `interviewFlow` (camelCase) y el backend define la ruta como `/:id/interviewflow` (minúsculas). Funciona porque Express enruta case-insensitive por defecto, pero conviene tenerlo presente.

### Dependencias externas
- **Backend REST propio** (`:3010`) — única dependencia.
- **Base de datos PostgreSQL** detrás del backend (datos de seed). No hay servicios de terceros (sin Auth0, sin Stripe, sin analytics externos).

### Candidatos a mocking / interceptación con Cypress
- **Todos los GET** (`/positions`, `/positions/:id/interviewFlow`, `/positions/:id/candidates`, `/candidates/:id`) → ideales para `cy.intercept` con **fixtures** y controlar datos/estados (vacío, error, latencia).
- **`POST /upload`** → mockear para no depender del filesystem del backend.
- **`POST /candidates/:id/interviews`** → mockear obligatoriamente (posible endpoint inexistente).
- **`POST /candidates` y `PUT /candidates/:id`** → según el tipo de test: stub en pruebas de UI; reales en pruebas de integración E2E "full".

---

## 7. Autenticación y autorización

- **Flujo de login:** ❌ **No existe**. No hay pantalla de login, registro ni logout.
- **Manejo de tokens:** ❌ Ninguno. Las peticiones no envían `Authorization` ni cookies de sesión.
- **Guards:** ❌ Ninguno (todas las rutas públicas).
- **Interceptors:** ❌ No hay interceptores de `axios` ni wrappers de `fetch`.
- **Roles / permisos:** ❌ No hay modelo de roles en el frontend (el dominio menciona "reclutador" sólo como contexto de UI).

### Implicación para Cypress
No se requiere autenticación: los tests **navegan directo** (`cy.visit('/positions')`) sin sesión previa. Esto **simplifica enormemente** el setup. No se necesita `cy.session`, login programático ni siembra de tokens.

> Si en el futuro se añade auth, la práctica recomendada sería: login vía petición HTTP (`cy.request` al endpoint de login) + `cy.session` para cachear el estado, evitando pasar por el formulario en cada test. Hoy **no aplica**.

---

## 8. Selectores para automatización

### Estado actual (auditoría de atributos)

| Atributo | Presencia |
|---|---|
| `data-testid` | ❌ 0 |
| `data-cy` | ⚠️ Parcial — añadidos en la interfaz `position` (ver §8.1) |
| `data-test` | ❌ 0 |
| `id` únicos | ⚠️ Parcial — vía `controlId` de react-bootstrap |
| `aria-label` | ⚠️ Escaso (`aria-label="File"`, `aria-label="rating"`) |

### 8.1 `data-cy` disponibles en la interfaz `position` (añadidos para Cypress)

Selectores estables agregados específicamente para automatizar el ejercicio de la página de proceso de entrevistas (`/positions/:id`). Son los **mínimos necesarios** y no alteran lógica de negocio, estilos ni comportamiento.

| Selector | Ubicación (componente / nodo) | Propósito en los tests |
|---|---|---|
| `[data-cy="position-page"]` | `PositionDetails.js` → `<Container>` raíz | Confirmar que la página de la posición cargó |
| `[data-cy="position-title"]` | `PositionDetails.js` → `<h2>` con `{positionName}` | Aseverar el título de la posición |
| `[data-cy="hiring-stage-column"]` | `StageColumn.js` → `<Card>` raíz (también es la `Droppable` zone) | Listar todas las columnas del Kanban / dropzone destino para DnD |
| `[data-cy="hiring-stage-column"][data-cy-stage-id="<id>"]` | `StageColumn.js` → mismo `<Card>` | Seleccionar una columna específica por `stage.id` |
| `[data-cy="candidate-card"]` | `CandidateCard.js` → `<Card>` raíz (también `Draggable`) | Listar todas las tarjetas / origen para DnD |
| `[data-cy="candidate-card"][data-cy-candidate-id="<id>"]` | `CandidateCard.js` → mismo `<Card>` | Seleccionar una tarjeta específica por `candidate.id` |
| `[data-cy="candidate-name"]` | `CandidateCard.js` → `<Card.Title>` | Aseverar el nombre visible del candidato |

> **Convención:** se usa un `data-cy` por **tipo** (`hiring-stage-column`, `candidate-card`) más un atributo auxiliar `data-cy-<id-key>` con el id de la entidad. Esto evita romper la unicidad de `data-cy` y permite combinar selectores tipo + id (`[data-cy="candidate-card"][data-cy-candidate-id="42"]`) sin depender de coincidencia por prefijo (`^=`).

> **Drop zone para DnD:** la `Droppable` de `react-beautiful-dnd` envuelve el `<Card>` raíz de `StageColumn`, así que el mismo `[data-cy="hiring-stage-column"]` sirve como zona destino del drag and drop. No se añadió un selector específico para la dropzone.

**`id`/`controlId` disponibles (estables y aprovechables hoy):**
- `AddCandidateForm`: `firstName`, `lastName`, `email`, `phone`, `address`, `cv`.
- `CandidateDetails`: `formNotes`, `formScore`.
- DnD: `droppableId` = índice de etapa (`"0"`, `"1"`...), `draggableId` = `candidate.id`.

**Lo que NO es estable (riesgo alto):**
- Botones identificados **sólo por texto visible**: "Añadir Nuevo Candidato", "Ir a Posiciones", "Ver proceso", "Editar", "Enviar", "Subir Archivo", "Volver al Dashboard", "Registrar", "Añadir Educación", "Añadir Experiencia Laboral".
- Tarjetas de posición/candidato sin identificador propio (usan `key={index}`).
- Estados representados por **clases de Bootstrap** (`bg-warning`, `bg-success`, `badge`) y por **emojis** (🟢 rating, ★ score).
- Inputs de filtro en `Positions` **sin `name`/`id`** (sólo `placeholder`).

### Riesgos
- Predominan **selectores por texto y por clases CSS** → frágiles ante cambios de copy, i18n o estilos.
- `key={index}` en listas → los selectores posicionales pueden romperse al reordenar.
- El estado visual depende de **emojis** (difícil aserción robusta del rating/score).

### Recomendaciones de testabilidad (requieren cambio de código — **fuera del alcance de este análisis**, pero priorizadas)
1. Añadir `data-cy` a todos los elementos interactivos clave. Convención sugerida:
   - Botones de navegación: `data-cy="nav-add-candidate"`, `nav-positions`, `back-dashboard`, `back-positions`.
   - Acciones: `data-cy="submit-candidate"`, `add-education`, `add-experience`, `upload-cv`, `register-interview`.
   - Listas: `data-cy="position-card"` + `data-cy-id={position.id}`; `data-cy="candidate-card"` + `data-cy-id={candidate.id}`.
   - Estado: exponer el estado como atributo, p. ej. `data-cy="position-status" data-status="Open"` en vez de depender de la clase del badge.
   - Mensajes: `data-cy="success-alert"`, `data-cy="error-alert"`.
2. Reemplazar `key={index}` por `key={item.id}`.
3. Añadir `name`/`id` a los inputs de filtro de `Positions`.
4. Mientras tanto, usar `cypress-testing-library` (`findByRole`, `findByText`) como puente para reducir fragilidad sin tocar el código.

---

## 9. Riesgos para Cypress

| Riesgo | Detalle | Mitigación en Cypress |
|---|---|---|
| **Selectores frágiles** | Sin `data-cy`; dependencia de texto/clases | `data-cy` (idealmente) o `cy.contains`/`findByRole` + plan de hardening |
| **URL backend hardcodeada** | `http://localhost:3010` repetido en cada componente | `cy.intercept('http://localhost:3010/**')`; documentar `baseUrl` y env |
| **Drag & Drop (`react-beautiful-dnd`)** | El DnD nativo de HTML5 mouse-events no funciona bien; rbd requiere secuencia específica | Usar `@4tw/cypress-drag-drop` o simular con eventos de teclado/posición; o validar el efecto vía `PUT` interceptado |
| **Datos hardcodeados** | Opciones de managers/estados fijas en el `<select>`; filtros sin lógica | No probar filtros como funcionales (no lo son); documentar como "UI muerta" |
| **Filtros no funcionales** | Inputs de búsqueda en `Positions` no filtran | No crear casos de filtrado positivo; sólo verificar que existen |
| **Errores silenciosos** | Muchos `catch` sólo hacen `console.error` | Aserciones vía red interceptada, no vía UI; vigilar ausencia de feedback |
| **Cargas asíncronas** | `useEffect` con múltiples `fetch` en paralelo (`PositionDetails`) | `cy.intercept().as()` + `cy.wait('@alias')` para evitar flakiness |
| **Race condition real** | En `PositionDetails`, `fetchInterviewFlow` y `fetchCandidates` corren en paralelo y ambos hacen `setStages`; el render final de candidatos depende del orden | Interceptar y esperar AMBAS respuestas antes de asertar el tablero |
| **Reconciliación por título** | Candidatos se asignan a etapa comparando `currentInterviewStep === stage.title` (string) | Las fixtures deben mantener coherencia exacta de strings |
| **Endpoint de entrevistas dudoso** | `POST /candidates/:id/interviews` puede no existir en backend | Mockear siempre en E2E |
| **DatePicker** | `react-datepicker` abre overlay con calendario | Escribir el valor directo o seleccionar día con selectores del datepicker |
| **Animaciones / Offcanvas** | `Offcanvas` y badges con transiciones | `cy.get(...).should('be.visible')` (Cypress espera animaciones); evitar timings fijos |
| **Spinner de upload** | Estado de carga transitorio | Interceptar `/upload` con respuesta controlada |
| **`window.alert`/`confirm`** | No se usan (revisado) | Sin acción necesaria |
| **WebSockets / timers / feature flags** | ❌ No existen | Sin riesgo |

---

## 10. Estrategia de automatización (backlog priorizado)

Leyenda — **P**: Prioridad · **C**: Complejidad.

### 🔹 Smoke Tests (validar que la app funciona)

| ID | Escenario | P | C | Dependencias | Valor de negocio |
|---|---|---|---|---|---|
| SMK-01 | La home `/` carga (logo + título + 2 botones) | Alta | Baja | Ninguna | Disponibilidad básica |
| SMK-02 | Navegar `/` → `/add-candidate` y renderizar el formulario | Alta | Baja | Routing | Acceso al alta |
| SMK-03 | Navegar `/` → `/positions` y renderizar listado (GET mock) | Alta | Baja | `GET /positions` | Acceso a posiciones |
| SMK-04 | Abrir `/positions/:id` y renderizar el tablero (GETs mock) | Alta | Media | GETs flow+candidates | Acceso al pipeline |

### 🔹 Critical Path Tests (procesos críticos del negocio)

| ID | Escenario | P | C | Dependencias | Valor de negocio |
|---|---|---|---|---|---|
| CRP-01 | Alta de candidato con datos mínimos válidos → `POST /candidates` 201 → alerta de éxito | Alta | Media | `POST /candidates` | **Core**: ingreso de talento |
| CRP-02 | Alta con educación + experiencia (secciones dinámicas) y fechas | Alta | Alta | `POST /candidates` | Datos completos del candidato |
| CRP-03 | Subir CV → `POST /upload` → "Archivo subido con éxito" | Alta | Media | `POST /upload` | Adjuntar CV |
| CRP-04 | Mover candidato entre etapas (DnD) → `PUT /candidates/:id` | Alta | Alta | DnD + `PUT` | **Core**: avance del proceso |
| CRP-05 | Abrir detalle de candidato (Offcanvas) → `GET /candidates/:id` | Alta | Media | `GET /candidates/:id` | Evaluación del candidato |
| CRP-06 | Registrar entrevista (notas + score) → `POST .../interviews` | Media | Media | endpoint (mock) | Scoring del candidato |

### 🔹 Regression Tests (cada release)

| ID | Escenario | P | C | Dependencias | Valor de negocio |
|---|---|---|---|---|---|
| REG-01 | Validación: enviar alta con campos requeridos vacíos (bloqueo nativo) | Media | Baja | — | Calidad de datos |
| REG-02 | Backend responde 400 al crear candidato → alerta de error visible | Media | Media | `POST` 400 mock | Manejo de errores |
| REG-03 | Backend responde 500 → mensaje "Error interno del servidor" | Media | Media | `POST` 500 mock | Robustez |
| REG-04 | Añadir y eliminar secciones de educación/experiencia | Media | Media | — | Integridad del form |
| REG-05 | `GET /positions` vacío → listado sin tarjetas (estado vacío) | Media | Baja | mock vacío | Estado vacío |
| REG-06 | `GET /positions` error → no rompe la vista (manejo silencioso) | Baja | Baja | mock error | Resiliencia |
| REG-07 | Navegación completa entre las 4 vistas (ida y vuelta) | Media | Baja | Routing | Integridad de navegación |
| REG-08 | Formato de fecha del deadline (dd/mm/yyyy) en tarjetas | Baja | Baja | `GET /positions` | Presentación correcta |
| REG-09 | Badge de estado por valor (Open/Contratado/Borrador/otros) | Baja | Baja | `GET /positions` | Presentación correcta |
| REG-10 | Rating de candidato renderiza N indicadores según `averageScore` | Baja | Media | `GET candidates` | Presentación correcta |
| REG-11 | Filtros de `Positions` existen pero no filtran (documentar comportamiento) | Baja | Baja | — | Expectativa realista |

---

## 11. Propuesta de estructura de proyecto Cypress

> Recomendación: **proyecto Cypress dentro de `frontend/`** (comparte `node_modules` y entorno). Estrategia **híbrida**: mayoría de tests con `cy.intercept` + fixtures (rápidos, deterministas), más un subconjunto "E2E full" contra backend real.

```
frontend/
├── cypress/
│   ├── e2e/
│   │   ├── smoke/
│   │   │   ├── home.cy.js
│   │   │   ├── navigation.cy.js
│   │   │   └── positions-load.cy.js
│   │   ├── candidates/
│   │   │   ├── add-candidate.cy.js
│   │   │   ├── add-candidate-validation.cy.js
│   │   │   └── upload-cv.cy.js
│   │   ├── positions/
│   │   │   ├── positions-list.cy.js
│   │   │   └── position-states.cy.js
│   │   └── pipeline/
│   │       ├── kanban-load.cy.js
│   │       ├── drag-drop-stage.cy.js
│   │       ├── candidate-details.cy.js
│   │       └── register-interview.cy.js
│   ├── fixtures/
│   │   ├── positions.json
│   │   ├── interviewFlow.json
│   │   ├── positionCandidates.json
│   │   ├── candidateDetail.json
│   │   └── sample-cv.pdf
│   ├── support/
│   │   ├── e2e.js                 # imports globales
│   │   ├── commands.js            # custom commands
│   │   ├── selectors.js           # mapa central de selectores (cy/data-cy/texto)
│   │   └── intercepts.js          # helper para registrar todos los mocks
│   └── pages/                     # Page Objects (opcional, recomendado)
│       ├── DashboardPage.js
│       ├── AddCandidatePage.js
│       ├── PositionsPage.js
│       └── PositionDetailsPage.js
├── cypress.config.js
└── package.json
```

### `cypress.config.js` (esquema)

```js
const { defineConfig } = require('cypress');

module.exports = defineConfig({
  e2e: {
    baseUrl: 'http://localhost:3000',
    env: {
      apiUrl: 'http://localhost:3010',   // backend hardcodeado en la app
    },
    defaultCommandTimeout: 8000,
    video: false,
    setupNodeEvents(on, config) { return config; },
  },
});
```

### Custom commands sugeridos (`support/commands.js`)

```js
// Selección robusta (usar data-cy cuando exista; fallback a texto)
Cypress.Commands.add('byCy', (id) => cy.get(`[data-cy="${id}"]`));

// Registrar mocks base de toda la app
Cypress.Commands.add('mockApi', () => {
  const api = Cypress.env('apiUrl');
  cy.intercept('GET',  `${api}/positions`, { fixture: 'positions.json' }).as('getPositions');
  cy.intercept('GET',  `${api}/positions/*/interviewFlow`, { fixture: 'interviewFlow.json' }).as('getFlow');
  cy.intercept('GET',  `${api}/positions/*/candidates`, { fixture: 'positionCandidates.json' }).as('getCandidates');
  cy.intercept('GET',  `${api}/candidates/*`, { fixture: 'candidateDetail.json' }).as('getCandidate');
  cy.intercept('POST', `${api}/candidates`, { statusCode: 201, body: { id: 1 } }).as('createCandidate');
  cy.intercept('PUT',  `${api}/candidates/*`, { statusCode: 200 }).as('updateStage');
  cy.intercept('POST', `${api}/candidates/*/interviews`, { statusCode: 201, body: {} }).as('createInterview');
  cy.intercept('POST', `${api}/upload`, { statusCode: 200, body: { filePath: '/tmp/cv.pdf', fileType: 'application/pdf' } }).as('upload');
});

// Llenar datos básicos del candidato
Cypress.Commands.add('fillCandidateBasics', (c) => {
  cy.get('#firstName').type(c.firstName);
  cy.get('#lastName').type(c.lastName);
  cy.get('#email').type(c.email);
});
```

### Page Object (ejemplo `PositionDetailsPage.js`)

```js
export class PositionDetailsPage {
  visit(id) { cy.visit(`/positions/${id}`); cy.wait(['@getFlow', '@getCandidates']); }
  column(stageIndex) { return cy.get('.card').eq(stageIndex); }   // mejorar con data-cy
  openCandidate(name) { cy.contains('.card-title', name).click(); }
}
```

> **Drag & Drop:** instalar `@4tw/cypress-drag-drop`. Como `react-beautiful-dnd` es sensible, una estrategia robusta complementaria es **verificar el efecto de negocio**: tras el drag, asertar `cy.wait('@updateStage')` y el body del `PUT`.

---

## 12. Recomendaciones para una implementación escalable y mantenible

1. **Testabilidad primero (pre-requisito).** Antes de escalar, añadir `data-cy` a elementos clave y reemplazar `key={index}` por `key={id}`. Es la inversión de mayor ROI; sin ella la suite será frágil. (Requiere cambio de código → proponer como tarea separada.)
2. **Centralizar selectores** en `support/selectors.js` para que un cambio de UI se arregle en un solo lugar.
3. **Estrategia de datos híbrida:** por defecto **mockear** con `cy.intercept` + fixtures (rápido y determinista); reservar un suite `@full` contra backend real con datos de **seed** (`backend/prisma/seed.mjs`) para integración.
4. **Siempre esperar la red** (`cy.intercept().as()` + `cy.wait`) — crítico por la **race condition** en `PositionDetails`.
5. **Parametrizar entorno** vía `cypress.config.js` env y/o variables, pese a que la app hardcodea el backend (los intercepts cubren la URL fija).
6. **No probar funcionalidad inexistente** (filtros de posiciones, botón "Editar"): documentarlos como UI no funcional para evitar falsos negativos.
7. **Page Objects** por vista para legibilidad y reuso; mantenerlos finos (sólo localización + acciones, sin aserciones).
8. **Pirámide de pruebas:** la mayoría del valor de regresión vive en component/unit tests; reservar E2E para los **flujos críticos** (alta, pipeline, detalle).
9. **CI:** ejecutar smoke en cada PR; critical path + regression en cada release. `cypress run` headless con artefactos (screenshots on-fail).
10. **Mock obligatorio** del endpoint `POST /candidates/:id/interviews` hasta confirmar su existencia en el backend.

---

## Anexo — Fixtures de ejemplo (estructura esperada por la app)

`interviewFlow.json` (nótese el doble anidamiento que la app espera):
```json
{
  "interviewFlow": {
    "positionName": "Senior Backend Engineer",
    "interviewFlow": {
      "interviewSteps": [
        { "id": 1, "name": "Initial Screening" },
        { "id": 2, "name": "Technical Interview" },
        { "id": 3, "name": "Manager Interview" }
      ]
    }
  }
}
```

`positionCandidates.json` (el `currentInterviewStep` debe coincidir EXACTO con `name` de la etapa):
```json
[
  { "candidateId": 1, "fullName": "Ada Lovelace", "currentInterviewStep": "Technical Interview", "averageScore": 4, "applicationId": 10 }
]
```
