import type * as THREE from 'three';

export type ColonialDoorKind = 'kupu-kupu' | 'krepyak' | 'kaca-patri';
export type ColonialWindowKind = 'krepyak' | 'kaca-patri' | 'lengkung';
export type ColonialTone = 'teak' | 'colonialGreen' | 'agedCream';

const TONE_HEX: Record<ColonialTone, string> = {
  teak: '#3b2a1e',
  colonialGreen: '#2c3a2e',
  agedCream: '#7f7968'
};

const TONE_DARK_HEX: Record<ColonialTone, string> = {
  teak: '#251911',
  colonialGreen: '#1c261e',
  agedCream: '#575245'
};

const TONE_LIGHT_HEX: Record<ColonialTone, string> = {
  teak: '#4f3a2b',
  colonialGreen: '#3b4d3e',
  agedCream: '#948d7a'
};

function pr(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function pickColonialTone(seed: number): ColonialTone {
  const r = pr(seed * 31.7 + 11.3);
  return r < 0.36 ? 'teak' : (r < 0.72 ? 'colonialGreen' : 'agedCream');
}

export interface ColonialPortalMaterials {
  doorLeafMats: Record<`${ColonialDoorKind}:${ColonialTone}`, THREE.MeshStandardMaterial>;
  doorBovenMats: Record<ColonialDoorKind, THREE.MeshStandardMaterial>;
  winPanelMats: Record<`${ColonialWindowKind}:${ColonialTone}`, THREE.MeshStandardMaterial>;
  winOverlayMats: Record<ColonialWindowKind, THREE.MeshStandardMaterial>;
  frameMats: Record<ColonialTone, THREE.MeshStandardMaterial>;
  sillMat: THREE.MeshStandardMaterial;
  glassDarkMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshStandardMaterial;
}

let cachedPortalMats: ColonialPortalMaterials | null = null;

/**
 * Generates and caches all procedural colonial door & window PBR textures:
 * - Raised-panel Kupu-Kupu, Krepyak Jalousie, and Leaded Stained Glass door textures
 * - Alpha-cutout bovenlicht wrought-iron scrollworks, leaded glass & fanlight overlays
 * - Low roughness specular bounce & muted colonial palette (#2c3a2e, #3b2a1e, #7f7968)
 */
export function ensureColonialPortalMaterials(T: typeof THREE): ColonialPortalMaterials {
  if (cachedPortalMats) return cachedPortalMats;

  const paintGrime = (ctx: CanvasRenderingContext2D, w: number, h: number, seedBase: number) => {
    for (let i = 0; i < 65; i++) {
      const gx = pr(seedBase + i * 17) * w;
      const gy = pr(seedBase + i * 31) * h;
      const rad = 10 + pr(seedBase + i * 47) * 28;
      const gr = ctx.createRadialGradient(gx, gy, 2, gx, gy, rad);
      gr.addColorStop(0, 'rgba(20,18,14,0.22)');
      gr.addColorStop(1, 'rgba(20,18,14,0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(gx, gy, rad, 0, Math.PI * 2); ctx.fill();
    }
    const bottom = ctx.createLinearGradient(0, h * 0.72, 0, h);
    bottom.addColorStop(0, 'rgba(18,16,12,0)');
    bottom.addColorStop(1, 'rgba(18,16,12,0.58)');
    ctx.fillStyle = bottom;
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
  };

  const paintHardware = (ctx: CanvasRenderingContext2D, x: number, y: number, hingeSideLeft: boolean) => {
    // Classic brass lever handle & flush bolt plate
    ctx.fillStyle = '#614d28';
    ctx.fillRect(x - 6, y - 24, 12, 48);
    ctx.fillStyle = '#997c40';
    ctx.fillRect(hingeSideLeft ? x - 26 : x + 4, y - 4, 24, 8);
    ctx.beginPath(); ctx.arc(x, y - 2, 5, 0, Math.PI * 2); ctx.fill();
  };

  const paintHinge = (ctx: CanvasRenderingContext2D, hx: number, hy: number) => {
    ctx.fillStyle = '#7d6536';
    ctx.fillRect(hx - 4, hy - 14, 8, 28);
    ctx.fillStyle = '#262015';
    ctx.fillRect(hx - 1, hy - 14, 2, 28);
  };

  // --- DOOR LEAF TEXTURES (3 types x 3 colonial tones) ---
  const makeDoorLeafTex = (kind: ColonialDoorKind, tone: ColonialTone): THREE.MeshStandardMaterial => {
    const w = 256, h = 512;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d')!;
    const base = TONE_HEX[tone], dark = TONE_DARK_HEX[tone], light = TONE_LIGHT_HEX[tone];

    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    // Subtle wood planks grain
    for (let i = 0; i < 95; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.04)';
      ctx.fillRect(pr(i * 13) * w, pr(i * 29) * h, 2 + pr(i * 41) * 6, 30 + pr(i * 53) * 80);
    }

    // Center split seam to evoke symmetrical twin colonial door stile styling when used wide,
    // or crisp raised border frame
    ctx.strokeStyle = dark;
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    const drawRaisedPanel = (px: number, py: number, pw: number, ph: number) => {
      ctx.fillStyle = dark;
      ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = base;
      ctx.fillRect(px + 8, py + 8, pw - 16, ph - 16);
      ctx.strokeStyle = light;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(px + 8, py + 8, pw - 16, ph - 16);
    };

    if (kind === 'kupu-kupu') {
      // 3-tier classic raised wood panels + fine wrought-iron keyhole inset on mid panel
      drawRaisedPanel(26, 26, w - 52, 210);
      drawRaisedPanel(26, 252, w - 52, 82);
      drawRaisedPanel(26, 350, w - 52, 134);
      // Center small decorative iron diamond inset in middle tier
      ctx.strokeStyle = '#1b1d1e';
      ctx.lineWidth = 3;
      ctx.strokeRect(w * 0.5 - 24, 268, 48, 50);
    } else if (kind === 'krepyak') {
      // Upper louvered ventilation slats + mid-rail + lower louver bank + raised bottom panel
      ctx.fillStyle = dark;
      ctx.fillRect(24, 24, w - 48, 232);
      for (let y = 32; y < 248; y += 13) {
        ctx.fillStyle = light;
        ctx.fillRect(30, y, w - 60, 5);
        ctx.fillStyle = '#151814';
        ctx.fillRect(30, y + 6, w - 60, 4);
      }
      // Solid mid-rail
      ctx.fillStyle = base;
      ctx.fillRect(20, 260, w - 40, 24);
      // Lower louver bank
      ctx.fillStyle = dark;
      ctx.fillRect(24, 288, w - 48, 96);
      for (let y = 294; y < 378; y += 13) {
        ctx.fillStyle = light;
        ctx.fillRect(30, y, w - 60, 5);
        ctx.fillStyle = '#151814';
        ctx.fillRect(30, y + 6, w - 60, 4);
      }
      drawRaisedPanel(24, 396, w - 48, 90);
    } else {
      // 'kaca-patri': upper leaded stained glass panel + solid bottom wood raised panel
      const gx = 26, gy = 26, gw = w - 52, gh = 286;
      const gGrad = ctx.createLinearGradient(gx, gy, gx + gw, gy + gh);
      gGrad.addColorStop(0, '#25382e');
      gGrad.addColorStop(0.5, '#594827');
      gGrad.addColorStop(1, '#202b24');
      ctx.fillStyle = gGrad;
      ctx.fillRect(gx, gy, gw, gh);

      // Frosted / amber / olive diamond lead glass tessellation
      const midX = gx + gw * 0.5, midY = gy + gh * 0.5;
      ctx.fillStyle = 'rgba(130, 108, 56, 0.52)';
      ctx.beginPath();
      ctx.moveTo(midX, gy + 26); ctx.lineTo(gx + gw - 26, midY);
      ctx.lineTo(midX, gy + gh - 26); ctx.lineTo(gx + 26, midY);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(66, 94, 76, 0.58)';
      ctx.beginPath();
      ctx.moveTo(midX, gy + 64); ctx.lineTo(gx + gw - 52, midY);
      ctx.lineTo(midX, gy + gh - 64); ctx.lineTo(gx + 52, midY);
      ctx.closePath(); ctx.fill();

      // Thick black lead cames (timbal)
      ctx.strokeStyle = '#141614';
      ctx.lineWidth = 4;
      ctx.strokeRect(gx, gy, gw, gh);
      ctx.beginPath();
      ctx.moveTo(midX, gy); ctx.lineTo(midX, gy + gh);
      ctx.moveTo(gx, midY); ctx.lineTo(gx + gw, midY);
      ctx.moveTo(midX, gy + 26); ctx.lineTo(gx + gw - 26, midY);
      ctx.lineTo(midX, gy + gh - 26); ctx.lineTo(gx + 26, midY);
      ctx.closePath();
      ctx.stroke();

      drawRaisedPanel(26, 330, w - 52, 156);
    }

    paintHinge(ctx, 10, 68);
    paintHinge(ctx, 10, h - 72);
    paintHardware(ctx, w - 26, 272, true);
    paintGrime(ctx, w, h, kind.length * 41 + tone.length * 17);

    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    return new T.MeshStandardMaterial({ map, roughness: 0.88, metalness: 0.05, envMapIntensity: 0.025 });
  };

  // --- ALPHA-CUTOUT BOVENLICHT TRANSOM TEXTURES (zero 3D polygon iron bars!) ---
  const makeDoorBovenMat = (kind: ColonialDoorKind): THREE.MeshStandardMaterial => {
    const w = 256, h = 128;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, w, h);

    if (kind === 'kupu-kupu') {
      // Dark translucent dirty glass behind + wrought-iron classic C-scrolls
      ctx.fillStyle = 'rgba(16, 22, 19, 0.72)';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#1d2122';
      ctx.lineWidth = 7;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.lineWidth = 5;
      for (const sx of [52, 128, 204]) {
        ctx.beginPath(); ctx.arc(sx, 64, 34, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(sx - 18, 48, 16, 0, Math.PI * 1.4); ctx.stroke();
        ctx.beginPath(); ctx.arc(sx + 18, 80, 16, Math.PI, Math.PI * 2.4); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(6, 64); ctx.lineTo(w - 6, 64); ctx.stroke();
    } else if (kind === 'krepyak') {
      // Wooden ventilated louver transom
      ctx.fillStyle = '#241a12';
      ctx.fillRect(0, 0, w, h);
      for (let y = 14; y < h - 10; y += 16) {
        ctx.fillStyle = '#473426';
        ctx.fillRect(10, y, w - 20, 7);
        ctx.fillStyle = '#14100b';
        ctx.fillRect(10, y + 7, w - 20, 4);
      }
      ctx.strokeStyle = '#1a130d';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#2c2017';
      ctx.fillRect(w * 0.5 - 5, 0, 10, h);
    } else {
      // 'kaca-patri' leaded stained-glass transom
      ctx.fillStyle = '#1c2620';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(138, 114, 58, 0.55)';
      ctx.beginPath(); ctx.moveTo(128, 14); ctx.lineTo(220, 64); ctx.lineTo(128, 114); ctx.lineTo(36, 64); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(56, 84, 66, 0.55)';
      ctx.fillRect(16, 16, 48, h - 32);
      ctx.fillRect(w - 64, 16, 48, h - 32);
      ctx.strokeStyle = '#121413';
      ctx.lineWidth = 5;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.stroke();
    }

    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    return new T.MeshStandardMaterial({
      map,
      alphaTest: 0.45,
      side: T.DoubleSide,
      roughness: 0.85,
      metalness: kind === 'kupu-kupu' ? 0.35 : 0.05,
      envMapIntensity: 0.025
    });
  };

  // --- WINDOW LEAF / PANEL TEXTURES (3 types x 3 colonial tones) ---
  const makeWinPanelTex = (kind: ColonialWindowKind, tone: ColonialTone): THREE.MeshStandardMaterial => {
    const w = 256, h = 384;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d')!;
    const base = TONE_HEX[tone], dark = TONE_DARK_HEX[tone], light = TONE_LIGHT_HEX[tone];

    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = dark;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    // Center stile dividing Left & Right casement
    ctx.fillStyle = dark;
    ctx.fillRect(w * 0.5 - 5, 0, 10, h);

    if (kind === 'krepyak') {
      // Twin louvered shutter casements + mid-rail + lower raised panel
      for (const sx of [16, w * 0.5 + 10]) {
        const sw = w * 0.5 - 26;
        ctx.fillStyle = dark;
        ctx.fillRect(sx, 16, sw, 232);
        for (let y = 24; y < 240; y += 14) {
          ctx.fillStyle = light;
          ctx.fillRect(sx + 5, y, sw - 10, 6);
          ctx.fillStyle = '#121511';
          ctx.fillRect(sx + 5, y + 6, sw - 10, 4);
        }
        ctx.fillStyle = base;
        ctx.fillRect(sx, 250, sw, 18);
        ctx.fillStyle = dark;
        ctx.fillRect(sx, 274, sw, 88);
        ctx.strokeStyle = light;
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + 6, 280, sw - 12, 76);
      }
    } else if (kind === 'kaca-patri') {
      // Stained glass diamond top + smoky clear glass middle + iron grille bottom inset
      for (const sx of [16, w * 0.5 + 10]) {
        const sw = w * 0.5 - 26;
        // Top stained glass diamond box
        ctx.fillStyle = '#3d4c3b';
        ctx.fillRect(sx, 16, sw, 88);
        ctx.fillStyle = 'rgba(138,112,56,0.58)';
        ctx.beginPath();
        ctx.moveTo(sx + sw * 0.5, 22); ctx.lineTo(sx + sw - 10, 60);
        ctx.lineTo(sx + sw * 0.5, 98); ctx.lineTo(sx + 10, 60);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#141614'; ctx.lineWidth = 3; ctx.stroke();
        // Middle smoky pane
        ctx.fillStyle = '#151c18';
        ctx.fillRect(sx, 110, sw, 150);
        ctx.strokeStyle = light; ctx.lineWidth = 2;
        ctx.strokeRect(sx, 110, sw, 150);
        // Bottom ornate grille section over glass
        ctx.fillStyle = '#121815';
        ctx.fillRect(sx, 266, sw, 98);
        ctx.strokeStyle = '#1c2022'; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(sx + sw * 0.5, 315, 24, 0, Math.PI * 2);
        ctx.moveTo(sx + 16, 266); ctx.lineTo(sx + 16, 364);
        ctx.moveTo(sx + sw - 16, 266); ctx.lineTo(sx + sw - 16, 364);
        ctx.stroke();
      }
    } else {
      // 'lengkung' casement: half-louvered / half dark glass squares per blueprint
      for (const sx of [16, w * 0.5 + 10]) {
        const sw = w * 0.5 - 26;
        for (let row = 0; row < 4; row++) {
          const ry = 18 + row * 88;
          if (row < 3) {
            ctx.fillStyle = '#151c18';
            ctx.fillRect(sx, ry, sw, 78);
            ctx.strokeStyle = light; ctx.lineWidth = 2;
            ctx.strokeRect(sx, ry, sw, 78);
          } else {
            ctx.fillStyle = dark;
            ctx.fillRect(sx, ry, sw, 82);
            for (let y = ry + 6; y < ry + 76; y += 12) {
              ctx.fillStyle = light; ctx.fillRect(sx + 5, y, sw - 10, 5);
            }
          }
        }
      }
    }

    paintHinge(ctx, 8, 66);
    paintHinge(ctx, 8, h - 66);
    paintHinge(ctx, w - 8, 66);
    paintHinge(ctx, w - 8, h - 66);
    paintGrime(ctx, w, h, kind.length * 53 + tone.length * 29);

    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    return new T.MeshStandardMaterial({ map, roughness: 0.86, metalness: 0.05, envMapIntensity: 0.025 });
  };

  // --- ALPHA-CUTOUT OVERLAYS FOR UPPER WINDOW FANLIGHTS, ARCH SCROLLS & ROSTER BARS ---
  const makeWinOverlayMat = (kind: ColonialWindowKind): THREE.MeshStandardMaterial => {
    const w = 256, h = 128;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, w, h);

    if (kind === 'krepyak') {
      // Slight arched wooden & wrought-iron scroll bovenlicht
      ctx.fillStyle = 'rgba(15, 20, 17, 0.78)';
      ctx.beginPath();
      ctx.moveTo(6, h); ctx.lineTo(6, 48);
      ctx.quadraticCurveTo(128, 4, w - 6, 48);
      ctx.lineTo(w - 6, h); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#1e2422'; ctx.lineWidth = 7; ctx.stroke();
      ctx.lineWidth = 5;
      for (const cx of [58, 128, 198]) {
        ctx.beginPath(); ctx.arc(cx, 74, 24, 0, Math.PI * 2); ctx.stroke();
      }
    } else if (kind === 'kaca-patri') {
      // Rectangular ornate stained-glass / wrought-iron roster transom
      ctx.fillStyle = '#18211b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(136, 110, 56, 0.5)';
      ctx.beginPath(); ctx.moveTo(128, 14); ctx.lineTo(228, 64); ctx.lineTo(128, 114); ctx.lineTo(28, 64); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#1d2224'; ctx.lineWidth = 6;
      ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.beginPath(); ctx.arc(64, 64, 26, 0, Math.PI * 2); ctx.arc(192, 64, 26, 0, Math.PI * 2); ctx.stroke();
    } else {
      // 'lengkung' Full Semicircular Radial Fanlight (kaca jari-jari) + arch collar!
      ctx.fillStyle = 'rgba(16, 22, 18, 0.88)';
      ctx.beginPath();
      ctx.arc(128, h - 4, 120, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#6c6656';
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.strokeStyle = '#243026';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(128, h - 4, 62, Math.PI, 0, false);
      for (let k = 0; k <= 6; k++) {
        const a = Math.PI + (k / 6) * Math.PI;
        ctx.moveTo(128, h - 4);
        ctx.lineTo(128 + Math.cos(a) * 116, h - 4 + Math.sin(a) * 116);
      }
      ctx.stroke();
    }

    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    return new T.MeshStandardMaterial({
      map,
      alphaTest: 0.42,
      transparent: false,
      side: T.DoubleSide,
      roughness: 0.85,
      metalness: 0.15,
      envMapIntensity: 0.025
    });
  };

  const tones: ColonialTone[] = ['teak', 'colonialGreen', 'agedCream'];
  const doorKinds: ColonialDoorKind[] = ['kupu-kupu', 'krepyak', 'kaca-patri'];
  const winKinds: ColonialWindowKind[] = ['krepyak', 'kaca-patri', 'lengkung'];

  const doorLeafMats = {} as ColonialPortalMaterials['doorLeafMats'];
  for (const dk of doorKinds) {
    for (const t of tones) doorLeafMats[`${dk}:${t}`] = makeDoorLeafTex(dk, t);
  }
  const doorBovenMats = {
    'kupu-kupu': makeDoorBovenMat('kupu-kupu'),
    'krepyak': makeDoorBovenMat('krepyak'),
    'kaca-patri': makeDoorBovenMat('kaca-patri')
  };
  const winPanelMats = {} as ColonialPortalMaterials['winPanelMats'];
  for (const wk of winKinds) {
    for (const t of tones) winPanelMats[`${wk}:${t}`] = makeWinPanelTex(wk, t);
  }
  const winOverlayMats = {
    'krepyak': makeWinOverlayMat('krepyak'),
    'kaca-patri': makeWinOverlayMat('kaca-patri'),
    'lengkung': makeWinOverlayMat('lengkung')
  };
  const frameMats: Record<ColonialTone, THREE.MeshStandardMaterial> = {
    teak: new T.MeshStandardMaterial({ color: 0x302218, roughness: 0.90, envMapIntensity: 0.02 }),
    colonialGreen: new T.MeshStandardMaterial({ color: 0x243026, roughness: 0.88, envMapIntensity: 0.02 }),
    agedCream: new T.MeshStandardMaterial({ color: 0x6b6557, roughness: 0.90, envMapIntensity: 0.02 })
  };

  cachedPortalMats = {
    doorLeafMats,
    doorBovenMats,
    winPanelMats,
    winOverlayMats,
    frameMats,
    sillMat: new T.MeshStandardMaterial({ color: 0x5c584c, roughness: 0.92, envMapIntensity: 0.02 }),
    glassDarkMat: new T.MeshStandardMaterial({ color: 0x101714, roughness: 0.84, metalness: 0.06, envMapIntensity: 0.025 }),
    brassMat: new T.MeshStandardMaterial({ color: 0x8f7439, roughness: 0.42, metalness: 0.72, envMapIntensity: 0.12 })
  };
  return cachedPortalMats;
}

/**
 * Reusable Standalone Colonial Door Assembly (for interactive double/single house doors).
 */
export function createColonialDoorAssembly(
  T: typeof THREE,
  kind: ColonialDoorKind,
  opts: {
    tone?: ColonialTone;
    width?: number;
    leafH?: number;
    bovenH?: number;
    wallThick?: number;
    isDouble?: boolean;
    totalWallH?: number;
    headerMat?: THREE.Material;
  } = {}
): { group: THREE.Group; pivot: THREE.Group; pivot2?: THREE.Group } {
  const mats = ensureColonialPortalMaterials(T);
  const tone = opts.tone ?? 'teak';
  const doorW = opts.width ?? (kind === 'kupu-kupu' ? 1.60 : kind === 'kaca-patri' ? 1.50 : 1.40);
  const leafH = opts.leafH ?? 2.40;
  const bovenH = opts.bovenH ?? 0.56;
  const totalDoorH = leafH + bovenH;
  const wallThick = opts.wallThick ?? 0.30;
  const isDouble = opts.isDouble ?? (kind === 'kupu-kupu' || doorW >= 1.35);

  const grp = new T.Group();
  const frameMat = mats.frameMats[tone];
  const leafMat = mats.doorLeafMats[`${kind}:${tone}`];

  // Outer timber jamb posts + transom rail + top lintel
  for (const sx of [-doorW * 0.5 - 0.05, doorW * 0.5 + 0.05]) {
    const post = new T.Mesh(new T.BoxGeometry(0.10, totalDoorH, wallThick + 0.06), frameMat);
    post.position.set(sx, totalDoorH * 0.5, 0);
    grp.add(post);
  }
  const midRail = new T.Mesh(new T.BoxGeometry(doorW, 0.08, wallThick + 0.06), frameMat);
  midRail.position.set(0, leafH + 0.02, 0);
  const topRail = new T.Mesh(new T.BoxGeometry(doorW + 0.22, 0.09, wallThick + 0.08), frameMat);
  topRail.position.set(0, totalDoorH - 0.02, 0);
  grp.add(midRail, topRail);

  // Alpha-cutout Bovenlicht transom plane (zero 3D ironwork polygon overhead)
  const bov = new T.Mesh(new T.PlaneGeometry(doorW, bovenH - 0.04), mats.doorBovenMats[kind]);
  bov.position.set(0, leafH + bovenH * 0.5 + 0.01, 0);
  grp.add(bov);

  if (opts.totalWallH && opts.totalWallH > totalDoorH + 0.08 && opts.headerMat) {
    const hdrH = opts.totalWallH - totalDoorH;
    const hdr = new T.Mesh(new T.BoxGeometry(doorW + 0.24, hdrH, wallThick), opts.headerMat);
    hdr.position.set(0, totalDoorH + hdrH * 0.5, 0);
    grp.add(hdr);
  }

  const singleW = isDouble ? doorW * 0.5 : doorW;
  const pivot = new T.Group();
  pivot.position.set(-doorW * 0.5, 0, 0);
  const leafL = new T.Mesh(new T.BoxGeometry(singleW - 0.01, leafH - 0.02, 0.08), leafMat);
  leafL.position.set(singleW * 0.5, (leafH - 0.02) * 0.5, 0);
  pivot.add(leafL);
  grp.add(pivot);

  let pivot2: THREE.Group | undefined;
  if (isDouble) {
    pivot2 = new T.Group();
    pivot2.position.set(doorW * 0.5, 0, 0);
    const leafR = new T.Mesh(new T.BoxGeometry(singleW - 0.01, leafH - 0.02, 0.08), leafMat);
    leafR.position.set(-singleW * 0.5, (leafH - 0.02) * 0.5, 0);
    pivot2.add(leafR);
    grp.add(pivot2);
  }

  return { group: grp, pivot, pivot2 };
}

/**
 * Reusable Standalone Colonial Window Assembly (Krepyak / Kaca Patri / Lengkung Fanlight).
 */
export function createColonialWindowAssembly(
  T: typeof THREE,
  kind: ColonialWindowKind,
  opts: {
    tone?: ColonialTone;
    width?: number;
    panelH?: number;
    bovenH?: number;
    wallThick?: number;
    sillHeight?: number;
    tiltAngle?: number;
  } = {}
): THREE.Group {
  const mats = ensureColonialPortalMaterials(T);
  const tone = opts.tone ?? 'colonialGreen';
  const winW = opts.width ?? (kind === 'lengkung' ? 1.30 : kind === 'kaca-patri' ? 1.10 : 1.20);
  const panelH = opts.panelH ?? (kind === 'lengkung' ? 1.70 : 1.65);
  const bovenH = opts.bovenH ?? (kind === 'lengkung' ? 0.68 : 0.55);
  const wallThick = opts.wallThick ?? 0.30;

  const wGrp = new T.Group();
  const frameMat = mats.frameMats[tone];

  // Protruding concrete sill ledge (ambang beton)
  const sill = new T.Mesh(new T.BoxGeometry(winW + 0.22, 0.09, wallThick + 0.18), mats.sillMat);
  sill.position.y = -panelH * 0.5 - 0.02;
  wGrp.add(sill);

  // Side casing posts + transom rail
  for (const sx of [-winW * 0.5 - 0.04, winW * 0.5 + 0.04]) {
    const post = new T.Mesh(new T.BoxGeometry(0.08, panelH + bovenH, wallThick + 0.06), frameMat);
    post.position.set(sx, bovenH * 0.5, 0);
    wGrp.add(post);
  }
  const midBar = new T.Mesh(new T.BoxGeometry(winW + 0.10, 0.07, wallThick + 0.06), frameMat);
  midBar.position.y = panelH * 0.5 + 0.02;
  wGrp.add(midBar);

  if (kind !== 'lengkung') {
    const headBar = new T.Mesh(new T.BoxGeometry(winW + 0.16, 0.08, wallThick + 0.08), frameMat);
    headBar.position.y = panelH * 0.5 + bovenH + 0.02;
    wGrp.add(headBar);
  } else {
    // Projecting Arch Keystone (batu kunci) at the peak of Lengkung window
    const keystone = new T.Mesh(new T.BoxGeometry(0.22, 0.28, wallThick + 0.14), mats.sillMat);
    keystone.position.y = panelH * 0.5 + bovenH - 0.02;
    wGrp.add(keystone);
  }

  // Dark textured sash panel (tilted slightly on abandoned houses for horror atmosphere!)
  const sash = new T.Mesh(new T.BoxGeometry(winW - 0.04, panelH - 0.02, 0.06), mats.winPanelMats[`${kind}:${tone}`]);
  if (opts.tiltAngle) sash.rotation.x = opts.tiltAngle;
  wGrp.add(sash);

  // Alpha-cutout Bovenlicht / Fanlight overlay on flat plane (zero 3D mullion polygons)
  const bov = new T.Mesh(new T.PlaneGeometry(winW, bovenH), mats.winOverlayMats[kind]);
  bov.position.set(0, panelH * 0.5 + bovenH * 0.5 + 0.02, 0.02);
  wGrp.add(bov);

  return wGrp;
}
