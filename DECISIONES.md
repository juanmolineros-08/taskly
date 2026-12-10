# Decisiones y supuestos

## Tecnologías elegidas y justificación

| Capa | Elección | Justificación |
|---|---|---|
| Frontend | Angular 22 + TypeScript | Framework completo: enrutador, formularios reactivos con validadores, `HttpClient` e inyección de dependencias integrados, sin librerías externas para navegación, validación ni consumo de API. Componentes standalone con carga bajo demanda; signals para un estado de pantalla explícito. |
| Backend | NestJS 12 + TypeScript | Mismo lenguaje y mismo modelo de arquitectura que Angular (decoradores, módulos, inyección de dependencias), por lo que tipos, códigos y reglas se comparten sin traducción. Incluye validación declarativa de DTO (`class-validator` + `ValidationPipe`), guards para autenticación y roles, filtros de excepciones y generación de OpenAPI/Swagger. |
| Acceso a datos | TypeORM | Integración oficial con NestJS; migraciones versionadas y reversibles, consultas parametrizadas con QueryBuilder, transacciones y bloqueo pesimista de filas. |
| Base de datos | PostgreSQL 15+ | Exigida por el curso. Aporta las restricciones que el modelo necesita: FK compuesta con `ON DELETE SET NULL (columna)` (desde la versión 15), `CHECK`, transacciones con `SELECT … FOR UPDATE` y agregados con `FILTER`. |
| Seguridad | JWT (`@nestjs/jwt`, Passport) + bcrypt | Autenticación sin estado en el servidor, adecuada para una SPA; contraseñas almacenadas solo como hash con sal. |
| Estilos | SCSS propio | Diseño adaptable con CSS Grid y *media queries*, sin dependencias de UI. |

Alternativas descartadas: React, Next.js y Vue requieren combinar librerías aparte para formularios, validación y estado; Spring Boot y Laravel implicarían un segundo lenguaje (Java o PHP) y duplicar los contratos de datos entre capas.

## Decisiones

| # | Decisión | Motivo |
|---|---|---|
| 1 | Angular 22 standalone, signals, zoneless, formularios reactivos, SCSS sin librerías de UI | Menos dependencias; código propio y mantenible |
| 2 | Código en inglés (modelos, rutas, API), textos de UI en español | Alineado con el esquema de BD y con NestJS |
| 3 | Códigos de estado/rol/prioridad en inglés (`IN_PROGRESS`, `LEADER`…) con etiquetas en español vía `LabelPipe` | Un solo contrato front/back |
| 4 | Entrega 1: login simulado sin contraseña. Entrega 2: login real con JWT | Cada entrega es autocontenida |
| 5 | Entrega 1: `MockDb` con JSON, latencia y fallo opcional (solo en `frontend-entrega1-mock/`) | Permite demostrar carga/error sin backend |
| 6 | Servicios devuelven `Observable` y los componentes usan la clase `Load` | En la integración solo cambia la implementación del servicio |
| 7 | El líder también es integrante de su proyecto | Puede recibir tareas |
| 8 | Integrante solo ve sus tareas; líder ve las de sus proyectos | "Integrante ve sus tareas" / "líder administra su proyecto" |
| 9 | Transiciones: `PENDING→IN_PROGRESS`, `IN_PROGRESS→PENDING/IN_REVIEW`, `IN_REVIEW→IN_PROGRESS/DONE`, `DONE→IN_PROGRESS` | Flujo simple con reapertura |
| 10 | Fecha límite ≥ hoy al crear; al editar ≥ fecha de creación; siempre dentro de las fechas (inicio–fin) de su proyecto. Un proyecto no puede cambiar sus fechas si deja tareas fuera (400) | Regla "no anterior a la creación" sin bloquear edición de tareas ya vencidas; "las fechas deben ser coherentes" |
| 11 | Errores: 400 validación, 403 permisos, 404 inexistente, 409 conflicto de negocio | Se replicará en la API |
| 12 | Proyecto cerrado no admite tareas; proyecto con tareas no se elimina | Reglas extra de consistencia |
| 13 | Comentarios de tareas (`task_comments`) y Kanban quedan fuera | Opcionales; prioridad a consistencia extremo a extremo |
| 14 | Todos los datos y correos son ficticios (`@example.test`) | Política de datos del proyecto |
| 15 | Backend: NestJS 12 en ESM, TypeORM con migración SQL explícita (`synchronize:false`) | Esquema versionado y revisable |
| 16 | Responsable validado en servicio **y** por FK compuesta `(project_id, assignee_id)` → `project_members` | Defensa en profundidad |
| 17 | Al quitar un integrante, sus tareas completadas quedan sin responsable (`SET NULL`); las abiertas bloquean con 409 | Permite retirar integrantes sin perder historial de tareas |
| 18 | JWT con vigencia 1 h, sin refresh token; usuario revalidado en BD por petición | Simplicidad; desactivar un usuario surte efecto inmediato |
| 19 | La API devuelve la misma forma que los servicios del frontend (`ProjectSummary`, `TaskView`…) | Integración limitada a reemplazar servicios |
| 20 | "Hoy" = fecha local del servidor, enviada como parámetro a SQL | Un único criterio de vencimiento |
| 21 | Sin comentarios de tareas ni edición o baja de usuarios (alcance); las cuentas se crean por registro público (rol Integrante) o por el administrador, y el seed aporta las de prueba | Prioridad a la consistencia de lo implementado |
| 22 | Sin rate limiting en login | Fuera de alcance académico; se menciona como mejora |
| 23 | `frontend-entrega1-mock/` conserva la Entrega 1; `frontend/` es la versión integrada | Se entrega cada fecha con lo que exige el enunciado |
| 24 | JWT en `sessionStorage` + interceptor; 401 cierra sesión | Se borra al cerrar la pestaña; sin cookies (no hay CSRF). Riesgo XSS mitigado por la plantilla de Angular |
| 25 | Proxy de desarrollo `/api` → `localhost:3000` | Evita CORS en desarrollo; CORS del backend configurable por `CORS_ORIGIN` |
| 26 | Los errores de la API (`message` string o lista) se muestran tal cual al usuario; 0/502-504 → mensaje de conexión | Mensajes de reglas de negocio ya redactados en español |
