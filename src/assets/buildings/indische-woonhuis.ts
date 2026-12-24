import type * as THREE from 'three';
import type { SectorApi } from '../../types/sector';
import { createColonialTable } from '../props/colonial-table';
import {
  createColonialDoorAssembly,
  createColonialWindowAssembly,
  pickColonialTone,
  type ColonialDoorKind,
  type ColonialTone,
  type ColonialWindowKind
} from './colonial-doors-windows';

export interface IndischeWoonhuisOpts {
  signLabel?: string;
  hideLabel?: string;
  lit?: boolean;
  local?: boolean;
  yOffset?: number;
  totalRotY?: number;
  onBuildRooms?: (ctx: {
    group: THREE.Object3D;
    plinthH: number;
    toWorld: (lx: number, ly: number, lz: number) => THREE.Vector3;
  }) => void;
}

export interface IndischeWoonhuisInstance {
  group: THREE.Group;
  floorY: number;
  bounds: { width: number; length: number };
  rooms: Record<string, { x: number; z: number; label: string }>;
}

interface SharedPbrAssets {
  plasterMat: THREE.MeshStandardMaterial;
  tileMainMat: THREE.MeshStandardMaterial;
  tileVerandaMat: THREE.MeshStandardMaterial;
  tileWetMat: THREE.MeshStandardMaterial;
  roofTileMat: THREE.MeshStandardMaterial;
  ceilingMat: THREE.MeshStandardMaterial;
  bookshelfMat: THREE.MeshStandardMaterial;
  mattressMat: THREE.MeshStandardMaterial;
  louverMat: THREE.MeshStandardMaterial;
}

let cachedAssets: SharedPbrAssets | null = null;

function ensureIndischePbrAssets(T: typeof THREE, api: SectorApi): SharedPbrAssets {
  if (cachedAssets) return cachedAssets;

  const pr = (seed: number) => {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  };

  // 1. Dull-white colonial plaster with damp mold gradient near bottom plinth (512x512)
  const makePlaster = () => {
    const sz = 512;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const b = document.createElement('canvas'); b.width = sz; b.height = sz;
    const ctx = c.getContext('2d')!;
    const bCtx = b.getContext('2d')!;
    ctx.fillStyle = '#73746c';
    ctx.fillRect(0, 0, sz, sz);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, sz, sz);
    for (let i = 0; i < 950; i++) {
      const gx = pr(i * 11) * sz, gy = pr(i * 23) * sz;
      const w = 3 + pr(i * 31) * 14, h = 3 + pr(i * 41) * 18;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(26,32,24,0.18)' : 'rgba(138,140,130,0.12)';
      ctx.fillRect(gx, gy, w, h);
      bCtx.fillStyle = i % 2 === 0 ? 'rgba(55,55,55,0.20)' : 'rgba(180,180,180,0.14)';
      bCtx.fillRect(gx, gy, w * 0.7, h * 0.7);
    }
    // Lower damp moss/mold stain
    const damp = ctx.createLinearGradient(0, sz * 0.56, 0, sz);
    damp.addColorStop(0, 'rgba(18,26,18,0)');
    damp.addColorStop(1, 'rgba(14,20,14,0.68)');
    ctx.fillStyle = damp;
    ctx.fillRect(0, sz * 0.56, sz, sz * 0.44);
    // Hairline plaster cracks
    ctx.strokeStyle = 'rgba(22,25,22,0.42)';
    ctx.lineWidth = 1.4;
    for (let k = 0; k < 8; k++) {
      let cx = pr(k * 61) * sz, cy = pr(k * 73) * sz * 0.65;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += (pr(k * 10 + s) - 0.5) * 44;
        cy += 18 + pr(k * 19 + s) * 28;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(2, 1);
    const bumpMap = new T.CanvasTexture(b);
    bumpMap.wrapS = bumpMap.wrapT = T.RepeatWrapping;
    bumpMap.repeat.set(2, 1);
    return new T.MeshStandardMaterial({ map, bumpMap, bumpScale: 0.025, roughness: 0.92, envMapIntensity: 0.06 });
  };

  // 2. Classic Dutch Tegel Kunci 512x512 with subtle specular sheen for flashlight bounce
  const makeTegelKunci = () => {
    const sz = 512;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const r = document.createElement('canvas'); r.width = sz; r.height = sz;
    const ctx = c.getContext('2d')!;
    const rCtx = r.getContext('2d')!;
    ctx.fillStyle = '#4f5146';
    ctx.fillRect(0, 0, sz, sz);
    rCtx.fillStyle = '#565656'; // roughness ~0.34
    rCtx.fillRect(0, 0, sz, sz);
    const cell = 128;
    for (let gx = 0; gx < 4; gx++) {
      for (let gy = 0; gy < 4; gy++) {
        const x = gx * cell, y = gy * cell;
        const alt = (gx + gy) % 2 === 0;
        ctx.fillStyle = alt ? '#595b4e' : '#3d4138';
        ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
        // Subtle diamond / key medallion inside tile
        ctx.strokeStyle = 'rgba(28,32,26,0.55)';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 14, y + 14, cell - 28, cell - 28);
        ctx.fillStyle = alt ? '#474a40' : '#53554a';
        ctx.beginPath();
        ctx.moveTo(x + cell * 0.5, y + 22);
        ctx.lineTo(x + cell - 22, y + cell * 0.5);
        ctx.lineTo(x + cell * 0.5, y + cell - 22);
        ctx.lineTo(x + 22, y + cell * 0.5);
        ctx.closePath();
        ctx.fill();
        // Grout lines rougher
        rCtx.strokeStyle = '#d4d4d4';
        rCtx.lineWidth = 5;
        rCtx.strokeRect(x, y, cell, cell);
      }
    }
    // Dusty grime blotches
    for (let i = 0; i < 480; i++) {
      const dx = pr(i * 19) * sz, dy = pr(i * 37) * sz;
      const rad = 4 + pr(i * 53) * 14;
      ctx.fillStyle = 'rgba(18,22,16,0.16)';
      ctx.beginPath(); ctx.arc(dx, dy, rad, 0, Math.PI * 2); ctx.fill();
    }
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(9, 6);
    const roughnessMap = new T.CanvasTexture(r);
    roughnessMap.wrapS = roughnessMap.wrapT = T.RepeatWrapping;
    roughnessMap.repeat.set(9, 6);
    return new T.MeshStandardMaterial({ map, roughnessMap, roughness: 0.34, metalness: 0.08, envMapIntensity: 0.14 });
  };

  // 3. Weathered clay terracotta tiles (Genteng Tanah Liat) 512x512
  const makeRoofTiles = () => {
    const sz = 512;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const b = document.createElement('canvas'); b.width = sz; b.height = sz;
    const ctx = c.getContext('2d')!;
    const bCtx = b.getContext('2d')!;
    ctx.fillStyle = '#3b241c';
    ctx.fillRect(0, 0, sz, sz);
    bCtx.fillStyle = '#606060';
    bCtx.fillRect(0, 0, sz, sz);
    const rows = 12, cols = 16;
    const rw = sz / cols, rh = sz / rows;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const tone = pr(row * 31 + col * 17);
        ctx.fillStyle = tone > 0.65 ? '#4c2e23' : (tone > 0.3 ? '#3b241b' : '#2d1c15');
        ctx.fillRect(col * rw + 1, row * rh + 1, rw - 2, rh - 2);
        ctx.fillStyle = 'rgba(12,18,10,0.35)';
        ctx.fillRect(col * rw, (row + 1) * rh - 5, rw, 5);
        const grd = bCtx.createLinearGradient(0, row * rh, 0, (row + 1) * rh);
        grd.addColorStop(0, '#c8c8c8');
        grd.addColorStop(1, '#343434');
        bCtx.fillStyle = grd;
        bCtx.fillRect(col * rw + 1, row * rh + 1, rw - 2, rh - 2);
      }
    }
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(8, 5);
    const bumpMap = new T.CanvasTexture(b);
    bumpMap.wrapS = bumpMap.wrapT = T.RepeatWrapping;
    bumpMap.repeat.set(8, 5);
    return new T.MeshStandardMaterial({ map, bumpMap, bumpScale: 0.04, roughness: 0.88, side: T.DoubleSide });
  };

  // 4. Aged bookcase spines texture
  const makeBookshelf = () => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#241a12';
    ctx.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 4; r++) {
      const sy = 12 + r * 60;
      ctx.fillStyle = '#38261a';
      ctx.fillRect(8, sy + 44, 240, 8);
      for (let x = 14; x < 236; x += 11 + Math.floor(pr(r * 40 + x) * 6)) {
        const bh = 28 + pr(x * 7 + r) * 14;
        ctx.fillStyle = ['#472822', '#263830', '#3d3625', '#2a2d3a', '#423225'][Math.floor(pr(x + r * 13) * 5)];
        ctx.fillRect(x, sy + 44 - bh, 9, bh);
      }
    }
    const tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding;
    return new T.MeshStandardMaterial({ map: tex, roughness: 0.88 });
  };

  cachedAssets = {
    plasterMat: makePlaster(),
    tileMainMat: makeTegelKunci(),
    tileVerandaMat: new T.MeshStandardMaterial({ color: 0x3b3d35, roughness: 0.72, metalness: 0.05 }),
    tileWetMat: new T.MeshStandardMaterial({ color: 0x2a3336, roughness: 0.14, metalness: 0.18, envMapIntensity: 0.25 }),
    roofTileMat: makeRoofTiles(),
    ceilingMat: new T.MeshStandardMaterial({ color: 0x3d3b32, roughness: 0.94 }),
    bookshelfMat: makeBookshelf(),
    mattressMat: api.mats.wornMattressMat || new T.MeshStandardMaterial({ color: 0x5c5749, roughness: 0.95 }),
    louverMat: api.mats.colonialShutterMat || new T.MeshStandardMaterial({ color: 0x233029, roughness: 0.84 })
  };
  return cachedAssets;
}

