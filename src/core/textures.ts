// @ts-nocheck
import * as THREE from 'three';
import { RT } from './runtime';

export function showFatalError(msg) {
  const box = document.getElementById('webgl-error');
  const txt = document.getElementById('webgl-error-msg');
  if (txt) txt.textContent = msg;
  if (box) box.classList.add('show');
}

if (typeof THREE === 'undefined') {
  showFatalError('Pustaka 3D Three.js gagal dimuat. Pastikan file js/three.min.js tersedia.');
  throw new Error('Three.js tidak ditemukan.');
}

export const isMobileDevice = RT.isMobileDevice;

// =========================================================================
// 1. SMOOTH NOISE & PROCEDURAL PBR TEXTURES
// =========================================================================
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2D(ix, iy) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function smoothNoise2D(x, y, period = 0, periodY = period) {
  let ix = Math.floor(x);
  let iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  let ix1 = ix + 1;
  let iy1 = iy + 1;
  if (period > 0) {
    ix = ((ix % period) + period) % period;
    ix1 = (ix + 1) % period;
  }
  if (periodY > 0) {
    iy = ((iy % periodY) + periodY) % periodY;
    iy1 = (iy + 1) % periodY;
  }

  const a = hash2D(ix, iy);
  const b = hash2D(ix1, iy);
  const c = hash2D(ix, iy1);
  const d = hash2D(ix1, iy1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm2D(x, y, octaves = 4, period = 0, periodY = period) {
  let val = 0, amp = 0.5, freq = 1, norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += amp * smoothNoise2D(
      x * freq,
      y * freq,
      period ? period * freq : 0,
      periodY ? periodY * freq : 0
    );
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return val / norm;
}

export function createNormalFromHeight(heightData, size, strength = 1.6, maxAniso = 8) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const sample = (x, y) => heightData[((y % size) + size) % size * size + ((x % size) + size) % size];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1), t = sample(x, y - 1), tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y), r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1), b = sample(x, y + 1), br = sample(x + 1, y + 1);
      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);
      let nx = -dx * strength, ny = -dy * strength, nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen; ny *= invLen; nz *= invLen;
      const idx = (y * size + x) * 4;
      d[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createTextureFromArray(rgbaData, size, srgb = true, maxAniso = 4) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  img.data.set(rgbaData);
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = maxAniso;
  if (srgb) tex.encoding = THREE.sRGBEncoding;
  return tex;
}

export function generateSmoothAsphaltTextures(size = 512, maxAniso = 4) {
  const albedo = new Uint8ClampedArray(size * size * 4);
  const rough = new Uint8ClampedArray(size * size * 4);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = fbm2D(u * 8, v * 8, 4, 8);
      const fine = fbm2D(u * 56, v * 56, 3, 56);
      const track = Math.exp(-Math.pow((u - 0.28) / 0.08, 2)) + Math.exp(-Math.pow((u - 0.72) / 0.08, 2));
      const wear = Math.min(1, track * 0.85);

      let base = 40 + fine * 14 + (macro - 0.5) * 11 - wear * 8;
      const crackNoise = Math.abs(fbm2D(u * 14 + 2.7, v * 14 + 5.1, 3, 14) - 0.5);
      const crack = crackNoise < 0.024 ? (1 - crackNoise / 0.024) * 0.55 : 0;
      const grit = (((Math.sin(x * 127.1 + y * 311.7) * 43758.5453) % 1) + 1) % 1;
      base = base * (1 - crack * 0.48) + (grit - 0.5) * 5;
      let r = base, g = base + 2, b = base + 5;
      let roughVal = 204 - wear * 18 + (macro - 0.5) * 20 + crack * 34;

      const edgeDist = Math.min(u, 1 - u);
      const edgeSoil = Math.max(0, Math.min(1, (0.048 - edgeDist) / 0.036));
      if (edgeSoil > 0) {
        r = r * (1 - edgeSoil) + 56 * edgeSoil;
        g = g * (1 - edgeSoil) + 64 * edgeSoil;
        b = b * (1 - edgeSoil) + 40 * edgeSoil;
        roughVal = roughVal * (1 - edgeSoil) + 230 * edgeSoil;
      }

      const whiteMask = Math.max(Math.exp(-Math.pow((u - 0.072) / 0.006, 2)), Math.exp(-Math.pow((u - 0.928) / 0.006, 2)));
      if (whiteMask > 0.22) {
        const m = Math.min(1, (whiteMask - 0.22) * 1.4) * (0.85 + 0.15 * fine);
        r = r * (1 - m) + 228 * m; g = g * (1 - m) + 230 * m; b = b * (1 - m) + 228 * m;
        roughVal = roughVal * (1 - m) + 125 * m;
      }

      const centerLine = Math.exp(-Math.pow((u - 0.5) / 0.0048, 2));
      const dashMask = v > 0.12 && v < 0.56 ? Math.min(1, Math.min((v - 0.12) * 25, (0.56 - v) * 25)) : 0;
      if (centerLine > 0.25 && dashMask > 0) {
        const m = Math.min(1, (centerLine - 0.25) * 1.4) * dashMask * 0.88;
        r = r * (1 - m) + 225 * m; g = g * (1 - m) + 216 * m; b = b * (1 - m) + 178 * m;
      }

      const idx = (y * size + x) * 4;
      albedo[idx] = r; albedo[idx + 1] = g; albedo[idx + 2] = b; albedo[idx + 3] = 255;
      const rv = Math.max(165, Math.min(248, roughVal));
      rough[idx] = rough[idx + 1] = rough[idx + 2] = rv; rough[idx + 3] = 255;
      height[y * size + x] = Math.max(0, fine * 0.72 + grit * 0.20 + macro * 0.08 - crack * 0.25);
    }
  }
  return {
    map: createTextureFromArray(albedo, size, true, maxAniso),
    roughnessMap: createTextureFromArray(rough, size, false, maxAniso),
    normalMap: createNormalFromHeight(height, size, 0.82, maxAniso)
  };
}

