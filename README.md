# Taskly

Proyecto final – Desarrollo de Aplicaciones Web. **Angular 22 + NestJS 12 + PostgreSQL**.

Herramienta web para organizar proyectos, asignar tareas a los integrantes, hacer seguimiento de su avance y consultar las responsabilidades de cada persona.

| Carpeta | Contenido |
|---|---|
| `frontend/` | Entrega 2: SPA Angular conectada a la API real |
| `backend/` | API REST NestJS + PostgreSQL (migraciones, datos de prueba, JWT, Swagger) |
| `frontend-entrega1-mock/` | Entrega 1 (3 dic): mismo frontend con datos simulados en JSON, sin backend. Tiene su propio `README.md` |
| `docs/` | `MANUAL.md` (instalación, usuario, mantenimiento), `ER.md` (modelo entidad-relación), `ENDPOINTS.md` (lista de endpoints) |
| `DECISIONES.md` | Tecnologías elegidas y su justificación, decisiones y supuestos |

## Perfiles
| Perfil | Puede |
|---|---|
| Administrador | Todo: usuarios, proyectos, integrantes y tareas de cualquier proyecto |
| Líder de proyecto | Crear proyectos y administrar los suyos: integrantes, tareas y estados |
| Integrante | Ver los proyectos en los que participa y avanzar el estado de sus tareas |

## Funcionalidades implementadas (Entrega 2)
- **Autenticación JWT** e inicio de sesión; las cuentas inactivas no pueden ingresar.
- **Registro de cuentas**: cualquier persona puede crear su cuenta desde el login (siempre con rol Integrante); el administrador crea usuarios con cualquier rol desde la pantalla **Usuarios**.
- **Recuperación de contraseña** («¿Olvidaste tu contraseña?»): se envía por correo un código de 6 dígitos (vence en 15 minutos, máximo 5 intentos y de un solo uso) para fijar una contraseña nueva. La respuesta no revela si el correo existe.
- **Límite de intentos** (429): 5 inicios de sesión fallidos con el mismo correo bloquean 15 minutos; máximo 3 códigos de recuperación por correo cada 15 minutos; máximo 30 registros por hora desde la misma IP. Los contadores viven en memoria: se reinician al reiniciar la API.
- **Autorización por rol y por recurso**: el líder solo administra sus proyectos; el integrante solo ve y mueve sus tareas. Se valida en el servidor, no solo en la interfaz.
- **CRUD de proyectos, tareas e integrantes** (asignar y quitar integrantes de un proyecto).
- **Panel principal** con resumen de proyectos, tareas pendientes y tareas vencidas.
- **Consultas y filtros de tareas** por proyecto, responsable, estado, prioridad, rango de fechas límite, solo vencidas y texto.
- **Cambio de estado** con transiciones válidas y **historial** de cambios por tarea.
- **Reglas de negocio** en el servidor:
  - el responsable debe ser integrante del proyecto;
  - la fecha límite no puede ser anterior a la fecha de creación;
  - un proyecto cerrado no admite tareas nuevas;
  - no se elimina un proyecto con tareas;
  - no se quita al líder ni a un integrante con tareas abiertas.
- **Códigos HTTP coherentes**: 400 validación · 401 autenticación · 403 permisos · 404 inexistente · 409 conflicto de reglas.

## Base de datos
- **Esquema (migraciones):** `backend/src/database/migrations/1700000000000-init-schema.ts` crea `users`, `projects`, `project_members`, `task_statuses` (catálogo), `tasks` y `task_history`, con sus claves e índices; `1700000000001-password-resets.ts` agrega `password_resets` (código de recuperación, guardado como hash).
- **Datos iniciales:** `backend/src/database/seed.ts` con los datos de `backend/src/database/seed-data/*.json` (8 usuarios, 5 proyectos y 21 tareas en distintos estados).
- **Diagrama:** `docs/ER.md`.

## Documentación de la API
- **Swagger (OpenAPI):** con la API en ejecución, `http://localhost:3000/api/docs`. Para probar rutas protegidas, haz login en `POST /api/auth/login` y pega el `accessToken` en **Authorize**.
- **Tabla de endpoints, roles y códigos de respuesta:** `docs/ENDPOINTS.md`.

## Despliegue paso a paso (Windows, todo a mano)
Todo se hace desde la terminal (PowerShell). Los comandos son los mismos en Linux y macOS, salvo la copia del archivo `.env`.

### 1. Instalar los requisitos
- **Node.js 22 o superior** (incluye npm): https://nodejs.org. Comprueba con `node -v`.
- **PostgreSQL 15 o superior**: https://www.postgresql.org/download/. Durante la instalación anota la contraseña del superusuario `postgres` y deja el puerto `5432`. La migración usa `ON DELETE SET NULL (columna)`, que exige la versión 15.
- **Git**, para clonar el repositorio.

### 2. Descargar el proyecto
```bash
git clone https://github.com/juanmolineros-08/taskly.git
cd taskly
```

### 3. Crear la base de datos
Abre `psql` como superusuario (`psql -U postgres`) y ejecuta, con la clave que prefieras:
```sql
CREATE USER gestor WITH PASSWORD 'cambia-esta-clave';
CREATE DATABASE gestor_tareas OWNER gestor;
```
Sal con `\q`.

