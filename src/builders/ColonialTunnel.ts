import * as THREE from 'three';
import type { RoadFrame } from '../types/sector';
import { fbm2D, generateSmoothAsphaltTextures } from '../core/textures';

export interface TunnelSegmentFrame {
  x: number;
  y: number;
  z: number;
  tx: number;
  ty: number;
  tz: number;
  rx: number;
  rz: number;
  heading: number;
  halfW: number;
  height: number;
  sectorId: 1 | 2 | 3 | 4;
  corridorId: string;
  label: string;
  staMeters: number;
  isMainChase: boolean;
  isDeadEnd?: boolean;
  isAqueduct?: boolean;
  isSpiral?: boolean;
}

export interface TunnelEvalResult {
  inTunnel: boolean;
  floorY: number;
  frame: TunnelSegmentFrame;
  distToCenter: number;
  hitWall: boolean;
  pushX: number;
  pushZ: number;
  staMeters: number;
  sectorId: 1 | 2 | 3 | 4;
  label: string;
}

export interface TunnelLabyrinthSystem {
  group: THREE.Group;
  totalLengthMeters: number;
  mainPathLengthMeters: number;
  corridors: Array<{
    id: string;
    sectorId: 1 | 2 | 3 | 4;
    label: string;
    frames: TunnelSegmentFrame[];
    lengthMeters: number;
    isDeadEnd?: boolean;
  }>;
  mainChaseFrames: TunnelSegmentFrame[];
  deadEndSpots: Array<{ x: number; y: number; z: number; heading: number; label: string }>;
  entryPortal: { x: number; y: number; z: number; heading: number; rx: number; rz: number };
  exitPortal: { x: number; y: number; z: number; heading: number; rx: number; rz: number };
  cavernHubCenter: { x: number; y: number; z: number };
  oilSlickSpot: { x: number; y: number; z: number };
  allFrames: TunnelSegmentFrame[];
  evaluatePoint: (wx: number, wz: number, curY: number, radius?: number) => TunnelEvalResult | null;
  sampleSurfaceY: (wx: number, wz: number, curY: number | null) => number | null;
  sampleChaseAtProgress: (p01: number) => TunnelSegmentFrame;
  findProgressOnChase: (wx: number, wz: number, curY: number) => number;
  updateCulling: (camX: number, camY: number, camZ: number, isMobile: boolean, qualityMode: string) => { visibleChunks: number; totalChunks: number };
  getChunkStats: () => { totalChunks: number; lampInstances: number; railInstances: number };
}

interface CorridorSpec {
  id: string;
  sectorId: 1 | 2 | 3 | 4;
  label: string;
  pts: Array<[number, number, number]>;
  halfW: number;
  height: number;
  sampleStep?: number;
  isMainChase?: boolean;
  isDeadEnd?: boolean;
  isAqueduct?: boolean;
  isSpiral?: boolean;
  alcoves?: Array<{ u: number; side: -1 | 1; label?: string }>;
}

interface TunnelSeg {
  a: TunnelSegmentFrame;
  b: TunnelSegmentFrame;
  corridorId: string;
}

interface TunnelChunk {
  group: THREE.Group;
  cx: number;
  cy: number;
  cz: number;
  radius: number;
}

/** Prasasti batu kolonial berukir untuk Portal Masuk/Keluar sesuai Blueprint Tampak Depan (ANNO 1938). */
function makeStoneFriezePlaqueTex(title: string, sub: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#5c5b54';
  ctx.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 160; i++) {
    const x = (i * 97) % 512;
    const y = (i * 53) % 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(30,30,26,0.18)' : 'rgba(170,168,155,0.12)';
    ctx.fillRect(x, y, 4, 3);
  }
  ctx.strokeStyle = '#33322d';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.strokeStyle = '#8b887d';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, 484, 100);
  ctx.fillStyle = '#252420';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 258, 66);
  ctx.fillStyle = '#dcd7c4';
  ctx.fillText(title, 256, 64);
  ctx.fillStyle = '#b8b29e';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(sub, 256, 98);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

/** Rambu teknis bawah tanah untuk persimpangan & jalur buntu. */
function makePlaqueTex(
  title: string,
  sub: string,
  bg = '#11161e',
  border = '#b45309',
  titleCol = '#fde68a',
  subCol = '#cbd5e1'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = border;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);
  ctx.fillStyle = titleCol;
  ctx.font = 'bold 31px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 56);
  ctx.fillStyle = subCol;
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText(sub, 256, 96);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

