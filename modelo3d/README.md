# Modelo 3D realista

Cuerpos humanos atléticos generados con **MPFB** (MakeHuman para Blender; lo que genera es CC0) y animados con
las **mismas poses de la app**, sin captura de movimiento. Todo corre por scripts, sin abrir Blender.

Requisitos: Blender 5.x y la extensión MPFB (`blender --online-mode -c extension install mpfb --enable`).

## Pasos

```bash
cd modelo3d
# 1. Cuerpos (h = hombre, m = mujer): músculo alto, poca grasa, esqueleto "game_engine" (53 huesos)
blender -b -P cuerpo.py -- 1.0      # → cuerpo_h.blend  (luego: exportar.py -- cuerpo h)
blender -b -P cuerpo.py -- 0.0      # → cuerpo_m.blend

# 2. Poses de la app → JSON (21 cuadros por ejercicio, del visor 3D de la app)
(cd ../app && node scripts/exportar-poses3d.mjs sentadilla-barra,press-plano-barra,curl-barra)

# 3. Animar el esqueleto: <id> <anclar> <palmas> [barra]
#    anclar: "pies" = de pie (pies al piso) | "cadera" = acostado/sentado
#    palmas: con barra, hacia dónde miran al inicio: "adelante" (curl, sentadilla) | "pies" (press acostado) | "ninguna"
#    barra:  "espalda" = sentadilla (barra sobre el trapecio, IK) | "torso" = press acostado (manos relativas al pecho, IK)
blender -b cuerpo_h.blend -P animar.py -- sentadilla-barra pies adelante espalda
blender -b cuerpo_h.blend -P animar.py -- press-plano-barra cadera pies torso
blender -b cuerpo_h.blend -P animar.py -- curl-barra pies adelante
blender -b tmp/sentadilla-barra.blend -P manos.py -- sentadilla-barra             # acercamiento a las manos (opcional)
blender -b tmp/sentadilla-barra.blend -P previa.py -- sentadilla-barra 0.9   # vistas previas (opcional)

# 4. Exportar para la app y copiar
blender -b cuerpo_h.blend -P exportar.py -- cuerpo h
blender -b tmp/sentadilla-barra.blend -P exportar.py -- anim sentadilla-barra
cp salida/*.glb ../app/public/modelos/
```

Después agregar el ejercicio en `app/src/componentes/modelos3d.ts` (implemento y banco).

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
- **Sentadilla** (`barra espalda`): IK de 2 huesos hacia un punto pegado al torso (6 cm detrás del cuello),
  codos abajo y atrás.
- **Busto** (mujer): sin forma marcada del pezón: objetivos `nipple-*-decr` y una superficie suave ajustada
  sobre la areola (solo vértices del grupo `body`; la malla trae geometría auxiliar oculta delante del cuerpo).
- Ropa: color por vértice (short; top en la mujer), sin texturas.
- En la app (`VistaRealista.tsx`, three.js, carga diferida): un cuerpo (~0.9 MB) + un clip por ejercicio
  (~55 KB) que se aplica a cualquiera de los dos cuerpos (mismo esqueleto). La barra, los discos, el banco y el
  agarre de los dedos se ponen en código. Se guardan para usarse sin internet al verlos la primera vez.
