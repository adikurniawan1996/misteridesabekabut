import * as THREE from 'three';
import type { SectorApi } from '../types/sector';
import { createColonialDoorAssembly } from '../assets/buildings/colonial-doors-windows';

export interface WaterTowerColliderAABB {
  tag: string;
  floor: 0 | 1 | 2 | 3 | 4;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface ColonialWaterTowerInstance {
  group: THREE.Group;
  plinthH: number;
  floor1Y: number;
  floor2Y: number;
  floor3Y: number;
  floor4Y: number;
  corniceY: number;
  roofPeakY: number;
  rodTipY: number;
  colliders: WaterTowerColliderAABB[];
  beaconMesh: THREE.Mesh;
  beaconMat: THREE.MeshBasicMaterial;
  panelLedMat: THREE.MeshBasicMaterial;
  gaugePointer: THREE.Mesh;
  isOnFloor1: () => boolean;
  isOnFloor4: () => boolean;
  evalFloorY: (wx: number, wz: number, curY: number) => { floorY: number | null; indoorDark: number };
  worldToLocalXZ: (wx: number, wz: number) => [number, number];
  localToWorldXZ: (lx: number, lz: number) => [number, number];
  spots: {
    frontDoor: THREE.Vector3;
    pumpRoom: THREE.Vector3;
    floor2Landing: THREE.Vector3;
    floor3BalconyFront: THREE.Vector3;
    floor4TankWalk: THREE.Vector3;
    floor4BalconyFront: THREE.Vector3;
    beaconTop: THREE.Vector3;
  };
}

class StaticBoxBatcher {
  private pools = new Map<string, { pos: number[]; norm: number[]; uv: number[]; idx: number[] }>();

  public addBox(
    pool: string,
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    uvPerM_U = 0.35,
    uvPerM_V = 0.35,
    rx = 0,
    ry = 0,
    rz = 0
  ) {
    let p = this.pools.get(pool);
    if (!p) {
      p = { pos: [], norm: [], uv: [], idx: [] };
      this.pools.set(pool, p);
    }

    const hw = w * 0.5, hh = h * 0.5, hd = d * 0.5;
    const baseVertex = p.pos.length / 3;
    const faces: Array<{ n: [number, number, number]; c: Array<[number, number, number]>; fu: number; fv: number }> = [
      { n: [0, 0, 1], c: [[-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd]], fu: w, fv: h },
      { n: [0, 0, -1], c: [[hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd]], fu: w, fv: h },
      { n: [1, 0, 0], c: [[hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd]], fu: d, fv: h },
      { n: [-1, 0, 0], c: [[-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd]], fu: d, fv: h },
      { n: [0, 1, 0], c: [[-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd]], fu: w, fv: d },
      { n: [0, -1, 0], c: [[-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd]], fu: w, fv: d }
    ];

    const sx = Math.sin(rx), cxr = Math.cos(rx);
    const sy = Math.sin(ry), cyr = Math.cos(ry);
    const sz = Math.sin(rz), czr = Math.cos(rz);
    const hasRot = rx !== 0 || ry !== 0 || rz !== 0;

    const rotVec = (vx: number, vy: number, vz: number): [number, number, number] => {
      if (!hasRot) return [vx, vy, vz];
      const y1 = vy * cxr - vz * sx, z1 = vy * sx + vz * cxr;
      const x2 = vx * cyr + z1 * sy, z2 = -vx * sy + z1 * cyr;
      const x3 = x2 * czr - y1 * sz, y3 = x2 * sz + y1 * czr;
      return [x3, y3, z2];
    };

    for (let fi = 0; fi < 6; fi++) {
      const f = faces[fi];
      const [nx, ny, nz] = rotVec(f.n[0], f.n[1], f.n[2]);
      const vOff = baseVertex + fi * 4;
      const uvs: Array<[number, number]> = [
        [0, 0],
        [f.fu * uvPerM_U, 0],
        [f.fu * uvPerM_U, f.fv * uvPerM_V],
        [0, f.fv * uvPerM_V]
      ];
      for (let ci = 0; ci < 4; ci++) {
        const [rxp, ryp, rzp] = rotVec(f.c[ci][0], f.c[ci][1], f.c[ci][2]);
        p.pos.push(cx + rxp, cy + ryp, cz + rzp);
        p.norm.push(nx, ny, nz);
        p.uv.push(uvs[ci][0], uvs[ci][1]);
      }
      p.idx.push(vOff, vOff + 1, vOff + 2, vOff, vOff + 2, vOff + 3);
    }
  }

