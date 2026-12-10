# Endpoints (API REST, prefijo `/api`, JSON, JWT Bearer)

Roles: **A**=ADMIN, **L**=LEADER (solo sus proyectos), **M**=MEMBER (solo sus tareas). Documentación interactiva: `/api/docs` (Swagger).

| Método | Ruta | Roles | Éxito | Errores |
|---|---|---|---|---|
| POST | `/auth/login` `{email,password}` | público | 200 `{accessToken,user}` | 400, 401 |
| GET | `/auth/me` | todos | 200 | 401 |
| GET | `/users` | todos | 200 | 401 |
| GET | `/projects?q&status` | todos (filtrado por rol) | 200 | 401 |
| POST | `/projects` | A, L | 201 | 400, 403 |
| GET | `/projects/:id` | miembros/líder/A | 200 `{project,members}` | 403, 404 |
| PATCH | `/projects/:id` | A, L(propio) | 200 | 400, 403, 404 |
| DELETE | `/projects/:id` | A, L(propio) | 204 | 403, 404, 409 (tiene tareas) |
| POST | `/projects/:id/members` `{userId}` | A, L(propio) | 201 | 403, 404, 409 (ya es miembro) |
| DELETE | `/projects/:id/members/:userId` | A, L(propio) | 204 | 403, 404, 409 (líder / tareas abiertas) |
| GET | `/tasks?projectId&assigneeId&status&priority&from&to&overdueOnly&q` | todos (filtrado por rol) | 200 | 400, 401 |
| POST | `/tasks` | A, L(propio) | 201 | 400, 403, 404, 409 (no miembro / proyecto cerrado) |
| GET | `/tasks/:id` | según alcance | 200 `{task,history}` | 403, 404 |
| PATCH | `/tasks/:id` | A, L(propio) | 200 | 400, 403, 404, 409 |
| PATCH | `/tasks/:id/status` `{status}` | A, L(propio), responsable | 200 | 400, 403, 404, 409 (transición inválida) |
| DELETE | `/tasks/:id` | A, L(propio) | 204 | 403, 404 |

Consultas pedidas: por proyecto (`projectId`), responsable (`assigneeId`, `0` = sin asignar), estado (`status`), vencimiento (`from`/`to`/`overdueOnly`).

Códigos: 400 validación (DTO) · 401 sin/errónea credencial · 403 sin permiso · 404 no existe · 409 conflicto de reglas de negocio.
Error: `{ "statusCode": 409, "message": "…" | ["…"], "error": "Conflict" }`.

Las respuestas conservan la forma del frontend (`ProjectSummary`, `ProjectDetail`, `TaskView`, `TaskDetail`) para que la integración solo cambie los servicios.
