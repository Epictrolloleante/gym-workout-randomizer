# Gym App (nombre provisional)

App personal (PWA) para entrenar en pareja con **rutinas aleatorias pero balanceadas**, distribuciones intercambiables, cardio y abdomen integrados, duración pareja entre días y, más adelante, nutrición con recetas según lo que haya en el refri.

> Estado actual: **Fase 0 — Diseño y documentación**. Todavía no hay código.
> Ver el avance en [`PLAN.md`](PLAN.md).

## Contexto

- Somos 2 usuarios (pareja) con ~3 años yendo al gym de forma constante.
- Problema 1: aburrimiento de hacer siempre la misma rutina.
- Problema 2: sobrepeso por alimentación descuidada → objetivo **bajar grasa conservando músculo**.
- Vamos normalmente 5 días/semana, a veces 3–4.

## Documentación

| Documento | Contenido |
|---|---|
| [`PLAN.md`](PLAN.md) | Plan maestro por fases con checklist de avance |
| [`docs/01-vision.md`](docs/01-vision.md) | Objetivos, usuarios, alcance y no-objetivos |
| [`docs/02-distribuciones.md`](docs/02-distribuciones.md) | Distribuciones (splits), rotación y recomendación |
| [`docs/03-algoritmo-rutina.md`](docs/03-algoritmo-rutina.md) | Generador aleatorio balanceado, cupos, duración |
| [`docs/04-catalogo-equipo.md`](docs/04-catalogo-equipo.md) | Equipo del gym y catálogo de ejercicios |
| [`docs/05-cardio-abdomen.md`](docs/05-cardio-abdomen.md) | Reglas de cardio y abdomen |
| [`docs/06-nutricion.md`](docs/06-nutricion.md) | Macros, seguimiento y recetas con IA |
| [`docs/07-arquitectura.md`](docs/07-arquitectura.md) | Stack técnico, modelo de datos, estructura |
| [`docs/08-experiencia-visual.md`](docs/08-experiencia-visual.md) | Diseño visual/didáctico: animaciones, mapa muscular, poco texto |
| [`docs/09-salud-y-respaldo.md`](docs/09-salud-y-respaldo.md) | Seguimiento de peso/medidas y respaldo en Google Drive |
| [`docs/decisiones.md`](docs/decisiones.md) | Registro de decisiones y preguntas abiertas |

## Convenciones del plan

- `[x]` hecho · `[ ]` pendiente · `[~]` en progreso
- Cada paso completado se marca en `PLAN.md` con la fecha (AAAA-MM-DD).
- Las decisiones importantes se registran en `docs/decisiones.md`.

## Cómo correrla

```bash
cd app
npm install
npm run dev      # desarrollo en http://localhost:5173
npm test         # pruebas del generador
npm run build    # versión de producción en app/dist
```

Para abrirla en el celular dentro de la misma red: `npm run dev -- --host` y entrar a la IP de la PC.

## Publicación

Cada push a `main` corre las pruebas y publica la app en GitHub Pages (`.github/workflows/pages.yml`):
**https://epictrolloleante.github.io/gym-workout-randomizer/** → en el celular: menú del navegador → *Agregar a pantalla de inicio*.

## Privacidad

- No hay llaves de API ni datos personales en el repositorio.
- Configuración e historial se guardan **solo en el celular** (localStorage).
- La parte de recetas con IA (Fase 3) usará un backend propio; la llave irá en variables de entorno del servidor, nunca en el código.
