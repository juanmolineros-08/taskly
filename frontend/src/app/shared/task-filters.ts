import { Component, input, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors } from '@angular/forms';
import { debounceTime } from 'rxjs';
import { EMPTY_TASK_FILTERS, TaskFilters, User } from '../core/models';
import { PRIORITIES, TASK_STATUSES } from '../core/rules';
import { LabelPipe } from './ui';

const range = (g: AbstractControl): ValidationErrors | null => {
  const { from, to } = g.value;
  return from && to && from > to ? { range: true } : null;
};

@Component({
  selector: 'app-task-filters',
  imports: [ReactiveFormsModule, LabelPipe],
  template: `
    <form class="card filters" [formGroup]="form" role="search" (submit)="$event.preventDefault()">
      <div class="field grow">
        <label class="lbl" for="f-q">Buscar</label>
        <input id="f-q" type="search" formControlName="q" placeholder="Título o descripción" />
      </div>
      <div class="field">
        <label class="lbl" for="f-status">Estado</label>
        <select id="f-status" formControlName="status">
          <option value="">Todos</option>
          @for (s of statuses; track s) {<option [value]="s">{{ s | label }}</option>}
        </select>
      </div>
      <div class="field">
        <label class="lbl" for="f-priority">Prioridad</label>
        <select id="f-priority" formControlName="priority">
          <option value="">Todas</option>
          @for (p of priorities; track p) {<option [value]="p">{{ p | label }}</option>}
        </select>
      </div>
      @if (showAssignee()) {
        <div class="field">
          <label class="lbl" for="f-assignee">Responsable</label>
          <select id="f-assignee" formControlName="assigneeId">
            <option value="">Todos</option>
            <option value="0">Sin asignar</option>
            @for (u of assignees(); track u.id) {<option [value]="u.id">{{ u.name }}</option>}
          </select>
        </div>
      }
      @if (showProject()) {
        <div class="field">
          <label class="lbl" for="f-project">Proyecto</label>
          <select id="f-project" formControlName="projectId">
            <option value="">Todos</option>
            @for (p of projects(); track p.id) {<option [value]="p.id">{{ p.name }}</option>}
          </select>
        </div>
      }
      <div class="field">
        <label class="lbl" for="f-from">Vence desde</label>
        <input id="f-from" type="date" formControlName="from" />
      </div>
      <div class="field">
        <label class="lbl" for="f-to">Vence hasta</label>
        <input id="f-to" type="date" formControlName="to" />
      </div>
      <label class="check"><input type="checkbox" formControlName="overdueOnly" /> Solo vencidas</label>
      <button type="button" class="btn" (click)="clear()">Limpiar</button>
      @if (form.errors?.['range']) {<small class="err full" role="alert">«Desde» no puede ser posterior a «Hasta».</small>}
    </form>
  `,
})
export class TaskFiltersComponent {
  projects = input<{ id: number; name: string }[]>([]);
  assignees = input<User[]>([]);
  showProject = input(true);
  showAssignee = input(true);
  changed = output<TaskFilters>();

  readonly statuses = TASK_STATUSES;
  readonly priorities = PRIORITIES;
  private fb = new FormBuilder().nonNullable;
  form = this.fb.group({ ...EMPTY_TASK_FILTERS }, { validators: range });

  constructor() {
    this.form.valueChanges.pipe(debounceTime(250), takeUntilDestroyed()).subscribe(() => {
      if (this.form.valid) this.changed.emit(this.form.getRawValue());
    });
  }

  clear(): void {
    this.form.reset({ ...EMPTY_TASK_FILTERS });
  }
}