export function createGroundNoiseTexture(size = 256, maxAniso = 4) {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;
  const imgData = ctx.createImageData(size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  const bData = bCtx.createImageData(size, size);

  const rand = mulberry32(9412);
  const clumpPeriod = Math.max(16, Math.floor(size / 3));
  const hData = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const cy = Math.floor(y / 3) % clumpPeriod;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const cx = Math.floor(x / 3) % clumpPeriod;
      const i = (y * size + x) * 4;

      // 3 seamless layers: organic soil/moss patches, medium grass clump blocks (3x3), & fine micro grit
      const n1 = fbm2D(u * 12 + 2.7, v * 12 + 5.1, 3, 12);
      const n2 = hash2D(cx, cy);
      const n3 = rand();

      const mix = n1 * 0.44 + n2 * 0.34 + n3 * 0.22;

      // Dark moss green (#252f1b) blended into damp forest earth brown (#362b1f)
      const r = Math.floor(34 + mix * 24 + (n3 - 0.5) * 14);
      const g = Math.floor(42 + (1 - n1) * 18 + mix * 14 + (n3 - 0.5) * 14);
      const b = Math.floor(24 + mix * 10 + (n3 - 0.5) * 10);

      imgData.data[i] = Math.max(0, Math.min(255, r));
      imgData.data[i + 1] = Math.max(0, Math.min(255, g));
      imgData.data[i + 2] = Math.max(0, Math.min(255, b));
      imgData.data[i + 3] = 255;

      const bumpByte = Math.floor(mix * 255);
      bData.data[i] = bumpByte;
      bData.data[i + 1] = bumpByte;
      bData.data[i + 2] = bumpByte;
      bData.data[i + 3] = 255;
      hData[y * size + x] = mix;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  bCtx.putImageData(bData, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  [map, bumpMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = maxAniso;
  });
  map.encoding = THREE.sRGBEncoding;

  return {
    map,
    bumpMap,
    normalMap: createNormalFromHeight(hData, size, 1.0, maxAniso)
  };
}

export function generateSmoothMeadowTextures(_size = 512, maxAniso = 4) {
  return createGroundNoiseTexture(256, maxAniso);
}

export function generateSmoothBarkTextures(
  size = 256,
  isPineOrKind: boolean | 'oak' | 'pine' | 'tropical' | 'driftwood' = false,
  maxAniso = 4
) {
  const kind = isPineOrKind === true ? 'pine' : (isPineOrKind === false ? 'oak' : isPineOrKind);
  const albedo = new Uint8ClampedArray(size * size * 4);
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Independent X/Y tile periods ensure 100% seamless wrapping vertically & horizontally (zero horizontal cuts!)
      const warp = (fbm2D(u * 6, v * 3, 3, 6, 3) - 0.5) * 0.65;
      const ridge = kind === 'tropical'
        ? fbm2D(u * 18 + warp * 1.6, v * 4, 4, 18, 4)
        : kind === 'pine'
          ? fbm2D(u * 16 + warp * 1.2, v * 5, 4, 16, 5)
          : fbm2D(u * 22 + warp * 2.0, v * 4, 4, 22, 4);
      const fiber = fbm2D(u * 40 + warp * 1.4, v * 6, 2, 40, 6);
      const plate = kind === 'pine' ? fbm2D(u * 8, v * 12, 3, 8, 12) : 0.5;
      const furrowWave = Math.pow(Math.max(0, 1 - Math.abs(ridge - 0.5) * 2.2), 1.4);
      const fissure = Math.max(0, (kind === 'tropical' ? 0.44 : 0.48) - ridge) * (kind === 'tropical' ? 1.45 : 1.95);
      const microCrev = Math.max(0, 0.36 - fiber) * 0.9;
      const lichen = Math.max(0, fbm2D(u * 8 + 7.1, v * 8 + 2.7, 3, 8, 8) - 0.64) * 1.55;
      const moss = Math.max(0, fbm2D(u * 5 + 1.9, v * 5 + 4.3, 3, 5, 5) - 0.55) * (kind === 'pine' ? 0.95 : 1.65);
      const h = Math.max(0, Math.min(1, ridge * 0.55 + fiber * 0.27 + plate * 0.18 - fissure * 0.28 + furrowWave * 0.08));
      const ao = Math.max(0.36, 1 - fissure * 0.62 - microCrev * 0.30);

      let r = 0, g = 0, b = 0;
      if (kind === 'pine') {
        // Muted matte dusty chestnut-umber pine bark (no harsh neon orange under headlights!)
        r = (62 + h * 44) * ao;
        g = (50 + h * 36) * ao;
        b = (42 + h * 30) * ao;
      } else if (kind === 'tropical') {
        // Doff weathered grey-olive-taupe tropical hardwood bark
        r = (60 + h * 42) * ao;
        g = (58 + h * 40) * ao;
        b = (49 + h * 34) * ao;
      } else if (kind === 'driftwood') {
        // Weathered cool slate-taupe gnarled bark for misty night forest
        r = (64 + h * 40) * ao;
        g = (62 + h * 39) * ao;
        b = (57 + h * 36) * ao;
      } else {
        // Deep matte weathered ash-brown oak bark
        r = (58 + h * 42) * ao;
        g = (52 + h * 38) * ao;
        b = (45 + h * 32) * ao;
      }

      if (moss > 0) {
        const m = Math.min(0.58, moss);
        r = r * (1 - m) + 40 * m;
        g = g * (1 - m) + 52 * m;
        b = b * (1 - m) + 34 * m;
      }
      if (lichen > 0) {
        const lc = Math.min(0.32, lichen);
        r = r * (1 - lc) + 92 * lc;
        g = g * (1 - lc) + 96 * lc;
        b = b * (1 - lc) + 86 * lc;
      }

      const idx = (y * size + x) * 4;
      albedo[idx] = Math.min(255, r);
      albedo[idx + 1] = Math.min(255, g);
      albedo[idx + 2] = Math.min(255, b);
      albedo[idx + 3] = 255;
      height[y * size + x] = h;
    }
  }
  const map = createTextureFromArray(albedo, size, true, maxAniso);
  const normalMap = createNormalFromHeight(height, size, 2.85, maxAniso);
  map.repeat.set(2, 3);
  normalMap.repeat.set(2, 3);
  return { map, normalMap };
}

export function generateBirchBarkTextures(size = 256, maxAniso = 4) {
  const albedo = new Uint8ClampedArray(size * size * 4);
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Birch has chalky silver-cream bark crossed by horizontal dark lenticel bands & flaky knots (seamlessly tiled X/Y!)
      const paperGrain = fbm2D(u * 8, v * 20, 3, 8, 20);
      const lenticel = Math.max(0, fbm2D(u * 4 + 3.7, v * 28 + 1.4, 3, 4, 28) - 0.56) * 2.3;
      const mottling = fbm2D(u * 6 + 2.3, v * 8 + 1.1, 3, 6, 8);
      const knot = Math.max(0, fbm2D(u * 6 + 5.7, v * 10 + 4.2, 3, 6, 10) - 0.64) * 2.7;
      const mossTint = Math.max(0, mottling - 0.57) * 1.35;
      const h = Math.max(0, Math.min(1, paperGrain * 0.56 + mottling * 0.30 - lenticel * 0.35 - knot * 0.4));
      const baseTone = 78 + h * 36 - lenticel * 48 - knot * 52;
      const idx = (y * size + x) * 4;
      albedo[idx] = Math.max(26, Math.min(126, baseTone + 3 - mossTint * 16));
      albedo[idx + 1] = Math.max(28, Math.min(124, baseTone + 3 + mossTint * 8));
      albedo[idx + 2] = Math.max(24, Math.min(116, baseTone - 3 - mossTint * 16));
      albedo[idx + 3] = 255;
      height[y * size + x] = h;
    }
  }
  const map = createTextureFromArray(albedo, size, true, maxAniso);
  const normalMap = createNormalFromHeight(height, size, 2.5, maxAniso);
  map.repeat.set(2, 4);
  normalMap.repeat.set(2, 4);
  return { map, normalMap };
}

export function generateRockTextures(size = 256, maxAniso = 4) {
  const albedo = new Uint8ClampedArray(size * size * 4);
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = fbm2D(u * 5, v * 5, 4, 5);
      const strata = Math.sin((v * 14 + macro * 2.8) * Math.PI) * 0.5 + 0.5;
      const cracksRaw = Math.abs(fbm2D(u * 13 + 3.1, v * 13 + 1.7, 3, 13) - 0.5) * 2.0;
      const sharpCrack = cracksRaw < 0.14 ? (1 - cracksRaw / 0.14) : 0;
      const grit = fbm2D(u * 36, v * 36, 2, 36);
      const h = Math.max(0, Math.min(1, macro * 0.40 + strata * 0.16 + cracksRaw * 0.24 + grit * 0.20 - sharpCrack * 0.36));
      const moss = Math.max(0, macro - 0.56) * 1.65;
      const ao = Math.max(0.42, 1 - sharpCrack * 0.62);
      const base = (54 + h * 72) * ao;
      const idx = (y * size + x) * 4;
      albedo[idx] = Math.min(200, base * (1 - moss * 0.30) + 4);
      albedo[idx + 1] = Math.min(200, base + moss * 32 + 3);
      albedo[idx + 2] = Math.min(200, base * (1 - moss * 0.26) - 2);
      albedo[idx + 3] = 255;
      height[y * size + x] = h;
    }
  }
  const map = createTextureFromArray(albedo, size, true, maxAniso);
  const normalMap = createNormalFromHeight(height, size, 3.0, maxAniso);
  map.repeat.set(2, 2);
  normalMap.repeat.set(2, 2);
  return { map, normalMap };
}