### 4. Configurar las variables de entorno
Copia el archivo de ejemplo y edítalo con un editor de texto:
```powershell
Copy-Item backend\.env.example backend\.env
```
```bash
cp backend/.env.example backend/.env
```
Completa al menos `DB_PASSWORD` (la clave del paso 3), `JWT_SECRET` y `SEED_PASSWORD`. El archivo `.env` no se versiona.

| Variable | Uso | Ejemplo |
|---|---|---|
| `PORT` | Puerto de la API | `3000` |
| `CORS_ORIGIN` | Origen(es) del frontend, separados por coma | `http://localhost:4200` |
| `DB_HOST`, `DB_PORT` | Servidor de PostgreSQL | `localhost`, `5432` |
| `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Credenciales y nombre de la base de datos | `gestor`, (tu clave), `gestor_tareas` |
| `JWT_SECRET` | Clave para firmar los tokens (mínimo 16 caracteres, aleatoria) | — |
| `JWT_EXPIRES_IN` | Vigencia del token | `1h` |
| `SEED_PASSWORD` | Contraseña que el seed asigna a las cuentas de prueba (mínimo 8 caracteres) | — |
| `SMTP_HOST`, `SMTP_PORT` | (Opcional) Servidor SMTP para enviar el código de recuperación. Sin `SMTP_HOST`, el mensaje se escribe en la consola de la API | `localhost`, `1025` |
| `MAIL_FROM` | (Opcional) Remitente de los correos | `Taskly <no-reply@taskly.test>` |

Para generar un `JWT_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 5. Instalar y preparar el backend
```bash
cd backend
npm ci
npm run migration:run         # compila y crea las tablas
npm run seed                  # carga los datos de prueba (8 usuarios, 5 proyectos, 21 tareas)
```

### 6. Arrancar la API
En esa misma terminal:
```bash
npm run start:dev             # API: http://localhost:3000/api · Swagger: http://localhost:3000/api/docs
```
Déjala abierta. Cuando veas «Nest application successfully started», la API está lista.

### 7. Instalar y arrancar el frontend
En una segunda terminal, desde la carpeta del proyecto:
```bash
cd frontend
npm ci
npm start                     # http://localhost:4200
```
En desarrollo el frontend llama a `/api` y `frontend/proxy.conf.json` lo redirige a `http://localhost:3000`. En producción, publica ambos bajo el mismo dominio o cambia `API_URL` en `frontend/src/app/core/config.ts`.

### 8. Probar en el navegador
Abre http://localhost:4200 e ingresa con una de las cuentas de prueba (tabla de abajo). También puedes crear una cuenta nueva con «Crear cuenta».

### 9. Correo de recuperación (opcional)
Sin configurar nada, el código de «¿Olvidaste tu contraseña?» aparece en la terminal de la API. Si prefieres ver los correos en una bandeja, instala un servidor SMTP de pruebas como [Mailpit](https://mailpit.axllent.org/) (SMTP en el puerto 1025, bandeja en http://localhost:8025), define `SMTP_HOST=localhost` y `SMTP_PORT=1025` en `backend/.env` y reinicia la API.

### 10. Detener la aplicación
Pulsa `Ctrl + C` en cada terminal (API y frontend). PostgreSQL sigue como servicio del sistema.

## Cuentas de prueba (ficticias)
La contraseña de todas es el valor de `SEED_PASSWORD` en `backend/.env`.

| Correo | Rol |
|---|---|
| `admin@example.test` | Administrador |
| `lider1@example.test`, `lider2@example.test` | Líder de proyecto |
| `miembro1@example.test` … `miembro4@example.test` | Integrante |
| `miembro5@example.test` | Integrante inactivo (no puede ingresar) |

## Verificación
Con la base de datos configurada:
```bash
cd backend
npm test                      # pruebas unitarias
cd ../frontend
npm run build                 # compila el frontend
```

## Solución de problemas
- *«No se pudo conectar con el servidor»*: la API no está en ejecución o el proxy no apunta al puerto correcto.
- *«Faltan variables de entorno»*: copia `backend/.env.example` a `backend/.env` y complétalo.
- *`password authentication failed`*: `DB_USER` y `DB_PASSWORD` del `.env` no coinciden con el usuario creado en PostgreSQL.
- *Error de migración con `SET NULL (assignee_id)`*: la versión de PostgreSQL es menor que 15.
- *`EADDRINUSE`*: el puerto 3000 o el 4200 ya está en uso; cierra la instancia anterior.

## Entrega 1 (frontend simulado)
En `frontend-entrega1-mock/` ejecuta `npm ci && npm start` (no necesita backend). El login es por selección de cuenta, los datos están en `public/mocks/*.json` y los cambios se pierden al recargar. Descripción, funcionalidades, datos simulados y supuestos: `frontend-entrega1-mock/README.md`.

## Autores
- Juan David Molineros
- Brenda Isabella Samboni Soto

Ambos participaron por igual en el diseño, el desarrollo y la documentación del proyecto.

