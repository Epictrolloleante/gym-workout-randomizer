# 08 — Experiencia visual (muy ilustrativa, poco texto)

> Requisito (2026-12-08): la app debe ser **didáctica y visual**. En el gym no queremos leer: con un vistazo se debe entender qué hacer, cuánto y qué músculo se trabaja.

## Principios

1. **Imagen primero, texto al final.** Cada ejercicio se entiende con la animación + el mapa muscular. El texto es opcional ("ver más").
2. **Números grandes.** Series × reps y descanso en tipografía grande, legibles a 1 m de distancia con el cel en la máquina.
3. **Color = músculo.** Rojo = músculo principal, naranja = secundario. El mismo código de color en toda la app.
4. **Íconos en vez de palabras:** equipo (mancuerna, polea, máquina, barra), descanso (⏱), cardio (🚶 🚴), abdomen.
5. **Máximo 3 tips por ejercicio**, de ≤ 6 palabras, cada uno con ícono (✅ hazlo / ❌ evita).
6. **Botones grandes** para usar con las manos sudadas o con guantes: 🎲 cambiar, 🔒 ocupada, ✔ hecho.

## Elementos por ejercicio

| Elemento | Qué muestra | Fuente |
|---|---|---|
| **Animación** | El movimiento en bucle (inicio ↔ fin) | Fotos de free-exercise-db alternadas; animación SVG propia para máquinas sin foto |
| **Mapa muscular** | Silueta frente/espalda con músculos coloreados | SVG propio |
| **Ficha rápida** | `4 × 8–10` · `⏱ 2:00` · ícono de equipo | Generador |
| **Tips** | 2–3 frases cortas con ✅/❌ | Catálogo |
| **Ver más** (opcional) | Instrucciones completas | Catálogo |

## Animaciones propias (SVG)

Para máquinas específicas (sentadilla perfecta, hack, brazo articulado, rodillo, etc.) que no tienen foto libre:

- Figura humana estilizada en SVG con articulaciones (tobillo, rodilla, cadera, hombro, codo).
- Cada **patrón de movimiento** define 2 poses clave (inicio y fin); la app interpola entre ellas en bucle.
- **Biomecánica de la interpolación** (`interpolar3` en `componentes/tresd.ts`): no se mueven los puntos en línea recta (eso encogía el antebrazo a media repetición), sino que giran las articulaciones conservando el largo de cada hueso. Por extremidad:
  - mano/pie fijo (fondos, plancha, pies en el piso) → se queda en su lugar y el codo/rodilla se calcula;
  - ángulo del codo/rodilla casi igual al inicio y al final (elevaciones, aperturas, pullover) → la extremidad gira completa describiendo un arco;
  - brazo/muslo casi quieto (curl, extensiones) → solo gira el antebrazo/pierna;
  - lo demás (presses, remos, jalones, sentadillas) → la mano/pie sigue una línea recta (como la barra) y el codo/rodilla se acomoda.
  Una prueba automática revisa que ningún hueso cambie más de 15 % a media repetición.
