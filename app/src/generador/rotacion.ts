import { DIST_POR_ID, DISTRIBUCIONES } from '../data/plantillas';
import type { Config, Distribucion, TipoDia } from '../data/tipos';

export function distribucionActiva(config: Config): Distribucion {
  return DIST_POR_ID.get(config.distribucion) ?? DISTRIBUCIONES[0];
}

/** El día que toca según la secuencia (no depende del día de la semana). */
export function diaQueToca(config: Config): TipoDia {
  const d = distribucionActiva(config);
  return d.secuencia[config.posicion % d.secuencia.length];
}

/**
 * Abdomen: si el día lo tiene asignado, o regla de rescate.
 * Rescate a partir de 5 días sin abdomen (no 7): si se esperara a 7, con visitas espaciadas
 * podían pasar 10–11 días sin abdomen (detectado en la simulación de 12 semanas).
 */
export const DIAS_RESCATE_ABDOMEN = 5;

export function tocaAbdomen(config: Config, tipoDia: TipoDia, diasDesdeAbdomen: number | null): boolean {
  const d = distribucionActiva(config);
  if (d.diasAbdomen.includes(tipoDia)) return true;
  return diasDesdeAbdomen !== null && diasDesdeAbdomen >= DIAS_RESCATE_ABDOMEN;
}

/** Recomienda otra distribución según los días promedio por semana, evitando las recientes. */
export function recomendarDistribucion(diasPorSemana: number, recientes: string[]): Distribucion {
  const preferidas: Record<number, string[]> = {
    3: ['fb', 'ulf', 'tp', 'ppl', 'arnold'],
    4: ['tp', 'ulf', 'tp-ppl', 'fb'],
    5: ['tp-ppl', 'bro', 'tp', 'ppl', 'arnold'],
    6: ['ppl', 'arnold', 'tp-ppl'],
  };
  const dias = Math.min(6, Math.max(3, Math.round(diasPorSemana)));
  const lista = preferidas[dias];
  const id = lista.find((x) => !recientes.includes(x)) ?? lista[0];
  return DIST_POR_ID.get(id)!;
}
