import { DatePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TaskStatus } from '../core/models';
import { TRANSITIONS } from '../core/rules';
import { TaskView } from '../core/task.service';
import { Badge, LabelPipe } from './ui';

@Component({
  selector: 'app-task-list',
  imports: [RouterLink, DatePipe, Badge, LabelPipe],
  template: `
    <div class="table-wrap">
      <table class="table">
        <thead>
          <tr>
            <th>Tarea</th>
            @if (showProject()) {<th>Proyecto</th>}
            <th>Responsable</th><th>Prioridad</th><th>Estado</th><th>Vence</th>
            @if (actions()) {<th>Acciones</th>}
          </tr>
        </thead>
        <tbody>
          @for (t of tasks(); track t.id) {
            <tr>
              <td data-label="Tarea">
                <a [routerLink]="['/tasks', t.id]">{{ t.title }}</a>
                @if (t.overdue) {<span class="tag-overdue">Vencida</span>}
              </td>
              @if (showProject()) {<td data-label="Proyecto"><a [routerLink]="['/projects', t.projectId]">{{ t.projectName }}</a></td>}
              <td data-label="Responsable">{{ t.assigneeName ?? 'Sin asignar' }}</td>
              <td data-label="Prioridad"><app-badge [value]="t.priority" /></td>
              <td data-label="Estado"><app-badge [value]="t.status" /></td>
              <td data-label="Vence">{{ t.dueDate | date: 'dd/MM/yyyy' }}</td>
              @if (actions()) {
                <td data-label="Acciones" class="row-actions">
                  @if (t.canChangeStatus && next(t).length) {
                    <select class="select-sm" aria-label="Cambiar estado" (change)="change(t, $event)">
                      <option value="">Cambiar a…</option>
                      @for (s of next(t); track s) {<option [value]="s">{{ s | label }}</option>}
                    </select>
                  }
                  @if (t.canEdit) {
                    <a class="btn btn-sm" [routerLink]="['/tasks', t.id, 'edit']">Editar</a>
                    <button type="button" class="btn btn-sm btn-danger" (click)="remove.emit(t)">Eliminar</button>
                  }
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class TaskList {
  tasks = input.required<TaskView[]>();
  showProject = input(true);
  actions = input(true);
  statusChange = output<{ task: TaskView; status: TaskStatus }>();
  remove = output<TaskView>();

  next(t: TaskView): TaskStatus[] {
    return TRANSITIONS[t.status];
  }

  change(task: TaskView, ev: Event): void {
    const sel = ev.target as HTMLSelectElement;
    if (sel.value) this.statusChange.emit({ task, status: sel.value as TaskStatus });
    sel.value = '';
  }
}
