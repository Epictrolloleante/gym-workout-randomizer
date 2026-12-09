import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { fechaLocal } from '../sesion';
import {
  COLORES, MEDIDAS, categoriaImc, haceDias, imc, nuevoId, personasVivas, registrosDe, resumen, serie,
  type DatosSalud, type Medida, type Persona, type Registro,
} from '../salud';
import {
  CLIENT_ID, conectar, desconectar, escucharEstado, hayToken, leerEstado, ponerAuto, sincronizarAhora, urlApp,
} from '../sync/drive';
import { Grafica, type Serie } from './Grafica';

const RANGOS = [
  { id: '1m', nombre: '1M', dias: 31 },
  { id: '3m', nombre: '3M', dias: 92 },
  { id: '6m', nombre: '6M', dias: 183 },
  { id: '1a', nombre: '1A', dias: 366 },
  { id: 'todo', nombre: 'Todo', dias: 0 },
] as const;

const CLAVE_PERSONA = 'gym.salud.persona';
const fmt = (v: number, d = 1) => v.toFixed(d).replace(/\.0+$/, '');
const conSigno = (v: number, d = 1) => `${v > 0 ? '+' : v < 0 ? '−' : '±'}${fmt(Math.abs(v), d)}`;
const num = (s: string) => {
  const v = parseFloat(s.replace(',', '.'));
  return Number.isFinite(v) && v > 0 ? v : undefined;
};

type Modal = { tipo: 'registro'; registro?: Registro } | { tipo: 'persona'; persona?: Persona } | null;

