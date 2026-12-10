import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { today } from '../core/dates';
import { Load } from '../core/load';
import { ProjectInput, User } from '../core/models';
import { ProjectService } from '../core/project.service';
import { PROJECT_STATUSES } from '../core/rules';
import { ToastService } from '../core/toast.service';
import { UserService } from '../core/user.service';
import { Field, LabelPipe, StateView } from '../shared/ui';

const dateRange = (g: AbstractControl): ValidationErrors | null => {
  const { startDate, endDate } = g.value;
  return startDate && endDate && endDate < startDate ? { range: true } : null;
};

@Component({
  selector: 'app-project-form',
  imports: [ReactiveFormsModule, RouterLink, StateView, Field, LabelPipe],
  template: `
    <div class="page-head"><h1>{{ id() ? 'Editar proyecto' : 'Nuevo proyecto' }}</h1></div>
    <app-state-view [loading]="loaded.loading()" [error]="loaded.error()" (retry)="init()">
      <form class="card form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <app-field label="Nombre" for="name" [control]="form.controls.name" [required]="true">
          <input id="name" formControlName="name" maxlength="80" autocomplete="off" />
        </app-field>
        <app-field label="Descripción" for="description" [control]="form.controls.description" hint="Opcional, máximo 500 caracteres.">
          <textarea id="description" formControlName="description" rows="3"></textarea>
        </app-field>
        <div class="grid grid-2">
          <app-field label="Fecha de inicio" for="startDate" [control]="form.controls.startDate" [required]="true">
            <input id="startDate" type="date" formControlName="startDate" />
          </app-field>
          <app-field label="Fecha de fin" for="endDate" [control]="form.controls.endDate" [required]="true"
            [extraError]="form.errors?.['range'] ? 'La fecha de fin no puede ser anterior a la de inicio.' : null">
            <input id="endDate" type="date" formControlName="endDate" />
          </app-field>
        </div>
        @if (auth.isAdmin()) {
          <app-field label="Líder del proyecto" for="leaderId" [control]="form.controls.leaderId" [required]="true">
            <select id="leaderId" formControlName="leaderId">
              <option [ngValue]="null">Selecciona…</option>
              @for (u of leaders(); track u.id) {<option [ngValue]="u.id">{{ u.name }}</option>}
            </select>
          </app-field>
        }
        @if (id()) {
          <app-field label="Estado" for="status" [control]="form.controls.status">
            <select id="status" formControlName="status">
              @for (s of statuses; track s) {<option [value]="s">{{ s | label }}</option>}
            </select>
          </app-field>
        }
        @if (serverError()) {<p class="alert-error" role="alert">{{ serverError() }}</p>}
        <div class="actions">
          <a class="btn" routerLink="/projects">Cancelar</a>
          <button type="submit" class="btn btn-primary" [disabled]="busy()">{{ busy() ? 'Guardando…' : 'Guardar' }}</button>
        </div>
      </form>
    </app-state-view>
  `,
})
export class ProjectFormPage {
  id = input<string>();
  auth = inject(AuthService);
  private svc = inject(ProjectService);
  private usersSvc = inject(UserService);
  private router = inject(Router);
  private toast = inject(ToastService);
  readonly statuses = PROJECT_STATUSES;

  private fb = inject(FormBuilder).nonNullable;
  form = this.fb.group(
    {
      name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(80)]],
      description: ['', [Validators.maxLength(500)]],
      startDate: [today(), [Validators.required]],
      endDate: ['', [Validators.required]],
      leaderId: this.fb.control<number | null>(null),
      status: ['ACTIVE'],
    },
    { validators: dateRange },
  );

  loaded = new Load<User[]>();
  leaders = signal<User[]>([]);
  busy = signal(false);
  serverError = signal<string | null>(null);

  constructor() {
    effect(() => {
      this.id();
      untracked(() => this.init());
    });
  }

  init(): void {
    const id = this.id();
    const users$ = this.usersSvc.list();
    // Carga usuarios (para elegir líder) y, si se edita, el proyecto.
    this.loaded.run(users$);
    users$.subscribe((users) => this.leaders.set(users.filter((u) => u.active && u.role !== 'MEMBER')));
    if (this.auth.isAdmin()) this.form.controls.leaderId.addValidators(Validators.required);
    if (id) {
      this.svc.get(Number(id)).subscribe({
        next: ({ project: p }) => this.form.patchValue({ name: p.name, description: p.description, startDate: p.startDate, endDate: p.endDate, leaderId: p.leaderId, status: p.status }),
        error: (e) => this.loaded.error.set(errorMessage(e)),
      });
    }
  }

  submit(): void {
    this.serverError.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const input: ProjectInput = {
      name: v.name, description: v.description, startDate: v.startDate, endDate: v.endDate,
      leaderId: v.leaderId ?? this.auth.user()!.id, status: v.status as ProjectInput['status'],
    };
    const id = this.id();
    this.busy.set(true);
    (id ? this.svc.update(Number(id), input) : this.svc.create(input)).subscribe({
      next: (p) => { this.toast.show(id ? 'Proyecto actualizado.' : 'Proyecto creado.'); this.router.navigate(['/projects', p.id]); },
      error: (e) => { this.serverError.set(errorMessage(e)); this.busy.set(false); },
    });
  }
}
