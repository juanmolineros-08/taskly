import { Priority, ProjectStatus, Role, TaskStatus } from './models';

export const TASK_STATUSES: TaskStatus[] = ['PENDING', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];
export const PROJECT_STATUSES: ProjectStatus[] = ['ACTIVE', 'PAUSED', 'CLOSED'];
export const PRIORITIES: Priority[] = ['LOW', 'MEDIUM', 'HIGH'];

export const ROLES: Role[] = ['MEMBER', 'LEADER', 'ADMIN'];
// Transiciones válidas de estado de tarea (misma regla que aplicará el backend)
export const TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  PENDING: ['IN_PROGRESS'],
  IN_PROGRESS: ['PENDING', 'IN_REVIEW'],
  IN_REVIEW: ['IN_PROGRESS', 'DONE'],
  DONE: ['IN_PROGRESS'],
};

export const LABELS: Record<string, string> = {
  ADMIN: 'Administrador', LEADER: 'Líder de proyecto', MEMBER: 'Integrante',
  PENDING: 'Pendiente', IN_PROGRESS: 'En progreso', IN_REVIEW: 'En revisión', DONE: 'Completada',
  LOW: 'Baja', MEDIUM: 'Media', HIGH: 'Alta',
  ACTIVE: 'Activo', PAUSED: 'Pausado', CLOSED: 'Cerrado',
};
