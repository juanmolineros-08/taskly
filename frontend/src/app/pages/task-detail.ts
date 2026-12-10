import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { errorMessage } from '../core/api-error';
import { ConfirmService } from '../core/confirm.service';
import { Load } from '../core/load';
import { TaskStatus } from '../core/models';
import { TRANSITIONS } from '../core/rules';
import { TaskDetail, TaskService } from '../core/task.service';
import { ToastService } from '../core/toast.service';
import { Badge, LabelPipe, StateView } from '../shared/ui';

@Component({
  selector: 'app-task-detail',
  imports: [RouterLink, DatePipe, StateView, Badge, LabelPipe],
  template: `
    <app-state-view [loading]="detail.loading() && !detail.data()" [error]="detail.error()" (retry)="load()">
      @if (detail.data(); as d) {
        <div class="page-head">
          <div>
            <a [routerLink]="['/projects', d.task.projectId]" class="back">← {{ d.task.projectName }}</a>
            <h1>{{ d.task.title }}</h1>
          </div>
          @if (d.task.canEdit) {
            <div class="actions">
              <a class="btn" [routerLink]="['/tasks', d.task.id, 'edit']">Editar</a>
              <button type="button" class="btn btn-danger" [disabled]="busy()" (click)="remove(d)">Eliminar</button>
            </div>
          }
        </div>
        <section class="card">
          <p>{{ d.task.description || 'Sin descripción.' }}</p>
          <dl class="meta">
            <div><dt>Estado</dt><dd><app-badge [value]="d.task.status" /></dd></div>
            <div><dt>Prioridad</dt><dd><app-badge [value]="d.task.priority" /></dd></div>
            <div><dt>Responsable</dt><dd>{{ d.task.assigneeName ?? 'Sin asignar' }}</dd></div>
            <div><dt>Vence</dt><dd>{{ d.task.dueDate | date: 'dd/MM/yyyy' }} @if (d.task.overdue) {<span class="tag-overdue">Vencida</span>}</dd></div>
          </dl>
          @if (d.task.canChangeStatus) {
            <div class="actions">
              <span class="muted">Mover a:</span>
              @for (s of next(d.task.status); track s) {
                <button type="button" class="btn btn-sm" [disabled]="busy()" (click)="change(d, s)">{{ s | label }}</button>
              }
            </div>
          }
        </section>
        <section class="card section">
          <h2>Historial de estados</h2>
          <ol class="timeline">
            @for (h of d.history; track h.id) {
              <li>
                <span>{{ h.fromStatus ? (h.fromStatus | label) + ' → ' : 'Creada en ' }}<strong>{{ h.toStatus | label }}</strong></span>
                <small class="muted">{{ h.userName }} · {{ h.changedAt | date: 'dd/MM/yyyy HH:mm' }}</small>
              </li>
            }
          </ol>
        </section>
      }
    </app-state-view>
  `,
})
export class TaskDetailPage {
  id = input.required<string>();
  private svc = inject(TaskService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);
  private router = inject(Router);
  detail = new Load<TaskDetail>();
  busy = signal(false);

  constructor() {
    effect(() => {
      this.id();
      untracked(() => this.load());
    });
  }

  load(): void {
    this.detail.run(this.svc.get(Number(this.id())));
  }

  next(s: TaskStatus): TaskStatus[] {
    return TRANSITIONS[s];
  }

  change(d: TaskDetail, status: TaskStatus): void {
    this.busy.set(true);
    this.svc.changeStatus(d.task.id, status).subscribe({
      next: () => { this.busy.set(false); this.toast.show('Estado actualizado.'); this.load(); },
      error: (e) => { this.busy.set(false); this.toast.show(errorMessage(e), 'error'); },
    });
  }

  async remove(d: TaskDetail): Promise<void> {
    if (!(await this.confirm.ask({ title: 'Eliminar tarea', message: `¿Eliminar "${d.task.title}"?`, confirmLabel: 'Eliminar', danger: true }))) return;
    this.busy.set(true);
    this.svc.remove(d.task.id).subscribe({
      next: () => { this.toast.show('Tarea eliminada.'); this.router.navigate(['/projects', d.task.projectId]); },
      error: (e) => { this.busy.set(false); this.toast.show(errorMessage(e), 'error'); },
    });
  }
}