export function Salud({ datos, setDatos }: { datos: DatosSalud; setDatos: (d: DatosSalud) => void }) {
  const personas = personasVivas(datos);
  const [personaId, setPersonaId] = useState<string | null>(() => localStorage.getItem(CLAVE_PERSONA));
  const persona = personas.find((p) => p.id === personaId) ?? personas[0];
  const [rango, setRango] = useState<(typeof RANGOS)[number]['id']>('3m');
  const [comparar, setComparar] = useState(false);
  const [medida, setMedida] = useState<Medida>('cintura');
  const [modal, setModal] = useState<Modal>(null);
  const [verTodo, setVerTodo] = useState(false);

  useEffect(() => {
    if (persona) localStorage.setItem(CLAVE_PERSONA, persona.id);
  }, [persona]);

  const hoy = fechaLocal();
  const r = RANGOS.find((x) => x.id === rango)!;
  const desde = r.dias ? haceDias(hoy, r.dias) : undefined;
  const regs = persona ? registrosDe(datos, persona.id) : [];

  const guardarPersona = (p: Persona) => {
    setDatos({ ...datos, personas: [...datos.personas.filter((x) => x.id !== p.id), p] });
    setPersonaId(p.id);
    setModal(null);
  };
  const guardarRegistro = (x: Registro) => {
    setDatos({ ...datos, registros: [...datos.registros.filter((y) => y.id !== x.id), x] });
    setModal(null);
  };
  const borrarRegistro = (x: Registro) => guardarRegistro({ ...x, borrado: true, actualizado: Date.now() });
  const borrarPersona = (p: Persona) => {
    const t = Date.now();
    setDatos({
      personas: datos.personas.map((x) => (x.id === p.id ? { ...x, borrado: true, actualizado: t } : x)),
      registros: datos.registros.map((x) => (x.personaId === p.id && !x.borrado ? { ...x, borrado: true, actualizado: t } : x)),
    });
    setPersonaId(null);
    setModal(null);
  };

  const pesos = serie(regs, 'peso', desde);
  const resPeso = resumen(pesos);
  const ultimoPeso = resumen(serie(regs, 'peso'))?.actual;
  const seriesPeso: Serie[] = comparar
    ? personas.map((p) => {
        const s = serie(registrosDe(datos, p.id), 'peso', desde);
        // Al comparar se grafica el cambio desde el inicio del periodo: pesos distintos no se enciman.
        return { nombre: p.nombre, color: p.color, puntos: s.map((x) => ({ ...x, valor: x.valor - s[0].valor })) };
      })
    : persona ? [{ nombre: persona.nombre, color: persona.color, puntos: pesos }] : [];
  const medidasConDatos = MEDIDAS.filter((m) => regs.some((x) => x.medidas[m.id] !== undefined));
  const medidaActiva = medidasConDatos.find((m) => m.id === medida) ?? medidasConDatos[0];
  const puntosMedida = medidaActiva ? serie(regs, medidaActiva.id, desde) : [];
  const resMedida = resumen(puntosMedida);
  const lista = [...regs].reverse();

  return (
    <div className="space-y-5 p-4">
      <header className="flex items-end justify-between pt-4">
        <h1 className="text-3xl font-bold">Salud</h1>
        <IndicadorSync />
      </header>

      {personas.length === 0 ? (
        <div className="space-y-3 rounded-3xl bg-zinc-900 p-6 text-center">
          <div className="text-5xl">📈</div>
          <p className="text-zinc-300">Lleva el registro de tu peso y medidas, y el de quien entrene contigo.</p>
          <button onClick={() => setModal({ tipo: 'persona' })} className="w-full rounded-2xl bg-gradient-to-r from-red-600 to-orange-500 py-3 font-bold">
            ＋ Agregar persona
          </button>
        </div>
      ) : (
        <>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {personas.map((p) => (
              <button key={p.id} onClick={() => setPersonaId(p.id)}
                className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm ${p.id === persona?.id ? 'bg-zinc-700 font-bold' : 'bg-zinc-900 text-zinc-400'}`}>
                <span className="h-3 w-3 rounded-full" style={{ background: p.color }} />{p.nombre}
              </button>
            ))}
            <button onClick={() => setModal({ tipo: 'persona' })} className="shrink-0 rounded-full bg-zinc-900 px-4 py-2 text-sm text-zinc-400">＋</button>
          </div>

          {persona && (
            <section className="space-y-3 rounded-3xl bg-zinc-900 p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-zinc-400">Peso actual</p>
                  <p className="text-4xl font-black">
                    {ultimoPeso ? fmt(ultimoPeso.valor) : '—'} <span className="text-lg font-normal text-zinc-400">kg</span>
                  </p>
                  {ultimoPeso && <p className="text-xs text-zinc-500">{ultimoPeso.fecha === hoy ? 'hoy' : ultimoPeso.fecha}</p>}
                </div>
                <button onClick={() => setModal({ tipo: 'persona', persona })} className="rounded-full bg-zinc-800 px-3 py-1 text-sm">✏️</button>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-sm">
                <Dato titulo={`Cambio ${r.nombre}`} valor={resPeso?.cambio != null ? `${conSigno(resPeso.cambio)} kg` : '—'}
                  color={resPeso?.cambio != null && persona.metaKg !== undefined && ultimoPeso
                    ? (Math.sign(resPeso.cambio) === Math.sign(persona.metaKg - ultimoPeso.valor) ? 'text-green-400' : 'text-amber-400') : undefined} />
                <Dato titulo="IMC" valor={ultimoPeso && persona.estaturaCm ? fmt(imc(ultimoPeso.valor, persona.estaturaCm)) : '—'}
                  sub={ultimoPeso && persona.estaturaCm ? categoriaImc(imc(ultimoPeso.valor, persona.estaturaCm)) : persona.estaturaCm ? undefined : 'falta estatura'} />
                <Dato titulo="Meta" valor={persona.metaKg !== undefined ? `${fmt(persona.metaKg)} kg` : '—'}
                  sub={persona.metaKg !== undefined && ultimoPeso ? `faltan ${fmt(Math.abs(ultimoPeso.valor - persona.metaKg))}` : undefined} />
              </div>
              <button onClick={() => setModal({ tipo: 'registro' })}
                className="w-full rounded-2xl bg-gradient-to-r from-red-600 to-orange-500 py-3 font-bold active:scale-[0.98]">
                ＋ Registrar peso / medidas
              </button>
            </section>
          )}

          <section className="space-y-3 rounded-3xl bg-zinc-900 p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">⚖️ {comparar ? 'Cambio de peso (kg)' : 'Peso'}</h2>
              {personas.length > 1 && (
                <button onClick={() => setComparar(!comparar)}
                  className={`rounded-full px-3 py-1 text-xs ${comparar ? 'bg-red-600/40 ring-1 ring-red-500' : 'bg-zinc-800 text-zinc-400'}`}>
                  👥 Comparar
                </button>
              )}
            </div>
            <div className="flex gap-1">
              {RANGOS.map((x) => (
                <button key={x.id} onClick={() => setRango(x.id)}
                  className={`flex-1 rounded-xl py-1 text-xs ${rango === x.id ? 'bg-zinc-700 font-bold' : 'bg-zinc-800 text-zinc-400'}`}>{x.nombre}</button>
              ))}
            </div>
            <Grafica series={seriesPeso} unidad="kg" meta={comparar ? undefined : persona?.metaKg} />
            {comparar && (
              <div className="flex flex-wrap gap-3 text-xs">
                {personas.map((p) => <span key={p.id} className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: p.color }} />{p.nombre}</span>)}
              </div>
            )}
          </section>

          {!comparar && medidasConDatos.length > 0 && (
            <section className="space-y-3 rounded-3xl bg-zinc-900 p-4">
              <h2 className="font-bold">📏 Medidas</h2>
              <div className="flex flex-wrap gap-1">
                {medidasConDatos.map((m) => (
                  <button key={m.id} onClick={() => setMedida(m.id)}
                    className={`rounded-xl px-3 py-1 text-xs ${medidaActiva?.id === m.id ? 'bg-zinc-700 font-bold' : 'bg-zinc-800 text-zinc-400'}`}>{m.nombre}</button>
                ))}
              </div>
              {medidaActiva && resMedida && (
                <p className="text-sm text-zinc-400">
                  Actual <b className="text-zinc-100">{fmt(resMedida.actual.valor)} {medidaActiva.unidad}</b>
                  {resMedida.cambio != null && <> · {conSigno(resMedida.cambio)} {medidaActiva.unidad} en {r.nombre}</>}
                </p>
              )}
              <Grafica series={persona && medidaActiva ? [{ nombre: medidaActiva.nombre, color: persona.color, puntos: puntosMedida }] : []}
                unidad={medidaActiva?.unidad ?? ''} />
            </section>
          )}

          {lista.length > 0 && (
            <section className="space-y-2 rounded-3xl bg-zinc-900 p-4">
              <h2 className="font-bold">🗓 Registros</h2>
              {(verTodo ? lista : lista.slice(0, 8)).map((x) => (
                <button key={x.id} onClick={() => setModal({ tipo: 'registro', registro: x })}
                  className="flex w-full items-center justify-between rounded-xl bg-zinc-800 px-3 py-2 text-left text-sm">
                  <span className="text-zinc-400">{x.fecha}</span>
                  <span className="flex-1 truncate px-3 text-xs text-zinc-500">
                    {MEDIDAS.filter((m) => x.medidas[m.id] !== undefined).map((m) => `${m.nombre} ${fmt(x.medidas[m.id]!)}`).join(' · ')}
                    {x.nota ? ` · ${x.nota}` : ''}
                  </span>
                  <b>{x.pesoKg !== undefined ? `${fmt(x.pesoKg)} kg` : ''}</b>
                </button>
              ))}
              {lista.length > 8 && (
                <button onClick={() => setVerTodo(!verTodo)} className="w-full py-1 text-xs text-zinc-400">{verTodo ? 'Ver menos' : `Ver los ${lista.length}`}</button>
              )}
            </section>
          )}
        </>
      )}

      <TarjetaSync />

      {modal?.tipo === 'persona' && (
        <FormPersona persona={modal.persona} usados={personas.map((p) => p.color)} onGuardar={guardarPersona}
          onBorrar={modal.persona ? () => borrarPersona(modal.persona!) : undefined} onCerrar={() => setModal(null)} />
      )}
      {modal?.tipo === 'registro' && persona && (
        <FormRegistro registro={modal.registro} personas={personas} personaId={modal.registro?.personaId ?? persona.id} hoy={hoy}
          ultimo={regs[regs.length - 1]} onGuardar={guardarRegistro}
          onBorrar={modal.registro ? () => borrarRegistro(modal.registro!) : undefined} onCerrar={() => setModal(null)} />
      )}
    </div>
  );
}

function Dato({ titulo, valor, sub, color }: { titulo: string; valor: string; sub?: string; color?: string }) {
  return (
    <div className="rounded-2xl bg-zinc-800 p-2">
      <div className="text-[10px] text-zinc-400">{titulo}</div>
      <div className={`font-bold ${color ?? ''}`}>{valor}</div>
      {sub && <div className="text-[10px] text-zinc-500">{sub}</div>}
    </div>
  );
}

/* ─────────────── Formularios ─────────────── */

function Hoja({ titulo, onCerrar, children }: { titulo: string; onCerrar: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/70" onClick={onCerrar}>
      <div className="max-h-[90dvh] w-full max-w-xl space-y-4 overflow-y-auto rounded-t-3xl bg-zinc-900 p-5 pb-8" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">{titulo}</h2>
          <button onClick={onCerrar} className="rounded-full bg-zinc-800 px-3 py-1">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

const claseInput = 'w-full rounded-xl bg-zinc-800 px-3 py-2 text-lg outline-none focus:ring-2 focus:ring-red-500';

function Campo({ etiqueta, valor, onCambio, unidad, placeholder, tipo = 'decimal' }: {
  etiqueta: string; valor: string; onCambio: (v: string) => void; unidad?: string; placeholder?: string; tipo?: 'decimal' | 'texto' | 'fecha';
}) {
  return (
    <label className="block text-sm text-zinc-400">
      {etiqueta}
      <div className="mt-1 flex items-center gap-2">
        <input type={tipo === 'fecha' ? 'date' : 'text'} inputMode={tipo === 'decimal' ? 'decimal' : undefined} value={valor} placeholder={placeholder}
          onChange={(e) => onCambio(e.target.value)} className={claseInput} />
        {unidad && <span className="w-8 text-zinc-500">{unidad}</span>}
      </div>
    </label>
  );
}

function FormPersona({ persona, usados, onGuardar, onBorrar, onCerrar }: {
  persona?: Persona; usados: string[]; onGuardar: (p: Persona) => void; onBorrar?: () => void; onCerrar: () => void;
}) {
  const [nombre, setNombre] = useState(persona?.nombre ?? '');
  const [color, setColor] = useState(persona?.color ?? COLORES.find((c) => !usados.includes(c)) ?? COLORES[0]);
  const [estatura, setEstatura] = useState(persona?.estaturaCm ? String(persona.estaturaCm) : '');
  const [meta, setMeta] = useState(persona?.metaKg ? String(persona.metaKg) : '');
  const [confirmar, setConfirmar] = useState(false);
  const valido = nombre.trim().length > 0;

  return (
    <Hoja titulo={persona ? 'Editar persona' : 'Nueva persona'} onCerrar={onCerrar}>
      <Campo etiqueta="Nombre" valor={nombre} onCambio={setNombre} tipo="texto" placeholder="Ej. Yo" />
      <div className="text-sm text-zinc-400">Color
        <div className="mt-1 flex gap-2">
          {COLORES.map((c) => (
            <button key={c} onClick={() => setColor(c)} className={`h-9 w-9 rounded-full ${color === c ? 'ring-4 ring-white/70' : ''}`} style={{ background: c }} />
          ))}
        </div>
      </div>
      <Campo etiqueta="Estatura (opcional, para el IMC)" valor={estatura} onCambio={setEstatura} unidad="cm" placeholder="170" />
      <Campo etiqueta="Peso meta (opcional)" valor={meta} onCambio={setMeta} unidad="kg" />
      <button disabled={!valido}
        onClick={() => onGuardar({
          id: persona?.id ?? nuevoId(), nombre: nombre.trim(), color, estaturaCm: num(estatura), metaKg: num(meta), actualizado: Date.now(),
        })}
        className="w-full rounded-2xl bg-gradient-to-r from-red-600 to-orange-500 py-3 font-bold disabled:opacity-40">Guardar</button>
      {onBorrar && (
        <button onClick={() => (confirmar ? onBorrar() : setConfirmar(true))}
          className={`w-full rounded-2xl py-3 text-sm ${confirmar ? 'bg-red-700 font-bold' : 'bg-zinc-800 text-red-400'}`}>
          {confirmar ? '¿Seguro? Se borran también sus registros' : '🗑 Borrar persona'}
        </button>
      )}
    </Hoja>
  );
}

function FormRegistro({ registro, personas, personaId, hoy, ultimo, onGuardar, onBorrar, onCerrar }: {
  registro?: Registro; personas: Persona[]; personaId: string; hoy: string; ultimo?: Registro;
  onGuardar: (r: Registro) => void; onBorrar?: () => void; onCerrar: () => void;
}) {
  const [quien, setQuien] = useState(personaId);
  const [fecha, setFecha] = useState(registro?.fecha ?? hoy);
  const [peso, setPeso] = useState(registro?.pesoKg !== undefined ? String(registro.pesoKg) : '');
  const [medidas, setMedidas] = useState<Partial<Record<Medida, string>>>(
    Object.fromEntries(Object.entries(registro?.medidas ?? {}).map(([k, v]) => [k, String(v)])),
  );
  const [verMedidas, setVerMedidas] = useState(Object.keys(registro?.medidas ?? {}).length > 0);
  const [nota, setNota] = useState(registro?.nota ?? '');
  const valoresMedidas = Object.fromEntries(
    Object.entries(medidas).map(([k, v]) => [k, num(v ?? '')]).filter(([, v]) => v !== undefined),
  ) as Partial<Record<Medida, number>>;
  const valido = /^\d{4}-\d{2}-\d{2}$/.test(fecha) && (num(peso) !== undefined || Object.keys(valoresMedidas).length > 0);

  return (
    <Hoja titulo={registro ? 'Editar registro' : 'Nuevo registro'} onCerrar={onCerrar}>
      {personas.length > 1 && !registro && (
        <div className="flex flex-wrap gap-2">
          {personas.map((p) => (
            <button key={p.id} onClick={() => setQuien(p.id)}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm ${quien === p.id ? 'bg-zinc-700 font-bold' : 'bg-zinc-800 text-zinc-400'}`}>
              <span className="h-3 w-3 rounded-full" style={{ background: p.color }} />{p.nombre}
            </button>
          ))}
        </div>
      )}
      <Campo etiqueta="Fecha" valor={fecha} onCambio={setFecha} tipo="fecha" />
      <Campo etiqueta="Peso" valor={peso} onCambio={setPeso} unidad="kg"
        placeholder={ultimo?.pesoKg !== undefined && quien === ultimo.personaId ? `último: ${ultimo.pesoKg}` : '70.5'} />
      <button onClick={() => setVerMedidas(!verMedidas)} className="w-full rounded-xl bg-zinc-800 py-2 text-sm text-zinc-300">
        📏 Medidas (opcional) {verMedidas ? '▲' : '▼'}
      </button>
      {verMedidas && (
        <div className="grid grid-cols-2 gap-3">
          {MEDIDAS.map((m) => (
            <Campo key={m.id} etiqueta={m.nombre} valor={medidas[m.id] ?? ''} unidad={m.unidad}
              onCambio={(v) => setMedidas({ ...medidas, [m.id]: v })} />
          ))}
        </div>
      )}
      <Campo etiqueta="Nota (opcional)" valor={nota} onCambio={setNota} tipo="texto" placeholder="Ej. en ayunas" />
      <button disabled={!valido}
        onClick={() => onGuardar({
          id: registro?.id ?? nuevoId(), personaId: registro?.personaId ?? quien, fecha, pesoKg: num(peso), medidas: valoresMedidas,
          nota: nota.trim() || undefined, actualizado: Date.now(),
        })}
        className="w-full rounded-2xl bg-gradient-to-r from-red-600 to-orange-500 py-3 font-bold disabled:opacity-40">Guardar</button>
      {onBorrar && <button onClick={onBorrar} className="w-full rounded-2xl bg-zinc-800 py-3 text-sm text-red-400">🗑 Borrar registro</button>}
    </Hoja>
  );
}

