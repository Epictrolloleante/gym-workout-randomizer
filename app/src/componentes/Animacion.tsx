import { useEffect, useState } from 'react';
import type { Ejercicio } from '../data/tipos';
import { ANIMACIONES, type Animacion as Anim, type Articulacion, type Escena, type Pose, type Punto } from './poses';
import { animacion3D, barraVertical, codoPress, codoSeguro, interpolar3, limitarCodos, proyectar, punto3D, type P3, type Pose3 } from './tresd';
import { COLOR_IMPLEMENTO, Cuerpo } from './cuerpo';

const PERIODO_MS = 2400;

/** Depuración: ?pose=0 o ?pose=1 congela la animación en la pose inicial o final. */
const POSE_FIJA = (() => {
  const v = new URLSearchParams(location.search).get('pose');
  return v === null ? null : Math.min(1, Math.max(0, Number(v)));
})();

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
    case 'asiento-pantorrilla':
      // Asiento sin respaldo y escalón para las puntas de los pies.
      return <g fill={c}><rect x="62" y="136" width="50" height="8" rx="3" /><rect x="84" y="144" width="6" height="44" /><rect x="130" y="167" width="24" height="22" rx="2" /></g>;
    case 'banco':
      return <g fill={c}><rect x="28" y="152" width="104" height="8" rx="3" /><rect x="40" y="160" width="6" height="28" /><rect x="114" y="160" width="6" height="28" /></g>;
    case 'banco-inclinado':
      return <g fill={c}><path d="M48 104 L58 98 L116 150 L106 156z" /><rect x="100" y="152" width="24" height="8" rx="3" /><rect x="104" y="160" width="6" height="28" /></g>;
    case 'banco-hip':
      return <g fill={c}><rect x="18" y="130" width="50" height="8" rx="3" /><rect x="22" y="138" width="40" height="50" rx="2" opacity="0.6" /></g>;
    case 'maquina-abdomen':
      return <g fill={c}><rect x="66" y="136" width="58" height="8" rx="3" /><rect x="84" y="52" width="8" height="88" rx="3" /><rect x="92" y="144" width="6" height="44" /><path d="M88 56 L118 70 L116 76 L86 62z" opacity="0.8" /></g>;
    case 'prensa':
      // Prensa 45°: respaldo reclinado con asiento bajo, riel diagonal y marco.
      return (
        <g fill={c} stroke={c}>
          <line x1="24" y1="112" x2="78" y2="157" strokeWidth="9" strokeLinecap="round" />
          <line x1="78" y1="157" x2="98" y2="157" strokeWidth="7" strokeLinecap="round" />
          <rect x="78" y="160" width="7" height="29" stroke="none" />
          <line x1="34" y1="122" x2="40" y2="189" strokeWidth="5" />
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
      return <g fill={c}><rect x="78" y="44" width="44" height="90" rx="4" opacity="0.6" /><rect x="70" y="134" width="60" height="9" rx="3" /><rect x="96" y="143" width="8" height="45" /></g>;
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
  const defecto3D = anim.tresD ?? anim.vista3D;
  if (angulo !== undefined || defecto3D) {
    const fase3 = POSE_FIJA ?? (activa ? t : 0.5);
    return <Vista3D ejercicio={ejercicio} anim={anim} fase={fase3} subiendo={subiendo} grados={angulo ?? defecto3D!.angulo} elevacion={angulo === undefined ? defecto3D?.elevacion : undefined} nota={nota} className={className} />;
  }
  const frente = !!anim.frente;
  const fase = POSE_FIJA ?? (activa ? t : 0.5);
  // El cuerpo sale del monito 3D visto exactamente de lado (o de frente): así es igual en todas las vistas.
  const [pa3, pb3] = poses3D(ejercicio, anim);
  const q3 = interpolarEj(ejercicio, pa3, pb3, fase);
  const GRADOS = frente ? 0 : 86;
  const ELEV = frente ? 0 : 5;
  const p = {} as Record<Articulacion, Punto>;
  for (const k of Object.keys(q3) as Articulacion[]) {
    const r = proyectar(q3[k], GRADOS, ELEV);
    p[k] = [r[0], r[1]];
  }
  const imp = implemento(ejercicio, !!anim.polea);
  const enganche: Punto =
    anim.poleaEn === 'manos' ? [(p.man[0] + p.man2[0]) / 2, (p.man[1] + p.man2[1]) / 2] : p[anim.poleaEn ?? 'man'];
  // Smith: el riel no se mueve; se fija en la posición media de la barra entre las dos poses.
  const ra = completar(anim.a, frente);
  const rb = completar(anim.b, frente);
  // El riel va donde realmente pasa la barra (pose 3D ya corregida), así nunca se sale de él.
  const xProy = (pt: P3) => proyectar(pt, GRADOS, ELEV)[0];
  // Máquinas de pierna: rodillo junto al tobillo, del lado que empuja (enfrente en extensiones, detrás en curl).
  const palancaPierna: Punto | null = (() => {
    if (!['ext-rodilla', 'curl-femoral', 'curl-femoral-acostado'].includes(ejercicio.patron)) return null;
    const d = [p.tob[0] - p.rod[0], p.tob[1] - p.rod[1]];
    const L = Math.hypot(d[0], d[1]) || 1;
    const s = ejercicio.patron === 'curl-femoral' ? 1 : -1;
    return [p.tob[0] - (d[0] / L) * 3 + s * (-d[1] / L) * 6, p.tob[1] - (d[1] / L) * 3 + s * (d[0] / L) * 6];
  })();
  const rielX = anim.barraHombros ? (ra.hom[0] + rb.hom[0]) / 2 - 4 : (xProy(pa3.man) + xProy(pb3.man)) / 2;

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
          <line x1={p.man[0] - 8} y1={p.man[1]} x2={p.man2[0] + 8} y2={p.man2[1]} stroke={COLOR_IMPLEMENTO} strokeWidth="5" strokeLinecap="round" />
        </g>
      )}
      {anim.torre !== undefined && (
        // Torre de la polea: poste del piso hacia arriba, de donde se sostiene con las manos.
        <line x1={anim.torre} y1="30" x2={anim.torre} y2="189" stroke="#52525b" strokeWidth="8" strokeLinecap="round" />
      )}
      {palancaPierna && (
        // Brazo de la máquina: gira en la rodilla y empuja con el rodillo en el tobillo.
        <g stroke="#71717a" strokeLinecap="round">
          <line x1={p.rod[0]} y1={p.rod[1]} x2={palancaPierna[0]} y2={palancaPierna[1]} strokeWidth="5" />
          <circle cx={p.rod[0]} cy={p.rod[1]} r="4" fill="#52525b" stroke="none" />
        </g>
      )}
      {ejercicio.patron === 'pajaros-maquina' && (
        // Brazos de la máquina que bajan del marco hasta cada agarradera.
        <g stroke="#71717a" strokeWidth="5" strokeLinecap="round">
          <line x1={p.man[0]} y1="34" x2={p.man[0]} y2={p.man[1] - 9} />
          <line x1={p.man2[0]} y1="34" x2={p.man2[0]} y2={p.man2[1] - 9} />
        </g>
      )}
      <Cuerpo q={q3} grados={GRADOS} elev={ELEV} primarios={ejercicio.primarios} secundarios={ejercicio.secundarios} intensidad={fase} />
      {ejercicio.patron === 'pajaros-maquina' && (
        <g fill={COLOR_IMPLEMENTO}>
          <rect x={p.man[0] - 3.5} y={p.man[1] - 10} width="7" height="20" rx="3" />
          <rect x={p.man2[0] - 3.5} y={p.man2[1] - 10} width="7" height="20" rx="3" />
        </g>
      )}
      {['abduccion', 'aduccion'].includes(ejercicio.patron) && (
        // Cojines en las rodillas: por fuera (abductores) o por dentro (aductores).
        <g fill={COLOR_IMPLEMENTO}>
          {[[p.rod, -1], [p.rod2, 1]].map(([r, lado], i) => {
            const [x, y] = r as Punto;
            const dx = (ejercicio.patron === 'abduccion' ? 9 : -9) * (lado as number);
            return <rect key={i} x={x + dx - 3.5} y={y - 14} width="7" height="22" rx="3" />;
          })}
        </g>
      )}
      {ejercicio.patron === 'pantorrilla-sentado' && (
        // Cojín de la máquina sobre los muslos, junto a las rodillas.
        <rect x={p.rod[0] - 16} y={p.rod[1] - 12} width="20" height="7" rx="3" fill={COLOR_IMPLEMENTO} />
      )}
      {imp === 'barra' && ejercicio.patron === 'peso-muerto' && (
        <g>
          <circle cx={p.man[0]} cy={p.man[1]} r="20" fill="none" stroke={COLOR_IMPLEMENTO} strokeWidth="4" />
          <circle cx={p.man[0]} cy={p.man[1]} r="3" fill={COLOR_IMPLEMENTO} />
        </g>
      )}
      {imp === 'barra' && ejercicio.patron !== 'peso-muerto' && (
        <g>
          <circle cx={p.man[0]} cy={p.man[1]} r="13" fill="none" stroke={COLOR_IMPLEMENTO} strokeWidth="4" />
          <circle cx={p.man[0]} cy={p.man[1]} r="3" fill={COLOR_IMPLEMENTO} />
        </g>
      )}
      {['prensa', 'pantorrilla-prensa'].includes(ejercicio.patron) && (
        // Riel diagonal por donde pasa la plataforma (sale de las poses reales) y la plataforma
        // perpendicular a él, bajo las plantas.
        (() => {
          const pl = (q: Pose3): Punto => {
            const a = proyectar(q.tob, GRADOS, ELEV), b = proyectar(q.pie, GRADOS, ELEV);
            return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          };
          const A = pl(pa3), B = pl(pb3), C: Punto = [(p.tob[0] + p.pie[0]) / 2, (p.tob[1] + p.pie[1]) / 2];
          let u: Punto = [B[0] - A[0], B[1] - A[1]];
          const L = Math.hypot(u[0], u[1]) || 1;
          u = L > 4 ? [u[0] / L, u[1] / L] : [Math.SQRT1_2, -Math.SQRT1_2];
          const n: Punto = [-u[1], u[0]]; // hacia abajo-derecha: detrás de la plataforma
          const o = 13;
          // Normal: pies al centro de la plataforma; pies altos: pies en la parte de arriba.
          const alto = /altos/.test(ejercicio.id) ? 11 : 2;
          const r0: Punto = [A[0] - u[0] * 30 + n[0] * o, A[1] - u[1] * 30 + n[1] * o];
          const r1: Punto = [B[0] + u[0] * 34 + n[0] * o, B[1] + u[1] * 34 + n[1] * o];
          const ang = (Math.atan2(u[1], u[0]) * 180) / Math.PI;
          return (
            <g>
              <g stroke="#52525b" strokeLinecap="round">
                <line x1={r0[0]} y1={r0[1]} x2={r1[0]} y2={r1[1]} strokeWidth="5" />
                <line x1={r0[0]} y1={r0[1]} x2={r0[0]} y2="189" strokeWidth="5" />
                <line x1={r1[0]} y1={r1[1]} x2={r1[0]} y2="189" strokeWidth="5" />
                <line x1={C[0] + u[0] * 6 + n[0] * alto} y1={C[1] + u[1] * 6 + n[1] * alto} x2={C[0] + u[0] * 6 + n[0] * o} y2={C[1] + u[1] * 6 + n[1] * o} strokeWidth="6" />
              </g>
              <rect x="-2.5" y="-20" width="5" height="40" rx="2" fill={COLOR_IMPLEMENTO}
                transform={`translate(${C[0] + u[0] * 4 + n[0] * alto} ${C[1] + u[1] * 4 + n[1] * alto}) rotate(${ang})`} />
            </g>
          );
        })()
      )}
      {imp === 'polea' && anim.barraEntreManos && (
        <line x1={p.man[0] - 10} y1={p.man[1]} x2={p.man2[0] + 10} y2={p.man2[1]} stroke={COLOR_IMPLEMENTO} strokeWidth="5" strokeLinecap="round" />
      )}
      {imp === 'polea' && !anim.barraEntreManos && anim.poleaEn !== 'tob2' && (
        <g fill={COLOR_IMPLEMENTO}>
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
      {imp === 'maquina' && !['ext-rodilla', 'curl-femoral', 'curl-femoral-acostado', 'pantorrilla', 'pantorrilla-sentado', 'prensa', 'pantorrilla-prensa', 'dominada', 'pajaros-maquina'].includes(ejercicio.patron) && (
        <g fill={COLOR_IMPLEMENTO}>
          <rect x={p.man[0] - 7} y={p.man[1] - 3} width="14" height="6" rx="3" />
          {anim.palanca2 && <rect x={p.man2[0] - 7} y={p.man2[1] - 3} width="14" height="6" rx="3" />}
        </g>
      )}
      {imp === 'mancuerna' && !anim.mancuernaVertical && (
        <g fill={COLOR_IMPLEMENTO}>
          <rect x={p.man[0] - 9} y={p.man[1] - 4} width="18" height="8" rx="3" />
          {frente && <rect x={p.man2[0] - 9} y={p.man2[1] - 4} width="18" height="8" rx="3" />}
        </g>
      )}
      {imp === 'mancuerna' && anim.mancuernaVertical && (
        // Agarre martillo: la mancuerna queda parada, pulgares arriba.
        <g fill={COLOR_IMPLEMENTO}>
          <rect x={p.man[0] - 4} y={p.man[1] - 11} width="8" height="22" rx="3" />
          {frente && <rect x={p.man2[0] - 4} y={p.man2[1] - 11} width="8" height="22" rx="3" />}
        </g>
      )}
      {palancaPierna && <circle cx={palancaPierna[0]} cy={palancaPierna[1]} r="6" fill={COLOR_IMPLEMENTO} />}
      {ejercicio.patron === 'curl-femoral' && (
        // Cojín que sujeta los muslos arriba de las rodillas.
        <rect x={p.rod[0] - 22} y={p.rod[1] - 13} width="20" height="7" rx="3" fill={COLOR_IMPLEMENTO} />
      )}
      <Flecha ejercicio={ejercicio} pa={pa3} pb={pb3} grados={GRADOS} elev={ELEV} haciaB={subiendo} />
      {nota && (
        <g>
          <rect x="4" y="4" width={Math.min(192, Math.max(60, nota.length * 7.2 + 14))} height="22" rx="11" fill="#ef4444" />
          <text x="11" y="19.5" fill="#fff" fontSize="12" fontWeight="700" fontFamily="system-ui, sans-serif">{nota}</text>
        </g>
      )}
    </svg>
  );
}

