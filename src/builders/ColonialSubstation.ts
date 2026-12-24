import * as THREE from 'three';
import { createContactShadowMesh, enableHierarchyShadows } from '../core/textures';
import { createColonialTable } from '../assets/props/colonial-table';

export interface SubstationCollider {
  cx: number;
  cz: number;
  hx: number;
  hz: number;
  minY: number;
  maxY: number;
  tag: string;
  carSolid: boolean;
}

export interface ColonialSubstationOptions {
  /** Initial powered state (true = blue surge/green indicator, false = red alert). */
  powered?: boolean;
  /** Optional shared concrete material fallback. */
  concreteMat?: THREE.Material;
  /** Optional callback to register each local AABB collider into world physics. */
  onRegisterCollider?: (c: SubstationCollider) => void;
}

export interface ColonialSubstationResult {
  group: THREE.Group;
  colliders: SubstationCollider[];
  surgeBeacons: Array<{ mat: THREE.MeshBasicMaterial }>;
  switchLeverPivot: THREE.Group;
  switchStatusBulbMat: THREE.MeshBasicMaterial;
  /** Local coordinates inside `group` for the main switch interaction point. */
  switchLocalPos: { x: number; y: number; z: number };
  /** Local coordinates inside `group` for Pak Dani NPC near the control building steps. */
  pakDaniLocalPos: { x: number; y: number; z: number };
  /** Local coordinates inside `group` for the 3 electrified puddle zones in the yard. */
  puddleLocalCoords: Array<[number, number]>;
  /** Local floor height evaluator (returns local Y inside building/steps/yard, or null outside 24x24m). */
  evalLocalFloorY: (lx: number, lz: number, curLocalY?: number) => number | null;
  /** Toggle substation power visuals (lever, status bulb, transformer/gantry beacons, panel LEDs). */
  setPowered: (powered: boolean) => void;
  /** Per-frame subtle animation for interior switchgear indicator LEDs. */
  update: (dt: number) => void;
}

interface SubstationTexCache {
  brick: THREE.CanvasTexture;
  plaster: THREE.CanvasTexture;
  roofTile: THREE.CanvasTexture;
  wireMesh: THREE.CanvasTexture;
  archedGrille: THREE.CanvasTexture;
  signPlaque: THREE.CanvasTexture;
  hvWarning: THREE.CanvasTexture;
  switchgearFace: THREE.CanvasTexture;
  cableGrate: THREE.CanvasTexture;
  floorTile: THREE.CanvasTexture;
  trafoMetal: THREE.CanvasTexture;
  ribbedSteel: THREE.CanvasTexture;
  yardConcrete: THREE.CanvasTexture;
  oilGravel: THREE.CanvasTexture;
}

let cachedTex: SubstationTexCache | null = null;