// Weathered mossy ancient stone-brick texture for temple checkpoint gapura
export function generateMossyBrickTextures(size = 256, maxAniso = 4) {
  const albedo = new Uint8ClampedArray(size * size * 4);
  const height = new Float32Array(size * size);
  const rows = 8;
  const cols = 4;
  for (let y = 0; y < size; y++) {
    const v = y / size;
    const rowF = v * rows;
    const rowIdx = Math.floor(rowF);
    const rowFrac = rowF - rowIdx;
    const stagger = (rowIdx % 2) * 0.5;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const colF = u * cols + stagger;
      const colIdx = Math.floor(colF);
      const colFrac = colF - colIdx;

      // Recessed weathered mortar joints with slight irregular crumble
      const jointNoise = (fbm2D(u * 14, v * 14, 2, 14) - 0.5) * 0.05;
      const dV = Math.min(rowFrac, 1 - rowFrac) + jointNoise;
      const dH = Math.min(colFrac, 1 - colFrac) * 1.45 + jointNoise;
      const dEdge = Math.min(dV, dH);
      const mortarMask = dEdge < 0.09 ? Math.max(0, 1 - dEdge / 0.09) : 0;

      // Per-stone tonal variation + chisel/pitted relief + moss colonization
      const brickHash = (((rowIdx * 73 + colIdx * 139) & 31) / 31) * 0.28 - 0.14;
      const stoneGrain = fbm2D(u * 18 + brickHash * 4, v * 18 - brickHash * 3, 4, 18);
      const pores = fbm2D(u * 36, v * 36, 2, 36);
      const bevel = Math.min(1, Math.max(0, (dEdge - 0.05) / 0.12));

      // Moss concentrates in damp mortar joints and organic damp stone patches
      const mossMacro = fbm2D(u * 5 + 1.9, v * 5 + 4.3, 4, 5);
      const mossPatch = Math.max(0, mossMacro - 0.44) * 1.85;
      const moss = Math.min(0.92, mossPatch * 0.85 + mortarMask * 0.65);

      // Dark ancient stone palette so headlights illuminate relief cleanly without blowing out white
      const lum = (62 + brickHash * 48 + stoneGrain * 34 + pores * 12) * (1 - mortarMask * 0.52);
      const idx = (y * size + x) * 4;
      albedo[idx] = Math.max(18, Math.min(148, lum * (1 - moss * 0.58) + moss * 34));
      albedo[idx + 1] = Math.max(22, Math.min(156, lum * (1 - moss * 0.16) + moss * 64));
      albedo[idx + 2] = Math.max(16, Math.min(138, lum * (1 - moss * 0.64) + moss * 22));
      albedo[idx + 3] = 255;

      const h = bevel * (0.48 + stoneGrain * 0.36 + pores * 0.16) * (1 - mortarMask * 0.72) + moss * 0.08;
      height[y * size + x] = Math.max(0, Math.min(1, h));
    }
  }
  const map = createTextureFromArray(albedo, size, true, maxAniso);
  const normalMap = createNormalFromHeight(height, size, 2.8);
  return { map, normalMap };
}

// Dirty, creased, earth-stained linen texture for tattered pocong shroud (kain kafan lusuh)
export function generateShroudTextures(size = 256, maxAniso = 4) {
  const albedo = new Uint8ClampedArray(size * size * 4);
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const stain = fbm2D(u * 5 + 2.3, v * 6 + 1.1, 4, 6);
      const grime = fbm2D(u * 12 + 4.7, v * 14, 3, 14);
      const weave = (Math.sin(u * Math.PI * 96) * 0.5 + 0.5) * 0.14 + (Math.sin(v * Math.PI * 96) * 0.5 + 0.5) * 0.14;
      const fold = Math.sin(u * Math.PI * 12 + stain * 4.5 + v * 5.0) * 0.5 + 0.5;
      const pinch = Math.sin(v * Math.PI * 18 + grime * 3.0) * 0.5 + 0.5;
      const crease = fold * 0.62 + pinch * 0.38;

      // Mud/soil stains heaviest near hem/bottom and scattered grime blotches
      const mudBottom = Math.max(0, 1 - v * 3.2) * (0.55 + stain * 0.65);
      const dampPatch = Math.max(0, stain - 0.45) * 1.35 + Math.max(0, grime - 0.58) * 0.8;
      const dirt = Math.min(0.88, mudBottom * 0.78 + dampPatch * 0.48);

      // Aged off-white / yellowish-gray worn shroud darkened by dirt & cloth fold shadows
      const foldShade = 0.72 + crease * 0.28;
      const idx = (y * size + x) * 4;
      albedo[idx] = Math.max(26, Math.min(182, (168 * foldShade) * (1 - dirt * 0.56) + dirt * 46));
      albedo[idx + 1] = Math.max(24, Math.min(176, (162 * foldShade) * (1 - dirt * 0.60) + dirt * 40));
      albedo[idx + 2] = Math.max(18, Math.min(162, (144 * foldShade) * (1 - dirt * 0.68) + dirt * 28));
      albedo[idx + 3] = 255;

      height[y * size + x] = Math.max(0, Math.min(1, crease * 0.68 + weave + grime * 0.16));
    }
  }
  const map = createTextureFromArray(albedo, size, true, maxAniso);
  const normalMap = createNormalFromHeight(height, size, 2.5);
  return { map, normalMap };
}

// Realistic muddy forest earth, pebbles, wheel ruts & dried leaves for village ground
export function generateDirtGroundTextures(size = 256, maxAniso = 4) {
  const albedo = new Uint8ClampedArray(size * size * 4);
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = fbm2D(u * 5 + 1.2, v * 5 + 3.4, 4, 5);
      const grit = fbm2D(u * 28, v * 28, 3, 28);
      const pebble = fbm2D(u * 52 + 4.1, v * 52 + 2.7, 2, 52);
      const damp = Math.max(0, macro - 0.54) * 1.4;
      const mossPatch = Math.max(0, fbm2D(u * 7 + 8.1, v * 7 + 5.2, 3, 7) - 0.60) * 1.7;
      const h = Math.max(0, Math.min(1, macro * 0.45 + grit * 0.35 + pebble * 0.20));
      const tone = (46 + h * 46) * (1 - damp * 0.35);
      const idx = (y * size + x) * 4;
      albedo[idx] = Math.max(18, Math.min(132, tone * (1 - mossPatch * 0.45) + 12));
      albedo[idx + 1] = Math.max(20, Math.min(126, tone * 0.84 + mossPatch * 32));
      albedo[idx + 2] = Math.max(12, Math.min(96, tone * 0.60 - mossPatch * 6));
      albedo[idx + 3] = 255;
      height[y * size + x] = h;
    }
  }
  const map = createTextureFromArray(albedo, size, true, maxAniso);
  const normalMap = createNormalFromHeight(height, size, 2.2);
  return { map, normalMap };
}

