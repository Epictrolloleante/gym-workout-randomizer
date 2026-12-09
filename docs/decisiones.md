# Registro de decisiones

## Decisiones tomadas

| Fecha | Decisión | Motivo |
|---|---|---|
| 2026-12-08 | App como **PWA**, no nativa | Funciona en ambos celulares sin tiendas; más rápida de construir |
| 2026-12-08 | Rutinas aleatorias **por cupos de subgrupo** | Evitar rutinas desbalanceadas (ej. puro bíceps) |
| 2026-12-08 | Rotación por **secuencia**, no por día de la semana | Vamos 3–5 días variables |
| 2026-12-08 | Distribución inicial recomendada: **Torso/Pierna + PPL** | ~2×/semana por músculo con 5 días |
| 2026-12-08 | Cardio **todos los días** al final, 12–20 min | Objetivo de bajar grasa |
| 2026-12-08 | Abdomen **mínimo 1×/semana** con regla de rescate | Requisito |
| 2026-12-08 | Duración similar entre días calculada por **modelo de tiempo** | Requisito |
| 2026-12-08 | Recetas con **IA vía backend propio** (Fase 3) | Flexible; la llave de API no va en el celular |
| 2026-12-08 | No usar contenido de apps comerciales | Derechos de autor |
| 2026-12-08 | UI **visual primero**: animación + mapa muscular + números grandes, texto opcional | En el gym no queremos leer |
| 2026-12-08 | Duración como **rango configurable** (mín–máx), no un valor fijo | Preferencia de los usuarios |
| 2026-12-08 | Porciones de recetas **por persona** según sexo, edad, estatura, peso y meta | Cada quien tiene requerimientos distintos |
| 2026-12-08 | Recetas: interino con Proyecto en la app de Claude; integración con API de Console en Fase 3 | La suscripción no incluye API; no usar Claude Code como backend |
| 2026-12-09 | Respaldo/sync en el **Google Drive de cada usuario**, sin servidor propio; GitHub Pages solo sirve la app | Los datos son del usuario; nada se guarda en el repo ni en Pages |
| 2026-12-09 | Seguimiento de salud con **varias personas**, peso + medidas opcionales, gráficas propias en SVG | Requisito; sin librerías extra |

## Preguntas abiertas

| # | Pregunta | Opciones | Estado |
|---|---|---|---|
| 1 | Duración por sesión | Rango configurable (ej. 65–80 min) | ✅ Resuelta 2026-12-08 |
| 2 | Imágenes de ejercicios | free-exercise-db + animaciones generadas para máquinas sin equivalente | ✅ Permiso dado 2026-12-08 |
| 3 | Sincronización entre celulares | Google Drive del propio usuario (`appDataFolder`) | ✅ Resuelta 2026-12-09 |
| 4 | Despliegue | VPS / hosting estático (Netlify, Cloudflare Pages) | ⏳ Antes de 1.5 |
| 5 | Nombre de la app | — | ⏳ Pendiente |
| 6 | ¿Hay barra libre fuera del rack, kettlebells o rueda de abdomen? | — | ⏳ Pendiente |
