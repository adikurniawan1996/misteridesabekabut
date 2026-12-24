import * as THREE from 'three';
import type { SectorApi } from '../types/sector';
import { createContactShadowMesh } from '../core/textures';

let factoryDetailTexReady = false;
let pressureGaugeTex: THREE.CanvasTexture | null = null;
let controlPanelTex: THREE.CanvasTexture | null = null;
let hazardStripeTex: THREE.CanvasTexture | null = null;
let copperCoilTex: THREE.CanvasTexture | null = null;
let sawBladeTex: THREE.CanvasTexture | null = null;
let barkTex: THREE.CanvasTexture | null = null;
let woodRingTex: THREE.CanvasTexture | null = null;
let arsipFrontTex: THREE.CanvasTexture | null = null;
let chalkboardTex: THREE.CanvasTexture | null = null;

function ensureFactoryDetailTextures() {
  if (factoryDetailTexReady || typeof document === 'undefined') return;
  factoryDetailTexReady = true;

  // 1. Vintage Pressure Gauge Dial (ATM / PSI)
  const gc = document.createElement('canvas'); gc.width = 128; gc.height = 128;
  const gctx = gc.getContext('2d')!;
  gctx.fillStyle = '#c8bfa6';
  gctx.beginPath(); gctx.arc(64, 64, 60, 0, Math.PI * 2); gctx.fill();
  gctx.strokeStyle = '#292524'; gctx.lineWidth = 6;
  gctx.beginPath(); gctx.arc(64, 64, 57, 0, Math.PI * 2); gctx.stroke();
  gctx.strokeStyle = '#991b1b'; gctx.lineWidth = 6;
  gctx.beginPath(); gctx.arc(64, 64, 44, -0.35, 0.9); gctx.stroke();
  for (let i = 0; i < 11; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    gctx.strokeStyle = '#1c1917'; gctx.lineWidth = 2;
    gctx.beginPath();
    gctx.moveTo(64 + Math.cos(a) * 38, 64 + Math.sin(a) * 38);
    gctx.lineTo(64 + Math.cos(a) * 48, 64 + Math.sin(a) * 48);
    gctx.stroke();
  }
  gctx.strokeStyle = '#dc2626'; gctx.lineWidth = 3;
  gctx.beginPath(); gctx.moveTo(64, 64); gctx.lineTo(96, 44); gctx.stroke();
  pressureGaugeTex = new THREE.CanvasTexture(gc);
  pressureGaugeTex.encoding = THREE.sRGBEncoding;

  // 2. Electrical Control Console Faceplate (1928)
  const cc = document.createElement('canvas'); cc.width = 256; cc.height = 128;
  const cctx = cc.getContext('2d')!;
  cctx.fillStyle = '#1b1f22'; cctx.fillRect(0, 0, 256, 128);
  cctx.strokeStyle = '#475569'; cctx.lineWidth = 4; cctx.strokeRect(4, 4, 248, 120);
  for (const dx of [48, 108, 168]) {
    cctx.fillStyle = '#bfb49a';
    cctx.beginPath(); cctx.arc(dx, 44, 20, 0, Math.PI * 2); cctx.fill();
    cctx.strokeStyle = '#0f172a'; cctx.lineWidth = 3; cctx.stroke();
    cctx.strokeStyle = '#b91c1c'; cctx.lineWidth = 2;
    cctx.beginPath(); cctx.moveTo(dx, 44); cctx.lineTo(dx + 9, 32); cctx.stroke();
  }
  cctx.fillStyle = '#15803d'; cctx.beginPath(); cctx.arc(218, 36, 7, 0, Math.PI * 2); cctx.fill();
  cctx.fillStyle = '#b91c1c'; cctx.beginPath(); cctx.arc(218, 56, 7, 0, Math.PI * 2); cctx.fill();
  cctx.fillStyle = '#94a3b8'; cctx.fillRect(28, 86, 200, 22);
  cctx.fillStyle = '#0f172a'; cctx.font = 'bold 13px monospace'; cctx.textAlign = 'center';
  cctx.fillText('STROOM • KETEL • GERGAJI', 128, 102);
  controlPanelTex = new THREE.CanvasTexture(cc);
  controlPanelTex.encoding = THREE.sRGBEncoding;

  // 3. Faded Colonial Industrial Hazard Stripes
  const hc = document.createElement('canvas'); hc.width = 128; hc.height = 64;
  const hctx = hc.getContext('2d')!;
  hctx.fillStyle = '#181816'; hctx.fillRect(0, 0, 128, 64);
  hctx.fillStyle = '#7c621d';
  for (let x = -64; x < 160; x += 28) {
    hctx.beginPath();
    hctx.moveTo(x, 64); hctx.lineTo(x + 14, 64);
    hctx.lineTo(x + 42, 0); hctx.lineTo(x + 28, 0);
    hctx.closePath(); hctx.fill();
  }
  hctx.fillStyle = 'rgba(18,16,14,0.34)';
  for (let i = 0; i < 65; i++) {
    hctx.fillRect(((i * 37) % 120), ((i * 23) % 58), 5, 4);
  }
  hazardStripeTex = new THREE.CanvasTexture(hc);
  hazardStripeTex.encoding = THREE.sRGBEncoding;
  hazardStripeTex.wrapS = hazardStripeTex.wrapT = THREE.RepeatWrapping;

  // 4. Copper Generator Coil Winding
  const cpc = document.createElement('canvas'); cpc.width = 128; cpc.height = 128;
  const cpctx = cpc.getContext('2d')!;
  cpctx.fillStyle = '#5a2e16'; cpctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 6) {
    cpctx.fillStyle = (y / 6) % 2 === 0 ? '#874824' : '#3d1e0e';
    cpctx.fillRect(0, y, 128, 4);
  }
  copperCoilTex = new THREE.CanvasTexture(cpc);
  copperCoilTex.encoding = THREE.sRGBEncoding;
  copperCoilTex.wrapS = copperCoilTex.wrapT = THREE.RepeatWrapping;

  // 5. Circular Saw Blade (Rusted Steel + Radial Brushing + Dried Blood Rim)
  const sc = document.createElement('canvas'); sc.width = 256; sc.height = 256;
  const sctx = sc.getContext('2d')!;
  sctx.fillStyle = '#3f444a'; sctx.fillRect(0, 0, 256, 256);
  for (let r = 20; r < 124; r += 8) {
    sctx.strokeStyle = r % 16 === 0 ? 'rgba(20,22,24,0.45)' : 'rgba(110,118,128,0.3)';
    sctx.lineWidth = 2;
    sctx.beginPath(); sctx.arc(128, 128, r, 0, Math.PI * 2); sctx.stroke();
  }
  for (let a = 0; a < 28; a++) {
    const ang = (a / 28) * Math.PI * 2;
    sctx.fillStyle = a % 3 === 0 ? 'rgba(92,18,16,0.72)' : 'rgba(72,36,20,0.55)';
    sctx.beginPath();
    sctx.arc(128 + Math.cos(ang) * 108, 128 + Math.sin(ang) * 108, 11, 0, Math.PI * 2);
    sctx.fill();
  }
  sawBladeTex = new THREE.CanvasTexture(sc);
  sawBladeTex.encoding = THREE.sRGBEncoding;

  // 6. Timber Log Bark & Cut Tree Rings
  const bc = document.createElement('canvas'); bc.width = 128; bc.height = 128;
  const bctx = bc.getContext('2d')!;
  bctx.fillStyle = '#332418'; bctx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 6) {
    bctx.fillStyle = (x / 6) % 2 === 0 ? '#24180f' : '#453222';
    bctx.fillRect(x, 0, 3, 128);
  }
  barkTex = new THREE.CanvasTexture(bc);
  barkTex.encoding = THREE.sRGBEncoding;
  barkTex.wrapS = barkTex.wrapT = THREE.RepeatWrapping;

  const rc = document.createElement('canvas'); rc.width = 128; rc.height = 128;
  const rctx = rc.getContext('2d')!;
  rctx.fillStyle = '#6b5135'; rctx.fillRect(0, 0, 128, 128);
  for (let r = 8; r < 60; r += 6) {
    rctx.strokeStyle = r % 12 === 0 ? '#3f2b18' : '#533b22';
    rctx.lineWidth = 2;
    rctx.beginPath(); rctx.arc(64, 64, r, 0, Math.PI * 2); rctx.stroke();
  }
  woodRingTex = new THREE.CanvasTexture(rc);
  woodRingTex.encoding = THREE.sRGBEncoding;

  // 7. Steel Archive Locker Face (`ARSIP 1928`)
  const ac = document.createElement('canvas'); ac.width = 128; ac.height = 192;
  const actx = ac.getContext('2d')!;
  actx.fillStyle = '#252a2e'; actx.fillRect(0, 0, 128, 192);
  actx.strokeStyle = '#111417'; actx.lineWidth = 4; actx.strokeRect(4, 4, 120, 184);
  for (let dy = 14; dy < 170; dy += 38) {
    actx.fillStyle = '#32383e'; actx.fillRect(12, dy, 104, 32);
    actx.strokeStyle = '#14171a'; actx.lineWidth = 2; actx.strokeRect(12, dy, 104, 32);
    actx.fillStyle = '#8b6f35'; actx.fillRect(50, dy + 13, 28, 6);
  }
  actx.fillStyle = '#cbd5e1'; actx.font = 'bold 12px serif'; actx.textAlign = 'center';
  actx.fillText('ARSIP 1928', 64, 182);
  arsipFrontTex = new THREE.CanvasTexture(ac);
  arsipFrontTex.encoding = THREE.sRGBEncoding;

  // 8. Mandor Shift Chalkboard
  const chc = document.createElement('canvas'); chc.width = 256; chc.height = 128;
  const chctx = chc.getContext('2d')!;
  chctx.fillStyle = '#171d18'; chctx.fillRect(0, 0, 256, 128);
  chctx.strokeStyle = '#473422'; chctx.lineWidth = 8; chctx.strokeRect(4, 4, 248, 120);
  chctx.fillStyle = 'rgba(218,224,212,0.78)'; chctx.font = 'bold 15px monospace';
  chctx.fillText('SHIFT MALAM PABRIK', 24, 34);
  chctx.font = '13px monospace';
  chctx.fillText('- TEKANAN KETEL : 6 ATM', 24, 62);
  chctx.fillText('- LORI BLOK B   : RUSAK', 24, 84);
  chctx.fillStyle = '#fca5a5';
  chctx.fillText('- JANGAN TURUN SENDIRI!', 24, 106);
  chalkboardTex = new THREE.CanvasTexture(chc);
  chalkboardTex.encoding = THREE.sRGBEncoding;
}

