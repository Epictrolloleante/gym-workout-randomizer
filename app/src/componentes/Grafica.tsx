import { useState } from 'react';
import { diasEntreFechas, type Punto } from '../salud';

export interface Serie {
  nombre: string;
  color: string;
  puntos: Punto[];
}

const W = 320;
const H = 180;
const M = { izq: 34, der: 10, arr: 12, aba: 22 };
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fechaCorta = (f: string) => `${Number(f.slice(8))} ${MESES[Number(f.slice(5, 7)) - 1]}`;

/** Escala "bonita" para el eje Y: pasos de 1, 2, 5, 10… */
function ticks(min: number, max: number, n = 4): number[] {
  const crudo = (max - min) / n || 1;
  const pot = 10 ** Math.floor(Math.log10(crudo));
  const paso = [1, 2, 2.5, 5, 10].map((k) => k * pot).find((k) => k >= crudo) ?? crudo;
  const desde = Math.floor(min / paso) * paso;
  const hasta = Math.ceil(max / paso) * paso;
  const r: number[] = [];
  for (let v = desde; v <= hasta + paso * 0.001; v += paso) r.push(Math.round(v * 100) / 100);
  return r;
}

/** Gráfica de líneas por fecha. Toca un punto para ver su valor. */
export function Grafica({ series, unidad, meta, decimales = 1 }: { series: Serie[]; unidad: string; meta?: number; decimales?: number }) {
  const [sel, setSel] = useState<{ s: number; i: number } | null>(null);
  const todas = series.flatMap((s) => s.puntos);
  if (todas.length === 0) {
    return <div className="flex h-40 items-center justify-center rounded-2xl bg-zinc-950/50 text-sm text-zinc-500">Sin datos en este periodo</div>;
  }

  const fechas = todas.map((p) => p.fecha).sort();
  const f0 = fechas[0];
  const dias = Math.max(1, diasEntreFechas(f0, fechas[fechas.length - 1]));
  const valores = todas.map((p) => p.valor).concat(meta !== undefined ? [meta] : []);
  let vMin = Math.min(...valores);
  let vMax = Math.max(...valores);
  const holgura = Math.max((vMax - vMin) * 0.1, 0.5);
  vMin -= holgura;
  vMax += holgura;
  const ys = ticks(vMin, vMax);
  vMin = Math.min(vMin, ys[0]);
  vMax = Math.max(vMax, ys[ys.length - 1]);

  const x = (f: string) => M.izq + (fechas.length === 1 || dias === 0 ? 0.5 : diasEntreFechas(f0, f) / dias) * (W - M.izq - M.der);
  const y = (v: number) => M.arr + (1 - (v - vMin) / (vMax - vMin)) * (H - M.arr - M.aba);
  const etiquetasX = dias === 0 ? [f0] : [f0, fechas[Math.floor(fechas.length / 2)], fechas[fechas.length - 1]].filter((f, i, l) => l.indexOf(f) === i);
  const elegido = sel ? series[sel.s]?.puntos[sel.i] : undefined;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-manipulation" onClick={() => setSel(null)}>
        {ys.map((v) => (
          <g key={v}>
            <line x1={M.izq} x2={W - M.der} y1={y(v)} y2={y(v)} stroke="#27272a" strokeWidth="1" />
            <text x={M.izq - 4} y={y(v) + 3} textAnchor="end" fontSize="9" fill="#71717a">{v}</text>
          </g>
        ))}
        {etiquetasX.map((f) => (
          <text key={f} x={x(f)} y={H - 6} textAnchor="middle" fontSize="9" fill="#71717a">{fechaCorta(f)}</text>
        ))}
        {meta !== undefined && (
          <g>
            <line x1={M.izq} x2={W - M.der} y1={y(meta)} y2={y(meta)} stroke="#22c55e" strokeWidth="1" strokeDasharray="4 3" />
            <text x={W - M.der} y={y(meta) - 3} textAnchor="end" fontSize="9" fill="#22c55e">meta {meta}</text>
          </g>
        )}
        {series.map((s, si) => (
          <g key={si}>
            {s.puntos.length > 1 && (
              <polyline fill="none" stroke={s.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"
                points={s.puntos.map((p) => `${x(p.fecha)},${y(p.valor)}`).join(' ')} />
            )}
            {s.puntos.map((p, i) => {
              const activo = sel?.s === si && sel.i === i;
              return (
                <g key={p.fecha} onClick={(e) => { e.stopPropagation(); setSel(activo ? null : { s: si, i }); }}>
                  <circle cx={x(p.fecha)} cy={y(p.valor)} r="10" fill="transparent" />
                  <circle cx={x(p.fecha)} cy={y(p.valor)} r={activo ? 5 : s.puntos.length > 40 ? 1.5 : 3} fill={s.color}
                    stroke={activo ? '#fff' : 'none'} strokeWidth="2" />
                </g>
              );
            })}
          </g>
        ))}
      </svg>
      {elegido && sel && (
        <div className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 rounded-xl bg-zinc-800 px-3 py-1 text-center text-xs shadow">
          {series.length > 1 && <span style={{ color: series[sel.s].color }}>{series[sel.s].nombre} · </span>}
          <b>{elegido.valor.toFixed(decimales)} {unidad}</b> · {fechaCorta(elegido.fecha)} {elegido.fecha.slice(0, 4)}
        </div>
      )}
    </div>
  );
}
