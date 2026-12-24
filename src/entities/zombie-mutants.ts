import * as THREE from 'three';
import type { ZombieVisualRig } from './zombie-types';
import { buildHumanoidRig } from './HumanoidRig';
import {
  getSharedContactShadowGeo,
  getSharedContactShadowTexture,
  isMobileDevice
} from '../core/textures';

function makeContactShadow(sx: number, sz: number, zOff = 0.08): { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial } {
  const mat = new THREE.MeshBasicMaterial({
    map: getSharedContactShadowTexture(),
    transparent: true,
    opacity: 0.70,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  const mesh = new THREE.Mesh(getSharedContactShadowGeo(), mat);
  mesh.scale.set(sx, 1, sz);
  mesh.position.set(0, 0.018, zOff);
  mesh.renderOrder = 2;
  mesh.userData.isContactShadow = true;
  return { mesh, mat };
}

let crawlerClayTex: THREE.CanvasTexture | null = null;

/** Diffuse 256x256: tanah liat retak + serat goni lapuk */
function getCrawlerClayTexture(): THREE.CanvasTexture {
  if (crawlerClayTex) return crawlerClayTex;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d')!;
  let s = 9127;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#3a352c'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 500; i++) {
    g.fillStyle = rnd() > 0.5 ? 'rgba(20,17,12,0.3)' : 'rgba(110,98,76,0.18)';
    g.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 14, 2 + rnd() * 10);
  }
  g.fillStyle = 'rgba(140,118,80,0.22)';
  for (let y = 150; y < 256; y += 5) g.fillRect(0, y, 256, 2);
  for (let x = 0; x < 256; x += 5) g.fillRect(x, 150, 2, 106);
  g.strokeStyle = 'rgba(8,6,4,0.85)';
  for (let i = 0; i < 22; i++) {
    let x = rnd() * 256, y = rnd() * 256;
    g.lineWidth = 0.8 + rnd() * 1.8;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (rnd() - 0.5) * 40; y += (rnd() - 0.5) * 40; g.lineTo(x, y); }
    g.stroke();
  }
  crawlerClayTex = new THREE.CanvasTexture(c);
  crawlerClayTex.encoding = THREE.sRGBEncoding;
  return crawlerClayTex;
}

/** Noise berbasis posisi, sehingga vertex kembar tidak retak */
function lumpify<T extends THREE.BufferGeometry>(geo: T, amount: number, seed: number): T {
  const p = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 4.3 + seed) * Math.sin(v.y * 5.1 + seed * 2) + Math.sin(v.z * 6.7 + v.x * 3.1 + seed);
    v.multiplyScalar(1 + n * amount * 0.5);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

const UP = new THREE.Vector3(0, 1, 0);

/**
 * Permukaan organik mulus sepanjang jalur dengan radius berubah-ubah [rx, ry].
 * Dipakai untuk badan, otot tungkai, urat, jari, dan cakar.
 */
function loft(pts: number[][], radii: number[][], sides: number, rings: number, noise = 0, seed = 0): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const side = new THREE.Vector3(), nor = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const c = curve.getPoint(t), tan = curve.getTangent(t);
    side.set(0, Math.abs(tan.y) > 0.9 ? 0 : 1, Math.abs(tan.y) > 0.9 ? 1 : 0).cross(tan).normalize();
    nor.crossVectors(tan, side).normalize();
    const f = t * (radii.length - 1), a = Math.min(Math.floor(f), radii.length - 2), m = f - a;
    const rx = radii[a][0] + (radii[a + 1][0] - radii[a][0]) * m;
    const ry = radii[a][1] + (radii[a + 1][1] - radii[a][1]) * m;
    for (let j = 0; j <= sides; j++) {
      const ang = ((j % sides) / sides) * Math.PI * 2;
      const n = 1 + noise * (Math.sin(ang * 3 + i * 1.7 + seed) * Math.sin(i * 0.9 + seed) + 0.5 * Math.sin(ang * 7 - i * 2.3));
      v.copy(c).addScaledVector(side, Math.cos(ang) * rx * n).addScaledVector(nor, Math.sin(ang) * ry * n);
      pos.push(v.x, v.y, v.z);
      uv.push((j / sides) * 2, t * 2);
    }
  }
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * (sides + 1) + j, b = a + sides + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Geometri dengan sumbu Y dari 0..1 direntangkan dari titik a ke b */
function stretchBetween(obj: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3): void {
  const d = b.clone().sub(a);
  const len = d.length();
  obj.position.copy(a);
  obj.quaternion.setFromUnitVectors(UP, d.normalize());
  obj.scale.set(1, len, 1);
}

// ---------- KIT BERSAMA ----------
type TexKind = 'bark' | 'rust' | 'soil' | 'stone';
const texCache: Partial<Record<TexKind, THREE.CanvasTexture>> = {};

/** Tekstur 256x256, dibuat sekali lalu dipakai bersama */
function tex(kind: TexKind): THREE.CanvasTexture {
  const hit = texCache[kind];
  if (hit) return hit;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d')!;
  let s = 3111 + kind.length * 97;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const [base, tones] = {
    bark: ['#3b3028', ['#0b0807', '#6e5b48', '#1c1511', '#8a7760']],
    rust: ['#4c3022', ['#1a100c', '#9a4d22', '#6b6660', '#2b1a12']],
    soil: ['#453a2c', ['#14100b', '#77664a', '#46522a', '#241c13']],
    stone: ['#6c7066', ['#2a2d27', '#a3a797', '#4a5a32', '#575b52']]
  }[kind] as [string, string[]];
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = tones[Math.floor(rnd() * tones.length)];
    g.globalAlpha = 0.25 + rnd() * 0.5;
    const w = 1 + rnd() * (kind === 'bark' ? 4 : 9);
    g.fillRect(rnd() * 256, rnd() * 256, w, kind === 'bark' ? 8 + rnd() * 40 : w * (0.5 + rnd()));
  }
  g.globalAlpha = 0.9; g.strokeStyle = '#070504';
  for (let i = 0; i < 40; i++) {
    let x = rnd() * 256, y = rnd() * 256;
    g.lineWidth = 0.6 + rnd() * 2.4;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 5; k++) {
      x += (rnd() - 0.5) * (kind === 'bark' ? 9 : 34); y += kind === 'bark' ? rnd() * 26 : (rnd() - 0.5) * 34; g.lineTo(x, y);
    }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  texCache[kind] = t;
  return t;
}

const textured = (kind: TexKind, roughness: number, metalness = 0, bump = 0.05, tint = 0xffffff) =>
  solid(tint, roughness, metalness, { map: tex(kind), bumpMap: tex(kind), bumpScale: bump });

/** Gabungkan mesh diam yang satu induk & satu material agar draw call turun drastis */
function mergeStatic(root: THREE.Object3D): void {
  const parents: THREE.Object3D[] = [];
  root.traverse((o: THREE.Object3D) => { parents.push(o); });
  for (const parent of parents) {
    const buckets = new Map<THREE.Material, THREE.Mesh[]>();
    for (const child of parent.children) {
      const m = child as THREE.Mesh;
      if ((m as THREE.InstancedMesh).isInstancedMesh) { m.raycast = () => {}; m.castShadow = false; continue; }
      if (!m.isMesh || !m.visible || m.children.length || m.userData.keepBright || m.userData.isContactShadow) continue;
      const mat = m.material as THREE.Material;
      buckets.set(mat, [...(buckets.get(mat) || []), m]);
    }
    buckets.forEach((meshes, mat) => {
      if (meshes.length < 2) return;
      const geos = meshes.map((m) => {
        m.updateMatrix();
        const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        return g.applyMatrix4(m.matrix);
      });
      const out = new THREE.BufferGeometry();
      for (const name of ['position', 'normal', 'uv', 'color']) {
        if (!geos.every((g) => g.attributes[name])) continue;
        const size = geos[0].attributes[name].itemSize;
        const data = new Float32Array(geos.reduce((n, g) => n + g.attributes[name].count * size, 0));
        let at = 0;
        for (const g of geos) { data.set((g.attributes[name] as THREE.BufferAttribute).array as Float32Array, at); at += g.attributes[name].count * size; }
        out.setAttribute(name, new THREE.BufferAttribute(data, size));
      }
      meshes.forEach((m) => { m.removeFromParent(); m.geometry.dispose(); });
      geos.forEach((g) => g.dispose());
      const merged = new THREE.Mesh(out, mat);
      merged.castShadow = true;
      merged.receiveShadow = !isMobileDevice;
      parent.add(merged);
    });
  }
}