  public flush(
    T: typeof THREE,
    parent: THREE.Group,
    materials: Record<string, THREE.Material>,
    noShadowPools: Set<string> = new Set()
  ) {
    for (const [pool, data] of this.pools.entries()) {
      const mat = materials[pool];
      if (!mat || data.idx.length === 0) continue;
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(data.pos, 3));
      geo.setAttribute('normal', new T.Float32BufferAttribute(data.norm, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute(data.uv, 2));
      geo.setIndex(data.idx);
      const mesh = new T.Mesh(geo, mat);
      mesh.receiveShadow = true;
      mesh.castShadow = !noShadowPools.has(pool);
      if (noShadowPools.has(pool)) mesh.userData.noCastShadow = true;
      parent.add(mesh);
    }
  }
}

interface TowerMaterialSet {
  brickExtMat: THREE.MeshStandardMaterial;
  brickIntMat: THREE.MeshStandardMaterial;
  concreteMat: THREE.MeshStandardMaterial;
  floorMat: THREE.MeshStandardMaterial;
  roofTileMat: THREE.MeshStandardMaterial;
  rosterMat: THREE.MeshStandardMaterial;
  grilleMat: THREE.MeshStandardMaterial;
  steelPipeMat: THREE.MeshStandardMaterial;
  stairTreadMat: THREE.MeshStandardMaterial;
  tankSteelMat: THREE.MeshStandardMaterial;
  rustIronMat: THREE.MeshStandardMaterial;
  valveRedMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshStandardMaterial;
  gaugeDialMat: THREE.MeshStandardMaterial;
  panelBoxMat: THREE.MeshStandardMaterial;
  oilPuddleMat: THREE.MeshStandardMaterial;
  woodTrussMat: THREE.MeshStandardMaterial;
  gaugeBoardMat: THREE.MeshStandardMaterial;
  lampBulbWarmMat: THREE.MeshBasicMaterial;
  lampBulbCoolMat: THREE.MeshBasicMaterial;
}

let cachedTowerMats: TowerMaterialSet | null = null;

function pr(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/** Smooth organic cloud wash helper — avoids harsh pixel squares or digital camo speckles */
function paintSoftWashes(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  count: number,
  colors: string[],
  minR: number,
  maxR: number,
  seedOffset = 0
) {
  for (let i = 0; i < count; i++) {
    const x = pr(seedOffset + i * 31 + 3) * w;
    const y = pr(seedOffset + i * 57 + 11) * h;
    const r = minR + pr(seedOffset + i * 19 + 5) * (maxR - minR);
    const col = colors[i % colors.length];
    const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function ensureWaterTowerMaterials(T: typeof THREE): TowerMaterialSet {
  if (cachedTowerMats) return cachedTowerMats;

  // 1A. Deep Weathered Colonial Exterior Red Brick (muted, mossy, soft rain grime)
  const makeExteriorBrickMat = () => {
    const sz = 512;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const b = document.createElement('canvas'); b.width = sz; b.height = sz;
    const ctx = c.getContext('2d')!;
    const bCtx = b.getContext('2d')!;

    ctx.fillStyle = '#171210';
    ctx.fillRect(0, 0, sz, sz);
    bCtx.fillStyle = '#323232';
    bCtx.fillRect(0, 0, sz, sz);

    const rows = 24;
    const rowH = sz / rows;
    const colW = sz / 8;
    for (let r = 0; r < rows; r++) {
      const xOff = (r % 2) * (colW * 0.5);
      for (let col = -1; col <= 8; col++) {
        const s = r * 37 + col * 19;
        const shade = pr(s);
        const isDarkBurn = pr(s + 7) > 0.72;
        const red = isDarkBurn ? Math.floor(28 + shade * 15) : Math.floor(40 + shade * 18);
        const grn = isDarkBurn ? Math.floor(21 + shade * 9) : Math.floor(23 + shade * 11);
        const blu = isDarkBurn ? Math.floor(18 + shade * 7) : Math.floor(19 + shade * 8);
        ctx.fillStyle = `rgb(${red},${grn},${blu})`;
        ctx.fillRect(col * colW + xOff + 2, r * rowH + 2, colW - 4, rowH - 4);
        const bh = Math.floor(145 + shade * 65);
        bCtx.fillStyle = `rgb(${bh},${bh},${bh})`;
        bCtx.fillRect(col * colW + xOff + 2, r * rowH + 2, colW - 4, rowH - 4);
      }
    }

    // Soft organic rainwater drips & mossy shadows (no harsh edges)
    paintSoftWashes(ctx, sz, sz, 45, ['rgba(12,14,11,0.34)', 'rgba(18,25,14,0.28)', 'rgba(20,16,13,0.30)'], 28, 86, 101);
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    const bump = new T.CanvasTexture(b);
    bump.wrapS = bump.wrapT = T.RepeatWrapping;

    return new T.MeshStandardMaterial({
      map,
      bumpMap: bump,
      bumpScale: 0.048,
      roughness: 0.96,
      metalness: 0.01,
      envMapIntensity: 0.012
    });
  };

  // 1B. Seamless Damp Peeling Colonial Interior Plaster (soft aged wall grime & subtle brick base — zero sticker rectangles!)
  const makeInteriorPlasterMat = () => {
    const sz = 512;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const b = document.createElement('canvas'); b.width = sz; b.height = sz;
    const ctx = c.getContext('2d')!;
    const bCtx = b.getContext('2d')!;

    // Muted warm dark plaster base
    ctx.fillStyle = '#2c2923';
    ctx.fillRect(0, 0, sz, sz);
    bCtx.fillStyle = '#848484';
    bCtx.fillRect(0, 0, sz, sz);

    // Faint continuous masonry ghost courses subtly showing through aged thin plaster
    ctx.fillStyle = 'rgba(20, 16, 13, 0.16)';
    bCtx.fillStyle = '#686868';
    const rows = 20;
    const rowH = sz / rows;
    const colW = sz / 8;
    for (let r = 0; r < rows; r++) {
      ctx.fillRect(0, r * rowH, sz, 2);
      bCtx.fillRect(0, r * rowH, sz, 2);
      const off = (r % 2) * (colW * 0.5);
      for (let col = 0; col < 8; col++) {
        ctx.fillRect(col * colW + off, r * rowH, 2, rowH);
      }
    }

    // Soft multi-layer plaster discoloration, rising damp & top soot
    const botDamp = ctx.createLinearGradient(0, sz * 0.52, 0, sz);
    botDamp.addColorStop(0, 'rgba(13, 15, 11, 0)');
    botDamp.addColorStop(1, 'rgba(12, 14, 10, 0.62)');
    ctx.fillStyle = botDamp;
    ctx.fillRect(0, sz * 0.52, sz, sz * 0.48);

    const topSoot = ctx.createLinearGradient(0, 0, 0, sz * 0.34);
    topSoot.addColorStop(0, 'rgba(12, 12, 10, 0.52)');
    topSoot.addColorStop(1, 'rgba(12, 12, 10, 0)');
    ctx.fillStyle = topSoot;
    ctx.fillRect(0, 0, sz, sz * 0.34);

    paintSoftWashes(ctx, sz, sz, 60, ['rgba(18,22,15,0.22)', 'rgba(38,32,26,0.18)', 'rgba(14,13,11,0.24)'], 32, 110, 207);
    paintSoftWashes(bCtx, sz, sz, 45, ['rgba(95,95,95,0.25)', 'rgba(145,145,145,0.20)'], 24, 80, 309);

    // Thin hairline plaster cracks
    ctx.strokeStyle = 'rgba(14, 13, 11, 0.42)';
    ctx.lineWidth = 1.2;
    for (let k = 0; k < 6; k++) {
      let cx = pr(k * 61 + 7) * sz, cy = pr(k * 43 + 3) * sz;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      for (let s = 0; s < 6; s++) {
        cx += (pr(k * 13 + s * 7) - 0.5) * 26;
        cy += 10 + pr(k * 19 + s * 11) * 22;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }

    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    const bump = new T.CanvasTexture(b);
    bump.wrapS = bump.wrapT = T.RepeatWrapping;

    return new T.MeshStandardMaterial({
      map,
      bumpMap: bump,
      bumpScale: 0.025,
      roughness: 0.96,
      metalness: 0.01,
      envMapIntensity: 0.01
    });
  };

  // 2. Soft Weathered Concrete & Slab Floors (smooth organic patina — zero noisy pixelated dots!)
  const makeWeatheredConcreteMat = (baseHex: string, repX: number, repY: number, isFloor = false) => {
    const sz = 512;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const b = document.createElement('canvas'); b.width = sz; b.height = sz;
    const ctx = c.getContext('2d')!;
    const bCtx = b.getContext('2d')!;

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, sz, sz);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, sz, sz);

    // Subtle soft blotches instead of sharp squares
    paintSoftWashes(ctx, sz, sz, 95, ['rgba(16,17,14,0.16)', 'rgba(62,59,52,0.14)', 'rgba(20,25,16,0.14)'], 24, 92, isFloor ? 401 : 501);
    paintSoftWashes(bCtx, sz, sz, 70, ['rgba(102,102,102,0.22)', 'rgba(150,150,150,0.20)'], 18, 68, 601);

    if (isFloor) {
      ctx.strokeStyle = 'rgba(14, 15, 13, 0.36)';
      ctx.lineWidth = 2;
      for (let g = 0; g <= sz; g += 128) {
        ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, sz); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(sz, g); ctx.stroke();
      }
    }

    // Subtle aged hair-cracks
    ctx.strokeStyle = 'rgba(12, 12, 10, 0.32)';
    ctx.lineWidth = 1.1;
    for (let k = 0; k < 5; k++) {
      let cx = pr(k * 53) * sz, cy = pr(k * 89) * sz;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += (pr(k * 13 + s * 7) - 0.5) * 34;
        cy += 12 + pr(k * 19 + s * 11) * 26;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }

    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(repX, repY);
    const bump = new T.CanvasTexture(b);
    bump.wrapS = bump.wrapT = T.RepeatWrapping;
    bump.repeat.set(repX, repY);
    return new T.MeshStandardMaterial({
      map,
      bumpMap: bump,
      bumpScale: 0.018,
      roughness: 0.96,
      metalness: 0.01,
      envMapIntensity: 0.012
    });
  };

  // 3. Dark Weathered Clay Roof Tiles
  const makeRoofTileMat = () => {
    const sz = 256;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const b = document.createElement('canvas'); b.width = sz; b.height = sz;
    const ctx = c.getContext('2d')!;
    const bCtx = b.getContext('2d')!;
    ctx.fillStyle = '#231410';
    ctx.fillRect(0, 0, sz, sz);
    bCtx.fillStyle = '#525252';
    bCtx.fillRect(0, 0, sz, sz);
    for (let r = 0; r < 16; r++) {
      for (let col = 0; col < 12; col++) {
        const s = pr(r * 23 + col * 11);
        const shade = Math.floor(40 + s * 18);
        ctx.fillStyle = `rgb(${shade + 8},${Math.floor(shade * 0.54)},${Math.floor(shade * 0.40)})`;
        ctx.fillRect(col * (sz / 12) + 1, r * (sz / 16) + 2, sz / 12 - 2, sz / 16 - 3);
        bCtx.fillStyle = '#bebebe';
        bCtx.fillRect(col * (sz / 12) + 1, r * (sz / 16) + 3, sz / 12 - 2, sz / 16 - 4);
      }
    }
    paintSoftWashes(ctx, sz, sz, 24, ['rgba(16,24,12,0.45)', 'rgba(14,12,10,0.38)'], 18, 48, 701);
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(6, 4);
    const bump = new T.CanvasTexture(b);
    bump.wrapS = bump.wrapT = T.RepeatWrapping;
    bump.repeat.set(6, 4);
    return new T.MeshStandardMaterial({
      map,
      bumpMap: bump,
      bumpScale: 0.045,
      roughness: 0.92,
      metalness: 0.02,
      envMapIntensity: 0.015
    });
  };

  // 4. Exterior Half-Octagon Concrete Geometric Roster Balustrade (flat panel tiling — muted dark stone!)
  const makeRosterAlphaMat = () => {
    const w = 128, h = 128;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#36332c';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillRect(0, h - 14, w, 14);
    ctx.fillRect(0, 0, 12, h);
    ctx.fillRect(w - 12, 0, 12, h);

    ctx.strokeStyle = '#312e28';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(12, 14); ctx.lineTo(w - 12, h - 14);
    ctx.moveTo(w - 12, 14); ctx.lineTo(12, h - 14);
    ctx.stroke();

    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 14);
    ctx.lineTo(w - 12, h * 0.5);
    ctx.lineTo(w * 0.5, h - 14);
    ctx.lineTo(12, h * 0.5);
    ctx.closePath();
    ctx.stroke();

    paintSoftWashes(ctx, w, h, 18, ['rgba(18,22,14,0.22)', 'rgba(14,13,11,0.22)'], 14, 34, 801);

    const tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(2, 1);
    return new T.MeshStandardMaterial({
      map: tex,
      alphaTest: 0.5,
      side: T.DoubleSide,
      roughness: 0.96,
      metalness: 0.01,
      envMapIntensity: 0.012
    });
  };

  // 5. L2 Iron-Barred Window & Perforated Upper Vent Grille Texture
  const makeGrilleAlphaMat = () => {
    const w = 128, h = 256;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#181512';
    ctx.fillRect(0, 0, w, 12);
    ctx.fillRect(0, h - 12, w, 12);
    ctx.fillRect(0, 0, 10, h);
    ctx.fillRect(w - 10, 0, 10, h);
    ctx.fillRect(0, 64, w, 10);

    ctx.fillStyle = '#2d2a24';
    ctx.fillRect(10, 12, w - 20, 52);
    ctx.globalCompositeOperation = 'destination-out';
    for (let vx = 28; vx <= w - 28; vx += 24) {
      for (let vy = 26; vy <= 52; vy += 24) {
        ctx.beginPath(); ctx.arc(vx, vy, 7, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'source-over';

    ctx.fillStyle = '#171412';
    for (let bx = 26; bx <= w - 26; bx += 19) {
      ctx.fillRect(bx - 3, 74, 6, h - 86);
    }
    ctx.fillRect(10, 134, w - 20, 6);
    ctx.fillRect(10, 194, w - 20, 6);

    const tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding;
    return new T.MeshStandardMaterial({
      map: tex,
      alphaTest: 0.5,
      side: T.DoubleSide,
      roughness: 0.90,
      metalness: 0.20,
      envMapIntensity: 0.012
    });
  };

  // 6. Soft Brushed & Gently Patinated Steel / Rusted Iron (zero harsh speckled dots!)
  const makeSoftMetalMat = (baseHex: string, tintColors: string[], repU: number, repV: number, roughness: number, metalness: number, seedBase: number) => {
    const sz = 256;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const b = document.createElement('canvas'); b.width = sz; b.height = sz;
    const ctx = c.getContext('2d')!;
    const bCtx = b.getContext('2d')!;

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, sz, sz);
    bCtx.fillStyle = '#7e7e7e';
    bCtx.fillRect(0, 0, sz, sz);

    // Subtle soft patina washes (blends gently!)
    paintSoftWashes(ctx, sz, sz, 48, tintColors, 22, 74, seedBase);
    paintSoftWashes(bCtx, sz, sz, 36, ['rgba(110,110,110,0.22)', 'rgba(145,145,145,0.20)'], 18, 56, seedBase + 50);

    // Fine vertical brush/patina sheen streaks
    for (let s = 0; s < 28; s++) {
      ctx.fillStyle = s % 2 === 0 ? 'rgba(14,13,12,0.12)' : 'rgba(70,74,78,0.08)';
      ctx.fillRect(pr(seedBase + s * 37) * sz, 0, 2 + pr(seedBase + s * 11) * 5, sz);
    }

    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(repU, repV);
    const bump = new T.CanvasTexture(b);
    bump.wrapS = bump.wrapT = T.RepeatWrapping;
    bump.repeat.set(repU, repV);
    return new T.MeshStandardMaterial({
      map,
      bumpMap: bump,
      bumpScale: 0.015,
      roughness,
      metalness,
      envMapIntensity: 0.018
    });
  };

  // 7. Perforated Diamond-Plate Stair Tread Texture (soft patina)
  const makeStairTreadMat = () => {
    const sz = 128;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const b = document.createElement('canvas'); b.width = sz; b.height = sz;
    const ctx = c.getContext('2d')!;
    const bCtx = b.getContext('2d')!;
    ctx.fillStyle = '#202225';
    ctx.fillRect(0, 0, sz, sz);
    bCtx.fillStyle = '#686868';
    bCtx.fillRect(0, 0, sz, sz);
    for (let y = 10; y < sz; y += 16) {
      for (let x = 10; x < sz; x += 16) {
        ctx.fillStyle = '#2b2e32';
        ctx.fillRect(x - 3, y - 1, 6, 3);
        bCtx.fillStyle = '#b8b8b8';
        bCtx.fillRect(x - 3, y - 1, 6, 3);
      }
    }
    paintSoftWashes(ctx, sz, sz, 16, ['rgba(52,27,17,0.22)', 'rgba(14,14,14,0.24)'], 16, 44, 911);
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(2, 1);
    const bump = new T.CanvasTexture(b);
    bump.wrapS = bump.wrapT = T.RepeatWrapping;
    bump.repeat.set(2, 1);
    return new T.MeshStandardMaterial({
      map,
      bumpMap: bump,
      bumpScale: 0.024,
      roughness: 0.88,
      metalness: 0.20,
      envMapIntensity: 0.018
    });
  };

  // 8. Giant Riveted Steel Tank Plates (soft weathered patina & rivet rows)
  const makeTankSteelMat = () => {
    const sz = 512;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const b = document.createElement('canvas'); b.width = sz; b.height = sz;
    const ctx = c.getContext('2d')!;
    const bCtx = b.getContext('2d')!;
    ctx.fillStyle = '#202427';
    ctx.fillRect(0, 0, sz, sz);
    bCtx.fillStyle = '#6c6c6c';
    bCtx.fillRect(0, 0, sz, sz);

    ctx.strokeStyle = '#131517';
    ctx.lineWidth = 3;
    bCtx.strokeStyle = '#363636';
    bCtx.lineWidth = 3;
    for (let y = 0; y <= sz; y += 128) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(sz, y); ctx.stroke();
      bCtx.beginPath(); bCtx.moveTo(0, y); bCtx.lineTo(sz, y); bCtx.stroke();
      for (let rx = 8; rx < sz; rx += 16) {
        ctx.fillStyle = '#353a3e';
        ctx.beginPath(); ctx.arc(rx, Math.min(sz - 6, y + 8), 2.5, 0, Math.PI * 2); ctx.fill();
        bCtx.fillStyle = '#d4d4d4';
        bCtx.beginPath(); bCtx.arc(rx, Math.min(sz - 6, y + 8), 2.5, 0, Math.PI * 2); bCtx.fill();
      }
    }
    for (let x = 0; x <= sz; x += 128) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, sz); ctx.stroke();
      for (let ry = 16; ry < sz; ry += 16) {
        ctx.fillStyle = '#353a3e';
        ctx.beginPath(); ctx.arc(Math.min(sz - 6, x + 8), ry, 2.5, 0, Math.PI * 2); ctx.fill();
        bCtx.fillStyle = '#d4d4d4';
        bCtx.beginPath(); bCtx.arc(Math.min(sz - 6, x + 8), ry, 2.5, 0, Math.PI * 2); bCtx.fill();
      }
    }
    paintSoftWashes(ctx, sz, sz, 48, ['rgba(54,26,16,0.28)', 'rgba(14,16,15,0.26)'], 28, 86, 1021);

    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(3, 2);
    const bump = new T.CanvasTexture(b);
    bump.wrapS = bump.wrapT = T.RepeatWrapping;
    bump.repeat.set(3, 2);
    return new T.MeshStandardMaterial({
      map,
      bumpMap: bump,
      bumpScale: 0.03,
      roughness: 0.85,
      metalness: 0.24,
      envMapIntensity: 0.02
    });
  };