// Soft organic alpha mask so dirt courtyards & paths blend seamlessly into grass terrain
export function generateFeatheredAlphaTex(size = 128) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    const dy = (y / size) * 2 - 1;
    for (let x = 0; x < size; x++) {
      const dx = (x / size) * 2 - 1;
      const r = Math.hypot(dx, dy);
      const edgeNoise = (fbm2D(dx * 2.4 + 4.1, dy * 2.4 + 7.3, 3) - 0.5) * 0.36;
      const t = Math.max(0, Math.min(1, (0.94 - (r + edgeNoise)) / 0.72));
      const smoothAlpha = t * t * (3 - 2 * t) * 0.78;
      const byteVal = Math.round(smoothAlpha * 255);
      const idx = (y * size + x) * 4;
      // Write feather mask to RGB AND Alpha so Three.js alphaMap (.g) blends smoothly with zero hard circles!
      img.data[idx] = byteVal;
      img.data[idx + 1] = byteVal;
      img.data[idx + 2] = byteVal;
      img.data[idx + 3] = byteVal;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

// Woven bamboo wall texture (bilik/gedek bambu) with grime & mold near lower edge
export function generateBambooWeaveTextures(size = 256, maxAniso = 4) {
  const albedo = new Uint8ClampedArray(size * size * 4);
  const height = new Float32Array(size * size);
  const strips = 12;
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const cx = Math.floor(u * strips), cy = Math.floor(v * strips);
      const fx = (u * strips) - cx, fy = (v * strips) - cy;
      const overH = ((cx + cy) % 2) === 0;
      const arch = overH ? Math.sin(fx * Math.PI) : Math.sin(fy * Math.PI);
      const fiber = fbm2D(u * (overH ? 8 : 42), v * (overH ? 42 : 8), 3);
      const grime = fbm2D(u * 6 + 3.1, v * 6 + 1.9, 3, 6);
      const dampBottom = Math.max(0, 1 - v * 2.6) * 0.58;
      const mold = Math.min(0.8, dampBottom + Math.max(0, grime - 0.56) * 1.1);
      const h = Math.max(0, Math.min(1, 0.22 + arch * 0.58 + fiber * 0.20));
      const edgeShadow = 0.68 + 0.32 * Math.sin((overH ? fy : fx) * Math.PI);
      const lum = (54 + h * 68) * edgeShadow * (1 - mold * 0.48);
      const idx = (y * size + x) * 4;
      albedo[idx] = Math.max(18, Math.min(165, lum * 1.05));
      albedo[idx + 1] = Math.max(18, Math.min(155, lum * 0.92 + mold * 12));
      albedo[idx + 2] = Math.max(12, Math.min(120, lum * 0.65));
      albedo[idx + 3] = 255;
      height[y * size + x] = h;
    }
  }
  const map = createTextureFromArray(albedo, size, true, maxAniso);
  const normalMap = createNormalFromHeight(height, size, 2.8, maxAniso);
  return { map, normalMap };
}

// Weathered wooden planks texture (papan kayu lapuk) with seams & grain
export function generateWoodPlankTextures(size = 256, maxAniso = 4) {
  const albedo = new Uint8ClampedArray(size * size * 4);
  const height = new Float32Array(size * size);
  const planks = 6;
  for (let y = 0; y < size; y++) {
    const v = y / size;
    const pF = v * planks;
    const pIdx = Math.floor(pF);
    const pFrac = pF - pIdx;
    const seam = Math.min(pFrac, 1 - pFrac) < 0.055 ? 0 : 1;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const pOff = ((pIdx * 37) % 11) * 0.23;
      const grain = fbm2D(u * 6 + pOff, v * 36, 4);
      const rot = fbm2D(u * 5 + 2.1, v * 5 + 4.7, 3, 5);
      const bevel = Math.min(1, Math.min(pFrac, 1 - pFrac) / 0.14);
      const knotD = Math.hypot((u * 3.0 + pIdx * 1.3) % 1 - 0.5, (pFrac - 0.5) * 1.8);
      const knot = knotD < 0.12 ? (1 - knotD / 0.12) * 0.45 : 0;
      const h = seam * Math.max(0.08, Math.min(1, (0.28 + grain * 0.58 + (pIdx % 3) * 0.04) * (0.72 + 0.28 * bevel) - knot * 0.35));
      const lum = (28 + h * 46) * (0.62 + (1 - rot) * 0.38) * (seam ? (0.76 + 0.24 * bevel) : 0.22) * (1 - knot * 0.5);
      const idx = (y * size + x) * 4;
      // Soft muted aged driftwood / dark weathered teak tone (reacts subtly to flashlight & headlights)
      albedo[idx] = Math.max(10, Math.min(108, lum * 1.02));
      albedo[idx + 1] = Math.max(9, Math.min(94, lum * 0.86));
      albedo[idx + 2] = Math.max(8, Math.min(78, lum * 0.72));
      albedo[idx + 3] = 255;
      height[y * size + x] = h;
    }
  }
  const map = createTextureFromArray(albedo, size, true, maxAniso);
  const normalMap = createNormalFromHeight(height, size, 2.7, maxAniso);
  return { map, normalMap };
}

// Stained, dusty, aged upholstery & mattress linen texture (for worn sofas, chairs & beds)
export function generateWeatheredFabricTextures(size = 256, maxAniso = 4, isLightSheet = false) {
  const albedo = new Uint8ClampedArray(size * size * 4);
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const weaveX = Math.sin(u * size * 1.4) * 0.5 + 0.5;
      const weaveY = Math.sin(v * size * 1.4) * 0.5 + 0.5;
      const weave = (weaveX * 0.5 + weaveY * 0.5) * 0.25;
      const grime = fbm2D(u * 6.5 + 3.1, v * 6.5 + 7.4, 4);
      const stain = Math.max(0, fbm2D(u * 3.8 + 11.2, v * 3.8 + 2.7, 3) - 0.54) * 2.1;
      const crease = Math.abs(Math.sin(u * 14 + grime * 2.4)) < 0.08 ? 0.80 : 1.0;
      const h = Math.max(0, Math.min(1, 0.35 + weave + grime * 0.32 - stain * 0.25));
      const baseLum = isLightSheet ? 112 : 66;
      const lum = (baseLum * (0.64 + grime * 0.42) * crease) * (1 - Math.min(0.62, stain * 0.72));
      const idx = (y * size + x) * 4;
      if (isLightSheet) {
        albedo[idx] = Math.max(24, Math.min(126, lum * 1.00));
        albedo[idx + 1] = Math.max(22, Math.min(118, lum * 0.94));
        albedo[idx + 2] = Math.max(18, Math.min(100, lum * 0.80));
      } else {
        albedo[idx] = Math.max(16, Math.min(82, lum * 1.02));
        albedo[idx + 1] = Math.max(14, Math.min(72, lum * 0.88));
        albedo[idx + 2] = Math.max(12, Math.min(60, lum * 0.74));
      }
      albedo[idx + 3] = 255;
      height[y * size + x] = h;
    }
  }
  const map = createTextureFromArray(albedo, size, true, maxAniso);
  const normalMap = createNormalFromHeight(height, size, 1.8, maxAniso);
  return { map, normalMap };
}

