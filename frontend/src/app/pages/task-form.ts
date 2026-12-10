import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { of, switchMap } from 'rxjs';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { toDisplay, today } from '../core/dates';
import { Load } from '../core/load';
import { Priority, TaskInput, User } from '../core/models';
import { ProjectService, ProjectSummary } from '../core/project.service';
import { PRIORITIES } from '../core/rules';
import { TaskService } from '../core/task.service';
import { ToastService } from '../core/toast.service';
import { Field, LabelPipe, StateView } from '../shared/ui';

@Component({
  selector: 'app-task-form',
  imports: [ReactiveFormsModule, RouterLink, StateView, Field, LabelPipe],
  template: `
    <div class="page-head"><h1>{{ id() ? 'Editar tarea' : 'Nueva tarea' }}</h1></div>
    <app-state-view [loading]="projects.loading()" [error]="projects.error()" [empty]="options().length === 0"
      emptyText="No tienes proyectos activos donde crear tareas." (retry)="init()">
      <form class="card form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <app-field label="Proyecto" for="projectId" [control]="form.controls.projectId" [required]="true">
          <select id="projectId" formControlName="projectId">
            <option [ngValue]="null">Selecciona…</option>
            @for (p of options(); track p.id) {<option [ngValue]="p.id">{{ p.name }}</option>}
          </select>
        </app-field>
        <app-field label="Título" for="title" [control]="form.controls.title" [required]="true">
          <input id="title" formControlName="title" maxlength="100" autocomplete="off" />
        </app-field>
        <app-field label="Descripción" for="description" [control]="form.controls.description" hint="Opcional, máximo 500 caracteres.">
          <textarea id="description" formControlName="description" rows="3"></textarea>
        </app-field>
        <div class="grid grid-2">
          <app-field label="Prioridad" for="priority" [control]="form.controls.priority">
            <select id="priority" formControlName="priority">
              @for (p of priorities; track p) {<option [value]="p">{{ p | label }}</option>}
            </select>
          </app-field>
          <app-field label="Fecha límite" for="dueDate" [control]="form.controls.dueDate" [required]="true" [hint]="dueHint()">
            <input id="dueDate" type="date" formControlName="dueDate" [attr.min]="minAllowed()" [attr.max]="range()?.end ?? null" />
          </app-field>
        </div>
        <app-field label="Responsable" for="assigneeId" [control]="form.controls.assigneeId" hint="Solo integrantes del proyecto.">
          <select id="assigneeId" formControlName="assigneeId">
            <option [ngValue]="null">Sin asignar</option>
            @for (u of members(); track u.id) {<option [ngValue]="u.id">{{ u.name }}</option>}
          </select>
        </app-field>
        @if (serverError()) {<p class="alert-error" role="alert">{{ serverError() }}</p>}
        <div class="actions">
          <a class="btn" [routerLink]="id() ? ['/tasks', id()] : '/tasks'">Cancelar</a>
          <button type="submit" class="btn btn-primary" [disabled]="busy()">{{ busy() ? 'Guardando…' : 'Guardar' }}</button>
        </div>
      </form>
    </app-state-view>
  `,
})
export class TaskFormPage {
  id = input<string>();
  project = input<string>(); // ?project=<id> al crear desde un proyecto
  private projectSvc = inject(ProjectService);
  private svc = inject(TaskService);
  private router = inject(Router);
  private toast = inject(ToastService);
  private auth = inject(AuthService);
  readonly priorities = PRIORITIES;

  minDate = signal(today()); // al crear: hoy; al editar: fecha de creación
  range = signal<{ start: string; end: string } | null>(null); // fechas del proyecto elegido
  minAllowed = computed(() => { const r = this.range(); return r && r.start > this.minDate() ? r.start : this.minDate(); });
  dueHint = computed(() => { const r = this.range(); return r ? `Entre ${toDisplay(this.minAllowed())} y ${toDisplay(r.end)}.` : `No anterior a ${toDisplay(this.minDate())}.`; });
  private fb = inject(FormBuilder).nonNullable;
  /** Fecha límite: no anterior al mínimo y dentro de las fechas del proyecto. */
  private dueDateValidator = (c: AbstractControl): ValidationErrors | null => {
    const v: string = c.value;
    if (!v) return null;
    if (v < this.minDate()) return { minDate: { min: toDisplay(this.minDate()) } };
    const r = this.range();
    return r && (v < r.start || v > r.end) ? { projectRange: { start: toDisplay(r.start), end: toDisplay(r.end) } } : null;
  };

  form = this.fb.group({
    projectId: this.fb.control<number | null>(null, [Validators.required]),
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    description: ['', [Validators.maxLength(500)]],
    priority: ['MEDIUM'],
    dueDate: ['', [Validators.required, this.dueDateValidator]],
    assigneeId: this.fb.control<number | null>(null),
  });

  projects = new Load<ProjectSummary[]>();
  /** Al crear: solo proyectos que el usuario administra y que no están cerrados. Al editar, el proyecto no cambia. */
  options = computed(() => {
    const all = this.projects.data() ?? [];
    return this.id() ? all : all.filter((p) => p.status !== 'CLOSED' && this.auth.canManage(p));
  });
  members = signal<User[]>([]);
  busy = signal(false);
  serverError = signal<string | null>(null);

  constructor() {
    // Al cambiar el proyecto, solo se pueden asignar sus integrantes.
    this.form.controls.projectId.valueChanges
      .pipe(switchMap((pid) => (pid ? this.projectSvc.get(pid) : of(null))), takeUntilDestroyed())
      .subscribe((d) => {
        this.members.set(d?.members.filter((m) => m.active) ?? []);
        this.range.set(d ? { start: d.project.startDate, end: d.project.endDate } : null);
        this.form.controls.dueDate.updateValueAndValidity();
        const a = this.form.controls.assigneeId.value;
        if (a !== null && !this.members().some((m) => m.id === a)) this.form.controls.assigneeId.setValue(null);
      });
    effect(() => {
      this.id();
      this.project();
      untracked(() => this.init());
    });
  }

  init(): void {
    const id = this.id();
    this.minDate.set(today());
    this.projects.run(this.projectSvc.list());
    if (id) {
      this.form.controls.projectId.disable();
      this.svc.get(Number(id)).subscribe({
        next: ({ task: t }) => {
          this.minDate.set(t.createdAt.slice(0, 10));
          this.form.controls.projectId.setValue(t.projectId);
          this.form.patchValue({ title: t.title, description: t.description, priority: t.priority, dueDate: t.dueDate, assigneeId: t.assigneeId });
        },
        error: (e) => this.projects.error.set(errorMessage(e)),
      });
    } else if (this.project()) {
      this.form.controls.projectId.setValue(Number(this.project()));
    }
  }

  submit(): void {
    this.serverError.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const input: TaskInput = {
      projectId: v.projectId!, title: v.title, description: v.description,
      priority: v.priority as Priority, assigneeId: v.assigneeId, dueDate: v.dueDate,
    };
    const id = this.id();
    this.busy.set(true);
    (id ? this.svc.update(Number(id), input) : this.svc.create(input)).subscribe({
      next: (t) => { this.toast.show(id ? 'Tarea actualizada.' : 'Tarea creada.'); this.router.navigate(['/tasks', t.id]); },
      error: (e) => { this.serverError.set(errorMessage(e)); this.busy.set(false); },
    });
  }
}
