import { Component, HostListener, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { MockDb } from '../core/mock-db.service';
import { Badge, ConfirmDialog, ToastHost } from '../shared/ui';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Badge, ConfirmDialog, ToastHost],
  template: `
    <div class="shell" [class.nav-open]="menu()">
      <header class="topbar">
        <button type="button" class="icon-btn" (click)="menu.set(!menu())" aria-label="Abrir menú" [attr.aria-expanded]="menu()">☰</button>
        <strong>Gestor de Tareas</strong>
      </header>
      <aside class="sidebar">
        <a class="brand" routerLink="/dashboard">Gestor de Tareas</a>
        <nav aria-label="Principal" (click)="menu.set(false)">
          <a routerLink="/dashboard" routerLinkActive="active">Panel</a>
          <a routerLink="/projects" routerLinkActive="active">Proyectos</a>
          <a routerLink="/tasks" routerLinkActive="active">{{ auth.role() === 'MEMBER' ? 'Mis tareas' : 'Tareas' }}</a>
        </nav>
        <div class="sidebar-foot">
          @if (auth.user(); as u) {
            <strong>{{ u.name }}</strong>
            <app-badge [value]="u.role" />
          }
          <label class="check"><input type="checkbox" [checked]="db.simulateError()" (change)="db.simulateError.set(!db.simulateError())" /> Simular error de red</label>
          <button type="button" class="btn btn-sm" (click)="auth.logout()">Cambiar de usuario</button>
        </div>
      </aside>
      <main class="content" id="main"><router-outlet /></main>
      <app-confirm-dialog />
      <app-toast-host />
      @if (menu()) {<div class="backdrop" (click)="menu.set(false)" aria-hidden="true"></div>}
    </div>
  `,
})
export class Shell {
  auth = inject(AuthService);
  db = inject(MockDb);
  menu = signal(false);

  constructor() {
    // En pantallas pequeñas el menú se cierra al cambiar de página.
    inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => this.menu.set(false));
  }

  @HostListener('document:keydown.escape') closeMenu(): void {
    this.menu.set(false);
  }
}
