/**
 * Ejercicios que ya tienen modelo realista (generado en Blender desde las mismas poses de la app,
 * ver `modelo3d/README.md`). Archivos en `public/modelos/<id>.glb`.
 */
export interface Modelo3D {
  implemento: 'barra' | 'mancuernas' | null;
  /** Banco plano debajo de la espalda. */
  banco?: boolean;
}

export const MODELOS_3D: Record<string, Modelo3D> = {
  'sentadilla-barra': { implemento: 'barra' },
  'press-plano-barra': { implemento: 'barra', banco: true },
  'curl-barra': { implemento: 'barra' },
};

export type Genero = 'h' | 'm';
const CLAVE_GENERO = 'gym.modelo.genero';
export const leerGenero = (): Genero => (localStorage.getItem(CLAVE_GENERO) === 'm' ? 'm' : 'h');
export const guardarGenero = (g: Genero) => localStorage.setItem(CLAVE_GENERO, g);
