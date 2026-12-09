import { describe, expect, it } from 'vitest';
import { POR_ID } from './data/ejercicios';
import { restaurarRutina } from './estado';

describe('rutina guardada de una versión anterior', () => {
  const vieja = {
    tipoDia: 'empuje',
    fecha: '2026-12-09',
    duracionMin: 72,
    cardio: { maquina: 'bici', formato: 'Zona 2', detalle: '', minutos: 15 },
    ejercicios: [
      // Así quedó guardada en el celular: con un patrón que ya no existe.
      { ejercicio: { ...POR_ID.get('press-maquina-reclinable')!, patron: 'press-maquina' }, series: 4, reps: '6–10', descanso: 120 },
      { ejercicio: { id: 'ejercicio-que-ya-no-existe', patron: 'nada' }, series: 3, reps: '10', descanso: 60 },
    ],
    abdomen: [],
  };

  it('toma la animación actual del catálogo y quita ejercicios borrados', () => {
    const r = restaurarRutina(JSON.parse(JSON.stringify(vieja)))!;
    expect(r.ejercicios).toHaveLength(1);
    expect(r.ejercicios[0].ejercicio.patron).toBe('press-horizontal');
    expect(r.ejercicios[0].series).toBe(4); // conserva el progreso de la sesión
  });

  it('datos corruptos no tumban la app', () => {
    expect(restaurarRutina(null)).toBeNull();
    expect(restaurarRutina({ basura: true })).toBeNull();
  });
});