/**
 * Builds a true-to-blueprint 20m x 26m Dutch Colonial House (Indische Woonhuis)
 * as a fully reusable, movable standalone 3D asset with interactive doors,
 * InstancedMesh balustrades & window louvers, furniture, and indoor darkness/floor hooks.
 */
export function buildIndischeWoonhuis(
  api: SectorApi,
  parentGroup: THREE.Object3D,
  wx: number,
  wz: number,
  rotY = 0,
  opts: IndischeWoonhuisOpts = {}
): IndischeWoonhuisInstance {
  const { THREE: T, HIDING_SPOTS, addWorldWallCollider, registerWalkBox, registerCarOnlyBox, registerWarmLight } = api;
  const pbr = ensureIndischePbrAssets(T, api);

  const trimMat = api.mats.colonialTrimMat || pbr.plasterMat;
  const doorMat = api.mats.colonialDoorMat || new T.MeshStandardMaterial({ color: 0x3b271a, roughness: 0.84 });
  const glassMat = api.mats.colonialGlassDarkMat || new T.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.65 });
  const handleMat = api.mats.colonialHandleMat || new T.MeshStandardMaterial({ color: 0xb45309, metalness: 0.78, roughness: 0.3 });
  const woodDarkMat = api.mats.expWallDarkPlankMat || doorMat;
  const woodLightMat = api.mats.expPlankMat || doorMat;
  const plinthMat = api.mats.colonialPlinthMat || new T.MeshStandardMaterial({ color: 0x3b3d38, roughness: 0.92 });
  const stoneMat = api.mats.colonialTrimMat || plinthMat;

  const totalRotY = opts.totalRotY !== undefined ? opts.totalRotY : rotY;
  const cosR = Math.cos(totalRotY), sinR = Math.sin(totalRotY);
  let wy = opts.yOffset || 0;
  if (!opts.local) {
    let maxTY = api.computeWorldTerrainHeight(wx, wz);
    for (const [cx, cz] of [[-9.4, -12.0], [9.4, -12.0], [-9.4, 12.2], [9.4, 12.2], [0, 0]]) {
      const tx = wx + cx * cosR + cz * sinR;
      const tz = wz - cx * sinR + cz * cosR;
      maxTY = Math.max(maxTY, api.computeWorldTerrainHeight(tx, tz));
    }
    wy = maxTY + 0.04;
  }

  // Elevation & dimensions straight from Blueprint Images 1 & 2
  const plinthH = 0.60;    // Elevasi Lantai Teras +0.60 m
  const wallH = 4.20;      // Plafon utama at +4.80 m (interior 4.20 m)
  const ridgeH = 4.40;     // Peak at 0.60 + 4.20 + 4.40 = +9.20 m!
  const svcPlinthH = 0.45;
  const svcWallH = 2.95;

  const g = new T.Group();
  g.position.set(wx, wy, wz);
  g.rotation.y = rotY;
  parentGroup.add(g);

  const toWorld = (lx: number, ly: number, lz: number) => {
    g.updateMatrixWorld(true);
    return new T.Vector3(lx, ly, lz).applyMatrix4(g.matrixWorld);
  };

  // Helper to place solid walls cleanly
  const addWall = (lx: number, lz: number, w: number, d: number, h: number, yBase: number, mat: THREE.Material = pbr.plasterMat, solid = true, wTag = 'indische-wall') => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(lx, yBase + h * 0.5, lz);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    if (solid) {
      addWorldWallCollider(g, lx, lz, totalRotY, w * 0.5, d * 0.5, wTag, -999, 999, true);
    }
  };

  // --- 1. Plinths, Verandas, Main Floor, Selasar & Service Pavilion Slab ---
  // Deep foundation masonry skirt (X: -9.3..+9.3, Z: -3.6..+11.4) so sloped hillside never leaves gaps
  const mainFdn = new T.Mesh(new T.BoxGeometry(18.6, plinthH + 3.2, 15.0), plinthMat);
  mainFdn.position.set(0, plinthH - (plinthH + 3.2) * 0.5 - 0.02, 3.9);
  g.add(mainFdn);

  // Main House Tegel Kunci tile floor (X: -9.15..+9.15, Z: -1.1..+8.9)
  const mainFloor = new T.Mesh(new T.BoxGeometry(18.3, 0.08, 10.0), pbr.tileMainMat);
  mainFloor.position.set(0, plinthH - 0.04, 3.9);
  mainFloor.receiveShadow = true;
  g.add(mainFloor);

  // Teras Depan (Voorgalerij: Z +8.9..+11.4) & Teras Belakang (Achtergalerij: Z -3.6..-1.1)
  const terasDepanFloor = new T.Mesh(new T.BoxGeometry(18.5, 0.08, 2.52), pbr.tileVerandaMat);
  terasDepanFloor.position.set(0, plinthH - 0.04, 10.15);
  terasDepanFloor.receiveShadow = true;
  g.add(terasDepanFloor);

  const terasBelakangFloor = new T.Mesh(new T.BoxGeometry(18.5, 0.08, 2.52), pbr.tileVerandaMat);
  terasBelakangFloor.position.set(0, plinthH - 0.04, -2.35);
  terasBelakangFloor.receiveShadow = true;
  g.add(terasBelakangFloor);

  // Front Principal Steps: adaptively descend all the way down to actual terrain elevation (zero floating!)
  const sampleLocalGroundY = (lx: number, lz: number) => {
    const wp = toWorld(lx, 0, lz);
    return api.sampleVisualTerrainSurfaceY ? api.sampleVisualTerrainSurfaceY(wp.x, wp.z) : api.computeWorldTerrainHeight(wp.x, wp.z);
  };
  const frontVerandaWorldY = wy + plinthH;
  const frontGroundWorldY = Math.min(
    sampleLocalGroundY(-1.8, 13.2),
    sampleLocalGroundY(0, 13.4),
    sampleLocalGroundY(1.8, 13.2)
  );
  const stairDrop = Math.max(plinthH, frontVerandaWorldY - frontGroundWorldY + 0.04);
  const numFrontSteps = Math.max(4, Math.min(12, Math.ceil(stairDrop / 0.22)));
  const treadDepth = 0.40;
  const stairStartZ = 11.4;
  const stairEndZ = stairStartZ + numFrontSteps * treadDepth;
  const stairBottomLocalY = plinthH - stairDrop;

  // Solid stair stringer cheek walls extending deep below ground + crisp individual stone treads
  for (const sx of [-1.98, 1.98]) {
    const cheekH = stairDrop + 2.4;
    const cheek = new T.Mesh(new T.BoxGeometry(0.28, cheekH, numFrontSteps * treadDepth + 0.2), plinthMat);
    cheek.position.set(sx, plinthH - cheekH * 0.5, stairStartZ + (numFrontSteps * treadDepth) * 0.5);
    g.add(cheek);
    addWorldWallCollider(g, sx, stairStartZ + (numFrontSteps * treadDepth) * 0.5, totalRotY, 0.16, (numFrontSteps * treadDepth) * 0.5, 'indische-stair-cheek', -999, 999, true);
  }
  for (let st = 0; st < numFrontSteps; st++) {
    const topY = plinthH - ((st + 1) / (numFrontSteps + 0.35)) * stairDrop;
    const stepH = Math.max(0.24, (topY - stairBottomLocalY) + 2.2);
    const stepZ = stairStartZ + (st + 0.5) * treadDepth;
    const tread = new T.Mesh(new T.BoxGeometry(3.72, stepH, treadDepth + 0.04), plinthMat);
    tread.position.set(0, topY - stepH * 0.5, stepZ);
    tread.receiveShadow = true;
    g.add(tread);
    const nosing = new T.Mesh(new T.BoxGeometry(3.76, 0.055, treadDepth + 0.06), stoneMat);
    nosing.position.set(0, topY - 0.025, stepZ);
    g.add(nosing);
  }
  // Firm stone landing pad sunk below terrain at the bottom of the front steps
  const bottomLanding = new T.Mesh(new T.BoxGeometry(4.28, 2.2, 1.35), plinthMat);
  bottomLanding.position.set(0, stairBottomLocalY - 1.08, stairEndZ + 0.60);
  bottomLanding.receiveShadow = true;
  g.add(bottomLanding);

  // Covered Selasar Penghubung floor (Z: -7.6..-3.6, X: -1.3..+1.3 -> stepped gently from +0.60 down to +0.45)
  const selasarSlab = new T.Mesh(new T.BoxGeometry(2.7, svcPlinthH + 2.8, 4.1), plinthMat);
  selasarSlab.position.set(0, svcPlinthH - (svcPlinthH + 2.8) * 0.5, -5.6);
  g.add(selasarSlab);

  // Service Pavilion Foundation & Floors (Z: -11.6..-7.6, X: -5.6..+5.6 -> 11.2m x 4.0m)
  const svcFdn = new T.Mesh(new T.BoxGeometry(11.3, svcPlinthH + 2.8, 4.1), plinthMat);
  svcFdn.position.set(0, svcPlinthH - (svcPlinthH + 2.8) * 0.5, -9.6);
  g.add(svcFdn);
  // Wet glossy WC floor (X: +2.5..+5.5)
  const wcFloor = new T.Mesh(new T.BoxGeometry(2.9, 0.04, 3.7), pbr.tileWetMat);
  wcFloor.position.set(4.0, svcPlinthH + 0.01, -9.6);
  g.add(wcFloor);
  // Sheltered front porch strip for Service doors
  const svcApron = new T.Mesh(new T.BoxGeometry(9.6, svcPlinthH + 2.4, 1.15), plinthMat);
  svcApron.position.set(0.4, svcPlinthH - (svcPlinthH + 2.4) * 0.5, -7.1);
  g.add(svcApron);

  // --- 2. Reusable Colonial Doors & Windows + Pooled Balustrade Spindles ---
  const balusterTransforms: THREE.Matrix4[] = [];
  const dummy = new T.Object3D();

  const addColonialWindow = (
    lx: number,
    lz: number,
    rotYaw = 0,
    w = 1.2,
    kind: ColonialWindowKind = 'krepyak',
    tone: ColonialTone = 'colonialGreen',
    baseY = plinthH
  ) => {
    const sillY = baseY + 0.60;
    const panelH = kind === 'lengkung' ? 1.70 : 1.65;
    const bovenH = kind === 'lengkung' ? 0.68 : 0.55;
    const tilt = ((Math.abs(Math.round(lx * 13 + lz * 7)) % 5) === 0) ? 0.14 : 0;
    const winGrp = createColonialWindowAssembly(T, kind, {
      tone,
      width: w,
      panelH,
      bovenH,
      wallThick: 0.30,
      tiltAngle: tilt
    });
    winGrp.position.set(lx, sillY + panelH * 0.5, lz);
    winGrp.rotation.y = rotYaw;
    g.add(winGrp);
  };

  // Builds a solid exterior wall span along X with carved Colonial window cutouts
  const addWallSpanXWithWindows = (
    zPos: number, xStart: number, xEnd: number, winCentersX: number[], mat = pbr.plasterMat, thick = 0.30, baseY = plinthH, height = wallH,
    winKind: ColonialWindowKind = 'krepyak', tone: ColonialTone = 'colonialGreen'
  ) => {
    const winW = winKind === 'lengkung' ? 1.30 : (winKind === 'kaca-patri' ? 1.10 : 1.20);
    const winH = 2.22, sillH = 0.60;
    const sorted = [...winCentersX].sort((a, b) => a - b);
    let cursor = xStart;
    for (const wxC of sorted) {
      const wL = wxC - winW * 0.5, wR = wxC + winW * 0.5;
      if (wL > cursor + 0.05) {
        const segW = wL - cursor;
        addWall((cursor + wL) * 0.5, zPos, segW, thick, height, baseY, mat, true);
      }
      addWall(wxC, zPos, winW, thick, sillH, baseY, mat, true);
      addWall(wxC, zPos, winW, thick, Math.max(0.25, height - (sillH + winH)), baseY + sillH + winH, mat, false);
      addColonialWindow(wxC, zPos, 0, winW, winKind, tone, baseY);
      cursor = wR;
    }
    if (xEnd > cursor + 0.05) {
      addWall((cursor + xEnd) * 0.5, zPos, xEnd - cursor, thick, height, baseY, mat, true);
    }
  };

  // Builds a solid exterior wall span along Z with carved Colonial window cutouts
  const addWallSpanZWithWindows = (
    xPos: number, zStart: number, zEnd: number, winCentersZ: number[], mat = pbr.plasterMat, thick = 0.30, baseY = plinthH, height = wallH,
    winKind: ColonialWindowKind = 'krepyak', tone: ColonialTone = 'colonialGreen'
  ) => {
    const winW = 1.20, winH = 2.22, sillH = 0.60;
    const sorted = [...winCentersZ].sort((a, b) => a - b);
    let cursor = zStart;
    for (const wzC of sorted) {
      const wB = wzC - winW * 0.5, wF = wzC + winW * 0.5;
      if (wB > cursor + 0.05) {
        addWall(xPos, (cursor + wB) * 0.5, thick, wB - cursor, height, baseY, mat, true);
      }
      addWall(xPos, wzC, thick, winW, sillH, baseY, mat, true);
      addWall(xPos, wzC, thick, winW, Math.max(0.25, height - (sillH + winH)), baseY + sillH + winH, mat, false);
      addColonialWindow(xPos, wzC, Math.PI * 0.5, winW, winKind, tone, baseY);
      cursor = wF;
    }
    if (zEnd > cursor + 0.05) {
      addWall(xPos, (cursor + zEnd) * 0.5, thick, zEnd - cursor, height, baseY, mat, true);
    }
  };

  // Interactive Single/Double Colonial Door using standalone blueprint assets + Bovenlicht
  const addDoor = (
    lx: number, lz: number, doorRotY: number, isDouble: boolean, label: string,
    baseY = plinthH, totalH = wallH, doorKind: ColonialDoorKind = 'krepyak', tone?: ColonialTone
  ) => {
    const doorW = isDouble ? 1.60 : 1.15;
    const leafH = 2.38;
    const bovenH = totalH > 3.2 ? 0.54 : 0.44;
    const pickedTone = tone ?? pickColonialTone(lx * 13 + lz * 29 + (isDouble ? 7 : 3));
    const built = createColonialDoorAssembly(T, doorKind, {
      tone: pickedTone,
      width: doorW,
      leafH,
      bovenH,
      wallThick: 0.28,
      isDouble,
      totalWallH: totalH,
      headerMat: pbr.plasterMat
    });
    built.group.position.set(lx, baseY, lz);
    built.group.rotation.y = doorRotY;
    g.add(built.group);

    g.updateMatrixWorld(true);
    const wp = new T.Vector3(lx, baseY, lz).applyMatrix4(g.matrixWorld);
    const wb = registerWalkBox(wp.x, wp.z, totalRotY + doorRotY, doorW * 0.5, 0.24, 'indische-door-wb', true, false, -999, 999);
    api.registerColonialDoor?.({
      wx: wp.x,
      wz: wp.z,
      pivot: built.pivot,
      pivot2: built.pivot2,
      walkBox: wb,
      openAngle: 1.52,
      label
    });
  };

  // Helper to build a wall line along X with one or more doorways
  const addWallLineXWithDoors = (
    zPos: number,
    xStart: number,
    xEnd: number,
    doors: Array<{ x: number; double?: boolean; label?: string; archOnly?: boolean; kind?: ColonialDoorKind; tone?: ColonialTone }>,
    thick = 0.20,
    baseY = plinthH,
    height = wallH
  ) => {
    const sorted = [...doors].sort((a, b) => a.x - b.x);
    let cursor = xStart;
    for (const d of sorted) {
      const span = d.double ? 1.60 : 1.15;
      const dL = d.x - span * 0.5, dR = d.x + span * 0.5;
      if (dL > cursor + 0.04) {
        addWall((cursor + dL) * 0.5, zPos, dL - cursor, thick, height, baseY, pbr.plasterMat, true);
      }
      if (d.archOnly) {
        const hdrH = height - 2.9;
        addWall(d.x, zPos, span + 0.1, thick, hdrH, baseY + 2.9, pbr.plasterMat, false);
      } else {
        addDoor(d.x, zPos, 0, !!d.double, d.label || 'Pintu', baseY, height, d.kind ?? 'krepyak', d.tone);
      }
      cursor = dR;
    }
    if (xEnd > cursor + 0.04) {
      addWall((cursor + xEnd) * 0.5, zPos, xEnd - cursor, thick, height, baseY, pbr.plasterMat, true);
    }
  };

  // Helper to build a wall line along Z with one or more doorways
  const addWallLineZWithDoors = (
    xPos: number,
    zStart: number,
    zEnd: number,
    doors: Array<{ z: number; double?: boolean; label?: string; archOnly?: boolean; openSpan?: number; kind?: ColonialDoorKind; tone?: ColonialTone }>,
    thick = 0.20,
    baseY = plinthH,
    height = wallH
  ) => {
    const sorted = [...doors].sort((a, b) => a.z - b.z);
    let cursor = zStart;
    for (const d of sorted) {
      const span = d.openSpan || (d.double ? 1.60 : 1.15);
      const dB = d.z - span * 0.5, dF = d.z + span * 0.5;
      if (dB > cursor + 0.04) {
        addWall(xPos, (cursor + dB) * 0.5, thick, dB - cursor, height, baseY, pbr.plasterMat, true);
      }
      if (d.archOnly) {
        const hdrH = height - 2.95;
        addWall(xPos, d.z, thick, span + 0.1, hdrH, baseY + 2.95, pbr.plasterMat, false);
      } else {
        addDoor(xPos, d.z, Math.PI * 0.5, !!d.double, d.label || 'Pintu', baseY, height, d.kind ?? 'krepyak', d.tone);
      }
      cursor = dF;
    }
    if (zEnd > cursor + 0.04) {
      addWall(xPos, (cursor + zEnd) * 0.5, thick, zEnd - cursor, height, baseY, pbr.plasterMat, true);
    }
  };

  // --- 3. Main House Envelope & Interior Partition Blueprint ---
  addWallSpanZWithWindows(-9.15, -1.1, 8.9, [1.4, 6.4], pbr.plasterMat, 0.30, plinthH, wallH, 'krepyak', 'colonialGreen');
  addWallSpanZWithWindows(9.15, -1.1, 8.9, [1.4, 6.4], pbr.plasterMat, 0.30, plinthH, wallH, 'krepyak', 'teak');

  // Front (Voorgalerij) & Rear (Achtergalerij) facades featuring Kupu-Kupu Double Doors, Lengkung Fanlight & Kaca Patri Windows!
  const buildFacadeSegments = (zPos: number, isFront: boolean) => {
    const feats: Array<{ x: number; w: number; type: 'win' | 'door'; double?: boolean; label: string; winKind?: ColonialWindowKind; doorKind?: ColonialDoorKind; tone?: ColonialTone }> = [
      { x: -6.8, w: 1.30, type: 'win', label: '', winKind: isFront ? 'lengkung' : 'krepyak', tone: 'colonialGreen' },
      { x: -3.4, w: 1.60, type: 'door', double: true, label: isFront ? 'Pintu Lorong Tengah' : 'Pintu Belakang Lorong', doorKind: isFront ? 'kaca-patri' : 'krepyak', tone: 'teak' },
      { x: -1.65, w: 1.10, type: 'win', label: '', winKind: isFront ? 'kaca-patri' : 'krepyak', tone: 'teak' },
      { x: 0.0, w: 1.60, type: 'door', double: true, label: isFront ? 'Pintu Utama Ruang Tamu' : 'Pintu Teras Belakang', doorKind: 'kupu-kupu', tone: 'teak' },
      { x: 1.65, w: 1.10, type: 'win', label: '', winKind: isFront ? 'kaca-patri' : 'krepyak', tone: 'teak' },
      { x: 6.4, w: 1.30, type: 'win', label: '', winKind: isFront ? 'lengkung' : 'krepyak', tone: 'colonialGreen' }
    ];
    let cx = -9.3;
    for (const ft of feats) {
      const fL = ft.x - ft.w * 0.5, fR = ft.x + ft.w * 0.5;
      if (fL > cx + 0.04) addWall((cx + fL) * 0.5, zPos, fL - cx, 0.30, wallH, plinthH, pbr.plasterMat, true);
      if (ft.type === 'win') {
        addWall(ft.x, zPos, ft.w, 0.30, 0.60, plinthH, pbr.plasterMat, true);
        addWall(ft.x, zPos, ft.w, 0.30, wallH - 2.82, plinthH + 2.82, pbr.plasterMat, false);
        addColonialWindow(ft.x, zPos, 0, ft.w, ft.winKind || 'krepyak', ft.tone || 'colonialGreen', plinthH);
      } else {
        addDoor(ft.x, zPos, 0, !!ft.double, ft.label, plinthH, wallH, ft.doorKind || 'kupu-kupu', ft.tone);
      }
      cx = fR;
    }
    if (9.3 > cx + 0.04) addWall((cx + 9.3) * 0.5, zPos, 9.3 - cx, 0.30, wallH, plinthH, pbr.plasterMat, true);
  };
  buildFacadeSegments(8.9, true);   // Teras Depan facade
  buildFacadeSegments(-1.1, false); // Teras Belakang facade

  // Partition X = -4.5 (Kamar Tidur 1 & 2 -> Krepyak Jalousie doors)
  addWallLineZWithDoors(-4.5, -1.0, 8.8, [
    { z: 1.4, label: 'Pintu Kamar Tidur 2', kind: 'krepyak', tone: 'colonialGreen' },
    { z: 6.4, label: 'Pintu Kamar Tidur 1', kind: 'krepyak', tone: 'teak' }
  ]);
  // Partition X = -2.3 (Lorong Tengah -> Open Arches)
  addWallLineZWithDoors(-2.3, -1.0, 8.8, [
    { z: 1.4, openSpan: 1.8, archOnly: true },
    { z: 6.4, openSpan: 1.8, archOnly: true }
  ]);
  // Partition X = +3.7 (Ruang Kerja Kaca Patri + Kamar Tidur 3 Krepyak)
  addWallLineZWithDoors(3.7, -1.0, 8.8, [
    { z: 1.4, label: 'Pintu Ruang Kerja & Perpustakaan', kind: 'kaca-patri', tone: 'teak' },
    { z: 6.4, label: 'Pintu Kamar Tidur 3', kind: 'krepyak', tone: 'agedCream' }
  ]);
  // Lateral Partition Z = +3.9 (divides front/back rooms on West & East wings, plus wide arch between Ruang Tamu <-> Ruang Makan!)
  addWallLineXWithDoors(3.9, -9.15, -4.5, []); // solid divider between Kamar Tidur 1 & 2
  addWallLineXWithDoors(3.9, 3.7, 9.15, []);   // solid divider between Kamar Tidur 3 & Ruang Kerja
  // Clean 3.2m centered archway between Ruang Tamu <-> Ruang Makan
  addWall(-1.60, 3.9, 1.4, 0.20, wallH, plinthH, pbr.plasterMat, true);
  addWall(3.00, 3.9, 1.4, 0.20, wallH, plinthH, pbr.plasterMat, true);
  addWall(0.7, 3.9, 3.2, 0.20, wallH - 3.05, plinthH + 3.05, pbr.plasterMat, false);

  // Interior Ceilings (Main House)
  const mainCeiling = new T.Mesh(new T.BoxGeometry(18.6, 0.14, 10.2), pbr.ceilingMat);
  mainCeiling.position.set(0, plinthH + wallH + 0.05, 3.9);
  g.add(mainCeiling);

  // --- 4. Front & Rear Tuscan Pillars (6 per veranda, 0.40m x 0.40m) + Balustrade ---
  const buildVerandaRow = (zCol: number) => {
    const colXs = [-8.4, -5.0, -1.8, 1.8, 5.0, 8.4];
    for (const cx of colXs) {
      const base = new T.Mesh(new T.BoxGeometry(0.54, 0.28, 0.54), trimMat);
      base.position.set(cx, plinthH + 0.14, zCol);
      const shaft = new T.Mesh(new T.BoxGeometry(0.40, 3.10, 0.40), pbr.plasterMat);
      shaft.position.set(cx, plinthH + 1.75, zCol);
      shaft.castShadow = true;
      const cap = new T.Mesh(new T.BoxGeometry(0.58, 0.24, 0.58), trimMat);
      cap.position.set(cx, plinthH + 3.38, zCol);
      g.add(base, shaft, cap);
      addWorldWallCollider(g, cx, zCol, totalRotY, 0.26, 0.26, 'indische-pillar', -999, 999, true);
    }
    // Rail spans between pillars (leave center [-1.8..+1.8] open for Front Stairs / Rear Selasar!)
    const railSpans: Array<[number, number]> = [
      [-8.4, -5.0],
      [-5.0, -1.8],
      [1.8, 5.0],
      [5.0, 8.4]
    ];
    for (const [rxA, rxB] of railSpans) {
      const rw = rxB - rxA - 0.38;
      const rCx = (rxA + rxB) * 0.5;
      const topRail = new T.Mesh(new T.BoxGeometry(rw, 0.12, 0.18), trimMat);
      topRail.position.set(rCx, plinthH + 0.78, zCol);
      const botRail = new T.Mesh(new T.BoxGeometry(rw, 0.14, 0.20), trimMat);
      botRail.position.set(rCx, plinthH + 0.08, zCol);
      g.add(topRail, botRail);
      addWorldWallCollider(g, rCx, zCol, totalRotY, rw * 0.5, 0.14, 'indische-balustrade', -999, 999, true);
      const spindles = Math.max(4, Math.floor(rw / 0.28));
      for (let si = 1; si < spindles; si++) {
        const sx = (rxA + 0.22) + (si / spindles) * rw;
        dummy.position.set(sx, plinthH + 0.43, zCol);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        balusterTransforms.push(dummy.matrix.clone());
      }
    }
    // Side returns of veranda balustrade (Z between wall and pillars)
    for (const sxSide of [-8.4, 8.4]) {
      const sideLen = 2.15;
      const zMid = zCol > 0 ? 10.05 : -2.25;
      const sTop = new T.Mesh(new T.BoxGeometry(0.18, 0.12, sideLen), trimMat);
      sTop.position.set(sxSide, plinthH + 0.78, zMid);
      g.add(sTop);
      addWorldWallCollider(g, sxSide, zMid, totalRotY, 0.14, sideLen * 0.5, 'indische-balustrade-side', -999, 999, true);
    }
  };
  buildVerandaRow(11.15);
  buildVerandaRow(-3.35);

  // --- 5. Selasar Penghubung (Open Sides to Night Fog, Gable Roof) ---
  for (const sx of [-1.20, 1.20]) {
    for (const sz of [-5.0, -6.5]) {
      const post = new T.Mesh(new T.CylinderGeometry(0.09, 0.11, 2.75, 8), woodDarkMat);
      post.position.set(sx, svcPlinthH + 1.375, sz);
      g.add(post);
      addWorldWallCollider(g, sx, sz, totalRotY, 0.14, 0.14, 'indische-selasar-post', -999, 999, true);
    }
  }
  const selRoofL = new T.Mesh(new T.BoxGeometry(1.75, 0.10, 4.4), pbr.roofTileMat);
  selRoofL.position.set(-0.78, svcPlinthH + 2.95, -5.6);
  selRoofL.rotation.z = 0.44;
  const selRoofR = new T.Mesh(new T.BoxGeometry(1.75, 0.10, 4.4), pbr.roofTileMat);
  selRoofR.position.set(0.78, svcPlinthH + 2.95, -5.6);
  selRoofR.rotation.z = -0.44;
  g.add(selRoofL, selRoofR);

  // --- 6. Area Servis (Dapur 5x4m, Gudang Windowless 3x4m, Kamar Mandi/WC 3x4m) ---
  // North Back Wall of Service Pavilion (Z = -11.6, X: -5.5..+5.5) with 1 kitchen window at X=-3.2
  addWallSpanXWithWindows(-11.6, -5.5, 5.5, [-3.2], pbr.plasterMat, 0.25, svcPlinthH, svcWallH);
  // Side exterior walls (West Dapur X=-5.5 with 1 window; East WC X=+5.5 with small top vent)
  addWallSpanZWithWindows(-5.5, -11.6, -7.6, [-9.6], pbr.plasterMat, 0.25, svcPlinthH, svcWallH);
  addWall(5.5, -9.6, 0.25, 4.0, svcWallH, svcPlinthH, pbr.plasterMat, true);
  // Interior partitions separating Dapur | Gudang (X=-0.5) & Gudang | WC (X=+2.5)
  addWallLineZWithDoors(-0.5, -11.5, -7.7, [{ z: -9.6, label: 'Pintu Gudang Gelap' }], 0.20, svcPlinthH, svcWallH);
  addWall(2.5, -9.6, 0.20, 4.0, svcWallH, svcPlinthH, pbr.plasterMat, true);
  // South Front Wall of Service Pavilion (Z = -7.6) with Dapur Door (X=-1.4) & WC Door (X=+3.9)
  addWallLineXWithDoors(-7.6, -5.5, 5.5, [
    { x: -1.4, label: 'Pintu Dapur Belakang' },
    { x: 3.9, label: 'Pintu Kamar Mandi / WC' }
  ], 0.25, svcPlinthH, svcWallH);
  const svcCeiling = new T.Mesh(new T.BoxGeometry(11.4, 0.12, 4.2), pbr.ceilingMat);
  svcCeiling.position.set(0, svcPlinthH + svcWallH + 0.04, -9.6);
  g.add(svcCeiling);

  // --- 7. Main House Hipped Roof (Atap Perisai / Limasan up to +9.20 m + Kemuncak Akroterion) ---
  const buildHippedRoof = (cx: number, cz: number, spanX: number, spanZ: number, ridgeHalfX: number, yBase: number, height: number, hasFinials = true) => {
    const hw = spanX * 0.5, hd = spanZ * 0.5;
    const rx = Math.min(hw - 0.5, ridgeHalfX);
    const verts = new Float32Array([
      // South slope
      cx - hw, yBase, cz + hd,
      cx + hw, yBase, cz + hd,
      cx + rx, yBase + height, cz,
      cx - rx, yBase + height, cz,
      // North slope
      cx + hw, yBase, cz - hd,
      cx - hw, yBase, cz - hd,
      cx - rx, yBase + height, cz,
      cx + rx, yBase + height, cz,
      // West hip triangle
      cx - hw, yBase, cz - hd,
      cx - hw, yBase, cz + hd,
      cx - rx, yBase + height, cz,
      // East hip triangle
      cx + hw, yBase, cz + hd,
      cx + hw, yBase, cz - hd,
      cx + rx, yBase + height, cz
    ]);
    const uvs = new Float32Array([
      0, 0, 4, 0, 3, 2, 1, 2,
      0, 0, 4, 0, 3, 2, 1, 2,
      0, 0, 3, 0, 1.5, 2,
      0, 0, 3, 0, 1.5, 2
    ]);
    const indices = [
      0, 1, 2, 0, 2, 3,
      4, 5, 6, 4, 6, 7,
      8, 9, 10,
      11, 12, 13
    ];
    const rGeo = new T.BufferGeometry();
    rGeo.setAttribute('position', new T.BufferAttribute(verts, 3));
    rGeo.setAttribute('uv', new T.BufferAttribute(uvs, 2));
    rGeo.setIndex(indices);
    rGeo.computeVertexNormals();
    const rMesh = new T.Mesh(rGeo, pbr.roofTileMat);
    rMesh.castShadow = true;
    g.add(rMesh);

    if (hasFinials) {
      const nokCap = new T.Mesh(new T.BoxGeometry(rx * 2 + 0.3, 0.20, 0.26), trimMat);
      nokCap.position.set(cx, yBase + height + 0.08, cz);
      g.add(nokCap);
      // Kemuncak / Nok Akroterion colonial crown finials
      for (const fx of [cx - rx, cx, cx + rx]) {
        const fin = new T.Mesh(new T.ConeGeometry(0.18, 0.56, 4), trimMat);
        fin.position.set(fx, yBase + height + 0.36, cz);
        fin.rotation.y = Math.PI * 0.25;
        g.add(fin);
      }
    }
  };

  // Main House Hip Roof (Eaves 20.0m x 12.2m, Ridge reaching +9.20m)
  buildHippedRoof(0, 3.9, 20.0, 12.2, 4.9, plinthH + wallH - 0.10, ridgeH, true);
  // Teras Depan & Teras Belakang Sloped Veranda Roofs (Luifel)
  const frontLuifel = new T.Mesh(new T.BoxGeometry(19.6, 0.12, 3.2), pbr.roofTileMat);
  frontLuifel.position.set(0, plinthH + 3.68, 10.25);
  frontLuifel.rotation.x = 0.22;
  const backLuifel = new T.Mesh(new T.BoxGeometry(19.6, 0.12, 3.2), pbr.roofTileMat);
  backLuifel.position.set(0, plinthH + 3.68, -2.45);
  backLuifel.rotation.x = -0.22;
  g.add(frontLuifel, backLuifel);
  // Service Pavilion Hipped Roof (+4.50m peak)
  buildHippedRoof(0, -9.6, 12.6, 5.4, 3.4, svcPlinthH + svcWallH - 0.08, 1.18, true);

  // Flush InstancedMesh Pool (Balustrade Spindles) -> only 1 draw call!
  if (balusterTransforms.length > 0) {
    const bGeo = new T.BoxGeometry(0.10, 0.62, 0.10);
    const bIm = new T.InstancedMesh(bGeo, trimMat, balusterTransforms.length);
    for (let i = 0; i < balusterTransforms.length; i++) bIm.setMatrixAt(i, balusterTransforms[i]);
    bIm.instanceMatrix.needsUpdate = true;
    g.add(bIm);
  }

  // --- 8. Authentic Room Furniture & Colliders ---
  const addFurnitureBox = (lx: number, lz: number, w: number, h: number, d: number, mat: THREE.Material, baseY = plinthH, solid = true) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(lx, baseY + h * 0.5, lz);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    if (solid) addWorldWallCollider(g, lx, lz, totalRotY, w * 0.5, d * 0.5, 'indische-furn', -999, 999, true);
  };

  // Beds in Kamar Tidur 1 (-6.8, 6.4), Kamar Tidur 2 (-6.8, 1.4), Kamar Tidur 3 (6.4, 6.4)
  for (const [bx, bz] of [[-7.2, 6.4], [-7.2, 1.4], [6.8, 6.4]]) {
    addFurnitureBox(bx, bz, 1.95, 0.42, 1.35, woodDarkMat);
    addFurnitureBox(bx, bz, 1.82, 0.22, 1.24, pbr.mattressMat, plinthH + 0.42, false);
    addFurnitureBox(bx - 1.05, bz + 1.15, 0.55, 0.58, 0.55, woodLightMat);
    addFurnitureBox(bx + 1.2, bz - 1.85, 1.35, 2.05, 0.56, woodDarkMat); // wardrobe
  }

  // Ruang Tamu (Binnengalerij: center parlor table & chairs)
  const parlorTbl = createColonialTable(T, { width: 1.35, depth: 1.35, height: 0.68, variant: 'parlor' });
  parlorTbl.position.set(0.7, plinthH, 6.3);
  g.add(parlorTbl);
  api.addWorldWallCollider(g, 0.7, 6.3, rotY, 0.68, 0.68, 'woonhuis-furn', -999, 999, true);
  for (const [cx, cz] of [[-0.35, 6.3], [1.75, 6.3], [0.7, 5.25], [0.7, 7.35]]) {
    addFurnitureBox(cx, cz, 0.56, 0.46, 0.56, woodLightMat);
  }

  // Ruang Makan (Dining long table + 6 chairs + sideboard)
  const diningTbl = createColonialTable(T, { width: 2.55, depth: 1.15, height: 0.78, variant: 'dining' });
  diningTbl.position.set(0.7, plinthH, 1.4);
  g.add(diningTbl);
  api.addWorldWallCollider(g, 0.7, 1.4, rotY, 1.28, 0.58, 'woonhuis-furn', -999, 999, true);
  for (const sx of [-0.15, 0.70, 1.55]) {
    addFurnitureBox(sx, 0.52, 0.46, 0.46, 0.46, woodLightMat);
    addFurnitureBox(sx, 2.28, 0.46, 0.46, 0.46, woodLightMat);
  }

  // Ruang Kerja / Perpustakaan (Tall bookcases + study desk)
  addFurnitureBox(6.4, -0.75, 3.2, 2.45, 0.48, pbr.bookshelfMat);
  addFurnitureBox(8.72, 1.4, 0.48, 2.45, 2.8, pbr.bookshelfMat);
  const studyDesk = createColonialTable(T, { width: 1.85, depth: 0.85, height: 0.76, variant: 'desk', addProps: true });
  studyDesk.position.set(6.4, plinthH, 2.2);
  g.add(studyDesk);
  api.addWorldWallCollider(g, 6.4, 2.2, rotY, 0.93, 0.43, 'woonhuis-furn', -999, 999, true);

  // Dapur (Concrete stove/sink bench) & Gudang (Crates/racks) & Kamar Mandi (Bak Mandi & Toilet)
  addFurnitureBox(-3.1, -11.0, 4.4, 0.86, 0.78, stoneMat, svcPlinthH);
  addFurnitureBox(-4.8, -8.5, 0.85, 1.65, 1.15, woodDarkMat, svcPlinthH);
  addFurnitureBox(1.1, -10.8, 1.9, 1.85, 0.58, woodDarkMat, svcPlinthH); // Gudang shelf
  addFurnitureBox(0.2, -8.4, 0.72, 0.66, 0.72, api.mats.woodCrateMat || woodLightMat, svcPlinthH);
  // Kamar Mandi Bak Mandi Keramik
  addFurnitureBox(4.65, -10.7, 1.25, 0.84, 1.25, trimMat, svcPlinthH);
  const bathWater = new T.Mesh(new T.PlaneGeometry(0.95, 0.95), pbr.tileWetMat);
  bathWater.rotation.x = -Math.PI / 2;
  bathWater.position.set(4.65, svcPlinthH + 0.72, -10.7);
  g.add(bathWater);
  addFurnitureBox(3.15, -11.0, 0.55, 0.44, 0.68, trimMat, svcPlinthH);

  // Subtle Signpost on Front Veranda Pier
  if (opts.signLabel) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const sc = c.getContext('2d')!;
    sc.fillStyle = '#141210'; sc.fillRect(0, 0, 512, 128);
    sc.strokeStyle = '#b4975a'; sc.lineWidth = 8; sc.strokeRect(6, 6, 500, 116);
    sc.fillStyle = '#e7dec8'; sc.font = 'bold 30px Georgia, serif'; sc.textAlign = 'center';
    sc.fillText(opts.signLabel, 256, 74);
    const st = new T.CanvasTexture(c); st.encoding = T.sRGBEncoding;
    const sb = new T.Mesh(new T.BoxGeometry(2.6, 0.62, 0.10), new T.MeshBasicMaterial({ map: st }));
    sb.position.set(2.9, plinthH + 2.65, 9.10);
    g.add(sb);
  }

  // Car collision bounding hull so cars deflect cleanly outside the 20m x 26m compound
  registerCarOnlyBox(g, 0, 0, totalRotY, 10.2, 13.2, 'indische-car-hull');

  if (opts.lit !== false) {
    const porchLamp = toWorld(0, plinthH + 3.1, 9.8);
    registerWarmLight(porchLamp.x, porchLamp.y, porchLamp.z, 0xfdba74, 0.55, 13);
    const hallLamp = toWorld(-3.4, plinthH + 3.7, 3.8);
    registerWarmLight(hallLamp.x, hallLamp.y, hallLamp.z, 0xfef08a, 0.25, 10);
  }

  // Custom local elevation + indoor darkness evaluation across Verandas, Selasar & Rooms
  g.updateMatrixWorld(true);
  const worldOrig = new T.Vector3(0, 0, 0).applyMatrix4(g.matrixWorld);
  const evalLocal = (clx: number, clz: number): { floorY?: number | null; indoorDark?: number } => {
    // Front Stairs ramp (X: -2.0..+2.0, Z: stairStartZ..stairEndZ + 0.4)
    if (Math.abs(clx) <= 2.1 && clz >= stairStartZ - 0.05 && clz <= stairEndZ + 0.45) {
      const t = Math.max(0, Math.min(1, (stairEndZ + 0.25 - clz) / (stairEndZ + 0.25 - stairStartZ)));
      return { floorY: frontGroundWorldY + t * (frontVerandaWorldY - frontGroundWorldY), indoorDark: 0 };
    }
    // Main House + Teras Depan + Teras Belakang (X: -9.5..+9.5, Z: -3.65..+11.45)
    if (Math.abs(clx) <= 9.5 && clz >= -3.65 && clz <= 11.45) {
      const inEnclosedMain = Math.abs(clx) <= 9.25 && clz >= -1.15 && clz <= 8.95;
      return { floorY: worldOrig.y + plinthH, indoorDark: inEnclosedMain ? 0.92 : 0.25 };
    }
    // Selasar Penghubung (open-sided covered walkway: X: -1.45..+1.45, Z: -7.6..-3.65)
    if (Math.abs(clx) <= 1.45 && clz >= -7.65 && clz < -3.65) {
      const t = Math.max(0, Math.min(1, (clz + 7.65) / 4.0));
      return { floorY: worldOrig.y + svcPlinthH + t * (plinthH - svcPlinthH), indoorDark: 0.18 };
    }
    // Service Pavilion + Sheltered Apron (X: -5.65..+5.65, Z: -11.7..-6.5)
    if (Math.abs(clx) <= 5.65 && clz >= -11.7 && clz <= -6.5) {
      const inSvcRooms = clz <= -7.55;
      return { floorY: worldOrig.y + svcPlinthH, indoorDark: inSvcRooms ? 0.95 : 0.20 };
    }
    return {};
  };

  api.registerColonialHouse?.({
    wx: worldOrig.x,
    wz: worldOrig.z,
    rotY: totalRotY,
    halfW: 10.2,
    minZ: -12.0,
    maxZ: stairEndZ + 1.2,
    floorY: worldOrig.y + plinthH,
    evalLocal
  });

  const hideSpot = toWorld(-6.8, plinthH, 6.4);
  HIDING_SPOTS.push({ x: hideSpot.x, z: hideSpot.z, r: 2.8, label: opts.hideLabel || 'Dalam Indische Woonhuis' });

  const rooms = {
    terasDepan: { x: 0, z: 10.1, label: 'Teras Depan (Voorgalerij)' },
    ruangTamu: { x: 0.7, z: 6.4, label: 'Ruang Tamu (Binnengalerij)' },
    lorongTengah: { x: -3.4, z: 3.9, label: 'Lorong Tengah' },
    kamarTidur1: { x: -6.8, z: 6.4, label: 'Kamar Tidur 1 (Barat Depan)' },
    kamarTidur2: { x: -6.8, z: 1.4, label: 'Kamar Tidur 2 (Barat Belakang)' },
    kamarTidur3: { x: 6.4, z: 6.4, label: 'Kamar Tidur 3 (Timur Depan)' },
    ruangKerja: { x: 6.4, z: 1.4, label: 'Ruang Kerja & Perpustakaan' },
    ruangMakan: { x: 0.7, z: 1.4, label: 'Ruang Makan' },
    terasBelakang: { x: 0, z: -2.35, label: 'Teras Belakang (Achtergalerij)' },
    selasar: { x: 0, z: -5.6, label: 'Selasar Penghubung' },
    dapur: { x: -3.0, z: -9.6, label: 'Dapur Servis' },
    gudang: { x: 1.0, z: -9.6, label: 'Gudang Gelap' },
    kamarMandi: { x: 4.0, z: -9.6, label: 'Kamar Mandi / WC' }
  };

  if (opts.onBuildRooms) {
    opts.onBuildRooms({ group: g, plinthH, toWorld });
  }

  return {
    group: g,
    floorY: wy + plinthH,
    bounds: { width: 20.0, length: 26.0 },
    rooms
  };
}
