import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { Load } from '../core/load';
import { User } from '../core/models';
import { Badge, StateView } from '../shared/ui';

@Component({
  selector: 'app-login',
  imports: [StateView, Badge],
  template: `
    <main class="login">
      <div class="card login-card">
        <h1>Gestor de Tareas</h1>
        <p class="muted">Demo con datos ficticios. Elige una cuenta de prueba (sin contraseña en esta entrega).</p>
        <app-state-view [loading]="users.loading()" [error]="users.error()" (retry)="load()">
          <ul class="user-list">
            @for (u of users.data(); track u.id) {
              <li>
                <button type="button" class="user-item" [disabled]="busy()" (click)="enter(u)">
                  <span><strong>{{ u.name }}</strong><br /><small class="muted">{{ u.email }}</small></span>
                  <app-badge [value]="u.role" />
                </button>
              </li>
            }
          </ul>
        </app-state-view>
        @if (error()) {<p class="err" role="alert">{{ error() }}</p>}
      </div>
    </main>
  `,
})
export class LoginPage {
  private auth = inject(AuthService);
  private router = inject(Router);
  users = new Load<User[]>();
  busy = signal(false);
  error = signal<string | null>(null);

  constructor() {
    this.load();
  }

  load(): void {
    this.users.run(this.auth.options());
  }

  enter(u: User): void {
    this.busy.set(true);
    this.error.set(null);
    this.auth.login(u.id).subscribe({
      next: () => this.router.navigateByUrl('/dashboard'),
      error: (e) => { this.error.set(errorMessage(e)); this.busy.set(false); },
    });
  }
}
