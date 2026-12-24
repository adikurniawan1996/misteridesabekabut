import * as THREE from 'three';
import {
  generateGrassTuftTexture,
  generateSmoothBarkTextures,
  tuneFoliageMaterial,
  createContactShadowMesh,
  getSharedContactShadowGeo,
  getSharedContactShadowMat,
  isMobileDevice,
  mulberry32
} from '../../core/textures';
import {
  addCurvedBranchTube,
  appendGeometry,
  applyTrunkAoVertexColors,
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
  shrubStemGeo: THREE.BufferGeometry;
  compactStemGeo: THREE.BufferGeometry;
  grassTuftGeo: THREE.BufferGeometry;
  bushLeafMat: THREE.Material;
  bushStemMat: THREE.Material;
  grassTuftMat: THREE.Material;
}

let cachedBushPool: RealisticBushPool | null = null;

/**
 * Tekstur ranting bercabang + gerombol daun hutan gelap berujung lancip (dibuat sekali).
 * Palet olive-moss gelap disinkronkan dengan terrainMat & tajuk pohon malam.
 */
function createLeafClusterTexture(size = 256): THREE.DataTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.clearRect(0, 0, size, size);
  const rand = mulberry32(9001);

  // 1. Gambar ranting kayu bercabang (tangkai dalam kartu daun) dari pangkal tengah ke arah daun
  const cx0 = size * 0.5;
  const cy0 = size * 0.68;
  const twigTips: Array<{ x: number; y: number; a: number }> = [];
  for (let b = 0; b < 7; b++) {
    const ang = -Math.PI * 0.5 + (b - 3) * 0.42 + (rand() - 0.5) * 0.18;
    const len = size * (0.24 + rand() * 0.13);
    const mx = cx0 + Math.cos(ang) * len * 0.52;
    const my = cy0 + Math.sin(ang) * len * 0.52;
    const tx = cx0 + Math.cos(ang + (rand() - 0.5) * 0.25) * len;
    const ty = cy0 + Math.sin(ang + (rand() - 0.5) * 0.25) * len;

    ctx.strokeStyle = '#241a12';
    ctx.lineWidth = Math.max(2.2, size * 0.013);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx0, cy0 + size * 0.08);
    ctx.quadraticCurveTo(mx, my, tx, ty);
    ctx.stroke();

    // Ranting anak (sub-tangkai)
    const subAng = ang + (b % 2 === 0 ? 0.48 : -0.48);
    const sx = mx + Math.cos(subAng) * len * 0.46;
    const sy = my + Math.sin(subAng) * len * 0.46;
    ctx.strokeStyle = '#302318';
    ctx.lineWidth = Math.max(1.4, size * 0.008);
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(sx, sy);
    ctx.stroke();

    twigTips.push({ x: tx, y: ty, a: ang }, { x: sx, y: sy, a: subAng }, { x: mx, y: my, a: ang });
  }

  // 2. Gerombol daun olive/lumut gelap (selaras dengan rumput malam & tajuk oak)
  const leaves = 52;
  for (let i = 0; i < leaves; i++) {
    const anchor = twigTips[i % twigTips.length];
    const spread = size * (0.04 + rand() * 0.12);
    const a = anchor.a + (rand() - 0.5) * 1.65;
    const lx = THREE.MathUtils.clamp(anchor.x + Math.cos(a) * spread, size * 0.12, size * 0.88);
    const ly = THREE.MathUtils.clamp(anchor.y + Math.sin(a) * spread, size * 0.12, size * 0.88);
    const len = size * (0.13 + rand() * 0.055);
    const wid = len * (0.44 + rand() * 0.14);
    // Palet sage/lumut doff redup agar menyatu dengan tanah berumput & kabut hutan malam
    const light = 10.5 + (i / leaves) * 8.0 + rand() * 2.5;
    const hue = 86 + rand() * 18;
    const sat = 9 + rand() * 6;

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(a + (rand() - 0.5) * 0.9);

    // Tangkai daun pendek (petiole)
    ctx.strokeStyle = '#2b2016';
    ctx.lineWidth = Math.max(1.0, size * 0.005);
    ctx.beginPath();
    ctx.moveTo(-len * 0.62, 0);
    ctx.lineTo(-len * 0.35, 0);
    ctx.stroke();

    ctx.fillStyle = `hsl(${hue}, ${sat}%, ${light}%)`;
    ctx.beginPath();
    ctx.moveTo(-len / 2, 0);
    ctx.quadraticCurveTo(-len * 0.1, -wid, len / 2, 0);
    ctx.quadraticCurveTo(-len * 0.1, wid, -len / 2, 0);
    ctx.closePath();
    ctx.fill();

    // Tepi gelap tipis & tulang daun tengah redup
    ctx.strokeStyle = `hsla(${hue}, ${sat}%, ${Math.max(8, light - 8)}%, 0.55)`;
    ctx.lineWidth = 0.9;
    ctx.stroke();

    ctx.strokeStyle = `hsla(${hue - 4}, ${sat + 4}%, ${light + 6}%, 0.42)`;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-len * 0.45, 0);
    ctx.lineTo(len * 0.34, 0);
    ctx.stroke();
    ctx.restore();
  }

  // Warnai piksel transparan dengan hijau lumut gelap agar mipmap tepi daun menyatu di kejauhan
  const data = new Uint8Array(ctx.getImageData(0, 0, size, size).data);
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 8) {
      data[i] = 24;
      data[i + 1] = 28;
      data[i + 2] = 21;
    }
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

