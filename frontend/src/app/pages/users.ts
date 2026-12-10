import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { errorMessage } from '../core/api-error';
import { Load } from '../core/load';
import { User } from '../core/models';
import { ROLES } from '../core/rules';
import { ToastService } from '../core/toast.service';
import { UserService } from '../core/user.service';
import { Badge, Field, LabelPipe, StateView } from '../shared/ui';

@Component({
  selector: 'app-users',
  imports: [ReactiveFormsModule, StateView, Badge, Field, LabelPipe],
  template: `
    <div class="page-head">
      <h1>Usuarios</h1>
      <button type="button" class="btn btn-primary" (click)="open.set(!open())">{{ open() ? 'Cerrar' : 'Nuevo usuario' }}</button>
    </div>

    @if (open()) {
      <form class="card form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="grid grid-2">
          <app-field label="Nombre" for="u-name" [control]="form.controls.name" [required]="true">
            <input id="u-name" formControlName="name" maxlength="100" autocomplete="off" />
          </app-field>
          <app-field label="Correo" for="u-email" [control]="form.controls.email" [required]="true" [extraError]="form.controls.email.errors?.['email'] ? 'Correo no válido.' : null">
            <input id="u-email" type="email" formControlName="email" autocomplete="off" />
          </app-field>
          <app-field label="Contraseña inicial" for="u-password" [control]="form.controls.password" [required]="true" hint="Entre 8 y 72 caracteres.">
            <input id="u-password" type="password" formControlName="password" autocomplete="new-password" />
          </app-field>
          <app-field label="Rol" for="u-role" [control]="form.controls.role" [required]="true">
            <select id="u-role" formControlName="role">
              @for (r of roles; track r) {<option [value]="r">{{ r | label }}</option>}
            </select>
          </app-field>
        </div>
        @if (serverError()) {<p class="alert-error" role="alert">{{ serverError() }}</p>}
        <div class="actions">
          <button type="submit" class="btn btn-primary" [disabled]="busy()">{{ busy() ? 'Creando…' : 'Crear usuario' }}</button>
        </div>
      </form>
    }

    <app-state-view [loading]="list.loading()" [error]="list.error()" [empty]="list.data()?.length === 0" (retry)="load()">
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th></tr></thead>
          <tbody>
            @for (u of list.data(); track u.id) {
              <tr>
                <td data-label="Nombre">{{ u.name }}</td>
                <td data-label="Correo">{{ u.email }}</td>
                <td data-label="Rol"><app-badge [value]="u.role" /></td>
                <td data-label="Estado">{{ u.active ? 'Activo' : 'Inactivo' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </app-state-view>
  `,
})
export class UsersPage {
  private svc = inject(UserService);
  private toast = inject(ToastService);
  readonly roles = ROLES;
  list = new Load<User[]>();
  open = signal(false);
  busy = signal(false);
  serverError = signal<string | null>(null);
  form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    role: ['MEMBER' as User['role'], [Validators.required]],
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.list.run(this.svc.list());
  }

  submit(): void {
    this.serverError.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.busy.set(true);
    this.svc.create(this.form.getRawValue()).subscribe({
      next: (u) => {
        this.toast.show(`Usuario ${u.name} creado.`);
        this.form.reset({ name: '', email: '', password: '', role: 'MEMBER' });
        this.busy.set(false);
        this.open.set(false);
        this.load();
      },
      error: (e) => { this.serverError.set(errorMessage(e)); this.busy.set(false); },
    });
  }
}
