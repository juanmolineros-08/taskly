import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { addDays, today } from '../core/dates';
import { Load } from '../core/load';
import { ProjectService, ProjectSummary } from '../core/project.service';
import { TASK_STATUSES } from '../core/rules';
import { TaskService, TaskView } from '../core/task.service';
import { TaskList } from '../shared/task-list';
import { Badge, LabelPipe, StatCard, StateView } from '../shared/ui';

interface Dash { projects: ProjectSummary[]; tasks: TaskView[] }

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, StateView, StatCard, TaskList, Badge, LabelPipe],
  template: `
    <div class="page-head"><h1>Panel</h1><span class="muted">Hola, {{ auth.user()?.name }}</span></div>
    <app-state-view [loading]="data.loading()" [error]="data.error()" [empty]="isEmpty()" emptyText="Aún no tienes proyectos ni tareas asignadas." (retry)="load()">
      @if (data.data(); as d) {
        <div class="grid grid-stats">
          <app-stat-card label="Proyectos" [value]="d.projects.length" />
          <app-stat-card label="Tareas pendientes" [value]="open().length" />
          <app-stat-card label="Tareas vencidas" [value]="overdue().length" [tone]="overdue().length ? 'danger' : 'ok'" />
          <app-stat-card label="Completadas" [value]="d.tasks.length - open().length" tone="ok" />
        </div>

        <div class="grid grid-2 section">
          <section class="card">
            <h2>Tareas por estado</h2>
            @for (s of byStatus(); track s.status) {
              <div class="bar-row">
                <span>{{ s.status | label }}</span>
                <div class="progress"><div [style.width.%]="s.pct"></div></div>
                <strong>{{ s.count }}</strong>
              </div>
            }
          </section>
          <section class="card">
            <h2>Proyectos</h2>
            @for (p of d.projects.slice(0, 5); track p.id) {
              <a class="project-line" [routerLink]="['/projects', p.id]">
                <span>{{ p.name }} <app-badge [value]="p.status" /></span>
                <span class="progress"><span [style.width.%]="p.progress"></span></span>
                <small class="muted">{{ p.progress }}% · {{ p.doneTasks }}/{{ p.totalTasks }} tareas</small>
              </a>
            } @empty {<p class="muted">Sin proyectos.</p>}
          </section>
        </div>

        <section class="section">
          <h2>Vencidas ({{ overdue().length }})</h2>
          @if (overdue().length) {<app-task-list [tasks]="overdue().slice(0, 5)" [actions]="false" />} @else {<p class="muted">No hay tareas vencidas. 🎉</p>}
        </section>
        <section class="section">
          <h2>Próximas a vencer (7 días)</h2>
          @if (upcoming().length) {<app-task-list [tasks]="upcoming().slice(0, 5)" [actions]="false" />} @else {<p class="muted">Nada vence en los próximos 7 días.</p>}
        </section>
      }
    </app-state-view>
  `,
})
export class DashboardPage {
  auth = inject(AuthService);
  private projects = inject(ProjectService);
  private tasks = inject(TaskService);
  data = new Load<Dash>();

  isEmpty = computed(() => { const d = this.data.data(); return !!d && !d.projects.length && !d.tasks.length; });
  open = computed(() => (this.data.data()?.tasks ?? []).filter((t) => t.status !== 'DONE'));
  overdue = computed(() => this.open().filter((t) => t.overdue));
  upcoming = computed(() => this.open().filter((t) => !t.overdue && t.dueDate <= addDays(today(), 7)));
  byStatus = computed(() => {
    const tasks = this.data.data()?.tasks ?? [];
    return TASK_STATUSES.map((status) => {
      const count = tasks.filter((t) => t.status === status).length;
      return { status, count, pct: tasks.length ? Math.round((count / tasks.length) * 100) : 0 };
    });
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.data.run(forkJoin({ projects: this.projects.list(), tasks: this.tasks.list() }));
  }
}
