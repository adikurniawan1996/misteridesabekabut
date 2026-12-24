import type * as THREE from 'three';
import type { SectorApi } from '../../types/sector';
import { createColonialTable } from '../props/colonial-table';
import {
  spawnRealisticBanyanTree,
  spawnRealisticGrassField,
  spawnRealisticShadeTree
} from '../environment/realistic-foliage';
import {
  ensureColonialPortalMaterials,
  pickColonialTone,
  type ColonialDoorKind,
  type ColonialTone,
  type ColonialWindowKind
} from './colonial-doors-windows';

export interface SekolahRoomSpot {
  x: number;
  y: number;
  z: number;
  label: string;
}

export interface SekolahKolonialInstance {
  group: THREE.Group;
  plinthH: number;
  floor2Y: number;
  mezzY: number;
  evalFloorY: (wx: number, wz: number, curY: number) => number | null;
  resolveProps: (nx: number, nz: number, curY: number, rad: number) => [number, number];
  updatePropsAndMood: (dt: number) => void;
  patrolPoints: Array<[number, number, number]>;
  spots: {
    keyDesk: SekolahRoomSpot;
    tuArchive: SekolahRoomSpot;
    courtyardCenter: SekolahRoomSpot;
    oldWell: SekolahRoomSpot;
    banyanTree: SekolahRoomSpot;
    backGate: SekolahRoomSpot;
  };
}

interface DynamicSchoolProp {
  lx: number;
  lz: number;
  baseY: number;
  halfR: number;
  rotY: number;
  vx: number;
  vz: number;
  vRot: number;
  tipAngle: number;
  tipTarget: number;
  tipSpeed: number;
  tipDir: number;
  rollAngle: number;
  canRoll: boolean;
  floorLevel: 0 | 1 | 2;
  clattered: boolean;
  mesh: THREE.Object3D;
}

interface SchoolPbrPool {
  extWallMat: THREE.MeshStandardMaterial;
  intWallMat: THREE.MeshStandardMaterial;
  brickWallMat: THREE.MeshStandardMaterial;
  plinthMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  floorTileMat: THREE.MeshStandardMaterial;
  roofMat: THREE.MeshStandardMaterial;
  krepyakMat: THREE.MeshStandardMaterial;
  doorLeafMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshStandardMaterial;
  ironMat: THREE.MeshStandardMaterial;
  courtyardMat: THREE.MeshStandardMaterial;
  sportsCourtMat: THREE.MeshStandardMaterial;
  lawnMat: THREE.MeshStandardMaterial;
  woodDarkMat: THREE.MeshStandardMaterial;
  woodLightMat: THREE.MeshStandardMaterial;
  stairMat: THREE.MeshStandardMaterial;
  bookshelfMat: THREE.MeshStandardMaterial;
  cabinetMat: THREE.MeshStandardMaterial;
  clockFaceMat: THREE.MeshBasicMaterial;
  ceilingMat: THREE.MeshStandardMaterial;
  wellWaterMat: THREE.MeshStandardMaterial;
}

let cachedSchoolPbr: SchoolPbrPool | null = null;

function ensureSchoolPbrPool(T: typeof THREE): SchoolPbrPool {
  if (cachedSchoolPbr) return cachedSchoolPbr;

  const pr = (seed: number) => {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  };

  // Soft blurred elliptical grunge stain helper (eliminates hard circular polka-dots on tiles & ground)
  const paintSoftSmudge = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    ang: number,
    innerCol: string,
    midCol: string
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.scale(1, ry / Math.max(1, rx));
    const gr = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    gr.addColorStop(0, innerCol);
    gr.addColorStop(0.45, midCol);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Heavily weathered & derelict colonial plaster (#837c69 ext / #575347 int) with peeling brick patches,
  // hairline crack networks, rain seepage streaks, dark mold blooms, and mossy lower plinth stain
  const makePlaster = (isInterior: boolean) => {
    const sz = 512;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const b = document.createElement('canvas'); b.width = sz; b.height = sz;
    const ctx = c.getContext('2d')!;
    const bCtx = b.getContext('2d')!;

    if (isInterior) {
      ctx.fillStyle = '#575347';
      ctx.fillRect(0, 0, sz, sz * 0.62);
      ctx.fillStyle = '#293029';
      ctx.fillRect(0, sz * 0.62, sz, sz * 0.38);
      ctx.fillStyle = '#1b1e19';
      ctx.fillRect(0, sz * 0.605, sz, 9);
    } else {
      ctx.fillStyle = '#837c69';
      ctx.fillRect(0, 0, sz, sz);
    }
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, sz, sz);

    for (let i = 0; i < 95; i++) {
      const mx = pr(i * 19 + (isInterior ? 7 : 0)) * sz;
      const my = pr(i * 31) * sz;
      const rad = 18 + pr(i * 47) * 58;
      const gr = ctx.createRadialGradient(mx, my, 2, mx, my, rad);
      gr.addColorStop(0, i % 3 === 0 ? 'rgba(34,36,28,0.44)' : 'rgba(58,51,38,0.34)');
      gr.addColorStop(1, 'rgba(34,36,28,0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(mx, my, rad, 0, Math.PI * 2); ctx.fill();
    }

    for (let p = 0; p < 11; p++) {
      const px = pr(p * 89 + 5) * (sz - 70) + 15;
      const py = pr(p * 103 + 9) * (sz - 80) + 20;
      const pw = 24 + pr(p * 43) * 48;
      const ph = 18 + pr(p * 61) * 34;
      ctx.fillStyle = 'rgba(40,28,22,0.72)';
      ctx.fillRect(px, py, pw, ph);
      bCtx.fillStyle = '#383838';
      bCtx.fillRect(px, py, pw, ph);
      for (let by = 0; by < ph; by += 8) {
        for (let bx = (by % 16 === 0 ? 0 : 7); bx < pw; bx += 16) {
          ctx.fillStyle = pr(bx + by + p) > 0.4 ? '#4d2b20' : '#3a2219';
          ctx.fillRect(px + bx + 1, py + by + 1, Math.min(13, pw - bx - 1), 6);
        }
      }
    }

    for (let i = 0; i < 64; i++) {
      const sx = pr(i * 41 + 3) * sz;
      const sy = pr(i * 53) * sz * 0.55;
      const sh = 75 + pr(i * 67) * 210;
      const sw = 3 + pr(i * 79) * 14;
      const gr = ctx.createLinearGradient(0, sy, 0, sy + sh);
      gr.addColorStop(0, 'rgba(32,30,24,0.62)');
      gr.addColorStop(1, 'rgba(32,30,24,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(sx, sy, sw, sh);
    }

    ctx.strokeStyle = 'rgba(24,22,18,0.58)';
    bCtx.strokeStyle = '#2a2a2a';
    for (let cIdx = 0; cIdx < 24; cIdx++) {
      let cx = pr(cIdx * 71) * sz;
      let cy = pr(cIdx * 97) * sz;
      ctx.lineWidth = 1.1 + pr(cIdx * 17) * 1.4;
      bCtx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      bCtx.beginPath(); bCtx.moveTo(cx, cy);
      for (let seg = 0; seg < 6; seg++) {
        cx += (pr(cIdx * 13 + seg * 29) - 0.5) * 44;
        cy += (pr(cIdx * 37 + seg * 11) - 0.25) * 42;
        ctx.lineTo(cx, cy);
        bCtx.lineTo(cx, cy);
      }
      ctx.stroke();
      bCtx.stroke();
    }

    for (let i = 0; i < 1400; i++) {
      const gx = pr(i * 13) * sz, gy = pr(i * 29) * sz;
      const rad = 1.5 + pr(i * 37) * 7;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(38,35,28,0.28)' : 'rgba(54,56,44,0.20)';
      ctx.fillRect(gx, gy, rad, rad * 1.1);
      bCtx.fillStyle = i % 2 === 0 ? 'rgba(46,46,46,0.26)' : 'rgba(186,186,186,0.16)';
      bCtx.fillRect(gx, gy, rad * 0.8, rad * 0.8);
    }

    const damp = ctx.createLinearGradient(0, sz * 0.56, 0, sz);
    damp.addColorStop(0, 'rgba(36,38,30,0)');
    damp.addColorStop(0.55, 'rgba(34,37,28,0.48)');
    damp.addColorStop(1, 'rgba(22,24,18,0.86)');
    ctx.fillStyle = damp;
    ctx.fillRect(0, sz * 0.56, sz, sz * 0.44);

    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    const bumpMap = new T.CanvasTexture(b);
    bumpMap.wrapS = bumpMap.wrapT = T.RepeatWrapping;
    return new T.MeshStandardMaterial({ map, bumpMap, bumpScale: 0.042, roughness: 0.96, metalness: 0.0, envMapIntensity: 0.018 });
  };

  // Mossy Aged Colonial Brick Wall (for Pagar Tembok Keliling & Sumur Tua)
  const makeBrickMat = () => {
    const sz = 512;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#36322b';
    ctx.fillRect(0, 0, sz, sz);
    const bh = 24, bw = 56;
    for (let y = 0; y < sz; y += bh) {
      const off = (Math.floor(y / bh) % 2) * (bw * 0.5);
      for (let x = -bw; x < sz; x += bw) {
        const v = pr(x * 13 + y * 29);
        ctx.fillStyle = v > 0.65 ? '#5c3426' : (v > 0.25 ? '#4a2b20' : '#3a241c');
        ctx.fillRect(x + off + 2, y + 2, bw - 4, bh - 4);
      }
    }
    for (let i = 0; i < 85; i++) {
      const mx = pr(i * 31) * sz, my = pr(i * 47) * sz;
      const rad = 14 + pr(i * 61) * 34;
      const gr = ctx.createRadialGradient(mx, my, 2, mx, my, rad);
      gr.addColorStop(0, 'rgba(32,42,24,0.62)');
      gr.addColorStop(1, 'rgba(32,42,24,0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(mx, my, rad, 0, Math.PI * 2); ctx.fill();
    }
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    return new T.MeshStandardMaterial({ map, roughness: 0.96, envMapIntensity: 0.015 });
  };

  // Floor Tile (#6e6a61 dusty colonial floor with roughnessMap 0.28..0.58)
  const makeFloorTile = () => {
    const sz = 512;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const r = document.createElement('canvas'); r.width = sz; r.height = sz;
    const ctx = c.getContext('2d')!;
    const rCtx = r.getContext('2d')!;
    ctx.fillStyle = '#625e56';
    ctx.fillRect(0, 0, sz, sz);
    rCtx.fillStyle = '#6b6b6b';
    rCtx.fillRect(0, 0, sz, sz);

    const cell = 128;
    for (let gy = 0; gy < 4; gy++) {
      for (let gx = 0; gx < 4; gx++) {
        const x = gx * cell, y = gy * cell;
        const alt = (gx + gy) % 2 === 0;
        ctx.fillStyle = alt ? '#6c685f' : '#555249';
        ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
        ctx.strokeStyle = 'rgba(28,26,22,0.58)';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 12, y + 12, cell - 24, cell - 24);
        rCtx.fillStyle = alt ? '#505050' : '#646464';
        rCtx.fillRect(x + 4, y + 4, cell - 8, cell - 8);
        rCtx.strokeStyle = '#9c9c9c';
        rCtx.lineWidth = 4;
        rCtx.strokeRect(x, y, cell, cell);
      }
    }
    // Organic blurred dust clouds, damp traffic wear & subtle mineral speckles (no polka-dot circles!)
    for (let i = 0; i < 65; i++) {
      const dx = pr(i * 19) * sz, dy = pr(i * 37) * sz;
      const rx = 22 + pr(i * 53) * 58;
      const ry = 14 + pr(i * 71) * 42;
      const ang = pr(i * 89) * Math.PI;
      paintSoftSmudge(ctx, dx, dy, rx, ry, ang, 'rgba(28,25,20,0.16)', 'rgba(34,31,25,0.06)');
      paintSoftSmudge(rCtx, dx, dy, rx, ry, ang, 'rgba(155,155,155,0.20)', 'rgba(145,145,145,0.07)');
    }
    for (let i = 0; i < 1600; i++) {
      const sx = pr(i * 13 + 5) * sz, sy = pr(i * 29 + 7) * sz;
      const w = 1 + pr(i * 41) * 2.5;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(28,26,22,0.18)' : 'rgba(90,85,74,0.12)';
      ctx.fillRect(sx, sy, w, w);
    }
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    const roughnessMap = new T.CanvasTexture(r);
    roughnessMap.wrapS = roughnessMap.wrapT = T.RepeatWrapping;
    return new T.MeshStandardMaterial({ map, roughnessMap, roughness: 0.46, metalness: 0.06, envMapIntensity: 0.10 });
  };

  const makeCeilingMat = () => {
    const sz = 512;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#3e3b32';
    ctx.fillRect(0, 0, sz, sz);
    for (let y = 0; y < sz; y += 64) {
      ctx.fillStyle = y % 128 === 0 ? 'rgba(26,23,18,0.45)' : 'rgba(52,48,40,0.35)';
      ctx.fillRect(0, y, sz, 4);
    }
    for (let i = 0; i < 60; i++) {
      const mx = pr(i * 29) * sz, my = pr(i * 43) * sz;
      const rad = 20 + pr(i * 61) * 55;
      const gr = ctx.createRadialGradient(mx, my, 4, mx, my, rad);
      gr.addColorStop(0, 'rgba(20,19,15,0.52)');
      gr.addColorStop(1, 'rgba(20,19,15,0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(mx, my, rad, 0, Math.PI * 2); ctx.fill();
    }
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    return new T.MeshStandardMaterial({ map, roughness: 0.96, metalness: 0.0, envMapIntensity: 0.012 });
  };

  const makeDirtyGlassMat = () => {
    const w = 256, h = 384;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d')!;
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#141a17');
    bg.addColorStop(0.5, '#19211d');
    bg.addColorStop(1, '#101512');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 55; i++) {
      const dx = pr(i * 17) * w, dy = pr(i * 23) * h;
      const rad = 8 + pr(i * 41) * 26;
      const gr = ctx.createRadialGradient(dx, dy, 1, dx, dy, rad);
      gr.addColorStop(0, 'rgba(72,76,68,0.22)');
      gr.addColorStop(1, 'rgba(72,76,68,0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(dx, dy, rad, 0, Math.PI * 2); ctx.fill();
    }

    ctx.strokeStyle = '#243026';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    const trY = Math.round(h * 0.28);
    ctx.fillStyle = '#243026';
    ctx.fillRect(0, trY - 6, w, 12);
    ctx.fillRect(w * 0.5 - 5, 0, 10, h);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.25, 0); ctx.lineTo(w * 0.25, trY);
    ctx.moveTo(w * 0.75, 0); ctx.lineTo(w * 0.75, trY);
    ctx.moveTo(0, trY + (h - trY) * 0.34); ctx.lineTo(w, trY + (h - trY) * 0.34);
    ctx.moveTo(0, trY + (h - trY) * 0.68); ctx.lineTo(w, trY + (h - trY) * 0.68);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(130,140,132,0.28)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(w * 0.14, trY + 40); ctx.lineTo(w * 0.38, trY + 95); ctx.lineTo(w * 0.28, trY + 150);
    ctx.moveTo(w * 0.38, trY + 95); ctx.lineTo(w * 0.46, trY + 125);
    ctx.stroke();

    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    return new T.MeshStandardMaterial({ map, roughness: 0.88, metalness: 0.04, envMapIntensity: 0.025 });
  };

  const makeDoorLeafMat = () => {
    const w = 256, h = 512;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#232e25';
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(54,42,28,0.24)' : 'rgba(16,22,18,0.26)';
      ctx.fillRect(pr(i * 17) * w, pr(i * 31) * h, 4 + pr(i * 43) * 14, 18 + pr(i * 59) * 48);
    }

    const panelRects = [
      [28, 34, w - 56, 156],
      [28, 224, w - 56, 118],
      [28, 366, w - 56, 114]
    ];
    for (let idx = 0; idx < panelRects.length; idx++) {
      const [px, py, pw, ph] = panelRects[idx];
      ctx.fillStyle = '#18211a';
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeStyle = '#334036';
      ctx.lineWidth = 4;
      ctx.strokeRect(px + 2, py + 2, pw - 4, ph - 4);
      if (idx === 0) {
        ctx.fillStyle = '#29352b';
        for (let sy = py + 12; sy < py + ph - 10; sy += 14) {
          ctx.fillRect(px + 10, sy, pw - 20, 6);
        }
      }
    }

    ctx.fillStyle = '#4e3f28';
    ctx.fillRect(w - 36, 250, 14, 48);
    ctx.fillStyle = '#75613d';
    ctx.beginPath(); ctx.arc(w - 29, 270, 8, 0, Math.PI * 2); ctx.fill();

    const dm = ctx.createLinearGradient(0, h - 100, 0, h);
    dm.addColorStop(0, 'rgba(22,20,16,0)');
    dm.addColorStop(1, 'rgba(22,20,16,0.72)');
    ctx.fillStyle = dm;
    ctx.fillRect(0, h - 100, w, 100);

    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    return new T.MeshStandardMaterial({ map, roughness: 0.90, metalness: 0.05, envMapIntensity: 0.022 });
  };

  const makeRoofTile = () => {
    const sz = 512;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#4d2c20';
    ctx.fillRect(0, 0, sz, sz);
    const rows = 14, cols = 18;
    const rw = sz / cols, rh = sz / rows;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const v = pr(row * 31 + col * 17);
        ctx.fillStyle = v > 0.72 ? '#593426' : (v > 0.30 ? '#4d2c20' : '#351f17');
        ctx.fillRect(col * rw + 1, row * rh + 1, rw - 2, rh - 2);
        ctx.fillStyle = 'rgba(18,22,16,0.42)';
        ctx.fillRect(col * rw, (row + 1) * rh - 4, rw, 4);
      }
    }
    for (let i = 0; i < 38; i++) {
      paintSoftSmudge(
        ctx,
        pr(i * 41) * sz,
        pr(i * 59) * sz,
        18 + pr(i * 71) * 38,
        14 + pr(i * 83) * 28,
        pr(i * 97) * Math.PI,
        'rgba(18,22,16,0.28)',
        'rgba(18,22,16,0.10)'
      );
    }
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(14, 5);
    return new T.MeshStandardMaterial({ map, roughness: 0.88, side: T.DoubleSide, envMapIntensity: 0.03 });
  };

  const makeCourtyardTex = () => {
    const sz = 512;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#36352e';
    ctx.fillRect(0, 0, sz, sz);
    const step = 64;
    for (let y = 0; y < sz; y += step) {
      for (let x = 0; x < sz; x += step) {
        const v = pr(x * 7 + y * 13);
        ctx.fillStyle = v > 0.5 ? '#3e3c34' : '#302f28';
        ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      }
    }
    for (let i = 0; i < 36; i++) {
      paintSoftSmudge(
        ctx,
        pr(i * 23) * sz,
        pr(i * 47) * sz,
        16 + pr(i * 19) * 32,
        12 + pr(i * 31) * 24,
        pr(i * 41) * Math.PI,
        'rgba(36,48,26,0.34)',
        'rgba(36,48,26,0.12)'
      );
    }
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(8, 7);
    return new T.MeshStandardMaterial({ map, roughness: 0.96, envMapIntensity: 0.02 });
  };

  // Overgrown Dirt Sports Field (Lapangan Olahraga Tanah/Ilalang)
  const makeSportsCourtMat = () => {
    const sz = 512;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#3b3328';
    ctx.fillRect(0, 0, sz, sz);
    for (let i = 0; i < 55; i++) {
      paintSoftSmudge(
        ctx,
        pr(i * 17) * sz,
        pr(i * 31) * sz,
        20 + pr(i * 43) * 42,
        14 + pr(i * 59) * 32,
        pr(i * 71) * Math.PI,
        i % 3 === 0 ? 'rgba(38,48,26,0.32)' : 'rgba(54,44,32,0.30)',
        'rgba(40,36,26,0.10)'
      );
    }
    ctx.strokeStyle = 'rgba(175,168,150,0.28)';
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 24, sz - 48, sz - 48);
    ctx.beginPath(); ctx.moveTo(sz * 0.5, 24); ctx.lineTo(sz * 0.5, sz - 24); ctx.stroke();
    ctx.beginPath(); ctx.arc(sz * 0.5, sz * 0.5, 58, 0, Math.PI * 2); ctx.stroke();
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    return new T.MeshStandardMaterial({ map, roughness: 0.98, envMapIntensity: 0.015 });
  };

  const makeBookshelf = () => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#241b13';
    ctx.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 4; r++) {
      const sy = 10 + r * 60;
      ctx.fillStyle = '#3b2b1e';
      ctx.fillRect(8, sy + 44, 240, 8);
      for (let x = 14; x < 236; x += 11 + Math.floor(pr(r * 31 + x) * 6)) {
        const bh = 26 + pr(x * 7 + r) * 15;
        ctx.fillStyle = ['#482924', '#263830', '#3d3626', '#2b2e3a', '#443426'][Math.floor(pr(x + r * 13) * 5)];
        ctx.fillRect(x, sy + 44 - bh, 9, bh);
      }
    }
    const tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding;
    return new T.MeshStandardMaterial({ map: tex, roughness: 0.92, envMapIntensity: 0.02 });
  };

  const makeClockFace = () => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#756f5d';
    ctx.beginPath(); ctx.arc(128, 128, 122, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#26231d';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.fillStyle = '#1f1d18';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const roman = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.fillText(roman[i], 128 + Math.cos(a) * 90, 128 + Math.sin(a) * 90);
    }
    ctx.strokeStyle = '#161410';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(156, 86); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(80, 166); ctx.stroke();
    const tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding;
    return new T.MeshBasicMaterial({ map: tex });
  };

  cachedSchoolPbr = {
    extWallMat: makePlaster(false),
    intWallMat: makePlaster(true),
    brickWallMat: makeBrickMat(),
    plinthMat: new T.MeshStandardMaterial({ color: 0x3b3933, roughness: 0.95, envMapIntensity: 0.02 }),
    trimMat: new T.MeshStandardMaterial({ color: 0x676253, roughness: 0.90, envMapIntensity: 0.025 }),
    floorTileMat: makeFloorTile(),
    roofMat: makeRoofTile(),
    krepyakMat: new T.MeshStandardMaterial({ color: 0x263328, roughness: 0.88, envMapIntensity: 0.025 }),
    doorLeafMat: makeDoorLeafMat(),
    glassMat: makeDirtyGlassMat(),
    ironMat: new T.MeshStandardMaterial({ color: 0x1b1e20, roughness: 0.78, metalness: 0.55, envMapIntensity: 0.04 }),
    courtyardMat: makeCourtyardTex(),
    sportsCourtMat: makeSportsCourtMat(),
    lawnMat: new T.MeshStandardMaterial({ color: 0x2c3822, roughness: 0.98, envMapIntensity: 0.01 }),
    woodDarkMat: new T.MeshStandardMaterial({ color: 0x261d15, roughness: 0.94, envMapIntensity: 0.02 }),
    woodLightMat: new T.MeshStandardMaterial({ color: 0x4e3f30, roughness: 0.90, envMapIntensity: 0.025 }),
    stairMat: new T.MeshStandardMaterial({ color: 0x4c483f, roughness: 0.94, envMapIntensity: 0.02 }),
    bookshelfMat: makeBookshelf(),
    cabinetMat: new T.MeshStandardMaterial({ color: 0x2d3531, roughness: 0.78, metalness: 0.35, envMapIntensity: 0.03 }),
    clockFaceMat: makeClockFace(),
    ceilingMat: makeCeilingMat(),
    wellWaterMat: new T.MeshStandardMaterial({ color: 0x0b120e, roughness: 0.25, metalness: 0.15, envMapIntensity: 0.05 })
  };
  return cachedSchoolPbr;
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
    const faces: Array<{
      n: [number, number, number];
      c: Array<[number, number, number]>;
      fu: number;
      fv: number;
    }> = [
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
      let x = vx, y = vy, z = vz;
      if (rx !== 0) { const y1 = y * cxr - z * sx; z = y * sx + z * cxr; y = y1; }
      if (rz !== 0) { const x1 = x * czr - y * sz; y = x * sz + y * czr; x = x1; }
      if (ry !== 0) { const x1 = x * cyr + z * sy; z = -x * sy + z * cyr; x = x1; }
      return [x, y, z];
    };

    const uvs: Array<[number, number]> = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (let f = 0; f < 6; f++) {
      const face = faces[f];
      const [nx, ny, nz] = rotVec(face.n[0], face.n[1], face.n[2]);
      const vOff = baseVertex + f * 4;
      const su = face.fu * uvPerM_U;
      const sv = face.fv * uvPerM_V;
      for (let k = 0; k < 4; k++) {
        const pt = face.c[k];
        const [rxp, ryp, rzp] = rotVec(pt[0], pt[1], pt[2]);
        p.pos.push(cx + rxp, cy + ryp, cz + rzp);
        p.norm.push(nx, ny, nz);
        p.uv.push(uvs[k][0] * su, uvs[k][1] * sv);
      }
      p.idx.push(vOff, vOff + 1, vOff + 2, vOff, vOff + 2, vOff + 3);
    }
  }

  public flush(
    T: typeof THREE,
    parent: THREE.Object3D,
    pool: string,
    mat: THREE.Material,
    options: { castShadow?: boolean; receiveShadow?: boolean } = {}
  ): THREE.Mesh | null {
    const p = this.pools.get(pool);
    if (!p || p.pos.length === 0) return null;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(p.pos, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(p.norm, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(p.uv, 2));
    geo.setIndex(p.idx);
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    const mesh = new T.Mesh(geo, mat);
    const cast = options.castShadow ?? false;
    mesh.castShadow = cast;
    mesh.receiveShadow = options.receiveShadow ?? true;
    if (!cast) mesh.userData.noCastShadow = true;
    parent.add(mesh);
    return mesh;
  }
}

