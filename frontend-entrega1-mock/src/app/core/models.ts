// Contratos alineados con el modelo de datos (users, projects, project_members, tasks, task_status, task_history).
export type Role = 'ADMIN' | 'LEADER' | 'MEMBER';
export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH';
export type ProjectStatus = 'ACTIVE' | 'PAUSED' | 'CLOSED';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  active: boolean;
}

export interface Project {
  id: number;
  name: string;
  description: string;
  status: ProjectStatus;
  leaderId: number;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  createdAt: string;
}

export interface ProjectMember {
  projectId: number;
  userId: number;
}

export interface Task {
  id: number;
  projectId: number;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  assigneeId: number | null;
  dueDate: string; // YYYY-MM-DD
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export interface TaskHistory {
  id: number;
  taskId: number;
  fromStatus: TaskStatus | null;
  toStatus: TaskStatus;
  changedBy: number;
  changedAt: string;
}

// DTOs de entrada (los mismos campos que validará el backend)
export interface ProjectInput {
  name: string;
  description: string;
  status: ProjectStatus;
  leaderId: number;
  startDate: string;
  endDate: string;
}

export interface TaskInput {
  projectId: number;
  title: string;
  description: string;
  priority: Priority;
  assigneeId: number | null;
  dueDate: string;
}

// Filtros de UI (strings vacíos = sin filtro)
export interface TaskFilters {
  q: string;
  status: string;
  priority: string;
  assigneeId: string; // '' | '0' (sin asignar) | id
  projectId: string;
  from: string;
  to: string;
  overdueOnly: boolean;
}

export const EMPTY_TASK_FILTERS: TaskFilters = {
  q: '', status: '', priority: '', assigneeId: '', projectId: '', from: '', to: '', overdueOnly: false,
};

export interface ProjectFilters {
  q: string;
  status: string;
}