- **Codos seguros en pecho** (`limitarCodos` en `componentes/tresd.ts`): por seguridad del hombro, el brazo no se abre más de cierto ángulo respecto al torso (visto de frente al pecho): press plano/inclinado/declinado ~45° (codo hacia la cadera), agarre cerrado ~20° (codos pegados a propósito), aperturas con mancuernas ~78° (brazos casi perpendiculares al cuerpo, que desde arriba salgan del hombro), cruces en polea ~65° y peck deck ~75°. La mano acompaña al codo. Una prueba revisa el ángulo en todo el recorrido.
- **Trayectoria de press** (`barraVertical`): en press plano/inclinado/declinado con barra, mancuernas o Smith, la carga toca el pecho bajo (a lo mucho ~18 de los hombros) y sube en línea vertical, como con la gravedad; arriba los brazos quedan casi estirados. El riel del Smith se dibuja donde realmente pasa la barra. En los press el codo se recalcula en cada cuadro con una dirección fija hacia afuera y hacia la cadera (`codoPress`, entre 25° y el límite), así se mueve suave y simétrico; en las aperturas con mancuernas no se corrige por cuadro (las poses ya traen el codo fijo y el arco correcto); en cruces, si un codo pasa del límite se gira sobre la línea hombro→mano (`codoSeguro`). La apertura solo cuenta cuando el brazo está mayormente en el plano del pecho (con el brazo hacia arriba no carga el hombro).
- Ejercicios a una mano: el brazo libre descansa a lo largo del torso; máquinas a una pierna: la otra pierna se queda quieta.
- Un patrón sirve para muchas variantes (ej. "sentadilla" sirve para barra, Smith, hack y sentadilla perfecta).
- Patrones previstos: sentadilla, bisagra (rumano), hip thrust, zancada, extensión de rodilla, curl femoral, pantorrilla, press horizontal, press inclinado, press vertical, apertura, remo, jalón vertical, pullover, curl, extensión de tríceps sobre la cabeza, pushdown, elevación lateral, pájaros, crunch, plancha.

### Cuerpo detallado (`componentes/cuerpo.tsx`)

El mismo cuerpo se usa en el dibujo original y en todas las vistas 3D (el original es el monito 3D visto exactamente de lado o de frente):

- **Volumen**: extremidades que se angostan (muslo > pantorrilla, brazo > antebrazo), tronco ancho, contorno oscuro para separar piezas que se cruzan.
- **Manos, pies y cara**: puño al final del antebrazo, pie con forma, ojos y nariz que indican hacia dónde mira (se calcula con hacia dónde apuntan los pies).
- **Músculo trabajado sobre el cuerpo**: principales en rojo (brillan más al contraer), de apoyo en ámbar, en su lugar real (pecho al frente, dorsal a los costados, bíceps del lado al que dobla el brazo, cuádriceps del lado contrario a la pierna doblada…). Un músculo solo se pinta si esa cara del cuerpo mira hacia quien ve.
- **Implementos en azul** (barra, mancuernas, manerales, rodillos) para no confundirlos con el rojo de los músculos; el badge de notas sigue rojo.
- Las piezas se ordenan por profundidad (lo lejano primero) para que se tapen bien desde cualquier ángulo.

### Varias perspectivas (monito 3D)

Al abrir un ejercicio (detalle en la rutina o tocando una tarjeta del Catálogo) hay botones **Original · Frente · ¾ · Lado · Atrás** y se puede **arrastrar el dibujo para girarlo**.

- **Original**: el dibujo 2D con su banco/máquina.
- Las demás vistas usan el monito en 3D (`componentes/tresd.ts`): las poses 2D se pasan a 3D usando el largo de cada hueso (si un hueso se ve más corto de lo que mide, la diferencia es profundidad: hacia afuera en dibujos de lado, hacia adelante en dibujos de frente).
- Reglas extra: con barra las manos van al ancho de hombros, barra en la espalda en sentadilla trasera, rodillas que se abren al doblar la cadera, banco/asiento gris sencillo, cabeza oculta tras el tronco cuando toca.
- Vista 3D sin máquinas detalladas: solo cuerpo, banco y el implemento (barra, mancuernas, cable, palanca).
- Un patrón puede definir sus poses directamente en 3D (`tresD`) con su ángulo y altura de cámara; se muestra así también en la tarjeta. Se usa en **cruces en polea** (medio, baja→alta, alta→baja) y **aperturas con mancuernas** (plano e inclinado, vistas desde arriba sobre el banco para que se vea el arco de los brazos y no parezca un press). En aperturas y cruces el codo mantiene la misma flexión ligera todo el recorrido y el brazo gira desde el hombro en un solo plano (poses calculadas con rotación, no a mano) y en **elevación posterior (pájaros)**, que de lado o de frente no se entendía: en vista ¾ desde arriba se ve a la vez la espalda inclinada y los brazos abriéndose como alas.
- Un modelo humano 3D con músculos (tipo apps comerciales) se descartó: exigiría modelar/animar ~95 movimientos con captura de movimiento.