/* ─────────────── Sincronización ─────────────── */

function useEstadoSync() {
  // Se guarda una copia por texto para que useSyncExternalStore reciba siempre el mismo objeto si no cambió.
  const texto = useSyncExternalStore(escucharEstado, () => JSON.stringify(leerEstado()));
  return useMemo(() => JSON.parse(texto) as ReturnType<typeof leerEstado>, [texto]);
}

function hace(ms: number): string {
  const min = Math.round((Date.now() - ms) / 60000);
  if (min < 1) return 'hace un momento';
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  return `hace ${Math.round(h / 24)} d`;
}

export function IndicadorSync() {
  const e = useEstadoSync();
  if (!e.conectado) return null;
  const [ic, txt] = e.sincronizando ? ['🔄', 'Sincronizando'] : e.error || e.reconectar ? ['⚠️', 'Revisar'] : e.pendiente ? ['☁️', 'Pendiente'] : ['✅', 'Al día'];
  return <span className="rounded-full bg-zinc-900 px-3 py-1 text-xs text-zinc-400">{ic} {txt}</span>;
}

export function TarjetaSync() {
  const e = useEstadoSync();
  const [, refrescar] = useState(0);
  useEffect(() => {
    const id = setInterval(() => refrescar((n) => n + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  return (
    <section className="space-y-3 rounded-3xl bg-zinc-900 p-4">
      <h2 className="font-bold">☁️ Respaldo en Google Drive</h2>
      <p className="text-xs text-zinc-400">
        Guarda tus ajustes, historial y salud en <b>tu</b> Google Drive, en una carpeta privada de la app (no la ves entre tus
        archivos y la app no puede ver el resto de tu Drive). Así no pierdes nada si desinstalas o cambias de celular.
      </p>
      {!CLIENT_ID ? (
        <p className="rounded-xl bg-zinc-800 p-3 text-xs text-amber-400">Esta copia de la app no tiene configurado el acceso a Google.</p>
      ) : !e.conectado ? (
        <>
          <button onClick={() => conectar()} className="w-full rounded-2xl bg-white py-3 font-bold text-zinc-900 active:scale-[0.98]">
            Conectar con Google Drive
          </button>
          {e.error && <p className="text-xs text-red-400">⚠️ {e.error}</p>}
        </>
      ) : (
        <>
          <div className="rounded-xl bg-zinc-800 p-3 text-sm">
            <div className="truncate">👤 {e.email ?? 'Cuenta de Google'}</div>
            <div className="text-xs text-zinc-400">
              {e.sincronizando ? '🔄 Sincronizando…'
                : e.reconectar ? '⚠️ Google pidió confirmar de nuevo'
                : e.error ? `⚠️ ${e.error}`
                : e.pendiente ? '☁️ Hay cambios sin subir'
                : e.ultimaSync ? `✅ Sincronizado ${hace(e.ultimaSync)}` : 'Aún sin sincronizar'}
            </div>
          </div>
          <label className="flex items-center justify-between rounded-xl bg-zinc-800 p-3 text-sm">
            <span>
              Sincronizar solo
              <span className="block text-xs text-zinc-500">Sube cada cambio y baja lo nuevo al abrir la app</span>
            </span>
            <input type="checkbox" checked={e.auto} onChange={(x) => ponerAuto(x.target.checked)} className="h-6 w-6 accent-red-500" />
          </label>
          <div className="flex gap-2">
            <button onClick={() => (e.reconectar ? conectar() : sincronizarAhora())} disabled={e.sincronizando}
              className="flex-1 rounded-2xl bg-zinc-700 py-3 text-sm font-bold disabled:opacity-40">
              {e.reconectar ? 'Reconectar' : hayToken() ? '🔄 Sincronizar ahora' : '🔄 Sincronizar'}
            </button>
            <button onClick={() => void desconectar()} className="rounded-2xl bg-zinc-800 px-4 py-3 text-sm text-zinc-400">Desconectar</button>
          </div>
        </>
      )}
      {import.meta.env.DEV && CLIENT_ID && <p className="text-[10px] text-zinc-600">Redirección: {urlApp()}</p>}
    </section>
  );
}
