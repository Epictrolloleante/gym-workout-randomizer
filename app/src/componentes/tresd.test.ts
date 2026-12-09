import { describe, expect, it } from 'vitest';
import { ANIMACIONES } from './poses';
import { animacion3D, proyectar } from './tresd';

describe('monito 3D', () => {
  it('de lado (90°) se ve igual que el dibujo original de lado', () => {
    const anim = ANIMACIONES.sentadilla;
    const [a] = animacion3D(anim.a, anim.b, false);
    for (const k of ['cab', 'hom', 'cad', 'rod', 'tob'] as const) {
      const [x, y] = proyectar(a[k], 90);
      expect(x).toBeCloseTo(anim.a[k]![0], 5);
      expect(y).toBeCloseTo(anim.a[k]![1], 5);
    }
  });

  it('de frente (0°) se ve igual que el dibujo original de frente', () => {
    const anim = ANIMACIONES['elev-lateral'];
    const [, b] = animacion3D(anim.a, anim.b, true);
    const [x, y] = proyectar(b.man, 0);
    expect(x).toBeCloseTo(anim.b.man[0], 5);
    expect(y).toBeCloseTo(anim.b.man[1], 5);
  });

  it('sentado de frente: los muslos ganan profundidad hacia adelante', () => {
    const anim = ANIMACIONES['jalon-frente'];
    const [a] = animacion3D(anim.a, anim.b, true);
    expect(a.rod[2] - a.cad[2]).toBeGreaterThan(25);
  });

  it('elevación lateral vista de lado: el brazo se abre hacia afuera, no hacia adelante', () => {
    const anim = ANIMACIONES['elev-lateral'];
    const [, b] = animacion3D(anim.a, anim.b, true);
    expect(Math.abs(b.man[0])).toBeGreaterThan(50);
  });

  it('todas las animaciones se convierten sin números inválidos', () => {
    for (const [nombre, anim] of Object.entries(ANIMACIONES)) {
      const [a, b] = anim.tresD ? [anim.tresD.a, anim.tresD.b] : animacion3D(anim.a, anim.b, !!anim.frente);
      for (const p of [a, b]) for (const q of Object.values(p)) for (const n of q) expect(Number.isFinite(n), nombre).toBe(true);
    }
  });
});
