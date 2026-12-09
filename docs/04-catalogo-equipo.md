# 04 — Equipo del gym y catálogo de ejercicios

## Inventario de equipo (levantado 2026-12-08)

### Peso libre y bancos
- Rack de mancuernas
- Rack de sentadilla
- Smith
- Banco plano con barra
- Banco inclinado con barra
- Banco declinado ("reclinado") con barra
- Banco reclinado para abdomen
- Tapetes de yoga

### Pierna
- Hack
- Sentadilla perfecta
- Prensa
- Máquina de extensiones
- Femoral sentado
- Femoral acostado
- Máquina de rodillo (cuádriceps o femoral según la posición del rodillo)
- Hip thrust
- Aductores
- Abductores
- Pantorrilla parado
- Pantorrilla sentado
- Poleas con grillete para pierna

### Torso
- Máquina de pecho superior (banco fijo reclinado a ~45°)
- Máquina de pecho con asiento reclinable (empieza plana; se inclina para pecho superior y a 90° sirve para press de hombro)
- Peck deck
- Peck deck invertido (deltoide posterior)
- Poleas (pecho, brazo, etc.)
- Máquina de fondos libres
- Máquina de fondos sentado
- Jalón al pecho
- Jalón al abdomen (remo en polea)
- Máquina de espalda tipo jalón con brazo articulado
- Máquina de dominadas asistidas

### Abdomen
- Máquina de abdomen sentado
- Banco reclinado para abdomen
- Tapetes

### Cardio
- Caminadoras (**no siempre disponibles**)
- Bicicleta
- Elíptica

> Pendiente confirmar: ¿hay barra libre para peso muerto/remo fuera del rack? ¿Kettlebells? ¿Rueda de abdomen?

## Catálogo de ejercicios

> La fuente de verdad es `app/src/data/ejercicios.ts` (130 ejercicios al 2026-12-09; se quitó «Pantorrilla en hack» porque la hack del gym no lo permite). Las tablas de abajo son el borrador inicial; la variedad extra agregada incluye sentadilla frontal/sumo, peso muerto, hip thrust con barra/Smith, pull-through, step-up, zancada reversa, cruces de polea alta/baja, press Arnold, remo al mentón, encogimientos, curl concentrado/araña/Zottman, press cerrado, crunch inverso, giro ruso, entre otros. Unilaterales (2026-12-09): peso muerto rumano, hip thrust y pantorrilla a una pierna; press de hombro y press plano a una mano; curl alterno; curl en polea y extensión de tríceps a una mano; curl femoral sentado a una pierna. Todo ejercicio unilateral cuenta el doble de tiempo de trabajo en la duración de la rutina y muestra «c/lado».

### Borrador inicial

Campos por ejercicio: `id`, `nombre`, `subgrupo`, `angulo`, `tipo` (compuesto/accesorio/aislamiento), `equipo`, `musculos`, `tips`, `imagenes`.

### Pierna
| Ejercicio | Subgrupo | Tipo | Equipo |
|---|---|---|---|
| Sentadilla con barra | cuádriceps-compuesto | compuesto | rack |
| Sentadilla en Smith | cuádriceps-compuesto | compuesto | smith |
| Sentadilla hack | cuádriceps-compuesto | compuesto | hack |
| Sentadilla perfecta | cuádriceps-compuesto | compuesto | sentadilla perfecta |
| Prensa | cuádriceps-compuesto | compuesto | prensa |
| Sentadilla goblet | cuádriceps-compuesto | accesorio | mancuernas |
| Peso muerto rumano (barra) | cadera-compuesto | compuesto | barra |
| Peso muerto rumano (mancuernas) | cadera-compuesto | compuesto | mancuernas |
| Peso muerto rumano en Smith | cadera-compuesto | compuesto | smith |
| Hip thrust en máquina | cadera-compuesto | compuesto | hip thrust |
| Sentadilla búlgara | unilateral | accesorio | mancuernas |
| Zancadas caminando | unilateral | accesorio | mancuernas |
| Zancada en Smith | unilateral | accesorio | smith |
| Extensiones de cuádriceps | cuádriceps-aislamiento | aislamiento | extensiones / rodillo |
| Femoral sentado | femoral-aislamiento | aislamiento | femoral sentado / rodillo |
| Femoral acostado | femoral-aislamiento | aislamiento | femoral acostado |
| Patada de glúteo en polea | glúteo | aislamiento | polea + grillete |
| Abductores | glúteo | aislamiento | abductores |
| Aductores | aductor | aislamiento | aductores |
| Pantorrilla parado | pantorrilla | aislamiento | pantorrilla parado |
| Pantorrilla sentado | pantorrilla | aislamiento | pantorrilla sentado |
| Pantorrilla en prensa | pantorrilla | aislamiento | prensa |

