import type { ReactNode } from 'react';
import type { Musculo } from '../data/tipos';
import type { Articulacion } from './poses';
import { proyectar, type P3, type Pose3 } from './tresd';

/**
 * Cuerpo detallado del monito, el mismo para el dibujo original y para las vistas 3D:
 * - Volumen: extremidades que se angostan (muslo > pantorrilla, brazo > antebrazo), torso ancho.
 * - Manos, pies y cara (ojos/nariz) para saber hacia dónde mira.
 * - Músculos trabajados pintados sobre el cuerpo (rojo principal, ámbar apoyo), solo si esa cara
 *   del cuerpo mira hacia quien ve.
 * Cada pieza se ordena por profundidad (lo lejano primero), así se tapan bien desde cualquier ángulo.
 */

/** Color de barras, mancuernas, manerales: distinto del rojo de los músculos. */
export const COLOR_IMPLEMENTO = '#38bdf8';
const PIEL = '#e4e4e7';
const PIEL_LEJOS = '#a1a1aa';
const BORDE = '#18181b';
const PRIMARIO = '#ef4444';
const SECUNDARIO = '#f59e0b';

const mas = (a: P3, b: P3): P3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const menos = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const por = (a: P3, k: number): P3 => [a[0] * k, a[1] * k, a[2] * k];
const punto = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const largo = (a: P3) => Math.hypot(a[0], a[1], a[2]);
const unit = (a: P3): P3 => por(a, 1 / (largo(a) || 1));
const cruz = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const entre = (a: P3, b: P3, t: number): P3 => mas(a, por(menos(b, a), t));
/** Parte de `v` perpendicular a la dirección `d` (unitaria). */
const perp = (v: P3, d: P3): P3 => menos(v, por(d, punto(v, d)));

type V2 = [number, number];

/** Cápsula que se angosta de r1 a r2 (extremidad, músculo). */
function capsula(a: V2, b: V2, r1: number, r2: number, fill: string, opacity?: number): ReactNode {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1e-6;
  const nx = -dy / L;
  const ny = dx / L;
  const pts = [
    [a[0] + nx * r1, a[1] + ny * r1], [b[0] + nx * r2, b[1] + ny * r2],
    [b[0] - nx * r2, b[1] - ny * r2], [a[0] - nx * r1, a[1] - ny * r1],
  ].map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');
  return (
    <g fill={fill} opacity={opacity}>
      <polygon points={pts} />
      <circle cx={a[0]} cy={a[1]} r={r1} />
      <circle cx={b[0]} cy={b[1]} r={r2} />
    </g>
  );
}

interface Pieza { id: string; prof: number; nodo: ReactNode }
interface Parche { padre: string; a: P3; b: P3; r1: number; r2: number; normal: P3 | null; musculo: Musculo }

