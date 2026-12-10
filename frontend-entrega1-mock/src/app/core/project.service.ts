import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiError } from './api-error';
import { AuthService } from './auth.service';
import { isOverdue } from './dates';
import { MockDb } from './mock-db.service';
import { Project, ProjectFilters, ProjectInput, User } from './models';

export interface ProjectSummary extends Project {
  leaderName: string;
  totalTasks: number;
  doneTasks: number;
  overdueTasks: number;
  memberCount: number;
  progress: number; // 0-100
}

export interface ProjectDetail {
  project: ProjectSummary;
  members: User[];
}

@Injectable({ providedIn: 'root' })
export class ProjectService {
  private db = inject(MockDb);
  private auth = inject(AuthService);

  list(f: Partial<ProjectFilters> = {}): Observable<ProjectSummary[]> {
    return this.db.run(() => {
      const q = (f.q ?? '').trim().toLowerCase();
      return this.visible()
        .filter((p) => !f.status || p.status === f.status)
        .filter((p) => !q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q))
        .map((p) => this.summary(p));
    });
  }

  get(id: number): Observable<ProjectDetail> {
    return this.db.run(() => {
      const p = this.find(id);
      return { project: this.summary(p), members: this.membersOf(id) };
    });
  }

  create(i: ProjectInput): Observable<Project> {
    return this.db.run(() => {
      const u = this.auth.user()!;
      if (u.role === 'MEMBER') throw new ApiError(403, 'No tienes permiso para crear proyectos.');
      const leaderId = u.role === 'LEADER' ? u.id : i.leaderId;
      this.validate(i, leaderId);
      const p: Project = {
        id: this.db.nextId(this.db.projects), name: i.name.trim(), description: i.description.trim(),
        status: 'ACTIVE', leaderId, startDate: i.startDate, endDate: i.endDate, createdAt: new Date().toISOString(),
      };
      this.db.projects.push(p);
      this.db.members.push({ projectId: p.id, userId: leaderId });
      return p;
    });
  }

  update(id: number, i: ProjectInput): Observable<Project> {
    return this.db.run(() => {
      const p = this.find(id);
      if (!this.auth.canManage(p)) throw new ApiError(403, 'No tienes permiso para editar este proyecto.');
      const leaderId = this.auth.isAdmin() ? i.leaderId : p.leaderId; // solo el admin cambia el líder
      this.validate(i, leaderId);
      const outside = this.db.tasks.filter((t) => t.projectId === id && (t.dueDate < i.startDate || t.dueDate > i.endDate)).length;
      if (outside) throw new ApiError(400, `Hay ${outside} tarea(s) con fecha límite fuera de las nuevas fechas del proyecto.`);
      Object.assign(p, { name: i.name.trim(), description: i.description.trim(), status: i.status, leaderId, startDate: i.startDate, endDate: i.endDate });
      if (!this.isMember(id, leaderId)) this.db.members.push({ projectId: id, userId: leaderId });
      return p;
    });
  }

  remove(id: number): Observable<void> {
    return this.db.run(() => {
      const p = this.find(id);
      if (!this.auth.canManage(p)) throw new ApiError(403, 'No tienes permiso para eliminar este proyecto.');
      if (this.db.tasks.some((t) => t.projectId === id))
        throw new ApiError(409, 'No se puede eliminar un proyecto que tiene tareas. Elimina las tareas primero.');
      this.db.members = this.db.members.filter((m) => m.projectId !== id);
      this.db.projects = this.db.projects.filter((x) => x.id !== id);
    });
  }

  addMember(projectId: number, userId: number): Observable<void> {
    return this.db.run(() => {
      const p = this.find(projectId);
      if (!this.auth.canManage(p)) throw new ApiError(403, 'No tienes permiso para gestionar integrantes.');
      const u = this.db.users.find((x) => x.id === userId);
      if (!u || !u.active) throw new ApiError(404, 'El usuario no existe o está inactivo.');
      if (this.isMember(projectId, userId)) throw new ApiError(409, 'El usuario ya es integrante del proyecto.');
      this.db.members.push({ projectId, userId });
    });
  }

  removeMember(projectId: number, userId: number): Observable<void> {
    return this.db.run(() => {
      const p = this.find(projectId);
      if (!this.auth.canManage(p)) throw new ApiError(403, 'No tienes permiso para gestionar integrantes.');
      if (p.leaderId === userId) throw new ApiError(409, 'No se puede quitar al líder del proyecto.');
      const open = this.db.tasks.filter((t) => t.projectId === projectId && t.assigneeId === userId && t.status !== 'DONE').length;
      if (open) throw new ApiError(409, `El integrante tiene ${open} tarea(s) abiertas en este proyecto. Reasígnalas primero.`);
      this.db.members = this.db.members.filter((m) => !(m.projectId === projectId && m.userId === userId));
    });
  }

  // ---- reglas / utilidades internas ----
  private validate(i: ProjectInput, leaderId: number): void {
    if (!i.name?.trim() || i.name.trim().length < 3) throw new ApiError(400, 'El nombre debe tener al menos 3 caracteres.');
    if (i.endDate < i.startDate) throw new ApiError(400, 'La fecha de fin no puede ser anterior a la de inicio.');
    const l = this.db.users.find((u) => u.id === leaderId);
    if (!l || !l.active || l.role === 'MEMBER') throw new ApiError(400, 'El líder debe ser un usuario activo con rol Líder o Administrador.');
  }

  private isMember(projectId: number, userId: number): boolean {
    return this.db.members.some((m) => m.projectId === projectId && m.userId === userId);
  }

  private membersOf(projectId: number): User[] {
    return this.db.members
      .filter((m) => m.projectId === projectId)
      .map((m) => this.db.users.find((u) => u.id === m.userId)!)
      .filter(Boolean);
  }

  private visible(): Project[] {
    const u = this.auth.user()!;
    if (u.role === 'ADMIN') return this.db.projects;
    return this.db.projects.filter((p) => p.leaderId === u.id || this.isMember(p.id, u.id));
  }

  private find(id: number): Project {
    const p = this.db.projects.find((x) => x.id === id);
    if (!p) throw new ApiError(404, 'El proyecto no existe.');
    if (!this.visible().includes(p)) throw new ApiError(403, 'No tienes acceso a este proyecto.');
    return p;
  }

  private summary(p: Project): ProjectSummary {
    const tasks = this.db.tasks.filter((t) => t.projectId === p.id);
    const done = tasks.filter((t) => t.status === 'DONE').length;
    return {
      ...p,
      leaderName: this.db.users.find((u) => u.id === p.leaderId)?.name ?? '—',
      totalTasks: tasks.length,
      doneTasks: done,
      overdueTasks: tasks.filter(isOverdue).length,
      memberCount: this.db.members.filter((m) => m.projectId === p.id).length,
      progress: tasks.length ? Math.round((done / tasks.length) * 100) : 0,
    };
  }
}
