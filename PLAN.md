# Plan maestro

Leyenda: `[x]` hecho · `[~]` en progreso · `[ ]` pendiente

Última actualización: 2026-12-14 (modelo 3D: 14 ejercicios)

---

## Fase 0 — Diseño y documentación

- [x] Definir problema y objetivos (rutina repetitiva, bajar grasa conservando músculo) — 2026-12-08
- [x] Definir concepto: rutina aleatoria **balanceada** por subgrupos — 2026-12-08
- [x] Definir distribuciones intercambiables y rotación por secuencia — 2026-12-08
- [x] Levantar inventario de equipo del gym — 2026-12-08
- [x] Definir reglas de cardio (con alternativas si la caminadora está ocupada) — 2026-12-08
- [x] Definir regla de abdomen (mínimo 1×/semana garantizado) — 2026-12-08
- [x] Definir regla de duración similar entre días — 2026-12-08
- [x] Definir alcance de nutrición y recetas con IA (fase posterior) — 2026-12-08
- [x] Crear documentación inicial (`README`, `PLAN`, `docs/`) — 2026-12-08
- [x] Definir experiencia visual/didáctica (`docs/08`) — 2026-12-08
- [x] Resolver preguntas abiertas de arranque (ver `docs/decisiones.md`)
  - [x] Duración: rango configurable (mín–máx) — 2026-12-08
  - [x] Permiso para imágenes (free-exercise-db) y animaciones propias — 2026-12-08
  - [~] Nombre de la app (provisional: "Gym Random")

## Fase 1 — MVP: generador de rutinas

### 1.1 Proyecto base
- [x] Inicializar proyecto (Vite + React + TypeScript) — 2026-12-08
- [x] Configurar PWA (manifest, service worker, ícono, modo offline) — 2026-12-08
- [x] Configurar linter (oxlint) y estructura de carpetas — 2026-12-08
- [x] Inicializar git — 2026-12-08

### 1.2 Datos
- [x] Definir tipos: `Ejercicio`, `Subgrupo`, `Plantilla`, `Distribucion`, `Sesion` — 2026-12-08
- [x] Capturar catálogo de ejercicios con el equipo del gym (ver `docs/04`) — 2026-12-08
- [x] Etiquetar cada ejercicio: subgrupo, ángulo, compuesto/aislamiento, equipo, tiempos — 2026-12-08
- [ ] Asociar imágenes/animación a cada ejercicio
- [x] Capturar plantillas por tipo de día (Torso, Pierna, Empuje, Jalón, Full Body, etc.) — 2026-12-08
- [x] Capturar distribuciones (ver `docs/02`) — 2026-12-08

### 1.3 Generador
- [x] Selección por cupos de subgrupo — 2026-12-08
- [x] Variedad de ángulos dentro del subgrupo — 2026-12-08
- [x] Orden: compuestos → accesorios → aislamiento — 2026-12-08
- [x] Regla de variedad de equipo — 2026-12-08
- [x] Cálculo de duración y ajuste al rango configurado (mín–máx) — 2026-12-08
- [x] Bloque de abdomen (según día y regla semanal) — 2026-12-08
- [x] Bloque de cardio con alternativas — 2026-12-08
- [x] Botón 🎲 por ejercicio respetando el subgrupo — 2026-12-08
- [~] Vetar / marcar favorito (lógica lista, falta botón en la UI)
- [x] Pruebas unitarias del generador (balance, duración, sin repetidos) — 2026-12-08

### 1.4 Interfaz
- [x] Pantalla "Hoy": qué toca según la rotación + opción de elegir otro día — 2026-12-08
- [x] Pantalla de rutina generada (lista, tiempos, series/reps/descanso) — 2026-12-08
- [x] Mapa muscular SVG (frente/espalda) con colores principal/secundario — 2026-12-08
- [x] Animaciones SVG propias por patrón de movimiento — 2026-12-08
- [x] Detalle de ejercicio: animación grande, mapa muscular, tips con ícono, texto solo en "ver más" — 2026-12-08
- [x] Selector y cambio de distribución ("recomiéndame otra") — 2026-12-08
- [x] Configuración: rango de duración, equipo disponible, cardio poco disponible — 2026-12-08
- [x] Temporizador de descanso — 2026-12-08

