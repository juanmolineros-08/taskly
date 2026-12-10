import { Component, HostListener, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { Badge, ConfirmDialog, ToastHost } from '../shared/ui';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Badge, ConfirmDialog, ToastHost],
  template: `
    <div class="shell" [class.nav-open]="menu()">
      <header class="topbar">
        <button type="button" class="icon-btn" (click)="menu.set(!menu())" aria-label="Abrir menú" [attr.aria-expanded]="menu()">☰</button>
        <strong>Taskly</strong>
      </header>
      <aside class="sidebar">
        <a class="brand" routerLink="/dashboard">Taskly</a>
        <nav aria-label="Principal" (click)="menu.set(false)">
          <a routerLink="/dashboard" routerLinkActive="active"><span class="ico" aria-hidden="true">▦</span>Panel</a>
          <a routerLink="/projects" routerLinkActive="active"><span class="ico" aria-hidden="true">❖</span>Proyectos</a>
          <a routerLink="/tasks" routerLinkActive="active"><span class="ico" aria-hidden="true">✔</span>{{ auth.role() === 'MEMBER' ? 'Mis tareas' : 'Tareas' }}</a>
          @if (auth.isAdmin()) {<a routerLink="/users" routerLinkActive="active"><span class="ico" aria-hidden="true">☺</span>Usuarios</a>}
        </nav>
        <div class="sidebar-foot">
          @if (auth.user(); as u) {
            <div class="who">
              <span class="avatar" aria-hidden="true">{{ initials(u.name) }}</span>
              <strong>{{ u.name }}</strong>
              <app-badge [value]="u.role" />
            </div>
          }
          <button type="button" class="btn btn-sm" (click)="auth.logout()">Cerrar sesión</button>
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
  menu = signal(false);

  initials(name: string): string {
    return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('');
  }

  constructor() {
    // En pantallas pequeñas el menú se cierra al cambiar de página.
    inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => this.menu.set(false));
  }

  @HostListener('document:keydown.escape') closeMenu(): void {
    this.menu.set(false);
  }
}
