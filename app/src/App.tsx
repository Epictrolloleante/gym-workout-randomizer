import { useEffect, useMemo, useState } from 'react';
import { Animacion } from './componentes/Animacion';
import { Visor } from './componentes/Visor';
import { Galeria } from './componentes/Galeria';
import { Salud, TarjetaSync } from './componentes/Salud';
import { MapaMuscular } from './componentes/MapaMuscular';
import { EQUIPO, esUnilateral } from './data/ejercicios';
import { DISTRIBUCIONES, PLANTILLAS } from './data/plantillas';
import type { BloqueCardio, Config, ItemRutina, MaquinaCardio, Rutina, TipoDia } from './data/tipos';
import { CONFIG_INICIAL, useConfig, useHistorial, useRutinaActual, useSalud } from './estado';
import { diasPorSemana, iniciarSesion, recientes, registrarSesion } from './sesion';
import { cambiarCardio, MAQUINAS } from './generador/cardio';
import { cambiarEjercicio, type Contexto } from './generador/generar';
import { diaQueToca, distribucionActiva, recomendarDistribucion } from './generador/rotacion';

type Pantalla = 'hoy' | 'rutina' | 'salud' | 'catalogo' | 'ajustes';

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

const ICONO_EQUIPO: Record<string, string> = {
  mancuernas: '🏋️', polea: '🪢', rack: '🏋️‍♂️', smith: '🏗️', 'banco-plano': '🛏️', 'banco-inclinado': '🛏️',
  'banco-declinado': '🛏️', tapete: '🧘',
};
const iconoEquipo = (q: string) => ICONO_EQUIPO[q] ?? '⚙️';
const nombreEquipo = (q: string) => EQUIPO.find((e) => e.id === q)?.nombre ?? q;

export default function App() {
  const [config, setConfig] = useConfig();
  const [historial, setHistorial] = useHistorial();
  const [rutina, setRutina] = useRutinaActual();
  const [salud, setSalud] = useSalud();
  const [pantalla, setPantalla] = useState<Pantalla>(location.hash === '#galeria' ? 'catalogo' : rutina ? 'rutina' : 'hoy');

  const ctx = (tipoDia?: TipoDia): Contexto => ({
    config,
    rng: Math.random,
    recientes: tipoDia ? recientes(historial, tipoDia) : undefined,
  });

  function generar(tipoDia: TipoDia) {
    setRutina(iniciarSesion(config, historial, tipoDia, Math.random));
    setPantalla('rutina');
  }

  function terminar() {
    if (!rutina) return;
    const r = registrarSesion(config, historial, rutina);
    setHistorial(r.historial);
    setConfig(r.config);
    setRutina(null);
    setPantalla('hoy');
  }

  return (
    <div className="mx-auto min-h-dvh max-w-xl bg-zinc-950 pb-24 text-zinc-100">
      {pantalla === 'hoy' && <Hoy config={config} historial={historial.length} onGenerar={generar} />}
      {pantalla === 'rutina' && rutina && (
        <VistaRutina rutina={rutina} config={config} setRutina={setRutina} ctx={ctx(rutina.tipoDia)} onTerminar={terminar}
          onDescartar={() => { setRutina(null); setPantalla('hoy'); }} />
      )}
      {pantalla === 'salud' && <Salud datos={salud} setDatos={setSalud} />}
      {pantalla === 'catalogo' && <Galeria />}
      {pantalla === 'ajustes' && <Ajustes config={config} setConfig={setConfig} historial={historial} />}

      <nav className="fixed inset-x-0 bottom-0 mx-auto flex max-w-xl border-t border-zinc-800 bg-zinc-900">
        {([
          ['hoy', '🏠', 'Hoy'],
          ['rutina', '📋', 'Rutina'],
          ['salud', '📈', 'Salud'],
          ['catalogo', '📚', 'Catálogo'],
          ['ajustes', '⚙️', 'Ajustes'],
        ] as const).map(([id, ic, txt]) => (
          <button key={id} onClick={() => setPantalla(id)} disabled={id === 'rutina' && !rutina}
            className={`flex flex-1 flex-col items-center py-3 text-xs disabled:opacity-30 ${pantalla === id ? 'text-red-400' : 'text-zinc-400'}`}>
            <span className="text-2xl">{ic}</span>{txt}
          </button>
        ))}
      </nav>
    </div>
  );
}

/* ───────────────────────── HOY ───────────────────────── */

