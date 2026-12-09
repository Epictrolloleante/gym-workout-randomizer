/**
 * Simulación de uso real: varias "parejas" usando la app durante 12 semanas.
 * Usa exactamente las mismas funciones que la app (iniciarSesion / registrarSesion).
 */
import { describe, expect, it } from 'vitest';
import { DIST_POR_ID, PLANTILLAS } from './data/plantillas';
import type { Config, Musculo, TipoDia } from './data/tipos';
import { CONFIG_INICIAL, type SesionHecha } from './estado';
import { rngConSemilla, type Rng } from './generador/generar';
import { DIAS_RESCATE_ABDOMEN, diaQueToca } from './generador/rotacion';
import { diasEntre, fechaLocal, iniciarSesion, registrarSesion } from './sesion';

const SEMANAS = 12;
const PAREJAS = 40;

interface Hallazgo {
  semilla: number;
  fecha: string;
  problema: string;
}

interface Resultado {
  hallazgos: Hallazgo[];
  sesiones: number;
  maxHuecoAbdomen: number;
  maxSesionesSinAbdomen: number;
  setsPorMusculoSemana: Partial<Record<Musculo, number>>;
  distintos: number;
  traslapePromedio: number;
  repiteCercano: number;
}

function sumarDias(fecha: string, n: number): string {
  const [y, m, d] = fecha.split('-').map(Number);
  return fechaLocal(new Date(y, m - 1, d + n));
}

function elegirDias(rng: Rng): number[] {
  const cuantos = 3 + Math.floor(rng() * 3); // 3 a 5 días
  const dias = [0, 1, 2, 3, 4, 5, 6].sort(() => rng() - 0.5).slice(0, cuantos);
  return dias.sort((a, b) => a - b);
}

function simular(semilla: number, inicial: Partial<Config> = {}): Resultado {
  const rng = rngConSemilla(semilla);
  let config: Config = { ...CONFIG_INICIAL, ...inicial };
  let historial: SesionHecha[] = [];
  const hallazgos: Hallazgo[] = [];
  const sets: Partial<Record<Musculo, number>> = {};
  const usados = new Set<string>();
  let traslapes = 0;
  let repCercanos = 0;
  let totalIds = 0;
  let comparaciones = 0;
  let ultimaAbd: string | null = null;
  let maxHueco = 0;
  let sinAbd = 0;
  let maxSinAbd = 0;
  const inicio = '2027-01-04'; // lunes

  for (let semana = 0; semana < SEMANAS; semana++) {
    // A media simulación cambian de distribución ("nos aburrimos").
    if (semana === SEMANAS / 2) config = { ...config, distribucion: 'ppl', posicion: 0 };
    // Una semana la caminadora y el hack están descompuestos.
    const equipoNoDisponible = semana === 3 ? ['hack', 'smith'] : [];
    config = { ...config, equipoNoDisponible };

    for (const dia of elegirDias(rng)) {
      const hoy = sumarDias(inicio, semana * 7 + dia);
      const toca = diaQueToca(config);
      // 15% de las veces eligen otro día del catálogo.
      const tipos = Object.keys(PLANTILLAS) as TipoDia[];
      const tipoDia = rng() < 0.15 ? tipos[Math.floor(rng() * tipos.length)] : toca;

      const rutina = iniciarSesion(config, historial, tipoDia, rng, hoy);
      const err = (problema: string) => hallazgos.push({ semilla, fecha: hoy, problema });

      // 1) Duración dentro del rango.
      if (rutina.duracionMin < config.duracionMin - 1 || rutina.duracionMin > config.duracionMax + 1) {
        err(`duración ${rutina.duracionMin} fuera de ${config.duracionMin}–${config.duracionMax} (${tipoDia})`);
      }
      // 2) Sin repetidos y compuesto primero.
      const ids = [...rutina.ejercicios, ...rutina.abdomen].map((x) => x.ejercicio.id);
      if (new Set(ids).size !== ids.length) err(`ejercicio repetido en ${tipoDia}`);
      // Si la rutina trae algún compuesto, debe ir primero (un día de brazo puede no traer ninguno).
      if (rutina.ejercicios.some((x) => x.ejercicio.tipo === 'compuesto') && rutina.ejercicios[0].ejercicio.tipo !== 'compuesto') {
        err(`no empieza con compuesto (${tipoDia})`);
      }
      // 3) Equipo no disponible.
      for (const it of rutina.ejercicios) {
        if (!it.ejercicio.equipo.some((q) => !equipoNoDisponible.includes(q))) err(`usa equipo descompuesto: ${it.ejercicio.id}`);
      }
      // 4) Regla de rescate de abdomen.
      if (ultimaAbd && diasEntre(ultimaAbd, hoy) >= DIAS_RESCATE_ABDOMEN && rutina.abdomen.length === 0) {
        err(`${diasEntre(ultimaAbd, hoy)} días sin abdomen y no lo incluyó`);
      }
      // 5) Variedad respecto a la sesión anterior del mismo tipo.
      const anterior = [...historial].reverse().find((s) => s.tipoDia === tipoDia);
      if (anterior) {
        const rep = rutina.ejercicios.filter((it) => anterior.ejercicios.includes(it.ejercicio.id)).length;
        traslapes += rep / rutina.ejercicios.length;
        comparaciones++;
      }

      // 5b) Repetición respecto a las 2 sesiones anteriores (cualquier tipo de día).
      const previos = new Set(historial.slice(-2).flatMap((s) => [...s.ejercicios, ...(s.abdominales ?? [])]));
      repCercanos += ids.filter((x) => previos.has(x)).length;
      totalIds += ids.length;

      // Volumen: series por músculo principal.
      for (const it of [...rutina.ejercicios, ...rutina.abdomen]) {
        usados.add(it.ejercicio.id);
        for (const m of it.ejercicio.primarios) sets[m] = (sets[m] ?? 0) + it.series;
      }

      const antes = config.posicion;
      const r = registrarSesion(config, historial, rutina, hoy);
      // 6) Rotación: avanza solo si hicieron el día que tocaba.
      if (tipoDia === toca && r.config.posicion !== antes + 1) err('no avanzó la rotación');
      if (tipoDia !== toca && r.config.posicion !== antes) err('avanzó la rotación con un día distinto');
      config = r.config;
      historial = r.historial;

      if (rutina.abdomen.length > 0) {
        if (ultimaAbd) maxHueco = Math.max(maxHueco, diasEntre(ultimaAbd, hoy));
        ultimaAbd = hoy;
        sinAbd = 0;
      } else {
        maxSinAbd = Math.max(maxSinAbd, ++sinAbd);
      }
    }
  }

  const porSemana = Object.fromEntries(Object.entries(sets).map(([m, n]) => [m, Math.round((n / SEMANAS) * 10) / 10]));
  return {
    hallazgos,
    sesiones: historial.length,
    maxHuecoAbdomen: maxHueco,
    maxSesionesSinAbdomen: maxSinAbd,
    setsPorMusculoSemana: porSemana,
    distintos: usados.size,
    traslapePromedio: comparaciones ? traslapes / comparaciones : 0,
    repiteCercano: totalIds ? repCercanos / totalIds : 0,
  };
}

