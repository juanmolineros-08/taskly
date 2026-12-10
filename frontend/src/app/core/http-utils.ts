import { HttpParams } from '@angular/common/http';

/** Convierte filtros a query string omitiendo vacíos y `false`. */
export function clean(filters: object): HttpParams {
  let p = new HttpParams();
  for (const [k, v] of Object.entries(filters)) if (v !== '' && v !== null && v !== undefined && v !== false) p = p.set(k, String(v));
  return p;
}
