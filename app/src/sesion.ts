import type { Config, Rutina, TipoDia } from './data/tipos';
import type { SesionHecha } from './estado';
import { generarRutina, type Rng } from './generador/generar';
import { diaQueToca, tocaAbdomen } from './generador/rotacion';

/** Para pruebas: `?fecha=AAAA-MM-DD` hace creer a la app que hoy es ese día. */
const FECHA_PRUEBA = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('fecha') : null;

/** Fecha local AAAA-MM-DD (no UTC: en México de noche UTC ya es "mañana"). */
export function fechaLocal(d?: Date): string {
  if (!d && FECHA_PRUEBA && /^\d{4}-\d{2}-\d{2}$/.test(FECHA_PRUEBA)) return FECHA_PRUEBA;
  d ??= new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Días completos entre dos fechas AAAA-MM-DD (calendario local). */
export function diasEntre(desde: string, hasta: string): number {
  const [a, b] = [desde, hasta].map((f) => {
    const [y, m, d] = f.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  });
  return Math.round((b - a) / 86_400_000);
}

/**
 * Ejercicios a evitar hoy: los de las últimas 2 sesiones del mismo tipo de día y los de las
 * últimas 2 sesiones de cualquier tipo (así no se repite, p. ej., el remo del torso en el jalón
 * de dos días después). Es preferencia, no prohibición: si no hay alternativa se repite.
 */
export function recientes(historial: SesionHecha[], tipoDia: TipoDia): Set<string> {
  const mismoTipo = historial.filter((s) => s.tipoDia === tipoDia).slice(-2);
  const ultimas = historial.slice(-2);
  return new Set([...mismoTipo, ...ultimas].flatMap((s) => [...s.ejercicios, ...(s.abdominales ?? [])]));
}

export function diasDesdeAbdomen(historial: SesionHecha[], hoy = fechaLocal()): number | null {
  const ultima = [...historial].reverse().find((s) => s.abdomen);
  return ultima ? diasEntre(ultima.fecha, hoy) : null;
}

/** Días promedio por semana en las últimas 3 semanas. */
export function diasPorSemana(historial: SesionHecha[], hoy = fechaLocal()): number {
  const n = new Set(historial.filter((s) => diasEntre(s.fecha, hoy) < 21).map((s) => s.fecha)).size;
  return n / 3;
}

/** Genera la rutina del día con todas las reglas (abdomen, recientes). Lo usa la app y la simulación. */
export function iniciarSesion(config: Config, historial: SesionHecha[], tipoDia: TipoDia, rng: Rng, hoy = fechaLocal()): Rutina {
  const conAbdomen = tocaAbdomen(config, tipoDia, diasDesdeAbdomen(historial, hoy));
  return generarRutina({ tipoDia, conAbdomen, fecha: hoy }, { config, rng, recientes: recientes(historial, tipoDia) });
}

/** "Terminé": guarda la sesión y avanza la rotación si se hizo el día que tocaba. */
export function registrarSesion(
  config: Config,
  historial: SesionHecha[],
  rutina: Rutina,
  hoy = fechaLocal(),
): { config: Config; historial: SesionHecha[] } {
  const nueva: SesionHecha = {
    fecha: hoy,
    tipoDia: rutina.tipoDia,
    ejercicios: rutina.ejercicios.map((it) => it.ejercicio.id),
    abdomen: rutina.abdomen.length > 0,
    abdominales: rutina.abdomen.map((it) => it.ejercicio.id),
    distribucion: config.distribucion,
  };
  const avanza = rutina.tipoDia === diaQueToca(config);
  return {
    historial: [...historial, nueva].slice(-100),
    config: avanza ? { ...config, posicion: config.posicion + 1 } : config,
  };
}
