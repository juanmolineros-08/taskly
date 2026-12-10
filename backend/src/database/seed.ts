import 'dotenv/config';
import bcrypt from 'bcrypt';
import { readFileSync } from 'fs';
import { join } from 'path';
import { DataSource } from 'typeorm';
import { dbOptions } from './db-config.js';

const load = <T>(f: string): T[] => JSON.parse(readFileSync(join(import.meta.dirname, 'seed-data', f), 'utf8'));

async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('El seed no se ejecuta en producción.');
  const password = process.env.SEED_PASSWORD;
  if (!password || password.length < 8) throw new Error('Define SEED_PASSWORD (mín. 8 caracteres) en .env.');
  const ds = await new DataSource(dbOptions(process.env)).initialize();
  const hash = await bcrypt.hash(password, 10);
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const users = load<any>('users.json'), projects = load<any>('projects.json'), members = load<any>('members.json');
  const tasks = load<any>('tasks.json'), history = load<any>('history.json');

  await ds.transaction(async (m) => {
    await m.query('TRUNCATE task_history, tasks, project_members, projects, users RESTART IDENTITY CASCADE');
    for (const u of users) await m.query('INSERT INTO users (id,name,email,password_hash,role,active) VALUES ($1,$2,$3,$4,$5,$6)', [u.id, u.name, u.email, hash, u.role, u.active]);
    for (const p of projects) await m.query('INSERT INTO projects (id,name,description,status,leader_id,start_date,end_date,created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)', [p.id, p.name, p.description, p.status, p.leaderId, p.startDate, p.endDate, p.createdAt]);
    for (const x of members) await m.query('INSERT INTO project_members (project_id,user_id) VALUES ($1,$2)', [x.projectId, x.userId]);
    for (const t of tasks) await m.query('INSERT INTO tasks (id,project_id,title,description,status,priority,assignee_id,due_date,created_at,updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)', [t.id, t.projectId, t.title, t.description, t.status, t.priority, t.assigneeId, t.dueDate, t.createdAt, t.updatedAt]);
    for (const h of history) await m.query('INSERT INTO task_history (id,task_id,from_status,to_status,changed_by,changed_at) VALUES ($1,$2,$3,$4,$5,$6)', [h.id, h.taskId, h.fromStatus, h.toStatus, h.changedBy, h.changedAt]);
    for (const [t, c] of [['users', 'id'], ['projects', 'id'], ['tasks', 'id'], ['task_history', 'id']])
      await m.query(`SELECT setval(pg_get_serial_sequence('${t}','${c}'), (SELECT MAX(${c}) FROM ${t}))`);
  });
  console.log(`Seed OK: ${users.length} usuarios, ${projects.length} proyectos, ${tasks.length} tareas.`);
  await ds.destroy();
}
main().catch((e) => { console.error(e.message); process.exit(1); });
