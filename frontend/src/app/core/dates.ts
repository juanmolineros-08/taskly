import { TaskStatus } from './models';

const pad = (n: number) => String(n).padStart(2, '0');

export function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addDays(iso: string, days: number): string {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function isOverdue(t: { dueDate: string; status: TaskStatus }): boolean {
  return t.status !== 'DONE' && t.dueDate < today();
}

/** YYYY-MM-DD → DD/MM/YYYY (para mensajes). */
export const toDisplay = (iso: string): string => iso.split('-').reverse().join('/');
