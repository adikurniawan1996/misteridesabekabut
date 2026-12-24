import * as THREE from 'three';
import { createContactShadowMesh, enableHierarchyShadows } from '../core/textures';

export interface PlantationHouseCollider {
  cx: number;
  cz: number;
  hx: number;
  hz: number;
  minY: number;
  maxY: number;
  tag: string;
  carSolid: boolean;
}

export interface PlantationFloorZoneLocal {
  cx: number;
  cz: number;
  hx: number;
  hz: number;
  floorY: number;
  darkIndoor: boolean;
  darkLevel?: number;
  maxY?: number;
  rampY?: (lx: number, lz: number) => number;
}

export interface PlantationDoorAnchor {
  x: number;
  z: number;
  baseY: number;
  doorW: number;
  doorH: number;
  wallYaw: number;
  minY: number;
  maxY: number;
  label: string;
}

export interface ColonialPlantationHouseOptions {
  /** Optional shared name for the front wooden nameplate sign. */
  signText?: string;
  /** Optional subtext on sign (omitted if empty). */
  signSubText?: string;
  /** Deep foundation skirt below local Y=0 for sloped hills (default 2.4m). */
  foundationSkirtDepth?: number;
  /** Attach weathered exterior timber escape stairs from the left edge of the Floor 2 front balcony down to the yard (default true). */
  includeBalconyEscapeStair?: boolean;
  /** Optional callback to register each local collider immediately. */
  onRegisterCollider?: (c: PlantationHouseCollider) => void;
}

export interface ColonialPlantationHouseResult {
  group: THREE.Group;
  colliders: PlantationHouseCollider[];
  floorZonesLocal: PlantationFloorZoneLocal[];
  dimensions: {
    width: number;
    depth: number;
    plinthHeight: number;
    f1FloorY: number;
    f1CeilingY: number;
    f2FloorY: number;
    f2WallTopY: number;
    ridgeY: number;
  };
  spots: {
    frontDoor: PlantationDoorAnchor;
    balconyDoor: PlantationDoorAnchor;
    backDoor: PlantationDoorAnchor;
    livingRoomCenter: { x: number; y: number; z: number };
    diningRoomSpot: { x: number; y: number; z: number };
    bedroom1Mirror: { x: number; y: number; z: number; rotY: number };
    bedroom1Calendar: { x: number; y: number; z: number; rotY: number };
    bedroom1Bed: { x: number; y: number; z: number };
    bedroom1Wardrobe: { x: number; y: number; z: number };
    kitchenStove: { x: number; y: number; z: number };
    bathroomTub: { x: number; y: number; z: number };
    safeVault: { x: number; y: number; z: number; rotY: number };
    atticPolaroidTable: { x: number; y: number; z: number };
    atticBedroom2Center: { x: number; y: number; z: number };
    atticBedroom3Center: { x: number; y: number; z: number };
    porchCenter: { x: number; y: number; z: number };
    balconyCenter: { x: number; y: number; z: number };
  };
  materials: {
    stoneFoundationMat: THREE.MeshStandardMaterial;
    darkClapboardMat: THREE.MeshStandardMaterial;
    interiorWoodWallMat: THREE.MeshStandardMaterial;
    clayRoofMat: THREE.MeshStandardMaterial;
    teakTimberMat: THREE.MeshStandardMaterial;
    whiteLatticeMat: THREE.MeshStandardMaterial;
    frostedGlassMat: THREE.MeshStandardMaterial;
    floorTileF1Mat: THREE.MeshStandardMaterial;
    floorWoodF2Mat: THREE.MeshStandardMaterial;
  };
  stats: {
    windowLatticeCount: number;
    windowGlassCount: number;
    balusterCount: number;
    stairTreadCount: number;
    colliderCount: number;
  };
  evalLocalFloorY: (lx: number, lz: number, curLocalY?: number) => number | null;
}

interface PlantationTexCache {
  riverStone: THREE.CanvasTexture;
  darkClapboard: THREE.CanvasTexture;
  interiorWall: THREE.CanvasTexture;
  clayRoof: THREE.CanvasTexture;
  teakTimber: THREE.CanvasTexture;
  floorTileF1: THREE.CanvasTexture;
  floorWoodF2: THREE.CanvasTexture;
  frostedGlass: THREE.CanvasTexture;
  bathroomTile: THREE.CanvasTexture;
}

let cachedPlantationTex: PlantationTexCache | null = null;

