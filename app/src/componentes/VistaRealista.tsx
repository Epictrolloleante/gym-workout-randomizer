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

        // Punto de agarre: dentro del puño (entre muñeca y nudillos, un poco hacia la palma).
        // Normal de la palma = (dedos × nudillos), con signo − en la mano derecha (medido en Blender).
        const pos = (n: string) => huesos.get(n)!.getWorldPosition(new THREE.Vector3());
        const agarre = (lado: 'l' | 'r', v: THREE.Vector3) => {
          const mano = pos(`hand_${lado}`);
          const dedos = pos(`middle_01_${lado}`).sub(mano);
          const nudillos = pos(`index_01_${lado}`).sub(pos(`pinky_01_${lado}`));
          const palma = new THREE.Vector3().crossVectors(dedos, nudillos).normalize().multiplyScalar(lado === 'r' ? -1 : 1);
          return v.copy(mano).addScaledVector(dedos, 0.6).addScaledVector(palma, 0.025);
        };
        // Eje en que cierran los dedos (= dirección del mango), expresado en dedos/nudillos/palma: medido en
        // Blender (X local de la mano), porque la línea de nudillos del esqueleto va ~43° chueca.
        const ejeMango = (lado: 'l' | 'r', v: THREE.Vector3) => {
          const mano = pos(`hand_${lado}`);
          const e1 = pos(`middle_01_${lado}`).sub(mano).normalize();
          const n = pos(`index_01_${lado}`).sub(pos(`pinky_01_${lado}`));
          const e2 = n.addScaledVector(e1, -n.dot(e1)).normalize();
          const e3 = new THREE.Vector3().crossVectors(e1, e2);
          const s = lado === 'r' ? 1 : -1;
          return v.copy(e1).multiplyScalar(-0.032 * s).addScaledVector(e2, 0.756 * s).addScaledVector(e3, 0.654).normalize();
        };

        // Implemento: barra con discos entre las dos manos, o una mancuerna en cada mano (eje Y = mango).
        const metal = new THREE.MeshStandardMaterial({ color: 0xb8bcc4, metalness: 0.8, roughness: 0.35 });
        const negro = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.7 });
        const barra = new THREE.Group();
        const mancuernas: THREE.Group[] = [];
        if (modelo.implemento === 'barra') {
          barra.add(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.9, 12), metal));
          const r = modelo.discosChicos ? 0.12 : 0.2;
          for (const s of [-1, 1]) {
            const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.05, 32), negro);
            d.position.y = s * 0.78;
            barra.add(d);
          }
          barra.traverse((o) => (o.castShadow = true));
          escena.add(barra);
        } else if (modelo.implemento === 'mancuernas') {
          for (let i = 0; i < 2; i++) {
            const m = new THREE.Group();
            m.add(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.2, 12), metal));
            for (const s of [-1, 1]) {
              const cabeza = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 8), negro);
              cabeza.position.y = s * 0.1;
              m.add(cabeza);
            }
            m.traverse((o) => (o.castShadow = true));
            escena.add(m);
            mancuernas.push(m);
          }
        }

        // Encuadre: recorrer la animación y medir dónde quedan los huesos.
        const caja3 = new THREE.Box3();
        const p = new THREE.Vector3();
        for (let i = 0; i <= 10; i++) {
          mixer.setTime((clip.duration * i) / 10 / accion.timeScale);
          cuerpo.updateMatrixWorld(true);
          huesos.forEach((b) => caja3.expandByPoint(b.getWorldPosition(p)));
        }
        if (modelo.banco) escena.add(hacerBanco(huesos, mixer, cuerpo));
        const centro = caja3.getCenter(new THREE.Vector3());
        const tam = caja3.getSize(new THREE.Vector3());
        // Margen extra: los huesos marcan el centro de cada parte, no la superficie (cabeza, pies, discos).
        const radio = tam.length() * 0.5 + 0.35;
        const distancia = radio / Math.sin(THREE.MathUtils.degToRad(camara.fov / 2));

        const a = new THREE.Vector3();
        const b = new THREE.Vector3();
        const dibujar = (grados: number) => {
          cuerpo.updateMatrixWorld(true);
          if (modelo.implemento === 'barra') {
            agarre('l', a);
            agarre('r', b);
            barra.position.copy(a).add(b).multiplyScalar(0.5);
            barra.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
          } else if (modelo.implemento === 'mancuernas') {
            (['r', 'l'] as const).forEach((lado, i) => {
              agarre(lado, mancuernas[i].position);
              mancuernas[i].quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ejeMango(lado, a));
            });
          }
          const ang = THREE.MathUtils.degToRad(-grados);
          camara.position.set(centro.x + Math.sin(ang) * distancia, centro.y + distancia * 0.22, centro.z + Math.cos(ang) * distancia);
          camara.lookAt(centro);
          renderer.render(escena, camara);
        };
        let antes = performance.now();
        const cuadro = () => {
          raf = requestAnimationFrame(cuadro);
          const ahora = performance.now();
          mixer.update(Math.min((ahora - antes) / 1000, 0.1));
          antes = ahora;
          dibujar(gradosRef.current);
        };
        if (import.meta.env.DEV) {
          // Para revisar en desarrollo sin depender de los cuadros por segundo: fase 0..1 (bajar) y ángulo → imagen.
          (window as unknown as Record<string, unknown>).__vistaRealista = (fase: number, grados: number) => {
            mixer.setTime((clip.duration * fase) / accion.timeScale);
            dibujar(grados);
            return renderer.domElement.toDataURL('image/jpeg', 0.85);
          };
        }
        setEstado('listo');
        cuadro();
      })
      .catch(() => !cancelado && setEstado('error'));

    return () => {
      cancelado = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.dispose();
      // Liberar también el contexto WebGL: el navegador permite pocos y, al abrir varios ejercicios, dejaba la vista en negro.
      renderer.forceContextLoss();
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
 * Banco con la inclinación de la espalda al inicio de la animación: un respaldo pegado a la espalda (de la
 * cadera a la cabeza) y, si el torso va inclinado, un asiento horizontal bajo los glúteos. Patas al piso.
 */
function hacerBanco(huesos: Map<string, THREE.Bone>, mixer: THREE.AnimationMixer, cuerpo: THREE.Object3D) {
  mixer.setTime(0);
  cuerpo.updateMatrixWorld(true);
  const pos = (n: string) => huesos.get(n)!.getWorldPosition(new THREE.Vector3());
  const pelvis = pos('pelvis');
  const cuello = pos('neck_01');
  const cabeza = pos('head');
  const u = cuello.clone().sub(pelvis).normalize();                                  // a lo largo de la espalda
  const lat = pos('thigh_l').sub(pos('thigh_r'));
  const fr = new THREE.Vector3().crossVectors(lat, u).normalize();                   // hacia el pecho
  const ESPALDA = 0.11;                                                               // del eje al respaldo
  const tapiz = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.6 });
  const fierro = new THREE.MeshStandardMaterial({ color: 0x3f3f46, metalness: 0.5, roughness: 0.5 });
  const banco = new THREE.Group();
  const caja = (ancho: number, alto: number, largo: number, mat: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(ancho, alto, largo), mat);
    banco.add(m);
    return m;
  };
  const pata = (x: number, z: number, arriba: number) => {
    if (arriba <= 0.02) return;
    caja(0.06, arriba, 0.06, fierro).position.set(x, arriba / 2, z);
  };
  // Respaldo: caja orientada con la espalda (Y local = grosor, Z local = largo).
  const inicio = pelvis.clone().addScaledVector(u, -0.22);
  const fin = cabeza.clone().addScaledVector(u, 0.08);
  const largo = fin.distanceTo(inicio);
  const respaldo = caja(0.3, 0.08, largo, tapiz);
  respaldo.position.copy(inicio).add(fin).multiplyScalar(0.5).addScaledVector(fr, -(ESPALDA + 0.04));
  respaldo.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(fr, u), fr, u));
  // Puntos bajos del respaldo para las patas.
  const bajo = (p: THREE.Vector3) => p.clone().addScaledVector(fr, -(ESPALDA + 0.08));
  const [b0, b1] = [bajo(inicio.clone().addScaledVector(u, 0.12)), bajo(fin.clone().addScaledVector(u, -0.12))];
  if (Math.abs(u.y) < 0.35) {
    pata(b0.x, b0.z, b0.y);
    pata(b1.x, b1.z, b1.y);
  } else {
    // Inclinado o vertical: asiento bajo los glúteos, hacia las rodillas; poste al respaldo.
    const alto = pelvis.y - ESPALDA;
    const haciaRodillas = new THREE.Vector3(fr.x, 0, fr.z).normalize();
    const c = pelvis.clone().addScaledVector(haciaRodillas, 0.1);
    const asiento = caja(0.32, 0.08, 0.42, tapiz);
    asiento.position.set(c.x, alto - 0.04, c.z);
    asiento.rotation.y = Math.atan2(haciaRodillas.x, haciaRodillas.z);
    pata(c.x, c.z, alto - 0.08);
    const baja = b0.y < b1.y ? b0 : b1;
    pata(baja.x, baja.z, baja.y);
  }
  banco.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return banco;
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
