import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { ApiError } from './api-error';
import { MockDb } from './mock-db.service';
import { Project, Role, User } from './models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private db = inject(MockDb);
  private router = inject(Router);

  readonly user = signal<User | null>(this.restore());
  readonly role = computed(() => this.user()?.role ?? null);
  readonly isAdmin = computed(() => this.role() === 'ADMIN');
  readonly canCreate = computed(() => this.role() === 'ADMIN' || this.role() === 'LEADER');

  /** Cuentas de prueba (sin contraseña, solo en modo simulado). */
  options(): Observable<User[]> {
    return this.db.run(() => this.db.users.filter((u) => u.active));
  }

  login(userId: number): Observable<User> {
    return this.db
      .run(() => {
        const u = this.db.users.find((x) => x.id === userId && x.active);
        if (!u) throw new ApiError(401, 'Usuario no válido o inactivo.');
        return u;
      })
      .pipe(tap((u) => {
        this.user.set(u);
        sessionStorage.setItem('session', JSON.stringify(u));
      }));
  }

  logout(): void {
    this.user.set(null);
    sessionStorage.removeItem('session');
    this.router.navigateByUrl('/login');
  }

  canManage(p: Pick<Project, 'leaderId'>): boolean {
    const u = this.user();
    return !!u && (u.role === 'ADMIN' || (u.role === 'LEADER' && p.leaderId === u.id));
  }

  private restore(): User | null {
    try {
      const s = sessionStorage.getItem('session');
      return s ? (JSON.parse(s) as User) : null;
    } catch {
      return null;
    }
  }
}

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.user() ? true : router.createUrlTree(['/login']);
};

export const roleGuard = (...roles: Role[]): CanActivateFn => () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const r = auth.role();
  return r && roles.includes(r) ? true : router.createUrlTree(['/dashboard']);
};