function ensurePlantationTextures(T: typeof THREE): PlantationTexCache {
  if (cachedPlantationTex) return cachedPlantationTex;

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
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  };

  // Deterministic pseudo-random helper so procedural textures never flicker across builds
  let seed = 19280417;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Shared grime pass: water streaks, soft mold blotches, peeling flecks & hairline cracks (tile-safe, no edge banding)
  const grime = (ctx: CanvasRenderingContext2D, w: number, h: number, k = 1) => {
    for (let i = 0; i < Math.floor(14 * k); i++) {
      const x = rand() * w, sw = 3 + rand() * 14, len = h * (0.25 + rand() * 0.6);
      const g = ctx.createLinearGradient(0, 0, 0, len);
      g.addColorStop(0, 'rgba(10,8,6,0)');
      g.addColorStop(0.3, 'rgba(10,8,6,0.30)');
      g.addColorStop(1, 'rgba(10,8,6,0)');
      ctx.save();
      ctx.translate(x, rand() * h * 0.4);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, sw, len);
      ctx.restore();
    }
    for (let i = 0; i < Math.floor(18 * k); i++) {
      const x = rand() * w, y = rand() * h, r = 10 + rand() * 34;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(22,30,20,0.38)');
      g.addColorStop(1, 'rgba(22,30,20,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < Math.floor(30 * k); i++) {
      ctx.fillStyle = 'rgba(150,138,118,0.10)';
      ctx.fillRect(rand() * w, rand() * h, 3 + rand() * 12, 2 + rand() * 6);
    }
    ctx.strokeStyle = 'rgba(8,6,5,0.38)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < Math.floor(6 * k); i++) {
      let x = rand() * w, y = rand() * h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += (rand() - 0.5) * 22;
        y += 8 + rand() * 18;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  };

  // 1. Pondasi Batu Kali Hitam Ber-nat Putih (Black river stones + crisp muted off-white cement mortar)
  const sc = mkCanvas(512, 512);
  const sctx = sc.getContext('2d')!;
  sctx.fillStyle = '#bdb9aa'; // crisp off-white weathered cement mortar (nat putih)
  sctx.fillRect(0, 0, 512, 512);
  // Subtle mortar speckle
  for (let i = 0; i < 650; i++) {
    sctx.fillStyle = i % 2 === 0 ? 'rgba(60,58,52,0.22)' : 'rgba(195,192,180,0.20)';
    sctx.fillRect(rand() * 512, rand() * 512, 2 + rand() * 3, 2 + rand() * 3);
  }
  // Courses of irregular black/dark-charcoal river stones leaving clean white mortar joints
  const stoneRows = 7;
  const rowH = 512 / stoneRows;
  for (let r = 0; r < stoneRows; r++) {
    const yMid = (r + 0.5) * rowH;
    let cx = (r % 2) * 32 - 18;
    while (cx < 530) {
      const rw = 54 + rand() * 36;
      const rh = rowH * (0.72 + rand() * 0.16);
      const pts: Array<[number, number]> = [];
      const sides = 7 + (Math.floor(rand() * 3));
      for (let k = 0; k < sides; k++) {
        const ang = (k / sides) * Math.PI * 2;
        const radX = rw * (0.41 + rand() * 0.09);
        const radY = rh * (0.40 + rand() * 0.10);
        pts.push([cx + Math.cos(ang) * radX, yMid + Math.sin(ang) * radY]);
      }
      const shade = 26 + Math.floor(rand() * 34);
      const drawStonePoly = (ox: number) => {
        sctx.beginPath();
        sctx.moveTo(pts[0][0] + ox, pts[0][1]);
        for (let k = 1; k < pts.length; k++) sctx.lineTo(pts[k][0] + ox, pts[k][1]);
        sctx.closePath();
        sctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
        sctx.fill();
        sctx.lineWidth = 2.2;
        sctx.strokeStyle = '#121316';
        sctx.stroke();
        // Subtle matte stone bevel highlight on upper left face
        sctx.fillStyle = 'rgba(150,156,160,0.26)';
        sctx.fillRect(cx + ox - rw * 0.18, yMid - rh * 0.18, rw * 0.28, rh * 0.14);
      };
      drawStonePoly(0);
      if (cx - rw * 0.5 < 0) drawStonePoly(512);
      if (cx + rw * 0.5 > 512) drawStonePoly(-512);
      cx += rw * 0.94 + 5;
    }
  }
  // Damp soil moss tint near very bottom edge
  const mossGrad = sctx.createLinearGradient(0, 390, 0, 512);
  mossGrad.addColorStop(0, 'rgba(30,36,24,0)');
  mossGrad.addColorStop(1, 'rgba(24,30,19,0.52)');
  sctx.fillStyle = mossGrad;
  sctx.fillRect(0, 390, 512, 122);

  // 2. Dinding Papan Kayu Horizontal Gelap (Dark weathered horizontal wooden clapboard siding)
  const cc = mkCanvas(512, 512);
  const cctx = cc.getContext('2d')!;
  cctx.fillStyle = '#25201c';
  cctx.fillRect(0, 0, 512, 512);
  const plankCount = 16;
  const plankH = 512 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const py = p * plankH;
    const baseR = 35 + Math.floor(rand() * 14);
    const baseG = 30 + Math.floor(rand() * 12);
    const baseB = 26 + Math.floor(rand() * 10);
    const pGrad = cctx.createLinearGradient(0, py, 0, py + plankH);
    pGrad.addColorStop(0, `rgb(${baseR + 7},${baseG + 6},${baseB + 5})`);
    pGrad.addColorStop(0.75, `rgb(${baseR},${baseG},${baseB})`);
    pGrad.addColorStop(1, `rgb(${Math.max(12, baseR - 14)},${Math.max(10, baseG - 12)},${Math.max(8, baseB - 10)})`);
    cctx.fillStyle = pGrad;
    cctx.fillRect(0, py, 512, plankH);

    // Subtle wood grain fibers
    for (let g = 0; g < 18; g++) {
      cctx.fillStyle = g % 2 === 0 ? 'rgba(12,10,8,0.28)' : 'rgba(72,62,52,0.14)';
      cctx.fillRect(rand() * 512, py + 3 + rand() * (plankH - 6), 30 + rand() * 110, 1.5);
    }
    // Deep clapboard shadow lip under each horizontal board
    cctx.fillStyle = '#120f0d';
    cctx.fillRect(0, py + plankH - 3, 512, 3);
    cctx.fillStyle = 'rgba(110,96,82,0.18)';
    cctx.fillRect(0, py, 512, 1.5);
  }
  // Vertical weathering streaks & mildew near bottom
  for (let s = 0; s < 26; s++) {
    const sx = rand() * 512;
    cctx.fillStyle = 'rgba(18,20,16,0.22)';
    cctx.fillRect(sx, rand() * 320, 4 + rand() * 10, 140 + rand() * 180);
  }

  grime(cctx, 512, 512, 1.3);
  // 3. Interior Dark Aged Timber & Moldy Limewash Wall
  const ic = mkCanvas(256, 256);
  const ictx = ic.getContext('2d')!;
  ictx.fillStyle = '#363029';
  ictx.fillRect(0, 0, 256, 256);
  for (let p = 0; p < 8; p++) {
    const py = p * 32;
    const tone = 46 + Math.floor(rand() * 14);
    ictx.fillStyle = `rgb(${tone + 6},${tone},${tone - 6})`;
    ictx.fillRect(0, py, 256, 31);
    ictx.fillStyle = '#1e1915';
    ictx.fillRect(0, py + 30, 256, 2);
  }
  for (let i = 0; i < 40; i++) {
    ictx.fillStyle = 'rgba(20,24,18,0.18)';
    ictx.beginPath();
    ictx.arc(rand() * 256, rand() * 256, 8 + rand() * 22, 0, Math.PI * 2);
    ictx.fill();
  }

  grime(ictx, 256, 256, 1.6);
  // 4. Aged Clay Roof Tiles (#4a3326 weathered dull tiles + moss/soot)
  const rc = mkCanvas(512, 512);
  const rctx = rc.getContext('2d')!;
  rctx.fillStyle = '#3d291e';
  rctx.fillRect(0, 0, 512, 512);
  const tCols = 12;
  const tRows = 14;
  const tw = 512 / tCols;
  const th = 512 / tRows;
  for (let r = 0; r < tRows; r++) {
    const y0 = r * th;
    for (let c = 0; c < tCols; c++) {
      const x0 = c * tw;
      const v = Math.floor(rand() * 22) - 10;
      const rr = Math.min(255, Math.max(20, 74 + v));
      const gg = Math.min(255, Math.max(15, 51 + Math.floor(v * 0.7)));
      const bb = Math.min(255, Math.max(12, 38 + Math.floor(v * 0.5)));
      const tg = rctx.createLinearGradient(x0, y0, x0 + tw, y0);
      tg.addColorStop(0, `rgb(${rr - 14},${gg - 10},${bb - 8})`);
      tg.addColorStop(0.45, `rgb(${rr + 6},${gg + 4},${bb + 3})`);
      tg.addColorStop(1, `rgb(${rr - 18},${gg - 12},${bb - 10})`);
      rctx.fillStyle = tg;
      rctx.fillRect(x0 + 1, y0 + 1, tw - 2, th - 3);
      rctx.fillStyle = '#201510';
      rctx.fillRect(x0, y0 + th - 3, tw, 3);
    }
  }
  for (let m = 0; m < 45; m++) {
    rctx.fillStyle = m % 3 === 0 ? 'rgba(32,38,24,0.28)' : 'rgba(18,14,12,0.24)';
    rctx.beginPath();
    rctx.arc(rand() * 512, rand() * 512, 10 + rand() * 30, 0, Math.PI * 2);
    rctx.fill();
  }

  grime(rctx, 512, 512, 1.0);
  // 5. Dark Teak Timber (kuda-kuda, beams, doors)
  const tc = mkCanvas(256, 256);
  const tctx = tc.getContext('2d')!;
  tctx.fillStyle = '#2e2219';
  tctx.fillRect(0, 0, 256, 256);
  for (let g = 0; g < 90; g++) {
    tctx.fillStyle = g % 2 === 0 ? 'rgba(18,12,9,0.34)' : 'rgba(72,54,40,0.16)';
    tctx.fillRect(0, rand() * 256, 256, 1 + rand() * 3);
  }

  grime(tctx, 256, 256, 0.8);
  // 6. Floor 1 Worn Colonial Terracotta / Slate Tiles
  const f1c = mkCanvas(256, 256);
  const f1ctx = f1c.getContext('2d')!;
  f1ctx.fillStyle = '#312e2a';
  f1ctx.fillRect(0, 0, 256, 256);
  const fSize = 64;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const dark = (r + c) % 2 === 0;
      const d = Math.floor(rand() * 10) - 5;
      f1ctx.fillStyle = dark
        ? `rgb(${48 + d},${44 + d},${40 + d})`
        : `rgb(${68 + d},${62 + d},${54 + d})`;
      f1ctx.fillRect(c * fSize + 2, r * fSize + 2, fSize - 4, fSize - 4);
      f1ctx.strokeStyle = 'rgba(20,18,16,0.65)';
      f1ctx.strokeRect(c * fSize + 1, r * fSize + 1, fSize - 2, fSize - 2);
    }
  }
  for (let s = 0; s < 35; s++) {
    f1ctx.fillStyle = 'rgba(24,22,18,0.22)';
    f1ctx.beginPath();
    f1ctx.arc(rand() * 256, rand() * 256, 6 + rand() * 18, 0, Math.PI * 2);
    f1ctx.fill();
  }

  grime(f1ctx, 256, 256, 1.4);
  // 7. Floor 2 Aged Attic Floorboards
  const f2c = mkCanvas(256, 256);
  const f2ctx = f2c.getContext('2d')!;
  f2ctx.fillStyle = '#281f17';
  f2ctx.fillRect(0, 0, 256, 256);
  for (let b = 0; b < 8; b++) {
    const bx = b * 32;
    const tone = 38 + Math.floor(rand() * 12);
    f2ctx.fillStyle = `rgb(${tone + 10},${tone + 2},${tone - 6})`;
    f2ctx.fillRect(bx + 1, 0, 30, 256);
    f2ctx.fillStyle = '#15100c';
    f2ctx.fillRect(bx, 0, 2, 256);
  }
  for (let j = 0; j < 20; j++) {
    f2ctx.fillStyle = 'rgba(15,12,9,0.38)';
    f2ctx.fillRect(Math.floor(rand() * 8) * 32, rand() * 256, 32, 2);
  }

  grime(f2ctx, 256, 256, 1.2);
  // 8. Dark Dusty Frosted Glass
  const gc = mkCanvas(128, 128);
  const gctx = gc.getContext('2d')!;
  const gg = gctx.createRadialGradient(64, 64, 12, 64, 64, 86);
  gg.addColorStop(0, '#1e282d');
  gg.addColorStop(0.7, '#141b1f');
  gg.addColorStop(1, '#0b0e11');
  gctx.fillStyle = gg;
  gctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 36; i++) {
    gctx.fillStyle = 'rgba(140,148,142,0.06)';
    gctx.beginPath();
    gctx.arc(rand() * 128, rand() * 128, 5 + rand() * 14, 0, Math.PI * 2);
    gctx.fill();
  }

  // 9. Grimey Colonial Bathroom Tile
  const bc = mkCanvas(128, 128);
  const bctx = bc.getContext('2d')!;
  bctx.fillStyle = '#4a4e49';
  bctx.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sh = 66 + Math.floor(rand() * 16);
      bctx.fillStyle = `rgb(${sh},${sh + 4},${sh - 2})`;
      bctx.fillRect(c * 16 + 1, r * 16 + 1, 14, 14);
    }
  }

  cachedPlantationTex = {
    riverStone: mkTex(sc, 3.0, 1.0),
    darkClapboard: mkTex(cc, 2.2, 1.6),
    interiorWall: mkTex(ic, 2.0, 1.2),
    clayRoof: mkTex(rc, 3.6, 2.4),
    teakTimber: mkTex(tc, 1.0, 1.0),
    floorTileF1: mkTex(f1c, 3.5, 4.5),
    floorWoodF2: mkTex(f2c, 3.0, 4.0),
    frostedGlass: mkTex(gc, 1, 1),
    bathroomTile: mkTex(bc, 2.0, 2.0)
  };
  return cachedPlantationTex;
}

function makeHouseSignMat(T: typeof THREE, title: string, subText?: string): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#18130f';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#6f5a38';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#cbc1ab';
  ctx.textAlign = 'center';
  ctx.font = 'bold 31px Georgia, serif';
  ctx.fillText(title, 256, subText ? 58 : 74);
  if (subText) {
    ctx.fillStyle = '#9a8e76';
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText(subText, 256, 94);
  }
  const tex = new T.CanvasTexture(c);
  tex.encoding = T.sRGBEncoding;
  tex.needsUpdate = true;
  return new T.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.08, envMapIntensity: 0.16 });
}

/**
 * Builds the 10.0m x 14.0m (9.8m peak) Dutch Colonial Plantation House ("Rumah Perkebunan 1928"):
 * - Black river-stone foundation with crisp white mortar lines (0.90m plinth + terrain skirt)
 * - Dark weathered horizontal clapboard wooden siding (roughness 0.92)
 * - Steep mountain gable clay-tile roof (~40 deg slope) with exposed dark teak attic collar trusses
 * - Projecting Floor 2 front balcony + vertical wooden balustrade (InstancedMesh)
 * - White square-grid wooden lattice windows on Floor 1 & Floor 2 (InstancedMesh)
 * - Full walkable interior partitions on Lantai 1 (Teras Depan, Ruang Tamu Utama, Ruang Makan,
 *   Kamar Tidur 1, Kamar Mandi, Dapur & Gudang Belakang, Teras Belakang, Tangga Kayu)
 *   and Lantai 2 / Loteng (Tangga Turun, Koridor Atas, Kamar Tidur 2, Kamar Tidur 3, Ruang Gudang Loteng, Balkon Depan).
 */