/** Badan atas berporos di panggul: reaksi kena pukul dari luar menggerakkan badan + lengan sekaligus */
function upperBody(root: THREE.Object3D, hipY: number) {
  const pivot = new THREE.Group(); pivot.position.y = hipY; root.add(pivot);
  const offset = new THREE.Group(); offset.position.y = -hipY; pivot.add(offset);
  const torso = new THREE.Group(); offset.add(torso);
  return { pivot, torso };
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const solid = (hex: number, roughness: number, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex).convertSRGBToLinear(), roughness, metalness,
    bumpMap: getCrawlerClayTexture(), bumpScale: 0.03, side: THREE.DoubleSide, ...extra
  });

function put(parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

const lump = (parent: THREE.Object3D, m: THREE.Material, p: number[], s: number[], seed: number, detail = 1) => {
  const mesh = put(parent, lumpify(new THREE.IcosahedronGeometry(1, detail), 0.2, seed), m, p[0], p[1], p[2]);
  mesh.scale.set(s[0], s[1], s[2]);
  return mesh;
};

/** Akar/urat meruncing: titik jalur + radius pangkal, tengah, ujung */
const root3 = (parent: THREE.Object3D, m: THREE.Material, pts: number[][], r0: number, r1: number, r2: number, sides = 5, rings = 9) =>
  put(parent, loft(pts, [[r0, r0], [r1, r1], [r2, r2]], sides, rings, 0.12, r0 * 300), m);

/** Rantai: mata rantai torus berselang-seling di sepanjang jalur */
function chain(parent: THREE.Object3D, m: THREE.Material, pts: number[][]): void {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2])));
  const n = Math.max(2, Math.round(curve.getLength() / 0.055));
  const links = new THREE.InstancedMesh(new THREE.TorusGeometry(0.032, 0.009, 4, 8).scale(1.35, 1, 1), m, n);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    o.position.copy(curve.getPointAt(t));
    o.quaternion.setFromUnitVectors(V(1, 0, 0), curve.getTangentAt(t).normalize());
    o.rotateX(i % 2 ? Math.PI / 2 : 0);
    o.updateMatrix();
    links.setMatrixAt(i, o.matrix);
  }
  parent.add(links);
}

/** Paku pagar kolonial (batang + mata tombak), instanced. items = [pangkal, arah, panjang] */
function spikes(parent: THREE.Object3D, m: THREE.Material, items: [THREE.Vector3, THREE.Vector3, number][]): void {
  const shafts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.013, 0.016, 1, 5).translate(0, 0.5, 0), m, items.length);
  const tips = new THREE.InstancedMesh(new THREE.ConeGeometry(0.035, 0.11, 4).translate(0, 0.055, 0), m, items.length);
  const o = new THREE.Object3D();
  items.forEach(([base, dir, len], i) => {
    const d = dir.clone().normalize();
    stretchBetween(o, base, base.clone().addScaledVector(d, len));
    o.updateMatrix(); shafts.setMatrixAt(i, o.matrix);
    o.position.addScaledVector(d, len); o.scale.set(1, 1, 1);
    o.updateMatrix(); tips.setMatrixAt(i, o.matrix);
  });
  parent.add(shafts, tips);
}

/** Tungkai dua ruas dengan IK: lilitan akar pada inti tanah/kayu */
function ikLimb(parent: THREE.Object3D, hip: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3,
                radii: number[], core: THREE.Material, strand: THREE.Material) {
  const group = new THREE.Group(); group.position.copy(hip); parent.add(group);
  const knee = new THREE.Group(); group.add(knee);
  const end = new THREE.Group(); knee.add(end);
  const segment = (owner: THREE.Object3D, a: number, b: number) => {
    const g = new THREE.Group(); owner.add(g);
    root3(g, core, [[0, 0, 0], [0, 0.5, 0], [0, 1, 0]], a, (a + b) * 0.6, b, 8, 9);
    for (const turn of [0, 2.1, 4.2]) {
      const pts = [0, 1, 2, 3].map((i) => {
        const r = (a + (b - a) * (i / 3)) * 0.95, ang = turn + i * 1.1;
        return [Math.cos(ang) * r, i / 3, Math.sin(ang) * r];
      });
      root3(g, strand, pts, a * 0.28, a * 0.22, b * 0.2, 4, 7);
    }
    return g;
  };
  const upper = segment(group, radii[0], radii[1]);
  const lower = segment(knee, radii[1], radii[2]);
  lump(knee, core, [0, 0, 0], [radii[1] * 1.25, radii[1] * 1.25, radii[1] * 1.25], 4);

  const zero = V(0, 0, 0), shoulder = V(0, 0, 0);
  /** target dan posisi bahu (dengan ayunan) dalam ruang root */
  const solve = (target: THREE.Vector3, bob = 0) => {
    group.position.set(hip.x, hip.y + bob, hip.z);
    shoulder.copy(group.position);
    const t = target.clone().sub(shoulder);
    const d = Math.min(t.length(), l1 + l2 - 0.01);
    const dir = t.normalize();
    const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const bend = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
    knee.position.copy(dir).multiplyScalar(along).addScaledVector(bend, Math.sqrt(Math.max(l1 * l1 - along * along, 0)));
    end.position.copy(dir).multiplyScalar(d).sub(knee.position);
    stretchBetween(upper, zero, knee.position);
    stretchBetween(lower, zero, end.position);
  };
  return { group, knee, end, solve };
}

/** Rig humanoid tersembunyi, hanya untuk memenuhi kontrak ZombieVisualRig */
function hiddenRig(scale: number) {
  const rig = buildHumanoidRig({ height: 1.56 });
  for (const child of rig.root.children) {
    child.visible = false;
    child.traverse((o: THREE.Object3D) => { o.raycast = () => {}; });
  }
  rig.root.clear();
  if (scale !== 1.0) rig.root.scale.setScalar(scale);
  return rig;
}

/** Bayangan bawaan: bagian bawah & sisi menghadap tanah digelapkan, plus cast/receive shadow */
function shadeMonster(root: THREE.Object3D, height: number, dim: number): void {
  root.updateMatrixWorld(true);
  const rootScale = root.scale.y;
  const cache = new Map<THREE.Material, THREE.Material>();
  const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  root.traverseVisible((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || mesh.userData.isContactShadow || mesh.userData.keepBright) return;
    mesh.castShadow = true;
    mesh.receiveShadow = !isMobileDevice;
    if ((mesh as THREE.InstancedMesh).isInstancedMesh) return;
    const pos = mesh.geometry.attributes.position, nor = mesh.geometry.attributes.normal;
    const colors = new Float32Array(pos.count * 3);
    nm.getNormalMatrix(mesh.matrixWorld);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos as THREE.BufferAttribute, i).applyMatrix4(mesh.matrixWorld);
      n.fromBufferAttribute(nor as THREE.BufferAttribute, i).applyMatrix3(nm).normalize();
      const h = THREE.MathUtils.clamp(v.y / rootScale / height, 0, 1);
      colors.fill(dim * (0.45 + 0.55 * h) * (0.72 + 0.28 * n.y), i * 3, i * 3 + 3);
    }
    mesh.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const base = mesh.material as THREE.MeshStandardMaterial;
    let shaded = cache.get(base);
    if (!shaded) {
      shaded = base.clone();
      (shaded as THREE.MeshStandardMaterial).vertexColors = true;
      cache.set(base, shaded);
    }
    mesh.material = shaded;
  });
}