// Old clay roof tile texture (genteng tanah liat berlumut)
export function generateRoofTileTextures(size = 256, maxAniso = 4) {
  const albedo = new Uint8ClampedArray(size * size * 4);
  const height = new Float32Array(size * size);
  const rows = 8, cols = 6;
  for (let y = 0; y < size; y++) {
    const v = y / size;
    const rf = v * rows, rIdx = Math.floor(rf), rFrac = rf - rIdx;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const cf = u * cols + (rIdx % 2) * 0.5, cFrac = cf - Math.floor(cf);
      const ridge = Math.sin(cFrac * Math.PI);
      const overlap = rFrac;
      const moss = Math.max(0, fbm2D(u * 8 + 1.5, v * 8 + 3.2, 3, 8) - 0.52) * 1.65;
      const h = Math.max(0, Math.min(1, 0.18 + ridge * 0.46 + overlap * 0.36));
      const lipAO = rFrac > 0.86 ? 0.58 + (1 - rFrac) * 2.8 : 1.0;
      const lum = (40 + h * 62) * lipAO * (0.88 + ((rIdx * 7 + Math.floor(cf) * 13) % 5) * 0.045);
      const idx = (y * size + x) * 4;
      albedo[idx] = Math.max(16, Math.min(140, lum * 1.15 * (1 - moss * 0.55) + moss * 28));
      albedo[idx + 1] = Math.max(16, Math.min(125, lum * 0.68 * (1 - moss * 0.2) + moss * 52));
      albedo[idx + 2] = Math.max(12, Math.min(95, lum * 0.50 * (1 - moss * 0.5) + moss * 18));
      albedo[idx + 3] = 255;
      height[y * size + x] = h;
    }
  }
  const map = createTextureFromArray(albedo, size, true, maxAniso);
  const normalMap = createNormalFromHeight(height, size, 3.0, maxAniso);
  return { map, normalMap };
}

// Intricate procedural PBR textures for Mushola (whitewashed wall + emerald tile dado, carved lattice glass, shingle roof, patterned floor, prayer carpet)
export function generateMusholaTextureSet(size = 256, maxAniso = 4) {
  // 1. Stucco + Emerald Ceramic Wainscoting Wall
  const wallAlbedo = new Uint8ClampedArray(size * size * 4);
  const wallH = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    const isTrim = v > 0.59 && v < 0.635;
    const isDado = v >= 0.635;
    const tv = ((v - 0.635) / 0.365) * 3;
    const tvFrac = tv - Math.floor(tv);
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const tu = u * 6;
      const tuFrac = tu - Math.floor(tu);
      const idx = (y * size + x) * 4;
      const n = fbm2D(u * 12 + 3.1, v * 12 + 7.4, 3);
      if (isTrim) {
        const h = 0.88 - Math.abs(v - 0.612) * 8;
        wallAlbedo[idx] = 178; wallAlbedo[idx + 1] = 148; wallAlbedo[idx + 2] = 68; wallAlbedo[idx + 3] = 255;
        wallH[y * size + x] = h;
      } else if (isDado) {
        const grout = Math.min(tuFrac, 1 - tuFrac) < 0.055 || Math.min(tvFrac, 1 - tvFrac) < 0.065;
        const bevel = grout ? 0.15 : 0.85;
        const pat = ((Math.floor(tu) + Math.floor(tv)) % 2 === 0);
        const marb = 0.90 + n * 0.16;
        if (grout) {
          wallAlbedo[idx] = 44; wallAlbedo[idx + 1] = 56; wallAlbedo[idx + 2] = 48;
        } else if (pat) {
          wallAlbedo[idx] = Math.round(28 * marb); wallAlbedo[idx + 1] = Math.round(92 * marb); wallAlbedo[idx + 2] = Math.round(68 * marb);
        } else {
          wallAlbedo[idx] = Math.round(38 * marb); wallAlbedo[idx + 1] = Math.round(112 * marb); wallAlbedo[idx + 2] = Math.round(82 * marb);
        }
        wallAlbedo[idx + 3] = 255;
        wallH[y * size + x] = bevel * (0.72 + n * 0.18);
      } else {
        const eaveShade = v < 0.08 ? 0.78 + v * 2.7 : 1.0;
        const lum = (218 + n * 24) * eaveShade;
        wallAlbedo[idx] = Math.min(248, lum * 1.01);
        wallAlbedo[idx + 1] = Math.min(244, lum * 0.98);
        wallAlbedo[idx + 2] = Math.min(234, lum * 0.91);
        wallAlbedo[idx + 3] = 255;
        wallH[y * size + x] = 0.55 + n * 0.25;
      }
    }
  }
  const wallMap = createTextureFromArray(wallAlbedo, size, true, maxAniso);
  const wallNormal = createNormalFromHeight(wallH, size, 2.2, maxAniso);

  // 2. Decorative Emerald Diamond Shingle Roof
  const roofAlbedo = new Uint8ClampedArray(size * size * 4);
  const roofH = new Float32Array(size * size);
  const rRows = 10, rCols = 10;
  for (let y = 0; y < size; y++) {
    const v = y / size, rf = v * rRows, rIdx = Math.floor(rf), rF = rf - rIdx;
    for (let x = 0; x < size; x++) {
      const u = x / size, cf = u * rCols + (rIdx % 2) * 0.5, cF = cf - Math.floor(cf);
      const arch = Math.sin(cF * Math.PI);
      const shade = ((rIdx * 5 + Math.floor(cf) * 11) % 7) * 0.025;
      const seam = rF > 0.88 ? 0.58 : 1.0;
      const h = Math.max(0.1, Math.min(1, (0.25 + arch * 0.38 + rF * 0.37) * seam));
      const idx = (y * size + x) * 4;
      const base = (0.74 + h * 0.34 + shade) * seam;
      roofAlbedo[idx] = Math.min(110, Math.round(28 * base));
      roofAlbedo[idx + 1] = Math.min(160, Math.round(86 * base));
      roofAlbedo[idx + 2] = Math.min(125, Math.round(58 * base));
      roofAlbedo[idx + 3] = 255;
      roofH[y * size + x] = h;
    }
  }
  const roofMap = createTextureFromArray(roofAlbedo, size, true, maxAniso);
  const roofNormal = createNormalFromHeight(roofH, size, 2.8, maxAniso);

  // 3. Carved Islamic Geometric Lattice & Glowing Stained Glass (CanvasTexture)
  const gCan = document.createElement('canvas'); gCan.width = size; gCan.height = size;
  const gCtx = gCan.getContext('2d');
  const eCan = document.createElement('canvas'); eCan.width = size; eCan.height = size;
  const eCtx = eCan.getContext('2d');
  const gGrad = gCtx.createRadialGradient(size * 0.5, size * 0.45, size * 0.06, size * 0.5, size * 0.5, size * 0.72);
  gGrad.addColorStop(0, '#fef08a');
  gGrad.addColorStop(0.45, '#f59e0b');
  gGrad.addColorStop(0.85, '#059669');
  gGrad.addColorStop(1, '#064e3b');
  gCtx.fillStyle = gGrad; gCtx.fillRect(0, 0, size, size);
  eCtx.fillStyle = gGrad; eCtx.fillRect(0, 0, size, size);
  // Draw wood lattice & 8-point star Rub el Hizb pattern onto both color & emissive mask
  const drawLattice = (ctx, strokeCol, lw) => {
    ctx.strokeStyle = strokeCol; ctx.lineWidth = lw;
    ctx.strokeRect(lw * 0.5, lw * 0.5, size - lw, size - lw);
    const step = size / 4;
    for (let gy = 0; gy <= size; gy += step) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(size, gy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(gy, 0); ctx.lineTo(gy, size); ctx.stroke();
    }
    ctx.save(); ctx.translate(size * 0.5, size * 0.5);
    const r = size * 0.28;
    ctx.strokeRect(-r, -r, r * 2, r * 2);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-r, -r, r * 2, r * 2);
    ctx.restore();
  };
  drawLattice(gCtx, '#3f2716', Math.round(size * 0.048));
  drawLattice(eCtx, '#120a04', Math.round(size * 0.048));
  const glassMap = new THREE.CanvasTexture(gCan); glassMap.encoding = THREE.sRGBEncoding; glassMap.anisotropy = maxAniso;
  const glassEmissive = new THREE.CanvasTexture(eCan); glassEmissive.encoding = THREE.sRGBEncoding; glassEmissive.anisotropy = maxAniso;

  // 4. Classic Patterned Terrazzo / Tegel Floor Tiles
  const tCan = document.createElement('canvas'); tCan.width = size; tCan.height = size;
  const tCtx = tCan.getContext('2d');
  tCtx.fillStyle = '#ddd6c5'; tCtx.fillRect(0, 0, size, size);
  const tStep = size / 4;
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const x0 = tx * tStep, y0 = ty * tStep;
      tCtx.fillStyle = (tx + ty) % 2 === 0 ? '#e6dfc9' : '#c9d4c4';
      tCtx.fillRect(x0 + 2, y0 + 2, tStep - 4, tStep - 4);
      tCtx.fillStyle = '#1f5e48';
      tCtx.beginPath();
      tCtx.moveTo(x0 + tStep * 0.5, y0 + 8);
      tCtx.lineTo(x0 + tStep - 8, y0 + tStep * 0.5);
      tCtx.lineTo(x0 + tStep * 0.5, y0 + tStep - 8);
      tCtx.lineTo(x0 + 8, y0 + tStep * 0.5);
      tCtx.closePath();
      tCtx.fill();
      tCtx.strokeStyle = '#9b8f7a'; tCtx.lineWidth = 2; tCtx.strokeRect(x0, y0, tStep, tStep);
    }
  }
  const tileMap = new THREE.CanvasTexture(tCan);
  tileMap.encoding = THREE.sRGBEncoding;
  tileMap.wrapS = tileMap.wrapT = THREE.RepeatWrapping;
  tileMap.repeat.set(3, 3);
  tileMap.anisotropy = maxAniso;

  // 5. Lush Emerald Sajadah Prayer Carpet Texture (saf rows + mihrab arches)
  const cCan = document.createElement('canvas'); cCan.width = size; cCan.height = size;
  const cCtx = cCan.getContext('2d');
  cCtx.fillStyle = '#0c5c3e'; cCtx.fillRect(0, 0, size, size);
  cCtx.strokeStyle = '#d4af37'; cCtx.lineWidth = 6;
  cCtx.strokeRect(6, 6, size - 12, size - 12);
  const safRows = 3, safCols = 4;
  const sw = (size - 24) / safCols, sh = (size - 24) / safRows;
  for (let sr = 0; sr < safRows; sr++) {
    const yBase = 12 + sr * sh;
    cCtx.strokeStyle = '#e5c158'; cCtx.lineWidth = 2.5;
    cCtx.beginPath(); cCtx.moveTo(12, yBase + sh - 4); cCtx.lineTo(size - 12, yBase + sh - 4); cCtx.stroke();
    for (let sc = 0; sc < safCols; sc++) {
      const cx = 12 + (sc + 0.5) * sw;
      cCtx.fillStyle = '#0f734e';
      cCtx.fillRect(14 + sc * sw, yBase + 4, sw - 4, sh - 10);
      cCtx.strokeStyle = '#d4af37'; cCtx.lineWidth = 2;
      cCtx.beginPath();
      cCtx.moveTo(cx - sw * 0.34, yBase + sh - 10);
      cCtx.lineTo(cx - sw * 0.34, yBase + sh * 0.34);
      cCtx.quadraticCurveTo(cx, yBase + 6, cx + sw * 0.34, yBase + sh * 0.34);
      cCtx.lineTo(cx + sw * 0.34, yBase + sh - 10);
      cCtx.stroke();
    }
  }
  const carpetMap = new THREE.CanvasTexture(cCan);
  carpetMap.encoding = THREE.sRGBEncoding;
  carpetMap.anisotropy = maxAniso;

  return { wallMap, wallNormal, roofMap, roofNormal, glassMap, glassEmissive, tileMap, carpetMap };
}