function ensureSubstationTextures(T: typeof THREE): SubstationTexCache {
  if (cachedTex) return cachedTex;

  const mkCanvas = (w: number, h: number) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  const wrapTex = (c: HTMLCanvasElement, rx = 1, ry = 1) => {
    const tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding;
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(rx, ry);
    tex.needsUpdate = true;
    return tex;
  };

  // 1. Weathered Dutch Colonial Exposed Red-Brown Brick (ANIEM 1928 — dark horror tone)
  const bc = mkCanvas(256, 256);
  const bctx = bc.getContext('2d')!;
  bctx.fillStyle = '#252320'; // dark weathered mortar
  bctx.fillRect(0, 0, 256, 256);
  const rows = 16;
  const cols = 8;
  const rh = 256 / rows;
  const cw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const h = ((r * 37 + c * 73) & 255) / 255;
      const red = Math.round(62 + h * 26);
      const grn = Math.round(35 + h * 15);
      const blu = Math.round(28 + h * 11);
      bctx.fillStyle = `rgb(${red},${grn},${blu})`;
      bctx.fillRect(c * cw + off + 1.5, r * rh + 1.5, cw - 3, rh - 3);
    }
  }
  const dampGrad = bctx.createLinearGradient(0, 120, 0, 256);
  dampGrad.addColorStop(0, 'rgba(14, 18, 12, 0)');
  dampGrad.addColorStop(1, 'rgba(12, 16, 10, 0.72)');
  bctx.fillStyle = dampGrad;
  bctx.fillRect(0, 120, 256, 136);
  const brick = wrapTex(bc, 2, 2);

  // 2. Aged Colonial Dirty Plaster (muted gray-cream with rain streaks, moss & cracks)
  const pc = mkCanvas(256, 256);
  const pctx = pc.getContext('2d')!;
  pctx.fillStyle = '#6c675c';
  pctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) {
    const sx = (i * 59) % 256;
    const sw = 3 + (i % 9);
    const sh = 45 + ((i * 31) % 180);
    const sg = pctx.createLinearGradient(0, 0, 0, sh);
    sg.addColorStop(0, 'rgba(26, 24, 20, 0.36)');
    sg.addColorStop(1, 'rgba(26, 24, 20, 0)');
    pctx.fillStyle = sg;
    pctx.fillRect(sx, 0, sw, sh);
  }
  // Subtle hairline cracks
  pctx.strokeStyle = 'rgba(24, 22, 18, 0.42)';
  pctx.lineWidth = 1.2;
  for (let ci = 0; ci < 6; ci++) {
    let cx = 24 + ci * 38;
    let cy = 30 + (ci % 3) * 40;
    pctx.beginPath();
    pctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += ((ci * 17 + s * 13) % 19) - 9;
      cy += 18;
      pctx.lineTo(cx, cy);
    }
    pctx.stroke();
  }
  const pg = pctx.createLinearGradient(0, 165, 0, 256);
  pg.addColorStop(0, 'rgba(22, 26, 18, 0)');
  pg.addColorStop(1, 'rgba(20, 25, 16, 0.62)');
  pctx.fillStyle = pg;
  pctx.fillRect(0, 165, 256, 91);
  const plaster = wrapTex(pc, 1, 1);

  // 3. Muted Terracotta Clay Roof Tiles (dark mossy horror tone)
  const rc = mkCanvas(256, 256);
  const rctx = rc.getContext('2d')!;
  rctx.fillStyle = '#24140f';
  rctx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 12; r++) {
    for (let c = 0; c < 10; c++) {
      const n = ((r * 29 + c * 53) & 255) / 255;
      const tr = Math.round(54 + n * 22);
      const tg = Math.round(29 + n * 13);
      const tb = Math.round(22 + n * 10);
      rctx.fillStyle = `rgb(${tr},${tg},${tb})`;
      rctx.fillRect(c * 25.6 + 1, r * 21.3 + 2, 23.6, 18.5);
      rctx.fillStyle = 'rgba(12, 10, 8, 0.42)';
      rctx.fillRect(c * 25.6 + 1, r * 21.3 + 18, 23.6, 3);
    }
  }
  const roofTile = wrapTex(rc, 4, 3);

  // 4. Chain-Link Wire Fence (alphaTest: 0.5)
  const wc = mkCanvas(128, 128);
  const wctx = wc.getContext('2d')!;
  wctx.clearRect(0, 0, 128, 128);
  wctx.strokeStyle = '#323538';
  wctx.lineWidth = 4;
  const step = 16;
  for (let i = -128; i <= 256; i += step) {
    wctx.beginPath();
    wctx.moveTo(i, 0);
    wctx.lineTo(i + 128, 128);
    wctx.stroke();
    wctx.beginPath();
    wctx.moveTo(i, 128);
    wctx.lineTo(i + 128, 0);
    wctx.stroke();
  }
  // Top & bottom tension wire bars
  wctx.fillStyle = '#1f2226';
  wctx.fillRect(0, 0, 128, 6);
  wctx.fillRect(0, 122, 128, 6);
  const wireMesh = wrapTex(wc, 3, 1);

  // 5. Tall Arched Iron-Grille Ventilation Window (alphaTest: 0.5)
  const gc = mkCanvas(192, 320);
  const gctx = gc.getContext('2d')!;
  gctx.clearRect(0, 0, 192, 320);
  // Clip to arched window aperture
  gctx.save();
  gctx.beginPath();
  gctx.moveTo(12, 308);
  gctx.lineTo(12, 96);
  gctx.arc(96, 96, 84, Math.PI, 0, false);
  gctx.lineTo(180, 308);
  gctx.closePath();
  gctx.clip();

  // Vertical iron grille bars (silhouette friendly for flashlight/monster shadows)
  gctx.fillStyle = '#1d2125';
  for (let bx = 26; bx <= 166; bx += 23) {
    gctx.fillRect(bx - 3, 12, 6, 296);
  }
  // Horizontal crossbars
  for (const by of [96, 152, 208, 264]) {
    gctx.fillRect(12, by - 4, 168, 8);
  }
  // Radial fanlight spokes in arch head
  gctx.strokeStyle = '#1d2125';
  gctx.lineWidth = 6;
  for (let i = 1; i <= 3; i++) {
    const a = Math.PI + (i / 4) * Math.PI;
    gctx.beginPath();
    gctx.moveTo(96, 96);
    gctx.lineTo(96 + Math.cos(a) * 86, 96 + Math.sin(a) * 86);
    gctx.stroke();
  }
  gctx.restore();

  // Outer arched iron casing frame
  gctx.strokeStyle = '#161a1d';
  gctx.lineWidth = 14;
  gctx.beginPath();
  gctx.moveTo(12, 310);
  gctx.lineTo(12, 96);
  gctx.arc(96, 96, 84, Math.PI, 0, false);
  gctx.lineTo(180, 310);
  gctx.closePath();
  gctx.stroke();
  const archedGrille = new T.CanvasTexture(gc);
  archedGrille.encoding = T.sRGBEncoding;

  // 6. Front Cornice Sign Plaque: "GARDU INDUK • 1928" (muted aged stone)
  const sc = mkCanvas(512, 112);
  const sctx = sc.getContext('2d')!;
  sctx.fillStyle = '#6f6a5e';
  sctx.fillRect(0, 0, 512, 112);
  for (let i = 0; i < 24; i++) {
    sctx.fillStyle = 'rgba(25, 22, 18, 0.22)';
    sctx.fillRect((i * 47) % 500, 0, 8 + (i % 10), 40 + (i % 5) * 14);
  }
  sctx.strokeStyle = '#36332c';
  sctx.lineWidth = 8;
  sctx.strokeRect(8, 8, 496, 96);
  sctx.strokeStyle = '#4c473e';
  sctx.lineWidth = 2;
  sctx.strokeRect(16, 16, 480, 80);
  sctx.fillStyle = '#181b1d';
  sctx.font = 'bold 42px Georgia, serif';
  sctx.textAlign = 'center';
  sctx.textBaseline = 'middle';
  sctx.fillText('GARDU INDUK • 1928', 256, 48);
  sctx.fillStyle = '#2c2924';
  sctx.font = 'bold 16px monospace';
  sctx.fillText('A.N.I.E.M. — TRAFO HUIS 30 kV', 256, 84);
  const signPlaque = new T.CanvasTexture(sc);
  signPlaque.encoding = T.sRGBEncoding;

  // 7. Retro High-Voltage Door Plaque (weathered ochre & rust)
  const hc = mkCanvas(192, 192);
  const hctx = hc.getContext('2d')!;
  hctx.fillStyle = '#7e611e';
  hctx.fillRect(0, 0, 192, 192);
  hctx.fillStyle = 'rgba(32, 20, 12, 0.26)';
  hctx.fillRect(0, 130, 192, 62);
  hctx.strokeStyle = '#141416';
  hctx.lineWidth = 10;
  hctx.strokeRect(8, 8, 176, 176);
  hctx.beginPath();
  hctx.moveTo(96, 26);
  hctx.lineTo(164, 134);
  hctx.lineTo(28, 134);
  hctx.closePath();
  hctx.strokeStyle = '#141416';
  hctx.lineWidth = 8;
  hctx.stroke();
  // Lightning bolt
  hctx.fillStyle = '#141416';
  hctx.beginPath();
  hctx.moveTo(100, 52);
  hctx.lineTo(78, 92);
  hctx.lineTo(95, 92);
  hctx.lineTo(86, 124);
  hctx.lineTo(116, 82);
  hctx.lineTo(98, 82);
  hctx.closePath();
  hctx.fill();
  hctx.font = 'bold 18px monospace';
  hctx.textAlign = 'center';
  hctx.fillText('AWAS 30.000 V', 96, 162);
  const hvWarning = new T.CanvasTexture(hc);
  hvWarning.encoding = T.sRGBEncoding;

  // 8. Switchgear Cabinet Faceplate (detailed weathered industrial panel)
  const fc = mkCanvas(256, 512);
  const fctx = fc.getContext('2d')!;
  fctx.fillStyle = '#1c2024';
  fctx.fillRect(0, 0, 256, 512);
  // Subtle rust/oil grime patches
  for (let i = 0; i < 18; i++) {
    fctx.fillStyle = i % 2 === 0 ? 'rgba(66, 36, 20, 0.28)' : 'rgba(10, 12, 14, 0.35)';
    fctx.fillRect((i * 41) % 210, (i * 67) % 440, 28 + (i % 4) * 14, 34 + (i % 3) * 22);
  }
  fctx.strokeStyle = '#323840';
  fctx.lineWidth = 6;
  fctx.strokeRect(10, 10, 236, 492);
  fctx.strokeRect(18, 232, 220, 254);
  // Corner rivets
  fctx.fillStyle = '#474e56';
  for (const rx of [22, 234]) {
    for (let ry = 26; ry <= 486; ry += 58) {
      fctx.beginPath();
      fctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
      fctx.fill();
    }
  }
  // 3 analog voltmeter/ammeter dials (aged yellowing glass)
  for (const dx of [62, 128, 194]) {
    fctx.fillStyle = '#807a6a';
    fctx.beginPath();
    fctx.arc(dx, 92, 24, 0, Math.PI * 2);
    fctx.fill();
    fctx.strokeStyle = '#0e1216';
    fctx.lineWidth = 4;
    fctx.stroke();
    fctx.strokeStyle = '#8a1c1c';
    fctx.lineWidth = 2.5;
    fctx.beginPath();
    fctx.moveTo(dx, 92);
    fctx.lineTo(dx + 12, 76);
    fctx.stroke();
  }
  // Ceramic fuse holders + knife switch slot
  fctx.fillStyle = '#5c584e';
  for (const fx of [56, 104, 152, 200]) {
    fctx.fillRect(fx - 8, 188, 16, 28);
  }
  // Louver vents on lower door
  fctx.fillStyle = '#0d1013';
  for (let vy = 310; vy <= 454; vy += 18) {
    fctx.fillRect(42, vy, 172, 7);
  }
  // Faded brass nameplate
  fctx.fillStyle = '#6d624c';
  fctx.fillRect(58, 146, 140, 26);
  fctx.fillStyle = '#141517';
  fctx.font = 'bold 14px monospace';
  fctx.textAlign = 'center';
  fctx.fillText('PANEL 30kV', 128, 164);
  const switchgearFace = new T.CanvasTexture(fc);
  switchgearFace.encoding = T.sRGBEncoding;

  // 9. Cast-Iron Floor Cable Trench Grate
  const tc = mkCanvas(128, 128);
  const tctx = tc.getContext('2d')!;
  tctx.fillStyle = '#101215';
  tctx.fillRect(0, 0, 128, 128);
  tctx.fillStyle = '#2d3138';
  for (let y = 0; y < 128; y += 16) tctx.fillRect(0, y, 128, 5);
  for (let x = 0; x < 128; x += 32) tctx.fillRect(x, 0, 5, 128);
  const cableGrate = wrapTex(tc, 1, 6);

  // 10. Colonial Control Room Concrete Tile Floor (dark worn dust & oil)
  const flc = mkCanvas(256, 256);
  const flctx = flc.getContext('2d')!;
  flctx.fillStyle = '#33322e';
  flctx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const shade = 52 + (((r * 13 + c * 29) & 15) - 7);
      flctx.fillStyle = `rgb(${shade},${shade - 2},${shade - 5})`;
      flctx.fillRect(c * 64 + 2, r * 64 + 2, 60, 60);
    }
  }
  const floorTile = wrapTex(flc, 4, 6);

  // 11. Heavy Weathered Transformer Tank Steel (rivets, oil drips, rust & 30kV stencil)
  const trc = mkCanvas(256, 256);
  const trctx = trc.getContext('2d')!;
  trctx.fillStyle = '#272a2c';
  trctx.fillRect(0, 0, 256, 256);
  // Seam panels
  trctx.strokeStyle = '#16181a';
  trctx.lineWidth = 4;
  trctx.strokeRect(6, 6, 244, 244);
  trctx.beginPath();
  trctx.moveTo(6, 128);
  trctx.lineTo(250, 128);
  trctx.stroke();
  // Rivets along seams
  trctx.fillStyle = '#3e4246';
  for (let rx = 18; rx <= 238; rx += 22) {
    trctx.beginPath(); trctx.arc(rx, 16, 2.5, 0, Math.PI * 2); trctx.fill();
    trctx.beginPath(); trctx.arc(rx, 122, 2.5, 0, Math.PI * 2); trctx.fill();
    trctx.beginPath(); trctx.arc(rx, 240, 2.5, 0, Math.PI * 2); trctx.fill();
  }
  // Rust blotches & vertical dark oil leaks
  for (let i = 0; i < 24; i++) {
    const ox = (i * 53) % 240;
    const oh = 40 + ((i * 29) % 150);
    const og = trctx.createLinearGradient(0, 0, 0, oh);
    og.addColorStop(0, i % 3 === 0 ? 'rgba(84, 42, 22, 0.42)' : 'rgba(10, 11, 12, 0.56)');
    og.addColorStop(1, 'rgba(10, 11, 12, 0)');
    trctx.fillStyle = og;
    trctx.fillRect(ox, 0, 8 + (i % 10), oh);
  }
  trctx.fillStyle = 'rgba(148, 134, 98, 0.55)';
  trctx.font = 'bold 20px monospace';
  trctx.textAlign = 'center';
  trctx.fillText('ANIEM 30kV', 128, 76);
  const trafoMetal = wrapTex(trc, 1, 1);

  // 12. Oxidized Ribbed Steel (cooling fins, gantry, steel doors, crane beam)
  const rbc = mkCanvas(128, 128);
  const rbctx = rbc.getContext('2d')!;
  rbctx.fillStyle = '#232629';
  rbctx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 12) {
    rbctx.fillStyle = x % 24 === 0 ? 'rgba(58, 34, 22, 0.34)' : 'rgba(12, 14, 16, 0.38)';
    rbctx.fillRect(x, 0, 5, 128);
  }
  const ribbedSteel = wrapTex(rbc, 2, 2);

  // 13. Weathered Cracked Concrete Yard (mossy joints & oil stains)
  const ycc = mkCanvas(256, 256);
  const ycctx = ycc.getContext('2d')!;
  ycctx.fillStyle = '#383936';
  ycctx.fillRect(0, 0, 256, 256);
  ycctx.strokeStyle = '#232522';
  ycctx.lineWidth = 3;
  ycctx.strokeRect(2, 2, 252, 252);
  ycctx.beginPath();
  ycctx.moveTo(128, 0); ycctx.lineTo(128, 256);
  ycctx.moveTo(0, 128); ycctx.lineTo(256, 128);
  ycctx.stroke();
  for (let i = 0; i < 36; i++) {
    const px = (i * 67) % 240;
    const py = (i * 43) % 240;
    ycctx.fillStyle = i % 3 === 0 ? 'rgba(30, 42, 24, 0.28)' : 'rgba(18, 19, 18, 0.30)';
    ycctx.beginPath();
    ycctx.arc(px, py, 10 + (i % 16), 0, Math.PI * 2);
    ycctx.fill();
  }
  const yardConcrete = wrapTex(ycc, 6, 6);

  // 14. Oily Crushed Gravel Bed inside Transformer Basins
  const ogc = mkCanvas(128, 128);
  const ogctx = ogc.getContext('2d')!;
  ogctx.fillStyle = '#141618';
  ogctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 220; i++) {
    const gx = (i * 37) % 126;
    const gy = (i * 71) % 126;
    const sh = 24 + (i % 24);
    ogctx.fillStyle = `rgb(${sh},${sh},${sh + 2})`;
    ogctx.fillRect(gx, gy, 3 + (i % 3), 2 + (i % 3));
  }
  const oilGravel = wrapTex(ogc, 2, 2);

  cachedTex = {
    brick,
    plaster,
    roofTile,
    wireMesh,
    archedGrille,
    signPlaque,
    hvWarning,
    switchgearFace,
    cableGrate,
    floorTile,
    trafoMetal,
    ribbedSteel,
    yardConcrete,
    oilGravel
  };
  return cachedTex;
}

