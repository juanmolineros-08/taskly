import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiError } from './api-error';
import { AuthService } from './auth.service';
import { isOverdue, toDisplay, today } from './dates';
import { MockDb } from './mock-db.service';
import { Project, Task, TaskFilters, TaskHistory, TaskInput, TaskStatus, User } from './models';
import { LABELS, TRANSITIONS } from './rules';

export interface TaskView extends Task {
  projectName: string;
  assigneeName: string | null;
  overdue: boolean;
  canEdit: boolean;
  canChangeStatus: boolean;
}

export interface TaskDetail {
  task: TaskView;
  history: (TaskHistory & { userName: string })[];
}

@Injectable({ providedIn: 'root' })
export class TaskService {
  private db = inject(MockDb);
  private auth = inject(AuthService);

  list(f: Partial<TaskFilters> = {}): Observable<TaskView[]> {
    return this.db.run(() => {
      const q = (f.q ?? '').trim().toLowerCase();
      return this.scope()
        .filter((t) => !f.projectId || t.projectId === Number(f.projectId))
        .filter((t) => !f.status || t.status === f.status)
        .filter((t) => !f.priority || t.priority === f.priority)
        .filter((t) => !f.assigneeId || (f.assigneeId === '0' ? t.assigneeId === null : t.assigneeId === Number(f.assigneeId)))
        .filter((t) => !f.from || t.dueDate >= f.from)
        .filter((t) => !f.to || t.dueDate <= f.to)
        .filter((t) => !f.overdueOnly || isOverdue(t))
        .filter((t) => !q || t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.id - b.id)
        .map((t) => this.view(t));
    });
  }

  get(id: number): Observable<TaskDetail> {
    return this.db.run(() => {
      const t = this.find(id);
      const history = this.db.history
        .filter((h) => h.taskId === id)
        .sort((a, b) => a.changedAt.localeCompare(b.changedAt) || a.id - b.id)
        .map((h) => ({ ...h, userName: this.db.users.find((u) => u.id === h.changedBy)?.name ?? '—' }));
      return { task: this.view(t), history };
    });
  }

  create(i: TaskInput): Observable<TaskView> {
    return this.db.run(() => {
      const p = this.project(i.projectId);
      if (!this.canManage(p)) throw new ApiError(403, 'No tienes permiso para crear tareas en este proyecto.');
      if (p.status === 'CLOSED') throw new ApiError(409, 'El proyecto está cerrado: no admite nuevas tareas.');
      this.validate(i, p, today());
      const now = new Date().toISOString();
      const t: Task = {
        id: this.db.nextId(this.db.tasks), projectId: p.id, title: i.title.trim(), description: i.description.trim(),
        status: 'PENDING', priority: i.priority, assigneeId: i.assigneeId, dueDate: i.dueDate, createdAt: now, updatedAt: now,
      };
      this.db.tasks.push(t);
      this.log(t.id, null, 'PENDING');
      return this.view(t);
    });
  }

  update(id: number, i: TaskInput): Observable<TaskView> {
    return this.db.run(() => {
      const t = this.find(id);
      const p = this.project(t.projectId);
      if (!this.canManage(p)) throw new ApiError(403, 'No tienes permiso para editar esta tarea.');
      this.validate({ ...i, projectId: t.projectId }, p, t.createdAt.slice(0, 10));
      Object.assign(t, { title: i.title.trim(), description: i.description.trim(), priority: i.priority, assigneeId: i.assigneeId, dueDate: i.dueDate, updatedAt: new Date().toISOString() });
      return this.view(t);
    });
  }

  changeStatus(id: number, to: TaskStatus): Observable<TaskView> {
    return this.db.run(() => {
      const t = this.find(id);
      if (!this.canChange(t)) throw new ApiError(403, 'No tienes permiso para cambiar el estado de esta tarea.');
      if (!TRANSITIONS[t.status].includes(to))
        throw new ApiError(409, `Transición no permitida: de "${LABELS[t.status]}" a "${LABELS[to]}".`);
      const from = t.status;
      t.status = to;
      t.updatedAt = new Date().toISOString();
      this.log(t.id, from, to);
      return this.view(t);
    });
  }

  remove(id: number): Observable<void> {
    return this.db.run(() => {
      const t = this.find(id);
      if (!this.canManage(this.project(t.projectId))) throw new ApiError(403, 'No tienes permiso para eliminar esta tarea.');
      this.db.tasks = this.db.tasks.filter((x) => x.id !== id);
      this.db.history = this.db.history.filter((h) => h.taskId !== id);
    });
  }

  // ---- reglas / utilidades internas ----
  private validate(i: TaskInput, p: Project, minDate: string): void {
    if (!i.title?.trim() || i.title.trim().length < 3) throw new ApiError(400, 'El título debe tener al menos 3 caracteres.');
    if (!i.dueDate || i.dueDate < minDate) throw new ApiError(400, `La fecha límite no puede ser anterior a ${minDate}.`);
    if (i.dueDate < p.startDate || i.dueDate > p.endDate)
      throw new ApiError(400, `La fecha límite debe estar entre el ${toDisplay(p.startDate)} y el ${toDisplay(p.endDate)} (fechas del proyecto).`);
    if (i.assigneeId !== null && !this.db.members.some((m) => m.projectId === p.id && m.userId === i.assigneeId))
      throw new ApiError(409, 'El responsable debe ser integrante del proyecto.');
  }

  private log(taskId: number, from: TaskStatus | null, to: TaskStatus): void {
    this.db.history.push({ id: this.db.nextId(this.db.history), taskId, fromStatus: from, toStatus: to, changedBy: this.auth.user()!.id, changedAt: new Date().toISOString() });
  }

  private project(id: number): Project {
    const p = this.db.projects.find((x) => x.id === id);
    if (!p) throw new ApiError(404, 'El proyecto no existe.');
    return p;
  }

  private canManage(p: Project): boolean {
    return this.auth.canManage(p);
  }

  private canChange(t: Task): boolean {
    return this.canManage(this.project(t.projectId)) || t.assigneeId === this.auth.user()!.id;
  }

  /** Admin: todo. Líder: tareas de sus proyectos + asignadas a él. Integrante: solo las suyas. */
  private scope(): Task[] {
    const u = this.auth.user()!;
    if (u.role === 'ADMIN') return this.db.tasks;
    return this.db.tasks.filter((t) => t.assigneeId === u.id || (u.role === 'LEADER' && this.project(t.projectId).leaderId === u.id));
  }

  private find(id: number): Task {
    const t = this.db.tasks.find((x) => x.id === id);
    if (!t) throw new ApiError(404, 'La tarea no existe.');
    if (!this.scope().includes(t)) throw new ApiError(403, 'No tienes acceso a esta tarea.');
    return t;
  }

  private view(t: Task): TaskView {
    const assignee: User | undefined = this.db.users.find((u) => u.id === t.assigneeId);
    return {
      ...t,
      projectName: this.project(t.projectId).name,
      assigneeName: assignee?.name ?? null,
      overdue: isOverdue(t),
      canEdit: this.canManage(this.project(t.projectId)),
      canChangeStatus: this.canChange(t),
    };
  }
}
