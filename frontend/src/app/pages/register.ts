import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { Field } from '../shared/ui';

const sameAs = (g: AbstractControl): ValidationErrors | null => (g.value.password === g.value.confirm ? null : { mismatch: true });

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, Field],
  template: `
    <main class="login">
      <form class="card login-card form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <h1>Crear cuenta</h1>
        <app-field label="Nombre" for="name" [control]="form.controls.name" [required]="true">
          <input id="name" formControlName="name" maxlength="100" autocomplete="name" />
        </app-field>
        <app-field label="Correo" for="email" [control]="form.controls.email" [required]="true" [extraError]="form.controls.email.errors?.['email'] ? 'Correo no válido.' : null">
          <input id="email" type="email" formControlName="email" autocomplete="username" />
        </app-field>
        <app-field label="Contraseña" for="password" [control]="form.controls.password" [required]="true" hint="Entre 8 y 72 caracteres.">
          <input id="password" type="password" formControlName="password" autocomplete="new-password" />
        </app-field>
        <app-field label="Confirmar contraseña" for="confirm" [control]="form.controls.confirm" [required]="true" [extraError]="form.errors?.['mismatch'] ? 'Las contraseñas no coinciden.' : null">
          <input id="confirm" type="password" formControlName="confirm" autocomplete="new-password" />
        </app-field>
        <p class="muted"><small>Tu cuenta se crea con el rol de Integrante. Un administrador puede cambiarlo.</small></p>
        @if (error()) {<p class="alert-error" role="alert">{{ error() }}</p>}
        <button type="submit" class="btn btn-primary" [disabled]="busy()">{{ busy() ? 'Creando…' : 'Crear cuenta' }}</button>
        <p class="muted"><a routerLink="/login">Ya tengo cuenta</a></p>
      </form>
    </main>
  `,
})
export class RegisterPage {
  private auth = inject(AuthService);
  private router = inject(Router);
  form = inject(FormBuilder).nonNullable.group(
    {
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
      confirm: ['', [Validators.required]],
    },
    { validators: sameAs },
  );
  busy = signal(false);
  error = signal<string | null>(null);

  submit(): void {
    this.error.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.busy.set(true);
    const { name, email, password } = this.form.getRawValue();
    this.auth.register(name, email, password).subscribe({
      next: () => this.router.navigateByUrl('/dashboard'),
      error: (e) => { this.error.set(errorMessage(e)); this.busy.set(false); },
    });
  }
}
