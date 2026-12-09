import { useEffect, useState } from 'react';
import type { Config, Rutina, TipoDia } from './data/tipos';

/** Todo se guarda solo en el celular (localStorage). Nada sale a internet. */
const CLAVE_CONFIG = 'gym.config.v1';
const CLAVE_HISTORIAL = 'gym.historial.v1';
const CLAVE_RUTINA = 'gym.rutina-actual.v1';

export const CONFIG_INICIAL: Config = {
  distribucion: 'tp-ppl',
  posicion: 0,
  duracionMin: 65,
  duracionMax: 80,
  equipoNoDisponible: [],
  cardioPocoDisponible: ['caminadora'],
  vetados: [],
  favoritos: [],
};

export interface SesionHecha {
  fecha: string;
  tipoDia: TipoDia;
  ejercicios: string[];
  abdomen: boolean;
  distribucion: string;
}

function leer<T>(clave: string, porDefecto: T): T {
  try {
    const v = localStorage.getItem(clave);
    return v ? { ...porDefecto, ...JSON.parse(v) } : porDefecto;
  } catch {
    return porDefecto;
  }
}

function leerLista<T>(clave: string): T[] {
  try {
    return JSON.parse(localStorage.getItem(clave) ?? '[]');
  } catch {
    return [];
  }
}

function usePersistente<T>(clave: string, inicial: () => T): [T, (v: T) => void] {
  const [v, setV] = useState<T>(inicial);
  useEffect(() => {
    if (v === null) localStorage.removeItem(clave);
    else localStorage.setItem(clave, JSON.stringify(v));
  }, [clave, v]);
  return [v, setV];
}

export function useConfig() {
  return usePersistente<Config>(CLAVE_CONFIG, () => leer(CLAVE_CONFIG, CONFIG_INICIAL));
}

export function useHistorial() {
  return usePersistente<SesionHecha[]>(CLAVE_HISTORIAL, () => leerLista(CLAVE_HISTORIAL));
}

export function useRutinaActual() {
  return usePersistente<Rutina | null>(CLAVE_RUTINA, () => {
    try {
      return JSON.parse(localStorage.getItem(CLAVE_RUTINA) ?? 'null');
    } catch {
      return null;
    }
  });
}

/** Ids de las últimas 2 sesiones del mismo tipo de día (para no repetir). */
export function recientes(historial: SesionHecha[], tipoDia: TipoDia): Set<string> {
  return new Set(historial.filter((s) => s.tipoDia === tipoDia).slice(-2).flatMap((s) => s.ejercicios));
}

export function diasDesdeAbdomen(historial: SesionHecha[], hoy = new Date()): number | null {
  const ultima = [...historial].reverse().find((s) => s.abdomen);
  if (!ultima) return null;
  return Math.floor((hoy.getTime() - new Date(ultima.fecha).getTime()) / 86_400_000);
}

/** Días promedio por semana en las últimas 3 semanas. */
export function diasPorSemana(historial: SesionHecha[], hoy = new Date()): number {
  const limite = hoy.getTime() - 21 * 86_400_000;
  const n = new Set(historial.filter((s) => new Date(s.fecha).getTime() >= limite).map((s) => s.fecha)).size;
  return n / 3;
}
