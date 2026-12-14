// Exporta las poses 3D de cada ejercicio (las mismas que usa el visor) para animar el modelo en Blender.
// Uso: node scripts/exportar-poses3d.mjs [id1,id2,...]  → ../modelo3d/poses/<id>.json
import { createServer } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';

globalThis.location = new URL('http://localhost/');
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const { interpolarEj, poses3D } = await server.ssrLoadModule('/src/componentes/Animacion.tsx');
  const { ANIMACIONES } = await server.ssrLoadModule('/src/componentes/poses.ts');
  const { EJERCICIOS } = await server.ssrLoadModule('/src/data/ejercicios.ts');
  const ids = process.argv[2]?.split(',');
  const dir = new URL('../../modelo3d/poses/', import.meta.url);
  mkdirSync(dir, { recursive: true });
  for (const ej of EJERCICIOS.filter((e) => !ids || ids.includes(e.id))) {
    const anim = ANIMACIONES[ej.patron] ?? ANIMACIONES.encogimiento;
    const [a, b] = poses3D(ej, anim);
    const cuadros = Array.from({ length: 21 }, (_, i) => interpolarEj(ej, a, b, i / 20));
    const { a: _a, b: _b, tresD: _t, ...info } = anim;
    writeFileSync(new URL(`${ej.id}.json`, dir), JSON.stringify({ id: ej.id, nombre: ej.nombre, patron: ej.patron, equipo: ej.equipo, anim: info, cuadros }));
    console.log('ok', ej.id);
  }
} finally {
  await server.close();
}