/** Membungkukkan badan ke depan dengan poros di panggul */
function lean(torso: THREE.Object3D, y: number, z: number, angle: number, bob: number): void {
  torso.rotation.x = angle;
  torso.position.set(0, y - y * Math.cos(angle) + z * Math.sin(angle) + bob, z - y * Math.sin(angle) - z * Math.cos(angle));
}

/** Siklus jalan: 35% mengayun (terangkat), 65% menapak */
function gait(phase: number, stride: number, height: number) {
  const p = ((phase % 1) + 1) % 1, swing = p < 0.35;
  return {
    dz: stride * (swing ? p / 0.35 - 0.5 : 0.5 - (p - 0.35) / 0.65),
    lift: swing ? Math.sin((p / 0.35) * Math.PI) * height : 0
  };
}

/**
 * 1. Swamp Crawler (anomali tanpa wajah, tinggi ~0.95m, panjang ~2.30m):
 * massa tanah liat berlilit kawat duri, rangka kayu hangus, tar mengilap,
 * paku karat, dan 4 tungkai berkait. Gerakannya tersentak dan tidak simetris.
 */
export function buildCrawlerZombieVisual(scale = 1.0): ZombieVisualRig {
  // Rig humanoid hanya dipertahankan agar kontrak ZombieVisualRig tetap terpenuhi.
  // Disembunyikan dan tidak ikut raycast.
  const rig = buildHumanoidRig({ height: 1.56 });
  const root = rig.root;
  for (const child of root.children) {
    child.visible = false;
    child.traverse((o) => { o.raycast = () => {}; });
  }
  if (scale !== 1.0) root.scale.setScalar(scale);

  let seed = 4421;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const mat = (hex: number, roughness: number, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color: new THREE.Color(hex).convertSRGBToLinear(), roughness, metalness, flatShading: true, ...extra });
  const clayMat = mat(0xffffff, 0.95, 0, { map: getCrawlerClayTexture() });
  const tarMat = mat(0x111312, 0.25, 0.15);
  const rustMat = mat(0x4a2818, 0.75, 0.45);
  const skin = (hex: number, roughness: number) =>
    mat(hex, roughness, 0, { flatShading: false, bumpMap: getCrawlerClayTexture(), bumpScale: 0.025, side: THREE.DoubleSide });
  const fleshMat = skin(0x4a3f30, 0.85);
  const sinewMat = skin(0x6b5a40, 0.8);
  const burlapMat = skin(0x6a5a38, 0.95);

  const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  // ---------- TUBUH ----------
  const torso = new THREE.Group();
  torso.position.set(0, 0.56, 0);
  root.add(torso);

  // Profil badan dari panggul ke leher: [z, y, lebar, tinggi]
  const P = [
    [-0.66, -0.04, 0.03, 0.03], [-0.52, 0.0, 0.17, 0.13], [-0.36, 0.02, 0.14, 0.11],
    [-0.2, 0.02, 0.11, 0.1], [-0.02, 0.05, 0.21, 0.16], [0.16, 0.09, 0.29, 0.21],
    [0.32, 0.07, 0.28, 0.18], [0.47, 0.01, 0.15, 0.12], [0.6, -0.04, 0.08, 0.07]
  ];
  const at = (z: number) => {
    let i = 0;
    while (i < P.length - 2 && z > P[i + 1][0]) i++;
    const m = (z - P[i][0]) / (P[i + 1][0] - P[i][0]);
    const l = (n: number) => P[i][n] + (P[i + 1][n] - P[i][n]) * m;
    return { y: l(1), rx: l(2), ry: l(3) };
  };
  const onBody = (z: number, ang: number, pad = 1) => {
    const b = at(z);
    return V(Math.cos(ang) * b.rx * pad, b.y + Math.sin(ang) * b.ry * pad, z);
  };
  add(torso, loft(P.map((p) => [0, p[1], p[0]]), P.map((p) => [p[2], p[3]]), 14, 32, 0.09, 2), fleshMat);

  // Kantung goni compang-camping menutup punuk
  const cloth = new THREE.PlaneGeometry(1, 1, 12, 9);
  const cp = cloth.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cp.count; i++) {
    const u = cp.getX(i) * 2, w = cp.getY(i) + 0.5;
    const ragged = Math.abs(u) > 0.99 ? Math.sin(w * 31) * 0.28 : 0;
    const z = -0.06 + w * 0.48 + (w < 0.01 ? Math.sin(u * 13) * 0.05 : 0);
    const q = onBody(z, Math.PI / 2 - u * (1.25 + ragged), 1.1 + Math.sin(u * 9 + w * 14) * 0.035);
    cp.setXYZ(i, q.x, q.y, q.z);
  }
  cloth.computeVertexNormals();
  add(torso, cloth, burlapMat);

  // Rusuk melengkung menempel di sisi badan
  for (const sd of [1, -1]) {
    for (let i = 0; i < 6; i++) {
      const z = 0.3 - i * 0.095;
      const pts = [0.55, 0.05, -0.5, -1.05].map((a, n) => {
        const q = onBody(z - n * 0.028, sd > 0 ? a : Math.PI - a, 1.07);
        return [q.x, q.y, q.z];
      });
      add(torso, loft(pts, [[0.02, 0.02], [0.022, 0.022], [0.008, 0.008]], 5, 8), sinewMat);
    }
  }

  // Ruas tulang belakang
  for (let i = 0; i < 9; i++) {
    const z = -0.52 + i * 0.075;
    const knob = add(torso, new THREE.IcosahedronGeometry(0.032, 0), sinewMat);
    knob.position.copy(onBody(z, Math.PI / 2, 1.04));
  }

  // Bercak tar menempel mengikuti permukaan, plus tetesan
  for (let i = 0; i < 11; i++) {
    const z = -0.5 + rnd() * 0.9, a = -0.2 + rnd() * 3.5;
    const blobMesh = add(torso, lumpify(new THREE.IcosahedronGeometry(1, 1), 0.3, i), tarMat);
    blobMesh.position.copy(onBody(z, a, 1.0));
    blobMesh.scale.set(0.035 + rnd() * 0.04, 0.014 + rnd() * 0.012, 0.05 + rnd() * 0.07);
    blobMesh.rotation.z = a - Math.PI / 2;
  }
  for (let i = 0; i < 9; i++) {
    const top = onBody(-0.45 + rnd() * 0.85, (i % 2 ? -0.7 : Math.PI + 0.7));
    const len = 0.06 + rnd() * 0.14;
    add(torso, loft([[top.x, top.y, top.z], [top.x, top.y - len * 0.6, top.z], [top.x, top.y - len, top.z]],
      [[0.016, 0.016], [0.004, 0.004], [0.011, 0.011]], 5, 7), tarMat);
  }

  // Paku besi berkarat (InstancedMesh: batang + kepala)
  const NAILS = 20;
  const shafts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.008, 0.006, 1, 4).translate(0, 0.5, 0), rustMat, NAILS);
  const heads = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 6), rustMat, NAILS);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < NAILS; i++) {
    const z = -0.5 + rnd() * 0.85, a = Math.PI / 2 + (rnd() - 0.5) * 1.7;
    const base = onBody(z, a, 0.95);
    const dir = V(Math.cos(a) + (rnd() - 0.5) * 0.5, Math.sin(a), (rnd() - 0.5) * 0.9).normalize();
    const len = 0.07 + rnd() * 0.1;
    stretchBetween(dummy, base, base.clone().addScaledVector(dir, len));
    dummy.updateMatrix(); shafts.setMatrixAt(i, dummy.matrix);
    dummy.position.addScaledVector(dir, len); dummy.scale.set(1, 1, 1);
    dummy.updateMatrix(); heads.setMatrixAt(i, dummy.matrix);
  }
  torso.add(shafts, heads);

  // Lapisan luka milik rig dipindah ke badan crawler (diputar mengikuti posisi merangkak)
  torso.add(rig.woundLayer);
  rig.woundLayer.position.set(0, 0.02, 0);
  rig.woundLayer.rotation.x = Math.PI / 2;

  // ---------- KAWAT BERDURI (TorusGeometry + duri instanced) ----------
  const barbGeo = new THREE.ConeGeometry(0.007, 0.055, 3, 1, true);
  const wrap = (parent: THREE.Object3D, radii: THREE.Vector3, rings: number, barbsPerRing: number) => {
    const barbs = new THREE.InstancedMesh(barbGeo, rustMat, rings * barbsPerRing);
    for (let r = 0; r < rings; r++) {
      const q = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(rnd() * Math.PI, rnd() * Math.PI, rnd() * Math.PI));
      const ring = new THREE.TorusGeometry(1.06, 0.03, 3, 18).applyQuaternion(q).scale(radii.x, radii.y, radii.z);
      add(parent, ring, rustMat);
      for (let b = 0; b < barbsPerRing; b++) {
        const a = ((b + rnd() * 0.5) / barbsPerRing) * Math.PI * 2;
        dummy.position.set(Math.cos(a), Math.sin(a), 0).multiplyScalar(1.08).applyQuaternion(q).multiply(radii);
        dummy.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        barbs.setMatrixAt(r * barbsPerRing + b, dummy.matrix);
      }
    }
    parent.add(barbs);
  };
  const hump = new THREE.Group();
  hump.position.set(0, 0.08, 0.18);
  torso.add(hump);
  wrap(hump, V(0.3, 0.22, 0.2), 2, 10);

  // ---------- MASSA DEPAN (tanpa wajah) ----------
  const head = new THREE.Group();
  head.position.set(0, -0.04, 0.7);
  torso.add(head);
  const radii = V(0.21, 0.27, 0.23);
  const skull = lumpify(new THREE.SphereGeometry(1, 12, 10), 0.09, 11).scale(radii.x, radii.y, radii.z);
  add(head, skull, clayMat);
  wrap(head, radii, 5, 11);
  add(head, lumpify(new THREE.IcosahedronGeometry(0.06, 1), 0.3, 2), tarMat, 0.09, -0.2, 0.05);
  add(head, new THREE.ConeGeometry(0.018, 0.14, 4), tarMat, 0.08, -0.3, 0.06).rotation.x = Math.PI;
  
  // ---------- TUNGKAI ----------
  // Otot + dua urat melilit, dibuat pada sumbu Y 0..1 lalu direntangkan oleh IK
  const segment = (parent: THREE.Object3D, profile: number[]) => {
    const g = new THREE.Group();
    parent.add(g);
    add(g, loft([[0, 0, 0], [0, 0.33, 0], [0, 0.66, 0], [0, 1, 0]], profile.map((r) => [r, r * 0.8]), 9, 12, 0.1, profile[1] * 90), fleshMat);
    for (const turn of [0, Math.PI]) {
      const pts = [0, 1, 2, 3, 4].map((n) => {
        const a = turn + n * 0.8;
        const r = profile[Math.round((n / 4) * (profile.length - 1))] * 0.92;
        return [Math.cos(a) * r, n / 4, Math.sin(a) * r];
      });
      add(g, loft(pts, [[0.014, 0.014], [0.011, 0.011]], 5, 8), sinewMat);
    }
    return g;
  };

  /** Jari panjang beruas dengan cakar besi; arah depan = +Z, pergelangan di (0,0,0) */
  const makeHand = (parent: THREE.Object3D, h: number, fingers: number, size: number) => {
    const palm = [[0, 0, -0.01], [0, -h * 0.3, 0.05 * size], [0, -h * 0.45, 0.1 * size]];
    add(parent, loft(palm, [[0.03, 0.026], [0.055 * size, 0.026], [0.05 * size, 0.018]], 8, 6, 0.08), fleshMat);
    for (let f = 0; f < fingers; f++) {
      const u = f / (fingers - 1) - 0.5;
      const x = u * 0.09 * size, spread = u * 0.2 * size, z = 0.1 * size;
      const knuckle = [x + spread * 0.55, -h * 0.25, z + 0.08 * size];
      const tipBase = [x + spread, -h + 0.035, z + 0.14 * size];
      add(parent, loft([[x, -h * 0.45, z], knuckle, tipBase], [[0.019, 0.019], [0.022, 0.022], [0.012, 0.012]], 6, 9), sinewMat);
      add(parent, loft([tipBase, [x + spread * 1.12, -h + 0.028, z + 0.19 * size], [x + spread * 1.18, -h - 0.005, z + 0.21 * size]],
        [[0.013, 0.013], [0.009, 0.009], [0.001, 0.001]], 5, 6), rustMat);
    }
  };

  interface LimbSpec {
    hip: THREE.Vector3; rest: THREE.Vector3; pole: THREE.Vector3; l1: number; l2: number;
    yaw: number; offset: number; stride: number; front: boolean;
  }
  const makeLimb = ({ hip, rest, pole, l1, l2, yaw, offset, stride, front }: LimbSpec) => {
    const group = new THREE.Group();
    group.position.copy(hip);
    root.add(group);
    const knee = new THREE.Group();
    group.add(knee);
    add(group, lumpify(new THREE.IcosahedronGeometry(1, 1), 0.14, offset * 20), fleshMat).scale.set(0.095, 0.1, 0.12);
    const upper = segment(group, front ? [0.075, 0.085, 0.05, 0.04] : [0.085, 0.095, 0.055, 0.04]);
    const lower = segment(knee, front ? [0.045, 0.062, 0.042, 0.028] : [0.042, 0.055, 0.034, 0.028]);
    add(knee, lumpify(new THREE.IcosahedronGeometry(0.052, 1), 0.2, 4), sinewMat);
    add(knee, loft([[0, 0, 0], [0, 0.06, -0.04], [0, 0.07, -0.11]], [[0.022, 0.022], [0.001, 0.001]], 5, 6), rustMat);
    const foot = new THREE.Group();
    knee.add(foot);
    add(foot, lumpify(new THREE.IcosahedronGeometry(0.038, 1), 0.2, 7), sinewMat);
    // Kaki belakang punya ruas telapak tambahan (lipatan seperti binatang)
    const ankle = front ? 0.09 : 0.2;
    const toes = new THREE.Group();
    foot.add(toes);
    if (front) makeHand(toes, ankle - 0.01, 4, 1.15);
    else {
      add(toes, loft([[0, 0, 0], [0, -0.07, 0.04], [0, -0.14, 0.09]], [[0.032, 0.032], [0.024, 0.024], [0.032, 0.026]], 7, 8, 0.08), fleshMat);
      const claws = new THREE.Group();
      claws.position.set(0, -0.14, 0.09);
      toes.add(claws);
      makeHand(claws, 0.05, 3, 0.8);
    }
    toes.rotation.y = yaw;

    const target = V(0, 0, 0), dir = V(0, 0, 0), bend = V(0, 0, 0), k = V(0, 0, 0), zero = V(0, 0, 0);
    // IK dua tulang: kaki tetap menapak, siku/lutut menekuk ke arah `pole`
    const solve = (dz: number, lift: number) => {
      target.set(rest.x, ankle + lift, rest.z + dz).sub(hip);
      const d = Math.min(target.length(), l1 + l2 - 0.01);
      dir.copy(target).normalize();
      target.copy(dir).multiplyScalar(d);
      const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
      bend.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
      k.copy(dir).multiplyScalar(along).addScaledVector(bend, Math.sqrt(Math.max(l1 * l1 - along * along, 0)));
      knee.position.copy(k);
      stretchBetween(upper, zero, k);
      foot.position.copy(target).sub(k);
      stretchBetween(lower, zero, foot.position);
      toes.rotation.x = -lift * 2.5; // jari menjuntai saat diangkat
    };
    return { group, knee, solve, offset, stride };
  };

  // Urutan: depan-kiri, depan-kanan, belakang-kiri, belakang-kanan (+X = kiri)
  const limbs = [
    makeLimb({ hip: V(0.25, 0.64, 0.3), rest: V(0.46, 0, 0.95), pole: V(0.8, 0.7, -0.6), l1: 0.46, l2: 0.5, yaw: 0.15, offset: 0, stride: 0.4, front: true }),
    makeLimb({ hip: V(-0.25, 0.61, 0.27), rest: V(-0.5, 0, 0.82), pole: V(-1, 0.55, -0.4), l1: 0.46, l2: 0.5, yaw: -0.3, offset: 0.57, stride: 0.3, front: true }),
    makeLimb({ hip: V(0.16, 0.56, -0.48), rest: V(0.42, 0, -0.95), pole: V(0.5, 0.5, 0.9), l1: 0.42, l2: 0.46, yaw: 0.25, offset: 0.71, stride: 0.28, front: false }),
    makeLimb({ hip: V(-0.16, 0.57, -0.48), rest: V(-0.45, 0, -0.85), pole: V(-0.7, 0.7, 0.8), l1: 0.42, l2: 0.46, yaw: -0.35, offset: 0.23, stride: 0.34, front: false })
  ];

  // ---------- ANIMASI ----------
  const phaseShift = Math.random() * 20; // tiap crawler tidak sinkron
  const hash = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

  const onCustomUpdate = (dt: number, time: number, isWalking: boolean): void => {
    const t = time + phaseShift;
    // Waktu dipatah-patahkan (12 fps + jitter) agar geraknya tersentak
    const tick = Math.floor(t * 12);
    const st = (tick + hash(tick) * 0.7) / 12;

    for (const limb of limbs) {
      let dz = 0, lift = 0;
      if (isWalking) {
        const p = (st * 1.7 + limb.offset) % 1;
        const swing = p < 0.28;
        dz = limb.stride * (swing ? p / 0.28 - 0.5 : 0.5 - (p - 0.28) / 0.72);
        lift = swing ? Math.sin((p / 0.28) * Math.PI) * 0.17 : 0;
      } else if (hash(Math.floor(t * 1.3 + limb.offset * 9)) > 0.82) {
        lift = hash(tick + limb.offset) * 0.05; // kedutan sesekali
      }
      limb.solve(dz, lift);
    }

    const move = isWalking ? 1 : 0.3;
    torso.position.y = 0.56 + Math.sin(st * 10.7) * 0.025 * move;
    torso.rotation.set(Math.sin(st * 5.3) * 0.04 * move, Math.sin(st * 3.9) * 0.07 * move, 0.06 + Math.sin(st * 7.1) * 0.06 * move);

    // "Mendengar": massa depan menyentak ke arah acak, lalu diam bergetar
    const listen = Math.floor(t * (isWalking ? 1.4 : 0.6));
    const k = dt > 0 ? 1 - Math.exp(-dt * 22) : 1;
    const shiver = (hash(tick + 7) - 0.5) * 0.1;
    head.rotation.x += (0.15 + (hash(listen + 2) - 0.5) * 0.35 - head.rotation.x) * k;
    head.rotation.y += ((hash(listen) - 0.5) * 1.1 + shiver - head.rotation.y) * k;
    head.rotation.z += (0.22 + (hash(listen + 5) - 0.5) * 0.9 + shiver - head.rotation.z) * k;
  };

  const { mesh: groundShadow, mat: groundShadowMat } = makeContactShadow(1.6, 2.5, 0);
  root.add(groundShadow);
  onCustomUpdate(0, 0, false);
  shadeMonster(root, 0.9, 0.55);
  mergeStatic(root);
  groundShadowMat.opacity = 0.92;

  return {
    variant: 'crawler',
    group: root,
    torsoPivot: torso,
    headPivot: head,
    legL: limbs[2].group,
    legR: limbs[3].group,
    kneeL: limbs[2].knee,
    kneeR: limbs[3].knee,
    armL: limbs[0].group,
    armR: limbs[1].group,
    chainTail: null,
    groundShadow,
    groundShadowMat,
    woundLayer: rig.woundLayer,
    humanoidRig: rig,
    animPreset: 'crawl',
    onCustomUpdate,
    torsoHalfW: 0.28,
    torsoHalfD: 0.2,
    headThresholdY: 0.68 * scale,
    totalHeight: 0.95 * scale
  };
}

