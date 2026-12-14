# Modelo 3D realista

Cuerpos humanos atléticos generados con **MPFB** (MakeHuman para Blender; lo que genera es CC0) y animados con
las **mismas poses de la app**, sin captura de movimiento. Todo corre por scripts, sin abrir Blender.

Requisitos: Blender 5.x y la extensión MPFB (`blender --online-mode -c extension install mpfb --enable`).

## Pasos

```bash
cd modelo3d
./generar.sh --cuerpos          # 1. Cuerpos h/m (músculo alto, poca grasa, esqueleto "game_engine" de 53 huesos)
./generar.sh                    # 2. Todas las animaciones de ejercicios.json (o: ./generar.sh id1 id2)
```

`generar.sh` exporta las poses de la app (21 cuadros), corre `animar.py` con las opciones de `ejercicios.json`,
exporta el `.glb` y lo copia a `app/public/modelos/`.

**Agregar un ejercicio:** ponerlo en `ejercicios.json` y en `app/src/componentes/modelos3d.ts` (implemento,
banco), correr `./generar.sh <id>` y revisarlo en la app desde varios ángulos.

Opciones de `ejercicios.json` (detalle en el docstring de `animar.py`):

| opción | valores |
|---|---|
| `anclar` | `pies` (de pie: pies al piso) · `cadera` (acostado o sentado) |
| `palmas` | `adelante` · `atras` · `pies` (acostado; de pie = abajo) · `dentro` (neutro) · `ninguna` |
| `barra` | `manos` (sigue al dibujo) · `torso` (press en banco) · `espalda` (sentadilla) · `piernas` (peso muerto, rumano) |
| `mango` | `barra` (de mano a mano) · `frente` (elevación lateral) · `neutro` (martillo) |
| `hacia_cadera` | con `torso`: cuánto bajar el agarre hacia la cadera (fracción del torso; 0.07, inclinado 0.22) |
| `holgura` | con `piernas`: distancia del agarre al frente de la pierna (barra 0.022, mancuerna 0.06) |

Herramientas de revisión: en desarrollo (`npm run dev`), con la vista realista abierta,
`window.__vistaRealista(fase, grados)` dibuja el cuadro pedido (fase 0..1, ángulo como el visor) y devuelve la
imagen: sirve para revisar sin depender de los cuadros por segundo del navegador. Además, `blender -b tmp/<id>.blend -P manos.py -- <id>` (acercamiento a las manos) y
`previa.py` (vistas previas).

## Cómo funciona

- **Retarget por direcciones**: el monito de la app tiene otras proporciones (torso más largo), así que no se
  copian posiciones; cada hueso del modelo apunta en la misma dirección que su hueso en la app (Damped Track a
  un objetivo muy lejano) y luego se hornea la animación.
- La cadera sigue a la de la app; con `pies`, se corrige cada cuadro para que los tobillos queden en el piso.
- **Manos con barra** (`palmas`): el eje en que cierran los dedos (+X local) se pone paralelo a la barra y la
  palma (+Z local) hacia la referencia; luego por continuidad, sin saltos. El giro se reparte mitad antebrazo,
  mitad muñeca. Los dedos van en puño dentro de la animación (la app ya no los mueve).
- **Press acostado** (`barra torso`): cada mano va al mismo punto relativo al torso que en el dibujo (fracción
  cadera→cuello) y nunca más cerca del pecho que 11 cm (abajo la barra toca el pecho); IK analítica de 2 huesos.
- Todos los huesos usan cuaterniones (con Euler, lo que se escribía en `rotation_quaternion` se ignoraba).
- **Peso muerto / rumano** (`barra piernas`): en cada cuadro se mide el frente de las piernas en la malla
  deformada (solo piel de muslos, rodillas y espinillas) a la altura del agarre y la barra se pone justo delante.
- **Mancuernas** (app): una por mano, en el punto de agarre y alineada con el eje en que cierran los dedos
  (coeficientes medidos en Blender; la línea de nudillos del esqueleto va ~43° chueca).
- **Banco** (app): toma la inclinación de la espalda al inicio: plano, inclinado o asiento con respaldo.
- **Sentadilla** (`barra espalda`): IK de 2 huesos hacia un punto pegado al torso (6 cm detrás del cuello),
  codos abajo y atrás.
- **Busto** (mujer): sin forma marcada del pezón: objetivos `nipple-*-decr` y una superficie suave ajustada
  sobre la areola (solo vértices del grupo `body`; la malla trae geometría auxiliar oculta delante del cuerpo).
- Ropa: color por vértice (short; top en la mujer), sin texturas.
- En la app (`VistaRealista.tsx`, three.js, carga diferida): un cuerpo (~0.9 MB) + un clip por ejercicio
  (~55 KB) que se aplica a cualquiera de los dos cuerpos (mismo esqueleto). La barra, los discos, el banco y el
  agarre de los dedos se ponen en código. Se guardan para usarse sin internet al verlos la primera vez.
