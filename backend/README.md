# Backend – API REST (NestJS + PostgreSQL)

## Requisitos
Node 22+, PostgreSQL 15+ (la FK compuesta usa `ON DELETE SET NULL (columna)`).

## Configuración y ejecución
```bash
cp .env.example .env          # edita valores; .env NO se versiona
createdb gestor_tareas        # o crea la BD/usuario con los datos de tu .env
npm install
npm run db:setup              # compila, aplica migraciones y carga datos de prueba
npm run start:dev             # http://localhost:3000/api  ·  Swagger: /api/docs
```
Otros: `npm run migration:revert` · `npm run seed` (reinicia los datos de prueba; bloqueado con `NODE_ENV=production`) · `npm test` · `npm run build && npm run start:prod`.

### Variables de entorno (`.env.example`)
| Variable | Uso |
|---|---|
| `PORT`, `CORS_ORIGIN` | puerto y origen(es) del frontend, separados por coma |
| `DB_HOST/PORT/USER/PASSWORD/NAME` | conexión a PostgreSQL |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | firma y vigencia del token (secreto ≥ 16 caracteres) |
| `SEED_PASSWORD` | contraseña ficticia de las cuentas de prueba (solo desarrollo) |

## Cuentas de prueba (ficticias; contraseña = `SEED_PASSWORD`)
`admin@example.test` (ADMIN) · `lider1@example.test`, `lider2@example.test` (LEADER) · `miembro1..4@example.test` (MEMBER) · `miembro5@example.test` (inactivo).

## Estructura
```
src/
  auth/ users/ projects/ tasks/   módulo = controller + service + DTOs
  entities/                       entidades TypeORM
  common/                         guards (JWT, roles), reglas, validadores, filtro de errores BD
  database/                       migrations/, seed.ts, seed-data/
```

## Seguridad y reglas
- JWT global (`@Public()` solo en login) + `@Roles()`; permisos por recurso en servicios (líder solo en sus proyectos, integrante solo en sus tareas). El usuario se revalida en BD en cada petición.
- Validación con `class-validator` (`whitelist` + `forbidNonWhitelisted`); contraseñas con bcrypt; mismo mensaje ante credenciales erróneas.
- Reglas: responsable ∈ integrantes (también por FK compuesta), fecha límite ≥ creación, transiciones válidas con bloqueo de fila e historial en la misma transacción, proyecto cerrado sin tareas nuevas, no se elimina proyecto con tareas, no se quita al líder ni a integrantes con tareas abiertas.
- Códigos: 400 validación · 401 autenticación · 403 permisos · 404 inexistente · 409 conflicto.

## Verificación
```bash
npm test                      # pruebas unitarias
```
