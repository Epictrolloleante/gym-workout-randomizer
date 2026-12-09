import { describe, expect, it } from 'vitest';
import { EJERCICIOS } from '../data/ejercicios';
import { PLANTILLAS } from '../data/plantillas';
import type { Config, TipoDia } from '../data/tipos';
import { cambiarCardio } from './cardio';
import { cambiarEjercicio, duracionTotal, generarRutina, rngConSemilla } from './generar';
import { diaQueToca, tocaAbdomen } from './rotacion';

const config = (over: Partial<Config> = {}): Config => ({
  distribucion: 'tp-ppl',
  posicion: 0,
  duracionMin: 65,
  duracionMax: 80,
  equipoNoDisponible: [],
  cardioPocoDisponible: ['caminadora'],
  vetados: [],
  favoritos: [],
  ...over,
});

const DIAS = Object.keys(PLANTILLAS) as TipoDia[];
const N = 300;

describe('catálogo', () => {
  it('ids únicos y máximo 3 tips', () => {
    const ids = EJERCICIOS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of EJERCICIOS) expect(e.tips.length).toBeLessThanOrEqual(3);
  });
});

describe('generador', () => {
  it('Brazo siempre trae ≥2 bíceps y ≥2 tríceps', () => {
    for (let s = 0; s < N; s++) {
      const r = generarRutina({ tipoDia: 'brazo', conAbdomen: false }, { config: config(), rng: rngConSemilla(s) });
      const sub = r.ejercicios.map((it) => it.ejercicio.subgrupo);
      expect(sub.filter((x) => x === 'biceps').length).toBeGreaterThanOrEqual(2);
      expect(sub.filter((x) => x === 'triceps').length).toBeGreaterThanOrEqual(2);
    }
  });

  it('Empuje trae tríceps sobre la cabeza y pegado', () => {
    for (let s = 0; s < N; s++) {
      const r = generarRutina({ tipoDia: 'empuje', conAbdomen: false }, { config: config(), rng: rngConSemilla(s) });
      const ang = r.ejercicios.filter((it) => it.ejercicio.subgrupo === 'triceps').map((it) => it.ejercicio.angulo);
      expect(ang).toContain('cabeza');
      expect(ang).toContain('pegado');
    }
  });

  it('duración dentro del rango para todos los días, con y sin abdomen', () => {
    for (const tipoDia of DIAS) {
      for (const conAbdomen of [false, true]) {
        for (let s = 0; s < 100; s++) {
          const r = generarRutina({ tipoDia, conAbdomen }, { config: config(), rng: rngConSemilla(s) });
          expect(r.duracionMin, `${tipoDia} abd=${conAbdomen} s=${s}`).toBeGreaterThanOrEqual(65 - 1);
          expect(r.duracionMin, `${tipoDia} abd=${conAbdomen} s=${s}`).toBeLessThanOrEqual(80 + 1);
        }
      }
    }
  });

  it('duración dentro de rangos cortos y largos', () => {
    for (const [mn, mx] of [[45, 55], [55, 65], [85, 95], [90, 110]]) {
      for (const tipoDia of DIAS) {
        for (const conAbdomen of [false, true]) {
          for (let s = 0; s < 40; s++) {
            const r = generarRutina({ tipoDia, conAbdomen }, { config: config({ duracionMin: mn, duracionMax: mx }), rng: rngConSemilla(s) });
            expect(r.duracionMin, `${mn}-${mx} ${tipoDia} abd=${conAbdomen}`).toBeGreaterThanOrEqual(mn - 1);
            expect(r.duracionMin, `${mn}-${mx} ${tipoDia} abd=${conAbdomen}`).toBeLessThanOrEqual(mx + 1);
          }
        }
      }
    }
  });

  it('sin ejercicios repetidos y compuestos primero', () => {
    for (let s = 0; s < N; s++) {
      const r = generarRutina({ tipoDia: 'pierna', conAbdomen: true }, { config: config(), rng: rngConSemilla(s) });
      const ids = [...r.ejercicios, ...r.abdomen].map((it) => it.ejercicio.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(r.ejercicios[0].ejercicio.tipo).toBe('compuesto');
    }
  });

  it('respeta equipo no disponible', () => {
    const cfg = config({ equipoNoDisponible: ['smith', 'hack', 'polea'] });
    for (let s = 0; s < N; s++) {
      const r = generarRutina({ tipoDia: 'pierna', conAbdomen: true }, { config: cfg, rng: rngConSemilla(s) });
      for (const it of [...r.ejercicios, ...r.abdomen]) {
        expect(it.ejercicio.equipo.some((q) => !cfg.equipoNoDisponible.includes(q))).toBe(true);
      }
    }
  });

  it('evita recientes cuando hay alternativas', () => {
    const r1 = generarRutina({ tipoDia: 'jalon', conAbdomen: false }, { config: config(), rng: rngConSemilla(1) });
    const recientes = new Set(r1.ejercicios.map((it) => it.ejercicio.id));
    const r2 = generarRutina({ tipoDia: 'jalon', conAbdomen: false }, { config: config(), rng: rngConSemilla(2), recientes });
    const repetidos = r2.ejercicios.filter((it) => recientes.has(it.ejercicio.id));
    expect(repetidos.length).toBeLessThanOrEqual(1);
  });

  it('🎲 cambia dentro del mismo subgrupo', () => {
    for (let s = 0; s < 50; s++) {
      const ctx = { config: config(), rng: rngConSemilla(s) };
      const r = generarRutina({ tipoDia: 'brazo', conAbdomen: false }, ctx);
      const r2 = cambiarEjercicio(r, 'ejercicios', 0, ctx);
      expect(r2.ejercicios[0].ejercicio.subgrupo).toBe(r.ejercicios[0].ejercicio.subgrupo);
      expect(Math.round(duracionTotal(r2))).toBe(r2.duracionMin);
    }
  });

  it('🔒 máquina ocupada cambia a otro equipo', () => {
    const ctx = { config: config(), rng: rngConSemilla(7) };
    const r = generarRutina({ tipoDia: 'pierna', conAbdomen: false }, ctx);
    const equipo = r.ejercicios[0].ejercicio.equipo[0];
    const r2 = cambiarEjercicio(r, 'ejercicios', 0, ctx, equipo);
    expect(r2.ejercicios[0].ejercicio.equipo).not.toEqual([equipo]);
  });
});

describe('cardio', () => {
  it('después de pierna siempre es suave', () => {
    for (let s = 0; s < N; s++) {
      const r = generarRutina({ tipoDia: 'pierna', conAbdomen: false }, { config: config(), rng: rngConSemilla(s) });
      expect(['Zona 2 constante', 'Caminata inclinada']).toContain(r.cardio.formato);
    }
  });

  it('caminadora ocupada → misma duración en otra máquina; todo ocupado → circuito', () => {
    const rng = rngConSemilla(3);
    const actual = { maquina: 'caminadora' as const, formato: 'Caminata inclinada', detalle: '', minutos: 15 };
    const b = cambiarCardio(actual, [], config(), rng);
    expect(b.maquina).not.toBe('caminadora');
    expect(b.minutos).toBe(15);
    const c = cambiarCardio(actual, ['bici', 'eliptica'], config(), rng);
    expect(c.maquina).toBe('circuito');
  });
});

describe('rotación y abdomen', () => {
  it('sigue la secuencia', () => {
    expect(diaQueToca(config({ posicion: 0 }))).toBe('torso');
    expect(diaQueToca(config({ posicion: 3 }))).toBe('jalon');
    expect(diaQueToca(config({ posicion: 5 }))).toBe('torso');
  });
  it('abdomen asignado y regla de rescate', () => {
    expect(tocaAbdomen(config(), 'torso', 1)).toBe(true);
    expect(tocaAbdomen(config(), 'pierna', 2)).toBe(false);
    expect(tocaAbdomen(config(), 'pierna', 4)).toBe(false);
    expect(tocaAbdomen(config(), 'pierna', 5)).toBe(true);
  });
});
