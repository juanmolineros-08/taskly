import { HttpErrorResponse } from '@angular/common/http';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof HttpErrorResponse) return 'No se pudo completar la solicitud. Intenta de nuevo.';
  return 'Ocurrió un error inesperado.';
}
