import type { Musculo } from '../data/tipos';

/** Color por rol: principal (rojo), secundario (naranja), sin trabajo (gris). */
const COLOR = { principal: '#ef4444', secundario: '#f59e0b', base: '#3f3f46', silueta: '#27272a' };

type Forma = { m: Musculo; d: string };

// Vista frontal (centro x=50). Formas simplificadas, simétricas.
const FRENTE: Forma[] = [
  { m: 'deltoide-frontal', d: 'M30 44 q-8 2 -9 12 l8 2 q2 -8 7 -10z M70 44 q8 2 9 12 l-8 2 q-2 -8 -7 -10z' },
  { m: 'deltoide-lateral', d: 'M21 56 q-3 4 -2 9 l5 -1 q0 -4 4 -6z M79 56 q3 4 2 9 l-5 -1 q0 -4 -4 -6z' },
  { m: 'pecho', d: 'M36 46 h13 v16 q-8 3 -15 -2 q-2 -8 2 -14z M64 46 h-13 v16 q8 3 15 -2 q2 -8 -2 -14z' },
  { m: 'biceps', d: 'M20 66 q-3 9 -1 18 l6 0 q2 -9 0 -18z M80 66 q3 9 1 18 l-6 0 q-2 -9 0 -18z' },
  { m: 'antebrazo', d: 'M19 88 q-3 10 -2 20 l5 0 q2 -10 2 -20z M81 88 q3 10 2 20 l-5 0 q-2 -10 -2 -20z' },
  { m: 'abdomen', d: 'M41 64 h18 v30 q-9 4 -18 0z' },
  { m: 'oblicuos', d: 'M34 64 l6 1 v28 l-5 -3 q-3 -12 -1 -26z M66 64 l-6 1 v28 l5 -3 q3 -12 1 -26z' },
  { m: 'abductores', d: 'M31 96 q-3 5 -2 11 l4 -1 q0 -5 2 -9z M69 96 q3 5 2 11 l-4 -1 q0 -5 -2 -9z' },
  { m: 'cuadriceps', d: 'M33 106 q-3 18 1 36 l10 0 q3 -18 2 -34 q-6 -4 -13 -2z M67 106 q3 18 -1 36 l-10 0 q-3 -18 -2 -34 q6 -4 13 -2z' },
  { m: 'aductores', d: 'M46 102 q4 10 2 26 l-3 0 q-1 -12 -3 -22z M54 102 q-4 10 -2 26 l3 0 q1 -12 3 -22z' },
  { m: 'pantorrilla', d: 'M35 150 q-2 12 1 26 l5 0 q2 -13 0 -26z M65 150 q2 12 -1 26 l-5 0 q-2 -13 0 -26z' },
];

// Vista posterior (centro x=50).
const ESPALDA: Forma[] = [
  { m: 'trapecio', d: 'M42 34 l8 -2 l8 2 l8 10 l-16 6 l-16 -6z' },
  { m: 'deltoide-posterior', d: 'M30 44 q-8 2 -9 12 l8 2 q2 -8 7 -10z M70 44 q8 2 9 12 l-8 2 q-2 -8 -7 -10z' },
  { m: 'espalda-media', d: 'M42 50 l8 2 l8 -2 v14 l-8 3 l-8 -3z' },
  { m: 'dorsal', d: 'M34 50 l7 2 v16 l8 6 l-12 4 q-5 -12 -3 -28z M66 50 l-7 2 v16 l-8 6 l12 4 q5 -12 3 -28z' },
  { m: 'lumbar', d: 'M43 78 h14 v14 q-7 3 -14 0z' },
  { m: 'triceps', d: 'M20 66 q-3 9 -1 18 l6 0 q2 -9 0 -18z M80 66 q3 9 1 18 l-6 0 q-2 -9 0 -18z' },
  { m: 'antebrazo', d: 'M19 88 q-3 10 -2 20 l5 0 q2 -10 2 -20z M81 88 q3 10 2 20 l-5 0 q-2 -10 -2 -20z' },
  { m: 'gluteo', d: 'M34 94 q-3 12 4 18 q7 2 11 -2 v-16z M66 94 q3 12 -4 18 q-7 2 -11 -2 v-16z' },
  { m: 'abductores', d: 'M31 92 q-3 5 -2 9 l4 -1 q0 -4 2 -7z M69 92 q3 5 2 9 l-4 -1 q0 -4 -2 -7z' },
  { m: 'femoral', d: 'M34 114 q-2 16 1 30 l10 0 q2 -15 1 -30z M66 114 q2 16 -1 30 l-10 0 q-2 -15 -1 -30z' },
  { m: 'pantorrilla', d: 'M34 150 q-3 10 1 22 l7 0 q3 -11 0 -22z M66 150 q3 10 -1 22 l-7 0 q-3 -11 0 -22z' },
];

const SILUETA =
  'M50 6 a9 10 0 1 1 -0.1 0z M38 32 q12 -6 24 0 l10 10 q10 3 10 16 l2 50 l-6 2 l-4 -40 l-4 0 l2 40 l-4 70 l-6 0 l-4 -60 h-4 l-4 60 l-6 0 l-4 -70 l2 -40 l-4 0 l-4 40 l-6 -2 l2 -50 q0 -13 10 -16z';

function Vista({ formas, primarios, secundarios, x }: { formas: Forma[]; primarios: Musculo[]; secundarios: Musculo[]; x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d={SILUETA} fill={COLOR.silueta} />
      {formas.map((f, i) => {
        const fill = primarios.includes(f.m) ? COLOR.principal : secundarios.includes(f.m) ? COLOR.secundario : COLOR.base;
        return <path key={i} d={f.d} fill={fill} />;
      })}
    </g>
  );
}

export function MapaMuscular({ primarios, secundarios, className }: { primarios: Musculo[]; secundarios: Musculo[]; className?: string }) {
  return (
    <svg viewBox="0 0 210 185" className={className} role="img" aria-label="Músculos trabajados">
      <Vista formas={FRENTE} primarios={primarios} secundarios={secundarios} x={0} />
      <Vista formas={ESPALDA} primarios={primarios} secundarios={secundarios} x={110} />
    </svg>
  );
}