describe(`simulación: ${PAREJAS} parejas × ${SEMANAS} semanas`, () => {
  const rangos: [number, number][] = [[65, 80], [55, 65], [80, 95]];
  const resultados = Array.from({ length: PAREJAS }, (_, i) => {
    const [duracionMin, duracionMax] = rangos[i % rangos.length];
    return simular(1000 + i, { duracionMin, duracionMax });
  });
  const hallazgos = resultados.flatMap((r) => r.hallazgos);

  it('ninguna regla se rompe en ninguna sesión', () => {
    if (hallazgos.length) console.log(hallazgos.slice(0, 20));
    expect(hallazgos).toEqual([]);
  });

  it('abdomen: nunca más de 4 sesiones seguidas sin abdomen (4 días seguidos caben en los 5 de margen)', () => {
    // Los huecos en días dependen de cuándo vayan al gym; lo que controla la app son las sesiones.
    for (const r of resultados) expect(r.maxSesionesSinAbdomen).toBeLessThanOrEqual(4);
  });

  it('variedad: poca repetición entre sesiones del mismo tipo', () => {
    const prom = resultados.reduce((a, r) => a + r.traslapePromedio, 0) / resultados.length;
    expect(prom).toBeLessThan(0.25);
  });

  it('variedad: casi nada se repite de las 2 sesiones anteriores', () => {
    const prom = resultados.reduce((a, r) => a + r.repiteCercano, 0) / resultados.length;
    console.log('repetidos vs 2 sesiones previas:', Math.round(prom * 100) + '%');
    expect(prom).toBeLessThan(0.05);
  });

  it('reporte de volumen y variedad', () => {
    const musculos = Object.keys(resultados[0].setsPorMusculoSemana) as Musculo[];
    const prom = Object.fromEntries(
      musculos.map((m) => [m, Math.round((resultados.reduce((a, r) => a + (r.setsPorMusculoSemana[m] ?? 0), 0) / resultados.length) * 10) / 10]),
    );
    const resumen = {
      sesionesPromedio: Math.round(resultados.reduce((a, r) => a + r.sesiones, 0) / resultados.length),
      ejerciciosDistintosPromedio: Math.round(resultados.reduce((a, r) => a + r.distintos, 0) / resultados.length),
      traslapePromedio: Math.round((resultados.reduce((a, r) => a + r.traslapePromedio, 0) / resultados.length) * 100) + '%',
      maxHuecoAbdomenDias: Math.max(...resultados.map((r) => r.maxHuecoAbdomen)),
      maxSesionesSinAbdomen: Math.max(...resultados.map((r) => r.maxSesionesSinAbdomen)),
      seriesPorMusculoPorSemana: prom,
      distribuciones: [...DIST_POR_ID.keys()].length,
    };
    console.log(JSON.stringify(resumen, null, 2));
    expect(resumen.sesionesPromedio).toBeGreaterThan(40);
  });
});
