# 06 — Nutrición (Fase 3)

> Objetivo: **bajar grasa conservando músculo**. La alimentación es lo que más mueve la báscula; el entrenamiento protege el músculo.
> La app no sustituye a un nutriólogo; si hay condiciones de salud, seguir su plan y usar la app para darle seguimiento.

## Metas por usuario

| Meta | Cálculo inicial |
|---|---|
| Calorías | Gasto estimado (Mifflin-St Jeor × factor de actividad) − 300 a 500 kcal |
| Proteína | 1.8–2.0 g por kg de **peso meta** |
| Pasos | 7,000–10,000 al día |
| Ritmo esperado | ~0.5–1% del peso corporal por semana |

Si el promedio semanal no baja en 2–3 semanas, la app sugiere bajar ~150 kcal más o subir pasos.

## Seguimiento (simple a propósito)

- **Check diario:** ¿llegué a la proteína? ¿me mantuve en calorías? ¿cuántos pasos?
- **Peso:** se puede registrar diario, pero la gráfica muestra el **promedio semanal**.
- **Cintura:** 1 vez por semana.
- **Modo pareja:** ver el progreso del otro y retos (ej. "los dos llegamos a la proteína 5 de 7 días").

## Perfil por persona (base para metas y porciones)

Cada usuario captura: **sexo, edad, estatura, peso actual, peso meta, nivel de actividad**.

```
TMB hombre = 10·peso(kg) + 6.25·estatura(cm) − 5·edad + 5
TMB mujer  = 10·peso(kg) + 6.25·estatura(cm) − 5·edad − 161
Gasto      = TMB × factor de actividad (1.375 ligero … 1.55 moderado … 1.725 alto)
Meta kcal  = Gasto − 300 a 500
Proteína   = 1.8–2.0 g × peso meta
```

Las metas se recalculan solas cuando cambia el peso promedio semanal.

## Porciones personalizadas en recetas

Las recetas **no dan una porción genérica**; se calculan por persona:

1. La app reparte la meta diaria de cada quien entre las comidas (ej. 25% desayuno, 35% comida, 30% cena, 10% colación) y resta lo que ya comió ese día.
2. La receta se genera para **los dos a la vez**, con cantidades totales para cocinar.
3. Luego se indica **cuánto se sirve cada uno** en gramos o medidas caseras. Ejemplo:
   - Total: 600 g de pechuga, 300 g de arroz cocido, 400 g de verduras.
   - Él: 350 g pollo · 180 g arroz · 200 g verduras → ~720 kcal, 75 g proteína.
   - Ella: 250 g pollo · 120 g arroz · 200 g verduras → ~500 kcal, 55 g proteína.
4. La proteína se prioriza; los carbohidratos y grasas son lo que se ajusta para cuadrar calorías.

## Recetas con lo que hay en el refri

### Opciones evaluadas
| Opción | Pros | Contras | Decisión |
|---|---|---|---|
| A. Recetario propio con coincidencia de ingredientes | Gratis, offline | Limitado, rígido | Respaldo |
| B. IA generativa | Flexible, se adapta a macros e ingredientes | Requiere internet y backend; costo bajo por consulta | **Elegida** |

### Flujo (opción B)
1. El usuario escribe o dicta los ingredientes, o **toma foto del refri**.
2. La app manda la solicitud a un backend propio (VPS). **La llave de la API nunca va en el celular.**
3. El backend pide a un modelo de IA 2–3 recetas con:
   - Calorías y proteína aproximadas por porción.
   - Ajuste a lo que nos falta del día (ej. "cena de ~500 kcal y 40 g de proteína").
   - Comida mexicana común, sin ingredientes difíciles de conseguir.
   - Preferencias, cosas que no nos gustan y alergias.
   - Opción de meal prep para 2 personas / varios días.
4. Se puede guardar la receta y sumarla al check del día.

### Acceso a la IA (no tenemos API key, solo suscripción de Claude)

La suscripción de Claude (claude.ai / Claude Code) **no incluye acceso a la API**; la API se cobra aparte, por uso, en Claude Console.

| Opción | Costo | Integrada a la app | Notas |
|---|---|---|---|
| 1. **Proyecto en la app de Claude** con nuestros perfiles e instrucciones | Incluido en la suscripción | No (se usa desde la app de Claude en el cel) | Disponible ya, sin programar nada |
| 2. **Cuenta de Claude Console** (pago por uso) + backend en VPS | Ver tabla de costos | Sí | Lo correcto para integrarlo en la app |
| 3. Usar Claude Code en modo automático (`claude -p`) como backend | Suscripción | Sí | **No recomendado**: revisar términos; la suscripción es para uso personal interactivo, no para alimentar apps |

Costo estimado por receta (~2K tokens de entrada + ~1.5K de salida; una foto agrega ~1.5K de entrada). Precios de referencia de noviembre de 2026:

| Modelo | Por receta | 3 recetas/día durante un mes |
|---|---|---|
| Claude Opus 5.5 | ~$0.04 USD | ~$3.60 USD |
| Claude Sonnet 5.5 | ~$0.02 USD | ~$1.80 USD |
| Claude Haiku 5.5 | ~$0.001 USD | ~$0.10 USD |

Plan: empezar con la opción 1 y pasar a la 2 en la Fase 3 con un saldo prepagado pequeño y un límite de gasto.

### Pendientes de diseño
- [ ] Elegir modelo (ver tabla de costos).
- [ ] Definir formato de respuesta estructurada (JSON) para mostrarla bonita.
- [ ] Límite de uso diario para controlar costo.