export interface FactoryColliderAABB {
  tag: string;
  floor: 0 | 1 | 2;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface ColonialFactoryInstance {
  group: THREE.Group;
  plinthH: number;
  floor1Y: number;
  floor2Y: number;
  colliders: FactoryColliderAABB[];
  sawBladeMesh: THREE.Mesh;
  boilerValveWheel: THREE.Mesh;
  emberSlitMat: THREE.MeshStandardMaterial;
  evalFloorY: (wx: number, wz: number, curY: number) => number | null;
  worldToLocalXZ: (wx: number, wz: number) => [number, number];
  localToWorldXZ: (lx: number, lz: number) => [number, number];
  spots: {
    boilerSwitch: THREE.Vector3;
    sawBlade: THREE.Vector3;
    mandorDesk: THREE.Vector3;
    mandorArchive: THREE.Vector3;
    mezzanineEast: THREE.Vector3;
    loadingDock: THREE.Vector3;
    courtyardFront: THREE.Vector3;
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
    uvPerM_U = 0.25,
    uvPerM_V = 0.25,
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
      const uvs: Array<[number, number]> = [[0, 0], [f.fu * uvPerM_U, 0], [f.fu * uvPerM_U, f.fv * uvPerM_V], [0, f.fv * uvPerM_V]];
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

export interface ColonialFactoryMaterials {
  extStuccoMat: THREE.Material;
  intStuccoMat: THREE.Material;
  factoryTrimMat: THREE.Material;
  factoryFloorMat: THREE.Material;
  yardFloorMat: THREE.Material;
  brickChimneyMat: THREE.Material;
  boilerSteelMat: THREE.Material;
  drumRustMat: THREE.Material;
  crateWoodMat: THREE.Material;
  tinRoofMat: THREE.Material;
  tinGalvDarkMat: THREE.Material;
  ironBarMat: THREE.Material;
  makePlaqueMat: (txt: string, subTxt?: string) => THREE.Material;
}

/**
 * Builds the 42.0m x 24.0m 2-Story Colonial Timber & Steam Factory ("Pabriek 1904 / 1928")
 * matching the architectural L1 + L2 Mezzanine floor plans and Front Elevation blueprints:
 * - Sayap Barat (X: -21..-7): Boiler & Steam Engine Hall, 3 arched barred windows, +22m brick chimney
 * - Sayap Tengah (X: -7..+7): Open Production & Saw Hall, 3 grand arched gates, staircase L1->L2
 * - Sayap Timur (X: +7..+21): Open Steel-Frame Warehouse Shed, 5m Loading Canopy, staircase L1->L2
 * - Lantai 2 (+4.50m Mezzanine): Iron walkways + railings overlooking voids, Kantor Mandor & Ruang Arsip,
 *   and East Canning/Spare-parts Storage Mezzanine.
 */
export function buildColonialFactory(
  api: SectorApi,
  parentGrp: THREE.Group,
  wx: number,
  wyGround: number,
  wz: number,
  rotY: number,
  fMats: ColonialFactoryMaterials
): ColonialFactoryInstance {
  const { THREE: T, addWorldWallCollider, registerWarmLight, expPt } = api;

  const g = new THREE.Group();
  g.position.set(wx, wyGround - 0.10, wz);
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

  // Global Elevations matching blueprint
  ensureFactoryDetailTextures();
  const plinthH = 0.24;
  const floor1Y = wyGround - 0.10 + plinthH;
  const floor2Rel = 4.50; // Mezzanine elevation above L1
  const floor2Y = floor1Y + floor2Rel;
  const eaveRel = 6.20;   // Roof eaves
  const wingPeakAdd = 4.80; // Main roof ridge at +11.0m above L1

  const colliders: FactoryColliderAABB[] = [];
  const batch = new StaticBoxBatcher();

  const registerCol = (
    lx: number,
    lyMid: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    tag: string,
    floor: 0 | 1 | 2
  ) => {
    const minY = floor === 0 ? -999 : (floor === 1 ? floor1Y - 0.5 : floor2Y - 0.35);
    const maxY = floor === 0 ? 999 : (floor === 1 ? floor2Y - 0.25 : floor2Y + 4.3);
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

  const addBatchedWall = (
    pool: string,
    lx: number,
    lyBase: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    floor: 0 | 1 | 2 | null,
    tag = 'pabrik-wall',
    uvRate = 0.25
  ) => {
    batch.addBox(pool, lx, lyBase + h * 0.5, lz, w, h, d, uvRate, uvRate);
    if (floor !== null) registerCol(lx, lyBase + h * 0.5, lz, w, h, d, tag, floor);
  };

  // --- 1. BASE SLAB, LOADING DOCK & FRONT LORI COURTYARD ---
  // Main 42.0m x 24.0m factory floor slab (X: -21..+21, Z: -12..+12)
  batch.addBox('floor', 0, plinthH * 0.5, 0, 42.4, plinthH, 24.4, 0.22, 0.22);
  // Front industrial courtyard pad (X: -24..+24, Z: +12..+26)
  batch.addBox('yard', 0, 0.07, 19.0, 48.0, 0.14, 14.0, 0.16, 0.16);
  // Smooth front entrance ramp across Center & East loading dock
  batch.addBox('floor', 6.5, 0.11, 13.0, 27.5, 0.22, 2.4, 0.22, 0.22);

  // Rusted Decauville / Lori Narrow-Gauge Steel Track across front yard (Z = +19.5)
  for (let rx = -22; rx <= 22; rx += 1.1) {
    batch.addBox('wood', rx, 0.16, 19.5, 0.24, 0.08, 1.55, 0.8, 0.8);
  }
  for (const rz of [18.95, 20.05]) {
    batch.addBox('iron', 0, 0.22, rz, 45.0, 0.09, 0.08, 0.5, 0.5);
  }

  // --- 2. GABLE ROOF & COLONIAL ARCH HELPERS ---
  const buildGableHallShell = (
    cx: number,
    spanW: number,
    depthZ: number,
    eaveY: number,
    peakAdd: number,
    gableMat: THREE.Material,
    roofPool: string,
    hasOculus: boolean,
    plaqueTitle = '',
    flagpole = false,
    overhangL = 0,
    overhangR = 0
  ) => {
    const halfW = spanW * 0.5;
    const gableShape = new T.Shape();
    gableShape.moveTo(-halfW + 0.04, 0);
    gableShape.lineTo(halfW - 0.04, 0);
    gableShape.lineTo(0, peakAdd - 0.04);
    gableShape.closePath();
    // Recessed cleanly inside +/-12m outer faces & raised +0.02m above eave wall top to eliminate Z-fighting
    const gableGeo = new T.ExtrudeGeometry(gableShape, { depth: 0.34, bevelEnabled: false });
    gableGeo.translate(0, 0, -0.17);
    for (const gz of [depthZ * 0.5 - 0.19, -depthZ * 0.5 + 0.19]) {
      const gm = new T.Mesh(gableGeo, gableMat);
      gm.position.set(cx, eaveY + 0.02, gz);
      gm.userData.noCastShadow = true;
      g.add(gm);
    }
    if (hasOculus) {
      const rim = new T.Mesh(new T.TorusGeometry(0.68, 0.12, 8, 20), fMats.factoryTrimMat);
      rim.position.set(cx, eaveY + peakAdd * 0.48, depthZ * 0.5 + 0.06);
      g.add(rim);
      const dark = new T.Mesh(new T.CircleGeometry(0.62, 16), new T.MeshBasicMaterial({ color: 0x090b09 }));
      dark.position.set(cx, eaveY + peakAdd * 0.48, depthZ * 0.5 + 0.04);
      g.add(dark);
    }
    if (plaqueTitle) {
      const pl = new T.Mesh(
        new T.BoxGeometry(4.4, 0.96, 0.14),
        fMats.makePlaqueMat(plaqueTitle, 'HINDIA TIMBER & STEAM 1928')
      );
      pl.position.set(cx, eaveY + peakAdd * 0.34, depthZ * 0.5 + 0.10);
      g.add(pl);
    }
    if (flagpole) {
      const pole = new T.Mesh(new T.CylinderGeometry(0.05, 0.08, 4.4, 8), fMats.ironBarMat);
      pole.position.set(cx + 0.4, eaveY + peakAdd + 1.4, depthZ * 0.5 - 0.25);
      pole.rotation.z = -0.22;
      g.add(pole);
    }
    const slopeAng = Math.atan2(peakAdd, halfW);
    for (const side of [-1, 1]) {
      const ov = side < 0 ? overhangL : overhangR;
      const run = halfW + ov;
      const slopeLen = Math.hypot(run, (run / halfW) * peakAdd);
      const midX = cx + side * (run * 0.5);
      const midY = eaveY + peakAdd - (run * 0.5 / halfW) * peakAdd + 0.14;
      batch.addBox(
        roofPool,
        midX,
        midY,
        0,
        slopeLen,
        0.20,
        depthZ + 0.9,
        0.20,
        0.20,
        0,
        0,
        -side * slopeAng
      );
    }
  };

  const buildArchBay = (cx: number, lz: number, bayW: number, wallH: number, archTopY: number, openGate: boolean) => {
    const pierW = (bayW - 2.60) * 0.5;
    // Piers stop cleanly at archTopY so header box above NEVER overlaps/Z-fights pier corners!
    for (const s of [-1, 1]) {
      addBatchedWall('ext', cx + s * (bayW * 0.5 - pierW * 0.5), plinthH, lz, pierW, archTopY, 0.56, 0, 'pabrik-arch-pier');
    }
    const hdrH = Math.max(0.4, wallH - archTopY);
    addBatchedWall('ext', cx, plinthH + archTopY, lz, bayW, hdrH, 0.56, null, 'pabrik-arch-hdr');

    const archRing = new T.Mesh(new T.TorusGeometry(1.30, 0.18, 8, 16, Math.PI), fMats.factoryTrimMat);
    archRing.position.set(cx, plinthH + archTopY - 0.90, lz + 0.24);
    g.add(archRing);

    if (!openGate) {
      addBatchedWall('ext', cx, plinthH, lz, 2.60, 1.10, 0.52, 0, 'pabrik-win-sill');
      registerCol(cx, plinthH + 2.6, lz, 2.65, 3.0, 0.34, 'pabrik-win-bars', 0);
      for (const bx of [-0.90, -0.45, 0, 0.45, 0.90]) {
        batch.addBox('iron', cx + bx, plinthH + 2.75, lz, 0.06, 3.1, 0.06, 1, 1);
      }
      batch.addBox('iron', cx, plinthH + 2.55, lz, 2.56, 0.07, 0.07, 1, 1);
    }
  };

  // --- 3. SAYAP BARAT: RUANG MESIN & BOILER (X: -21..-7, Z: -12..+12) ---
  buildGableHallShell(-14.0, 14.0, 24.0, plinthH + eaveRel, wingPeakAdd, fMats.extStuccoMat, 'roof', true, '', false, 0.55, 0);
  // 3 front barred arched windows
  for (const bx of [-18.67, -14.0, -9.33]) {
    buildArchBay(bx, 12.0, 4.66, eaveRel, 4.45, false);
  }
  // West exterior wall & rear north wall (non-overlapping corners)
  addBatchedWall('ext', -21.0, plinthH, -0.14, 0.56, eaveRel, 23.16, 0, 'pabrik-west-wall');
  addBatchedWall('ext', -14.14, plinthH, -12.0, 13.72, eaveRel, 0.56, 0, 'pabrik-north-west');

  // Towering +22.0m Brick Smokestack Chimney (dia 3.0m base) behind Sayap Barat
  const chimX = -15.5, chimZ = -15.0;
  const chimBase = new T.Mesh(new T.CylinderGeometry(1.50, 1.65, 4.8, 16), fMats.brickChimneyMat);
  chimBase.position.set(chimX, 2.4, chimZ);
  g.add(chimBase);
  const chimShaft = new T.Mesh(new T.CylinderGeometry(0.95, 1.50, 17.5, 16), fMats.brickChimneyMat);
  chimShaft.position.set(chimX, 13.4, chimZ);
  chimShaft.castShadow = true;
  g.add(chimShaft);
  for (const ry of [6.0, 10.0, 14.0, 18.0, 21.8]) {
    const rad = 1.48 - (ry - 6.0) * 0.032;
    const band = new T.Mesh(new T.TorusGeometry(rad, 0.075, 6, 16), fMats.boilerSteelMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.set(chimX, ry, chimZ);
    g.add(band);
  }
  // Flue duct linking Boiler -> Chimney
  const flueDuct = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 5.2, 10), fMats.boilerSteelMat);
  flueDuct.rotation.x = Math.PI * 0.5;
  flueDuct.position.set(-15.5, plinthH + 2.8, -12.6);
  g.add(flueDuct);
  registerCol(chimX, 3.0, chimZ, 3.3, 6.0, 3.3, 'pabrik-chimney', 0);

  // Rooftop Water-Tank Trellis above West Hall
  for (const [px, pz] of [[-19.2, 3.8], [-17.2, 3.8], [-19.2, 5.8], [-17.2, 5.8]]) {
    batch.addBox('steel', px, plinthH + eaveRel + 2.1, pz, 0.16, 3.2, 0.16, 0.5, 0.5);
  }
  batch.addBox('galv', -18.2, plinthH + eaveRel + 4.3, 4.8, 2.3, 1.4, 2.3, 0.4, 0.4);

  // Interior Sayap Barat Machinery (Ketel Uap/Boiler, Pompa Air, Mesin Uap Utama, Turbin & Generator)
  const brassValveMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0xb48a38).convertSRGBToLinear(), roughness: 0.42, metalness: 0.35 });
  const emberSlitMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x7c2d12).convertSRGBToLinear(), emissive: new THREE.Color(0xea580c).convertSRGBToLinear(), emissiveIntensity: 0.14 });
  const gaugeFaceMat = new THREE.MeshStandardMaterial({ map: pressureGaugeTex, roughness: 0.65 });
  const hazardMat = new THREE.MeshStandardMaterial({ map: hazardStripeTex, roughness: 0.88 });
  const copperMat = new THREE.MeshStandardMaterial({ map: copperCoilTex, roughness: 0.58, metalness: 0.28 });
  const sawDiscMat = new THREE.MeshStandardMaterial({ map: sawBladeTex, roughness: 0.52, metalness: 0.35 });
  const darkCoalMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x141517).convertSRGBToLinear(), roughness: 0.96 });

  const addGroundedShadow = (lx: number, ly: number, lz: number, sw: number, sd: number, op = 0.66) => {
    const cs = createContactShadowMesh(sw, sd, op, 0.014);
    cs.position.set(lx, ly + 0.014, lz);
    g.add(cs);
  };

  // --- 3A. KETEL UAP / GIANT STEAM BOILER (-15.5, -7.2) ---
  // Stepped brick/concrete cradle saddles supporting the pressure vessel
  for (const sx of [-17.8, -15.5, -13.2]) {
    batch.addBox('trim', sx, plinthH + 0.52, -7.2, 0.85, 1.04, 2.5, 0.35, 0.35);
  }
  const boilerBody = new T.Mesh(new T.CylinderGeometry(1.42, 1.42, 6.2, 20), fMats.boilerSteelMat);
  boilerBody.rotation.z = Math.PI * 0.5;
  boilerBody.position.set(-15.5, plinthH + 1.98, -7.2);
  g.add(boilerBody);
  for (const ex of [-18.6, -12.4]) {
    const cap = new T.Mesh(new T.SphereGeometry(1.40, 14, 12), fMats.boilerSteelMat);
    cap.scale.set(0.40, 1, 1);
    cap.position.set(ex, plinthH + 1.98, -7.2);
    g.add(cap);
  }
  // 3 Heavy riveted iron barrel straps around boiler tank
  for (const bx of [-17.6, -15.5, -13.4]) {
    const strap = new T.Mesh(new T.TorusGeometry(1.44, 0.055, 8, 22), fMats.ironBarMat);
    strap.rotation.y = Math.PI * 0.5;
    strap.position.set(bx, plinthH + 1.98, -7.2);
    g.add(strap);
  }
  // Top Steam Dome + Brass Safety Relief Valve + Overhead Steam Header Pipes
  const steamDome = new T.Mesh(new T.CylinderGeometry(0.54, 0.58, 0.85, 14), fMats.boilerSteelMat);
  steamDome.position.set(-15.2, plinthH + 3.65, -7.2);
  g.add(steamDome);
  const safetyValve = new T.Mesh(new T.CylinderGeometry(0.11, 0.14, 0.42, 10), brassValveMat);
  safetyValve.position.set(-15.2, plinthH + 4.22, -7.2);
  g.add(safetyValve);
  // Overhead horizontal pipe running to Pompa Air (-10.4, -7.6) & vertical riser to Mesin Uap (-15.8, -0.5)
  const pipeBoilerToPump = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 5.2, 10), fMats.ironBarMat);
  pipeBoilerToPump.rotation.z = Math.PI * 0.5;
  pipeBoilerToPump.position.set(-13.0, plinthH + 3.72, -7.4);
  g.add(pipeBoilerToPump);
  const pipePumpDrop = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 2.35, 10), fMats.ironBarMat);
  pipePumpDrop.position.set(-10.4, plinthH + 2.55, -7.4);
  g.add(pipePumpDrop);
  const pipeToEngine = new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 6.7, 10), fMats.ironBarMat);
  pipeToEngine.rotation.x = Math.PI * 0.5;
  pipeToEngine.position.set(-15.6, plinthH + 3.65, -3.9);
  g.add(pipeToEngine);
  const pipeEngineDrop = new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 2.1, 10), fMats.ironBarMat);
  pipeEngineDrop.position.set(-15.6, plinthH + 2.65, -0.55);
  g.add(pipeEngineDrop);

  // Cast-iron Firebox Door + Hinged Frame + Ash Pit + Glowing Ember Slit + Pressure Gauge + Valve Wheel
  batch.addBox('iron', -12.35, plinthH + 1.48, -7.2, 0.34, 1.38, 1.18, 0.5, 0.5);
  batch.addBox('trim', -12.15, plinthH + 0.32, -7.2, 0.72, 0.64, 1.32, 0.4, 0.4);
  const fSlit = new T.Mesh(new T.BoxGeometry(0.08, 0.22, 0.76), emberSlitMat);
  fSlit.position.set(-12.16, plinthH + 1.44, -7.2);
  g.add(fSlit);
  const gaugeHead = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 0.09, 14), brassValveMat);
  gaugeHead.rotation.z = Math.PI * 0.5;
  gaugeHead.position.set(-12.16, plinthH + 2.28, -6.45);
  g.add(gaugeHead);
  const gaugeDial = new T.Mesh(new T.CircleGeometry(0.15, 14), gaugeFaceMat);
  gaugeDial.rotation.y = Math.PI * 0.5;
  gaugeDial.position.set(-12.11, plinthH + 2.28, -6.45);
  g.add(gaugeDial);
  const boilerValveWheel = new T.Mesh(new T.TorusGeometry(0.28, 0.045, 8, 14), new THREE.MeshStandardMaterial({ color: new THREE.Color(0x991b1b).convertSRGBToLinear(), roughness: 0.58, metalness: 0.25 }));
  boilerValveWheel.position.set(-12.12, plinthH + 1.85, -6.2);
  boilerValveWheel.rotation.y = Math.PI * 0.5;
  g.add(boilerValveWheel);
  // Coal heap beside firebox + side maintenance ladder
  const coalHeap = new T.Mesh(new T.DodecahedronGeometry(0.62, 1), darkCoalMat);
  coalHeap.scale.set(1.2, 0.55, 1.0);
  coalHeap.position.set(-12.6, plinthH + 0.24, -8.55);
  g.add(coalHeap);
  for (const lzOff of [-5.88, -5.88]) {
    batch.addBox('iron', -16.8, plinthH + 1.65, lzOff, 0.08, 3.2, 0.08, 0.5, 0.5);
    batch.addBox('iron', -16.0, plinthH + 1.65, lzOff, 0.08, 3.2, 0.08, 0.5, 0.5);
  }
  for (let ry = 0.45; ry <= 2.9; ry += 0.48) {
    batch.addBox('iron', -16.4, plinthH + ry, -5.88, 0.84, 0.06, 0.06, 0.5, 0.5);
  }
  addGroundedShadow(-15.5, plinthH, -7.2, 7.2, 3.4, 0.72);
  registerCol(-15.5, plinthH + 1.5, -7.2, 6.6, 3.0, 2.8, 'pabrik-boiler', 1);

  // --- 3B. POMPA AIR DUPLEX (-10.4, -7.6) ---
  batch.addBox('trim', -10.4, plinthH + 0.22, -7.6, 1.75, 0.44, 1.55, 0.4, 0.4);
  for (const pz of [-7.95, -7.25]) {
    const pCyl = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 1.25, 12), fMats.boilerSteelMat);
    pCyl.rotation.z = Math.PI * 0.5;
    pCyl.position.set(-10.4, plinthH + 0.72, pz);
    g.add(pCyl);
  }
  const airDome = new T.Mesh(new T.CylinderGeometry(0.26, 0.30, 0.88, 12), fMats.boilerSteelMat);
  airDome.position.set(-10.55, plinthH + 1.18, -7.6);
  g.add(airDome);
  const pumpValve = new T.Mesh(new T.TorusGeometry(0.16, 0.03, 6, 10), brassValveMat);
  pumpValve.rotation.x = Math.PI * 0.5;
  pumpValve.position.set(-9.9, plinthH + 1.12, -7.6);
  g.add(pumpValve);
  addGroundedShadow(-10.4, plinthH, -7.6, 2.2, 1.9, 0.65);
  registerCol(-10.4, plinthH + 0.65, -7.6, 1.7, 1.4, 1.5, 'pabrik-pump', 1);

  // --- 3C. MESIN UAP UTAMA + SPOKED FLYWHEEL + WATT GOVERNOR (-15.8, -0.5) ---
  // Heavy concrete & cast-iron engine bed
  batch.addBox('trim', -15.8, plinthH + 0.32, -0.5, 4.8, 0.64, 2.7, 0.35, 0.35);
  const bedHazard = new T.Mesh(new T.BoxGeometry(4.84, 0.14, 2.74), hazardMat);
  bedHazard.position.set(-15.8, plinthH + 0.58, -0.5);
  g.add(bedHazard);
  // Main Horizontal Steam Cylinder + Brass Jacket Straps + Steam Chest
  const mainEngCyl = new T.Mesh(new T.CylinderGeometry(0.68, 0.68, 2.35, 16), fMats.boilerSteelMat);
  mainEngCyl.rotation.z = Math.PI * 0.5;
  mainEngCyl.position.set(-16.7, plinthH + 1.28, -0.5);
  g.add(mainEngCyl);
  for (const bx of [-17.5, -15.9]) {
    const band = new T.Mesh(new T.TorusGeometry(0.70, 0.04, 6, 16), brassValveMat);
    band.rotation.y = Math.PI * 0.5;
    band.position.set(bx, plinthH + 1.28, -0.5);
    g.add(band);
  }
  batch.addBox('steel', -16.6, plinthH + 2.02, -0.5, 1.15, 0.42, 0.72, 0.4, 0.4);
  // Crosshead Guide Rails + Connecting Rod -> Crank Bearing Pedestal
  for (const gyOff of [1.05, 1.50]) {
    batch.addBox('iron', -14.7, plinthH + gyOff, -0.5, 1.9, 0.09, 0.18, 0.5, 0.5);
  }
  batch.addBox('steel', -13.9, plinthH + 0.96, -0.5, 0.85, 0.66, 1.45, 0.4, 0.4);
  // Centrifugal Watt Flyball Governor atop steam chest
  const govSpindle = new T.Mesh(new T.CylinderGeometry(0.04, 0.05, 0.95, 8), brassValveMat);
  govSpindle.position.set(-16.3, plinthH + 2.65, -0.5);
  g.add(govSpindle);
  for (const gz of [-0.74, -0.26]) {
    const ball = new T.Mesh(new T.SphereGeometry(0.11, 10, 8), brassValveMat);
    ball.position.set(-16.3, plinthH + 2.90, gz);
    g.add(ball);
  }
  // True Spoked Flywheel (rim + hub + 6 radial spokes at -13.8, +1.0)
  const flywheel = new T.Group();
  flywheel.position.set(-13.8, plinthH + 1.38, 1.0);
  const fwRim = new T.Mesh(new T.TorusGeometry(1.08, 0.14, 10, 24), fMats.boilerSteelMat);
  const fwHub = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 0.34, 12), brassValveMat);
  fwHub.rotation.x = Math.PI * 0.5;
  flywheel.add(fwRim, fwHub);
  for (let sp = 0; sp < 6; sp++) {
    const spoke = new T.Mesh(new T.CylinderGeometry(0.045, 0.06, 2.05, 8), fMats.ironBarMat);
    spoke.rotation.z = (sp / 6) * Math.PI;
    flywheel.add(spoke);
  }
  g.add(flywheel);
  addGroundedShadow(-15.5, plinthH, -0.4, 5.4, 3.4, 0.70);
  registerCol(-15.5, plinthH + 1.1, -0.4, 5.0, 2.2, 3.1, 'pabrik-steam-engine', 1);

  // --- 3D. TURBIN & GENERATOR DYNAMO (-14.2, 5.2) ---
  batch.addBox('trim', -14.2, plinthH + 0.24, 5.2, 4.3, 0.48, 2.35, 0.35, 0.35);
  const genHazard = new T.Mesh(new T.BoxGeometry(4.34, 0.12, 2.38), hazardMat);
  genHazard.position.set(-14.2, plinthH + 0.45, 5.2);
  g.add(genHazard);
  // Cylindrical Dynamo Stator + Cooling Fins + Exposed Copper Commutator Core
  const statorBody = new T.Mesh(new T.CylinderGeometry(0.76, 0.76, 2.0, 16), fMats.boilerSteelMat);
  statorBody.rotation.z = Math.PI * 0.5;
  statorBody.position.set(-14.4, plinthH + 1.18, 5.2);
  g.add(statorBody);
  for (const fxOff of [-15.1, -14.7, -14.3, -13.9]) {
    const fin = new T.Mesh(new T.TorusGeometry(0.78, 0.04, 6, 16), fMats.ironBarMat);
    fin.rotation.y = Math.PI * 0.5;
    fin.position.set(fxOff, plinthH + 1.18, 5.2);
    g.add(fin);
  }
  const copperCore = new T.Mesh(new T.CylinderGeometry(0.54, 0.54, 0.65, 14), copperMat);
  copperCore.rotation.z = Math.PI * 0.5;
  copperCore.position.set(-13.1, plinthH + 1.18, 5.2);
  g.add(copperCore);
  // Two Cast-Iron Bearing Pedestals + Drive Belt Pulley Wheel
  batch.addBox('steel', -15.7, plinthH + 0.85, 5.2, 0.56, 0.78, 1.1, 0.4, 0.4);
  batch.addBox('steel', -12.45, plinthH + 0.85, 5.2, 0.56, 0.78, 1.1, 0.4, 0.4);
  const pulleyWheel = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.24, 14), fMats.ironBarMat);
  pulleyWheel.rotation.x = Math.PI * 0.5;
  pulleyWheel.position.set(-13.8, plinthH + 1.18, 6.22);
  g.add(pulleyWheel);
  // Side Electrical Switchboard Box + Conduit Pipe up West Wall
  batch.addBox('steel', -14.5, plinthH + 1.25, 4.02, 1.15, 0.92, 0.24, 0.5, 0.5);
  const dynPanel = new T.Mesh(new T.PlaneGeometry(1.02, 0.74), new THREE.MeshStandardMaterial({ map: controlPanelTex, roughness: 0.75 }));
  dynPanel.rotation.y = Math.PI;
  dynPanel.position.set(-14.5, plinthH + 1.25, 3.89);
  g.add(dynPanel);
  addGroundedShadow(-14.2, plinthH, 5.2, 4.8, 2.8, 0.68);
  registerCol(-14.2, plinthH + 0.9, 5.2, 4.4, 2.0, 2.4, 'pabrik-turbine', 1);

  // --- 4. SAYAP TENGAH: RUANG PRODUKSI & PENGGERGAJIAN (X: -7..+7, Z: -12..+12) ---
  buildGableHallShell(0.0, 14.0, 24.0, plinthH + eaveRel, wingPeakAdd, fMats.extStuccoMat, 'roof', false, 'PABRIEK 1904', true, 0, 0);
  // 3 Grand Open Arched Entrance Gates
  for (const bx of [-4.67, 0.0, 4.67]) {
    buildArchBay(bx, 12.0, 4.66, eaveRel, 4.45, true);
  }
  addBatchedWall('int', 0, plinthH, -12.0, 13.44, eaveRel, 0.56, 0, 'pabrik-north-center');

  // Partition piers dividing Sayap Barat <-> Sayap Tengah (openings at Z = +1.5..+6.5 and Z = -6.5..-1.5)
  for (const [pz, pd] of [[9.1, 5.2], [-1.0, 4.2], [-9.1, 5.2]]) {
    addBatchedWall('int', -7.0, plinthH, pz, 0.50, eaveRel, pd, 0, 'pabrik-div-wc');
  }

  // Mesin Gergaji Utama (Open Frame Industrial Circular Saw + Rollers + Cut Log + Sawdust) at (-3.5, -2.0)
  // Open steel conveyor bed + legs (no solid box block!)
  batch.addBox('steel', -3.5, plinthH + 0.78, -2.0, 2.35, 0.22, 7.6, 0.4, 0.4);
  for (const lzLeg of [-5.5, -3.2, -0.9, 1.4]) {
    for (const lxLeg of [-4.52, -2.48]) {
      batch.addBox('iron', lxLeg, plinthH + 0.39, lzLeg, 0.16, 0.78, 0.16, 0.5, 0.5);
    }
    batch.addBox('iron', -3.5, plinthH + 0.24, lzLeg, 2.0, 0.10, 0.10, 0.5, 0.5);
  }
  const sawBump = new T.Mesh(new T.BoxGeometry(2.38, 0.16, 0.20), hazardMat);
  sawBump.position.set(-3.5, plinthH + 0.79, 1.82);
  g.add(sawBump);
  for (let rz = -5.4; rz <= 1.4; rz += 0.95) {
    const roller = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 2.1, 10), fMats.ironBarMat);
    roller.rotation.z = Math.PI * 0.5;
    roller.position.set(-3.5, plinthH + 0.96, rz);
    g.add(roller);
  }
  // Cut timber log resting on conveyor rollers aligned with saw blade
  const logSideMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.95 });
  const logCapMat = new THREE.MeshStandardMaterial({ map: woodRingTex, roughness: 0.92 });
  const carriageLog = new T.Mesh(new T.CylinderGeometry(0.28, 0.30, 3.2, 10), [logSideMat, logCapMat, logCapMat]);
  carriageLog.rotation.x = Math.PI * 0.5;
  carriageLog.position.set(-3.18, plinthH + 1.32, -1.6);
  g.add(carriageLog);
  // Saw overhead gantry arm + guard hood + drive pulley
  batch.addBox('rust', -4.4, plinthH + 1.9, -2.8, 0.58, 2.6, 0.95, 0.5, 0.5);
  batch.addBox('rust', -3.6, plinthH + 2.95, -2.8, 1.9, 0.42, 0.80, 0.5, 0.5);
  const sawGuardHood = new T.Mesh(new T.CylinderGeometry(0.96, 0.96, 0.16, 16, 1, false, 0, Math.PI), fMats.drumRustMat);
  sawGuardHood.rotation.z = Math.PI * 0.5;
  sawGuardHood.position.set(-3.2, plinthH + 1.72, -2.8);
  g.add(sawGuardHood);
  const sawBladeMesh = new T.Mesh(new T.CylinderGeometry(0.88, 0.88, 0.05, 24), sawDiscMat);
  sawBladeMesh.rotation.z = Math.PI * 0.5;
  sawBladeMesh.position.set(-3.2, plinthH + 1.72, -2.8);
  g.add(sawBladeMesh);
  const sawHub = new T.Mesh(new T.CylinderGeometry(0.20, 0.20, 0.12, 12), brassValveMat);
  sawHub.rotation.z = Math.PI * 0.5;
  sawHub.position.set(-3.2, plinthH + 1.72, -2.8);
  g.add(sawHub);
  // Sawdust mound + stacked sawn planks beside saw
  const sawdustMound = new T.Mesh(
    new T.ConeGeometry(0.95, 0.28, 10),
    new THREE.MeshStandardMaterial({ color: new THREE.Color(0x6e5435).convertSRGBToLinear(), roughness: 0.98 })
  );
  sawdustMound.position.set(-3.2, plinthH + 0.14, -2.8);
  g.add(sawdustMound);
  for (let pk = 0; pk < 3; pk++) {
    batch.addBox('wood', -0.9, plinthH + 0.12 + pk * 0.15, -3.4, 1.15, 0.12, 3.4, 0.4, 0.4);
  }
  addGroundedShadow(-3.5, plinthH, -2.0, 3.1, 8.2, 0.65);
  registerCol(-3.5, plinthH + 1.2, -2.0, 2.6, 2.4, 7.8, 'pabrik-saw-machine', 1);

  // --- 5. SAYAP TIMUR: GUDANG & KANOPI MUAT 5.0M (X: +7..+21, Z: -12..+12 + Canopy +12..+17) ---
  buildGableHallShell(14.0, 14.0, 24.0, plinthH + eaveRel, 3.6, fMats.tinGalvDarkMat, 'galv', false, '', false, 0, 0.55);
  // Clerestory monitor ridge vent (+12.0m peak)
  batch.addBox('galv', 14.0, plinthH + eaveRel + 3.9, 0, 3.6, 1.4, 15.6, 0.25, 0.25);

  // Partition piers dividing Sayap Tengah <-> Sayap Timur (leaving wide passages!)
  for (const [pz, pd] of [[9.3, 4.8], [-1.0, 4.2], [-9.3, 4.8]]) {
    addBatchedWall('steel', 7.0, plinthH, pz, 0.42, eaveRel, pd, 0, 'pabrik-div-ce');
  }
  addBatchedWall('tin', 14.0, plinthH, -12.0, 13.54, eaveRel, 0.45, 0, 'pabrik-north-east');
  addBatchedWall('tin', 21.0, plinthH, 0, 0.45, eaveRel, 23.5, 0, 'pabrik-east-wall');

  // 5.0m Open Sloping Front Loading Dock Canopy (Z: +12..+17, X: +7..+21)
  batch.addBox('galv', 14.0, plinthH + 4.35, 14.5, 14.4, 0.16, 5.4, 0.25, 0.25, 0.14, 0, 0);
  for (const cxCol of [7.2, 14.0, 20.8]) {
    addBatchedWall('steel', cxCol, plinthH, 16.8, 0.34, 4.15, 0.34, 0, 'pabrik-canopy-col');
  }
  // Exposed Loading Dock Winch Machinery under Canopy (A-frame + cable drum + spoked bull-gear)
  batch.addBox('trim', 12.6, plinthH + 0.18, 13.8, 3.6, 0.36, 2.3, 0.4, 0.4);
  for (const wxCol of [11.2, 13.2]) {
    batch.addBox('steel', wxCol, plinthH + 0.98, 13.8, 0.32, 1.35, 1.65, 0.4, 0.4);
  }
  const cableDrum = new T.Mesh(new T.CylinderGeometry(0.46, 0.46, 1.75, 14), fMats.drumRustMat);
  cableDrum.rotation.z = Math.PI * 0.5;
  cableDrum.position.set(12.2, plinthH + 1.15, 13.8);
  g.add(cableDrum);
  const winchWheel = new T.Group();
  winchWheel.position.set(13.85, plinthH + 1.15, 13.8);
  const wwRim = new T.Mesh(new T.TorusGeometry(0.92, 0.12, 8, 18), fMats.boilerSteelMat);
  wwRim.rotation.y = Math.PI * 0.5;
  winchWheel.add(wwRim);
  for (let ws = 0; ws < 4; ws++) {
    const wsp = new T.Mesh(new T.CylinderGeometry(0.04, 0.05, 1.76, 6), fMats.ironBarMat);
    wsp.rotation.x = (ws / 4) * Math.PI;
    winchWheel.add(wsp);
  }
  g.add(winchWheel);
  addGroundedShadow(12.6, plinthH, 13.8, 4.0, 2.7, 0.65);
  registerCol(12.8, plinthH + 1.0, 13.8, 3.8, 2.0, 2.4, 'pabrik-canopy-winch', 0);

  // --- 6. STAIRCASES L1 -> L2 (+4.50m) & L2 MEZZANINE / WALKWAYS / KANTOR MANDOR ---
  const l2FloorTop = plinthH + floor2Rel;

  const buildSolidIndustrialStair = (cx: number, zBot: number, zTop: number, tagPrefix: string) => {
    const spanZ = zBot - zTop; // +7.0m (rising South -> North)
    const steps = 15;
    const stepH = floor2Rel / steps;
    const stepD = spanZ / steps;
    const slopeAng = Math.atan2(floor2Rel, spanZ);
    const slopeLen = Math.hypot(spanZ, floor2Rel);
    const midZ = (zBot + zTop) * 0.5;

    // Solid steel treads + closed risers (zero floating gap between steps!)
    for (let si = 0; si < steps; si++) {
      const sz = zBot - (si + 0.5) * stepD;
      const topY = plinthH + (si + 1) * stepH;
      const riserH = Math.min(topY - plinthH, stepH + 0.14);
      batch.addBox('steel', cx, topY - riserH * 0.5, sz, 1.66, riserH, stepD + 0.02, 0.4, 0.4);
    }

    // Solid enclosed under-stair steel bulkhead walls so player CANNOT clip under/through steps from behind or side,
    // while keeping collider maxY well below the tread ramp + player radius so climbing NEVER gets caught!
    const blkA_z = zTop + 0.95; // Uppermost ~1.9m under stairs (Z: zTop .. zTop+1.90)
    batch.addBox('int', cx, plinthH + 1.40, zTop + 1.05, 1.68, 2.80, 2.10, 0.25, 0.25);
    addWorldWallCollider(g, cx, blkA_z, rotY, 0.84, 0.95, `${tagPrefix}-under-hi`, floor1Y - 0.5, floor1Y + 2.40, true);

    const blkB_z = zTop + 2.90; // Mid ~2.0m under stairs (Z: zTop+1.90 .. zTop+3.90)
    batch.addBox('int', cx, plinthH + 0.72, zTop + 3.05, 1.68, 1.44, 2.00, 0.25, 0.25);
    addWorldWallCollider(g, cx, blkB_z, rotY, 0.84, 1.00, `${tagPrefix}-under-mid`, floor1Y - 0.5, floor1Y + 1.25, true);

    // Sloped steel side stringer beams & handrails on BOTH Left and Right sides (flush from L1 to L2!)
    for (const side of [-1, 1]) {
      const sx = cx + side * 0.96;
      // Sloped structural stringer carriage
      batch.addBox('iron', sx, plinthH + floor2Rel * 0.5 - 0.12, midZ, 0.12, 0.26, slopeLen, 0.4, 0.4, slopeAng, 0, 0);
      // Sloped top handrail & mid-rail aligned cleanly to L2 height (+1.00m)
      batch.addBox('iron', sx, plinthH + floor2Rel * 0.5 + 0.98, midZ, 0.06, 0.06, slopeLen, 0.4, 0.4, slopeAng, 0, 0);
      batch.addBox('iron', sx, plinthH + floor2Rel * 0.5 + 0.52, midZ, 0.045, 0.045, slopeLen, 0.4, 0.4, slopeAng, 0, 0);
      // Vertical balustrade posts connecting stringer to handrail
      for (let pi = 0; pi <= 5; pi++) {
        const pt = pi / 5;
        const pz = zBot - pt * spanZ;
        const pBaseY = plinthH + pt * floor2Rel;
        batch.addBox('iron', sx, pBaseY + 0.50, pz, 0.06, 1.02, 0.06, 0.5, 0.5);
      }
      // Full-height side guard collider from L1 up through L2 rail so player never clips sideways off/into stairs
      addWorldWallCollider(g, sx, midZ, rotY, 0.06, spanZ * 0.5 + 0.04, `${tagPrefix}-side-${side < 0 ? 'l' : 'r'}`, floor1Y - 0.5, floor2Y + 1.15, true);
    }
  };

  // Staircase 1 (Sayap Tengah: X = +4.2..+6.0, Z = +2.5 -> -4.5) & Staircase 2 (Sayap Timur: X = +18.2..+20.0, Z = +10.2 -> +3.2)
  buildSolidIndustrialStair(5.1, 2.5, -4.5, 'pabrik-stair1');
  buildSolidIndustrialStair(19.1, 10.2, 3.2, 'pabrik-stair2');

  const addL2Deck = (lx: number, lz: number, w: number, d: number) => {
    batch.addBox('steel', lx, l2FloorTop - 0.10, lz, w, 0.20, d, 0.30, 0.30);
  };
  // Open Industrial Pipe Railings (kick-plate + mid rail + top rail + vertical posts, zero solid slab Z-fighting!)
  const addL2Rail = (lx: number, lz: number, w: number, d: number, tag = 'pabrik-l2-rail') => {
    const alongX = w >= d;
    const span = alongX ? w : d;
    // Bottom kick-plate, mid rail, top rail
    batch.addBox('iron', lx, l2FloorTop + 0.05, lz, alongX ? w : 0.08, 0.10, alongX ? 0.08 : d, 0.4, 0.4);
    batch.addBox('iron', lx, l2FloorTop + 0.52, lz, alongX ? w : 0.05, 0.05, alongX ? 0.05 : d, 0.4, 0.4);
    batch.addBox('iron', lx, l2FloorTop + 1.00, lz, alongX ? w : 0.07, 0.07, alongX ? 0.07 : d, 0.4, 0.4);
    const posts = Math.max(2, Math.round(span / 1.75) + 1);
    for (let pi = 0; pi < posts; pi++) {
      const off = -span * 0.5 + (pi / Math.max(1, posts - 1)) * span;
      batch.addBox('iron', lx + (alongX ? off : 0), l2FloorTop + 0.50, lz + (alongX ? 0 : off), 0.06, 1.00, 0.06, 0.5, 0.5);
    }
    registerCol(lx, l2FloorTop + 0.55, lz, Math.max(w, 0.22), 1.15, Math.max(d, 0.22), tag, 2);
  };

  // A. Sayap Barat L2 Perimeter Iron Walkways (NON-OVERLAPPING slabs!)
  addL2Deck(-19.8, 0, 1.84, 23.4);      // West walkway (X: -20.72..-18.88, Z: -11.7..+11.7)
  addL2Deck(-8.0, 0, 1.50, 23.4);       // Inner bridge walkway (X: -8.75..-7.25, Z: -11.7..+11.7)
  addL2Deck(-13.81, 10.65, 10.10, 2.10);// South walkway (X: -18.86..-8.76, Z: +9.60..+11.70)
  addL2Deck(-13.81, -10.65, 10.10, 2.10);// North walkway (X: -18.86..-8.76, Z: -11.70..-9.60)
  addL2Rail(-18.85, 0, 0.08, 19.16);
  addL2Rail(-13.81, 9.62, 10.02, 0.08);
  addL2Rail(-13.81, -9.62, 10.02, 0.08);
  addL2Rail(-8.78, 0, 0.08, 19.16);

  // B. Sayap Tengah L2: Kantor Mandor & Ruang Kontrol/Arsip + Walkways (NON-OVERLAPPING!)
  addL2Deck(0.0, -8.10, 13.44, 7.20);   // North Kantor Mandor + Stair 1 Landing (Z: -11.70..-4.50)
  addL2Deck(0.0, 10.65, 13.44, 2.10);   // South Mezzanine walkway (Z: +9.60..+11.70)
  addL2Deck(-5.75, 2.55, 1.94, 14.08);  // West bridge walkway (Z: -4.49..+9.59)
  addL2Deck(6.38, 2.55, 0.68, 14.08);   // East narrow bridge beside Staircase 1 (X: +6.04..+6.72, Z: -4.49..+9.59)
  // Iron railings framing the Central Production Void (clean opening X = +4.2..+6.0 on Z = -4.5 for Staircase 1!)
  addL2Rail(-0.32, -4.54, 8.88, 0.08);
  addL2Rail(-4.82, 2.55, 0.08, 14.04);
  addL2Rail(0.62, 9.62, 10.80, 0.08);
  addL2Rail(6.02, 6.08, 0.08, 7.00);

  // Kantor Mandor & Ruang Kontrol Partition Walls + Open Doorway at X = 0.0, Z = -6.6
  addBatchedWall('int', -3.9, l2FloorTop, -6.6, 5.6, 3.0, 0.24, 2, 'pabrik-l2-mandor-front-w');
  addBatchedWall('int', 3.9, l2FloorTop, -6.6, 5.6, 3.0, 0.24, 2, 'pabrik-l2-mandor-front-e');
  batch.addBox('int', 0, l2FloorTop + 2.65, -6.6, 2.4, 0.70, 0.24, 0.3, 0.3);
  addBatchedWall('int', 0.4, l2FloorTop, -9.8, 0.22, 3.0, 3.8, 2, 'pabrik-l2-mandor-div');
  // Mandor Desk (Open-legged table + drawers + shift papers + brass desk lamp + chalkboard)
  batch.addBox('wood', -3.6, l2FloorTop + 0.78, -9.6, 2.0, 0.10, 0.95, 0.5, 0.5);
  for (const dxLeg of [-4.45, -2.75]) {
    for (const dzLeg of [-9.98, -9.22]) {
      batch.addBox('wood', dxLeg, l2FloorTop + 0.38, dzLeg, 0.10, 0.74, 0.10, 0.5, 0.5);
    }
  }
  batch.addBox('wood', -2.95, l2FloorTop + 0.48, -9.6, 0.56, 0.54, 0.84, 0.5, 0.5);
  registerCol(-3.6, l2FloorTop + 0.41, -9.6, 2.0, 0.82, 0.95, 'pabrik-l2-mandor-desk', 2);
  const deskPaper = new T.Mesh(new T.BoxGeometry(0.42, 0.015, 0.30), new THREE.MeshStandardMaterial({ color: new THREE.Color(0xc2b89f).convertSRGBToLinear(), roughness: 0.94 }));
  deskPaper.position.set(-3.75, l2FloorTop + 0.84, -9.55); deskPaper.rotation.y = 0.24;
  g.add(deskPaper);
  const lampBase = new T.Mesh(new T.CylinderGeometry(0.10, 0.13, 0.34, 8), brassValveMat);
  lampBase.position.set(-4.2, l2FloorTop + 0.99, -9.85);
  g.add(lampBase);
  const wallBoard = new T.Mesh(new T.BoxGeometry(2.2, 1.05, 0.06), new THREE.MeshStandardMaterial({ map: chalkboardTex, roughness: 0.92 }));
  wallBoard.position.set(-3.4, l2FloorTop + 1.85, -11.65);
  g.add(wallBoard);

  // Archive Locker (`ARSIP 1928`) & Electrical Control Console Desk
  batch.addBox('steel', 3.8, l2FloorTop + 1.0, -10.9, 1.5, 2.0, 0.72, 0.45, 0.45);
  const arsipFace = new T.Mesh(new T.PlaneGeometry(1.42, 1.92), new THREE.MeshStandardMaterial({ map: arsipFrontTex, roughness: 0.82 }));
  arsipFace.position.set(3.8, l2FloorTop + 1.0, -10.53);
  g.add(arsipFace);
  registerCol(3.8, l2FloorTop + 1.0, -10.9, 1.5, 2.0, 0.72, 'pabrik-l2-archive-locker', 2);

  batch.addBox('steel', 4.6, l2FloorTop + 0.48, -8.8, 1.8, 0.96, 0.80, 0.45, 0.45);
  const consoleSlant = new T.Mesh(new T.BoxGeometry(1.74, 0.12, 0.72), new THREE.MeshStandardMaterial({ map: controlPanelTex, roughness: 0.75 }));
  consoleSlant.position.set(4.6, l2FloorTop + 1.02, -8.8);
  consoleSlant.rotation.x = 0.25;
  g.add(consoleSlant);
  registerCol(4.6, l2FloorTop + 0.52, -8.8, 1.8, 1.05, 0.80, 'pabrik-l2-control-desk', 2);

  // C. Sayap Timur L2: Mezzanine Gudang Kaleng & Suku Cadang (X: +7.25..+20.75) with Staircase 2 Cutout
  addL2Deck(14.0, -4.25, 13.50, 14.90); // North half solid deck (Z: -11.70..+3.20, flush with Stair 2 top!)
  addL2Deck(12.45, 7.45, 10.40, 8.48);  // West-side SW mezzanine deck (X: +7.25..+17.65, Z: +3.21..+11.69 — zero overlap!)
  addL2Rail(17.68, 7.45, 0.08, 8.46);   // Stairwell safety rail along X = +17.68 (meets Staircase 2 at +3.2!)
  // 4 Open Multi-Tier Steel Shelving Racks in Mezzanine Gudang (with posts & 3 shelves!)
  for (const rz of [-9.2, -5.8, -2.4, 1.0]) {
    for (const rxPost of [9.45, 12.6, 15.75]) {
      for (const dzPost of [-0.38, 0.38]) {
        batch.addBox('iron', rxPost, l2FloorTop + 1.05, rz + dzPost, 0.08, 2.1, 0.08, 0.5, 0.5);
      }
    }
    for (const sy of [0.22, 1.08, 1.94]) {
      batch.addBox('steel', 12.6, l2FloorTop + sy, rz, 6.4, 0.08, 0.85, 0.4, 0.4);
    }
    // Small spare crate/gear prop sitting on middle rack shelves
    batch.addBox('wood', 14.4, l2FloorTop + 1.34, rz, 0.65, 0.44, 0.52, 0.5, 0.5);
    registerCol(12.6, l2FloorTop + 1.05, rz, 6.4, 2.1, 0.85, 'pabrik-l2-rack', 2);
  }

  // --- 7. INSTANCED FACTORY PROPS (OIL DRUMS, TIN CANS, LOGS & WOOD CRATES) ---
  const noShadowSet = new Set(['floor', 'yard', 'roof', 'galv']);
  batch.flush(
    T,
    g,
    {
      ext: fMats.extStuccoMat,
      int: fMats.intStuccoMat,
      trim: fMats.factoryTrimMat,
      floor: fMats.factoryFloorMat,
      yard: fMats.yardFloorMat,
      steel: fMats.boilerSteelMat,
      rust: fMats.drumRustMat,
      wood: fMats.crateWoodMat,
      roof: fMats.tinRoofMat,
      galv: fMats.tinGalvDarkMat,
      tin: fMats.tinRoofMat,
      iron: fMats.ironBarMat
    },
    noShadowSet
  );

  // Instanced Tin Can Stacks (sayap tengah + rak mezzanine timur)
  const canSpots: Array<[number, number, number]> = [];
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 3; j++) {
      canSpots.push([2.2 + i * 0.42, plinthH + 0.18, 6.5 + j * 0.42]);
      canSpots.push([2.2 + i * 0.42, plinthH + 0.54, 6.5 + j * 0.42]);
      canSpots.push([10.5 + i * 0.45, l2FloorTop + 1.12, -9.2]);
      canSpots.push([10.5 + i * 0.45, l2FloorTop + 1.12, -5.8]);
    }
  }
  const canInst = new T.InstancedMesh(new T.CylinderGeometry(0.16, 0.16, 0.34, 8), fMats.tinGalvDarkMat, canSpots.length);
  const dummy = new T.Object3D();
  canSpots.forEach(([cx, cy, cz], idx) => {
    dummy.position.set(cx, cy, cz);
    dummy.rotation.set(0, idx * 0.5, 0);
    dummy.updateMatrix();
    canInst.setMatrixAt(idx, dummy.matrix);
  });
  canInst.instanceMatrix.needsUpdate = true;
  canInst.userData.noCastShadow = true;
  g.add(canInst);

  // Instanced Timber Log Stack near Saw Entrance (-4.5, +5.8) with dark bark + tree-ring end caps
  const logInst = new T.InstancedMesh(new T.CylinderGeometry(0.24, 0.26, 4.2, 10), [logSideMat, logCapMat, logCapMat], 9);
  for (let li = 0; li < 9; li++) {
    const row = li < 5 ? 0 : (li < 8 ? 1 : 2);
    const colIdx = row === 0 ? li - 2 : (row === 1 ? li - 6 : 0);
    dummy.position.set(-4.6 + colIdx * 0.52, plinthH + 0.26 + row * 0.42, 6.2);
    dummy.rotation.set(Math.PI * 0.5, 0, 0);
    dummy.updateMatrix();
    logInst.setMatrixAt(li, dummy.matrix);
  }
  logInst.instanceMatrix.needsUpdate = true;
  g.add(logInst);
  addGroundedShadow(-4.6, plinthH, 6.2, 3.0, 4.5, 0.65);
  registerCol(-4.6, plinthH + 0.6, 6.2, 2.5, 1.3, 4.3, 'pabrik-log-stack', 1);

  // Instanced Static Background Oil Drums (SW Boiler Corner & Sayap Timur Packing)
  const drumStaticSpots: Array<[number, number, number]> = [
    [-19.5, plinthH, 7.8], [-18.4, plinthH, 7.8], [-19.5, plinthH, 9.0], [-18.4, plinthH, 9.0],
    [-17.3, plinthH, 9.0], [9.2, plinthH, -6.5], [10.4, plinthH, -6.5], [9.2, plinthH, -7.7],
    [10.4, plinthH, -7.7], [17.8, plinthH, -9.8], [19.0, plinthH, -9.8]
  ];
  const drumInst = new T.InstancedMesh(new T.CylinderGeometry(0.42, 0.42, 0.96, 12), fMats.drumRustMat, drumStaticSpots.length);
  drumStaticSpots.forEach(([dx, dy, dz], idx) => {
    dummy.position.set(dx, dy + 0.48, dz);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.updateMatrix();
    drumInst.setMatrixAt(idx, dummy.matrix);
    registerCol(dx, dy + 0.5, dz, 0.95, 1.0, 0.95, 'pabrik-static-drum', 1);
  });
  drumInst.instanceMatrix.needsUpdate = true;
  g.add(drumInst);

  // --- 8. DIM INDUSTRIAL HANGING LIGHTS (NO SHADOWS FOR MOBILE FPS) ---
  g.updateMatrixWorld(true);
  for (const [lx, ly, lz, colHex, dist] of [
    [-14.5, plinthH + 4.9, -4.5, 0xf59e0b, 20],
    [0.0, plinthH + 5.2, -1.5, 0xfdba74, 24],
    [14.0, plinthH + 4.8, 1.0, 0xfde047, 20],
    [0.0, l2FloorTop + 2.7, -9.2, 0xf59e0b, 14],
    [13.5, l2FloorTop + 2.8, -3.5, 0xfdba74, 16]
  ] as Array<[number, number, number, number, number]>) {
    const lp = new T.Vector3(lx, ly, lz).applyMatrix4(g.matrixWorld);
    registerWarmLight(lp.x, lp.y, lp.z, colHex, 0.85, dist);
  }

  // Exact Multi-Floor Elevation Evaluator (L1 Slab, Stairs 1 & 2, L2 Mezzanine & Walkways)
  const evalFloorY = (pwx: number, pwz: number, curY: number): number | null => {
    const [lx, lz] = worldToLocalXZ(pwx, pwz);
    if (lx < -23.5 || lx > 23.5 || lz < -13.0 || lz > 25.0) return null;

    // Outside courtyard pad
    if (lz > 12.2) return wyGround - 0.10 + 0.14;

    const onL2Candidate = curY >= floor1Y + 1.55;

    // Staircase 1 (Sayap Tengah: X = +4.2..+6.0, Z = -4.5..+2.5 rising South->North)
    if (lx >= 4.1 && lx <= 6.1 && lz >= -4.6 && lz <= 2.65) {
      const t = Math.max(0, Math.min(1, (2.5 - lz) / 7.0));
      const stairY = floor1Y + t * floor2Rel;
      if (Math.abs(curY - stairY) <= 1.95) return stairY;
    }

    // Staircase 2 (Sayap Timur: X = +18.1..+20.1, Z = +3.2..+10.2 rising South->North)
    if (lx >= 18.0 && lx <= 20.2 && lz >= 3.0 && lz <= 10.35) {
      const t = Math.max(0, Math.min(1, (10.2 - lz) / 7.0));
      const stairY = floor1Y + t * floor2Rel;
      if (Math.abs(curY - stairY) <= 1.95) return stairY;
    }

    // Floor 2 Mezzanine & Iron Walkways check
    if (onL2Candidate) {
      const onWestWalkway =
        (lx >= -21.0 && lx <= -18.8 && lz >= -12.0 && lz <= 12.0) ||
        (lx >= -21.0 && lx <= -7.0 && (lz >= 9.5 && lz <= 12.0 || lz >= -12.0 && lz <= -9.5)) ||
        (lx >= -8.9 && lx <= -6.8 && lz >= -12.0 && lz <= 12.0);
      const onCenterWalkway =
        (lx >= -7.0 && lx <= 7.0 && lz >= -12.0 && lz <= -4.4) ||
        (lx >= -7.0 && lx <= 7.0 && lz >= 9.5 && lz <= 12.0) ||
        (lx >= -7.0 && lx <= -4.7 && lz >= -4.6 && lz <= 9.6) ||
        (lx >= 5.7 && lx <= 7.0 && lz >= -4.6 && lz <= 9.6);
      const onEastMezz =
        (lx >= 6.8 && lx <= 21.0 && lz >= -12.0 && lz <= 3.1) ||
        (lx >= 6.8 && lx <= 17.85 && lz >= 2.8 && lz <= 12.0);
      if (onWestWalkway || onCenterWalkway || onEastMezz) return floor2Y;
    }

    // Floor 1 Main Slab (X: -21..+21, Z: -12..+12)
    if (lx >= -21.2 && lx <= 21.2 && lz >= -12.2 && lz <= 12.2) {
      return floor1Y;
    }
    return null;
  };

  return {
    group: g,
    plinthH,
    floor1Y,
    floor2Y,
    colliders,
    sawBladeMesh,
    boilerValveWheel,
    emberSlitMat,
    evalFloorY,
    worldToLocalXZ,
    localToWorldXZ,
    spots: {
      boilerSwitch: expPt(g, -12.0, plinthH, -6.2),
      sawBlade: expPt(g, -3.2, plinthH + 1.2, -2.8),
      mandorDesk: expPt(g, -3.6, l2FloorTop, -8.5),
      mandorArchive: expPt(g, 3.8, l2FloorTop, -9.8),
      mezzanineEast: expPt(g, 13.5, l2FloorTop, -4.0),
      loadingDock: expPt(g, 14.0, plinthH, 14.5),
      courtyardFront: expPt(g, 0.0, 0.14, 17.5)
    }
  };
}
