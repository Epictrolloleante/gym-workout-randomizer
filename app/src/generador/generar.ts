import { EJERCICIOS } from '../data/ejercicios';
import { PLANTILLAS } from '../data/plantillas';
import type { Config, Cupo, Ejercicio, ItemRutina, Rutina, TipoDia } from '../data/tipos';
import { generarCardio } from './cardio';
import { CALENTAMIENTO_MIN, CARDIO_EXTRA_MAX, CARDIO_MAX, CARDIO_MIN, minutosItem, prescripcion, prescripcionAbdomen } from './duracion';

export type Rng = () => number;

/** RNG con semilla (mulberry32), para pruebas reproducibles. */
export function rngConSemilla(semilla: number): Rng {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function mezclar<T>(arr: T[], rng: Rng): T[] {
  const r = [...arr];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/** Cupos del bloque de abdomen: flexión + anti-extensión (+ rotación opcional). */
export const CUPOS_ABDOMEN: Cupo[] = [
  { subgrupos: ['abs-flexion'], min: 1, max: 1 },
  { subgrupos: ['abs-antiext'], min: 1, max: 1 },
  { subgrupos: ['abs-rotacion'], min: 0, max: 1 },
];

export interface Contexto {
  config: Config;
  rng: Rng;
  /** Ids hechos en las últimas sesiones del mismo tipo de día. */
  recientes?: Set<string>;
  /** Equipo ocupado solo durante esta sesión. */
  ocupado?: Set<string>;
}

export function equipoDisponible(ej: Ejercicio, ctx: Contexto): boolean {
  return ej.equipo.some((q) => !ctx.config.equipoNoDisponible.includes(q) && !ctx.ocupado?.has(q));
}

/** Elige un ejercicio al azar que cumpla el cupo. Devuelve null si no hay candidatos. */
export function elegir(
  cupo: Cupo,
  usados: Set<string>,
  angulosHoy: Set<string>,
  ctx: Contexto,
  soloCompuesto = false,
): Ejercicio | null {
  const todos = EJERCICIOS.filter(
    (ej) =>
      cupo.subgrupos.includes(ej.subgrupo) &&
      (!cupo.angulos || (ej.angulo && cupo.angulos.includes(ej.angulo))) &&
      !usados.has(ej.id) &&
      !ctx.config.vetados.includes(ej.id) &&
      equipoDisponible(ej, ctx),
  );
  // El ejercicio principal del día debe ser pesado (compuesto) si hay alguno disponible.
  const compuestos = soloCompuesto ? todos.filter((ej) => ej.tipo === 'compuesto') : [];
  const base = compuestos.length > 0 ? compuestos : todos;
  if (base.length === 0) return null;
  // Evitar recientes si hay alternativas (nunca se relajan equipo ni vetados).
  const frescos = base.filter((ej) => !ctx.recientes?.has(ej.id));
  const candidatos = frescos.length > 0 ? frescos : base;

  const pesos = candidatos.map((ej) => {
    let p = 1;
    if (ctx.config.favoritos.includes(ej.id)) p *= 3;
    if (ej.angulo && !angulosHoy.has(`${ej.subgrupo}:${ej.angulo}`)) p *= 2;
    return p;
  });
  const total = pesos.reduce((a, b) => a + b, 0);
  let r = ctx.rng() * total;
  for (let i = 0; i < candidatos.length; i++) {
    r -= pesos[i];
    if (r <= 0) return candidatos[i];
  }
  return candidatos[candidatos.length - 1];
}

const ORDEN_TIPO = { compuesto: 0, accesorio: 1, aislamiento: 2 } as const;

function equipoPrincipal(it: ItemRutina): string {
  return it.ejercicio.equipo[0];
}

function sumar(items: ItemRutina[]): number {
  return items.reduce((a, it) => a + minutosItem(it), 0);
}

export function duracionTotal(r: Pick<Rutina, 'ejercicios' | 'abdomen' | 'cardio' | 'calentamientoMin'>): number {
  return r.calentamientoMin + sumar(r.ejercicios) + sumar(r.abdomen) + r.cardio.minutos;
}

function llenarCupos(
  cupos: Cupo[],
  ctx: Contexto,
  usados: Set<string>,
  angulosHoy: Set<string>,
  hacerItem: (ej: Ejercicio, cupo: number, opcional: boolean) => ItemRutina,
): { obligatorios: ItemRutina[]; opcionales: { cupo: number }[] } {
  const obligatorios: ItemRutina[] = [];
  const opcionales: { cupo: number }[] = [];
  cupos.forEach((cupo, i) => {
    for (let k = 0; k < cupo.min; k++) {
      const ej = elegir(cupo, usados, angulosHoy, ctx, i === 0 && k === 0);
      if (!ej) continue;
      usados.add(ej.id);
      if (ej.angulo) angulosHoy.add(`${ej.subgrupo}:${ej.angulo}`);
      obligatorios.push(hacerItem(ej, i, false));
    }
    for (let k = cupo.min; k < cupo.max; k++) opcionales.push({ cupo: i });
  });
  return { obligatorios, opcionales };
}

export interface Opciones {
  tipoDia: TipoDia;
  conAbdomen: boolean;
  fecha?: string;
}

export function generarRutina(op: Opciones, ctx: Contexto): Rutina {
  const plantilla = PLANTILLAS[op.tipoDia];
  const { duracionMin, duracionMax } = ctx.config;
  const objetivo = (duracionMin + duracionMax) / 2;
  const usados = new Set<string>();
  const angulosHoy = new Set<string>();

  const pesas = llenarCupos(plantilla.cupos, ctx, usados, angulosHoy, (ej, cupo, opcional) => ({
    ejercicio: ej, cupo, opcional, ...prescripcion(ej),
  }));
  const ejercicios = pesas.obligatorios;

  let abdomen: ItemRutina[] = [];
  let abdOpcionales: { cupo: number }[] = [];
  if (op.conAbdomen) {
    const abd = llenarCupos(CUPOS_ABDOMEN, ctx, usados, angulosHoy, (ej, cupo, opcional) => ({
      ejercicio: ej, cupo, opcional, ...prescripcionAbdomen(ej),
    }));
    abdomen = abd.obligatorios;
    abdOpcionales = abd.opcionales;
  }

  const cardio = generarCardio(op.tipoDia, ctx.config, ctx.rng, 15);
  const rutina: Rutina = {
    tipoDia: op.tipoDia,
    fecha: op.fecha ?? new Date().toISOString().slice(0, 10),
    ejercicios,
    abdomen,
    cardio,
    calentamientoMin: CALENTAMIENTO_MIN,
    duracionMin: 0,
  };

  // Agregar opcionales mientras acerquen al objetivo sin pasar del máximo.
  for (const slot of mezclar(pesas.opcionales, ctx.rng)) {
    const ej = elegir(plantilla.cupos[slot.cupo], usados, angulosHoy, ctx);
    if (!ej) continue;
    const item: ItemRutina = { ejercicio: ej, cupo: slot.cupo, opcional: true, ...prescripcion(ej) };
    const actual = duracionTotal(rutina);
    const nuevo = actual + minutosItem(item);
    if (nuevo <= duracionMax && Math.abs(nuevo - objetivo) < Math.abs(actual - objetivo)) {
      usados.add(ej.id);
      if (ej.angulo) angulosHoy.add(`${ej.subgrupo}:${ej.angulo}`);
      ejercicios.push(item);
    }
  }

  const ordenar = () => rutina.ejercicios.sort((a, b) => ORDEN_TIPO[a.ejercicio.tipo] - ORDEN_TIPO[b.ejercicio.tipo]);
  ajustarDuracion(rutina, ctx, abdOpcionales, usados, angulosHoy);
  ordenar();
  variarEquipo(rutina, ctx, usados);
  // El cambio de equipo puede mover la duración: reajustar.
  ajustarDuracion(rutina, ctx, [], usados, angulosHoy);
  ordenar();

  rutina.duracionMin = Math.round(duracionTotal(rutina));
  return rutina;
}

function ajustarDuracion(
  r: Rutina,
  ctx: Contexto,
  abdOpcionales: { cupo: number }[],
  usados: Set<string>,
  angulosHoy: Set<string>,
) {
  const { duracionMin, duracionMax } = ctx.config;

  // Muy corta: más cardio → abdomen extra → una serie más a accesorios/aislamientos.
  if (duracionTotal(r) < duracionMin) {
    r.cardio.minutos = Math.min(CARDIO_MAX, r.cardio.minutos + Math.ceil(duracionMin - duracionTotal(r)));
  }
  for (const slot of abdOpcionales) {
    if (duracionTotal(r) >= duracionMin) break;
    const ej = elegir(CUPOS_ABDOMEN[slot.cupo], usados, angulosHoy, ctx);
    if (!ej) continue;
    usados.add(ej.id);
    r.abdomen.push({ ejercicio: ej, cupo: slot.cupo, opcional: true, ...prescripcionAbdomen(ej) });
  }
  // Ejercicios extra (otra variante de un subgrupo de la plantilla) para sesiones largas.
  const cupos = PLANTILLAS[r.tipoDia].cupos;
  for (let vuelta = 0; vuelta < cupos.length * 2 && duracionTotal(r) < duracionMin; vuelta++) {
    const i = Math.floor(ctx.rng() * cupos.length);
    const ej = elegir(cupos[i], usados, angulosHoy, ctx);
    if (!ej) continue;
    const item: ItemRutina = { ejercicio: ej, cupo: i, opcional: true, ...prescripcion(ej) };
    if (duracionTotal(r) + minutosItem(item) > duracionMax) continue;
    usados.add(ej.id);
    r.ejercicios.push(item);
  }
  for (const it of r.ejercicios) {
    if (duracionTotal(r) >= duracionMin) break;
    if (it.ejercicio.tipo !== 'compuesto' && it.series < 4) it.series++;
  }
  // Sesiones largas con pocos ejercicios posibles: un poco más de cardio (útil para bajar grasa).
  if (duracionTotal(r) < duracionMin) {
    r.cardio.minutos = Math.min(CARDIO_EXTRA_MAX, r.cardio.minutos + Math.ceil(duracionMin - duracionTotal(r)));
  }

  // Muy larga: quitar opcionales → bajar series de aislamiento → menos cardio.
  while (duracionTotal(r) > duracionMax) {
    const idx = r.ejercicios.map((it) => it.opcional).lastIndexOf(true);
    if (idx === -1) break;
    r.ejercicios.splice(idx, 1);
  }
  const recortes: [tipo: string, minimo: number][] = [['aislamiento', 2], ['accesorio', 2], ['compuesto', 3]];
  for (const [tipo, minimo] of recortes) {
    for (const it of [...r.ejercicios].reverse()) {
      if (duracionTotal(r) <= duracionMax) break;
      if (it.ejercicio.tipo === tipo && it.series > minimo) it.series--;
    }
  }
  if (duracionTotal(r) > duracionMax) {
    r.cardio.minutos = Math.max(CARDIO_MIN, r.cardio.minutos - Math.ceil(duracionTotal(r) - duracionMax));
  }
  for (const it of r.abdomen) {
    if (duracionTotal(r) <= duracionMax) break;
    if (it.series > 2) it.series--;
  }
  // Último recurso (rangos muy cortos): quitar los de menor prioridad, dejando al menos 3.
  while (duracionTotal(r) > duracionMax && r.abdomen.length > 2) r.abdomen.pop();
  while (duracionTotal(r) > duracionMax && r.ejercicios.length > 3) {
    let peor = 0;
    r.ejercicios.forEach((it, i) => { if (it.cupo >= r.ejercicios[peor].cupo) peor = i; });
    r.ejercicios.splice(peor, 1);
  }
}

/** Evita 3 ejercicios seguidos con el mismo equipo re-sorteando accesorios/aislamientos. */
function variarEquipo(r: Rutina, ctx: Contexto, usados: Set<string>) {
  const plantilla = PLANTILLAS[r.tipoDia];
  for (let intento = 0; intento < 6; intento++) {
    const its = r.ejercicios;
    let malo = -1;
    for (let i = 2; i < its.length; i++) {
      const q = equipoPrincipal(its[i]);
      if (q === equipoPrincipal(its[i - 1]) && q === equipoPrincipal(its[i - 2])) { malo = i; break; }
    }
    if (malo === -1) return;
    const it = its[malo];
    const cupo = plantilla.cupos[it.cupo];
    const ej = elegir(cupo, usados, new Set(), {
      ...ctx,
      ocupado: new Set([...(ctx.ocupado ?? []), equipoPrincipal(it)]),
    });
    if (!ej) return;
    usados.add(ej.id);
    its[malo] = { ...it, ejercicio: ej, ...prescripcion(ej) };
  }
}

/**
 * Cambia un ejercicio por otro del mismo cupo (botón 🎲).
 * Con `ocupadoEquipo`, además excluye ese equipo (botón 🔒 "está ocupada").
 */
export function cambiarEjercicio(
  r: Rutina,
  bloque: 'ejercicios' | 'abdomen',
  indice: number,
  ctx: Contexto,
  ocupadoEquipo?: string,
): Rutina {
  const lista = r[bloque];
  const it = lista[indice];
  const cupos = bloque === 'abdomen' ? CUPOS_ABDOMEN : PLANTILLAS[r.tipoDia].cupos;
  const usados = new Set([...r.ejercicios, ...r.abdomen].map((x) => x.ejercicio.id));
  const ocupado = new Set(ctx.ocupado ?? []);
  if (ocupadoEquipo) ocupado.add(ocupadoEquipo);
  const ej = elegir(cupos[it.cupo], usados, new Set(), { ...ctx, ocupado }, it.ejercicio.tipo === 'compuesto');
  if (!ej) return r;
  const pres = bloque === 'abdomen' ? prescripcionAbdomen(ej) : prescripcion(ej);
  const nueva = [...lista];
  nueva[indice] = { ...it, ejercicio: ej, ...pres };
  const res = { ...r, [bloque]: nueva };
  res.duracionMin = Math.round(duracionTotal(res));
  return res;
}
