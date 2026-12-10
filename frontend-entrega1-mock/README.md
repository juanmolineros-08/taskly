# Gestor de Tareas y Proyectos — Entrega 1 (Frontend)

Aplicación web para organizar proyectos, asignar tareas, hacer seguimiento de su avance y consultar responsabilidades. Esta entrega contiene el **frontend funcional** en Angular con **datos simulados**: no requiere backend ni base de datos. Los datos y los contratos ya siguen el modelo relacional previsto para la Entrega 2 (API REST con NestJS y PostgreSQL), de modo que la integración solo reemplazará la capa de servicios.

## Contenido

1. [Tecnologías y justificación](#1-tecnologías-y-justificación)
2. [Requisitos y ejecución](#2-requisitos-y-ejecución)
3. [Perfiles de usuario](#3-perfiles-de-usuario)
4. [Funcionalidades implementadas](#4-funcionalidades-implementadas)
5. [Vistas](#5-vistas)
6. [Estructura del código](#6-estructura-del-código)
7. [Datos simulados](#7-datos-simulados)
8. [Supuestos y decisiones](#8-supuestos-y-decisiones)
9. [Modelo de datos y API previstos](#9-modelo-de-datos-y-api-previstos)
10. [Limitaciones de esta entrega](#10-limitaciones-de-esta-entrega)

---

## 1. Tecnologías y justificación

| Capa | Elección | Por qué |
|---|---|---|
| Framework | **Angular 22** (componentes standalone) | Trae integrados enrutador, formularios reactivos con validadores, cliente HTTP e inyección de dependencias; no hacen falta librerías externas para navegación, validación ni consumo de API. Los componentes standalone declaran sus propias dependencias y cada pantalla se carga bajo demanda (*lazy loading*). |
| Lenguaje | **TypeScript** | Los contratos de datos (`core/models.ts`) se tipan con los mismos campos que tendrá la base de datos; el compilador detecta incoherencias antes de ejecutar. Es también el lenguaje del backend previsto (NestJS), así que tipos, códigos de estado y reglas se comparten sin traducción. |
| Reactividad | **Signals** (`signal`, `computed`, `effect`) y aplicación **zoneless** | El estado de pantalla (sesión, carga, error, datos, filtros) es explícito y la vista se actualiza solo donde se lee. Sin `zone.js` hay menos dependencias y un modelo de actualización predecible. |
| Asincronía | **RxJS** (incluido en Angular) | `HttpClient` devuelve Observables; operadores como `debounceTime`, `switchMap` y `forkJoin` resuelven búsqueda en vivo, cancelación de peticiones y cargas en paralelo. Los servicios simulados devuelven Observables igual que lo hará la API. |
| Estilos | **SCSS propio**, sin librería de UI | Control total del diseño, menor peso y cada estilo es propio y comprensible. Diseño adaptable con CSS Grid y *media queries*. |
| Datos | **JSON local** (`public/mocks/`) + servicio simulado | El enunciado permite datos simulados en esta etapa. El servicio añade latencia y un modo de error para demostrar todos los estados de la interfaz. |

**Stack completo previsto:** Angular + NestJS + PostgreSQL. Se eligió NestJS porque usa TypeScript, decoradores, módulos e inyección de dependencias igual que Angular (un solo lenguaje y un mismo modelo de arquitectura en ambas capas), y ofrece validación declarativa de DTO, guards de autenticación/roles y documentación OpenAPI integrada. PostgreSQL es la base exigida y aporta las restricciones que el proyecto necesita (claves foráneas compuestas, `CHECK`, transacciones con bloqueo de fila).

**Alternativas descartadas:** React, Next.js y Vue requieren elegir y combinar librerías aparte para formularios, validación y estado; Spring Boot y Laravel implicarían un segundo lenguaje (Java o PHP) y duplicar los contratos de datos.

## 2. Requisitos y ejecución

| Requisito | Versión |
|---|---|
| Node.js + npm | 22 o superior |
| Navegador | Chrome, Edge o Firefox actual |

```bash
npm ci        # instala las dependencias exactas de package-lock.json
npm start     # servidor de desarrollo → http://localhost:4200
npm run build # compilación de producción → dist/frontend/browser/
```

No hay contraseñas: en la pantalla de ingreso se elige una cuenta de prueba. Los cambios se guardan en memoria y **se restauran al recargar la página**.

## 3. Perfiles de usuario

| Acción | Administrador | Líder de proyecto | Integrante |
|---|---|---|---|
| Ver proyectos | Todos | Los que lidera o integra | Los que integra |
| Crear proyectos | Sí (elige el líder) | Sí (queda como líder) | No |
| Editar o eliminar proyectos y gestionar integrantes | Todos | Solo los suyos | No |
| Ver tareas | Todas | Las de sus proyectos y las asignadas a él | Solo las asignadas a él |
| Crear, editar o eliminar tareas | Todas | Solo en sus proyectos | No |
| Cambiar el estado de una tarea | Todas | En sus proyectos y las suyas | Solo las asignadas a él |

La interfaz oculta las acciones no permitidas y las rutas de creación/edición están protegidas por rol (redirigen al panel).

## 4. Funcionalidades implementadas

**Panel principal**
- Tarjetas con número de proyectos, tareas pendientes, tareas vencidas y completadas.
- Distribución de tareas por estado, avance de los proyectos y listas de tareas vencidas y próximas a vencer (7 días).

**Proyectos**
- Listado en tarjetas con avance, líder, integrantes y tareas vencidas; búsqueda por nombre o descripción y filtro por estado.
- Detalle con descripción, fechas, avance, integrantes y tareas del proyecto con filtros.
- Formulario de creación y edición (nombre, descripción, fechas, líder, estado).
- Asignación de integrantes (agregar y quitar) y eliminación de proyectos, con confirmación.

**Tareas**
- Listado general («Mis tareas» para integrantes) y por proyecto.
- Filtros combinables por **estado, prioridad, responsable (incluido «sin asignar»), proyecto, rango de fecha límite y solo vencidas**, más búsqueda por título o descripción.
- Formulario de creación y edición; el responsable solo puede elegirse entre los integrantes del proyecto.
- Cambio de estado desde el listado o el detalle, ofreciendo solo las transiciones válidas.
- Detalle con historial de cambios de estado (estado anterior, nuevo, usuario y fecha).

**Validaciones (formulario y servicio)**

| Regla | Mensaje |
|---|---|
| Campos obligatorios | «Este campo es obligatorio.» |
| Nombre de proyecto 3-80 caracteres; título de tarea 3-100; descripción ≤ 500 | «Mínimo/Máximo N caracteres.» |
| Fecha de fin del proyecto ≥ fecha de inicio | «La fecha de fin no puede ser anterior a la de inicio.» |
| Fecha límite ≥ hoy al crear; ≥ fecha de creación al editar | «La fecha no puede ser anterior a …» |
| Fecha límite dentro de las fechas (inicio–fin) de su proyecto | «La fecha límite debe estar entre el … y el … (fechas del proyecto).» |
| Las fechas de un proyecto no pueden dejar tareas por fuera | «Hay N tarea(s) con fecha límite fuera de las nuevas fechas del proyecto.» |
| Responsable debe ser integrante del proyecto | «El responsable debe ser integrante del proyecto.» |
| Transiciones de estado válidas | «Transición no permitida: de "…" a "…".» |
| Proyecto cerrado no admite tareas nuevas | «El proyecto está cerrado: no admite nuevas tareas.» |
| No se elimina un proyecto con tareas | «No se puede eliminar un proyecto que tiene tareas…» |
| No se quita al líder ni a un integrante con tareas abiertas | «No se puede quitar al líder…» / «El integrante tiene N tarea(s) abiertas…» |
| Rango de filtros «desde» ≤ «hasta» | ««Desde» no puede ser posterior a «Hasta».» |

Transiciones de estado:

| Desde | Puede pasar a |
|---|---|
| Pendiente | En progreso |
| En progreso | Pendiente, En revisión |
| En revisión | En progreso, Completada |
| Completada | En progreso (reapertura) |

**Estados de interfaz**
- **Carga:** indicador «Cargando…» (el servicio simula 350 ms de latencia).
- **Sin resultados:** mensaje específico en cada listado.
- **Error:** mensaje y botón «Reintentar»; se demuestra con la casilla **«Simular error de red»** del menú lateral.
- **Confirmación:** diálogo antes de eliminar o quitar integrantes (cancela con «Cancelar», clic fuera o `Esc`).
- **Éxito / rechazo:** avisos temporales verdes o rojos.

**Diseño visual:** paleta de alto contraste en blanco y negro con un único color de acento (naranja) reservado para lo que indica avance o selección: barras de progreso, indicador de carga y opción activa del menú. Esquinas rectas, botones en mayúsculas con área táctil de 44 px y etiquetas de color por estado, prioridad y rol. Los colores se definen como variables CSS en `src/styles.scss`, así que el tema se ajusta en un solo lugar.

**Diseño adaptable:** hasta 860 px el menú lateral se convierte en menú desplegable (botón ☰), que se cierra al elegir una opción, al tocar fuera de él o con `Esc`; hasta 760 px las tablas se muestran como tarjetas apiladas y los formularios en una columna. Las tablas anchas se desplazan dentro de su recuadro sin desbordar la página.

## 5. Vistas

| Ruta | Vista | Descripción |
|---|---|---|
| `/login` | Ingreso | Selección de cuenta de prueba activa |
| `/dashboard` | Panel | Resumen del alcance del usuario |
| `/projects` | Proyectos | Tarjetas con búsqueda y filtro de estado |
| `/projects/new`, `/projects/:id/edit` | Formulario de proyecto | Crear / editar (Administrador y Líder) |
| `/projects/:id` | Detalle de proyecto | Datos, integrantes y tareas con filtros |
| `/tasks` | Tareas | Tabla con filtros y acciones |
| `/tasks/new`, `/tasks/:id/edit` | Formulario de tarea | Crear / editar (Administrador y Líder) |
| `/tasks/:id` | Detalle de tarea | Datos, cambio de estado e historial |
| otra | 404 | Página no encontrada con enlace al panel |

## 6. Estructura del código

```
src/app/
├── app.config.ts        proveedores globales: HttpClient, Router (inputs desde la URL)
├── app.routes.ts        rutas con lazy loading y guards
├── core/                lógica sin interfaz
│   ├── models.ts        contratos de datos (= modelo de BD previsto)
│   ├── rules.ts         estados, prioridades, transiciones y etiquetas
│   ├── mock-db.service.ts  base de datos simulada (JSON, latencia, error)
│   ├── auth.service.ts  sesión simulada, authGuard y roleGuard
│   ├── project.service.ts / task.service.ts / user.service.ts  operaciones y reglas
│   ├── load.ts          estado reutilizable loading / error / data
│   ├── confirm.service.ts / toast.service.ts  diálogo y avisos
│   ├── dates.ts / api-error.ts
├── shared/              componentes reutilizables
│   ├── ui.ts            StateView, Field, Badge, StatCard, ConfirmDialog, ToastHost, LabelPipe
│   ├── task-list.ts     tabla de tareas con acciones
│   └── task-filters.ts  formulario de filtros
├── layout/shell.ts      menú lateral y área de contenido
└── pages/               una pantalla por archivo (cargadas bajo demanda)
public/mocks/            datos simulados en JSON
src/styles.scss          estilos globales y diseño adaptable
```

**Separación de responsabilidades:** las páginas no acceden a los datos; llaman a servicios que devuelven `Observable`. En la Entrega 2 los servicios llamarán a la API con `HttpClient` y las páginas, componentes, modelos y reglas se mantienen.

## 7. Datos simulados

Archivos en `public/mocks/`. Todos los datos son ficticios (dominio `@example.test`).

**Usuarios (`users.json`)**

| Id | Nombre | Correo | Rol | Activo |
|---|---|---|---|---|
| 1 | Admin Prueba | admin@example.test | Administrador | Sí |
| 2 | Lider Prueba Uno | lider1@example.test | Líder | Sí |
| 3 | Lider Prueba Dos | lider2@example.test | Líder | Sí |
| 4-7 | Integrante Prueba 1-4 | miembro1..4@example.test | Integrante | Sí |
| 8 | Integrante Prueba 5 (inactivo) | miembro5@example.test | Integrante | No (no aparece en el ingreso) |

**Proyectos (`projects.json`, `members.json`)**

| Id | Nombre | Estado | Líder | Inicio – Fin | Integrantes | Tareas (completadas) |
|---|---|---|---|---|---|---|
| 1 | Portal de Eventos Demo | Activo | Lider Prueba Uno | 01/10/2026 – 31/01/2027 | 4 | 7 (2) |
| 2 | App Inventario Demo | Activo | Lider Prueba Uno | 15/09/2026 – 20/12/2026 | 3 | 5 (1) |
| 3 | Sitio Institucional Demo | Pausado | Lider Prueba Dos | 01/08/2026 – 28/02/2027 | 3 | 3 (1) |
| 4 | Migración de Datos Demo | Cerrado | Lider Prueba Dos | 01/06/2026 – 31/10/2026 | 3 | 3 (3) |
| 5 | Plan de Capacitación Demo | Activo | Lider Prueba Dos | 01/11/2026 – 31/12/2026 | 3 | 3 (0) |

**Tareas (`tasks.json`, 21) e historial (`history.json`, 50 registros)**
- Por estado: 8 pendientes, 4 en progreso, 2 en revisión, 7 completadas.
- Por prioridad: 8 alta, 9 media, 4 baja.
- 1 tarea sin responsable («Configurar despliegue», proyecto 1).
- Al 3/12/2026 hay 8 tareas vencidas repartidas en los proyectos 1, 2 y 5.

**Casos que permiten demostrar:** los tres roles y un usuario inactivo; proyectos activos, pausados y cerrados (no admite tareas); tareas en todos los estados, vencidas, próximas a vencer y sin asignar; integrantes con tareas abiertas (no se pueden quitar) y un proyecto con todas sus tareas completadas.

## 8. Supuestos y decisiones

| # | Supuesto / decisión | Motivo |
|---|---|---|
| 1 | Código, rutas y códigos de estado en inglés (`IN_PROGRESS`, `LEADER`); textos de la interfaz en español mediante el pipe `label` | Un único contrato con la base de datos y la API previstas |
| 2 | Ingreso simulado por selección de cuenta, sin contraseña; la sesión se guarda en `sessionStorage` (se borra al cerrar la pestaña) | La autenticación real con JWT corresponde a la Entrega 2 |
| 3 | Servicio `MockDb` con latencia de 350 ms y error opcional | Demostrar carga y error sin backend |
| 4 | Los servicios validan y devuelven los mismos códigos (400, 403, 404, 409) y mensajes que devolverá la API | La interfaz maneja los errores reales desde ahora |
| 5 | El líder es también integrante de su proyecto | Puede recibir tareas |
| 6 | El integrante solo ve sus tareas; el líder, las de sus proyectos y las asignadas a él | «El integrante consulta sus tareas; el líder administra el proyecto» |
| 7 | Solo el administrador elige o cambia el líder de un proyecto | Control de permisos por rol |
| 8 | Transiciones de estado definidas en `core/rules.ts` (tabla de la sección 4) | Flujo simple con revisión y reapertura |
| 9 | Fecha límite ≥ hoy al crear y ≥ fecha de creación al editar, y siempre dentro de las fechas de su proyecto; un proyecto no puede cambiar sus fechas si deja tareas por fuera | Regla «no anterior a la fecha de creación» sin bloquear la edición de tareas ya vencidas; «las fechas deben ser coherentes» |
| 10 | Proyecto cerrado no admite tareas nuevas; proyecto con tareas no se elimina | Consistencia de datos |
| 11 | Una tarea vencida es la que no está completada y tiene fecha límite anterior a hoy (fecha local del navegador) | Criterio único para panel, listados y filtros |
| 12 | Comentarios de tareas y tablero Kanban quedan fuera de alcance | Son ampliaciones opcionales del enunciado |
| 13 | No hay administración de usuarios; los usuarios vienen de los datos de prueba | Alcance acotado |

## 9. Modelo de datos y API previstos

Modelo relacional previsto para PostgreSQL (los contratos de `core/models.ts` ya lo siguen):

```mermaid
erDiagram
  users ||--o{ projects : "lidera (leader_id)"
  users ||--o{ project_members : "pertenece"
  projects ||--o{ project_members : "tiene"
  projects ||--o{ tasks : "contiene"
  users ||--o{ tasks : "responsable (assignee_id)"
  task_statuses ||--o{ tasks : "estado"
  tasks ||--o{ task_history : "registra"
  users ||--o{ task_history : "cambió (changed_by)"
```

| Tabla | Campos principales | Restricciones previstas |
|---|---|---|
| `users` | id, name, email, password_hash, role, active | PK; email único; `CHECK` de rol |
| `projects` | id, name, description, status, leader_id, start_date, end_date | PK; FK a `users`; `CHECK end_date >= start_date` |
| `project_members` | project_id, user_id | PK compuesta; FK a `projects` y `users` |
| `task_statuses` | code, label, sort_order | Catálogo de estados |
| `tasks` | id, project_id, title, description, status, priority, assignee_id, due_date | FK a `projects`; FK compuesta `(project_id, assignee_id)` → `project_members` (el responsable debe ser integrante) |
| `task_history` | id, task_id, from_status, to_status, changed_by, changed_at | FK a `tasks` y `users` |

API REST prevista (prefijo `/api`, JSON, autenticación con token):

| Método | Ruta | Uso |
|---|---|---|
| POST | `/auth/login` | Ingreso |
| GET | `/users` | Usuarios para selectores |
| GET · POST | `/projects` | Listar (filtros `q`, `status`) · crear |
| GET · PATCH · DELETE | `/projects/:id` | Detalle · editar · eliminar |
| POST · DELETE | `/projects/:id/members`, `/projects/:id/members/:userId` | Agregar · quitar integrante |
| GET · POST | `/tasks` | Listar (filtros `projectId`, `assigneeId`, `status`, `priority`, `from`, `to`, `overdueOnly`, `q`) · crear |
| GET · PATCH · DELETE | `/tasks/:id` | Detalle con historial · editar · eliminar |
| PATCH | `/tasks/:id/status` | Cambiar estado |

Cada método de `core/project.service.ts`, `core/task.service.ts` y `core/user.service.ts` corresponde a uno de estos endpoints.

## 10. Limitaciones de esta entrega

- Sin persistencia: los cambios se pierden al recargar.
- Sin contraseñas ni seguridad real; la protección de rutas en el navegador solo mejora la experiencia de uso (la autorización real se implementará en el backend).
- Sin pruebas automatizadas de componentes.
