import { Component, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { Load } from '../core/load';
import { ProjectFilters } from '../core/models';
import { ProjectService, ProjectSummary } from '../core/project.service';
import { PROJECT_STATUSES } from '../core/rules';
import { Badge, LabelPipe, StateView } from '../shared/ui';

@Component({
  selector: 'app-projects-list',
  imports: [RouterLink, ReactiveFormsModule, StateView, Badge, LabelPipe],
  template: `
    <div class="page-head">
      <h1>Proyectos</h1>
      @if (auth.canCreate()) {<a class="btn btn-primary" routerLink="/projects/new">Nuevo proyecto</a>}
    </div>
    <form class="card filters" [formGroup]="form" role="search" (submit)="$event.preventDefault()">
      <div class="field grow">
        <label class="lbl" for="p-q">Buscar</label>
        <input id="p-q" type="search" formControlName="q" placeholder="Nombre o descripción" />
      </div>
      <div class="field">
        <label class="lbl" for="p-status">Estado</label>
        <select id="p-status" formControlName="status">
          <option value="">Todos</option>
          @for (s of statuses; track s) {<option [value]="s">{{ s | label }}</option>}
        </select>
      </div>
      <button type="button" class="btn" (click)="form.reset({ q: '', status: '' })">Limpiar</button>
    </form>

    <app-state-view [loading]="list.loading()" [error]="list.error()" [empty]="list.data()?.length === 0"
      emptyText="No se encontraron proyectos con esos criterios." (retry)="load()">
      <div class="grid grid-auto">
        @for (p of list.data(); track p.id) {
          <a class="card project-card" [routerLink]="['/projects', p.id]">
            <div class="between"><h2>{{ p.name }}</h2><app-badge [value]="p.status" /></div>
            <p class="muted clamp">{{ p.description }}</p>
            <div class="progress"><div [style.width.%]="p.progress"></div></div>
            <small class="muted">{{ p.progress }}% completado · {{ p.doneTasks }}/{{ p.totalTasks }} tareas</small>
            <small>Líder: {{ p.leaderName }} · {{ p.memberCount }} integrantes</small>
            @if (p.overdueTasks) {<small class="tag-overdue">{{ p.overdueTasks }} vencida(s)</small>}
          </a>
        }
      </div>
    </app-state-view>
  `,
})
export class ProjectsListPage {
  auth = inject(AuthService);
  private svc = inject(ProjectService);
  readonly statuses = PROJECT_STATUSES;
  form = new FormBuilder().nonNullable.group({ q: '', status: '' });
  filters = signal<ProjectFilters>({ q: '', status: '' });
  list = new Load<ProjectSummary[]>();

  constructor() {
    this.form.valueChanges.pipe(debounceTime(250), takeUntilDestroyed()).subscribe(() => this.filters.set(this.form.getRawValue()));
    effect(() => {
      const f = this.filters();
      untracked(() => this.list.run(this.svc.list(f)));
    });
  }

  load(): void {
    this.list.run(this.svc.list(this.filters()));
  }
}
