export type Tipo = 'compuesto' | 'accesorio' | 'aislamiento';

export type Subgrupo =
  // pierna
  | 'cuad-comp' | 'cadera-comp' | 'unilateral' | 'cuad-aisl' | 'fem-aisl' | 'gluteo' | 'aductor' | 'pantorrilla'
  // pecho
  | 'pecho-plano' | 'pecho-inclinado' | 'pecho-apertura'
  // espalda
  | 'esp-vertical' | 'esp-horizontal' | 'esp-extra'
  // hombro
  | 'hombro-press' | 'hombro-lateral' | 'delt-posterior'
  // brazo
  | 'biceps' | 'triceps' | 'antebrazo'
  // abdomen
  | 'abs-flexion' | 'abs-antiext' | 'abs-rotacion';

/** Músculos que se dibujan en el mapa muscular. */
export type Musculo =
  | 'pecho' | 'deltoide-frontal' | 'deltoide-lateral' | 'deltoide-posterior'
  | 'biceps' | 'triceps' | 'antebrazo'
  | 'dorsal' | 'trapecio' | 'espalda-media' | 'lumbar'
  | 'abdomen' | 'oblicuos'
  | 'gluteo' | 'cuadriceps' | 'femoral' | 'aductores' | 'abductores' | 'pantorrilla';

/** Patrón de movimiento: define qué animación SVG se usa. */
export type Patron =
  | 'sentadilla' | 'prensa' | 'bisagra' | 'hip-thrust' | 'zancada' | 'ext-rodilla' | 'curl-femoral' | 'curl-femoral-acostado' | 'pantorrilla' | 'pantorrilla-prensa'
  | 'abduccion' | 'abduccion-pie' | 'aduccion' | 'patada-gluteo'
  | 'press-horizontal' | 'press-declinado' | 'press-inclinado' | 'press-vertical' | 'press-arnold' | 'apertura' | 'bisagra-una' | 'hip-thrust-una' | 'pantorrilla-una' | 'pantorrilla-sentado' | 'peso-muerto' | 'sentadilla-sumo' | 'pullover-mancuerna' | 'apertura-banco' | 'apertura-inclinada' | 'cruce-polea' | 'cruce-polea-baja' | 'cruce-polea-alta' | 'apertura-maquina' | 'fondos' | 'fondos-pecho' | 'fondos-sentado'
  | 'remo' | 'remo-inclinado' | 'jalon' | 'jalon-frente' | 'jalon-maquina' | 'jalon-cerrado' | 'dominada' | 'pullover'
  | 'encogimiento' | 'remo-menton'
  | 'face-pull' | 'curl-detras' | 'curl-inclinado' | 'curl-predicador' | 'curl-concentrado' | 'curl-arana'
  | 'curl' | 'curl-polea' | 'curl-martillo' | 'curl-martillo-polea' | 'ext-triceps-arriba' | 'ext-triceps-polea' | 'pushdown' | 'patada-triceps' | 'elev-lateral' | 'elev-lateral-sentado' | 'elev-lateral-una' | 'pajaros' | 'pajaros-maquina' | 'pajaros-polea' | 'curl-muneca'
  | 'crunch' | 'crunch-maquina' | 'crunch-declinado' | 'crunch-polea' | 'elev-piernas' | 'elev-rodillas' | 'plancha' | 'plancha-toque' | 'crunch-inverso' | 'plancha-lateral' | 'dead-bug' | 'pallof' | 'lenador';

export interface Ejercicio {
  id: string;
  nombre: string;
  subgrupo: Subgrupo;
  angulo?: string;
  tipo: Tipo;
  /** Basta con tener uno de estos equipos. */
  equipo: string[];
  patron: Patron;
  primarios: Musculo[];
  secundarios: Musculo[];
  /** Tips cortos: prefijo '+' = hazlo, '-' = evita. Máx. 3. */
  tips: string[];
  /** Por tiempo en vez de repeticiones (planchas). */
  porTiempo?: boolean;
  /** Se hace con un lado a la vez (cuenta doble de tiempo). Se detecta solo por el nombre si no se indica. */
  unilateral?: boolean;
  /** Etiqueta que aparece en la animación: [al subir, al bajar] (ej. giro de palmas). */
  notas?: [string, string];
}

export interface Cupo {
  subgrupos: Subgrupo[];
  angulos?: string[];
  min: number;
  max: number;
}

export type TipoDia =
  | 'torso' | 'pierna' | 'empuje' | 'jalon'
  | 'fb-a' | 'fb-b' | 'fb-c'
  | 'pecho-espalda' | 'hombro-brazo'
  | 'pecho' | 'espalda' | 'hombro' | 'brazo';

export interface Plantilla {
  id: TipoDia;
  nombre: string;
  emoji: string;
  /** En orden de prioridad. */
  cupos: Cupo[];
  /** Días "de pierna": cardio suave y sin abdomen asignado. */
  esPierna?: boolean;
}

export interface Distribucion {
  id: string;
  nombre: string;
  descripcion: string;
  diasIdeales: string;
  secuencia: TipoDia[];
  diasAbdomen: TipoDia[];
}

export type MaquinaCardio = 'caminadora' | 'bici' | 'eliptica' | 'circuito';

export interface BloqueCardio {
  maquina: MaquinaCardio;
  formato: string;
  detalle: string;
  minutos: number;
}

export interface ItemRutina {
  ejercicio: Ejercicio;
  series: number;
  reps: string;
  descansoSeg: number;
  /** Índice del cupo de la plantilla al que pertenece (para 🎲). */
  cupo: number;
  opcional: boolean;
}

export interface Rutina {
  tipoDia: TipoDia;
  fecha: string;
  ejercicios: ItemRutina[];
  abdomen: ItemRutina[];
  cardio: BloqueCardio;
  calentamientoMin: number;
  duracionMin: number;
}

export interface Config {
  distribucion: string;
  posicion: number;
  duracionMin: number;
  duracionMax: number;
  equipoNoDisponible: string[];
  cardioPocoDisponible: MaquinaCardio[];
  vetados: string[];
  favoritos: string[];
}
