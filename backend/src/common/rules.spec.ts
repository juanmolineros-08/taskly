import { describe, expect, it } from 'vitest';
import { TASK_STATUSES, TRANSITIONS } from './rules.js';

describe('transiciones de tarea', () => {
  it('permite el flujo normal', () => {
    expect(TRANSITIONS.PENDING).toContain('IN_PROGRESS');
    expect(TRANSITIONS.IN_REVIEW).toContain('DONE');
  });
  it('no permite saltar de PENDING a DONE', () => {
    expect(TRANSITIONS.PENDING).not.toContain('DONE');
  });
  it('todo estado tiene al menos una salida', () => {
    for (const s of TASK_STATUSES) expect(TRANSITIONS[s].length).toBeGreaterThan(0);
  });
});
