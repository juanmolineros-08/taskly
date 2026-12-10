import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { ConfirmService } from '../core/confirm.service';
import { Load } from '../core/load';
import { EMPTY_TASK_FILTERS, TaskFilters, TaskStatus, User } from '../core/models';
import { ProjectDetail, ProjectService } from '../core/project.service';
import { TaskService, TaskView } from '../core/task.service';
import { ToastService } from '../core/toast.service';
import { UserService } from '../core/user.service';
import { TaskFiltersComponent } from '../shared/task-filters';
import { TaskList } from '../shared/task-list';
import { Badge, StateView } from '../shared/ui';

@Component({
  selector: 'app-project-detail',
  imports: [RouterLink, DatePipe, StateView, Badge, TaskList, TaskFiltersComponent],
  template: `
    <app-state-view [loading]="detail.loading() && !detail.data()" [error]="detail.error()" (retry)="reload()">
      @if (detail.data(); as d) {
        <div class="page-head">
          <div>
            <a routerLink="/projects" class="back">← Proyectos</a>
            <h1>{{ d.project.name }} <app-badge [value]="d.project.status" /></h1>
          </div>
          @if (auth.canManage(d.project)) {
            <div class="actions">
              <a class="btn btn-primary" routerLink="/tasks/new" [queryParams]="{ project: d.project.id }">Nueva tarea</a>
              <a class="btn" [routerLink]="['/projects', d.project.id, 'edit']">Editar</a>
              <button type="button" class="btn btn-danger" [disabled]="busy()" (click)="removeProject(d)">Eliminar</button>
            </div>
          }
        </div>

        <section class="card">
          <p>{{ d.project.description || 'Sin descripción.' }}</p>
          <dl class="meta">
            <div><dt>Líder</dt><dd>{{ d.project.leaderName }}</dd></div>
            <div><dt>Inicio</dt><dd>{{ d.project.startDate | date: 'dd/MM/yyyy' }}</dd></div>
            <div><dt>Fin</dt><dd>{{ d.project.endDate | date: 'dd/MM/yyyy' }}</dd></div>
            <div><dt>Progreso</dt><dd>{{ d.project.progress }}% ({{ d.project.doneTasks }}/{{ d.project.totalTasks }})</dd></div>
          </dl>
          <div class="progress"><div [style.width.%]="d.project.progress"></div></div>
        </section>

        <section class="card section">
          <h2>Integrantes ({{ d.members.length }})</h2>
          <ul class="members">
            @for (m of d.members; track m.id) {
              <li>
                <span>{{ m.name }} <app-badge [value]="m.role" />@if (m.id === d.project.leaderId) { <small class="muted">(líder)</small>}</span>
                @if (auth.canManage(d.project) && m.id !== d.project.leaderId) {
                  <button type="button" class="btn btn-sm btn-danger" [disabled]="busy()" (click)="removeMember(d, m)">Quitar</button>
                }
              </li>
            }
          </ul>
          @if (auth.canManage(d.project) && d.project.status !== 'CLOSED') {
            <div class="inline-form">
              <label class="lbl" for="add-member">Agregar integrante</label>
              <select id="add-member" #sel>
                <option value="">Selecciona un usuario…</option>
                @for (u of candidates(); track u.id) {<option [value]="u.id">{{ u.name }}</option>}
              </select>
              <button type="button" class="btn btn-primary" [disabled]="busy() || !sel.value" (click)="addMember(d, +sel.value); sel.value = ''">Agregar</button>
            </div>
          }
        </section>

        <section class="section">
          <h2>Tareas</h2>
          <app-task-filters [showProject]="false" [assignees]="d.members" [showAssignee]="auth.role() !== 'MEMBER'" (changed)="filters.set($event)" />
          <app-state-view [loading]="tasks.loading()" [error]="tasks.error()" [empty]="tasks.data()?.length === 0"
            emptyText="No hay tareas que coincidan." (retry)="loadTasks()">
            <app-task-list [tasks]="tasks.data() ?? []" [showProject]="false" (statusChange)="changeStatus($event.task, $event.status)" (remove)="removeTask($event)" />
          </app-state-view>
        </section>
      }
    </app-state-view>
  `,
})
export class ProjectDetailPage {
  id = input.required<string>();
  auth = inject(AuthService);
  private projects = inject(ProjectService);
  private taskSvc = inject(TaskService);
  private users = inject(UserService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);
  private router = inject(Router);

  detail = new Load<ProjectDetail>();
  tasks = new Load<TaskView[]>();
  allUsers = signal<User[]>([]);
  filters = signal<TaskFilters>({ ...EMPTY_TASK_FILTERS });
  busy = signal(false);

  candidates = computed(() => {
    const ids = new Set((this.detail.data()?.members ?? []).map((m) => m.id));
    return this.allUsers().filter((u) => u.active && !ids.has(u.id));
  });

  constructor() {
    effect(() => {
      const id = Number(this.id());
      untracked(() => this.detail.run(this.projects.get(id)));
    });
    effect(() => {
      const f = this.filters();
      const id = this.id();
      untracked(() => this.tasks.run(this.taskSvc.list({ ...f, projectId: id })));
    });
    this.users.list().subscribe((u) => this.allUsers.set(u));
  }

  reload(): void {
    this.detail.run(this.projects.get(Number(this.id())));
    this.loadTasks();
  }

  loadTasks(): void {
    this.tasks.run(this.taskSvc.list({ ...this.filters(), projectId: this.id() }));
  }

  /** Ejecuta una mutación con control de "ocupado", toast y recarga. */
  private mutate(obs: import('rxjs').Observable<unknown>, okMsg: string, then?: () => void): void {
    this.busy.set(true);
    obs.subscribe({
      next: () => { this.busy.set(false); this.toast.show(okMsg); then ? then() : this.reload(); },
      error: (e) => { this.busy.set(false); this.toast.show(errorMessage(e), 'error'); },
    });
  }

  addMember(d: ProjectDetail, userId: number): void {
    this.mutate(this.projects.addMember(d.project.id, userId), 'Integrante agregado.');
  }

  async removeMember(d: ProjectDetail, m: User): Promise<void> {
    if (await this.confirm.ask({ title: 'Quitar integrante', message: `¿Quitar a ${m.name} del proyecto?`, confirmLabel: 'Quitar', danger: true }))
      this.mutate(this.projects.removeMember(d.project.id, m.id), 'Integrante quitado.');
  }

  async removeProject(d: ProjectDetail): Promise<void> {
    if (await this.confirm.ask({ title: 'Eliminar proyecto', message: `¿Eliminar "${d.project.name}"? Esta acción no se puede deshacer.`, confirmLabel: 'Eliminar', danger: true }))
      this.mutate(this.projects.remove(d.project.id), 'Proyecto eliminado.', () => this.router.navigateByUrl('/projects'));
  }

  changeStatus(t: TaskView, status: TaskStatus): void {
    this.mutate(this.taskSvc.changeStatus(t.id, status), 'Estado actualizado.');
  }

  async removeTask(t: TaskView): Promise<void> {
    if (await this.confirm.ask({ title: 'Eliminar tarea', message: `¿Eliminar "${t.title}"?`, confirmLabel: 'Eliminar', danger: true }))
      this.mutate(this.taskSvc.remove(t.id), 'Tarea eliminada.');
  }
}
