import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { Field } from '../shared/ui';

// Cuentas ficticias del seed del backend (la contraseña es SEED_PASSWORD de backend/.env).
const DEMO_ACCOUNTS = [
  { email: 'admin@example.test', label: 'Administrador' },
  { email: 'lider1@example.test', label: 'Líder 1' },
  { email: 'lider2@example.test', label: 'Líder 2' },
  { email: 'miembro1@example.test', label: 'Integrante 1' },
];

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, Field],
  template: `
    <main class="login">
      <form class="card login-card form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <h1>Taskly</h1>
        <app-field label="Correo" for="email" [control]="form.controls.email" [required]="true" [extraError]="form.controls.email.errors?.['email'] ? 'Correo no válido.' : null">
          <input id="email" type="email" formControlName="email" autocomplete="username" />
        </app-field>
        <app-field label="Contraseña" for="password" [control]="form.controls.password" [required]="true">
          <input id="password" type="password" formControlName="password" autocomplete="current-password" />
        </app-field>
        @if (error()) {<p class="alert-error" role="alert">{{ error() }}</p>}
        <button type="submit" class="btn btn-primary" [disabled]="busy()">{{ busy() ? 'Ingresando…' : 'Ingresar' }}</button>
        <p class="muted"><a routerLink="/forgot-password">¿Olvidaste tu contraseña?</a> · <a routerLink="/register">Crear cuenta</a></p>
        <p class="muted"><small>Cuentas de prueba (datos ficticios):</small></p>
        <div class="actions">
          @for (a of demo; track a.email) {
            <button type="button" class="btn btn-sm" (click)="form.controls.email.setValue(a.email)">{{ a.label }}</button>
          }
        </div>
      </form>
    </main>
  `,
})
export class LoginPage {
  private auth = inject(AuthService);
  private router = inject(Router);
  readonly demo = DEMO_ACCOUNTS;
  form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });
  busy = signal(false);
  error = signal<string | null>(null);

  submit(): void {
    this.error.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.busy.set(true);
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).subscribe({
      next: () => this.router.navigateByUrl('/dashboard'),
      error: (e) => { this.error.set(errorMessage(e)); this.busy.set(false); },
    });
  }
}
