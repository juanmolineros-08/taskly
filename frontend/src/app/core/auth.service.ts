import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Observable, catchError, tap, throwError } from 'rxjs';
import { API_URL } from './config';
import { Project, Role, User } from './models';

interface Session { accessToken: string; user: User }
const KEY = 'session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private session = signal<Session | null>(this.restore());

  readonly user = computed(() => this.session()?.user ?? null);
  readonly token = computed(() => this.session()?.accessToken ?? null);
  readonly role = computed(() => this.user()?.role ?? null);
  readonly isAdmin = computed(() => this.role() === 'ADMIN');
  readonly canCreate = computed(() => this.role() === 'ADMIN' || this.role() === 'LEADER');

  login(email: string, password: string): Observable<Session> {
    return this.http.post<Session>(`${API_URL}/auth/login`, { email, password }).pipe(tap((s) => this.start(s)));
  }

  /** Registro público: crea una cuenta de Integrante e inicia sesión. */
  register(name: string, email: string, password: string): Observable<Session> {
    return this.http.post<Session>(`${API_URL}/auth/register`, { name, email, password }).pipe(tap((s) => this.start(s)));
  }

  /** Pide un código de verificación al correo (la respuesta es la misma exista o no la cuenta). */
  forgotPassword(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${API_URL}/auth/forgot-password`, { email });
  }

  resetPassword(email: string, code: string, newPassword: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${API_URL}/auth/reset-password`, { email, code, newPassword });
  }

  private start(s: Session): void {
    this.session.set(s);
    sessionStorage.setItem(KEY, JSON.stringify(s)); // sessionStorage: se borra al cerrar la pestaña
  }

  logout(): void {
    this.session.set(null);
    sessionStorage.removeItem(KEY);
    this.router.navigateByUrl('/login');
  }

  canManage(p: Pick<Project, 'leaderId'>): boolean {
    const u = this.user();
    return !!u && (u.role === 'ADMIN' || (u.role === 'LEADER' && p.leaderId === u.id));
  }

  private restore(): Session | null {
    try {
      const s = sessionStorage.getItem(KEY);
      return s ? (JSON.parse(s) as Session) : null;
    } catch {
      return null;
    }
  }
}

/** Adjunta el JWT a las llamadas a la API y cierra sesión si el token expiró (401). */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();
  const isApi = req.url.startsWith(API_URL);
  const authed = isApi && token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(authed).pipe(
    catchError((e: unknown) => {
      if (e instanceof HttpErrorResponse && e.status === 401 && isApi && !req.url.endsWith('/auth/login') && token) auth.logout();
      return throwError(() => e);
    }),
  );
};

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
