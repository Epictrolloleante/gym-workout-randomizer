import { PLANTILLAS } from '../data/plantillas';
import type { BloqueCardio, Config, MaquinaCardio, TipoDia } from '../data/tipos';
import type { Rng } from './generar';

export const MAQUINAS: { id: MaquinaCardio; nombre: string; emoji: string }[] = [
  { id: 'caminadora', nombre: 'Caminadora', emoji: '🚶' },
  { id: 'bici', nombre: 'Bicicleta', emoji: '🚴' },
  { id: 'eliptica', nombre: 'Elíptica', emoji: '⛷️' },
];

interface Formato {
  id: string;
  nombre: string;
  suave: boolean;
  detalle: Partial<Record<MaquinaCardio, string>>;
}

const FORMATOS: Formato[] = [
  {
    id: 'liss', nombre: 'Zona 2 constante', suave: true,
    detalle: {
      caminadora: 'Camina rápido 5.5–6 km/h · 3–5% inclinación',
      bici: 'Resistencia media · 80–90 rpm',
      eliptica: 'Resistencia media · ritmo constante',
    },
  },
  {
    id: 'inclinada', nombre: 'Caminata inclinada', suave: true,
    detalle: { caminadora: '10–12% inclinación · 4.5–5.5 km/h · sin agarrarte' },
  },
  {
    id: 'intervalos', nombre: 'Intervalos suaves', suave: false,
    detalle: {
      caminadora: '1 min rápido / 2 min suave · repetir',
      bici: '1 min resistencia alta / 2 min suave · repetir',
      eliptica: '1 min rápido / 2 min suave · repetir',
    },
  },
  {
    id: 'progresivo', nombre: 'Progresivo', suave: false,
    detalle: {
      caminadora: 'Sube 1% de inclinación cada 3 min',
      bici: 'Sube 1 nivel de resistencia cada 3 min',
      eliptica: 'Sube 1 nivel de resistencia cada 3 min',
    },
  },
];

const CIRCUITO = 'Goblet · Remo con mancuerna · Step-up en banco · Mountain climbers · 40 s trabajo / 20 s descanso';

function elegirMaquina(config: Config, rng: Rng, excluir: MaquinaCardio[] = []): MaquinaCardio | null {
  const opciones = MAQUINAS.filter((m) => !excluir.includes(m.id));
  if (opciones.length === 0) return null;
  const pesos = opciones.map((m) => (config.cardioPocoDisponible.includes(m.id) ? 0.3 : 1));
  let r = rng() * pesos.reduce((a, b) => a + b, 0);
  for (let i = 0; i < opciones.length; i++) {
    r -= pesos[i];
    if (r <= 0) return opciones[i].id;
  }
  return opciones[opciones.length - 1].id;
}

function bloque(maquina: MaquinaCardio, formato: Formato, minutos: number): BloqueCardio {
  return { maquina, formato: formato.nombre, detalle: formato.detalle[maquina] ?? '', minutos };
}

/** Después de pierna, solo cardio suave (para no afectar la recuperación). */
export function generarCardio(tipoDia: TipoDia, config: Config, rng: Rng, minutos: number): BloqueCardio {
  const maquina = elegirMaquina(config, rng) ?? 'bici';
  const suave = PLANTILLAS[tipoDia].esPierna;
  const formatos = FORMATOS.filter((f) => f.detalle[maquina] && (!suave || f.suave));
  const f = formatos[Math.floor(rng() * formatos.length)];
  return bloque(maquina, f, minutos);
}

/**
 * La máquina está ocupada: cambia a otra con el mismo tiempo e intensidad.
 * Si ya se descartaron todas, propone el circuito con mancuernas.
 */
export function cambiarCardio(actual: BloqueCardio, descartadas: MaquinaCardio[], config: Config, rng: Rng): BloqueCardio {
  const excluir = [...descartadas, actual.maquina];
  // Si está ocupada, primero las que suelen estar libres; las "poco disponibles" solo como último recurso.
  const libres = MAQUINAS.filter((m) => !excluir.includes(m.id) && !config.cardioPocoDisponible.includes(m.id));
  const maquina = libres.length ? libres[Math.floor(rng() * libres.length)].id : elegirMaquina(config, rng, excluir);
  if (!maquina) {
    return { maquina: 'circuito', formato: 'Circuito con mancuernas', detalle: CIRCUITO, minutos: Math.min(actual.minutos, 12) };
  }
  const f = FORMATOS.find((x) => x.nombre === actual.formato && x.detalle[maquina]);
  const equivalente = f ?? FORMATOS[0]; // "inclinada" no existe en bici/elíptica → zona 2
  return bloque(maquina, equivalente, actual.minutos);
}