/**
 * 2. The Watcher (Amalgam Akar & Besi Pengawas, ~2.60m): tubuh akar hangus membungkuk,
 * rongga rusuk berisi lentera kuningan, mahkota paku, dua lengan sabit yang menyeret tanah.
 */
export function buildWatcherZombieVisual(scale = 1.0): ZombieVisualRig {
  const rig = hiddenRig(scale);
  const root = rig.root;
  let seed = 9931;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bark = textured('bark', 0.94, 0, 0.07), dark = textured('bark', 0.94, 0, 0.07, 0x8c8580);
  const iron = textured('rust', 0.7, 0.45, 0.03), blade = textured('rust', 0.38, 0.7, 0.02, 0xd8d0c8);
  const bone = textured('bark', 0.6, 0, 0.03, 0xfff0d0);
  bone.color.multiplyScalar(2.2);
  const brass = solid(0x8a6a32, 0.45, 0.7);

  const { pivot, torso } = upperBody(root, 1.1);
  // Tulang punggung akar dari panggul ke punuk, lalu bahu lebar
  root3(torso, dark, [[0, 1.05, -0.22], [0, 1.45, -0.36], [0, 1.92, -0.27], [0, 2.16, 0]], 0.17, 0.14, 0.17, 10, 14);
  root3(torso, bark, [[-0.55, 1.95, 0.08], [-0.25, 2.14, -0.08], [0.25, 2.14, -0.08], [0.55, 1.95, 0.08]], 0.11, 0.19, 0.11, 9, 14);
  lump(torso, dark, [0, 1.1, -0.2], [0.24, 0.17, 0.18], 3);
  lump(torso, dark, [0, 2.1, -0.12], [0.34, 0.2, 0.25], 6);
  // Rongga rusuk terbuka
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const y = 1.34 + i * 0.12, w = 0.25 + Math.sin((i / 5) * Math.PI) * 0.13;
      root3(torso, i % 2 ? bark : dark,
        [[s * 0.06, y + 0.08, -0.32], [s * w, y + 0.04, -0.12], [s * w, y - 0.02, 0.18], [s * 0.07, y - 0.07, 0.34]],
        0.045, 0.033, 0.01);
    }
  }
  // Serabut akar acak dari punuk ke panggul
  for (let i = 0; i < 14; i++) {
    const x = (rnd() - 0.5) * 0.7, z = -0.25 - rnd() * 0.14;
    root3(torso, i % 2 ? bark : dark,
      [[x, 2.15, z + 0.08], [x * 1.3, 1.75, z - 0.08], [x * 0.5, 1.4, z], [x * 0.35, 1.02, z + 0.06]], 0.035, 0.022, 0.01, 4, 8);
  }
  // Mahkota ranting hangus + paku besi (tanpa kepala)
  for (let i = 0; i < 11; i++) {
    const x = (i / 10 - 0.5) * 0.62, h = 2.4 + rnd() * 0.16;
    root3(torso, dark, [[x * 0.6, 2.12, 0.05], [x, 2.3, 0.1 + rnd() * 0.12], [x * 1.45, h, rnd() * 0.3 - 0.08]], 0.045, 0.025, 0.004, 5, 8);
  }
  const nails: [THREE.Vector3, THREE.Vector3, number][] = [];
  for (let i = 0; i < 18; i++) {
    const x = (rnd() - 0.5) * 0.95, z = -0.3 + rnd() * 0.26;
    nails.push([V(x, 2.18 - Math.abs(x) * 0.3, z), V(x * 1.1, 1, z + 0.05), 0.15 + rnd() * 0.18]);
  }
  spikes(torso, iron, nails);

  // Roda gigi di sisi punggung
  for (const [x, y, r] of [[0.42, 1.82, 0.16], [-0.38, 1.55, 0.11]]) {
    const gear = new THREE.Group(); gear.position.set(x, y, -0.12); gear.rotation.y = Math.PI / 2; torso.add(gear);
    put(gear, new THREE.TorusGeometry(r, 0.028, 5, 16), iron);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      put(gear, new THREE.BoxGeometry(0.045, 0.06, 0.05), iron, Math.cos(a) * (r + 0.045), Math.sin(a) * (r + 0.045)).rotation.z = a - Math.PI / 2;
    }
    for (let i = 0; i < 3; i++) put(gear, new THREE.BoxGeometry(r * 2, 0.025, 0.025), iron).rotation.z = (i / 3) * Math.PI;
  }
  chain(torso, iron, [[-0.55, 2.02, 0.14], [-0.2, 1.82, 0.38], [0.22, 1.42, 0.34], [0.34, 1.25, -0.05]]);
  chain(torso, iron, [[0.55, 2.04, 0.12], [0.3, 2.3, -0.12], [-0.2, 2.28, -0.2], [-0.56, 2, 0]]);

  // Lentera kuningan pecah
  const lantern = new THREE.Group(); lantern.position.set(0, 1.62, 0.08); torso.add(lantern);
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x2a2216, emissive: new THREE.Color(0xe5c17b).convertSRGBToLinear(), emissiveIntensity: 1.1,
    transparent: true, opacity: 0.85, roughness: 0.2
  });
  put(lantern, new THREE.CylinderGeometry(0.075, 0.09, 0.2, 10, 1), glassMat).userData.keepBright = true;
  put(lantern, new THREE.CylinderGeometry(0.11, 0.12, 0.06, 10), brass, 0, -0.13);
  put(lantern, new THREE.ConeGeometry(0.115, 0.09, 10), brass, 0, 0.145);
  put(lantern, new THREE.TorusGeometry(0.06, 0.008, 4, 12), brass, 0, 0.23);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    put(lantern, new THREE.CylinderGeometry(0.007, 0.007, 0.22, 4), brass, Math.cos(a) * 0.097, 0, Math.sin(a) * 0.097);
  }
  chain(torso, iron, [[0, 2.02, 0.06], [0, 1.86, 0.08]]);
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xc98a3a, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false });
  const glow = put(lantern, new THREE.SphereGeometry(0.22, 10, 8), glowMat);
  glow.userData.keepBright = true;
  glow.raycast = () => {};

  // Duri rusuk mencuat di sekeliling rongga, seperti perangkap yang menganga
  for (const sd of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const y = 1.3 + i * 0.13;
      root3(torso, bone, [[sd * 0.3, y, 0.14], [sd * 0.24, y + 0.01, 0.45], [sd * 0.05, y - 0.07, 0.54 + rnd() * 0.08]], 0.032, 0.02, 0.001, 5, 8);
    }
    // Tanduk akar bercabang menjulur ke depan
    const horn = [[sd * 0.3, 2.14, 0], [sd * 0.62, 2.44, 0.12], [sd * 0.56, 2.64, 0.42], [sd * 0.34, 2.56, 0.66]];
    root3(torso, dark, horn, 0.08, 0.045, 0.002, 6, 14);
    root3(torso, dark, [horn[1], [sd * 0.86, 2.55, 0.1], [sd * 0.92, 2.74, 0.22]], 0.035, 0.022, 0.001, 5, 8);
    root3(torso, dark, [horn[2], [sd * 0.6, 2.82, 0.44], [sd * 0.5, 2.92, 0.56]], 0.028, 0.017, 0.001, 5, 8);
  }
  // Serabut tar & akar menjuntai
  for (let i = 0; i < 22; i++) {
    const x = (rnd() - 0.5) * 0.9, y = 1.25 + rnd() * 0.85, z = -0.3 + rnd() * 0.55, len = 0.2 + rnd() * 0.45;
    root3(torso, dark, [[x, y, z], [x + (rnd() - 0.5) * 0.1, y - len * 0.6, z + 0.04], [x, y - len, z]], 0.012, 0.007, 0.001, 3, 6);
  }

  torso.add(rig.woundLayer);
  rig.woundLayer.position.set(0, 1.65, 0);

  // Lengan asimetris + bilah sabit
  const makeScythe = (end: THREE.Object3D, len: number, blades: number) => {
    lump(end, dark, [0, 0, 0], [0.085, 0.1, 0.085], 9);
    put(end, new THREE.TorusGeometry(0.075, 0.022, 5, 12), iron, 0, 0.05).rotation.x = Math.PI / 2;
    for (let i = 0; i < blades; i++) {
      const x = (i - (blades - 1) / 2) * 0.12;
      const path = [[x * 0.3, 0, 0], [x, -len * 0.42, 0.36], [x * 1.4, -len * 0.88, 0.4], [x * 1.7, -len, 0.02]];
      put(end, loft(path, [[0.022, 0.06], [0.018, 0.11], [0.012, 0.075], [0.001, 0.001]], 6, 16), blade);
      const curve = new THREE.CatmullRomCurve3(path.map((p) => V(p[0], p[1], p[2])));
      for (let k = 2; k < 8; k++) { // gerigi di sisi dalam
        const p = curve.getPoint(k / 9);
        put(end, new THREE.ConeGeometry(0.02, 0.1, 4), blade, p.x, p.y - 0.01, p.z - 0.08).rotation.x = -2.1;
      }
    }
  };
  const thorns = (owner: THREE.Object3D, from: THREE.Vector3, n: number) => {
    for (let i = 0; i < n; i++) {
      const p = from.clone().multiplyScalar(0.15 + (i / n) * 0.75);
      const d = V(rnd() - 0.5, rnd() - 0.3, -rnd()).normalize();
      put(owner, new THREE.ConeGeometry(0.022, 0.18, 4), bone, p.x + d.x * 0.12, p.y + d.y * 0.12, p.z + d.z * 0.12)
        .quaternion.setFromUnitVectors(UP, d);
    }
  };
  const armL = ikLimb(torso, V(0.57, 1.96, 0.08), 0.76, 0.8, V(1, 0.1, -0.7), [0.11, 0.085, 0.055], bark, dark);
  const armR = ikLimb(torso, V(-0.57, 1.93, 0.08), 0.8, 0.86, V(-1, 0.1, -0.6), [0.125, 0.09, 0.06], bark, dark);
  makeScythe(armL.end, 0.62, 2);
  makeScythe(armR.end, 0.72, 3);
  for (const arm of [armL, armR]) {
    lump(arm.group, dark, [0, 0, 0], [0.17, 0.17, 0.17], 12); // sendi bahu
    thorns(arm.group, V(0, -0.6, 0), 4);
  }
  chain(armL.group, iron, [[0.1, 0.02, 0.06], [0.24, -0.25, -0.02], [0.12, -0.5, 0.06]]);

  const legL = ikLimb(root, V(0.19, 1.12, -0.2), 0.62, 0.62, V(0.25, 0, 1), [0.13, 0.095, 0.07], dark, bark);
  const legR = ikLimb(root, V(-0.19, 1.12, -0.2), 0.62, 0.62, V(-0.25, 0, 1), [0.13, 0.095, 0.07], dark, bark);
  for (const leg of [legL, legR]) {
    for (const t of [-1, 0, 1, 2.9]) {
      root3(leg.end, bark, [[0, 0.02, 0], [Math.sin(t) * 0.14, -0.04, Math.cos(t) * 0.14], [Math.sin(t) * 0.26, -0.09, Math.cos(t) * 0.27]], 0.055, 0.035, 0.004);
    }
  }

  const phaseShift = Math.random() * 10;
  const inv = new THREE.Matrix4();
  const onCustomUpdate = (_dt: number, time: number, isWalking: boolean): void => {
    const t = time + phaseShift, w = isWalking ? 1 : 0;
    const phase = t * 0.65;
    const bob = Math.sin(phase * Math.PI * 4) * 0.045 * w + Math.sin(t * 1.3) * 0.012;
    lean(torso, 1.1, -0.22, 0.34, bob);
    for (const j of [armL.group, armR.group, armL.knee, armR.knee]) j.rotation.set(0, 0, 0);
    torso.updateMatrix();
    inv.copy(torso.matrix).invert();
    torso.rotation.z = Math.sin(phase * Math.PI * 2) * 0.035 * w;
    [legL, legR].forEach((leg, i) => {
      const g = gait(phase + i * 0.5, 0.5 * w, 0.18 * w);
      leg.solve(V(i ? -0.3 : 0.3, 0.09 + g.lift, -0.1 + g.dz), bob * 0.5);
    });
    // Sabit diseret: pergelangan tetap rendah, ujung bilah menyentuh tanah
    [armL, armR].forEach((arm, i) => {
      const drag = Math.sin(phase * Math.PI * 2 + i * Math.PI) * w;
      arm.solve(V(i ? -0.74 : 0.74, (i ? 0.73 : 0.63) + Math.max(0, drag) * 0.05, 0.82 + drag * 0.22 - i * 0.08).applyMatrix4(inv), drag * 0.03);
      arm.end.rotation.x = -0.34 - drag * 0.1;
    });
    // Kedip redup, makin gelisah saat mengejar
    const flicker = 0.85 + Math.sin(t * (isWalking ? 13 : 3)) * 0.12 + (Math.sin(t * 31) > 0.93 && isWalking ? -0.4 : 0);
    glowMat.opacity = 0.16 * flicker;
    glassMat.emissiveIntensity = 1.1 * flicker;
  };

  onCustomUpdate(0, -phaseShift, false);
  shadeMonster(root, 2.2, 1.15);
  mergeStatic(root);
  const { mesh: groundShadow, mat: groundShadowMat } = makeContactShadow(1.7, 2.0, 0.1);
  groundShadowMat.opacity = 0.9;
  root.add(groundShadow);

  return {
    variant: 'watcher', group: root, torsoPivot: pivot, headPivot: lantern,
    legL: legL.group, legR: legR.group, kneeL: legL.knee, kneeR: legR.knee, armL: armL.group, armR: armR.group,
    chainTail: null, groundShadow, groundShadowMat, woundLayer: rig.woundLayer, humanoidRig: rig,
    animPreset: 'stalk', onCustomUpdate, torsoHalfW: 0.4, torsoHalfD: 0.34,
    headThresholdY: 2.02 * scale, totalHeight: 2.6 * scale
  };
}

