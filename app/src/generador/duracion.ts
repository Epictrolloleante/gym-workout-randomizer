import { esUnilateral } from '../data/ejercicios';
import type { Ejercicio, ItemRutina } from '../data/tipos';

export const CALENTAMIENTO_MIN = 5;
export const CARDIO_MIN = 10;
export const CARDIO_MAX = 20;
/** Solo si la plantilla no alcanza para llenar el rango. */
export const CARDIO_EXTRA_MAX = 30;

/** Segundos de trabajo por serie y de transición entre ejercicios, por tipo. */
const TIEMPOS = {
  compuesto: { trabajo: 45, transicion: 90 },
  accesorio: { trabajo: 40, transicion: 60 },
  aislamiento: { trabajo: 40, transicion: 60 },
  abdomen: { trabajo: 35, transicion: 30 },
} as const;

export function prescripcion(ej: Ejercicio): Pick<ItemRutina, 'series' | 'reps' | 'descansoSeg'> {
  switch (ej.tipo) {
    case 'compuesto':
      return { series: 4, reps: '6–10', descansoSeg: ['cuad-comp', 'cadera-comp'].includes(ej.subgrupo) ? 150 : 120 };
    case 'accesorio':
      return { series: 3, reps: '8–12', descansoSeg: 90 };
    case 'aislamiento':
      return { series: 3, reps: '12–15', descansoSeg: 60 };
  }
}

export function prescripcionAbdomen(ej: Ejercicio): Pick<ItemRutina, 'series' | 'reps' | 'descansoSeg'> {
  return { series: 3, reps: ej.porTiempo ? '30–45 s' : '12–15', descansoSeg: 45 };
}

/** Minutos que toma un ejercicio: series × (trabajo + descanso) + transición. */
export function minutosItem(it: ItemRutina): number {
  const esAbs = it.ejercicio.subgrupo.startsWith('abs-');
  const t = TIEMPOS[esAbs ? 'abdomen' : it.ejercicio.tipo];
  // Unilateral: el trabajo se hace una vez por lado (el descanso entre lados ya va incluido).
  const trabajo = esUnilateral(it.ejercicio) ? t.trabajo * 2 : t.trabajo;
  return (it.series * (trabajo + it.descansoSeg) + t.transicion) / 60;
}