/**
 * Rangka batang & tangkai kayu 3D bercabang dari tanah masuk ke dalam kubah daun semak.
 */
function buildBushStemGeo(
  seed: number,
  mainStems: number,
  radius: number,
  height: number
): THREE.BufferGeometry {
  const rand = mulberry32(seed);
  const buf: FoliageGeomBuffer = { pos: [], norm: [], uv: [] };

  for (let s = 0; s < mainStems; s++) {
    const ang = (s / mainStems) * Math.PI * 2 + (rand() - 0.5) * 0.45;
    const dx = Math.cos(ang);
    const dz = Math.sin(ang);
    const spread = radius * (0.46 + rand() * 0.28);
    const topY = height * (0.50 + rand() * 0.24);

    const p0 = new THREE.Vector3(dx * 0.05, -0.12, dz * 0.05);
    const p1 = new THREE.Vector3(dx * spread * 0.48, topY * 0.45, dz * spread * 0.48);
    const p2 = new THREE.Vector3(dx * spread, topY, dz * spread);
    addCurvedBranchTube(buf, [p0, p1, p2], [0.044, 0.028, 0.013], 4, 0.65);

    // Cabang ranting sekunder
    const forkAng = ang + (s % 2 === 0 ? 0.58 : -0.58);
    const fx = Math.cos(forkAng);
    const fz = Math.sin(forkAng);
    const fEnd = new THREE.Vector3(
      p1.x + fx * spread * 0.45,
      topY * (0.78 + rand() * 0.2),
      p1.z + fz * spread * 0.45
    );
    addCurvedBranchTube(buf, [p1, fEnd], [0.024, 0.010], 3, 0.7);
  }

  return applyTrunkAoVertexColors(buf);
}

/**
 * Kubah semak dari banyak kartu daun kecil dengan AO (bayangan dalam) kuat di pangkal & inti.
 */