## Pantalla de rutina (boceto)

```
┌─────────────────────────────┐
│ HOY: PIERNA       ⏱ 72 min  │
├─────────────────────────────┤
│ [animación]  Sentadilla hack│
│  [mapa]      4 × 8–10  ⏱2:00│
│              🎲   🔒   ✔    │
├─────────────────────────────┤
│ [animación]  Peso muerto    │
│  [mapa]      rumano  ...    │
├─────────────────────────────┤
│ 🔥 ABDOMEN  (3 ejercicios)  │
│ 🚴 CARDIO   Bici 15 min Z2  │
└─────────────────────────────┘
```

## Revisión de animaciones

- Pantalla **📚 Catálogo** (o `#galeria`): todos los ejercicios con su animación y mapa muscular, con buscador.
- Agregar `?pose=0` o `?pose=1` a la URL congela todas las animaciones en la pose inicial o final, para revisarlas con capturas.
- Para probar cambios sin caché del service worker usar `npm run dev` (en desarrollo no se registra).

### Orden de dibujo

- La profundidad de cada pieza toma en cuenta la elevación de la cámara (vista desde arriba: lo más alto queda al frente).
- Cada hombro es una tapa redonda que va siempre encima del torso, salvo el hombro lejano en vistas casi de perfil. Así el brazo sale del hombro y el borde del torso no lo tapa.
- Cruces en polea y peck deck se ven de frente (ángulo 0, elevación 18) para que ambos lados se vean iguales.

### Prensa

Es la prensa de 45° (la más común): respaldo reclinado, asiento bajo y plataforma en un riel diagonal. El riel se dibuja a partir de la trayectoria real de los pies (entre la pose A y la B), así la plataforma nunca se sale de él y queda perpendicular al riel, bajo las plantas.

### Flechas de dirección

Cada animación muestra una flecha amarilla junto al punto que más se mueve (mano, pie, cadera o rodillas en abductores). Sigue la trayectoria real, va un poco separada del cuerpo y la punta indica hacia dónde va en ese momento (cambia al regresar). Los ejercicios isométricos no la llevan.

### Conversión a 3D: piernas

En vista de lado, si en el dibujo un hueso de la pierna se ve más corto, ya no se compensa abriéndolo hacia afuera (eso chuecaba rodillas y pies en extensiones y curl femoral); solo los brazos se abren. Las rodillas se abren un poco solo en sentadilla (rodilla más abajo que la cadera). En dibujos de frente de sentadilla (sumo), la espinilla se inclina hacia atrás: el tobillo queda detrás de la rodilla.

### Patrones propios

Peso muerto (barra sobre el medio del pie, pegada a la espinilla, discos del tamaño real), sentadilla sumo (de frente, mancuerna entre las piernas), pantorrilla sentado (cojín sobre los muslos, puntas en el escalón) y pullover con mancuerna (acostado en el banco). Pallof se ve en 3D por defecto (`vista3D`) para que se entienda que el cable jala de lado.


## Modelo realista (piloto, 2026-12-14)

En el visor, los ejercicios con modelo muestran **✏️ Dibujo / 🧍 Realista** y **♂ / ♀**. El realista es un cuerpo
atlético de MPFB animado con las mismas poses del dibujo; se gira igual (arrastrar o botones de vista).
Pipeline y pasos en `modelo3d/README.md`. Piloto: sentadilla con barra, press plano con barra, curl con barra.
2026-12-14: manos en puño con la barra cruzando la palma (antes los dedos se doblaban dos veces y la atravesaban),
barra de la sentadilla sobre el trapecio (IK) y busto de la mujer sin forma marcada del pezón.
2026-12-14: 14 ejercicios de peso libre con modelo realista (barra y mancuernas, banco plano/inclinado/asiento).
Pendiente: máquinas y poleas, ejercicios a una mano o alternos; resaltar el músculo trabajado.
