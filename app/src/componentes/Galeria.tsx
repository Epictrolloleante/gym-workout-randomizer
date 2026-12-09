import { useState } from 'react';
import { EJERCICIOS } from '../data/ejercicios';
import { Animacion } from './Animacion';
import { MapaMuscular } from './MapaMuscular';
import { Visor } from './Visor';
import type { Ejercicio } from '../data/tipos';

/** Catálogo visual completo. Se abre con #galeria (útil para revisar animaciones). */
export function Galeria() {
  const [filtro, setFiltro] = useState('');
  const [abierto, setAbierto] = useState<Ejercicio | null>(null);
  // Varios términos separados por coma: muestra los que coincidan con cualquiera.
  const terminos = filtro.toLowerCase().split(',').map((t) => t.trim()).filter(Boolean);
  const lista = EJERCICIOS.filter((e) => {
    const texto = (e.nombre + ' ' + e.subgrupo + ' ' + e.patron).toLowerCase();
    return terminos.length === 0 || terminos.some((t) => texto.includes(t));
  });
  return (
    <div className="space-y-3 p-3">
      <h1 className="pt-3 text-2xl font-black">Catálogo · {lista.length} ejercicios</h1>
      <input value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="Buscar… (varios separados por coma)"
        className="w-full rounded-2xl bg-zinc-900 p-3 outline-none" />
      <div className="grid grid-cols-2 gap-2">
        {lista.map((e) => (
          <button key={e.id} onClick={() => setAbierto(e)} className="rounded-2xl bg-zinc-900 p-2 text-left">
            <Animacion ejercicio={e} className="w-full rounded-xl bg-zinc-800/60" />
            <div className="mt-1 flex items-start justify-between gap-1">
              <div>
                <div className="text-sm font-bold leading-tight">{e.nombre}</div>
                <div className="text-[10px] text-zinc-500">{e.patron}</div>
              </div>
              <MapaMuscular primarios={e.primarios} secundarios={e.secundarios} className="h-10 w-12 shrink-0" />
            </div>
          </button>
        ))}
      </div>
      {abierto && (
        <div className="fixed inset-0 z-20 overflow-y-auto bg-zinc-950 p-4" onClick={() => setAbierto(null)}>
          <div className="mx-auto max-w-xl space-y-3" onClick={(ev) => ev.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-black">{abierto.nombre}</h2>
              <button onClick={() => setAbierto(null)} className="rounded-full bg-zinc-800 px-4 py-2 text-xl">✕</button>
            </div>
            <Visor ejercicio={abierto} />
            <MapaMuscular primarios={abierto.primarios} secundarios={abierto.secundarios} className="mx-auto h-40" />
          </div>
        </div>
      )}
    </div>
  );
}
