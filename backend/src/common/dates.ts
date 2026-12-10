const pad = (n: number) => String(n).padStart(2, '0');

export function toLocalDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Fecha de hoy (YYYY-MM-DD) en la zona horaria del servidor; única fuente para reglas de vencimiento. */
export const today = (): string => toLocalDate(new Date());

/** YYYY-MM-DD → DD/MM/YYYY (para mensajes). */
export const toDisplay = (iso: string): string => iso.split('-').reverse().join('/');
