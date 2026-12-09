import { useCallback, useEffect, useState } from 'react';
import { POR_ID } from './data/ejercicios';
import type { Config, ItemRutina, Rutina, TipoDia } from './data/tipos';
import { normalizarSalud, type DatosSalud } from './salud';

/**
 * Todo se guarda en el celular (localStorage). Si el usuario conecta Google Drive, `sync/` copia
 * ajustes, historial y salud a la carpeta privada de la app en SU Drive; GitHub Pages no guarda nada.
 */
export const CLAVE_CONFIG = 'gym.config.v1';
export const CLAVE_HISTORIAL = 'gym.historial.v1';
export const CLAVE_SALUD = 'gym.salud.v1';
const CLAVE_RUTINA = 'gym.rutina-actual.v1';

/** Se dispara cuando el usuario cambia algo (el sync lo escucha para subirlo). */
export const EVENTO_CAMBIO = 'gym:cambio-local';
/** Se dispara cuando el sync escribió datos que llegaron de Drive (los hooks se releen). */
export const EVENTO_REMOTO = 'gym:datos-remotos';
/** Momento (ms) del último cambio hecho por el usuario en una clave. */
export const claveTiempo = (clave: string) => `${clave}.t`;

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

export function leer<T>(clave: string, porDefecto: T): T {
  try {
    const v = localStorage.getItem(clave);
    return v ? { ...porDefecto, ...JSON.parse(v) } : porDefecto;
  } catch {
    return porDefecto;
  }
}

export function leerLista<T>(clave: string): T[] {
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
  // Si el sync trajo datos de Drive, se vuelven a leer del celular.
  useEffect(() => {
    const releer = () => setV(inicial());
    window.addEventListener(EVENTO_REMOTO, releer);
    return () => window.removeEventListener(EVENTO_REMOTO, releer);
  }, [inicial]);
  const set = useCallback((n: T) => {
    localStorage.setItem(claveTiempo(clave), String(Date.now()));
    if (n === null) localStorage.removeItem(clave);
    else localStorage.setItem(clave, JSON.stringify(n));
    setV(n);
    window.dispatchEvent(new CustomEvent(EVENTO_CAMBIO, { detail: clave }));
  }, [clave]);
  return [v, set];
}

const leerConfig = () => leer(CLAVE_CONFIG, CONFIG_INICIAL);
const leerHistorial = () => leerLista<SesionHecha>(CLAVE_HISTORIAL);
const leerSalud = (): DatosSalud => {
  try {
    return normalizarSalud(JSON.parse(localStorage.getItem(CLAVE_SALUD) ?? '{}'));
  } catch {
    return normalizarSalud({});
  }
};
const leerRutina = () => {
  try {
    return restaurarRutina(JSON.parse(localStorage.getItem(CLAVE_RUTINA) ?? 'null'));
  } catch {
    return null;
  }
};

export function useConfig() {
  return usePersistente<Config>(CLAVE_CONFIG, leerConfig);
}

export function useHistorial() {
  return usePersistente<SesionHecha[]>(CLAVE_HISTORIAL, leerHistorial);
}

export function useSalud() {
  return usePersistente<DatosSalud>(CLAVE_SALUD, leerSalud);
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
  return usePersistente<Rutina | null>(CLAVE_RUTINA, leerRutina);
}
