import type { Patron } from '../data/tipos';
import type { Pose3 } from './tresd';

/**
 * Esqueleto 2D en un lienzo de 200×200 (piso en y=188).
 * Articulaciones del lado visible; las terminadas en "2" son del lado lejano
 * (si no se definen, se copian del lado visible con un pequeño desfase).
 */
export type Articulacion =
  | 'cab' | 'hom' | 'cod' | 'man' | 'cad' | 'rod' | 'tob' | 'pie'
  | 'hom2' | 'cod2' | 'man2' | 'cad2' | 'rod2' | 'tob2' | 'pie2';

export type Punto = [number, number];
export type Pose = Partial<Record<Articulacion, Punto>> & Record<'cab' | 'hom' | 'cod' | 'man' | 'cad' | 'rod' | 'tob' | 'pie', Punto>;

export type Escena = 'tapete' | 'ninguna' | 'asiento' | 'banco' | 'banco-inclinado' | 'banco-hip' | 'paralelas' | 'escalon' | 'silla-romana' | 'asiento-fondos' | 'predicador' | 'banco-bajo' | 'banco-arana' | 'maquina-abdomen' | 'banco-frente' | 'maquina-frente' | 'prensa' | 'respaldo-frente' | 'barra-dominadas' | 'banco-declinado' | 'asiento-pantorrilla';

export interface Animacion {
  a: Pose;
  b: Pose;
  escena: Escena;
  /** Punto de anclaje si se usa polea. */
  polea?: Punto;
  /** Dónde se engancha el cable: mano, tobillo, o el punto medio entre las dos manos (cuerda/barra). */
  poleaEn?: 'man' | 'tob2' | 'manos';
  /** Segunda polea, enganchada a la otra mano (cables cruzados). */
  polea2?: Punto;
  /** Dibuja una barra entre las dos manos (vista de frente: jalón con barra). */
  barraEntreManos?: boolean;
  /** Mancuernas paradas (agarre neutro / martillo). */
  mancuernaVertical?: boolean;
  /** Vista de frente inclinado: las piernas quedan detrás del torso (se dibujan primero, en gris). */
  piernasAtras?: boolean;
  /** Segundo brazo de máquina para la otra mano (máquinas con dos palancas). */
  palanca2?: Punto;
  /** Eje de la mancuerna en 3D (por defecto de lado a lado; [0,0,9] = palmas enfrentadas acostado). */
  ejeMancuerna?: [number, number, number];
  /** Poses hechas directamente en 3D y ángulo con el que se muestran por defecto. */
  tresD?: { a: Pose3; b: Pose3; angulo: number; elevacion?: number };
  /** Vista de frente (las extremidades del otro lado se separan). */
  frente?: boolean;
  /** Con barra, la barra va sobre los hombros (zancada, pantorrilla). */
  barraHombros?: boolean;
  /** Si es máquina: pivote del brazo de la máquina (se dibuja una palanca hasta la mano). */
  palanca?: Punto;
  /** Se muestra por defecto en 3D desde este ángulo (cuando de lado o de frente no se entiende). */
  vista3D?: { angulo: number; elevacion?: number };
  /** Torre de la polea (x en el dibujo 2D) de la que se agarra con las manos. */
  torre?: number;
}

const PARADO: Pose = {
  cab: [100, 32], hom: [100, 52], cod: [100, 80], man: [100, 106],
  cad: [100, 106], rod: [100, 146], tob: [100, 184], pie: [113, 188],
};

const SENTADO: Pose = {
  cab: [100, 58], hom: [100, 78], cod: [98, 104], man: [110, 124],
  cad: [100, 132], rod: [136, 134], tob: [138, 172], pie: [150, 176],
};

const FRENTE_PARADO: Pose = {
  cab: [100, 30], hom: [86, 52], hom2: [114, 52], cod: [84, 80], man: [84, 106], cod2: [116, 80], man2: [116, 106],
  cad: [92, 106], cad2: [108, 106], rod: [92, 146], rod2: [108, 146], tob: [92, 184], tob2: [108, 184], pie: [84, 188], pie2: [116, 188],
};

const ACOSTADO: Pose = {
  cab: [40, 172], hom: [58, 176], cod: [80, 182], man: [100, 182],
  cad: [112, 178], rod: [140, 160], tob: [160, 182], pie: [170, 186],
};

const con = (base: Pose, cambios: Partial<Pose>): Pose => ({ ...base, ...cambios }) as Pose;

const mover = (p: Pose, dx: number, dy: number): Pose =>
  Object.fromEntries(Object.entries(p).map(([k, [x, y]]) => [k, [x + dx, y + dy]])) as Pose;

const FRENTE_SENTADO: Pose = {
  cab: [100, 54], hom: [86, 76], hom2: [114, 76], cod: [80, 100], man: [80, 124], cod2: [120, 100], man2: [120, 124],
  cad: [92, 130], cad2: [108, 130], rod: [84, 146], rod2: [116, 146], tob: [82, 180], tob2: [118, 180], pie: [76, 186], pie2: [124, 186],
};

const PIERNAS_ABIERTAS = { rod: [64, 142], tob: [58, 180], pie: [52, 186], rod2: [136, 142], tob2: [142, 180], pie2: [148, 186] } as Partial<Pose>;

const TORSO_INCLINADO = con(PARADO, {
  cad: [80, 108], rod: [96, 146], hom: [128, 86], cab: [146, 78], cod: [128, 114], man: [128, 142],
});

