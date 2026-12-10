import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, delay, forkJoin, map, shareReplay } from 'rxjs';
import { ApiError } from './api-error';
import { Project, ProjectMember, Task, TaskHistory, User } from './models';

/**
 * Base de datos simulada en memoria, cargada desde public/mocks/*.json.
 * Sin persistencia: se reinicia al recargar. Se reemplaza por la API en la Entrega 2.
 */
@Injectable({ providedIn: 'root' })
export class MockDb {
  private http = inject(HttpClient);
  /** Permite demostrar el estado de error de la UI. */
  readonly simulateError = signal(false);

  users: User[] = [];
  projects: Project[] = [];
  members: ProjectMember[] = [];
  tasks: Task[] = [];
  history: TaskHistory[] = [];

  private ready$: Observable<void> = forkJoin({
    users: this.http.get<User[]>('mocks/users.json'),
    projects: this.http.get<Project[]>('mocks/projects.json'),
    members: this.http.get<ProjectMember[]>('mocks/members.json'),
    tasks: this.http.get<Task[]>('mocks/tasks.json'),
    history: this.http.get<TaskHistory[]>('mocks/history.json'),
  }).pipe(
    map((d) => { Object.assign(this, d); }),
    shareReplay(1),
  );

  nextId(list: { id: number }[]): number {
    return Math.max(0, ...list.map((x) => x.id)) + 1;
  }

  /** Ejecuta `fn` simulando latencia de red y posibles fallos. Devuelve copias (sin compartir referencias). */
  run<T>(fn: () => T, ms = 350): Observable<T> {
    return this.ready$.pipe(
      delay(ms),
      map(() => {
        if (this.simulateError()) throw new ApiError(0, 'No se pudo conectar con el servidor (error simulado).');
        return structuredClone(fn());
      }),
    );
  }
}
