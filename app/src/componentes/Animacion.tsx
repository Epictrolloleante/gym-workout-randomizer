import { useEffect, useState } from 'react';
import type { Ejercicio } from '../data/tipos';
import { ANIMACIONES, type Animacion as Anim, type Articulacion, type Escena, type Pose, type Punto } from './poses';
import { animacion3D, interpolar3, proyectar, punto3D, type P3, type Pose3 } from './tresd';

const PERIODO_MS = 2400;

/** Depuración: ?pose=0 o ?pose=1 congela la animación en la pose inicial o final. */
const POSE_FIJA = (() => {
  const v = new URLSearchParams(location.search).get('pose');
  return v === null ? null : Math.min(1, Math.max(0, Number(v)));
})();

const HUESOS: [Articulacion, Articulacion][] = [
  ['hom', 'cad'], ['cad', 'rod'], ['rod', 'tob'], ['tob', 'pie'],
];
/** El brazo visible se dibuja al final con contorno para que no se pierda sobre el torso. */
const BRAZO: [Articulacion, Articulacion][] = [['hom', 'cod'], ['cod', 'man']];
const HUESOS_LEJOS: [Articulacion, Articulacion][] = [
  ['hom2', 'cod2'], ['cod2', 'man2'], ['cad2', 'rod2'], ['rod2', 'tob2'], ['tob2', 'pie2'],
];

const PIERNAS: [Articulacion, Articulacion][] = [
  ['cad', 'rod'], ['rod', 'tob'], ['tob', 'pie'], ['cad2', 'rod2'], ['rod2', 'tob2'], ['tob2', 'pie2'],
];
const esPierna = (x: Articulacion, y: Articulacion) => PIERNAS.some(([a, b]) => a === x && b === y);

/** Completa el lado lejano copiando el visible con un desfase (vista lateral) o tal cual (vista frontal). */
function completar(p: Pose, frente: boolean): Required<Pose> {
  const d = frente ? 0 : 1;
  const off = (q: Punto): Punto => [q[0] + 4 * d, q[1] - 2 * d];
  return {
    ...p,
    hom2: p.hom2 ?? off(p.hom),
    cod2: p.cod2 ?? off(p.cod),
    man2: p.man2 ?? off(p.man),
    cad2: p.cad2 ?? off(p.cad),
    rod2: p.rod2 ?? off(p.rod),
    tob2: p.tob2 ?? off(p.tob),
    pie2: p.pie2 ?? off(p.pie),
  } as Required<Pose>;
}

function interpolar(a: Required<Pose>, b: Required<Pose>, t: number): Required<Pose> {
  const r = {} as Required<Pose>;
  for (const k of Object.keys(a) as Articulacion[]) {
    r[k] = [a[k][0] + (b[k][0] - a[k][0]) * t, a[k][1] + (b[k][1] - a[k][1]) * t];
  }
  return r;
}

