import { Component, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { ConfirmService } from '../core/confirm.service';
import { Load } from '../core/load';
import { EMPTY_TASK_FILTERS, TaskFilters, TaskStatus, User } from '../core/models';
import { ProjectService, ProjectSummary } from '../core/project.service';
import { TaskService, TaskView } from '../core/task.service';
import { ToastService } from '../core/toast.service';
import { UserService } from '../core/user.service';
import { TaskFiltersComponent } from '../shared/task-filters';
import { TaskList } from '../shared/task-list';
import { StateView } from '../shared/ui';

@Component({
  selector: 'app-tasks-list',
  imports: [RouterLink, StateView, TaskList, TaskFiltersComponent],
  template: `
    <div class="page-head">
      <h1>{{ auth.role() === 'MEMBER' ? 'Mis tareas' : 'Tareas' }}</h1>
      @if (auth.canCreate()) {<a class="btn btn-primary" routerLink="/tasks/new">Nueva tarea</a>}
    </div>
    <app-task-filters [projects]="lookups.data()?.projects ?? []" [assignees]="lookups.data()?.users ?? []"
      [showAssignee]="auth.role() !== 'MEMBER'" (changed)="filters.set($event)" />
    <app-state-view [loading]="tasks.loading()" [error]="tasks.error()" [empty]="tasks.data()?.length === 0"
      emptyText="No se encontraron tareas con esos criterios." (retry)="load()">
      <app-task-list [tasks]="tasks.data() ?? []" (statusChange)="changeStatus($event.task, $event.status)" (remove)="remove($event)" />
    </app-state-view>
  `,
})
export class TasksListPage {
  auth = inject(AuthService);
  private svc = inject(TaskService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);

  tasks = new Load<TaskView[]>();
  lookups = new Load<{ projects: ProjectSummary[]; users: User[] }>();
  filters = signal<TaskFilters>({ ...EMPTY_TASK_FILTERS });

  constructor() {
    this.lookups.run(forkJoin({ projects: inject(ProjectService).list(), users: inject(UserService).list() }));
    effect(() => {
      const f = this.filters();
      untracked(() => this.tasks.run(this.svc.list(f)));
    });
  }

  load(): void {
    this.tasks.run(this.svc.list(this.filters()));
  }

  changeStatus(t: TaskView, status: TaskStatus): void {
    this.svc.changeStatus(t.id, status).subscribe({
      next: () => { this.toast.show('Estado actualizado.'); this.load(); },
      error: (e) => this.toast.show(errorMessage(e), 'error'),
    });
  }

  async remove(t: TaskView): Promise<void> {
    if (!(await this.confirm.ask({ title: 'Eliminar tarea', message: `¿Eliminar "${t.title}"?`, confirmLabel: 'Eliminar', danger: true }))) return;
    this.svc.remove(t.id).subscribe({
      next: () => { this.toast.show('Tarea eliminada.'); this.load(); },
      error: (e) => this.toast.show(errorMessage(e), 'error'),
    });
  }
}