/**
 * Flecha que indica la dirección del movimiento: sigue la trayectoria real del punto que más se
 * mueve (mano, pie, cadera…), un poco separada del cuerpo, con la punta hacia donde va ahora.
 */
function Flecha({ ejercicio, pa, pb, grados, elev, haciaB }: {
  ejercicio: Ejercicio; pa: Pose3; pb: Pose3; grados: number; elev: number; haciaB: boolean;
}) {
  const pr = (pt: P3): Punto => { const r = proyectar(pt, grados, elev); return [r[0], r[1]]; };
  // En abductores/aductores lo que importa son las rodillas (los pies casi no se ven al ras del piso).
  const candidatos: Articulacion[] = ['abduccion', 'aduccion'].includes(ejercicio.patron) ? ['rod'] : ['man', 'man2', 'tob', 'tob2', 'pie', 'cad', 'hom', 'rod'];
  let mejor: Articulacion = 'man';
  let mov = 0;
  for (const k of candidatos) {
    const a = pr(pa[k]), b = pr(pb[k]);
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d > mov + 3) { mov = d; mejor = k; }
  }
  if (mov < 9) return null; // isométricos (plancha): sin flecha
  const N = 10;
  const pts: Punto[] = [];
  for (let i = 0; i <= N; i++) pts.push(pr(interpolarEj(ejercicio, pa, pb, i / N)[mejor]));
  // Se separa hacia afuera del cuerpo (lejos del centro entre hombros y cadera).
  const centro = pr(pa.cad);
  const hom = pr(pa.hom);
  const cx = (centro[0] + hom[0]) / 2, cy = (centro[1] + hom[1]) / 2;
  const a = pts[0], b = pts[N];
  let nx = -(b[1] - a[1]), ny = b[0] - a[0];
  const ln = Math.hypot(nx, ny) || 1;
  nx /= ln; ny /= ln;
  const medio = pts[N / 2];
  if ((medio[0] - cx) * nx + (medio[1] - cy) * ny < 0) { nx = -nx; ny = -ny; }
  const sep = 11;
  const tramo = pts.slice(1, N).map(([x, y]) => [x + nx * sep, y + ny * sep] as Punto);
  const camino = haciaB ? tramo : [...tramo].reverse();
  const fin = camino[camino.length - 1], previo = camino[camino.length - 2];
  const ang = Math.atan2(fin[1] - previo[1], fin[0] - previo[0]);
  const punta = (da: number): string => `${(fin[0] - 7 * Math.cos(ang + da)).toFixed(1)},${(fin[1] - 7 * Math.sin(ang + da)).toFixed(1)}`;
  return (
    <g opacity="0.9" pointerEvents="none">
      <polyline points={camino.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')} fill="none" stroke="#facc15" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <polygon points={`${fin[0].toFixed(1)},${fin[1].toFixed(1)} ${punta(0.45)} ${punta(-0.45)}`} fill="#facc15" />
    </g>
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


/** Ejercicios a una mano: el otro brazo queda libre. */
const esUnaMano = (e: Ejercicio) => /una mano|un brazo|alterno/i.test(e.id + ' ' + e.nombre) || (/unilateral/.test(e.id) && !/pierna|extension|femoral|prensa/.test(e.id));
/** Máquinas de pierna a una pierna: la otra pierna se queda quieta. */
const esUnaPierna = (e: Ejercicio) => /una pierna/i.test(e.nombre) && ['ext-rodilla', 'curl-femoral', 'curl-femoral-acostado', 'prensa'].includes(e.patron);

/** El brazo que no trabaja descansa colgando a lo largo del torso (o del cuerpo, si está acostado). */
function brazoLibre(p: Pose3): Pose3 {
  const d = [p.cad2[0] - p.hom2[0], p.cad2[1] - p.hom2[1], p.cad2[2] - p.hom2[2]];
  const L = Math.hypot(d[0], d[1], d[2]) || 1;
  const u = d.map((v) => v / L);
  const cod2: P3 = [p.hom2[0] + u[0] * 28 + 5, p.hom2[1] + u[1] * 28, p.hom2[2] + u[2] * 28];
  const man2: P3 = [cod2[0] + u[0] * 26 + 1, cod2[1] + u[1] * 26, cod2[2] + u[2] * 26 + 3];
  return { ...p, cod2, man2 };
}

/** Poses 3D de la animación (hechas a mano o convertidas del dibujo 2D). */
/**
 * Máximo que se abre el codo respecto al torso en ejercicios de pecho (por seguridad del hombro).
 * Press: ~45°; agarre cerrado: codos pegados; aperturas y cruces: algo más abiertas, pero siempre
 * por debajo del hombro.
 */
function limiteCodo(ej: Ejercicio): number | null {
  if (['press-horizontal', 'press-declinado', 'press-inclinado'].includes(ej.patron)) return /cerrad/i.test(ej.id + ej.nombre) ? 20 : 45;
  if (['apertura-banco', 'apertura-inclinada'].includes(ej.patron)) return 78;
  if (['apertura', 'cruce-polea', 'cruce-polea-baja', 'cruce-polea-alta'].includes(ej.patron)) return 65;
  if (ej.patron === 'apertura-maquina') return 75;
  return null;
}

/** Pose intermedia; en ejercicios de pecho el codo nunca pasa del límite seguro en ningún cuadro. */
// Exportada también para `scripts/exportar-poses3d.mjs` (modelo realista en Blender).
// oxlint-disable-next-line react/only-export-components
export function interpolarEj(ejercicio: Ejercicio, a: Pose3, b: Pose3, t: number): Pose3 {
  const q = interpolar3(a, b, t);
  const limite = limiteCodo(ejercicio);
  if (limite === null) return q;
  // Press: dirección fija del codo (estable); aperturas/cruces: solo se corrige si se pasa.
  if (['press-horizontal', 'press-declinado', 'press-inclinado'].includes(ejercicio.patron)) return codoPress(q, limite - 5);
  // Aperturas con mancuernas: poses calculadas a mano con el codo fijo; el arco ya es correcto y
  // corregir cuadro por cuadro lo hacía tambalear a media repetición.
  if (['apertura-banco', 'apertura-inclinada'].includes(ejercicio.patron)) return q;
  return codoSeguro(q, limite);
}

// oxlint-disable-next-line react/only-export-components
export function poses3D(ejercicio: Ejercicio, anim: Anim): [Pose3, Pose3] {
  let [a, b] = poses3DBase(ejercicio, anim);
  const limite = limiteCodo(ejercicio);
  // Las poses hechas en 3D ya respetan el límite (y moverlas rompería la flexión constante del codo).
  if (limite !== null && !anim.tresD) {
    [a, b] = limitarCodos(a, b, limite);
    if (!anim.frente && implemento(ejercicio, !!anim.polea) === 'barra') {
      // Con barra las manos siguen al ancho de la barra.
      const barra = (p: Pose3): Pose3 => ({ ...p, man: [-21, p.man[1], p.man[2]], man2: [21, p.man2[1], p.man2[2]] });
      [a, b] = [barra(a), barra(b)];
    }
    // Press con peso libre o Smith: la barra/mancuerna sube en vertical, no perpendicular al pecho ni en arco.
    if (['press-horizontal', 'press-declinado', 'press-inclinado'].includes(ejercicio.patron) && implemento(ejercicio, !!anim.polea) !== 'maquina') {
      [a, b] = barraVertical(a, b);
    }
  }
  if (!anim.frente && !anim.tresD && esUnaMano(ejercicio)) return [brazoLibre(a), brazoLibre(b)];
  if (esUnaPierna(ejercicio)) return [a, { ...b, rod2: a.rod2, tob2: a.tob2, pie2: a.pie2 }];
  return [a, b];
}

function poses3DBase(ejercicio: Ejercicio, anim: Anim): [Pose3, Pose3] {
  if (anim.tresD) return [anim.tresD.a, anim.tresD.b];
  const frente = !!anim.frente;
  const [a, b] = animacion3D(anim.a, anim.b, frente, ejercicio.patron === 'sentadilla-sumo');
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
function Vista3D({ ejercicio, anim, fase, subiendo = true, grados, elevacion, nota, className }: {
  ejercicio: Ejercicio; anim: Anim; fase: number; subiendo?: boolean; grados: number; elevacion?: number; nota?: string; className?: string;
}) {
  const [pa, pb] = poses3D(ejercicio, anim);
  const q = interpolarEj(ejercicio, pa, pb, fase);
  // Un poco desde arriba para que se entienda la profundidad (más si la animación lo pide).
  const elev = elevacion ?? 12;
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
    if (acostado) {
      // Banco como tabla ancha bajo la espalda (desde la cabeza hasta la cadera): se lee desde arriba.
      const cab: P3 = [0, pa.cab[1] + 12, pa.cab[2] - 8];
      const pies: P3 = [0, hasta[1], (pa.rod[2] + hasta[2]) / 2];
      const esquinas = [[-28, cab], [28, cab], [28, pies], [-28, pies]].map(([x, pt]) => p3([x as number, (pt as P3)[1], (pt as P3)[2]]));
      mueble.push(<polygon key="tabla" points={esquinas.map((e) => `${e[0]},${e[1]}`).join(' ')} fill="#71717a" opacity="0.8" />);
    } else {
      mueble.push(segmento(desde, hasta, '#52525b', 14, 'asiento'));
    }
  }
  const implementos: React.ReactNode[] = [];
  if (imp === 'mancuerna') {
    const eje: P3 = anim.ejeMancuerna ?? (anim.mancuernaVertical ? [0, 11, 0] : [9, 0, 0]);
    for (const m of esUnaMano(ejercicio) ? [q.man] : [q.man, q.man2]) implementos.push(segmento(mas(m, [-eje[0], -eje[1], -eje[2]]), mas(m, eje), COLOR_IMPLEMENTO, 8, 'mc' + m.join()));
  }
  if (imp === 'barra') {
    const a: P3 = [Math.min(q.man[0], q.man2[0]) - 16, (q.man[1] + q.man2[1]) / 2, (q.man[2] + q.man2[2]) / 2];
    const b: P3 = [Math.max(q.man[0], q.man2[0]) + 16, a[1], a[2]];
    implementos.push(segmento(a, b, COLOR_IMPLEMENTO, 4, 'barra'));
    const rx = 11 * Math.abs(Math.sin((grados * Math.PI) / 180)) + 2;
    for (const e of [a, b]) {
      const [x, y] = p3(e);
      implementos.push(<ellipse key={'disco' + e[0]} cx={x} cy={y} rx={rx} ry="12" fill="none" stroke={COLOR_IMPLEMENTO} strokeWidth="3" />);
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
      implementos.push(<circle key="agarre2" cx={p3(q.man2)[0]} cy={p3(q.man2)[1]} r="4" fill={COLOR_IMPLEMENTO} />);
    }
    if (anim.barraEntreManos || unManeral) {
      const extra = /ancho/i.test(ejercicio.nombre) || anim.barraEntreManos ? 8 : /face/i.test(ejercicio.id) ? -6 : 3;
      implementos.push(segmento(mas(q.man, [-extra, 0, 0]), mas(q.man2, [extra, 0, 0]), COLOR_IMPLEMENTO, 5, 'barra-polea'));
    }
    else implementos.push(<circle key="agarre" cx={p3(destino)[0]} cy={p3(destino)[1]} r="4" fill={COLOR_IMPLEMENTO} />);
  }
  if (imp === 'maquina') {
    if (anim.palanca) {
      const piv = punto3D(anim.palanca, frente, lado);
      implementos.push(segmento(piv, q.man, '#71717a', 7, 'palanca'));
      if (anim.palanca2) implementos.push(segmento(punto3D(anim.palanca2, frente, -lado), q.man2, '#71717a', 7, 'palanca2'));
    }
    if (['prensa', 'pantorrilla-prensa'].includes(ejercicio.patron)) {
      implementos.push(segmento(mas(q.pie, [-6, 0, 0]), mas(q.pie2, [6, 0, 0]), COLOR_IMPLEMENTO, 8, 'plataforma'));
    } else if (['ext-rodilla', 'curl-femoral', 'curl-femoral-acostado'].includes(ejercicio.patron)) {
      implementos.push(segmento(mas(q.tob, [-4, 0, 0]), mas(q.tob2, [4, 0, 0]), COLOR_IMPLEMENTO, 8, 'rodillo'));
    } else if (ejercicio.patron === 'apertura-maquina') {
      // Peck deck de agarraderas: cada brazo de la máquina baja del marco hasta una agarradera vertical.
      for (const m of [q.man, q.man2]) {
        mueble.push(segmento([m[0], 34, m[2] - 6], m, '#71717a', 5, 'brazo-peck' + m[0]));
        implementos.push(segmento(mas(m, [0, -9, 0]), mas(m, [0, 9, 0]), COLOR_IMPLEMENTO, 7, 'agarre-peck' + m[0]));
      }
    } else if (ejercicio.patron === 'dominada') {
      implementos.push(segmento(mas(q.man, [-8, 0, 0]), mas(q.man2, [8, 0, 0]), COLOR_IMPLEMENTO, 5, 'barra-dom'));
    } else if (!['pantorrilla'].includes(ejercicio.patron)) {
      for (const m of [q.man, q.man2]) implementos.push(<circle key={'agarre' + m.join()} cx={p3(m)[0]} cy={p3(m)[1]} r="4" fill={COLOR_IMPLEMENTO} />);
    }
  }

  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label={`Animación 3D: ${ejercicio.nombre}`}>
      <ellipse cx="100" cy={140 + 48 * Math.cos((elev * Math.PI) / 180)} rx="80" ry={6 + 40 * Math.sin((elev * Math.PI) / 180)} fill="#27272a" />
      {mueble}
      <Cuerpo q={q} grados={grados} elev={elev} primarios={ejercicio.primarios} secundarios={ejercicio.secundarios} intensidad={fase} />
      {implementos}
      <Flecha ejercicio={ejercicio} pa={pa} pb={pb} grados={grados} elev={elev} haciaB={subiendo} />
      <Nota texto={nota} />
    </svg>
  );
}