export function Cuerpo({ q, grados, elev, primarios, secundarios, intensidad = 1 }: {
  q: Pose3; grados: number; elev: number; primarios: Musculo[]; secundarios: Musculo[]; intensidad?: number;
}) {
  const pr = (p: P3) => proyectar(p, grados, elev);
  const xy = (p: P3): V2 => { const r = pr(p); return [r[0], r[1]]; };
  const t = (grados * Math.PI) / 180;
  /** Cuánto mira una dirección hacia quien ve (1 de frente, -1 de espaldas). */
  const haciaCamara = (n: P3) => -n[0] * Math.sin(t) + n[2] * Math.cos(t);

  // Marco del cuerpo: arriba (cadera→hombros), lado (hombro→hombro) y adelante (hacia el pecho).
  const H = entre(q.hom, q.hom2, 0.5);
  const C = entre(q.cad, q.cad2, 0.5);
  const arriba = unit(menos(H, C));
  const lado = unit(perp(menos(q.hom2, q.hom), arriba));
  let adelante = unit(cruz(arriba, lado));
  // Los pies apuntan hacia adelante: si no coincide, el cuerpo mira al otro lado.
  const pies = mas(menos(q.pie, q.tob), menos(q.pie2, q.tob2));
  if (punto(adelante, pies) < 0) adelante = por(adelante, -1);
  const T = (k: number) => entre(H, C, k);

  const profCadena = (ks: Articulacion[]) => ks.reduce((s, k) => s + pr(q[k])[2], 0) / ks.length;
  const d1 = profCadena(['hom', 'cod', 'man', 'cad', 'rod', 'tob']);
  const d2 = profCadena(['hom2', 'cod2', 'man2', 'cad2', 'rod2', 'tob2']);
  const lejana: 1 | 2 | 0 = Math.abs(d1 - d2) > 6 ? (d1 < d2 ? 1 : 2) : 0;

  const piezas: Pieza[] = [];
  const parches: Parche[] = [];
  const prof = (...ps: P3[]) => ps.reduce((s, p) => s + pr(p)[2], 0) / ps.length;

  // Tronco: placa entre hombros y caderas + cilindro central (da volumen visto de lado).
  {
    const poli = [q.hom, q.hom2, q.cad2, q.cad].map((p) => xy(p).map((n) => n.toFixed(1)).join(',')).join(' ');
    const a = xy(entre(H, C, 0.06));
    const b = xy(C);
    piezas.push({
      id: 'tronco', prof: prof(H, C),
      nodo: (
        <g>
          <polygon points={poli} fill={BORDE} stroke={BORDE} strokeWidth="9" strokeLinejoin="round" />
          {capsula(a, b, 11.5, 9.5, BORDE)}
          <polygon points={poli} fill={PIEL} stroke={PIEL} strokeWidth="6" strokeLinejoin="round" />
          {capsula(a, b, 10, 8, PIEL)}
        </g>
      ),
    });
  }

  // Extremidades de cada lado.
  for (const n of [1, 2] as const) {
    const k = (base: string) => (n === 1 ? base : base + '2') as Articulacion;
    const hom = q[k('hom')], cod = q[k('cod')], man = q[k('man')];
    const cad = q[k('cad')], rod = q[k('rod')], tob = q[k('tob')], pie = q[k('pie')];
    const color = lejana === n ? PIEL_LEJOS : PIEL;
    // Hacia afuera de este lado del cuerpo.
    const fuera = unit(perp(menos(hom, H), arriba));
    const seg = (id: string, a: P3, b: P3, r1: number, r2: number, extra?: ReactNode) => {
      piezas.push({
        id: id + n, prof: prof(a, b),
        nodo: (
          <g>
            {capsula(xy(a), xy(b), r1 + 1.6, r2 + 1.6, BORDE)}
            {capsula(xy(a), xy(b), r1, r2, color)}
            {extra}
          </g>
        ),
      });
    };
    seg('brazo', hom, cod, 4.8, 3.9);
    // Hombro: tapa redonda que va siempre sobre la esquina del torso (salvo el hombro del lado lejano),
    // así el brazo sale del hombro y el torso no lo tapa (se notaba desde arriba en las aperturas).
    {
      const centro = entre(hom, cod, 0.12);
      const profTronco = piezas.find((x) => x.id === 'tronco')!.prof;
      piezas.push({
        // Solo casi de perfil el hombro del lado lejano queda detrás del torso; de frente o en diagonal
        // ligera ambos hombros van encima (si no, a media repetición brinca de encima a debajo).
        id: 'hombro' + n, prof: lejana === n && Math.abs(Math.sin(t)) > 0.7 ? prof(hom) : Math.max(prof(hom), profTronco + 0.05),
        nodo: (
          <g>
            <circle cx={xy(centro)[0]} cy={xy(centro)[1]} r="6.4" fill={BORDE} />
            <circle cx={xy(centro)[0]} cy={xy(centro)[1]} r="4.8" fill={color} />
          </g>
        ),
      });
    }
    // Mano: un poco más allá de la muñeca, en la dirección del antebrazo.
    const dirMano = unit(menos(man, cod));
    const puno = mas(man, por(dirMano, 2.5));
    seg('antebrazo', cod, man, 3.8, 3.1, <>{capsula(xy(man), xy(puno), 5, 4.6, BORDE)}{capsula(xy(man), xy(puno), 3.6, 3.2, color)}</>);
    seg('muslo', cad, rod, 6.6, 4.7);
    seg('pierna', rod, tob, 4.5, 3.2);
    seg('pie', tob, pie, 3.3, 2.6);

    // Músculos de este lado.
    const dirBrazo = unit(menos(cod, hom));
    let lb = perp(menos(man, cod), dirBrazo);
    if (largo(lb) < 4) lb = perp(adelante, dirBrazo);
    // Sin la parte lateral (rodillas/codos un poco abiertos no deben girar el músculo hacia adentro).
    const sinLado = (v: P3) => (largo(perp(v, lado)) > 0.3 * largo(v) ? perp(v, lado) : v);
    const ladoBiceps = unit(sinLado(lb));
    const dirMuslo = unit(menos(rod, cad));
    let lq = por(perp(menos(tob, rod), dirMuslo), -1);
    if (largo(lq) < 5) lq = perp(adelante, dirMuslo);
    const ladoCuad = unit(sinLado(lq));
    const dirPierna = unit(menos(tob, rod));
    let lp = perp(menos(cad, rod), dirPierna);
    if (largo(lp) < 5) lp = por(perp(adelante, dirPierna), -1);
    const ladoPantorrilla = unit(sinLado(lp));
    const sobre = (base: P3, d: P3, cuanto: number) => mas(base, por(d, cuanto));
    const p = (padre: string, musculo: Musculo, a: P3, b: P3, r1: number, r2: number, normal: P3 | null) =>
      parches.push({ padre: padre + n, musculo, a, b, r1, r2, normal });

    for (const [m, d] of [['deltoide-frontal', adelante], ['deltoide-lateral', fuera], ['deltoide-posterior', por(adelante, -1)]] as const) {
      p('hombro', m, sobre(hom, d, 3), sobre(entre(hom, cod, 0.3), d, 2.4), 5, 3.6, d);
    }
    p('brazo', 'biceps', sobre(entre(hom, cod, 0.3), ladoBiceps, 1.8), sobre(entre(hom, cod, 0.85), ladoBiceps, 1.6), 3.3, 2.8, ladoBiceps);
    p('brazo', 'triceps', sobre(entre(hom, cod, 0.25), ladoBiceps, -1.8), sobre(entre(hom, cod, 0.85), ladoBiceps, -1.6), 3.3, 2.8, por(ladoBiceps, -1));
    p('antebrazo', 'antebrazo', entre(cod, man, 0.12), entre(cod, man, 0.65), 3.2, 2.6, null);
    p('muslo', 'cuadriceps', sobre(entre(cad, rod, 0.15), ladoCuad, 2.4), sobre(entre(cad, rod, 0.85), ladoCuad, 1.8), 4.6, 3.4, ladoCuad);
    p('muslo', 'femoral', sobre(entre(cad, rod, 0.15), ladoCuad, -2.4), sobre(entre(cad, rod, 0.85), ladoCuad, -1.8), 4.4, 3.2, por(ladoCuad, -1));
    p('muslo', 'gluteo', sobre(cad, adelante, -4), sobre(entre(cad, rod, 0.22), adelante, -3.5), 6, 4.4, por(adelante, -1));
    p('muslo', 'aductores', sobre(entre(cad, rod, 0.1), fuera, -2.6), sobre(entre(cad, rod, 0.6), fuera, -2), 3.6, 2.6, por(fuera, -1));
    p('muslo', 'abductores', sobre(cad, fuera, 3), sobre(entre(cad, rod, 0.45), fuera, 2.6), 4.2, 3, fuera);
    p('pierna', 'pantorrilla', sobre(entre(rod, tob, 0.12), ladoPantorrilla, 2), sobre(entre(rod, tob, 0.55), ladoPantorrilla, 1.4), 3.9, 2.6, ladoPantorrilla);

    // Músculos del tronco de este lado (pecho, dorsal, oblicuos… van por pares).
    const t2 = (padre: string, musculo: Musculo, a: P3, b: P3, r1: number, r2: number, normal: P3) =>
      parches.push({ padre, musculo, a, b, r1, r2, normal });
    const atras = por(adelante, -1);
    t2('tronco', 'pecho', mas(sobre(T(0.12), fuera, 7), por(adelante, 5)), mas(sobre(T(0.32), fuera, 6), por(adelante, 5)), 5, 4.2, adelante);
    t2('tronco', 'oblicuos', mas(sobre(T(0.5), fuera, 10), por(adelante, 2)), mas(sobre(T(0.85), fuera, 8.5), por(adelante, 2)), 3, 3, unit(mas(fuera, por(adelante, 0.5))));
    t2('tronco', 'dorsal', mas(sobre(T(0.15), fuera, 13), por(atras, 3.5)), mas(sobre(T(0.62), fuera, 8), por(atras, 4.5)), 5, 3, unit(mas(fuera, por(atras, 0.3))));
    t2('tronco', 'espalda-media', mas(sobre(T(0.1), fuera, 4), por(atras, 5.5)), mas(sobre(T(0.42), fuera, 3), por(atras, 5.5)), 4, 3.5, atras);
    t2('tronco', 'trapecio', mas(mas(H, por(arriba, 4)), por(atras, 2)), mas(sobre(H, fuera, 11), por(atras, 2)), 3.6, 3, unit(mas(arriba, por(atras, 0.5))));
  }
  // Músculos del centro del tronco.
  parches.push({ padre: 'tronco', musculo: 'abdomen', a: mas(T(0.42), por(adelante, 5.5)), b: mas(T(0.88), por(adelante, 5)), r1: 4.6, r2: 4, normal: adelante });
  parches.push({ padre: 'tronco', musculo: 'lumbar', a: mas(T(0.68), por(adelante, -5.5)), b: mas(T(0.95), por(adelante, -5)), r1: 4, r2: 4, normal: por(adelante, -1) });

  // Cabeza con cuello y cara.
  {
    const dirCuello = unit(menos(q.cab, H));
    let mira = perp(adelante, dirCuello);
    if (largo(mira) < 0.2) mira = adelante;
    mira = unit(mira);
    const ladoCara = unit(perp(lado, dirCuello));
    const pc = pr(q.cab);
    const ojos = [1, -1].map((s) => mas(mas(mas(q.cab, por(mira, 8)), por(dirCuello, 2.5)), por(ladoCara, 4 * s)));
    const nariz = mas(mas(q.cab, por(mira, 11.2)), por(dirCuello, -1));
    const vista = haciaCamara(mira);
    piezas.push({
      id: 'cabeza', prof: pc[2] + 0.5,
      nodo: (
        <g>
          {capsula(xy(q.cab), xy(H), 4.6, 4.6, BORDE)}
          {capsula(xy(q.cab), xy(H), 3, 3, PIEL)}
          <circle cx={pc[0]} cy={pc[1]} r="11" fill={PIEL} stroke={BORDE} strokeWidth="2.5" />
          {Math.abs(vista) < 0.85 && pr(nariz)[2] > pc[2] - 8 && (
            <circle cx={xy(nariz)[0]} cy={xy(nariz)[1]} r="2.6" fill={PIEL} stroke={BORDE} strokeWidth="1.6" />
          )}
          {vista > -0.25 && ojos.filter((o) => pr(o)[2] > pc[2] + 1).map((o, i) => (
            <circle key={i} cx={xy(o)[0]} cy={xy(o)[1]} r="1.7" fill={BORDE} />
          ))}
        </g>
      ),
    });
  }

  // Parches de músculo: encima de su pieza, solo si esa cara mira hacia quien ve.
  const brillo = 0.72 + 0.28 * intensidad;
  const porId = new Map(piezas.map((p) => [p.id, p]));
  parches.forEach((m, i) => {
    const principal = primarios.includes(m.musculo);
    if (!principal && !secundarios.includes(m.musculo)) return;
    if (m.normal && haciaCamara(m.normal) < -0.3) return;
    const padre = porId.get(m.padre);
    if (!padre) return;
    piezas.push({
      id: 'm' + i, prof: padre.prof + 0.01 + i * 1e-4,
      nodo: capsula(xy(m.a), xy(m.b), m.r1, m.r2, principal ? PRIMARIO : SECUNDARIO, principal ? brillo : 0.85),
    });
  });

  piezas.sort((a, b) => a.prof - b.prof);
  return <g>{piezas.map((p) => <g key={p.id}>{p.nodo}</g>)}</g>;
}
