import * as THREE from 'three';
import {
  generateSmoothBarkTextures,
  generateBirchBarkTextures,
  generateLeafSprayTexture,
  tuneFoliageMaterial,
  isMobileDevice,
  mulberry32
} from '../../core/textures';
import {
  addCurvedBranchTube,
  addRadiallyAnchoredSpray,
  applyTrunkAoVertexColors,
  buildVolumetricCrownGeo,
  type FoliageGeomBuffer
} from './foliage-primitives';
import { spawnRealisticShadeTree, spawnRealisticBanyanTree } from './realistic-foliage';

export type ReusableTreeVariant = 'oak' | 'pine' | 'birch' | 'umbrella' | 'shade' | 'banyan';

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
  oakBarkMat: THREE.MeshLambertMaterial;
  pineBarkMat: THREE.MeshLambertMaterial;
  birchBarkMat: THREE.MeshLambertMaterial;
  broadleafLeafMat: THREE.MeshLambertMaterial;
  pineLeafMat: THREE.MeshLambertMaterial;
}

let cachedTreePool: RealisticTreePool | null = null;

export function createForkedTrunkGeo(): THREE.BufferGeometry {
  const buf: FoliageGeomBuffer = { pos: [], norm: [], uv: [] };
  addCurvedBranchTube(buf, [
    new THREE.Vector3(0.02, -0.78, -0.02),
    new THREE.Vector3(0.0, 0.45, 0.0),
    new THREE.Vector3(0.11, 3.0, 0.03),
    new THREE.Vector3(0.06, 6.2, 0.02)
  ], [0.84, 0.56, 0.40, 0.25], 5, 0.42);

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
  const buf: FoliageGeomBuffer = { pos: [], norm: [], uv: [] };
  const rand = mulberry32(4242);
  const lobes = [
    { x: 2.5, y: 9.4, z: 1.7, rad: 2.35, sprays: mobile ? 3 : 4 },
    { x: -2.4, y: 9.9, z: 1.8, rad: 2.25, sprays: mobile ? 3 : 4 },
    { x: -2.6, y: 10.3, z: -1.9, rad: 2.30, sprays: mobile ? 3 : 4 },
    { x: 2.3, y: 10.8, z: -2.0, rad: 2.20, sprays: mobile ? 3 : 4 },
    { x: -0.1, y: 12.6, z: 0.1, rad: 2.75, sprays: mobile ? 4 : 5 }
  ];
  for (const lb of lobes) {
    for (let i = 0; i < lb.sprays; i++) {
      const ang = (i / lb.sprays) * Math.PI * 2 + rand() * 0.7;
      const elev = i === 0 ? 0.75 : 0.15 + rand() * 0.55;
      const dx = Math.cos(ang), dz = Math.sin(ang);
      const r = i === 0 ? 0.25 : 0.35 + rand() * 0.75;
      const px = lb.x + dx * r * 0.8;
      const py = lb.y + (elev - 0.35) * lb.rad * 0.55;
      const pz = lb.z + dz * r * 0.8;
      const sz = 2.2 + rand() * 0.95;
      addRadiallyAnchoredSpray(buf, px, py, pz, sz, rand, dx, 0.38 + elev * 0.55, dz, 1.02, 0.20, i < 3);
    }
  }
  return buildVolumetricCrownGeo(buf, 0, 10.6, 0, 4.9, 3.8, 0.32, 0.42, 0.86);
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
  const buf: FoliageGeomBuffer = { pos: [], norm: [], uv: [] };
  const rand = mulberry32(808);
  const tiers = [
    { y: 4.5, count: 4, sz: 3.10, dy: -0.02 },
    { y: 6.4, count: 4, sz: 2.85, dy: 0.04 },
    { y: 8.3, count: 4, sz: 2.55, dy: 0.10 },
    { y: 10.2, count: 4, sz: 2.25, dy: 0.16 },
    { y: 12.1, count: 3, sz: 1.95, dy: 0.24 },
    { y: 14.0, count: 3, sz: 1.65, dy: 0.34 },
    { y: 15.8, count: 3, sz: 1.32, dy: 0.52 }
  ];
  for (let ti = 0; ti < tiers.length; ti++) {
    const tier = tiers[ti];
    const bCount = mobile && ti < 4 ? tier.count - 1 : tier.count;
    for (let b = 0; b < bCount; b++) {
      const ang = (b / bCount) * Math.PI * 2 + ti * 0.78 + (rand() - 0.5) * 0.28;
      const dx = Math.sin(ang), dz = Math.cos(ang);
      addRadiallyAnchoredSpray(buf, dx * 0.20, tier.y + (rand() - 0.5) * 0.24, dz * 0.20, tier.sz * 0.94, rand, dx, tier.dy + (rand() - 0.5) * 0.08, dz, 1.08, 0.24, ti < 4);
    }
  }
  addRadiallyAnchoredSpray(buf, 0, 16.8, 0, 1.25, rand, 0.08, 1.0, 0.08, 1.35, 0.08, true);
  return buildVolumetricCrownGeo(buf, 0, 10.6, 0, 3.6, 7.2, 0.24, 0.40, 0.85);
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
  const buf: FoliageGeomBuffer = { pos: [], norm: [], uv: [] };
  const rand = mulberry32(6161);
  const count = mobile ? 13 : 16;
  for (let i = 0; i < count; i++) {
    const hNorm = (i + 0.4) / count;
    const env = Math.sin(hNorm * Math.PI);
    const r = (0.25 + rand() * 0.75) * (0.45 + env * 1.25);
    const ang = i * 2.39996 + rand() * 0.5;
    const dx = Math.cos(ang), dz = Math.sin(ang);
    const py = 7.4 + hNorm * 7.8;
    const sz = 1.65 + env * 0.75 + rand() * 0.45;
    addRadiallyAnchoredSpray(buf, dx * r * 0.55, py, dz * r * 0.55, sz, rand, dx, 0.42 + (1 - hNorm) * 0.15, dz, 1.05, 0.22, i < count - 5);
  }
  return buildVolumetricCrownGeo(buf, 0, 11.6, 0, 2.8, 4.6, 0.28, 0.44, 0.86);
}