### Pecho
| Ejercicio | Subgrupo | Tipo | Equipo |
|---|---|---|---|
| Press plano con barra | pecho-plano | compuesto | banco plano |
| Press plano con mancuernas | pecho-plano | compuesto | mancuernas |
| Press en máquina reclinable | pecho-plano | compuesto | máquina pecho |
| Press inclinado con barra | pecho-inclinado | compuesto | banco inclinado |
| Press inclinado con mancuernas | pecho-inclinado | compuesto | mancuernas |
| Press inclinado en Smith | pecho-inclinado | compuesto | smith |
| Máquina de pecho superior | pecho-inclinado | accesorio | máquina pecho superior |
| Press de hombro en máquina reclinable (respaldo a 90°) | hombro-press | compuesto | máquina pecho reclinable |
| Press declinado con barra | pecho-plano | compuesto | banco declinado |
| Fondos (pecho) | pecho-plano | accesorio | fondos / asistida |
| Peck deck | pecho-apertura | aislamiento | peck deck |
| Cruces en polea (alto/medio/bajo) | pecho-apertura | aislamiento | poleas |
| Aperturas con mancuernas | pecho-apertura | aislamiento | mancuernas |

### Espalda
| Ejercicio | Subgrupo | Tipo | Equipo |
|---|---|---|---|
| Jalón al pecho (agarre ancho/cerrado/neutro) | espalda-vertical | compuesto | jalón al pecho |
| Jalón con brazo articulado | espalda-vertical | compuesto | máquina articulada |
| Dominadas asistidas | espalda-vertical | compuesto | dominadas asistidas |
| Remo en polea (jalón al abdomen) | espalda-horizontal | compuesto | polea baja |
| Remo con mancuerna a una mano | espalda-horizontal | compuesto | mancuernas |
| Remo con barra | espalda-horizontal | compuesto | barra |
| Remo en Smith | espalda-horizontal | compuesto | smith |
| Remo pecho apoyado en banco inclinado | espalda-horizontal | accesorio | mancuernas + banco |
| Pullover en polea | espalda-extra | aislamiento | poleas |
| Jalón a un brazo en polea | espalda-extra | accesorio | poleas |

### Hombro
| Ejercicio | Subgrupo | Tipo | Equipo |
|---|---|---|---|
| Press militar con mancuernas | hombro-press | compuesto | mancuernas |
| Press militar en Smith | hombro-press | compuesto | smith |
| Elevación lateral con mancuernas | hombro-lateral | aislamiento | mancuernas |
| Elevación lateral en polea | hombro-lateral | aislamiento | poleas |
| Peck deck invertido | deltoide-posterior | aislamiento | peck deck invertido |
| Face pull en polea | deltoide-posterior | aislamiento | poleas |
| Elevación posterior inclinado (pájaros) | deltoide-posterior | aislamiento | mancuernas |

### Brazo
| Ejercicio | Subgrupo | Ángulo | Equipo |
|---|---|---|---|
| Curl inclinado con mancuernas | bíceps | estirado | mancuernas + banco |
| Curl en polea detrás del cuerpo | bíceps | estirado | poleas |
| Curl predicador (banco/mancuerna) | bíceps | acortado | mancuernas |
| Curl con barra | bíceps | medio | barra |
| Curl martillo | bíceps | neutro | mancuernas |
| Curl en polea con cuerda | bíceps | neutro | poleas |
| Extensión sobre la cabeza en polea | tríceps | sobre la cabeza | poleas |
| Extensión sobre la cabeza con mancuerna | tríceps | sobre la cabeza | mancuernas |
| Press francés | tríceps | sobre la cabeza / medio | barra / mancuernas |
| Pushdown con cuerda/barra | tríceps | pegado | poleas |
| Fondos en máquina sentado | tríceps | pegado | fondos sentado |
| Fondos libres | tríceps | pegado | fondos |
| Patada de tríceps en polea | tríceps | pegado | poleas |
| Curl de muñeca | antebrazo | — | mancuernas |

### Abdomen
| Ejercicio | Patrón | Equipo |
|---|---|---|
| Crunch en máquina | flexión | máquina abdomen |
| Crunch en banco reclinado | flexión | banco abdomen |
| Crunch en polea (de rodillas) | flexión | poleas |
| Elevación de piernas en fondos | flexión (inferior) | fondos |
| Elevación de piernas en tapete | flexión (inferior) | tapete |
| Plancha | anti-extensión | tapete |
| Dead bug | anti-extensión | tapete |
| Pallof press en polea | anti-rotación | poleas |
| Plancha lateral | oblicuos | tapete |
| Leñador en polea | rotación | poleas |

## Imágenes / animaciones

- Fuente propuesta: **free-exercise-db** (GitHub, dominio público): 2 imágenes por ejercicio (inicio/fin) → animación alternando ambas.
- Los ejercicios sin equivalente (máquinas específicas como sentadilla perfecta o brazo articulado) quedan con ilustración genérica o foto propia tomada en el gym.
- Estado: **permiso dado 2026-12-08** para descargar imágenes y generar animaciones propias (SVG/CSS) para máquinas sin equivalente.
