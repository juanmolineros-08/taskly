import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';
import { Field } from '../shared/ui';

const sameAs = (g: AbstractControl): ValidationErrors | null => (g.value.newPassword === g.value.confirm ? null : { mismatch: true });

/** Recuperación en dos pasos: 1) pedir el código al correo, 2) escribir el código y la nueva contraseña. */
@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink, Field],
  template: `
    <main class="login">
      @if (step() === 1) {
        <form class="card login-card form" [formGroup]="request" (ngSubmit)="sendCode()" novalidate>
          <h1>Recuperar contraseña</h1>
          <p class="muted">Escribe tu correo y te enviaremos un código de 6 dígitos.</p>
          <app-field label="Correo" for="email" [control]="request.controls.email" [required]="true" [extraError]="request.controls.email.errors?.['email'] ? 'Correo no válido.' : null">
            <input id="email" type="email" formControlName="email" autocomplete="username" />
          </app-field>
          @if (error()) {<p class="alert-error" role="alert">{{ error() }}</p>}
          <button type="submit" class="btn btn-primary" [disabled]="busy()">{{ busy() ? 'Enviando…' : 'Enviar código' }}</button>
          <p class="muted"><a routerLink="/login">Volver a ingresar</a></p>
        </form>
      } @else {
        <form class="card login-card form" [formGroup]="reset" (ngSubmit)="changePassword()" novalidate>
          <h1>Nueva contraseña</h1>
          <p class="muted">Si el correo <strong>{{ request.getRawValue().email }}</strong> está registrado, recibirás un código de 6 dígitos. Vence en 15 minutos.</p>
          <app-field label="Código" for="code" [control]="reset.controls.code" [required]="true"
            [extraError]="reset.controls.code.errors?.['pattern'] ? 'El código tiene 6 dígitos.' : null">
            <input id="code" formControlName="code" inputmode="numeric" maxlength="6" autocomplete="one-time-code" />
          </app-field>
          <app-field label="Nueva contraseña" for="newPassword" [control]="reset.controls.newPassword" [required]="true" hint="Entre 8 y 72 caracteres.">
            <input id="newPassword" type="password" formControlName="newPassword" autocomplete="new-password" />
          </app-field>
          <app-field label="Confirmar contraseña" for="confirm" [control]="reset.controls.confirm" [required]="true" [extraError]="reset.errors?.['mismatch'] ? 'Las contraseñas no coinciden.' : null">
            <input id="confirm" type="password" formControlName="confirm" autocomplete="new-password" />
          </app-field>
          @if (error()) {<p class="alert-error" role="alert">{{ error() }}</p>}
          <button type="submit" class="btn btn-primary" [disabled]="busy()">{{ busy() ? 'Guardando…' : 'Cambiar contraseña' }}</button>
          <div class="actions">
            <button type="button" class="btn btn-sm" (click)="step.set(1)">Usar otro correo</button>
            <button type="button" class="btn btn-sm" [disabled]="busy()" (click)="sendCode()">Reenviar código</button>
          </div>
        </form>
      }
    </main>
  `,
})
export class ForgotPasswordPage {
  private auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder).nonNullable;
  request = this.fb.group({ email: ['', [Validators.required, Validators.email]] });
  reset = this.fb.group(
    {
      code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
      newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
      confirm: ['', [Validators.required]],
    },
    { validators: sameAs },
  );
  step = signal<1 | 2>(1);
  busy = signal(false);
  error = signal<string | null>(null);

  sendCode(): void {
    this.error.set(null);
    this.request.markAllAsTouched();
    if (this.request.invalid) return;
    this.busy.set(true);
    this.auth.forgotPassword(this.request.getRawValue().email).subscribe({
      next: () => { this.busy.set(false); this.step.set(2); },
      error: (e) => { this.error.set(errorMessage(e)); this.busy.set(false); },
    });
  }

  changePassword(): void {
    this.error.set(null);
    this.reset.markAllAsTouched();
    if (this.reset.invalid) return;
    this.busy.set(true);
    const { code, newPassword } = this.reset.getRawValue();
    this.auth.resetPassword(this.request.getRawValue().email, code, newPassword).subscribe({
      next: (r) => { this.toast.show(r.message); this.router.navigateByUrl('/login'); },
      error: (e) => { this.error.set(errorMessage(e)); this.busy.set(false); },
    });
  }
}