  // 9. Stenciled Electrical Control Box Texture
  const makeControlPanelMat = () => {
    const w = 256, h = 256;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#242826';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#141615';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#6e561b';
    ctx.fillRect(46, 36, 164, 42);
    ctx.fillStyle = '#161614';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SUAR 220V', 128, 64);
    ctx.fillStyle = '#181a18';
    ctx.fillRect(46, 168, 164, 10);
    ctx.fillRect(46, 188, 164, 10);
    ctx.fillRect(46, 208, 164, 10);
    paintSoftWashes(ctx, w, h, 24, ['rgba(56,28,16,0.22)', 'rgba(14,14,12,0.22)'], 18, 52, 1101);
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    return new T.MeshStandardMaterial({
      map,
      roughness: 0.86,
      metalness: 0.18,
      envMapIntensity: 0.018
    });
  };

  // 10. Pressure Manometer Dial Texture
  const makeGaugeDialMat = () => {
    const sz = 128;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#686254';
    ctx.fillRect(0, 0, sz, sz);
    ctx.strokeStyle = '#1a1815';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(64, 64, 54, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
      ctx.beginPath();
      ctx.moveTo(64 + Math.cos(a) * 38, 64 + Math.sin(a) * 38);
      ctx.lineTo(64 + Math.cos(a) * 48, 64 + Math.sin(a) * 48);
      ctx.stroke();
    }
    ctx.strokeStyle = '#701a16';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(94, 42); ctx.stroke();
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    return new T.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.1, envMapIntensity: 0.02 });
  };

  // 11. Soft Weathered Water Height Gauge Board
  const makeGaugeBoardMat = () => {
    const w = 128, h = 512;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#48453c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#241812';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#491a16';
    ctx.fillRect(10, 12, w - 20, 74);

    ctx.fillStyle = '#141412';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 20; i++) {
      const y = 32 + (i / 20) * (h - 64);
      const isMajor = i % 4 === 0;
      ctx.fillRect(12, y, isMajor ? 46 : 24, isMajor ? 4 : 2);
      if (isMajor) {
        const val = 5 - Math.floor(i / 4);
        ctx.fillText(`${val}m`, w - 16, y + 9);
      }
    }
    paintSoftWashes(ctx, w, h, 26, ['rgba(52,24,14,0.28)', 'rgba(14,14,12,0.22)'], 18, 48, 1205);
    const tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding;
    return new T.MeshStandardMaterial({ map: tex, roughness: 0.90, metalness: 0.14, envMapIntensity: 0.015 });
  };

  // 12. Aged Dark Jati Wood Texture
  const makeDarkWoodMat = () => {
    const sz = 128;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#251c14';
    ctx.fillRect(0, 0, sz, sz);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(14,10,7,0.35)' : 'rgba(50,36,24,0.28)';
      ctx.fillRect(0, pr(i * 19) * sz, sz, 2 + pr(i * 7) * 5);
    }
    const tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    return new T.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0.02, envMapIntensity: 0.012 });
  };

  cachedTowerMats = {
    brickExtMat: makeExteriorBrickMat(),
    brickIntMat: makeInteriorPlasterMat(),
    concreteMat: makeWeatheredConcreteMat('#393630', 2, 2, false),
    floorMat: makeWeatheredConcreteMat('#282723', 4, 4, true),
    roofTileMat: makeRoofTileMat(),
    rosterMat: makeRosterAlphaMat(),
    grilleMat: makeGrilleAlphaMat(),
    steelPipeMat: makeSoftMetalMat('#222629', ['rgba(52,27,16,0.24)', 'rgba(16,17,18,0.28)'], 2, 4, 0.86, 0.22, 1301),
    stairTreadMat: makeStairTreadMat(),
    tankSteelMat: makeTankSteelMat(),
    rustIronMat: makeSoftMetalMat('#251d18', ['rgba(62,28,15,0.28)', 'rgba(18,15,13,0.26)'], 2, 3, 0.91, 0.16, 1401),
    valveRedMat: makeSoftMetalMat('#461a16', ['rgba(34,18,13,0.28)', 'rgba(16,12,11,0.24)'], 1, 1, 0.85, 0.16, 1501),
    brassMat: makeSoftMetalMat('#4f4021', ['rgba(36,28,14,0.26)', 'rgba(72,58,30,0.18)'], 1, 1, 0.70, 0.34, 1601),
    gaugeDialMat: makeGaugeDialMat(),
    panelBoxMat: makeControlPanelMat(),
    oilPuddleMat: new T.MeshStandardMaterial({ color: 0x0b0c0a, roughness: 0.18, metalness: 0.40, envMapIntensity: 0.04 }),
    woodTrussMat: makeDarkWoodMat(),
    gaugeBoardMat: makeGaugeBoardMat(),
    lampBulbWarmMat: new T.MeshBasicMaterial({ color: 0xfef08a }),
    lampBulbCoolMat: new T.MeshBasicMaterial({ color: 0xbfdbfe })
  };

  return cachedTowerMats;
}

/**
 * Procedural Dutch Colonial 4-Story Water Tower ("Menara Air Kolonial 6.50m x 6.50m x 24.00m")
 * Matching architectural elevation & cross-section blueprints with exterior-only half-octagon balconies,
 * guided non-clipping spiral staircase enclosure, soft weathered patina, and multi-floor navigation.
 */