function buildBushGeo(
  seed: number,
  cards: number,
  radius: number,
  height: number,
  cardSize: number
): THREE.BufferGeometry {
  const rand = mulberry32(seed);
  const pos: number[] = [];
  const norm: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const index: number[] = [];

  const Z = new THREE.Vector3(0, 0, 1);
  const dir = new THREE.Vector3();
  const face = new THREE.Vector3();
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const roll = new THREE.Quaternion();
  const corners = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];

  for (let i = 0; i < cards; i++) {
    const inner = i % 4 === 0;
    const dy = -0.22 + 1.22 * ((i + 0.5) / cards);
    const ring = Math.sqrt(Math.max(0, 1 - dy * dy));
    const ang = i * 2.39996 + rand() * 0.5;
    dir.set(Math.cos(ang) * ring, dy, Math.sin(ang) * ring);

    const depth = inner ? 0.26 + rand() * 0.28 : 0.68 + rand() * 0.32;
    center.set(
      dir.x * radius * depth,
      height * 0.26 + dir.y * height * 0.58 * depth,
      dir.z * radius * depth
    );

    face.set(
      dir.x + (rand() - 0.5) * 1.1,
      dir.y + (rand() - 0.5) * 1.1 + 0.25,
      dir.z + (rand() - 0.5) * 1.1
    ).normalize();
    q.setFromUnitVectors(Z, face);
    roll.setFromAxisAngle(face, rand() * Math.PI * 2);
    q.premultiply(roll);

    const s = cardSize * (0.8 + rand() * 0.4);
    const shade = (inner ? 0.56 : 0.96) * (0.88 + rand() * 0.20);
    const base = pos.length / 3;

    for (const [cx, cy] of corners) {
      v.set(cx * s, cy * s, 0).applyQuaternion(q).add(center);
      pos.push(v.x, v.y, v.z);
      n.set(v.x / radius, (v.y - height * 0.2) / height, v.z / radius).normalize();
      n.y += 0.42;
      n.normalize();
      norm.push(n.x, n.y, n.z);
      uv.push(cx + 0.5, cy + 0.5);
      const h = THREE.MathUtils.clamp(v.y / height, 0, 1);
      const radN = THREE.MathUtils.clamp(Math.hypot(v.x, v.z) / radius, 0, 1);
      const ao = (0.36 + h * 0.52 + radN * 0.14) * shade;
      col.push(ao * 0.95, ao * 1.0, ao * 0.88);
    }

    // Single-sided geometry + tuneFoliageMaterial (side: DoubleSide) = 2x lebih ringan di GPU!
    const [a, b, c, d] = [base, base + 1, base + 2, base + 3];
    index.push(a, b, c, a, c, d);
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

/** Semak besar (hutan & tempat sembunyi). */
export function createShrubGeo(mobile = isMobileDevice): THREE.BufferGeometry {
  return buildBushGeo(3131, mobile ? 26 : 38, 0.95, 1.18, mobile ? 0.78 : 0.68);
}

/** Semak kecil untuk mobile & pinggiran sektor. */
export function createCompactBushGeo(mobile = isMobileDevice): THREE.BufferGeometry {
  return buildBushGeo(4177, mobile ? 16 : 24, 0.58, 0.78, mobile ? 0.56 : 0.50);
}

/** Rangka tangkai kayu untuk semak besar & kecil. */
export function createShrubStemGeo(mobile = isMobileDevice): THREE.BufferGeometry {
  return buildBushStemGeo(5151, mobile ? 5 : 7, 0.88, 1.05);
}

export function createCompactBushStemGeo(mobile = isMobileDevice): THREE.BufferGeometry {
  return buildBushStemGeo(6161, mobile ? 4 : 5, 0.52, 0.70);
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
 * Singleton pool of shared bush geometries, woody stems, & PBR-matched materials.
 */
export function ensureRealisticBushPool(T: typeof THREE = THREE, mobile = isMobileDevice): RealisticBushPool {
  if (cachedBushPool) return cachedBushPool;

  // MeshLambertMaterial + tuneFoliageMaterial jauh lebih ringan di GPU HP/laptop & tidak abu-abu kusam
  const bushLeafMat = tuneFoliageMaterial(
    new T.MeshLambertMaterial({
      map: createLeafClusterTexture(mobile ? 128 : 256),
      color: 0xc2c4b4,
      alphaTest: 0.40,
      side: T.DoubleSide,
      vertexColors: true
    })
  );

  const bark = generateSmoothBarkTextures(128, false, 2);
  const bushStemMat = new T.MeshLambertMaterial({
    map: bark.map,
    color: 0x767066,
    vertexColors: true
  });

  const grassTex = generateGrassTuftTexture(256, 4);
  const grassTuftMat = tuneFoliageMaterial(
    new T.MeshLambertMaterial({
      map: grassTex,
      color: 0x909480,
      vertexColors: true
    })
  );
  bushLeafMat.userData.sharedPool = true;
  bushStemMat.userData.sharedPool = true;
  grassTuftMat.userData.sharedPool = true;

  cachedBushPool = {
    shrubGeo: createShrubGeo(mobile),
    compactBushGeo: createCompactBushGeo(mobile),
    shrubStemGeo: createShrubStemGeo(mobile),
    compactStemGeo: createCompactBushStemGeo(mobile),
    grassTuftGeo: createGrassTuftGeo(),
    bushLeafMat,
    bushStemMat,
    grassTuftMat
  };
  return cachedBushPool;
}

function finalizeInstancedBounds(im: THREE.InstancedMesh, count: number) {
  if (typeof (im as any).computeBoundingSphere === 'function') {
    (im as any).computeBoundingSphere();
  } else if (count > 1) {
    im.frustumCulled = false;
  }
}

/**
 * Spawns an entire field of bushes with 3D woody stems & ground contact shadows via InstancedMesh.
 */
export function spawnRealisticBushField(
  T: typeof THREE,
  parent: THREE.Object3D,
  spots: BushSpot[],
  opts: {
    compact?: boolean;
    withStems?: boolean;
    contactShadow?: boolean;
    baseTint?: [number, number, number];
    geoOverride?: THREE.BufferGeometry;
    matOverride?: THREE.Material;
  } = {}
): THREE.InstancedMesh | null {
  if (!spots || spots.length === 0) return null;
  const pool = ensureRealisticBushPool(T);
  const isCompact = opts.compact !== false;
  const geo = opts.geoOverride || (isCompact ? pool.compactBushGeo : pool.shrubGeo);
  const isBushGeo = !opts.geoOverride || geo === pool.shrubGeo || geo === pool.compactBushGeo;
  const mat = opts.matOverride || pool.bushLeafMat;
  const baseTint = opts.baseTint || [0.64, 0.72, 0.60];

  const im = new T.InstancedMesh(geo, mat, spots.length);
  const wantStems = opts.withStems ?? isBushGeo;
  const stemGeo = geo === pool.shrubGeo ? pool.shrubStemGeo : pool.compactStemGeo;
  const stemIm = wantStems ? new T.InstancedMesh(stemGeo, pool.bushStemMat, spots.length) : null;

  const dummy = new T.Object3D();
  const col = new T.Color();
  const stemCol = new T.Color();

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

    if (stemIm) {
      stemIm.setMatrixAt(i, dummy.matrix);
      stemCol.setRGB(0.76 * t, 0.72 * t, 0.66 * t);
      stemIm.setColorAt(i, stemCol);
    }
  }
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  finalizeInstancedBounds(im, spots.length);
  im.userData.noCastShadow = true;
  im.receiveShadow = true;
  parent.add(im);

  if (stemIm) {
    stemIm.instanceMatrix.needsUpdate = true;
    if (stemIm.instanceColor) stemIm.instanceColor.needsUpdate = true;
    finalizeInstancedBounds(stemIm, spots.length);
    stemIm.userData.noCastShadow = true;
    stemIm.receiveShadow = true;
    parent.add(stemIm);
  }

  const wantShadow = opts.contactShadow ?? isBushGeo;
  if (wantShadow) {
    const csInst = new T.InstancedMesh(getSharedContactShadowGeo(), getSharedContactShadowMat(), spots.length);
    const baseRadius = geo === pool.shrubGeo ? 1.85 : 1.22;
    for (let i = 0; i < spots.length; i++) {
      const sp = spots[i];
      const w = Math.max(sp.sx ?? 1, sp.sz ?? 1) * baseRadius;
      dummy.position.set(sp.x, sp.y + 0.035, sp.z);
      dummy.rotation.set(0, sp.rotY || 0, 0);
      dummy.scale.set(w, 1, w);
      dummy.updateMatrix();
      csInst.setMatrixAt(i, dummy.matrix);
    }
    csInst.instanceMatrix.needsUpdate = true;
    finalizeInstancedBounds(csInst, spots.length);
    csInst.userData.noCastShadow = true;
    parent.add(csInst);
  }

  return im;
}

/**
 * Creates a single reusable hiding bush mesh (with 3D woody stems & ground contact shadow attached).
 */
export function createReusableHidingBush(
  T: typeof THREE = THREE,
  opts: { compact?: boolean; scale?: [number, number, number]; rotY?: number; matOverride?: THREE.Material } = {}
): THREE.Mesh {
  const pool = ensureRealisticBushPool(T);
  const geo = opts.compact ? pool.compactBushGeo : pool.shrubGeo;
  const stemGeo = opts.compact ? pool.compactStemGeo : pool.shrubStemGeo;
  const bush = new T.Mesh(geo, opts.matOverride || pool.bushLeafMat);
  const sc = opts.scale || [1.25, 1.12, 1.25];
  bush.scale.set(sc[0], sc[1], sc[2]);
  bush.rotation.y = opts.rotY || 0;
  bush.userData.noCastShadow = true;
  bush.receiveShadow = true;

  const stems = new T.Mesh(stemGeo, pool.bushStemMat);
  stems.userData.noCastShadow = true;
  stems.receiveShadow = true;
  bush.add(stems);

  const cs = createContactShadowMesh(1.92, 1.92, 0.74, 0.10);
  bush.add(cs);

  return bush;
}
