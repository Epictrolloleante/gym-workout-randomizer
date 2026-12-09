import { useState } from 'react';
import { EJERCICIOS } from '../data/ejercicios';
import { Animacion } from './Animacion';
import { MapaMuscular } from './MapaMuscular';

/** Catálogo visual completo. Se abre con #galeria (útil para revisar animaciones). */
export function Galeria() {
  const [filtro, setFiltro] = useState('');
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
          <div key={e.id} className="rounded-2xl bg-zinc-900 p-2">
            <Animacion ejercicio={e} className="w-full rounded-xl bg-zinc-800/60" />
            <div className="mt-1 flex items-start justify-between gap-1">
              <div>
                <div className="text-sm font-bold leading-tight">{e.nombre}</div>
                <div className="text-[10px] text-zinc-500">{e.patron}</div>
              </div>
              <MapaMuscular primarios={e.primarios} secundarios={e.secundarios} className="h-10 w-12 shrink-0" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