export function buildColonialWaterTower(
  api: SectorApi,
  parentGrp: THREE.Group,
  wx: number,
  wyGround: number,
  wz: number,
  rotY: number,
  initialBeaconLit = false
): ColonialWaterTowerInstance {
  const { THREE: T, addWorldWallCollider, registerWalkBox, registerWarmLight, expPt } = api;
  const mats = ensureWaterTowerMaterials(T);

  const g = new THREE.Group();
  const baseDrop = -0.10;
  g.position.set(wx, wyGround + baseDrop, wz);
  g.rotation.y = rotY;
  parentGrp.add(g);

  const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
  const worldToLocalXZ = (pwx: number, pwz: number): [number, number] => {
    const dx = pwx - wx, dz = pwz - wz;
    return [dx * cosR - dz * sinR, dx * sinR + dz * cosR];
  };
  const localToWorldXZ = (lx: number, lz: number): [number, number] => [
    wx + lx * cosR + lz * sinR,
    wz - lx * sinR + lz * cosR
  ];

  // Key elevations
  const plinthH = 0.24;
  const l1 = plinthH;
  const l2 = l1 + 5.50;
  const l3 = l1 + 11.00;
  const l4 = l1 + 15.00;
  const corniceTop = l1 + 20.50;
  const roofH = 2.70;
  const roofPeakLocal = corniceTop + roofH;
  const rodTipLocal = l1 + 24.00;

  const floor1Y = wyGround + baseDrop + l1;
  const floor2Y = wyGround + baseDrop + l2;
  const floor3Y = wyGround + baseDrop + l3;
  const floor4Y = wyGround + baseDrop + l4;
  const corniceY = wyGround + baseDrop + corniceTop;
  const roofPeakY = wyGround + baseDrop + roofPeakLocal;
  const rodTipY = wyGround + baseDrop + rodTipLocal;

  let lastObservedPlayerY = floor1Y;
  const colliders: WaterTowerColliderAABB[] = [];
  const batch = new StaticBoxBatcher();

  const floorRangeWorld = (floor: 0 | 1 | 2 | 3 | 4): [number, number] => {
    if (floor === 0) return [floor1Y - 1.0, floor4Y + 6.0];
    if (floor === 1) return [floor1Y - 0.5, floor2Y - 0.25];
    if (floor === 2) return [floor2Y - 0.35, floor3Y - 0.25];
    if (floor === 3) return [floor3Y - 0.35, floor4Y - 0.25];
    return [floor4Y - 0.35, floor4Y + 5.2];
  };

  const registerCol = (
    lx: number,
    lyMid: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    tag: string,
    floor: 0 | 1 | 2 | 3 | 4,
    customMinY?: number,
    customMaxY?: number
  ) => {
    const [defMinY, defMaxY] = floorRangeWorld(floor);
    const minY = customMinY ?? defMinY;
    const maxY = customMaxY ?? defMaxY;
    colliders.push({
      tag,
      floor,
      minX: lx - w * 0.5,
      maxX: lx + w * 0.5,
      minY: lyMid - h * 0.5,
      maxY: lyMid + h * 0.5,
      minZ: lz - d * 0.5,
      maxZ: lz + d * 0.5
    });
    addWorldWallCollider(g, lx, lz, rotY, w * 0.5, d * 0.5, tag, minY, maxY, true);
  };

  const addBatchedBox = (
    pool: string,
    lx: number,
    lyBase: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    floor: 0 | 1 | 2 | 3 | 4 | null,
    tag = 'watertower-wall',
    uvRate = 0.42,
    customMinY?: number,
    customMaxY?: number
  ) => {
    batch.addBox(pool, lx, lyBase + h * 0.5, lz, w, h, d, uvRate, uvRate);
    if (floor !== null) registerCol(lx, lyBase + h * 0.5, lz, w, h, d, tag, floor, customMinY, customMaxY);
  };

  const wallT = 0.34;
  const extT = 0.22;
  const intT = 0.12;
  const halfSpan = 3.25;
  const wallMid = halfSpan - wallT * 0.5;
  const extMid = halfSpan - extT * 0.5;
  const intMid = halfSpan - extT - intT * 0.5;

  const addWallSegX = (
    zSign: 1 | -1,
    xMin: number,
    xMax: number,
    yBase: number,
    h: number,
    floor: 0 | 1 | 2 | 3 | 4 | null,
    tag: string,
    customMinY?: number,
    customMaxY?: number
  ) => {
    const w = xMax - xMin;
    if (w <= 0.02 || h <= 0.02) return;
    const cx = (xMin + xMax) * 0.5;
    batch.addBox('brickExt', cx, yBase + h * 0.5, zSign * extMid, w, h, extT, 0.38, 0.38);
    batch.addBox('brickInt', cx, yBase + h * 0.5, zSign * intMid, w, h, intT, 0.26, 0.26);
    if (floor !== null) registerCol(cx, yBase + h * 0.5, zSign * wallMid, w, h, wallT, tag, floor, customMinY, customMaxY);
  };

  const addWallSegZ = (
    xSign: 1 | -1,
    zMin: number,
    zMax: number,
    yBase: number,
    h: number,
    floor: 0 | 1 | 2 | 3 | 4 | null,
    tag: string,
    customMinY?: number,
    customMaxY?: number
  ) => {
    const d = zMax - zMin;
    if (d <= 0.02 || h <= 0.02) return;
    const cz = (zMin + zMax) * 0.5;
    batch.addBox('brickExt', xSign * extMid, yBase + h * 0.5, cz, extT, h, d, 0.38, 0.38);
    batch.addBox('brickInt', xSign * intMid, yBase + h * 0.5, cz, intT, h, d, 0.26, 0.26);
    if (floor !== null) registerCol(xSign * wallMid, yBase + h * 0.5, cz, wallT, h, d, tag, floor, customMinY, customMaxY);
  };

  // =========================================================================
  // 1. PONDASI BETON MASSA, WAINSCOTING INTERIOR & LANTAI DASAR (±0.00m)
  // =========================================================================
  addBatchedBox('concrete', 0, 0, 0, 7.40, plinthH, 7.40, null, 'wt-plinth', 0.32);
  addBatchedBox('concrete', 0, 0, 4.00, 2.60, plinthH * 0.62, 0.72, null, 'wt-step', 0.4);
  addBatchedBox('floor', 0, l1 - 0.03, 0, 5.84, 0.04, 5.84, null, 'wt-l1-floor', 0.30);

  for (const fy of [l1, l2, l3, l4]) {
    addBatchedBox('concrete', 0, fy, -2.89, 5.78, 0.82, 0.06, null, 'wt-dado-n', 0.35);
    addBatchedBox('concrete', -2.89, fy, 0, 0.06, 0.82, 5.78, null, 'wt-dado-w', 0.35);
    addBatchedBox('concrete', 2.89, fy, 0, 0.06, 0.82, 5.78, null, 'wt-dado-e', 0.35);
    if (fy === l1) {
      addBatchedBox('concrete', -1.92, fy, 2.89, 1.94, 0.82, 0.06, null, 'wt-dado-s-l', 0.35);
      addBatchedBox('concrete', 1.92, fy, 2.89, 1.94, 0.82, 0.06, null, 'wt-dado-s-r', 0.35);
    } else if (fy === l2) {
      addBatchedBox('concrete', 0, fy, 2.89, 5.78, 0.82, 0.06, null, 'wt-dado-s2', 0.35);
    }
  }

  // =========================================================================
  // 2. DINDING BATA EKSPOS TUA (6.50m x 6.50m, Tinggi +20.50m) + BUKAAN
  // =========================================================================
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = sx * 3.06;
      const pz = sz * 3.06;
      addBatchedBox('concrete', px, 0, pz, 0.62, corniceTop - 0.32, 0.62, 0, 'wt-corner-pilaster', 0.34);
      addBatchedBox('concrete', px, l1, pz, 0.72, 0.65, 0.72, null, 'wt-pilaster-base', 0.4);
      addBatchedBox('concrete', px, corniceTop - 0.95, pz, 0.70, 0.48, 0.70, null, 'wt-pilaster-cap', 0.4);
    }
  }

  for (const bandY of [l2 - 0.14, l3 - 0.14, l4 - 0.14]) {
    addBatchedBox('concrete', 0, bandY, 3.27, 6.68, 0.24, 0.14, null, 'wt-band', 0.4);
    addBatchedBox('concrete', 0, bandY, -3.27, 6.68, 0.24, 0.14, null, 'wt-band', 0.4);
    addBatchedBox('concrete', 3.27, bandY, 0, 0.14, 0.24, 6.68, null, 'wt-band', 0.4);
    addBatchedBox('concrete', -3.27, bandY, 0, 0.14, 0.24, 6.68, null, 'wt-band', 0.4);
  }
  addBatchedBox('concrete', 0, corniceTop - 0.38, 3.32, 6.86, 0.38, 0.30, null, 'wt-cornice', 0.4);
  addBatchedBox('concrete', 0, corniceTop - 0.38, -3.32, 6.86, 0.38, 0.30, null, 'wt-cornice', 0.4);
  addBatchedBox('concrete', 3.32, corniceTop - 0.38, 0, 0.30, 0.38, 6.86, null, 'wt-cornice', 0.4);
  addBatchedBox('concrete', -3.32, corniceTop - 0.38, 0, 0.30, 0.38, 6.86, null, 'wt-cornice', 0.4);

  // --- FRONT WALL (+Z) ---
  addWallSegX(1, -2.85, -0.92, l1, 5.50, 1, 'wt-f-l1-l');
  addWallSegX(1, 0.92, 2.85, l1, 5.50, 1, 'wt-f-l1-r');
  addWallSegX(1, -0.92, 0.92, l1 + 2.85, 2.65, null, 'wt-f-l1-hdr');
  registerCol(0, l1 + 4.18, wallMid, 1.90, 2.65, wallT, 'wt-f-l1-hdr-col', 2, floor1Y + 2.85, floor2Y + 1.0);
  addBatchedBox('concrete', 0, l1 + 2.86, 3.28, 2.15, 0.24, 0.16, null, 'wt-door-arch', 0.5);

  addWallSegX(1, -2.85, 2.85, l2, 1.35, 2, 'wt-f-l2-bot');
  addWallSegX(1, -2.85, -1.24, l2 + 1.35, 2.30, 2, 'wt-f-l2-l');
  addWallSegX(1, -0.40, 0.40, l2 + 1.35, 2.30, 2, 'wt-f-l2-mid');
  addWallSegX(1, 1.24, 2.85, l2 + 1.35, 2.30, 2, 'wt-f-l2-r');
  addWallSegX(1, -2.85, 2.85, l2 + 3.65, 1.85, null, 'wt-f-l2-top');
  for (const wxPos of [-0.82, 0.82]) {
    const winMesh = new T.Mesh(new T.PlaneGeometry(0.86, 2.32), mats.grilleMat);
    winMesh.position.set(wxPos, l2 + 1.35 + 1.16, wallMid + 0.04);
    winMesh.userData.noCastShadow = true;
    g.add(winMesh);
    addBatchedBox('concrete', wxPos, l2 + 1.25, 3.27, 0.98, 0.12, 0.16, null, 'wt-win-sill', 0.5);
    addBatchedBox('concrete', wxPos, l2 + 3.62, 3.22, 0.96, 0.12, 0.14, null, 'wt-win-hdr', 0.5);
    registerCol(wxPos, l2 + 2.50, wallMid, 0.88, 2.30, wallT, 'wt-f-l2-grille-col', 2);
  }

  addWallSegX(1, -2.85, -0.76, l3, 4.00, 3, 'wt-f-l3-l');
  addWallSegX(1, 0.76, 2.85, l3, 4.00, 3, 'wt-f-l3-r');
  addWallSegX(1, -0.76, 0.76, l3 + 2.55, 1.45, null, 'wt-f-l3-hdr');
  addBatchedBox('concrete', 0, l3 + 2.56, 3.26, 1.72, 0.18, 0.14, null, 'wt-f-l3-arch', 0.5);

  addWallSegX(1, -2.85, -0.76, l4, 5.50, 4, 'wt-f-l4-l');
  addWallSegX(1, 0.76, 2.85, l4, 5.50, 4, 'wt-f-l4-r');
  addWallSegX(1, -0.76, 0.76, l4 + 2.55, 2.95, null, 'wt-f-l4-hdr');
  addBatchedBox('concrete', 0, l4 + 2.56, 3.26, 1.72, 0.18, 0.14, null, 'wt-f-l4-arch', 0.5);

  // --- BACK WALL (-Z) ---
  addWallSegX(-1, -2.85, 2.85, l1, 5.50, 1, 'wt-back-l1');
  addWallSegX(-1, -2.85, 2.85, l2, 1.65, 2, 'wt-back-l2-bot');
  addWallSegX(-1, -2.85, -0.45, l2 + 1.65, 1.95, 2, 'wt-back-l2-l');
  addWallSegX(-1, 0.45, 2.85, l2 + 1.65, 1.95, 2, 'wt-back-l2-r');
  addWallSegX(-1, -2.85, 2.85, l2 + 3.60, 1.90, null, 'wt-back-l2-top');
  const backGrille = new T.Mesh(new T.PlaneGeometry(0.92, 1.96), mats.grilleMat);
  backGrille.position.set(0, l2 + 1.65 + 0.98, -wallMid - 0.04);
  backGrille.rotation.y = Math.PI;
  backGrille.userData.noCastShadow = true;
  g.add(backGrille);
  registerCol(0, l2 + 2.60, -wallMid, 0.96, 2.0, wallT, 'wt-back-l2-grille', 2);
  addWallSegX(-1, -2.85, 2.85, l3, 4.00, 3, 'wt-back-l3');
  addWallSegX(-1, -2.85, 2.85, l4, 5.50, 4, 'wt-back-l4');

  // --- LEFT (-X) & RIGHT (+X) SIDE WALLS ---
  for (const side of [-1, 1] as const) {
    const xPos = side * wallMid;
    const tagPrefix = side < 0 ? 'wt-left' : 'wt-right';
    addWallSegZ(side, -2.85, 2.85, l1, 5.50, 1, `${tagPrefix}-l1`);
    addWallSegZ(side, -2.85, 2.85, l2, 1.35, 2, `${tagPrefix}-l2-bot`);
    addWallSegZ(side, -2.85, -0.52, l2 + 1.35, 2.30, 2, `${tagPrefix}-l2-n`);
    addWallSegZ(side, 0.52, 2.85, l2 + 1.35, 2.30, 2, `${tagPrefix}-l2-s`);
    addWallSegZ(side, -2.85, 2.85, l2 + 3.65, 1.85, null, `${tagPrefix}-l2-top`);
    const sideGrille = new T.Mesh(new T.PlaneGeometry(1.06, 2.32), mats.grilleMat);
    sideGrille.position.set(xPos + side * 0.04, l2 + 1.35 + 1.16, 0);
    sideGrille.rotation.y = side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    sideGrille.userData.noCastShadow = true;
    g.add(sideGrille);
    registerCol(xPos, l2 + 2.50, 0, wallT, 2.30, 1.06, `${tagPrefix}-l2-grille`, 2);
    addBatchedBox('concrete', xPos + side * 0.18, l2 + 1.25, 0, 0.16, 0.12, 1.18, null, `${tagPrefix}-sill`, 0.5);

    addWallSegZ(side, -2.85, -0.76, l3, 4.00, 3, `${tagPrefix}-l3-n`);
    addWallSegZ(side, 0.76, 2.85, l3, 4.00, 3, `${tagPrefix}-l3-s`);
    addWallSegZ(side, -0.76, 0.76, l3 + 2.55, 1.45, null, `${tagPrefix}-l3-hdr`);
    addBatchedBox('concrete', xPos + side * 0.18, l3 + 2.56, 0, 0.14, 0.18, 1.72, null, `${tagPrefix}-l3-arch`, 0.5);

    addWallSegZ(side, -2.85, -0.76, l4, 5.50, 4, `${tagPrefix}-l4-n`);
    addWallSegZ(side, 0.76, 2.85, l4, 5.50, 4, `${tagPrefix}-l4-s`);
    addWallSegZ(side, -0.76, 0.76, l4 + 2.55, 2.95, null, `${tagPrefix}-l4-hdr`);
    addBatchedBox('concrete', xPos + side * 0.18, l4 + 2.56, 0, 0.14, 0.18, 1.72, null, `${tagPrefix}-l4-arch`, 0.5);
  }

  // Front Swing Double Wooden Doors (±0.00m)
  const frontDoor = createColonialDoorAssembly(T, 'kupu-kupu', {
    tone: 'teak',
    width: 1.80,
    leafH: 2.38,
    bovenH: 0.44,
    wallThick: wallT,
    isDouble: true,
    totalWallH: 2.85,
    headerMat: mats.concreteMat
  });
  frontDoor.group.position.set(0, l1, wallMid);
  g.add(frontDoor.group);
  g.updateMatrixWorld(true);
  const doorWp = new T.Vector3(0, l1, wallMid).applyMatrix4(g.matrixWorld);
  const doorWb = registerWalkBox(doorWp.x, doorWp.z, rotY, 0.90, 0.24, 'watertower-front-door', true, false, floor1Y - 0.4, floor2Y - 0.25);
  api.registerColonialDoor?.({
    wx: doorWp.x,
    wz: doorWp.z,
    pivot: frontDoor.pivot,
    pivot2: frontDoor.pivot2,
    walkBox: doorWb,
    openAngle: 1.52,
    label: 'Pintu Ganda Menara Air'
  });

  // =========================================================================
  // 3. EXTERIOR-ONLY HALF-OCTAGONAL BALCONIES (ZERO RAILINGS INSIDE DOORWAYS!)
  // =========================================================================
  // Build crisp projecting exterior 5-sided half-octagon deck + corbel + outer-only roster panels
  const makeHalfOctDeckGeo = (scaleR: number, thick: number) => {
    // 2D shape in XY (extruded along +Z, then rotated X = -PI/2 -> extrudes UP in Y!)
    // X = horizontal along wall, Y_2d = outward distance (+Z in world after rotateX(-PI/2) if we negate Y_2d!)
    const s = new T.Shape();
    const xOut = 1.36 * scaleR;
    const xTip = 0.57 * scaleR;
    const dSide = 0.68 * scaleR;
    const dTip = 1.48 * scaleR;
    s.moveTo(-xOut, 0);
    s.lineTo(-xOut, -dSide);
    s.lineTo(-xTip, -dTip);
    s.lineTo(xTip, -dTip);
    s.lineTo(xOut, -dSide);
    s.lineTo(xOut, 0);
    s.closePath();
    const geo = new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false });
    geo.rotateX(-Math.PI * 0.5);
    return geo;
  };
  const sharedBalcDeckGeo = makeHalfOctDeckGeo(1.0, 0.22);
  const sharedCorbel1Geo = makeHalfOctDeckGeo(0.84, 0.24);
  const sharedCorbel2Geo = makeHalfOctDeckGeo(0.62, 0.26);

  // Outer perimeter segments of the projecting half-octagon (wall side completely open!)
  const halfOctPts: Array<[number, number]> = [
    [-1.34, -0.02],
    [-1.34, 0.66],
    [-0.56, 1.44],
    [0.56, 1.44],
    [1.34, 0.66],
    [1.34, -0.02]
  ];
  const buildOctagonalBalcony = (floor: 3 | 4, yFloor: number, faceDir: 'front' | 'left' | 'right') => {
    const balcGrp = new THREE.Group();
    if (faceDir === 'front') {
      balcGrp.position.set(0, yFloor, 3.24);
    } else if (faceDir === 'left') {
      balcGrp.position.set(-3.24, yFloor, 0);
      balcGrp.rotation.y = -Math.PI * 0.5;
    } else {
      balcGrp.position.set(3.24, yFloor, 0);
      balcGrp.rotation.y = Math.PI * 0.5;
    }
    g.add(balcGrp);

    // Exterior cantilever floor deck & stepped corbel brackets strictly beneath yFloor!
    const deckM = new T.Mesh(sharedBalcDeckGeo, mats.concreteMat);
    deckM.position.y = -0.22;
    deckM.castShadow = true;
    deckM.receiveShadow = true;
    const corb1 = new T.Mesh(sharedCorbel1Geo, mats.concreteMat);
    corb1.position.y = -0.46;
    const corb2 = new T.Mesh(sharedCorbel2Geo, mats.concreteMat);
    corb2.position.y = -0.72;
    balcGrp.add(deckM, corb1, corb2);

    // 5 Exterior Concrete Roster Railing Panels + Coping Stone Top Cap Rails + Corner Pillars
    const railH = 1.02;
    for (let s = 0; s < halfOctPts.length - 1; s++) {
      const [x1, z1] = halfOctPts[s];
      const [x2, z2] = halfOctPts[s + 1];
      const mx = (x1 + x2) * 0.5;
      const mz = (z1 + z2) * 0.5;
      const segLen = Math.hypot(x2 - x1, z2 - z1);
      const yaw = Math.atan2(x2 - x1, z2 - z1);

      const panel = new T.Mesh(new T.PlaneGeometry(segLen, railH), mats.rosterMat);
      panel.position.set(mx, railH * 0.5, mz);
      panel.rotation.y = yaw + Math.PI * 0.5;
      panel.userData.noCastShadow = true;
      balcGrp.add(panel);

      const cap = new T.Mesh(new T.BoxGeometry(0.16, 0.10, segLen + 0.08), mats.concreteMat);
      cap.position.set(mx, railH + 0.04, mz);
      cap.rotation.y = yaw;
      balcGrp.add(cap);
    }
    // Corner concrete newel posts on the 4 projecting vertices
    for (let vi = 1; vi <= 4; vi++) {
      const [vx, vz] = halfOctPts[vi];
      const post = new T.Mesh(new T.BoxGeometry(0.16, railH + 0.10, 0.16), mats.concreteMat);
      post.position.set(vx, (railH + 0.10) * 0.5, vz);
      balcGrp.add(post);
    }

    // Automatic AABB Colliders mapped back to tower local space for the 3 outer faces
    const railThick = 0.22;
    if (faceDir === 'front') {
      registerCol(0, yFloor + 0.55, 3.24 + 1.46, 1.85, 1.15, railThick, `wt-balc-f-${floor}-front`, floor);
      registerCol(-1.34, yFloor + 0.55, 3.24 + 0.72, railThick, 1.15, 1.42, `wt-balc-f-${floor}-l`, floor);
      registerCol(1.34, yFloor + 0.55, 3.24 + 0.72, railThick, 1.15, 1.42, `wt-balc-f-${floor}-r`, floor);
    } else if (faceDir === 'left') {
      registerCol(-3.24 - 1.46, yFloor + 0.55, 0, railThick, 1.15, 1.85, `wt-balc-l-${floor}-out`, floor);
      registerCol(-3.24 - 0.72, yFloor + 0.55, -1.34, 1.42, 1.15, railThick, `wt-balc-l-${floor}-n`, floor);
      registerCol(-3.24 - 0.72, yFloor + 0.55, 1.34, 1.42, 1.15, railThick, `wt-balc-l-${floor}-s`, floor);
    } else {
      registerCol(3.24 + 1.46, yFloor + 0.55, 0, railThick, 1.15, 1.85, `wt-balc-r-${floor}-out`, floor);
      registerCol(3.24 + 0.72, yFloor + 0.55, -1.34, 1.42, 1.15, railThick, `wt-balc-r-${floor}-n`, floor);
      registerCol(3.24 + 0.72, yFloor + 0.55, 1.34, 1.42, 1.15, railThick, `wt-balc-r-${floor}-s`, floor);
    }
  };

  for (const [flNum, yFl] of [[3, l3], [4, l4]] as Array<[3 | 4, number]>) {
    buildOctagonalBalcony(flNum, yFl, 'front');
    buildOctagonalBalcony(flNum, yFl, 'left');
    buildOctagonalBalcony(flNum, yFl, 'right');
  }

  // Vertical Rusted Water Level Indicator Board beside front balcony
  const gaugeBoard = new T.Mesh(new T.BoxGeometry(0.42, 8.60, 0.08), mats.gaugeBoardMat);
  gaugeBoard.position.set(1.78, l3 + 4.10, 3.30);
  g.add(gaugeBoard);
  const gaugePointer = new T.Mesh(new T.BoxGeometry(0.54, 0.14, 0.12), mats.valveRedMat);
  gaugePointer.position.set(1.78, l3 + 5.10, 3.34);
  g.add(gaugePointer);
  const gaugeWire = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 8.8, 4), mats.rustIronMat);
  gaugeWire.position.set(1.78, l3 + 4.20, 3.35);
  g.add(gaugeWire);

  // =========================================================================
  // 4. INTERIOR 4 LANTAI: POMPA DETAIL, TANGGA SPIRAL TERBUKA LEGA, TANGKI BAJA L4
  // =========================================================================
  const spiralCx = -1.38;
  const spiralCz = -1.38;

  // --- FLOOR SLABS WITH CORNER STAIRWELL CUTOUT (X: -2.92..+0.15, Z: -2.92..+0.20) ---
  const addCutoutSlabWithSpiral = (ySurf: number, flNum: 2 | 3) => {
    const slabH = 0.22;
    const yBase = ySurf - slabH;
    // South strip (Z: +0.20..+2.92, full width)
    addBatchedBox('floor', 0, yBase, 1.56, 5.84, slabH, 2.72, null, `wt-slab-l${flNum}-s`, 0.30);
    // East strip (X: +0.15..+2.92, Z: -2.92..+0.20)
    addBatchedBox('floor', 1.535, yBase, -1.36, 2.77, slabH, 3.12, null, `wt-slab-l${flNum}-e`, 0.30);

    // Double guardrail along South edge (Z = +0.20) — East landing edge (X = +0.15) stays WIDE OPEN (2.5m)!
    addBatchedBox('iron', -1.38, ySurf + 0.94, 0.20, 3.06, 0.055, 0.055, flNum, `wt-rail-l${flNum}-s-top`, 0.4);
    addBatchedBox('iron', -1.38, ySurf + 0.48, 0.20, 3.06, 0.04, 0.04, null, `wt-rail-l${flNum}-s-mid`, 0.4);
    for (const px of [-2.82, -1.90, -0.90, 0.15]) {
      addBatchedBox('iron', px, ySurf, 0.20, 0.055, 0.98, 0.055, null, `wt-post-l${flNum}`, 0.4);
    }
  };
  addCutoutSlabWithSpiral(l2, 2);
  addCutoutSlabWithSpiral(l3, 3);

  // L4 Slab (+15.00m) with Spacious Rectangular Stairwell Hatch Cutout (X: +0.80..+1.96, Z: -0.65..+1.15)
  const slab4H = 0.24;
  addBatchedBox('floor', -1.06, l4 - slab4H, 0, 3.72, slab4H, 5.84, null, 'wt-slab-l4-w', 0.30);
  addBatchedBox('floor', 2.44, l4 - slab4H, 0, 0.96, slab4H, 5.84, null, 'wt-slab-l4-e', 0.30);
  addBatchedBox('floor', 1.38, l4 - slab4H, 2.035, 1.16, slab4H, 1.77, null, 'wt-slab-l4-s', 0.30);
  addBatchedBox('floor', 1.38, l4 - slab4H, -1.785, 1.16, slab4H, 2.27, null, 'wt-slab-l4-n', 0.30);
  addBatchedBox('iron', 0.80, l4 + 0.94, 0.25, 0.055, 0.055, 1.80, 4, 'wt-l4-hatch-rail-w', 0.4);
  addBatchedBox('iron', 0.80, l4 + 0.48, 0.25, 0.04, 0.04, 1.80, null, 'wt-l4-hatch-rail-wm', 0.4);
  addBatchedBox('iron', 1.96, l4 + 0.94, 0.25, 0.055, 0.055, 1.80, 4, 'wt-l4-hatch-rail-e', 0.4);
  addBatchedBox('iron', 1.96, l4 + 0.48, 0.25, 0.04, 0.04, 1.80, null, 'wt-l4-hatch-rail-em', 0.4);
  addBatchedBox('iron', 1.38, l4 + 0.94, -0.65, 1.16, 0.055, 0.055, 4, 'wt-l4-hatch-rail-n', 0.4);
  for (const [hx, hz] of [[0.80, 1.14], [0.80, 0.25], [0.80, -0.65], [1.96, 1.14], [1.96, 0.25], [1.96, -0.65]]) {
    addBatchedBox('iron', hx, l4, hz, 0.055, 0.98, 0.055, null, 'wt-l4-hatch-post', 0.4);
  }

  // --- L1: DETAILED VINTAGE PUMP ROOM, CONTROL PANEL, MANOMETERS & UTILITY PROPS ---
  addBatchedBox('concrete', 1.32, l1, -1.05, 2.02, 0.26, 1.18, 1, 'wt-pump-pad', 0.45);
  addBatchedBox('iron', 1.32, l1 + 0.26, -1.05, 1.84, 0.08, 0.98, null, 'wt-pump-skid', 0.45);
  const floorDrainGrate = new T.Mesh(new T.BoxGeometry(0.95, 0.02, 0.52), mats.stairTreadMat);
  floorDrainGrate.position.set(1.32, l1 + 0.015, 0.25);
  g.add(floorDrainGrate);
  const oilPuddle = new T.Mesh(new T.CircleGeometry(0.75, 14), mats.oilPuddleMat);
  oilPuddle.rotation.x = -Math.PI * 0.5;
  oilPuddle.position.set(1.05, l1 + 0.02, -0.15);
  g.add(oilPuddle);

  const pumpMotor = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.78, 14), mats.steelPipeMat);
  pumpMotor.rotation.z = Math.PI * 0.5;
  pumpMotor.position.set(0.84, l1 + 0.68, -1.05);
  g.add(pumpMotor);
  const motorTermBox = new T.Mesh(new T.BoxGeometry(0.24, 0.22, 0.22), mats.rustIronMat);
  motorTermBox.position.set(0.84, l1 + 1.04, -1.05);
  g.add(motorTermBox);
  const finInst = new T.InstancedMesh(new T.CylinderGeometry(0.355, 0.355, 0.025, 14), mats.rustIronMat, 9);
  const dummy = new T.Object3D();
  for (let fi = 0; fi < 9; fi++) {
    dummy.position.set(0.56 + fi * 0.07, l1 + 0.68, -1.05);
    dummy.rotation.set(0, 0, Math.PI * 0.5);
    dummy.updateMatrix();
    finInst.setMatrixAt(fi, dummy.matrix);
  }
  finInst.instanceMatrix.needsUpdate = true;
  g.add(finInst);

  const couplingGuard = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 0.24, 10), mats.rustIronMat);
  couplingGuard.rotation.z = Math.PI * 0.5;
  couplingGuard.position.set(1.32, l1 + 0.68, -1.05);
  g.add(couplingGuard);
  const pumpVolute = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.34, 14), mats.steelPipeMat);
  pumpVolute.rotation.x = Math.PI * 0.5;
  pumpVolute.position.set(1.75, l1 + 0.72, -1.05);
  g.add(pumpVolute);
  const pumpFlywheel = new T.Mesh(new T.TorusGeometry(0.38, 0.045, 8, 18), mats.rustIronMat);
  pumpFlywheel.rotation.y = Math.PI * 0.5;
  pumpFlywheel.position.set(1.38, l1 + 0.70, -1.05);
  g.add(pumpFlywheel);

  const gaugeStem = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 0.32, 6), mats.brassMat);
  gaugeStem.position.set(1.75, l1 + 1.50, -1.25);
  const gaugeCase = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 0.06, 12), mats.brassMat);
  gaugeCase.rotation.x = Math.PI * 0.5;
  gaugeCase.position.set(1.75, l1 + 1.68, -1.25);
  const gaugeFace = new T.Mesh(new T.CircleGeometry(0.12, 12), mats.gaugeDialMat);
  gaugeFace.position.set(1.75, l1 + 1.68, -1.215);
  g.add(gaugeStem, gaugeCase, gaugeFace);

  const panelCabinet = new T.Mesh(new T.BoxGeometry(0.66, 0.92, 0.24), mats.panelBoxMat);
  panelCabinet.position.set(0.45, l1 + 1.38, -2.76);
  const panelLever = new T.Mesh(new T.BoxGeometry(0.05, 0.22, 0.10), mats.valveRedMat);
  panelLever.position.set(0.82, l1 + 1.38, -2.76);
  const panelLedMat = new T.MeshBasicMaterial({ color: initialBeaconLit ? 0x22c55e : 0xef4444 });
  const panelLed = new T.Mesh(new T.SphereGeometry(0.055, 8, 8), panelLedMat);
  panelLed.position.set(0.45, l1 + 1.66, -2.63);
  g.add(panelCabinet, panelLever, panelLed);

  addBatchedBox('steel', 0.32, l1 + 1.84, -2.84, 0.045, 3.60, 0.045, null, 'wt-conduit-1', 0.5);
  addBatchedBox('steel', 0.58, l1 + 1.84, -2.84, 0.045, 3.60, 0.045, null, 'wt-conduit-2', 0.5);
  addBatchedBox('steel', 0.45, l1 + 0.25, -2.84, 0.045, 0.68, 0.045, null, 'wt-conduit-3', 0.5);
  addBatchedBox('iron', 0.45, l1 + 1.92, -2.83, 0.36, 0.18, 0.10, null, 'wt-jbox', 0.5);

  addBatchedBox('wood', 2.48, l1 + 0.78, 1.80, 0.72, 0.08, 1.56, 1, 'wt-bench-top', 0.6);
  addBatchedBox('iron', 2.18, l1, 1.15, 0.08, 0.78, 0.08, null, 'wt-bench-leg1', 0.5);
  addBatchedBox('iron', 2.18, l1, 2.45, 0.08, 0.78, 0.08, null, 'wt-bench-leg2', 0.5);
  const benchCan = new T.Mesh(new T.BoxGeometry(0.26, 0.36, 0.18), mats.valveRedMat);
  benchCan.position.set(2.45, l1 + 1.04, 1.48);
  g.add(benchCan);

  const drumInst = new T.InstancedMesh(new T.CylinderGeometry(0.32, 0.32, 0.84, 12), mats.rustIronMat, 2);
  [[-1.60, l1 + 0.42, 2.48], [2.42, l1 + 0.42, 0.30]].forEach(([dx, dy, dz], idx) => {
    dummy.position.set(dx, dy, dz);
    dummy.rotation.set(0, idx * 0.8, 0);
    dummy.updateMatrix();
    drumInst.setMatrixAt(idx, dummy.matrix);
    registerCol(dx, dy, dz, 0.72, 0.9, 0.72, `wt-drum-${idx}`, 1);
  });
  drumInst.instanceMatrix.needsUpdate = true;
  g.add(drumInst);

  // --- MAIN Ø400MM RISER, OVERFLOW PIPE & WALL CLAMPS ---
  const riserPipe = new T.Mesh(new T.CylinderGeometry(0.20, 0.20, 15.8, 12), mats.steelPipeMat);
  riserPipe.position.set(2.35, l1 + 7.9, -2.25);
  g.add(riserPipe);
  registerCol(2.35, l1 + 7.9, -2.25, 0.58, 15.8, 0.58, 'wt-main-riser-pipe', 0);

  const pipeHoriz = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 1.35, 10), mats.steelPipeMat);
  pipeHoriz.rotation.x = Math.PI * 0.5;
  pipeHoriz.position.set(2.05, l1 + 1.35, -1.65);
  g.add(pipeHoriz);
  const pipeUpFeed = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 0.75, 10), mats.steelPipeMat);
  pipeUpFeed.position.set(1.75, l1 + 1.05, -1.05);
  g.add(pipeUpFeed);

  const l3TeeArm = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 0.95, 8), mats.steelPipeMat);
  l3TeeArm.rotation.z = Math.PI * 0.5;
  l3TeeArm.position.set(1.88, l3 + 1.35, -2.25);
  g.add(l3TeeArm);

  const overflowPipe = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 16.4, 10), mats.rustIronMat);
  overflowPipe.position.set(-2.38, l1 + 8.2, 2.20);
  g.add(overflowPipe);
  registerCol(-2.38, l1 + 8.2, 2.20, 0.42, 16.4, 0.42, 'wt-overflow-pipe', 0);

  const flangeTransforms: Array<[number, number, number]> = [
    [2.35, l1 + 1.4, -2.25], [2.35, l1 + 3.8, -2.25], [2.35, l2 + 1.5, -2.25],
    [2.35, l2 + 4.0, -2.25], [2.35, l3 + 1.4, -2.25], [2.35, l4 + 0.85, -2.25],
    [-2.38, l1 + 2.2, 2.20], [-2.38, l2 + 2.4, 2.20], [-2.38, l3 + 1.8, 2.20]
  ];
  const flangeInst = new T.InstancedMesh(new T.CylinderGeometry(0.28, 0.28, 0.10, 12), mats.rustIronMat, flangeTransforms.length);
  flangeTransforms.forEach(([fx, fy, fz], idx) => {
    dummy.position.set(fx, fy, fz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    flangeInst.setMatrixAt(idx, dummy.matrix);
  });
  flangeInst.instanceMatrix.needsUpdate = true;

  const clampYLevels = [l1 + 2.6, l2 + 2.6, l3 + 2.6, l4 + 1.6];
  const clampInst = new T.InstancedMesh(new T.BoxGeometry(0.14, 0.14, 0.72), mats.rustIronMat, clampYLevels.length * 2);
  clampYLevels.forEach((cy, idx) => {
    dummy.position.set(2.58, cy, -2.48);
    dummy.rotation.set(0, Math.PI * 0.25, 0);
    dummy.updateMatrix();
    clampInst.setMatrixAt(idx * 2, dummy.matrix);

    dummy.position.set(-2.58, cy, 2.44);
    dummy.rotation.set(0, Math.PI * 0.25, 0);
    dummy.updateMatrix();
    clampInst.setMatrixAt(idx * 2 + 1, dummy.matrix);
  });
  clampInst.instanceMatrix.needsUpdate = true;

  const valveSpots: Array<[number, number, number, number]> = [
    [2.05, l1 + 1.35, -1.42, 0],
    [1.42, l3 + 1.35, -2.25, Math.PI * 0.5],
    [2.08, l4 + 1.15, -2.25, Math.PI * 0.5],
    [1.45, l1 + 0.95, -0.78, 0]
  ];
  const valveInst = new T.InstancedMesh(new T.TorusGeometry(0.18, 0.032, 6, 14), mats.valveRedMat, valveSpots.length);
  valveSpots.forEach(([vx, vy, vz, ry], idx) => {
    dummy.position.set(vx, vy, vz);
    dummy.rotation.set(0, ry, 0);
    dummy.updateMatrix();
    valveInst.setMatrixAt(idx, dummy.matrix);
  });
  valveInst.instanceMatrix.needsUpdate = true;
  g.add(flangeInst, clampInst, valveInst);

  // --- L1 -> L2 -> L3: WIDE WALKABLE HELICAL IRON SPIRAL STAIRCASE (NW CORNER SHAFT) ---
  const spiralPole = new T.Mesh(new T.CylinderGeometry(0.14, 0.16, 12.4, 12), mats.rustIronMat);
  spiralPole.position.set(spiralCx, l1 + 6.2, spiralCz);
  g.add(spiralPole);
  // Slender pole collider (0.24 x 0.24) leaving generous 0.55m lane width around entire 360 deg turn!
  registerCol(spiralCx, l1 + 5.8, spiralCz, 0.24, 11.8, 0.24, 'wt-spiral-pole', 0);

  for (const fy of [l1 + 0.04, l2, l3]) {
    const collar = new T.Mesh(new T.CylinderGeometry(0.24, 0.26, 0.10, 12), mats.rustIronMat);
    collar.position.set(spiralCx, fy, spiralCz);
    g.add(collar);
  }

  // Only guard the South open side (Z = +0.20) on L1 so East entry (+X, Z: -2.8..-0.2) is WIDE OPEN!
  // (North Z=-2.91 and West X=-2.91 are already brick walls!)
  addBatchedBox('iron', -1.38, l1 + 0.94, 0.20, 3.06, 0.055, 0.055, 1, 'wt-sp-l1-guard-s', 0.4);
  addBatchedBox('iron', -1.38, l1 + 0.48, 0.20, 3.06, 0.04, 0.04, null, 'wt-sp-l1-guard-sm', 0.4);
  for (const gx of [-2.82, -1.90, -0.90, 0.15]) {
    addBatchedBox('iron', gx, l1, 0.20, 0.055, 0.98, 0.055, null, 'wt-sp-l1-post', 0.4);
  }

  const spiralStepsCount = 36;
  const rMid = 0.80;
  const rOuter = 1.38;
  const stepInst = new T.InstancedMesh(new T.BoxGeometry(1.24, 0.055, 0.48), mats.stairTreadMat, spiralStepsCount);
  const bracketInst = new T.InstancedMesh(new T.BoxGeometry(1.16, 0.09, 0.06), mats.rustIronMat, spiralStepsCount);
  const sleeveInst = new T.InstancedMesh(new T.CylinderGeometry(0.17, 0.17, 0.14, 10), mats.rustIronMat, spiralStepsCount);
  const balInst = new T.InstancedMesh(new T.CylinderGeometry(0.024, 0.024, 0.98, 6), mats.rustIronMat, spiralStepsCount);

  const curvePtsHandrail: THREE.Vector3[] = [];
  const curvePtsMidRail: THREE.Vector3[] = [];
  const curvePtsStringer: THREE.Vector3[] = [];

  for (let i = 0; i < spiralStepsCount; i++) {
    const frac = (i + 0.5) / spiralStepsCount;
    const ang = frac * Math.PI * 4;
    const sy = l1 + frac * 11.0;

    dummy.position.set(spiralCx + Math.cos(ang) * rMid, sy - 0.025, spiralCz - Math.sin(ang) * rMid);
    dummy.rotation.set(0, ang, 0);
    dummy.updateMatrix();
    stepInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(spiralCx + Math.cos(ang) * (rMid - 0.04), sy - 0.075, spiralCz - Math.sin(ang) * (rMid - 0.04));
    dummy.rotation.set(0, ang, 0);
    dummy.updateMatrix();
    bracketInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(spiralCx, sy - 0.06, spiralCz);
    dummy.rotation.set(0, ang, 0);
    dummy.updateMatrix();
    sleeveInst.setMatrixAt(i, dummy.matrix);

    const ox = spiralCx + Math.cos(ang) * rOuter;
    const oz = spiralCz - Math.sin(ang) * rOuter;
    dummy.position.set(ox, sy + 0.47, oz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    balInst.setMatrixAt(i, dummy.matrix);
  }
  stepInst.instanceMatrix.needsUpdate = true;
  bracketInst.instanceMatrix.needsUpdate = true;
  sleeveInst.instanceMatrix.needsUpdate = true;
  balInst.instanceMatrix.needsUpdate = true;
  g.add(stepInst, bracketInst, sleeveInst, balInst);

  // Start outer handrail cleanly past Step 2 (theta >= 0.42 rad) so the L1 East entrance is completely unblocked!
  for (let s = 3; s <= 72; s++) {
    const f = s / 72;
    const ang = f * Math.PI * 4;
    const sy = l1 + f * 11.0;
    const ox = spiralCx + Math.cos(ang) * rOuter;
    const oz = spiralCz - Math.sin(ang) * rOuter;
    curvePtsStringer.push(new T.Vector3(ox, sy - 0.04, oz));
    curvePtsMidRail.push(new T.Vector3(ox, sy + 0.48, oz));
    curvePtsHandrail.push(new T.Vector3(ox, sy + 0.96, oz));
  }
  const handrailTube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(curvePtsHandrail), 72, 0.032, 6, false), mats.rustIronMat);
  const midRailTube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(curvePtsMidRail), 72, 0.022, 5, false), mats.rustIronMat);
  const stringerTube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(curvePtsStringer), 72, 0.042, 6, false), mats.steelPipeMat);
  g.add(handrailTube, midRailTube, stringerTube);

  for (const fy of [l1 + 0.02, l2, l3]) {
    addBatchedBox('steel', 0.02, fy - 0.045, -1.38, 0.48, 0.055, 1.50, null, 'wt-spiral-bridge', 0.5);
  }

  // --- L3 -> L4: WIDE INCLINED STEEL STAIRCASE (X: +0.80..+1.96, inner clearance > 1.05m!) ---
  const l3StairCount = 12;
  const l3StepInst = new T.InstancedMesh(new T.BoxGeometry(1.12, 0.055, 0.30), mats.stairTreadMat, l3StairCount);
  for (let i = 0; i < l3StairCount; i++) {
    const t = (i + 0.5) / l3StairCount;
    const sz = -2.10 + t * 3.20;
    const sy = l3 + t * 4.00;
    dummy.position.set(1.38, sy - 0.03, sz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    l3StepInst.setMatrixAt(i, dummy.matrix);
  }
  l3StepInst.instanceMatrix.needsUpdate = true;
  g.add(l3StepInst);

  const strLen = Math.hypot(3.20, 4.00);
  const strAng = Math.atan2(4.00, 3.20);
  for (const sxOff of [0.80, 1.96]) {
    const stringer = new T.Mesh(new T.BoxGeometry(0.07, 0.16, strLen), mats.rustIronMat);
    stringer.position.set(sxOff, l3 + 2.00, -0.50);
    stringer.rotation.x = -strAng;
    g.add(stringer);
    const topRail = new T.Mesh(new T.CylinderGeometry(0.028, 0.028, strLen, 6), mats.rustIronMat);
    topRail.position.set(sxOff, l3 + 2.94, -0.50);
    topRail.rotation.x = Math.PI * 0.5 - strAng;
    g.add(topRail);
    const midRail = new T.Mesh(new T.CylinderGeometry(0.020, 0.020, strLen, 6), mats.rustIronMat);
    midRail.position.set(sxOff, l3 + 2.48, -0.50);
    midRail.rotation.x = Math.PI * 0.5 - strAng;
    g.add(midRail);
    for (const frac of [0.1, 0.4, 0.7, 0.96]) {
      const post = new T.Mesh(new T.CylinderGeometry(0.024, 0.024, 0.98, 6), mats.rustIronMat);
      post.position.set(sxOff, l3 + frac * 4.00 + 0.48, -2.10 + frac * 3.20);
      g.add(post);
    }
    registerCol(sxOff, l3 + 1.8, -0.50, 0.06, 3.5, 3.1, `wt-l3-stair-side-${sxOff > 1.38 ? 'e' : 'w'}`, 3);
  }

  for (const bz of [-1.20, 0.90]) {
    addBatchedBox('iron', -0.45, l4 - 0.52, bz, 5.75, 0.28, 0.18, null, 'wt-l3-beam', 0.5);
  }

  // --- L4: RESERVOIR / TANGKI AIR BAJA RIVET (~200 m³) ---
  const tankCx = -0.62;
  const tankCz = -0.10;
  const tankR = 1.32;
  const tankBaseY = l4 + 0.72;
  const tankBodyH = 3.20;

  for (const gz of [tankCz - 0.85, tankCz + 0.85]) {
    addBatchedBox('iron', tankCx, l4 + 0.52, gz, 3.05, 0.22, 0.24, null, 'wt-tank-beam', 0.5);
  }
  for (const gx of [tankCx - 1.15, tankCx + 0.95]) {
    for (const gz of [tankCz - 0.85, tankCz + 0.85]) {
      addBatchedBox('iron', gx, l4, gz, 0.24, 0.54, 0.24, 4, 'wt-tank-pier', 0.5);
    }
  }

  const tankCylinder = new T.Mesh(new T.CylinderGeometry(tankR, tankR, tankBodyH, 20), mats.tankSteelMat);
  tankCylinder.position.set(tankCx, tankBaseY + tankBodyH * 0.5, tankCz);
  tankCylinder.castShadow = true;
  g.add(tankCylinder);
  const tankBotDome = new T.Mesh(new T.SphereGeometry(tankR, 20, 8, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), mats.tankSteelMat);
  tankBotDome.scale.y = 0.26;
  tankBotDome.position.set(tankCx, tankBaseY, tankCz);
  g.add(tankBotDome);
  const tankTopDome = new T.Mesh(new T.SphereGeometry(tankR, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.tankSteelMat);
  tankTopDome.scale.y = 0.28;
  tankTopDome.position.set(tankCx, tankBaseY + tankBodyH, tankCz);
  g.add(tankTopDome);
  const manhole = new T.Mesh(new T.CylinderGeometry(0.36, 0.38, 0.24, 12), mats.rustIronMat);
  manhole.position.set(tankCx, tankBaseY + tankBodyH + 0.52, tankCz);
  g.add(manhole);

  for (const ringFrac of [0.18, 0.52, 0.86]) {
    const stiffBand = new T.Mesh(new T.TorusGeometry(tankR + 0.02, 0.032, 6, 22), mats.rustIronMat);
    stiffBand.rotation.x = Math.PI * 0.5;
    stiffBand.position.set(tankCx, tankBaseY + tankBodyH * ringFrac, tankCz);
    g.add(stiffBand);
  }
  const ladZ = tankCz + tankR + 0.14;
  addBatchedBox('iron', tankCx - 0.18, l4 + 0.10, ladZ, 0.04, 3.85, 0.04, null, 'wt-tank-lad-l', 0.5);
  addBatchedBox('iron', tankCx + 0.18, l4 + 0.10, ladZ, 0.04, 3.85, 0.04, null, 'wt-tank-lad-r', 0.5);
  const ladRungs = new T.InstancedMesh(new T.CylinderGeometry(0.018, 0.018, 0.36, 6), mats.steelPipeMat, 11);
  for (let r = 0; r < 11; r++) {
    dummy.position.set(tankCx, l4 + 0.28 + r * 0.34, ladZ);
    dummy.rotation.set(0, 0, Math.PI * 0.5);
    dummy.updateMatrix();
    ladRungs.setMatrixAt(r, dummy.matrix);
  }
  ladRungs.instanceMatrix.needsUpdate = true;
  g.add(ladRungs);

  const sightGlass = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 2.4, 8), mats.gaugeDialMat);
  sightGlass.position.set(tankCx + 0.55, tankBaseY + 1.5, ladZ - 0.02);
  g.add(sightGlass);

  registerCol(tankCx, l4 + 2.2, tankCz, tankR * 1.84, 4.4, tankR * 1.84, 'wt-giant-tank', 4);

  const l4FeedElbow = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 2.45, 10), mats.steelPipeMat);
  l4FeedElbow.rotation.z = Math.PI * 0.5;
  l4FeedElbow.position.set(1.12, l4 + 2.45, -2.25);
  g.add(l4FeedElbow);
  const l4FeedTurn = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 1.45, 10), mats.steelPipeMat);
  l4FeedTurn.rotation.x = Math.PI * 0.5;
  l4FeedTurn.position.set(-0.08, l4 + 2.45, -1.55);
  g.add(l4FeedTurn);
  const l4OverArm = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 1.55, 8), mats.rustIronMat);
  l4OverArm.rotation.z = Math.PI * 0.5;
  l4OverArm.position.set(-1.60, l4 + 3.55, 2.20);
  g.add(l4OverArm);
  const l4OverTurn = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 1.35, 8), mats.rustIronMat);
  l4OverTurn.rotation.x = Math.PI * 0.5;
  l4OverTurn.position.set(-0.85, l4 + 3.55, 1.55);
  g.add(l4OverTurn);

  const rivetCount = 48;
  const rivetInst = new T.InstancedMesh(new T.BoxGeometry(0.05, 0.05, 0.05), mats.rustIronMat, rivetCount);
  for (let i = 0; i < rivetCount; i++) {
    const ring = i < 24 ? 0 : 1;
    const ang = ((i % 24) / 24) * Math.PI * 2;
    const ry = tankBaseY + (ring === 0 ? 0.25 : tankBodyH - 0.25);
    dummy.position.set(tankCx + Math.cos(ang) * (tankR + 0.02), ry, tankCz + Math.sin(ang) * (tankR + 0.02));
    dummy.rotation.set(0, -ang, 0);
    dummy.updateMatrix();
    rivetInst.setMatrixAt(i, dummy.matrix);
  }
  rivetInst.instanceMatrix.needsUpdate = true;
  g.add(rivetInst);

  // =========================================================================
  // 5. KORNIS DENTIL + KUDA-KUDA ATAP + ATAP PIRAMIDA GENTENG (+23.20m) + PENANGKAL PETIR (+24.00m)
  // =========================================================================
  const dentilSpots: Array<[number, number, number]> = [];
  for (let k = -2.8; k <= 2.81; k += 0.56) {
    dentilSpots.push([k, corniceTop - 0.56, 3.27], [k, corniceTop - 0.56, -3.27]);
    dentilSpots.push([3.27, corniceTop - 0.56, k], [-3.27, corniceTop - 0.56, k]);
  }
  const dentilInst = new T.InstancedMesh(new T.BoxGeometry(0.22, 0.24, 0.20), mats.concreteMat, dentilSpots.length);
  dentilSpots.forEach(([dx, dy, dz], idx) => {
    dummy.position.set(dx, dy, dz);
    dummy.rotation.set(0, Math.abs(dx) > 3.1 ? Math.PI * 0.5 : 0, 0);
    dummy.updateMatrix();
    dentilInst.setMatrixAt(idx, dummy.matrix);
  });
  dentilInst.instanceMatrix.needsUpdate = true;
  g.add(dentilInst);

  const rafterLen = Math.hypot(3.25, roofH - 0.15);
  const rafterTilt = Math.atan2(3.25, roofH - 0.15);
  for (let a = 0; a < 4; a++) {
    const yaw = a * Math.PI * 0.5;
    const rMesh = new T.Mesh(new T.BoxGeometry(0.14, rafterLen, 0.14), mats.woodTrussMat);
    rMesh.position.set(Math.sin(yaw) * 1.62, corniceTop + (roofH - 0.15) * 0.5, Math.cos(yaw) * 1.62);
    rMesh.rotation.y = yaw;
    rMesh.rotation.x = rafterTilt;
    g.add(rMesh);
  }
  addBatchedBox('wood', 0, corniceTop, 0, 5.9, 0.18, 0.18, null, 'wt-tie-beam-x', 0.4);
  addBatchedBox('wood', 0, corniceTop, 0, 0.18, 0.18, 5.9, null, 'wt-tie-beam-z', 0.4);

  const roofMesh = new T.Mesh(new T.ConeGeometry(5.10, roofH, 4), mats.roofTileMat);
  roofMesh.position.set(0, corniceTop + roofH * 0.5, 0);
  roofMesh.rotation.y = Math.PI / 4;
  roofMesh.castShadow = true;
  g.add(roofMesh);

  const finial = new T.Mesh(new T.CylinderGeometry(0.16, 0.34, 0.38, 8), mats.concreteMat);
  finial.position.set(0, roofPeakLocal + 0.12, 0);
  g.add(finial);

  const beaconMat = new T.MeshBasicMaterial({ color: initialBeaconLit ? 0xfef08a : 0xdc2626 });
  const beaconMesh = new T.Mesh(new T.SphereGeometry(0.32, 12, 10), beaconMat);
  beaconMesh.position.set(0, roofPeakLocal + 0.42, 0);
  g.add(beaconMesh);

  const rodH = Math.max(0.55, rodTipLocal - roofPeakLocal);
  const rodShaft = new T.Mesh(new T.CylinderGeometry(0.02, 0.045, rodH, 6), mats.rustIronMat);
  rodShaft.position.set(0, roofPeakLocal + rodH * 0.5, 0);
  g.add(rodShaft);

  const noShadowPools = new Set<string>(['floor', 'wt-band', 'wt-pilaster-base']);
  batch.flush(
    T,
    g,
    {
      brickExt: mats.brickExtMat,
      brickInt: mats.brickIntMat,
      concrete: mats.concreteMat,
      floor: mats.floorMat,
      iron: mats.rustIronMat,
      steel: mats.steelPipeMat,
      wood: mats.woodTrussMat
    },
    noShadowPools
  );

  // =========================================================================
  // 6. PHYSICAL CAGED INDUSTRIAL LAMPS & ATMOSPHERIC LIGHTING (INTERIOR + EXTERIOR)
  // =========================================================================
  const addCagedLamp = (lx: number, ly: number, lz: number, colHex: number, intensity: number, dist: number, cool = false, wallMountZ = false) => {
    const shade = new T.Mesh(new T.ConeGeometry(0.20, 0.14, 10, 1, true), mats.rustIronMat);
    shade.position.set(lx, ly, lz);
    const bulb = new T.Mesh(new T.SphereGeometry(0.065, 8, 8), cool ? mats.lampBulbCoolMat : mats.lampBulbWarmMat);
    bulb.position.set(lx, ly - 0.06, lz);
    if (!wallMountZ) {
      const stem = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.42, 6), mats.rustIronMat);
      stem.position.set(lx, ly + 0.24, lz);
      g.add(stem);
    } else {
      const arm = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.34, 6), mats.rustIronMat);
      arm.rotation.x = Math.PI * 0.5;
      arm.position.set(lx, ly + 0.08, lz - 0.15);
      g.add(arm);
    }
    g.add(shade, bulb);
    g.updateMatrixWorld(true);
    const lp = new T.Vector3(lx, ly - 0.12, lz).applyMatrix4(g.matrixWorld);
    registerWarmLight(lp.x, lp.y, lp.z, colHex, intensity, dist);
  };

  addCagedLamp(0.15, l1 + 4.85, 0.25, 0xf59e0b, 1.55, 17, false);
  addCagedLamp(0.45, l2 + 4.85, 0.70, 0x94a3b8, 1.15, 16, true);
  addCagedLamp(0.0, l3 + 3.55, 0.65, 0xfdba74, 1.35, 16, false);
  addCagedLamp(1.55, l4 + 4.45, 0.90, 0xf59e0b, 1.45, 18, false);

  addCagedLamp(0, l1 + 3.18, 3.56, 0xf59e0b, 1.45, 22, false, true);
  addCagedLamp(0, l3 + 2.75, 3.48, 0xfdba74, 0.90, 16, false, true);
  addCagedLamp(0, l4 + 2.75, 3.48, 0xfdba74, 0.90, 16, false, true);

  g.updateMatrixWorld(true);
  const beaconWp = new T.Vector3(0, roofPeakLocal + 0.42, 0).applyMatrix4(g.matrixWorld);
  if (initialBeaconLit) {
    registerWarmLight(beaconWp.x, beaconWp.y, beaconWp.z, 0xfef08a, 2.4, 62);
  } else {
    registerWarmLight(beaconWp.x, beaconWp.y, beaconWp.z, 0xdc2626, 0.85, 26);
  }

  // =========================================================================
  // 7. MULTI-FLOOR & NON-CLIPPING SPIRAL STAIRCASE ELEVATION EVALUATOR
  // =========================================================================
  const evalFloorY = (pwx: number, pwz: number, curY: number): { floorY: number | null; indoorDark: number } => {
    lastObservedPlayerY = curY;
    const [lx, lz] = worldToLocalXZ(pwx, pwz);
    if (Math.abs(lx) > 5.45 || Math.abs(lz) > 5.45) {
      return { floorY: null, indoorDark: 0 };
    }

    const inMainTower = Math.abs(lx) <= 3.05 && Math.abs(lz) <= 3.05;
    // Exterior half-octagon balconies (wall side stays completely flush, projects outward 1.46m!)
    const inFrontBalc = Math.abs(lx) <= 1.38 && lz >= 3.00 && lz <= 4.72;
    const inLeftBalc = Math.abs(lz) <= 1.38 && lx <= -3.00 && lx >= -4.72;
    const inRightBalc = Math.abs(lz) <= 1.38 && lx >= 3.00 && lx <= 4.72;
    const inAnyBalc = inFrontBalc || inLeftBalc || inRightBalc;
    const inBalcDoorwayL34 =
      (Math.abs(lx) <= 0.82 && lz >= 2.80 && lz <= 3.35) ||
      (Math.abs(lz) <= 0.82 && (lx <= -2.80 && lx >= -3.35 || lx >= 2.80 && lx <= 3.35));

    const inSpiralWell = lx >= -2.92 && lx <= 0.15 && lz >= -2.92 && lz <= 0.20;
    const inUpperStairWell = lx >= 0.80 && lx <= 1.96 && lz >= -0.65 && lz <= 1.15;

    // 7A. Inclined L3 -> L4 Staircase
    if (lx >= 0.78 && lx <= 1.98 && lz >= -2.20 && lz <= 1.25 && curY >= floor3Y - 1.25) {
      const t = Math.max(0, Math.min(1, (lz + 2.10) / 3.20));
      const stairY = floor3Y + t * 4.00;
      if (Math.abs(curY - stairY) <= 1.65) {
        return { floorY: stairY, indoorDark: 0.56 };
      }
    }

    // 7B. Continuous 2-Turn Spiral Staircase (L1 -> L2 -> L3)
    const sr = Math.hypot(lx - spiralCx, lz - spiralCz);
    if (sr >= 0.10 && sr <= 1.62) {
      let theta = Math.atan2(-(lz - spiralCz), lx - spiralCx);
      if (theta < 0) theta += Math.PI * 2;
      const candidates = [
        floor1Y + (theta / (Math.PI * 4)) * 11.0,
        floor1Y + ((theta + Math.PI * 2) / (Math.PI * 4)) * 11.0
      ];
      if (theta < 0.45) candidates.push(floor3Y);
      if (theta > Math.PI * 2 - 0.45) candidates.push(floor1Y);
      let bestStep: number | null = null;
      let bestDist = Infinity;
      for (const cy of candidates) {
        const d = Math.abs(cy - curY);
        if (d <= 1.45 && cy <= curY + 0.95 && d < bestDist) {
          bestDist = d;
          bestStep = cy;
        }
      }
      if (bestStep !== null) {
        return { floorY: bestStep, indoorDark: 0.60 };
      }
    }

    // 7C. Spiral Landing Bridge (+X opening): only hand off to L2/L3 when curY is close to that deck!
    if (lx >= -0.25 && lx <= 0.35 && lz >= -2.75 && lz <= -0.20) {
      if (Math.abs(curY - floor3Y) <= 0.72) return { floorY: floor3Y, indoorDark: 0.54 };
      if (Math.abs(curY - floor2Y) <= 0.72) return { floorY: floor2Y, indoorDark: 0.60 };
      if (curY >= floor1Y + 0.65) return { floorY: curY, indoorDark: 0.60 };
    }

    // 7D. L4 Reservoir Deck & Upper Exterior Half-Octagonal Balconies (+15.00m)
    if (curY >= floor4Y - 1.15) {
      if (inAnyBalc || inBalcDoorwayL34) return { floorY: floor4Y, indoorDark: 0.12 };
      if (inMainTower && (!inUpperStairWell || lz > 1.05)) {
        return { floorY: floor4Y, indoorDark: 0.50 };
      }
    }

    // 7E. L3 Observation Deck & Lower Exterior Half-Octagonal Balconies (+11.00m)
    if (curY >= floor3Y - 1.15) {
      if (inAnyBalc || inBalcDoorwayL34) return { floorY: floor3Y, indoorDark: 0.15 };
      if (inMainTower && !inSpiralWell) {
        return { floorY: floor3Y, indoorDark: 0.54 };
      }
    }

    // 7F. L2 Inspection Deck (+5.50m)
    if (curY >= floor2Y - 1.15) {
      if (inMainTower && !inSpiralWell) {
        return { floorY: floor2Y, indoorDark: 0.60 };
      }
    }

    // 7G. L1 Pump Room & Mass Concrete Plinth (+0.00m)
    if (inMainTower) {
      return { floorY: floor1Y, indoorDark: 0.62 };
    }
    if (Math.abs(lx) <= 3.72 && Math.abs(lz) <= 3.72) {
      return { floorY: floor1Y, indoorDark: 0 };
    }
    if (Math.abs(lx) <= 1.35 && lz > 3.72 && lz <= 4.38) {
      return { floorY: wyGround + baseDrop + plinthH * 0.62, indoorDark: 0 };
    }

    return { floorY: null, indoorDark: 0 };
  };

  return {
    group: g,
    plinthH,
    floor1Y,
    floor2Y,
    floor3Y,
    floor4Y,
    corniceY,
    roofPeakY,
    rodTipY,
    colliders,
    beaconMesh,
    beaconMat,
    panelLedMat,
    gaugePointer,
    isOnFloor1: () => lastObservedPlayerY < floor1Y + 2.5,
    isOnFloor4: () => lastObservedPlayerY >= floor4Y - 1.5,
    evalFloorY,
    worldToLocalXZ,
    localToWorldXZ,
    spots: {
      frontDoor: expPt(g, 0, l1, 4.3),
      pumpRoom: expPt(g, 0.45, l1, -1.95),
      floor2Landing: expPt(g, 0.8, l2, -0.8),
      floor3BalconyFront: expPt(g, 0, l3, 4.0),
      floor4TankWalk: expPt(g, 2.2, l4, 1.5),
      floor4BalconyFront: expPt(g, 0, l4, 4.0),
      beaconTop: expPt(g, 0, roofPeakLocal + 0.42, 0)
    }
  };
}
