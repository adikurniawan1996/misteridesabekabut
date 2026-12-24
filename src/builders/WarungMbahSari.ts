import * as THREE from 'three';
import { createContactShadowMesh, enableHierarchyShadows, fbm2D, mulberry32 } from '../core/textures';
import { spawnRealisticBanyanTree } from '../assets/environment/realistic-foliage';

export interface WarungCollider {
  cx: number;
  cz: number;
  hx: number;
  hz: number;
  minY: number;
  maxY: number;
  tag: string;
  carSolid: boolean;
}

export interface WarungMbahSariOptions {
  /** Include the old Banyan tree + circular mossy river-stone ring on the right side (default true). */
  includeBanyanTree?: boolean;
  /** Include the roadside dirt/gravel parking apron pad in front (default true). */
  includeParkingPad?: boolean;
  /** Attach real short-range THREE.PointLight(s) to hanging lanterns (default false to use pooled lights). */
  includePointLights?: boolean;
  /** Custom main signboard title (default 'WARUNG MBAH SARI'). */
  signTitle?: string;
  /** Custom signboard subtitle (default 'KOPI & BENSIN ECERAN'). */
  signSubtitle?: string;
  /** Deep foundation skirt below local Y=0 for sloped hills (default 0.9m). */
  foundationSkirtDepth?: number;
  /** Optional callback to register each local AABB collider into world physics. */
  onRegisterCollider?: (c: WarungCollider) => void;
}

export interface WarungMbahSariResult {
  group: THREE.Group;
  colliders: WarungCollider[];
  /** Local coordinates inside `group` (+Z is front facing the road). */
  spots: {
    mbahSari: { x: number; y: number; z: number; rotY: number };
    rakaEnd: { x: number; y: number; z: number; rotY: number };
    banner: { x: number; y: number; z: number; rotY: number };
    lanterns: Array<{ x: number; y: number; z: number }>;
    fuelRack: { x: number; y: number; z: number };
    banyanBase: { x: number; y: number; z: number; radius: number };
    signAnchor: { x: number; y: number; z: number };
  };
  dimensions: {
    width: number;
    depth: number;
    plinthHeight: number;
    eaveHeight: number;
    ridgeHeight: number;
  };
  stats: {
    fuelBottleCount: number;
    firewoodLogCount: number;
    banyanStoneCount: number;
    colliderCount: number;
  };
  /** Hinged interactive door for Ruang Pelayanan (wire into colonialDoors / interactables). */
  door: {
    pivot: THREE.Group;
    localPos: { x: number; y: number; z: number };
    halfW: number;
    openAngle: number;
    label: string;
  };
  /** Small flicker update helper for hanging teplok lamps & hearth ember glow. */
  update: (timeSec: number) => void;
}

interface WarungTexCache {
  gedek: THREE.CanvasTexture;
  darkPlank: THREE.CanvasTexture;
  clayRoof: THREE.CanvasTexture;
  riverStone: THREE.CanvasTexture;
  dirtFloor: THREE.CanvasTexture;
  teakWood: THREE.CanvasTexture;
  hearthEmber: THREE.CanvasTexture;
}

let cachedWarungTex: WarungTexCache | null = null;

