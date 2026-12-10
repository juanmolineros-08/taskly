# Manual de Taskly

Contenido:
1. [Instalación y ejecución](#1-instalación-y-ejecución)
2. [Manual de usuario](#2-manual-de-usuario)
3. [Manual de mantenimiento](#3-manual-de-mantenimiento)

Todos los datos de prueba son ficticios (dominio `@example.test`).

---

## 1. Instalación y ejecución

### 1.1 Requisitos

| Software | Versión | Para qué | Comprobar |
|---|---|---|---|
| Node.js + npm | 22 o superior | Compilar y ejecutar frontend y backend | `node -v` · `npm -v` |
| PostgreSQL | 15 o superior | Base de datos (Entrega 2). La migración usa `ON DELETE SET NULL (assignee_id)`, que no existe en versiones anteriores | `psql --version` |
| Navegador | Chrome, Edge o Firefox actual | Usar la aplicación | — |

Puertos usados: **4200** (frontend) y **3000** (API). Deben estar libres.

### 1.2 Entrega 1 — frontend con datos simulados (sin backend ni base de datos)

```powershell
cd appWeb\frontend-entrega1-mock
npm ci            # instala dependencias exactas de package-lock.json (solo la primera vez)
npm start         # ng serve → http://localhost:4200
```

- Abrir `http://localhost:4200`. Aparece la pantalla de selección de cuenta.
- Los datos salen de `public/mocks/*.json` y viven en memoria: **al recargar la página se restauran**.
- Para detener el servidor: `Ctrl + C` en la terminal.
- Compilación de producción: `npm run build` → `dist/frontend/browser/`.

### 1.3 Entrega 2 — aplicación completa

#### Paso 1. Base de datos

Con el usuario administrador de PostgreSQL (por ejemplo, `postgres`), crear un usuario y una base de datos propios del proyecto. Sustituir `<contraseña>` por una contraseña escrita por quien instala; no reutilizar contraseñas reales.

```powershell
psql -U postgres -c "CREATE USER gestor WITH PASSWORD '<contraseña>';"
psql -U postgres -c "CREATE DATABASE gestor_tareas OWNER gestor;"
```

#### Paso 2. Variables de entorno del backend

```powershell
cd appWeb\backend
Copy-Item .env.example .env
notepad .env
```

| Variable | Ejemplo | Descripción |
|---|---|---|
| `PORT` | `3000` | Puerto de la API |
| `CORS_ORIGIN` | `http://localhost:4200` | Orígenes permitidos, separados por coma |
| `DB_HOST` · `DB_PORT` | `localhost` · `5432` | Servidor PostgreSQL |
| `DB_USER` · `DB_PASSWORD` · `DB_NAME` | `gestor` · `<contraseña>` · `gestor_tareas` | Los del paso 1 |
| `JWT_SECRET` | cadena aleatoria | Firma de los tokens. **Mínimo 16 caracteres** o la API no arranca |
| `JWT_EXPIRES_IN` | `1h` | Vigencia del token |
| `SEED_PASSWORD` | cadena de 8+ caracteres | Contraseña común de las cuentas de prueba |

`.env` nunca se sube al repositorio (está en `.gitignore`); solo se versiona `.env.example`.

#### Paso 3. Backend

```powershell
cd appWeb\backend
npm ci
npm run db:setup      # compila, crea las tablas (migración) y carga los datos de prueba
npm run start:dev     # API en http://localhost:3000/api (se recarga al guardar cambios)
```

- Documentación interactiva (Swagger): `http://localhost:3000/api/docs`.
- Para usar Swagger con sesión: ejecutar `POST /auth/login`, copiar `accessToken`, pulsar **Authorize** y pegarlo.

#### Paso 4. Frontend (otra terminal)

```powershell
cd appWeb\frontend
npm ci
npm start             # http://localhost:4200; /api se redirige a localhost:3000 (proxy.conf.json)
```

#### Cuentas de prueba

Contraseña de todas: el valor de `SEED_PASSWORD` en `backend/.env`.

| Correo | Rol | Observación |
|---|---|---|
| `admin@example.test` | Administrador | Ve y gestiona todo |
| `lider1@example.test` | Líder | Lidera «Portal de Eventos Demo» y «App Inventario Demo» |
| `lider2@example.test` | Líder | Lidera los proyectos 3, 4 (cerrado) y 5 |
| `miembro1@example.test` … `miembro4@example.test` | Integrante | Ven solo sus tareas |
| `miembro5@example.test` | Integrante inactivo | No puede ingresar |

### 1.4 Verificación

```powershell
cd appWeb\backend
npm test              # pruebas unitarias (vitest) de la máquina de estados
npm run build         # compila el backend a dist/
cd ..\frontend; npm run build
cd ..\frontend-entrega1-mock; npm run build
```

Resultado esperado: `Tests 3 passed`, `Todas las pruebas pasaron` y `Application bundle generation complete` en ambos frontends.

### 1.5 Solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| «No se pudo conectar con el servidor» en la app | La API no está en ejecución o no escucha en 3000 | Levantar el backend; revisar `PORT` |
| La API no arranca: «Faltan variables de entorno» | No existe `backend/.env` o faltan claves | Paso 2 |
| La API no arranca: «JWT_SECRET debe tener al menos 16 caracteres» | Secreto corto | Alargar `JWT_SECRET` |
| `password authentication failed for user` | Credenciales de BD distintas en `.env` | Corregir `DB_USER`/`DB_PASSWORD` |
| `database "gestor_tareas" does not exist` | Paso 1 incompleto | Crear la base de datos |
| Error de sintaxis en la migración cerca de `SET NULL (assignee_id)` | PostgreSQL < 15 | Actualizar PostgreSQL |
| `EADDRINUSE` (puerto en uso) | Otro proceso usa 3000 o 4200 | Cerrarlo o cambiar el puerto |
| Credenciales inválidas con la cuenta correcta | Usuario inactivo o contraseña distinta de `SEED_PASSWORD` | Usar una cuenta activa; `npm run seed` |

---

## 2. Manual de usuario

### 2.1 Perfiles y permisos

| Acción | Administrador | Líder | Integrante |
|---|---|---|---|
| Ver proyectos | Todos | Los que lidera o integra | Los que integra |
| Crear proyecto | Sí (elige el líder) | Sí (queda como líder) | No |
| Editar / eliminar proyecto | Todos | Solo los suyos | No |
| Cambiar el líder de un proyecto | Sí | No | No |
| Agregar / quitar integrantes | Todos | Solo en sus proyectos | No |
| Ver tareas | Todas | Las de sus proyectos y las asignadas a él | Solo las asignadas a él |
| Crear / editar / eliminar tareas | Todas | Solo en sus proyectos | No |
| Cambiar el estado de una tarea | Todas | En sus proyectos y las suyas | Solo las asignadas a él |

Las opciones que un perfil no puede usar no se muestran. Si se escribe directamente una dirección restringida (por ejemplo `/tasks/new` como integrante), la aplicación redirige al panel.

### 2.2 Ingreso

**Entrega 1:** elegir una de las cuentas de prueba de la lista (no se pide contraseña). Las cuentas inactivas no aparecen.

**Entrega 2:** escribir correo y contraseña y pulsar **Ingresar**. Los botones de cuentas de prueba rellenan el correo. Mensajes posibles:
- «Este campo es obligatorio.» / «Correo no válido.»: corregir el formulario.
- «Credenciales inválidas.»: el correo, la contraseña o el estado de la cuenta no son válidos (el mensaje es el mismo en los tres casos).

La sesión se conserva mientras la pestaña esté abierta. Se cierra al pulsar **Cerrar sesión**, al cerrar la pestaña o cuando el token vence (1 hora); en ese caso la aplicación vuelve a la pantalla de ingreso.

### 2.3 Estructura de la pantalla

- **Menú lateral:** Panel, Proyectos y Tareas («Mis tareas» para integrantes); al pie, nombre y rol del usuario y el botón para salir («Cambiar de usuario» en la Entrega 1).
- **Entrega 1:** casilla **Simular error de red**; mientras está marcada, cada carga falla y muestra el estado de error con **Reintentar**.
- **Pantallas pequeñas:** hasta 860 px de ancho el menú se oculta y se abre con el botón ☰ (se cierra al elegir una opción, al tocar fuera o con `Esc`); hasta 760 px las tablas se muestran como tarjetas apiladas con el nombre de cada columna y los formularios pasan a una columna.

### 2.4 Panel

Muestra un resumen del alcance del usuario:
- Tarjetas: número de proyectos, tareas pendientes (no completadas), tareas vencidas y completadas.
- **Tareas por estado:** barras con cantidad y porcentaje.
- **Proyectos:** los cinco primeros con su porcentaje de avance.
- **Vencidas** y **Próximas a vencer (7 días):** hasta cinco tareas en cada lista.

Una tarea está **vencida** si no está completada y su fecha límite es anterior a hoy.

### 2.5 Proyectos

**Listar y buscar.** Proyectos → escribir en **Buscar** (nombre o descripción) y/o elegir **Estado** (Activo, Pausado, Cerrado). La lista se actualiza sola al dejar de escribir. **Limpiar** quita los filtros. Cada tarjeta muestra estado, avance, líder, número de integrantes y tareas vencidas.

**Crear.** **Nuevo proyecto** (solo administrador y líder):

| Campo | Regla |
|---|---|
| Nombre | Obligatorio, 3 a 80 caracteres |
| Descripción | Opcional, máximo 500 caracteres |
| Fecha de inicio / fin | Obligatorias; la de fin no puede ser anterior a la de inicio |
| Líder | Solo lo ve el administrador; usuarios activos con rol Líder o Administrador |

El proyecto se crea en estado **Activo** y el líder queda como integrante.

**Ver detalle.** Clic en una tarjeta: descripción, líder, fechas, avance, integrantes y tareas del proyecto con filtros.

**Editar.** **Editar** en el detalle. Además de los campos anteriores, permite cambiar el **Estado**. Las nuevas fechas no pueden dejar tareas por fuera: «Hay N tarea(s) con fecha límite fuera de las nuevas fechas del proyecto.» Un proyecto **Cerrado** no admite tareas nuevas ni muestra la opción de agregar integrantes.

**Eliminar.** **Eliminar** → confirmar. Solo es posible si el proyecto **no tiene tareas**; si las tiene aparece «No se puede eliminar un proyecto que tiene tareas. Elimina las tareas primero.»

**Integrantes.** En el detalle:
- **Agregar integrante:** elegir un usuario activo que aún no pertenezca y pulsar **Agregar**.
- **Quitar:** confirmar en el diálogo. No se puede quitar al líder ni a un integrante con tareas abiertas en ese proyecto («El integrante tiene N tarea(s) abiertas… Reasígnalas primero.»).

### 2.6 Tareas

**Listar y filtrar.** En **Tareas** (todas las visibles) o en el detalle de un proyecto (solo ese proyecto). Filtros combinables: búsqueda por título o descripción, estado, prioridad, responsable (incluye «Sin asignar»; no se muestra a integrantes), proyecto, rango «Vence desde / hasta» y **Solo vencidas**. Si «Desde» es posterior a «Hasta» aparece un aviso y no se aplica el filtro. La lista se ordena por fecha límite.

**Crear.** **Nueva tarea** (en el listado o en el detalle del proyecto, que deja el proyecto preseleccionado):

| Campo | Regla |
|---|---|
| Proyecto | Obligatorio; no se puede cambiar después |
| Título | Obligatorio, 3 a 100 caracteres |
| Descripción | Opcional, máximo 500 caracteres |
| Prioridad | Baja, Media (por defecto) o Alta |
| Fecha límite | Obligatoria; al crear, no anterior a hoy; al editar, no anterior a la fecha de creación; siempre dentro de las fechas de inicio y fin del proyecto (el calendario no ofrece otros días) |
| Responsable | Opcional; solo integrantes activos del proyecto elegido |

Toda tarea nueva empieza en **Pendiente** y queda registrada en su historial.

**Cambiar estado.** Desde la columna **Acciones** del listado («Cambiar a…») o desde el detalle («Mover a:»). Solo se ofrecen los cambios permitidos:

```
Pendiente ──► En progreso ──► En revisión ──► Completada
               ▲    │            │    ▲            │
               │    ▼            ▼    │            │
            Pendiente      En progreso         En progreso (reapertura)
```

| Desde | Puede pasar a |
|---|---|
| Pendiente | En progreso |
| En progreso | Pendiente, En revisión |
| En revisión | En progreso, Completada |
| Completada | En progreso |

**Detalle e historial.** Clic en el título de la tarea: datos, etiqueta «Vencida» si aplica e **Historial de estados** (estado anterior → nuevo, usuario y fecha/hora).

**Editar / eliminar.** Botones **Editar** y **Eliminar** (con confirmación), visibles solo para administrador y líder del proyecto.

### 2.7 Mensajes y estados de la interfaz

| Situación | Qué ve el usuario |
|---|---|
| Cargando | Indicador giratorio con «Cargando…» |
| Sin resultados | Texto explicativo (p. ej. «No se encontraron tareas con esos criterios.») |
| Error de carga | Mensaje en rojo y botón **Reintentar** |
| Acción correcta | Aviso verde en la esquina (desaparece a los 4 s) |
| Acción rechazada por una regla | Aviso rojo con el motivo, o mensaje bajo el formulario |
| Acción destructiva | Diálogo de confirmación (se cancela con **Cancelar**, clic fuera o `Esc`) |
| Campo inválido | Mensaje bajo el campo al tocarlo o al intentar guardar |
| Página inexistente | Pantalla 404 con enlace al panel |

---

## 3. Manual de mantenimiento

### 3.1 Arquitectura

```
Navegador ─► Angular (SPA) ─► authInterceptor (Bearer JWT) ─► /api (proxy de desarrollo)
          ─► NestJS: JwtAuthGuard ─► RolesGuard ─► ValidationPipe ─► Controller ─► Service
          ─► TypeORM ─► PostgreSQL
Errores de restricciones de PostgreSQL ─► DbExceptionFilter ─► 400/409 JSON
```

| Carpeta | Responsabilidad |
|---|---|
| `frontend-entrega1-mock/` | SPA con `MockDb` (datos en memoria desde `public/mocks/*.json`) |
| `frontend/` | Misma SPA; los servicios llaman a la API por HTTP |
| `frontend*/src/app/core/` | Modelos, reglas, servicios, autenticación, estado de carga (`Load`) |
| `frontend*/src/app/shared/` | Componentes reutilizables: `StateView`, `Field`, `Badge`, `TaskList`, filtros, diálogo, avisos |
| `frontend*/src/app/pages/` | Una pantalla por archivo, cargada bajo demanda (`loadComponent`) |
| `backend/src/auth/` | Login, emisión y validación de JWT |
| `backend/src/projects/`, `tasks/`, `users/` | Controlador + servicio + DTO por recurso |
| `backend/src/common/` | Guards, decoradores, reglas compartidas, validadores, filtro de errores de BD |
| `backend/src/entities/` | Entidades TypeORM |
| `backend/src/database/` | Configuración, migraciones, seed y datos de prueba |

### 3.2 Scripts del backend

| Comando | Efecto |
|---|---|
| `npm run start:dev` | API con recarga automática |
| `npm run build` / `npm run start:prod` | Compila a `dist/` / ejecuta la versión compilada |
| `npm test` | Pruebas unitarias (vitest) |
| `npm run migration:run` | Compila y aplica migraciones pendientes |
| `npm run migration:revert` | Revierte la última migración (**borra las tablas** si es la inicial) |
| `npm run seed` | **Vacía** las tablas y recarga los datos de prueba (bloqueado con `NODE_ENV=production`) |
| `npm run db:setup` | `migration:run` + seed |

Frontend: `npm start` (servidor de desarrollo), `npm run build` (producción). El frontend no tiene pruebas automatizadas configuradas.

### 3.3 Modelo de datos

Tablas: `users`, `projects`, `project_members` (PK `(project_id, user_id)`), `task_statuses` (catálogo), `tasks`, `task_history`. Diagrama y restricciones en [`ER.md`](ER.md); endpoints en [`ENDPOINTS.md`](ENDPOINTS.md).

Consultas útiles (solo lectura):

```sql
\dt                                   -- tablas
\d tasks                              -- columnas, CHECK, FK (incluida la compuesta) e índices
SELECT * FROM migrations;             -- migraciones aplicadas
SELECT t.id, t.title, t.status, t.due_date FROM tasks t WHERE t.status <> 'DONE' AND t.due_date < CURRENT_DATE;
SELECT * FROM task_history ORDER BY id DESC LIMIT 10;
```

### 3.4 Cambiar el esquema (nueva migración)

El esquema solo cambia mediante migraciones (`synchronize: false` en `src/database/db-config.ts`). Ejemplo: agregar una columna.

1. Crear `src/database/migrations/<timestamp>-<nombre>.ts` con una clase que implemente `MigrationInterface` (`up` aplica el cambio, `down` lo deshace). Usar un timestamp mayor que el de la última migración.
2. Registrar la clase en el arreglo `migrations` de `src/database/db-config.ts` (la lista es explícita).
3. Actualizar la entidad en `src/entities/`, el DTO (validaciones) y el servicio.
4. Actualizar el contrato en `frontend/src/app/core/models.ts` y, si aplica, formularios y vistas.
5. `npm run migration:run`; comprobar con `\d <tabla>`; ejecutar `npm test`.

No modificar una migración ya aplicada en otra base de datos: crear una nueva.

### 3.5 Agregar un endpoint

1. Método en el controlador del recurso con su decorador HTTP (`@Get`, `@Post`…). Todo endpoint es privado por defecto; usar `@Public()` solo si debe ser anónimo y `@Roles(...)` para restringir por rol.
2. DTO con `class-validator` para el cuerpo o la consulta (los campos no declarados se rechazan con 400).
3. Lógica en el servicio: comprobar existencia (404), permisos por recurso (403) y reglas (409).
4. Método equivalente en el servicio del frontend (`core/*.service.ts`).
5. Documentación en `docs/ENDPOINTS.md`.

### 3.6 Reglas de negocio y dónde se aplican

| Regla | Frontend | Backend | Base de datos |
|---|---|---|---|
| Transiciones de estado | `core/rules.ts` (solo ofrece las válidas) | `common/rules.ts` + `tasks.service.ts` (409) | — |
| Responsable ∈ integrantes | Selector filtrado | `tasks.service.ts` (409) | FK compuesta `fk_tasks_assignee_member` |
| Fecha límite válida (≥ hoy/creación y dentro del proyecto) | Validador del formulario | `tasks.service.ts` (400) | — |
| Fechas del proyecto no dejan tareas fuera | — | `projects.service.ts` (400) | — |
| Fin ≥ inicio del proyecto | Validador del formulario | `projects.service.ts` (400) | `CHECK ck_projects_dates` |
| Proyecto cerrado sin tareas nuevas | — | `tasks.service.ts` (409) | — |
| Proyecto con tareas no se elimina | — | `projects.service.ts` (409) | `ON DELETE RESTRICT` |
| Historial de estados | — | Misma transacción que el cambio, con bloqueo de fila | `task_history` |

Si se cambian las transiciones, modificar **ambos** `rules.ts` (frontend y backend) y `common/rules.spec.ts`.

### 3.7 Usuarios

No hay pantalla de administración de usuarios. Las cuentas provienen de `src/database/seed-data/users.json`.
- **Agregar o cambiar cuentas de prueba:** editar el JSON y ejecutar `npm run seed` (reinicia todos los datos).
- **Desactivar una cuenta** en una base con datos reales: `UPDATE users SET active = false WHERE email = '…';`. El efecto es inmediato, porque la API revalida al usuario en cada petición.

### 3.8 Seguridad y operación

- **Secretos:** solo en `backend/.env`. Cambiar `JWT_SECRET` invalida todas las sesiones abiertas.
- **Contraseñas:** se guardan como hash bcrypt (`password_hash`), nunca en texto plano; la columna no se devuelve en las consultas (`select: false`).
- **Respaldo y restauración:**
  ```powershell
  pg_dump -U gestor -d gestor_tareas -F c -f respaldo.dump
  pg_restore -U gestor -d gestor_tareas --clean respaldo.dump
  ```
- **Producción:** `NODE_ENV=production`, `npm run build` y `npm run start:prod` en el backend; `npm run build` en el frontend y publicar `dist/frontend/browser/` en un servidor web que redirija `/api` a la API (o cambiar `API_URL` en `frontend/src/app/core/config.ts` y añadir el origen en `CORS_ORIGIN`). Configurar el servidor web para devolver `index.html` en rutas desconocidas (SPA).
- **Dependencias:** `npm outdated` para revisar; actualizar versiones mayores en una rama aparte y repetir build y `npm test`. El backend usa `legacy-peer-deps=true` (`backend/.npmrc`).

### 3.9 Limitaciones conocidas

- Sin administración de usuarios, comentarios de tareas, tablero Kanban, renovación de token ni límite de intentos de ingreso.
- Sin pruebas automatizadas de componentes del frontend.
- «Hoy» se calcula con la zona horaria del servidor (API) o del navegador (Entrega 1).
- En la Entrega 1 los cambios se pierden al recargar.