function Hoy({ config, historial, onGenerar }: { config: Config; historial: number; onGenerar: (t: TipoDia) => void }) {
  const dist = distribucionActiva(config);
  const toca = diaQueToca(config);
  const p = PLANTILLAS[toca];
  const otros = [...new Set(dist.secuencia)].filter((d) => d !== toca);
  const resto = (Object.keys(PLANTILLAS) as TipoDia[]).filter((d) => d !== toca && !otros.includes(d));

  return (
    <div className="space-y-6 p-4">
      <header className="pt-4">
        <p className="text-sm text-zinc-400">{dist.nombre} · sesión #{historial + 1}</p>
        <h1 className="text-3xl font-bold">Hoy toca</h1>
      </header>

      <button onClick={() => onGenerar(toca)}
        className="flex w-full items-center gap-4 rounded-3xl bg-gradient-to-br from-red-600 to-orange-500 p-6 text-left shadow-lg active:scale-[0.98]">
        <span className="text-6xl">{p.emoji}</span>
        <span className="flex-1">
          <span className="block text-4xl font-black">{p.nombre}</span>
          <span className="text-sm opacity-90">⏱ {config.duracionMin}–{config.duracionMax} min · toca para generar</span>
        </span>
        <span className="text-4xl">🎲</span>
      </button>

      <SecuenciaVisual secuencia={dist.secuencia} actual={config.posicion % dist.secuencia.length} />

      <section>
        <h2 className="mb-2 text-sm font-semibold text-zinc-400">¿Otro día?</h2>
        <div className="grid grid-cols-3 gap-2">
          {[...otros, ...resto].map((d) => (
            <button key={d} onClick={() => onGenerar(d)}
              className={`rounded-2xl p-3 text-center active:scale-95 ${otros.includes(d) ? 'bg-zinc-800' : 'bg-zinc-900'}`}>
              <div className="text-3xl">{PLANTILLAS[d].emoji}</div>
              <div className="text-xs">{PLANTILLAS[d].nombre}</div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function SecuenciaVisual({ secuencia, actual }: { secuencia: TipoDia[]; actual: number }) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-zinc-900 p-3">
      {secuencia.map((d, i) => (
        <div key={i} className={`flex flex-col items-center ${i === actual ? 'scale-125' : i < actual ? 'opacity-40' : 'opacity-70'}`}>
          <span className="text-2xl">{PLANTILLAS[d].emoji}</span>
          <span className={`text-[10px] ${i === actual ? 'font-bold text-red-400' : ''}`}>{PLANTILLAS[d].nombre}</span>
        </div>
      ))}
    </div>
  );
}

/* ───────────────────────── RUTINA ───────────────────────── */

function VistaRutina({ rutina, config, setRutina, ctx, onTerminar, onDescartar }: {
  rutina: Rutina; config: Config; setRutina: (r: Rutina) => void; ctx: Contexto; onTerminar: () => void; onDescartar: () => void;
}) {
  const [detalle, setDetalle] = useState<ItemRutina | null>(null);
  const [hechas, setHechas] = useState<Record<string, number>>({});
  const [descanso, setDescanso] = useState<number | null>(null);
  const [cardioDescartadas, setCardioDescartadas] = useState<MaquinaCardio[]>([]);
  const p = PLANTILLAS[rutina.tipoDia];

  const marcar = (it: ItemRutina) => {
    const n = (hechas[it.ejercicio.id] ?? 0) + 1;
    setHechas({ ...hechas, [it.ejercicio.id]: n > it.series ? 0 : n });
    if (n <= it.series) setDescanso(it.descansoSeg);
  };

  const tarjeta = (bloque: 'ejercicios' | 'abdomen') => (it: ItemRutina, i: number) => (
    <TarjetaEjercicio key={it.ejercicio.id} it={it} hechas={hechas[it.ejercicio.id] ?? 0}
      onVer={() => setDetalle(it)}
      onCambiar={() => setRutina(cambiarEjercicio(rutina, bloque, i, ctx))}
      onOcupada={() => setRutina(cambiarEjercicio(rutina, bloque, i, ctx, it.ejercicio.equipo[0]))}
      onSerie={() => marcar(it)} />
  );

  return (
    <div className="space-y-3 p-3">
      <header className="sticky top-0 z-10 flex items-center justify-between bg-zinc-950/95 py-3 backdrop-blur">
        <div className="flex items-center gap-2">
          <span className="text-4xl">{p.emoji}</span>
          <div>
            <h1 className="text-2xl font-black">{p.nombre}</h1>
            <p className="text-xs text-zinc-400">{rutina.ejercicios.length} ejercicios{rutina.abdomen.length > 0 && ' + abdomen'} + cardio</p>
          </div>
        </div>
        <div className="rounded-2xl bg-zinc-800 px-3 py-2 text-center">
          <div className="text-2xl font-black">{rutina.duracionMin}</div>
          <div className="text-[10px] text-zinc-400">min</div>
        </div>
      </header>

      <div className="flex items-center gap-3 rounded-2xl bg-zinc-900 p-3">
        <span className="text-3xl">🔥</span>
        <div className="flex-1"><b>Calentamiento</b><div className="text-sm text-zinc-400">{rutina.calentamientoMin} min · bici o elíptica suave + 1–2 series ligeras</div></div>
      </div>

      {rutina.ejercicios.map(tarjeta('ejercicios'))}

      {rutina.abdomen.length > 0 && (
        <>
          <h2 className="pt-2 text-lg font-bold">🎯 Abdomen</h2>
          {rutina.abdomen.map(tarjeta('abdomen'))}
        </>
      )}

      <TarjetaCardio cardio={rutina.cardio} onOcupada={() => {
        setCardioDescartadas([...cardioDescartadas, rutina.cardio.maquina]);
        setRutina({ ...rutina, cardio: cambiarCardio(rutina.cardio, cardioDescartadas, config, Math.random) });
      }} />

      <div className="grid grid-cols-2 gap-2 pt-4">
        <button onClick={onDescartar} className="rounded-2xl bg-zinc-800 py-4 font-semibold">✖ Descartar</button>
        <button onClick={onTerminar} className="rounded-2xl bg-green-600 py-4 font-bold">✔ Terminé</button>
      </div>

      {detalle && <Detalle it={detalle} onCerrar={() => setDetalle(null)} />}
      {descanso !== null && <Descanso segundos={descanso} onFin={() => setDescanso(null)} />}
    </div>
  );
}

function TarjetaEjercicio({ it, hechas, onVer, onCambiar, onOcupada, onSerie }: {
  it: ItemRutina; hechas: number; onVer: () => void; onCambiar: () => void; onOcupada: () => void; onSerie: () => void;
}) {
  const ej = it.ejercicio;
  const completo = hechas >= it.series;
  return (
    <article className={`overflow-hidden rounded-3xl bg-zinc-900 ${completo ? 'opacity-50' : ''}`}>
      <button onClick={onVer} className="flex w-full items-stretch text-left">
        <Animacion ejercicio={ej} className="h-32 w-32 shrink-0 bg-zinc-800/60" />
        <div className="flex flex-1 flex-col justify-between p-3">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-bold leading-tight">{ej.nombre}</h3>
            <MapaMuscular primarios={ej.primarios} secundarios={ej.secundarios} className="h-14 w-16 shrink-0" />
          </div>
          <div className="flex items-end gap-3">
            <span className="text-3xl font-black tracking-tight">{it.series}<span className="text-lg text-zinc-400">×</span>{it.reps}{esUnilateral(it.ejercicio) && <span className="ml-1 text-sm font-bold text-amber-400">c/lado</span>}</span>
            <span className="pb-1 text-sm text-zinc-400">⏱ {mmss(it.descansoSeg)}</span>
            <span className="pb-1 text-lg" title={nombreEquipo(ej.equipo[0])}>{iconoEquipo(ej.equipo[0])}</span>
          </div>
        </div>
      </button>
      <div className="flex items-center gap-1 border-t border-zinc-800 p-2">
        <button onClick={onCambiar} className="rounded-xl bg-zinc-800 px-4 py-2 text-xl active:scale-90" aria-label="Cambiar ejercicio">🎲</button>
        <button onClick={onOcupada} className="rounded-xl bg-zinc-800 px-4 py-2 text-xl active:scale-90" aria-label="Máquina ocupada">🔒</button>
        <div className="flex flex-1 justify-end gap-1.5 pr-1">
          {Array.from({ length: it.series }, (_, i) => (
            <span key={i} className={`h-3 w-3 rounded-full ${i < hechas ? 'bg-green-500' : 'bg-zinc-700'}`} />
          ))}
        </div>
        <button onClick={onSerie} className="rounded-xl bg-green-700 px-5 py-2 text-xl font-bold active:scale-90" aria-label="Serie hecha">✔</button>
      </div>
    </article>
  );
}

function TarjetaCardio({ cardio, onOcupada }: { cardio: BloqueCardio; onOcupada: () => void }) {
  const m = MAQUINAS.find((x) => x.id === cardio.maquina);
  return (
    <article className="rounded-3xl bg-gradient-to-br from-sky-700 to-indigo-700 p-4">
      <div className="flex items-center gap-3">
        <span className="text-5xl">{m?.emoji ?? '🔁'}</span>
        <div className="flex-1">
          <div className="text-xs uppercase opacity-80">Cardio</div>
          <div className="text-xl font-black">{m?.nombre ?? 'Circuito'}</div>
          <div className="text-sm">{cardio.formato}</div>
        </div>
        <div className="text-center"><div className="text-4xl font-black">{cardio.minutos}</div><div className="text-xs">min</div></div>
      </div>
      <p className="mt-2 rounded-xl bg-black/20 p-2 text-sm">{cardio.detalle}</p>
      {cardio.maquina !== 'circuito' && (
        <button onClick={onOcupada} className="mt-2 w-full rounded-xl bg-black/30 py-2 font-semibold active:scale-95">🔒 Está ocupada → cambiar</button>
      )}
    </article>
  );
}

function Detalle({ it, onCerrar }: { it: ItemRutina; onCerrar: () => void }) {
  const ej = it.ejercicio;
  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-zinc-950 p-4" onClick={onCerrar}>
      <div className="mx-auto max-w-xl space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-black">{ej.nombre}</h2>
          <button onClick={onCerrar} className="rounded-full bg-zinc-800 px-4 py-2 text-xl">✕</button>
        </div>
        <Visor ejercicio={ej} />
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-zinc-900 p-3"><div className="text-3xl font-black">{it.series}</div><div className="text-xs text-zinc-400">series</div></div>
          <div className="rounded-2xl bg-zinc-900 p-3"><div className="text-3xl font-black">{it.reps}</div><div className="text-xs text-zinc-400">{esUnilateral(it.ejercicio) ? 'reps c/lado' : 'reps'}</div></div>
          <div className="rounded-2xl bg-zinc-900 p-3"><div className="text-3xl font-black">{mmss(it.descansoSeg)}</div><div className="text-xs text-zinc-400">descanso</div></div>
        </div>
        <div className="rounded-3xl bg-zinc-900 p-3">
          <MapaMuscular primarios={ej.primarios} secundarios={ej.secundarios} className="mx-auto h-48" />
          <div className="mt-1 flex justify-center gap-4 text-xs">
            <span><span className="mr-1 inline-block h-3 w-3 rounded-full bg-red-500" />principal</span>
            <span><span className="mr-1 inline-block h-3 w-3 rounded-full bg-amber-500" />apoyo</span>
          </div>
        </div>
        <ul className="space-y-2">
          {ej.tips.map((t) => (
            <li key={t} className="flex items-center gap-3 rounded-2xl bg-zinc-900 p-3 text-lg">
              <span className="text-2xl">{t.startsWith('-') ? '❌' : '✅'}</span>{t.slice(1)}
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2 rounded-2xl bg-zinc-900 p-3 text-zinc-300">
          <span className="text-2xl">{iconoEquipo(ej.equipo[0])}</span>{ej.equipo.map(nombreEquipo).join(' o ')}
        </div>
      </div>
    </div>
  );
}

function Descanso({ segundos, onFin }: { segundos: number; onFin: () => void }) {
  const [resta, setResta] = useState(segundos);
  useEffect(() => {
    if (resta <= 0) {
      navigator.vibrate?.([300, 100, 300]);
      onFin();
      return;
    }
    const id = setTimeout(() => setResta(resta - 1), 1000);
    return () => clearTimeout(id);
  }, [resta, onFin]);
  const pct = resta / segundos;
  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-6 bg-black/90" onClick={onFin}>
      <svg viewBox="0 0 100 100" className="h-64 w-64 -rotate-90">
        <circle cx="50" cy="50" r="44" fill="none" stroke="#27272a" strokeWidth="8" />
        <circle cx="50" cy="50" r="44" fill="none" stroke="#22c55e" strokeWidth="8" strokeLinecap="round"
          strokeDasharray={2 * Math.PI * 44} strokeDashoffset={2 * Math.PI * 44 * (1 - pct)} />
      </svg>
      <div className="absolute text-6xl font-black">{mmss(resta)}</div>
      <p className="text-zinc-400">Descanso · toca para saltar</p>
    </div>
  );
}

/* ───────────────────────── AJUSTES ───────────────────────── */

function Ajustes({ config, setConfig, historial }: { config: Config; setConfig: (c: Config) => void; historial: Parameters<typeof diasPorSemana>[0] }) {
  const set = (c: Partial<Config>) => setConfig({ ...config, ...c });
  const toggle = (lista: string[], id: string) => (lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id]);
  const recomendada = useMemo(() => {
    const usadas = [...new Set(historial.slice(-30).map((s) => s.distribucion))];
    return recomendarDistribucion(diasPorSemana(historial) || 5, [config.distribucion, ...usadas]);
  }, [historial, config.distribucion]);

  return (
    <div className="space-y-6 p-4">
      <h1 className="pt-4 text-3xl font-bold">Ajustes</h1>

      <section className="space-y-3 rounded-3xl bg-zinc-900 p-4">
        <h2 className="font-bold">⏱ Duración de la sesión</h2>
        <div className="text-center text-4xl font-black">{config.duracionMin}–{config.duracionMax} <span className="text-lg text-zinc-400">min</span></div>
        <label className="block text-sm text-zinc-400">Mínimo
          <input type="range" min={40} max={110} step={5} value={config.duracionMin} className="w-full accent-red-500"
            onChange={(e) => { const v = +e.target.value; set({ duracionMin: v, duracionMax: Math.max(v + 5, config.duracionMax) }); }} />
        </label>
        <label className="block text-sm text-zinc-400">Máximo
          <input type="range" min={45} max={120} step={5} value={config.duracionMax} className="w-full accent-red-500"
            onChange={(e) => { const v = +e.target.value; set({ duracionMax: v, duracionMin: Math.min(v - 5, config.duracionMin) }); }} />
        </label>
      </section>

      <section className="space-y-2 rounded-3xl bg-zinc-900 p-4">
        <h2 className="font-bold">🔁 Distribución</h2>
        <button onClick={() => set({ distribucion: recomendada.id, posicion: 0 })}
          className="w-full rounded-2xl bg-gradient-to-r from-red-600 to-orange-500 p-3 text-left font-semibold">
          ✨ Recomiéndame otra → {recomendada.nombre}
        </button>
        {DISTRIBUCIONES.map((d) => (
          <button key={d.id} onClick={() => set({ distribucion: d.id, posicion: 0 })}
            className={`w-full rounded-2xl p-3 text-left ${config.distribucion === d.id ? 'bg-red-600/30 ring-2 ring-red-500' : 'bg-zinc-800'}`}>
            <div className="flex items-center justify-between"><b>{d.nombre}</b><span className="text-xs text-zinc-400">{d.diasIdeales}</span></div>
            <div className="my-1 flex gap-1 text-xl">{d.secuencia.map((s, i) => <span key={i}>{PLANTILLAS[s].emoji}</span>)}</div>
            <div className="text-xs text-zinc-400">{d.descripcion}</div>
          </button>
        ))}
      </section>

      <section className="space-y-2 rounded-3xl bg-zinc-900 p-4">
        <h2 className="font-bold">🚴 Cardio que casi nunca está libre</h2>
        <div className="flex gap-2">
          {MAQUINAS.map((m) => (
            <button key={m.id} onClick={() => set({ cardioPocoDisponible: toggle(config.cardioPocoDisponible, m.id) as MaquinaCardio[] })}
              className={`flex-1 rounded-2xl p-3 ${config.cardioPocoDisponible.includes(m.id) ? 'bg-amber-600/40 ring-2 ring-amber-500' : 'bg-zinc-800'}`}>
              <div className="text-3xl">{m.emoji}</div><div className="text-xs">{m.nombre}</div>
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-2 rounded-3xl bg-zinc-900 p-4">
        <h2 className="font-bold">🏋️ Equipo de mi gym</h2>
        <p className="text-xs text-zinc-400">Toca para apagar lo que no hay o está descompuesto.</p>
        <div className="grid grid-cols-2 gap-2">
          {EQUIPO.map((q) => {
            const off = config.equipoNoDisponible.includes(q.id);
            return (
              <button key={q.id} onClick={() => set({ equipoNoDisponible: toggle(config.equipoNoDisponible, q.id) })}
                className={`rounded-xl p-2 text-left text-sm ${off ? 'bg-zinc-800 text-zinc-500 line-through' : 'bg-green-700/30'}`}>
                {iconoEquipo(q.id)} {q.nombre}
              </button>
            );
          })}
        </div>
      </section>

      <TarjetaSync />

      <button onClick={() => setConfig(CONFIG_INICIAL)} className="w-full rounded-2xl bg-zinc-800 py-3 text-sm text-zinc-400">Restablecer ajustes</button>
    </div>
  );
}
