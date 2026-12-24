import type * as THREE from 'three';
import type { SectorApi } from '../types/sector';
import { buildColonialFactory } from '../builders/ColonialFactory';
import { createSectorEnvHelpers } from './sector-props';

export function buildSector(api: SectorApi, sectorGrp: THREE.Group): void {
  const {
    THREE: T, BRANCH_ROADS, EXPLORE_ANCHORS, HIDING_SPOTS, exploreZones, randomLootSpots,
    computeWorldTerrainHeight, addWorldWallCollider, registerWarmLight,
    buildStreetLampRow, buildColonialHouse, buildTownHouse, createVillagerNPC,
    activeSectorInteractables, expPt, mats, geos, getStory, sound, showToast,
    showSubtitle, updateStoryUI, openDocumentModal, spawnZombie, damageZombiesInRadius, createItemAura
  } = api;

  const story = getStory();
  const frames = BRANCH_ROADS[6].frames;
  const h = createSectorEnvHelpers(api);

  const pr = (seed: number) => {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  };

  // =========================================================================
  // 1. WEATHERED COLONIAL INDUSTRIAL PBR TEXTURES (Peeling Stucco, Rust, Moss)
  // =========================================================================
  const makeIndustrialPlasterTex = (isInterior: boolean, repX: number, repY: number) => {
    const sz = 512;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const b = document.createElement('canvas'); b.width = sz; b.height = sz;
    const ctx = c.getContext('2d')!;
    const bCtx = b.getContext('2d')!;

    ctx.fillStyle = isInterior ? '#333029' : '#4a453b';
    ctx.fillRect(0, 0, sz, sz);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, sz, sz);

    // Fine mineral stucco grain (smooth low-contrast)
    for (let i = 0; i < 1600; i++) {
      const gx = pr(i * 19 + 1) * sz, gy = pr(i * 37 + 3) * sz;
      ctx.fillStyle = pr(i * 7) > 0.5 ? 'rgba(18, 17, 14, 0.08)' : 'rgba(84, 79, 68, 0.07)';
      ctx.fillRect(gx, gy, 3 + pr(i * 3) * 5, 2 + pr(i * 5) * 4);
    }

    // Soft rising dampness & ceiling soot gradient
    const topSoot = ctx.createLinearGradient(0, 0, 0, sz * 0.34);
    topSoot.addColorStop(0, 'rgba(14, 15, 12, 0.42)');
    topSoot.addColorStop(1, 'rgba(14, 15, 12, 0)');
    ctx.fillStyle = topSoot;
    ctx.fillRect(0, 0, sz, sz * 0.34);

    const damp = ctx.createLinearGradient(0, sz * 0.52, 0, sz);
    damp.addColorStop(0, 'rgba(16, 20, 14, 0)');
    damp.addColorStop(0.55, 'rgba(18, 22, 15, 0.28)');
    damp.addColorStop(1, 'rgba(12, 16, 11, 0.68)');
    ctx.fillStyle = damp;
    ctx.fillRect(0, sz * 0.52, sz, sz * 0.48);

    // Soft vertical rainwater runoff streaks (no hard edges)
    for (let s = 0; s < 22; s++) {
      const sx = pr(s * 53 + 7) * sz;
      const sy = pr(s * 29 + 11) * sz * 0.5;
      const sh = 90 + pr(s * 41) * 220;
      const sw = 8 + pr(s * 17) * 18;
      const sg = ctx.createLinearGradient(sx, sy, sx, sy + sh);
      sg.addColorStop(0, 'rgba(16, 19, 14, 0.16)');
      sg.addColorStop(0.65, 'rgba(16, 19, 14, 0.08)');
      sg.addColorStop(1, 'rgba(16, 19, 14, 0)');
      ctx.fillStyle = sg;
      ctx.fillRect(sx - sw * 0.5, sy, sw, sh);
    }

    // Feathered organic mildew, soot & subtle exposed brick undertone (NO sharp squares or round polka-dots!)
    const paintSoftPatch = (cx: number, cy: number, rx: number, ry: number, ang: number, colInner: string, colMid: string, colOuter: string) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.scale(rx, ry);
      const gr = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1);
      gr.addColorStop(0, colInner);
      gr.addColorStop(0.45, colMid);
      gr.addColorStop(1, colOuter);
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    for (let p = 0; p < 16; p++) {
      const px = pr(p * 37 + 5) * sz, py = pr(p * 71 + 9) * sz;
      const rx = 28 + pr(p * 19) * 46, ry = 18 + pr(p * 43) * 34;
      const ang = (pr(p * 13) - 0.5) * 1.4;
      paintSoftPatch(px, py, rx, ry, ang, 'rgba(54, 34, 24, 0.24)', 'rgba(38, 28, 21, 0.12)', 'rgba(38, 28, 21, 0)');
      bCtx.fillStyle = 'rgba(98, 98, 98, 0.22)';
      bCtx.beginPath();
      bCtx.ellipse(px, py, rx * 0.7, ry * 0.7, ang, 0, Math.PI * 2);
      bCtx.fill();
    }

    for (let m = 0; m < 22; m++) {
      const mx = pr(m * 29 + 2) * sz, my = pr(m * 83 + 5) * sz;
      const rx = 34 + pr(m * 11) * 58, ry = 22 + pr(m * 23) * 42;
      const ang = pr(m * 47) * Math.PI;
      const isMoss = m % 2 === 0;
      paintSoftPatch(
        mx, my, rx, ry, ang,
        isMoss ? 'rgba(24, 32, 18, 0.24)' : 'rgba(14, 15, 13, 0.22)',
        isMoss ? 'rgba(22, 28, 16, 0.11)' : 'rgba(14, 15, 13, 0.10)',
        'rgba(16, 18, 14, 0)'
      );
    }

    // Subtle hairline plaster cracks
    ctx.strokeStyle = 'rgba(14, 13, 11, 0.28)';
    ctx.lineWidth = 1.2;
    for (let k = 0; k < 8; k++) {
      let cx = pr(k * 61 + 3) * sz, cy = pr(k * 97 + 7) * sz;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      for (let seg = 0; seg < 4; seg++) {
        cx += (pr(k * 17 + seg * 13) - 0.5) * 34;
        cy += 12 + pr(k * 23 + seg * 7) * 26;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }

    const tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding; tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(repX, repY);
    tex.anisotropy = 4;
    const bump = new T.CanvasTexture(b);
    bump.wrapS = bump.wrapT = T.RepeatWrapping; bump.repeat.set(repX, repY);
    bump.anisotropy = 4;
    return { tex, bump };
  };

  const makeFactoryFloorTex = (isYard: boolean) => {
    const sz = 512;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = isYard ? '#252622' : '#2d2d29';
    ctx.fillRect(0, 0, sz, sz);
    const tileSz = 64;
    ctx.strokeStyle = 'rgba(14, 15, 13, 0.62)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= sz; i += tileSz) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, sz); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(sz, i); ctx.stroke();
    }
    for (let i = 0; i < 620; i++) {
      const gx = pr(i * 17) * sz, gy = pr(i * 41) * sz;
      ctx.fillStyle = pr(i * 7) > 0.5 ? 'rgba(18, 22, 16, 0.35)' : 'rgba(54, 52, 46, 0.25)';
      ctx.fillRect(gx, gy, 4 + pr(i) * 14, 3 + pr(i * 3) * 12);
    }
    for (let o = 0; o < 12; o++) {
      const ox = pr(o * 67) * sz, oy = pr(o * 97) * sz, rad = 16 + pr(o * 13) * 32;
      const gr = ctx.createRadialGradient(ox, oy, 2, ox, oy, rad);
      gr.addColorStop(0, isYard ? 'rgba(20, 28, 16, 0.65)' : 'rgba(12, 12, 10, 0.72)');
      gr.addColorStop(1, 'rgba(12, 12, 10, 0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(ox, oy, rad, 0, Math.PI * 2); ctx.fill();
    }
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(6, 6);
    return t;
  };

  const makeBrickChimneyTex = () => {
    const sz = 256;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#2e201b'; ctx.fillRect(0, 0, sz, sz);
    for (let row = 0; row < 16; row++) {
      const off = (row % 2) * 16;
      for (let col = -1; col < 9; col++) {
        ctx.fillStyle = pr(row * 19 + col * 31) > 0.45 ? '#4c261c' : '#3a1f18';
        ctx.fillRect(col * 32 + off + 2, row * 16 + 2, 28, 12);
      }
    }
    const soot = ctx.createLinearGradient(0, 0, 0, sz);
    soot.addColorStop(0, 'rgba(8, 8, 8, 0.85)');
    soot.addColorStop(0.5, 'rgba(15, 16, 12, 0.32)');
    soot.addColorStop(1, 'rgba(18, 22, 14, 0.55)');
    ctx.fillStyle = soot; ctx.fillRect(0, 0, sz, sz);
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 7);
    return t;
  };

  const makeRustSteelDrumTex = () => {
    const sz = 256;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#2b2421'; ctx.fillRect(0, 0, sz, sz);
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#4e2716' : '#1b1d1e';
      ctx.fillRect(pr(i * 11) * sz, pr(i * 23) * sz, 6 + pr(i * 3) * 18, 3 + pr(i * 5) * 12);
    }
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    return t;
  };

  const makeCastIronPlateTex = (isRusty = false) => {
    const sz = 256;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const b = document.createElement('canvas'); b.width = sz; b.height = sz;
    const ctx = c.getContext('2d')!;
    const bCtx = b.getContext('2d')!;

    ctx.fillStyle = isRusty ? '#221e1b' : '#1d2125';
    ctx.fillRect(0, 0, sz, sz);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, sz, sz);

    // Subtle brushed/forged iron grain
    for (let i = 0; i < 360; i++) {
      const gx = pr(i * 19 + 3) * sz, gy = pr(i * 31 + 7) * sz;
      const w = 3 + pr(i * 5) * 12, h = 2 + pr(i * 11) * 7;
      ctx.fillStyle = pr(i * 13) > 0.5 ? 'rgba(10,12,14,0.22)' : 'rgba(46,52,58,0.14)';
      ctx.fillRect(gx, gy, w, h);
    }
    // Gentle low-contrast seam lines (no harsh bright grid shimmer)
    ctx.strokeStyle = 'rgba(10, 12, 14, 0.34)';
    ctx.lineWidth = 1.5;
    bCtx.strokeStyle = '#5a5a5a';
    bCtx.lineWidth = 1.5;
    for (const p of [0, 128]) {
      ctx.beginPath(); ctx.moveTo(0, p + 1); ctx.lineTo(sz, p + 1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p + 1, 0); ctx.lineTo(p + 1, sz); ctx.stroke();
      bCtx.beginPath(); bCtx.moveTo(0, p + 1); bCtx.lineTo(sz, p + 1); bCtx.stroke();
      bCtx.beginPath(); bCtx.moveTo(p + 1, 0); bCtx.lineTo(p + 1, sz); bCtx.stroke();
    }
    // Muted corner/edge rivets (subtle dark tone so they don't sparkle white)
    for (const rowY of [10, 118, 138, 246]) {
      for (let rx = 20; rx < sz; rx += 42) {
        ctx.fillStyle = 'rgba(10, 12, 14, 0.45)';
        ctx.beginPath(); ctx.arc(rx + 0.8, rowY + 0.8, 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = isRusty ? '#352b25' : '#2d3339';
        ctx.beginPath(); ctx.arc(rx, rowY, 1.5, 0, Math.PI * 2); ctx.fill();
        bCtx.fillStyle = '#9a9a9a';
        bCtx.beginPath(); bCtx.arc(rx, rowY, 1.6, 0, Math.PI * 2); bCtx.fill();
      }
    }
    // Soft, gentle blurred oxidation & soot washes (NO bright orange polka-dots!)
    for (let r = 0; r < (isRusty ? 16 : 12); r++) {
      const rx = pr(r * 41 + 9) * sz, ry = pr(r * 61 + 5) * sz;
      const sx = 28 + pr(r * 17) * 44, sy = 18 + pr(r * 23) * 32;
      const ang = pr(r * 13) * Math.PI;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(ang);
      ctx.scale(sx, sy);
      const gr = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1);
      const isOxide = isRusty ? (r % 3 !== 0) : (r % 2 === 0);
      gr.addColorStop(0, isOxide ? 'rgba(62, 34, 21, 0.22)' : 'rgba(12, 14, 16, 0.24)');
      gr.addColorStop(0.55, isOxide ? 'rgba(50, 29, 19, 0.10)' : 'rgba(12, 14, 16, 0.10)');
      gr.addColorStop(1, 'rgba(24, 20, 18, 0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    const tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding; tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(1.5, 1.5);
    tex.anisotropy = 4;
    const bump = new T.CanvasTexture(b);
    bump.wrapS = bump.wrapT = T.RepeatWrapping; bump.repeat.set(1.5, 1.5);
    bump.anisotropy = 4;
    return { tex, bump };
  };

  const makeSmoothCorrugatedRoofTex = (rusty: boolean) => {
    const sz = 256;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d')!;
    // Smooth low-frequency sinusoidal corrugation (prevents high-frequency moiré flicker)
    for (let y = 0; y < sz; y++) {
      const wave = 0.5 + 0.5 * Math.sin((y / sz) * Math.PI * 16);
      const r = Math.round((rusty ? 36 : 42) + wave * (rusty ? 14 : 16));
      const gCol = Math.round((rusty ? 31 : 44) + wave * (rusty ? 12 : 17));
      const b = Math.round((rusty ? 27 : 46) + wave * (rusty ? 10 : 18));
      ctx.fillStyle = `rgb(${r},${gCol},${b})`;
      ctx.fillRect(0, y, sz, 1);
    }
    for (let i = 0; i < 14; i++) {
      const wx = pr(i * 37) * sz, wy = pr(i * 53) * sz;
      const rx = 24 + pr(i * 19) * 44, ry = 18 + pr(i * 29) * 32;
      ctx.save();
      ctx.translate(wx, wy);
      ctx.scale(rx, ry);
      const gr = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1);
      gr.addColorStop(0, rusty && i % 2 === 0 ? 'rgba(66, 36, 22, 0.24)' : 'rgba(14, 16, 14, 0.22)');
      gr.addColorStop(1, 'rgba(20, 20, 18, 0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2, 2);
    t.anisotropy = 4;
    return t;
  };

  const makeOilConcreteTex = () => {
    const sz = 256;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#2d2b26';
    ctx.fillRect(0, 0, sz, sz);
    for (let i = 0; i < 360; i++) {
      ctx.fillStyle = pr(i * 23) > 0.5 ? 'rgba(16,15,12,0.42)' : 'rgba(66,62,54,0.28)';
      ctx.fillRect(pr(i * 11) * sz, pr(i * 37) * sz, 4 + pr(i * 7) * 12, 3 + pr(i * 13) * 10);
    }
    // Mortar joint & soot gradient
    ctx.strokeStyle = 'rgba(14,13,11,0.55)';
    ctx.lineWidth = 2;
    for (let y = 32; y < sz; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(sz, y); ctx.stroke();
    }
    const grime = ctx.createLinearGradient(0, 0, 0, sz);
    grime.addColorStop(0, 'rgba(10,12,9,0.55)');
    grime.addColorStop(0.5, 'rgba(20,24,14,0.12)');
    grime.addColorStop(1, 'rgba(12,16,10,0.68)');
    ctx.fillStyle = grime;
    ctx.fillRect(0, 0, sz, sz);
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2, 2);
    return t;
  };

  const extP = makeIndustrialPlasterTex(false, 2.5, 1.5);
  const intP = makeIndustrialPlasterTex(true, 2.5, 1.5);
  const steelP = makeCastIronPlateTex(false);
  const ironP = makeCastIronPlateTex(true);
  const extStuccoMat = new T.MeshStandardMaterial({ map: extP.tex, bumpMap: extP.bump, bumpScale: 0.045, roughness: 0.94, metalness: 0.02, envMapIntensity: 0.04 });
  const intStuccoMat = new T.MeshStandardMaterial({ map: intP.tex, bumpMap: intP.bump, bumpScale: 0.04, roughness: 0.95, metalness: 0.02, envMapIntensity: 0.03 });
  const factoryTrimMat = new T.MeshStandardMaterial({ map: makeOilConcreteTex(), roughness: 0.94, metalness: 0.02, envMapIntensity: 0.03 });
  const factoryFloorMat = new T.MeshStandardMaterial({ map: makeFactoryFloorTex(false), roughness: 0.92, metalness: 0.04, envMapIntensity: 0.04 });
  const yardFloorMat = new T.MeshStandardMaterial({ map: makeFactoryFloorTex(true), roughness: 0.96, metalness: 0.02, envMapIntensity: 0.03 });
  const brickChimneyMat = new T.MeshStandardMaterial({ map: makeBrickChimneyTex(), roughness: 0.95, envMapIntensity: 0.03 });
  const boilerSteelMat = new T.MeshStandardMaterial({ map: steelP.tex, bumpMap: steelP.bump, bumpScale: 0.035, roughness: 0.84, metalness: 0.24, envMapIntensity: 0.04 });
  const drumRustMat = new T.MeshStandardMaterial({ map: makeRustSteelDrumTex(), roughness: 0.82, metalness: 0.35, envMapIntensity: 0.05 });
  const crateWoodMat = mats.expWallDarkPlankMat || new T.MeshStandardMaterial({ color: new T.Color(0x3b3027).convertSRGBToLinear(), roughness: 0.95, envMapIntensity: 0.03 });
  const tinRoofMat = new T.MeshStandardMaterial({ map: makeSmoothCorrugatedRoofTex(true), roughness: 0.90, metalness: 0.18, envMapIntensity: 0.03 });
  const tinGalvDarkMat = new T.MeshStandardMaterial({ map: makeSmoothCorrugatedRoofTex(false), roughness: 0.86, metalness: 0.22, envMapIntensity: 0.04 });
  const ironBarMat = new T.MeshStandardMaterial({ map: ironP.tex, bumpMap: ironP.bump, bumpScale: 0.03, roughness: 0.88, metalness: 0.22, envMapIntensity: 0.02 });
  const factoryWeedMat = (mats.grassTuftMat ? mats.grassTuftMat.clone() : new T.MeshStandardMaterial({ color: 0x252d1a }));
  factoryWeedMat.color.setHex(0x28321c); factoryWeedMat.roughness = 0.99; factoryWeedMat.envMapIntensity = 0.005;
  const factoryShrubMat = (mats.treeCrownLeafMat ? mats.treeCrownLeafMat.clone() : new T.MeshStandardMaterial({ color: 0x6f8262 }));
  factoryShrubMat.color.setHex(0xa8b89a); factoryShrubMat.roughness = 0.96; factoryShrubMat.envMapIntensity = 0.015;
  const factoryStoneMat = (mats.rockMat ? mats.rockMat.clone() : new T.MeshStandardMaterial({ color: 0x1a1c17 }));
  factoryStoneMat.color.setHex(0x1d201a); factoryStoneMat.roughness = 0.98; factoryStoneMat.envMapIntensity = 0.02;

  const makeFactoryPlaqueMat = (txt: string, subTxt = '') => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#181b16'; ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 6; ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 34px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(txt, 256, subTxt ? 62 : 76);
    if (subTxt) {
      ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 20px sans-serif';
      ctx.fillText(subTxt, 256, 102);
    }
    const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding;
    return new T.MeshStandardMaterial({ map: tex, roughness: 0.85, envMapIntensity: 0.04 });
  };

  buildStreetLampRow(sectorGrp, frames, 0.14, 0.86, 15, 0);

  // =========================================================================
  // 2. GRAND COLONIAL 2-STORY FACTORY COMPLEX (42m x 24m + L2 Mezzanine)
  // =========================================================================
  const fAnchor = EXPLORE_ANCHORS.pabrikKayu;
  const pf = frames[Math.floor(0.58 * (frames.length - 1))];
  const fx = fAnchor.x;
  const fz = fAnchor.z;
  const groundY = computeWorldTerrainHeight(fx, fz);
  const rotY = Math.atan2(pf.x - fx, pf.z - fz);

  const factory = buildColonialFactory(api, sectorGrp, fx, groundY, fz, rotY, {
    extStuccoMat,
    intStuccoMat,
    factoryTrimMat,
    factoryFloorMat,
    yardFloorMat,
    brickChimneyMat,
    boilerSteelMat,
    drumRustMat,
    crateWoodMat,
    tinRoofMat,
    tinGalvDarkMat,
    ironBarMat,
    makePlaqueMat: makeFactoryPlaqueMat
  });

  const g = factory.group;
  const plinthH = factory.plinthH;
  const floor1Y = factory.floor1Y;
  const floor2Y = factory.floor2Y;
  const cosR = Math.cos(rotY), sinR = Math.sin(rotY);

  // Register multi-floor decks & staircases inside sector-props floorZones!
  const addFacFloorZone = (lx: number, lz: number, hx: number, hz: number, fy: number, darkIndoor: boolean, darkLevel = 0.72, rampY?: (llx: number, llz: number) => number) => {
    const wx = fx + lx * cosR + lz * sinR;
    const wz = fz - lx * sinR + lz * cosR;
    h.floorZones.push({ wx, wz, cosR, sinR, hx, hz, floorY: fy, darkIndoor, darkLevel, rampY });
  };
  // Courtyard front pad
  addFacFloorZone(0, 19.0, 24.0, 7.0, groundY - 0.10 + 0.14, false, 0);
  // L1 Main 42x24m slab
  addFacFloorZone(0, 0, 21.2, 12.2, floor1Y, true, 0.72);
  // Staircase 1 (Sayap Tengah X: 4.2..6.0, Z: -4.5..+2.5)
  addFacFloorZone(5.1, -1.0, 1.02, 3.75, floor2Y, true, 0.65, (_llx, llz) => {
    const t = Math.max(0, Math.min(1, (3.5 - llz) / 7.0));
    return floor1Y + t * 4.50;
  });
  // Staircase 2 (Sayap Timur X: 18.2..20.0, Z: +3.2..+10.2)
  addFacFloorZone(19.1, 6.7, 1.02, 3.75, floor2Y, true, 0.65, (_llx, llz) => {
    const t = Math.max(0, Math.min(1, (3.5 - llz) / 7.0));
    return floor1Y + t * 4.50;
  });
  // L2 Mezzanine & Walkways (+4.50m above L1)
  addFacFloorZone(-19.8, 0, 1.0, 11.8, floor2Y, true, 0.64);
  addFacFloorZone(-13.81, 10.65, 5.1, 1.1, floor2Y, true, 0.64);
  addFacFloorZone(-13.81, -10.65, 5.1, 1.1, floor2Y, true, 0.64);
  addFacFloorZone(-8.0, 0, 0.8, 11.8, floor2Y, true, 0.64);
  addFacFloorZone(0, -8.1, 6.8, 3.6, floor2Y, true, 0.62); // Kantor Mandor & North landing
  addFacFloorZone(0, 10.65, 6.8, 1.1, floor2Y, true, 0.64);
  addFacFloorZone(-5.75, 2.55, 1.0, 7.05, floor2Y, true, 0.64);
  addFacFloorZone(6.38, 2.55, 0.4, 7.05, floor2Y, true, 0.64);
  addFacFloorZone(14.0, -4.25, 6.8, 7.45, floor2Y, true, 0.62);
  addFacFloorZone(12.45, 7.45, 5.2, 4.24, floor2Y, true, 0.62);

  // Register interactive throwable oil drums & wooden crates via sector-props -> RT.sectorProps!
  for (const [px, pz, kind, yaw] of [
    [-1.2, 3.5, 'barrel', 0.4], [2.4, 1.8, 'crate', 0.2], [4.5, 6.5, 'barrel', 1.1],
    [-10.2, 4.8, 'barrel', 0.6], [-17.5, 4.5, 'crate', 0.5], [10.4, 4.2, 'barrel', 0.8],
    [13.5, 8.2, 'crate', 0.3], [16.0, 15.2, 'barrel', 0.9], [-6.8, 15.8, 'crate', 0.4],
    [6.5, 15.4, 'crate', 0.7]
  ] as Array<[number, number, 'chair' | 'crate' | 'barrel', number]>) {
    h.spawnDynamicProp(g, px, pz, pz > 12.2 ? 0.14 : plinthH, kind, yaw);
  }

  // Overgrown Courtyard Weeds, Shrubs & Stones
  const facWeedSpots: any[] = [];
  for (let i = 0; i < 130; i++) {
    const sideEdge = i < 55;
    const gx = sideEdge ? ((i % 2 === 0 ? -22.5 : 22.5) + (pr(i * 19) - 0.5) * 6.0) : (-22.0 + pr(i * 31) * 44.0);
    const gz = sideEdge ? (-13.0 + pr(i * 41) * 38.0) : (12.6 + pr(i * 47) * 12.5);
    const sc = 0.72 + pr(i * 23) * 0.95;
    facWeedSpots.push({
      x: gx, y: 0.11, z: gz,
      rotY: pr(i * 61) * Math.PI * 2,
      sx: sc * 0.72, sy: sc * 0.56, sz: sc * 0.72,
      tint: 0.75 + pr(i * 13) * 0.25
    });
  }
  api.spawnBushInstances(g, facWeedSpots, {
    lowDetail: true,
    baseTint: [0.28, 0.34, 0.23],
    fallbackGeo: geos?.grassTuftGeo,
    fallbackMat: factoryWeedMat
  });

  const facShrubSpots: any[] = [];
  for (let i = 0; i < 18; i++) {
    const sx = -22.0 + pr(i * 29 + 3) * 44.0;
    const sz = 14.0 + pr(i * 53 + 7) * 11.0;
    const sc = 0.65 + pr(i * 13) * 0.60;
    facShrubSpots.push({
      x: sx, y: 0.11, z: sz,
      rotY: pr(i * 17) * Math.PI,
      sx: sc * 1.80, sy: sc * 1.55, sz: sc * 1.80,
      tint: 0.78 + pr(i * 31) * 0.24
    });
  }
  api.spawnBushInstances(g, facShrubSpots, {
    lowDetail: false,
    baseTint: [0.56, 0.62, 0.48],
    fallbackGeo: geos?.shrubGeo,
    fallbackMat: factoryShrubMat
  });

  const objTmp = new T.Object3D();
  const stoneInst = new T.InstancedMesh(new T.DodecahedronGeometry(0.16, 1), factoryStoneMat, 20);
  for (let i = 0; i < 20; i++) {
    const sx = -21.0 + pr(i * 43 + 5) * 42.0;
    const sz = 12.6 + pr(i * 67 + 2) * 12.5;
    objTmp.position.set(sx, 0.16, sz);
    objTmp.scale.set(0.8 + pr(i) * 0.6, 0.45 + pr(i * 7) * 0.3, 0.7 + pr(i * 3) * 0.55);
    objTmp.rotation.set(pr(i) * 0.4, pr(i * 11) * Math.PI, pr(i * 5) * 0.4);
    objTmp.updateMatrix();
    stoneInst.setMatrixAt(i, objTmp.matrix);
  }
  stoneInst.instanceMatrix.needsUpdate = true;
  g.add(stoneInst);

  // Hiding spots inside Boiler Hall, Industrial Saw, & L2 Mezzanine Gudang
  const hideBoiler = expPt(g, -13.5, plinthH, 2.5);
  HIDING_SPOTS.push({ x: hideBoiler.x, z: hideBoiler.z, r: 2.6, label: 'Balik Boiler Uap Pabrik 1928', sectorTag: 'pabrik' });
  const hideSaw = expPt(g, 1.5, plinthH, -5.5);
  HIDING_SPOTS.push({ x: hideSaw.x, z: hideSaw.z, r: 2.6, label: 'Balik Mesin Gergaji Utama', sectorTag: 'pabrik' });
  const hideMezz = expPt(g, 14.5, plinthH + 4.5, -6.5);
  HIDING_SPOTS.push({ x: hideMezz.x, z: hideMezz.z, r: 2.6, label: 'Balik Rak Suku Cadang Lantai 2', sectorTag: 'pabrik' });

  randomLootSpots.push({
    x: factory.spots.mandorArchive.x + 1.5,
    y: floor2Y,
    z: factory.spots.mandorArchive.z + 1.0,
    zoneId: 'pabrikKayu',
    zoneName: 'Pabrik Kayu Tua 1928'
  });

  exploreZones.push({
    id: 'pabrik-main',
    name: 'Pabrik Kayu Kolonial 1928',
    peaceful: false,
    group: g,
    x: fx,
    y: groundY,
    z: fz,
    radius: 40,
    patPts: [expPt(g, 0, plinthH, 4), expPt(g, -13, plinthH, 0), expPt(g, 14, plinthH, 2)],
    sectorTag: 'pabrik'
  });

  // =========================================================================
  // 3. ACT 1: POS SATPAM PAK RIDWAN, LOJI ADMINISTRATUR 1928 & RAKA TRACE
  // =========================================================================
  const secF = frames[Math.floor(0.26 * (frames.length - 1))];
  const secX = secF.x - secF.rx * (secF.halfW + 9.0), secZ = secF.z - secF.rz * (secF.halfW + 9.0);
  buildTownHouse(sectorGrp, secX, secZ, secF.heading + Math.PI / 2, { w: 5.4, d: 4.8, floors: 1, signLabel: 'POS SATPAM PABRIK', hidingSpot: true });
  createVillagerNPC({
    id: 'pakRidwanPabrik',
    name: 'Pak Ridwan',
    role: 'Satpam Shift Malam Pabrik',
    wx: secX + 3.2, wz: secZ + 3.2, rotY: 0.4,
    shirtHex: 0x1e3a8a, hatStyle: 'cap', capHex: 0x172554, hasLantern: true, canWarm: true,
    greeting: '"Syukurlah kamu datang! Penculik itu barusan menyeret temanmu Raka masuk ke Kompleks Pabrik Tua 1928!"',
    loreLines: [
      '"Kunci Gudang Senjata yang berisi Shotgun tua kusimpan di Loji Administratur 1928 (u ~ 43%). Setelah itu buka loker senjata di Depot Kontainer Utara (u ~ 76%)!"',
      '"Mandor gergaji gila berbalut perban berkeliaran menjaga mesin pemotong kayu! Nyalakan dulu ketel uap Sayap Barat kalau mau mengaktifkan sistem Lantai 2."'
    ],
    tipText: '"Ambil Kunci Gudang Senjata di Loji 1928 -> Shotgun [5] & Kartu Mandor di Depot Kontainer -> Nyalakan Ketel Sayap Barat -> Kalahkan Mandor Gergaji -> Buka Arsip Lantai 2!"'
  });

  // Loji Administratur 1928 (u = 0.43): Keys to Depot Shotgun Locker + Pistol Ammo + Swamp Crawler
  const admF = frames[Math.floor(0.43 * (frames.length - 1))];
  const admX = admF.x + admF.rx * (admF.halfW + 14.5), admZ = admF.z + admF.rz * (admF.halfW + 14.5);
  const lojiGrp = buildColonialHouse(sectorGrp, admX, admZ, admF.heading - Math.PI / 2, {
    w: 11.6, d: 9.2, h: 4.0,
    signLabel: 'LOJI ADMINISTRATUR 1928',
    hideLabel: 'Dalam Loji Administratur Pabrik'
  });

  const lojiKeyPt = expPt(lojiGrp, 5.2, 0.72, 6.2);
  const lojiKeyObj = api.createGlbKey();
  lojiKeyObj.scale.setScalar(0.85);
  lojiKeyObj.position.set(lojiKeyPt.x, lojiKeyPt.y + 0.25, lojiKeyPt.z);
  const lojiKeyAura = createItemAura({ radius: 0.42, height: 1.30 });
  lojiKeyAura.position.set(lojiKeyPt.x, lojiKeyPt.y + 0.04, lojiKeyPt.z);
  if (story.stage5ArmsKey) { lojiKeyObj.visible = false; lojiKeyAura.visible = false; }
  sectorGrp.add(lojiKeyObj, lojiKeyAura);

  // Pistol ammo box on Loji front veranda
  let lojiAmmoTaken = false;
  const lojiAmmoPt = expPt(lojiGrp, 7.6, 0.72, 6.4);
  const pistolAmmoBox = new T.Mesh(
    new T.BoxGeometry(0.28, 0.16, 0.20),
    new T.MeshStandardMaterial({ color: 0xb45309, roughness: 0.55, metalness: 0.3 })
  );
  pistolAmmoBox.position.set(lojiAmmoPt.x, lojiAmmoPt.y + 0.10, lojiAmmoPt.z);
  const lojiAmmoAura = createItemAura({ radius: 0.32, height: 1.0 });
  lojiAmmoAura.position.set(lojiAmmoPt.x, lojiAmmoPt.y + 0.04, lojiAmmoPt.z);
  sectorGrp.add(pistolAmmoBox, lojiAmmoAura);

  if (spawnZombie) {
    const crawPt = expPt(lojiGrp, 3.6, 0, 10.8);
    spawnZombie(crawPt.x, crawPt.z, admF.heading, { variant: 'crawler', hp: 95, speedMult: 0.96, aggroRange: 34 });
  }

  activeSectorInteractables.push(
    {
      id: 'stage5-take-arms-key',
      label: '🔑 Ambil Kunci Gudang Senjata Pabrik (Loji 1928)',
      x: lojiKeyPt.x, z: lojiKeyPt.z, radius: 2.8,
      canInteract: () => !getStory().stage5ArmsKey,
      onInteract: () => {
        const s = getStory();
        s.stage5ArmsKey = true;
        lojiKeyObj.visible = false;
        lojiKeyAura.visible = false;
        sound.playUnlock();
        showToast('🔑 Kunci Gudang Senjata Pabrik didapat! Menuju Depot Kontainer Utara!');
        showSubtitle('Pengemudi', '"Ini Kunci Gudang Senjata milik Pak Ridwan! Sekarang menuju Depot Kontainer Utara untuk mengambil Shotgun & Kartu Mandor!"', null, 5.2);
        updateStoryUI();
      }
    },
    {
      id: 'stage5-loji-ammo',
      label: '🔫 Ambil +5 Peluru Pistol',
      x: lojiAmmoPt.x, z: lojiAmmoPt.z, radius: 2.5,
      canInteract: () => !lojiAmmoTaken,
      onInteract: () => {
        lojiAmmoTaken = true;
        const s = getStory();
        s.pistolAmmo = (s.pistolAmmo || 0) + 5;
        pistolAmmoBox.visible = false;
        lojiAmmoAura.visible = false;
        sound.playCheckpointChime();
        showToast(`🔫 +5 Peluru Pistol diambil! Total: ${s.pistolAmmo}`);
        updateStoryUI();
      }
    }
  );

  // Raka's Torn Camera Strap Trace near Front Lori Rail Track
  const camTracePt = expPt(g, -2.5, 0.16, 17.5);
  const camTraceMesh = new T.Group();
  camTraceMesh.position.set(camTracePt.x, camTracePt.y + 0.08, camTracePt.z);
  const bagPart = new T.Mesh(new T.BoxGeometry(0.32, 0.16, 0.22), new T.MeshStandardMaterial({ color: 0x3f2d21, roughness: 0.9 }));
  const bloodPatch = new T.Mesh(new T.BoxGeometry(0.24, 0.02, 0.24), new T.MeshStandardMaterial({ color: 0x540b0b, roughness: 0.7 }));
  bloodPatch.position.set(0.18, -0.05, 0.12);
  camTraceMesh.add(bagPart, bloodPatch);
  const camTraceAura = createItemAura({ radius: 0.38, height: 1.15 });
  camTraceAura.position.set(camTracePt.x, camTracePt.y + 0.04, camTracePt.z);
  if (story.stage5RakaTraceFound) { camTraceMesh.visible = false; camTraceAura.visible = false; }
  sectorGrp.add(camTraceMesh, camTraceAura);

  activeSectorInteractables.push({
    id: 'stage5-raka-trace',
    label: '📸 Periksa Tas Kamera Sobek Raka (Rel Lori)',
    x: camTracePt.x, z: camTracePt.z, radius: 2.8,
    canInteract: () => !getStory().stage5RakaTraceFound,
    onInteract: () => {
      const s = getStory();
      s.stage5RakaTraceFound = true;
      s.cluesFound = (s.cluesFound || 0) + 1;
      s.sanity = Math.min(100, (s.sanity ?? 100) + 12);
      camTraceMesh.visible = false;
      camTraceAura.visible = false;
      sound.playCheckpointChime();
      showToast('📸 Tas Kamera Sobek Raka ditemukan! (+12% Fokus)');
      showSubtitle('Pengemudi', '"Tas kamera Raka sobek terkena rel lori! Ada jejak serbuk kayu berdarah mengarah ke dalam Ruang Produksi Pabrik!"', null, 5.2);
      updateStoryUI();
    }
  });

  // =========================================================================
  // 4. ACT 2: OUTBUILDINGS + DEPOT KONTAINER UTARA (SHOTGUN [5] & KARTU MANDOR)
  // =========================================================================
  for (const hc of [
    { u: 0.22, side: 1 },
    { u: 0.36, side: -1 },
    { u: 0.78, side: 1 }
  ]) {
    const f = frames[Math.floor(hc.u * (frames.length - 1))];
    const hx = f.x + f.rx * (f.halfW + 15.0) * hc.side;
    const hz = f.z + f.rz * (f.halfW + 15.0) * hc.side;
    const hy = computeWorldTerrainHeight(hx, hz) - 0.12;
    const sRotY = Math.atan2(f.x - hx, f.z - hz);

    const hg = new T.Group();
    hg.position.set(hx, hy, hz);
    hg.rotation.y = sRotY;
    sectorGrp.add(hg);
    const slab = new T.Mesh(new T.BoxGeometry(18, 0.22, 18), yardFloorMat);
    slab.position.set(0, 0.11, 0); hg.add(slab);
    for (const sx of [-5.2, 5.2]) {
      const wall = new T.Mesh(new T.BoxGeometry(0.26, 4.4, 13.0), tinRoofMat);
      wall.position.set(sx, 2.3, 0); hg.add(wall);
      addWorldWallCollider(hg, sx, 0, sRotY, 0.35, 6.5, 'factory-shed-wall', -999, 999, true);
    }
    const roof = new T.Mesh(new T.BoxGeometry(11.6, 0.22, 13.8), tinGalvDarkMat);
    roof.position.set(0, 4.6, 0); hg.add(roof);
    const cont = new T.Mesh(new T.BoxGeometry(2.5, 2.6, 6.0), mats.tinRustMat);
    cont.position.set(7.2, 1.4, 1.5); cont.rotation.y = 0.12; hg.add(cont);
    addWorldWallCollider(hg, 7.2, 1.5, sRotY + 0.12, 1.35, 3.1, 'factory-container', -999, 999, true);
  }

  // Depot Kontainer Utara (u = 0.76): Shotgun Locker + Mandor Access Card + Infected Guards
  const cardF = frames[Math.floor(0.76 * (frames.length - 1))];
  const cardX = cardF.x + cardF.rx * (cardF.halfW + 4.4), cardZ = cardF.z + cardF.rz * (cardF.halfW + 4.4);
  const cardGroundY = computeWorldTerrainHeight(cardX, cardZ);

  const armsCase = new T.Mesh(new T.BoxGeometry(1.15, 0.56, 0.72), boilerSteelMat);
  armsCase.position.set(cardX, cardGroundY + 0.26, cardZ);
  for (const lx of [-0.36, 0.36]) {
    const latch = new T.Mesh(new T.BoxGeometry(0.10, 0.14, 0.04), new T.MeshStandardMaterial({ color: new T.Color(0x9a7b32).convertSRGBToLinear(), roughness: 0.45, metalness: 0.4 }));
    latch.position.set(cardX + lx, cardGroundY + 0.42, cardZ + 0.37);
    sectorGrp.add(latch);
  }
  const caseBand = new T.Mesh(new T.BoxGeometry(1.18, 0.06, 0.75), ironBarMat);
  caseBand.position.set(cardX, cardGroundY + 0.52, cardZ);
  sectorGrp.add(armsCase, caseBand);
  // Visual Pump-Action Shotgun resting on crate + Access Card
  const sgDisplay = new T.Group();
  sgDisplay.position.set(cardX - 0.15, cardGroundY + 0.58, cardZ);
  const sgBrl = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 0.78, 8), ironBarMat);
  sgBrl.rotation.z = Math.PI * 0.5;
  const sgStk = new T.Mesh(new T.BoxGeometry(0.26, 0.09, 0.06), crateWoodMat);
  sgStk.position.set(-0.42, -0.02, 0);
  sgDisplay.add(sgBrl, sgStk);
  const cardMesh = new T.Mesh(
    new T.BoxGeometry(0.28, 0.025, 0.18),
    new T.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.35, roughness: 0.4 })
  );
  cardMesh.position.set(cardX + 0.32, cardGroundY + 0.56, cardZ + 0.10);
  cardMesh.rotation.y = 0.45;
  const cardAura = createItemAura({ radius: 0.52, height: 1.42 });
  cardAura.position.set(cardX, cardGroundY + 0.54, cardZ);
  if (story.hasShotgun && story.hasFactoryCard) {
    sgDisplay.visible = false;
    cardMesh.visible = false;
    cardAura.visible = false;
  }
  sectorGrp.add(sgDisplay, cardMesh, cardAura);

  if (spawnZombie && (!story.hasShotgun || !story.hasFactoryCard)) {
    spawnZombie(cardX + 3.2, cardZ - 3.4, cardF.heading, { variant: 'chained-armless', hp: 115, speedMult: 0.96, aggroRange: 38 });
    spawnZombie(cardX - 3.5, cardZ + 3.8, cardF.heading + Math.PI, { variant: 'crawler', hp: 90, speedMult: 1.0, aggroRange: 36 });
  }

  activeSectorInteractables.push({
    id: 'take-factory-card',
    label: () => getStory().stage5ArmsKey
      ? '💥 Buka Loker Senjata: Ambil Shotgun [5] (+6 Shell) & Kartu Mandor'
      : '🔒 Loker Senjata Terkunci (Cari Kunci di Loji Administratur 1928!)',
    x: cardX, z: cardZ, radius: 3.4,
    canInteract: () => !(getStory().hasShotgun && getStory().hasFactoryCard),
    onInteract: () => {
      const s = getStory();
      if (!s.stage5ArmsKey) {
        sound.playNoiseTrap(false);
        showSubtitle('Loker Senjata Terkunci', '"Loker besi ini butuh Kunci Gudang Senjata! Ambil dulu di beranda Loji Administratur 1928 (u ~ 43%)."', null, 5.0);
        return;
      }
      s.hasFactoryCard = true;
      if (!s.hasShotgun) {
        s.hasShotgun = true;
        s.shotgunAmmo = (s.shotgunAmmo || 0) + 6;
        s.activeGear = 'shotgun';
      }
      sgDisplay.visible = false;
      cardMesh.visible = false;
      cardAura.visible = false;
      sound.playUnlock();
      sound.playCheckpointChime();
      showToast('💥 SHOTGUN [5] (+6 Shell) & Kartu Akses Mandor didapat!');
      showSubtitle('Senjata Berat Siap!', '"Mantap! Shotgun [5] ini sanggup memukul mundur monster besar di dalam pabrik. Sekarang nyalakan Ketel Uap di Sayap Barat Pabrik 1928!"', null, 5.8);
      updateStoryUI();
    }
  });

  // =========================================================================
  // 5. ACT 3: BOILER POWER -> SPINNING INDUSTRIAL SAW -> CHAINSAW ZOMBIE BOSS -> L2 MANDOR ARCHIVE
  // =========================================================================
  const boilerAura = createItemAura({ radius: 0.55, height: 1.55 });
  boilerAura.position.set(-12.0, plinthH + 0.05, -6.2);
  if (story.stage5SawPowerOn) boilerAura.visible = false;
  g.add(boilerAura);

  // Mezzanine East extra Shotgun Shells + Bandage pickup (+4.50m)
  let eastShellsTaken = false;
  const mezzAmmoPt = factory.spots.mezzanineEast;
  const mezzShellBox = new T.Mesh(
    new T.BoxGeometry(0.32, 0.16, 0.22),
    new T.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.52, metalness: 0.25 })
  );
  mezzShellBox.position.set(13.5, plinthH + 4.50 + 0.10, -4.0);
  const mezzShellAura = createItemAura({ radius: 0.36, height: 1.1 });
  mezzShellAura.position.set(13.5, plinthH + 4.50 + 0.04, -4.0);
  g.add(mezzShellBox, mezzShellAura);

  activeSectorInteractables.push({
    id: 'stage5-mezz-ammo',
    label: '💥 Ambil +4 Shell Shotgun & 🩹 Perban P3K (Rak Lantai 2)',
    x: mezzAmmoPt.x, z: mezzAmmoPt.z, radius: 2.6,
    canInteract: () => !eastShellsTaken,
    onInteract: () => {
      eastShellsTaken = true;
      const s = getStory();
      s.shotgunAmmo = (s.shotgunAmmo || 0) + 4;
      s.bandages = (s.bandages || 0) + 1;
      mezzShellBox.visible = false;
      mezzShellAura.visible = false;
      sound.playCheckpointChime();
      showToast(`💥 +4 Shell Shotgun (Total: ${s.shotgunAmmo}) & 🩹 +1 Perban P3K!`);
      updateStoryUI();
    }
  });

  // L2 Mandor Archive Locker Aura
  const archiveAura = createItemAura({ radius: 0.52, height: 1.5 });
  archiveAura.position.set(3.8, plinthH + 4.50 + 0.05, -9.8);
  if (story.factoryArchiveOpened) archiveAura.visible = false;
  g.add(archiveAura);

  // Spawn Chainsaw Zombie Boss helper (uses new 2.1m faceless bandaged ChainsawZombie.ts rig!)
  let bossSpawnedInVisit = false;
  const spawnMandorBoss = () => {
    const s = getStory();
    if (bossSpawnedInVisit || s.stage5MandorCodeTaken || !spawnZombie) return;
    bossSpawnedInVisit = true;
    const bossPt = expPt(g, 12.5, plinthH, -3.5);
    spawnZombie(bossPt.x, bossPt.z, rotY - Math.PI * 0.5, {
      variant: 'chainsaw',
      hp: 250,
      speedMult: 0.94,
      aggroRange: 55,
      dropPickup: {
        id: 'stage5-mandor-code-drop',
        kind: 'mandor-override-key',
        label: '🔑 Ambil Kode Override Ruang Kontrol Lantai 2'
      }
    });
    // Supporting crawler patrolling production floor
    const crPt = expPt(g, 2.0, plinthH, 6.2);
    spawnZombie(crPt.x, crPt.z, rotY, { variant: 'crawler', hp: 90, speedMult: 0.98, aggroRange: 44 });
  };

  if (story.stage5SawPowerOn && !story.stage5MandorCodeTaken) {
    spawnMandorBoss();
  }

  activeSectorInteractables.push(
    {
      id: 'stage5-boiler-power',
      label: () => getStory().hasFactoryCard
        ? '⚙️ Putar Katup Boiler & Nyalakan Daya Pabrik (Sayap Barat)'
        : '⚙️ Ketel Uap Mati (Ambil Kartu Akses Mandor & Shotgun di Depot Utara)',
      x: factory.spots.boilerSwitch.x,
      z: factory.spots.boilerSwitch.z,
      radius: 3.2,
      canInteract: () => !getStory().stage5SawPowerOn,
      onInteract: () => {
        const s = getStory();
        if (!s.hasFactoryCard) {
          sound.playNoiseTrap(false);
          showSubtitle('Panel Boiler Terkunci', '"Tuas generator boiler butuh Kartu Akses Mandor dulu! Cari di Depot Kontainer Utara bersama Shotgun."', null, 5.0);
          return;
        }
        s.stage5SawPowerOn = true;
        boilerAura.visible = false;
        factory.emberSlitMat.emissiveIntensity = 0.72;
        sound.playUnlock();
        sound.playCheckpointChime();
        spawnMandorBoss();
        showToast('⚡ Daya Pabrik Aktif! Mesin Gergaji Bundar berputar — AWAS MANDOR GERGAJI!');
        showSubtitle('DERUM GERGAJI MENGERIKAN!', '"Daya boiler menghidupkan mesin gergaji bundar di aula tengah! Dari balik asap muncul Mandor Gergaji Berperban! Hajar dengan Shotgun [5] atau pancing ke bilah gergaji berputar!"', null, 6.6);
        updateStoryUI();
      }
    },
    {
      id: 'open-factory-archive',
      label: () => {
        const s = getStory();
        if (!s.stage5SawPowerOn) return '🔌 Ruang Kontrol Mati Listrik (Nyalakan Boiler Sayap Barat Dulu!)';
        if (!s.stage5MandorCodeTaken) return '🪚 Tumbangkan Mandor Gergaji & Ambil Kode Override!';
        return '🔐 Buka Loker Arsip Ruang Kontrol Mandor (Lantai 2)';
      },
      x: factory.spots.mandorArchive.x,
      z: factory.spots.mandorArchive.z,
      radius: 3.6,
      canInteract: () => !getStory().factoryArchiveOpened,
      onInteract: () => {
        const s = getStory();
        if (!s.stage5SawPowerOn) {
          sound.playNoiseTrap(false);
          showSubtitle('Arsip Lantai 2 Mati', '"Panel arsip magnetik di Ruang Kontrol tidak mendapat arus listrik! Nyalakan Ketel Uap Boiler di Sayap Barat Lantai 1 dulu."', null, 5.0);
          return;
        }
        if (!s.stage5MandorCodeTaken) {
          sound.playNoiseTrap(false);
          showSubtitle('Butuh Kode Override', '"Loker arsip terkunci kode darurat yang dibawa Mandor Gergaji! Kalahkan dia di lantai bawah dan ambil kuncinya!"', null, 5.2);
          return;
        }
        s.factoryArchiveOpened = true;
        s.unlockedStage = Math.max(s.unlockedStage || 1, 6);
        s.currentStage = Math.max(s.currentStage || 1, 6);
        s.sanity = Math.min(100, s.sanity + 25);
        archiveAura.visible = false;
        sound.playCheckpointChime();
        showToast('🏁 Stage 5 Selesai! Arsip Pabrik Terbuka -> Menara Pandang (Stage 6)! (+25% Fokus)');
        updateStoryUI();
        if (openDocumentModal) {
          openDocumentModal({
            id: 'doc-log-pabrik',
            title: 'Catatan Shift Malam & Plot Raka',
            source: 'Ruang Kontrol Lantai 2 (Pabrik 1928)',
            style: 'printed',
            header: 'LOG PENJAGAAN & TRANSMISI KEAMANAN',
            subHeader: 'NV Houtzagerij Kolonial • Sektor Industri Barat',
            lines: [
              'PUKUL 23:15 WIB — Sandera [[RAKA PRATAMA]] sempat dibawa ke Kantor Mandor.',
              'PUKUL 23:40 WIB — Sandera meloloskan diri lewat rel lori membawa kamera.',
              'ARAH PELARIAN : Kabur ke selatan menuju [[KOTA & MENARA PANDANG SELATAN]].',
              'PERINTAH MANDOR : Putuskan sekring suar Menara Pandang agar ia tak bisa kirim sinyal!'
            ],
            stamp: 'ARSIP LANTAI 2',
            footerNote: 'Raka masih hidup! Segera tancap gas ke Kota & Menara Pandang Selatan (Stage 6).',
            targetX: factory.spots.mandorArchive.x,
            targetY: floor2Y + 1.2,
            targetZ: factory.spots.mandorArchive.z,
            onAfterClose: () => {
              if (spawnZombie) {
                const esc1 = expPt(g, -4.5, plinthH, 10.5);
                const esc2 = expPt(g, 0.5, plinthH, 10.5);
                const esc3 = expPt(g, 4.8, plinthH, 10.5);
                spawnZombie(esc1.x, esc1.z, rotY + Math.PI, { variant: 'crawler', hp: 90, speedMult: 1.08, aggroRange: 55 });
                spawnZombie(esc2.x, esc2.z, rotY + Math.PI, { variant: 'chained-armless', hp: 110, speedMult: 1.04, aggroRange: 55 });
                spawnZombie(esc3.x, esc3.z, rotY + Math.PI, { variant: 'crawler', hp: 90, speedMult: 1.08, aggroRange: 55 });
              }
              sound.playNoiseTrap(true);
              showToast('🚨 ALARM PABRIK BERBUNYI! Gerombolan mutan mengepung gerbang lengkung!');
              showSubtitle('Kabur ke Stage 6!', '"Raka lolos ke Kota Menara Selatan! Alarm berbunyi memanggil mutan—terobos gerbang lengkung pakai Shotgun [5] & tancap gas ke Stage 6!"', null, 6.4);
            }
          });
        }
      }
    }
  );

  // =========================================================================
  // 6. WIRE FACTORY LOOP (INDOOR HOOKS, BOILER ROTATION & SPINNING SAW HAZARD)
  // =========================================================================
  let sawHazardCd = 0;
  h.wireHooks((dt) => {
    const st = getStory();
    if (st.stage5SawPowerOn) {
      factory.sawBladeMesh.rotation.x += dt * 16.0;
      factory.boilerValveWheel.rotation.z += Math.min(Math.PI * 2 - factory.boilerValveWheel.rotation.z, dt * 4.0);
      sawHazardCd = Math.max(0, sawHazardCd - dt);
      if (sawHazardCd <= 0 && damageZombiesInRadius) {
        const hitSaw = damageZombiesInRadius(
          factory.spots.sawBlade.x,
          floor1Y,
          factory.spots.sawBlade.z,
          1.95,
          48,
          cosR,
          -sinR
        );
        if (hitSaw > 0) {
          sawHazardCd = 0.95;
          showToast('🪚 ZRRTT!! Monster tertebas bilah mesin gergaji raksasa (-48 HP)!');
        }
      }
    }
  });
}