function ensureWarungTextures(T: typeof THREE): WarungTexCache {
  if (cachedWarungTex) return cachedWarungTex;

  const mkCanvas = (w: number, h: number) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  const mkTex = (c: HTMLCanvasElement, rx = 1, ry = 1) => {
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    t.wrapS = T.RepeatWrapping;
    t.wrapT = T.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  };

  const rand = mulberry32(19340921);

  // 1. Anyaman Bambu / Gedek Jawa Kuno (matte dusty ochre-brown woven bamboo)
  const gc = mkCanvas(256, 256);
  const gctx = gc.getContext('2d')!;
  gctx.fillStyle = '#241c13';
  gctx.fillRect(0, 0, 256, 256);
  const step = 16;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const horiz = ((x / step) + (y / step)) % 2 === 0;
      const n = Math.floor(rand() * 18) - 9;
      const rr = 96 + n;
      const gg = 79 + Math.floor(n * 0.85);
      const bb = 54 + Math.floor(n * 0.7);
      if (horiz) {
        const grad = gctx.createLinearGradient(x, y, x, y + step);
        grad.addColorStop(0, `rgb(${rr - 24},${gg - 20},${bb - 15})`);
        grad.addColorStop(0.45, `rgb(${rr + 6},${gg + 5},${bb + 2})`);
        grad.addColorStop(1, `rgb(${rr - 30},${gg - 24},${bb - 18})`);
        gctx.fillStyle = grad;
        gctx.fillRect(x, y + 1, step, step - 2);
      } else {
        const grad = gctx.createLinearGradient(x, y, x + step, y);
        grad.addColorStop(0, `rgb(${rr - 28},${gg - 22},${bb - 17})`);
        grad.addColorStop(0.5, `rgb(${rr + 2},${gg + 1},${bb - 2})`);
        grad.addColorStop(1, `rgb(${rr - 32},${gg - 26},${bb - 20})`);
        gctx.fillStyle = grad;
        gctx.fillRect(x + 1, y, step - 2, step);
      }
    }
  }
  // Damp mildew/soot grime gradient toward bottom edge
  const gGrime = gctx.createLinearGradient(0, 140, 0, 256);
  gGrime.addColorStop(0, 'rgba(18,22,15,0)');
  gGrime.addColorStop(1, 'rgba(18,22,15,0.58)');
  gctx.fillStyle = gGrime;
  gctx.fillRect(0, 140, 256, 116);
  for (let i = 0; i < 24; i++) {
    gctx.fillStyle = 'rgba(16,14,10,0.22)';
    gctx.beginPath();
    gctx.arc(rand() * 256, rand() * 256, 10 + rand() * 26, 0, Math.PI * 2);
    gctx.fill();
  }

  // 2. Papan Kayu Lapuk Gelap (weathered horizontal plank siding)
  const pc = mkCanvas(256, 256);
  const pctx = pc.getContext('2d')!;
  pctx.fillStyle = '#1b140e';
  pctx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const py = r * rh;
    const tone = 44 + Math.floor(rand() * 18);
    pctx.fillStyle = `rgb(${tone + 14},${tone + 4},${tone - 6})`;
    pctx.fillRect(0, py + 1, 256, rh - 2);
    for (let g = 0; g < 14; g++) {
      pctx.fillStyle = g % 2 === 0 ? 'rgba(14,10,7,0.34)' : 'rgba(92,74,56,0.14)';
      pctx.fillRect(rand() * 256, py + 2 + rand() * (rh - 5), 24 + rand() * 72, 1.5);
    }
    pctx.fillStyle = '#0e0a07';
    pctx.fillRect(0, py + rh - 2, 256, 2);
  }

  // 3. Genteng Tanah Liat Kuno Berlumut (aged clay tile roof #4a3326 + dark moss)
  const rc = mkCanvas(256, 256);
  const rctx = rc.getContext('2d')!;
  rctx.fillStyle = '#261912';
  rctx.fillRect(0, 0, 256, 256);
  const tCols = 10;
  const tRows = 9;
  const tw = 256 / tCols;
  const th = 256 / tRows;
  for (let r = 0; r < tRows; r++) {
    for (let c = 0; c < tCols; c++) {
      const x0 = c * tw;
      const y0 = r * th;
      const v = Math.floor(rand() * 20) - 10;
      const rr = Math.max(24, 76 + v);
      const gg = Math.max(18, 52 + Math.floor(v * 0.7));
      const bb = Math.max(14, 38 + Math.floor(v * 0.5));
      const tg = rctx.createLinearGradient(x0, y0, x0 + tw, y0);
      tg.addColorStop(0, `rgb(${rr - 16},${gg - 12},${bb - 9})`);
      tg.addColorStop(0.45, `rgb(${rr + 6},${gg + 4},${bb + 2})`);
      tg.addColorStop(1, `rgb(${rr - 20},${gg - 14},${bb - 10})`);
      rctx.fillStyle = tg;
      rctx.fillRect(x0 + 1, y0 + 1, tw - 2, th - 3);
      rctx.fillStyle = '#18100c';
      rctx.fillRect(x0, y0 + th - 3, tw, 3);
    }
  }
  for (let m = 0; m < 36; m++) {
    const mx = rand() * 256, my = rand() * 256, mr = 8 + rand() * 24;
    const mg = rctx.createRadialGradient(mx, my, 0, mx, my, mr);
    mg.addColorStop(0, m % 3 === 0 ? 'rgba(30,38,22,0.48)' : 'rgba(14,12,10,0.40)');
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    rctx.fillStyle = mg;
    rctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
  }

  // 4. Pondasi Batu Kali Rendah Berlumut (seamless river-stone foundation)
  const sc = mkCanvas(256, 256);
  const sctx = sc.getContext('2d')!;
  sctx.fillStyle = '#4e4d45';
  sctx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) {
    const yMid = (r + 0.5) * 64;
    let cx = (r % 2) * 26 - 10;
    while (cx < 270) {
      const rw = 42 + rand() * 24;
      const rhStone = 44 + rand() * 10;
      const shade = 36 + Math.floor(rand() * 28);
      const drawPoly = (ox: number) => {
        sctx.beginPath();
        for (let k = 0; k < 7; k++) {
          const ang = (k / 7) * Math.PI * 2;
          const rx = rw * (0.40 + rand() * 0.08);
          const ry = rhStone * (0.40 + rand() * 0.08);
          if (k === 0) sctx.moveTo(cx + ox + Math.cos(ang) * rx, yMid + Math.sin(ang) * ry);
          else sctx.lineTo(cx + ox + Math.cos(ang) * rx, yMid + Math.sin(ang) * ry);
        }
        sctx.closePath();
        sctx.fillStyle = `rgb(${shade},${shade + 2},${shade})`;
        sctx.fill();
        sctx.strokeStyle = '#1d1c19';
        sctx.lineWidth = 2;
        sctx.stroke();
      };
      drawPoly(0);
      if (cx - rw * 0.5 < 0) drawPoly(256);
      if (cx + rw * 0.5 > 256) drawPoly(-256);
      cx += rw * 0.92 + 4;
    }
  }
  const sMoss = sctx.createLinearGradient(0, 120, 0, 256);
  sMoss.addColorStop(0, 'rgba(28,36,22,0)');
  sMoss.addColorStop(1, 'rgba(26,34,20,0.62)');
  sctx.fillStyle = sMoss;
  sctx.fillRect(0, 120, 256, 136);

  // 5. Lantai Tanah Padat Berkerikil / Batu Kali
  const dc = mkCanvas(256, 256);
  const dctx = dc.getContext('2d')!;
  const img = dctx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const n = fbm2D((x / 256) * 8, (y / 256) * 8, 3, 8, 8);
      const grit = fbm2D((x / 256) * 28, (y / 256) * 28, 2, 28, 28);
      const v = n * 0.62 + grit * 0.38;
      const idx = (y * 256 + x) * 4;
      img.data[idx] = Math.round(38 + v * 36);
      img.data[idx + 1] = Math.round(34 + v * 31);
      img.data[idx + 2] = Math.round(28 + v * 25);
      img.data[idx + 3] = 255;
    }
  }
  dctx.putImageData(img, 0, 0);
  // Subtle embedded pebbles
  for (let p = 0; p < 120; p++) {
    const px = rand() * 256, py = rand() * 256, pr = 2 + rand() * 4.5;
    const tone = 48 + Math.floor(rand() * 34);
    dctx.fillStyle = `rgba(${tone},${tone - 2},${tone - 6},0.65)`;
    dctx.beginPath();
    dctx.ellipse(px, py, pr, pr * 0.72, rand() * Math.PI, 0, Math.PI * 2);
    dctx.fill();
  }

  // 6. Kayu Jati Lapuk (tiang, kuda-kuda, kaso, meja, bangku)
  const tc = mkCanvas(128, 128);
  const tctx = tc.getContext('2d')!;
  tctx.fillStyle = '#332419';
  tctx.fillRect(0, 0, 128, 128);
  for (let g = 0; g < 60; g++) {
    tctx.fillStyle = g % 2 === 0 ? 'rgba(14,9,6,0.38)' : 'rgba(84,64,46,0.16)';
    tctx.fillRect(0, rand() * 128, 128, 1 + rand() * 2.5);
  }

  // 7. Bara kayu bakar redup di tungku
  const ec = mkCanvas(64, 64);
  const ectx = ec.getContext('2d')!;
  const eGrad = ectx.createRadialGradient(32, 32, 4, 32, 32, 30);
  eGrad.addColorStop(0, '#ff9c38');
  eGrad.addColorStop(0.45, '#993410');
  eGrad.addColorStop(0.85, '#2b1208');
  eGrad.addColorStop(1, '#120a07');
  ectx.fillStyle = eGrad;
  ectx.fillRect(0, 0, 64, 64);

  cachedWarungTex = {
    gedek: mkTex(gc, 1.5, 1.0),
    darkPlank: mkTex(pc, 1.6, 1.0),
    clayRoof: mkTex(rc, 2.8, 1.6),
    riverStone: mkTex(sc, 2.6, 0.5),
    dirtFloor: mkTex(dc, 2.4, 2.0),
    teakWood: mkTex(tc, 1.0, 1.0),
    hearthEmber: mkTex(ec, 1.0, 1.0)
  };
  return cachedWarungTex;
}

