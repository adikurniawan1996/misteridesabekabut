import * as THREE from 'three';
import {
  generateSmoothBarkTextures,
  generateBirchBarkTextures,
  tuneFoliageMaterial,
  isMobileDevice,
  mulberry32
} from '../../core/textures';
import {
  addCurvedBranchTube,
  addSurfaceRoots,
  applyTrunkAoVertexColors,
  type FoliageGeomBuffer
} from './foliage-primitives';
import { spawnRealisticShadeTree, spawnRealisticBanyanTree } from './realistic-foliage';

export type InstancedTreeVariant = 'oak' | 'pine' | 'birch' | 'umbrella' | 'cypress' | 'gnarled';
export type ReusableTreeVariant = InstancedTreeVariant | 'shade' | 'banyan';

export interface TreeSpot {
  x: number;
  y: number;
  z: number;
  rotY?: number;
  sc?: number;
  tint?: number;
}

export interface RealisticTreePool {
  forkedTrunkGeo: THREE.BufferGeometry;
  broadleafCrownGeo: THREE.BufferGeometry;
  pineTrunkGeo: THREE.BufferGeometry;
  pineCrownGeo: THREE.BufferGeometry;
  birchTrunkGeo: THREE.BufferGeometry;
  birchCrownGeo: THREE.BufferGeometry;
  umbrellaTrunkGeo: THREE.BufferGeometry;
  umbrellaCrownGeo: THREE.BufferGeometry;
  cypressTrunkGeo: THREE.BufferGeometry;
  cypressCrownGeo: THREE.BufferGeometry;
  gnarledTrunkGeo: THREE.BufferGeometry;
  gnarledCrownGeo: THREE.BufferGeometry;
  oakBarkMat: THREE.MeshLambertMaterial;
  pineBarkMat: THREE.MeshLambertMaterial;
  birchBarkMat: THREE.MeshLambertMaterial;
  umbrellaBarkMat: THREE.MeshLambertMaterial;
  gnarledBarkMat: THREE.MeshLambertMaterial;
  broadleafLeafMat: THREE.MeshLambertMaterial;
  pineLeafMat: THREE.MeshLambertMaterial;
  oakSilGeo: THREE.BufferGeometry;
  pineSilGeo: THREE.BufferGeometry;
  birchSilGeo: THREE.BufferGeometry;
  umbrellaSilGeo: THREE.BufferGeometry;
  cypressSilGeo: THREE.BufferGeometry;
  gnarledSilGeo: THREE.BufferGeometry;
  oakSilMat: THREE.MeshLambertMaterial;
  pineSilMat: THREE.MeshLambertMaterial;
  birchSilMat: THREE.MeshLambertMaterial;
  umbrellaSilMat: THREE.MeshLambertMaterial;
  cypressSilMat: THREE.MeshLambertMaterial;
  gnarledSilMat: THREE.MeshLambertMaterial;
  rootCollarGeo: THREE.BufferGeometry;
  rootCollarMat: THREE.MeshBasicMaterial;
}

let cachedTreePool: RealisticTreePool | null = null;

interface RegisteredTreeChunk {
  grp: THREE.Group;
  nearGroup: THREE.Group;
  farInst: THREE.InstancedMesh;
  radius: number;
}
const registeredTreeChunks: RegisteredTreeChunk[] = [];
const _lodChunkPos = new THREE.Vector3();

/** Tekstur gerombol daun lancip atau jarum pinus dengan palet hijau hutan malam yang kaya & ringan. */
function createLeafTexture(kind: 'broad' | 'pine', size: number): THREE.DataTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const rand = mulberry32(kind === 'pine' ? 77 : 55);
  const count = kind === 'pine' ? 320 : 145;

  if (kind === 'broad') {
    // Inti rumpun dedaunan lembut di tengah kartu agar tajuk tidak tampak bolong/gundul
    for (let k = 0; k < 22; k++) {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * size * 0.24;
      const cx = size * 0.5 + Math.cos(a) * r;
      const cy = size * 0.5 + Math.sin(a) * r;
      const rad = size * (0.09 + rand() * 0.08);
      ctx.fillStyle = `hsl(${96 + rand() * 18}, ${10 + rand() * 5}%, ${8 + rand() * 4}%)`;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * size * (kind === 'pine' ? 0.36 : 0.33);
    const frac = i / count;
    ctx.save();
    ctx.translate(size / 2 + Math.cos(a) * r, size / 2 + Math.sin(a) * r);
    ctx.rotate(a + (rand() - 0.5) * 1.4);
    if (kind === 'pine') {
      const len = size * (0.11 + rand() * 0.06);
      const light = 10 + frac * 7.5 + rand() * 2.5;
      ctx.strokeStyle = `hsl(${108 + rand() * 18}, ${10 + rand() * 6}%, ${light}%)`;
      ctx.lineWidth = size * 0.019;
      ctx.beginPath();
      ctx.moveTo(-len / 2, 0);
      ctx.lineTo(len / 2, 0);
      ctx.stroke();
    } else {
      const len = size * (0.14 + rand() * 0.08);
      const wid = len * (0.50 + rand() * 0.16);
      const light = 10.5 + frac * 8 + rand() * 2.8;
      const hue = 90 + rand() * 20;
      const sat = 9 + rand() * 6;
      ctx.fillStyle = `hsl(${hue}, ${sat}%, ${light}%)`;
      ctx.beginPath();
      ctx.moveTo(-len / 2, 0);
      ctx.quadraticCurveTo(-len * 0.1, -wid, len / 2, 0);
      ctx.quadraticCurveTo(-len * 0.1, wid, -len / 2, 0);
      ctx.fill();
    }
    ctx.restore();
  }

  // Piksel transparan diberi warna hijau lumut gelap agar tepi daun menyatu di kejauhan
  const data = new Uint8Array(ctx.getImageData(0, 0, size, size).data);
  const padRgb: [number, number, number] = kind === 'pine' ? [22, 32, 24] : [26, 36, 24];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 8) data.set(padRgb, i);
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.encoding = THREE.sRGBEncoding;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 2;
  tex.needsUpdate = true;
  return tex;
}

