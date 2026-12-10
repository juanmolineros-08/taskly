import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

/**
 * Limitador de intentos en memoria (ventana deslizante por clave). Suficiente para una sola instancia de la API;
 * con varias instancias habría que guardar los contadores en un almacén compartido.
 */
@Injectable()
export class RateLimiter {
  private hits = new Map<string, number[]>();

  private recent(key: string, windowMs: number, now: number): number[] {
    const list = (this.hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (list.length) this.hits.set(key, list);
    else this.hits.delete(key);
    return list;
  }

  /** Cuántos segundos faltan para poder volver a intentar (0 si aún no se alcanzó el máximo). */
  retryAfter(key: string, max: number, windowMs: number, now = Date.now()): number {
    const list = this.recent(key, windowMs, now);
    return list.length >= max ? Math.ceil((list[0] + windowMs - now) / 1000) : 0;
  }

  record(key: string, windowMs: number, now = Date.now()): void {
    this.hits.set(key, [...this.recent(key, windowMs, now), now]);
  }

  clear(key: string): void {
    this.hits.delete(key);
  }

  /** Falla con 429 si la clave ya alcanzó el máximo; si no, cuenta este intento. */
  consume(key: string, max: number, windowMs: number, now = Date.now()): void {
    this.assertAllowed(key, max, windowMs, now);
    this.record(key, windowMs, now);
  }

  /** Falla con 429 si la clave ya alcanzó el máximo (sin contar un intento nuevo). */
  assertAllowed(key: string, max: number, windowMs: number, now = Date.now()): void {
    const wait = this.retryAfter(key, max, windowMs, now);
    if (wait > 0)
      throw new HttpException(`Demasiados intentos. Vuelve a intentarlo en ${Math.ceil(wait / 60)} minuto(s).`, HttpStatus.TOO_MANY_REQUESTS);
  }
}