### 1.4b Mejoras visuales
- [~] Modelo 3D realista (MPFB/Blender por scripts, three.js): piloto con sentadilla, press plano y curl con barra, hombre y mujer — 2026-12-14 (ver `modelo3d/README.md`)
  - [x] Manos en puño alrededor de la barra en toda la repetición (antes se doblaban dos veces o se abrían a medio movimiento); barra de sentadilla sobre el trapecio; en press la barra baja al pecho; busto de la mujer sin forma marcada del pezón; la vista realista libera el contexto WebGL al cerrarse (antes se ponía en negro tras abrir varios) — 2026-12-14
  - [x] 11 ejercicios más de peso libre: peso muerto, rumano (barra y mancuernas), remo con barra, curl inverso, press inclinado (barra y mancuernas), press plano con mancuernas, press militar con mancuernas, elevación lateral y curl martillo. Mancuernas, banco inclinado y asiento con respaldo; barra rozando las piernas en peso muerto/rumano; `generar.sh` + `ejercicios.json` — 2026-12-14
  - [ ] Siguientes: máquinas y poleas (hay que modelar cada aparato), ejercicios a una mano/alternos, zancadas y búlgara
- [ ] Pulir silueta del mapa muscular
- [ ] Integrar fotos de free-exercise-db (inicio/fin) donde existan
- [x] Corregir animaciones reportadas: femoral acostado, pantorrilla (escalón), fondos sentado/pecho, elevación lateral (vista frontal) — 2026-12-08
- [x] Nuevas animaciones: remo inclinado, silla romana, encogimientos, remo al mentón; barra en hombros; cables de polea; brazo con contorno — 2026-12-08
- [x] Pantalla Catálogo (📚) con buscador + modo `?pose=0/1` para revisar animaciones — 2026-12-08
- [x] Más variedad: catálogo de 81 → 122 ejercicios — 2026-12-08 (131 con los unilaterales del 2026-12-09)
- [x] 2ª ronda de animaciones reportadas: face pull de pie, curl en polea por detrás, curl inclinado/predicador/concentrado/araña, remo al mentón (frente), crunch en máquina y en polea de rodillas, dead bug, extensión de tríceps en polea, patada de tríceps, elevación lateral sentado y a un brazo en polea — 2026-12-09
- [x] Etiquetas en la animación para lo que no se ve en el monito (giro de palmas, agarre, una mano) — 2026-12-09
- [x] Buscador del catálogo con varios términos separados por coma — 2026-12-09
- [x] Simulación de 12 semanas en código (40 parejas) + recorrido de 3 semanas en Chrome con `?fecha=` — 2026-12-09
- [x] Corregido tras la simulación: abdomen rescate a 5 días, no repetir ejercicios de las 2 sesiones anteriores, empuje siempre con press de hombro, prensa con pies altos ya no cuenta como cadera, cardio ocupado prefiere máquinas libres — 2026-12-09
- [x] Animaciones nuevas: prensa 45°, pantorrilla en prensa, press de pecho en máquina sentado, peck deck, abducción de pie en polea, extensión de tríceps en polea rehecha — 2026-12-09
- [x] Press Arnold de frente (se ve cómo abren los codos), rieles en todo lo de Smith, palanca en máquinas de pecho/hombro — 2026-12-09
- [x] 3ª ronda de animaciones: jalón ancho de frente, jalón articulado con palanca, dominada asistida con cojín, riel fijo en Smith, pájaros inclinados / en máquina / en polea cruzada, curl por detrás, predicador, concentrado, martillo (mancuerna y cuerda), curl en polea, planchas y crunch inverso — 2026-12-09
- [x] Jalón cerrado/articulado de frente, crunch y press en banco declinado, pájaros renombrado a «elevación posterior» — 2026-12-09
- [x] Visor con varias perspectivas (Original/Frente/¾/Lado/Atrás + arrastrar para girar) con monito 3D; elevación posterior hecha en 3D — 2026-12-09
- [x] 3D de poleas: maneral único con manos juntas (V) o al ancho, brazos al frente, torre de la polea; remo en polea con brazos estirados; face pull con codos abiertos — 2026-12-09
- [x] Monito con más detalle: volumen, manos, pies y cara, músculo trabajado pintado sobre el cuerpo; implementos en azul — 2026-12-09
- [x] Biomecánica: la animación gira las articulaciones en vez de mover puntos en línea recta (ya no se encogen antebrazos ni se doblan codos al revés); mano/pie fijo se queda en su lugar; prueba automática del largo de los huesos — 2026-12-09
- [x] Corregidos codos/rodillas antinaturales: pullover, curl por detrás, prensa, extensiones/curl femoral, extensión de tríceps en polea, abducción en polea, leñador (con giro de torso) — 2026-12-09
- [x] Aperturas con mancuernas (plano e inclinado) vistas desde arriba sobre el banco; cruces en polea (medio, baja→alta, alta→baja) con sus dos poleas — 2026-12-09
- [x] Unilaterales: +9 ejercicios (rumano, hip thrust y pantorrilla a una pierna; press de hombro y plano, curl en polea y extensión de tríceps a una mano; curl alterno; femoral sentado a una pierna); cuentan doble de tiempo, etiqueta «c/lado» y el brazo/pierna libre descansa en la animación — 2026-12-09
- [x] Codos seguros en pecho: press con el brazo a ~45° del torso (codo hacia la cadera, nunca a la altura del hombro), agarre cerrado ~20°, aperturas ~60° y cruces ~65° con codos abajo del hombro; prueba automática en todo el recorrido — 2026-12-09
- [x] Cruces en polea (los 3) y aperturas con mancuernas hechos en 3D con el codo en flexión constante (sin contorsiones); aperturas con cámara más alta; peck deck con brazo y cojín que se mueven con el antebrazo — 2026-12-09
- [x] Press con barra/mancuernas/Smith: la carga sube en vertical desde el pecho bajo (no en arco ni perpendicular al pecho); riel del Smith donde pasa la barra; codo corregido cuadro por cuadro girándolo sobre la línea hombro–mano; peck deck de agarraderas en 3D — 2026-12-09
- [x] Press: codo con dirección fija por cuadro (sin tambaleo hacia el centro), siempre debajo de la mano; aperturas con brazos casi perpendiculares (desde arriba salen del hombro) — 2026-12-09
- [x] Flechas de dirección en todas las animaciones (siguen la trayectoria del punto que más se mueve) — 2026-12-09
- [x] Corregidas: extensiones y curl femoral (piernas ya no se chuecan al pasar a 3D; rodillo del lado correcto), patada de glúteo (polea al frente y torre), abductores/aductores (máquina con cojines), pantorrilla sentado (patrón propio), peck deck invertido (mangos), pallof (en 3D), plancha lateral (vista de frente), leñador, sentadilla sumo (patrón propio), prensa pies altos/una pierna (plataforma), peso muerto (patrón propio, barra pegada a las piernas) y rumano, pullover con mancuerna (acostado); se quitó pantorrilla en hack — 2026-12-09
- [x] Prensa a 45° (respaldo reclinado, riel diagonal según la trayectoria de los pies, plataforma perpendicular) — 2026-12-09
- [x] Aperturas con mancuernas sin corrección por cuadro (el codo ya no tambalea a media repetición) — 2026-12-09
- [x] Hombros dibujados encima del torso (aperturas desde arriba, cruces a media repetición); profundidad correcta con cámara elevada; cruces/peck deck vistos de frente con agarre en ambas manos — 2026-12-09
- [ ] Escenas específicas por máquina (hack, sentadilla perfecta)

