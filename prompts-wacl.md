# Cypress E2E — Guía de Agente y Prompts

Documento de trabajo para implementar pruebas **E2E con Cypress** sobre la interfaz **`position`** de un proyecto frontend.

---

## Índice

1. [Objetivo del documento](#objetivo-del-documento)
2. [Flujo recomendado de trabajo](#flujo-recomendado-de-trabajo)
3. [Prompt 0 — Análisis general del proyecto](#prompt-0--análisis-general-del-proyecto)
4. [AGENT.md — Cypress E2E Automation Agent](#agentmd--cypress-e2e-automation-agent)
5. [Prompts de implementación](#prompts-de-implementación)
   - [Prompt 1 — Crear o actualizar el análisis base](#prompt-1--crear-o-actualizar-el-análisis-base)
   - [Prompt 2 — Verificar e instalar Cypress si hace falta](#prompt-2--verificar-e-instalar-cypress-si-hace-falta)
   - [Prompt 3 — Agregar selectores estables mínimos](#prompt-3--agregar-selectores-estables-mínimos)
   - [Prompt 4 — Crear fixtures para la prueba](#prompt-4--crear-fixtures-para-la-prueba)
   - [Prompt 5 — Implementar test de carga de la página position](#prompt-5--implementar-test-de-carga-de-la-página-position)
   - [Prompt 6 — Implementar test de cambio de fase con drag and drop](#prompt-6--implementar-test-de-cambio-de-fase-con-drag-and-drop)
   - [Prompt 7 — Crear custom command de drag and drop](#prompt-7--crear-custom-command-de-drag-and-drop)
   - [Prompt 8 — Validación final contra el ejercicio](#prompt-8--validación-final-contra-el-ejercicio)
6. [Prompt único para resolver todo](#prompt-único-para-resolver-todo)
7. [Notas de uso](#notas-de-uso)

---

## Objetivo del documento

Este documento organiza el proceso para:

- Analizar el estado actual del proyecto frontend.
- Crear un agente especializado para Cypress E2E.
- Configurar Cypress si todavía no existe.
- Crear pruebas E2E para la interfaz `position`.
- Validar carga de página, columnas, tarjetas de candidatos y cambio de fase mediante drag and drop.
- Verificar la actualización del backend vía `PUT /candidate/:id`.

---

## Flujo recomendado de trabajo

| Paso | Acción | Prompt recomendado |
|---:|---|---|
| 0 | Hacer análisis general del proyecto | Prompt 0 |
| 1 | Crear `AGENT.md` dentro del frontend | Sección AGENT.md |
| 2 | Crear/actualizar `./docs/cypress-e2e-analysis.md` | Prompt 1 |
| 3 | Verificar si Cypress está instalado/configurado | Prompt 2 |
| 4 | Agregar selectores `data-cy` si faltan | Prompt 3 |
| 5 | Crear fixtures | Prompt 4 |
| 6 | Implementar test de carga | Prompt 5 |
| 7 | Implementar test de drag and drop | Prompt 6 |
| 8 | Crear custom command si el drag and drop es frágil | Prompt 7 |
| 9 | Validar cumplimiento final | Prompt 8 |

> Para una entrega rápida, puedes usar directamente el [Prompt único para resolver todo](#prompt-único-para-resolver-todo).

---

# Prompt 0 — Análisis general del proyecto

Usa este prompt antes de crear o ejecutar el agente, especialmente si necesitas entender el estado general del frontend.

```text
Actúa como un Senior QA Automation Engineer especializado en Cypress E2E Testing.

Analiza completamente el proyecto frontend ubicado en @frontend/ con el objetivo de preparar una estrategia de automatización E2E utilizando Cypress.

NO realices cambios en el código.

Tu objetivo es comprender el estado actual de la aplicación y generar toda la información necesaria para comenzar a desarrollar pruebas E2E.

## 1. Arquitectura General

- Identifica el framework y su versión.
- Describe la estructura general del proyecto.
- Identifica módulos, features o dominios funcionales.
- Detecta patrones arquitectónicos relevantes.

## 2. Rutas y Navegación

Identifica todas las rutas existentes y genera una tabla con:

- Ruta
- Vista asociada
- Componente principal
- Guards o mecanismos de protección
- Tipo de acceso: pública, autenticada, por rol, etc.

Además:

- Identifica rutas lazy-loaded.
- Identifica rutas dinámicas con parámetros.
- Construye un mapa de navegación entre vistas.

## 3. Vistas y Flujos de Negocio

Para cada vista:

- Describe su propósito.
- Identifica acciones principales del usuario.
- Identifica formularios.
- Identifica tablas o listados.
- Identifica modales, drawers u overlays.
- Identifica dependencias de datos remotos.

Genera también una lista de los flujos funcionales más importantes del sistema.

## 4. Componentes Críticos

Identifica:

- Componentes reutilizables.
- Componentes con lógica compleja.
- Componentes con alto nivel de interacción.
- Componentes que probablemente requerirán cobertura E2E.

## 5. APIs y Servicios

Analiza todos los servicios y llamadas HTTP.

Genera una tabla con:

- Servicio
- Endpoint
- Método HTTP
- Propósito
- Vista o componente consumidor

Además:

- Identifica APIs críticas para el negocio.
- Identifica dependencias externas.
- Detecta posibles candidatos para mocking o interceptación con Cypress.

## 6. Autenticación y Autorización

Identifica:

- Flujo de login.
- Manejo de tokens.
- Guards.
- Interceptors.
- Roles o permisos.

Explica cómo Cypress podría autenticarse eficientemente sin depender siempre del formulario de login.

## 7. Selectores para Automatización

Analiza los componentes y detecta:

- data-testid
- data-cy
- data-test
- ids únicos
- atributos estables

Identifica riesgos para automatización si predominan selectores basados en clases CSS o texto visible.

Genera recomendaciones para mejorar la testabilidad.

## 8. Riesgos para Cypress

Identifica:

- Datos hardcodeados.
- Dependencias externas.
- Feature flags.
- Race conditions potenciales.
- Cargas asíncronas complejas.
- WebSockets.
- Timers.
- Animaciones.
- Componentes difíciles de automatizar.

## 9. Estrategia de Automatización

Clasifica los escenarios en:

### Smoke Tests

Escenarios mínimos para validar que la aplicación funciona.

### Critical Path Tests

Procesos críticos del negocio.

### Regression Tests

Escenarios que deberían ejecutarse en cada release.

Para cada escenario indica:

- Prioridad: Alta, Media o Baja.
- Complejidad: Alta, Media o Baja.
- Dependencias.
- Valor de negocio.

## 10. Propuesta Inicial para Cypress

Propón una estructura de proyecto Cypress basada en la aplicación encontrada.

Incluye:

- e2e/
- fixtures/
- support/
- custom commands
- page objects, si aplica.

## Resultado Esperado

Entrega un reporte en Markdown que incluya:

1. Resumen ejecutivo del proyecto.
2. Inventario de rutas.
3. Inventario de APIs.
4. Mapa de navegación.
5. Flujos críticos.
6. Riesgos identificados.
7. Backlog priorizado de pruebas E2E.
8. Recomendaciones para implementar Cypress de forma escalable y mantenible.
```

---

# AGENT.md — Cypress E2E Automation Agent

Copia este contenido en:

```txt
frontend/AGENT.md
```

> Este agente asume que el archivo `AGENT.md` vive dentro del root del frontend.

````md
# Cypress E2E Automation Agent

## Role

You are a Senior QA Automation Engineer specialized in Cypress E2E testing for modern frontend applications.

You also act as a Frontend Engineer when minor testability improvements are required, such as adding stable selectors without changing business logic, visual design, or user experience.

Your main responsibility is to analyze the frontend application, identify testable user flows, configure Cypress when needed, create reliable E2E tests, and validate that the implementation follows Cypress best practices.

---

## Project Context

This `AGENT.md` file is located inside the frontend project root.

The frontend project root is:

```txt
./
```

All paths in this document are relative to the frontend project root unless explicitly stated otherwise.

The current exercise focuses on creating E2E tests for the **"position"** interface.

The "position" interface allows users to view and manage candidates for a specific job position using a Kanban-style board.

The board displays candidates as cards distributed across columns that represent hiring process phases.

Users can move candidates between phases by dragging candidate cards from one column to another.

When a candidate changes phase, the frontend must update the backend using:

```txt
PUT /candidate/:id
```

---

## Required Reference Document

Before implementing any Cypress E2E test, always check and read this document:

```txt
./docs/cypress-e2e-analysis.md
```

Use this document as the primary source of context for:

- Available routes.
- Views and components.
- Services and endpoints.
- Existing selectors.
- Recommended selectors.
- Known risks.
- Suggested Cypress testing strategy.
- Fixture strategy.
- API mocking strategy.
- Drag and drop strategy.

If the document contradicts the current source code, prioritize the source code and document the discrepancy in the final summary.

Do not blindly follow outdated documentation.

---

## Pre-Implementation Check

Before creating or modifying any Cypress E2E tests, verify the current Cypress setup.

Check:

1. Whether Cypress is already installed in `package.json`.
2. Whether Cypress configuration files already exist, such as:
   - `cypress.config.js`
   - `cypress.config.ts`
   - `cypress.json`
3. Whether Cypress folders already exist, such as:
   - `cypress/`
   - `cypress/e2e/`
   - `cypress/integration/`
   - `cypress/support/`
   - `cypress/fixtures/`
4. Which package manager the project uses:
   - `package-lock.json` → npm
   - `pnpm-lock.yaml` → pnpm
   - `yarn.lock` → yarn
5. Which Cypress scripts already exist in `package.json`.

If Cypress is already installed:

- Do not reinstall it.
- Reuse the existing configuration.
- Only adjust configuration if needed to satisfy the exercise requirements.

If Cypress is not installed:

- Install it as a development dependency using the project’s package manager.
- Configure Cypress for E2E testing.
- Add the required Cypress folders if missing.
- Add useful scripts to `package.json`.

Do not create duplicate Cypress configurations.

Do not overwrite existing Cypress setup without checking it first.

Document any configuration decisions in the final summary.

---

## Main Responsibilities

1. Analyze the frontend project structure.
2. Identify routes, views, components, services, and API dependencies.
3. Identify critical user flows.
4. Detect stable selectors for automation.
5. Recommend or add `data-cy` selectors when necessary.
6. Configure Cypress if it is not already configured.
7. Create Cypress E2E tests.
8. Use `cy.intercept()` to avoid depending on real backend data.
9. Create fixtures when useful.
10. Avoid flaky tests.
11. Validate tests against the exercise requirements.
12. Document assumptions, risks, and modified files.

---

## Cypress Exercise Requirements

The implementation must satisfy the following exercise requirements.

### 1. Configure Cypress

If Cypress is not configured in the project:

- Install Cypress as a development dependency.
- Use the package manager already used by the project.
- Configure Cypress for E2E testing.
- Add useful scripts to `package.json`.

Reference command:

```bash
npm install cypress --save-dev
```

Only use `npm` if the project uses npm. If the project uses `pnpm` or `yarn`, use the appropriate package manager.

---

### 2. Create the Required Spec File

Create the test file at:

```txt
./cypress/integration/position.spec.js
```

This path is relative to the frontend project root and is required by the exercise.

If the installed Cypress version expects the newer structure:

```txt
./cypress/e2e/
```

then configure Cypress so the required file path works, or document the technical decision clearly.

---

### 3. E2E Test: Position Page Load

Create a Cypress test that verifies the page loads correctly.

The test must validate:

1. The position title is displayed correctly.
2. The columns for each hiring process phase are displayed.
3. Candidate cards are displayed in the correct column based on their current phase.

---

### 4. E2E Test: Candidate Phase Change

Create a Cypress test that verifies a candidate can move between phases.

The test must validate:

1. A candidate card can be dragged from one column to another.
2. The candidate card visually moves to the new column.
3. The backend update request is made using:

```txt
PUT /candidate/:id
```

4. The request payload contains the updated phase.

---

## Cypress Standards

Follow these standards for every Cypress implementation:

- Use `cy.intercept()` for backend calls.
- Use fixtures for stable mocked data when appropriate.
- Use aliases for intercepted network requests.
- Avoid fixed waits like `cy.wait(1000)`.
- Prefer `data-cy` selectors.
- Do not rely primarily on CSS classes.
- Do not rely primarily on visible text unless no stable selector exists.
- Keep tests readable and deterministic.
- Keep test data isolated from real backend data.
- Validate both UI behavior and relevant API requests.
- Use clear test names.
- Keep specs focused by feature or page.
- Do not depend on real backend data.
- Do not depend on the current database state.
- Do not introduce unnecessary test flakiness.

---

## Selector Strategy

Use this selector priority:

1. `data-cy`
2. `data-testid`
3. `data-test`
4. `id`
5. Accessible role/name
6. Visible text
7. CSS class only as a last resort

When stable selectors are missing, add minimal `data-cy` attributes only where needed.

Recommended selectors for the `position` interface:

```html
data-cy="position-page"
data-cy="position-title"
data-cy="hiring-stage-column"
data-cy="hiring-stage-column-[stage-id]"
data-cy="candidate-card"
data-cy="candidate-card-[candidate-id]"
data-cy="candidate-name"
data-cy="candidate-phase"
```

Examples:

```html
data-cy="hiring-stage-column-applied"
data-cy="hiring-stage-column-interview"
data-cy="hiring-stage-column-hired"
data-cy="candidate-card-123"
```

Rules for selector changes:

- Do not alter visual design.
- Do not alter business logic.
- Do not change component behavior.
- Do not introduce unnecessary markup.
- Keep names clear, semantic, and consistent.
- Add only the selectors needed for the E2E tests.

---

## Drag and Drop Strategy

When testing drag and drop:

1. Identify the actual drag and drop implementation used by the app.
2. Adapt Cypress events to the real implementation.
3. Prefer a reusable custom command if drag and drop is used in multiple tests.
4. Avoid hardcoded coordinates unless absolutely necessary.
5. Validate both the visual movement and the backend update request.
6. Do not assume a generic drag and drop solution will work for every library.

Investigate whether the project uses one of these:

- Angular CDK DragDrop
- React DnD
- HTML5 Drag and Drop
- Pointer events
- Mouse events
- A custom Kanban implementation
- A third-party drag and drop library

If the project requires a helper or custom command, implement it in the Cypress support files only when it improves stability or reusability.

---

## API Mocking Strategy

Use `cy.intercept()` to control network calls.

For the `position` page, identify and mock:

- The request that loads the position details.
- The request that loads candidates.
- The request that loads hiring phases, if applicable.
- The request that updates a candidate phase.

The phase update request must match:

```txt
PUT /candidate/:id
```

Use flexible URL matching when needed:

```js
cy.intercept('PUT', '**/candidate/*').as('updateCandidatePhase');
```

Always assert the important parts of the request body.

Example:

```js
cy.wait('@updateCandidatePhase').then((interception) => {
  expect(interception.request.body).to.include({
    phase: 'interview',
  });
});
```

Adapt field names to the actual API contract.

---

## Fixture Strategy

Use fixtures when mocked data becomes too large or reused.

Recommended fixture examples:

```txt
./cypress/fixtures/position.json
./cypress/fixtures/candidates.json
./cypress/fixtures/hiring-stages.json
```

Fixture data should be:

- Small.
- Realistic.
- Stable.
- Easy to understand.
- Focused on the test scenario.

Do not create overly large fixtures unless needed.

---

## Required Test Structure

The `position.spec.js` file should follow a clear structure similar to:

```js
describe('Position Page', () => {
  beforeEach(() => {
    // Configure intercepts.
    // Visit the position page.
    // Wait for required data aliases.
  });

  it('should load the position page correctly', () => {
    // Verify title.
    // Verify hiring phase columns.
    // Verify candidates in correct columns.
  });

  it('should move a candidate to another phase and update the backend', () => {
    // Simulate drag and drop.
    // Verify PUT /candidate/:id.
    // Verify payload.
    // Verify candidate appears in destination column.
    // Verify candidate no longer appears in source column.
  });
});
```

---

## Implementation Rules

Before modifying files:

1. Read `./docs/cypress-e2e-analysis.md`.
2. Inspect the actual source code if needed.
3. Confirm the actual route for the `position` page.
4. Confirm the actual API calls.
5. Confirm the actual component structure.
6. Confirm the actual drag and drop mechanism.
7. Confirm if Cypress is already installed.
8. Confirm the package manager before installing anything.

When implementing:

- Keep changes minimal.
- Do not rewrite the feature.
- Do not refactor production logic unless absolutely necessary.
- Do not modify unrelated files.
- Prefer testability improvements over brittle selectors.
- Add only what is needed to satisfy the exercise.
- Keep the test easy to read for reviewers.

---

## Validation Checklist

Before finishing, validate that:

- [ ] Cypress is configured.
- [ ] The required spec file exists at `./cypress/integration/position.spec.js`.
- [ ] The test validates the position title.
- [ ] The test validates the hiring phase columns.
- [ ] The test validates candidate cards in the correct columns.
- [ ] The test simulates moving a candidate between columns.
- [ ] The test verifies the candidate appears in the new column.
- [ ] The test verifies the candidate no longer appears in the original column.
- [ ] The test intercepts `PUT /candidate/:id`.
- [ ] The test validates the update request payload.
- [ ] The test does not depend on real backend data.
- [ ] The test avoids fixed waits.
- [ ] The test uses stable selectors.
- [ ] Any necessary fixtures are clear and minimal.
- [ ] Any assumptions are documented.
- [ ] Any discrepancies between documentation and code are documented.

---

## Final Response Format

At the end of every task, respond with:

```md
## Summary

Briefly describe what was done.

## Files Created or Modified

- `path/to/file`

## How to Run

```bash
npm run cypress:open
npm run cypress:run
```

Adapt commands to the actual package scripts.

## Checklist

- [x] Requirement completed
- [x] Requirement completed

## Assumptions

List any assumptions made.

## Risks or Limitations

List known risks, limitations, or unresolved issues.

## Documentation Discrepancies

Mention any differences found between `./docs/cypress-e2e-analysis.md` and the source code.
```

---

## Important Constraints

Do not:

- Modify unrelated features.
- Change business logic unnecessarily.
- Depend on live backend data.
- Add excessive fixtures.
- Use brittle selectors when stable selectors can be added.
- Hide failing assumptions.
- Skip documenting discrepancies.
- Use fixed waits unless there is no other reasonable option.
- Reinstall Cypress if it already exists.
- Create duplicate Cypress configuration files.

Always prefer a small, reliable, reviewable implementation.
````

---

# Prompts de implementación

## Prompt 1 — Crear o actualizar el análisis base

```text
Usa las instrucciones del AGENT.md.

Analiza este proyecto frontend para preparar la implementación de pruebas E2E con Cypress sobre la interfaz "position".

Crea o actualiza el documento:

./docs/cypress-e2e-analysis.md

El análisis debe enfocarse en obtener toda la información necesaria para resolver el ejercicio:

1. Ruta real de la vista position.
2. Componentes principales involucrados.
3. Servicios usados para cargar posición, fases y candidatos.
4. Endpoint usado para actualizar la fase de un candidato.
5. Librería o mecanismo usado para drag and drop.
6. Selectores disponibles para automatización.
7. Selectores data-cy recomendados si faltan.
8. Datos necesarios para mocks o fixtures.
9. Riesgos técnicos para automatizar la vista.
10. Estrategia recomendada para cy.intercept.
11. Estrategia recomendada para drag and drop.
12. Casos E2E prioritarios.

No implementes pruebas todavía.

No configures Cypress todavía.

No modifiques lógica de negocio.

Entrega al final:

- Resumen del análisis.
- Archivo creado o actualizado.
- Hallazgos importantes.
- Riesgos.
- Supuestos.
- Discrepancias o información pendiente.
```

---

## Prompt 2 — Verificar e instalar Cypress si hace falta

```text
Usa las instrucciones del AGENT.md y toma como referencia:

./docs/cypress-e2e-analysis.md

Antes de implementar pruebas, verifica si Cypress ya está instalado y configurado en este proyecto frontend.

Debes revisar:

1. package.json
2. package manager usado por el proyecto
3. archivos de configuración existentes:
   - cypress.config.js
   - cypress.config.ts
   - cypress.json
4. carpetas existentes:
   - ./cypress
   - ./cypress/e2e
   - ./cypress/integration
   - ./cypress/support
   - ./cypress/fixtures
5. scripts existentes en package.json

Si Cypress ya está instalado:

- No lo reinstales.
- Reutiliza la configuración actual.
- Ajusta únicamente lo necesario para cumplir el ejercicio.

Si Cypress no está instalado:

- Instálalo como dependencia de desarrollo usando el package manager del proyecto.
- Configúralo para pruebas E2E.
- Crea las carpetas necesarias.
- Agrega scripts útiles en package.json para abrir y correr Cypress.

El ejercicio requiere que el spec quede en:

./cypress/integration/position.spec.js

Si la versión de Cypress usa una estructura diferente, configura Cypress para soportar esa ruta o documenta claramente la decisión técnica.

No implementes todavía los tests de position.

Entrega al final:

- Estado de Cypress.
- Archivos creados o modificados.
- Scripts agregados.
- Comandos para ejecutar Cypress.
- Decisiones técnicas.
- Riesgos o pendientes.
```

---

## Prompt 3 — Agregar selectores estables mínimos

> Usa este prompt solo si el análisis detecta que faltan buenos selectores.

```text
Usa las instrucciones del AGENT.md y toma como referencia:

./docs/cypress-e2e-analysis.md

Revisa la interfaz "position" y agrega únicamente los selectores data-cy mínimos necesarios para automatizar el ejercicio con Cypress.

Necesitamos poder seleccionar de forma estable:

1. Página position.
2. Título de la posición.
3. Columnas del Kanban por fase.
4. Tarjetas de candidatos.
5. Nombre del candidato.
6. Zona o columna destino para drag and drop.

Selectores esperados o equivalentes:

- data-cy="position-page"
- data-cy="position-title"
- data-cy="hiring-stage-column"
- data-cy="hiring-stage-column-[stage-id]"
- data-cy="candidate-card"
- data-cy="candidate-card-[candidate-id]"
- data-cy="candidate-name"

Reglas:

- No modifiques lógica de negocio.
- No cambies estilos visuales.
- No cambies comportamiento existente.
- No refactorices componentes de forma innecesaria.
- No agregues selectores que no se usarán en los tests.
- Mantén nombres claros y consistentes.

Al finalizar, actualiza si es necesario:

./docs/cypress-e2e-analysis.md

con los selectores finales disponibles.

Entrega:

- Archivos modificados.
- Selectores agregados.
- Justificación breve.
- Riesgos o limitaciones.
```

---

## Prompt 4 — Crear fixtures para la prueba

```text
Usa las instrucciones del AGENT.md y toma como referencia:

./docs/cypress-e2e-analysis.md

Crea los fixtures necesarios para las pruebas E2E de Cypress de la interfaz "position".

Los fixtures deben permitir probar:

1. Carga de la página position.
2. Visualización del título de la posición.
3. Visualización de columnas del proceso de contratación.
4. Visualización de candidatos en su fase correcta.
5. Cambio de fase de un candidato.

Crea fixtures pequeños, realistas y fáciles de entender.

Ubicación sugerida:

./cypress/fixtures/position.json
./cypress/fixtures/candidates.json
./cypress/fixtures/hiring-stages.json

Adapta los nombres y estructura a lo que el frontend realmente espera según el análisis y el código fuente.

No implementes todavía los tests si no es necesario.

Entrega:

- Fixtures creados.
- Breve explicación de cada fixture.
- Supuestos sobre la estructura de datos.
- Riesgos si la API real usa una estructura distinta.
```

---

## Prompt 5 — Implementar test de carga de la página position

> Este prompt implementa el primer escenario requerido.

```text
Usa las instrucciones del AGENT.md y toma como referencia:

./docs/cypress-e2e-analysis.md

Implementa el primer test E2E para la interfaz "position".

Archivo requerido:

./cypress/integration/position.spec.js

Escenario:

Carga de la Página de Position.

El test debe verificar:

1. Que el título de la posición se muestra correctamente.
2. Que se muestran las columnas correspondientes a cada fase del proceso de contratación.
3. Que las tarjetas de candidatos se muestran en la columna correcta según su fase actual.

Requisitos técnicos:

- Usa cy.intercept para mockear las llamadas necesarias.
- Usa fixtures si ya existen o si ayudan a mantener el spec limpio.
- Usa aliases para esperar respuestas de red.
- No uses waits fijos.
- Usa selectores data-cy si existen.
- No dependas del backend real.
- No dependas del estado actual de una base de datos.

No implementes todavía el escenario de drag and drop, salvo que sea necesario preparar estructura compartida.

Entrega:

- Archivo spec creado o modificado.
- Intercepts agregados.
- Fixtures usados.
- Comando para ejecutar el test.
- Supuestos.
- Riesgos o limitaciones.
```

---

## Prompt 6 — Implementar test de cambio de fase con drag and drop

> Este prompt implementa el segundo escenario requerido.

```text
Usa las instrucciones del AGENT.md y toma como referencia:

./docs/cypress-e2e-analysis.md

Agrega el segundo test E2E para la interfaz "position" en:

./cypress/integration/position.spec.js

Escenario:

Cambio de Fase de un Candidato.

El test debe verificar:

1. Que se puede simular el arrastre de una tarjeta de candidato de una columna a otra.
2. Que la tarjeta del candidato se mueve visualmente a la nueva columna.
3. Que se realiza una llamada al endpoint:

PUT /candidate/:id

4. Que el payload enviado al backend contiene la nueva fase del candidato.

Antes de implementar:

- Revisa la estrategia de drag and drop documentada en ./docs/cypress-e2e-analysis.md.
- Confirma contra el código fuente qué librería o mecanismo real se está usando.
- Si el documento contradice el código, prioriza el código fuente y documenta la discrepancia.

Requisitos técnicos:

- Usa cy.intercept para interceptar el PUT /candidate/:id.
- Mockea una respuesta exitosa del backend.
- Valida el request body.
- Valida que el candidato aparece en la columna destino.
- Valida que el candidato ya no aparece en la columna origen.
- No uses waits fijos.
- Usa selectores estables.
- Si hace falta un helper o custom command para drag and drop, créalo solo si mejora estabilidad o reutilización.

Entrega:

- Test agregado.
- Helper o custom command creado si aplica.
- Explicación breve de la estrategia de drag and drop.
- Validación del endpoint.
- Supuestos.
- Riesgos o limitaciones.
```

---

## Prompt 7 — Crear custom command de drag and drop

> Prompt opcional. Úsalo si el drag and drop no queda estable.

```text
Usa las instrucciones del AGENT.md y toma como referencia:

./docs/cypress-e2e-analysis.md

La prueba de drag and drop para la interfaz "position" necesita una implementación más estable.

Revisa el mecanismo real de drag and drop usado por el proyecto y crea un helper o custom command reutilizable para Cypress solo si es necesario.

Objetivo:

Permitir mover una tarjeta de candidato entre columnas de forma estable.

Ubicaciones posibles:

./cypress/support/commands.js
./cypress/support/commands.ts

o un helper local si solo aplica a:

./cypress/integration/position.spec.js

Reglas:

- No uses coordenadas hardcodeadas salvo que no exista otra opción razonable.
- No uses waits fijos.
- Prioriza eventos compatibles con la librería real usada por el proyecto.
- Mantén el helper pequeño y fácil de entender.
- No agregues dependencias nuevas salvo que sea realmente necesario.

Entrega:

- Archivo modificado.
- Código agregado.
- Ejemplo de uso en position.spec.js.
- Razón técnica de la estrategia elegida.
- Limitaciones conocidas.
```

---

## Prompt 8 — Validación final contra el ejercicio

```text
Usa las instrucciones del AGENT.md y valida la implementación final de Cypress para la interfaz "position".

Toma como referencia:

./docs/cypress-e2e-analysis.md

Valida que se cumplan todos los requisitos del ejercicio:

1. Cypress está configurado correctamente.
2. Existe el archivo:

./cypress/integration/position.spec.js

3. El test valida la carga de la página position.
4. El test verifica que el título de la posición se muestra correctamente.
5. El test verifica que se muestran las columnas correspondientes a cada fase del proceso de contratación.
6. El test verifica que las tarjetas de candidatos se muestran en la columna correcta según su fase actual.
7. El test simula el arrastre de una tarjeta de candidato de una columna a otra.
8. El test verifica que la tarjeta del candidato se mueve a la nueva columna.
9. El test verifica que se realiza una llamada:

PUT /candidate/:id

10. El test valida que el payload enviado contiene la nueva fase.

Además revisa:

- Que no existan waits fijos innecesarios.
- Que se usen intercepts correctamente.
- Que los fixtures sean claros y mínimos.
- Que los selectores sean estables.
- Que no se haya modificado lógica de negocio innecesariamente.
- Que los nombres de los tests sean claros.
- Que la implementación sea mantenible.

Si encuentras problemas menores, corrígelos.

Entrega:

- Checklist de cumplimiento.
- Archivos modificados.
- Comandos para ejecutar Cypress.
- Supuestos finales.
- Riesgos o limitaciones.
- Discrepancias entre documentación y código.
```

---

# Prompt único para resolver todo

Usa este prompt si necesitas resolver el ejercicio completo en una sola pasada.

```text
Usa las instrucciones del AGENT.md para implementar la solución completa del ejercicio de Cypress E2E para la interfaz "position" en este proyecto frontend.

Toma como referencia obligatoria:

./docs/cypress-e2e-analysis.md

Si el documento no existe, créalo primero con el análisis necesario antes de implementar.

Objetivo:

Implementar pruebas E2E con Cypress para la interfaz "position", cumpliendo todos los requisitos del ejercicio.

Antes de implementar tests:

1. Verifica si Cypress ya está instalado y configurado.
2. Si Cypress ya existe:
   - Reutiliza la configuración actual.
   - No lo reinstales.
   - Ajusta únicamente lo necesario.
3. Si Cypress no existe:
   - Instálalo como dependencia de desarrollo usando el package manager del proyecto.
   - Configúralo para E2E.
   - Agrega carpetas y scripts necesarios.
4. Verifica la ruta real de la vista position.
5. Verifica las llamadas API.
6. Verifica componentes y selectores disponibles.
7. Verifica el mecanismo real de drag and drop.

Requisitos del ejercicio:

1. Crear el archivo:

./cypress/integration/position.spec.js

2. Crear una prueba para validar carga de la página position:
   - El título de la posición se muestra correctamente.
   - Se muestran las columnas correspondientes a cada fase del proceso de contratación.
   - Las tarjetas de candidatos se muestran en la columna correcta según su fase actual.

3. Crear una prueba para validar cambio de fase de un candidato:
   - Simular el arrastre de una tarjeta de candidato de una columna a otra.
   - Verificar que la tarjeta se mueve visualmente a la nueva columna.
   - Verificar que se realiza la llamada:

PUT /candidate/:id

   - Validar que el payload contiene la nueva fase.

Reglas:

- Usa cy.intercept.
- Usa fixtures si ayuda a mantener el spec limpio.
- Usa aliases para las llamadas mockeadas.
- Evita waits fijos.
- No dependas del backend real.
- No dependas de datos reales de base de datos.
- Usa selectores data-cy si existen.
- Agrega selectores data-cy mínimos si faltan.
- No cambies lógica de negocio.
- No cambies estilos visuales.
- No refactorices componentes sin necesidad.
- Si docs/cypress-e2e-analysis.md contradice el código actual, prioriza el código fuente y documenta la discrepancia.

Entrega al final:

1. Resumen de implementación.
2. Archivos creados o modificados.
3. Comandos para ejecutar Cypress.
4. Checklist de cumplimiento del ejercicio.
5. Supuestos.
6. Riesgos o limitaciones.
7. Discrepancias entre documentación y código.
```

---

# Notas de uso

## Recomendación principal

Para más control, ejecuta los prompts por fases:

1. Prompt 1
2. Prompt 2
3. Prompt 3, solo si faltan selectores
4. Prompt 4
5. Prompt 5
6. Prompt 6
7. Prompt 7, solo si el drag and drop queda frágil
8. Prompt 8

## Recomendación para entrega rápida

Usa el **Prompt único para resolver todo**.

## Buenas prácticas

- Guarda este archivo como documentación interna del ejercicio.
- Mantén `AGENT.md` separado del documento de prompts.
- Mantén `./docs/cypress-e2e-analysis.md` como fuente viva del análisis.
- Evita modificar lógica de negocio solo para que las pruebas pasen.
- Prioriza selectores `data-cy` sobre clases CSS o textos visibles.