/** Tekstur pasangan batu/bata kolonial Indische 4 lapis yang rapi & lembap. */
function makeColonialMasonryTexture(variant: 'brickArch' | 'portalAshlar' | 'mountainRock'): THREE.CanvasTexture {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  if (variant === 'mountainRock') {
    ctx.fillStyle = '#2f2e2a';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 4) {
      for (let x = 0; x < s; x += 4) {
        const n = fbm2D(x * 0.045, y * 0.045, 3);
        const shade = Math.round(34 + n * 42);
        ctx.fillStyle = `rgb(${shade + 4}, ${shade + 2}, ${shade - 2})`;
        ctx.fillRect(x, y, 4, 4);
      }
    }
  } else {
    const isPortal = variant === 'portalAshlar';
    ctx.fillStyle = isPortal ? '#494740' : '#35322d';
    ctx.fillRect(0, 0, s, s);
    const rows = isPortal ? 8 : 16;
    const cols = isPortal ? 4 : 8;
    const rh = s / rows;
    const cw = s / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let k = -1; k <= cols; k++) {
        const n = fbm2D(k * 1.3 + r * 0.7, r * 1.1, 2);
        const base = isPortal ? (88 + Math.round(n * 34)) : (54 + Math.round(n * 36));
        const warm = isPortal ? 2 : 8;
        ctx.fillStyle = `rgb(${base + warm}, ${base}, ${base - 6})`;
        ctx.fillRect(k * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }
    for (let i = 0; i < 18; i++) {
      const x = (i * 89) % s;
      const y = (i * 47) % s;
      const g = ctx.createRadialGradient(x, y, 2, x, y, 24);
      g.addColorStop(0, 'rgba(18, 20, 18, 0.36)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 24, y - 24, 48, 48);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(variant === 'brickArch' ? 3 : 2, variant === 'brickArch' ? 2 : 2);
  return tex;
}

/** Closest point distance in XZ from P(wx, wz) to line segment A -> B. */
function closestPointOnSegXZ(wx: number, wz: number, ax: number, az: number, bx: number, bz: number) {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  const t = lenSq > 1e-6 ? Math.max(0, Math.min(1, ((wx - ax) * vx + (wz - az) * vz) / lenSq)) : 0;
  const cx = ax + vx * t;
  const cz = az + vz * t;
  const dx = wx - cx;
  const dz = wz - cz;
  return { t, cx, cz, dx, dz, distSq: dx * dx + dz * dz };
}

/**
 * Membangun Kompleks Labirin Terowongan Kolonial 2,5 KM (4 Sektor) sesuai Blueprint Tampak Depan (`ANNO 1938`)
 * dan Potongan Melintang A-A (Lebar Jalan 8.50m, Trotoar Servis, Saluran Drainase, Saluran Kabel, Lengkung Bata 4 Lapis),
 * dilengkapi pemotong persimpangan otomatis & SDF kontinu per segmen agar tidak pernah nyangkut di sambungan atau tembus tembok!
 */
export function buildColonialTunnelLabyrinth(
  T: typeof THREE,
  parentGroup: THREE.Group,
  pIn: RoadFrame,
  pOut: RoadFrame,
  mats: { roadMat: THREE.Material; rockMat?: THREE.Material }
): TunnelLabyrinthSystem {
  const labGroup = new T.Group();
  labGroup.name = 'ColonialTunnel2500m';
  parentGroup.add(labGroup);

  const dxIO = pOut.x - pIn.x;
  const dzIO = pOut.z - pIn.z;
  const chordLen = Math.hypot(dxIO, dzIO) || 1;
  const fwdX = dxIO / chordLen;
  const fwdZ = dzIO / chordLen;
  const rightX = -fwdZ;
  const rightZ = fwdX;
  const baseY = pIn.y;
  const outRelY = pOut.y - pIn.y;

  const localToWorld = (lx: number, lyRel: number, lz: number): [number, number, number] => [
    pIn.x + rightX * lx + fwdX * lz,
    baseY + lyRel,
    pIn.z + rightZ * lx + fwdZ * lz
  ];

  const brickArchTex = makeColonialMasonryTexture('brickArch');
  const portalAshlarTex = makeColonialMasonryTexture('portalAshlar');
  const mountainRockTex = makeColonialMasonryTexture('mountainRock');
  const tunAsphaltTex = generateSmoothAsphaltTextures(512, 4);
  tunAsphaltTex.map.repeat.set(1, 1);
  tunAsphaltTex.normalMap.repeat.set(1, 1);
  tunAsphaltTex.roughnessMap.repeat.set(1, 1);

  const archBrickMat = new T.MeshLambertMaterial({ map: brickArchTex, color: 0xb5aba0, side: T.DoubleSide });
  const portalStoneMat = new T.MeshLambertMaterial({ map: portalAshlarTex, color: 0xc2beb2 });
  const portalTrimMat = new T.MeshLambertMaterial({ color: 0x767268 });
  const mountainCliffMat = new T.MeshLambertMaterial({ map: mountainRockTex, color: 0x6f6e68, side: T.DoubleSide });
  const concreteFloorMat = new T.MeshStandardMaterial({
    map: tunAsphaltTex.map,
    normalMap: tunAsphaltTex.normalMap,
    normalScale: new T.Vector2(0.14, 0.14),
    roughnessMap: tunAsphaltTex.roughnessMap,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.03
  });
  const sidewalkMat = new T.MeshLambertMaterial({ color: 0x9aa0a8 });
  const gutterMat = new T.MeshLambertMaterial({ color: 0x26292e });
  const ironConduitMat = new T.MeshLambertMaterial({ color: 0x2f353f });
  const lampHousingMat = new T.MeshLambertMaterial({ color: 0x22262e });
  const amberBulbMat = new T.MeshBasicMaterial({ color: 0xffd27d });
  const redBulbMat = new T.MeshBasicMaterial({ color: 0xef4444 });
  const cyanShaftLightMat = new T.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false });
  const darkWaterMat = new T.MeshLambertMaterial({ color: 0x061016 });

  const cavernZ = 146;
  const spiralPts: Array<[number, number, number]> = [
    [0, -11.0, 96],
    [1.5, -11.2, 106],
    [7.5, -11.6, 114]
  ];
  const spiralEntryCount = spiralPts.length;
  const spiralTurns = 1.24;
  const spiralSamples = 28;
  const ang0 = -Math.PI * 0.34;
  for (let i = 0; i <= spiralSamples; i++) {
    const f = i / spiralSamples;
    const ang = ang0 + f * spiralTurns * Math.PI * 2;
    const rad = 30 + f * 24;
    const lx = Math.cos(ang) * rad;
    const lz = cavernZ + Math.sin(ang) * rad;
    const ly = f < 0.60
      ? (-12.0 - (f / 0.60) * 16.0)
      : (-28.0 + ((f - 0.60) / 0.40) * 11.5);
    spiralPts.push([lx, ly, lz]);
  }
  const angEnd = ang0 + spiralTurns * Math.PI * 2;
  const sEnd = spiralPts[spiralPts.length - 1];
  const endTanX = -Math.sin(angEnd);
  const endTanZ = Math.cos(angEnd);
  const s3Entry: [number, number, number] = [sEnd[0] + endTanX * 19, -16.5, sEnd[2] + endTanZ * 19];
  spiralPts.push(s3Entry);

  const spiralAnchor = (idxFrac: number): [number, number, number] => {
    const i = Math.max(1, Math.min(spiralSamples - 1, Math.round(idxFrac * spiralSamples))) + spiralEntryCount;
    return spiralPts[i];
  };
  const cavIn = spiralAnchor(0.36);
  const cavOut = spiralAnchor(0.55);

  // S1_MAIN..S4_CANYON_LOOP advance cleanly in Z (-4 .. chordLen + 4) so non-junction corridors NEVER overlap in 3D!
  const specs: CorridorSpec[] = [
    {
      id: 'S1_MAIN',
      sectorId: 1,
      label: 'Sektor 1 • Terowongan Utama (-11m)',
      halfW: 4.25,
      height: 5.9,
      isMainChase: true,
      pts: [
        [0, 0.0, -4],
        [0, -0.2, 6],
        [0, -5.0, 26],
        [0, -9.5, 46],
        [0, -9.5, 64],
        [0, -11.0, 78],
        [0, -11.0, 96]
      ],
      alcoves: [
        { u: 0.34, side: -1, label: 'Kantong Darurat #1' },
        { u: 0.78, side: 1, label: 'Kantong Darurat #2' }
      ]
    },
    {
      id: 'S1_BYPASS_N',
      sectorId: 1,
      label: 'Sektor 1 • Bypass Utara & Tusuk Konde (-15m)',
      halfW: 4.0,
      height: 5.4,
      pts: [
        [0, -9.5, 54],
        [-14, -9.5, 61],
        [-24, -9.5, 62],
        [-48, -12.6, 62],
        [-126, -15.0, 58],
        [-148, -15.0, 76],
        [-120, -15.0, 96],
        [-46, -12.2, 93],
        [-24, -11.0, 93],
        [-12, -11.0, 94],
        [0, -11.0, 96]
      ],
      alcoves: [{ u: 0.50, side: -1, label: 'Kantong Darurat #3 (Hairpin)' }]
    },
    {
      id: 'S1_BYPASS_S',
      sectorId: 1,
      label: 'Sektor 1 • Bypass Selatan (-15m)',
      halfW: 4.0,
      height: 5.4,
      pts: [
        [0, -9.5, 54],
        [14, -9.5, 61],
        [24, -9.5, 62],
        [48, -12.6, 62],
        [102, -15.0, 62],
        [132, -15.0, 76],
        [124, -15.0, 93],
        [92, -14.8, 96],
        [46, -12.4, 94],
        [24, -11.0, 93],
        [12, -11.0, 94],
        [0, -11.0, 96]
      ],
      alcoves: [{ u: 0.48, side: 1, label: 'Kantong Darurat #4' }]
    },
    {
      id: 'S2_SPIRAL',
      sectorId: 2,
      label: 'Sektor 2 • Rampa Spiral Cavern (-12m s/d -28m)',
      halfW: 4.45,
      height: 5.9,
      isMainChase: true,
      isSpiral: true,
      pts: spiralPts
    },
    {
      id: 'S2_CAVERN_CROSS',
      sectorId: 2,
      label: 'Sektor 2 • Persimpangan Sumur Ventilasi Ø16m',
      halfW: 4.15,
      height: 5.7,
      pts: (() => {
        const iIn = Math.max(1, Math.min(spiralSamples - 1, Math.round(0.36 * spiralSamples))) + spiralEntryCount;
        const iOut = Math.max(1, Math.min(spiralSamples - 1, Math.round(0.55 * spiralSamples))) + spiralEntryCount;
        const pInNext = spiralPts[iIn + 1] || cavIn;
        const pOutPrev = spiralPts[iOut - 1] || cavOut;
        const tInX = pInNext[0] - cavIn[0], tInY = pInNext[1] - cavIn[1], tInZ = pInNext[2] - cavIn[2];
        const lenIn = Math.hypot(tInX, tInZ) || 1;
        const tOutX = cavOut[0] - pOutPrev[0], tOutY = cavOut[1] - pOutPrev[1], tOutZ = cavOut[2] - pOutPrev[2];
        const lenOut = Math.hypot(tOutX, tOutZ) || 1;
        const pLead: [number, number, number] = [
          cavIn[0] + (tInX / lenIn) * 6.5 - (tInZ / lenIn) * 3.5,
          cavIn[1] + (tInY / lenIn) * 6.5,
          cavIn[2] + (tInZ / lenIn) * 6.5 + (tInX / lenIn) * 3.5
        ];
        const pTrail: [number, number, number] = [
          cavOut[0] - (tOutX / lenOut) * 7.5 - (tOutZ / lenOut) * 6.5,
          cavOut[1] - (tOutY / lenOut) * 7.5,
          cavOut[2] - (tOutZ / lenOut) * 7.5 + (tOutX / lenOut) * 6.5
        ];
        return [
          cavIn,
          pLead,
          [-20, (cavIn[1] + cavOut[1]) * 0.50, cavernZ + 12],
          pTrail,
          cavOut
        ] as Array<[number, number, number]>;
      })()
    },
    {
      id: 'S3_SCURVE',
      sectorId: 3,
      label: 'Sektor 3 • Labirin S-Curve Pilar Batuan Alam',
      halfW: 4.55,
      height: 5.9,
      isMainChase: true,
      pts: [
        s3Entry,
        [sEnd[0] + endTanX * 36, -17.6, sEnd[2] + endTanZ * 36],
        [14, -19.5, 206],
        [-32, -20.2, 205],
        [-126, -21.5, 218],
        [-122, -21.8, 240],
        [-80, -22.0, 246],
        [48, -21.8, 228],
        [124, -21.0, 208],
        [150, -21.0, 222],
        [136, -20.0, 243],
        [86, -18.8, 248],
        [56, -18.2, 250],
        [48, -18.0, 258]
      ]
    },
    {
      id: 'S3_TWIN_WEST',
      sectorId: 3,
      label: 'Sektor 3 • Terowongan Kembar Barat',
      halfW: 4.15,
      height: 5.5,
      isMainChase: true,
      pts: [
        [48, -18.0, 258],
        [32, -18.0, 261],
        [-20, -18.0, 261],
        [-46, -18.0, 268],
        [-46, -18.0, 297],
        [-24, -18.0, 306],
        [0, -18.0, 308]
      ]
    },
    {
      id: 'S3_TWIN_EAST',
      sectorId: 3,
      label: 'Sektor 3 • Terowongan Kembar Timur (Paralel)',
      halfW: 4.15,
      height: 5.5,
      pts: [
        [48, -18.0, 258],
        [74, -18.0, 267],
        [74, -18.0, 297],
        [42, -18.0, 306],
        [0, -18.0, 308]
      ]
    },
    {
      id: 'S3_CROSSOVER_1',
      sectorId: 3,
      label: 'Sektor 3 • Crossover Shaft #1',
      halfW: 3.7,
      height: 5.2,
      pts: [
        [-46, -18.0, 275],
        [14, -18.0, 275],
        [74, -18.0, 275]
      ]
    },
    {
      id: 'S3_CROSSOVER_2',
      sectorId: 3,
      label: 'Sektor 3 • Crossover Shaft #2',
      halfW: 3.7,
      height: 5.2,
      pts: [
        [-46, -18.0, 291],
        [14, -18.0, 291],
        [74, -18.0, 291]
      ]
    },
    {
      id: 'S3_DEAD_END_1',
      sectorId: 3,
      label: 'Jalur Servis Buntu #1 — Gudang Amunisi Kolonial',
      halfW: 3.8,
      height: 5.1,
      isDeadEnd: true,
      pts: [
        [124, -21.0, 208],
        [148, -21.0, 186],
        [176, -21.0, 194]
      ]
    },
    {
      id: 'S3_DEAD_END_2',
      sectorId: 3,
      label: 'Jalur Servis Buntu #2 — Gudang Amunisi Kolonial',
      halfW: 3.8,
      height: 5.1,
      isDeadEnd: true,
      pts: [
        [74, -18.0, 291],
        [98, -18.0, 291],
        [126, -18.0, 308]
      ]
    },
    {
      id: 'S4_AQUEDUCT',
      sectorId: 4,
      label: 'Sektor 4 • Jembatan Akuaduk Atas Sungai Gelap',
      halfW: 4.25,
      height: 6.2,
      sampleStep: 0.85,
      isMainChase: true,
      isAqueduct: true,
      pts: [
        [0, -18.0, 308],
        [0, -18.0, 312],
        [0, -15.0, 318],
        [0, -12.0, 323]
      ]
    },
    {
      id: 'S4_CANYON_LOOP',
      sectorId: 4,
      label: 'Sektor 4 • Canyon Loop Pemeliharaan & Tanjakan Keluar (-10m)',
      halfW: 4.25,
      height: 5.8,
      isMainChase: true,
      pts: (() => {
        const zEnd = Math.max(360, chordLen + 4);
        const dzL = zEnd - 322;
        return [
          [0, -12.0, 322],
          [-26, -11.4, 321],
          [-52, -10.3, 322 + dzL * 0.17],
          [-54, -8.8, 322 + dzL * 0.45],
          [-30, -6.4, 322 + dzL * 0.72],
          [-8, -3.4, 322 + dzL * 0.88],
          [0, outRelY, zEnd]
        ] as Array<[number, number, number]>;
      })()
    }
  ];

  // Pass 1: Sample all splines & populate spatial segment grid BEFORE generating geometry,
  // so every mesh pass can automatically carve out walls/curbs/lamps at corridor intersections!
  const corridors: TunnelLabyrinthSystem['corridors'] = [];
  const allFrames: TunnelSegmentFrame[] = [];
  const mainChaseFrames: TunnelSegmentFrame[] = [];
  const deadEndSpots: Array<{ x: number; y: number; z: number; heading: number; label: string }> = [];
  const allSegs: TunnelSeg[] = [];

  let cumulativeSta = 0;
  let mainChaseLen = 0;

  const cellSize = 16;
  const segGrid = new Map<string, TunnelSeg[]>();
  const addSegToGrid = (seg: TunnelSeg) => {
    const minGx = Math.floor(Math.min(seg.a.x, seg.b.x) / cellSize) - 1;
    const maxGx = Math.floor(Math.max(seg.a.x, seg.b.x) / cellSize) + 1;
    const minGz = Math.floor(Math.min(seg.a.z, seg.b.z) / cellSize) - 1;
    const maxGz = Math.floor(Math.max(seg.a.z, seg.b.z) / cellSize) + 1;
    for (let gx = minGx; gx <= maxGx; gx++) {
      for (let gz = minGz; gz <= maxGz; gz++) {
        const key = `${gx}_${gz}`;
        let list = segGrid.get(key);
        if (!list) {
          list = [];
          segGrid.set(key, list);
        }
        list.push(seg);
      }
    }
  };

  for (const spec of specs) {
    const worldPts = spec.pts.map(([lx, ly, lz]) => {
      const [wx, wy, wz] = localToWorld(lx, ly, lz);
      return new T.Vector3(wx, wy, wz);
    });
    const curve = new T.CatmullRomCurve3(worldPts, false, 'catmullrom', 0.46);
    const len = curve.getLength();
    const step = spec.sampleStep ?? 1.45;
    const count = Math.max(8, Math.ceil(len / step));
    const cFrames: TunnelSegmentFrame[] = [];

    for (let i = 0; i <= count; i++) {
      const u = i / count;
      const pt = curve.getPointAt(u);
      const tan = curve.getTangentAt(u).normalize();
      const xzLen = Math.hypot(tan.x, tan.z) || 1;
      const rx = -tan.z / xzLen;
      const rz = tan.x / xzLen;
      const heading = Math.atan2(-tan.x, -tan.z);

      const frame: TunnelSegmentFrame = {
        x: pt.x,
        y: pt.y,
        z: pt.z,
        tx: tan.x,
        ty: tan.y,
        tz: tan.z,
        rx,
        rz,
        heading,
        halfW: spec.halfW,
        height: spec.height,
        sectorId: spec.sectorId,
        corridorId: spec.id,
        label: spec.label,
        staMeters: cumulativeSta + u * len,
        isMainChase: !!spec.isMainChase,
        isDeadEnd: !!spec.isDeadEnd,
        isAqueduct: !!spec.isAqueduct,
        isSpiral: !!spec.isSpiral
      };
      cFrames.push(frame);
      allFrames.push(frame);
      if (spec.isMainChase) mainChaseFrames.push(frame);
      if (i > 0) {
        const seg: TunnelSeg = { a: cFrames[i - 1], b: frame, corridorId: spec.id };
        allSegs.push(seg);
        addSegToGrid(seg);
      }
    }

    cumulativeSta += len;
    if (spec.isMainChase) mainChaseLen += len;
    corridors.push({
      id: spec.id,
      sectorId: spec.sectorId,
      label: spec.label,
      frames: cFrames,
      lengthMeters: len,
      isDeadEnd: spec.isDeadEnd
    });

    if (spec.isDeadEnd && cFrames.length >= 2) {
      const last = cFrames[cFrames.length - 1];
      deadEndSpots.push({ x: last.x, y: last.y, z: last.z, heading: last.heading, label: spec.label });
    }
  }

  // Hub Zones (Aturan Umum Blueprint Persimpangan 1938):
  // Pada T-Junction, hentikan barrel vault tepat di kotak ruang transisi tengah;
  // Pada Y-Junction, kubah bata melingkar menutup bagian atas sementara dinding lorong membentuk pertemuan sudut bersih tanpa jendela luar!
  interface HubSpec {
    kind: 'Y' | 'T';
    wx: number;
    wy: number;
    wz: number;
    cutR: number;
    outerR: number;
    baseH: number;
    addFloorApron: boolean;
  }
  const registerHub = (lx: number, lyRel: number, lz: number, kind: 'Y' | 'T', cutR: number, outerR: number, baseH: number, addFloorApron: boolean): HubSpec => {
    const [wx, wy, wz] = localToWorld(lx, lyRel, lz);
    return { kind, wx, wy, wz, cutR, outerR, baseH, addFloorApron };
  };
  const hubSpecs: HubSpec[] = [
    registerHub(0, -9.5, 54, 'Y', 0, 14.5, 5.88, true),                 // S1 Y-Fork
    registerHub(0, -11.0, 96, 'Y', 0, 15.0, 5.88, true),                // S1 Y-Merge -> S2
    registerHub(cavIn[0], cavIn[1], cavIn[2], 'Y', 0, 12.6, 6.45, false),
    registerHub(cavOut[0], cavOut[1], cavOut[2], 'Y', 0, 12.6, 6.45, false),
    registerHub(s3Entry[0], s3Entry[1], s3Entry[2], 'Y', 0, 10.5, 5.95, true),
    registerHub(48, -18.0, 258, 'Y', 0, 13.8, 5.85, true),              // S3 Twin Y-Fork
    registerHub(0, -18.0, 306.0, 'Y', 0, 8.2, 6.15, true),              // S3 Twin Merge at level aqueduct start
    registerHub(124, -21.0, 208, 'Y', 0, 13.2, 5.88, true),             // Dead-End #1 Y-Fork
    registerHub(-46, -18.0, 275, 'T', 4.85, 7.2, 5.55, true),           // T-Junction West #1
    registerHub(74, -18.0, 275, 'T', 4.85, 7.2, 5.55, true),            // T-Junction East #1
    registerHub(-46, -18.0, 291, 'T', 4.85, 7.2, 5.55, true),           // T-Junction West #2
    registerHub(74, -18.0, 291, 'T', 4.95, 7.4, 5.55, true)             // T-Junction East #2 (+ Dead-End #2)
  ];
  const isInsideHubCut = (px: number, py: number, pz: number): boolean => {
    for (let hi = 0; hi < hubSpecs.length; hi++) {
      const h = hubSpecs[hi];
      if (h.cutR <= 0) continue;
      if (py < h.wy - 1.2 || py > h.wy + 6.8) continue;
      // Box trim aligned with tunnel axes keeps closed back-walls intact while cleanly opening T-junction interior!
      const dx = px - h.wx, dz = pz - h.wz;
      const locR = dx * rightX + dz * rightZ;
      const locF = dx * fwdX + dz * fwdZ;
      if (Math.abs(locR) < h.cutR && Math.abs(locF) < 4.55) return true;
    }
    return false;
  };

  /** Checks if a world point (px, py, pz) intrudes inside ANY OTHER corridor's true arched cross-section envelope. */
  const isInsideOtherCorridor = (px: number, py: number, pz: number, ownCorridorId: string | null, padW = 0.24, padY = 0.14, onlyMainChase = false): boolean => {
    const gx = Math.floor(px / cellSize);
    const gz = Math.floor(pz / cellSize);
    const list = segGrid.get(`${gx}_${gz}`);
    if (!list) return false;
    for (let i = 0; i < list.length; i++) {
      const seg = list[i];
      if (ownCorridorId && seg.corridorId === ownCorridorId) continue;
      if (onlyMainChase && !seg.a.isMainChase) continue;
      const cp = closestPointOnSegXZ(px, pz, seg.a.x, seg.a.z, seg.b.x, seg.b.z);
      const sy = seg.a.y + (seg.b.y - seg.a.y) * cp.t;
      const d = Math.sqrt(cp.distSq);
      const bWallX = seg.a.halfW + 1.02;
      if (d < seg.a.halfW + padW) {
        const tArch = Math.min(1, d / bWallX);
        const archCeilingY = sy + 2.45 + Math.sqrt(Math.max(0, 1 - tArch * tArch)) * Math.max(0.6, seg.a.height - 2.45);
        if (py >= sy - 0.55 && py <= archCeilingY + padY) return true;
      }
    }
    return false;
  };

  // Pass 2: Build chunked Blueprint Cross-Section A-A geometry with automatic intersection carving!
  const CHUNK_TARGET_LEN = 68;
  const renderChunks: TunnelChunk[] = [];
  const lampBracketGeo = new T.BoxGeometry(0.44, 0.10, 0.14);
  const lampShadeGeo = new T.CylinderGeometry(0.14, 0.28, 0.20, 8);
  const lampBulbGeo = new T.SphereGeometry(0.11, 7, 7);
  const railPostGeo = new T.BoxGeometry(0.10, 0.90, 0.10);
  const railBarGeo = new T.BoxGeometry(0.08, 0.10, 1.4);
  const ribArchGeo = new T.TorusGeometry(4.9, 0.22, 5, 12, Math.PI);

  let totalLampInstances = 0;
  let totalRailInstances = 0;

  for (const cor of corridors) {
    const cFrames = cor.frames;
    const isAqueduct = !!cFrames[0]?.isAqueduct;
    const isSpiral = !!cFrames[0]?.isSpiral;
    const isDeadEnd = !!cor.isDeadEnd;
    const spec = specs.find((s) => s.id === cor.id)!;
    const step = spec.sampleStep ?? 1.45;
    const ringsPerChunk = Math.max(8, Math.round(CHUNK_TARGET_LEN / step));

    for (let r0 = 0; r0 < cFrames.length - 1; r0 += ringsPerChunk) {
      const r1 = Math.min(cFrames.length - 1, r0 + ringsPerChunk);
      const chunkGrp = new T.Group();
      labGroup.add(chunkGrp);

      let cx = 0, cy = 0, cz = 0;
      const segN = r1 - r0 + 1;
      for (let ri = r0; ri <= r1; ri++) {
        cx += cFrames[ri].x;
        cy += cFrames[ri].y + 2.5;
        cz += cFrames[ri].z;
      }
      cx /= segN; cy /= segN; cz /= segN;
      let maxR = 24;
      for (let ri = r0; ri <= r1; ri++) {
        maxR = Math.max(maxR, Math.hypot(cFrames[ri].x - cx, cFrames[ri].y - cy, cFrames[ri].z - cz) + 14);
      }

      const archPos: number[] = [];
      const archUv: number[] = [];
      const archIdx: number[] = [];
      const roadPos: number[] = [];
      const roadUv: number[] = [];
      const roadIdx: number[] = [];
      const walkPos: number[] = [];
      const walkUv: number[] = [];
      const walkIdx: number[] = [];
      const gutPos: number[] = [];
      const gutIdx: number[] = [];
      const conduitPos: number[] = [];
      const conduitIdx: number[] = [];

      const ARCH_TOP_SEGS = 14;
      const shellCols = ARCH_TOP_SEGS + 5;
      const lampSpecs: Array<{ x: number; y: number; z: number; heading: number; side: number }> = [];
      const railSpecs: Array<{ x: number; y: number; z: number; heading: number }> = [];
      const ribSpecs: Array<{ x: number; y: number; z: number; heading: number; scaleX: number; scaleY: number }> = [];

      // Step 2a: Push ALL ring vertices (r0..r1) before building triangle indices so row+1 is always populated!
      for (let ri = r0; ri <= r1; ri++) {
        const f = cFrames[ri];
        const vArc = f.staMeters * 0.088;
        const vRoad = (f.staMeters - cFrames[0].staMeters) / 8.5;
        const hw = f.halfW;
        const wallX = hw + 1.02;
        const gutOut = hw + 0.24;
        const curbH = 0.28;
        const springY = 2.45;
        const archR = wallX;
        const crownDrop = Math.max(0.6, f.height - springY);

        roadPos.push(
          f.x - f.rx * hw, f.y + 0.01, f.z - f.rz * hw,
          f.x, f.y + 0.04, f.z,
          f.x + f.rx * hw, f.y + 0.01, f.z + f.rz * hw
        );
        roadUv.push(0, vRoad, 0.5, vRoad, 1, vRoad);

        for (const side of [-1, 1]) {
          const x0 = f.x + f.rx * side * hw;
          const z0 = f.z + f.rz * side * hw;
          const x1 = f.x + f.rx * side * gutOut;
          const z1 = f.z + f.rz * side * gutOut;
          gutPos.push(x0, f.y + 0.005, z0, x1, f.y + 0.005, z1);

          const xo = f.x + f.rx * side * wallX;
          const zo = f.z + f.rz * side * wallX;
          walkPos.push(x1, f.y + 0.005, z1, x1, f.y + curbH, z1, xo, f.y + curbH, zo);
          walkUv.push(0, vArc, 0.25, vArc, 1, vArc);
        }

        if (!isAqueduct) {
          // Extend brick wall skirt down to -0.45m below road level so corners & curb cutouts never leak to void!
          archPos.push(f.x + f.rx * wallX, f.y - 0.45, f.z + f.rz * wallX);
          archUv.push(0.0, vArc);
          archPos.push(f.x + f.rx * wallX, f.y + 1.02, f.z + f.rz * wallX);
          archUv.push(0.24, vArc);
          for (let c = 0; c <= ARCH_TOP_SEGS; c++) {
            const theta = (c / ARCH_TOP_SEGS) * Math.PI;
            const jg = cor.id.includes('SCURVE') ? (fbm2D(ri * 0.35 + c * 0.5, c * 0.7, 2) - 0.5) * 0.32 : 0;
            const lat = Math.cos(theta) * (archR + jg);
            const up = springY + Math.sin(theta) * (crownDrop + jg * 0.28);
            archPos.push(f.x + f.rx * lat, f.y + up, f.z + f.rz * lat);
            archUv.push(0.48 + (c / ARCH_TOP_SEGS) * 2.24, vArc);
          }
          archPos.push(f.x - f.rx * wallX, f.y + 1.02, f.z - f.rz * wallX);
          archUv.push(2.96, vArc);
          archPos.push(f.x - f.rx * wallX, f.y - 0.45, f.z - f.rz * wallX);
          archUv.push(3.20, vArc);
        }

        const keepAwayPortal = (cor.id === 'S1_MAIN' && ri < 6) || (cor.id === 'S4_CANYON_LOOP' && ri > cFrames.length - 7);
        if (!keepAwayPortal && !isAqueduct && ri % 10 === 4) {
          for (const side of [-1, 1]) {
            const lWallX = wallX - 0.38;
            const lx = f.x + f.rx * side * lWallX;
            const ly = f.y + springY + 1.05;
            const lz = f.z + f.rz * side * lWallX;
            if (!isInsideOtherCorridor(lx, ly, lz, cor.id, 1.15, 0.6)) {
              lampSpecs.push({ x: lx, y: ly, z: lz, heading: f.heading, side });
            }
          }
        }

        // Guardrails/parapets ONLY along the open Aqueduct Bridge over the underground river (never inside enclosed brick tunnels!)
        if (!keepAwayPortal && isAqueduct) {
          for (const side of [-1, 1]) {
            const rxP = f.x + f.rx * side * (gutOut + 0.14);
            const ryP = f.y + curbH + 0.44;
            const rzP = f.z + f.rz * side * (gutOut + 0.14);
            if (!isInsideOtherCorridor(rxP, ryP, rzP, cor.id, 0.4)) {
              railSpecs.push({ x: rxP, y: ryP, z: rzP, heading: f.heading });
            }
          }
        }
      }

      // Step 2b: Build triangle indices AFTER all rings in this chunk exist so row+1 vertices are never undefined!
      for (let localRow = 0; localRow < segN - 1; localRow++) {
        for (let rc = 0; rc < 2; rc++) {
          const a = localRow * 3 + rc;
          const b = a + 1;
          const d = (localRow + 1) * 3 + rc;
          const e = d + 1;
          if (!spec.isMainChase) {
            const mxR = (roadPos[a * 3] + roadPos[b * 3] + roadPos[d * 3] + roadPos[e * 3]) * 0.25;
            const myR = (roadPos[a * 3 + 1] + roadPos[b * 3 + 1] + roadPos[d * 3 + 1] + roadPos[e * 3 + 1]) * 0.25;
            const mzR = (roadPos[a * 3 + 2] + roadPos[b * 3 + 2] + roadPos[d * 3 + 2] + roadPos[e * 3 + 2]) * 0.25;
            let rIn = 0;
            for (const vi of [a, b, d, e]) {
              if (isInsideOtherCorridor(roadPos[vi * 3], roadPos[vi * 3 + 1] + 0.25, roadPos[vi * 3 + 2], cor.id, -0.08, 2.2, true)) rIn++;
            }
            if (rIn >= 2 || isInsideOtherCorridor(mxR, myR + 0.25, mzR, cor.id, -0.05, 2.2, true)) continue;
          }
          roadIdx.push(a, b, d, b, e, d);
        }
        for (let gs = 0; gs < 2; gs++) {
          const a = localRow * 4 + gs * 2;
          const b = a + 1;
          const d = (localRow + 1) * 4 + gs * 2;
          const e = d + 1;
          const mxG = (gutPos[a * 3] + gutPos[b * 3] + gutPos[d * 3] + gutPos[e * 3]) * 0.25;
          const myG = (gutPos[a * 3 + 1] + gutPos[d * 3 + 1]) * 0.5;
          const mzG = (gutPos[a * 3 + 2] + gutPos[b * 3 + 2] + gutPos[d * 3 + 2] + gutPos[e * 3 + 2]) * 0.25;
          if (!isInsideOtherCorridor(mxG, myG + 0.35, mzG, cor.id, 0.28, 0.4)) {
            gutIdx.push(a, d, b, b, d, e);
          }
        }
        for (let ws = 0; ws < 2; ws++) {
          const base = localRow * 6 + ws * 3;
          const next = (localRow + 1) * 6 + ws * 3;
          const mx = (walkPos[base * 3] + walkPos[(base + 2) * 3] + walkPos[next * 3] + walkPos[(next + 2) * 3]) * 0.25;
          const my = (walkPos[(base + 1) * 3 + 1] + walkPos[(next + 1) * 3 + 1]) * 0.5;
          const mz = (walkPos[base * 3 + 2] + walkPos[(base + 2) * 3 + 2] + walkPos[next * 3 + 2] + walkPos[(next + 2) * 3 + 2]) * 0.25;
          const inHitA = isInsideOtherCorridor(walkPos[base * 3], my + 0.35, walkPos[base * 3 + 2], cor.id, 0.05, 0.45);
          const inHitB = isInsideOtherCorridor(walkPos[next * 3], my + 0.35, walkPos[next * 3 + 2], cor.id, 0.05, 0.45);
          if (!inHitA && !inHitB && !isInsideOtherCorridor(mx, my + 0.35, mz, cor.id, 0.08, 0.45)) {
            walkIdx.push(base, base + 1, next, base + 1, next + 1, next);
            walkIdx.push(base + 1, base + 2, next + 1, base + 2, next + 2, next + 1);
          }
        }
        if (!isAqueduct) {
          for (let c = 0; c < shellCols - 1; c++) {
            const a = localRow * shellCols + c;
            const b = a + 1;
            const d = (localRow + 1) * shellCols + c;
            const e = d + 1;
            const mx = (archPos[a * 3] + archPos[b * 3] + archPos[d * 3] + archPos[e * 3]) * 0.25;
            const my = (archPos[a * 3 + 1] + archPos[b * 3 + 1] + archPos[d * 3 + 1] + archPos[e * 3 + 1]) * 0.25;
            const mz = (archPos[a * 3 + 2] + archPos[b * 3 + 2] + archPos[d * 3 + 2] + archPos[e * 3 + 2]) * 0.25;
            let vInside = 0;
            let vInHub = 0;
            for (const vi of [a, b, d, e]) {
              const vx = archPos[vi * 3], vy = archPos[vi * 3 + 1], vz = archPos[vi * 3 + 2];
              if (isInsideOtherCorridor(vx, vy, vz, cor.id, 0.28, 0.14)) vInside++;
              if (isInsideHubCut(vx, vy, vz)) vInHub++;
            }
            // Blueprint Aturan Umum: Hentikan barrel vault di garis batas ruang transisi (hub) agar tidak clipping/z-fighting!
            if (vInHub >= 2 || isInsideHubCut(mx, my, mz)) continue;
            // Carve cleanly when >=2 vertices or quad center intrude into crossing road clearance (no low brick fences across lanes!)
            if (vInside >= 2 || isInsideOtherCorridor(mx, my, mz, cor.id, 0.26, 0.12)) continue;
            archIdx.push(a, d, b, b, d, e);
          }
        }
      }

      const mkGeo = (p: number[], u: number[] | null, idx: number[]) => {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
        if (u) g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
        g.setIndex(idx);
        g.computeVertexNormals();
        return g;
      };

      const roadMesh = new T.Mesh(mkGeo(roadPos, roadUv, roadIdx), concreteFloorMat);
      roadMesh.receiveShadow = true;
      roadMesh.userData.isTunnelRoad = true;
      chunkGrp.add(roadMesh);

      const gutMesh = new T.Mesh(mkGeo(gutPos, null, gutIdx), gutterMat);
      chunkGrp.add(gutMesh);

      if (walkIdx.length > 0) {
        const walkMesh = new T.Mesh(mkGeo(walkPos, walkUv, walkIdx), sidewalkMat);
        walkMesh.receiveShadow = true;
        chunkGrp.add(walkMesh);
      }

      if (!isAqueduct && archIdx.length > 0) {
        const archMesh = new T.Mesh(mkGeo(archPos, archUv, archIdx), cor.id.includes('SCURVE') ? mountainCliffMat : archBrickMat);
        archMesh.receiveShadow = true;
        chunkGrp.add(archMesh);
        if (conduitIdx.length > 0) {
          chunkGrp.add(new T.Mesh(mkGeo(conduitPos, null, conduitIdx), ironConduitMat));
        }
      }

      if (ribSpecs.length > 0) {
        const ribIm = new T.InstancedMesh(ribArchGeo, archBrickMat, ribSpecs.length);
        const dummy = new T.Object3D();
        for (let i = 0; i < ribSpecs.length; i++) {
          const rs = ribSpecs[i];
          dummy.position.set(rs.x, rs.y, rs.z);
          dummy.rotation.set(0, rs.heading, 0);
          dummy.scale.set(rs.scaleX, rs.scaleY, 1.0);
          dummy.updateMatrix();
          ribIm.setMatrixAt(i, dummy.matrix);
        }
        ribIm.instanceMatrix.needsUpdate = true;
        ribIm.frustumCulled = false;
        chunkGrp.add(ribIm);
      }

      if (lampSpecs.length > 0) {
        const brIm = new T.InstancedMesh(lampBracketGeo, lampHousingMat, lampSpecs.length);
        const shIm = new T.InstancedMesh(lampShadeGeo, lampHousingMat, lampSpecs.length);
        const blIm = new T.InstancedMesh(lampBulbGeo, isDeadEnd ? redBulbMat : amberBulbMat, lampSpecs.length);
        const dummy = new T.Object3D();
        for (let li = 0; li < lampSpecs.length; li++) {
          const ls = lampSpecs[li];
          const inX = -Math.cos(ls.heading) * ls.side;
          const inZ = Math.sin(ls.heading) * ls.side;
          dummy.position.set(ls.x + inX * 0.14, ls.y + 0.08, ls.z + inZ * 0.14);
          dummy.rotation.set(0, ls.heading, ls.side * -0.25);
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          brIm.setMatrixAt(li, dummy.matrix);

          dummy.position.set(ls.x + inX * 0.34, ls.y, ls.z + inZ * 0.34);
          dummy.rotation.set(0, ls.heading, ls.side * -0.18);
          dummy.updateMatrix();
          shIm.setMatrixAt(li, dummy.matrix);

          dummy.position.set(ls.x + inX * 0.34, ls.y - 0.08, ls.z + inZ * 0.34);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          blIm.setMatrixAt(li, dummy.matrix);
        }
        brIm.instanceMatrix.needsUpdate = true;
        shIm.instanceMatrix.needsUpdate = true;
        blIm.instanceMatrix.needsUpdate = true;
        brIm.frustumCulled = false;
        shIm.frustumCulled = false;
        blIm.frustumCulled = false;
        blIm.userData.keepBright = true;
        chunkGrp.add(brIm, shIm, blIm);
        totalLampInstances += lampSpecs.length;
      }

      if (railSpecs.length > 0) {
        const postIm = new T.InstancedMesh(railPostGeo, sidewalkMat, railSpecs.length);
        const barIm = new T.InstancedMesh(railBarGeo, ironConduitMat, railSpecs.length);
        const dummy = new T.Object3D();
        for (let gi = 0; gi < railSpecs.length; gi++) {
          const rs = railSpecs[gi];
          dummy.position.set(rs.x, rs.y, rs.z);
          dummy.rotation.set(0, rs.heading, 0);
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          postIm.setMatrixAt(gi, dummy.matrix);
          dummy.position.set(rs.x, rs.y + 0.34, rs.z);
          dummy.updateMatrix();
          barIm.setMatrixAt(gi, dummy.matrix);
        }
        postIm.instanceMatrix.needsUpdate = true;
        barIm.instanceMatrix.needsUpdate = true;
        postIm.frustumCulled = false;
        barIm.frustumCulled = false;
        chunkGrp.add(postIm, barIm);
        totalRailInstances += railSpecs.length;
      }

      if (spec.alcoves) {
        for (const alc of spec.alcoves) {
          const af = cFrames[Math.min(cFrames.length - 1, Math.floor(alc.u * (cFrames.length - 1)))];
          if (cFrames.indexOf(af) >= r0 && cFrames.indexOf(af) <= r1) {
            const ax = af.x + af.rx * alc.side * (af.halfW + 4.15);
            const az = af.z + af.rz * alc.side * (af.halfW + 4.15);
            if (!isInsideOtherCorridor(ax, af.y + 1.5, az, cor.id, 3.6, 1.0)) {
              const alcShell = new T.Mesh(new T.BoxGeometry(4.8, 4.2, 10.5), portalTrimMat);
              alcShell.position.set(ax, af.y + 2.0, az);
              alcShell.rotation.y = af.heading;
              chunkGrp.add(alcShell);
              const signTex = makePlaqueTex('KANTONG DARURAT', alc.label || 'AREA SEMBUNYI', '#172554', '#38bdf8', '#7dd3fc', '#e2e8f0');
              const signM = new T.Mesh(new T.BoxGeometry(2.4, 0.72, 0.12), new T.MeshBasicMaterial({ map: signTex }));
              signM.position.set(af.x + af.rx * alc.side * (af.halfW + 0.5), af.y + 3.4, af.z + af.rz * alc.side * (af.halfW + 0.5));
              signM.rotation.y = af.heading + (alc.side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
              chunkGrp.add(signM);
            }
          }
        }
      }

      if (isDeadEnd && r1 === cFrames.length - 1) {
        const df = cFrames[cFrames.length - 1];
        const deadGrp = new T.Group();
        deadGrp.position.set(df.x, df.y, df.z);
        deadGrp.rotation.y = df.heading;
        const bar = new T.Mesh(new T.BoxGeometry(df.halfW * 2.2, 3.6, 1.4), sidewalkMat);
        bar.position.y = 1.8;
        deadGrp.add(bar);
        const stripe = new T.Mesh(new T.BoxGeometry(df.halfW * 2.0, 0.45, 1.48), redBulbMat);
        stripe.position.y = 1.45;
        deadGrp.add(stripe);
        const deadSign = new T.Mesh(
          new T.BoxGeometry(4.2, 1.05, 0.16),
          new T.MeshBasicMaterial({ map: makePlaqueTex('JALUR BUNTU', 'GUDANG AMUNISI KOLONIAL', '#2a0e0e', '#ef4444', '#fca5a5', '#fee2e2') })
        );
        deadSign.position.y = 3.25;
        deadGrp.add(deadSign);
        chunkGrp.add(deadGrp);
      }

      renderChunks.push({ group: chunkGrp, cx, cy, cz, radius: maxR });
    }
  }

  // =========================================================================
  // PORTAL KOLONIAL (ANNO 1938) + TEBING GUNUNG BERSIH (TANPA TONJOLAN KE DALAM!)
  // =========================================================================
  const buildColonialPortalWithMountain = (
    fr: TunnelSegmentFrame,
    title: string,
    sub: string,
    inwardSign: 1 | -1
  ) => {
    const pGrp = new T.Group();
    pGrp.position.set(fr.x, fr.y, fr.z);
    pGrp.rotation.y = fr.heading;

    const hw = fr.halfW + 1.45; // clear outside interior masonry wall (4.25 + 1.02 = 5.27m)!

    for (const side of [-1, 1]) {
      const px = side * hw;
      const plinth = new T.Mesh(new T.BoxGeometry(2.5, 1.1, 3.0), portalTrimMat);
      plinth.position.set(px, 0.45, 0);
      pGrp.add(plinth);

      const pier = new T.Mesh(new T.BoxGeometry(2.15, 6.2, 2.55), portalStoneMat);
      pier.position.set(px, 3.55, 0);
      pGrp.add(pier);

      for (const ribX of [-0.55, 0.55]) {
        const pil = new T.Mesh(new T.BoxGeometry(0.34, 5.2, 0.24), portalTrimMat);
        pil.position.set(px + ribX, 3.5, -inwardSign * 1.32);
        pGrp.add(pil);
      }
      const cap = new T.Mesh(new T.BoxGeometry(2.45, 0.48, 2.85), portalTrimMat);
      cap.position.set(px, 6.65, 0);
      pGrp.add(cap);

      const wing = new T.Mesh(new T.BoxGeometry(6.4, 4.2, 1.6), portalStoneMat);
      wing.position.set(px + side * 4.0, 1.9, -inwardSign * 1.0);
      wing.rotation.y = side * inwardSign * 0.32;
      pGrp.add(wing);
      const wingCap = new T.Mesh(new T.BoxGeometry(6.6, 0.34, 1.8), portalTrimMat);
      wingCap.position.set(px + side * 4.0, 4.1, -inwardSign * 1.0);
      wingCap.rotation.y = side * inwardSign * 0.32;
      pGrp.add(wingCap);
    }

    const archR = hw - 0.65;
    const archRingOuter = new T.Mesh(new T.TorusGeometry(archR, 0.68, 7, 18, Math.PI), portalStoneMat);
    archRingOuter.position.set(0, 2.45, 0);
    pGrp.add(archRingOuter);
    const archRingInner = new T.Mesh(new T.TorusGeometry(archR - 0.46, 0.34, 6, 18, Math.PI), portalTrimMat);
    archRingInner.position.set(0, 2.45, -inwardSign * 0.16);
    pGrp.add(archRingInner);

    const keystone = new T.Mesh(new T.BoxGeometry(1.15, 1.35, 2.8), portalTrimMat);
    keystone.position.set(0, 2.45 + archR + 0.15, 0);
    pGrp.add(keystone);

    const headerW = (hw + 1.1) * 2;
    const frieze = new T.Mesh(new T.BoxGeometry(headerW, 1.75, 2.55), portalStoneMat);
    frieze.position.set(0, 7.65, 0);
    pGrp.add(frieze);
    const cornice = new T.Mesh(new T.BoxGeometry(headerW + 0.7, 0.45, 3.05), portalTrimMat);
    cornice.position.set(0, 8.65, 0);
    pGrp.add(cornice);
    const parapetTop = new T.Mesh(new T.BoxGeometry(headerW * 0.86, 0.72, 1.9), portalStoneMat);
    parapetTop.position.set(0, 9.20, 0);
    pGrp.add(parapetTop);

    const plaqueTex = makeStoneFriezePlaqueTex(title, sub);
    const plaqueMat = new T.MeshLambertMaterial({ map: plaqueTex });
    for (const dir of [-1, 1]) {
      const pq = new T.Mesh(new T.BoxGeometry(6.8, 1.32, 0.16), plaqueMat);
      pq.position.set(0, 7.65, dir * 1.30);
      if (dir < 0) pq.rotation.y = Math.PI;
      pGrp.add(pq);
    }

    // Outer mountain cliff shell STRICTLY OUTSIDE hw + 2.8m horizontally & +8.8m vertically so interior stays 100% clear!
    const rockBackPos: number[] = [];
    const rockBackUv: number[] = [];
    const rockBackIdx: number[] = [];
    const R_SEGS = 12;
    const D_STEPS = 4;
    for (let ds = 0; ds <= D_STEPS; ds++) {
      const zOff = inwardSign * (1.2 + ds * 6.5);
      for (let rs = 0; rs <= R_SEGS; rs++) {
        const ang = (rs / R_SEGS) * Math.PI;
        const jg = (fbm2D(ds * 1.7 + rs * 0.9, rs * 1.3, 2) - 0.5) * 1.8;
        const outerRx = hw + 3.2 + ds * 2.8 + Math.max(0, jg);
        const outerRy = 9.2 + ds * 1.8 + Math.max(0, jg * 0.6);
        rockBackPos.push(Math.cos(ang) * outerRx, Math.sin(ang) * outerRy - 1.5, zOff);
        rockBackUv.push((rs / R_SEGS) * 4, ds * 1.2);
      }
    }
    const cols = R_SEGS + 1;
    for (let ds = 0; ds < D_STEPS; ds++) {
      for (let rs = 0; rs < R_SEGS; rs++) {
        const a = ds * cols + rs;
        const b = a + 1;
        const d = (ds + 1) * cols + rs;
        const e = d + 1;
        rockBackIdx.push(a, d, b, b, d, e);
      }
    }
    const mtnGeo = new T.BufferGeometry();
    mtnGeo.setAttribute('position', new T.Float32BufferAttribute(rockBackPos, 3));
    mtnGeo.setAttribute('uv', new T.Float32BufferAttribute(rockBackUv, 2));
    mtnGeo.setIndex(rockBackIdx);
    mtnGeo.computeVertexNormals();
    pGrp.add(new T.Mesh(mtnGeo, mountainCliffMat));

    labGroup.add(pGrp);
    renderChunks.push({ group: pGrp, cx: fr.x, cy: fr.y + 4, cz: fr.z, radius: 40 });
  };

  const entryFrame = corridors[0].frames[0];
  const exitFrames = corridors[corridors.length - 1].frames;
  const exitFrame = exitFrames[exitFrames.length - 1];
  buildColonialPortalWithMountain(entryFrame, 'ANNO 1938', 'KOMPLEKS TEROWONGAN KOLONIAL • 2.5 KM', -1);
  buildColonialPortalWithMountain(exitFrame, 'ANNO 1938', 'PORTAL KELUAR • GARDU TIMUR (STA 2+500)', 1);

  // Sektor 2 Landmark: Sumur Ventilasi Besar Ø 16m
  const [hubWx, hubWy, hubWz] = localToWorld(0, -20.0, cavernZ);
  const hubGrp = new T.Group();
  hubGrp.position.set(hubWx, hubWy, hubWz);
  const shaftCol = new T.Mesh(new T.CylinderGeometry(8.0, 8.6, 28, 20), portalStoneMat);
  shaftCol.position.y = 11.0;
  hubGrp.add(shaftCol);
  const mistCone = new T.Mesh(new T.CylinderGeometry(7.2, 12.0, 26, 16, 1, true), cyanShaftLightMat);
  mistCone.position.y = 12.0;
  hubGrp.add(mistCone);
  labGroup.add(hubGrp);
  renderChunks.push({ group: hubGrp, cx: hubWx, cy: hubWy + 10, cz: hubWz, radius: 44 });

  // Sektor 3 Landmark: Pilar Batuan Alam Besar safely inside the west S-curve rock island (z=226, half-gap 20m -> r=9.5m)
  const [pilWx, pilWy, pilWz] = localToWorld(-56, -20.0, 226);
  const pillarMesh = new T.Mesh(new T.DodecahedronGeometry(9.5, 1), mountainCliffMat);
  pillarMesh.position.set(pilWx, pilWy + 4.5, pilWz);
  pillarMesh.scale.set(1.1, 1.8, 1.0);
  labGroup.add(pillarMesh);
  renderChunks.push({ group: pillarMesh as any, cx: pilWx, cy: pilWy + 4.5, cz: pilWz, radius: 26 });

  // Sektor 4 Landmark: Subterranean Dark River Plane + Enclosed Rocky Cavern Dome around Aqueduct Bridge (z=306..320)
  const [aqWx, aqWy, aqWz] = localToWorld(0, -26.5, 313);
  const riverMesh = new T.Mesh(new T.PlaneGeometry(90, 52), darkWaterMat);
  riverMesh.rotation.x = -Math.PI / 2;
  riverMesh.rotation.z = Math.atan2(fwdX, fwdZ);
  riverMesh.position.set(aqWx, aqWy, aqWz);
  labGroup.add(riverMesh);
  renderChunks.push({ group: riverMesh as any, cx: aqWx, cy: aqWy, cz: aqWz, radius: 75 });

  const [cavDomeWx, cavDomeWy, cavDomeWz] = localToWorld(0, -6.5, 313);
  const aqCavernMesh = new T.Mesh(
    new T.SphereGeometry(24, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
    mountainCliffMat
  );
  aqCavernMesh.position.set(cavDomeWx, cavDomeWy, cavDomeWz);
  aqCavernMesh.rotation.y = Math.atan2(fwdX, fwdZ);
  aqCavernMesh.scale.set(1.0, 10.0 / 24, 0.75);
  labGroup.add(aqCavernMesh);
  renderChunks.push({ group: aqCavernMesh as any, cx: cavDomeWx, cy: cavDomeWy + 4.0, cz: cavDomeWz, radius: 44 });

  const aqSpec = corridors.find((c) => c.id === 'S4_AQUEDUCT');
  if (aqSpec && aqSpec.frames.length > 4) {
    const pierGrp = new T.Group();
    for (let pi = 2; pi < aqSpec.frames.length - 2; pi += 4) {
      const pf = aqSpec.frames[pi];
      const col = new T.Mesh(new T.BoxGeometry(2.4, 14.0, 1.8), archBrickMat);
      col.position.set(pf.x, pf.y - 9.2, pf.z);
      col.rotation.y = pf.heading;
      pierGrp.add(col);
    }
    labGroup.add(pierGrp);
    renderChunks.push({ group: pierGrp, cx: aqWx, cy: aqWy + 6, cz: aqWz, radius: 85 });
  }

  // =========================================================================
  // HUB PERSIMPANGAN KOLONIAL 1938:
  // Panel 1 (Y-Junction): Kubah Bata Melingkar + Header Arch + Pilar Bifurkasi (+Collider)
  // Panel 2 (T-Junction): Kubah Oktagonal / Pelat Beton (+6.40m) + 4 Rusuk Bata Diagonal + Corner Piers
  // =========================================================================
  const splitterPiers: Array<{ x: number; y: number; z: number; r: number }> = [];

  const buildTJunctionOctagonHub = (hub: HubSpec) => {
    const rotGrp = new T.Group();
    rotGrp.position.set(hub.wx, hub.wy, hub.wz);
    rotGrp.rotation.y = Math.atan2(fwdX, fwdZ);
    rotGrp.updateMatrixWorld(true);
    const rotWorldMat = rotGrp.matrixWorld;
    const tmpW = new T.Vector3();

    // 1. Solid hub asphalt apron just beneath road crown (-0.025m)
    const floorSlab = new T.Mesh(new T.CylinderGeometry(hub.outerR + 0.5, hub.outerR + 0.5, 0.36, 16), concreteFloorMat);
    floorSlab.position.y = -0.205;
    floorSlab.receiveShadow = true;
    floorSlab.userData.isTunnelRoad = true;
    rotGrp.add(floorSlab);

    // 2. Stepped Octagonal Vault (+0.85m higher than entering 5.55m tunnel crowns -> ~6.40m height!)
    const OCT_SEGS = 16;
    const outerR = hub.outerR + 0.45;
    const midR = hub.cutR * 0.85;
    const innerR = hub.cutR * 0.54;
    const domeH = hub.baseH + 0.85; // ~6.40m clearance!
    const octPos: number[] = [];
    const octUv: number[] = [];
    const octIdx: number[] = [];
    const circTiles = 10;
    const octRings = [
      { r: 0.05, y: domeH + 0.16, v: 0.0 },
      { r: innerR, y: domeH, v: 0.25 },
      { r: midR, y: hub.baseH + 0.42, v: 0.55 },
      { r: outerR, y: hub.baseH, v: 0.85 }
    ];
    const cols = OCT_SEGS + 1;
    for (let ri = 0; ri < octRings.length; ri++) {
      const rp = octRings[ri];
      for (let si = 0; si <= OCT_SEGS; si++) {
        const uf = si / OCT_SEGS;
        const th = uf * Math.PI * 2 + Math.PI / 8;
        octPos.push(Math.cos(th) * rp.r, rp.y, Math.sin(th) * rp.r);
        octUv.push(uf * circTiles, rp.v);
      }
    }
    for (let ri = 0; ri < octRings.length - 1; ri++) {
      for (let si = 0; si < OCT_SEGS; si++) {
        const a = ri * cols + si;
        const b = a + 1;
        const d = (ri + 1) * cols + si;
        const e = d + 1;
        octIdx.push(a, d, b, b, d, e);
      }
    }
    const octGeo = new T.BufferGeometry();
    octGeo.setAttribute('position', new T.Float32BufferAttribute(octPos, 3));
    octGeo.setAttribute('uv', new T.Float32BufferAttribute(octUv, 2));
    octGeo.setIndex(octIdx);
    octGeo.computeVertexNormals();
    const octMesh = new T.Mesh(octGeo, archBrickMat);
    octMesh.receiveShadow = true;
    rotGrp.add(octMesh);

    // 3. Central Octagonal Concrete Plate (+6.40m) + 4 Corner Brick Piers + 4 Diagonal Brick Groin Ribs (Rusuk Bata Diagonal)
    const centerCap = new T.Mesh(new T.CylinderGeometry(innerR + 0.35, innerR + 0.35, 0.24, 8), portalTrimMat);
    centerCap.position.y = domeH + 0.08;
    centerCap.rotation.y = Math.PI / 8;
    rotGrp.add(centerCap);

    const pierDistX = 6.05; // outer corner overlap sealing T-junction wall cuts while staying >= 0.90m outside asphalt (4.15m)!
    const pierDistZ = 5.65;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const px = sx * pierDistX;
        const pz = sz * pierDistZ;
        tmpW.set(px, 1.5, pz).applyMatrix4(rotWorldMat);
        if (isInsideOtherCorridor(tmpW.x, tmpW.y, tmpW.z, null, 1.15, 1.0)) continue;

        const pShaft = new T.Mesh(new T.BoxGeometry(1.85, hub.baseH + 0.35, 1.85), archBrickMat);
        pShaft.position.set(px, (hub.baseH + 0.35) * 0.5 - 0.35, pz);
        rotGrp.add(pShaft);
        const pPlinth = new T.Mesh(new T.BoxGeometry(1.95, 0.65, 1.95), portalTrimMat);
        pPlinth.position.set(px, 0.15, pz);
        rotGrp.add(pPlinth);
        const pCap = new T.Mesh(new T.BoxGeometry(1.95, 0.36, 1.95), portalTrimMat);
        pCap.position.set(px, hub.baseH - 0.18, pz);
        rotGrp.add(pCap);

        // Diagonal Groin Rib (Rusuk Bata Diagonal) rising from corner pier (+5.4m) up to Octagonal Vault Rim (+6.4m)
        const angDiag = Math.atan2(pz, px);
        const ribLen = Math.hypot(px, pz) - innerR * 0.85;
        const rib = new T.Mesh(new T.BoxGeometry(ribLen, 0.42, 0.52), archBrickMat);
        const midRibR = innerR * 0.85 + ribLen * 0.5;
        rib.position.set(Math.cos(angDiag) * midRibR, (hub.baseH + domeH) * 0.5, Math.sin(angDiag) * midRibR);
        rib.rotation.y = -angDiag;
        rib.rotation.z = Math.atan2(domeH - hub.baseH, ribLen);
        rotGrp.add(rib);
      }
    }

    labGroup.add(rotGrp);
    renderChunks.push({ group: rotGrp, cx: hub.wx, cy: hub.wy + 3.2, cz: hub.wz, radius: hub.outerR + 8 });
  };

  const buildYJunctionCupolaHub = (hub: HubSpec) => {
    const rotGrp = new T.Group();
    rotGrp.position.set(hub.wx, hub.wy, hub.wz);
    rotGrp.updateMatrixWorld(true);
    const rotWorldMat = rotGrp.matrixWorld;
    const tmpW = new T.Vector3();

    if (hub.addFloorApron) {
      // Strictly within flat hub zone so apron never pokes out of sloped branches or spiral descent
      const apronR = hub.outerR >= 13.5 ? 8.8 : 6.2;
      const floorSlab = new T.Mesh(new T.CylinderGeometry(apronR, apronR, 0.36, 28), concreteFloorMat);
      floorSlab.position.y = -0.20;
      floorSlab.receiveShadow = true;
      floorSlab.userData.isTunnelRoad = true;
      rotGrp.add(floorSlab);
    }

    // 1. Overhead concentric brick dome sealing Y-junction crown seams
    const RINGS = 7;
    const RAD_SEGS = 32;
    const crownH = hub.baseH + 1.32;
    const circTileRepeats = Math.max(8, Math.round((2 * Math.PI * hub.outerR) * 0.145));
    const domePos: number[] = [];
    const domeUv: number[] = [];
    const domeIdx: number[] = [];
    const ringProfile: Array<{ r: number; y: number; v: number }> = [];

    let arcAcc = 0;
    for (let ri = 0; ri <= RINGS; ri++) {
      const t = ri / RINGS;
      const r = ri === 0 ? 0.05 : t * hub.outerR;
      const y = crownH - (crownH - hub.baseH) * (t * t);
      if (ri > 0) {
        const prev = ringProfile[ri - 1];
        arcAcc += Math.hypot(r - prev.r, y - prev.y);
      }
      ringProfile.push({ r, y, v: arcAcc * 0.088 });
    }

    const totalRings = ringProfile.length;
    const cols = RAD_SEGS + 1;
    for (let ri = 0; ri < totalRings; ri++) {
      const rp = ringProfile[ri];
      for (let si = 0; si <= RAD_SEGS; si++) {
        const uFrac = si / RAD_SEGS;
        const theta = uFrac * Math.PI * 2;
        domePos.push(Math.cos(theta) * rp.r, rp.y, Math.sin(theta) * rp.r);
        domeUv.push(uFrac * circTileRepeats, rp.v);
      }
    }

    for (let ri = 0; ri < totalRings - 1; ri++) {
      for (let si = 0; si < RAD_SEGS; si++) {
        const a = ri * cols + si;
        const b = a + 1;
        const d = (ri + 1) * cols + si;
        const e = d + 1;
        domeIdx.push(a, d, b, b, d, e);
      }
    }

    const domeGeo = new T.BufferGeometry();
    domeGeo.setAttribute('position', new T.Float32BufferAttribute(domePos, 3));
    domeGeo.setAttribute('uv', new T.Float32BufferAttribute(domeUv, 2));
    domeGeo.setIndex(domeIdx);
    domeGeo.computeVertexNormals();
    const domeMesh = new T.Mesh(domeGeo, archBrickMat);
    domeMesh.receiveShadow = true;
    rotGrp.add(domeMesh);

    // 2. Fine Y-Junction Spandrel Masonry Infill: seals upper shoulder triangular sky gaps between diverging arches
    // cleanly ABOVE/OUTSIDE all corridor vaults while never intruding inside any driving lane!
    const spPos: number[] = [];
    const spUv: number[] = [];
    const spIdx: number[] = [];
    const SP_R_STEPS = 8;
    const SP_ANG_SEGS = 48;
    const SP_Y_STEPS = 6;
    const rStart = 4.8;
    const rEnd = hub.outerR + 0.4;
    const yBot = 2.05;
    const yTop = hub.baseH + 0.25;
    for (let yi = 0; yi < SP_Y_STEPS; yi++) {
      const y0 = yBot + (yi / SP_Y_STEPS) * (yTop - yBot);
      const y1 = yBot + ((yi + 1) / SP_Y_STEPS) * (yTop - yBot);
      for (let ri = 0; ri < SP_R_STEPS; ri++) {
        const r0 = rStart + (ri / SP_R_STEPS) * (rEnd - rStart);
        const r1 = rStart + ((ri + 1) / SP_R_STEPS) * (rEnd - rStart);
        for (let ai = 0; ai < SP_ANG_SEGS; ai++) {
          const u0 = ai / SP_ANG_SEGS;
          const u1 = (ai + 1) / SP_ANG_SEGS;
          const th0 = u0 * Math.PI * 2;
          const th1 = u1 * Math.PI * 2;
          const rMid = (r0 + r1) * 0.5;
          const thMid = (th0 + th1) * 0.5;
          // Radial cylindrical spandrel shell at (rMid, th0..th1, y0..y1)
          const ptsLoc: Array<[number, number, number]> = [
            [Math.cos(th0) * rMid, y0, Math.sin(th0) * rMid],
            [Math.cos(th1) * rMid, y0, Math.sin(th1) * rMid],
            [Math.cos(th0) * rMid, y1, Math.sin(th0) * rMid],
            [Math.cos(th1) * rMid, y1, Math.sin(th1) * rMid]
          ];
          let blocked = false;
          for (const [lx, ly, lz] of ptsLoc) {
            tmpW.set(lx, ly, lz).applyMatrix4(rotWorldMat);
            if (isInsideOtherCorridor(tmpW.x, tmpW.y, tmpW.z, null, 0.24, 0.04)) {
              blocked = true;
              break;
            }
          }
          if (blocked) continue;
          tmpW.set(Math.cos(thMid) * rMid, (y0 + y1) * 0.5, Math.sin(thMid) * rMid).applyMatrix4(rotWorldMat);
          if (isInsideOtherCorridor(tmpW.x, tmpW.y, tmpW.z, null, 0.26, 0.06)) continue;

          const baseV = spPos.length / 3;
          for (const [lx, ly, lz] of ptsLoc) spPos.push(lx, ly, lz);
          spUv.push(u0 * circTileRepeats, y0 * 0.12, u1 * circTileRepeats, y0 * 0.12, u0 * circTileRepeats, y1 * 0.12, u1 * circTileRepeats, y1 * 0.12);
          spIdx.push(baseV, baseV + 2, baseV + 1, baseV + 1, baseV + 2, baseV + 3);

          // Radial fin bridge from r0 -> r1 at thMid so diagonal sightlines between rings are 100% sealed too!
          const finLoc: Array<[number, number, number]> = [
            [Math.cos(thMid) * r0, y0, Math.sin(thMid) * r0],
            [Math.cos(thMid) * r1, y0, Math.sin(thMid) * r1],
            [Math.cos(thMid) * r0, y1, Math.sin(thMid) * r0],
            [Math.cos(thMid) * r1, y1, Math.sin(thMid) * r1]
          ];
          let finBlocked = false;
          for (const [lx, ly, lz] of finLoc) {
            tmpW.set(lx, ly, lz).applyMatrix4(rotWorldMat);
            if (isInsideOtherCorridor(tmpW.x, tmpW.y, tmpW.z, null, 0.24, 0.04)) {
              finBlocked = true;
              break;
            }
          }
          if (!finBlocked) {
            const fBase = spPos.length / 3;
            for (const [lx, ly, lz] of finLoc) spPos.push(lx, ly, lz);
            spUv.push(r0 * 0.12, y0 * 0.12, r1 * 0.12, y0 * 0.12, r0 * 0.12, y1 * 0.12, r1 * 0.12, y1 * 0.12);
            spIdx.push(fBase, fBase + 2, fBase + 1, fBase + 1, fBase + 2, fBase + 3);
          }
        }
      }
    }
    if (spIdx.length > 0) {
      const spGeo = new T.BufferGeometry();
      spGeo.setAttribute('position', new T.Float32BufferAttribute(spPos, 3));
      spGeo.setAttribute('uv', new T.Float32BufferAttribute(spUv, 2));
      spGeo.setIndex(spIdx);
      spGeo.computeVertexNormals();
      const spMesh = new T.Mesh(spGeo, archBrickMat);
      spMesh.receiveShadow = true;
      rotGrp.add(spMesh);
    }

    labGroup.add(rotGrp);
    renderChunks.push({ group: rotGrp, cx: hub.wx, cy: hub.wy + 3.2, cz: hub.wz, radius: hub.outerR + 8 });
  };

  for (const h of hubSpecs) {
    if (h.kind === 'T') buildTJunctionOctagonHub(h);
    else buildYJunctionCupolaHub(h);
  }

  // Pilar Bifurkasi (Splitter Pier) + Balok Lengkung Pembagi (Header Arch Ribs) pada titik V Y-Junction!
  const addHeaderArchRib = (fr: TunnelSegmentFrame) => {
    const rWall = fr.halfW + 0.90;
    const scaleY = Math.max(0.55, (fr.height - 2.45) / rWall);
    const ribGrp = new T.Group();
    ribGrp.position.set(fr.x, fr.y, fr.z);
    ribGrp.rotation.y = fr.heading;
    const rib = new T.Mesh(new T.TorusGeometry(rWall, 0.22, 5, 18, Math.PI), archBrickMat);
    rib.position.y = 2.45;
    rib.scale.set(1.0, scaleY, 1.15);
    ribGrp.add(rib);
    labGroup.add(ribGrp);
    renderChunks.push({ group: ribGrp, cx: fr.x, cy: fr.y + 3.8, cz: fr.z, radius: rWall + 6 });
  };

  const tryPlaceSplitterPier = (idA: string, idB: string, uA0: number, uA1: number, uB0: number, uB1: number) => {
    const corA = corridors.find((c) => c.id === idA);
    const corB = corridors.find((c) => c.id === idB);
    if (!corA || !corB) return;
    const ai0 = Math.floor(uA0 * (corA.frames.length - 1));
    const ai1 = Math.min(corA.frames.length - 1, Math.ceil(uA1 * (corA.frames.length - 1)));
    const bi0 = Math.floor(uB0 * (corB.frames.length - 1));
    const bi1 = Math.min(corB.frames.length - 1, Math.ceil(uB1 * (corB.frames.length - 1)));

    let bestSpot: { x: number; y: number; z: number; heading: number; fA: TunnelSegmentFrame; fB: TunnelSegmentFrame; clearance: number } | null = null;
    for (let ai = ai0; ai <= ai1; ai++) {
      const fa = corA.frames[ai];
      for (let bi = bi0; bi <= bi1; bi++) {
        const fb = corB.frames[bi];
        if (Math.abs(fa.y - fb.y) > 1.8) continue;
        const dx = fb.x - fa.x, dz = fb.z - fa.z;
        const d = Math.hypot(dx, dz);
        if (d < fa.halfW + fb.halfW + 1.8 || d > fa.halfW + fb.halfW + 4.2) continue;
        // Exact weighted midpoint between the outer asphalt edges of Branch A and Branch B!
        const wT = (fa.halfW + 1.0) / Math.max(0.1, fa.halfW + fb.halfW + 2.0);
        const mx = fa.x + dx * wT;
        const mz = fa.z + dz * wT;
        const my = (fa.y + fb.y) * 0.5;
        // Verify strict clearance against ALL corridors (> halfW + 0.55m outside asphalt!)
        let minClear = Infinity;
        for (const c of corridors) {
          for (let ci = 0; ci < c.frames.length; ci += 2) {
            const cf = c.frames[ci];
            if (Math.abs(cf.y - my) > 3.5) continue;
            const cl = Math.hypot(cf.x - mx, cf.z - mz) - cf.halfW;
            if (cl < minClear) minClear = cl;
          }
        }
        if (minClear >= 1.18 && (!bestSpot || minClear > bestSpot.clearance)) {
          bestSpot = { x: mx, y: my, z: mz, heading: (fa.heading + fb.heading) * 0.5, fA: fa, fB: fb, clearance: minClear };
        }
      }
    }

    if (!bestSpot) return;
    const pierGrp = new T.Group();
    pierGrp.position.set(bestSpot.x, bestSpot.y, bestSpot.z);
    pierGrp.rotation.y = bestSpot.heading;
    const plinth = new T.Mesh(new T.CylinderGeometry(0.92, 1.05, 0.68, 6), portalTrimMat);
    plinth.position.y = 0.25;
    pierGrp.add(plinth);
    const shaft = new T.Mesh(new T.CylinderGeometry(0.76, 0.86, 2.55, 6), archBrickMat);
    shaft.position.y = 1.82;
    pierGrp.add(shaft);
    const cap = new T.Mesh(new T.CylinderGeometry(1.00, 0.80, 0.40, 6), portalTrimMat);
    cap.position.y = 3.22;
    pierGrp.add(cap);
    const spandrel = new T.Mesh(new T.CylinderGeometry(0.70, 0.88, 2.35, 6), archBrickMat);
    spandrel.position.y = 4.50;
    pierGrp.add(spandrel);
    labGroup.add(pierGrp);
    renderChunks.push({ group: pierGrp, cx: bestSpot.x, cy: bestSpot.y + 2.5, cz: bestSpot.z, radius: 16 });
    splitterPiers.push({ x: bestSpot.x, y: bestSpot.y, z: bestSpot.z, r: 1.02 });
    // Place clean straight Header Arch Rib only when branch has cleared the main vault cleanly (> 10.2m sep)
    if (Math.hypot(bestSpot.fA.x - bestSpot.fB.x, bestSpot.fA.z - bestSpot.fB.z) > 10.2) {
      addHeaderArchRib(bestSpot.fB);
    }
  };

  tryPlaceSplitterPier('S1_MAIN', 'S1_BYPASS_N', 0.50, 0.85, 0.02, 0.22);
  tryPlaceSplitterPier('S1_MAIN', 'S1_BYPASS_S', 0.50, 0.85, 0.02, 0.22);
  tryPlaceSplitterPier('S1_MAIN', 'S1_BYPASS_N', 0.75, 0.98, 0.78, 0.98);
  tryPlaceSplitterPier('S1_MAIN', 'S1_BYPASS_S', 0.75, 0.98, 0.78, 0.98);
  tryPlaceSplitterPier('S3_TWIN_WEST', 'S3_TWIN_EAST', 0.02, 0.22, 0.02, 0.22);
  tryPlaceSplitterPier('S3_TWIN_WEST', 'S3_TWIN_EAST', 0.78, 0.98, 0.78, 0.98);
  tryPlaceSplitterPier('S3_SCURVE', 'S3_DEAD_END_1', 0.55, 0.85, 0.05, 0.40);

  // Hanging ceiling fork signs with iron suspension rods (never floating!)
  const addForkSign = (corridorId: string, uFrac: number, title: string, sub: string, border = '#b45309') => {
    const cor = corridors.find((c) => c.id === corridorId);
    if (!cor || cor.frames.length < 2) return;
    const f = cor.frames[Math.min(cor.frames.length - 1, Math.floor(uFrac * (cor.frames.length - 1)))];
    const signGrp = new T.Group();
    signGrp.position.set(f.x, f.y, f.z);
    signGrp.rotation.y = f.heading;
    const board = new T.Mesh(
      new T.BoxGeometry(4.2, 0.96, 0.14),
      new T.MeshBasicMaterial({ map: makePlaqueTex(title, sub, '#11161e', border, '#fde68a', '#cbd5e1') })
    );
    board.position.set(0, 5.15, 0);
    board.userData.keepBright = true;
    board.userData.isCeilingSign = true;
    signGrp.add(board);
    for (const rx of [-1.6, 1.6]) {
      const rod = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.9, 6), ironConduitMat);
      rod.position.set(rx, 5.65, 0);
      signGrp.add(rod);
    }
    labGroup.add(signGrp);
    renderChunks.push({ group: signGrp, cx: f.x, cy: f.y + 4.8, cz: f.z, radius: 22 });
  };
  addForkSign('S1_MAIN', 0.48, '⬅ BYPASS UTARA (-15m) | ➡ SELATAN', 'JALUR UTAMA TERUS KE RAMPA SPIRAL');
  addForkSign('S2_SPIRAL', 0.08, '🌀 RAMPA SPIRAL MULTI-LEVEL', 'TURUN -12m KE -28m (DRIFT!)');
  addForkSign('S3_SCURVE', 0.12, '⚠ S-CURVE PILAR BATU ALAM', 'AWAS TIKUNGAN TAJAM • KEJAR!');
  addForkSign('S3_TWIN_WEST', 0.05, '⇄ TEROWONGAN KEMBAR & CROSSOVER', 'ATAS: BARAT | BAWAH: TIMUR');
  addForkSign('S4_AQUEDUCT', 0.15, '🌉 JEMBATAN AKUADUK BAWAH TANAH', 'MENUJU CANYON LOOP & PORTAL KELUAR');

  // Continuous Line-Segment SDF Evaluator (never creates fake mid-frame longitudinal bumps!)
  const evaluatePoint = (wx: number, wz: number, curY: number, radius = 0.85): TunnelEvalResult | null => {
    const gx = Math.floor(wx / cellSize);
    const gz = Math.floor(wz / cellSize);
    let bestSeg: TunnelSeg | null = null;
    let bestT = 0;
    let bestSigned = Infinity;
    let bestDistSq = Infinity;
    let bestDx = 0;
    let bestDz = 0;
    let bestFloorY = curY;

    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        const list = segGrid.get(`${gx + dx}_${gz + dz}`);
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const seg = list[i];
          const cp = closestPointOnSegXZ(wx, wz, seg.a.x, seg.a.z, seg.b.x, seg.b.z);
          const sy = seg.a.y + (seg.b.y - seg.a.y) * cp.t;
          if (Math.abs(sy - curY) > 4.4) continue;
          const clearRadius = Math.max(1.0, seg.a.halfW - radius);
          const dist = Math.sqrt(cp.distSq);
          const signed = dist - clearRadius;
          if (signed < bestSigned) {
            bestSigned = signed;
            bestSeg = seg;
            bestT = cp.t;
            bestDistSq = cp.distSq;
            bestDx = cp.dx;
            bestDz = cp.dz;
            bestFloorY = sy;
          }
        }
      }
    }

    if (!bestSeg) return null;
    const dist = Math.sqrt(bestDistSq);
    if (dist > bestSeg.a.halfW + 6.5) return null;

    let pushX = 0;
    let pushZ = 0;
    let hitWall = false;
    if (bestSigned > 0 && dist > 0.001) {
      hitWall = true;
      pushX = -(bestDx / dist) * bestSigned;
      pushZ = -(bestDz / dist) * bestSigned;
    }

    const hubDist = Math.hypot(wx - hubWx, wz - hubWz);
    if (Math.abs(curY - (-20.0 + baseY)) < 7.5 && hubDist < 8.6 + radius && hubDist > 0.1) {
      const pPen = 8.6 + radius - hubDist;
      pushX += ((wx - hubWx) / hubDist) * pPen;
      pushZ += ((wz - hubWz) / hubDist) * pPen;
      hitWall = true;
    }

    // Pilar Bifurkasi (Splitter Pier) colliders pada persimpangan Y-Junction
    for (let pi = 0; pi < splitterPiers.length; pi++) {
      const sp = splitterPiers[pi];
      if (Math.abs(curY - sp.y) > 4.0) continue;
      const dPier = Math.hypot(wx - sp.x, wz - sp.z);
      if (dPier < sp.r + radius && dPier > 0.01) {
        const pen = sp.r + radius - dPier;
        pushX += ((wx - sp.x) / dPier) * pen;
        pushZ += ((wz - sp.z) / dPier) * pen;
        hitWall = true;
      }
    }

    const refFrame = bestT < 0.5 ? bestSeg.a : bestSeg.b;
    return {
      inTunnel: true,
      floorY: bestFloorY,
      frame: refFrame,
      distToCenter: dist,
      hitWall,
      pushX,
      pushZ,
      staMeters: bestSeg.a.staMeters + (bestSeg.b.staMeters - bestSeg.a.staMeters) * bestT,
      sectorId: refFrame.sectorId,
      label: refFrame.label
    };
  };

  const sampleSurfaceY = (wx: number, wz: number, curY: number | null): number | null => {
    const refY = curY === null ? baseY - 12 : curY;
    const res = evaluatePoint(wx, wz, refY, 0.4);
    return res ? res.floorY : null;
  };

  const sampleChaseAtProgress = (p01: number): TunnelSegmentFrame => {
    const cl = Math.max(0, Math.min(1, p01));
    const idx = Math.min(mainChaseFrames.length - 1, Math.floor(cl * (mainChaseFrames.length - 1)));
    return mainChaseFrames[idx];
  };

  const findProgressOnChase = (wx: number, wz: number, curY: number): number => {
    let bestI = 0;
    let bestCost = Infinity;
    for (let i = 0; i < mainChaseFrames.length; i++) {
      const f = mainChaseFrames[i];
      const d = (f.x - wx) * (f.x - wx) + (f.z - wz) * (f.z - wz) + Math.pow((f.y - curY) * 2.2, 2);
      if (d < bestCost) { bestCost = d; bestI = i; }
    }
    return bestI / Math.max(1, mainChaseFrames.length - 1);
  };

  const updateCulling = (camX: number, camY: number, camZ: number, isMobile: boolean, qualityMode: string) => {
    const maxDist = isMobile || qualityMode === 'low' ? 115 : (qualityMode === 'medium' ? 155 : 205);
    let visibleChunks = 0;
    for (let i = 0; i < renderChunks.length; i++) {
      const ch = renderChunks[i];
      const d = Math.hypot(ch.cx - camX, ch.cy - camY, ch.cz - camZ) - ch.radius;
      const vis = d <= maxDist;
      ch.group.visible = vis;
      if (vis) visibleChunks++;
    }
    return { visibleChunks, totalChunks: renderChunks.length };
  };

  const [oilWx, oilWy, oilWz] = localToWorld(166, -21.0, 204);

  return {
    group: labGroup,
    totalLengthMeters: cumulativeSta,
    mainPathLengthMeters: mainChaseLen,
    corridors,
    mainChaseFrames,
    deadEndSpots,
    entryPortal: { x: entryFrame.x, y: entryFrame.y, z: entryFrame.z, heading: entryFrame.heading, rx: entryFrame.rx, rz: entryFrame.rz },
    exitPortal: { x: exitFrame.x, y: exitFrame.y, z: exitFrame.z, heading: exitFrame.heading, rx: exitFrame.rx, rz: exitFrame.rz },
    cavernHubCenter: { x: hubWx, y: hubWy, z: hubWz },
    oilSlickSpot: { x: oilWx, y: oilWy, z: oilWz },
    allFrames,
    evaluatePoint,
    sampleSurfaceY,
    sampleChaseAtProgress,
    findProgressOnChase,
    updateCulling,
    getChunkStats: () => ({
      totalChunks: renderChunks.length,
      lampInstances: totalLampInstances,
      railInstances: totalRailInstances
    })
  };
}