export function createUmbrellaTrunkGeo(): THREE.BufferGeometry {
  const buf: FoliageGeomBuffer = { pos: [], norm: [], uv: [] };
  addCurvedBranchTube(buf, [
    new THREE.Vector3(0, -0.78, 0),
    new THREE.Vector3(0.05, 0.5, 0.02),
    new THREE.Vector3(0.28, 3.2, -0.06),
    new THREE.Vector3(0.18, 6.2, 0.04)
  ], [0.76, 0.52, 0.40, 0.29], 5, 0.42);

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
  const buf: FoliageGeomBuffer = { pos: [], norm: [], uv: [] };
  const rand = mulberry32(9393);
  const count = mobile ? 14 : 18;
  for (let i = 0; i < count; i++) {
    const rNorm = Math.sqrt((i + 0.4) / count);
    const r = rNorm * 4.2;
    const ang = i * 2.39996 + rand() * 0.4;
    const dx = Math.cos(ang), dz = Math.sin(ang);
    const domeY = 12.6 - rNorm * rNorm * 2.3 + (rand() - 0.5) * 0.7;
    const sz = 2.25 + (1 - rNorm * 0.25) * 0.90 + rand() * 0.45;
    addRadiallyAnchoredSpray(buf, dx * r * 0.68, domeY - 0.35, dz * r * 0.68, sz, rand, dx * 0.72, 0.65 - rNorm * 0.25, dz * 0.72, 0.96, 0.24, true);
  }
  return buildVolumetricCrownGeo(buf, 0, 11.3, 0, 5.4, 2.7, 0.36, 0.42, 0.86);
}

/**
 * Singleton pool of shared procedural tree geometries & materials (reusable, ultra-lightweight).
 */
export function ensureRealisticTreePool(T: typeof THREE = THREE, mobile = isMobileDevice): RealisticTreePool {
  if (cachedTreePool) return cachedTreePool;

  const oakBark = generateSmoothBarkTextures(256, false, 4);
  const pineBark = generateSmoothBarkTextures(256, true, 4);
  const birchBark = generateBirchBarkTextures(256, 4);

  const oakBarkMat = new T.MeshLambertMaterial({ map: oakBark.map, color: 0x3f3327, vertexColors: true });
  const pineBarkMat = new T.MeshLambertMaterial({ map: pineBark.map, color: 0x35251b, vertexColors: true });
  const birchBarkMat = new T.MeshLambertMaterial({ map: birchBark.map, color: 0xd8d3c8, vertexColors: true });

  const oakLeafTex = generateLeafSprayTexture(256, 'oak', 4);
  const pineLeafTex = generateLeafSprayTexture(256, 'pine', 4);
  const broadleafLeafMat = tuneFoliageMaterial(
    new T.MeshLambertMaterial({ map: oakLeafTex, color: 0xffffff, vertexColors: true })
  );
  const pineLeafMat = tuneFoliageMaterial(
    new T.MeshLambertMaterial({ map: pineLeafTex, color: 0xffffff, vertexColors: true })
  );

  cachedTreePool = {
    forkedTrunkGeo: createForkedTrunkGeo(),
    broadleafCrownGeo: createBroadleafCrownGeo(mobile),
    pineTrunkGeo: createPineTrunkGeo(),
    pineCrownGeo: createPineCrownGeo(mobile),
    birchTrunkGeo: createBirchTrunkGeo(),
    birchCrownGeo: createBirchCrownGeo(mobile),
    umbrellaTrunkGeo: createUmbrellaTrunkGeo(),
    umbrellaCrownGeo: createUmbrellaCrownGeo(mobile),
    oakBarkMat,
    pineBarkMat,
    birchBarkMat,
    broadleafLeafMat,
    pineLeafMat
  };
  return cachedTreePool;
}