export function buildColonialPlantationHouse(
  T: typeof THREE,
  opts: ColonialPlantationHouseOptions = {}
): ColonialPlantationHouseResult {
  const tex = ensurePlantationTextures(T);
  const group = new T.Group();
  group.name = 'ColonialPlantationHouse';

  // Dimensions from blueprint (10.0m x 14.0m, ridge 9.80m)
  const W = 10.0;
  const D = 14.0;
  const halfW = W * 0.5; // 5.0
  const halfD = D * 0.5; // 7.0
  const plinthH = 0.90;
  const f1FloorY = plinthH; // 0.90
  const f1CeilingH = 3.40;
  const f2FloorY = f1FloorY + f1CeilingH; // 4.30
  const f2WallTopY = f2FloorY + 1.25; // 5.55m knee wall perimeter so steep attic rooms are comfortably walkable
  const ridgeY = 9.80; // Blueprint Total Height ~9.80m
  const skirtDepth = Math.max(1.2, opts.foundationSkirtDepth ?? 2.4);

  // Materials calibrated for dark colonial horror atmosphere
  const stoneFoundationMat = new T.MeshStandardMaterial({
    map: tex.riverStone,
    color: 0xe4e1d4,
    roughness: 0.94,
    metalness: 0.04,
    envMapIntensity: 0.12
  });
  const darkClapboardMat = new T.MeshStandardMaterial({
    map: tex.darkClapboard,
    color: 0x8a8076,
    roughness: 0.92,
    metalness: 0.03,
    envMapIntensity: 0.12
  });
  const interiorWoodWallMat = new T.MeshStandardMaterial({
    map: tex.interiorWall,
    color: 0x867d70,
    roughness: 0.90,
    metalness: 0.03,
    envMapIntensity: 0.12
  });
  const clayRoofMat = new T.MeshStandardMaterial({
    map: tex.clayRoof,
    color: 0x6a5042,
    roughness: 0.90,
    metalness: 0.04,
    envMapIntensity: 0.14
  });
  const teakTimberMat = new T.MeshStandardMaterial({
    map: tex.teakTimber,
    color: 0x76644f,
    roughness: 0.88,
    metalness: 0.04,
    envMapIntensity: 0.14
  });
  const whiteLatticeMat = new T.MeshStandardMaterial({
    color: 0x817d72,
    roughness: 0.86,
    metalness: 0.04,
    envMapIntensity: 0.18
  });
  const frostedGlassMat = new T.MeshStandardMaterial({
    map: tex.frostedGlass,
    color: 0x8ea0a8,
    roughness: 0.35,
    metalness: 0.18,
    envMapIntensity: 0.25
  });
  const floorTileF1Mat = new T.MeshStandardMaterial({
    map: tex.floorTileF1,
    color: 0x8b867c,
    roughness: 0.64,
    metalness: 0.06,
    envMapIntensity: 0.18
  });
  const floorWoodF2Mat = new T.MeshStandardMaterial({
    map: tex.floorWoodF2,
    color: 0x86776a,
    roughness: 0.86,
    metalness: 0.04,
    envMapIntensity: 0.14
  });
  const bathroomTileMat = new T.MeshStandardMaterial({
    map: tex.bathroomTile,
    color: 0x9da39a,
    roughness: 0.52,
    metalness: 0.08,
    envMapIntensity: 0.20
  });
  const capStoneMat = new T.MeshStandardMaterial({
    color: 0x5c5b55,
    roughness: 0.92,
    metalness: 0.03,
    envMapIntensity: 0.12
  });

  const colliders: PlantationHouseCollider[] = [];
  const floorZonesLocal: PlantationFloorZoneLocal[] = [];

  const registerCol = (
    cx: number,
    cz: number,
    hx: number,
    hz: number,
    minY: number,
    maxY: number,
    tag: string,
    carSolid = false
  ) => {
    const col: PlantationHouseCollider = { cx, cz, hx, hz, minY, maxY, tag, carSolid };
    colliders.push(col);
    if (opts.onRegisterCollider) opts.onRegisterCollider(col);
  };

  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    yCenter: number,
    z: number,
    mat: THREE.Material
  ) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x, yCenter, z);
    group.add(m);
    return m;
  };

  // Helper: Wall along X or Z spanning [a0..a1] at fixed coordinate, optionally registering AABB collider
  const addWallSpanX = (
    x0: number,
    x1: number,
    zCenter: number,
    thickness: number,
    yBot: number,
    yTop: number,
    mat: THREE.Material,
    colTag?: string,
    colMinY = yBot,
    colMaxY = yTop
  ) => {
    const len = x1 - x0;
    if (len <= 0.02 || yTop <= yBot) return;
    const cx = (x0 + x1) * 0.5;
    addBox(len, yTop - yBot, thickness, cx, (yBot + yTop) * 0.5, zCenter, mat);
    if (colTag) registerCol(cx, zCenter, len * 0.5, thickness * 0.5, colMinY, colMaxY, colTag, false);
  };

  const addWallSpanZ = (
    z0: number,
    z1: number,
    xCenter: number,
    thickness: number,
    yBot: number,
    yTop: number,
    mat: THREE.Material,
    colTag?: string,
    colMinY = yBot,
    colMaxY = yTop
  ) => {
    const len = z1 - z0;
    if (len <= 0.02 || yTop <= yBot) return;
    const cz = (z0 + z1) * 0.5;
    addBox(thickness, yTop - yBot, len, xCenter, (yBot + yTop) * 0.5, cz, mat);
    if (colTag) registerCol(xCenter, cz, thickness * 0.5, len * 0.5, colMinY, colMaxY, colTag, false);
  };

  // ============================================================================
  // 1. PONDASI BATU KALI HITAM BER-NAT PUTIH (0.90m Plinth + Subterranean Skirt)
  // ============================================================================
  // Per-face stone materials so river-stone scale stays constant on the 10m and 14m faces
  const mkStone = (rx: number, ry: number) => {
    const t = tex.riverStone.clone();
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return new T.MeshStandardMaterial({
      map: t,
      bumpMap: t,
      bumpScale: 1.4,
      color: 0xe4e1d4,
      roughness: 0.95,
      metalness: 0.02,
      envMapIntensity: 0.1
    });
  };
  const bandH = 0.84;
  const stoneSideX = mkStone(D / 2.85, bandH / 1.55);
  const stoneSideZ = mkStone(W / 2.85, bandH / 1.55);
  const stoneCapTop = new T.MeshStandardMaterial({ color: 0x4a4943, roughness: 0.95, envMapIntensity: 0.08 });
  const plinthBand = new T.Mesh(
    new T.BoxGeometry(W + 0.16, bandH, D + 0.16),
    [stoneSideX, stoneSideX, stoneCapTop, stoneCapTop, stoneSideZ, stoneSideZ]
  );
  plinthBand.position.set(0, bandH * 0.5, 0);
  group.add(plinthBand);
  // Deep dark skirt below ground level (terrain never leaves gaps)
  const skirtMat = new T.MeshStandardMaterial({ color: 0x2a2924, roughness: 0.97, envMapIntensity: 0.05 });
  addBox(W + 0.14, skirtDepth, D + 0.14, 0, -skirtDepth * 0.5 + 0.01, 0, skirtMat);
  // Subtle stone cap ledge all around plinth top (top y=0.87, below floor 0.912 and steps 0.90 => no z-fighting)
  addBox(W + 0.24, 0.06, D + 0.24, 0, 0.84, 0, capStoneMat);
  // Solid ground plinth colliders leaving front & rear entrance stair notches completely unobstructed!
  // Main interior body stops at z = ±6.78 (so stepping onto porch top landing from stairs never catches an edge)
  const plinthColMaxY = plinthH - 0.25;
  registerCol(0.0, 0.0, halfW + 0.12, halfD - 0.22, -2.5, plinthColMaxY, 'plantation-plinth-core', true);
  // Front stone plinth edge left & right of front steps (x in [2.45..4.75] is clear for steps)
  registerCol(-1.34, halfD - 0.04, 3.78, 0.18, -2.5, plinthColMaxY, 'plantation-plinth-front-w', true);
  registerCol(4.94, halfD - 0.04, 0.18, 0.18, -2.5, plinthColMaxY, 'plantation-plinth-front-e', true);
  // Rear stone plinth edge left & right of rear steps (x in [-0.45..+1.45] is clear for steps)
  registerCol(-2.79, -halfD + 0.04, 2.33, 0.18, -2.5, plinthColMaxY, 'plantation-plinth-rear-w', true);
  registerCol(3.29, -halfD + 0.04, 1.83, 0.18, -2.5, plinthColMaxY, 'plantation-plinth-rear-e', true);

  // ============================================================================
  // 2. TANGGA MASUK BATU (Front-Right Entrance Stairs & Rear Terrace Stairs)
  // ============================================================================
  const stairMatricesWood: THREE.Matrix4[] = [];
  const stairMatricesStone: THREE.Matrix4[] = [];
  const whiteBarMatrices: THREE.Matrix4[] = [];
  const glassMatrices: THREE.Matrix4[] = [];
  const balusterMatrices: THREE.Matrix4[] = [];

  const pushMatrix = (
    arr: THREE.Matrix4[],
    sx: number,
    sy: number,
    sz: number,
    px: number,
    py: number,
    pz: number
  ) => {
    const m = new T.Matrix4();
    m.compose(
      new T.Vector3(px, py, pz),
      new T.Quaternion(),
      new T.Vector3(sx, sy, sz)
    );
    arr.push(m);
  };

  // Weathered concrete/stone slab texture for entrance steps (clear tread vs riser, lighter nosing, moss)
  const stepCanvas = document.createElement('canvas');
  stepCanvas.width = 256;
  stepCanvas.height = 128;
  {
    const sx = stepCanvas.getContext('2d')!;
    sx.fillStyle = '#6d6a60';
    sx.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 900; i++) {
      const v = 70 + Math.floor(Math.random() * 40);
      sx.fillStyle = `rgba(${v},${v - 2},${v - 8},0.35)`;
      sx.fillRect(Math.random() * 256, Math.random() * 128, 2 + Math.random() * 4, 2 + Math.random() * 3);
    }
    for (let i = 0; i < 14; i++) {
      const gx = Math.random() * 256, gy = Math.random() * 128, gr = 8 + Math.random() * 20;
      const gg = sx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      gg.addColorStop(0, 'rgba(30,42,26,0.55)');
      gg.addColorStop(1, 'rgba(30,42,26,0)');
      sx.fillStyle = gg;
      sx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    }
    sx.fillStyle = 'rgba(190,186,170,0.45)';
    sx.fillRect(0, 0, 256, 6);
    sx.fillStyle = 'rgba(10,9,8,0.7)';
    sx.fillRect(0, 122, 256, 6);
    sx.strokeStyle = 'rgba(12,10,8,0.6)';
    sx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      sx.beginPath();
      sx.moveTo(Math.random() * 256, 0);
      sx.lineTo(Math.random() * 256, 128);
      sx.stroke();
    }
  }
  const stepTex = new T.CanvasTexture(stepCanvas);
  stepTex.encoding = T.sRGBEncoding;
  stepTex.anisotropy = 8;
  const stepMat = new T.MeshStandardMaterial({ map: stepTex, bumpMap: stepTex, bumpScale: 1.2, color: 0xd8d4c6, roughness: 0.95, envMapIntensity: 0.1 });
  const cheekStone = mkStone(0.6, 0.4);

  // Front stone entrance stairs at Front-Right (x = 2.45..4.75, z = 7.00..8.30)
  const frontStairCx = 3.60;
  const frontStairW = 2.30;
  const numFrontSteps = 5;
  for (let i = 0; i < numFrontSteps; i++) {
    const frac = (i + 1) / numFrontSteps;
    const stepH = plinthH * frac;
    const stepZ = 8.20 - i * 0.28;
    pushMatrix(stairMatricesStone, frontStairW, stepH + 0.45, 0.30, frontStairCx, stepH * 0.5 - 0.225, stepZ);
  }
  // Cheek stone walls flanking front steps (matches blueprint Front Elevation porch pillars)
  addBox(0.32, plinthH + 0.22, 1.45, 2.32, plinthH * 0.5 - 0.10, 7.65, cheekStone);
  addBox(0.38, plinthH + 0.32, 1.45, 4.88, plinthH * 0.5 - 0.06, 7.65, cheekStone);
  addBox(0.46, 0.10, 0.46, 4.88, plinthH + 0.16, 8.28, capStoneMat);
  registerCol(2.32, 7.65, 0.16, 0.72, -1.0, plinthH + 0.55, 'plantation-front-cheek-l', true);
  registerCol(4.88, 7.65, 0.20, 0.72, -1.0, plinthH + 0.55, 'plantation-front-cheek-r', true);

  // Rear stone steps at Teras Belakang (x = -0.45..+1.45, z = -7.00..-8.20)
  const rearStairCx = 0.50;
  for (let i = 0; i < numFrontSteps; i++) {
    const frac = (i + 1) / numFrontSteps;
    const stepH = plinthH * frac;
    const stepZ = -8.12 + i * 0.26;
    pushMatrix(stairMatricesStone, 1.80, stepH + 0.45, 0.28, rearStairCx, stepH * 0.5 - 0.225, stepZ);
  }
  addBox(0.24, plinthH + 0.12, 1.30, -0.48, plinthH * 0.5 - 0.10, -7.65, cheekStone);
  addBox(0.24, plinthH + 0.12, 1.30, 1.48, plinthH * 0.5 - 0.10, -7.65, cheekStone);

  // ============================================================================
  // 3. LANTAI 1 DECK & INTERIOR ROOM FLOORS (y = 0.90m)
  // ============================================================================
  // Main house F1 floor slab
  // top at 0.912: strictly above plinth cap (0.87) and entrance step tops (0.90) so no coplanar z-fighting
  addBox(W - 0.08, 0.14, D - 0.08, 0, f1FloorY + 0.012 - 0.07, 0, floorTileF1Mat);
  // Bathroom distinct grimy tile inlay (x in [-5..-2], z in [-1.8..+1.8])
  addBox(2.96, 0.02, 3.56, -3.50, f1FloorY + 0.022, 0.0, bathroomTileMat);

  // ============================================================================
  // 4. LANTAI 1 EXTERIOR & INTERIOR WALLS (y = 0.90 .. 4.30, H = 3.40m)
  // ============================================================================
  const f1Top = f2FloorY - 0.06; // wall tops hidden inside F2 slab (4.12..4.30) => no coplanar flicker
  const f1MinY = 0.65;
  const f1MaxY = f2FloorY - 0.06; // 4.24
  const extT = 0.20;
  const intT = 0.16;
  const doorH = 2.38;

  // --- Exterior South (Front, z = +6.90) from x = -5.00 .. +2.20 (Teras Depan on +2.20..+5.00 is open front!) ---
  addWallSpanX(-halfW, 2.20, halfD - extT * 0.5, extT, f1FloorY, f1Top, darkClapboardMat, 'plantation-f1-front-wall', f1MinY, f1MaxY);

  // Teras Depan front/east posts & low parapet walls (x = +2.20..+5.00, z = +3.60..+7.00)
  // Corner stone/timber porch pillar at (x=+4.86, z=+6.86)
  addBox(0.32, f1CeilingH, 0.32, 4.84, f1FloorY + f1CeilingH * 0.5, 6.84, teakTimberMat);
  registerCol(4.84, 6.84, 0.18, 0.18, f1MinY, f1MaxY, 'plantation-porch-corner-post', false);
  // Vertical verandah support posts along front facade supporting the projecting Balcony & Eave
  for (const px of [-3.40, -1.55, 0.35, 2.15]) {
    addBox(0.20, f1CeilingH, 0.20, px, f1FloorY + f1CeilingH * 0.5, 7.06, teakTimberMat);
  }
  // Low parapet railing along East edge of Teras Depan (x = +4.90, z = +3.60..+6.80)
  addWallSpanZ(3.60, 6.80, 4.90, 0.18, f1FloorY, f1FloorY + 0.96, darkClapboardMat, 'plantation-porch-east-rail', f1MinY, f1MaxY);
  // Side wooden pillar under roof at East edge of Teras Depan (z = +5.20)
  addBox(0.20, f1CeilingH, 0.20, 4.90, f1FloorY + f1CeilingH * 0.5, 5.20, teakTimberMat);

  // Porch inner back wall (z = +3.60, x = +2.20..+5.00) with FRONT ENTRANCE DOOR at x = +3.55 (width 1.40m)
  addWallSpanX(2.20, 2.85, 3.60, extT, f1FloorY, f1Top, darkClapboardMat, 'plantation-porch-inner-l', f1MinY, f1MaxY);
  addWallSpanX(4.25, 5.00, 3.60, extT, f1FloorY, f1Top, darkClapboardMat, 'plantation-porch-inner-r', f1MinY, f1MaxY);
  addWallSpanX(2.85, 4.25, 3.60, extT, f1FloorY + doorH, f1Top, darkClapboardMat); // Door header above 2.38m

  // --- Exterior West Wall (x = -4.90, z = -7.00 .. +7.00) ---
  addWallSpanZ(-halfD, halfD, -halfW + extT * 0.5, extT, f1FloorY, f1Top, darkClapboardMat, 'plantation-f1-west', f1MinY, f1MaxY);

  // --- Exterior East Wall (x = +4.90, z = -7.00 .. +3.60) ---
  addWallSpanZ(-halfD, 3.60, halfW - extT * 0.5, extT, f1FloorY, f1Top, darkClapboardMat, 'plantation-f1-east', f1MinY, f1MaxY);

  // --- Exterior North (Rear Wall, z = -6.90) with Back Terrace Exit Door at x = +0.50 (width 1.30m) ---
  // Notice Teras Belakang covers x = -1.40..+2.20, z = -7.00..-4.60 (open porch recess or rear exit wall!)
  // Rear wall along z = -6.90 leaves open rear doorway [-0.15 .. +1.15] so player can escape through Teras Belakang!
  addWallSpanX(-halfW, -0.15, -halfD + extT * 0.5, extT, f1FloorY, f1Top, darkClapboardMat, 'plantation-f1-north-w', f1MinY, f1MaxY);
  addWallSpanX(1.15, halfW, -halfD + extT * 0.5, extT, f1FloorY, f1Top, darkClapboardMat, 'plantation-f1-north-e', f1MinY, f1MaxY);
  addWallSpanX(-0.15, 1.15, -halfD + extT * 0.5, extT, f1FloorY + doorH, f1Top, darkClapboardMat);

  // --- LANTAI 1 INTERIOR PARTITIONS ---
  // West Wing Spine Wall at x = -2.00 (separates Kamar Tidur 1 / Kamar Mandi from Ruang Tamu / Hall)
  // Kamar Tidur 1 doorway: z in [3.20 .. 4.45]
  // Kamar Mandi doorway: z in [-0.45 .. +0.75]
  addWallSpanZ(4.45, halfD - extT, -2.00, intT, f1FloorY, f1Top, interiorWoodWallMat, 'plantation-f1-wspine-1', f1MinY, f1MaxY);
  addWallSpanZ(3.20, 4.45, -2.00, intT, f1FloorY + doorH, f1Top, interiorWoodWallMat);
  addWallSpanZ(0.75, 3.20, -2.00, intT, f1FloorY, f1Top, interiorWoodWallMat, 'plantation-f1-wspine-2', f1MinY, f1MaxY);
  addWallSpanZ(-0.45, 0.75, -2.00, intT, f1FloorY + doorH, f1Top, interiorWoodWallMat);
  addWallSpanZ(-1.80, -0.45, -2.00, intT, f1FloorY, f1Top, interiorWoodWallMat, 'plantation-f1-wspine-3', f1MinY, f1MaxY);

  // Dapur & Gudang Belakang Spine Wall at x = -1.50 (z = -6.90 .. -1.80) -> 3.50m width matching blueprint!
  // Doorway to Dapur: z in [-4.00 .. -2.70]
  // Open full-height passage (z -4.30..-2.40) = the staircase landing, so the stair never clips a door header
  addWallSpanZ(-2.40, -1.80, -1.50, intT, f1FloorY, f1Top, interiorWoodWallMat, 'plantation-f1-dapur-s', f1MinY, f1MaxY);
  addWallSpanZ(-halfD + extT, -4.30, -1.50, intT, f1FloorY, f1Top, interiorWoodWallMat, 'plantation-f1-dapur-n', f1MinY, f1MaxY);

  // Horizontal dividers in West Wing:
  // Between Kamar Tidur 1 & Kamar Mandi (z = +1.80, x = -4.90 .. -2.00)
  addWallSpanX(-halfW + extT, -2.00, 1.80, intT, f1FloorY, f1Top, interiorWoodWallMat, 'plantation-f1-kt1-km', f1MinY, f1MaxY);
  // Between Kamar Mandi & Dapur/Gudang (z = -1.80, x = -4.90 .. -1.50)
  addWallSpanX(-halfW + extT, -1.50, -1.80, intT, f1FloorY, f1Top, interiorWoodWallMat, 'plantation-f1-km-dapur', f1MinY, f1MaxY);

  // East Wing Spine Wall at x = +2.20 (separates Ruang Tamu / Tangga Hall from Teras Depan / Ruang Makan)
  // Solid along Teras Depan [3.60 .. 6.90] so locked Front Door is not bypassed; wide archway [0.80 .. 2.70] into Ruang Makan;
  // wall [ -2.40 .. +0.80 ], rear dining archway [-4.30 .. -2.40] so stairs/back terrace circulate smoothly!
  addWallSpanZ(2.70, halfD - extT, 2.20, intT, f1FloorY, f1Top, interiorWoodWallMat, 'plantation-f1-espine-front', f1MinY, f1MaxY);
  addWallSpanZ(0.80, 2.70, 2.20, intT, f1FloorY + doorH, f1Top, interiorWoodWallMat);
  addWallSpanZ(-2.40, 0.80, 2.20, intT, f1FloorY, f1Top, interiorWoodWallMat, 'plantation-f1-espine-mid', f1MinY, f1MaxY);
  addWallSpanZ(-4.30, -2.40, 2.20, intT, f1FloorY + doorH, f1Top, interiorWoodWallMat);
  addWallSpanZ(-halfD + extT, -4.30, 2.20, intT, f1FloorY, f1Top, interiorWoodWallMat, 'plantation-f1-espine-rear', f1MinY, f1MaxY);

  // ============================================================================
  // 5. INTERIOR WOODEN STAIRCASE (F1 y=0.90 -> F2 y=4.30)
  //    Located in center stair hall: z = -4.55 .. -2.55, rising East(+1.95) -> West(-2.15)
  // ============================================================================
  const stairXStart = 1.95; // bottom at F1
  const stairXEnd = -2.15;  // top landing at F2
  const stairRun = stairXStart - stairXEnd; // 4.10m
  const stairZCenter = -3.55;
  const stairDepthZ = 1.88;
  const stairSteps = 16;
  for (let i = 0; i < stairSteps; i++) {
    const frac = (i + 0.5) / stairSteps;
    const sx = stairXStart - frac * stairRun;
    const sy = f1FloorY + frac * f1CeilingH - 0.08;
    void sy;
    const treadTop = f1FloorY + frac * f1CeilingH;
    const blockH = f1CeilingH / stairSteps + 0.14;
    pushMatrix(stairMatricesWood, (stairRun / stairSteps) + 0.02, blockH, stairDepthZ, sx, treadTop - blockH * 0.5, stairZCenter);
  }
  // Angled wooden stringer beams under staircase (avoid clipping player walking under if any, tucked along edges)
  const stairLenDiag = Math.hypot(stairRun, f1CeilingH);
  const stairPitch = Math.atan2(f1CeilingH, stairRun);
  for (const szSide of [stairZCenter - stairDepthZ * 0.5 + 0.06, stairZCenter + stairDepthZ * 0.5 - 0.06]) {
    const strg = new T.Mesh(new T.BoxGeometry(stairLenDiag, 0.18, 0.10), teakTimberMat);
    strg.position.set((stairXStart + stairXEnd) * 0.5, (f1FloorY + f2FloorY) * 0.5 - 0.14, szSide);
    strg.rotation.z = -stairPitch;
    group.add(strg);
  }
  // Stair balusters + sloped wooden handrails on both sides of the stair flight
  for (const szRail of [stairZCenter - stairDepthZ * 0.5 + 0.05, stairZCenter + stairDepthZ * 0.5 - 0.05]) {
    const rail = new T.Mesh(new T.BoxGeometry(stairLenDiag + 0.1, 0.07, 0.08), teakTimberMat);
    rail.position.set((stairXStart + stairXEnd) * 0.5, (f1FloorY + f2FloorY) * 0.5 + 0.86, szRail);
    rail.rotation.z = -stairPitch;
    group.add(rail);
    for (let b = 0; b <= 9; b++) {
      const f = b / 9;
      const bx = stairXStart - f * stairRun;
      const by = f1FloorY + f * f1CeilingH + 0.43;
      pushMatrix(balusterMatrices, 0.055, 0.86, 0.055, bx, by, szRail);
    }
  }
  // Solid side guard colliders flanking the stair opening on Floor 1/2 so player climbs straight smoothly
  // Active only once the player is >1.55m up the flight (minY 3.0) => can enter from the side at the bottom & walk under the high end
  registerCol(0.0, stairZCenter - stairDepthZ * 0.5 - 0.05, stairRun * 0.48, 0.07, 3.0, f2FloorY + 1.1, 'plantation-stair-side-n', false);
  registerCol(0.0, stairZCenter + stairDepthZ * 0.5 + 0.05, stairRun * 0.48, 0.07, 3.0, f2FloorY + 1.1, 'plantation-stair-side-s', false);

  // ============================================================================
  // 6. LANTAI 2 DECK SLABS (y = 4.30m) + STAIRWELL OPENING & BALKON DEPAN MENONJOL
  // ============================================================================
  const slabT = 0.18;
  const slabY = f2FloorY - slabT * 0.5;
  // South F2 Slab (z = -2.45 .. +6.95, full width x = -4.95 .. +4.95)
  addBox(W + 0.04, slabT, 9.40, 0, slabY, 2.25, floorWoodF2Mat);
  // North F2 Slab (z = -6.95 .. -4.60, full width x = -4.95 .. +4.95)
  addBox(W + 0.04, slabT, 2.35, 0, slabY, -5.775, floorWoodF2Mat);
  // West Stair Landing F2 Slab (x = -4.95 .. -2.18, z = -4.60 .. -2.45)
  addBox(2.84, slabT, 2.15, -3.60, slabY, -3.525, floorWoodF2Mat);
  // East Rear F2 Slab (x = +1.98 .. +4.95, z = -4.60 .. -2.45)
  addBox(3.04, slabT, 2.15, 3.50, slabY, -3.525, floorWoodF2Mat);

  // Ceiling joists visible underneath on F1 ceiling (dark teak timber ribs)
  for (let jz = -6.4; jz <= 6.4; jz += 1.6) {
    if (jz > -4.6 && jz < -2.4) continue; // keep stair opening clear
    addBox(W - 0.3, 0.14, 0.12, 0, f2FloorY - 0.16, jz, teakTimberMat);
  }

  // Projecting Front Balcony (Balkon Lantai 2 Menonjol): x in [-3.40 .. +2.20] (5.60m), z in [+7.00 .. +8.35] (1.35m deep)
  const balMinX = -3.40;
  const balMaxX = 2.20;
  const balW = balMaxX - balMinX;
  const balCx = (balMinX + balMaxX) * 0.5; // -0.60
  const hasBalconyEscape = opts.includeBalconyEscapeStair !== false;
  addBox(balW, slabT, 1.40, balCx, slabY, 7.68, floorWoodF2Mat);
  // Timber fascia trim & vertical balusters around Balcony (InstancedMesh)
  addBox(balW + 0.08, 0.10, 0.10, balCx, f2FloorY + 0.98, 8.32, teakTimberMat);
  addBox(balW + 0.08, 0.08, 0.10, balCx, f2FloorY + 0.08, 8.32, teakTimberMat);
  if (!hasBalconyEscape) {
    addBox(0.10, 0.10, 1.40, balMinX + 0.05, f2FloorY + 0.98, 7.65, teakTimberMat);
  }
  addBox(0.10, 0.10, 1.40, balMaxX - 0.05, f2FloorY + 0.98, 7.65, teakTimberMat);
  for (let bx = balMinX + 0.08; bx <= balMaxX - 0.06; bx += 0.18) {
    pushMatrix(balusterMatrices, 0.055, 0.90, 0.055, bx, f2FloorY + 0.52, 8.32);
  }
  for (let bz = 7.08; bz <= 8.26; bz += 0.18) {
    if (!hasBalconyEscape) {
      pushMatrix(balusterMatrices, 0.055, 0.90, 0.055, balMinX + 0.05, f2FloorY + 0.52, bz);
    }
    pushMatrix(balusterMatrices, 0.055, 0.90, 0.055, balMaxX - 0.05, f2FloorY + 0.52, bz);
  }
  // Corner balcony posts
  for (const bpx of [balMinX + 0.06, -0.60, balMaxX - 0.06]) {
    addBox(0.12, 1.04, 0.12, bpx, f2FloorY + 0.52, 8.32, teakTimberMat);
  }
  // Balcony Colliders (solid waist-high guardrails on front & closed sides)
  registerCol(balCx, 8.32, balW * 0.5, 0.10, f2FloorY, f2FloorY + 1.5, 'plantation-balcony-rail-front', false);
  if (!hasBalconyEscape) {
    registerCol(balMinX + 0.05, 7.65, 0.10, 0.72, f2FloorY, f2FloorY + 1.5, 'plantation-balcony-rail-left', false);
  }
  registerCol(balMaxX - 0.05, 7.65, 0.10, 0.72, f2FloorY, f2FloorY + 1.5, 'plantation-balcony-rail-right', false);

  // Exterior Weathered Wooden Escape Staircase from left edge of Floor 2 Balcony (-3.40 -> -7.15, z = 7.72)
  if (hasBalconyEscape) {
    const escTopX = balMinX;
    const escBotX = -7.15;
    const escRun = escTopX - escBotX;
    const escZ = 7.72;
    const escW = 1.24;
    const escSteps = 14;
    for (let s = 0; s < escSteps; s++) {
      const f = (s + 0.5) / escSteps;
      const sx = escTopX - f * escRun;
      const sy = f2FloorY * (1 - f) - 0.05;
      pushMatrix(stairMatricesWood, (escRun / escSteps) + 0.06, 0.08, escW, sx, sy, escZ);
    }
    const escDiag = Math.hypot(escRun, f2FloorY);
    const escAng = Math.atan2(f2FloorY, escRun);
    for (const szSide of [escZ - escW * 0.5, escZ + escW * 0.5]) {
      const str = new T.Mesh(new T.BoxGeometry(escDiag, 0.16, 0.09), teakTimberMat);
      str.position.set((escTopX + escBotX) * 0.5, f2FloorY * 0.5 - 0.10, szSide);
      str.rotation.z = escAng;
      group.add(str);
      const rail = new T.Mesh(new T.BoxGeometry(escDiag, 0.07, 0.07), teakTimberMat);
      rail.position.set((escTopX + escBotX) * 0.5, f2FloorY * 0.5 + 0.85, szSide);
      rail.rotation.z = escAng;
      group.add(rail);
      for (let b = 0; b <= 7; b++) {
        const bf = b / 7;
        pushMatrix(balusterMatrices, 0.05, 0.86, 0.05, escTopX - bf * escRun, f2FloorY * (1 - bf) + 0.42, szSide);
      }
    }
    const escPad = new T.Mesh(new T.BoxGeometry(1.15, 1.40, 1.48), stoneFoundationMat);
    escPad.position.set(escBotX - 0.48, -0.65, escZ);
    group.add(escPad);
    for (const [px, pyTop] of [[-3.50, f2FloorY], [-5.28, f2FloorY * 0.5]]) {
      for (const pz of [escZ - escW * 0.5 + 0.04, escZ + escW * 0.5 - 0.04]) {
        const pH = pyTop + 1.5;
        addBox(0.14, pH, 0.14, px, pyTop - pH * 0.5, pz, teakTimberMat);
      }
    }
  }

  // Stairwell Safety Guardrail on Floor 2 (North & South & East borders; West x=-2.18 stays OPEN to step off stairs!)
  const swCx = (stairXStart + stairXEnd) * 0.5;
  addBox(stairRun + 0.1, 0.08, 0.08, swCx, f2FloorY + 0.96, -2.50, teakTimberMat);
  addBox(stairRun + 0.1, 0.08, 0.08, swCx, f2FloorY + 0.96, -4.58, teakTimberMat);
  addBox(0.08, 0.08, 2.12, stairXStart, f2FloorY + 0.96, stairZCenter, teakTimberMat);
  for (let gx = stairXEnd + 0.12; gx <= stairXStart; gx += 0.22) {
    pushMatrix(balusterMatrices, 0.05, 0.92, 0.05, gx, f2FloorY + 0.48, -2.50);
    pushMatrix(balusterMatrices, 0.05, 0.92, 0.05, gx, f2FloorY + 0.48, -4.58);
  }
  for (let gz = -4.52; gz <= -2.56; gz += 0.22) {
    pushMatrix(balusterMatrices, 0.05, 0.92, 0.05, stairXStart, f2FloorY + 0.48, gz);
  }
  registerCol(swCx, -2.50, stairRun * 0.5, 0.07, f2FloorY + 0.15, f2FloorY + 1.5, 'plantation-f2-stairwell-guard-s', false);
  registerCol(swCx, -4.58, stairRun * 0.5, 0.07, f2FloorY + 0.15, f2FloorY + 1.5, 'plantation-f2-stairwell-guard-n', false);
  registerCol(stairXStart, stairZCenter, 0.07, 1.05, f2FloorY + 0.15, f2FloorY + 1.5, 'plantation-f2-stairwell-guard-e', false);

  // ============================================================================
  // 7. LANTAI 2 / LOTENG WALLS & PARTITIONS + STEEP GABLE ROOF + TRUSSES
  // ============================================================================
  const f2MinY = f2FloorY + 0.10;
  const f2MaxY = ridgeY + 0.20;
  const f2PartTop = 7.45; // attic partition height (3.15m tall, tucked beneath collar tie & gable)

  // Knee side walls (x = ±4.90, y = 4.30 .. 5.55)
  addWallSpanZ(-halfD, halfD, -halfW + extT * 0.5, extT, f2FloorY, f2WallTopY, darkClapboardMat, 'plantation-f2-knee-west', f2MinY, f2MaxY);
  addWallSpanZ(-halfD, halfD, halfW - extT * 0.5, extT, f2FloorY, f2WallTopY, darkClapboardMat, 'plantation-f2-knee-east', f2MinY, f2MaxY);

  // Helper: Attic sloped gable triangular end wall (front z=+6.90 and rear z=-6.90)
  // Front wall has BALCONY DOOR opening in Koridor Atas (x = -0.60 .. +0.60, y = 4.30 .. 6.45)
  const gableTopAtX = (ax: number) => ridgeY - ((ridgeY - f2WallTopY) / halfW) * Math.abs(ax);

  // Rear solid gable end wall at z = -6.90
  const rearGableShape = new T.Shape();
  rearGableShape.moveTo(-halfW, f2FloorY);
  rearGableShape.lineTo(halfW, f2FloorY);
  rearGableShape.lineTo(halfW, f2WallTopY);
  rearGableShape.lineTo(0, ridgeY);
  rearGableShape.lineTo(-halfW, f2WallTopY);
  rearGableShape.closePath();
  const rearGableGeo = new T.ExtrudeGeometry(rearGableShape, { depth: extT, bevelEnabled: false });
  const rearGableMesh = new T.Mesh(rearGableGeo, darkClapboardMat);
  rearGableMesh.position.set(0, 0, -halfD);
  group.add(rearGableMesh);
  registerCol(0, -halfD + extT * 0.5, halfW, 0.14, f2MinY, f2MaxY, 'plantation-f2-gable-north', false);

  // Front gable end wall at z = +6.90 with open Balcony Door hole (x in [-0.60 .. +0.60], y in [4.30 .. 6.45])
  const frontGableShape = new T.Shape();
  frontGableShape.moveTo(-halfW, f2FloorY);
  frontGableShape.lineTo(-0.62, f2FloorY);
  frontGableShape.lineTo(-0.62, f2FloorY + 2.18);
  frontGableShape.lineTo(0.62, f2FloorY + 2.18);
  frontGableShape.lineTo(0.62, f2FloorY);
  frontGableShape.lineTo(halfW, f2FloorY);
  frontGableShape.lineTo(halfW, f2WallTopY);
  frontGableShape.lineTo(0, ridgeY);
  frontGableShape.lineTo(-halfW, f2WallTopY);
  frontGableShape.closePath();
  const frontGableGeo = new T.ExtrudeGeometry(frontGableShape, { depth: extT, bevelEnabled: false });
  const frontGableMesh = new T.Mesh(frontGableGeo, darkClapboardMat);
  frontGableMesh.position.set(0, 0, halfD - extT);
  group.add(frontGableMesh);
  registerCol(-2.81, halfD - extT * 0.5, 2.19, 0.14, f2MinY, f2MaxY, 'plantation-f2-gable-south-w', false);
  registerCol(2.81, halfD - extT * 0.5, 2.19, 0.14, f2MinY, f2MaxY, 'plantation-f2-gable-south-e', false);

  // Floor 2 Interior Room Partitions (matching DENAH LANTAI 2 / LOTENG):
  // - Kamar Tidur 2 (Anak): x = -4.90 .. -1.45, z = -1.80 .. +6.80 (door at x=-1.45, z in [1.40 .. 2.65])
  // - Koridor Atas: x = -1.45 .. +1.45, z = -1.80 .. +6.80
  // - Kamar Tidur 3: x = +1.45 .. +4.90, z = -1.80 .. +6.80 (door at x=+1.45, z in [1.40 .. 2.65])
  // - Rear divider z = -1.80 separating Koridor Atas from Ruang Gudang Loteng & Tangga Turun
  //   with open corridor arch [-0.65 .. +0.65] + Gudang doorway [+2.10 .. +3.25]
  const f2RoofCapLeft = Math.min(f2PartTop, gableTopAtX(-1.45) - 0.10); // ~8.5m, clipped neatly below roof!
  const f2RoofCapRight = Math.min(f2PartTop, gableTopAtX(1.45) - 0.10);

  // West corridor wall (x = -1.45)
  addWallSpanZ(2.65, halfD - extT, -1.45, intT, f2FloorY, f2RoofCapLeft, interiorWoodWallMat, 'plantation-f2-kt2-wall-s', f2MinY, f2MaxY);
  addWallSpanZ(1.40, 2.65, -1.45, intT, f2FloorY + 2.22, f2RoofCapLeft, interiorWoodWallMat);
  addWallSpanZ(-1.80, 1.40, -1.45, intT, f2FloorY, f2RoofCapLeft, interiorWoodWallMat, 'plantation-f2-kt2-wall-n', f2MinY, f2MaxY);

  // East corridor wall (x = +1.45)
  addWallSpanZ(2.65, halfD - extT, 1.45, intT, f2FloorY, f2RoofCapRight, interiorWoodWallMat, 'plantation-f2-kt3-wall-s', f2MinY, f2MaxY);
  addWallSpanZ(1.40, 2.65, 1.45, intT, f2FloorY + 2.22, f2RoofCapRight, interiorWoodWallMat);
  addWallSpanZ(-1.80, 1.40, 1.45, intT, f2FloorY, f2RoofCapRight, interiorWoodWallMat, 'plantation-f2-kt3-wall-n', f2MinY, f2MaxY);

  // Rear corridor partition (z = -1.80) from x = -4.90 .. +4.90:
  // Openings: Tangga Turun hall access [-1.25 .. +0.35], Ruang Gudang Loteng doorway [+2.15 .. +3.35]
  // Clipped height so it stays cleanly inside the steep roof slope at the outer edges!
  addWallSpanX(-4.85, -3.50, -1.80, intT, f2FloorY, gableTopAtX(-4.85) - 0.12, interiorWoodWallMat, 'plantation-f2-rear-div-1', f2MinY, f2MaxY);
  addWallSpanX(-3.50, -1.25, -1.80, intT, f2FloorY, Math.min(f2PartTop, gableTopAtX(-3.50) - 0.12), interiorWoodWallMat, 'plantation-f2-rear-div-2', f2MinY, f2MaxY);
  addWallSpanX(-1.25, 0.35, -1.80, intT, f2FloorY + 2.22, f2PartTop, interiorWoodWallMat);
  addWallSpanX(0.35, 2.15, -1.80, intT, f2FloorY, f2PartTop, interiorWoodWallMat, 'plantation-f2-rear-div-3', f2MinY, f2MaxY);
  addWallSpanX(2.15, 3.35, -1.80, intT, f2FloorY + 2.22, gableTopAtX(3.35) - 0.12, interiorWoodWallMat);
  addWallSpanX(3.35, 4.85, -1.80, intT, f2FloorY, gableTopAtX(4.85) - 0.12, interiorWoodWallMat, 'plantation-f2-rear-div-4', f2MinY, f2MaxY);

  // Ruang Gudang Loteng West Partition (x = +0.55, z = -6.85 .. -1.80) separating Tangga Turun from Ruang Gudang Loteng
  // Open archway z in [-2.85 .. -1.80] or [-4.20 .. -3.00]
  addWallSpanZ(-halfD + extT, -4.10, 0.55, intT, f2FloorY, f2PartTop + 0.60, interiorWoodWallMat, 'plantation-f2-gudang-w1', f2MinY, f2MaxY);
  addWallSpanZ(-4.10, -2.90, 0.55, intT, f2FloorY + 2.22, f2PartTop + 0.60, interiorWoodWallMat);
  addWallSpanZ(-2.90, -1.80, 0.55, intT, f2FloorY, f2PartTop + 0.60, interiorWoodWallMat, 'plantation-f2-gudang-w2', f2MinY, f2MaxY);

  // Steep Mountain Gable Roof (Atap Pelana Curam) + Overhanging Eaves
  const roofOverhangX = 0.85; // overhangs outer walls to x = ±5.85
  const roofOverhangZ = 0.72; // overhangs front/rear gables to z = ±7.72
  const roofDropPerM = (ridgeY - f2WallTopY) / halfW; // (9.80 - 5.55) / 5.0 = 0.85
  const eaveX = halfW + roofOverhangX; // 5.85
  const eaveY = ridgeY - roofDropPerM * eaveX; // 9.80 - 4.9725 = 4.8275
  const slopeAngle = Math.atan2(ridgeY - eaveY, eaveX);
  const slopeLen = Math.hypot(eaveX, ridgeY - eaveY) + 0.14;
  const roofLenZ = D + roofOverhangZ * 2; // 15.44

  for (const side of [-1, 1]) {
    const rMesh = new T.Mesh(new T.BoxGeometry(slopeLen, 0.18, roofLenZ), clayRoofMat);
    rMesh.position.set(side * (eaveX * 0.5), (ridgeY + eaveY) * 0.5 + 0.08, 0);
    rMesh.rotation.z = -side * slopeAngle;
    group.add(rMesh);

    // Timber fascia bargeboard along front & rear gable eaves
    for (const fz of [roofLenZ * 0.5 - 0.04, -roofLenZ * 0.5 + 0.04]) {
      const fascia = new T.Mesh(new T.BoxGeometry(slopeLen, 0.22, 0.08), teakTimberMat);
      fascia.position.set(side * (eaveX * 0.5), (ridgeY + eaveY) * 0.5 + 0.03, fz);
      fascia.rotation.z = -side * slopeAngle;
      group.add(fascia);
    }
  }
  // Ridge cap beam
  addBox(0.26, 0.20, roofLenZ + 0.08, 0, ridgeY + 0.12, 0, teakTimberMat);

  // Exposed Steep Dark Teak Collar Roof Trusses ("Kuda-Kuda Kayu Jati Curam" from Cross-Section A-A)
  for (const tz of [-5.2, -2.0, 1.2, 4.4]) {
    // Horizontal collar tie at y = 7.45m
    const collarHalfSpan = (ridgeY - 7.45) / roofDropPerM; // ~2.76m
    addBox(collarHalfSpan * 2, 0.14, 0.14, 0, 7.45, tz, teakTimberMat);
    // King post vertical from collar tie to ridge
    addBox(0.14, ridgeY - 7.45, 0.14, 0, (7.45 + ridgeY) * 0.5, tz, teakTimberMat);
    // Angled principal rafters tucked cleanly under roof slope
    const rafterLen = Math.hypot(halfW, ridgeY - f2WallTopY);
    for (const side of [-1, 1]) {
      const raf = new T.Mesh(new T.BoxGeometry(rafterLen, 0.15, 0.13), teakTimberMat);
      raf.position.set(side * (halfW * 0.5), (ridgeY + f2WallTopY) * 0.5 - 0.06, tz);
      raf.rotation.z = -side * slopeAngle;
      group.add(raf);
    }
  }
  // Sloped porch overhang awning roof above Teras Depan (protects stairs & porch entrance!)
  const porchAwning = new T.Mesh(new T.BoxGeometry(3.25, 0.14, 4.00), clayRoofMat);
  porchAwning.position.set(3.62, f2FloorY + 0.06, 5.45);
  porchAwning.rotation.x = 0.16;
  group.add(porchAwning);

  // ============================================================================
  // 8. WHITE WOODEN LATTICE WINDOWS (Jendela Kisi Kayu Putih — InstancedMesh)
  // ============================================================================
  // Adds a proud colonial lattice window facing North/South (axis='z') or East/West (axis='x')
  const addLatticeWindow = (
    cx: number,
    yBase: number,
    cz: number,
    w: number,
    h: number,
    axis: 'z' | 'x',
    outSign: 1 | -1,
    cols = 2,
    rows = 3
  ) => {
    const wallT = 0.22;
    const barT = 0.045;
    const barD = 0.055;
    const frameOut = outSign * (wallT * 0.5 + 0.018);

    if (axis === 'z') {
      // Frosted dark glass pane flush on both wall faces
      pushMatrix(glassMatrices, w - 0.06, h - 0.06, wallT + 0.025, cx, yBase + h * 0.5, cz);
      // Outer perimeter frame + sill on outer & inner side so interior also shows crisp white frame
      for (const zFace of [cz + frameOut, cz - frameOut]) {
        // Vertical outer jambs + interior mullions
        for (let c = 0; c <= cols; c++) {
          const bx = cx - w * 0.5 + (c / cols) * w;
          pushMatrix(whiteBarMatrices, barT, h + 0.04, barD, bx, yBase + h * 0.5, zFace);
        }
        // Horizontal outer sill/head + interior lattice bars
        for (let r = 0; r <= rows; r++) {
          const by = yBase + (r / rows) * h;
          pushMatrix(whiteBarMatrices, w + 0.06, r === 0 ? barT * 1.4 : barT, r === 0 ? barD * 1.5 : barD, cx, by, zFace);
        }
      }
    } else {
      pushMatrix(glassMatrices, wallT + 0.025, h - 0.06, w - 0.06, cx, yBase + h * 0.5, cz);
      for (const xFace of [cx + frameOut, cx - frameOut]) {
        for (let c = 0; c <= cols; c++) {
          const bz = cz - w * 0.5 + (c / cols) * w;
          pushMatrix(whiteBarMatrices, barD, h + 0.04, barT, xFace, yBase + h * 0.5, bz);
        }
        for (let r = 0; r <= rows; r++) {
          const by = yBase + (r / rows) * h;
          pushMatrix(whiteBarMatrices, r === 0 ? barD * 1.5 : barD, r === 0 ? barT * 1.4 : barT, w + 0.06, xFace, by, cz);
        }
      }
    }
  };

  // Front Elevation F1 Windows (matches blueprint: 3-window group left + 3-window group center + porch window)
  const f1WinY = f1FloorY + 0.88;
  for (const wx of [-4.25, -3.50, -2.75]) addLatticeWindow(wx, f1WinY, halfD - 0.10, 0.68, 1.58, 'z', 1, 2, 3);
  for (const wx of [-0.75, 0.00, 0.75]) addLatticeWindow(wx, f1WinY, halfD - 0.10, 0.68, 1.58, 'z', 1, 2, 3);
  addLatticeWindow(4.35, f1WinY, 3.60, 0.72, 1.48, 'z', 1, 2, 3); // Window right next to porch front door

  // Front Elevation F2 Windows flanking Balcony Door (2 left, 2 right just like blueprint Front Elevation!)
  const f2WinY = f2FloorY + 0.58;
  for (const wx of [-2.35, -1.65, 1.55, 2.25]) addLatticeWindow(wx, f2WinY, halfD - 0.10, 0.62, 1.32, 'z', 1, 2, 2);
  // Rear Gable F2 Lattice Windows
  for (const wx of [-2.20, -1.40, 1.40, 2.20]) addLatticeWindow(wx, f2WinY, -halfD + 0.10, 0.64, 1.28, 'z', -1, 2, 2);

  // Side West & East F1 Lattice Windows
  for (const wz of [-4.8, -0.2, 3.8, 5.2]) addLatticeWindow(-halfW + 0.10, f1WinY, wz, 0.92, 1.48, 'x', -1, 2, 3);
  for (const wz of [-4.8, -1.8, 1.6]) addLatticeWindow(halfW - 0.10, f1WinY, wz, 0.92, 1.48, 'x', 1, 2, 3);
  // Rear F1 Windows (Dapur & Rear East Study)
  for (const wx of [-3.9, -2.7, 3.1, 4.1]) addLatticeWindow(wx, f1WinY, -halfD + 0.10, 0.74, 1.42, 'z', -1, 2, 3);

  // Commit InstancedMeshes (White Lattice Bars, Frosted Glass, Balusters, Stair Treads)
  const commitInstanced = (
    matrices: THREE.Matrix4[],
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    name: string
  ) => {
    if (matrices.length === 0) return;
    const inst = new T.InstancedMesh(geo, mat, matrices.length);
    inst.name = name;
    for (let i = 0; i < matrices.length; i++) inst.setMatrixAt(i, matrices[i]);
    inst.instanceMatrix.needsUpdate = true;
    inst.frustumCulled = false;
    group.add(inst);
  };

  commitInstanced(whiteBarMatrices, new T.BoxGeometry(1, 1, 1), whiteLatticeMat, 'PlantationWindowLatticeInst');
  commitInstanced(glassMatrices, new T.BoxGeometry(1, 1, 1), frostedGlassMat, 'PlantationWindowGlassInst');
  commitInstanced(balusterMatrices, new T.BoxGeometry(1, 1, 1), teakTimberMat, 'PlantationBalusterInst');
  commitInstanced(stairMatricesWood, new T.BoxGeometry(1, 1, 1), teakTimberMat, 'PlantationWoodStairsInst');
  commitInstanced(stairMatricesStone, new T.BoxGeometry(1, 1, 1), stepMat, 'PlantationStoneStepsInst');

  // ============================================================================
  // 9. SIGNAGE & CONTACT SHADOWS
  // ============================================================================
  if (opts.signText !== '') {
    const signMat = makeHouseSignMat(
      T,
      opts.signText ?? 'RUMAH MANDOR (EST. 1928)',
      opts.signSubText ?? 'PANGALENGAN ONDERNEMING'
    );
    const signMesh = new T.Mesh(new T.BoxGeometry(2.65, 0.56, 0.08), signMat);
    signMesh.position.set(3.60, f2FloorY + 0.45, 7.22);
    group.add(signMesh);
  }

  // Ground contact shadow halo around foundation base
  const contactHalo = createContactShadowMesh(W + 3.4, D + 3.8, 0.44);
  contactHalo.position.set(0, 0.02, 0.3);
  group.add(contactHalo);

  // ============================================================================
  // 10. FLOOR ZONES & LOCAL WALKABLE ELEVATION EVALUATOR
  // ============================================================================
  // Front Stone Entrance Steps Ramp (x in [2.45..4.75], z in [6.95..8.35])
  floorZonesLocal.push({
    cx: frontStairCx,
    cz: 7.65,
    hx: 1.15,
    hz: 0.72,
    floorY: plinthH * 0.5,
    darkIndoor: false,
    maxY: f1FloorY + 1.45,
    rampY: (_lx, lz) => {
      // lz is relative to cz=7.65 (-0.70 front/top .. +0.70 rear/bottom)
      const frac = Math.max(0, Math.min(1, (0.70 - lz) / 1.38));
      return frac * f1FloorY;
    }
  });
  // Rear Stone Steps Ramp (x in [-0.40..+1.40], z in [-8.25..-6.95])
  floorZonesLocal.push({
    cx: rearStairCx,
    cz: -7.60,
    hx: 0.90,
    hz: 0.65,
    floorY: plinthH * 0.5,
    darkIndoor: false,
    maxY: f1FloorY + 1.45,
    rampY: (_lx, lz) => {
      // lz relative to cz=-7.60 (-0.65 bottom .. +0.65 top at house edge)
      const frac = Math.max(0, Math.min(1, (lz + 0.65) / 1.28));
      return frac * f1FloorY;
    }
  });
  // Floor 1 Main Footprint (y = 0.90, darkIndoor: true)
  floorZonesLocal.push({
    cx: 0,
    cz: 0,
    hx: 4.95,
    hz: 6.95,
    floorY: f1FloorY,
    darkIndoor: true,
    darkLevel: 0.94,
    maxY: f1FloorY + 2.25
  });
  // Interior Wooden Staircase Ramp (x in [-2.15..+1.95], z in [-4.50..-2.60])
  floorZonesLocal.push({
    cx: (stairXStart + stairXEnd) * 0.5,
    cz: stairZCenter,
    hx: stairRun * 0.5 + 0.08,
    hz: stairDepthZ * 0.5,
    floorY: (f1FloorY + f2FloorY) * 0.5,
    darkIndoor: true,
    darkLevel: 0.93,
    rampY: (lx) => {
      // lx relative to cx=-0.10: +2.05 (bottom east) .. -2.05 (top west)
      const frac = Math.max(0, Math.min(1, (2.05 - lx) / stairRun));
      return f1FloorY + frac * f1CeilingH;
    }
  });
  // Floor 2 / Attic Slabs (split cleanly around the stairwell opening!)
  // South F2 Slab (z = -2.45 .. +6.95)
  floorZonesLocal.push({ cx: 0, cz: 2.25, hx: 4.95, hz: 4.70, floorY: f2FloorY, darkIndoor: true, darkLevel: 0.93 });
  // North F2 Slab (z = -6.95 .. -4.60)
  floorZonesLocal.push({ cx: 0, cz: -5.775, hx: 4.95, hz: 1.175, floorY: f2FloorY, darkIndoor: true, darkLevel: 0.93 });
  // West Stair Landing F2 Slab (x = -4.95 .. -2.18, z = -4.60 .. -2.45)
  floorZonesLocal.push({ cx: -3.565, cz: -3.525, hx: 1.385, hz: 1.075, floorY: f2FloorY, darkIndoor: true, darkLevel: 0.93 });
  // East F2 Strip (x = +1.98 .. +4.95, z = -4.60 .. -2.45)
  floorZonesLocal.push({ cx: 3.465, cz: -3.525, hx: 1.485, hz: 1.075, floorY: f2FloorY, darkIndoor: true, darkLevel: 0.93 });
  // Projecting Front Balcony (Balkon Lantai 2 Menonjol)
  floorZonesLocal.push({ cx: balCx, cz: 7.68, hx: balW * 0.5, hz: 0.70, floorY: f2FloorY, darkIndoor: false });
  if (hasBalconyEscape) {
    const escTopX = balMinX;
    const escBotX = -7.15;
    const escRun = escTopX - escBotX;
    floorZonesLocal.push({
      cx: (escTopX + escBotX) * 0.5,
      cz: 7.72,
      hx: escRun * 0.5 + 0.25,
      hz: 0.68,
      floorY: f2FloorY * 0.5,
      darkIndoor: false,
      rampY: (lx) => {
        const frac = Math.max(0, Math.min(1, (lx + escRun * 0.5) / escRun));
        return frac * f2FloorY;
      }
    });
  }

  const evalLocalFloorY = (lx: number, lz: number, curLocalY?: number): number | null => {
    let best: number | null = null;
    const playerCurY = typeof curLocalY === 'number' && Number.isFinite(curLocalY) ? curLocalY : -999;
    for (let i = 0; i < floorZonesLocal.length; i++) {
      const fz = floorZonesLocal[i];
      const relX = lx - fz.cx;
      const relZ = lz - fz.cz;
      if (Math.abs(relX) <= fz.hx && Math.abs(relZ) <= fz.hz) {
        const yVal = fz.rampY ? fz.rampY(relX, relZ) : fz.floorY;
        if (fz.maxY !== undefined && playerCurY > fz.maxY) continue;
        if (playerCurY > -900 && yVal > playerCurY + 1.55) continue;
        if (best === null || yVal > best) best = yVal;
      }
    }
    return best;
  };

  enableHierarchyShadows(group);

  return {
    group,
    colliders,
    floorZonesLocal,
    dimensions: {
      width: W,
      depth: D,
      plinthHeight: plinthH,
      f1FloorY,
      f1CeilingY: f2FloorY,
      f2FloorY,
      f2WallTopY,
      ridgeY
    },
    spots: {
      frontDoor: {
        x: 3.55,
        z: 3.60,
        baseY: f1FloorY,
        doorW: 1.38,
        doorH: 2.34,
        wallYaw: 0,
        minY: f1MinY,
        maxY: f1MaxY,
        label: 'Pintu Utama Rumah Mandor'
      },
      balconyDoor: {
        x: 0.0,
        z: 6.90,
        baseY: f2FloorY,
        doorW: 1.22,
        doorH: 2.18,
        wallYaw: 0,
        minY: f2MinY,
        maxY: f2MaxY,
        label: 'Pintu Balkon Depan'
      },
      backDoor: {
        x: 0.50,
        z: -6.90,
        baseY: f1FloorY,
        doorW: 1.28,
        doorH: 2.34,
        wallYaw: 0,
        minY: f1MinY,
        maxY: f1MaxY,
        label: 'Pintu Teras Belakang'
      },
      livingRoomCenter: { x: 0.10, y: f1FloorY, z: 2.80 },
      diningRoomSpot: { x: 3.55, y: f1FloorY, z: 0.80 },
      bedroom1Mirror: { x: -4.68, y: f1FloorY, z: 4.30, rotY: Math.PI * 0.5 },
      bedroom1Calendar: { x: -2.12, y: f1FloorY, z: 5.35, rotY: -Math.PI * 0.5 },
      bedroom1Bed: { x: -3.70, y: f1FloorY, z: 5.75 },
      bedroom1Wardrobe: { x: -4.35, y: f1FloorY, z: 2.55 },
      kitchenStove: { x: -3.85, y: f1FloorY, z: -5.95 },
      bathroomTub: { x: -3.85, y: f1FloorY, z: -0.95 },
      safeVault: { x: 4.25, y: f1FloorY, z: -5.55, rotY: -Math.PI * 0.5 },
      atticPolaroidTable: { x: 3.20, y: f2FloorY, z: -4.85 },
      atticBedroom2Center: { x: -3.15, y: f2FloorY, z: 3.40 },
      atticBedroom3Center: { x: 3.15, y: f2FloorY, z: 3.40 },
      porchCenter: { x: 3.55, y: f1FloorY, z: 5.20 },
      balconyCenter: { x: balCx, y: f2FloorY, z: 7.65 }
    },
    materials: {
      stoneFoundationMat,
      darkClapboardMat,
      interiorWoodWallMat,
      clayRoofMat,
      teakTimberMat,
      whiteLatticeMat,
      frostedGlassMat,
      floorTileF1Mat,
      floorWoodF2Mat
    },
    stats: {
      windowLatticeCount: whiteBarMatrices.length,
      windowGlassCount: glassMatrices.length,
      balusterCount: balusterMatrices.length,
      stairTreadCount: stairMatricesWood.length + stairMatricesStone.length,
      colliderCount: colliders.length
    },
    evalLocalFloorY
  };
}