/** Tekstur siluet pohon utuh untuk jarak jauh/kabut (1 kartu silang = 4 segitiga per pohon). */
function createTreeSilhouetteTexture(variant: InstancedTreeVariant, size = 128): THREE.DataTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const seedMap: Record<InstancedTreeVariant, number> = { oak: 202, pine: 303, birch: 404, umbrella: 505, cypress: 606, gnarled: 707 };
  const rand = mulberry32(seedMap[variant]);
  const cx = size * 0.5;

  // Batang utama + cabang dasar (dengan sedikit variasi warna kayu gelap lembut agar bukan hitam pekat)
  ctx.fillStyle = variant === 'birch' ? '#36342e' : (variant === 'gnarled' ? '#2c2822' : '#261e18');
  const trunkW = variant === 'birch' ? size * 0.045 : (variant === 'cypress' ? size * 0.055 : size * 0.075);
  ctx.beginPath();
  ctx.moveTo(cx - trunkW * 0.72, size);
  ctx.lineTo(cx - trunkW * 0.35, size * 0.38);
  ctx.lineTo(cx + trunkW * 0.35, size * 0.38);
  ctx.lineTo(cx + trunkW * 0.72, size);
  ctx.closePath();
  ctx.fill();

  // Siluet tajuk sesuai spesies pohon
  ctx.fillStyle = '#141e15';
  if (variant === 'pine') {
    for (let t = 0; t < 6; t++) {
      const topY = size * (0.04 + t * 0.11);
      const botY = topY + size * 0.22;
      const halfW = size * (0.10 + t * 0.068);
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx - halfW, botY);
      ctx.lineTo(cx + halfW, botY);
      ctx.closePath();
      ctx.fill();
    }
  } else if (variant === 'cypress') {
    for (let t = 0; t < 7; t++) {
      const topY = size * (0.03 + t * 0.095);
      const botY = topY + size * 0.20;
      const halfW = size * (0.055 + Math.sin(((t + 1) / 7) * Math.PI * 0.75) * 0.15);
      ctx.fillStyle = `hsl(128, 22%, ${9 + (t % 2) * 3}%)`;
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx - halfW, botY);
      ctx.lineTo(cx + halfW, botY);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    const blobs = variant === 'birch'
      ? [[0.5, 0.22, 0.22], [0.36, 0.34, 0.18], [0.64, 0.32, 0.18], [0.5, 0.43, 0.20]]
      : variant === 'umbrella'
        ? [[0.5, 0.20, 0.28], [0.26, 0.28, 0.21], [0.74, 0.28, 0.21], [0.38, 0.34, 0.20], [0.62, 0.34, 0.20]]
        : variant === 'gnarled'
          ? [[0.42, 0.28, 0.22], [0.66, 0.35, 0.21], [0.25, 0.40, 0.19], [0.52, 0.42, 0.20]]
          : [[0.5, 0.22, 0.26], [0.28, 0.33, 0.22], [0.72, 0.33, 0.22], [0.5, 0.39, 0.24], [0.36, 0.24, 0.19], [0.64, 0.24, 0.19]];
    for (const [bx, by, br] of blobs) {
      for (let sub = 0; sub < 5; sub++) {
        const jx = (rand() - 0.5) * size * 0.07;
        const jy = (rand() - 0.5) * size * 0.06;
        ctx.fillStyle = `hsl(${110 + rand() * 14}, 18%, ${9 + rand() * 5}%)`;
        ctx.beginPath();
        ctx.arc(bx * size + jx, by * size + jy, br * size * (0.82 + rand() * 0.26), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const data = new Uint8Array(ctx.getImageData(0, 0, size, size).data);
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 8) data.set([16, 22, 16], i);
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.encoding = THREE.sRGBEncoding;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

/** Geometri siluet pohon: 2 bidang vertikal menyilang (hanya 4 segitiga per pohon). */
export function createTreeSilhouetteGeo(variant: InstancedTreeVariant): THREE.BufferGeometry {
  const w = variant === 'pine' ? 6.4 : (variant === 'birch' ? 5.2 : (variant === 'umbrella' ? 9.4 : (variant === 'cypress' ? 4.4 : (variant === 'gnarled' ? 9.0 : 8.6))));
  const h = variant === 'pine' ? 18.2 : (variant === 'birch' ? 15.8 : (variant === 'umbrella' ? 13.8 : (variant === 'cypress' ? 19.2 : (variant === 'gnarled' ? 13.2 : 14.8))));
  const hw = w * 0.5;
  const pos = [
    // Plane 1 (XY)
    -hw, -0.5, 0,  hw, -0.5, 0,  hw, h, 0,  -hw, h, 0,
    // Plane 2 (ZY)
    0, -0.5, -hw,  0, -0.5, hw,  0, h, hw,  0, h, -hw
  ];
  const norm = [
    0, 0.35, 1,  0, 0.35, 1,  0, 0.35, 1,  0, 0.35, 1,
    1, 0.35, 0,  1, 0.35, 0,  1, 0.35, 0,  1, 0.35, 0
  ];
  const uv = [
    0, 0,  1, 0,  1, 1,  0, 1,
    0, 0,  1, 0,  1, 1,  0, 1
  ];
  const col = [
    0.72, 0.72, 0.72,  0.72, 0.72, 0.72,  1, 1, 1,  1, 1, 1,
    0.72, 0.72, 0.72,  0.72, 0.72, 0.72,  1, 1, 1,  1, 1, 1
  ];
  const idx = [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  return geo;
}

/** Satu gumpalan daun: pusat, radius datar, radius tegak, jumlah kartu. */
interface LeafLobe { x: number; y: number; z: number; rx: number; ry: number; n: number }

function buildLeafCrown(seed: number, lobes: LeafLobe[], cardSize: number): THREE.BufferGeometry {
  const rand = mulberry32(seed);
  const pos: number[] = [], norm: number[] = [], uv: number[] = [], col: number[] = [], index: number[] = [];
  const Z = new THREE.Vector3(0, 0, 1);
  const dir = new THREE.Vector3(), face = new THREE.Vector3(), center = new THREE.Vector3();
  const v = new THREE.Vector3(), nrm = new THREE.Vector3();
  const q = new THREE.Quaternion(), roll = new THREE.Quaternion();
  const corners = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];

  for (const lb of lobes) {
    for (let i = 0; i < lb.n; i++) {
      const dy = 1 - 2 * ((i + 0.5) / lb.n);
      const ring = Math.sqrt(Math.max(0, 1 - dy * dy));
      const ang = i * 2.39996 + rand() * 0.8;
      dir.set(Math.cos(ang) * ring, dy, Math.sin(ang) * ring);
      const depth = i % 5 === 0 ? 0.3 : 0.65 + rand() * 0.4; // sebagian mengisi inti
      center.set(
        lb.x + dir.x * lb.rx * depth,
        lb.y + dir.y * lb.ry * depth,
        lb.z + dir.z * lb.rx * depth
      );
      face.set(
        dir.x + (rand() - 0.5) * 1.2,
        dir.y + (rand() - 0.5) * 1.2 - 0.3, // agak menghadap ke bawah, ke arah pemain
        dir.z + (rand() - 0.5) * 1.2
      ).normalize();
      q.setFromUnitVectors(Z, face);
      roll.setFromAxisAngle(face, rand() * Math.PI * 2);
      q.premultiply(roll);

      const s = cardSize * (0.78 + rand() * 0.44);
      const shade = (0.58 + 0.38 * ((dy + 1) / 2)) * (0.88 + rand() * 0.22) * (depth < 0.5 ? 0.68 : 1);
      const base = pos.length / 3;

      for (const [cx, cy] of corners) {
        v.set(cx * s, cy * s, 0).applyQuaternion(q).add(center);
        pos.push(v.x, v.y, v.z);
        nrm.set((v.x - lb.x) / lb.rx, (v.y - lb.y) / lb.ry, (v.z - lb.z) / lb.rx).normalize();
        nrm.y += 0.5;
        nrm.normalize();
        norm.push(nrm.x, nrm.y, nrm.z);
        uv.push(cx + 0.5, cy + 0.5);
        col.push(shade * 0.96, shade, shade * 0.90);
      }
      // Single-sided geometry + tuneFoliageMaterial (side: DoubleSide) = 2x lebih ringan di GPU!
      index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(index);
  geo.computeBoundingSphere();
  return geo;
}

export function createForkedTrunkGeo(): THREE.BufferGeometry {
  const buf: FoliageGeomBuffer = { pos: [], norm: [], uv: [] };
  addCurvedBranchTube(buf, [
    new THREE.Vector3(0.02, -0.78, -0.02),
    new THREE.Vector3(0.0, 0.45, 0.0),
    new THREE.Vector3(0.11, 3.0, 0.03),
    new THREE.Vector3(0.06, 6.2, 0.02)
  ], [0.84, 0.56, 0.40, 0.25], 5, 0.42);

  // Exposed surface roots hugging the forest floor so the trunk anchors naturally into the grass
  addSurfaceRoots(buf, 101, 5, 0.78, 1.38, 0.76);
  const boughs = [
    { base: new THREE.Vector3(0.10, 4.5, 0.0), mid: new THREE.Vector3(1.5, 6.6, 1.0), tip: new THREE.Vector3(2.8, 8.7, 1.9), r0: 0.23, r1: 0.14, r2: 0.07 },
    { base: new THREE.Vector3(0.12, 4.9, -0.04), mid: new THREE.Vector3(-1.4, 7.0, 1.2), tip: new THREE.Vector3(-2.6, 9.2, 2.0), r0: 0.22, r1: 0.13, r2: 0.065 },
    { base: new THREE.Vector3(0.08, 5.2, 0.0), mid: new THREE.Vector3(-1.6, 7.2, -1.3), tip: new THREE.Vector3(-2.9, 9.6, -2.1), r0: 0.21, r1: 0.13, r2: 0.065 },
    { base: new THREE.Vector3(0.06, 5.6, 0.02), mid: new THREE.Vector3(1.4, 7.8, -1.4), tip: new THREE.Vector3(2.5, 10.1, -2.2), r0: 0.20, r1: 0.12, r2: 0.06 },
    { base: new THREE.Vector3(0.06, 6.0, 0.02), mid: new THREE.Vector3(0.25, 9.0, 0.3), tip: new THREE.Vector3(-0.2, 12.2, 0.2), r0: 0.19, r1: 0.12, r2: 0.055 }
  ];
  for (let i = 0; i < boughs.length; i++) {
    const b = boughs[i];
    addCurvedBranchTube(buf, [b.base, b.mid, b.tip], [b.r0, b.r1, b.r2], 4, 0.45);
    const twigTip = new THREE.Vector3(
      b.tip.x * 0.72 + (i % 2 === 0 ? 0.9 : -0.9),
      b.tip.y + 1.85,
      b.tip.z * 0.72 + (i % 2 === 0 ? -0.8 : 0.8)
    );
    addCurvedBranchTube(buf, [b.mid, twigTip], [b.r1 * 0.82, 0.045], 3, 0.50);
  }
  return applyTrunkAoVertexColors(buf);
}

export function createBroadleafCrownGeo(mobile = isMobileDevice): THREE.BufferGeometry {
  const n = mobile ? 9 : 12;
  return buildLeafCrown(4242, [
    { x: 2.3, y: 8.8, z: 1.6, rx: 2.2, ry: 1.45, n },
    { x: -2.2, y: 9.3, z: 1.7, rx: 2.1, ry: 1.45, n },
    { x: -2.3, y: 9.8, z: -1.8, rx: 2.1, ry: 1.4, n },
    { x: 2.1, y: 10.2, z: -1.8, rx: 2.0, ry: 1.4, n },
    { x: 0.0, y: 9.2, z: 0.0, rx: 2.4, ry: 1.6, n },
    { x: -0.1, y: 12.1, z: 0.1, rx: 2.7, ry: 1.8, n: n + 3 }
  ], mobile ? 2.30 : 2.12);
}

export function createPineTrunkGeo(): THREE.BufferGeometry {
  const buf: FoliageGeomBuffer = { pos: [], norm: [], uv: [] };
  addCurvedBranchTube(buf, [
    new THREE.Vector3(0, -0.78, 0),
    new THREE.Vector3(0.02, 0.45, 0.01),
    new THREE.Vector3(0.14, 6.2, -0.05),
    new THREE.Vector3(-0.06, 12.5, 0.05),
    new THREE.Vector3(-0.02, 17.5, 0.0)
  ], [0.76, 0.48, 0.32, 0.18, 0.06], 5, 0.38);

  // Conifer buttress roots slightly tighter & lower around trunk base
  addSurfaceRoots(buf, 202, 4, 0.70, 1.05, 0.56);
  for (let b = 0; b < 7; b++) {
    const by = 4.4 + b * 1.55;
    const ang = b * 2.39996 + 0.4;
    const len = Math.max(0.85, 2.75 - b * 0.26);
    const dx = Math.cos(ang), dz = Math.sin(ang);
    addCurvedBranchTube(buf, [
      new THREE.Vector3(0, by, 0),
      new THREE.Vector3(dx * len * 0.55, by + 0.12, dz * len * 0.55),
      new THREE.Vector3(dx * len, by - 0.10, dz * len)
    ], [0.092 - b * 0.005, 0.052, 0.022], 3, 0.5);
  }
  return applyTrunkAoVertexColors(buf);
}

export function createPineCrownGeo(mobile = isMobileDevice): THREE.BufferGeometry {
  const lobes: LeafLobe[] = [];
  for (let t = 0; t < 7; t++) {
    const k = t / 6;
    lobes.push({ x: 0, y: 4.6 + t * 1.8, z: 0, rx: 2.9 - k * 2.2, ry: 0.60, n: Math.round((mobile ? 10 : 13) * (1 - k * 0.48)) });
  }
  return buildLeafCrown(808, lobes, mobile ? 2.05 : 1.80);
}

export function createBirchTrunkGeo(): THREE.BufferGeometry {
  const buf: FoliageGeomBuffer = { pos: [], norm: [], uv: [] };
  addCurvedBranchTube(buf, [
    new THREE.Vector3(0, -0.78, 0),
    new THREE.Vector3(0.02, 0.45, 0.02),
    new THREE.Vector3(0.18, 4.4, -0.05),
    new THREE.Vector3(-0.10, 9.2, 0.10),
    new THREE.Vector3(0.10, 13.4, -0.04)
  ], [0.54, 0.34, 0.24, 0.16, 0.075], 5, 0.44);

  addSurfaceRoots(buf, 303, 4, 0.50, 0.92, 0.48);
  addCurvedBranchTube(buf, [
    new THREE.Vector3(0.14, 4.6, -0.03),
    new THREE.Vector3(0.75, 8.0, -0.45),
    new THREE.Vector3(1.15, 11.8, -0.65)
  ], [0.16, 0.10, 0.045], 4, 0.46);

  for (let b = 0; b < 3; b++) {
    const ang = b * 2.1 + 0.5;
    const dx = Math.cos(ang), dz = Math.sin(ang);
    const by = 7.8 + b * 1.25;
    addCurvedBranchTube(buf, [
      new THREE.Vector3(0.0, by, 0.0),
      new THREE.Vector3(dx * 1.45, by + 2.2, dz * 1.45)
    ], [0.085, 0.025], 3, 0.50);
  }
  return applyTrunkAoVertexColors(buf);
}

export function createBirchCrownGeo(mobile = isMobileDevice): THREE.BufferGeometry {
  const n = mobile ? 9 : 12;
  return buildLeafCrown(6161, [
    { x: 0.8, y: 9.2, z: 0.4, rx: 1.65, ry: 1.3, n },
    { x: -0.9, y: 10.6, z: 0.6, rx: 1.65, ry: 1.3, n },
    { x: 1.0, y: 11.8, z: -0.6, rx: 1.65, ry: 1.35, n },
    { x: -0.5, y: 12.8, z: -0.7, rx: 1.55, ry: 1.3, n },
    { x: 0.1, y: 14.2, z: 0.0, rx: 1.55, ry: 1.35, n }
  ], mobile ? 1.75 : 1.52);
}

export function createUmbrellaTrunkGeo(): THREE.BufferGeometry {
  const buf: FoliageGeomBuffer = { pos: [], norm: [], uv: [] };
  addCurvedBranchTube(buf, [
    new THREE.Vector3(0, -0.78, 0),
    new THREE.Vector3(0.05, 0.5, 0.02),
    new THREE.Vector3(0.28, 3.2, -0.06),
    new THREE.Vector3(0.18, 6.2, 0.04)
  ], [0.76, 0.52, 0.40, 0.29], 5, 0.42);

  addSurfaceRoots(buf, 404, 5, 0.72, 1.34, 0.72);
  for (let b = 0; b < 5; b++) {
    const ang = b * ((Math.PI * 2) / 5) + 0.35;
    const dx = Math.cos(ang), dz = Math.sin(ang);
    const p0 = new THREE.Vector3(0.18, 5.7 + (b % 2) * 0.4, 0.04);
    const p1 = new THREE.Vector3(dx * 2.1, 8.2, dz * 2.1);
    const p2 = new THREE.Vector3(dx * 3.9, 10.2, dz * 3.9);
    addCurvedBranchTube(buf, [p0, p1, p2], [0.20, 0.13, 0.06], 4, 0.45);
    const sideAng = ang + (b % 2 === 0 ? 0.52 : -0.52);
    addCurvedBranchTube(buf, [
      p1,
      new THREE.Vector3(Math.cos(sideAng) * 3.4, 10.6, Math.sin(sideAng) * 3.4)
    ], [0.11, 0.045], 3, 0.50);
  }
  return applyTrunkAoVertexColors(buf);
}

export function createUmbrellaCrownGeo(mobile = isMobileDevice): THREE.BufferGeometry {
  const n = mobile ? 9 : 13;
  const lobes: LeafLobe[] = [{ x: 0, y: 11.5, z: 0, rx: 2.8, ry: 1.1, n: n + 3 }];
  for (let b = 0; b < 5; b++) {
    const ang = b * ((Math.PI * 2) / 5) + 0.35;
    lobes.push({ x: Math.cos(ang) * 3.2, y: 10.5, z: Math.sin(ang) * 3.2, rx: 2.1, ry: 1.0, n });
  }
  return buildLeafCrown(9393, lobes, mobile ? 2.10 : 1.85);
}

/** Cemara tinggi ramping runcing (mountain cypress / casuarina). */
export function createCypressTrunkGeo(): THREE.BufferGeometry {
  const buf: FoliageGeomBuffer = { pos: [], norm: [], uv: [] };
  addCurvedBranchTube(buf, [
    new THREE.Vector3(0, -0.75, 0),
    new THREE.Vector3(0.03, 1.2, 0.01),
    new THREE.Vector3(-0.04, 7.0, 0.03),
    new THREE.Vector3(0.04, 13.0, -0.02),
    new THREE.Vector3(0.0, 18.0, 0.0)
  ], [0.58, 0.38, 0.25, 0.14, 0.04], 5, 0.40);

  addSurfaceRoots(buf, 505, 4, 0.54, 0.88, 0.46);
  for (let b = 0; b < 6; b++) {
    const by = 4.2 + b * 2.05;
    const ang = b * 2.39996 + 0.9;
    const len = 1.45 - b * 0.15;
    const dx = Math.cos(ang), dz = Math.sin(ang);
    addCurvedBranchTube(buf, [
      new THREE.Vector3(0, by, 0),
      new THREE.Vector3(dx * len * 0.55, by + 0.75, dz * len * 0.55),
      new THREE.Vector3(dx * len, by + 1.45, dz * len)
    ], [0.075, 0.045, 0.02], 3, 0.45);
  }
  return applyTrunkAoVertexColors(buf);
}

export function createCypressCrownGeo(mobile = isMobileDevice): THREE.BufferGeometry {
  const lobes: LeafLobe[] = [];
  for (let t = 0; t < 8; t++) {
    const k = t / 7;
    const arch = Math.sin((1 - k * 0.85) * Math.PI * 0.65);
    lobes.push({
      x: 0,
      y: 4.5 + t * 1.9,
      z: 0,
      rx: 0.75 + arch * 1.25,
      ry: 1.15,
      n: Math.round((mobile ? 7 : 10) * (0.55 + arch * 0.45))
    });
  }
  return buildLeafCrown(1207, lobes, mobile ? 1.55 : 1.40);
}

/** Pohon tua berbatang bengkok & cabang asimetris (hutan mistis / dekat kuburan). */
export function createGnarledTrunkGeo(): THREE.BufferGeometry {
  const buf: FoliageGeomBuffer = { pos: [], norm: [], uv: [] };
  addCurvedBranchTube(buf, [
    new THREE.Vector3(-0.08, -0.78, 0.04),
    new THREE.Vector3(0.10, 0.8, -0.04),
    new THREE.Vector3(-0.34, 3.3, 0.22),
    new THREE.Vector3(0.18, 5.8, -0.18)
  ], [0.92, 0.62, 0.44, 0.26], 5, 0.42);

  // Akar mencuat alami di pangkal (lebih halus & terhubung ke tanah)
  addSurfaceRoots(buf, 606, 5, 0.86, 1.62, 0.92);

  const limbs = [
    [new THREE.Vector3(-0.18, 4.1, 0.14), new THREE.Vector3(-1.9, 6.2, 1.5), new THREE.Vector3(-3.4, 7.6, 2.3)],
    [new THREE.Vector3(0.08, 4.9, -0.12), new THREE.Vector3(2.1, 7.1, 0.8), new THREE.Vector3(3.5, 8.7, 1.2)],
    [new THREE.Vector3(-0.06, 5.4, -0.16), new THREE.Vector3(0.7, 8.0, -2.1), new THREE.Vector3(1.5, 10.1, -3.1)],
    [new THREE.Vector3(0.16, 5.7, -0.18), new THREE.Vector3(-1.1, 8.6, -1.6), new THREE.Vector3(-2.1, 10.8, -2.2)]
  ];
  for (const [p0, p1, p2] of limbs) {
    addCurvedBranchTube(buf, [p0, p1, p2], [0.23, 0.14, 0.055], 4, 0.46);
  }
  return applyTrunkAoVertexColors(buf);
}

export function createGnarledCrownGeo(mobile = isMobileDevice): THREE.BufferGeometry {
  const n = mobile ? 7 : 10;
  return buildLeafCrown(7474, [
    { x: -3.1, y: 7.9, z: 2.1, rx: 1.9, ry: 1.2, n },
    { x: 3.1, y: 8.9, z: 1.1, rx: 2.0, ry: 1.25, n },
    { x: 1.4, y: 10.2, z: -2.8, rx: 1.95, ry: 1.25, n },
    { x: -1.9, y: 10.9, z: -2.0, rx: 1.9, ry: 1.3, n },
    { x: 0.1, y: 9.6, z: 0.2, rx: 2.1, ry: 1.3, n: n + 1 }
  ], mobile ? 2.05 : 1.85);
}

/** Shallow domed soil/moss contact-shadow collar that grounds every tree base naturally on flat & gentle slopes. */
function createRootCollarGeo(): THREE.BufferGeometry {
  const segs = 12;
  const pos: number[] = [0, 0.14, 0];
  const uv: number[] = [0.5, 0.5];
  const idx: number[] = [];
  const innerR = 0.95;
  const outerR = 2.45;
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    pos.push(ca * innerR, 0.05, sa * innerR);
    uv.push(0.5 + ca * 0.22, 0.5 + sa * 0.22);
    pos.push(ca * outerR, -0.06, sa * outerR);
    uv.push(0.5 + ca * 0.49, 0.5 + sa * 0.49);
  }
  for (let i = 0; i < segs; i++) {
    const i1 = 1 + i * 2;
    const i2 = i1 + 1;
    const i3 = i1 + 2;
    const i4 = i1 + 3;
    idx.push(0, i3, i1);
    idx.push(i1, i3, i2);
    idx.push(i2, i3, i4);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  return geo;
}

/** Soft radial dark forest humus + damp moss contact-shadow decal texture (alpha fades cleanly to zero). */
function createRootCollarTexture(size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(9192);
  const cx = size * 0.5;
  const grad = ctx.createRadialGradient(cx, cx, size * 0.06, cx, cx, size * 0.49);
  grad.addColorStop(0.0, 'rgba(10, 12, 8, 0.88)');
  grad.addColorStop(0.32, 'rgba(16, 19, 12, 0.72)');
  grad.addColorStop(0.62, 'rgba(20, 26, 15, 0.34)');
  grad.addColorStop(1.0, 'rgba(20, 26, 15, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle scattered damp soil specks & fallen leaf litter under the crown base
  for (let i = 0; i < 65; i++) {
    const a = rand() * Math.PI * 2;
    const r = (0.12 + Math.pow(rand(), 0.75) * 0.32) * size;
    const px = cx + Math.cos(a) * r;
    const py = cx + Math.sin(a) * r;
    const rad = 1.5 + rand() * 4.5;
    const alpha = Math.max(0.08, 0.42 - (r / (size * 0.5)) * 0.35);
    ctx.fillStyle = i % 3 === 0
      ? `rgba(38, 30, 20, ${alpha.toFixed(2)})`
      : `rgba(18, 28, 14, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(px, py, rad, rad * 0.65, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.encoding = THREE.sRGBEncoding;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Singleton pool of shared procedural tree geometries & ultra-fast MeshLambertMaterial (60 FPS!).
 */
export function ensureRealisticTreePool(T: typeof THREE = THREE, mobile = isMobileDevice): RealisticTreePool {
  if (cachedTreePool) return cachedTreePool;

  const oakBark = generateSmoothBarkTextures(256, 'oak', 4);
  const pineBark = generateSmoothBarkTextures(256, 'pine', 4);
  const tropicalBark = generateSmoothBarkTextures(256, 'tropical', 4);
  const driftwoodBark = generateSmoothBarkTextures(256, 'driftwood', 4);
  const birchBark = generateBirchBarkTextures(256, 4);

  // Standard RepeatWrapping (seamless in both U & V now that fbm2D supports independent X/Y tile periods!)
  for (const bm of [oakBark, pineBark, tropicalBark, driftwoodBark, birchBark]) {
    bm.map.wrapS = T.RepeatWrapping;
    bm.map.wrapT = T.RepeatWrapping;
    bm.map.needsUpdate = true;
  }

  // Warna kulit kayu doff & tenang agar menyatu dengan kabut malam (tidak oranye menyala / putih kontras)
  const oakBarkMat = new T.MeshLambertMaterial({ map: oakBark.map, color: 0x867e72, vertexColors: true });
  const pineBarkMat = new T.MeshLambertMaterial({ map: pineBark.map, color: 0x84786e, vertexColors: true });
  const birchBarkMat = new T.MeshLambertMaterial({ map: birchBark.map, color: 0x8e8c84, vertexColors: true });
  const umbrellaBarkMat = new T.MeshLambertMaterial({ map: tropicalBark.map, color: 0x7e7a6f, vertexColors: true });
  const gnarledBarkMat = new T.MeshLambertMaterial({ map: driftwoodBark.map, color: 0x827f77, vertexColors: true });
  oakBarkMat.userData.sharedPool = true;
  pineBarkMat.userData.sharedPool = true;
  birchBarkMat.userData.sharedPool = true;
  umbrellaBarkMat.userData.sharedPool = true;
  gnarledBarkMat.userData.sharedPool = true;

  const leafSize = mobile ? 128 : 256;
  const broadleafLeafMat = tuneFoliageMaterial(
    new T.MeshLambertMaterial({
      map: createLeafTexture('broad', leafSize),
      color: 0xffffff,
      alphaTest: 0.36,
      side: T.DoubleSide,
      vertexColors: true
    })
  );
  const pineLeafMat = tuneFoliageMaterial(
    new T.MeshLambertMaterial({
      map: createLeafTexture('pine', leafSize),
      color: 0xffffff,
      alphaTest: 0.36,
      side: T.DoubleSide,
      vertexColors: true
    })
  );
  broadleafLeafMat.userData.sharedPool = true;
  pineLeafMat.userData.sharedPool = true;

  const makeSilMat = (v: InstancedTreeVariant) => {
    const m = tuneFoliageMaterial(
      new T.MeshLambertMaterial({
        map: createTreeSilhouetteTexture(v, 128),
        color: 0x7b8378,
        alphaTest: 0.32,
        side: T.DoubleSide,
        vertexColors: true
      })
    );
    m.userData.sharedPool = true;
    return m;
  };

  const rootCollarGeo = createRootCollarGeo();
  const rootCollarMat = new T.MeshBasicMaterial({
    map: createRootCollarTexture(128),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2
  });
  rootCollarMat.userData.sharedPool = true;

  cachedTreePool = {
    forkedTrunkGeo: createForkedTrunkGeo(),
    broadleafCrownGeo: createBroadleafCrownGeo(mobile),
    pineTrunkGeo: createPineTrunkGeo(),
    pineCrownGeo: createPineCrownGeo(mobile),
    birchTrunkGeo: createBirchTrunkGeo(),
    birchCrownGeo: createBirchCrownGeo(mobile),
    umbrellaTrunkGeo: createUmbrellaTrunkGeo(),
    umbrellaCrownGeo: createUmbrellaCrownGeo(mobile),
    cypressTrunkGeo: createCypressTrunkGeo(),
    cypressCrownGeo: createCypressCrownGeo(mobile),
    gnarledTrunkGeo: createGnarledTrunkGeo(),
    gnarledCrownGeo: createGnarledCrownGeo(mobile),
    oakBarkMat,
    pineBarkMat,
    birchBarkMat,
    umbrellaBarkMat,
    gnarledBarkMat,
    broadleafLeafMat,
    pineLeafMat,
    oakSilGeo: createTreeSilhouetteGeo('oak'),
    pineSilGeo: createTreeSilhouetteGeo('pine'),
    birchSilGeo: createTreeSilhouetteGeo('birch'),
    umbrellaSilGeo: createTreeSilhouetteGeo('umbrella'),
    cypressSilGeo: createTreeSilhouetteGeo('cypress'),
    gnarledSilGeo: createTreeSilhouetteGeo('gnarled'),
    oakSilMat: makeSilMat('oak'),
    pineSilMat: makeSilMat('pine'),
    birchSilMat: makeSilMat('birch'),
    umbrellaSilMat: makeSilMat('umbrella'),
    cypressSilMat: makeSilMat('cypress'),
    gnarledSilMat: makeSilMat('gnarled'),
    rootCollarGeo,
    rootCollarMat
  };
  return cachedTreePool;
}

function getTreePair(pool: RealisticTreePool, variant: InstancedTreeVariant) {
  if (variant === 'pine') return { trunkGeo: pool.pineTrunkGeo, crownGeo: pool.pineCrownGeo, barkMat: pool.pineBarkMat, leafMat: pool.pineLeafMat, silGeo: pool.pineSilGeo, silMat: pool.pineSilMat };
  if (variant === 'birch') return { trunkGeo: pool.birchTrunkGeo, crownGeo: pool.birchCrownGeo, barkMat: pool.birchBarkMat, leafMat: pool.broadleafLeafMat, silGeo: pool.birchSilGeo, silMat: pool.birchSilMat };
  if (variant === 'umbrella') return { trunkGeo: pool.umbrellaTrunkGeo, crownGeo: pool.umbrellaCrownGeo, barkMat: pool.umbrellaBarkMat, leafMat: pool.broadleafLeafMat, silGeo: pool.umbrellaSilGeo, silMat: pool.umbrellaSilMat };
  if (variant === 'cypress') return { trunkGeo: pool.cypressTrunkGeo, crownGeo: pool.cypressCrownGeo, barkMat: pool.pineBarkMat, leafMat: pool.pineLeafMat, silGeo: pool.cypressSilGeo, silMat: pool.cypressSilMat };
  if (variant === 'gnarled') return { trunkGeo: pool.gnarledTrunkGeo, crownGeo: pool.gnarledCrownGeo, barkMat: pool.gnarledBarkMat, leafMat: pool.broadleafLeafMat, silGeo: pool.gnarledSilGeo, silMat: pool.gnarledSilMat };
  return { trunkGeo: pool.forkedTrunkGeo, crownGeo: pool.broadleafCrownGeo, barkMat: pool.oakBarkMat, leafMat: pool.broadleafLeafMat, silGeo: pool.oakSilGeo, silMat: pool.oakSilMat };
}

/**
 * Spawns an entire group of trees in TWO InstancedMesh draw calls (trunk + alpha-cutout crown).
 */
export function spawnRealisticTreeField(
  T: typeof THREE,
  parent: THREE.Object3D,
  spots: TreeSpot[],
  opts: {
    variant?: InstancedTreeVariant;
    baseLeafTint?: [number, number, number];
    trunkMatOverride?: THREE.Material;
    leafMatOverride?: THREE.Material;
    castTrunkShadow?: boolean;
  } = {}
) {
  if (!spots || spots.length === 0) return null;
  const pool = ensureRealisticTreePool(T);
  const pair = getTreePair(pool, opts.variant || 'oak');
  const baseLeafTint = opts.baseLeafTint || [0.54, 0.58, 0.48];

  const tIm = new T.InstancedMesh(pair.trunkGeo, opts.trunkMatOverride || pair.barkMat, spots.length);
  const lIm = new T.InstancedMesh(pair.crownGeo, opts.leafMatOverride || pair.leafMat, spots.length);
  const cIm = new T.InstancedMesh(pool.rootCollarGeo, pool.rootCollarMat, spots.length);
  const dummy = new T.Object3D();
  const col = new T.Color();
  // Variasi warna kulit batang antar pohon yang lembut & alami
  const barkToneShifts: Array<[number, number, number]> = [
    [1.00, 0.92, 0.84],
    [0.92, 0.90, 0.86],
    [0.84, 0.88, 0.90],
    [0.88, 0.96, 0.82]
  ];
  const collarScale = (opts.variant === 'birch' || opts.variant === 'cypress') ? 0.78 : (opts.variant === 'gnarled' ? 1.18 : 1.0);

  for (let i = 0; i < spots.length; i++) {
    const sp = spots[i];
    const sc = sp.sc ?? 1;
    dummy.position.set(sp.x, sp.y, sp.z);
    dummy.rotation.set(0, sp.rotY || 0, 0);
    dummy.scale.set(sc * 0.96, sc, sc * 0.96);
    dummy.updateMatrix();
    tIm.setMatrixAt(i, dummy.matrix);
    lIm.setMatrixAt(i, dummy.matrix);

    dummy.scale.set(sc * collarScale, sc * 0.75, sc * collarScale);
    dummy.updateMatrix();
    cIm.setMatrixAt(i, dummy.matrix);

    const t = sp.tint ?? 1;
    const bt = barkToneShifts[(i + Math.abs(Math.round(sp.x + sp.z))) % barkToneShifts.length];
    col.setRGB(bt[0] * t, bt[1] * t, bt[2] * t);
    tIm.setColorAt(i, col);
    col.setRGB(baseLeafTint[0] * t, baseLeafTint[1] * t, baseLeafTint[2] * t);
    lIm.setColorAt(i, col);
  }
  tIm.instanceMatrix.needsUpdate = true;
  lIm.instanceMatrix.needsUpdate = true;
  cIm.instanceMatrix.needsUpdate = true;
  if (tIm.instanceColor) tIm.instanceColor.needsUpdate = true;
  if (lIm.instanceColor) lIm.instanceColor.needsUpdate = true;
  if (!opts.castTrunkShadow) tIm.userData.noCastShadow = true;
  lIm.userData.noCastShadow = true;
  cIm.userData.noCastShadow = true;
  tIm.receiveShadow = true;
  lIm.receiveShadow = true;
  cIm.receiveShadow = false;
  if (typeof (tIm as any).computeBoundingSphere === 'function') (tIm as any).computeBoundingSphere();
  else if (spots.length > 1) tIm.frustumCulled = false;
  if (typeof (lIm as any).computeBoundingSphere === 'function') (lIm as any).computeBoundingSphere();
  else if (spots.length > 1) lIm.frustumCulled = false;
  if (typeof (cIm as any).computeBoundingSphere === 'function') (cIm as any).computeBoundingSphere();
  else if (spots.length > 1) cIm.frustumCulled = false;
  parent.add(cIm, tIm, lIm);
  return { trunkInst: tIm, crownInst: lIm, collarInst: cIm };
}

/**
 * Splits trees into spatial chunks with 2-tier Distance LOD:
 * - Near (<= nearDist): Full 3D trunk + dense leafy crown (frustum-culled per chunk)
 * - Far (<= farDist): 4-triangle dark tree silhouette impostor (almost zero GPU load!)
 */
export function spawnTreeFieldChunked(
  T: typeof THREE,
  parent: THREE.Object3D,
  spots: TreeSpot[],
  opts: {
    variant?: InstancedTreeVariant;
    chunkSize?: number;
    baseLeafTint?: [number, number, number];
    trunkMatOverride?: THREE.Material;
    leafMatOverride?: THREE.Material;
    castTrunkShadow?: boolean;
  } = {}
) {
  if (!spots || spots.length === 0) return [];
  const cs = opts.chunkSize ?? 48;
  const cells = new Map<string, { list: TreeSpot[]; cx: number; cy: number; cz: number }>();
  for (let i = 0; i < spots.length; i++) {
    const sp = spots[i];
    const gx = Math.floor(sp.x / cs);
    const gz = Math.floor(sp.z / cs);
    const key = `${gx}_${gz}`;
    let cell = cells.get(key);
    if (!cell) {
      cell = { list: [], cx: 0, cy: 0, cz: 0 };
      cells.set(key, cell);
    }
    cell.list.push(sp);
    cell.cx += sp.x;
    cell.cy += sp.y;
    cell.cz += sp.z;
  }

  const pool = ensureRealisticTreePool(T);
  const pair = getTreePair(pool, opts.variant || 'oak');
  const dummy = new T.Object3D();
  const col = new T.Color();
  const baseLeafTint = opts.baseLeafTint || [0.54, 0.58, 0.48];

  const out: Array<{ trunkInst: THREE.InstancedMesh; crownInst: THREE.InstancedMesh; farInst: THREE.InstancedMesh }> = [];
  for (const cell of cells.values()) {
    const n = cell.list.length;
    const ox = cell.cx / n;
    const oy = cell.cy / n;
    const oz = cell.cz / n;
    const grp = new T.Group();
    grp.position.set(ox, oy, oz);
    const nearGroup = new T.Group();
    grp.add(nearGroup);

    const localSpots = cell.list.map((sp) => ({ ...sp, x: sp.x - ox, y: sp.y - oy, z: sp.z - oz }));
    const res = spawnRealisticTreeField(T, nearGroup, localSpots, opts);
    if (res) {
      let maxR = 18;
      for (let i = 0; i < localSpots.length; i++) {
        maxR = Math.max(maxR, Math.hypot(localSpots[i].x, localSpots[i].y, localSpots[i].z) + 16);
      }
      // Three r149 frustum culling reads object.geometry.boundingSphere transformed by matrixWorld.
      // Give each chunk a shallow geometry sharing the same GPU BufferAttributes + chunk-sized boundingSphere.
      const wrapGeo = (src: THREE.BufferGeometry, cy: number) => {
        const g = new T.BufferGeometry();
        g.attributes = src.attributes;
        if (src.index) g.index = src.index;
        g.groups = src.groups;
        g.boundingSphere = new T.Sphere(new T.Vector3(0, cy, 0), maxR);
        return g;
      };
      res.trunkInst.geometry = wrapGeo(res.trunkInst.geometry, 6);
      res.crownInst.geometry = wrapGeo(res.crownInst.geometry, 10);
      res.collarInst.geometry = wrapGeo(res.collarInst.geometry, 0);
      res.trunkInst.frustumCulled = true;
      res.crownInst.frustumCulled = true;
      res.collarInst.frustumCulled = true;

      // Tier-0 Far Silhouette Impostor (hanya 4 segitiga per pohon!)
      const farInst = new T.InstancedMesh(wrapGeo(pair.silGeo, 7), pair.silMat, localSpots.length);
      for (let i = 0; i < localSpots.length; i++) {
        const sp = localSpots[i];
        const sc = sp.sc ?? 1;
        dummy.position.set(sp.x, sp.y, sp.z);
        dummy.rotation.set(0, sp.rotY || 0, 0);
        dummy.scale.set(sc * 0.96, sc, sc * 0.96);
        dummy.updateMatrix();
        farInst.setMatrixAt(i, dummy.matrix);
        const t = sp.tint ?? 1;
        col.setRGB(baseLeafTint[0] * t * 0.86, baseLeafTint[1] * t * 0.88, baseLeafTint[2] * t * 0.84);
        farInst.setColorAt(i, col);
      }
      farInst.instanceMatrix.needsUpdate = true;
      if (farInst.instanceColor) farInst.instanceColor.needsUpdate = true;
      farInst.userData.noCastShadow = true;
      farInst.receiveShadow = false;
      farInst.frustumCulled = true;
      farInst.visible = false;
      grp.add(farInst);

      parent.add(grp);
      registeredTreeChunks.push({ grp, nearGroup, farInst, radius: maxR });
      out.push({ trunkInst: res.trunkInst, crownInst: res.crownInst, farInst });
    }
  }
  return out;
}

/**
 * Updates all chunked tree LODs around (viewX, viewZ):
 * - <= nearDist: full 3D trunks & lush leaf crowns
 * - nearDist..farDist: 4-triangle dark tree silhouette impostors
 * - > farDist: hidden completely
 */
export function updateTreeLodChunks(viewX: number, viewZ: number, nearDist = 66, farDist = 155) {
  for (let i = registeredTreeChunks.length - 1; i >= 0; i--) {
    const ch = registeredTreeChunks[i];
    if (ch.grp.userData?._disposed) {
      registeredTreeChunks.splice(i, 1);
      continue;
    }
    ch.grp.updateWorldMatrix(true, false);
    ch.grp.getWorldPosition(_lodChunkPos);
    const dist = Math.hypot(_lodChunkPos.x - viewX, _lodChunkPos.z - viewZ) - ch.radius;
    if (dist <= nearDist) {
      ch.nearGroup.visible = true;
      ch.farInst.visible = false;
    } else if (dist <= farDist) {
      ch.nearGroup.visible = false;
      ch.farInst.visible = true;
    } else {
      ch.nearGroup.visible = false;
      ch.farInst.visible = false;
    }
  }
}

/**
 * Reusable single tree factory sharing cached procedural geometries & textures across sectors.
 */
export function createReusableTree(
  T: typeof THREE,
  parent: THREE.Object3D,
  variant: ReusableTreeVariant,
  opts: {
    x?: number;
    y?: number;
    z?: number;
    scale?: number;
    rotY?: number;
    seed?: number;
    barkHex?: number;
    leafHex?: number;
  } = {}
): THREE.Group {
  const x = opts.x ?? 0;
  const y = opts.y ?? 0;
  const z = opts.z ?? 0;
  if (variant === 'banyan') return spawnRealisticBanyanTree(T, parent, x, y, z);
  if (variant === 'shade') return spawnRealisticShadeTree(T, parent, x, y, z, opts.scale ?? 1.0, opts.seed ?? 1);

  const pool = ensureRealisticTreePool(T);
  const pair = getTreePair(pool, variant);
  const grp = new T.Group();
  grp.position.set(x, y, z);
  grp.rotation.y = opts.rotY ?? 0;
  grp.scale.setScalar(opts.scale ?? 1.0);

  const bMat = opts.barkHex !== undefined ? pair.barkMat.clone() : pair.barkMat;
  if (opts.barkHex !== undefined) bMat.color.setHex(opts.barkHex);
  const lMat = opts.leafHex !== undefined ? pair.leafMat.clone() : pair.leafMat;
  if (opts.leafHex !== undefined) lMat.color.setHex(opts.leafHex);

  const collar = new T.Mesh(pool.rootCollarGeo, pool.rootCollarMat);
  const cs = (variant === 'birch' || variant === 'cypress') ? 0.78 : (variant === 'gnarled' ? 1.18 : 1.0);
  collar.scale.set(cs, 0.75, cs);
  collar.userData.noCastShadow = true;
  collar.receiveShadow = false;
  const trunk = new T.Mesh(pair.trunkGeo, bMat);
  const crown = new T.Mesh(pair.crownGeo, lMat);
  crown.userData.noCastShadow = true;
  grp.add(collar, trunk, crown);
  parent.add(grp);
  return grp;
}
