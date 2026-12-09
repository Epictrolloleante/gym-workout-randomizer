import { describe, expect, it } from 'vitest';
import { haceDias, imc, mezclarSalud, normalizarSalud, registrosDe, resumen, serie, type Registro } from './salud';
import { huella, mezclarRespaldo, normalizarRespaldo, type Respaldo } from './sync/respaldo';
import { CONFIG_INICIAL } from './estado';

const reg = (id: string, fecha: string, pesoKg: number | undefined, actualizado = 1, extra: Partial<Registro> = {}): Registro => ({
  id, personaId: 'p1', fecha, pesoKg, medidas: {}, actualizado, ...extra,
});

describe('salud', () => {
  it('serie ordena por fecha, ignora vacíos y deja el último del mismo día', () => {
    const s = serie([reg('a', '2026-12-05', 80), reg('b', '2026-12-01', 82), reg('c', '2026-12-05', 79.5), reg('d', '2026-12-03', undefined)], 'peso');
    expect(s).toEqual([{ fecha: '2026-12-01', valor: 82 }, { fecha: '2026-12-05', valor: 79.5 }]);
    expect(serie([reg('a', '2026-11-01', 85), reg('b', '2026-12-01', 82)], 'peso', '2026-11-15')).toHaveLength(1);
  });

  it('resumen, IMC y fechas', () => {
    const r = resumen([{ fecha: '2026-01-01', valor: 90 }, { fecha: '2026-02-01', valor: 86 }, { fecha: '2026-03-01', valor: 87 }])!;
    expect(r.cambio).toBe(-3);
    expect(r.min).toBe(86);
    expect(resumen([])).toBeNull();
    expect(imc(80, 180)).toBeCloseTo(24.69, 2);
    expect(haceDias('2026-03-01', 1)).toBe('2026-02-28');
  });

  it('registros borrados no se muestran', () => {
    const d = { personas: [], registros: [reg('a', '2026-12-01', 80), reg('b', '2026-12-02', 81, 1, { borrado: true })] };
    expect(registrosDe(d, 'p1').map((x) => x.id)).toEqual(['a']);
  });

  it('al mezclar gana la edición más reciente, y los borrados se respetan', () => {
    const tel1 = { personas: [], registros: [reg('a', '2026-12-01', 80, 5), reg('b', '2026-12-02', 81, 2)] };
    const tel2 = { personas: [], registros: [reg('a', '2026-12-01', 79, 3), reg('b', '2026-12-02', 81, 9, { borrado: true }), reg('c', '2026-12-03', 78, 1)] };
    const m = mezclarSalud(tel1, tel2);
    expect(m.registros.find((x) => x.id === 'a')!.pesoKg).toBe(80);
    expect(m.registros.find((x) => x.id === 'b')!.borrado).toBe(true);
    expect(m.registros).toHaveLength(3);
    expect(mezclarSalud(tel2, tel1)).toEqual({ personas: [], registros: expect.arrayContaining(m.registros) });
  });

  it('datos corruptos no tumban la app', () => {
    expect(normalizarSalud(null)).toEqual({ personas: [], registros: [] });
    expect(normalizarSalud({ personas: [{ id: 1 }], registros: [{ id: 'x', personaId: 'p', fecha: 'ayer' }] })).toEqual({ personas: [], registros: [] });
  });
});

describe('respaldo en Drive', () => {
  const base = (cambios: Partial<Respaldo>): Respaldo => ({ version: 1, config: null, historial: [], salud: { personas: [], registros: [] }, ...cambios });
  const sesion = (fecha: string) => ({ fecha, tipoDia: 'pierna' as const, ejercicios: ['sentadilla'], abdomen: false, distribucion: 'tp-ppl' });

  it('celular nuevo (vacío) recibe todo lo de Drive', () => {
    const remoto = base({ config: { valor: { ...CONFIG_INICIAL, duracionMin: 50 }, t: 10 }, historial: [sesion('2026-12-01')] });
    const m = mezclarRespaldo(base({}), remoto);
    expect(m.config?.valor.duracionMin).toBe(50);
    expect(m.historial).toHaveLength(1);
  });

  it('ajustes: gana el cambiado al último; historial se junta sin duplicar', () => {
    const local = base({ config: { valor: { ...CONFIG_INICIAL, duracionMin: 60 }, t: 20 }, historial: [sesion('2026-12-01'), sesion('2026-12-03')] });
    const remoto = base({ config: { valor: { ...CONFIG_INICIAL, duracionMin: 50 }, t: 10 }, historial: [sesion('2026-12-01'), sesion('2026-12-02')] });
    const m = mezclarRespaldo(local, remoto);
    expect(m.config?.valor.duracionMin).toBe(60);
    expect(m.historial.map((s) => s.fecha)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03']);
    expect(huella(mezclarRespaldo(remoto, local))).toBe(huella(m));
  });

  it('un archivo de Drive dañado no borra nada', () => {
    const r = normalizarRespaldo('basura');
    expect(r).toEqual(base({}));
    const local = base({ historial: [sesion('2026-12-01')] });
    expect(huella(mezclarRespaldo(local, r))).toBe(huella(local));
  });
});
