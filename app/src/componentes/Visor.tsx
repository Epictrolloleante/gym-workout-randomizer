import { useRef, useState } from 'react';
import type { Ejercicio } from '../data/tipos';
import { Animacion } from './Animacion';
import { ANIMACIONES } from './poses';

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
        <Animacion ejercicio={ejercicio} angulo={grados ?? undefined} className="w-full rounded-3xl bg-zinc-900" />
      </div>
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
