import type * as THREE from 'three';
import { addCurvedBranchTube, applyTrunkAoVertexColors, type FoliageGeomBuffer } from './foliage-primitives';
import { createContactShadowMesh } from '../../core/textures';

export interface GrassSpot {
  x: number;
  y: number;
  z: number;
  rotY?: number;
  sx?: number;
  sy?: number;
  sz?: number;
  tint?: number;
}

export interface RealisticFoliagePool {
  grassMat: THREE.MeshStandardMaterial;
  grassGeo: THREE.BufferGeometry;
  treeLeafMat: THREE.MeshStandardMaterial;
  treeLeafGeo: THREE.BufferGeometry;
  banyanLeafMat: THREE.MeshStandardMaterial;
  banyanLeafGeo: THREE.BufferGeometry;
  barkMat: THREE.MeshStandardMaterial;
}

let cachedFoliagePool: RealisticFoliagePool | null = null;

function pr(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Generates shared PBR textures & organic non-boxy geometries for reusable trees,
 * banyan canopies, and wild grass/ilalang tufts across sectors & modular buildings.
 */
export function ensureRealisticFoliagePool(T: typeof THREE): RealisticFoliagePool {
  if (cachedFoliagePool) return cachedFoliagePool;

  // 1. Alpha-Cutout Wild Grass / Ilalang Texture (256x256 RGBA, feathery individual tapering blades)
  const makeGrassTex = () => {
    const sz = 256;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, sz, sz);

    for (let i = 0; i < 24; i++) {
      const bx = 26 + (i / 23) * (sz - 52) + (pr(i * 17) - 0.5) * 14;
      const h = 115 + pr(i * 31) * 122;
      const sway = (pr(i * 47) - 0.5) * 68;
      const bw = 4.5 + pr(i * 61) * 4.5;
      const tone = pr(i * 73);
      const gr = ctx.createLinearGradient(bx, sz, bx + sway, sz - h);
      gr.addColorStop(0, '#182112');
      gr.addColorStop(0.55, tone > 0.5 ? '#2c3d20' : '#24331a');
      gr.addColorStop(1, tone > 0.72 ? '#4d5731' : '#374828');

      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.moveTo(bx - bw, sz);
      ctx.quadraticCurveTo(bx + sway * 0.4 - bw * 0.4, sz - h * 0.55, bx + sway, sz - h);
      ctx.quadraticCurveTo(bx + sway * 0.4 + bw * 0.4, sz - h * 0.55, bx + bw, sz);
      ctx.closePath();
      ctx.fill();
    }
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    return new T.MeshStandardMaterial({
      map,
      alphaTest: 0.36,
      side: T.DoubleSide,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.015
    });
  };

  // Organic 3-plane crossed tuft geometry tilted outward so blades bend gracefully (NEVER a flat box!)
  const makeCrossedTuftGeo = () => {
    const pos: number[] = [];
    const norm: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const planes = 3;
    for (let p = 0; p < planes; p++) {
      const ang = (p / planes) * Math.PI + (p === 1 ? 0.22 : -0.14);
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const hw = 0.55, h = 0.95;
      const tipLeanX = sa * 0.12, tipLeanZ = -ca * 0.12;
      const baseV = p * 4;
      const pts = [
        [-hw * ca, 0, -hw * sa],
        [hw * ca, 0, hw * sa],
        [hw * ca * 1.15 + tipLeanX, h, hw * sa * 1.15 + tipLeanZ],
        [-hw * ca * 1.15 + tipLeanX, h, -hw * sa * 1.15 + tipLeanZ]
      ];
      const uvs = [[0, 0], [1, 0], [1, 1], [0, 1]];
      for (let k = 0; k < 4; k++) {
        pos.push(pts[k][0], pts[k][1], pts[k][2]);
        norm.push(0, 1, 0);
        uv.push(uvs[k][0], uvs[k][1]);
      }
      idx.push(baseV, baseV + 1, baseV + 2, baseV, baseV + 2, baseV + 3);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    return geo;
  };

  // Alpha-cutout branching Tropical Leaf Spray texture + crossed 3D leaf rosette geometry (NO square cards!)
  const makeLeafClusterMat = (leafColors: [string, string, string]) => {
    const sz = 256;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, sz, sz);

    // Subtle organic woody twigs
    ctx.strokeStyle = '#261e16';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(128, 224); ctx.quadraticCurveTo(122, 142, 128, 54);
    ctx.moveTo(126, 165); ctx.quadraticCurveTo(85, 138, 48, 102);
    ctx.moveTo(128, 145); ctx.quadraticCurveTo(175, 120, 208, 86);
    ctx.moveTo(126, 102); ctx.quadraticCurveTo(96, 70, 74, 40);
    ctx.stroke();

    // Irregular organic leaf rosette (dense center + tapered pointed leaves breaking up silhouette)
    for (let i = 0; i < 115; i++) {
      const a = pr(i * 19) * Math.PI * 2;
      const dist = 10 + Math.pow(pr(i * 37), 0.72) * 98;
      const lx = 128 + Math.cos(a) * dist;
      const ly = 124 + Math.sin(a) * dist * 0.94;
      if (lx < 16 || lx > sz - 16 || ly < 16 || ly > sz - 16) continue;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(a + (pr(i * 53) - 0.5) * 1.1);
      const tone = pr(i * 71);
      ctx.fillStyle = tone > 0.64 ? leafColors[0] : (tone > 0.25 ? leafColors[1] : leafColors[2]);
      const lw = 11 + pr(i * 11) * 10;
      const lh = 5.5 + pr(i * 29) * 4.5;
      ctx.beginPath();
      ctx.moveTo(-lw, 0);
      ctx.quadraticCurveTo(0, -lh, lw, 0);
      ctx.quadraticCurveTo(0, lh, -lw, 0);
      ctx.fill();
      ctx.restore();
    }

    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    return new T.MeshStandardMaterial({
      map,
      alphaTest: 0.38,
      side: T.DoubleSide,
      roughness: 0.93,
      metalness: 0.0,
      envMapIntensity: 0.015
    });
  };

  // Crossed 3-card foliage puff geometry (25% fewer alpha-tested quads than 4-card, still full from all angles!)
  const makeCrossedCanopyClusterGeo = (rad: number) => {
    const pos: number[] = [];
    const norm: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const dirs: Array<[number, number, number]> = [
      [0, 0, 0],
      [0.36, Math.PI * 0.34, 0.22],
      [Math.PI * 0.44, 0.2, 0] // nearly horizontal dome cap for lush overhead silhouette
    ];
    const uvs: Array<[number, number]> = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (let p = 0; p < dirs.length; p++) {
      const [rx, ry, rz] = dirs[p];
      const sx = Math.sin(rx), cx = Math.cos(rx);
      const sy = Math.sin(ry), cy = Math.cos(ry);
      const sz = Math.sin(rz), cz = Math.cos(rz);
      const rot = (vx: number, vy: number, vz: number): [number, number, number] => {
        let x = vx, y = vy, z = vz;
        const y1 = y * cx - z * sx; z = y * sx + z * cx; y = y1;
        const x1 = x * cz - y * sz; y = x * sz + y * cz; x = x1;
        const x2 = x * cy + z * sy; z = -x * sy + z * cy; x = x2;
        return [x, y, z];
      };
      const baseV = p * 4;
      const pts: Array<[number, number, number]> = [
        [-rad, -rad * 0.85, 0],
        [rad, -rad * 0.85, 0],
        [rad, rad * 0.85, 0],
        [-rad, rad * 0.85, 0]
      ];
      const [nx, ny, nz] = rot(0, 0, 1);
      for (let k = 0; k < 4; k++) {
        const [px, py, pz] = rot(pts[k][0], pts[k][1], pts[k][2]);
        pos.push(px, py, pz);
        norm.push(nx, ny, nz);
        uv.push(uvs[k][0], uvs[k][1]);
      }
      idx.push(baseV, baseV + 1, baseV + 2, baseV, baseV + 2, baseV + 3);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    return geo;
  };

  const makeBarkMat = () => {
    const sz = 256;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#241e18';
    ctx.fillRect(0, 0, sz, sz);
    for (let x = 0; x < sz; x += 5) {
      ctx.fillStyle = pr(x * 17) > 0.45 ? 'rgba(12,10,8,0.58)' : 'rgba(54,48,38,0.28)';
      ctx.fillRect(x, 0, 3, sz);
    }
    for (let i = 0; i < 42; i++) {
      const mx = pr(i * 23) * sz, my = pr(i * 41) * sz;
      const rad = 10 + pr(i * 59) * 22;
      const gr = ctx.createRadialGradient(mx, my, 2, mx, my, rad);
      gr.addColorStop(0, i % 3 === 0 ? 'rgba(26,34,20,0.55)' : 'rgba(14,12,10,0.42)');
      gr.addColorStop(1, 'rgba(26,34,20,0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(mx, my, rad, 0, Math.PI * 2); ctx.fill();
    }
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(2, 4);
    return new T.MeshStandardMaterial({
      map,
      color: 0x867e72,
      roughness: 0.97,
      metalness: 0.0,
      vertexColors: true,
      envMapIntensity: 0.015
    });
  };

  cachedFoliagePool = {
    grassMat: makeGrassTex(),
    grassGeo: makeCrossedTuftGeo(),
    treeLeafMat: makeLeafClusterMat(['#24301d', '#1c2616', '#131b10']),
    treeLeafGeo: makeCrossedCanopyClusterGeo(1.45),
    banyanLeafMat: makeLeafClusterMat(['#222c1c', '#182114', '#11170e']),
    banyanLeafGeo: makeCrossedCanopyClusterGeo(1.75),
    barkMat: makeBarkMat()
  };
  return cachedFoliagePool;
}

/**
 * Reusable organic grass & ilalang clump field rendered in ONE lightweight InstancedMesh
 * using curved crossed alpha-cutout grass blades (zero boxy green squares).
 */
export function spawnRealisticGrassField(
  T: typeof THREE,
  parent: THREE.Object3D,
  spots: GrassSpot[],
  options: { baseTint?: [number, number, number] } = {}
): THREE.InstancedMesh | null {
  if (!spots || spots.length === 0) return null;
  const pool = ensureRealisticFoliagePool(T);
  const im = new T.InstancedMesh(pool.grassGeo, pool.grassMat, spots.length);
  const d = new T.Object3D();
  const col = new T.Color();
  const base = options.baseTint ?? [0.95, 1.0, 0.88];

  for (let i = 0; i < spots.length; i++) {
    const sp = spots[i];
    d.position.set(sp.x, sp.y, sp.z);
    d.rotation.set(0, sp.rotY ?? pr(i * 19) * Math.PI * 2, 0);
    d.scale.set(sp.sx ?? 1, sp.sy ?? 1, sp.sz ?? 1);
    d.updateMatrix();
    im.setMatrixAt(i, d.matrix);
    const t = sp.tint ?? 0.9;
    col.setRGB(base[0] * t, base[1] * t, base[2] * t);
    im.setColorAt(i, col);
  }
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.receiveShadow = true;
  im.userData.noCastShadow = true;
  parent.add(im);
  return im;
}

/**
 * Reusable realistic colonial courtyard shade tree using tapered organic branches
 * + crossed alpha-cutout foliage rosettes (lightweight for mobile FPS, zero cube-shaped crowns).
 */
export function spawnRealisticShadeTree(
  T: typeof THREE,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  scale = 1.0,
  seed = 1
): THREE.Group {
  const pool = ensureRealisticFoliagePool(T);
  const grp = new T.Group();
  grp.position.set(x, y, z);
  grp.scale.setScalar(scale);

  // Tapered main trunk + buttress flare
  const trunk = new T.Mesh(new T.CylinderGeometry(0.18, 0.34, 3.2, 8), pool.barkMat);
  trunk.position.y = 1.6;
  trunk.castShadow = true;
  grp.add(trunk);

  const leafMatrices: THREE.Matrix4[] = [];
  const d = new T.Object3D();

  for (let b = 0; b < 5; b++) {
    const ang = (b / 5) * Math.PI * 2 + pr(seed + b * 17) * 0.45;
    const len = 2.0 + pr(seed + b * 31) * 0.7;
    const pitch = 0.48 + pr(seed + b * 43) * 0.22;
    const limb = new T.Mesh(new T.CylinderGeometry(0.06, 0.14, len, 6), pool.barkMat);
    const dx = Math.cos(ang), dz = Math.sin(ang);
    limb.position.set(dx * Math.cos(pitch) * len * 0.46, 2.75 + Math.sin(pitch) * len * 0.46, dz * Math.cos(pitch) * len * 0.46);
    limb.rotation.order = 'YXZ';
    limb.rotation.y = -ang + Math.PI * 0.5;
    limb.rotation.x = Math.PI * 0.5 - pitch;
    limb.userData.noCastShadow = true;
    grp.add(limb);

    const tipX = dx * Math.cos(pitch) * len;
    const tipY = 2.75 + Math.sin(pitch) * len;
    const tipZ = dz * Math.cos(pitch) * len;
    for (let k = 0; k < 2; k++) {
      d.position.set(tipX + (k - 0.5) * 0.75 * dx, tipY + (pr(seed + b + k) - 0.3) * 0.7, tipZ + (k - 0.5) * 0.75 * dz);
      d.rotation.set(0, pr(seed * 7 + b * 13 + k) * Math.PI, 0);
      const sc = 0.85 + pr(seed + b * 19 + k) * 0.38;
      d.scale.setScalar(sc);
      d.updateMatrix();
      leafMatrices.push(d.matrix.clone());
    }
  }
  // Crown apex clusters
  for (let top = 0; top < 3; top++) {
    d.position.set((top - 1) * 0.45, 4.9 + (top % 2) * 0.45, (pr(seed + top * 29) - 0.5) * 0.6);
    d.rotation.set(0, top * 1.1, 0);
    d.scale.setScalar(1.08);
    d.updateMatrix();
    leafMatrices.push(d.matrix.clone());
  }

  const crown = new T.InstancedMesh(pool.treeLeafGeo, pool.treeLeafMat, leafMatrices.length);
  for (let i = 0; i < leafMatrices.length; i++) crown.setMatrixAt(i, leafMatrices[i]);
  crown.instanceMatrix.needsUpdate = true;
  crown.userData.noCastShadow = true;
  crown.receiveShadow = true;
  grp.add(crown);

  parent.add(grp);
  return grp;
}

/**
 * Reusable Giant Old Banyan Tree (Pohon Beringin Tua / Ficus benjamina anatomy):
 * - Compound fluted & braided trunk formed by interwoven curving root-pillar columns
 * - Organic undulating surface roots plunging cleanly below ground
 * - Heavy spreading horizontal/arching gnarled boughs with drooping outer forks
 * - Grounded prop/pillar roots + slender hanging curtain aerial roots
 * - Dense dark muted-sage weeping dome canopy + soft ground contact shadow
 */
export function spawnRealisticBanyanTree(
  T: typeof THREE,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number
): THREE.Group {
  const pool = ensureRealisticFoliagePool(T);
  const banyanGroup = new T.Group();
  banyanGroup.position.set(x, y, z);

  const woodBuf: FoliageGeomBuffer = { pos: [], norm: [], uv: [] };

  // 1. Irregular gnarled compound central trunk core (flared smoothly into ground)
  addCurvedBranchTube(
    woodBuf,
    [
      new T.Vector3(0.0, -0.65, 0.0),
      new T.Vector3(0.08, 1.35, -0.06),
      new T.Vector3(-0.10, 3.25, 0.08),
      new T.Vector3(0.04, 4.95, -0.04)
    ],
    [1.14, 0.84, 0.68, 0.54],
    8,
    0.45
  );

  // 2. Braided interwoven aerial root-pillars fusing tightly around the trunk (lighter 5 strands, 4 sides)
  for (let s = 0; s < 5; s++) {
    const a0 = (s / 5) * Math.PI * 2 + pr(s * 19) * 0.30;
    const twist = (s % 2 === 0 ? 1 : -1) * (0.26 + pr(s * 31) * 0.18);
    const a1 = a0 + twist * 0.55;
    const a2 = a0 + twist;
    const rTop = 0.52 + pr(s * 43) * 0.16;
    const rMid = 0.78 + pr(s * 59) * 0.18;
    const rBot = 1.12 + pr(s * 73) * 0.24;
    const hTop = 3.7 + pr(s * 11) * 0.9;
    addCurvedBranchTube(
      woodBuf,
      [
        new T.Vector3(Math.cos(a2) * rBot, -0.55, Math.sin(a2) * rBot),
        new T.Vector3(Math.cos(a2) * (rBot * 0.94), 0.52, Math.sin(a2) * (rBot * 0.94)),
        new T.Vector3(Math.cos(a1) * rMid, hTop * 0.52, Math.sin(a1) * rMid),
        new T.Vector3(Math.cos(a0) * rTop, hTop, Math.sin(a0) * rTop)
      ],
      [0.22, 0.17, 0.12, 0.09],
      4,
      0.55
    );
  }

  // 3. Organic meandering surface roots ("akar menjalar") undulating gently & plunging cleanly underground
  for (let r = 0; r < 5; r++) {
    const ang = (r / 5) * Math.PI * 2 + (pr(r * 23) - 0.5) * 0.36;
    const bend = (pr(r * 37) - 0.5) * 0.42;
    const rLen = 2.15 + pr(r * 53) * 0.55;
    const aMid = ang + bend * 0.45;
    const aEnd = ang + bend;
    addCurvedBranchTube(
      woodBuf,
      [
        new T.Vector3(Math.cos(ang) * 0.74, 0.72, Math.sin(ang) * 0.74),
        new T.Vector3(Math.cos(aMid) * (rLen * 0.48), 0.24 + pr(r * 17) * 0.12, Math.sin(aMid) * (rLen * 0.48)),
        new T.Vector3(Math.cos(aEnd) * (rLen * 0.80), 0.05, Math.sin(aEnd) * (rLen * 0.80)),
        new T.Vector3(Math.cos(aEnd) * rLen, -0.50, Math.sin(aEnd) * rLen)
      ],
      [0.24, 0.17, 0.10, 0.04],
      4,
      0.52
    );
  }

  // 4. Heavy gnarled spreading arching limbs + subtle slim inner aerial roots (NO thick outer poles!)
  const d = new T.Object3D();
  const leafMatrices: THREE.Matrix4[] = [];
  const leafColors: THREE.Color[] = [];
  const boughTips: Array<[number, number, number]> = [];
  const canopyCenters: Array<{ x: number; y: number; z: number; sc: number; shade: number }> = [
    { x: 0, y: 7.4, z: 0, sc: 1.25, shade: 0.72 },
    { x: 0.3, y: 8.3, z: -0.3, sc: 1.15, shade: 0.94 }
  ];

  for (let b = 0; b < 6; b++) {
    const ang = (b / 6) * Math.PI * 2 + 0.22 + (pr(b * 13) - 0.5) * 0.25;
    const dx = Math.cos(ang), dz = Math.sin(ang);
    const reach = 4.6 + pr(b * 23) * 1.4;
    const archPeak = 6.2 + pr(b * 37) * 1.2;
    const tipY = archPeak - (0.30 + pr(b * 41) * 0.55);

    const p0 = new T.Vector3(dx * 0.35, 4.35 + (b % 2) * 0.35, dz * 0.35);
    const p1 = new T.Vector3(dx * reach * 0.42, 5.55 + pr(b * 19) * 0.45, dz * reach * 0.42);
    const p2 = new T.Vector3(dx * reach * 0.78, archPeak, dz * reach * 0.78);
    const p3 = new T.Vector3(dx * reach, tipY, dz * reach);
    addCurvedBranchTube(woodBuf, [p0, p1, p2, p3], [0.34, 0.23, 0.14, 0.07], 4, 0.48);
    boughTips.push([p3.x, p3.y, p3.z]);
    canopyCenters.push({ x: p2.x, y: p2.y + 0.40, z: p2.z, sc: 1.12, shade: 0.85 });
    canopyCenters.push({ x: p3.x, y: p3.y + 0.10, z: p3.z, sc: 0.96, shade: 0.92 });

    // Only 3 slim inner prop roots tucked close to the trunk/stone ring (natural, never looks like stilts outside!)
    if (b % 2 === 0) {
      const innerPt = p0.clone().lerp(p1, 0.62);
      const botX = innerPt.x * 0.92 + (pr(b * 29) - 0.5) * 0.22;
      const botZ = innerPt.z * 0.92 + (pr(b * 31) - 0.5) * 0.22;
      addCurvedBranchTube(
        woodBuf,
        [
          new T.Vector3(innerPt.x, innerPt.y - 0.04, innerPt.z),
          new T.Vector3(innerPt.x * 0.98 + (pr(b * 7) - 0.5) * 0.16, innerPt.y * 0.55, innerPt.z * 0.98 + (pr(b * 11) - 0.5) * 0.16),
          new T.Vector3(botX, -0.42, botZ)
        ],
        [0.045, 0.032, 0.048],
        3,
        0.65
      );
    }

    // Whisper-thin delicate hanging aerial roots (2 per limb, short subtle wisps instead of long brown ropes)
    for (let av = 0; av < 2; av++) {
      const f = 0.25 + av * 0.32 + pr(b * 17 + av) * 0.08;
      const topPt = new T.Vector3().lerpVectors(p1, p2, Math.min(1, f));
      const dropLen = 1.25 + pr(b * 43 + av * 19) * 1.45;
      const swayX = (pr(b * 29 + av) - 0.5) * 0.18;
      const swayZ = (pr(b * 37 + av) - 0.5) * 0.18;
      addCurvedBranchTube(
        woodBuf,
        [
          new T.Vector3(topPt.x, topPt.y - 0.04, topPt.z),
          new T.Vector3(topPt.x + swayX * 0.5, topPt.y - dropLen * 0.55, topPt.z + swayZ * 0.5),
          new T.Vector3(topPt.x + swayX, topPt.y - dropLen, topPt.z + swayZ)
        ],
        [0.015, 0.010, 0.005],
        3,
        0.7
      );
    }
  }

  const woodGeo = applyTrunkAoVertexColors(woodBuf);
  const woodMesh = new T.Mesh(woodGeo, pool.barkMat);
  // Skip expensive real-time shadow casting for complex banyan wood (contact halo grounds it cheaply!)
  woodMesh.castShadow = false;
  woodMesh.userData.noCastShadow = true;
  woodMesh.receiveShadow = true;
  banyanGroup.add(woodMesh);

  // 5. Lightweight layered weeping canopy (~30 clusters instead of 96 = >4x less alpha-test overdraw!)
  const tmpCol = new T.Color();
  for (let ci = 0; ci < canopyCenters.length; ci++) {
    const cc = canopyCenters[ci];
    const nPuffs = ci < 2 ? 3 : 2;
    for (let q = 0; q < nPuffs; q++) {
      const oa = (q / nPuffs) * Math.PI * 2 + pr(ci * 13 + q) * 0.8;
      const or = ci < 2 ? (0.45 + q * 0.55) : (0.55 + pr(ci * 29 + q * 7) * 0.95);
      const yOff = (pr(ci * 41 + q) - 0.45) * 0.95;
      d.position.set(cc.x + Math.cos(oa) * or, cc.y + yOff, cc.z + Math.sin(oa) * or);
      d.rotation.set((pr(ci + q * 3) - 0.5) * 0.22, oa, (pr(ci * 5 + q) - 0.5) * 0.22);
      const sc = cc.sc * (0.95 + pr(ci * 17 + q * 11) * 0.35);
      d.scale.set(sc * 1.15, sc * 0.82, sc * 1.15);
      d.updateMatrix();
      leafMatrices.push(d.matrix.clone());

      const vertShade = Math.max(0.42, Math.min(1.0, cc.shade + yOff * 0.16));
      tmpCol.setRGB(vertShade * 0.88, vertShade * 0.94, vertShade * 0.82);
      leafColors.push(tmpCol.clone());
    }
  }

  if (leafMatrices.length > 0) {
    const imLeaf = new T.InstancedMesh(pool.banyanLeafGeo, pool.banyanLeafMat, leafMatrices.length);
    for (let i = 0; i < leafMatrices.length; i++) {
      imLeaf.setMatrixAt(i, leafMatrices[i]);
      imLeaf.setColorAt(i, leafColors[i]);
    }
    imLeaf.instanceMatrix.needsUpdate = true;
    if (imLeaf.instanceColor) imLeaf.instanceColor.needsUpdate = true;
    imLeaf.userData.noCastShadow = true;
    imLeaf.receiveShadow = true;
    banyanGroup.add(imLeaf);
  }

  // Soft dark ground contact shadow halo beneath sprawling banyan roots & canopy
  const halo = createContactShadowMesh(7.6, 7.6, 0.56);
  halo.position.set(0, 0.04, 0);
  banyanGroup.add(halo);

  parent.add(banyanGroup);
  return banyanGroup;
}
