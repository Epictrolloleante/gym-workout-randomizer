import { useEffect, useState } from 'react';
import type { Ejercicio } from '../data/tipos';
import { ANIMACIONES, type Articulacion, type Escena, type Pose, type Punto } from './poses';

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

export function Animacion({ ejercicio, activa = true, className }: { ejercicio: Ejercicio; activa?: boolean; className?: string }) {
  // Respaldo por si llega un patrón desconocido (datos viejos): mejor un monito quieto que una pantalla en blanco.
  const anim = ANIMACIONES[ejercicio.patron] ?? ANIMACIONES.encogimiento;
  const [t, subiendoAnim] = useFase(activa && POSE_FIJA === null);
  const subiendo = POSE_FIJA !== null ? POSE_FIJA < 0.5 : subiendoAnim;
  const nota = ejercicio.notas?.[subiendo ? 0 : 1];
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