function getTreePair(pool: RealisticTreePool, variant: 'oak' | 'pine' | 'birch' | 'umbrella') {
  if (variant === 'pine') return { trunkGeo: pool.pineTrunkGeo, crownGeo: pool.pineCrownGeo, barkMat: pool.pineBarkMat, leafMat: pool.pineLeafMat };
  if (variant === 'birch') return { trunkGeo: pool.birchTrunkGeo, crownGeo: pool.birchCrownGeo, barkMat: pool.birchBarkMat, leafMat: pool.broadleafLeafMat };
  if (variant === 'umbrella') return { trunkGeo: pool.umbrellaTrunkGeo, crownGeo: pool.umbrellaCrownGeo, barkMat: pool.oakBarkMat, leafMat: pool.broadleafLeafMat };
  return { trunkGeo: pool.forkedTrunkGeo, crownGeo: pool.broadleafCrownGeo, barkMat: pool.oakBarkMat, leafMat: pool.broadleafLeafMat };
}

/**
 * Spawns an entire group of trees in TWO InstancedMesh draw calls (trunk + alpha-cutout crown).
 */
export function spawnRealisticTreeField(
  T: typeof THREE,
  parent: THREE.Object3D,
  spots: TreeSpot[],
  opts: {
    variant?: 'oak' | 'pine' | 'birch' | 'umbrella';
    baseLeafTint?: [number, number, number];
    trunkMatOverride?: THREE.Material;
    leafMatOverride?: THREE.Material;
    castTrunkShadow?: boolean;
  } = {}
) {
  if (!spots || spots.length === 0) return null;
  const pool = ensureRealisticTreePool(T);
  const pair = getTreePair(pool, opts.variant || 'oak');
  const baseLeafTint = opts.baseLeafTint || [0.84, 0.96, 0.74];

  const tIm = new T.InstancedMesh(pair.trunkGeo, opts.trunkMatOverride || pair.barkMat, spots.length);
  const lIm = new T.InstancedMesh(pair.crownGeo, opts.leafMatOverride || pair.leafMat, spots.length);
  const dummy = new T.Object3D();
  const col = new T.Color();

  for (let i = 0; i < spots.length; i++) {
    const sp = spots[i];
    const sc = sp.sc ?? 1;
    dummy.position.set(sp.x, sp.y, sp.z);
    dummy.rotation.set(0, sp.rotY || 0, 0);
    dummy.scale.set(sc * 0.96, sc, sc * 0.96);
    dummy.updateMatrix();
    tIm.setMatrixAt(i, dummy.matrix);
    lIm.setMatrixAt(i, dummy.matrix);

    const t = sp.tint ?? 1;
    col.setRGB(0.95 * t, 0.93 * t, 0.90 * t);
    tIm.setColorAt(i, col);
    col.setRGB(baseLeafTint[0] * t, baseLeafTint[1] * t, baseLeafTint[2] * t);
    lIm.setColorAt(i, col);
  }
  tIm.instanceMatrix.needsUpdate = true;
  lIm.instanceMatrix.needsUpdate = true;
  if (tIm.instanceColor) tIm.instanceColor.needsUpdate = true;
  if (lIm.instanceColor) lIm.instanceColor.needsUpdate = true;
  if (!opts.castTrunkShadow) tIm.userData.noCastShadow = true;
  lIm.userData.noCastShadow = true;
  tIm.receiveShadow = true;
  lIm.receiveShadow = true;
  parent.add(tIm, lIm);
  return { trunkInst: tIm, crownInst: lIm };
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

  const trunk = new T.Mesh(pair.trunkGeo, bMat);
  const crown = new T.Mesh(pair.crownGeo, lMat);
  crown.userData.noCastShadow = true;
  grp.add(trunk, crown);
  parent.add(grp);
  return grp;
}
