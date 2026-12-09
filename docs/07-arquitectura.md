# 07 — Arquitectura

## Stack propuesto

| Capa | Tecnología | Motivo |
|---|---|---|
| App | **PWA**: Vite + React + TypeScript | Funciona en Android/iPhone, instalable, offline |
| Estilos | Tailwind CSS | Rápido para UI móvil |
| Datos locales | localStorage (MVP) → IndexedDB en Fase 2 | Historial y configuración sin internet |
| Offline | Service worker (vite-plugin-pwa) | El gym tiene mala señal |
| Pruebas | Vitest | Pruebas del generador |
| Sincronización | **Google Drive del usuario** (`appDataFolder`, OAuth por redirección, sin servidor) | Respaldo y cambio de celular; ver `docs/09` |
| Backend IA (Fase 3) | API pequeña en el VPS (FastAPI o Node) | Proteger la llave de la API de IA |
| Despliegue | **GitHub Pages** (gratis, HTTPS) | La PWA requiere HTTPS |

## Estructura de carpetas (propuesta)

```
gym-app/
├── README.md · PLAN.md · docs/
└── app/                         # la PWA
    ├── public/                  # íconos
    └── src/
        ├── data/
        │   ├── tipos.ts         # modelo de datos
        │   ├── ejercicios.ts    # catálogo + equipo del gym
        │   └── plantillas.ts    # cupos por tipo de día + distribuciones
        ├── generador/
        │   ├── generar.ts       # algoritmo principal, 🎲 y 🔒
        │   ├── duracion.ts      # modelo de tiempo
        │   ├── cardio.ts        # cardio y equivalencias
        │   ├── rotacion.ts      # secuencia, abdomen, recomendación
        │   └── generar.test.ts
        ├── componentes/         # Animacion (SVG), poses, MapaMuscular
        ├── salud.ts             # peso y medidas por persona
        ├── sync/                # respaldo en Google Drive (mezcla + OAuth)
        ├── estado.ts            # guardado local
        └── App.tsx              # pantallas Hoy / Rutina / Ajustes
```

## Modelo de datos (borrador)

```ts
type Tipo = 'compuesto' | 'accesorio' | 'aislamiento';

interface Ejercicio {
  id: string;
  nombre: string;
  subgrupo: string;          // 'biceps', 'espalda-vertical', ...
  angulo?: string;           // 'estirado', 'sobre-la-cabeza', ...
  tipo: Tipo;
  equipo: string[];          // ids de equipo (cualquiera sirve)
  musculos: string[];
  tips: string[];
  imagenes: string[];
}

interface Cupo { subgrupo: string; min: number; max: number; prioridad: number; }

interface Plantilla { id: string; nombre: string; cupos: Cupo[]; }

interface Distribucion {
  id: string;
  nombre: string;
  secuencia: string[];       // ids de plantilla
  diasAbdomen: string[];
}

interface Sesion {
  id: string;
  fecha: string;
  plantilla: string;
  ejercicios: { ejercicioId: string; series: number; reps: string; descanso: number }[];
  abdomen: boolean;
  cardio: { maquina: string; formato: string; minutos: number };
  registros?: { usuario: string; ejercicioId: string; serie: number; peso: number; reps: number }[];
}

interface Config {
  distribucionActiva: string;
  posicionSecuencia: number;
  duracionMin: number;       // minutos
  duracionMax: number;       // minutos
  equipoDisponible: string[];
  cardioPocoDisponible: string[];
  vetados: string[];
  favoritos: string[];
}
```