export const ANIMACIONES: Record<Patron, Animacion> = {
  prensa: {
    // Prensa 45°: recostado en el respaldo reclinado, la plataforma sube y baja por un riel a 45°.
    escena: 'prensa',
    a: { cab: [28, 100], hom: [41, 115], cod: [47, 143], man: [67, 159], cad: [82, 150], rod: [84, 110], tob: [120, 121], pie: [117, 109] },
    b: { cab: [28, 100], hom: [41, 115], cod: [47, 143], man: [67, 159], cad: [82, 150], rod: [104, 117], tob: [139, 102], pie: [136, 90] },
  },
  'pantorrilla-prensa': {
    // En la prensa con piernas casi estiradas: solo se mueve el tobillo (empuja con la punta).
    escena: 'prensa',
    a: { cab: [28, 100], hom: [41, 115], cod: [47, 143], man: [67, 159], cad: [82, 150], rod: [104, 117], tob: [139, 102], pie: [134, 92] },
    b: { cab: [28, 100], hom: [41, 115], cod: [47, 143], man: [67, 159], cad: [82, 150], rod: [104, 117], tob: [139, 102], pie: [142, 87] },
  },


  sentadilla: {
    escena: 'ninguna',
    a: con(PARADO, { cod: [88, 64], man: [96, 52] }),
    b: { cab: [104, 70], hom: [96, 90], cod: [84, 100], man: [94, 90], cad: [70, 138], rod: [108, 150], tob: [100, 184], pie: [113, 188] },
  },
  bisagra: {
    // Rumano: la cadera va hacia atrás, rodillas apenas dobladas y la barra baja pegada a las piernas.
    escena: 'ninguna',
    a: con(PARADO, { cod: [102, 80], man: [104, 106] }),
    b: { cab: [134, 84], hom: [116, 91], cod: [115, 117], man: [114, 144], cad: [68, 116], rod: [98, 144], tob: [100, 184], pie: [113, 188] },
  },
  'peso-muerto': {
    // Convencional: abajo la barra sobre el medio del pie, pegada a la espinilla; sube pegada a las piernas.
    escena: 'ninguna',
    a: { cab: [129, 104], hom: [112, 115], cod: [110, 141], man: [108, 168], cad: [63, 137], rod: [102, 146], tob: [100, 184], pie: [113, 188] },
    b: con(PARADO, { cod: [102, 80], man: [104, 106] }),
  },
  'sentadilla-sumo': {
    // De frente: pies muy abiertos con puntas afuera, la mancuerna cuelga entre las piernas.
    escena: 'ninguna', frente: true, mancuernaVertical: true,
    a: { cab: [100, 30], hom: [86, 52], hom2: [114, 52], cod: [93, 78], man: [98, 104], cod2: [107, 78], man2: [102, 104], cad: [92, 106], cad2: [108, 106], rod: [78, 146], rod2: [122, 146], tob: [66, 184], tob2: [134, 184], pie: [56, 188], pie2: [144, 188] },
    b: { cab: [100, 60], hom: [86, 82], hom2: [114, 82], cod: [93, 108], man: [98, 132], cod2: [107, 108], man2: [102, 132], cad: [92, 136], cad2: [108, 136], rod: [66, 150], rod2: [134, 150], tob: [66, 184], tob2: [134, 184], pie: [56, 188], pie2: [144, 188] },
  },
  'hip-thrust': {
    escena: 'banco-hip',
    a: { cab: [42, 118], hom: [60, 128], cod: [74, 150], man: [98, 162], cad: [100, 168], rod: [136, 150], tob: [146, 184], pie: [158, 188] },
    b: { cab: [42, 118], hom: [60, 128], cod: [80, 138], man: [102, 128], cad: [104, 132], rod: [136, 150], tob: [146, 184], pie: [158, 188] },
  },
  zancada: {
    escena: 'ninguna', barraHombros: true,
    a: { cab: [100, 32], hom: [100, 52], cod: [100, 80], man: [100, 106], cad: [100, 108], rod: [116, 145], tob: [124, 184], pie: [136, 188], rod2: [90, 145], tob2: [70, 180], pie2: [62, 188] },
    b: { cab: [100, 60], hom: [100, 80], cod: [100, 108], man: [100, 134], cad: [100, 136], rod: [128, 140], tob: [126, 184], pie: [138, 188], rod2: [86, 172], tob2: [56, 178], pie2: [48, 188] },
  },
  'curl-femoral-acostado': {
    escena: 'banco',
    a: { cab: [34, 136], hom: [52, 144], cod: [42, 162], man: [28, 158], cad: [106, 146], rod: [140, 148], tob: [174, 150], pie: [184, 158] },
    b: { cab: [34, 136], hom: [52, 144], cod: [42, 162], man: [28, 158], cad: [106, 146], rod: [140, 148], tob: [150, 116], pie: [161, 112] },
  },
  'ext-rodilla': {
    escena: 'asiento',
    a: { cab: [74, 58], hom: [78, 78], cod: [86, 104], man: [100, 128], cad: [88, 132], rod: [124, 132], tob: [128, 168], pie: [138, 172] },
    b: { cab: [74, 58], hom: [78, 78], cod: [86, 104], man: [100, 128], cad: [88, 132], rod: [124, 132], tob: [162, 132], pie: [170, 124] },
  },
  'curl-femoral': {
    escena: 'asiento',
    a: { cab: [74, 58], hom: [78, 78], cod: [86, 104], man: [100, 128], cad: [88, 132], rod: [124, 132], tob: [162, 132], pie: [170, 124] },
    b: { cab: [74, 58], hom: [78, 78], cod: [86, 104], man: [100, 128], cad: [88, 132], rod: [124, 132], tob: [118, 164], pie: [128, 170] },
  },
  pantorrilla: {
    // Puntas sobre un escalón: el talón baja (estira) y sube (aprieta).
    escena: 'escalon', barraHombros: true,
    a: { cab: [100, 46], hom: [100, 66], cod: [100, 94], man: [100, 120], cad: [100, 120], rod: [100, 152], tob: [100, 184], pie: [118, 172] },
    b: { cab: [101, 26], hom: [101, 46], cod: [101, 74], man: [101, 100], cad: [101, 100], rod: [102, 132], tob: [106, 162], pie: [118, 172] },
  },
  'pantorrilla-sentado': {
    // Sentado con el cojín sobre los muslos y las puntas en el escalón: el talón sube y levanta el cojín.
    escena: 'asiento-pantorrilla',
    a: { cab: [86, 56], hom: [88, 78], cod: [100, 102], man: [116, 122], cad: [88, 132], rod: [124, 128], tob: [123, 166], pie: [137, 165] },
    b: { cab: [86, 56], hom: [88, 78], cod: [102, 92], man: [117, 110], cad: [88, 132], rod: [125, 116], tob: [126, 154], pie: [137, 165] },
  },
  abduccion: { escena: 'maquina-frente', frente: true, a: FRENTE_SENTADO, b: con(FRENTE_SENTADO, PIERNAS_ABIERTAS) },
  aduccion: { escena: 'maquina-frente', frente: true, a: con(FRENTE_SENTADO, PIERNAS_ABIERTAS), b: FRENTE_SENTADO },
  'abduccion-pie': {
    // De frente, tobillera en la polea baja del lado contrario: la pierna se abre hacia un lado.
    escena: 'ninguna', frente: true, polea: [30, 188], poleaEn: 'tob2',
    a: con(FRENTE_PARADO, { cod: [74, 76], man: [88, 100], cod2: [126, 76], man2: [112, 100], rod2: [110, 146], tob2: [112, 184], pie2: [120, 188] }),
    b: con(FRENTE_PARADO, { cod: [74, 76], man: [88, 100], cod2: [126, 76], man2: [112, 100], rod2: [126, 142], tob2: [146, 176], pie2: [154, 178] }),
  },
  'patada-gluteo': {
    // De frente a la polea baja (tobillera): la pierna se va hacia atrás; las manos se sostienen de la torre.
    escena: 'ninguna', polea: [146, 186], poleaEn: 'tob2', torre: 150,
    a: con(PARADO, { hom: [106, 54], cab: [112, 34], cod: [126, 68], man: [144, 86] }),
    b: con(PARADO, { hom: [106, 54], cab: [112, 34], cod: [126, 68], man: [144, 86], rod2: [72, 132], tob2: [48, 150], pie2: [42, 160] }),
  },
  'press-horizontal': {
    escena: 'banco', palanca: [16, 64],
    a: { cab: [38, 140], hom: [56, 146], cod: [50, 166], man: [58, 138], cad: [110, 148], rod: [146, 150], tob: [150, 184], pie: [162, 188] },
    b: { cab: [38, 140], hom: [56, 146], cod: [57, 118], man: [58, 90], cad: [110, 148], rod: [146, 150], tob: [150, 184], pie: [162, 188] },
  },
  'press-declinado': {
    // Banco declinado (cabeza abajo, pies enganchados arriba): la barra baja al pecho bajo y sube vertical.
    escena: 'banco-declinado', palanca: [24, 96],
    a: { cab: [36, 154], hom: [54, 150], cod: [46, 166], man: [64, 140], cad: [102, 130], rod: [130, 112], tob: [150, 126], pie: [158, 120] },
    b: { cab: [36, 154], hom: [54, 150], cod: [60, 122], man: [64, 94], cad: [102, 130], rod: [130, 112], tob: [150, 126], pie: [158, 120] },
  },
  'press-inclinado': {
    escena: 'banco-inclinado', palanca: [28, 36],
    a: { cab: [58, 104], hom: [70, 118], cod: [64, 140], man: [76, 116], cad: [110, 150], rod: [146, 150], tob: [150, 184], pie: [162, 188] },
    b: { cab: [58, 104], hom: [70, 118], cod: [80, 92], man: [86, 66], cad: [110, 150], rod: [146, 150], tob: [150, 184], pie: [162, 188] },
  },
  'press-arnold': {
    // De frente para que se vea el giro: empieza con codos juntos al frente y palmas hacia ti;
    // al subir, abre los codos a los lados y gira las palmas al frente.
    escena: 'respaldo-frente', frente: true,
    a: con(FRENTE_SENTADO, { cod: [94, 106], man: [90, 80], cod2: [106, 106], man2: [110, 80] }),
    b: con(FRENTE_SENTADO, { cod: [62, 68], man: [70, 42], cod2: [138, 68], man2: [130, 42] }),
  },
  'press-vertical': {
    escena: 'asiento', palanca: [36, 22],
    // Espalda pegada al respaldo; las manos suben un poco por delante de la cabeza.
    a: { cab: [80, 60], hom: [78, 82], cod: [80, 106], man: [94, 82], cad: [78, 134], rod: [116, 136], tob: [118, 172], pie: [130, 176] },
    b: { cab: [80, 60], hom: [78, 82], cod: [90, 58], man: [94, 32], cad: [78, 134], rod: [116, 136], tob: [118, 172], pie: [130, 176] },
  },
  fondos: {
    escena: 'paralelas',
    a: { cab: [100, 18], hom: [100, 38], cod: [100, 64], man: [100, 88], cad: [100, 92], rod: [104, 122], tob: [86, 140], pie: [78, 140] },
    b: { cab: [104, 42], hom: [100, 62], cod: [80, 76], man: [100, 88], cad: [96, 116], rod: [100, 142], tob: [80, 156], pie: [72, 156] },
  },
  'fondos-pecho': {
    // Torso inclinado al frente para cargar el pecho.
    escena: 'paralelas',
    a: { cab: [116, 20], hom: [108, 38], cod: [102, 64], man: [100, 88], cad: [92, 90], rod: [96, 120], tob: [78, 138], pie: [70, 138] },
    b: { cab: [132, 52], hom: [118, 66], cod: [92, 68], man: [100, 88], cad: [96, 116], rod: [100, 144], tob: [80, 156], pie: [72, 156] },
  },
  'fondos-sentado': {
    // Sentado, empujando las manijas hacia abajo a los lados.
    escena: 'asiento-fondos',
    a: con(SENTADO, { cod: [82, 96], man: [108, 104] }),
    b: con(SENTADO, { cod: [108, 102], man: [118, 128] }),
  },
  remo: {
    escena: 'asiento', polea: [178, 92],
    a: { cab: [96, 58], hom: [98, 78], cod: [124, 82], man: [150, 86], cad: [90, 132], rod: [130, 128], tob: [150, 160], pie: [156, 150] },
    b: { cab: [90, 58], hom: [92, 78], cod: [72, 92], man: [98, 96], cad: [90, 132], rod: [130, 128], tob: [150, 160], pie: [156, 150] },
  },
  'remo-inclinado': {
    // Torso inclinado ~45°, jala hacia el abdomen bajo. La mano sube casi en vertical (sirve para Smith).
    escena: 'ninguna',
    a: TORSO_INCLINADO,
    b: con(TORSO_INCLINADO, { cod: [100, 82], man: [122, 100] }),
  },

  jalon: {
    escena: 'asiento', polea: [104, 0],
    a: con(SENTADO, { cod: [104, 50], man: [106, 22] }),
    b: con(SENTADO, { cab: [98, 58], cod: [86, 98], man: [100, 76] }),
  },
  'jalon-frente': {
    // Jalón con barra ancha visto de frente: los codos bajan y se abren; la barra llega al pecho alto.
    escena: 'banco-frente', frente: true, polea: [100, 0], poleaEn: 'manos', barraEntreManos: true,
    a: con(FRENTE_SENTADO, { cod: [66, 60], man: [58, 36], cod2: [134, 60], man2: [142, 36] }),
    b: con(FRENTE_SENTADO, { cod: [60, 96], man: [66, 70], cod2: [140, 96], man2: [134, 70] }),
  },
  'jalon-maquina': {
    // Jalón articulado de frente: cada mano toma un brazo de la máquina que gira desde arriba a los lados.
    escena: 'banco-frente', frente: true, palanca: [24, 14], palanca2: [176, 14],
    a: con(FRENTE_SENTADO, { cod: [66, 60], man: [58, 36], cod2: [134, 60], man2: [142, 36] }),
    b: con(FRENTE_SENTADO, { cod: [60, 96], man: [66, 70], cod2: [140, 96], man2: [134, 70] }),
  },
  'jalon-cerrado': {
    // Agarre cerrado de frente: manos juntas en la barra corta; los codos bajan por delante del cuerpo.
    escena: 'banco-frente', frente: true, polea: [100, 0], poleaEn: 'manos', barraEntreManos: true,
    a: con(FRENTE_SENTADO, { cod: [84, 66], man: [92, 42], cod2: [116, 66], man2: [108, 42] }),
    b: con(FRENTE_SENTADO, { cod: [66, 100], man: [88, 76], cod2: [134, 100], man2: [112, 76] }),
  },

  dominada: {
    // Máquina de dominadas asistidas, de frente: barra ancha arriba (como la del jalón) y de rodillas
    // en un cojín que corre por un riel y empuja hacia arriba. El cuerpo sube hasta pasar la barbilla.
    escena: 'barra-dominadas', frente: true,
    a: { cab: [100, 64], hom: [86, 84], hom2: [114, 84], cod: [66, 62], man: [58, 38], cod2: [134, 62], man2: [142, 38],
      cad: [92, 136], cad2: [108, 136], rod: [90, 168], rod2: [110, 168], tob: [90, 176], tob2: [110, 176], pie: [88, 178], pie2: [112, 178] },
    b: { cab: [100, 30], hom: [86, 50], hom2: [114, 50], cod: [60, 66], man: [58, 38], cod2: [140, 66], man2: [142, 38],
      cad: [92, 102], cad2: [108, 102], rod: [90, 134], rod2: [110, 134], tob: [90, 142], tob2: [110, 142], pie: [88, 144], pie2: [112, 144] },
  },

  pullover: {
    escena: 'ninguna', polea: [196, 4],
    a: con(PARADO, { cab: [112, 36], hom: [106, 56], cad: [96, 108], cod: [127, 40], man: [147, 22] }),
    b: con(PARADO, { cab: [112, 36], hom: [106, 56], cad: [96, 108], cod: [110, 83], man: [118, 108] }),
  },
  'pullover-mancuerna': {
    // Acostado en el banco, una mancuerna con las dos manos: baja por detrás de la cabeza con los brazos casi estirados.
    escena: 'banco', mancuernaVertical: true,
    a: { cab: [38, 140], hom: [56, 146], cod: [55, 119], man: [58, 93], cad: [110, 148], rod: [146, 150], tob: [150, 184], pie: [162, 188] },
    b: { cab: [38, 140], hom: [56, 146], cod: [31, 137], man: [7, 146], cad: [110, 148], rod: [146, 150], tob: [150, 184], pie: [162, 188] },
  },
  encogimiento: {
    escena: 'ninguna',
    a: con(PARADO, { man: [100, 108] }),
    b: con(PARADO, { cab: [100, 24], hom: [100, 44], cod: [100, 72], man: [100, 100] }),
  },
  'remo-menton': {
    // Vista de frente: la cuerda/barra sube pegada al cuerpo hasta el mentón, codos altos y abiertos.
    escena: 'ninguna', frente: true, polea: [100, 188],
    a: con(FRENTE_PARADO, { cod: [86, 82], man: [96, 106], cod2: [114, 82], man2: [104, 106] }),
    b: con(FRENTE_PARADO, { cod: [64, 42], man: [94, 48], cod2: [136, 42], man2: [106, 48] }),
  },
  'face-pull': {
    // De pie, cuerda en polea alta: jala hacia la frente abriendo los codos.
    escena: 'ninguna', polea: [196, 30],
    a: con(PARADO, { cod: [126, 46], man: [152, 40] }),
    b: con(PARADO, { cod: [80, 44], man: [106, 34] }),
  },
  'curl-detras': {
    // De espaldas a la polea baja, un pie adelante. El codo se queda atrás del cuerpo; la mano viene al frente.
    escena: 'ninguna', polea: [8, 124],
    a: { cab: [108, 34], hom: [104, 54], cod: [90, 80], man: [80, 104], cad: [96, 108], rod: [112, 146], tob: [116, 184], pie: [128, 188], rod2: [86, 146], tob2: [72, 182], pie2: [82, 188] },
    b: { cab: [108, 34], hom: [104, 54], cod: [90, 80], man: [112, 68], cad: [96, 108], rod: [112, 146], tob: [116, 184], pie: [128, 188], rod2: [86, 146], tob2: [72, 182], pie2: [82, 188] },
  },

  'curl-inclinado': {
    // Recostado en banco inclinado, brazos colgando atrás.
    escena: 'banco-inclinado',
    a: { cab: [58, 104], hom: [70, 118], cod: [64, 146], man: [62, 172], cad: [110, 150], rod: [146, 150], tob: [150, 184], pie: [162, 188] },
    b: { cab: [58, 104], hom: [70, 118], cod: [64, 146], man: [86, 128], cad: [110, 150], rod: [146, 150], tob: [150, 184], pie: [162, 188] },
  },
  'curl-predicador': {
    // Sentado, el brazo descansa SOBRE el cojín inclinado; solo se mueve el antebrazo.
    escena: 'predicador',
    a: { cab: [110, 54], hom: [104, 74], cod: [128, 96], man: [148, 114], cad: [92, 132], rod: [120, 140], tob: [118, 176], pie: [130, 180] },
    b: { cab: [110, 54], hom: [104, 74], cod: [128, 96], man: [124, 70], cad: [92, 132], rod: [120, 140], tob: [118, 176], pie: [130, 180] },
  },

  'curl-concentrado': {
    // Sentado en la orilla del banco, inclinado al frente, codo apoyado en la parte interna del muslo.
    // La otra mano descansa en la otra rodilla.
    escena: 'banco-bajo',
    a: { cab: [134, 86], hom: [118, 100], cod: [120, 128], man: [122, 154], cod2: [130, 116], man2: [136, 136], cad: [86, 140], rod: [124, 142], tob: [126, 182], pie: [138, 186] },
    b: { cab: [134, 86], hom: [118, 100], cod: [120, 128], man: [126, 102], cod2: [130, 116], man2: [136, 136], cad: [86, 140], rod: [124, 142], tob: [126, 182], pie: [138, 186] },
  },

  'curl-arana': {
    // Pecho apoyado en banco inclinado, brazos colgando vertical.
    escena: 'banco-arana',
    a: { cab: [122, 86], hom: [110, 104], cod: [112, 132], man: [113, 160], cad: [70, 150], rod: [62, 168], tob: [50, 186], pie: [60, 188] },
    b: { cab: [122, 86], hom: [110, 104], cod: [112, 132], man: [128, 110], cad: [70, 150], rod: [62, 168], tob: [50, 186], pie: [60, 188] },
  },
  curl: {
    escena: 'ninguna',
    a: PARADO,
    b: con(PARADO, { man: [118, 64] }),
  },
  'curl-polea': {
    // De frente a la polea baja: igual que un curl, el cable sale del piso.
    escena: 'ninguna', polea: [172, 186],
    a: PARADO,
    b: con(PARADO, { man: [118, 64] }),
  },
  'curl-martillo': {
    // De frente para que se vea la mancuerna parada (pulgares arriba).
    escena: 'ninguna', frente: true, mancuernaVertical: true,
    a: FRENTE_PARADO,
    b: con(FRENTE_PARADO, { man: [86, 58], man2: [114, 58] }),
  },
  'curl-martillo-polea': {
    // Cuerda en la polea baja frente al cuerpo; las dos manos juntas, pulgares arriba.
    escena: 'ninguna', frente: true, polea: [100, 188], poleaEn: 'manos',
    a: con(FRENTE_PARADO, { cod: [86, 80], man: [94, 106], cod2: [114, 80], man2: [106, 106] }),
    b: con(FRENTE_PARADO, { cod: [86, 80], man: [92, 58], cod2: [114, 80], man2: [108, 58] }),
  },
  'ext-triceps-arriba': {
    escena: 'ninguna',
    a: con(mover(PARADO, 0, 10), { cod: [106, 34], man: [88, 50] }),
    b: con(mover(PARADO, 0, 10), { cod: [106, 34], man: [108, 8] }),
  },
  'ext-triceps-polea': {
    // De espaldas a la polea, paso al frente y torso inclinado. Codos junto a la cabeza apuntando
    // al frente; la cuerda pasa por encima del hombro y se extiende hacia adelante y arriba.
    escena: 'ninguna', polea: [8, 64],
    a: { cab: [132, 62], hom: [114, 78], cod: [133, 58], man: [108, 54], cad: [90, 122], rod: [112, 154], tob: [124, 186], pie: [134, 188], rod2: [78, 154], tob2: [62, 184], pie2: [70, 188] },
    b: { cab: [132, 62], hom: [114, 78], cod: [133, 58], man: [151, 39], cad: [90, 122], rod: [112, 154], tob: [124, 186], pie: [134, 188], rod2: [78, 154], tob2: [62, 184], pie2: [70, 188] },
  },
  pushdown: {
    // De frente a la polea alta, codos pegados: extiende hasta abajo.
    escena: 'ninguna', polea: [140, 0],
    a: con(PARADO, { cab: [104, 32], hom: [102, 52], cod: [108, 80], man: [130, 66] }),
    b: con(PARADO, { cab: [104, 32], hom: [102, 52], cod: [108, 80], man: [116, 108] }),
  },
  'patada-triceps': {
    // Torso inclinado, codo fijo pegado al costado: extiende el antebrazo hacia atrás.
    escena: 'ninguna', polea: [190, 178],
    a: con(TORSO_INCLINADO, { cod: [104, 94], man: [108, 120] }),
    b: con(TORSO_INCLINADO, { cod: [104, 94], man: [78, 98] }),
  },
  'elev-lateral': {
    escena: 'ninguna', frente: true, polea: [150, 186],
    a: FRENTE_PARADO,
    b: con(FRENTE_PARADO, { cod: [60, 54], man: [36, 56], cod2: [140, 54], man2: [164, 56] }),
  },
  'elev-lateral-sentado': {
    // Vista de frente, sentado en la orilla del banco.
    escena: 'banco-frente', frente: true,
    a: con(FRENTE_SENTADO, { cod: [84, 104], man: [84, 128], cod2: [116, 104], man2: [116, 128] }),
    b: con(FRENTE_SENTADO, { cod: [60, 78], man: [36, 80], cod2: [140, 78], man2: [164, 80] }),
  },
  'elev-lateral-una': {
    // Un solo brazo: la polea baja está del lado contrario y el cable cruza por delante del cuerpo.
    escena: 'ninguna', frente: true, polea: [132, 186],
    a: con(FRENTE_PARADO, { cod: [88, 82], man: [96, 104], cod2: [118, 80], man2: [126, 70] }),
    b: con(FRENTE_PARADO, { cod: [60, 54], man: [36, 56], cod2: [118, 80], man2: [126, 70] }),
  },
  pajaros: {
    // Hecho en 3D y mostrado en vista ¾: así se ve a la vez la espalda casi horizontal (inclinado)
    // y los brazos abriéndose hacia los lados como alas.
    escena: 'ninguna', frente: true, mancuernaVertical: true,
    a: FRENTE_PARADO, b: FRENTE_PARADO,
    tresD: {
      angulo: 55, elevacion: 14,
      a: {
        cab: [0, 100, 62], hom: [-15, 98, 40], hom2: [15, 98, 40], cod: [-16, 124, 42], cod2: [16, 124, 42], man: [-15, 150, 42], man2: [15, 150, 42],
        cad: [-9, 106, -12], cad2: [9, 106, -12], rod: [-10, 146, 4], rod2: [10, 146, 4], tob: [-10, 184, -4], tob2: [10, 184, -4], pie: [-10, 188, 9], pie2: [10, 188, 9],
      },
      b: {
        cab: [0, 100, 62], hom: [-15, 98, 40], hom2: [15, 98, 40], cod: [-42, 102, 40], cod2: [42, 102, 40], man: [-68, 104, 40], man2: [68, 104, 40],
        cad: [-9, 106, -12], cad2: [9, 106, -12], rod: [-10, 146, 4], rod2: [10, 146, 4], tob: [-10, 184, -4], tob2: [10, 184, -4], pie: [-10, 188, 9], pie2: [10, 188, 9],
      },
    },
  },



  'pajaros-maquina': {
    // Peck deck invertido: sentado con el pecho contra el cojín; brazos al frente que se abren hacia atrás.
    escena: 'respaldo-frente', frente: true,
    a: con(FRENTE_SENTADO, { cod: [88, 82], man: [94, 80], cod2: [112, 82], man2: [106, 80] }),
    b: con(FRENTE_SENTADO, { cod: [60, 80], man: [34, 80], cod2: [140, 80], man2: [166, 80] }),
  },
  'pajaros-polea': {
    // De pie entre dos poleas: cada mano toma el cable del lado contrario (cruzados) y abre hacia atrás.
    escena: 'ninguna', frente: true, polea: [192, 62], polea2: [8, 62],
    a: con(FRENTE_PARADO, { cod: [96, 72], man: [116, 74], cod2: [104, 72], man2: [84, 74] }),
    b: con(FRENTE_PARADO, { cod: [60, 64], man: [34, 66], cod2: [140, 64], man2: [166, 66] }),
  },

  'apertura-banco': {
    // Acostado en banco plano, visto desde arriba (a los pies de la persona): los brazos casi rectos
    // bajan abriéndose a los lados (como abrazando un árbol) y vuelven a juntarse sobre el pecho.
    escena: 'banco', ejeMancuerna: [0, 0, 9],
    a: ACOSTADO, b: ACOSTADO,
    tresD: {
      angulo: 0, elevacion: 72,
      a: { cab: [0, 140, -102], hom: [-15, 146, -84], hom2: [15, 146, -84], cad: [-9, 148, -30], cad2: [9, 148, -30], rod: [-12, 150, 6], rod2: [12, 150, 6], tob: [-14, 184, 10], tob2: [14, 184, 10], pie: [-14, 188, 22], pie2: [14, 188, 22], cod: [-18, 119, -78], man: [-12, 94, -75], cod2: [18, 119, -78], man2: [12, 94, -75] },
      b: { cab: [0, 140, -102], hom: [-15, 146, -84], hom2: [15, 146, -84], cad: [-9, 148, -30], cad2: [9, 148, -30], rod: [-12, 150, 6], rod2: [12, 150, 6], tob: [-14, 184, 10], tob2: [14, 184, 10], pie: [-14, 188, 22], pie2: [14, 188, 22], cod: [-42, 148, -77], man: [-66, 141, -69], cod2: [42, 148, -77], man2: [66, 141, -69] },
    },
  },

  'apertura-inclinada': {
    // Igual que la apertura plana pero con el respaldo inclinado: los brazos se abren a los lados del pecho alto.
    escena: 'banco-inclinado', ejeMancuerna: [0, 0, 9],
    a: ACOSTADO, b: ACOSTADO,
    tresD: {
      angulo: 0, elevacion: 62,
      a: { cab: [0, 104, -82], hom: [-15, 118, -70], hom2: [15, 118, -70], cad: [-9, 150, -30], cad2: [9, 150, -30], rod: [-12, 150, 6], rod2: [12, 150, 6], tob: [-14, 184, 10], tob2: [14, 184, 10], pie: [-14, 188, 22], pie2: [14, 188, 22], cod: [-18, 90, -67], man: [-12, 65, -65], cod2: [18, 90, -67], man2: [12, 65, -65] },
      b: { cab: [0, 104, -82], hom: [-15, 118, -70], hom2: [15, 118, -70], cad: [-9, 150, -30], cad2: [9, 150, -30], rod: [-12, 150, 6], rod2: [12, 150, 6], tob: [-14, 184, 10], tob2: [14, 184, 10], pie: [-14, 188, 22], pie2: [14, 188, 22], cod: [-42, 124, -66], man: [-67, 121, -61], cod2: [42, 124, -66], man2: [67, 121, -61] },
    },
  },

  'cruce-polea': {
    // Entre dos poleas a la altura del pecho: brazos abiertos casi rectos que se juntan al frente.
    escena: 'ninguna', frente: true, polea: [8, 50], polea2: [192, 50],
    a: con(FRENTE_PARADO, { cod: [62, 58], man: [38, 64], cod2: [138, 58], man2: [162, 64] }),
    b: con(FRENTE_PARADO, { cod: [74, 62], man: [96, 70], cod2: [126, 62], man2: [104, 70] }),
    // Hecho en 3D: el codo mantiene la misma flexión ligera y el brazo gira desde el hombro en un solo plano.
    tresD: {
      angulo: 0, elevacion: 18,
      a: { cab: [0, 30, 0], hom: [-14, 52, 0], hom2: [14, 52, 0], cad: [-8, 106, 0], cad2: [8, 106, 0], rod: [-8, 146, 0], rod2: [8, 146, 0], tob: [-8, 184, 0], tob2: [8, 184, 0], pie: [-10, 188, 12], pie2: [10, 188, 12], cod: [-39, 64, 0], man: [-59, 77, 10], cod2: [39, 64, 0], man2: [59, 77, 10] },
      b: { cab: [0, 30, 0], hom: [-14, 52, 0], hom2: [14, 52, 0], cad: [-8, 106, 0], cad2: [8, 106, 0], rod: [-8, 146, 0], rod2: [8, 146, 0], tob: [-8, 184, 0], tob2: [8, 184, 0], pie: [-10, 188, 12], pie2: [10, 188, 12], cod: [-18, 64, 25], man: [-12, 70, 49], cod2: [18, 64, 25], man2: [12, 70, 49] },
    },
  },
  'cruce-polea-baja': {
    // Poleas abajo: las manos suben en diagonal desde los lados de la cadera hasta juntarse a la altura del pecho alto (codos abajo del hombro).
    escena: 'ninguna', frente: true, polea: [8, 186], polea2: [192, 186],
    a: con(FRENTE_PARADO, { cod: [68, 74], man: [52, 96], cod2: [132, 74], man2: [148, 96] }),
    b: con(FRENTE_PARADO, { cod: [80, 68], man: [96, 56], cod2: [120, 68], man2: [104, 56] }),
    // Hecho en 3D: el codo mantiene la misma flexión ligera y el brazo gira desde el hombro en un solo plano.
    tresD: {
      angulo: 0, elevacion: 18,
      a: { cab: [0, 30, 0], hom: [-14, 52, 0], hom2: [14, 52, 0], cad: [-8, 106, 0], cad2: [8, 106, 0], rod: [-8, 146, 0], rod2: [8, 146, 0], tob: [-8, 184, 0], tob2: [8, 184, 0], pie: [-10, 188, 12], pie2: [10, 188, 12], cod: [-30, 75, 0], man: [-43, 94, 11], cod2: [30, 75, 0], man2: [43, 94, 11] },
      b: { cab: [0, 30, 0], hom: [-14, 52, 0], hom2: [14, 52, 0], cad: [-8, 106, 0], cad2: [8, 106, 0], rod: [-8, 146, 0], rod2: [8, 146, 0], tob: [-8, 184, 0], tob2: [8, 184, 0], pie: [-10, 188, 12], pie2: [10, 188, 12], cod: [-19, 62, 26], man: [-18, 61, 52], cod2: [19, 62, 26], man2: [18, 61, 52] },
    },
  },
  'cruce-polea-alta': {
    // Poleas arriba: las manos bajan en diagonal desde arriba y a los lados hasta juntarse frente a la cadera.
    escena: 'ninguna', frente: true, polea: [8, 6], polea2: [192, 6],
    a: con(FRENTE_PARADO, { cod: [64, 40], man: [44, 24], cod2: [136, 40], man2: [156, 24] }),
    b: con(FRENTE_PARADO, { cod: [80, 76], man: [96, 100], cod2: [120, 76], man2: [104, 100] }),
    // Hecho en 3D: el codo mantiene la misma flexión ligera y el brazo gira desde el hombro en un solo plano.
    tresD: {
      angulo: 0, elevacion: 18,
      a: { cab: [0, 30, 0], hom: [-14, 52, 0], hom2: [14, 52, 0], cad: [-8, 106, 0], cad2: [8, 106, 0], rod: [-8, 146, 0], rod2: [8, 146, 0], tob: [-8, 184, 0], tob2: [8, 184, 0], pie: [-10, 188, 12], pie2: [10, 188, 12], cod: [-41, 59, 0], man: [-62, 74, 7], cod2: [41, 59, 0], man2: [62, 74, 7] },
      b: { cab: [0, 30, 0], hom: [-14, 52, 0], hom2: [14, 52, 0], cad: [-8, 106, 0], cad2: [8, 106, 0], rod: [-8, 146, 0], rod2: [8, 146, 0], tob: [-8, 184, 0], tob2: [8, 184, 0], pie: [-10, 188, 12], pie2: [10, 188, 12], cod: [-17, 75, 16], man: [-9, 94, 31], cod2: [17, 75, 16], man2: [9, 94, 31] },
    },
  },
  'bisagra-una': {
    // De pie en una pierna: el torso baja al frente mientras la otra pierna sube atrás, en línea con la espalda.
    escena: 'ninguna',
    a: con(PARADO, { man: [102, 108], rod2: [98, 146], tob2: [90, 182], pie2: [102, 186] }),
    b: { cab: [155, 94], hom: [137, 98], cod: [137, 124], man: [137, 150], cad: [84, 108], rod: [96, 146], tob: [100, 184], pie: [113, 188], rod2: [44, 112], tob2: [6, 118], pie2: [2, 130] },
  },
  'hip-thrust-una': {
    // Como el hip thrust, pero con una rodilla arriba: sube la cadera empujando con un solo talón.
    escena: 'banco-hip',
    a: { cab: [42, 118], hom: [60, 128], cod: [74, 150], man: [98, 162], cad: [100, 168], rod: [136, 150], tob: [146, 184], pie: [158, 188], rod2: [122, 134], tob2: [158, 128], pie2: [162, 118] },
    b: { cab: [42, 118], hom: [60, 128], cod: [80, 138], man: [102, 128], cad: [104, 132], rod: [136, 150], tob: [146, 184], pie: [158, 188], rod2: [132, 104], tob2: [166, 94], pie2: [168, 84] },
  },
  'pantorrilla-una': {
    // Una punta en el escalón y la otra pierna doblada atrás: el talón baja y sube.
    escena: 'escalon',
    a: { cab: [100, 46], hom: [100, 66], cod: [100, 94], man: [100, 120], cad: [100, 120], rod: [100, 152], tob: [100, 184], pie: [118, 172], rod2: [100, 152], tob2: [72, 174], pie2: [66, 168] },
    b: { cab: [101, 26], hom: [101, 46], cod: [101, 74], man: [101, 100], cad: [101, 100], rod: [102, 132], tob: [106, 162], pie: [118, 172], rod2: [102, 132], tob2: [74, 154], pie2: [68, 148] },
  },
  apertura: {
    escena: 'ninguna', frente: true,
    a: con(FRENTE_PARADO, { cod: [62, 60], man: [42, 70], cod2: [138, 60], man2: [158, 70] }),
    b: con(FRENTE_PARADO, { cod: [86, 68], man: [98, 74], cod2: [114, 68], man2: [102, 74] }),
  },
  'apertura-maquina': {
    // Peck deck de agarraderas: sentado, brazos casi rectos un poco abajo del hombro que se juntan al frente.
    escena: 'maquina-frente', frente: true,
    a: con(FRENTE_SENTADO, { cod: [50, 80], man: [48, 54], cod2: [150, 80], man2: [152, 54] }),
    b: con(FRENTE_SENTADO, { cod: [76, 86], man: [82, 60], cod2: [124, 86], man2: [118, 60] }),
    // Hecho en 3D: el codo mantiene la misma flexión ligera y el brazo gira desde el hombro (como los cruces).
    tresD: {
      angulo: 0, elevacion: 18,
      a: { cab: [0, 54, 0], hom: [-14, 76, 0], hom2: [14, 76, 0], cad: [-8, 130, 0], cad2: [8, 130, 0], rod: [-12, 134, 40], rod2: [12, 134, 40], tob: [-12, 172, 42], tob2: [12, 172, 42], pie: [-12, 177, 54], pie2: [12, 177, 54], cod: [-41, 83, -2], man: [-65, 92, 4], cod2: [41, 83, -2], man2: [65, 92, 4] },
      b: { cab: [0, 54, 0], hom: [-14, 76, 0], hom2: [14, 76, 0], cad: [-8, 130, 0], cad2: [8, 130, 0], rod: [-12, 134, 40], rod2: [12, 134, 40], tob: [-12, 172, 42], tob2: [12, 172, 42], pie: [-12, 177, 54], pie2: [12, 177, 54], cod: [-19, 83, 27], man: [-14, 88, 52], cod2: [19, 83, 27], man2: [14, 88, 52] },
    },
  },
  'curl-muneca': {
    escena: 'asiento',
    a: con(SENTADO, { cod: [112, 112], man: [136, 120] }),
    b: con(SENTADO, { cod: [112, 112], man: [136, 104] }),
  },
  crunch: {
    escena: 'ninguna',
    a: con(ACOSTADO, { cod: [54, 154], man: [42, 162] }),
    b: con(ACOSTADO, { cab: [64, 136], hom: [76, 150], cod: [72, 130], man: [62, 140] }),
  },
  'crunch-declinado': {
    // Banco declinado: cabeza abajo, pies enganchados en el rodillo de arriba. Sube el torso hacia las rodillas.
    escena: 'banco-declinado',
    a: { cab: [36, 156], hom: [52, 152], cod: [64, 140], man: [58, 148], cad: [102, 132], rod: [130, 112], tob: [150, 126], pie: [158, 120] },
    b: { cab: [62, 104], hom: [70, 122], cod: [84, 110], man: [76, 116], cad: [102, 132], rod: [130, 112], tob: [150, 126], pie: [158, 120] },
  },
  'crunch-maquina': {
    // Sentado en la máquina, manijas sobre los hombros: enrolla el torso hacia adelante.
    escena: 'maquina-abdomen',
    a: { cab: [100, 58], hom: [100, 78], cod: [112, 74], man: [106, 64], cad: [100, 132], rod: [136, 134], tob: [138, 172], pie: [150, 176] },
    b: { cab: [134, 80], hom: [120, 94], cod: [134, 92], man: [128, 82], cad: [100, 132], rod: [136, 134], tob: [138, 172], pie: [150, 176] },
  },
  'crunch-polea': {
    // De rodillas frente a la polea alta, cuerda junto a la cabeza: lleva los codos a las rodillas.
    escena: 'tapete', polea: [130, 0],
    a: { cab: [104, 74], hom: [102, 94], cod: [116, 82], man: [108, 72], cad: [100, 148], rod: [96, 182], tob: [62, 184], pie: [56, 186] },
    b: { cab: [154, 126], hom: [140, 124], cod: [140, 152], man: [150, 132], cad: [100, 148], rod: [96, 182], tob: [62, 184], pie: [56, 186] },
  },
  'elev-piernas': {
    escena: 'ninguna',
    a: con(ACOSTADO, { rod: [146, 180], tob: [182, 180], pie: [188, 172] }),
    b: con(ACOSTADO, { rod: [118, 146], tob: [138, 116], pie: [144, 108] }),
  },
  'elev-rodillas': {
    // Silla romana: antebrazos apoyados, sube rodillas al pecho.
    escena: 'silla-romana',
    a: { cab: [100, 38], hom: [100, 58], cod: [100, 86], man: [124, 86], cad: [100, 112], rod: [100, 146], tob: [100, 180], pie: [110, 184] },
    b: { cab: [100, 38], hom: [100, 58], cod: [100, 86], man: [124, 86], cad: [100, 112], rod: [130, 106], tob: [138, 140], pie: [148, 142] },
  },
  plancha: {
    // Sobre antebrazos, codos bajo los hombros, cuerpo en línea recta de cabeza a talones.
    // Es isométrica: solo "respira" un poco para que se note que se sostiene.
    escena: 'tapete',
    a: { cab: [42, 150], hom: [60, 156], cod: [60, 182], man: [86, 183], cad: [114, 168], rod: [142, 174], tob: [170, 180], pie: [176, 188] },
    b: { cab: [42, 149], hom: [60, 155], cod: [60, 182], man: [86, 183], cad: [114, 166], rod: [142, 173], tob: [170, 180], pie: [176, 188] },
  },
  'plancha-toque': {
    // Plancha alta (brazos estirados). Una mano sube a tocar el hombro contrario; la otra sostiene.
    escena: 'tapete',
    a: { cab: [42, 132], hom: [60, 140], cod: [60, 162], man: [60, 184], cod2: [64, 162], man2: [64, 184], cad: [114, 158], rod: [142, 170], tob: [170, 180], pie: [176, 188] },
    b: { cab: [42, 132], hom: [60, 140], cod: [80, 152], man: [66, 142], cod2: [64, 162], man2: [64, 184], cad: [114, 158], rod: [142, 170], tob: [170, 180], pie: [176, 188] },
  },
  'crunch-inverso': {
    // Acostado en el banco, manos sujetando el banco detrás de la cabeza.
    // Rodillas a 90° → las lleva al pecho despegando la cadera del banco.
    escena: 'banco',
    a: { cab: [40, 142], hom: [56, 146], cod: [38, 132], man: [28, 150], cad: [104, 148], rod: [112, 116], tob: [140, 118], pie: [146, 112] },
    b: { cab: [40, 142], hom: [56, 146], cod: [38, 132], man: [28, 150], cad: [94, 134], rod: [80, 100], tob: [106, 92], pie: [112, 86] },
  },

  'plancha-lateral': {
    // Vista de frente: de costado sobre un antebrazo (bajo el hombro), cuerpo en línea y la otra mano al techo.
    escena: 'tapete', frente: true,
    a: { cab: [33, 135], hom: [49, 153], hom2: [55, 127], cod: [50, 183], man: [53, 183], cod2: [55, 99], man2: [55, 73], cad: [102, 174], cad2: [106, 158], rod: [141, 161], rod2: [144, 150], tob: [176, 179], tob2: [176, 168], pie: [178, 181], pie2: [178, 170] },
    b: { cab: [33, 135], hom: [49, 153], hom2: [55, 127], cod: [50, 183], man: [53, 183], cod2: [55, 99], man2: [55, 73], cad: [102, 162], cad2: [106, 146], rod: [143, 159], rod2: [146, 147], tob: [176, 179], tob2: [176, 168], pie: [178, 181], pie2: [178, 170] },
  },

  'dead-bug': {
    // Boca arriba, brazos al techo y rodillas a 90°. Baja el brazo de un lado (gris, lado lejano)
    // y la pierna del otro lado (blanca) sin despegar la espalda.
    escena: 'ninguna',
    a: con(ACOSTADO, { cod: [60, 150], man: [60, 124], cod2: [64, 150], man2: [64, 124], rod: [112, 146], tob: [140, 146], pie: [148, 138], rod2: [116, 146], tob2: [144, 146], pie2: [152, 138] }),
    b: con(ACOSTADO, { cod: [60, 150], man: [60, 124], cod2: [36, 172], man2: [12, 170], rod: [146, 172], tob: [180, 170], pie: [188, 162], rod2: [116, 146], tob2: [144, 146], pie2: [152, 138] }),
  },
  pallof: {
    // De lado a la polea (a la altura del pecho): las manos salen del pecho al frente sin dejar que el cable gire el torso.
    escena: 'ninguna', frente: true, polea: [8, 72], poleaEn: 'manos', vista3D: { angulo: 40, elevacion: 22 },
    a: con(FRENTE_PARADO, { cod: [82, 82], man: [98, 72], cod2: [118, 82], man2: [102, 72] }),
    b: con(FRENTE_PARADO, { cod: [92, 61], man: [98, 70], cod2: [108, 61], man2: [102, 70] }),
  },
  lenador: {
    // Polea alta de un lado: brazos casi estirados, el torso gira y lleva las manos juntas en diagonal a la cadera contraria.
    escena: 'ninguna', frente: true, polea: [20, 0],
    a: con(FRENTE_PARADO, { cab: [92, 30], hom: [80, 52], hom2: [102, 51], cod: [64, 34], man: [52, 18], cod2: [78, 35], man2: [56, 20] }),
    b: con(FRENTE_PARADO, { cab: [106, 32], hom: [96, 56], hom2: [120, 54], cod: [110, 80], man: [124, 102], cod2: [126, 79], man2: [128, 104] }),
  },
};
