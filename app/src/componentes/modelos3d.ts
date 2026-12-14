/**
 * Ejercicios que ya tienen modelo realista (generado en Blender desde las mismas poses de la app,
 * ver `modelo3d/README.md`). Archivos en `public/modelos/<id>.glb`.
 */
export interface Modelo3D {
  implemento: 'barra' | 'mancuernas' | null;
  /** Banco debajo de la espalda; toma la inclinación del torso (plano, inclinado o asiento con respaldo). */
  banco?: boolean;
  /** Barra con discos chicos (peso muerto: los discos llegan al piso; con los grandes se meterían en él). */
  discosChicos?: boolean;
}

export const MODELOS_3D: Record<string, Modelo3D> = {
  'sentadilla-barra': { implemento: 'barra' },
  'press-plano-barra': { implemento: 'barra', banco: true },
  'press-inclinado-barra': { implemento: 'barra', banco: true },
  'curl-barra': { implemento: 'barra' },
  'curl-inverso': { implemento: 'barra' },
  'peso-muerto': { implemento: 'barra', discosChicos: true },
  'rumano-barra': { implemento: 'barra' },
  'remo-barra': { implemento: 'barra' },
  'press-plano-mancuernas': { implemento: 'mancuernas', banco: true },
  'press-inclinado-mancuernas': { implemento: 'mancuernas', banco: true },
  'press-militar-mancuernas': { implemento: 'mancuernas', banco: true },
  'elevacion-lateral': { implemento: 'mancuernas' },
  'curl-martillo': { implemento: 'mancuernas' },
  'rumano-mancuernas': { implemento: 'mancuernas' },
};

export type Genero = 'h' | 'm';
const CLAVE_GENERO = 'gym.modelo.genero';
export const leerGenero = (): Genero => (localStorage.getItem(CLAVE_GENERO) === 'm' ? 'm' : 'h');
export const guardarGenero = (g: Genero) => localStorage.setItem(CLAVE_GENERO, g);
