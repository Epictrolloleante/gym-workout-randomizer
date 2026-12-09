import type { Cupo, Distribucion, Plantilla, Subgrupo, TipoDia } from './tipos';

const c = (subgrupos: Subgrupo | Subgrupo[], min: number, max: number, angulos?: string[]): Cupo => ({
  subgrupos: Array.isArray(subgrupos) ? subgrupos : [subgrupos],
  min,
  max,
  angulos,
});

const PIERNA: Cupo[] = [
  c('cuad-comp', 1, 2),
  c('cadera-comp', 1, 1),
  c('fem-aisl', 1, 1),
  c('pantorrilla', 1, 1),
  c('unilateral', 0, 1),
  c('cuad-aisl', 0, 1),
  c(['gluteo', 'aductor'], 0, 1),
];

export const PLANTILLAS: Record<TipoDia, Plantilla> = {
  torso: {
    id: 'torso', nombre: 'Torso', emoji: '💪',
    cupos: [
      c(['pecho-plano', 'pecho-inclinado'], 1, 1),
      c('esp-vertical', 1, 1),
      c('esp-horizontal', 1, 1),
      c('hombro-lateral', 1, 1),
      c(['pecho-apertura', 'esp-extra'], 0, 1),
      c('biceps', 0, 1),
      c('triceps', 0, 1),
      c('delt-posterior', 0, 1),
    ],
  },
  pierna: { id: 'pierna', nombre: 'Pierna', emoji: '🦵', cupos: PIERNA, esPierna: true },
  empuje: {
    id: 'empuje', nombre: 'Empuje', emoji: '🫸',
    cupos: [
      c('pecho-plano', 1, 1),
      c('pecho-inclinado', 1, 1),
      c('hombro-lateral', 1, 1),
      c('triceps', 1, 1, ['cabeza']),
      c('triceps', 1, 1, ['pegado']),
      c('hombro-press', 1, 1),
      c('pecho-apertura', 0, 1),
    ],
  },
  jalon: {
    id: 'jalon', nombre: 'Jalón', emoji: '🫷',
    cupos: [
      c('esp-vertical', 1, 1),
      c('esp-horizontal', 1, 1),
      c('delt-posterior', 1, 1),
      c('biceps', 1, 1, ['estirado']),
      c('biceps', 1, 1, ['acortado', 'neutro', 'medio']),
      c('esp-extra', 0, 1),
      c('esp-horizontal', 0, 1),
    ],
  },
  'fb-a': {
    id: 'fb-a', nombre: 'Full Body A', emoji: '🔥',
    cupos: [
      c('cuad-comp', 1, 1), c('pecho-plano', 1, 1), c('esp-vertical', 1, 1), c('fem-aisl', 1, 1),
      c('hombro-lateral', 0, 1), c('triceps', 0, 1), c('pantorrilla', 0, 1),
    ],
  },
  'fb-b': {
    id: 'fb-b', nombre: 'Full Body B', emoji: '🔥',
    cupos: [
      c('cadera-comp', 1, 1), c('pecho-inclinado', 1, 1), c('esp-horizontal', 1, 1), c('cuad-aisl', 1, 1),
      c('delt-posterior', 0, 1), c('biceps', 0, 1), c('pantorrilla', 0, 1),
    ],
  },
  'fb-c': {
    id: 'fb-c', nombre: 'Full Body C', emoji: '🔥',
    cupos: [
      c('unilateral', 1, 1), c('hombro-press', 1, 1), c(['esp-vertical', 'esp-horizontal'], 1, 1), c('pecho-apertura', 1, 1),
      c('biceps', 0, 1), c('triceps', 0, 1), c(['gluteo', 'aductor'], 0, 1),
    ],
  },
  'pecho-espalda': {
    id: 'pecho-espalda', nombre: 'Pecho + Espalda', emoji: '🛡️',
    cupos: [
      c('pecho-plano', 1, 1), c('esp-vertical', 1, 1), c('pecho-inclinado', 1, 1), c('esp-horizontal', 1, 1),
      c('pecho-apertura', 0, 1), c('esp-extra', 0, 1), c('esp-horizontal', 0, 1),
    ],
  },
  'hombro-brazo': {
    id: 'hombro-brazo', nombre: 'Hombro + Brazo', emoji: '🎯',
    cupos: [
      c('hombro-press', 1, 1), c('hombro-lateral', 1, 1), c('delt-posterior', 1, 1),
      c('biceps', 1, 1, ['estirado']), c('triceps', 1, 1, ['cabeza']),
      c('biceps', 0, 1, ['acortado', 'neutro', 'medio']), c('triceps', 0, 1, ['pegado']),
    ],
  },
  pecho: {
    id: 'pecho', nombre: 'Pecho', emoji: '🛡️',
    cupos: [
      c('pecho-plano', 1, 1), c('pecho-inclinado', 1, 1), c('pecho-apertura', 1, 1),
      c(['pecho-plano', 'pecho-inclinado'], 0, 1), c('pecho-apertura', 0, 1), c('triceps', 0, 1),
    ],
  },
  espalda: {
    id: 'espalda', nombre: 'Espalda', emoji: '🪽',
    cupos: [
      c('esp-vertical', 1, 1), c('esp-horizontal', 1, 1), c('esp-extra', 1, 1),
      c('esp-vertical', 0, 1), c('esp-horizontal', 0, 1), c('delt-posterior', 0, 1),
    ],
  },
  hombro: {
    id: 'hombro', nombre: 'Hombro', emoji: '🎯',
    cupos: [
      c('hombro-press', 1, 1), c('hombro-lateral', 1, 1), c('delt-posterior', 1, 1),
      c('hombro-lateral', 0, 1), c('delt-posterior', 0, 1), c('hombro-press', 0, 1),
    ],
  },
  brazo: {
    id: 'brazo', nombre: 'Brazo', emoji: '💪',
    cupos: [
      c('biceps', 1, 1, ['estirado']), c('triceps', 1, 1, ['cabeza']),
      c('biceps', 1, 1, ['acortado', 'neutro', 'medio']), c('triceps', 1, 1, ['pegado']),
      c('biceps', 0, 1), c('triceps', 0, 1), c('antebrazo', 0, 1),
    ],
  },
};

