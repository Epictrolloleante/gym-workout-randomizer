# 03 — Algoritmo del generador de rutinas

## Idea central

> El azar elige **con qué ejercicio**; las reglas eligen **qué se trabaja**.

Cada tipo de día tiene una **plantilla** con **subgrupos** y **cupos** (mínimo–máximo). El generador llena los cupos con ejercicios aleatorios que cumplan las restricciones.

## Plantillas por tipo de día

### Torso
| Subgrupo | Cupo |
|---|---|
| Pecho (press) | 1 |
| Espalda vertical (jalón/dominada) | 1 |
| Espalda horizontal (remo) | 1 |
| Pecho o espalda extra | 0–1 |
| Hombro lateral | 1 |
| Bíceps | 0–1 |
| Tríceps | 0–1 |

### Pierna
| Subgrupo | Cupo |
|---|---|
| Cuádriceps compuesto (sentadilla, hack, prensa) | 1–2 |
| Cadera/femoral compuesto (peso muerto rumano, hip thrust) | 1 |
| Unilateral (búlgara, zancada) | 0–1 |
| Cuádriceps aislamiento (extensiones) | 0–1 |
| Femoral aislamiento (sentado/acostado) | 1 |
| Glúteo/aductor/abductor | 0–1 |
| Pantorrilla | 1 |

### Empuje
| Subgrupo | Cupo |
|---|---|
| Pecho plano | 1 |
| Pecho inclinado | 1 |
| Pecho apertura (peck deck, poleas) | 0–1 |
| Hombro press | 0–1 |
| Hombro lateral | 1 |
| Tríceps (sobre la cabeza) | 1 |
| Tríceps (brazo pegado: pushdown/fondos) | 1 |

### Jalón
| Subgrupo | Cupo |
|---|---|
| Espalda vertical | 1 |
| Espalda horizontal | 1 |
| Espalda extra (pullover, brazo articulado) | 0–1 |
| Deltoide posterior | 1 |
| Bíceps estirado (curl inclinado, polea detrás) | 1 |
| Bíceps acortado/neutro (predicador, martillo) | 1 |

### Brazo (Bro split / Arnold)
| Subgrupo | Cupo |
|---|---|
| Bíceps | 2–3 (ángulos distintos) |
| Tríceps | 2–3 (al menos 1 sobre la cabeza) |
| Antebrazo | 0–1 |

Las plantillas de Full Body, Arnold y Bro split se definen igual (un subgrupo por patrón principal).

## Pasos del generador

```
entrada: tipoDia, duracionMin, duracionMax, equipoDisponible, historial, vetados

1. bloques fijos: calentamiento (5 min), abdomen (si toca), cardio (12–20 min)
2. objetivo = punto medio del rango; tiempoPesas = objetivo − bloques fijos
3. para cada subgrupo de la plantilla, en orden de prioridad:
     candidatos = ejercicios del subgrupo
                  − hechos en las últimas 2–3 sesiones del mismo tipo
                  − sin equipo disponible
                  − vetados
     si no hay candidatos: relajar "recientes" (nunca relajar equipo/vetados)
     elegir 1 al azar, con peso extra a favoritos y a ángulos no usados hoy
4. agregar cupos opcionales (0–1) mientras quepan en tiempoPesas
   (los ejercicios unilaterales cuentan el doble de tiempo de trabajo por serie: se hacen con cada lado)
5. si se pasa de duracionMax: quitar opcionales → bajar 1 serie a aislamientos
   si queda por debajo de duracionMin: agregar opcional → subir cardio hasta 20 min
6. ordenar: compuestos → accesorios → aislamiento
7. validar variedad de equipo (máx. 2 seguidos del mismo); si falla, re-sortear el accesorio
```

## Modelo de tiempo

Por ejercicio: `series × (trabajo + descanso) + transición`

| Tipo | Series | Reps | Trabajo | Descanso | Transición | Total aprox. |
|---|---|---|---|---|---|---|
| Compuesto pesado | 4 | 6–10 | 45 s | 120–150 s | 90 s | ~13 min |
| Accesorio | 3 | 8–12 | 40 s | 90 s | 60 s | ~7.5 min |
| Aislamiento | 3 | 12–15 | 40 s | 60 s | 60 s | ~6 min |
| Abdomen (cada uno) | 3 | 10–15 / 30–45 s | 35 s | 45 s | 30 s | ~4.5 min |

En pareja alternando series, el descanso de uno es la serie del otro, así que los tiempos casi no cambian.

## Botón 🎲 (cambiar un ejercicio)

- Re-sortea **solo dentro del mismo subgrupo**.
- Si el nuevo tiene otro tipo (compuesto↔aislamiento), se recalcula la duración.
- "Está ocupada la máquina": igual que 🎲, pero excluyendo ese equipo durante la sesión.

## Criterios de aceptación (pruebas)

- [ ] 1000 generaciones de "Brazo" → siempre ≥2 bíceps y ≥2 tríceps.
- [ ] 1000 generaciones de cualquier día → duración dentro del rango [mín, máx] configurado.
- [ ] Ninguna rutina tiene ejercicios fuera del equipo disponible.
- [ ] Ningún ejercicio se repite dentro de la misma sesión.
- [x] Con historial, no aparecen ejercicios de las últimas 2 sesiones del mismo tipo **ni de las 2 últimas sesiones de cualquier tipo** (si hay alternativas). Simulación: 1% de repetición.

## Simulación de uso (2026-12-09)

`app/src/simulacion.test.ts` simula 40 parejas × 12 semanas con días de gym al azar (3–5/semana), 15% de veces eligiendo otro día, cambio de distribución a media simulación y una semana con equipo descompuesto. Usa las mismas funciones que la app (`src/sesion.ts`: `iniciarSesion`, `registrarSesion`). Verifica en cada sesión: duración en rango, sin repetidos, compuesto primero, equipo disponible, regla de abdomen, avance de rotación y variedad.

Además se recorrió la app en Chrome con `?fecha=AAAA-MM-DD` (hace creer a la app que es ese día) durante 3 semanas simuladas.
