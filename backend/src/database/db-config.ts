import { DataSourceOptions } from 'typeorm';
import { Project, ProjectMember } from '../entities/project.entity.js';
import { Task, TaskHistory } from '../entities/task.entity.js';
import { PasswordReset } from '../entities/password-reset.entity.js';
import { User } from '../entities/user.entity.js';
import { InitSchema1700000000000 } from './migrations/1700000000000-init-schema.js';
import { PasswordResets1700000000001 } from './migrations/1700000000001-password-resets.js';

export const dbOptions = (env: Record<string, string | undefined>): DataSourceOptions => ({
  type: 'postgres',
  host: env.DB_HOST,
  port: Number(env.DB_PORT ?? 5432),
  username: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  entities: [User, PasswordReset, Project, ProjectMember, Task, TaskHistory],
  migrations: [InitSchema1700000000000, PasswordResets1700000000001],
  synchronize: false, // el esquema solo cambia con migraciones
});
