import { HttpException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { RateLimiter } from './rate-limiter.js';

const MIN = 60_000;

describe('RateLimiter', () => {
  it('bloquea al llegar al máximo y libera al pasar la ventana', () => {
    const r = new RateLimiter();
    for (let i = 0; i < 3; i++) r.consume('k', 3, 15 * MIN, i);
    expect(() => r.consume('k', 3, 15 * MIN, 1000)).toThrow(HttpException);
    expect(() => r.consume('k', 3, 15 * MIN, 15 * MIN + 10)).not.toThrow(); // el primer intento ya salió de la ventana
  });

  it('las claves son independientes y clear() reinicia el contador', () => {
    const r = new RateLimiter();
    for (let i = 0; i < 2; i++) r.record('a', MIN, i);
    expect(r.retryAfter('a', 2, MIN, 10)).toBeGreaterThan(0);
    expect(r.retryAfter('b', 2, MIN, 10)).toBe(0);
    r.clear('a');
    expect(r.retryAfter('a', 2, MIN, 10)).toBe(0);
  });
});
