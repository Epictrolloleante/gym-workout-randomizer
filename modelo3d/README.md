# Modelo 3D realista

Cuerpos humanos atléticos generados con **MPFB** (MakeHuman para Blender; lo que genera es CC0) y animados con
las **mismas poses de la app**, sin captura de movimiento. Todo corre por scripts, sin abrir Blender.

Requisitos: Blender 5.x y la extensión MPFB (`blender --online-mode -c extension install mpfb --enable`).

## Pasos

```bash
cd modelo3d
# 1. Cuerpos (h = hombre, m = mujer): músculo alto, poca grasa, esqueleto "game_engine" (53 huesos)
blender -b -P cuerpo.py -- 1.0      # → cuerpo_h.blend
blender -b -P cuerpo.py -- 0.0      # → cuerpo_m.blend

# 2. Poses de la app → JSON (21 cuadros por ejercicio, del visor 3D de la app)
(cd ../app && node scripts/exportar-poses3d.mjs sentadilla-barra,press-plano-barra,curl-barra)

# 3. Animar el esqueleto (anclar: "pies" = de pie, ajusta los pies al piso; "cadera" = acostado/sentado)
blender -b cuerpo_h.blend -P animar.py -- sentadilla-barra pies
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
- Ropa: color por vértice (short; top en la mujer), sin texturas.
- En la app (`VistaRealista.tsx`, three.js, carga diferida): un cuerpo (~0.9 MB) + un clip por ejercicio
  (~55 KB) que se aplica a cualquiera de los dos cuerpos (mismo esqueleto). La barra, los discos, el banco y el
  agarre de los dedos se ponen en código. Se guardan para usarse sin internet al verlos la primera vez.
