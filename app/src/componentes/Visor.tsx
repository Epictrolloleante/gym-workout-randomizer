import { lazy, Suspense, useRef, useState } from 'react';
import type { Ejercicio } from '../data/tipos';
import { Animacion } from './Animacion';
import { ANIMACIONES } from './poses';
import { guardarGenero, leerGenero, MODELOS_3D, type Genero } from './modelos3d';

const VistaRealista = lazy(() => import('./VistaRealista'));

const VISTAS: { nombre: string; grados: number | null }[] = [
  { nombre: 'Original', grados: null },
  { nombre: 'Frente', grados: 0 },
  { nombre: '¾', grados: 45 },
  { nombre: 'Lado', grados: 90 },
  { nombre: 'Atrás', grados: 180 },
];

/**
 * Animación grande con selector de perspectiva. "Original" es el dibujo con su banco o máquina;
 * las demás vistas muestran el monito en 3D (solo cuerpo e implemento). Arrastrar gira la vista.
 */
export function Visor({ ejercicio, className }: { ejercicio: Ejercicio; className?: string }) {
  const [grados, setGrados] = useState<number | null>(null);
  const modelo = MODELOS_3D[ejercicio.id];
  const [realista, setRealista] = useState(false);
  const [genero, setGenero] = useState<Genero>(leerGenero);
  const cambiarGenero = (g: Genero) => { guardarGenero(g); setGenero(g); };
  const arrastre = useRef<{ x: number; g: number } | null>(null);
  const anim = ANIMACIONES[ejercicio.patron];
  const base = anim?.tresD?.angulo ?? (anim?.frente ? 0 : 90);

  const empezar = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    arrastre.current = { x: e.clientX, g: grados ?? base };
  };
  const mover = (e: React.PointerEvent) => {
    if (!arrastre.current) return;
    const dx = e.clientX - arrastre.current.x;
    if (Math.abs(dx) > 3) setGrados((((arrastre.current.g - dx * 0.8) % 360) + 360) % 360);
  };
  const soltar = () => (arrastre.current = null);

  return (
    <div className={className}>
      <div onPointerDown={empezar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar} className="touch-pan-y select-none">
        {modelo && realista ? (
          <Suspense fallback={<div className="aspect-square w-full rounded-3xl bg-zinc-900" />}>
            <VistaRealista id={ejercicio.id} modelo={modelo} genero={genero} grados={grados ?? 60} className="w-full rounded-3xl bg-zinc-900" />
          </Suspense>
        ) : (
          <Animacion ejercicio={ejercicio} angulo={grados ?? undefined} className="w-full rounded-3xl bg-zinc-900" />
        )}
      </div>
      {modelo && (
        <div className="mt-2 flex items-center justify-center gap-1">
          <button onClick={() => setRealista(false)}
            className={`rounded-full px-3 py-1.5 text-sm font-bold ${!realista ? 'bg-zinc-200 text-zinc-900' : 'bg-zinc-800 text-zinc-300'}`}>✏️ Dibujo</button>
          <button onClick={() => setRealista(true)}
            className={`rounded-full px-3 py-1.5 text-sm font-bold ${realista ? 'bg-zinc-200 text-zinc-900' : 'bg-zinc-800 text-zinc-300'}`}>🧍 Realista</button>
          {realista && (['h', 'm'] as const).map((g) => (
            <button key={g} onClick={() => cambiarGenero(g)}
              className={`rounded-full px-3 py-1.5 text-sm ${genero === g ? 'bg-zinc-600 font-bold' : 'bg-zinc-800 text-zinc-400'}`}>{g === 'h' ? '♂' : '♀'}</button>
          ))}
        </div>
      )}
      <div className="mt-2 flex items-center justify-center gap-1">
        {VISTAS.map((v) => {
          const activa = v.grados === null ? grados === null : grados !== null && Math.round(grados) === v.grados;
          return (
            <button key={v.nombre} onClick={() => setGrados(v.grados)}
              className={`rounded-full px-3 py-1.5 text-sm font-bold ${activa ? 'bg-red-500 text-white' : 'bg-zinc-800 text-zinc-300'}`}>
              {v.nombre}
            </button>
          );
        })}
      </div>
      <p className="mt-1 text-center text-xs text-zinc-500">↔ Arrastra el dibujo para girarlo</p>
    </div>
  );
}