/**
 * Builds the complete 52.0m (X) x 56.0m (Z) Colonial School Compound (Sekolah Kolonial 1938):
 * - South (Z=+6.5..+28.0): Gerbang Kolonial 1938, Front Scalloped Fence, Courtyard Depan & Flagpole,
 *   Front West/East 2-story Classroom Wings + Piket/Guru + Front Arcades.
 * - Center (Z=-4.0..+6.5): 2-story Central Block (Aula Utama, Ruang TU, Ruang Kepsek, Perpustakaan/Aula Atas)
 *   + Tangga Barat & Tangga Timur transition stairwells with open Floor 2 shafts & guard rails.
 * - Rear (Z=-20.5..-4.0): Halaman Belakang with giant Banyan Tree (alpha-card foliage + sprawling roots + stone ring paths),
 *   Sumur Tua (NW corner), Lab IPA, Kantin, WC, and full loop Lorong Belakang (West, North, East Arcades).
 * - Far North Service (Z=-28.0..-20.5): Gudang Belakang / Rumah Penjaga, Lapangan Olahraga Terbuka (dirt & ilalang),
 *   Brick Perimeter Wall & Pintu Gerbang Belakang escape route.
 */
export function buildSekolahKolonialCompound(
  api: SectorApi,
  g: THREE.Group,
  rotY: number,
  options: { spawnKeyMesh?: THREE.Object3D } = {}
): SekolahKolonialInstance {
  const {
    THREE: T,
    addWorldWallCollider,
    registerCarOnlyBox,
    resolveWalkBoxes,
    registerWarmLight,
    setIndoorDarkness,
    showToast,
    showSubtitle,
    sound
  } = api;

  const pbr = ensureSchoolPbrPool(T);
  const batch = new StaticBoxBatcher();
  const pr = (seed: number) => {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  };

  g.updateMatrixWorld(true);
  const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
  const campusBaseY = g.position.y;
  const localToWorldXZ = (lx: number, lz: number): [number, number] => [
    g.position.x + lx * cosR + lz * sinR,
    g.position.z - lx * sinR + lz * cosR
  ];
  const worldToLocalXZ = (wx: number, wz: number): [number, number] => {
    const dx = wx - g.position.x, dz = wz - g.position.z;
    return [dx * cosR - dz * sinR, dx * sinR + dz * cosR];
  };

  // Global Elevations
  const plinthH = 0.60;    // Lantai 1: +0.60m
  const floor1H = 3.90;    // Plafon Lantai 1: +4.50m
  const floor2Y = 4.50;    // Elevasi Lantai 2: +4.50m
  const floor2H = 4.20;    // Plafon Lantai 2: +8.70m
  const mezzY = 2.55;      // Staircase mid landing
  const roofPeakY = 14.50; // Main 2-story ridge height

  // Site Plan 52.0m (X: -26..+26) x 56.0m (Z: -28..+28) Coordinates
  const westOuterX = -26.0;
  const westInnerX = -16.5;
  const arcadeWestX = -13.5;
  const eastInnerX = 16.5;
  const eastOuterX = 26.0;
  const arcadeEastX = 13.5;

  const frontGateZ = 28.0;     // Gerbang Kolonial 1938
  const frontWingEndZ = 26.5;  // 1.5m landscape setback behind front fence
  const midSouthArcZ = 6.5;    // Front North Arcade colonnade Z
  const midFrontWallZ = 3.5;   // South wall of Central Block & North wall of Tangga
  const stairSouthZ = 0.5;     // South wall separating Rear Lab/Kantin from Tangga
  const midBackWallZ = -4.0;   // North wall of Central Block opening onto Halaman Belakang
  const backArcadeZ = -17.5;   // North Back Arcade colonnade Z
  const backNorthWallZ = -20.5;// North wall of North Back Arcade
  const farNorthWallZ = -28.0; // Perimeter Brick Wall & Pintu Gerbang Belakang

  // Stairwell shaft footprint inside Z = +0.5 .. +3.5, |X| = 16.66 .. 25.84
  const stairXMin = 16.66;
  const stairXMax = 25.84;
  const stairZMin = 0.62;
  const stairZMax = 3.38;

  // --- 1. Compound Turf, Courtyards, Stone Paths & Open Sports Court ---
  const lawnPad = new T.Mesh(new T.BoxGeometry(62, 0.24, 66), pbr.lawnMat);
  lawnPad.position.set(0, 0.08, 0);
  lawnPad.receiveShadow = true;
  lawnPad.userData.noCastShadow = true;
  g.add(lawnPad);

  // Front Ceremony Courtyard (X: -13.5..+13.5, Z: +6.5..+28.0)
  const frontYard = new T.Mesh(new T.BoxGeometry(27.2, 0.06, 21.6), pbr.courtyardMat);
  frontYard.position.set(0, 0.21, 17.25);
  frontYard.receiveShadow = true;
  frontYard.userData.noCastShadow = true;
  g.add(frontYard);

  // Back Courtyard Ground under Banyan Tree (X: -13.5..+13.5, Z: -17.5..-4.0) -> grassy soil with stone walkways
  // Flagstone circular & cross paths around Front Flagpole & Back Banyan Tree
  batch.addBox('plinth', 0, 0.23, 17.25, 2.2, 0.05, 21.4, 0.4, 0.4); // Front NS path
  batch.addBox('plinth', 0, 0.23, 17.25, 27.0, 0.05, 2.1, 0.4, 0.4); // Front EW path

  const banyanX = 0, banyanZ = -10.8;
  // Circular stone ring path encircling Giant Banyan roots + NS/EW connectors in Halaman Belakang
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rx = banyanX + Math.cos(a) * 4.1;
    const rz = banyanZ + Math.sin(a) * 4.1;
    batch.addBox('plinth', rx, 0.23, rz, 1.5, 0.05, 1.5, 0.4, 0.4, 0, a, 0);
  }
  batch.addBox('plinth', 0, 0.23, -10.8, 27.0, 0.05, 1.9, 0.4, 0.4); // Back Courtyard EW stone path
  batch.addBox('plinth', 0, 0.23, -10.8, 1.9, 0.05, 13.6, 0.4, 0.4); // Back Courtyard NS stone path
  // Branch path toward Sumur Tua (-10.6, -15.2)
  batch.addBox('plinth', -7.2, 0.23, -13.5, 5.2, 0.05, 1.35, 0.4, 0.4, 0, -0.58, 0);

  // North Service Open Sports Field (Lapangan Olahraga Terbuka, X: +1.5..+25.0, Z: -27.4..-20.8)
  const sportsCourt = new T.Mesh(new T.BoxGeometry(23.2, 0.06, 6.4), pbr.sportsCourtMat);
  sportsCourt.position.set(13.2, 0.21, -24.1);
  sportsCourt.receiveShadow = true;
  sportsCourt.userData.noCastShadow = true;
  g.add(sportsCourt);
  for (const gx of [4.8, 21.6]) {
    batch.addBox('iron', gx, 1.45, -24.1, 0.12, 2.5, 0.12, 0.5, 0.5);
  }

  // Courtyard Flagpole (Tiang Bendera at X=0, Z=+17.25)
  const flagBase = new T.Mesh(new T.CylinderGeometry(1.1, 1.3, 0.45, 8), pbr.plinthMat);
  flagBase.position.set(0, 0.44, 17.25);
  flagBase.userData.noCastShadow = true;
  const flagPole = new T.Mesh(new T.CylinderGeometry(0.06, 0.11, 9.6, 8), pbr.ironMat);
  flagPole.position.set(0, 5.0, 17.25);
  const flagCloth = new T.Mesh(new T.BoxGeometry(1.4, 0.85, 0.04), new T.MeshStandardMaterial({ color: 0x6b2f24, roughness: 0.94, envMapIntensity: 0.02 }));
  flagCloth.position.set(0.74, 8.8, 17.25);
  g.add(flagBase, flagPole, flagCloth);
  addWorldWallCollider(g, 0, 17.25, rotY, 1.25, 1.25, 'sekolah-flagpole', -999, 999, true);

  // Reusable realistic colonial shade trees in Front Courtyard (non-boxy organic canopy)
  for (const [tx, tz, sc] of [[-8.5, 11.2, 0.95], [8.5, 11.2, 0.98], [-8.5, 23.2, 0.90], [8.5, 23.2, 0.92]]) {
    spawnRealisticShadeTree(T, g, tx, 0.22, tz, sc, tx * 11 + tz);
    addWorldWallCollider(g, tx, tz, rotY, 0.52, 0.52, 'sekolah-tree', -999, 999, true);
  }

  // --- 2. Front Scalloped Gate (Z=+28.0), North Brick Perimeter Wall (Z=-28.0) & Back Escape Gate ---
  const ironBarMatrices: THREE.Matrix4[] = [];
  const dTmp = new T.Object3D();
  dTmp.rotation.order = 'YXZ';

  for (const px of [-2.4, 2.4]) {
    batch.addBox('extWall', px, 1.8, frontGateZ, 1.05, 3.6, 1.05, 0.26, 0.26);
    batch.addBox('trim', px, 3.75, frontGateZ, 1.3, 0.30, 1.3, 0.4, 0.4);
    const lan = new T.Mesh(new T.BoxGeometry(0.32, 0.44, 0.32), new T.MeshBasicMaterial({ color: 0xfdba74 }));
    lan.position.set(px, 4.12, frontGateZ);
    lan.userData.keepBright = true;
    g.add(lan);
    addWorldWallCollider(g, px, frontGateZ, rotY, 0.62, 0.62, 'sekolah-gate-pier', -999, 999, true);
  }
  for (const s of [-1, 1]) {
    const gWing = new T.Group();
    gWing.position.set(s * 2.0, 1.4, frontGateZ);
    gWing.rotation.y = s * -0.92;
    const gFrame = new T.Mesh(new T.BoxGeometry(1.85, 2.2, 0.08), pbr.ironMat);
    gFrame.position.set(-s * 0.92, 0, 0);
    gWing.add(gFrame);
    g.add(gWing);
  }
  {
    const c = document.createElement('canvas'); c.width = 512; c.height = 96;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#141613'; ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = '#7c7056'; ctx.lineWidth = 6; ctx.strokeRect(5, 5, 502, 86);
    ctx.fillStyle = '#cfc5ab'; ctx.font = 'bold 30px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('SEKOLAH KOLONIAL • 1938', 256, 58);
    const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding;
    batch.addBox('trim', 0, 3.65, frontGateZ, 5.6, 0.68, 0.24, 0.4, 0.4);
    const plaque = new T.Mesh(new T.BoxGeometry(4.4, 0.54, 0.28), new T.MeshBasicMaterial({ map: tex }));
    plaque.position.set(0, 3.65, frontGateZ);
    plaque.userData.noCastShadow = true;
    g.add(plaque);
  }
  for (const [fStart, fEnd] of [[-26.0, -2.4], [2.4, 26.0]]) {
    const spanW = fEnd - fStart;
    const midX = (fStart + fEnd) * 0.5;
    batch.addBox('plinth', midX, 0.46, frontGateZ, spanW, 0.92, 0.40, 0.4, 0.4);
    addWorldWallCollider(g, midX, frontGateZ, rotY, spanW * 0.5, 0.28, 'sekolah-fence', -999, 999, true);
    const bayCount = 5;
    const bayW = spanW / bayCount;
    for (let bi = 0; bi <= bayCount; bi++) {
      const bx = fStart + bi * bayW;
      batch.addBox('extWall', bx, 1.1, frontGateZ, 0.56, 2.2, 0.56, 0.26, 0.26);
      const pcap = new T.Mesh(new T.SphereGeometry(0.18, 8, 8), pbr.trimMat);
      pcap.position.set(bx, 2.32, frontGateZ);
      pcap.userData.noCastShadow = true;
      g.add(pcap);
      if (bi < bayCount) {
        const subMid = bx + bayW * 0.5;
        batch.addBox('trim', subMid, 1.88, frontGateZ, bayW, 0.08, 0.12, 0.4, 0.4);
        for (let k = 1; k < 8; k++) {
          dTmp.position.set(bx + (k / 8) * bayW, 1.48, frontGateZ);
          dTmp.rotation.set(0, 0, 0);
          dTmp.scale.set(1, 1.05, 1);
          dTmp.updateMatrix();
          ironBarMatrices.push(dTmp.matrix.clone());
        }
      }
    }
  }
  // Short side fence connections closing 1.5m front landscape margin (Z: +26.5..+28.0 at X=+-26.0)
  for (const sx of [westOuterX, eastOuterX]) {
    batch.addBox('brickWall', sx, 1.2, 27.25, 0.36, 2.4, 1.6, 0.28, 0.28);
    addWorldWallCollider(g, sx, 27.25, rotY, 0.25, 0.85, 'sekolah-side-wall', -999, 999, true);
  }

  // Far North Brick Perimeter Wall (Z = -28.0) with wide 3.2m Back Escape Gate at X = 0
  for (const [bA, bB] of [[-26.0, -1.6], [1.6, 26.0]]) {
    const bw = bB - bA, bc = (bA + bB) * 0.5;
    batch.addBox('brickWall', bc, 1.35, farNorthWallZ, bw, 2.7, 0.38, 0.28, 0.28);
    batch.addBox('trim', bc, 2.75, farNorthWallZ, bw + 0.1, 0.14, 0.48, 0.4, 0.4);
    addWorldWallCollider(g, bc, farNorthWallZ, rotY, bw * 0.5, 0.26, 'sekolah-back-wall', -999, 999, true);
    for (let px = bA; px <= bB + 0.1; px += bw / 4) {
      batch.addBox('brickWall', px, 1.5, farNorthWallZ, 0.56, 3.0, 0.56, 0.3, 0.3);
    }
  }
  // Rear Brick Enclosure along X = +-26.0 for the far North service zone (Z: -28.0..-17.5)
  for (const sx of [westOuterX, eastOuterX]) {
    batch.addBox('brickWall', sx, 1.35, -22.75, 0.38, 2.7, 10.6, 0.28, 0.28);
    batch.addBox('trim', sx, 2.75, -22.75, 0.48, 0.14, 10.6, 0.4, 0.4);
    addWorldWallCollider(g, sx, -22.75, rotY, 0.26, 5.3, 'sekolah-back-wall', -999, 999, true);
  }
  // Back Escape Gate Piers & Ajar Iron Gates (X=+-1.65, Z=-28.0 -> clear 2.6m walkthrough gap!)
  for (const px of [-1.68, 1.68]) {
    batch.addBox('brickWall', px, 1.65, farNorthWallZ, 0.62, 3.3, 0.62, 0.3, 0.3);
    batch.addBox('trim', px, 3.4, farNorthWallZ, 0.80, 0.22, 0.80, 0.4, 0.4);
    addWorldWallCollider(g, px, farNorthWallZ, rotY, 0.34, 0.34, 'sekolah-back-pier', -999, 999, true);
  }
  for (const s of [-1, 1]) {
    const bgWing = new T.Group();
    bgWing.position.set(s * 1.45, 1.2, farNorthWallZ);
    bgWing.rotation.y = s * -1.15; // Wide ajar escape gate
    const bgFrame = new T.Mesh(new T.BoxGeometry(1.25, 2.0, 0.07), pbr.ironMat);
    bgFrame.position.set(-s * 0.62, 0, 0);
    bgWing.add(bgFrame);
    g.add(bgWing);
  }

  // --- 3. Giant Old Banyan Tree (Pohon Beringin Tua) + Sumur Tua (Old Well) in Halaman Belakang ---
  spawnRealisticBanyanTree(T, g, banyanX, 0.18, banyanZ);
  addWorldWallCollider(g, banyanX, banyanZ, rotY, 1.45, 1.45, 'sekolah-banyan-trunk', -999, 999, true);

  // Sumur Tua (Old Well in Northwest Corner of Halaman Belakang: X=-10.6, Z=-15.2)
  const wellX = -10.6, wellZ = -15.2;
  {
    const wellRim = new T.Mesh(new T.CylinderGeometry(1.12, 1.24, 0.92, 14, 1, true), pbr.brickWallMat);
    wellRim.position.set(wellX, 0.68, wellZ);
    wellRim.castShadow = true;
    const wellCap = new T.Mesh(new T.TorusGeometry(1.08, 0.14, 8, 16), pbr.plinthMat);
    wellCap.rotation.x = Math.PI * 0.5;
    wellCap.position.set(wellX, 1.14, wellZ);
    wellCap.userData.noCastShadow = true;
    const wellWater = new T.Mesh(new T.CircleGeometry(0.98, 14), pbr.wellWaterMat);
    wellWater.rotation.x = -Math.PI * 0.5;
    wellWater.position.set(wellX, 0.48, wellZ);
    wellWater.userData.noCastShadow = true;
    g.add(wellRim, wellCap, wellWater);
    // Timber A-frame posts + little shingled roof canopy over well
    batch.addBox('woodDark', wellX - 1.05, 1.48, wellZ, 0.16, 2.5, 0.16, 0.4, 0.4);
    batch.addBox('woodDark', wellX + 1.05, 1.48, wellZ, 0.16, 2.5, 0.16, 0.4, 0.4);
    batch.addBox('woodDark', wellX, 2.15, wellZ, 2.1, 0.12, 0.12, 0.4, 0.4);
    const wRoof = new T.Mesh(new T.ConeGeometry(1.65, 0.85, 4), pbr.roofMat);
    wRoof.position.set(wellX, 2.95, wellZ);
    wRoof.rotation.y = Math.PI * 0.25;
    wRoof.userData.noCastShadow = true;
    g.add(wRoof);
    addWorldWallCollider(g, wellX, wellZ, rotY, 1.25, 1.25, 'sekolah-well', -999, 999, true);
  }

  // --- 4. Structural Floor Slabs (Floor 1 Extended, Floor 2 over Front+Central with Stairwell Cutouts!) ---
  // Floor 1 Foundation & Surface across Front+Central+Back Arcades/Wings (excludes open Courtyard Depan & open Courtyard Belakang & open Sports Yard!)
  const addFrontHalfUSlab = (pool: string, yTop: number, thick: number, uvPerM: number, cutoutStairwells: boolean) => {
    const cy = yTop - thick * 0.5;
    if (!cutoutStairwells) {
      // Central Block + Front North Arcade (X: -26..+26, Z: -4.0..+6.5 -> depth 10.5)
      batch.addBox(pool, 0, cy, 1.25, 52.0, thick, 10.5, uvPerM, uvPerM);
    } else {
      // 1. Center North Wing + Central Block + North Arcade (X: -16.66..+16.66, Z: -4.0..+6.5)
      batch.addBox(pool, 0, cy, 1.25, stairXMin * 2, thick, 10.5, uvPerM, uvPerM);
      // 2 & 3. Outer strip south of Tangga shafts (|X|: 16.66..26.0, Z: +3.38..+6.5)
      const sW = 26.0 - stairXMin;
      const sCX = (26.0 + stairXMin) * 0.5;
      const fLen = 6.5 - stairZMax; // 3.12m
      const fCZ = (stairZMax + 6.5) * 0.5;
      batch.addBox(pool, -sCX, cy, fCZ, sW, thick, fLen, uvPerM, uvPerM);
      batch.addBox(pool, sCX, cy, fCZ, sW, thick, fLen, uvPerM, uvPerM);
      // 4 & 5. Outer strip north of Tangga shafts (|X|: 16.66..26.0, Z: -4.0..+0.62)
      const bLen = stairZMin - midBackWallZ; // 4.62m
      const bCZ = (midBackWallZ + stairZMin) * 0.5;
      batch.addBox(pool, -sCX, cy, bCZ, sW, thick, bLen, uvPerM, uvPerM);
      batch.addBox(pool, sCX, cy, bCZ, sW, thick, bLen, uvPerM, uvPerM);
    }
    // Front West & East Wings + Front Arcades (|X|: 13.5..26.0, Z: +6.5..+26.5 -> depth 20.0)
    batch.addBox(pool, -19.75, cy, 16.5, 12.5, thick, 20.0, uvPerM, uvPerM);
    batch.addBox(pool, 19.75, cy, 16.5, 12.5, thick, 20.0, uvPerM, uvPerM);
  };

  // Floor 1 Rear Slabs (1-story West/East Back Arcades, West Lab IPA, East Kantin/WC, North Back Arcade)
  const addRearWingsSlab = (pool: string, yTop: number, thick: number, uvPerM: number) => {
    const cy = yTop - thick * 0.5;
    // West Back Wing + West Back Arcade (X: -26.0..-13.5, Z: -17.5..-4.0)
    batch.addBox(pool, -19.75, cy, -10.75, 12.5, thick, 13.5, uvPerM, uvPerM);
    // East Back Wing + East Back Arcade (X: +13.5..+26.0, Z: -19.0..-4.0)
    batch.addBox(pool, 19.75, cy, -11.5, 12.5, thick, 15.0, uvPerM, uvPerM);
    // North Back Arcade ring (X: -16.5..+16.5, Z: -20.5..-17.5)
    batch.addBox(pool, 0, cy, -19.0, 33.0, thick, 3.0, uvPerM, uvPerM);
    // Gudang Belakang / Rumah Penjaga foundation & floor (X: -25.0..-3.0, Z: -27.2..-21.2)
    batch.addBox(pool, -14.0, cy, -24.2, 22.0, thick, 6.0, uvPerM, uvPerM);
  };

  // Floor 1 Plinths + Tiles
  addFrontHalfUSlab('plinth', plinthH, 1.9, 0.35, false);
  addFrontHalfUSlab('floorTile', plinthH + 0.04, 0.08, 0.55, false);
  addRearWingsSlab('plinth', plinthH, 1.9, 0.35);
  addRearWingsSlab('floorTile', plinthH + 0.04, 0.08, 0.55);

  // Floor 1 Ceiling Underside + Floor 2 Slab (with clean cutouts above Tangga Barat & Tangga Timur!)
  addFrontHalfUSlab('floorTile', floor2Y, 0.24, 0.55, true);
  addFrontHalfUSlab('ceiling', floor2Y - 0.24, 0.06, 0.35, true);
  // 1-story Rear Wings & Arcades & Gudang Ceiling at +4.20m
  addRearWingsSlab('ceiling', plinthH + floor1H - 0.10, 0.12, 0.35);

  // Exposed dark timber ceiling joists on Floor 1 Central & Rear Hallways
  for (let bx = -13.0; bx <= 13.0; bx += 3.25) {
    batch.addBox('woodDark', bx, floor2Y - 0.36, 1.25, 0.16, 0.18, 10.2, 0.4, 0.4);
  }
  for (let bz = -16.0; bz <= 25.0; bz += 4.2) {
    batch.addBox('woodDark', -15.0, (bz < -4.0 ? plinthH + floor1H - 0.22 : floor2Y - 0.36), bz, 3.0, 0.14, 0.16, 0.4, 0.4);
    batch.addBox('woodDark', 15.0, (bz < -4.0 ? plinthH + floor1H - 0.22 : floor2Y - 0.36), bz, 3.0, 0.14, 0.16, 0.4, 0.4);
  }

  // Floor 2 Full Ceiling (+8.70m, covers Front+Central Block + Stairwell Shafts at +8.70m clearance!)
  addFrontHalfUSlab('ceiling', floor2Y + floor2H, 0.22, 0.35, false);

  // Courtyard Steps into Arcades (Front Center + Front West/East + Back Center/West/East/North)
  for (let st = 0; st < 3; st++) {
    const hStep = plinthH * ((3 - st) / 3);
    batch.addBox('plinth', 0, hStep - (hStep + 0.3) * 0.5, midSouthArcZ + 0.22 + st * 0.42, 6.2, hStep + 0.3, 0.42, 0.4, 0.4);
    batch.addBox('plinth', -6.0, hStep - (hStep + 0.3) * 0.5, midBackWallZ - 0.22 - st * 0.42, 4.4, hStep + 0.3, 0.42, 0.4, 0.4);
    batch.addBox('plinth', 0, hStep - (hStep + 0.3) * 0.5, backArcadeZ + 0.22 + st * 0.42, 5.6, hStep + 0.3, 0.42, 0.4, 0.4);
    // Steps out North Exit & West/East Arcades
    batch.addBox('plinth', 0, hStep - (hStep + 0.3) * 0.5, backNorthWallZ - 0.22 - st * 0.42, 3.2, hStep + 0.3, 0.42, 0.4, 0.4);
    batch.addBox('plinth', -14.0, hStep - (hStep + 0.3) * 0.5, -20.72 - st * 0.42, 2.8, hStep + 0.3, 0.42, 0.4, 0.4);
  }
  for (const sSide of [-1, 1]) {
    for (let st = 0; st < 3; st++) {
      const hStep = plinthH * ((3 - st) / 3);
      batch.addBox('plinth', sSide * (13.5 - 0.22 - st * 0.42), hStep - (hStep + 0.3) * 0.5, 17.25, 0.42, hStep + 0.3, 4.8, 0.4, 0.4);
      batch.addBox('plinth', sSide * (13.5 - 0.22 - st * 0.42), hStep - (hStep + 0.3) * 0.5, -10.8, 0.42, hStep + 0.3, 4.8, 0.4, 0.4);
    }
  }

  // --- 5. InstancedMesh Pools (Pillars, Arches, Balcony Rails, Windows, Shutters, Doors, Iron Bars) ---
  const pillarMatrices: THREE.Matrix4[] = [];
  const archMatrices: THREE.Matrix4[] = [];
  const railSpindleMatrices: THREE.Matrix4[] = [];
  const portalMats = ensureColonialPortalMaterials(T);
  const doorLeafBuckets = new Map<`${ColonialDoorKind}:${ColonialTone}`, THREE.Matrix4[]>();
  const doorBovenBuckets = new Map<ColonialDoorKind, THREE.Matrix4[]>();
  const winPanelBuckets = new Map<`${ColonialWindowKind}:${ColonialTone}`, THREE.Matrix4[]>();
  const winOverlayBuckets = new Map<ColonialWindowKind, THREE.Matrix4[]>();
  const pushBucket = <K>(map: Map<K, THREE.Matrix4[]>, key: K, mat4: THREE.Matrix4) => {
    let arr = map.get(key);
    if (!arr) { arr = []; map.set(key, arr); }
    arr.push(mat4);
  };

  const makeArcadeArchGeo = () => {
    const hw = 1.75;
    const totalH = 1.45;
    const holeR = 1.42;
    const s = new T.Shape();
    s.moveTo(-hw, 0);
    s.lineTo(-holeR, 0);
    s.absarc(0, 0, holeR, Math.PI, 0, true);
    s.lineTo(hw, 0);
    s.lineTo(hw, totalH);
    s.lineTo(-hw, totalH);
    s.closePath();
    const geo = new T.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: false, curveSegments: 14 });
    geo.translate(0, 0, -0.21);
    return geo;
  };
  const archGeo = makeArcadeArchGeo();

  const seenPillarKeys = new Set<string>();
  const addArcadeRow = (xA: number, zA: number, xB: number, zB: number, yaw: number, floors: 1 | 2, fixedCount?: number) => {
    const dist = Math.hypot(xB - xA, zB - zA);
    const count = fixedCount ?? Math.max(2, Math.round(dist / 3.5));
    const dx = (xB - xA) / count, dz = (zB - zA) / count;
    const baySpan = dist / count;

    const flList = floors === 2 ? [plinthH, floor2Y] : [plinthH];
    for (const flBaseY of flList) {
      const flH = flBaseY === plinthH ? floor1H : floor2H;
      const pilH = flH - 0.95;
      for (let i = 0; i <= count; i++) {
        const px = xA + dx * i, pz = zA + dz * i;
        const pk = `${flBaseY.toFixed(1)}:${px.toFixed(1)}:${pz.toFixed(1)}`;
        if (!seenPillarKeys.has(pk)) {
          seenPillarKeys.add(pk);
          dTmp.position.set(px, flBaseY + pilH * 0.5, pz);
          dTmp.rotation.set(0, yaw, 0);
          dTmp.scale.set(1, pilH, 1);
          dTmp.updateMatrix();
          pillarMatrices.push(dTmp.matrix.clone());
          if (flBaseY === plinthH) {
            addWorldWallCollider(g, px, pz, rotY, 0.25, 0.25, 'sekolah-arcade-pil', -999, 999, true);
          }
        }
        if (i < count) {
          const mx = px + dx * 0.5, mz = pz + dz * 0.5;
          dTmp.position.set(mx, flBaseY + pilH - 0.48, mz);
          dTmp.rotation.set(0, yaw, 0);
          dTmp.scale.set(baySpan / 3.5, 1, 1);
          dTmp.updateMatrix();
          archMatrices.push(dTmp.matrix.clone());

          if (floors === 2 && flBaseY === floor2Y) {
            batch.addBox('trim', mx, floor2Y + 0.98, mz, baySpan - 0.3, 0.10, 0.20, 0.4, 0.4, 0, yaw, 0);
            addWorldWallCollider(g, mx, mz, rotY + yaw, (baySpan - 0.3) * 0.5, 0.14, 'sekolah-f2-rail', campusBaseY + floor2Y - 0.4, campusBaseY + floor2Y + 2.5, true);
            for (let b = 1; b < 8; b++) {
              dTmp.position.set(px + dx * (b / 8), floor2Y + 0.50, pz + dz * (b / 8));
              dTmp.rotation.set(0, yaw, 0);
              dTmp.scale.set(1, 1, 1);
              dTmp.updateMatrix();
              railSpindleMatrices.push(dTmp.matrix.clone());
            }
          }
        }
      }
    }
  };

  // Exact Bay Spans so EVERY doorway & stairwell sits centered between pillars (ZERO pillars inside walls or blocking doors!)
  // Front Courtyard 2-story Arcades (North 27m = 9 bays @ 3.0m; Front sides 20m = 6 bays @ 3.33m)
  addArcadeRow(arcadeWestX, midSouthArcZ, arcadeEastX, midSouthArcZ, 0, 2, 9);
  addArcadeRow(arcadeWestX, midSouthArcZ, arcadeWestX, frontWingEndZ, Math.PI * 0.5, 2, 6);
  addArcadeRow(arcadeEastX, midSouthArcZ, arcadeEastX, frontWingEndZ, Math.PI * 0.5, 2, 6);
  // Back Courtyard 1-story Full Loop Arcades strictly spanning open Halaman Belakang (-17.5..-4.0: 4 bays @ 3.375m; North 27m: 9 bays @ 3.0m)
  addArcadeRow(arcadeWestX, backArcadeZ, arcadeWestX, midBackWallZ, Math.PI * 0.5, 1, 4);
  addArcadeRow(arcadeEastX, backArcadeZ, arcadeEastX, midBackWallZ, Math.PI * 0.5, 1, 4);
  addArcadeRow(arcadeWestX, backArcadeZ, arcadeEastX, backArcadeZ, 0, 1, 9);

  // --- 6. Airtight Modular Walls, Framed Windows & Paneled Doors ---
  const addSchoolWall = (
    lx: number, lz: number, w: number, d: number, h: number, yBase: number,
    isExterior: boolean, solid = true, minY?: number, maxY?: number
  ) => {
    batch.addBox(isExterior ? 'extWall' : 'intWall', lx, yBase + h * 0.5, lz, w, h, d, 0.22, 0.25);
    if (solid) {
      addWorldWallCollider(g, lx, lz, rotY, w * 0.5, d * 0.5, 'sekolah-wall', minY ?? -999, maxY ?? 999, true);
    }
  };

  // Reusable Blueprint Colonial Window (Krepyak / Kaca Patri / Lengkung Fanlight) batched into InstancedMesh
  const queueColonialWindow = (
    lx: number, lz: number, baseY: number, isXAxis: boolean, span: number, wallThick: number, seed: number,
    wKind: ColonialWindowKind = 'krepyak', tone?: ColonialTone
  ) => {
    const sillY = baseY + 0.60;
    const panelH = wKind === 'lengkung' ? 1.68 : 1.64;
    const bovenH = wKind === 'lengkung' ? 0.66 : 0.56;
    const totalWinH = panelH + bovenH;
    const pickedTone = tone ?? pickColonialTone(seed);
    const framePool = pickedTone === 'agedCream' ? 'trim' : 'woodDark';
    const yaw = isXAxis ? 0 : Math.PI * 0.5;
    const fw = 0.09;
    const fd = wallThick + 0.07;

    if (isXAxis) {
      batch.addBox('plinth', lx, sillY - 0.03, lz, span + 0.16, 0.08, wallThick + 0.16, 0.4, 0.4);
      batch.addBox(framePool, lx - span * 0.5 + fw * 0.5, sillY + totalWinH * 0.5, lz, fw, totalWinH, fd, 0.4, 0.4);
      batch.addBox(framePool, lx + span * 0.5 - fw * 0.5, sillY + totalWinH * 0.5, lz, fw, totalWinH, fd, 0.4, 0.4);
      batch.addBox(framePool, lx, sillY + panelH + 0.02, lz, span - fw * 2, 0.07, fd, 0.4, 0.4);
      if (wKind === 'lengkung') {
        batch.addBox('plinth', lx, sillY + totalWinH - 0.02, lz, 0.22, 0.26, wallThick + 0.12, 0.4, 0.4); // Arch keystone
      } else {
        batch.addBox(framePool, lx, sillY + totalWinH - 0.03, lz, span + 0.10, 0.08, fd + 0.02, 0.4, 0.4);
      }
    } else {
      batch.addBox('plinth', lx, sillY - 0.03, lz, wallThick + 0.16, 0.08, span + 0.16, 0.4, 0.4);
      batch.addBox(framePool, lx, sillY + totalWinH * 0.5, lz - span * 0.5 + fw * 0.5, fd, totalWinH, fw, 0.4, 0.4);
      batch.addBox(framePool, lx, sillY + totalWinH * 0.5, lz + span * 0.5 - fw * 0.5, fd, totalWinH, fw, 0.4, 0.4);
      batch.addBox(framePool, lx, sillY + panelH + 0.02, lz, fd, 0.07, span - fw * 2, 0.4, 0.4);
      if (wKind === 'lengkung') {
        batch.addBox('plinth', lx, sillY + totalWinH - 0.02, lz, wallThick + 0.12, 0.26, 0.22, 0.4, 0.4);
      } else {
        batch.addBox(framePool, lx, sillY + totalWinH - 0.03, lz, fd + 0.02, 0.08, span + 0.10, 0.4, 0.4);
      }
    }

    // Main casement shutter/glass panel (slight tilt variation on abandoned windows)
    const tiltX = pr(seed * 17) > 0.74 ? (pr(seed * 29) - 0.5) * 0.18 : 0;
    dTmp.position.set(lx, sillY + panelH * 0.5, lz);
    dTmp.rotation.set(tiltX, yaw, 0);
    dTmp.scale.set(span - fw * 2, panelH / 1.65, 1);
    dTmp.updateMatrix();
    pushBucket(winPanelBuckets, `${wKind}:${pickedTone}`, dTmp.matrix.clone());

    // Alpha-cutout upper fanlight / wrought-iron scroll / stained-glass transom (zero 3D polygon bar spam!)
    dTmp.position.set(lx, sillY + panelH + bovenH * 0.5 + 0.01, lz);
    dTmp.rotation.set(0, yaw, 0);
    dTmp.scale.set(span - fw * 1.4, bovenH / 0.58, 1);
    dTmp.updateMatrix();
    pushBucket(winOverlayBuckets, wKind, dTmp.matrix.clone());
  };

  // Reusable Blueprint Colonial Door (Kupu-Kupu / Krepyak / Kaca Patri) batched + solid door leaf collider
  const queueColonialDoor = (
    lx: number, lz: number, baseY: number, isXAxis: boolean, span: number, wallThick: number, fi: number,
    dKind: ColonialDoorKind = 'krepyak', tone: ColonialTone = 'teak', hasBovenlicht = true
  ) => {
    const leafH = 2.38;
    const bovenH = hasBovenlicht ? 0.52 : 0;
    const totalH = leafH + bovenH;
    const fw = 0.09;
    const fd = wallThick + 0.07;
    const framePool = tone === 'agedCream' ? 'trim' : 'woodDark';

    if (isXAxis) {
      batch.addBox(framePool, lx - span * 0.5 + fw * 0.5, baseY + totalH * 0.5, lz, fw, totalH, fd, 0.4, 0.4);
      batch.addBox(framePool, lx + span * 0.5 - fw * 0.5, baseY + totalH * 0.5, lz, fw, totalH, fd, 0.4, 0.4);
      batch.addBox(framePool, lx, baseY + leafH + 0.02, lz, span, 0.07, fd + 0.02, 0.4, 0.4);
      if (hasBovenlicht) {
        batch.addBox(framePool, lx, baseY + totalH - 0.04, lz, span + 0.12, 0.09, fd + 0.03, 0.4, 0.4);
      }
    } else {
      batch.addBox(framePool, lx, baseY + totalH * 0.5, lz - span * 0.5 + fw * 0.5, fd, totalH, fw, 0.4, 0.4);
      batch.addBox(framePool, lx, baseY + totalH * 0.5, lz + span * 0.5 - fw * 0.5, fd, totalH, fw, 0.4, 0.4);
      batch.addBox(framePool, lx, baseY + leafH + 0.02, lz, fd + 0.02, 0.07, span, 0.4, 0.4);
      if (hasBovenlicht) {
        batch.addBox(framePool, lx, baseY + totalH - 0.04, lz, fd + 0.03, 0.09, span + 0.12, 0.4, 0.4);
      }
    }

    if (hasBovenlicht) {
      dTmp.position.set(lx, baseY + leafH + bovenH * 0.5 + 0.01, lz);
      dTmp.rotation.set(0, isXAxis ? 0 : Math.PI * 0.5, 0);
      dTmp.scale.set(span - fw * 1.4, bovenH / 0.52, 1);
      dTmp.updateMatrix();
      pushBucket(doorBovenBuckets, dKind, dTmp.matrix.clone());
    }

    const leafW = span - fw * 2;
    const swing = fi % 2 === 0 ? 1.22 : -1.22;
    const hingeX = isXAxis ? lx - leafW * 0.48 : lx;
    const hingeZ = isXAxis ? lz : lz + leafW * 0.48;
    const yaw = (isXAxis ? 0 : Math.PI * 0.5) + swing;
    const leafCX = hingeX + Math.cos(yaw) * (leafW * 0.48);
    const leafCZ = hingeZ - Math.sin(yaw) * (leafW * 0.48);
    dTmp.position.set(leafCX, baseY + leafH * 0.5, leafCZ);
    dTmp.rotation.set(0, yaw, 0);
    dTmp.scale.set(leafW, 1, 1);
    dTmp.updateMatrix();
    pushBucket(doorLeafBuckets, `${dKind}:${tone}`, dTmp.matrix.clone());
    addWorldWallCollider(
      g,
      leafCX,
      leafCZ,
      rotY + yaw,
      leafW * 0.48,
      0.06,
      'sekolah-door-leaf',
      campusBaseY + baseY - 0.35,
      campusBaseY + baseY + 2.6,
      true
    );
  };

  const addWallSpanWithWindowsAndDoors = (
    fixedCoord: number, startCoord: number, endCoord: number, isXAxis: boolean,
    feats: Array<{
      c: number;
      kind: 'win' | 'door' | 'arch';
      span?: number;
      doorKind?: ColonialDoorKind;
      winKind?: ColonialWindowKind;
      tone?: ColonialTone;
    }>,
    baseY: number, wallH: number, isExterior: boolean, thick = 0.28, flMinY?: number, flMaxY?: number
  ) => {
    const sorted = [...feats].sort((a, b) => a.c - b.c);
    const extPad = thick * 0.48;
    let cursor = startCoord - extPad;
    const finalEnd = endCoord + extPad;
    const hasDoorBoven = wallH >= 3.6;

    for (let fi = 0; fi < sorted.length; fi++) {
      const ft = sorted[fi];
      const sp = ft.span ?? (ft.kind === 'win' ? (ft.winKind === 'lengkung' ? 1.32 : ft.winKind === 'kaca-patri' ? 1.15 : 1.24) : (ft.kind === 'arch' ? 2.8 : 1.45));
      const fA = ft.c - sp * 0.5, fB = ft.c + sp * 0.5;
      if (fA > cursor + 0.03) {
        const segL = fA - cursor, segC = (cursor + fA) * 0.5;
        addSchoolWall(isXAxis ? segC : fixedCoord, isXAxis ? fixedCoord : segC, isXAxis ? segL : thick, isXAxis ? thick : segL, wallH, baseY, isExterior, true, flMinY, flMaxY);
      }
      if (ft.kind === 'win') {
        const wk = ft.winKind ?? 'krepyak';
        const topCutY = wk === 'lengkung' ? 2.94 : 2.82;
        addSchoolWall(isXAxis ? ft.c : fixedCoord, isXAxis ? fixedCoord : ft.c, isXAxis ? sp : thick, isXAxis ? thick : sp, 0.60, baseY, isExterior, true, flMinY, flMaxY);
        addSchoolWall(isXAxis ? ft.c : fixedCoord, isXAxis ? fixedCoord : ft.c, isXAxis ? sp : thick, isXAxis ? thick : sp, Math.max(0.2, wallH - topCutY), baseY + topCutY, isExterior, false);
        queueColonialWindow(isXAxis ? ft.c : fixedCoord, isXAxis ? fixedCoord : ft.c, baseY, isXAxis, sp, thick, fi + ft.c + baseY, wk, ft.tone);
      } else {
        const openH = ft.kind === 'arch' ? 3.15 : (hasDoorBoven ? 2.92 : 2.40);
        addSchoolWall(isXAxis ? ft.c : fixedCoord, isXAxis ? fixedCoord : ft.c, isXAxis ? sp : thick, isXAxis ? thick : sp, Math.max(0.2, wallH - openH), baseY + openH, isExterior, false);
        if (ft.kind === 'door') {
          const dk = ft.doorKind ?? 'krepyak';
          const dt = ft.tone ?? pickColonialTone(ft.c * 17 + fixedCoord * 13 + baseY);
          queueColonialDoor(isXAxis ? ft.c : fixedCoord, isXAxis ? fixedCoord : ft.c, baseY, isXAxis, sp, thick, fi, dk, dt, hasDoorBoven);
        }
      }
      cursor = fB;
    }
    if (finalEnd > cursor + 0.03) {
      const segL = finalEnd - cursor, segC = (cursor + finalEnd) * 0.5;
      addSchoolWall(isXAxis ? segC : fixedCoord, isXAxis ? fixedCoord : segC, isXAxis ? segL : thick, isXAxis ? thick : segL, wallH, baseY, isExterior, true, flMinY, flMaxY);
    }
  };

  // A. Build 2-Story Front Wings + Central Block (Floors 1 & 2 over Z = -4.0 .. +26.5)
  for (const [isF2, yB, wH, minY, maxY] of [
    [false, plinthH, floor1H, -999, campusBaseY + floor2Y - 0.5],
    [true, floor2Y, floor2H, campusBaseY + floor2Y - 0.4, 999]
  ] as Array<[boolean, number, number, number, number]>) {
    // Front West & East Wing Exterior Walls (Krepyak windows along side walls)
    addWallSpanWithWindowsAndDoors(
      westOuterX, isF2 ? midBackWallZ : stairSouthZ, frontWingEndZ, false,
      isF2
        ? [{ c: -1.5, kind: 'win', winKind: 'krepyak' }, { c: 9.8, kind: 'win', winKind: 'krepyak' }, { c: 16.2, kind: 'win', winKind: 'krepyak' }, { c: 22.8, kind: 'win', winKind: 'krepyak' }]
        : [{ c: 9.8, kind: 'win', winKind: 'krepyak' }, { c: 16.2, kind: 'win', winKind: 'krepyak' }, { c: 22.8, kind: 'win', winKind: 'krepyak' }],
      yB, wH, true, 0.32, minY, maxY
    );
    addWallSpanWithWindowsAndDoors(
      eastOuterX, isF2 ? midBackWallZ : stairSouthZ, frontWingEndZ, false,
      isF2
        ? [{ c: -1.5, kind: 'win', winKind: 'krepyak' }, { c: 9.8, kind: 'win', winKind: 'kaca-patri' }, { c: 16.2, kind: 'win', winKind: 'kaca-patri' }, { c: 22.8, kind: 'win', winKind: 'krepyak' }]
        : [{ c: 9.8, kind: 'win', winKind: 'kaca-patri' }, { c: 16.2, kind: 'win', winKind: 'kaca-patri' }, { c: 22.8, kind: 'win', winKind: 'krepyak' }],
      yB, wH, true, 0.32, minY, maxY
    );

    // South Front Facades of West & East Wings (Z = +26.5): Lengkung Arch Colonial Windows with keystones!
    addWallSpanWithWindowsAndDoors(
      frontWingEndZ, westOuterX, westInnerX, true,
      [{ c: -23.0, kind: 'win', winKind: 'lengkung', tone: 'colonialGreen' }, { c: -19.2, kind: 'win', winKind: 'lengkung', tone: 'colonialGreen' }],
      yB, wH, true, 0.32, minY, maxY
    );
    addWallSpanWithWindowsAndDoors(
      frontWingEndZ, eastInnerX, eastOuterX, true,
      [{ c: 19.2, kind: 'win', winKind: 'lengkung', tone: 'colonialGreen' }, { c: 23.0, kind: 'win', winKind: 'lengkung', tone: 'colonialGreen' }],
      yB, wH, true, 0.32, minY, maxY
    );

    // Courtyard Depan Arcade Inner Walls:
    // West classrooms (Kelas 1-3 F1 & Kelas 5-6/OSIS F2) -> uniform brown Krepyak doors ('krepyak', 'teak')!
    addWallSpanWithWindowsAndDoors(
      westInnerX, midSouthArcZ, frontWingEndZ, false,
      [
        { c: 8.17, kind: 'door', doorKind: 'krepyak', tone: 'teak' }, { c: 11.50, kind: 'win', winKind: 'krepyak', tone: 'teak' },
        { c: 14.83, kind: 'door', doorKind: 'krepyak', tone: 'teak' }, { c: 18.17, kind: 'win', winKind: 'krepyak', tone: 'teak' },
        { c: 21.50, kind: 'door', doorKind: 'krepyak', tone: 'teak' }, { c: 24.83, kind: 'win', winKind: 'krepyak', tone: 'teak' }
      ],
      yB, wH, false, 0.24, minY, maxY
    );
    // East classrooms (Kelas 4 / Tambahan = uniform brown 'krepyak':'teak'; Piket / Guru / Arsip = mixed Kaca-Patri / Krepyak)
    addWallSpanWithWindowsAndDoors(
      eastInnerX, midSouthArcZ, frontWingEndZ, false,
      [
        { c: 8.17, kind: 'door', doorKind: 'kaca-patri', tone: 'colonialGreen' }, { c: 11.50, kind: 'win', winKind: 'kaca-patri', tone: 'colonialGreen' }, // Guru / Kelas Tamb
        { c: 14.83, kind: 'door', doorKind: isF2 ? 'krepyak' : 'kaca-patri', tone: isF2 ? 'teak' : 'agedCream' }, { c: 18.17, kind: 'win', winKind: 'kaca-patri', tone: 'teak' }, // Piket / Arsip
        { c: 21.50, kind: 'door', doorKind: 'krepyak', tone: 'teak' }, { c: 24.83, kind: 'win', winKind: 'krepyak', tone: 'teak' } // Kelas 4 (uniform teak krepyak!)
      ],
      yB, wH, false, 0.24, minY, maxY
    );
    // Wing Room Dividers aligned to Arcade Pillar Lines (Z = +6.5, +13.17, +19.83)
    for (const wz of [midSouthArcZ, 13.17, 19.83]) {
      addSchoolWall(-21.25, wz, 9.6, 0.22, wH, yB, false, true, minY, maxY);
      addSchoolWall(21.25, wz, 9.6, 0.22, wH, yB, false, true, minY, maxY);
    }

    // Central Block South Wall facing Front North Arcade: Kupu-Kupu / Kaca Patri grand rooms!
    addWallSpanWithWindowsAndDoors(
      midFrontWallZ, -13.5, 13.5, true,
      [
        { c: -12.0, kind: 'win', winKind: 'lengkung', tone: 'teak' },
        { c: -6.0, kind: 'arch', span: 2.8 },
        { c: 0.0, kind: 'win', winKind: 'lengkung', tone: 'teak' },
        { c: 3.0, kind: 'door', span: 1.56, doorKind: 'kupu-kupu', tone: 'teak' }, // Ruang TU double raised-panel + ironwork bovenlicht!
        { c: 9.0, kind: 'door', span: 1.50, doorKind: 'kaca-patri', tone: 'colonialGreen' } // Ruang Kepala Sekolah stained glass!
      ],
      yB, wH, false, 0.24, minY, maxY
    );
    // Central Block North Wall facing Halaman Belakang (Z = -4.0): Lengkung Fanlight windows overlooking Banyan Courtyard!
    addWallSpanWithWindowsAndDoors(
      midBackWallZ, -13.5, 13.5, true,
      isF2
        ? [
            { c: -12.0, kind: 'win', winKind: 'lengkung', tone: 'colonialGreen' },
            { c: -6.0, kind: 'win', winKind: 'lengkung', tone: 'teak' },
            { c: 0.0, kind: 'win', winKind: 'lengkung', tone: 'colonialGreen' },
            { c: 4.5, kind: 'win', winKind: 'kaca-patri', tone: 'teak' },
            { c: 10.5, kind: 'win', winKind: 'kaca-patri', tone: 'colonialGreen' }
          ]
        : [
            { c: -12.0, kind: 'win', winKind: 'lengkung', tone: 'colonialGreen' },
            { c: -6.0, kind: 'arch', span: 2.8 },
            { c: 0.0, kind: 'win', winKind: 'lengkung', tone: 'colonialGreen' },
            { c: 4.5, kind: 'win', winKind: 'kaca-patri', tone: 'teak' },
            { c: 10.5, kind: 'win', winKind: 'kaca-patri', tone: 'colonialGreen' }
          ],
      yB, wH, true, 0.28, minY, maxY
    );
    // Central Block Side & Partition Doors (Kaca Patri & Kupu-Kupu for special rooms)
    addWallSpanWithWindowsAndDoors(-13.5, midBackWallZ, midFrontWallZ, false, [{ c: -1.0, kind: 'door', doorKind: 'kupu-kupu', tone: 'teak', span: 1.56 }], yB, wH, false, 0.24, minY, maxY);
    addWallSpanWithWindowsAndDoors(13.5, midBackWallZ, midFrontWallZ, false, [{ c: -1.0, kind: 'door', doorKind: 'kaca-patri', tone: 'agedCream' }], yB, wH, false, 0.24, minY, maxY);
    addWallSpanWithWindowsAndDoors(1.5, midBackWallZ, midFrontWallZ, false, [{ c: -0.2, kind: 'door', doorKind: 'kaca-patri', tone: 'teak' }], yB, wH, false, 0.20, minY, maxY);
    addWallSpanWithWindowsAndDoors(7.5, midBackWallZ, midFrontWallZ, false, [{ c: -0.2, kind: 'door', doorKind: 'kaca-patri', tone: 'colonialGreen' }], yB, wH, false, 0.20, minY, maxY);

    // Stairwell North & South Wall Enclosures + Entrance Headers along |X| = 16.5 (Z: +0.5 .. +3.5)
    // Start enclosing walls at |X|=16.85 so corridor mouth at |X|=16.5..16.85 is completely wide open without pinching Upper Flight!
    addSchoolWall(-21.42, midFrontWallZ, 9.25, 0.22, wH, yB, false, true, minY, maxY);
    addSchoolWall(21.42, midFrontWallZ, 9.25, 0.22, wH, yB, false, true, minY, maxY);
    addSchoolWall(-21.42, stairSouthZ, 9.25, 0.22, wH, yB, false, true, minY, maxY);
    addSchoolWall(21.42, stairSouthZ, 9.25, 0.22, wH, yB, false, true, minY, maxY);
    for (const sx of [-16.5, 16.5]) {
      addSchoolWall(sx, 2.0, 0.24, 3.05, Math.max(0.2, wH - 3.15), yB + 3.15, false, false);
    }

    // Close South Front Stairwell Hallway Entrance on Floor 2 & North End of Floor 2 Side Corridors (Z = -4.0)
    if (isF2) {
      // North end of Floor 2 West/East side corridors overlook Back Courtyard through framed windows
      addWallSpanWithWindowsAndDoors(midBackWallZ, westOuterX, -13.5, true, [{ c: -21.2, kind: 'win' }, { c: -15.0, kind: 'win' }], floor2Y, floor2H, true, 0.28, minY, maxY);
      addWallSpanWithWindowsAndDoors(midBackWallZ, 13.5, eastOuterX, true, [{ c: 15.0, kind: 'win' }, { c: 21.2, kind: 'win' }], floor2Y, floor2H, true, 0.28, minY, maxY);
      // Floor 2 Stairwell Guard Railings strictly along Lower Flight half (Z: +0.66..+1.92) keeping Upper Flight exit wide clear!
      for (const sSide of [-1, 1]) {
        const edgeX = sSide * 16.66;
        batch.addBox('woodDark', edgeX, floor2Y + 0.96, 1.29, 0.14, 0.08, 1.26, 0.4, 0.4);
        for (let b = 0; b <= 3; b++) {
          batch.addBox('woodDark', edgeX, floor2Y + 0.48, 0.70 + b * 0.39, 0.08, 0.92, 0.08, 0.4, 0.4);
        }
        addWorldWallCollider(g, edgeX, 1.29, rotY, 0.12, 0.62, 'sekolah-stair-guard', campusBaseY + floor2Y - 0.35, 999, true);
      }
    }
  }

  // B. Build 1-Story Rear Wings (clamped to Floor 1 maxY so Floor 1 walls NEVER block Floor 2!)
  {
    const yB = plinthH, wH = floor1H;
    const f1MinY = -999;
    const f1MaxY = campusBaseY + floor2Y - 0.5;
    // Lab IPA & Prep Room (X: -26.0..-16.5, Z: -17.5..+0.5)
    addWallSpanWithWindowsAndDoors(
      westOuterX, -17.5, stairSouthZ, false,
      [{ c: -15.0, kind: 'win' }, { c: -9.5, kind: 'win' }, { c: -4.5, kind: 'win' }],
      yB, wH, true, 0.32, f1MinY, f1MaxY
    );
    addWallSpanWithWindowsAndDoors(
      westInnerX, -17.5, stairSouthZ, false,
      [{ c: -15.81, kind: 'door' }, { c: -12.44, kind: 'win' }, { c: -9.06, kind: 'door' }, { c: -5.69, kind: 'win' }],
      yB, wH, false, 0.24, f1MinY, f1MaxY
    );
    addSchoolWall(-21.25, -17.5, 9.75, 0.28, wH, yB, true, true, f1MinY, f1MaxY);
    addWallSpanWithWindowsAndDoors(-14.125, westOuterX, westInnerX, true, [{ c: -21.0, kind: 'door' }], yB, wH, false, 0.20, f1MinY, f1MaxY);

    // Kantin, Service Room & WC (X: +16.5..+26.0, Z: -19.0..+0.5)
    addWallSpanWithWindowsAndDoors(
      eastOuterX, -19.0, stairSouthZ, false,
      [{ c: -16.2, kind: 'win' }, { c: -9.5, kind: 'win' }, { c: -4.0, kind: 'win' }],
      yB, wH, true, 0.32, f1MinY, f1MaxY
    );
    addWallSpanWithWindowsAndDoors(
      eastInnerX, -19.0, stairSouthZ, false,
      [{ c: -15.81, kind: 'door' }, { c: -12.44, kind: 'win' }, { c: -9.06, kind: 'door' }, { c: -5.69, kind: 'door' }],
      yB, wH, false, 0.24, f1MinY, f1MaxY
    );
    addSchoolWall(21.25, -19.0, 9.75, 0.28, wH, yB, true, true, f1MinY, f1MaxY);
    addSchoolWall(21.25, -7.375, 9.6, 0.20, wH, yB, false, true, f1MinY, f1MaxY);
    addWallSpanWithWindowsAndDoors(-10.75, eastInnerX, eastOuterX, true, [{ c: 20.5, kind: 'door' }], yB, wH, false, 0.20, f1MinY, f1MaxY);
    // WC Toilet Cubicles inside WC (Z: -19.0..-11.5)
    for (const wz of [-16.6, -14.2]) {
      addSchoolWall(23.6, wz, 4.4, 0.14, 2.2, yB, false, true, f1MinY, f1MaxY);
    }

    // North Back Arcade Outer Wall (Z = -20.5, X: -16.5..+16.5) opening cleanly between pillars!
    addWallSpanWithWindowsAndDoors(
      backNorthWallZ, -16.5, 16.5, true,
      [
        { c: -12.0, kind: 'door' }, // Path toward Gudang Belakang & Caretaker rooms
        { c: -6.0, kind: 'win' },
        { c: 0, kind: 'arch', span: 2.8 }, // Direct vista & path to Pintu Gerbang Belakang!
        { c: 6.0, kind: 'win' },
        { c: 12.0, kind: 'door' } // Entrance to Open Sports Court (Lapangan Olahraga)!
      ],
      yB, wH, true, 0.26, f1MinY, f1MaxY
    );
    // Short connecting closure at |X| = 16.5, Z = -20.5..-17.5
    addSchoolWall(-16.5, -19.0, 0.26, 3.2, wH, yB, true, true, f1MinY, f1MaxY);
    addSchoolWall(16.5, -19.0, 0.26, 3.2, wH, yB, true, true, f1MinY, f1MaxY);

    // Gudang Belakang / Rumah Penjaga (X: -25.0..-3.0, Z: -27.2..-21.2, 1-story height 3.4m)
    const gudH = 3.4;
    addWallSpanWithWindowsAndDoors(-21.2, -25.0, -3.0, true, [{ c: -23.0, kind: 'door' }, { c: -19.0, kind: 'win' }, { c: -14.0, kind: 'door' }, { c: -7.5, kind: 'win' }], yB, gudH, true, 0.26, f1MinY, f1MaxY);
    addWallSpanWithWindowsAndDoors(-27.2, -25.0, -3.0, true, [{ c: -23.0, kind: 'win' }, { c: -14.0, kind: 'win' }, { c: -7.5, kind: 'win' }], yB, gudH, true, 0.26, f1MinY, f1MaxY);
    addSchoolWall(-25.0, -24.2, 0.26, 6.2, gudH, yB, true, true, f1MinY, f1MaxY);
    addWallSpanWithWindowsAndDoors(-3.0, -27.2, -21.2, false, [{ c: -24.2, kind: 'door' }], yB, gudH, true, 0.26, f1MinY, f1MaxY);
    addWallSpanWithWindowsAndDoors(-21.0, -27.2, -21.2, false, [{ c: -24.2, kind: 'door' }], yB, gudH, false, 0.20, f1MinY, f1MaxY);
    addWallSpanWithWindowsAndDoors(-17.0, -27.2, -21.2, false, [{ c: -24.2, kind: 'door' }], yB, gudH, false, 0.20, f1MinY, f1MaxY);
  }

  // --- 7. Twin Solid Staircases (Zero Z-Fighting Faces, Crisp Treads & Wide Top Exit) ---
  for (const sSide of [-1, 1]) {
    const flightLen = 6.40;
    const stepCount = 10;
    const stepW = flightLen / stepCount;

    const landW = stairXMax - 23.06;
    const landCX = sSide * (23.06 + landW * 0.5);
    // Strict vertical layering on landing: floorTile (-0.08..0) strictly above stair (-0.28..-0.08)
    batch.addBox('floorTile', landCX, mezzY - 0.04, 2.00, landW, 0.08, 2.74, 0.55, 0.55);
    batch.addBox('stair', landCX, mezzY - 0.18, 2.00, landW, 0.20, 2.74, 0.4, 0.4);
    for (const lpz of [0.82, 3.18]) {
      batch.addBox('intWall', sSide * 23.22, (plinthH + mezzY - 0.28) * 0.5, lpz, 0.30, mezzY - 0.28 - plinthH, 0.30, 0.25, 0.25);
    }

    // Lower Flight (South lane Z = +1.30, rises +0.60m -> +2.55m outward to Landing)
    for (let st = 0; st < stepCount; st++) {
      const topY = plinthH + ((st + 1) / stepCount) * (mezzY - plinthH);
      const rx = sSide * (16.66 + (st + 0.5) * stepW);
      const riserTop = topY - 0.045;
      const colH = Math.max(0.05, riserTop - plinthH);
      batch.addBox('stair', rx, plinthH + colH * 0.5, 1.30, stepW - 0.004, colH, 1.24, 0.4, 0.4);
      batch.addBox('woodDark', rx, topY - 0.0225, 1.30, stepW + 0.015, 0.045, 1.26, 0.4, 0.4);
    }

    // Upper Flight (North lane Z = +2.70, rises +2.55m -> +4.54m back inward toward Floor 2)
    const upperRise = (floor2Y + 0.04) - mezzY;
    const slopeAngle = Math.atan2(upperRise, flightLen);
    const slopeLen = Math.hypot(flightLen, upperRise);
    // Soffit strictly underneath step bodies (-0.36m offset) so zero triangles intersect!
    batch.addBox(
      'stair',
      sSide * (16.66 + flightLen * 0.5),
      (mezzY + floor2Y + 0.04) * 0.5 - 0.36,
      2.70,
      slopeLen,
      0.20,
      1.22,
      0.3,
      0.3,
      0,
      0,
      -sSide * slopeAngle
    );
    for (let st = 0; st < stepCount; st++) {
      const topY = mezzY + ((st + 1) / stepCount) * upperRise;
      const rx = sSide * (23.06 - (st + 0.5) * stepW);
      const treadH = 0.045;
      const riserTop = topY - treadH;
      const riserH = 0.215;
      batch.addBox('stair', rx, riserTop - riserH * 0.5, 2.70, stepW - 0.004, riserH, 1.24, 0.4, 0.4);
      batch.addBox('woodDark', rx, topY - treadH * 0.5, 2.70, stepW + 0.015, treadH, 1.26, 0.4, 0.4);
    }

    // Center Spine Wall & Upper Handrail strictly centered at Z = +2.00 (zero contact with Z=1.30/2.70 steps!)
    batch.addBox('intWall', sSide * 19.86, plinthH + 0.65, 2.00, flightLen, 1.30, 0.14, 0.25, 0.25);
    addWorldWallCollider(g, sSide * 19.86, 2.00, rotY, flightLen * 0.5, 0.12, 'sekolah-stair-spine', -999, campusBaseY + mezzY + 0.45, true);
    batch.addBox(
      'woodDark',
      sSide * (16.66 + flightLen * 0.5),
      (mezzY + floor2Y) * 0.5 + 0.90,
      2.00,
      slopeLen,
      0.08,
      0.10,
      0.4,
      0.4,
      0,
      0,
      -sSide * slopeAngle
    );
    for (let p = 0; p <= 4; p++) {
      const frac = p / 4;
      const px = sSide * (23.06 - frac * flightLen);
      const py = mezzY + frac * upperRise;
      batch.addBox('woodDark', px, py + 0.46, 2.00, 0.07, 0.92, 0.08, 0.4, 0.4);
    }
    addWorldWallCollider(g, sSide * 19.86, 2.00, rotY, flightLen * 0.5, 0.12, 'sekolah-stair-rail-hi', campusBaseY + mezzY + 0.35, 999, true);
  }

  // --- 8. Hipped Roofs (Main 2-Story Front Block, Pediment Clock, 1-Story Back Arcades/Wings & Gudang) ---
  const buildHipRoof = (cx: number, cz: number, sw: number, sd: number, rHalfX: number, rHalfZ: number, yBase: number, peakH: number) => {
    const hw = sw * 0.5, hd = sd * 0.5;
    const rx = Math.min(hw - 0.6, rHalfX);
    const rz = Math.min(hd - 0.6, rHalfZ);
    const v = new Float32Array([
      cx - hw, yBase, cz + hd, cx + hw, yBase, cz + hd, cx + rx, yBase + peakH, cz + rz, cx - rx, yBase + peakH, cz + rz,
      cx + hw, yBase, cz - hd, cx - hw, yBase, cz - hd, cx - rx, yBase + peakH, cz - rz, cx + rx, yBase + peakH, cz - rz,
      cx - hw, yBase, cz - hd, cx - hw, yBase, cz + hd, cx - rx, yBase + peakH, cz + rz, cx - rx, yBase + peakH, cz - rz,
      cx + hw, yBase, cz + hd, cx + hw, yBase, cz - hd, cx + rx, yBase + peakH, cz - rz, cx + rx, yBase + peakH, cz + rz
    ]);
    const uv = new Float32Array([
      0, 0, 8, 0, 6, 3, 2, 3,
      0, 0, 8, 0, 6, 3, 2, 3,
      0, 0, 6, 0, 4, 3, 2, 3,
      0, 0, 6, 0, 4, 3, 2, 3
    ]);
    const idx = [
      0, 1, 2, 0, 2, 3,
      4, 5, 6, 4, 6, 7,
      8, 9, 10, 8, 10, 11,
      12, 13, 14, 12, 14, 15
    ];
    const rGeo = new T.BufferGeometry();
    rGeo.setAttribute('position', new T.BufferAttribute(v, 3));
    rGeo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    rGeo.setIndex(idx);
    rGeo.computeVertexNormals();
    const rMesh = new T.Mesh(rGeo, pbr.roofMat);
    rMesh.castShadow = true;
    g.add(rMesh);

    if (rx >= 0.4) {
      for (const fx of [cx - rx, cx + rx]) {
        const fin = new T.Mesh(new T.ConeGeometry(0.24, 0.85, 4), pbr.trimMat);
        fin.position.set(fx, yBase + peakH + 0.40, cz);
        fin.rotation.y = Math.PI * 0.25;
        fin.userData.noCastShadow = true;
        g.add(fin);
      }
    }
  };

  const roofBaseY = floor2Y + floor2H - 0.12;
  const roofRise = roofPeakY - roofBaseY;
  // Main 2-story roofs (Central + Front Wings)
  buildHipRoof(0, 1.25, 53.6, 12.2, 20.0, 0, roofBaseY, roofRise);
  buildHipRoof(-19.75, 16.5, 13.8, 21.4, 0, 7.2, roofBaseY, roofRise * 0.78);
  buildHipRoof(19.75, 16.5, 13.8, 21.4, 0, 7.2, roofBaseY, roofRise * 0.78);

  // 1-Story Back Wing & Back Arcade Roofs (strictly kept North of Z = -4.18 so NO roof pokes inside Floor 2!)
  const lowRoofY = 4.30;
  buildHipRoof(-19.75, -10.95, 13.6, 13.5, 0, 4.8, lowRoofY, 2.45); // West Back Arcade + Lab IPA
  buildHipRoof(19.75, -11.70, 13.6, 15.0, 0, 5.4, lowRoofY, 2.45);  // East Back Arcade + Kantin/WC
  buildHipRoof(0, -19.0, 34.4, 4.4, 14.2, 0, lowRoofY, 1.65);      // North Back Arcade Corridor
  buildHipRoof(-14.0, -24.2, 23.2, 7.2, 8.6, 0, plinthH + 3.35, 1.95); // Gudang Belakang / Rumah Penjaga

  // Grand Clock Pediment above Front Arcade (Z = +6.5)
  {
    const pedW = 14.4, pedH = 4.35;
    const pedShape = new T.Shape();
    pedShape.moveTo(-pedW * 0.5, 0);
    pedShape.lineTo(pedW * 0.5, 0);
    pedShape.lineTo(0, pedH);
    pedShape.closePath();
    const pedGeo = new T.ExtrudeGeometry(pedShape, { depth: 0.65, bevelEnabled: false });
    pedGeo.translate(0, 0, -0.32);
    const pedMesh = new T.Mesh(pedGeo, pbr.extWallMat);
    pedMesh.position.set(0, roofBaseY + 0.05, midSouthArcZ + 0.15);
    pedMesh.userData.noCastShadow = true;
    g.add(pedMesh);

    batch.addBox('trim', 0, roofBaseY + 0.14, midSouthArcZ + 0.22, pedW + 0.7, 0.28, 0.85, 0.4, 0.4);
    const clockMesh = new T.Mesh(new T.CylinderGeometry(1.15, 1.15, 0.22, 20), pbr.clockFaceMat);
    clockMesh.rotation.x = Math.PI * 0.5;
    clockMesh.position.set(0, roofBaseY + 1.85, midSouthArcZ + 0.54);
    clockMesh.userData.noCastShadow = true;
    const nokTop = new T.Mesh(new T.ConeGeometry(0.32, 1.05, 4), pbr.trimMat);
    nokTop.position.set(0, roofBaseY + pedH + 0.52, midSouthArcZ + 0.15);
    nokTop.rotation.y = Math.PI * 0.25;
    nokTop.userData.noCastShadow = true;
    g.add(clockMesh, nokTop);

    for (const dx of [-13.0, 13.0]) {
      batch.addBox('trim', dx, roofBaseY + 2.2, 4.6, 2.1, 1.25, 1.6, 0.4, 0.4);
    }
  }

  // --- 9. Room Furniture & Mission Pickups (Piket Key + TU Archive + Lab IPA / Kantin / Gudang Props) ---
  const addStaticFurn = (pool: string, lx: number, lz: number, w: number, h: number, d: number, baseY = plinthH, flMinY?: number, flMaxY?: number) => {
    batch.addBox(pool, lx, baseY + h * 0.5, lz, w, h, d, 0.4, 0.4);
    addWorldWallCollider(g, lx, lz, rotY, w * 0.5, d * 0.5, 'sekolah-furn', flMinY ?? -999, flMaxY ?? 999, true);
  };

  const addColonialDeskFurn = (
    lx: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    variant: 'desk' | 'dining' = 'desk',
    addProps = true,
    baseY = plinthH,
    flMinY?: number,
    flMaxY?: number
  ) => {
    const tbl = createColonialTable(T, { width: w, depth: d, height: h, variant, addProps });
    tbl.position.set(lx, baseY, lz);
    g.add(tbl);
    addWorldWallCollider(g, lx, lz, rotY, w * 0.5, d * 0.5, 'sekolah-furn', flMinY ?? -999, flMaxY ?? 999, true);
  };

  // Floor 1: Ruang Piket (East wing X=+21.4, Z=+16.5), Ruang TU (Central X=+4.5, Z=-2.8)
  const piketDeskX = 21.4, piketDeskZ = 16.5;
  addColonialDeskFurn(piketDeskX, piketDeskZ, 1.6, 0.78, 0.90, 'desk', true, plinthH, -999, campusBaseY + floor2Y - 0.5);
  const tuCabX = 4.5, tuCabZ = -2.8;
  addStaticFurn('cabinet', tuCabX, tuCabZ, 1.9, 2.2, 0.72, plinthH, -999, campusBaseY + floor2Y - 0.5);
  addColonialDeskFurn(4.5, 0.2, 1.6, 0.76, 0.90, 'desk', true, plinthH, -999, campusBaseY + floor2Y - 0.5); // TU desk
  addColonialDeskFurn(10.6, -1.8, 1.7, 0.78, 0.95, 'desk', true, plinthH, -999, campusBaseY + floor2Y - 0.5); // Kepsek desk
  // Side Aula podium/benches flanking North exit (leaving X=-8.8..-3.2 completely clear to Halaman Belakang!)
  addStaticFurn('woodDark', -11.0, -2.4, 2.8, 0.48, 1.8, plinthH, -999, campusBaseY + floor2Y - 0.5);
  addStaticFurn('woodDark', -1.0, -2.4, 2.8, 0.48, 1.8, plinthH, -999, campusBaseY + floor2Y - 0.5);
  addColonialDeskFurn(21.2, 9.8, 4.2, 0.78, 1.1, 'dining', true, plinthH, -999, campusBaseY + floor2Y - 0.5); // Ruang Guru table
  // Rear Wings: Lab IPA benches, Kantin counter, Gudang crates
  addColonialDeskFurn(-22.2, -5.8, 3.8, 0.88, 1.0, 'dining', false, plinthH, -999, campusBaseY + floor2Y - 0.5);
  addColonialDeskFurn(-22.2, -9.2, 3.8, 0.88, 1.0, 'dining', false, plinthH, -999, campusBaseY + floor2Y - 0.5);
  addStaticFurn('plinth', 20.6, -4.5, 4.2, 0.92, 0.85, plinthH, -999, campusBaseY + floor2Y - 0.5);
  addStaticFurn('woodDark', -11.5, -25.8, 2.4, 1.6, 0.85, plinthH, -999, campusBaseY + floor2Y - 0.5);

  // Floor 2: Perpustakaan (above Aula) & Aula Atas / Guru 2
  for (const bx of [-10.0, -6.0, -2.0]) {
    const shelf = new T.Mesh(new T.BoxGeometry(0.55, 2.4, 3.6), pbr.bookshelfMat);
    shelf.position.set(bx, floor2Y + 1.2, -1.2);
    shelf.userData.noCastShadow = true;
    g.add(shelf);
    addWorldWallCollider(g, bx, -1.2, rotY, 0.28, 1.8, 'sekolah-furn', campusBaseY + floor2Y - 0.4, 999, true);
    addStaticFurn('woodLight', bx, 1.6, 1.6, 0.76, 0.95, floor2Y, campusBaseY + floor2Y - 0.4, 999);
  }

  if (options.spawnKeyMesh) {
    options.spawnKeyMesh.position.set(piketDeskX, plinthH + 0.84, piketDeskZ);
    g.add(options.spawnKeyMesh);
  }

  // --- 10. Flush Batched Static Geometries & InstancedMeshes ---
  batch.flush(T, g, 'extWall', pbr.extWallMat, { castShadow: true, receiveShadow: true });
  batch.flush(T, g, 'intWall', pbr.intWallMat, { castShadow: false, receiveShadow: true });
  batch.flush(T, g, 'brickWall', pbr.brickWallMat, { castShadow: true, receiveShadow: true });
  batch.flush(T, g, 'plinth', pbr.plinthMat, { castShadow: false, receiveShadow: true });
  batch.flush(T, g, 'trim', pbr.trimMat, { castShadow: false, receiveShadow: true });
  batch.flush(T, g, 'floorTile', pbr.floorTileMat, { castShadow: false, receiveShadow: true });
  batch.flush(T, g, 'ceiling', pbr.ceilingMat, { castShadow: false, receiveShadow: true });
  batch.flush(T, g, 'stair', pbr.stairMat, { castShadow: false, receiveShadow: true });
  batch.flush(T, g, 'woodDark', pbr.woodDarkMat, { castShadow: false, receiveShadow: true });
  batch.flush(T, g, 'woodLight', pbr.woodLightMat, { castShadow: false, receiveShadow: true });
  batch.flush(T, g, 'cabinet', pbr.cabinetMat, { castShadow: false, receiveShadow: true });
  batch.flush(T, g, 'iron', pbr.ironMat, { castShadow: false, receiveShadow: true });

  const flushInstanced = (geo: THREE.BufferGeometry, mat: THREE.Material, list: THREE.Matrix4[], noCastShadow = false) => {
    if (list.length === 0) return;
    const im = new T.InstancedMesh(geo, mat, list.length);
    for (let i = 0; i < list.length; i++) im.setMatrixAt(i, list[i]);
    im.instanceMatrix.needsUpdate = true;
    im.receiveShadow = true;
    if (noCastShadow) im.userData.noCastShadow = true;
    g.add(im);
  };

  flushInstanced(new T.BoxGeometry(0.46, 1.0, 0.46), pbr.extWallMat, pillarMatrices, false);
  flushInstanced(archGeo, pbr.extWallMat, archMatrices, false);
  flushInstanced(new T.BoxGeometry(0.11, 0.90, 0.11), pbr.trimMat, railSpindleMatrices, true);
  for (const [key, matsList] of doorLeafBuckets.entries()) {
    flushInstanced(new T.BoxGeometry(1.0, 2.36, 0.07), portalMats.doorLeafMats[key], matsList, true);
  }
  for (const [dk, matsList] of doorBovenBuckets.entries()) {
    flushInstanced(new T.PlaneGeometry(1.0, 0.50), portalMats.doorBovenMats[dk], matsList, true);
  }
  for (const [key, matsList] of winPanelBuckets.entries()) {
    flushInstanced(new T.BoxGeometry(1.0, 1.64, 0.07), portalMats.winPanelMats[key], matsList, true);
  }
  for (const [wk, matsList] of winOverlayBuckets.entries()) {
    flushInstanced(new T.PlaneGeometry(1.0, 0.58), portalMats.winOverlayMats[wk], matsList, true);
  }
  flushInstanced(new T.CylinderGeometry(0.025, 0.025, 1.12, 6), pbr.ironMat, ironBarMatrices, true);

  // --- 11. Dynamic Classroom Props & Overgrown Ilalang Foliage (Sports Field & Courtyard Borders) ---
  const props: DynamicSchoolProp[] = [];
  const spawnDeskOrChair = (lx: number, lz: number, baseY: number, floorLevel: 0 | 1 | 2, isChair: boolean, preTilted: boolean, preRot: number) => {
    const grp = new T.Group();
    grp.position.set(lx, baseY, lz);
    grp.rotation.y = preRot;
    const pivot = new T.Group();
    if (isChair) {
      const seat = new T.Mesh(new T.BoxGeometry(0.42, 0.05, 0.42), pbr.woodLightMat);
      seat.position.y = 0.42; seat.userData.noCastShadow = true;
      const back = new T.Mesh(new T.BoxGeometry(0.42, 0.44, 0.05), pbr.woodLightMat);
      back.position.set(0, 0.64, -0.19); back.userData.noCastShadow = true;
      pivot.add(seat, back);
    } else {
      const top = new T.Mesh(new T.BoxGeometry(1.15, 0.06, 0.58), pbr.woodLightMat);
      top.position.y = 0.72; top.userData.noCastShadow = true;
      pivot.add(top);
    }
    const tipAng = preTilted ? 1.45 : 0;
    pivot.rotation.x = tipAng;
    pivot.position.y = preTilted ? 0.22 : 0;
    grp.add(pivot);
    g.add(grp);
    props.push({
      lx, lz, baseY, halfR: isChair ? 0.34 : 0.60, rotY: preRot,
      vx: 0, vz: 0, vRot: 0, tipAngle: tipAng, tipTarget: tipAng, tipSpeed: 0, tipDir: 1,
      rollAngle: 0, canRoll: false, floorLevel, clattered: preTilted, mesh: grp
    });
  };
  [
    [-21.2, 23.0, false, false, 0.15], [-20.0, 16.5, false, true, -0.4], [-21.2, 9.8, false, false, 0.2],
    [21.2, 23.0, true, true, 0.8], [-21.2, -10.5, false, false, -0.2], [20.8, -1.5, true, false, 0.4]
  ].forEach(([lx, lz, ch, f, r]) => spawnDeskOrChair(lx as number, lz as number, plinthH, 1, ch as boolean, f as boolean, r as number));
  [
    [-21.2, 22.8, false, false, 0.12], [-20.5, 16.2, true, true, -0.7], [21.0, 9.8, false, false, 0.25]
  ].forEach(([lx, lz, ch, f, r]) => spawnDeskOrChair(lx as number, lz as number, floor2Y, 2, ch as boolean, f as boolean, r as number));

  // Wild weeds / ilalang in Open Sports Court, Back Courtyard corners & perimeter (realistic curved alpha grass tufts!)
  const weedSpots: any[] = [];
  for (let i = 0; i < 110; i++) {
    const isSports = i < 55;
    const gx = isSports ? (2.2 + pr(i * 19 + 3) * 22.2) : ((pr(i * 23 + 7) - 0.5) * 48);
    const gz = isSports ? (-27.3 + pr(i * 37 + 5) * 6.2) : (-19.5 + pr(i * 41 + 11) * 46);
    if (!isSports && Math.abs(gx) < 11.2 && gz > 8 && gz < 25) continue;
    if (!isSports && Math.hypot(gx - banyanX, gz - banyanZ) < 4.5) continue;
    // Skip paved interior tiles (inside Front/Rear buildings or North Arcade)
    if (!isSports && Math.abs(gx) > 13.0 && gz > -18.5 && gz < 26.5) continue;
    weedSpots.push({ x: gx, y: 0.18, z: gz, rotY: pr(i * 13) * Math.PI * 2, sx: 0.85, sy: isSports ? 0.95 : 0.62, sz: 0.85, tint: 0.85 + pr(i * 29) * 0.25 });
  }
  spawnRealisticGrassField(T, g, weedSpots);

  registerCarOnlyBox(g, 0, 0, rotY, 26.8, 28.8, 'sekolah-car-hull');
  const gateGlow = new T.Vector3(0, 3.8, frontGateZ - 1.0).applyMatrix4(g.matrixWorld);
  registerWarmLight(gateGlow.x, gateGlow.y, gateGlow.z, 0xfdba74, 0.16, 10);

  // --- 12. Multi-Story Floor Evaluation, Stair Climbing & Mood Hooks ---
  let smoothedDark = 0;
  let targetInside = false;
  let lastFootAt = 0;
  let enterHintShown = false;

  const isInsideFloor2Footprint = (lx: number, lz: number) => {
    const inCen = Math.abs(lx) <= 26.2 && lz >= -4.2 && lz <= 6.7;
    const inW = lx >= -26.2 && lx <= -13.2 && lz > 6.7 && lz <= 26.7;
    const inE = lx >= 13.2 && lx <= 26.2 && lz > 6.7 && lz <= 26.7;
    return inCen || inW || inE;
  };

  const isInsideRoofedFloor1 = (lx: number, lz: number) => {
    if (isInsideFloor2Footprint(lx, lz)) return true;
    // West & East Back Arcades + Rear Labs/Kantin/WC (Z: -17.5..-4.2 / -19.0..-4.2)
    if (lx >= -26.2 && lx <= -13.2 && lz >= -17.7 && lz < -4.2) return true;
    if (lx >= 13.2 && lx <= 26.2 && lz >= -19.2 && lz < -4.2) return true;
    // North Back Arcade Corridor (Z: -20.7..-17.3, X: -16.7..+16.7)
    if (Math.abs(lx) <= 16.7 && lz >= -20.7 && lz <= -17.3) return true;
    // Gudang Belakang / Rumah Penjaga (X: -25.2..-2.8, Z: -27.4..-21.0)
    if (lx >= -25.2 && lx <= -2.8 && lz >= -27.4 && lz <= -21.0) return true;
    return false;
  };

  const evalFloorY = (wx: number, wz: number, curY: number): number | null => {
    const [lx, lz] = worldToLocalXZ(wx, wz);
    const relY = curY - campusBaseY;

    // Ground courtyard steps (Front, Back North Arcade, Aula North Step, Rear Exit, West/East Arcade stairs)
    if (Math.abs(lx) <= 3.3 && lz >= midSouthArcZ && lz <= midSouthArcZ + 1.45) {
      return campusBaseY + Math.max(0, Math.min(1, (midSouthArcZ + 1.45 - lz) / 1.45)) * plinthH;
    }
    if (Math.abs(lx + 6.0) <= 2.3 && lz <= midBackWallZ && lz >= midBackWallZ - 1.45) {
      return campusBaseY + Math.max(0, Math.min(1, (lz - (midBackWallZ - 1.45)) / 1.45)) * plinthH;
    }
    if (Math.abs(lx) <= 2.9 && lz >= backArcadeZ && lz <= backArcadeZ + 1.45) {
      return campusBaseY + Math.max(0, Math.min(1, (backArcadeZ + 1.45 - lz) / 1.45)) * plinthH;
    }
    if (Math.abs(lx) <= 1.8 && lz <= backNorthWallZ && lz >= backNorthWallZ - 1.45) {
      return campusBaseY + Math.max(0, Math.min(1, (lz - (backNorthWallZ - 1.45)) / 1.45)) * plinthH;
    }
    if (Math.abs(lx + 14.0) <= 1.6 && lz <= -20.5 && lz >= -21.95) {
      return campusBaseY + Math.max(0, Math.min(1, (lz + 21.95) / 1.45)) * plinthH;
    }
    for (const cyStep of [17.25, -10.8]) {
      if (Math.abs(lz - cyStep) <= 2.5 && Math.abs(lx) >= 12.1 && Math.abs(lx) <= 13.55) {
        return campusBaseY + Math.max(0, Math.min(1, (Math.abs(lx) - 12.1) / 1.45)) * plinthH;
      }
    }

    lastFootAt = 0.25;
    targetInside = isInsideRoofedFloor1(lx, lz);
    if (!targetInside) return null;

    // Twin Staircases inside |X|: 16.55..25.85, Z: +0.60..+3.40
    const ax = Math.abs(lx);
    if (ax >= 16.55 && ax <= 25.85 && lz >= 0.60 && lz <= 3.40) {
      if (ax >= 23.02) return campusBaseY + mezzY;
      // Lower flight (South lane Z <= 2.00)
      if (lz <= 2.00 && relY < mezzY + 1.05) {
        const t = Math.max(0, Math.min(1, (ax - 16.66) / 6.40));
        return campusBaseY + plinthH + t * (mezzY - plinthH);
      }
      // Upper flight (North lane Z > 2.00)
      if (lz > 2.00 && relY >= plinthH + 1.2) {
        const t = Math.max(0, Math.min(1, (23.06 - ax) / 6.40));
        return campusBaseY + mezzY + t * ((floor2Y + 0.04) - mezzY);
      }
    }

    if (relY >= floor2Y - 1.15 && isInsideFloor2Footprint(lx, lz)) {
      return campusBaseY + floor2Y + 0.04;
    }
    return campusBaseY + plinthH + 0.04;
  };

  const resolveProps = (nx: number, nz: number, curY: number, rad: number): [number, number] => {
    let [lx, lz] = worldToLocalXZ(nx, nz);
    const inFoot = isInsideRoofedFloor1(lx, lz);
    const playerFloor: 0 | 1 | 2 = (curY - campusBaseY) >= floor2Y - 1.15 ? 2 : (inFoot ? 1 : 0);
    let moved = false;
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      if (p.floorLevel !== playerFloor) continue;
      const dx = lx - p.lx, dz = lz - p.lz;
      const minD = rad + p.halfR;
      const dist = Math.hypot(dx, dz);
      if (dist < minD && dist > 0.0001) {
        const ux = dx / dist, uz = dz / dist;
        const overlap = minD - dist;
        lx += ux * overlap * 0.35;
        lz += uz * overlap * 0.35;
        p.lx -= ux * overlap * 0.65;
        p.lz -= uz * overlap * 0.65;
        p.vx -= ux * 3.0;
        p.vz -= uz * 3.0;
        if (!p.clattered && overlap > 0.012) {
          p.clattered = true;
          p.tipTarget = 1.45;
          p.tipDir = ux >= 0 ? 1 : -1;
          sound.playNoiseTrap(false);
        }
        moved = true;
      }
    }
    return moved ? localToWorldXZ(lx, lz) : [nx, nz];
  };

  const updatePropsAndMood = (dt: number) => {
    if (lastFootAt > 0) lastFootAt = Math.max(0, lastFootAt - dt);
    else targetInside = false;

    const targetDark = targetInside ? 0.90 : 0;
    if (targetInside && !enterHintShown) {
      enterHintShown = true;
      showToast('🔦 Memasuki Sekolah Kolonial 1938 (52×56m) — Ruang Piket, TU & Halaman Belakang!');
      showSubtitle('Pengemudi', '"Sekolah ini lebih luas dari dugaan... Cari kunci di Ruang Piket sayap timur, lalu periksa Arsip TU."', null, 4.8);
    }
    smoothedDark += (targetDark - smoothedDark) * Math.min(1, Math.max(0.016, dt) * 4.5);
    setIndoorDarkness(smoothedDark);

    if (dt <= 0) return;
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      if (Math.hypot(p.vx, p.vz) > 0.01) {
        p.lx += p.vx * dt; p.lz += p.vz * dt;
        const damp = Math.exp(-dt * 6.5);
        p.vx *= damp; p.vz *= damp;
        const [wx, wz] = localToWorldXZ(p.lx, p.lz);
        const [rx, rz] = resolveWalkBoxes(wx, wz, p.halfR, false, campusBaseY + p.baseY + 0.1);
        if (rx !== wx || rz !== wz) {
          const [nlx, nlz] = worldToLocalXZ(rx, rz);
          p.lx = nlx; p.lz = nlz;
          p.vx *= -0.35; p.vz *= -0.35;
        }
      }
      if (Math.abs(p.tipTarget - p.tipAngle) > 0.01) {
        p.tipAngle += (p.tipTarget - p.tipAngle) * Math.min(1, dt * 8.0);
        const piv = p.mesh.children[0];
        if (piv) {
          piv.rotation.x = p.tipAngle * p.tipDir;
          piv.position.y = Math.min(0.22, Math.abs(p.tipAngle) * 0.16);
        }
      }
      p.mesh.position.set(p.lx, p.baseY, p.lz);
    }
  };

  const toSpot = (lx: number, ly: number, lz: number, label: string): SekolahRoomSpot => {
    const [wx, wz] = localToWorldXZ(lx, lz);
    return { x: wx, y: campusBaseY + ly, z: wz, label };
  };

  const patrolPoints: Array<[number, number, number]> = [
    [-6, 0.25, 20.0],
    [6, 0.25, 20.0],
    [0, plinthH, 5.0],
    [-15.0, plinthH, 12.0],
    [15.0, plinthH, 12.0],
    [-6.0, plinthH, -0.5],
    [-15.0, plinthH, -10.8],
    [15.0, plinthH, -10.8],
    [-6.5, 0.25, -13.5],
    [6.5, 0.25, -13.5],
    [0, plinthH, -19.0],
    [12.0, 0.25, -24.0]
  ];

  return {
    group: g,
    plinthH,
    floor2Y,
    mezzY,
    evalFloorY,
    resolveProps,
    updatePropsAndMood,
    patrolPoints,
    spots: {
      keyDesk: toSpot(piketDeskX, plinthH + 0.84, piketDeskZ, 'Meja Ruang Piket (Kunci TU)'),
      tuArchive: toSpot(tuCabX, plinthH + 1.0, tuCabZ, 'Lemari Arsip Ruang TU'),
      courtyardCenter: toSpot(0, 0.25, 17.25, 'Halaman Upacara Depan'),
      oldWell: toSpot(wellX, 0.25, wellZ, 'Sumur Tua Sudut Barat Laut'),
      banyanTree: toSpot(banyanX, 0.25, banyanZ, 'Pohon Beringin Tua Halaman Belakang'),
      backGate: toSpot(0, 0.25, farNorthWallZ, 'Pintu Gerbang Belakang (Jalur Kabur)')
    }
  };
}
