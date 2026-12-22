import type * as THREE from 'three';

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

  // Crossed 3-card spherical foliage puff geometry (looks full & rounded from every 3D angle — never a flat plane or box!)
  const makeCrossedCanopyClusterGeo = (rad: number) => {
    const pos: number[] = [];
    const norm: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const dirs: Array<[number, number, number]> = [
      [0, 0, 0],
      [0.38, Math.PI * 0.33, 0.25],
      [-0.35, -Math.PI * 0.33, -0.22],
      [Math.PI * 0.42, 0.2, 0] // nearly horizontal dome cap so overhead / ground look dense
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
    ctx.fillStyle = '#332920';
    ctx.fillRect(0, 0, sz, sz);
    for (let x = 0; x < sz; x += 6) {
      ctx.fillStyle = pr(x * 17) > 0.5 ? 'rgba(20,16,12,0.48)' : 'rgba(62,56,42,0.28)';
      ctx.fillRect(x, 0, 4, sz);
    }
    for (let i = 0; i < 34; i++) {
      const mx = pr(i * 23) * sz, my = pr(i * 41) * sz;
      const rad = 12 + pr(i * 59) * 20;
      const gr = ctx.createRadialGradient(mx, my, 2, mx, my, rad);
      gr.addColorStop(0, 'rgba(34,48,26,0.42)');
      gr.addColorStop(1, 'rgba(34,48,26,0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(mx, my, rad, 0, Math.PI * 2); ctx.fill();
    }
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(2, 4);
    return new T.MeshStandardMaterial({ map, roughness: 0.96, envMapIntensity: 0.015 });
  };

  cachedFoliagePool = {
    grassMat: makeGrassTex(),
    grassGeo: makeCrossedTuftGeo(),
    treeLeafMat: makeLeafClusterMat(['#2b3d20', '#213018', '#172212']),
    treeLeafGeo: makeCrossedCanopyClusterGeo(1.45),
    banyanLeafMat: makeLeafClusterMat(['#25361e', '#1b2816', '#131d10']),
    banyanLeafGeo: makeCrossedCanopyClusterGeo(2.05),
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
 * Reusable Giant Old Banyan Tree (Pohon Beringin Tua) with organic fluted buttress stems,
 * sprawling surface roots ("akar menjalar"), aerial root tendrils & dense crossed alpha-card rosette canopy.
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

  // Tapered main core trunk + 6 fused organic cylindrical buttress columns (NO BoxGeometry spurs!)
  const mainTrunk = new T.Mesh(new T.CylinderGeometry(0.88, 1.42, 5.2, 12), pool.barkMat);
  mainTrunk.position.y = 2.6;
  mainTrunk.castShadow = true;
  banyanGroup.add(mainTrunk);

  const d = new T.Object3D();
  const leafMatrices: THREE.Matrix4[] = [];
  const aerialMatrices: THREE.Matrix4[] = [];

  for (let r = 0; r < 6; r++) {
    const ang = (r / 6) * Math.PI * 2 + 0.28;
    const dx = Math.cos(ang), dz = Math.sin(ang);
    // Angled organic cylindrical buttress trunk leaning inward into core
    const spur = new T.Mesh(new T.CylinderGeometry(0.20, 0.42, 3.0, 7), pool.barkMat);
    spur.position.set(dx * 1.05, 1.25, dz * 1.05);
    spur.rotation.order = 'YXZ';
    spur.rotation.y = -ang + Math.PI * 0.5;
    spur.rotation.x = -0.32;
    spur.userData.noCastShadow = true;
    banyanGroup.add(spur);

    // Crawling tapered surface root along courtyard border
    const cRoot = new T.Mesh(new T.CylinderGeometry(0.08, 0.24, 3.3, 6), pool.barkMat);
    cRoot.rotation.z = Math.PI * 0.5;
    cRoot.rotation.y = -ang;
    cRoot.position.set(dx * 2.45, 0.10, dz * 2.45);
    cRoot.userData.noCastShadow = true;
    banyanGroup.add(cRoot);
  }

  // 7 sprawling curved limbs + hanging aerial roots
  const boughTips: Array<[number, number, number]> = [];
  for (let b = 0; b < 7; b++) {
    const ang = (b / 7) * Math.PI * 2 + 0.12;
    const len = 5.0 + pr(b * 23) * 1.4;
    const pitch = 0.34 + pr(b * 37) * 0.16;
    const dx = Math.cos(ang), dz = Math.sin(ang);
    const tipX = dx * Math.cos(pitch) * len;
    const tipY = 4.4 + Math.sin(pitch) * len;
    const tipZ = dz * Math.cos(pitch) * len;
    boughTips.push([tipX, tipY, tipZ]);

    const bough = new T.Mesh(new T.CylinderGeometry(0.18, 0.42, len, 7), pool.barkMat);
    bough.position.set(tipX * 0.5, 4.4 + (tipY - 4.4) * 0.5, tipZ * 0.5);
    bough.rotation.order = 'YXZ';
    bough.rotation.y = -ang + Math.PI * 0.5;
    bough.rotation.x = Math.PI * 0.5 - pitch;
    bough.userData.noCastShadow = true;
    banyanGroup.add(bough);

    for (let av = 0; av < 3; av++) {
      const f = 0.42 + av * 0.25;
      const vyTop = 4.4 + (tipY - 4.4) * f;
      const hLen = 1.9 + pr(b * 17 + av * 29) * 1.9;
      d.position.set(tipX * f, vyTop - hLen * 0.5, tipZ * f);
      d.rotation.set(0, 0, (pr(b + av) - 0.5) * 0.08);
      d.scale.set(1, hLen, 1);
      d.updateMatrix();
      aerialMatrices.push(d.matrix.clone());
    }
  }

  // Dense multi-angle crossed canopy rosettes (NEVER flat floating planes!)
  const clusterCenters: Array<[number, number, number]> = [[0, 7.2, 0], [0, 8.2, 0], ...boughTips];
  for (let ci = 0; ci < clusterCenters.length; ci++) {
    const [cx, cy, cz] = clusterCenters[ci];
    for (let q = 0; q < 5; q++) {
      const oa = (q / 5) * Math.PI * 2 + pr(ci * 13 + q) * 0.6;
      const or = ci < 2 ? (q * 0.45) : (0.9 + pr(ci * 29 + q * 7) * 1.8);
      d.position.set(
        cx + Math.cos(oa) * or,
        cy + (pr(ci * 41 + q) - 0.35) * 1.2,
        cz + Math.sin(oa) * or
      );
      d.rotation.set(0, oa, 0);
      const sc = 0.92 + pr(ci * 17 + q * 11) * 0.52;
      d.scale.set(sc, sc * 0.88, sc);
      d.updateMatrix();
      leafMatrices.push(d.matrix.clone());
    }
  }

  if (aerialMatrices.length > 0) {
    const imVine = new T.InstancedMesh(new T.CylinderGeometry(0.022, 0.036, 1.0, 5), pool.barkMat, aerialMatrices.length);
    for (let i = 0; i < aerialMatrices.length; i++) imVine.setMatrixAt(i, aerialMatrices[i]);
    imVine.instanceMatrix.needsUpdate = true;
    imVine.userData.noCastShadow = true;
    banyanGroup.add(imVine);
  }
  if (leafMatrices.length > 0) {
    const imLeaf = new T.InstancedMesh(pool.banyanLeafGeo, pool.banyanLeafMat, leafMatrices.length);
    for (let i = 0; i < leafMatrices.length; i++) imLeaf.setMatrixAt(i, leafMatrices[i]);
    imLeaf.instanceMatrix.needsUpdate = true;
    imLeaf.userData.noCastShadow = true;
    imLeaf.receiveShadow = true;
    banyanGroup.add(imLeaf);
  }

  parent.add(banyanGroup);
  return banyanGroup;
}
