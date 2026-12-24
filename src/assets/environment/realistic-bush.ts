import * as THREE from 'three';
import {
  generateLeafSprayTexture,
  generateGrassTuftTexture,
  tuneFoliageMaterial,
  getSharedContactShadowGeo,
  getSharedContactShadowMat,
  isMobileDevice,
  mulberry32
} from '../../core/textures';
import {
  appendGeometry,
  addRadiallyAnchoredSpray,
  buildVolumetricCrownGeo,
  type FoliageGeomBuffer
} from './foliage-primitives';

export interface BushSpot {
  x: number;
  y: number;
  z: number;
  rotY?: number;
  sx?: number;
  sy?: number;
  sz?: number;
  tint?: number;
}

export interface RealisticBushPool {
  shrubGeo: THREE.BufferGeometry;
  compactBushGeo: THREE.BufferGeometry;
  grassTuftGeo: THREE.BufferGeometry;
  bushLeafMat: THREE.Material;
  grassTuftMat: THREE.Material;
}

let cachedBushPool: RealisticBushPool | null = null;

/**
 * Lightweight crossed organic volumetric shrub geometry (reusable across forest & sectors).
 */
export function createShrubGeo(mobile = isMobileDevice): THREE.BufferGeometry {
  const buf: FoliageGeomBuffer = { pos: [], norm: [], uv: [] };
  const rand = mulberry32(3131);
  const count = mobile ? 7 : 9;
  for (let i = 0; i < count; i++) {
    const isTop = i < 1;
    const ang = (i / Math.max(1, count - 1)) * Math.PI * 2 + rand() * 0.5;
    const dx = isTop ? 0.08 : Math.cos(ang);
    const dz = isTop ? 0.08 : Math.sin(ang);
    const elev = isTop ? 0.94 : (i % 2 === 0 ? 0.36 : 0.64);
    const sz = isTop ? 1.25 : 1.16 + rand() * 0.38;
    addRadiallyAnchoredSpray(buf, dx * 0.14, 0.08 + elev * 0.18, dz * 0.14, sz, rand, dx, elev, dz, 1.02, 0.22, i < 3);
  }
  return buildVolumetricCrownGeo(buf, 0, 0.62, 0, 1.25, 0.98, 0.35, 0.44, 0.86);
}

/**
 * Ultra-light compact bush geometry for mobile & dense sector borders.
 */
export function createCompactBushGeo(mobile = isMobileDevice): THREE.BufferGeometry {
  const buf: FoliageGeomBuffer = { pos: [], norm: [], uv: [] };
  const rand = mulberry32(4177);
  const count = mobile ? 6 : 8;
  for (let i = 0; i < count; i++) {
    const isTop = i < 1;
    const ang = (i / Math.max(1, count - 1)) * Math.PI * 2 + rand() * 0.55;
    const dx = isTop ? 0.06 : Math.cos(ang);
    const dz = isTop ? 0.06 : Math.sin(ang);
    const elev = isTop ? 0.92 : (i % 2 === 0 ? 0.34 : 0.62);
    const sz = isTop ? 0.72 : 0.66 + rand() * 0.22;
    addRadiallyAnchoredSpray(buf, dx * 0.09, 0.04 + elev * 0.12, dz * 0.09, sz, rand, dx, elev, dz, 1.02, 0.22, i < 3);
  }
  return buildVolumetricCrownGeo(buf, 0, 0.42, 0, 0.72, 0.58, 0.35, 0.46, 0.86);
}

/**
 * Lightweight 4-blade radial grass tuft geometry (16 triangles total) with root-to-tip AO.
 */