// Murky peat & duckweed swamp water texture (air rawa berlumut realistis)
export function generateSwampWaterTexture(size = 256, maxAniso = 4) {
  const albedo = new Uint8ClampedArray(size * size * 4);
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const swirl = fbm2D(u * 7.5 + 1.4, v * 7.5 + 3.2, 4, 8);
      const algae = Math.max(0, fbm2D(u * 14 + 5.1, v * 14 + 8.3, 3, 14) - 0.54) * 2.1;
      const ripple = fbm2D(u * 26, v * 26, 2, 26);
      const idx = (y * size + x) * 4;
      const lum = 0.65 + swirl * 0.45;
      albedo[idx] = Math.min(120, Math.round((24 * lum) * (1 - algae * 0.3) + algae * 48));
      albedo[idx + 1] = Math.min(140, Math.round((46 * lum) * (1 - algae * 0.1) + algae * 88));
      albedo[idx + 2] = Math.min(100, Math.round((30 * lum) * (1 - algae * 0.45) + algae * 26));
      albedo[idx + 3] = 255;
      height[y * size + x] = ripple * 0.55 + algae * 0.45;
    }
  }
  const map = createTextureFromArray(albedo, size, true, maxAniso);
  map.repeat.set(8, 8);
  const normalMap = createNormalFromHeight(height, size, 1.8, maxAniso);
  normalMap.repeat.set(8, 8);
  return { map, normalMap };
}

