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
- Un patrón sirve para muchas variantes (ej. "sentadilla" sirve para barra, Smith, hack y sentadilla perfecta).
- Patrones previstos: sentadilla, bisagra (rumano), hip thrust, zancada, extensión de rodilla, curl femoral, pantorrilla, press horizontal, press inclinado, press vertical, apertura, remo, jalón vertical, pullover, curl, extensión de tríceps sobre la cabeza, pushdown, elevación lateral, pájaros, crunch, plancha.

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
