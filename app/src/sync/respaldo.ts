import type { Config } from '../data/tipos';
import type { SesionHecha } from '../estado';
import { mezclarSalud, normalizarSalud, type DatosSalud } from '../salud';

/**
 * Lo que se guarda en el Drive del usuario: un solo JSON en la carpeta privada de la app.
 * No incluye la rutina en curso (es temporal).
 */
export interface Respaldo {
  version: 1;
  /** Ajustes y preferencias; `t` = cuándo se cambiaron por última vez (gana el más reciente). */
  config: { valor: Config; t: number } | null;
  historial: SesionHecha[];
  salud: DatosSalud;
}

export function normalizarRespaldo(x: unknown): Respaldo {
  const o = (x && typeof x === 'object' ? x : {}) as Partial<Respaldo>;
  const c = o.config;
  return {
    version: 1,
    config: c && typeof c === 'object' && c.valor && typeof c.valor === 'object' ? { valor: c.valor, t: Number(c.t) || 0 } : null,
    historial: Array.isArray(o.historial) ? o.historial.filter((s) => s && typeof s.fecha === 'string' && typeof s.tipoDia === 'string') : [],
    salud: normalizarSalud(o.salud),
  };
}

const llaveSesion = (s: SesionHecha) => `${s.fecha}|${s.tipoDia}|${(s.ejercicios ?? []).join(',')}`;

/** Historial: se juntan las sesiones de los dos lados sin duplicar, en orden de fecha. */
export function mezclarHistorial(a: SesionHecha[], b: SesionHecha[]): SesionHecha[] {
  const m = new Map<string, SesionHecha>();
  for (const s of [...a, ...b]) if (!m.has(llaveSesion(s))) m.set(llaveSesion(s), s);
  return [...m.values()].sort((x, y) => x.fecha.localeCompare(y.fecha));
}

export function mezclarRespaldo(local: Respaldo, remoto: Respaldo): Respaldo {
  let config = local.config ?? remoto.config;
  if (local.config && remoto.config) config = remoto.config.t > local.config.t ? remoto.config : local.config;
  return {
    version: 1,
    config,
    historial: mezclarHistorial(local.historial, remoto.historial),
    salud: mezclarSalud(local.salud, remoto.salud),
  };
}

/** JSON estable para comparar si algo cambió (el orden de las listas no importa). */
export function huella(r: Respaldo): string {
  const ord = <T extends { id: string }>(l: T[]) => [...l].sort((a, b) => a.id.localeCompare(b.id));
  return JSON.stringify({
    c: r.config,
    h: r.historial.map(llaveSesion).sort(),
    p: ord(r.salud.personas),
    r: ord(r.salud.registros),
  });
}