// Alpha-cutout lush leaf branch spray texture (for airy natural canopies!)
export function generateLeafSprayTexture(size = 512, mode = 'oak', maxAniso = 4) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  const rand = mulberry32(mode === 'pine' ? 919 : 717);

  if (mode === 'tea') {
    // Detailed Camellia sinensis (tea) leaf cluster: pointed elliptical serrated leaves + midrib & lateral veins + bright top shoots
    const cx0 = size * 0.5, cy0 = size * 0.54;
    ctx.strokeStyle = '#2d2316';
    ctx.lineWidth = Math.max(2.2, size * 0.006);
    for (let t = 0; t < 8; t++) {
      const a = -Math.PI / 2 + (t - 3.5) * 0.38;
      ctx.beginPath(); ctx.moveTo(cx0, size * 0.90);
      ctx.lineTo(cx0 + Math.cos(a) * size * 0.38, cy0 + Math.sin(a) * size * 0.38);
      ctx.stroke();
    }
    const leaves = [];
    const leafCount = size >= 640 ? 420 : 310;
    for (let i = 0; i < leafCount; i++) {
      const rn = Math.pow(rand(), 0.62);
      const ang = rand() * Math.PI * 2;
      leaves.push({
        lx: cx0 + Math.cos(ang) * rn * size * 0.41,
        ly: cy0 - size * 0.04 + Math.sin(ang) * rn * size * 0.38,
        rn,
        isBud: rand() < 0.24 && (cy0 - (cy0 + Math.sin(ang) * rn * size * 0.38)) > -size * 0.06
      });
    }
    leaves.sort((a, b) => a.rn - b.rn);
    for (const lf of leaves) {
      const len = size * (lf.isBud ? (0.046 + rand() * 0.028) : (0.062 + rand() * 0.044));
      const wid = len * (0.40 + rand() * 0.12);
      const depthShade = 0.58 + lf.rn * 0.46 + (cy0 - lf.ly) / size * 0.26;
      const g = Math.max(46, Math.min(182, Math.floor((lf.isBud ? (116 + rand() * 44) : (74 + rand() * 46)) * depthShade)));
      const r = Math.floor(g * (lf.isBud ? (0.64 + rand() * 0.10) : (0.50 + rand() * 0.12)));
      const b = Math.floor(g * (lf.isBud ? (0.28 + rand() * 0.08) : (0.30 + rand() * 0.09)));
      ctx.save();
      ctx.translate(lf.lx, lf.ly);
      ctx.rotate(rand() * Math.PI * 2);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.beginPath();
      ctx.moveTo(-len * 0.5, 0);
      // Slight scalloped/serrated upper & lower margin for crisp leaf outline
      for (let s = 1; s <= 4; s++) {
        const u = s / 4;
        const x = -len * 0.5 + len * u;
        const env = Math.sin(u * Math.PI) * wid * (0.94 + (s % 2 === 0 ? 0.14 : -0.06));
        ctx.lineTo(x, -env);
      }
      for (let s = 3; s >= 0; s--) {
        const u = s / 4;
        const x = -len * 0.5 + len * u;
        const env = Math.sin(u * Math.PI) * wid * (0.94 + (s % 2 === 0 ? 0.14 : -0.06));
        ctx.lineTo(x, env);
      }
      ctx.closePath();
      ctx.fill();
      // Subtle crisp dark edge for individual-leaf separation
      ctx.strokeStyle = `rgba(${Math.floor(r * 0.55)},${Math.floor(g * 0.62)},${Math.floor(b * 0.55)},0.55)`;
      ctx.lineWidth = Math.max(0.8, size * 0.0018);
      ctx.stroke();
      // Bright central midrib + angled lateral veins
      ctx.strokeStyle = `rgba(${Math.min(255, r + 42)},${Math.min(255, g + 46)},${Math.min(255, b + 20)},0.68)`;
      ctx.lineWidth = Math.max(0.9, size * 0.0022);
      ctx.beginPath();
      ctx.moveTo(-len * 0.44, 0); ctx.lineTo(len * 0.44, 0);
      for (const vx of [-len * 0.20, 0, len * 0.18]) {
        ctx.moveTo(vx, 0); ctx.lineTo(vx + len * 0.11, -wid * 0.52);
        ctx.moveTo(vx, 0); ctx.lineTo(vx + len * 0.11, wid * 0.52);
      }
      ctx.stroke();
      ctx.restore();
    }
  } else if (mode === 'pine') {
    const drawSpray = (ox, oy, ang, len, depth) => {
      const ex = ox + Math.cos(ang) * len;
      const ey = oy + Math.sin(ang) * len;
      ctx.strokeStyle = '#2d2015';
      ctx.lineWidth = depth === 0 ? 5.2 : 2.4;
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ex, ey); ctx.stroke();

      const steps = Math.floor(len * 1.18);
      for (let i = 0; i < steps; i++) {
        const t = i / Math.max(1, steps);
        const px = ox + (ex - ox) * t, py = oy + (ey - oy) * t;
        const ao = 0.45 + t * 0.55;
        for (const side of [-1, 1]) {
          const nAng = ang + side * (0.34 + rand() * 0.58);
          const nLen = size * (0.056 + rand() * 0.062) * (1 - t * 0.20);
          const sh = (28 + rand() * 44) * ao;
          ctx.strokeStyle = `rgb(${Math.floor(sh * 0.48)}, ${Math.floor(sh * 1.56 + 20 * ao)}, ${Math.floor(sh * 0.42)})`;
          ctx.lineWidth = Math.max(2.1, size * 0.0046);
          ctx.beginPath(); ctx.moveTo(px, py);
          ctx.lineTo(px + Math.cos(nAng) * nLen, py + Math.sin(nAng) * nLen);
          ctx.stroke();
        }
      }
      if (depth < 2) {
        const sub = depth === 0 ? 6 : 3;
        for (let s = 1; s <= sub; s++) {
          const st = s / (sub + 0.4);
          drawSpray(ox + (ex - ox) * st, oy + (ey - oy) * st, ang + (s % 2 === 0 ? 1 : -1) * (0.42 + rand() * 0.24), len * (0.58 - st * 0.16), depth + 1);
        }
      }
    };
    for (let b = 0; b < 5; b++) {
      const sx = size * (0.32 + 0.36 * (b / 4));
      const sy = size * 0.94;
      drawSpray(sx, sy, -Math.PI / 2 + (b - 2) * 0.26, size * (0.64 - Math.abs(b - 2) * 0.06), 0);
    }
  } else {
    // Organic botanical oak/rainforest branching twig spray (asymmetric lobes, natural sky gaps, serrated leaves)
    const bx0 = size * 0.50, by0 = size * 0.94;
    const twigEnds = [];
    const drawWoodTwig = (x1, y1, ang, len, w, depth) => {
      const mx = x1 + Math.cos(ang + (rand() - 0.5) * 0.18) * (len * 0.52);
      const my = y1 + Math.sin(ang + (rand() - 0.5) * 0.18) * (len * 0.52);
      const x2 = x1 + Math.cos(ang) * len;
      const y2 = y1 + Math.sin(ang) * len;
      ctx.strokeStyle = depth === 0 ? '#322519' : '#3d2e20';
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(mx, my, x2, y2);
      ctx.stroke();
      twigEnds.push({ x: mx, y: my, d: depth, h: 1.0 - my / size });
      twigEnds.push({ x: x2, y: y2, d: depth + 1, h: 1.0 - y2 / size });
      if (depth < 2) {
        const branches = depth === 0 ? 5 : 3;
        for (let k = 0; k < branches; k++) {
          const frac = 0.38 + (k / Math.max(1, branches - 1)) * 0.58;
          const ox = x1 + (x2 - x1) * frac;
          const oy = y1 + (y2 - y1) * frac;
          const spread = (k % 2 === 0 ? -1 : 1) * (0.36 + rand() * 0.34);
          drawWoodTwig(ox, oy, ang + spread, len * (0.46 + rand() * 0.18), Math.max(1.4, w * 0.58), depth + 1);
        }
      }
    };
    drawWoodTwig(bx0, by0, -Math.PI / 2 + (rand() - 0.5) * 0.14, size * 0.54, Math.max(3.0, size * 0.010), 0);

    const leaves = [];
    const leavesPerNode = size >= 640 ? 22 : 16;
    for (const node of twigEnds) {
      const spreadR = size * (node.d >= 2 ? 0.115 : 0.14);
      for (let i = 0; i < leavesPerNode; i++) {
        const ang = rand() * Math.PI * 2;
        const rn = Math.pow(rand(), 0.65) * spreadR;
        const lx = node.x + Math.cos(ang) * rn;
        const ly = node.y + Math.sin(ang) * rn;
        // Keep clean 5% border margin so rectangular plane edges never clip leaves
        if (lx < size * 0.06 || lx > size * 0.94 || ly < size * 0.05 || ly > size * 0.92) continue;
        leaves.push({
          lx, ly,
          rn: rn / spreadR,
          h: node.h,
          ang: Math.atan2(ly - by0, lx - bx0) + (rand() - 0.5) * 1.35
        });
      }
    }
    leaves.sort((a, b) => (a.h - b.h) + (b.rn - a.rn) * 0.25);
    for (const lf of leaves) {
      const len = size * (0.052 + rand() * 0.048);
      const wid = len * (0.46 + rand() * 0.14);
      const light = 0.48 + lf.h * 0.54 + lf.rn * 0.22;
      const g = Math.max(32, Math.min(148, Math.floor((54 + rand() * 44) * light)));
      const r = Math.floor(g * (0.54 + rand() * 0.14));
      const b = Math.floor(g * (0.28 + rand() * 0.10));
      ctx.save();
      ctx.translate(lf.lx, lf.ly);
      ctx.rotate(lf.ang);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.beginPath();
      ctx.moveTo(-len * 0.48, 0);
      for (let s = 1; s <= 4; s++) {
        const u = s / 4;
        const x = -len * 0.48 + len * u;
        const env = Math.sin(u * Math.PI) * wid * (0.92 + (s % 2 === 0 ? 0.15 : -0.08));
        ctx.lineTo(x, -env);
      }
      for (let s = 3; s >= 0; s--) {
        const u = s / 4;
        const x = -len * 0.48 + len * u;
        const env = Math.sin(u * Math.PI) * wid * (0.92 + (s % 2 === 0 ? 0.15 : -0.08));
        ctx.lineTo(x, env);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `rgba(${Math.floor(r * 0.52)},${Math.floor(g * 0.60)},${Math.floor(b * 0.50)},0.48)`;
      ctx.lineWidth = Math.max(0.8, size * 0.0018);
      ctx.stroke();
      ctx.strokeStyle = `rgba(${Math.min(255, r + 32)},${Math.min(255, g + 36)},${Math.min(255, b + 16)},0.52)`;
      ctx.lineWidth = Math.max(0.8, size * 0.0020);
      ctx.beginPath(); ctx.moveTo(-len * 0.40, 0); ctx.lineTo(len * 0.38, 0); ctx.stroke();
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = maxAniso;
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

// Prevents DoubleSide backface normal inversion (eliminates pitch-black flat leaf blades!) & adds soft leaf translucency
export function tuneFoliageMaterial(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <normal_fragment_begin>',
        THREE.ShaderChunk.normal_fragment_begin
          .replace(/normal\s*=\s*normal\s*\*\s*faceDirection\s*;/g, '')
          .replace(/tangent\s*=\s*tangent\s*\*\s*faceDirection\s*;/g, '')
          .replace(/bitangent\s*=\s*bitangent\s*\*\s*faceDirection\s*;/g, '')
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        reflectedLight.indirectDiffuse += diffuseColor.rgb * (0.012 + min(0.20, length(reflectedLight.directDiffuse) * 0.12));`
      );
  };
  mat.customProgramCacheKey = () => 'foliage-noflip-sss-v2';
  return mat;
}

export function generateGrassTuftTexture(size = 256, maxAniso = 4) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  const rand = mulberry32(515);

  const bladeCount = size >= 512 ? 110 : 72;
  for (let i = 0; i < bladeCount; i++) {
    const bx = size * (0.10 + 0.80 * rand());
    const by = size * 0.99;
    const h = size * (0.38 + 0.54 * rand());
    const bend = (rand() - 0.5) * size * 0.38;
    const w = (size / 256) * (2.6 + rand() * 2.6);
    const grad = ctx.createLinearGradient(bx, by, bx + bend, by - h);
    const shade = 0.82 + rand() * 0.34;
    grad.addColorStop(0, `rgb(${Math.floor(28 * shade)}, ${Math.floor(48 * shade)}, ${Math.floor(15 * shade)})`);
    grad.addColorStop(0.55, `rgb(${Math.floor(54 * shade)}, ${Math.floor(88 * shade)}, ${Math.floor(28 * shade)})`);
    grad.addColorStop(1, `rgb(${Math.floor(82 * shade)}, ${Math.floor(118 * shade)}, ${Math.floor(40 * shade)})`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(bx - w * 0.5, by);
    ctx.quadraticCurveTo(bx + bend * 0.45 - w * 0.18, by - h * 0.55, bx + bend, by - h);
    ctx.quadraticCurveTo(bx + bend * 0.45 + w * 0.18, by - h * 0.55, bx + w * 0.5, by);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = maxAniso;
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

export function generateWaterNormalMap(size = 256) {
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size;
      height[y * size + x] = fbm2D(u * 8, v * 8, 4, 8) * 0.65 + fbm2D(u * 20 + 2.1, v * 20 + 1.3, 3, 20) * 0.35;
    }
  }
  return createNormalFromHeight(height, size, 1.5);
}

export function generateDashboardLeatherTexture(size = 256) {
  const albedo = new Uint8ClampedArray(size * size * 4);
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const cell = smoothNoise2D(x * 0.35, y * 0.35, Math.floor(size * 0.35));
      const v = 16 + cell * 11;
      const idx = (y * size + x) * 4;
      albedo[idx] = v; albedo[idx + 1] = v + 1; albedo[idx + 2] = v + 2; albedo[idx + 3] = 255;
      height[y * size + x] = cell;
    }
  }
  const map = createTextureFromArray(albedo, size, true, 4);
  const normalMap = createNormalFromHeight(height, size, 1.2);
  map.repeat.set(8, 8);
  normalMap.repeat.set(8, 8);
  return { map, normalMap };
}

export function generateSoftParticleTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,250,220,1)');
  g.addColorStop(0.35, 'rgba(255,240,190,0.45)');
  g.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

let _sharedContactShadowTex = null;
let _sharedContactShadowGeo = null;
let _sharedContactShadowMat = null;

export function getSharedContactShadowTexture() {
  if (_sharedContactShadowTex) return _sharedContactShadowTex;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
    g.addColorStop(0, 'rgba(3, 5, 8, 0.72)');
    g.addColorStop(0.42, 'rgba(4, 6, 10, 0.42)');
    g.addColorStop(0.75, 'rgba(4, 6, 10, 0.14)');
    g.addColorStop(1, 'rgba(4, 6, 10, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  _sharedContactShadowTex = tex;
  return tex;
}

export function getSharedContactShadowGeo() {
  if (_sharedContactShadowGeo) return _sharedContactShadowGeo;
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  _sharedContactShadowGeo = geo;
  return geo;
}

export function getSharedContactShadowMat() {
  if (_sharedContactShadowMat) return _sharedContactShadowMat;
  _sharedContactShadowMat = new THREE.MeshBasicMaterial({
    map: getSharedContactShadowTexture(),
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  return _sharedContactShadowMat;
}

export function createContactShadowMesh(width = 0.85, depth = 0.85, opacity = 0.68, yOffset = 0.014) {
  const mat = Math.abs(opacity - 0.68) < 0.02
    ? getSharedContactShadowMat()
    : new THREE.MeshBasicMaterial({
        map: getSharedContactShadowTexture(),
        transparent: true,
        opacity,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
      });
  const m = new THREE.Mesh(getSharedContactShadowGeo(), mat);
  m.scale.set(width, 1, depth);
  m.position.y = yOffset;
  m.renderOrder = 2;
  m.userData.isContactShadow = true;
  return m;
}

export function enableHierarchyShadows(root, isMobile = isMobileDevice) {
  if (!root || typeof root.traverse !== 'function') return;
  const _boxSize = new THREE.Vector3();
  const _b = new THREE.Box3();
  root.traverse((obj) => {
    if (!obj || (!obj.isMesh && !obj.isInstancedMesh)) return;
    if (obj.userData?.isContactShadow) return;
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (!mat || mat.depthWrite === false || mat.transparent) return;
    if (!mat.isMeshStandardMaterial && !mat.isMeshLambertMaterial && !mat.isMeshPhongMaterial) return;
    obj.receiveShadow = true;
    if (obj.userData?.noCastShadow) {
      obj.castShadow = false;
      return;
    }
    if (obj.isInstancedMesh) {
      if ((obj.count || 0) <= 180 && !isMobile) obj.castShadow = true;
      return;
    }
    if (obj.geometry) {
      if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
      if (obj.geometry.boundingBox) {
        obj.geometry.boundingBox.getSize(_boxSize);
        const maxSpan = Math.max(_boxSize.x, _boxSize.y, _boxSize.z);
        const isFlatFloor = _boxSize.y < 0.06 || (_boxSize.z < 0.06 && Math.abs(obj.rotation.x) > 1.2) || (_boxSize.y < 0.22 && Math.min(_boxSize.x, _boxSize.z) > 1.8);
        if (!isFlatFloor && _boxSize.y >= 0.07 && maxSpan <= 36 && !isMobile) {
          obj.castShadow = true;
        }
      } else {
        _b.makeEmpty();
      }
    }
  });
}