export const DISTRIBUCIONES: Distribucion[] = [
  {
    id: 'tp-ppl', nombre: 'Torso/Pierna + PPL', diasIdeales: '5 días',
    descripcion: 'Cada músculo ~2 veces por semana. Recomendada para bajar grasa sin perder músculo.',
    secuencia: ['torso', 'pierna', 'empuje', 'jalon', 'pierna'], diasAbdomen: ['torso', 'jalon'],
  },
  {
    id: 'tp', nombre: 'Torso / Pierna', diasIdeales: '3–4 días',
    descripcion: 'Simple y flexible para semanas de 3 o 4 días.',
    secuencia: ['torso', 'pierna'], diasAbdomen: ['torso'],
  },
  {
    id: 'ppl', nombre: 'Empuje / Jalón / Pierna', diasIdeales: '3 o 6 días',
    descripcion: 'El clásico: empujar, jalar y pierna.',
    secuencia: ['empuje', 'jalon', 'pierna'], diasAbdomen: ['empuje', 'jalon'],
  },
  {
    id: 'fb', nombre: 'Full Body A/B/C', diasIdeales: '3 días',
    descripcion: 'Todo el cuerpo cada sesión, con énfasis distinto cada día.',
    secuencia: ['fb-a', 'fb-b', 'fb-c'], diasAbdomen: ['fb-b'],
  },
  {
    id: 'ulf', nombre: 'Torso / Pierna / Full Body', diasIdeales: '3 días',
    descripcion: 'Mezcla de torso-pierna con un día completo.',
    secuencia: ['torso', 'pierna', 'fb-c'], diasAbdomen: ['torso', 'fb-c'],
  },
  {
    id: 'arnold', nombre: 'Arnold', diasIdeales: '3 o 6 días',
    descripcion: 'Pecho+espalda, hombro+brazo y pierna.',
    secuencia: ['pecho-espalda', 'hombro-brazo', 'pierna'], diasAbdomen: ['hombro-brazo'],
  },
  {
    id: 'bro', nombre: 'Un músculo por día', diasIdeales: '5 días',
    descripcion: 'Para variar. Menos frecuencia por músculo.',
    secuencia: ['pecho', 'espalda', 'pierna', 'hombro', 'brazo'], diasAbdomen: ['espalda', 'brazo'],
  },
];

export const DIST_POR_ID = new Map(DISTRIBUCIONES.map((d) => [d.id, d]));
