import { useEffect, useState } from 'react';
import { POR_ID } from './data/ejercicios';
import type { Config, ItemRutina, Rutina, TipoDia } from './data/tipos';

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
  /** Ids de los ejercicios de abdomen (opcional: historiales viejos no lo tienen). */
  abdominales?: string[];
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

/**
 * La rutina guardada trae una copia de cada ejercicio. Al abrir la app se reemplaza por la versión
 * actual del catálogo (nombre, animación, tips), y se quitan ejercicios que ya no existan.
 * Sin esto, una actualización que cambie una animación puede tumbar la app al abrirla.
 */
export function restaurarRutina(guardada: unknown): Rutina | null {
  if (!guardada || typeof guardada !== 'object') return null;
  const r = guardada as Rutina;
  if (!Array.isArray(r.ejercicios) || !Array.isArray(r.abdomen) || !r.cardio) return null;
  const actualizar = (lista: ItemRutina[]) =>
    lista.flatMap((it) => {
      const ejercicio = it?.ejercicio?.id ? POR_ID.get(it.ejercicio.id) : undefined;
      return ejercicio ? [{ ...it, ejercicio }] : [];
    });
  const ejercicios = actualizar(r.ejercicios);
  if (ejercicios.length === 0) return null;
  return { ...r, ejercicios, abdomen: actualizar(r.abdomen) };
}

export function useRutinaActual() {
  return usePersistente<Rutina | null>(CLAVE_RUTINA, () => {
    try {
      return restaurarRutina(JSON.parse(localStorage.getItem(CLAVE_RUTINA) ?? 'null'));
    } catch {
      return null;
    }
  });
}
