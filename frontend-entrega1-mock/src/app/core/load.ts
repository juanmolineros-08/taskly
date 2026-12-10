import { DestroyRef, inject, signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { errorMessage } from './api-error';

/** Estado de carga reutilizable (loading / error / data). Cancela la petición anterior. */
export class Load<T> {
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly data = signal<T | null>(null);
  private sub?: Subscription;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.sub?.unsubscribe());
  }

  run(source: Observable<T>): void {
    this.sub?.unsubscribe();
    this.loading.set(true);
    this.error.set(null);
    this.sub = source.subscribe({
      next: (d) => { this.data.set(d); this.loading.set(false); },
      error: (e) => { this.error.set(errorMessage(e)); this.loading.set(false); },
    });
  }
}