/**
 * 3. Grave Brute (Jagal Tanah, ~2.15m): massa tanah & akar, batu cungkup,
 * batu nisan sebagai pengganti kepala, paku pagar makam, dan sekop yang diseret.
 */
export function buildBruteZombieVisual(scale = 1.0): ZombieVisualRig {
  const rig = hiddenRig(scale);
  const root = rig.root;
  let seed = 5573;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const soil = textured('soil', 0.95, 0, 0.09), moss = textured('soil', 0.98, 0, 0.06, 0x9fc080);
  const stone = textured('stone', 0.9, 0, 0.07);
  const vine = textured('bark', 0.95, 0, 0.05), iron = textured('rust', 0.7, 0.45, 0.03);
  const steel = textured('rust', 0.4, 0.7, 0.02, 0xd0c8c0), wood = textured('bark', 0.85, 0, 0.03, 0xffd0a0);
  const { pivot, torso } = upperBody(root, 0.92);
  lump(torso, soil, [0, 0.92, -0.04], [0.36, 0.25, 0.27], 2);
  lump(torso, soil, [0, 1.17, 0], [0.34, 0.3, 0.27], 5);
  lump(torso, soil, [0, 1.48, 0.02], [0.58, 0.4, 0.36], 7, 2);
  lump(torso, soil, [0, 1.7, -0.14], [0.52, 0.32, 0.34], 9, 2);
  for (const s of [-1, 1]) lump(torso, soil, [s * 0.53, 1.64, 0], [0.27, 0.26, 0.26], s * 4 + 11, 2);
  for (let i = 0; i < 12; i++) {
    const x = (rnd() - 0.5) * 1.3;
    lump(torso, moss, [x, 1.78 - Math.abs(x) * 0.2, -0.2 + rnd() * 0.3], [0.09, 0.04, 0.09], i);
  }
  // Serabut akar membelit badan
  for (let i = 0; i < 16; i++) {
    const x = (rnd() - 0.5) * 1.1, z = i % 4 ? 1 : -1;
    put(torso, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      V(x, 1.82, z * 0.22), V(x * 0.9 + (rnd() - 0.5) * 0.3, 1.5, z * 0.39),
      V(x * 0.5 + (rnd() - 0.5) * 0.2, 1.18, z * 0.29), V(x * 0.45, 0.85, z * 0.24)
    ]), 10, 0.012 + rnd() * 0.016, 4, false), vine);
  }
  // Lempeng batu cungkup: bahu, dada, dan tutup pecah di punggung
  const slabs = [
    [0.58, 1.9, 0, 0.36, 0.1, 0.34, -0.35], [-0.6, 1.89, -0.02, 0.3, 0.12, 0.3, 0.4],
    [0.2, 2.0, -0.33, 0.42, 0.11, 0.34, -0.18], [-0.24, 1.94, -0.36, 0.34, 0.1, 0.32, 0.3],
    [0.34, 1.34, 0.35, 0.19, 0.17, 0.07, 0.3], [-0.3, 1.55, 0.38, 0.15, 0.2, 0.07, -0.4]
  ];
  for (const [x, y, z, w, h, d, tilt] of slabs) {
    put(torso, lumpify(new THREE.BoxGeometry(w, h, d, 2, 2, 2), 0.02, w * 40), stone, x, y, z).rotation.set(z < -0.2 ? -0.35 : 0, tilt * 0.5, tilt);
  }
  // Pagar besi makam di punggung
  const fence: [THREE.Vector3, THREE.Vector3, number][] = [];
  for (let i = 0; i < 13; i++) {
    const a = 0.12 + (i / 12) * (Math.PI - 0.24);
    fence.push([V(Math.cos(a) * 0.6, 1.55 + Math.sin(a) * 0.27, -0.3), V(Math.cos(a), Math.sin(a) * 0.55, -0.55), 0.24 + rnd() * 0.14]);
  }
  spikes(torso, iron, fence);
  root3(torso, iron, [[-0.82, 1.68, -0.45], [-0.4, 2.02, -0.5], [0.4, 2.02, -0.5], [0.82, 1.68, -0.45]], 0.018, 0.018, 0.018, 5, 20);

  // "Kepala": batu nisan kolonial retak
  const head = new THREE.Group(); head.position.set(0, 1.64, 0.33); head.rotation.set(0.2, 0, -0.04); torso.add(head);
  const shape = new THREE.Shape();
  shape.moveTo(-0.21, -0.05);
  shape.lineTo(0.21, -0.05); shape.lineTo(0.21, 0.34); shape.lineTo(0.15, 0.36);
  shape.quadraticCurveTo(0.14, 0.53, 0, 0.53); shape.quadraticCurveTo(-0.14, 0.53, -0.15, 0.36);
  shape.lineTo(-0.21, 0.34); shape.lineTo(-0.21, -0.05);
  put(head, new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 }), stone, 0, 0, -0.06);
  for (const crack of [[[0.04, 0.52], [-0.01, 0.4], [0.05, 0.31], [0, 0.21]], [[0.21, 0.19], [0.11, 0.16], [0.07, 0.08]]]) {
    root3(head, vine, crack.map(([x, y]) => [x, y, 0.078]), 0.007, 0.006, 0.002, 3, 8);
  }
  chain(head, iron, [[-0.24, 0.24, -0.08], [-0.22, 0.2, 0.1], [0, 0.11, 0.11], [0.23, 0.02, 0.1], [0.25, 0, -0.08]]);
  chain(head, iron, [[0.24, 0.22, -0.06], [0.2, 0.17, 0.1], [0, 0.08, 0.12], [-0.23, 0.0, 0.1]]);
  for (const s of [-1, 1]) root3(head, vine, [[s * 0.4, -0.06, -0.05], [s * 0.23, 0.02, 0.09], [s * 0.1, -0.02, 0.1], [s * 0.06, -0.16, 0.06]], 0.035, 0.022, 0.008);
  chain(torso, iron, [[-0.62, 1.82, 0.16], [-0.25, 1.46, 0.42], [0.2, 1.24, 0.34], [0.38, 1.0, 0.18]]);

  // Akar tajam mencuat dan lumpur menetes
  for (let i = 0; i < 18; i++) {
    const sd = i % 2 ? 1 : -1, x = sd * (0.3 + rnd() * 0.45), y = 1.55 + rnd() * 0.3;
    root3(torso, vine, [[x, y, -0.1], [x * 1.25, y + 0.18, -0.15 - rnd() * 0.2], [x * 1.3, y + 0.36, -0.05 - rnd() * 0.3]], 0.04, 0.022, 0.001, 5, 8);
    const dx = (rnd() - 0.5) * 1.1, dy = 1.0 + rnd() * 0.45, len = 0.15 + rnd() * 0.3;
    root3(torso, vine, [[dx, dy, 0.28], [dx, dy - len * 0.7, 0.31], [dx, dy - len, 0.29]], 0.016, 0.008, 0.012, 4, 6);
  }

  torso.add(rig.woundLayer);
  rig.woundLayer.position.set(0, 1.45, 0);

  // Lengan raksasa asimetris + kepalan + gelang besi (+X = kiri)
  const armL = ikLimb(torso, V(0.62, 1.62, 0.02), 0.5, 0.52, V(1, 0, -0.5), [0.17, 0.14, 0.11], soil, vine);
  const armR = ikLimb(torso, V(-0.62, 1.62, 0.02), 0.52, 0.56, V(-1, 0, -0.5), [0.19, 0.16, 0.13], soil, vine);
  for (const [arm, r] of [[armL, 0.15], [armR, 0.18]] as const) {
    lump(arm.end, soil, [0, -0.07, 0.02], [r, r * 1.1, r], r * 50);
    put(arm.end, new THREE.TorusGeometry(r * 0.82, 0.035, 5, 14), iron, 0, 0.09).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) lump(arm.end, soil, [(i - 1) * r * 0.6, -r - 0.05, 0.06], [r * 0.32, r * 0.5, r * 0.4], i);
  }
  for (const [arm, sd] of [[armL, 1], [armR, -1]] as const) {
    lump(arm.group, soil, [0, 0, 0], [0.24, 0.23, 0.23], sd * 7 + 20, 2); // sendi bahu
    for (let i = 0; i < 3; i++) {
      root3(arm.group, vine, [[sd * 0.1, -0.05 - i * 0.12, -0.08], [sd * 0.26, 0.02 - i * 0.12, -0.18], [sd * 0.3, 0.16 - i * 0.12, -0.26]], 0.035, 0.02, 0.001, 5, 7);
    }
  }
  // Sekop: gagang kayu + bilah runcing, pangkal genggaman di (0,0,0)
  const shovel = new THREE.Group(); shovel.scale.setScalar(1.08); shovel.position.set(0, -0.08, 0.04); armL.end.add(shovel);
  const dir = V(0.05, -0.68, 0.73).normalize();
  const along = (d: number) => dir.clone().multiplyScalar(d).toArray();
  root3(shovel, wood, [along(-0.4), along(0.2), along(0.66)], 0.03, 0.032, 0.035, 7, 6);
  root3(shovel, iron, [along(0.56), along(0.65), along(0.74)], 0.048, 0.044, 0.036, 8, 4);
  const spade = new THREE.Shape();
  spade.moveTo(-0.15, 0); spade.lineTo(0.15, 0); spade.lineTo(0.17, -0.22);
  spade.quadraticCurveTo(0.12, -0.36, 0, -0.45); spade.quadraticCurveTo(-0.12, -0.36, -0.17, -0.22);
  spade.lineTo(-0.15, 0);
  const blade = put(shovel, new THREE.ExtrudeGeometry(spade, { depth: 0.025, bevelEnabled: false }), steel);
  blade.position.copy(dir).multiplyScalar(0.68);
  blade.quaternion.setFromUnitVectors(V(0, -1, 0), dir);
  lump(blade, soil, [0.03, -0.27, 0.025], [0.1, 0.09, 0.022], 13);

  const legL = ikLimb(root, V(0.27, 0.9, -0.04), 0.43, 0.43, V(0.3, 0, 1), [0.2, 0.17, 0.15], soil, vine);
  const legR = ikLimb(root, V(-0.27, 0.9, -0.04), 0.43, 0.43, V(-0.3, 0, 1), [0.2, 0.17, 0.15], soil, vine);
  for (const leg of [legL, legR]) {
    lump(leg.end, soil, [0, -0.04, 0.09], [0.19, 0.11, 0.27], 8);
    put(leg.knee, new THREE.BoxGeometry(0.17, 0.2, 0.07), stone, 0, 0.02, 0.16).rotation.z = 0.2;
  }

  const phaseShift = Math.random() * 10;
  const inv = new THREE.Matrix4();
  const onCustomUpdate = (_dt: number, time: number, isWalking: boolean): void => {
    const t = time + phaseShift, w = isWalking ? 1 : 0;
    const phase = t * 0.55;
    const bob = -Math.abs(Math.sin(phase * Math.PI * 2)) * 0.06 * w + Math.sin(t * 1.1) * 0.012;
        torso.rotation.z = Math.sin(phase * Math.PI * 2) * 0.06 * w;
    lean(torso, 0.92, 0, 0.24 + 0.04 * w, bob);
    for (const j of [armL.group, armR.group, armL.knee, armR.knee]) j.rotation.set(0, 0, 0);
    torso.updateMatrix();
    inv.copy(torso.matrix).invert();
    [legL, legR].forEach((leg, i) => {
      const g = gait(phase + i * 0.5, 0.42 * w, 0.14 * w);
      leg.solve(V(i ? -0.37 : 0.37, 0.14 + g.lift, -0.02 + g.dz), bob * 0.5);
    });
    const swing = Math.sin(phase * Math.PI * 2) * w;
    armL.solve(V(0.72, 0.82 + Math.max(0, swing) * 0.1, 0.4 - swing * 0.1).applyMatrix4(inv));
    armR.solve(V(-0.74, 0.72, 0.32 + swing * 0.22).applyMatrix4(inv));
    shovel.rotation.x = -0.24 - 0.04 * w - Math.max(0, swing) * 0.12; // ujung sekop sedikit terangkat lalu menyeret
  };

  onCustomUpdate(0, -phaseShift, false);
  shadeMonster(root, 1.9, 1.1);
  mergeStatic(root);
  const { mesh: groundShadow, mat: groundShadowMat } = makeContactShadow(2.0, 1.9, 0.15);
  groundShadowMat.opacity = 0.92;
  root.add(groundShadow);

  return {
    variant: 'brute', group: root, torsoPivot: pivot, headPivot: head,
    legL: legL.group, legR: legR.group, kneeL: legL.knee, kneeR: legR.knee, armL: armL.group, armR: armR.group,
    chainTail: null, groundShadow, groundShadowMat, woundLayer: rig.woundLayer, humanoidRig: rig,
    animPreset: 'walkHeavy', onCustomUpdate, torsoHalfW: 0.58, torsoHalfD: 0.38,
    headThresholdY: 1.72 * scale, totalHeight: 2.15 * scale
  };
}