/**
 * Builds the standalone 24m x 24m Colonial Substation Complex ("Gardu Induk 1928" — ANIEM/NIWEM style)
 * following the architectural plan, front elevation, and cross-section blueprint:
 * - 24m x 24m perimeter brick + alpha-tested wire fence, 5m front iron gate, 2.5m x 3.0m guardhouse
 * - 8m x 12m Control Building (+0.60m floor, +5.50m stepped cornice, +7.80m hipped roof + louver vent)
 * - 3 outdoor cooling transformers (InstancedMesh radiator fins) + 9.2m steel gantry + curved HV busbars
 * - Interior switchgear cabinets, overhead crane beam, teak/steel roof trusses, cable trench grates
 * - Full automatic AABB collider extraction & local floor height evaluation
 */
export function buildColonialSubstation(
  T: typeof THREE,
  options: ColonialSubstationOptions = {}
): ColonialSubstationResult {
  const tex = ensureSubstationTextures(T);
  const grp = new T.Group();
  grp.name = 'ColonialSubstation_1928';

  const colliders: SubstationCollider[] = [];
  const surgeBeacons: Array<{ mat: THREE.MeshBasicMaterial }> = [];
  const panelLeds: Array<{ mat: THREE.MeshBasicMaterial; phase: number; isAmber: boolean }> = [];
  let isPowered = !!options.powered;

  const addCol = (cx: number, cz: number, hx: number, hz: number, minY = -0.5, maxY = 4.0, tag = 'substation', carSolid = true) => {
    const col: SubstationCollider = { cx, cz, hx, hz, minY, maxY, tag, carSolid };
    colliders.push(col);
    options.onRegisterCollider?.(col);
  };

  // Materials (muted colonial horror palette, low envMapIntensity for dark night atmosphere)
  const yardConcreteMat = new T.MeshStandardMaterial({
    map: tex.yardConcrete,
    color: 0xbcbab2,
    roughness: 0.96,
    metalness: 0.02,
    envMapIntensity: 0.02
  });
  const drainMat = new T.MeshStandardMaterial({ color: 0x1b1d1f, roughness: 0.94, envMapIntensity: 0.02 });
  const brickMat = new T.MeshStandardMaterial({ map: tex.brick, roughness: 0.96, metalness: 0.02, envMapIntensity: 0.02 });
  const plasterMat = new T.MeshStandardMaterial({ map: tex.plaster, roughness: 0.95, metalness: 0.02, envMapIntensity: 0.02 });
  const roofMat = new T.MeshStandardMaterial({ map: tex.roofTile, roughness: 0.94, metalness: 0.02, envMapIntensity: 0.02, side: T.DoubleSide });
  const wireMat = new T.MeshStandardMaterial({
    map: tex.wireMesh,
    alphaTest: 0.5,
    transparent: false,
    side: T.DoubleSide,
    roughness: 0.85,
    metalness: 0.28,
    envMapIntensity: 0.02
  });
  const grilleMat = new T.MeshStandardMaterial({
    map: tex.archedGrille,
    alphaTest: 0.5,
    transparent: false,
    side: T.DoubleSide,
    roughness: 0.84,
    metalness: 0.32,
    envMapIntensity: 0.02
  });
  const darkIronMat = new T.MeshStandardMaterial({ map: tex.ribbedSteel, color: 0x9aa0a6, roughness: 0.84, metalness: 0.36, envMapIntensity: 0.025 });
  const rustSteelMat = new T.MeshStandardMaterial({ map: tex.trafoMetal, color: 0xb4ada6, roughness: 0.86, metalness: 0.32, envMapIntensity: 0.025 });
  const teakWoodMat = new T.MeshStandardMaterial({ color: 0x35261b, roughness: 0.92, metalness: 0.02, envMapIntensity: 0.02 });
  const porcelainMat = new T.MeshStandardMaterial({ color: 0x7a756b, roughness: 0.48, metalness: 0.05, envMapIntensity: 0.05 });
  const copperMat = new T.MeshStandardMaterial({ color: 0x6b3719, roughness: 0.62, metalness: 0.52, envMapIntensity: 0.04 });
  const cableMat = new T.MeshStandardMaterial({ color: 0x101317, roughness: 0.86, metalness: 0.18, envMapIntensity: 0.02 });
  const oilGravelMat = new T.MeshStandardMaterial({ map: tex.oilGravel, roughness: 0.88, metalness: 0.16, envMapIntensity: 0.02 });
  const floorTileMat = new T.MeshStandardMaterial({ map: tex.floorTile, roughness: 0.88, metalness: 0.04, envMapIntensity: 0.02 });
  const grateMat = new T.MeshStandardMaterial({ map: tex.cableGrate, roughness: 0.82, metalness: 0.34, envMapIntensity: 0.02 });
  const switchFaceMat = new T.MeshStandardMaterial({ map: tex.switchgearFace, roughness: 0.78, metalness: 0.30, envMapIntensity: 0.02 });
  const signMat = new T.MeshStandardMaterial({ map: tex.signPlaque, roughness: 0.92, metalness: 0.02, envMapIntensity: 0.02 });
  const hvPlaqueMat = new T.MeshStandardMaterial({ map: tex.hvWarning, roughness: 0.82, metalness: 0.12, envMapIntensity: 0.02 });
  const winBackMat = new T.MeshBasicMaterial({ color: 0x07090c });

  const redAlertHex = 0xef4444;
  const blueSurgeHex = 0x38bdf8;
  const amberHex = 0xf59e0b;

  // =========================================================================
  // 1. KOMPLEKS LUAR (24.0m x 24.0m) — PAVING, DRAINASE, PAGAR & POS JAGA
  // =========================================================================
  const yardSlab = new T.Mesh(new T.BoxGeometry(24.0, 0.18, 24.0), yardConcreteMat);
  yardSlab.position.set(0, 0.07, 0);
  yardSlab.receiveShadow = true;
  grp.add(yardSlab);

  // Deep concrete foundation skirt beneath the 24m x 24m yard so outer edges never float on slopes
  const foundationSkirt = new T.Mesh(new T.BoxGeometry(24.16, 1.55, 24.16), drainMat);
  foundationSkirt.position.set(0, -0.78, 0);
  grp.add(foundationSkirt);

  const addGroundAO = (x: number, z: number, w: number, d: number, opacity = 0.62, y = 0.168) => {
    const ao = createContactShadowMesh(w, d, opacity, 0);
    ao.position.set(x, y, z);
    grp.add(ao);
  };

  // Subtle perimeter drainage channel inset 0.8m from fence
  for (const [dx, dz, dw, dd] of [
    [0, -11.1, 22.4, 0.26],
    [0, 11.1, 22.4, 0.26],
    [-11.1, 0, 0.26, 22.4],
    [11.1, 0, 0.26, 22.4]
  ] as Array<[number, number, number, number]>) {
    const ch = new T.Mesh(new T.BoxGeometry(dw, 0.03, dd), drainMat);
    ch.position.set(dx, 0.165, dz);
    grp.add(ch);
  }

  // Helper for perimeter exposed-brick base + alpha-tested chain-link fence span
  const addFenceSpan = (x0: number, z0: number, x1: number, z1: number, tag: string) => {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;
    const mx = (x0 + x1) * 0.5;
    const mz = (z0 + z1) * 0.5;
    const alongX = Math.abs(dx) >= Math.abs(dz);
    const w = alongX ? len : 0.30;
    const d = alongX ? 0.30 : len;

    // Lower exposed brick wall (h = 1.25m) + plaster coping
    const wall = new T.Mesh(new T.BoxGeometry(w, 1.25, d), brickMat);
    wall.position.set(mx, 0.625, mz);
    wall.receiveShadow = true;
    grp.add(wall);

    const coping = new T.Mesh(new T.BoxGeometry(alongX ? len : 0.38, 0.10, alongX ? 0.38 : len), plasterMat);
    coping.position.set(mx, 1.28, mz);
    grp.add(coping);

    // Upper wire mesh (h = 1.55m, y = 1.30..2.85) — lightweight single PlaneGeometry with alphaTest: 0.5
    const meshPlane = new T.Mesh(new T.PlaneGeometry(len, 1.55), wireMat);
    meshPlane.position.set(mx, 2.08, mz);
    if (!alongX) meshPlane.rotation.y = Math.PI * 0.5;
    grp.add(meshPlane);

    // Top iron pipe rail
    const rail = new T.Mesh(new T.BoxGeometry(alongX ? len : 0.06, 0.06, alongX ? 0.06 : len), darkIronMat);
    rail.position.set(mx, 2.86, mz);
    grp.add(rail);

    // Brick pilasters every ~4.0m
    const posts = Math.max(1, Math.round(len / 4.0));
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      const px = x0 + dx * t;
      const pz = z0 + dz * t;
      const post = new T.Mesh(new T.BoxGeometry(0.44, 2.92, 0.44), brickMat);
      post.position.set(px, 1.46, pz);
      grp.add(post);
      const cap = new T.Mesh(new T.BoxGeometry(0.54, 0.14, 0.54), plasterMat);
      cap.position.set(px, 2.96, pz);
      grp.add(cap);
    }

    addCol(mx, mz, w * 0.5 + 0.08, d * 0.5 + 0.08, -0.5, 3.2, tag, true);
    // Soft ground ambient occlusion strip along the base of every perimeter wall
    addGroundAO(mx, mz, alongX ? len : 1.45, alongX ? 1.45 : len, 0.56, 0.167);
  };

  // Perimeter walls (24m x 24m, front main gate opening x = -2.5..+2.5 at z = +12.0)
  addFenceSpan(-12.0, -12.0, 12.0, -12.0, 'substation-fence-n');
  addFenceSpan(-12.0, -12.0, -12.0, 12.0, 'substation-fence-w');
  addFenceSpan(12.0, -12.0, 12.0, 12.0, 'substation-fence-e');
  addFenceSpan(-12.0, 12.0, -2.5, 12.0, 'substation-fence-sw');
  addFenceSpan(2.5, 12.0, 12.0, 12.0, 'substation-fence-se');

  // Main Iron Gate Piers & Swung-Open 5.0m Wrought-Iron Double Gates (z = +12.0)
  for (const side of [-1, 1]) {
    const gx = side * 2.75;
    const pier = new T.Mesh(new T.BoxGeometry(0.68, 3.35, 0.68), plasterMat);
    pier.position.set(gx, 1.675, 12.0);
    grp.add(pier);
    const pierCap = new T.Mesh(new T.BoxGeometry(0.84, 0.22, 0.84), brickMat);
    pierCap.position.set(gx, 3.42, 12.0);
    grp.add(pierCap);
    addGroundAO(gx, 12.0, 1.65, 1.65, 0.60, 0.169);

    // Swung-open iron gate leaf (2.4m wide) angled inward so car & player pass freely
    const gatePivot = new T.Group();
    gatePivot.position.set(side * 2.42, 0.18, 12.0);
    gatePivot.rotation.y = side * -1.35;
    const frameW = 2.35;
    const frameH = 2.55;
    const leafCenter = -side * (frameW * 0.5);
    const topBar = new T.Mesh(new T.BoxGeometry(frameW, 0.08, 0.08), darkIronMat);
    topBar.position.set(leafCenter, frameH, 0);
    const midBar = new T.Mesh(new T.BoxGeometry(frameW, 0.08, 0.08), darkIronMat);
    midBar.position.set(leafCenter, frameH * 0.48, 0);
    const botBar = new T.Mesh(new T.BoxGeometry(frameW, 0.10, 0.08), darkIronMat);
    botBar.position.set(leafCenter, 0.14, 0);
    const stile = new T.Mesh(new T.BoxGeometry(0.08, frameH, 0.08), darkIronMat);
    stile.position.set(-side * frameW, frameH * 0.5, 0);
    const gateMesh = new T.Mesh(new T.PlaneGeometry(frameW - 0.1, frameH - 0.2), wireMat);
    gateMesh.position.set(leafCenter, frameH * 0.5 + 0.05, 0);
    gatePivot.add(topBar, midBar, botBar, stile, gateMesh);
    grp.add(gatePivot);
  }

  // Guardhouse ("Pos Jaga" 2.5m x 3.0m) in front-right corner (x = +9.45, z = +9.55)
  {
    const gh = new T.Group();
    const gcx = 9.55;
    const gcz = 9.55;
    gh.position.set(gcx, 0.16, gcz);
    const ghFloor = new T.Mesh(new T.BoxGeometry(2.5, 0.16, 3.0), yardConcreteMat);
    ghFloor.position.y = 0.08;
    gh.add(ghFloor);

    // Back (East), South, North walls; West wall has open 1.0m doorway facing gate
    const eWall = new T.Mesh(new T.BoxGeometry(0.20, 2.75, 3.0), brickMat);
    eWall.position.set(1.15, 1.375, 0);
    const sWall = new T.Mesh(new T.BoxGeometry(2.5, 2.75, 0.20), brickMat);
    sWall.position.set(0, 1.375, 1.40);
    const nWall = new T.Mesh(new T.BoxGeometry(2.5, 2.75, 0.20), brickMat);
    nWall.position.set(0, 1.375, -1.40);
    const wStubN = new T.Mesh(new T.BoxGeometry(0.20, 2.75, 0.95), brickMat);
    wStubN.position.set(-1.15, 1.375, -1.02);
    const wStubS = new T.Mesh(new T.BoxGeometry(0.20, 2.75, 0.95), brickMat);
    wStubS.position.set(-1.15, 1.375, 1.02);
    const wHeader = new T.Mesh(new T.BoxGeometry(0.20, 0.65, 1.15), plasterMat);
    wHeader.position.set(-1.15, 2.42, 0);
    gh.add(eWall, sWall, nWall, wStubN, wStubS, wHeader);

    // Plaster corner pilasters
    for (const [px, pz] of [[-1.18, -1.42], [1.18, -1.42], [-1.18, 1.42], [1.18, 1.42]]) {
      const pil = new T.Mesh(new T.BoxGeometry(0.26, 2.82, 0.26), plasterMat);
      pil.position.set(px, 1.41, pz);
      gh.add(pil);
    }

    // Small hipped roof
    const ghRoof = new T.Mesh(new T.ConeGeometry(2.35, 1.1, 4), roofMat);
    ghRoof.rotation.y = Math.PI * 0.25;
    ghRoof.scale.set(0.95, 1, 1.12);
    ghRoof.position.set(0, 3.32, 0);
    gh.add(ghRoof);

    // Reusable weathered colonial guard desk inside Pos Jaga
    const desk = createColonialTable(T, {
      width: 1.35,
      depth: 0.65,
      height: 0.78,
      variant: 'desk',
      addProps: true
    });
    desk.position.set(0.52, 0.16, 0);
    desk.rotation.y = -Math.PI * 0.5;
    gh.add(desk);

    grp.add(gh);
    addGroundAO(gcx, gcz, 3.9, 4.3, 0.66, 0.169);
    addCol(gcx + 1.15, gcz, 0.16, 1.5, -0.5, 3.2, 'substation-guardhouse-e', true);
    addCol(gcx, gcz + 1.4, 1.25, 0.16, -0.5, 3.2, 'substation-guardhouse-s', true);
    addCol(gcx, gcz - 1.4, 1.25, 0.16, -0.5, 3.2, 'substation-guardhouse-n', true);
    addCol(gcx - 1.15, gcz - 1.02, 0.16, 0.48, -0.5, 3.2, 'substation-guardhouse-wn', true);
    addCol(gcx - 1.15, gcz + 1.02, 0.16, 0.48, -0.5, 3.2, 'substation-guardhouse-ws', true);
  }

  // =========================================================================
  // 2. GEDUNG KONTROL / RUANG PANEL (8.0m x 12.0m, x = -6.0..+2.0, z = -6.5..+5.5)
  // =========================================================================
  const bCx = -2.0;
  const bCz = -0.5;
  const bW = 8.0;
  const bD = 12.0;
  const bMinX = bCx - bW * 0.5; // -6.0
  const bMaxX = bCx + bW * 0.5; // +2.0
  const bMinZ = bCz - bD * 0.5; // -6.5
  const bMaxZ = bCz + bD * 0.5; // +5.5
  const floorY = 0.60;
  const corniceY = 5.50;
  const wallT = 0.34;

  // Raised concrete foundation plinth (+0.0..+0.60m) + interior tile floor + soft building ground AO
  const plinth = new T.Mesh(new T.BoxGeometry(bW + 0.24, floorY, bD + 0.24), plasterMat);
  plinth.position.set(bCx, floorY * 0.5, bCz);
  plinth.receiveShadow = true;
  grp.add(plinth);
  addGroundAO(bCx, bCz, bW + 2.4, bD + 2.4, 0.72, 0.169);
  addGroundAO(bCx, bMaxZ + 0.65, 4.2, 2.0, 0.60, 0.170);

  const interiorFloor = new T.Mesh(new T.PlaneGeometry(bW - wallT * 1.8, bD - wallT * 1.8), floorTileMat);
  interiorFloor.rotation.x = -Math.PI * 0.5;
  interiorFloor.position.set(bCx, floorY + 0.01, bCz);
  interiorFloor.receiveShadow = true;
  grp.add(interiorFloor);

  // Front entrance concrete steps (z = +5.5..+6.7, x = -3.5..-0.5)
  for (let si = 0; si < 3; si++) {
    const stepH = (floorY - 0.16) * ((3 - si) / 3);
    const step = new T.Mesh(new T.BoxGeometry(3.2, stepH, 0.42), plasterMat);
    step.position.set(bCx, 0.16 + stepH * 0.5, bMaxZ + 0.22 + si * 0.38);
    step.receiveShadow = true;
    grp.add(step);
  }

  // Helper to build a wall segment with plaster base strip & upper cornice trim
  const addBuildingWall = (
    cx: number,
    cz: number,
    w: number,
    d: number,
    y0 = floorY,
    y1 = corniceY,
    registerCol = true,
    colTag = 'substation-wall'
  ) => {
    const h = y1 - y0;
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), brickMat);
    m.position.set(cx, y0 + h * 0.5, cz);
    m.receiveShadow = true;
    grp.add(m);
    if (registerCol) {
      addCol(cx, cz, w * 0.5 + 0.04, d * 0.5 + 0.04, -0.5, y1, colTag, true);
    }
  };

  // North back wall (full 8.0m)
  addBuildingWall(bCx, bMinZ + wallT * 0.5, bW, wallT, floorY, corniceY, true, 'substation-wall-n');
  // West side wall (full 12.0m)
  addBuildingWall(bMinX + wallT * 0.5, bCz, wallT, bD, floorY, corniceY, true, 'substation-wall-w');
  // East side wall (full 12.0m, faces transformers)
  addBuildingWall(bMaxX - wallT * 0.5, bCz, wallT, bD, floorY, corniceY, true, 'substation-wall-e');
  // South front wall with 2.2m wide central doorway opening (x = -3.1..-0.9)
  const doorHalfW = 1.10;
  const sideSpanW = (bW - doorHalfW * 2) * 0.5; // 2.9m each side
  addBuildingWall(bMinX + sideSpanW * 0.5, bMaxZ - wallT * 0.5, sideSpanW, wallT, floorY, corniceY, true, 'substation-wall-fs1');
  addBuildingWall(bMaxX - sideSpanW * 0.5, bMaxZ - wallT * 0.5, sideSpanW, wallT, floorY, corniceY, true, 'substation-wall-fs2');
  // Transom/lintel above front doorway (y = 3.55..5.50)
  addBuildingWall(bCx, bMaxZ - wallT * 0.5, doorHalfW * 2 + 0.1, wallT, floorY + 2.95, corniceY, false);

  // White plaster vertical pilasters (Art Deco / Nieuwe Bouwen framing per blueprint!)
  const addPilaster = (px: number, pz: number, pw = 0.44, pd = 0.44, h = corniceY) => {
    const pil = new T.Mesh(new T.BoxGeometry(pw, h, pd), plasterMat);
    pil.position.set(px, h * 0.5, pz);
    grp.add(pil);
  };
  // 4 corners + front doorway flanking pilasters + side bay pilasters
  addPilaster(bMinX + 0.16, bMinZ + 0.16);
  addPilaster(bMaxX - 0.16, bMinZ + 0.16);
  addPilaster(bMinX + 0.16, bMaxZ - 0.16);
  addPilaster(bMaxX - 0.16, bMaxZ - 0.16);
  addPilaster(bCx - doorHalfW - 0.18, bMaxZ - 0.12, 0.36, 0.46);
  addPilaster(bCx + doorHalfW + 0.18, bMaxZ - 0.12, 0.36, 0.46);
  for (const bz of [-3.5, -0.5, 2.5]) {
    addPilaster(bMinX + 0.12, bz, 0.42, 0.36);
    addPilaster(bMaxX - 0.12, bz, 0.42, 0.36);
  }

  // Stepped white plaster cornice band at +5.50m (kornis bertingkat)
  const corniceLower = new T.Mesh(new T.BoxGeometry(bW + 0.46, 0.24, bD + 0.46), plasterMat);
  corniceLower.position.set(bCx, corniceY - 0.12, bCz);
  grp.add(corniceLower);
  const corniceUpper = new T.Mesh(new T.BoxGeometry(bW + 0.72, 0.28, bD + 0.72), plasterMat);
  corniceUpper.position.set(bCx, corniceY + 0.14, bCz);
  grp.add(corniceUpper);

  // Front parapet & "GARDU INDUK • 1928" sign plaque above entrance
  const parapet = new T.Mesh(new T.BoxGeometry(5.6, 1.05, 0.44), plasterMat);
  parapet.position.set(bCx, corniceY + 0.76, bMaxZ - 0.14);
  grp.add(parapet);
  const parapetCap = new T.Mesh(new T.BoxGeometry(5.9, 0.18, 0.56), plasterMat);
  parapetCap.position.set(bCx, corniceY + 1.32, bMaxZ - 0.14);
  grp.add(parapetCap);
  const signBoard = new T.Mesh(new T.PlaneGeometry(4.8, 0.88), signMat);
  signBoard.position.set(bCx, corniceY + 0.78, bMaxZ + 0.10);
  grp.add(signBoard);

  // Tall Arched Iron-Grille Ventilation Windows (true arched ShapeGeometry backing, clear of wall to eliminate z-fighting!)
  const createArchedBackGeo = (w: number, h: number) => {
    const hw = w * 0.45;
    const hh = h * 0.46;
    const r = hw;
    const springY = hh - r;
    const sh = new T.Shape();
    sh.moveTo(-hw, -hh);
    sh.lineTo(-hw, springY);
    sh.absarc(0, springY, r, Math.PI, 0, true);
    sh.lineTo(hw, -hh);
    sh.closePath();
    return new T.ShapeGeometry(sh, 14);
  };
  const addArchedWindow = (wx: number, wy: number, wz: number, rotY: number, w = 1.32, h = 2.45) => {
    const wg = new T.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    // True arched dark interior backing offset +0.032m from brick face (zero z-fighting!)
    const back = new T.Mesh(createArchedBackGeo(w, h), winBackMat);
    back.position.z = 0.032;
    wg.add(back);
    const grille = new T.Mesh(new T.PlaneGeometry(w, h), grilleMat);
    grille.position.z = 0.058;
    wg.add(grille);
    // Weathered plaster sill
    const sill = new T.Mesh(new T.BoxGeometry(w + 0.22, 0.16, 0.24), plasterMat);
    sill.position.set(0, -h * 0.5 - 0.06, 0.08);
    wg.add(sill);
    grp.add(wg);
  };
  // 2 front flanking windows
  addArchedWindow(bCx - 2.65, floorY + 2.25, bMaxZ, 0, 1.32, 2.45);
  addArchedWindow(bCx + 2.65, floorY + 2.25, bMaxZ, 0, 1.32, 2.45);
  // 3 West wall windows
  for (const wz of [-4.6, -0.5, 3.6]) {
    addArchedWindow(bMinX, floorY + 2.25, wz, -Math.PI * 0.5, 1.45, 2.55);
  }
  // 2 North wall windows
  addArchedWindow(bCx - 2.0, floorY + 2.25, bMinZ, Math.PI, 1.35, 2.45);
  addArchedWindow(bCx + 2.0, floorY + 2.25, bMinZ, Math.PI, 1.35, 2.45);

  // Riveted Double Steel Door (w = 2.2m, h = 2.85m, swung open so player can walk inside!)
  for (const side of [-1, 1]) {
    const doorPivot = new T.Group();
    doorPivot.position.set(bCx + side * doorHalfW, floorY, bMaxZ - 0.16);
    doorPivot.rotation.y = side * -1.25; // swung open inward/outward clear of doorway
    const leafW = doorHalfW - 0.03;
    const leafH = 2.86;
    const leaf = new T.Mesh(new T.BoxGeometry(leafW, leafH, 0.08), darkIronMat);
    leaf.position.set(-side * leafW * 0.5, leafH * 0.5, 0);
    doorPivot.add(leaf);
    // Horizontal riveted steel battens
    for (const ry of [0.35, 1.42, 2.50]) {
      const bar = new T.Mesh(new T.BoxGeometry(leafW - 0.08, 0.10, 0.11), rustSteelMat);
      bar.position.set(-side * leafW * 0.5, ry, 0);
      doorPivot.add(bar);
    }
    if (side === 1) {
      const plaque = new T.Mesh(new T.PlaneGeometry(0.56, 0.56), hvPlaqueMat);
      plaque.position.set(-side * leafW * 0.5, 1.82, 0.055);
      doorPivot.add(plaque);
    }
    grp.add(doorPivot);
  }

  // Hipped Clay-Tile Roof (+5.50m to +7.45m) + Roof Louver Vent Monitor (+7.45m to +8.15m)
  {
    const eaveY = corniceY + 0.22; // 5.72
    const ridgeY = 7.45;
    const ow = bW * 0.5 + 0.58; // 4.58
    const od = bD * 0.5 + 0.58; // 6.58
    const rw = 1.35; // half-width of top monitor opening
    const rd = 3.20; // half-length of top monitor opening

    // 4 sloped trapezoidal hipped roof planes
    const rPos = [
      // West slope
      -ow, eaveY, -od,  -ow, eaveY, od,  -rw, ridgeY, rd,  -rw, ridgeY, -rd,
      // East slope
      ow, eaveY, od,  ow, eaveY, -od,  rw, ridgeY, -rd,  rw, ridgeY, rd,
      // North slope
      ow, eaveY, -od,  -ow, eaveY, -od,  -rw, ridgeY, -rd,  rw, ridgeY, -rd,
      // South slope
      -ow, eaveY, od,  ow, eaveY, od,  rw, ridgeY, rd,  -rw, ridgeY, rd
    ];
    const rUv = [
      0, 0, 3, 0, 2.2, 1.4, 0.8, 1.4,
      0, 0, 3, 0, 2.2, 1.4, 0.8, 1.4,
      0, 0, 2.2, 0, 1.5, 1.4, 0.7, 1.4,
      0, 0, 2.2, 0, 1.5, 1.4, 0.7, 1.4
    ];
    const rIdx: number[] = [];
    for (let f = 0; f < 4; f++) {
      const k = f * 4;
      rIdx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    const roofGeo = new T.BufferGeometry();
    roofGeo.setAttribute('position', new T.Float32BufferAttribute(rPos, 3));
    roofGeo.setAttribute('uv', new T.Float32BufferAttribute(rUv, 2));
    roofGeo.setIndex(rIdx);
    roofGeo.computeVertexNormals();
    const hipRoof = new T.Mesh(roofGeo, roofMat);
    hipRoof.position.set(bCx, 0, bCz);
    grp.add(hipRoof);

    // Roof Louver Vent Monitor (+7.38..+7.95m)
    const monitorBase = new T.Mesh(new T.BoxGeometry(rw * 2, 0.56, rd * 2), darkIronMat);
    monitorBase.position.set(bCx, ridgeY + 0.24, bCz);
    grp.add(monitorBase);
    for (let li = 0; li < 3; li++) {
      const slat = new T.Mesh(new T.BoxGeometry(rw * 2 + 0.12, 0.05, rd * 2 + 0.12), plasterMat);
      slat.position.set(bCx, ridgeY + 0.08 + li * 0.17, bCz);
      grp.add(slat);
    }
    // Monitor hipped cap (+7.95..+8.38m)
    const capGeo = new T.ConeGeometry(1.0, 0.52, 4);
    const monCap = new T.Mesh(capGeo, roofMat);
    monCap.rotation.y = Math.PI * 0.25;
    monCap.scale.set(rw * 1.65, 1.0, rd * 1.55);
    monCap.position.set(bCx, ridgeY + 0.76, bCz);
    grp.add(monCap);
  }

  // =========================================================================
  // 3. INTERIOR GEDUNG KONTROL — KUDA-KUDA, BALOK DEREK, PANEL & RUANG PETUGAS
  // =========================================================================
  // Teak & steel roof trusses (kuda-kuda kayu jati & baja)
  for (const tz of [-4.2, -1.7, 0.8, 3.3]) {
    const tie = new T.Mesh(new T.BoxGeometry(bW - 0.5, 0.18, 0.16), teakWoodMat);
    tie.position.set(bCx, corniceY - 0.25, tz);
    grp.add(tie);
    const kingPost = new T.Mesh(new T.BoxGeometry(0.14, 1.65, 0.14), teakWoodMat);
    kingPost.position.set(bCx, corniceY + 0.55, tz);
    grp.add(kingPost);
    for (const side of [-1, 1]) {
      const strut = new T.Mesh(new T.BoxGeometry(2.3, 0.12, 0.12), teakWoodMat);
      strut.position.set(bCx + side * 1.35, corniceY + 0.32, tz);
      strut.rotation.z = side * -0.44;
      grp.add(strut);
    }
  }

  // Overhead Steel Crane Beam (Balok Derek) + Hoist Trolley & Hook
  {
    const craneY = 4.65;
    // Longitudinal rail beams on West & East interior walls
    for (const side of [-1, 1]) {
      const rail = new T.Mesh(new T.BoxGeometry(0.18, 0.24, bD - 1.2), darkIronMat);
      rail.position.set(bCx + side * (bW * 0.5 - 0.52), craneY - 0.12, bCz);
      grp.add(rail);
    }
    // Cross I-beam bridge
    const bridge = new T.Mesh(new T.BoxGeometry(bW - 0.9, 0.30, 0.24), rustSteelMat);
    bridge.position.set(bCx, craneY + 0.08, -1.6);
    grp.add(bridge);
    // Hoist trolley & chain hook
    const trolley = new T.Mesh(new T.BoxGeometry(0.65, 0.36, 0.52), darkIronMat);
    trolley.position.set(bCx + 0.6, craneY - 0.18, -1.6);
    grp.add(trolley);
    const chain = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 1.45, 6), darkIronMat);
    chain.position.set(bCx + 0.6, craneY - 1.05, -1.6);
    grp.add(chain);
    const hook = new T.Mesh(new T.TorusGeometry(0.14, 0.035, 6, 10, Math.PI * 1.35), rustSteelMat);
    hook.position.set(bCx + 0.6, craneY - 1.85, -1.6);
    hook.rotation.z = Math.PI * 0.85;
    grp.add(hook);
  }

  // Cable Trench Iron Grates (Parit Kabel Berkisi Besi) inside Control Room
  const inGrate = new T.Mesh(new T.PlaneGeometry(0.95, 8.6), grateMat);
  inGrate.rotation.x = -Math.PI * 0.5;
  inGrate.position.set(bCx - 1.85, floorY + 0.018, -0.8);
  grp.add(inGrate);

  // Switchgear Cabinet Row (5 Lemari Panel Hubung) along West interior wall
  const cabX = bMinX + 0.92; // -5.08
  for (let ci = 0; ci < 5; ci++) {
    const cz = -4.2 + ci * 1.72;
    const cab = new T.Mesh(new T.BoxGeometry(0.86, 2.25, 1.46), darkIronMat);
    cab.position.set(cabX, floorY + 1.125, cz);
    grp.add(cab);

    const face = new T.Mesh(new T.PlaneGeometry(1.32, 2.08), switchFaceMat);
    face.rotation.y = Math.PI * 0.5;
    face.position.set(cabX + 0.44, floorY + 1.12, cz);
    grp.add(face);

    // Top copper busbar risers
    for (const bz of [-0.36, 0, 0.36]) {
      const riser = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.46, 6), copperMat);
      riser.position.set(cabX, floorY + 2.48, cz + bz);
      grp.add(riser);
    }

    // Dim red / amber indicator LEDs
    for (let li = 0; li < 2; li++) {
      const isAmber = li === 1;
      const ledMat = new T.MeshBasicMaterial({ color: isPowered ? blueSurgeHex : (isAmber ? amberHex : redAlertHex) });
      const led = new T.Mesh(new T.SphereGeometry(0.045, 6, 6), ledMat);
      led.position.set(cabX + 0.46, floorY + 1.92 - li * 0.16, cz - 0.46);
      led.userData.keepBright = true;
      grp.add(led);
      panelLeds.push({ mat: ledMat, phase: ci * 1.7 + li * 3.1, isAmber });
    }
  }
  // Horizontal copper busbar rails spanning above all 5 switchgear cabinets
  for (const bxOff of [-0.18, 0.0, 0.18]) {
    const busRail = new T.Mesh(new T.BoxGeometry(0.05, 0.06, 8.6), copperMat);
    busRail.position.set(cabX + bxOff, floorY + 2.74, -0.76);
    grp.add(busRail);
  }
  // Single merged collider for the switchgear cabinet row + interior floor AO
  addCol(cabX, -0.76, 0.50, 4.35, floorY - 0.2, floorY + 2.4, 'substation-switchgear', false);
  addGroundAO(cabX + 0.15, -0.76, 1.8, 9.2, 0.62, floorY + 0.016);

  // Main Emergency Switch Lever (Sakelar Utama) mounted prominently on Cabinet #3 (center)
  const switchLocalPos = { x: cabX + 0.52, y: floorY + 1.2, z: -0.76 };
  const switchLeverPivot = new T.Group();
  switchLeverPivot.position.set(cabX + 0.48, floorY + 1.32, -0.76);
  const leverArm = new T.Mesh(
    new T.BoxGeometry(0.10, 0.54, 0.10),
    new T.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.46 })
  );
  leverArm.position.y = 0.24;
  switchLeverPivot.add(leverArm);
  switchLeverPivot.rotation.z = isPowered ? -0.62 : 0.62;
  grp.add(switchLeverPivot);

  const switchStatusBulbMat = new T.MeshBasicMaterial({ color: isPowered ? 0x22c55e : redAlertHex });
  const switchStatusBulb = new T.Mesh(new T.SphereGeometry(0.11, 8, 8), switchStatusBulbMat);
  switchStatusBulb.position.set(cabX + 0.48, floorY + 1.88, -0.76);
  switchStatusBulb.userData.keepBright = true;
  grp.add(switchStatusBulb);

  // Ruang Petugas (South-East interior nook, x = +0.1..+1.65, z = +2.1..+5.1)
  const officePart = new T.Mesh(new T.BoxGeometry(1.75, 1.22, 0.16), plasterMat);
  officePart.position.set(0.82, floorY + 0.61, 2.05);
  grp.add(officePart);
  const officePartCap = new T.Mesh(new T.BoxGeometry(1.82, 0.08, 0.24), teakWoodMat);
  officePartCap.position.set(0.82, floorY + 1.24, 2.05);
  grp.add(officePartCap);
  const officePartBase = new T.Mesh(new T.BoxGeometry(1.78, 0.14, 0.20), drainMat);
  officePartBase.position.set(0.82, floorY + 0.07, 2.05);
  grp.add(officePartBase);
  addCol(0.82, 2.05, 0.90, 0.14, floorY - 0.2, floorY + 1.6, 'substation-office-part', false);

  const officeDesk = createColonialTable(T, {
    width: 1.45,
    depth: 0.75,
    height: 0.78,
    variant: 'desk',
    addProps: true
  });
  officeDesk.position.set(1.22, floorY, 3.45);
  officeDesk.rotation.y = -Math.PI * 0.5;
  grp.add(officeDesk);
  addCol(1.22, 3.45, 0.42, 0.76, floorY - 0.2, floorY + 1.1, 'substation-office-desk', false);

  // =========================================================================
  // 4. AREA TRAFO OUTDOOR — 3 TRAFO (INSTANCED FINS), GANTRY +9.2m & BUSBARS
  // =========================================================================
  const trafoX = 5.35;
  const trafoZs = [-4.2, 0.0, 4.2];
  const finMatrices: THREE.Matrix4[] = [];
  const dummy = new T.Object3D();

  // 3 Wall Porcelain Bushings (50kV Isolator Porselen Dinding Luar) on East wall of Control Building
  const wallBushingTips: THREE.Vector3[] = [];
  for (let bi = 0; bi < 3; bi++) {
    const bz = -1.6 + bi * 1.6;
    const by = 4.35;
    const basePlate = new T.Mesh(new T.BoxGeometry(0.12, 0.48, 0.48), darkIronMat);
    basePlate.position.set(bMaxX + 0.04, by, bz);
    grp.add(basePlate);
    const stem = new T.Mesh(new T.CylinderGeometry(0.09, 0.13, 0.85, 8), porcelainMat);
    stem.rotation.z = -Math.PI * 0.5;
    stem.position.set(bMaxX + 0.46, by, bz);
    grp.add(stem);
    for (let di = 0; di < 3; di++) {
      const disc = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 0.05, 8), porcelainMat);
      disc.rotation.z = -Math.PI * 0.5;
      disc.position.set(bMaxX + 0.26 + di * 0.22, by, bz);
      grp.add(disc);
    }
    wallBushingTips.push(new T.Vector3(bMaxX + 0.88, by, bz));
  }

  // 3 Outdoor Transformer Units on Concrete Oil Containment Basins
  const trafoBushingTips: THREE.Vector3[] = [];
  for (let ti = 0; ti < 3; ti++) {
    const tz = trafoZs[ti];
    // Concrete oil containment basin
    const basin = new T.Mesh(new T.BoxGeometry(3.2, 0.34, 2.6), yardConcreteMat);
    basin.position.set(trafoX, 0.16 + 0.17, tz);
    basin.receiveShadow = true;
    grp.add(basin);
    const oilBed = new T.Mesh(new T.BoxGeometry(2.85, 0.06, 2.25), oilGravelMat);
    oilBed.position.set(trafoX, 0.16 + 0.35, tz);
    grp.add(oilBed);

    // Main iron transformer tank
    const tank = new T.Mesh(new T.BoxGeometry(1.95, 2.25, 1.65), rustSteelMat);
    tank.position.set(trafoX, 0.50 + 1.125, tz);
    grp.add(tank);

    // Cylindrical conservator oil expansion drum on top + feed pipes & sight glass
    const drum = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 1.55, 10), darkIronMat);
    drum.rotation.x = Math.PI * 0.5;
    drum.position.set(trafoX - 0.32, 0.50 + 2.65, tz);
    grp.add(drum);
    for (const pz of [-0.46, 0.46]) {
      const pipe = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 0.48, 6), darkIronMat);
      pipe.position.set(trafoX - 0.32, 0.50 + 2.34, tz + pz);
      grp.add(pipe);
    }
    const dial = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 0.05, 8), porcelainMat);
    dial.rotation.z = Math.PI * 0.5;
    dial.position.set(trafoX - 0.98, 0.50 + 1.85, tz + 0.35);
    grp.add(dial);

    // Collect cooling radiator fin transforms for single InstancedMesh
    for (const side of [-1, 1]) {
      for (let fi = 0; fi < 5; fi++) {
        dummy.position.set(trafoX + side * 1.12, 0.50 + 1.15, tz - 0.62 + fi * 0.31);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        finMatrices.push(dummy.matrix.clone());
      }
    }

    // 3 Ceramic Porcelain HV Bushings on top of each transformer
    for (let bi = -1; bi <= 1; bi++) {
      const bx = trafoX + 0.22;
      const bz = tz + bi * 0.52;
      const bush = new T.Mesh(new T.CylinderGeometry(0.08, 0.12, 0.96, 8), porcelainMat);
      bush.position.set(bx, 0.50 + 2.72, bz);
      grp.add(bush);
      const capMat = new T.MeshBasicMaterial({ color: isPowered ? blueSurgeHex : redAlertHex });
      const cap = new T.Mesh(new T.SphereGeometry(0.11, 6, 6), capMat);
      cap.position.set(bx, 0.50 + 3.24, bz);
      cap.userData.keepBright = true;
      grp.add(cap);
      surgeBeacons.push({ mat: capMat });
      if (bi === 0) trafoBushingTips.push(new T.Vector3(bx, 0.50 + 3.24, bz));
    }

    addCol(trafoX, tz, 1.65, 1.35, -0.5, 3.6, `substation-trafo-${ti}`, true);
    addGroundAO(trafoX, tz, 4.4, 3.7, 0.70, 0.169);
    addGroundAO(trafoX, tz, 2.55, 2.15, 0.62, 0.535);
  }

  // Single InstancedMesh for all 30 transformer cooling fins
  const finGeo = new T.BoxGeometry(0.26, 1.85, 0.08);
  const finInst = new T.InstancedMesh(finGeo, darkIronMat, finMatrices.length);
  for (let i = 0; i < finMatrices.length; i++) {
    finInst.setMatrixAt(i, finMatrices[i]);
  }
  finInst.instanceMatrix.needsUpdate = true;
  finInst.frustumCulled = false;
  grp.add(finInst);

  // Steel Gantry Tower Structure (+9.20m) along East side of transformers (x = +8.35)
  const gantryX = 8.35;
  const gantryZs = [-5.8, -1.9, 2.0, 5.9];
  const gantryH = 9.20;
  for (const gz of gantryZs) {
    // 2 vertical leg posts + cross-bracing
    for (const dz of [-0.36, 0.36]) {
      const leg = new T.Mesh(new T.BoxGeometry(0.16, gantryH, 0.16), darkIronMat);
      leg.position.set(gantryX, gantryH * 0.5, gz + dz);
      grp.add(leg);
    }
    for (let lv = 1; lv <= 5; lv++) {
      const brace = new T.Mesh(new T.BoxGeometry(0.12, 0.08, 0.78), rustSteelMat);
      brace.position.set(gantryX, lv * 1.65, gz);
      grp.add(brace);
    }
    addCol(gantryX, gz, 0.32, 0.52, -0.5, gantryH, 'substation-gantry', true);
    addGroundAO(gantryX, gz, 1.35, 1.75, 0.58, 0.169);
  }
  // Upper & lower horizontal gantry crossbeams spanning all 4 towers
  for (const beamY of [6.2, 8.95]) {
    const beam = new T.Mesh(new T.BoxGeometry(0.32, 0.28, 12.2), darkIronMat);
    beam.position.set(gantryX, beamY, 0.05);
    grp.add(beam);
  }
  // Top warning beacon on gantry
  const gantryBeaconMat = new T.MeshBasicMaterial({ color: isPowered ? blueSurgeHex : redAlertHex });
  const gantryBeacon = new T.Mesh(new T.SphereGeometry(0.22, 8, 8), gantryBeaconMat);
  gantryBeacon.position.set(gantryX, gantryH + 0.28, 0.05);
  gantryBeacon.userData.keepBright = true;
  grp.add(gantryBeacon);
  surgeBeacons.push({ mat: gantryBeaconMat });

  // Curved High-Voltage Busbar Cables (TubeGeometry) connecting Gantry -> Transformers -> Control Wall Bushings
  const addCatenaryCable = (p0: THREE.Vector3, p1: THREE.Vector3, sag = 0.55) => {
    const mid = p0.clone().lerp(p1, 0.5);
    mid.y -= sag;
    const curve = new T.CatmullRomCurve3([p0, mid, p1]);
    const tube = new T.Mesh(new T.TubeGeometry(curve, 10, 0.028, 4, false), cableMat);
    grp.add(tube);
  };
  for (let i = 0; i < 3; i++) {
    const tz = trafoZs[i];
    const gantryHook = new T.Vector3(gantryX - 0.15, 6.05, tz);
    // Ceramic hanging insulator under gantry beam
    const hangIns = new T.Mesh(new T.CylinderGeometry(0.12, 0.14, 0.65, 8), porcelainMat);
    hangIns.position.set(gantryX - 0.15, 5.82, tz);
    grp.add(hangIns);

    addCatenaryCable(gantryHook, trafoBushingTips[i], 0.42);
    addCatenaryCable(trafoBushingTips[i], wallBushingTips[i], 0.48);
  }

  // Outdoor cable trench grating strip from transformers toward Control Building East side
  const outGrate = new T.Mesh(new T.PlaneGeometry(1.15, 9.6), grateMat);
  outGrate.rotation.x = -Math.PI * 0.5;
  outGrate.position.set(3.05, 0.17, 0.0);
  grp.add(outGrate);

  // Local floor height evaluator (yard = 0.16, front steps ramp = 0.16..0.60, interior = 0.60)
  const evalLocalFloorY = (lx: number, lz: number): number | null => {
    if (Math.abs(lx) > 12.2 || Math.abs(lz) > 12.2) return null;
    // Inside Control Building
    if (lx >= bMinX + 0.1 && lx <= bMaxX - 0.1 && lz >= bMinZ + 0.1 && lz <= bMaxZ - 0.1) {
      return floorY;
    }
    // Front concrete steps ramp (z = +5.5..+6.8, x = -3.6..-0.4)
    if (lx >= bCx - 1.65 && lx <= bCx + 1.65 && lz >= bMaxZ - 0.1 && lz <= bMaxZ + 1.35) {
      const t = Math.max(0, Math.min(1, (bMaxZ + 1.35 - lz) / 1.45));
      return 0.16 + (floorY - 0.16) * t;
    }
    // Inside guardhouse
    if (lx >= 8.3 && lx <= 10.8 && lz >= 8.1 && lz <= 11.0) {
      return 0.32;
    }
    return 0.16;
  };

  const setPowered = (powered: boolean) => {
    isPowered = powered;
    switchLeverPivot.rotation.z = powered ? -0.62 : 0.62;
    switchStatusBulbMat.color.setHex(powered ? 0x22c55e : redAlertHex);
    for (let i = 0; i < surgeBeacons.length; i++) {
      surgeBeacons[i].mat.color.setHex(powered ? blueSurgeHex : redAlertHex);
    }
    for (let i = 0; i < panelLeds.length; i++) {
      panelLeds[i].mat.color.setHex(powered ? blueSurgeHex : (panelLeds[i].isAmber ? amberHex : redAlertHex));
    }
  };

  let ledClock = 0;
  const update = (dt: number) => {
    ledClock += dt;
    for (let i = 0; i < panelLeds.length; i++) {
      const ld = panelLeds[i];
      if (isPowered) {
        const b = 0.72 + 0.28 * Math.sin(ledClock * 3.0 + ld.phase);
        ld.mat.color.setRGB(0.22 * b, 0.74 * b, 0.97 * b);
      } else {
        const flick = Math.sin(ledClock * 9.5 + ld.phase) > -0.35 ? 1.0 : 0.22;
        if (ld.isAmber) ld.mat.color.setRGB(0.96 * flick, 0.62 * flick, 0.08 * flick);
        else ld.mat.color.setRGB(0.94 * flick, 0.20 * flick, 0.18 * flick);
      }
    }
  };

  // Enable directional/flashlight cast & receive shadows across the substation hierarchy
  enableHierarchyShadows(grp);

  return {
    group: grp,
    colliders,
    surgeBeacons,
    switchLeverPivot,
    switchStatusBulbMat,
    switchLocalPos,
    pakDaniLocalPos: { x: bCx - 2.9, y: 0.16, z: bMaxZ + 1.9 },
    puddleLocalCoords: [
      [-8.5, 4.0],
      [2.8, 8.2],
      [-2.0, 9.2]
    ],
    evalLocalFloorY,
    setPowered,
    update
  };
}