/** Devuelve [fase 0..1..0, va subiendo]. */
function useFase(activa: boolean): [number, boolean] {
  const [t, setT] = useState(0);
  const [subiendo, setSubiendo] = useState(true);
  useEffect(() => {
    if (!activa) return;
    let id = 0;
    const inicio = performance.now();
    const paso = (ahora: number) => {
      const ciclo = ((ahora - inicio) % PERIODO_MS) / PERIODO_MS;
      setT((1 - Math.cos(ciclo * 2 * Math.PI)) / 2); // va y vuelve suave
      setSubiendo(ciclo < 0.5);
      id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [activa]);
  return [t, subiendo];
}

function EscenaSvg({ escena }: { escena: Escena }) {
  const c = '#52525b';
  switch (escena) {
    case 'asiento':
      return <g fill={c}><rect x="66" y="136" width="58" height="8" rx="3" /><rect x="64" y="60" width="8" height="80" rx="3" /><rect x="92" y="144" width="6" height="44" /></g>;
    case 'banco':
      return <g fill={c}><rect x="28" y="152" width="104" height="8" rx="3" /><rect x="40" y="160" width="6" height="28" /><rect x="114" y="160" width="6" height="28" /></g>;
    case 'banco-inclinado':
      return <g fill={c}><path d="M48 104 L58 98 L116 150 L106 156z" /><rect x="100" y="152" width="24" height="8" rx="3" /><rect x="104" y="160" width="6" height="28" /></g>;
    case 'banco-hip':
      return <g fill={c}><rect x="18" y="130" width="50" height="8" rx="3" /><rect x="22" y="138" width="40" height="50" rx="2" opacity="0.6" /></g>;
    case 'maquina-abdomen':
      return <g fill={c}><rect x="66" y="136" width="58" height="8" rx="3" /><rect x="84" y="52" width="8" height="88" rx="3" /><rect x="92" y="144" width="6" height="44" /><path d="M88 56 L118 70 L116 76 L86 62z" opacity="0.8" /></g>;
    case 'prensa':
      return (
        <g fill={c} stroke={c}>
          <line x1="28" y1="78" x2="62" y2="152" strokeWidth="9" strokeLinecap="round" />
          <rect x="58" y="148" width="34" height="8" rx="3" stroke="none" />
          <rect x="70" y="156" width="8" height="32" stroke="none" />
          <line x1="124" y1="152" x2="174" y2="50" strokeWidth="4" opacity="0.7" />
          <rect x="140" y="120" width="8" height="68" stroke="none" opacity="0.7" />
        </g>
      );
    case 'banco-declinado':
      return (
        <g fill={c}>
          <path d="M26 166 L130 124 L134 132 L30 174z" />
          <rect x="40" y="170" width="6" height="19" />
          <rect x="118" y="132" width="6" height="57" />
          <circle cx="150" cy="134" r="6" />
          <rect x="128" y="126" width="22" height="5" rx="2" />
        </g>
      );
    case 'barra-dominadas':
      return <g fill={c}><rect x="40" y="35" width="120" height="6" rx="3" /><rect x="30" y="30" width="7" height="159" /><rect x="163" y="30" width="7" height="159" /></g>;
    case 'respaldo-frente':
      return <g fill={c}><rect x="78" y="44" width="44" height="90" rx="4" opacity="0.6" /><rect x="70" y="134" width="60" height="9" rx="3" /><rect x="96" y="143" width="8" height="45" /></g>;
    case 'maquina-frente':
      return <g fill={c}><rect x="78" y="44" width="44" height="90" rx="4" opacity="0.6" /><rect x="70" y="134" width="60" height="9" rx="3" /><rect x="96" y="143" width="8" height="45" /><rect x="40" y="48" width="8" height="40" rx="3" opacity="0.8" /><rect x="152" y="48" width="8" height="40" rx="3" opacity="0.8" /></g>;
    case 'banco-frente':
      return <g fill={c}><rect x="70" y="134" width="60" height="9" rx="3" /><rect x="76" y="143" width="6" height="45" /><rect x="118" y="143" width="6" height="45" /></g>;
    case 'tapete':
      return <g fill={c}><rect x="40" y="184" width="120" height="5" rx="2" /></g>;
    case 'predicador':
      return <g fill={c}><path d="M108 88 L134 110 L129 117 L103 95z" /><rect x="70" y="136" width="44" height="8" rx="3" /><rect x="88" y="144" width="6" height="44" /><rect x="124" y="112" width="6" height="76" /></g>;
    case 'banco-bajo':
      return <g fill={c}><rect x="60" y="144" width="56" height="8" rx="3" /><rect x="70" y="152" width="6" height="36" /><rect x="100" y="152" width="6" height="36" /></g>;
    case 'banco-arana':
      return <g fill={c}><path d="M66 154 L74 162 L122 112 L114 104z" /><rect x="96" y="134" width="6" height="54" /></g>;
    case 'escalon':
      return <g fill={c}><rect x="104" y="172" width="50" height="16" rx="2" /></g>;
    case 'silla-romana':
      return <g fill={c}><rect x="82" y="34" width="8" height="96" rx="3" /><rect x="94" y="88" width="40" height="6" rx="3" /><rect x="82" y="128" width="6" height="60" /></g>;
    case 'asiento-fondos':
      return <g fill={c}><rect x="66" y="136" width="58" height="8" rx="3" /><rect x="64" y="60" width="8" height="80" rx="3" /><rect x="92" y="144" width="6" height="44" /></g>;
    case 'paralelas':
      return <g fill={c}><rect x="84" y="86" width="34" height="6" rx="3" /><rect x="112" y="86" width="6" height="102" /></g>;
    default:
      return null;
  }
}

type Implemento = 'barra' | 'mancuerna' | 'polea' | 'maquina';

function implemento(ej: Ejercicio, tienePolea: boolean): Implemento {
  const q = ej.equipo[0];
  if (['polea', 'remo-polea', 'jalon-pecho'].includes(q) && tienePolea) return 'polea';
  if (q === 'mancuernas') return 'mancuerna';
  if (['rack', 'smith', 'banco-plano', 'banco-inclinado', 'banco-declinado'].includes(q)) return 'barra';
  return 'maquina';
}

export function Animacion({ ejercicio, activa = true, className, angulo }: {
  ejercicio: Ejercicio; activa?: boolean; className?: string;
  /** Si se da, se muestra el monito 3D desde ese ángulo (0 frente, 90 lado, 180 espalda). */
  angulo?: number;
}) {
  // Respaldo por si llega un patrón desconocido (datos viejos): mejor un monito quieto que una pantalla en blanco.
  const anim = ANIMACIONES[ejercicio.patron] ?? ANIMACIONES.encogimiento;
  const [t, subiendoAnim] = useFase(activa && POSE_FIJA === null);
  const subiendo = POSE_FIJA !== null ? POSE_FIJA < 0.5 : subiendoAnim;
  const nota = ejercicio.notas?.[subiendo ? 0 : 1];
  if (angulo !== undefined || anim.tresD) {
    const fase3 = POSE_FIJA ?? (activa ? t : 0.5);
    return <Vista3D ejercicio={ejercicio} anim={anim} fase={fase3} grados={angulo ?? anim.tresD!.angulo} elevacion={angulo === undefined ? anim.tresD?.elevacion : undefined} nota={nota} className={className} />;
  }
  const frente = !!anim.frente;
  const fase = POSE_FIJA ?? (activa ? t : 0.5);
  const p = interpolar(completar(anim.a, frente), completar(anim.b, frente), fase);
  const imp = implemento(ejercicio, !!anim.polea);
  if (imp === 'barra' && anim.barraHombros) {
    // Manos sujetando la barra sobre la espalda alta.
    p.cod = [p.hom[0] - 12, p.hom[1] + 20];
    p.man = [p.hom[0] - 4, p.hom[1] + 2];
    p.cod2 = [p.cod[0] + 4, p.cod[1] - 2];
    p.man2 = [p.man[0] + 4, p.man[1] - 2];
  }
  const enganche: Punto =
    anim.poleaEn === 'manos' ? [(p.man[0] + p.man2[0]) / 2, (p.man[1] + p.man2[1]) / 2] : p[anim.poleaEn ?? 'man'];
  // Smith: el riel no se mueve; se fija en la posición media de la barra entre las dos poses.
  const ra = completar(anim.a, frente);
  const rb = completar(anim.b, frente);
  const rielX = anim.barraHombros ? (ra.hom[0] + rb.hom[0]) / 2 - 4 : (ra.man[0] + rb.man[0]) / 2;

  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label={`Animación: ${ejercicio.nombre}`}>
      <line x1="0" y1="189" x2="200" y2="189" stroke="#3f3f46" strokeWidth="2" />
      <EscenaSvg escena={anim.escena} />
      {imp === 'barra' && ejercicio.equipo[0] === 'smith' && (
        // Smith: la barra va guiada por rieles verticales.
        <g stroke="#71717a" strokeLinecap="round">
          <line x1={rielX} y1="6" x2={rielX} y2="189" strokeWidth="4" />
          <line x1={rielX - 8} y1="6" x2={rielX + 8} y2="6" strokeWidth="5" />
        </g>
      )}
      {imp === 'maquina' && anim.palanca && (
        // Brazo de la máquina: del pivote a la agarradera.
        <g>
          <line x1={anim.palanca[0]} y1={anim.palanca[1]} x2={p.man[0]} y2={p.man[1]} stroke="#71717a" strokeWidth="7" strokeLinecap="round" />
          <circle cx={anim.palanca[0]} cy={anim.palanca[1]} r="6" fill="#52525b" />
          {anim.palanca2 && (
            <>
              <line x1={anim.palanca2[0]} y1={anim.palanca2[1]} x2={p.man2[0]} y2={p.man2[1]} stroke="#71717a" strokeWidth="7" strokeLinecap="round" />
              <circle cx={anim.palanca2[0]} cy={anim.palanca2[1]} r="6" fill="#52525b" />
            </>
          )}
        </g>
      )}
      {imp === 'polea' && anim.polea && (
        <g>
          <circle cx={anim.polea[0]} cy={anim.polea[1]} r="5" fill="#71717a" />
          <line x1={anim.polea[0]} y1={anim.polea[1]} x2={enganche[0]} y2={enganche[1]} stroke="#a1a1aa" strokeWidth="1.5" strokeDasharray="3 2" />
          {anim.polea2 && (
            <>
              <circle cx={anim.polea2[0]} cy={anim.polea2[1]} r="5" fill="#71717a" />
              <line x1={anim.polea2[0]} y1={anim.polea2[1]} x2={p.man2[0]} y2={p.man2[1]} stroke="#a1a1aa" strokeWidth="1.5" strokeDasharray="3 2" />
            </>
          )}
        </g>
      )}
      {ejercicio.patron === 'dominada' && (
        // Cojín bajo las rodillas sobre su riel; sube y baja con el cuerpo.
        <g fill="#52525b">
          <rect x={(p.rod[0] + p.rod2[0]) / 2 - 24} y={p.rod[1] + 5} width="48" height="8" rx="3" />
          <rect x={(p.rod[0] + p.rod2[0]) / 2 - 3} y={p.rod[1] + 13} width="6" height={Math.max(0, 189 - p.rod[1] - 13)} />
          <line x1={p.man[0] - 8} y1={p.man[1]} x2={p.man2[0] + 8} y2={p.man2[1]} stroke="#ef4444" strokeWidth="5" strokeLinecap="round" />
        </g>
      )}
      {anim.piernasAtras && (
        <g stroke="#9ca3af" strokeWidth="8" strokeLinecap="round">
          {PIERNAS.map(([x, y]) => <line key={x + y} x1={p[x][0]} y1={p[x][1]} x2={p[y][0]} y2={p[y][1]} />)}
        </g>
      )}
      {frente && (
        <polygon points={[p.hom, p.hom2, p.cad2, p.cad].map((q) => q.join(',')).join(' ')} fill="#e4e4e7" stroke="#e4e4e7" strokeWidth="6" strokeLinejoin="round" />
      )}
      <g stroke={frente ? '#e4e4e7' : '#9ca3af'} strokeWidth={frente ? 8 : 7} strokeLinecap="round">
        {HUESOS_LEJOS.filter(([x, y]) => !anim.piernasAtras || !esPierna(x, y)).map(([x, y]) => <line key={x + y} x1={p[x][0]} y1={p[x][1]} x2={p[y][0]} y2={p[y][1]} />)}
      </g>
      <g stroke="#e4e4e7" strokeWidth="8" strokeLinecap="round">
        {HUESOS.filter(([x, y]) => !anim.piernasAtras || !esPierna(x, y)).map(([x, y]) => <line key={x + y} x1={p[x][0]} y1={p[x][1]} x2={p[y][0]} y2={p[y][1]} />)}
      </g>
      <g stroke="#18181b" strokeWidth="12" strokeLinecap="round">
        {BRAZO.map(([x, y]) => <line key={x + y} x1={p[x][0]} y1={p[x][1]} x2={p[y][0]} y2={p[y][1]} />)}
      </g>
      <g stroke="#e4e4e7" strokeWidth="8" strokeLinecap="round">
        {BRAZO.map(([x, y]) => <line key={x + y} x1={p[x][0]} y1={p[x][1]} x2={p[y][0]} y2={p[y][1]} />)}
      </g>
      <line x1={p.cab[0]} y1={p.cab[1]} x2={frente ? (p.hom[0] + p.hom2[0]) / 2 : p.hom[0]} y2={frente ? (p.hom[1] + p.hom2[1]) / 2 : p.hom[1]}
        stroke="#e4e4e7" strokeWidth="6" strokeLinecap="round" />
      <circle cx={p.cab[0]} cy={p.cab[1]} r="11" fill="#e4e4e7" stroke="#18181b" strokeWidth="3" />
      {imp === 'barra' && (
        <g>
          <circle cx={p.man[0]} cy={p.man[1]} r="13" fill="none" stroke="#ef4444" strokeWidth="4" />
          <circle cx={p.man[0]} cy={p.man[1]} r="3" fill="#ef4444" />
        </g>
      )}
      {['prensa', 'pantorrilla-prensa'].includes(ejercicio.patron) && (
        <rect x="-4" y="-20" width="8" height="40" rx="2" fill="#ef4444" transform={`translate(${p.pie[0] + 4} ${p.pie[1] - 2}) rotate(40)`} />
      )}
      {imp === 'polea' && anim.barraEntreManos && (
        <line x1={p.man[0] - 10} y1={p.man[1]} x2={p.man2[0] + 10} y2={p.man2[1]} stroke="#ef4444" strokeWidth="5" strokeLinecap="round" />
      )}
      {imp === 'polea' && !anim.barraEntreManos && anim.poleaEn !== 'tob2' && (
        <g fill="#ef4444">
          <circle cx={enganche[0]} cy={enganche[1]} r="4" />
          {anim.poleaEn === 'manos' && (
            <>
              <circle cx={p.man[0]} cy={p.man[1]} r="4" />
              <circle cx={p.man2[0]} cy={p.man2[1]} r="4" />
            </>
          )}
          {anim.polea2 && <circle cx={p.man2[0]} cy={p.man2[1]} r="4" />}
        </g>
      )}
      {imp === 'maquina' && !['ext-rodilla', 'curl-femoral', 'curl-femoral-acostado', 'pantorrilla', 'prensa', 'pantorrilla-prensa', 'dominada'].includes(ejercicio.patron) && (
        <g fill="#ef4444">
          <rect x={p.man[0] - 7} y={p.man[1] - 3} width="14" height="6" rx="3" />
          {anim.palanca2 && <rect x={p.man2[0] - 7} y={p.man2[1] - 3} width="14" height="6" rx="3" />}
        </g>
      )}
      {imp === 'mancuerna' && !anim.mancuernaVertical && (
        <g fill="#ef4444">
          <rect x={p.man[0] - 9} y={p.man[1] - 4} width="18" height="8" rx="3" />
          {frente && <rect x={p.man2[0] - 9} y={p.man2[1] - 4} width="18" height="8" rx="3" />}
        </g>
      )}
      {imp === 'mancuerna' && anim.mancuernaVertical && (
        // Agarre martillo: la mancuerna queda parada, pulgares arriba.
        <g fill="#ef4444">
          <rect x={p.man[0] - 4} y={p.man[1] - 11} width="8" height="22" rx="3" />
          {frente && <rect x={p.man2[0] - 4} y={p.man2[1] - 11} width="8" height="22" rx="3" />}
        </g>
      )}
      {['ext-rodilla', 'curl-femoral', 'curl-femoral-acostado'].includes(ejercicio.patron) && (
        <circle cx={p.tob[0]} cy={p.tob[1]} r="6" fill="#ef4444" />
      )}
      {nota && (
        <g>
          <rect x="4" y="4" width={Math.min(192, Math.max(60, nota.length * 7.2 + 14))} height="22" rx="11" fill="#ef4444" />
          <text x="11" y="19.5" fill="#fff" fontSize="12" fontWeight="700" fontFamily="system-ui, sans-serif">{nota}</text>
        </g>
      )}
    </svg>
  );
}

/** Badge rojo con la nota del ejercicio (giro de palmas, agarre…). */
function Nota({ texto }: { texto?: string }) {
  if (!texto) return null;
  return (
    <g>
      <rect x="4" y="4" width={Math.min(192, Math.max(60, texto.length * 7.2 + 14))} height="22" rx="11" fill="#ef4444" />
      <text x="11" y="19.5" fill="#fff" fontSize="12" fontWeight="700" fontFamily="system-ui, sans-serif">{texto}</text>
    </g>
  );
}

const CADENA_1: Articulacion[] = ['hom', 'cod', 'man', 'cad', 'rod', 'tob', 'pie'];
const CADENA_2: Articulacion[] = ['hom2', 'cod2', 'man2', 'cad2', 'rod2', 'tob2', 'pie2'];

/** Ejercicios a una mano: el otro brazo queda libre. */
const esUnaMano = (e: Ejercicio) => /unilateral|una mano/i.test(e.id + ' ' + e.nombre);

/** Poses 3D de la animación (hechas a mano o convertidas del dibujo 2D). */
function poses3D(ejercicio: Ejercicio, anim: Anim): [Pose3, Pose3] {
  if (anim.tresD) return [anim.tresD.a, anim.tresD.b];
  const frente = !!anim.frente;
  const [a, b] = animacion3D(anim.a, anim.b, frente);
  if (anim.barraHombros && implemento(ejercicio, !!anim.polea) === 'barra') {
    // Barra apoyada atrás del cuello: manos abiertas a la altura de los hombros, codos abajo y atrás.
    const hombros = (p: Pose3): Pose3 => {
      const [, y, z] = p.hom;
      return { ...p, man: [-30, y - 2, z - 6], man2: [30, y - 2, z - 6], cod: [-30, y + 22, z - 14], cod2: [30, y + 22, z - 14] };
    };
    return [hombros(a), hombros(b)];
  }
  const imp = implemento(ejercicio, !!anim.polea);
  if (!frente && imp === 'polea' && !anim.polea2 && !anim.poleaEn && !anim.barraEntreManos && !esUnaMano(ejercicio)) {
    // Polea con un solo maneral (remo, jalón de lado…): brazos al frente hacia el maneral, no abiertos.
    // Agarre en V = manos juntas y codos pegados; agarre ancho = manos a la anchura de la barra.
    // Face pull: la cuerda se abre a los lados de la cara con los codos altos y abiertos.
    const ancho = /ancho/i.test(ejercicio.nombre);
    const face = /face/i.test(ejercicio.id);
    const m = face ? 20 : ancho ? 26 : 5;
    const c = face ? 44 : ancho ? 32 : 17;
    const juntas = (p: Pose3): Pose3 => ({ ...p, man: [-m, p.man[1], p.man[2]], man2: [m, p.man2[1], p.man2[2]], cod: [-c, p.cod[1], p.cod[2]], cod2: [c, p.cod2[1], p.cod2[2]] });
    return [juntas(a), juntas(b)];
  }
  if (!frente && (imp === 'barra' || anim.barraEntreManos)) {
    // Con barra las manos van al ancho de hombros (el dibujo de lado no dice qué tan abiertas).
    const ancho = (p: Pose3): Pose3 => ({ ...p, man: [-24, p.man[1], p.man[2]], man2: [24, p.man2[1], p.man2[2]], cod: [-26, p.cod[1], p.cod[2]], cod2: [26, p.cod2[1], p.cod2[2]] });
    return [ancho(a), ancho(b)];
  }
  return [a, b];
}

/** El monito en 3D visto desde `grados`. Sin bancos ni máquinas: solo cuerpo, piso e implemento. */
function Vista3D({ ejercicio, anim, fase, grados, elevacion, nota, className }: {
  ejercicio: Ejercicio; anim: Anim; fase: number; grados: number; elevacion?: number; nota?: string; className?: string;
}) {
  const [pa, pb] = poses3D(ejercicio, anim);
  const q = interpolar3(pa, pb, fase);
  const v = {} as Record<Articulacion, P3>;
  // Un poco desde arriba para que se entienda la profundidad (más si la animación lo pide).
  const elev = elevacion ?? 12;
  for (const k of Object.keys(q) as Articulacion[]) v[k] = proyectar(q[k], grados, elev);
  const prof = (ks: Articulacion[]) => ks.reduce((s, k) => s + v[k][2], 0) / ks.length;
  // El lado más cercano se dibuja encima y en blanco; el lejano detrás y en gris (si hay diferencia clara).
  const d1 = prof(CADENA_1);
  const d2 = prof(CADENA_2);
  const cerca = d1 >= d2 ? CADENA_1 : CADENA_2;
  const lejos = cerca === CADENA_1 ? CADENA_2 : CADENA_1;
  const gris = Math.abs(d1 - d2) > 6 ? '#9ca3af' : '#e4e4e7';
  const huesos = (c: Articulacion[]): [Articulacion, Articulacion][] => [[c[0], c[1]], [c[1], c[2]], [c[3], c[4]], [c[4], c[5]], [c[5], c[6]]];
  const linea = ([x, y]: [Articulacion, Articulacion], color: string, ancho = 8) => (
    <line key={x + y + color + ancho} x1={v[x][0]} y1={v[x][1]} x2={v[y][0]} y2={v[y][1]} stroke={color} strokeWidth={ancho} strokeLinecap="round" />
  );
  const frente = !!anim.frente;
  const imp = implemento(ejercicio, !!anim.polea);
  const p3 = (pt: P3) => proyectar(pt, grados, elev);
  const segmento = (a: P3, b: P3, color: string, ancho: number, key: string) => {
    const [x1, y1] = p3(a);
    const [x2, y2] = p3(b);
    return <line key={key} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={ancho} strokeLinecap="round" />;
  };
  const mas = (a: P3, d: P3): P3 => [a[0] + d[0], a[1] + d[1], a[2] + d[2]];
  const medio = (a: P3, b: P3): P3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const lado = -15;

  // Banco o asiento sencillo (gris) para las escenas que lo tienen; usa la pose inicial para no moverse.
  const mueble: React.ReactNode[] = [];
  if (!['ninguna', 'tapete', 'paralelas', 'barra-dominadas', 'escalon'].includes(anim.escena)) {
    const hom: P3 = [0, (pa.hom[1] + pa.hom2[1]) / 2, (pa.hom[2] + pa.hom2[2]) / 2];
    const cad: P3 = [0, (pa.cad[1] + pa.cad2[1]) / 2, (pa.cad[2] + pa.cad2[2]) / 2];
    const acostado = Math.abs(hom[1] - cad[1]) < 34;
    const desde: P3 = acostado ? [0, hom[1] + 10, hom[2]] : [0, cad[1] + 9, cad[2] - 10];
    const hasta: P3 = [0, cad[1] + 9, cad[2] + (acostado ? 0 : 14)];
    for (const [k, punta] of [['a', desde], ['b', hasta]] as const) {
      mueble.push(segmento(punta, [punta[0], 188, punta[2]], '#52525b', 5, 'pata' + k));
    }
    mueble.push(segmento(desde, hasta, '#52525b', 14, 'asiento'));
  }
  const implementos: React.ReactNode[] = [];
  if (imp === 'mancuerna') {
    const eje: P3 = anim.mancuernaVertical ? [0, 11, 0] : [9, 0, 0];
    for (const m of [q.man, q.man2]) implementos.push(segmento(mas(m, [-eje[0], -eje[1], -eje[2]]), mas(m, eje), '#ef4444', 8, 'mc' + m.join()));
  }
  if (imp === 'barra') {
    const a: P3 = [Math.min(q.man[0], q.man2[0]) - 16, (q.man[1] + q.man2[1]) / 2, (q.man[2] + q.man2[2]) / 2];
    const b: P3 = [Math.max(q.man[0], q.man2[0]) + 16, a[1], a[2]];
    implementos.push(segmento(a, b, '#ef4444', 4, 'barra'));
    const rx = 11 * Math.abs(Math.sin((grados * Math.PI) / 180)) + 2;
    for (const e of [a, b]) {
      const [x, y] = p3(e);
      implementos.push(<ellipse key={'disco' + e[0]} cx={x} cy={y} rx={rx} ry="12" fill="none" stroke="#ef4444" strokeWidth="3" />);
    }
  }
  if (imp === 'polea' && anim.polea) {
    const ancla = punto3D(anim.polea, frente);
    const unManeral = !anim.poleaEn && !frente && !esUnaMano(ejercicio);
    const destino = anim.poleaEn === 'manos' || unManeral ? medio(q.man, q.man2) : anim.poleaEn === 'tob2' ? q.tob2 : q.man;
    const [ax, ay] = p3(ancla);
    // Torre de la polea (si no está arriba de la cabeza): poste gris del piso hasta arriba, detrás del ancla.
    if (ancla[1] > 20) {
      const poste: P3 = [ancla[0], 0, ancla[2] + (frente ? -8 : 8)];
      mueble.push(segmento([poste[0], 24, poste[2]], [poste[0], 188, poste[2]], '#52525b', 9, 'torre'));
      mueble.push(segmento(poste.map((v, i) => (i === 1 ? ancla[1] : v)) as P3, ancla, '#52525b', 4, 'brazo-polea'));
    }
    implementos.push(<circle key="polea" cx={ax} cy={ay} r="5" fill="#71717a" />);
    implementos.push(<line key="cable" x1={ax} y1={ay} x2={p3(destino)[0]} y2={p3(destino)[1]} stroke="#a1a1aa" strokeWidth="1.5" strokeDasharray="3 2" />);
    if (anim.polea2) {
      const ancla2 = punto3D(anim.polea2, frente);
      const [bx, by] = p3(ancla2);
      implementos.push(<circle key="polea2" cx={bx} cy={by} r="5" fill="#71717a" />);
      implementos.push(<line key="cable2" x1={bx} y1={by} x2={p3(q.man2)[0]} y2={p3(q.man2)[1]} stroke="#a1a1aa" strokeWidth="1.5" strokeDasharray="3 2" />);
    }
    if (anim.barraEntreManos || unManeral) {
      const extra = /ancho/i.test(ejercicio.nombre) || anim.barraEntreManos ? 8 : /face/i.test(ejercicio.id) ? -6 : 3;
      implementos.push(segmento(mas(q.man, [-extra, 0, 0]), mas(q.man2, [extra, 0, 0]), '#ef4444', 5, 'barra-polea'));
    }
    else implementos.push(<circle key="agarre" cx={p3(destino)[0]} cy={p3(destino)[1]} r="4" fill="#ef4444" />);
  }
  if (imp === 'maquina') {
    if (anim.palanca) {
      const piv = punto3D(anim.palanca, frente, lado);
      implementos.push(segmento(piv, q.man, '#71717a', 7, 'palanca'));
      if (anim.palanca2) implementos.push(segmento(punto3D(anim.palanca2, frente, -lado), q.man2, '#71717a', 7, 'palanca2'));
    }
    if (['prensa', 'pantorrilla-prensa'].includes(ejercicio.patron)) {
      implementos.push(segmento(mas(q.pie, [-6, 0, 0]), mas(q.pie2, [6, 0, 0]), '#ef4444', 8, 'plataforma'));
    } else if (['ext-rodilla', 'curl-femoral', 'curl-femoral-acostado'].includes(ejercicio.patron)) {
      implementos.push(segmento(mas(q.tob, [-4, 0, 0]), mas(q.tob2, [4, 0, 0]), '#ef4444', 8, 'rodillo'));
    } else if (ejercicio.patron === 'dominada') {
      implementos.push(segmento(mas(q.man, [-8, 0, 0]), mas(q.man2, [8, 0, 0]), '#ef4444', 5, 'barra-dom'));
    } else if (!['pantorrilla'].includes(ejercicio.patron)) {
      for (const m of [q.man, q.man2]) implementos.push(<circle key={'agarre' + m.join()} cx={p3(m)[0]} cy={p3(m)[1]} r="4" fill="#ef4444" />);
    }
  }

  const torso = [v.hom, v.hom2, v.cad2, v.cad].map((k) => `${k[0]},${k[1]}`).join(' ');
  const cuello = [(v.hom[0] + v.hom2[0]) / 2, (v.hom[1] + v.hom2[1]) / 2];
  const brazoCerca: [Articulacion, Articulacion][] = [[cerca[0], cerca[1]], [cerca[1], cerca[2]]];
  // Si la cabeza queda detrás del tronco (p. ej. inclinado visto de espaldas), se dibuja antes para que la tape.
  const cabezaAtras = v.cab[2] < prof(['hom', 'hom2', 'cad', 'cad2']) - 15;
  const cabeza = (
    <g>
      <line x1={v.cab[0]} y1={v.cab[1]} x2={cuello[0]} y2={cuello[1]} stroke="#e4e4e7" strokeWidth="6" strokeLinecap="round" />
      <circle cx={v.cab[0]} cy={v.cab[1]} r="11" fill="#e4e4e7" stroke="#18181b" strokeWidth="3" />
    </g>
  );
  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label={`Animación 3D: ${ejercicio.nombre}`}>
      <ellipse cx="100" cy={140 + 48 * Math.cos((elev * Math.PI) / 180)} rx="80" ry={6 + 40 * Math.sin((elev * Math.PI) / 180)} fill="#27272a" />
      {mueble}
      {cabezaAtras && cabeza}
      {huesos(lejos).map((h) => linea(h, gris))}
      <polygon points={torso} fill="#e4e4e7" stroke="#e4e4e7" strokeWidth="6" strokeLinejoin="round" />
      {/* Grosor del tronco: así no se ve plano desde ningún ángulo. */}
      <line x1={cuello[0]} y1={cuello[1] + 6} x2={(v.cad[0] + v.cad2[0]) / 2} y2={(v.cad[1] + v.cad2[1]) / 2} stroke="#e4e4e7" strokeWidth="20" strokeLinecap="round" />
      {huesos(cerca).slice(2).map((h) => linea(h, '#e4e4e7'))}
      {brazoCerca.map((h) => linea(h, '#18181b', 12))}
      {brazoCerca.map((h) => linea(h, '#e4e4e7'))}
      {!cabezaAtras && cabeza}
      {implementos}
      <Nota texto={nota} />
    </svg>
  );
}