function makeMainSignMat(T: typeof THREE, title: string, subtitle: string): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1f1711';
  ctx.fillRect(0, 0, 512, 128);
  // Subtle wood planks behind painted lettering
  for (let y = 0; y < 128; y += 32) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(0, y + 30, 512, 2);
  }
  ctx.strokeStyle = '#78613d';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#d4c9b2';
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(title, 256, 56);
  ctx.fillStyle = '#a89268';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(subtitle, 256, 94);
  const tex = new T.CanvasTexture(c);
  tex.encoding = T.sRGBEncoding;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return new T.MeshStandardMaterial({ map: tex, roughness: 0.90, metalness: 0.04, envMapIntensity: 0.08 });
}

function makeSmallFuelSignMat(T: typeof THREE): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#241b14';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#8b6f45';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 116);
  ctx.fillStyle = '#d2c29e';
  ctx.textAlign = 'center';
  ctx.font = 'bold 36px Georgia, serif';
  ctx.fillText('BENSIN', 128, 56);
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('ECERAN', 128, 98);
  const tex = new T.CanvasTexture(c);
  tex.encoding = T.sRGBEncoding;
  tex.needsUpdate = true;
  return new T.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0.04, envMapIntensity: 0.08 });
}

/** Creates a sagging 1930s clay-tile roof slope panel geometry spanning width X and slope Z. */
function createSaggingRoofGeo(T: typeof THREE, width: number, depth: number, thickness: number, sagDepth: number): THREE.BufferGeometry {
  const geo = new T.BoxGeometry(width, thickness, depth, 10, 1, 4);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = x / (width * 0.5);
    const nz = z / (depth * 0.5);
    // Gentle authentic old-roof sag deepest near mid-span
    const sag = Math.max(0, 1 - nx * nx * 0.85) * (0.45 + 0.55 * (1 - nz * nz * 0.65)) * sagDepth;
    pos.setY(i, y - sag);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Reusable 1930s Javanese-Colonial Roadside Stall: Warung Mbah Sari (6.00m x 4.50m, ridge 3.80m).
 * Local coordinate convention: +Z faces the road/customer, -X is left (Ruang Pelayanan + Fuel Rack),
 * +X is right (Open Kitchen + Banyan Tree encircled by mossy river-stone ring).
 */
export function buildWarungMbahSari(
  T: typeof THREE,
  opts: WarungMbahSariOptions = {}
): WarungMbahSariResult {
  const tex = ensureWarungTextures(T);
  const group = new T.Group();
  group.name = 'WarungMbahSari';

  // Blueprint dimensions
  const W = 6.00;
  const D = 4.50;
  const halfW = W * 0.5; // 3.00
  const halfD = D * 0.5; // 2.25
  const plinthH = 0.30;
  const eaveY = 2.35;
  const ridgeY = 3.80;
  const skirtDepth = Math.max(0.4, opts.foundationSkirtDepth ?? 0.90);
  const hasBanyan = opts.includeBanyanTree !== false;
  const hasPad = opts.includeParkingPad !== false;

  // Moody horror 1930s matte materials (zero heavy bump shader cost for mobile/low-spec FPS!)
  const stoneMat = new T.MeshStandardMaterial({ map: tex.riverStone, color: 0x626158, roughness: 0.97, metalness: 0.02, envMapIntensity: 0.02 });
  const dirtFloorMat = new T.MeshStandardMaterial({ map: tex.dirtFloor, color: 0x635c50, roughness: 0.99, metalness: 0.01, envMapIntensity: 0.01 });
  const gedekMat = new T.MeshStandardMaterial({ map: tex.gedek, color: 0x605444, roughness: 0.96, metalness: 0.01, envMapIntensity: 0.02 });
  const plankMat = new T.MeshStandardMaterial({ map: tex.darkPlank, color: 0x5c4f41, roughness: 0.96, metalness: 0.02, envMapIntensity: 0.02 });
  const woodMat = new T.MeshStandardMaterial({ map: tex.teakWood, color: 0x564738, roughness: 0.95, metalness: 0.02, envMapIntensity: 0.02 });
  const counterMat = new T.MeshStandardMaterial({ map: tex.teakWood, color: 0x614e3d, roughness: 0.92, metalness: 0.03, envMapIntensity: 0.02 });
  const roofMat = new T.MeshStandardMaterial({ map: tex.clayRoof, color: 0x523c30, roughness: 0.95, metalness: 0.02, envMapIntensity: 0.02 });
  const darkIronMat = new T.MeshStandardMaterial({ color: 0x16181c, roughness: 0.78, metalness: 0.62, envMapIntensity: 0.06 });
  const kettleMat = new T.MeshStandardMaterial({ color: 0x4b5054, roughness: 0.56, metalness: 0.65, envMapIntensity: 0.08 });
  const glassCaseMat = new T.MeshStandardMaterial({ color: 0x5c6b6c, roughness: 0.34, metalness: 0.12, transparent: true, opacity: 0.30, envMapIntensity: 0.08 });
  const lanternGlassMat = new T.MeshStandardMaterial({ color: 0xd99b4e, emissive: 0xb85e14, emissiveIntensity: 0.85, roughness: 0.36, transparent: true, opacity: 0.90 });
  const emberMat = new T.MeshBasicMaterial({ map: tex.hearthEmber });

  const colliders: WarungCollider[] = [];
  const regCol = (cx: number, cz: number, hx: number, hz: number, minY: number, maxY: number, tag: string, carSolid = false) => {
    const col: WarungCollider = { cx, cz, hx, hz, minY, maxY, tag, carSolid };
    colliders.push(col);
    if (opts.onRegisterCollider) opts.onRegisterCollider(col);
  };

  const addBox = (w: number, h: number, d: number, x: number, yCenter: number, z: number, mat: THREE.Material) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x, yCenter, z);
    group.add(m);
    return m;
  };

  // ============================================================================
  // 1. PELATARAN PARKIR (FRONT) & PONDASI BATU KALI RENDAH (0.30m)
  // ============================================================================
  if (hasPad) {
    // Roadside compacted gravel/dirt apron pad in front & slightly wider around stall
    const pad = addBox(9.2, 0.14, 7.6, 0.15, -0.02, 2.35, dirtFloorMat);
    pad.receiveShadow = true;
  }

  // Low river-stone plinth (6.00m x 4.50m, top at y = 0.30m) + skirt below ground
  const plinthBox = addBox(W, plinthH + skirtDepth, D, 0, (plinthH - skirtDepth) * 0.5, 0, stoneMat);
  plinthBox.receiveShadow = true;
  // Packed dirt & pebble floor inset slightly above plinth cap (no z-fighting)
  const floorTop = addBox(W - 0.18, 0.04, D - 0.18, 0, plinthH + 0.002, 0, dirtFloorMat);
  floorTop.receiveShadow = true;

  // Front stone threshold step along serving bay
  addBox(4.3, 0.16, 0.42, 0.75, 0.08, halfD + 0.18, stoneMat);

  // ============================================================================
  // 2. TIANG KAYU LAPUK, DINDING PAPAN & GEDEK BAMBU
  // ============================================================================
  const postPositions: Array<[number, number]> = [
    [-halfW + 0.09, -halfD + 0.09],
    [-1.20, -halfD + 0.09],
    [halfW - 0.09, -halfD + 0.09],
    [-halfW + 0.09, halfD - 0.09],
    [-1.20, halfD - 0.09],
    [halfW - 0.09, halfD - 0.09]
  ];
  for (const [px, pz] of postPositions) {
    addBox(0.15, eaveY - plinthH + 0.06, 0.15, px, plinthH + (eaveY - plinthH) * 0.5, pz, woodMat);
  }
  // Upper wall plates / beams connecting posts
  addBox(W + 0.1, 0.13, 0.13, 0, eaveY, -halfD + 0.09, woodMat);
  addBox(W + 0.1, 0.13, 0.13, 0, eaveY, halfD - 0.09, woodMat);
  addBox(0.13, 0.13, D + 0.1, -halfW + 0.09, eaveY, 0, woodMat);
  addBox(0.13, 0.13, D + 0.1, halfW - 0.09, eaveY, 0, woodMat);

  // Back wall (z = -2.18): dark plank wainscot (lower 0.90m) + gedek woven bamboo (upper 1.15m)
  addBox(W - 0.08, 0.92, 0.12, 0, plinthH + 0.46, -halfD + 0.08, plankMat);
  addBox(W - 0.08, 1.16, 0.10, 0, plinthH + 0.92 + 0.58, -halfD + 0.08, gedekMat);
  regCol(0, -halfD + 0.08, halfW, 0.12, 0, 2.5, 'warung-back-wall', true);

  // Left wall (x = -2.92): Ruang Pelayanan enclosed lower plank + upper gedek
  addBox(0.12, 0.92, D - 0.10, -halfW + 0.08, plinthH + 0.46, 0, plankMat);
  addBox(0.10, 1.16, D - 0.10, -halfW + 0.08, plinthH + 0.92 + 0.58, 0, gedekMat);
  regCol(-halfW + 0.08, 0, 0.12, halfD, 0, 2.5, 'warung-left-wall', true);

  // Front-Left enclosure wall of Ruang Pelayanan (x = -3.00 .. -1.20, z = +2.17)
  // Solid left wall segment [-3.00 .. -2.18]; open hinged wooden doorway [-2.18 .. -1.28]!
  addBox(0.80, 0.92, 0.12, -2.60, plinthH + 0.46, halfD - 0.08, plankMat);
  addBox(0.80, 1.16, 0.10, -2.60, plinthH + 0.92 + 0.58, halfD - 0.08, gedekMat);
  regCol(-2.60, halfD - 0.08, 0.42, 0.14, 0, 2.5, 'warung-service-front-l', true);
  // Door header beam above doorway
  addBox(0.96, 0.14, 0.12, -1.72, plinthH + 1.98, halfD - 0.08, woodMat);

  // Interactive hinged plank door for Ruang Pelayanan (swings inward on left hinge!)
  const doorPivot = new T.Group();
  doorPivot.position.set(-2.16, plinthH, halfD - 0.10);
  const doorPanel = new T.Mesh(new T.BoxGeometry(0.86, 1.90, 0.06), woodMat);
  doorPanel.position.set(0.43, 0.95, 0);
  doorPivot.add(doorPanel);
  // Horizontal battens, diagonal brace, iron hinges & latch knob for close-up detail
  for (const by of [0.35, 1.55]) {
    const batten = new T.Mesh(new T.BoxGeometry(0.84, 0.09, 0.085), plankMat);
    batten.position.set(0.43, by, 0);
    doorPivot.add(batten);
    const hinge = new T.Mesh(new T.BoxGeometry(0.24, 0.045, 0.095), darkIronMat);
    hinge.position.set(0.11, by, 0);
    doorPivot.add(hinge);
  }
  const dKnob = new T.Mesh(new T.SphereGeometry(0.036, 8, 8), darkIronMat);
  dKnob.position.set(0.75, 0.96, 0.06);
  doorPivot.add(dKnob);
  const dKnobBack = new T.Mesh(new T.SphereGeometry(0.036, 8, 8), darkIronMat);
  dKnobBack.position.set(0.75, 0.96, -0.06);
  doorPivot.add(dKnobBack);
  group.add(doorPivot);

  // Right wall (x = +2.92): half-closed gedek (matches blueprint cross-section & kitchen depth)
  addBox(0.12, 0.92, D - 0.10, halfW - 0.08, plinthH + 0.46, 0, plankMat);
  addBox(0.10, 1.14, 2.65, halfW - 0.08, plinthH + 0.92 + 0.57, -halfD + 1.38, gedekMat);
  regCol(halfW - 0.08, 0, 0.12, halfD, 0, 2.5, 'warung-right-wall', true);

  // Inner partition separating Ruang Pelayanan (x = -1.20) from Dapur/Saji (back half solid, front open pass)
  addBox(0.10, 1.98, 2.25, -1.20, plinthH + 0.99, -halfD + 1.18, gedekMat);
  regCol(-1.20, -halfD + 1.18, 0.10, 1.12, 0, 2.3, 'warung-inner-part', false);

  // Knee braces supporting front overhanging eaves
  for (const bx of [-2.91, -1.20, 2.91]) {
    const brace = new T.Mesh(new T.BoxGeometry(0.08, 0.88, 0.08), woodMat);
    brace.position.set(bx, eaveY - 0.26, halfD + 0.34);
    brace.rotation.x = 0.82;
    group.add(brace);
  }

  // ============================================================================
  // 3. ATAP PELANA GENTENG TANAH LIAT MELENDUT (SAGGING) + KUDA-KUDA TERBUKA
  // ============================================================================
  const overhangX = 0.65;
  const frontOverhangZ = 1.05; // wide front rain eave covering signboard & customers
  const rearOverhangZ = 0.55;
  const roofW = W + overhangX * 2; // 7.30m
  const ridgeZ = -0.15;
  const frontSlopeSpan = (halfD + frontOverhangZ) - ridgeZ; // 3.45m
  const rearSlopeSpan = ridgeZ - (-halfD - rearOverhangZ); // 2.65m
  const frontSlopeLen = Math.hypot(frontSlopeSpan, ridgeY - (eaveY - 0.22));
  const rearSlopeLen = Math.hypot(rearSlopeSpan, ridgeY - (eaveY - 0.10));
  const frontAng = Math.atan2(ridgeY - (eaveY - 0.22), frontSlopeSpan);
  const rearAng = Math.atan2(ridgeY - (eaveY - 0.10), rearSlopeSpan);

  const frontRoof = new T.Mesh(createSaggingRoofGeo(T, roofW, frontSlopeLen, 0.12, 0.08), roofMat);
  frontRoof.position.set(0, (ridgeY + (eaveY - 0.22)) * 0.5, ridgeZ + frontSlopeSpan * 0.5);
  frontRoof.rotation.x = frontAng;
  group.add(frontRoof);

  const rearRoof = new T.Mesh(createSaggingRoofGeo(T, roofW, rearSlopeLen, 0.12, 0.07), roofMat);
  rearRoof.position.set(0, (ridgeY + (eaveY - 0.10)) * 0.5, ridgeZ - rearSlopeSpan * 0.5);
  rearRoof.rotation.x = -rearAng;
  group.add(rearRoof);

  // Ridge cap (wuwungan genteng)
  addBox(roofW + 0.08, 0.16, 0.26, 0, ridgeY + 0.02, ridgeZ, roofMat);

  // Triangular gedek gable infill panels closing left & right ends under roof
  const gableShape = new T.Shape();
  gableShape.moveTo(-halfD, eaveY - 0.02);
  gableShape.lineTo(halfD, eaveY - 0.02);
  gableShape.lineTo(ridgeZ, ridgeY - 0.06);
  gableShape.closePath();
  const gableGeo = new T.ExtrudeGeometry(gableShape, { depth: 0.09, bevelEnabled: false });
  for (const gx of [-halfW + 0.04, halfW - 0.13]) {
    const gm = new T.Mesh(gableGeo, gedekMat);
    gm.rotation.y = Math.PI * 0.5;
    gm.position.set(gx, 0, 0);
    group.add(gm);
  }

  // Open exposed traditional teak roof trusses ("kuda-kuda & kaso kayu lapuk" from Cross-Section A-A)
  for (const tx of [-2.85, -1.20, 0.85, 2.85]) {
    addBox(0.11, 0.12, D, tx, eaveY + 0.02, 0, woodMat); // Tie beam (balok tarik)
    addBox(0.10, ridgeY - eaveY - 0.12, 0.10, tx, (ridgeY + eaveY) * 0.5 - 0.06, ridgeZ, woodMat); // King post
    for (const side of [-1, 1]) {
      const span = side > 0 ? frontSlopeSpan - 0.35 : rearSlopeSpan - 0.25;
      const len = Math.hypot(span, ridgeY - eaveY);
      const rBeam = new T.Mesh(new T.BoxGeometry(0.08, 0.10, len), woodMat);
      rBeam.position.set(tx, (ridgeY + eaveY) * 0.5 - 0.08, ridgeZ + side * span * 0.5);
      rBeam.rotation.x = side * Math.atan2(ridgeY - eaveY, span);
      group.add(rBeam);
    }
  }
  // Longitudinal purlins (gordeng) visible underneath the front overhang
  for (const pz of [-1.45, 0.95, 2.45]) {
    const py = ridgeY - Math.abs(pz - ridgeZ) * Math.tan(pz > ridgeZ ? frontAng : rearAng) - 0.14;
    addBox(roofW - 0.15, 0.07, 0.07, 0, py, pz, woodMat);
  }

  // ============================================================================
  // 4. PAPAN NAMA UTAMA & PAPAN BENSIN ECERAN
  // ============================================================================
  const signMat = makeMainSignMat(
    T,
    opts.signTitle ?? 'WARUNG MBAH SARI',
    opts.signSubtitle ?? 'KOPI & BENSIN ECERAN'
  );
  const signBoard = new T.Mesh(new T.BoxGeometry(3.15, 0.62, 0.07), signMat);
  signBoard.position.set(0.55, eaveY - 0.06, halfD + 0.56);
  group.add(signBoard);
  // Hanging iron rods securing sign under eaves
  for (const rx of [-0.75, 1.85]) {
    addBox(0.03, 0.36, 0.03, rx, eaveY + 0.20, halfD + 0.56, darkIronMat);
  }

  // Small side sign: "BENSIN ECERAN" on front-left corner
  const fuelSign = new T.Mesh(new T.BoxGeometry(0.76, 0.38, 0.05), makeSmallFuelSignMat(T));
  fuelSign.position.set(-2.95, 1.98, halfD + 0.38);
  group.add(fuelSign);

  // ============================================================================
  // 5. MEJA SAJI (0.60m x 4.00m), 2 BANGKU PANJANG, ETALASE & PROPS
  // ============================================================================
  // Serving counter (4.00m wide x 0.60m deep x 0.90m high) spanning x = -1.10 .. +2.90
  const ctrX = 0.90;
  const ctrZ = 0.72;
  const ctrH = 0.90;
  addBox(4.00, 0.07, 0.64, ctrX, plinthH + ctrH, ctrZ, counterMat);
  addBox(3.92, ctrH - 0.06, 0.52, ctrX, plinthH + (ctrH - 0.06) * 0.5, ctrZ - 0.02, plankMat);
  // Front vertical wood lip battens on serving counter
  for (let bx = -0.95; bx <= 2.75; bx += 0.37) {
    addBox(0.05, ctrH - 0.08, 0.04, bx, plinthH + (ctrH - 0.08) * 0.5, ctrZ + 0.25, woodMat);
  }
  regCol(ctrX, ctrZ, 2.02, 0.34, 0, plinthH + ctrH + 0.4, 'warung-counter', true);

  // 2 Long wooden benches in front of serving counter
  const benchPositions: Array<[number, number]> = [[-0.08, 1.78], [1.85, 1.78]];
  for (const [bx, bz] of benchPositions) {
    addBox(1.52, 0.06, 0.36, bx, plinthH + 0.44, bz, counterMat);
    for (const lx of [-0.58, 0.58]) {
      const leg = addBox(0.07, 0.44, 0.30, bx + lx, plinthH + 0.22, bz, woodMat);
      void leg;
    }
    regCol(bx, bz, 0.76, 0.22, 0, plinthH + 0.55, 'warung-bench', false);
  }

  // Mini glass display cabinet (etalase gorengan) on left end of counter
  const cabX = -0.58;
  addBox(0.72, 0.46, 0.36, cabX, plinthH + ctrH + 0.26, ctrZ - 0.05, glassCaseMat);
  addBox(0.76, 0.04, 0.40, cabX, plinthH + ctrH + 0.50, ctrZ - 0.05, woodMat);
  addBox(0.74, 0.03, 0.38, cabX, plinthH + ctrH + 0.26, ctrZ - 0.05, woodMat);
  for (const fx of [-0.36, 0.36]) {
    addBox(0.04, 0.48, 0.38, cabX + fx, plinthH + ctrH + 0.26, ctrZ - 0.05, woodMat);
  }

  // Vintage metal coffee kettle & 3 dull snack jars on counter
  const kettle = new T.Mesh(new T.CylinderGeometry(0.11, 0.14, 0.28, 10), kettleMat);
  kettle.position.set(1.38, plinthH + ctrH + 0.17, ctrZ - 0.02);
  group.add(kettle);
  const kLid = new T.Mesh(new T.SphereGeometry(0.05, 8, 6), darkIronMat);
  kLid.position.set(1.38, plinthH + ctrH + 0.32, ctrZ - 0.02);
  group.add(kLid);
  const jarColors = [0x4c6848, 0x7c623c, 0x6b3e36];
  for (let j = 0; j < 3; j++) {
    const jar = new T.Mesh(
      new T.CylinderGeometry(0.085, 0.085, 0.22, 8),
      new T.MeshStandardMaterial({ color: jarColors[j], roughness: 0.44, transparent: true, opacity: 0.80 })
    );
    jar.position.set(1.92 + j * 0.26, plinthH + ctrH + 0.14, ctrZ - 0.02);
    group.add(jar);
    const lid = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 0.03, 8), darkIronMat);
    lid.position.set(1.92 + j * 0.26, plinthH + ctrH + 0.26, ctrZ - 0.02);
    group.add(lid);
  }

  // ============================================================================
  // 6. RAK BENSIN ECERAN (KIRI DEPAN) — BOTOL KACA INSTANCED MESH
  // ============================================================================
  const rackX = -3.48;
  const rackZ = 1.48;
  const rackW = 0.92;
  const rackD = 0.38;
  for (const px of [-rackW * 0.46, rackW * 0.46]) {
    for (const pz of [-rackD * 0.42, rackD * 0.42]) {
      addBox(0.05, 1.08, 0.05, rackX + px, 0.54, rackZ + pz, woodMat);
    }
  }
  const shelfYs = [0.22, 0.64, 1.04];
  for (const sy of shelfYs) {
    addBox(rackW, 0.04, rackD, rackX, sy, rackZ, counterMat);
    addBox(rackW, 0.06, 0.025, rackX, sy + 0.08, rackZ + rackD * 0.48, woodMat); // retaining bar
  }
  regCol(rackX, rackZ, rackW * 0.52, rackD * 0.55, 0, 1.25, 'warung-fuel-rack', true);

  // Instanced glass fuel bottles (2 rows x 5 bottles = 10 bottles)
  const bottleGeo = new T.CylinderGeometry(0.042, 0.052, 0.26, 8);
  const bottleMat = new T.MeshStandardMaterial({ color: 0xb08036, roughness: 0.24, metalness: 0.08, transparent: true, opacity: 0.84, envMapIntensity: 0.22 });
  const capGeo = new T.CylinderGeometry(0.024, 0.026, 0.05, 6);
  const capMat = new T.MeshStandardMaterial({ color: 0x7a2b22, roughness: 0.65 });
  const bottleCount = 10;
  const bottleInst = new T.InstancedMesh(bottleGeo, bottleMat, bottleCount);
  const capInst = new T.InstancedMesh(capGeo, capMat, bottleCount);
  const bDummy = new T.Object3D();
  let bi = 0;
  for (const sy of [shelfYs[0], shelfYs[1]]) {
    for (let c = 0; c < 5; c++) {
      const bx = rackX - 0.32 + c * 0.16;
      bDummy.position.set(bx, sy + 0.15, rackZ);
      bDummy.scale.set(1, 1, 1);
      bDummy.updateMatrix();
      bottleInst.setMatrixAt(bi, bDummy.matrix);

      bDummy.position.set(bx, sy + 0.305, rackZ);
      bDummy.updateMatrix();
      capInst.setMatrixAt(bi, bDummy.matrix);
      bi++;
    }
  }
  bottleInst.instanceMatrix.needsUpdate = true;
  capInst.instanceMatrix.needsUpdate = true;
  bottleInst.frustumCulled = false;
  capInst.frustumCulled = false;
  group.add(bottleInst, capInst);

  // ============================================================================
  // 7. DAPUR BELAKANG: TUNGKU KAYU BAKAR & TUMPUKAN KAYU (INSTANCED MESH)
  // ============================================================================
  const hearthX = 0.72;
  const hearthZ = -1.55;
  addBox(1.32, 0.66, 0.86, hearthX, plinthH + 0.33, hearthZ, stoneMat);
  // Subtle recessed firebox glowing embers
  const emberPlane = new T.Mesh(new T.PlaneGeometry(0.42, 0.24), emberMat);
  emberPlane.position.set(hearthX, plinthH + 0.24, hearthZ + 0.44);
  group.add(emberPlane);
  // Iron cooking pot (kuali/dandang) resting on top of stove
  const pot = new T.Mesh(new T.CylinderGeometry(0.24, 0.20, 0.26, 12), darkIronMat);
  pot.position.set(hearthX - 0.24, plinthH + 0.79, hearthZ);
  group.add(pot);
  regCol(hearthX, hearthZ, 0.68, 0.46, 0, plinthH + 0.85, 'warung-hearth', false);

  // Firewood stack at back-right corner (x = +2.18, z = -1.62) via InstancedMesh
  const logGeo = new T.CylinderGeometry(0.055, 0.06, 0.68, 6);
  logGeo.rotateZ(Math.PI * 0.5);
  const logCount = 12;
  const logInst = new T.InstancedMesh(logGeo, woodMat, logCount);
  const lDummy = new T.Object3D();
  const lRand = mulberry32(4411);
  let li = 0;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      lDummy.position.set(
        2.16 + (lRand() - 0.5) * 0.08,
        plinthH + 0.07 + row * 0.11,
        -1.82 + col * 0.14
      );
      lDummy.rotation.set(0, (lRand() - 0.5) * 0.08, 0);
      lDummy.updateMatrix();
      logInst.setMatrixAt(li++, lDummy.matrix);
    }
  }
  logInst.instanceMatrix.needsUpdate = true;
  logInst.frustumCulled = false;
  group.add(logInst);
  regCol(2.16, -1.62, 0.42, 0.36, 0, plinthH + 0.48, 'warung-firewood', false);

  // ============================================================================
  // 8. LAMPU TEPLOK GANTUNG (TINGGI BEBAS 2.10m)
  // ============================================================================
  const lanternCoords: Array<{ x: number; y: number; z: number }> = [
    { x: -0.05, y: 2.10, z: 0.72 },
    { x: 1.72, y: 2.10, z: 0.72 }
  ];
  const lanternGlowMats: THREE.MeshStandardMaterial[] = [];
  const lanternLights: THREE.PointLight[] = [];
  for (const lc of lanternCoords) {
    // Hanging wire from roof beam to lamp ring
    const wireLen = Math.max(0.15, (eaveY + 0.42) - lc.y);
    addBox(0.015, wireLen, 0.015, lc.x, lc.y + wireLen * 0.5, lc.z, darkIronMat);
    // Oil lamp cap, glowing glass chimney, oil reservoir base
    const cap = new T.Mesh(new T.ConeGeometry(0.12, 0.08, 8), darkIronMat);
    cap.position.set(lc.x, lc.y + 0.14, lc.z);
    group.add(cap);
    const lMat = lanternGlassMat.clone();
    lanternGlowMats.push(lMat);
    const chimney = new T.Mesh(new T.CylinderGeometry(0.055, 0.068, 0.16, 8), lMat);
    chimney.position.set(lc.x, lc.y + 0.04, lc.z);
    group.add(chimney);
    const base = new T.Mesh(new T.CylinderGeometry(0.08, 0.09, 0.06, 8), darkIronMat);
    base.position.set(lc.x, lc.y - 0.06, lc.z);
    group.add(base);

    if (opts.includePointLights) {
      const pt = new T.PointLight(0xd98a38, 0.85, 9.0, 2.0);
      pt.position.set(lc.x, lc.y - 0.04, lc.z);
      group.add(pt);
      lanternLights.push(pt);
    }
  }

  // ============================================================================
  // 9. POHON BERINGIN TUA & PONDASI BATU KALI MELINGKAR BERLUMUT (SISI KANAN)
  // ============================================================================
  const banyanPos = { x: 5.45, y: 0.0, z: -0.35 };
  const banyanRingRadius = 1.95;
  let banyanStoneCount = 0;
  if (hasBanyan) {
    const banyan = spawnRealisticBanyanTree(T, group, banyanPos.x, 0.05, banyanPos.z);
    banyan.scale.setScalar(0.76);

    // Low circular mossy river-stone ring (pondasi batu kali melingkar) via InstancedMesh
    banyanStoneCount = 20;
    const stoneGeo = new T.DodecahedronGeometry(0.32, 0);
    const ringInst = new T.InstancedMesh(stoneGeo, stoneMat, banyanStoneCount);
    const sDummy = new T.Object3D();
    const sRand = mulberry32(1928);
    for (let i = 0; i < banyanStoneCount; i++) {
      const ang = (i / banyanStoneCount) * Math.PI * 2;
      const rad = banyanRingRadius + (sRand() - 0.5) * 0.14;
      sDummy.position.set(
        banyanPos.x + Math.cos(ang) * rad,
        0.16 + (sRand() - 0.5) * 0.05,
        banyanPos.z + Math.sin(ang) * rad
      );
      sDummy.rotation.set(sRand() * 1.5, ang, sRand() * 1.5);
      sDummy.scale.set(1.22, 0.72 + sRand() * 0.25, 0.96);
      sDummy.updateMatrix();
      ringInst.setMatrixAt(i, sDummy.matrix);
    }
    ringInst.instanceMatrix.needsUpdate = true;
    ringInst.frustumCulled = false;
    group.add(ringInst);

    // Damp soil disc inside the circular river-stone planter ring
    const soilRing = new T.Mesh(new T.CylinderGeometry(banyanRingRadius - 0.1, banyanRingRadius, 0.28, 14), dirtFloorMat);
    soilRing.position.set(banyanPos.x, 0.12, banyanPos.z);
    group.add(soilRing);

    regCol(banyanPos.x, banyanPos.z, 1.55, 1.55, -0.5, 4.5, 'warung-banyan-trunk', true);
  }

  // Contact shadow halos beneath main stall, counter, benches, fuel rack & hearth (grounds every prop in horror gloom!)
  const stallShadow = createContactShadowMesh(W + 2.8, D + 2.8, 0.62);
  stallShadow.position.set(0, 0.02, 0);
  group.add(stallShadow);
  const ctrShadow = createContactShadowMesh(4.4, 1.35, 0.62);
  ctrShadow.position.set(ctrX, plinthH + 0.03, ctrZ);
  group.add(ctrShadow);
  for (const [bx, bz] of benchPositions) {
    const bSh = createContactShadowMesh(1.9, 0.78, 0.55);
    bSh.position.set(bx, plinthH + 0.03, bz);
    group.add(bSh);
  }
  const rackShadow = createContactShadowMesh(1.4, 0.85, 0.58);
  rackShadow.position.set(rackX, 0.025, rackZ);
  group.add(rackShadow);
  const hearthShadow = createContactShadowMesh(1.9, 1.4, 0.65);
  hearthShadow.position.set(hearthX, plinthH + 0.03, hearthZ);
  group.add(hearthShadow);
  const woodShadow = createContactShadowMesh(1.3, 1.15, 0.58);
  woodShadow.position.set(2.16, plinthH + 0.03, -1.62);
  group.add(woodShadow);

  enableHierarchyShadows(group);

  return {
    group,
    colliders,
    spots: {
      mbahSari: { x: 0.72, y: plinthH, z: -0.05, rotY: 0 }, // stands behind counter facing +Z (road)
      rakaEnd: { x: 1.55, y: plinthH, z: 1.45, rotY: -0.4 },
      banner: { x: -3.55, y: 0.02, z: 2.35, rotY: 0.35 },
      lanterns: lanternCoords,
      fuelRack: { x: rackX, y: 0, z: rackZ },
      banyanBase: { x: banyanPos.x, y: 0, z: banyanPos.z, radius: banyanRingRadius },
      signAnchor: { x: 0.55, y: eaveY - 0.06, z: halfD + 0.56 }
    },
    dimensions: {
      width: W,
      depth: D,
      plinthHeight: plinthH,
      eaveHeight: eaveY,
      ridgeHeight: ridgeY
    },
    stats: {
      fuelBottleCount: bottleCount,
      firewoodLogCount: logCount,
      banyanStoneCount,
      colliderCount: colliders.length
    },
    door: {
      pivot: doorPivot,
      localPos: { x: -1.73, y: plinthH, z: halfD - 0.10 },
      halfW: 0.43,
      openAngle: -1.60,
      label: 'Pintu Ruang Pelayanan Warung'
    },
    update: (timeSec: number) => {
      const f1 = 0.68 + Math.sin(timeSec * 5.7) * 0.07 + Math.sin(timeSec * 13.1) * 0.04;
      const f2 = 0.66 + Math.cos(timeSec * 6.3) * 0.07 + Math.sin(timeSec * 11.4) * 0.04;
      if (lanternGlowMats[0]) lanternGlowMats[0].emissiveIntensity = f1;
      if (lanternGlowMats[1]) lanternGlowMats[1].emissiveIntensity = f2;
      if (lanternLights[0]) lanternLights[0].intensity = 0.78 + (f1 - 0.68) * 1.4;
      if (lanternLights[1]) lanternLights[1].intensity = 0.76 + (f2 - 0.66) * 1.4;
    }
  };
}