export function createGrassTuftGeo(): THREE.BufferGeometry {
  const buf: FoliageGeomBuffer = { pos: [], norm: [], uv: [] };
  const rand = mulberry32(712);
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + (rand() - 0.5) * 0.35;
    const h = 0.72 + rand() * 0.24;
    const w = 0.80 + rand() * 0.22;
    const g = new THREE.PlaneGeometry(w, h, 1, 2);
    const sp = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < sp.count; k++) {
      let x = sp.getX(k);
      const y = sp.getY(k);
      const dist = y / h + 0.5;
      x *= 1.0 - dist * 0.28;
      const lean = dist * dist * 0.24;
      sp.setXYZ(k, x, y + h * 0.42, lean);
    }
    g.rotateY(ang);
    g.computeVertexNormals();
    appendGeometry(buf, g);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
  const vertCount = buf.pos.length / 3;
  const upNorm = new Float32Array(buf.norm.length);
  const vCols = new Float32Array(vertCount * 3);
  for (let vi = 0; vi < vertCount; vi++) {
    const ni = vi * 3;
    const py = buf.pos[ni + 1];
    const hFrac = Math.max(0, Math.min(1, py / 0.85));
    const ao = 0.28 + hFrac * 0.74;
    vCols[ni] = ao * 0.94;
    vCols[ni + 1] = ao * 1.04;
    vCols[ni + 2] = ao * 0.82;
    upNorm[ni] = 0;
    upNorm[ni + 1] = 1;
    upNorm[ni + 2] = 0;
  }
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(upNorm, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(vCols, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
  return geo;
}

/**
 * Singleton pool of shared bush geometries & alpha-cutout textures (zero duplicate GPU allocations).
 */
export function ensureRealisticBushPool(T: typeof THREE = THREE, mobile = isMobileDevice): RealisticBushPool {
  if (cachedBushPool) return cachedBushPool;

  const bushTex = generateLeafSprayTexture(256, 'oak', 4);
  const bushLeafMat = tuneFoliageMaterial(
    new T.MeshLambertMaterial({
      map: bushTex,
      color: 0xffffff,
      vertexColors: true
    })
  );

  const grassTex = generateGrassTuftTexture(256, 4);
  const grassTuftMat = tuneFoliageMaterial(
    new T.MeshLambertMaterial({
      map: grassTex,
      color: 0xffffff,
      vertexColors: true
    })
  );

  cachedBushPool = {
    shrubGeo: createShrubGeo(mobile),
    compactBushGeo: createCompactBushGeo(mobile),
    grassTuftGeo: createGrassTuftGeo(),
    bushLeafMat,
    grassTuftMat
  };
  return cachedBushPool;
}

/**
 * Spawns an entire field of bushes in ONE lightweight InstancedMesh draw call.
 */
export function spawnRealisticBushField(
  T: typeof THREE,
  parent: THREE.Object3D,
  spots: BushSpot[],
  opts: {
    compact?: boolean;
    contactShadow?: boolean;
    baseTint?: [number, number, number];
    geoOverride?: THREE.BufferGeometry;
    matOverride?: THREE.Material;
  } = {}
): THREE.InstancedMesh | null {
  if (!spots || spots.length === 0) return null;
  const pool = ensureRealisticBushPool(T);
  const geo = opts.geoOverride || (opts.compact !== false ? pool.compactBushGeo : pool.shrubGeo);
  const mat = opts.matOverride || pool.bushLeafMat;
  const baseTint = opts.baseTint || [0.64, 0.74, 0.52];

  const im = new T.InstancedMesh(geo, mat, spots.length);
  const dummy = new T.Object3D();
  const col = new T.Color();

  for (let i = 0; i < spots.length; i++) {
    const sp = spots[i];
    dummy.position.set(sp.x, sp.y, sp.z);
    dummy.rotation.set(0, sp.rotY || 0, 0);
    dummy.scale.set(sp.sx ?? 1, sp.sy ?? 1, sp.sz ?? 1);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
    const t = sp.tint ?? 1;
    col.setRGB(baseTint[0] * t, baseTint[1] * t, baseTint[2] * t);
    im.setColorAt(i, col);
  }
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.userData.noCastShadow = true;
  im.receiveShadow = true;
  parent.add(im);

  if (opts.contactShadow) {
    const csInst = new T.InstancedMesh(getSharedContactShadowGeo(), getSharedContactShadowMat(), spots.length);
    for (let i = 0; i < spots.length; i++) {
      const sp = spots[i];
      const w = Math.max(sp.sx ?? 1, sp.sz ?? 1) * 1.35;
      dummy.position.set(sp.x, sp.y + 0.04, sp.z);
      dummy.rotation.set(0, sp.rotY || 0, 0);
      dummy.scale.set(w, 1, w);
      dummy.updateMatrix();
      csInst.setMatrixAt(i, dummy.matrix);
    }
    csInst.instanceMatrix.needsUpdate = true;
    csInst.userData.noCastShadow = true;
    parent.add(csInst);
  }

  return im;
}

/**
 * Creates a single reusable hiding bush mesh sharing cached geometries/materials.
 */
export function createReusableHidingBush(
  T: typeof THREE = THREE,
  opts: { compact?: boolean; scale?: [number, number, number]; rotY?: number; matOverride?: THREE.Material } = {}
): THREE.Mesh {
  const pool = ensureRealisticBushPool(T);
  const geo = opts.compact ? pool.compactBushGeo : pool.shrubGeo;
  const bush = new T.Mesh(geo, opts.matOverride || pool.bushLeafMat);
  const sc = opts.scale || [1.25, 1.12, 1.25];
  bush.scale.set(sc[0], sc[1], sc[2]);
  bush.rotation.y = opts.rotY || 0;
  bush.userData.noCastShadow = true;
  bush.receiveShadow = true;
  return bush;
}
