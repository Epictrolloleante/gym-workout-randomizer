/** Seguimiento de peso y medidas de una o varias personas. Lógica pura (sin React) para poder probarla. */

export type Medida = 'cintura' | 'cadera' | 'pecho' | 'brazo' | 'muslo' | 'cuello' | 'grasa';

export const MEDIDAS: { id: Medida; nombre: string; unidad: string }[] = [
  { id: 'cintura', nombre: 'Cintura', unidad: 'cm' },
  { id: 'cadera', nombre: 'Cadera', unidad: 'cm' },
  { id: 'pecho', nombre: 'Pecho', unidad: 'cm' },
  { id: 'brazo', nombre: 'Brazo', unidad: 'cm' },
  { id: 'muslo', nombre: 'Muslo', unidad: 'cm' },
  { id: 'cuello', nombre: 'Cuello', unidad: 'cm' },
  { id: 'grasa', nombre: '% grasa', unidad: '%' },
];

export const COLORES = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899'];

export interface Persona {
  id: string;
  nombre: string;
  color: string;
  estaturaCm?: number;
  metaKg?: number;
  /** Milisegundos de la última edición: gana la más reciente al sincronizar. */
  actualizado: number;
  /** Borrado lógico: se conserva para que el borrado también se sincronice. */
  borrado?: boolean;
}

export interface Registro {
  id: string;
  personaId: string;
  /** AAAA-MM-DD */
  fecha: string;
  pesoKg?: number;
  medidas: Partial<Record<Medida, number>>;
  nota?: string;
  actualizado: number;
  borrado?: boolean;
}

export interface DatosSalud {
  personas: Persona[];
  registros: Registro[];
}

export const SALUD_VACIA: DatosSalud = { personas: [], registros: [] };

export const nuevoId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** Une dos listas por id; si los dos lados tienen el mismo elemento gana el editado al último. */
export function mezclarPorId<T extends { id: string; actualizado: number }>(a: T[], b: T[]): T[] {
  const m = new Map<string, T>();
  for (const x of [...a, ...b]) {
    const y = m.get(x.id);
    if (!y || x.actualizado > y.actualizado) m.set(x.id, x);
  }
  return [...m.values()];
}

export function mezclarSalud(a: DatosSalud, b: DatosSalud): DatosSalud {
  return { personas: mezclarPorId(a.personas, b.personas), registros: mezclarPorId(a.registros, b.registros) };
}

/** Acepta cualquier cosa (lo que venga del celular o de Drive) y devuelve datos válidos. */
export function normalizarSalud(x: unknown): DatosSalud {
  const o = (x && typeof x === 'object' ? x : {}) as Partial<DatosSalud>;
  const personas = Array.isArray(o.personas)
    ? o.personas.filter((p): p is Persona => !!p && typeof p.id === 'string' && typeof p.nombre === 'string')
    : [];
  const registros = Array.isArray(o.registros)
    ? o.registros
        .filter((r): r is Registro => !!r && typeof r.id === 'string' && typeof r.personaId === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.fecha))
        .map((r) => ({ ...r, medidas: r.medidas && typeof r.medidas === 'object' ? r.medidas : {} }))
    : [];
  return {
    personas: personas.map((p) => ({ ...p, actualizado: Number(p.actualizado) || 0 })),
    registros: registros.map((r) => ({ ...r, actualizado: Number(r.actualizado) || 0 })),
  };
}

export const personasVivas = (d: DatosSalud) => d.personas.filter((p) => !p.borrado);

export const registrosDe = (d: DatosSalud, personaId: string) =>
  d.registros.filter((r) => !r.borrado && r.personaId === personaId).sort((x, y) => x.fecha.localeCompare(y.fecha) || x.actualizado - y.actualizado);

export interface Punto {
  fecha: string;
  valor: number;
}

/** Valores de un campo en orden de fecha; si hay varios el mismo día cuenta el último capturado. */
export function serie(registros: Registro[], campo: 'peso' | Medida, desde?: string): Punto[] {
  const porDia = new Map<string, number>();
  for (const r of registros) {
    if (desde && r.fecha < desde) continue;
    const v = campo === 'peso' ? r.pesoKg : r.medidas[campo];
    if (typeof v === 'number' && Number.isFinite(v)) porDia.set(r.fecha, v);
  }
  return [...porDia].map(([fecha, valor]) => ({ fecha, valor })).sort((a, b) => a.fecha.localeCompare(b.fecha));
}

export function imc(pesoKg: number, estaturaCm: number): number {
  const m = estaturaCm / 100;
  return pesoKg / (m * m);
}

export function categoriaImc(v: number): string {
  if (v < 18.5) return 'bajo';
  if (v < 25) return 'normal';
  if (v < 30) return 'sobrepeso';
  return 'obesidad';
}

/** Fecha AAAA-MM-DD de hace `dias` días a partir de `hoy`. */
export function haceDias(hoy: string, dias: number): string {
  const [y, m, d] = hoy.split('-').map(Number);
  const f = new Date(y, m - 1, d - dias);
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
}

/** Días entre dos fechas AAAA-MM-DD. */
export function diasEntreFechas(a: string, b: string): number {
  const t = (s: string) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((t(b) - t(a)) / 86400000);
}

export interface Resumen {
  actual: Punto;
  /** Cambio contra el primer valor del periodo (null si solo hay uno). */
  cambio: number | null;
  min: number;
  max: number;
}

export function resumen(puntos: Punto[]): Resumen | null {
  if (puntos.length === 0) return null;
  const valores = puntos.map((p) => p.valor);
  const actual = puntos[puntos.length - 1];
  return {
    actual,
    cambio: puntos.length > 1 ? actual.valor - puntos[0].valor : null,
    min: Math.min(...valores),
    max: Math.max(...valores),
  };
}
