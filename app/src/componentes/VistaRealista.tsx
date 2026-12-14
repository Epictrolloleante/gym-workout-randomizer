import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { Modelo3D, Genero } from './modelos3d';

/**
 * Modelo humano realista animado (three.js). Se carga aparte (lazy) para no pesar en el resto de la app.
 * Ejes del modelo: Y arriba, mira hacia +Z. `grados` igual que el visor 2D: 0 = de frente, 90 = de lado.
 */

const cache = new Map<string, Promise<GLTF>>();
const cargar = (archivo: string) => {
  if (!cache.has(archivo)) cache.set(archivo, new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}modelos/${archivo}.glb`));
  return cache.get(archivo)!;
};

/** Dedos cerrados alrededor de la barra (el movimiento grabado trae la mano abierta). */
const AGARRE: [RegExp, number][] = [
  [/^(index|middle|ring|pinky)_01_[lr]$/, 1.1],
  [/^(index|middle|ring|pinky)_0[23]_[lr]$/, 1.25],
  [/^thumb_0[23]_[lr]$/, 0.5],
];

export default function VistaRealista({ id, modelo, genero, grados, className }: {
  id: string; modelo: Modelo3D; genero: Genero; grados: number; className?: string;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const gradosRef = useRef(grados);
  useEffect(() => {
    gradosRef.current = grados;
  }, [grados]);
  const [estado, setEstado] = useState<'cargando' | 'listo' | 'error'>('cargando');

  useEffect(() => {
    const div = caja.current!;
    let cancelado = false;
    let raf = 0;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    div.appendChild(renderer.domElement);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const escena = new THREE.Scene();
    const camara = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
    escena.add(new THREE.HemisphereLight(0xffffff, 0x303038, 1.4));
    const sol = new THREE.DirectionalLight(0xffffff, 2.6);
    sol.position.set(2.5, 4, 2);
    sol.castShadow = true;
    sol.shadow.mapSize.set(1024, 1024);
    Object.assign(sol.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 });
    escena.add(sol);
    const relleno = new THREE.DirectionalLight(0xffeedd, 0.8);
    relleno.position.set(-3, 1.5, -2);
    escena.add(relleno);
    const piso = new THREE.Mesh(new THREE.CircleGeometry(1.6, 48), new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 1 }));
    piso.rotation.x = -Math.PI / 2;
    piso.receiveShadow = true;
    escena.add(piso);

    const ajustar = () => {
      const w = div.clientWidth;
      const h = div.clientHeight || w;
      renderer.setSize(w, h, false);
      camara.aspect = w / h;
      camara.updateProjectionMatrix();
    };
    ajustar();
    const ro = new ResizeObserver(ajustar);
    ro.observe(div);

    Promise.all([cargar(`cuerpo_${genero}`), cargar(id)])
      .then(([cuerpoGltf, animGltf]) => {
        if (cancelado) return;
        // Copia propia del cuerpo (el gltf en caché se comparte entre visores).
        const cuerpo = cuerpoGltf.scene.clone(true);
        const huesos = new Map<string, THREE.Bone>();
        cuerpo.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) {
            o.castShadow = true;
            o.frustumCulled = false;
          }
          if ((o as THREE.Bone).isBone) huesos.set(o.name, o as THREE.Bone);
        });
        rehacerSkin(cuerpoGltf.scene, cuerpo);
        escena.add(cuerpo);

        const mixer = new THREE.AnimationMixer(cuerpo);
        const clip = animGltf.animations[0];
        const accion = mixer.clipAction(clip);
        accion.setLoop(THREE.LoopPingPong, Infinity);
        accion.timeScale = clip.duration / 1.5; // ~1.5 s por fase (bajar / subir)
        accion.play();

        const conPista = new Set(clip.tracks.map((t) => t.name.split('.')[0]));
        const dedos = [...huesos.values()].flatMap((b) => {
          const r = AGARRE.find(([re]) => re.test(b.name));
          if (!r || !modelo.implemento) return [];
          const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), r[1]);
          // Sin pista en la animación: se fija una sola vez (multiplicar cada cuadro lo haría girar sin fin).
          if (!conPista.has(b.name)) {
            b.quaternion.multiply(q);
            return [];
          }
          return [{ b, q }];
        });
        const agarre = (lado: 'l' | 'r', v: THREE.Vector3) => {
          const m = huesos.get(`hand_${lado}`)!.getWorldPosition(new THREE.Vector3());
          const n = huesos.get(`middle_01_${lado}`)!.getWorldPosition(new THREE.Vector3());
          return v.copy(m).lerp(n, 0.75);
        };

        // Implemento: barra con discos entre las dos manos.
        const barra = new THREE.Group();
        if (modelo.implemento === 'barra') {
          const metal = new THREE.MeshStandardMaterial({ color: 0xb8bcc4, metalness: 0.8, roughness: 0.35 });
          const disco = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.7 });
          const tubo = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.9, 12), metal);
          barra.add(tubo);
          for (const s of [-1, 1]) {
            const d = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 32), disco);
            d.position.y = s * 0.78;
            barra.add(d);
          }
          barra.traverse((o) => (o.castShadow = true));
          escena.add(barra);
        }

        // Encuadre: recorrer la animación y medir dónde quedan los huesos.
        const caja3 = new THREE.Box3();
        const p = new THREE.Vector3();
        for (let i = 0; i <= 10; i++) {
          mixer.setTime((clip.duration * i) / 10 / accion.timeScale);
          cuerpo.updateMatrixWorld(true);
          huesos.forEach((b) => caja3.expandByPoint(b.getWorldPosition(p)));
        }
        if (modelo.banco) {
          // Banco: debajo de la espalda, con la altura que tiene la espalda al inicio.
          mixer.setTime(0);
          cuerpo.updateMatrixWorld(true);
          const pelvis = huesos.get('pelvis')!.getWorldPosition(new THREE.Vector3());
          const cabeza = huesos.get('head')!.getWorldPosition(new THREE.Vector3());
          const alto = Math.min(pelvis.y, huesos.get('spine_03')!.getWorldPosition(p).y) - 0.1;
          // Del glúteo (un poco más allá de la pelvis) hasta la cabeza.
          const sentido = Math.sign(cabeza.z - pelvis.z) || 1;
          const [z0, z1] = [pelvis.z - sentido * 0.22, cabeza.z + sentido * 0.08].sort((x, y) => x - y);
          const banco = new THREE.Group();
          const cojin = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, z1 - z0), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.6 }));
          cojin.position.set(0, alto - 0.04, (z0 + z1) / 2);
          const pata = new THREE.MeshStandardMaterial({ color: 0x3f3f46, metalness: 0.5, roughness: 0.5 });
          for (const z of [z0 + 0.12, z1 - 0.12]) {
            const pt = new THREE.Mesh(new THREE.BoxGeometry(0.06, alto - 0.08, 0.06), pata);
            pt.position.set(0, (alto - 0.08) / 2, z);
            banco.add(pt);
          }
          banco.add(cojin);
          banco.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
          escena.add(banco);
        }
        const centro = caja3.getCenter(new THREE.Vector3());
        const tam = caja3.getSize(new THREE.Vector3());
        // Margen extra: los huesos marcan el centro de cada parte, no la superficie (cabeza, pies, discos).
        const radio = tam.length() * 0.5 + 0.35;
        const distancia = radio / Math.sin(THREE.MathUtils.degToRad(camara.fov / 2));

        let antes = performance.now();
        const a = new THREE.Vector3();
        const b = new THREE.Vector3();
        const cuadro = () => {
          raf = requestAnimationFrame(cuadro);
          const ahora = performance.now();
          mixer.update(Math.min((ahora - antes) / 1000, 0.1));
          antes = ahora;
          for (const { b: hueso, q } of dedos) hueso.quaternion.multiply(q);
          cuerpo.updateMatrixWorld(true);
          if (modelo.implemento === 'barra') {
            agarre('l', a);
            agarre('r', b);
            barra.position.copy(a).add(b).multiplyScalar(0.5);
            barra.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
          }
          const ang = THREE.MathUtils.degToRad(-gradosRef.current);
          camara.position.set(centro.x + Math.sin(ang) * distancia, centro.y + distancia * 0.22, centro.z + Math.cos(ang) * distancia);
          camara.lookAt(centro);
          renderer.render(escena, camara);
        };
        setEstado('listo');
        cuadro();
      })
      .catch(() => !cancelado && setEstado('error'));

    return () => {
      cancelado = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.dispose();
      escena.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.geometry.dispose();
        }
      });
      div.removeChild(renderer.domElement);
    };
  }, [id, genero, modelo]);

  return (
    <div className={`relative aspect-square ${className ?? ''}`}>
      <div ref={caja} className="absolute inset-0" />
      {estado !== 'listo' && (
        <div className="absolute inset-0 flex items-center justify-center text-sm text-zinc-500">
          {estado === 'cargando' ? 'Cargando modelo…' : 'No se pudo cargar el modelo (¿sin internet la primera vez?)'}
        </div>
      )}
    </div>
  );
}

/**
 * `Object3D.clone` no reconecta el esqueleto de una malla con piel: se rehace con los huesos de la copia
 * (equivalente a SkeletonUtils.clone, sin importar el módulo completo).
 */
function rehacerSkin(original: THREE.Object3D, copia: THREE.Object3D) {
  const orig: THREE.Object3D[] = [];
  const nuevo: THREE.Object3D[] = [];
  original.traverse((o) => orig.push(o));
  copia.traverse((o) => nuevo.push(o));
  const mapa = new Map(orig.map((o, i) => [o, nuevo[i]]));
  nuevo.forEach((o, i) => {
    const s = o as THREE.SkinnedMesh;
    if (!s.isSkinnedMesh) return;
    const so = orig[i] as THREE.SkinnedMesh;
    const huesos = so.skeleton.bones.map((h) => mapa.get(h) as THREE.Bone);
    s.bind(new THREE.Skeleton(huesos, so.skeleton.boneInverses), so.bindMatrix);
  });
}
