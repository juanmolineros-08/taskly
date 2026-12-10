import { HttpErrorResponse } from '@angular/common/http';

/** Mensaje legible para el usuario a partir de un error HTTP de la API (formato NestJS). */
export function errorMessage(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0 || (e.status >= 502 && e.status <= 504)) return 'No se pudo conectar con el servidor. Verifica que la API esté en ejecución.';
    const m = e.error?.message;
    if (Array.isArray(m)) return m.join(' ');
    if (typeof m === 'string') return m;
    return `Error del servidor (${e.status}).`;
  }
  return 'Ocurrió un error inesperado.';
}