### 1.5 Entrega
- [x] Subir a GitHub (sin llaves ni datos personales) — 2026-12-08
- [x] Publicar con GitHub Pages para abrirla desde los celulares — 2026-12-08
- [ ] Prueba real en el gym y lista de ajustes

## Fase 2 — Registro, progreso y modo pareja

- [ ] Perfiles: 2 usuarios
- [ ] Registrar series (peso, reps) por usuario en la misma sesión
- [ ] Historial por ejercicio
- [ ] Sugerencia de progresión ("la vez pasada 4×10 con 20 kg → prueba 22.5")
- [ ] Evitar ejercicios hechos en las últimas 2–3 sesiones del mismo tipo
- [ ] Sugerencia de rotar distribución cada 4–6 semanas
- [~] Sincronización entre celulares: respaldo con auto-sync en el Google Drive del usuario (misma cuenta = mismos datos) — 2026-12-09, falta crear el Client ID (ver `docs/09`)
- [x] Respaldo de ajustes, historial y salud en Google Drive (carpeta privada de la app) — 2026-12-09

## Fase 3 — Nutrición

- [x] Definir cálculo de porciones por persona (sexo, edad, estatura, peso) — 2026-12-08
- [x] Evaluar acceso a IA sin API key (Proyecto de Claude vs. Console vs. Claude Code) — 2026-12-08
- [ ] Interino: crear Proyecto "Recetas" en la app de Claude con perfiles e instrucciones
- [ ] Crear cuenta de Claude Console con saldo prepagado y límite de gasto
- [ ] Datos de perfil (sexo, edad, estatura, peso, actividad, peso meta)
- [ ] Cálculo de calorías objetivo (déficit moderado) y proteína
- [ ] Check diario: proteína, calorías, pasos
- [x] Registro de peso y medidas por persona + gráficas de tendencia y comparación (pestaña 📈 Salud) — 2026-12-09
- [ ] Backend en VPS para recetas con IA (la llave de API no va en el celular)
- [ ] Recetas a partir de lista de ingredientes (texto)
- [ ] Recetas a partir de foto del refri
- [ ] Preferencias: no me gusta / alergias / comida mexicana / meal prep para 2

## Fase 4 — Extras (ideas)

- [ ] Retos semanales de pareja
- [ ] Estilos de entrenamiento sorpresa (superseries, drop sets, EMOM, pirámides)
- [ ] Estadísticas de volumen por músculo
- [ ] Versión nativa (Expo) si la PWA se queda corta
