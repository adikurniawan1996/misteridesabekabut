import type * as THREE from 'three';
import type { SectorApi } from '../types/sector';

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

export function buildSector(api: SectorApi, sectorGrp: THREE.Group): void {
  const {
    THREE: T, BRANCH_ROADS, EXPLORE_ANCHORS, HIDING_SPOTS, exploreZones,
    addWorldWallCollider, registerWalkBox, registerCarOnlyBox, resolveWalkBoxes, registerWarmLight,
    buildStreetLampRow, buildColonialHouse, createZoneBase, triggerAmbush,
    setIndoorHooks, setIndoorDarkness, activeSectorInteractables, expPt, mats, geos,
    getStory, sound, showToast, showSubtitle, updateStoryUI, openDocumentModal
  } = api;
  const story = getStory();
  const frames = BRANCH_ROADS[8].frames;

  // Deterministic pseudo-random helper so rich procedural grime is consistent & artifact-free
  const pr = (seed: number) => {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  };

  // =========================================================================
  // HIGH-DETAIL NON-TEMPLATE ABANDONED PBR TEXTURES (map + bumpMap)
  // =========================================================================
  const makeAbandonedPlasterTex = (isInterior: boolean, repX: number, repY: number) => {
    const sz = 512;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const b = document.createElement('canvas'); b.width = sz; b.height = sz;
    const ctx = c.getContext('2d')!;
    const bCtx = b.getContext('2d')!;

    if (isInterior) {
      // Deep muted gloomy interior tones (never light whitewash or stamped red rectangles!)
      ctx.fillStyle = '#2d2f28'; ctx.fillRect(0, 0, sz, sz * 0.56);
      ctx.fillStyle = '#121814'; ctx.fillRect(0, sz * 0.56, sz, sz * 0.44);
      ctx.fillStyle = '#0a0e0b'; ctx.fillRect(0, sz * 0.545, sz, 9);
      bCtx.fillStyle = '#848484'; bCtx.fillRect(0, 0, sz, sz);
      bCtx.fillStyle = '#505050'; bCtx.fillRect(0, sz * 0.545, sz, 9);
    } else {
      ctx.fillStyle = '#2d312a'; ctx.fillRect(0, 0, sz, sz);
      bCtx.fillStyle = '#828282'; bCtx.fillRect(0, 0, sz, sz);
    }

    // Subtle organic hairline fissures & peeling lime mottling (seamless noise without loud geometric stamps)
    for (let i = 0; i < 48; i++) {
      const sx = pr(i * 41) * sz;
      const sy = pr(i * 53) * sz * 0.55;
      const sh = 65 + pr(i * 67) * 180;
      const sw = 3 + pr(i * 79) * 13;
      const gGrad = ctx.createLinearGradient(0, sy, 0, sy + sh);
      gGrad.addColorStop(0, 'rgba(6,9,7,0.46)');
      gGrad.addColorStop(1, 'rgba(6,9,7,0)');
      ctx.fillStyle = gGrad; ctx.fillRect(sx, sy, sw, sh);
    }
    for (let i = 0; i < 1100; i++) {
      const gx = pr(i * 13) * sz, gy = pr(i * 29) * sz;
      const rad = 2 + pr(i * 37) * 8;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(6,9,7,0.25)' : 'rgba(20,28,18,0.18)';
      ctx.fillRect(gx, gy, rad, rad * 1.4);
      bCtx.fillStyle = i % 2 === 0 ? 'rgba(42,42,42,0.26)' : 'rgba(198,198,198,0.15)';
      bCtx.fillRect(gx, gy, rad * 0.8, rad * 0.8);
    }
    const botGrad = ctx.createLinearGradient(0, sz * 0.58, 0, sz);
    botGrad.addColorStop(0, 'rgba(5,8,6,0)');
    botGrad.addColorStop(1, 'rgba(5,8,6,0.78)');
    ctx.fillStyle = botGrad; ctx.fillRect(0, sz * 0.58, sz, sz * 0.42);

    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(repX, repY);
    const bumpMap = new T.CanvasTexture(b);
    bumpMap.wrapS = bumpMap.wrapT = T.RepeatWrapping;
    bumpMap.repeat.set(repX, repY);
    return { map, bumpMap };
  };

  // Unique asymmetric organic crack & moss patch texture for non-template wall damage decals
  const makeWallScarTex = (isMoss: boolean) => {
    const sz = 256;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, sz, sz);
    if (isMoss) {
      for (let i = 0; i < 65; i++) {
        const ang = pr(i * 17) * Math.PI * 2;
        const rad = pr(i * 31) * 90;
        const x = 128 + Math.cos(ang) * rad * 0.85;
        const y = 128 + Math.sin(ang) * rad * 0.95;
        const r = 10 + pr(i * 47) * 28;
        const grd = ctx.createRadialGradient(x, y, 2, x, y, r);
        grd.addColorStop(0, i % 3 === 0 ? 'rgba(18,32,16,0.72)' : 'rgba(10,16,10,0.65)');
        grd.addColorStop(1, 'rgba(10,16,10,0)');
        ctx.fillStyle = grd;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.strokeStyle = 'rgba(8,10,9,0.88)';
      ctx.lineCap = 'round';
      for (let br = 0; br < 5; br++) {
        let cx = 128, cy = 40 + br * 36;
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(cx, cy);
        for (let seg = 0; seg < 6; seg++) {
          cx += (pr(br * 29 + seg * 7) - 0.5) * 44;
          cy += 14 + pr(br * 19 + seg * 11) * 24;
          ctx.lineTo(cx, cy);
        }
        ctx.stroke();
      }
    }
    const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding;
    return tex;
  };

  // Fine weathered damp asphalt & subtle mossy cracks ("tanah aspal tua berlumut")
  const makeCrackedCourtyardTex = () => {
    const sz = 1024;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const b = document.createElement('canvas'); b.width = sz; b.height = sz;
    const ctx = c.getContext('2d')!;
    const bCtx = b.getContext('2d')!;
    ctx.fillStyle = '#1b1e1b'; ctx.fillRect(0, 0, sz, sz);
    bCtx.fillStyle = '#848484'; bCtx.fillRect(0, 0, sz, sz);

    // Soft organic damp patches, moss stains & fine asphalt aggregate
    for (let i = 0; i < 420; i++) {
      const gx = pr(i * 23) * sz, gy = pr(i * 41) * sz;
      const rad = 10 + pr(i * 7) * 44;
      const gCol = i % 3 === 0 ? 'rgba(24,30,19,0.22)' : (i % 2 === 0 ? 'rgba(13,15,14,0.26)' : 'rgba(46,45,39,0.12)');
      const grad = ctx.createRadialGradient(gx, gy, rad * 0.1, gx, gy, rad);
      grad.addColorStop(0, gCol);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(gx, gy, rad, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 3200; i++) {
      const gx = pr(i * 19 + 3) * sz, gy = pr(i * 37 + 5) * sz;
      const d = 1 + pr(i * 11) * 2.5;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(8,10,9,0.28)' : 'rgba(64,62,55,0.14)';
      ctx.fillRect(gx, gy, d, d);
      bCtx.fillStyle = i % 2 === 0 ? 'rgba(98,98,98,0.32)' : 'rgba(154,154,154,0.22)';
      bCtx.fillRect(gx, gy, d, d);
    }
    // Delicate natural branching hairline cracks (no chunky zig-zags!)
    for (let ci = 0; ci < 26; ci++) {
      let x = pr(ci * 13) * sz, y = pr(ci * 37) * sz;
      let ang = pr(ci * 53) * Math.PI * 2;
      const w = 0.8 + pr(ci * 5) * 1.1;
      ctx.strokeStyle = 'rgba(7,9,8,0.52)';
      ctx.lineWidth = w;
      bCtx.strokeStyle = 'rgba(45,45,45,0.55)';
      bCtx.lineWidth = w + 0.6;
      ctx.beginPath(); ctx.moveTo(x, y);
      bCtx.beginPath(); bCtx.moveTo(x, y);
      for (let step = 0; step < 18; step++) {
        ang += (pr(ci * 59 + step * 7) - 0.5) * 0.85;
        const len = 6 + pr(ci * 71 + step * 11) * 10;
        x += Math.cos(ang) * len;
        y += Math.sin(ang) * len;
        ctx.lineTo(x, y); bCtx.lineTo(x, y);
      }
      ctx.stroke(); bCtx.stroke();
    }
    const map = new T.CanvasTexture(c); map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(7, 6);
    map.anisotropy = 4;
    const bumpMap = new T.CanvasTexture(b);
    bumpMap.wrapS = bumpMap.wrapT = T.RepeatWrapping; bumpMap.repeat.set(7, 6);
    bumpMap.anisotropy = 4;
    return { map, bumpMap };
  };

  const makeFilthyBrokenTileTex = (repX: number, repY: number) => {
    const sz = 512;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const b = document.createElement('canvas'); b.width = sz; b.height = sz;
    const ctx = c.getContext('2d')!;
    const bCtx = b.getContext('2d')!;
    const n = 4, step = sz / n;

    bCtx.fillStyle = '#a0a0a0'; bCtx.fillRect(0, 0, sz, sz);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const idx = y * n + x;
        const missing = pr(idx * 19 + 5) < 0.22;
        if (missing) {
          // Chipped / missing tile showing rough dirty mortar base
          ctx.fillStyle = '#22201c';
          ctx.fillRect(x * step, y * step, step, step);
          bCtx.fillStyle = '#383838';
          bCtx.fillRect(x * step + 4, y * step + 4, step - 8, step - 8);
        } else {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#49473f' : '#202623';
          ctx.fillRect(x * step, y * step, step, step);
        }
        ctx.strokeStyle = 'rgba(6,8,7,0.72)'; ctx.lineWidth = 2.5;
        ctx.strokeRect(x * step, y * step, step, step);
        bCtx.strokeStyle = '#383838'; bCtx.lineWidth = 2.5;
        bCtx.strokeRect(x * step, y * step, step, step);

        // Diagonal hairline fractures across tiles
        if (pr(idx * 29 + 7) < 0.6) {
          ctx.strokeStyle = 'rgba(8,10,9,0.72)'; ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x * step + pr(idx + 1) * step, y * step);
          ctx.lineTo(x * step + pr(idx + 2) * step, y * step + step * 0.55);
          ctx.lineTo(x * step + pr(idx + 3) * step, y * step + step);
          ctx.stroke();
        }
      }
    }
    // Dirt patches, grime footprints & mildew spots
    for (let i = 0; i < 480; i++) {
      const gx = pr(i * 43) * sz, gy = pr(i * 71) * sz;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(12,14,11,0.34)' : 'rgba(62,56,44,0.22)';
      ctx.fillRect(gx, gy, 5 + pr(i * 9) * 18, 4 + pr(i * 15) * 16);
    }

    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(repX, repY);
    const bumpMap = new T.CanvasTexture(b);
    bumpMap.wrapS = bumpMap.wrapT = T.RepeatWrapping;
    bumpMap.repeat.set(repX, repY);
    return { map, bumpMap };
  };

  const makeWeatheredWoodTex = (dark = false, repX = 1, repY = 1) => {
    const sz = 256;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const b = document.createElement('canvas'); b.width = sz; b.height = sz;
    const ctx = c.getContext('2d')!;
    const bCtx = b.getContext('2d')!;

    ctx.fillStyle = dark ? '#2a1d14' : '#4a3524';
    ctx.fillRect(0, 0, sz, sz);
    bCtx.fillStyle = '#808080'; bCtx.fillRect(0, 0, sz, sz);

    // Horizontal wood plank joints & rich fibrous grain streaks
    for (let y = 0; y < sz; y += 64) {
      ctx.fillStyle = 'rgba(10,7,4,0.75)'; ctx.fillRect(0, y, sz, 3);
      bCtx.fillStyle = '#252525'; bCtx.fillRect(0, y, sz, 3);
    }
    for (let i = 0; i < 240; i++) {
      const y = pr(i * 17) * sz;
      const len = 35 + pr(i * 31) * 160;
      const x = pr(i * 47) * sz;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(18,11,6,0.34)' : 'rgba(128,96,64,0.18)';
      ctx.fillRect(x, y, len, 2 + (i % 3));
      bCtx.fillStyle = i % 2 === 0 ? 'rgba(55,55,55,0.35)' : 'rgba(170,170,170,0.22)';
      bCtx.fillRect(x, y, len, 2);
    }
    // Scratches, ink/dirt stains & knots
    for (let k = 0; k < 14; k++) {
      const kx = pr(k * 73) * sz, ky = pr(k * 89) * sz;
      ctx.fillStyle = 'rgba(12,8,5,0.55)';
      ctx.beginPath(); ctx.ellipse(kx, ky, 9, 4, pr(k) * 0.6, 0, Math.PI * 2); ctx.fill();
    }
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(repX, repY);
    const bumpMap = new T.CanvasTexture(b);
    bumpMap.wrapS = bumpMap.wrapT = T.RepeatWrapping; bumpMap.repeat.set(repX, repY);
    return { map, bumpMap };
  };

  const makeRustedMetalTex = (isCabinet = false) => {
    const sz = 256;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const b = document.createElement('canvas'); b.width = sz; b.height = sz;
    const ctx = c.getContext('2d')!;
    const bCtx = b.getContext('2d')!;

    ctx.fillStyle = '#2c343b'; ctx.fillRect(0, 0, sz, sz);
    bCtx.fillStyle = '#828282'; bCtx.fillRect(0, 0, sz, sz);

    // Locker doors / Filing cabinet drawer outlines + louver air vents
    const cols = isCabinet ? 1 : 3;
    const rows = isCabinet ? 4 : 1;
    const cw = sz / cols, rh = sz / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const dx = col * cw + 6, dy = r * rh + 6, dw = cw - 12, dh = rh - 12;
        ctx.strokeStyle = '#0e1317'; ctx.lineWidth = 4; ctx.strokeRect(dx, dy, dw, dh);
        bCtx.strokeStyle = '#222222'; bCtx.lineWidth = 4; bCtx.strokeRect(dx, dy, dw, dh);
        if (isCabinet) {
          ctx.fillStyle = '#5c4b3b'; ctx.fillRect(dx + dw * 0.36, dy + dh * 0.42, dw * 0.28, 7);
          ctx.fillStyle = '#cbd5e1'; ctx.fillRect(dx + dw * 0.40, dy + dh * 0.20, dw * 0.20, 10);
        } else {
          for (let lv = 0; lv < 5; lv++) {
            ctx.fillStyle = '#0c1014'; ctx.fillRect(dx + 12, dy + 22 + lv * 10, dw - 24, 4);
            bCtx.fillStyle = '#181818'; bCtx.fillRect(dx + 12, dy + 22 + lv * 10, dw - 24, 4);
          }
          ctx.fillStyle = '#593b25'; ctx.fillRect(dx + dw - 14, dy + dh * 0.48, 6, 16);
        }
      }
    }
    // Rust oxidation & grime blotches
    for (let i = 0; i < 180; i++) {
      const rx = pr(i * 37) * sz, ry = pr(i * 61) * sz;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(92,43,22,0.34)' : 'rgba(15,18,20,0.28)';
      ctx.fillRect(rx, ry, 4 + pr(i * 7) * 18, 5 + pr(i * 11) * 14);
    }
    const map = new T.CanvasTexture(c); map.encoding = T.sRGBEncoding;
    const bumpMap = new T.CanvasTexture(b);
    return { map, bumpMap };
  };

  const makeBookshelfTex = () => {
    const sz = 256;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#1b140f'; ctx.fillRect(0, 0, sz, sz);
    const spinePalette = ['#4b2820', '#2b3a30', '#3d3321', '#282d3a', '#44352a', '#241f1c'];
    for (let row = 0; row < 4; row++) {
      const sy = row * 64;
      ctx.fillStyle = '#362418'; ctx.fillRect(0, sy + 56, sz, 8);
      let bx = 6;
      while (bx < sz - 14) {
        const bw = 9 + Math.floor(pr(row * 100 + bx) * 12);
        const bh = 38 + Math.floor(pr(row * 100 + bx + 1) * 16);
        if (pr(bx * 7 + row) > 0.16) {
          ctx.fillStyle = spinePalette[Math.floor(pr(bx + row * 19) * spinePalette.length)];
          ctx.fillRect(bx, sy + 56 - bh, bw - 1, bh);
          ctx.fillStyle = 'rgba(200,180,140,0.25)';
          ctx.fillRect(bx + 1, sy + 60 - bh, bw - 3, 4);
        }
        bx += bw + 1;
      }
    }
    const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding;
    return tex;
  };

  const makeDirtyBedTex = () => {
    const sz = 256;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#757161'; ctx.fillRect(0, 0, sz, sz);
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(54,46,32,0.28)' : 'rgba(22,26,20,0.22)';
      ctx.fillRect(pr(i * 19) * sz, pr(i * 43) * sz, 10 + pr(i) * 28, 8 + pr(i * 3) * 24);
    }
    ctx.fillStyle = '#5c584a'; ctx.fillRect(28, 12, sz - 56, 48);
    const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding;
    return tex;
  };

  const makeDullWhiteFenceTex = (repX: number, repY: number) => {
    const sz = 256, c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#8b8e84'; ctx.fillRect(0, 0, sz, sz);
    for (let i = 0; i < 380; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(26,32,24,0.22)' : 'rgba(210,212,202,0.09)';
      ctx.fillRect((i * 61) % sz, (i * 107) % sz, 4 + (i % 9), 5 + (i % 14));
    }
    const moss = ctx.createLinearGradient(0, sz * 0.45, 0, sz);
    moss.addColorStop(0, 'rgba(22,34,20,0)');
    moss.addColorStop(1, 'rgba(18,30,17,0.68)');
    ctx.fillStyle = moss; ctx.fillRect(0, sz * 0.45, sz, sz * 0.55);
    const tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(repX, repY);
    return tex;
  };

  const makeSignBoardMat = (text: string, bgHex = '#101512', borderHex = '#475569', fgHex = '#cbd5e1', fontPx = 30) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 96;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = bgHex; ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = borderHex; ctx.lineWidth = 6; ctx.strokeRect(6, 6, 500, 84);
    ctx.fillStyle = fgHex; ctx.font = `bold ${fontPx}px sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(text, 256, 60);
    const tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding;
    return new T.MeshBasicMaterial({ map: tex });
  };

  // Materials with real bump + grime + zero bright IBL bleed indoors (`envMapIntensity: 0.12`)
  const extLongPbr = makeAbandonedPlasterTex(false, 10, 2);
  const extWingPbr = makeAbandonedPlasterTex(false, 6, 2);
  const intCorrPbr = makeAbandonedPlasterTex(true, 10, 1);
  const intRoomPbr = makeAbandonedPlasterTex(true, 3, 1);
  const tileMainPbr = makeFilthyBrokenTileTex(28, 8);
  const tileWingPbr = makeFilthyBrokenTileTex(8, 10);
  const tileUpperPbr = makeFilthyBrokenTileTex(22, 6);
  const semiPorchPbr = makeFilthyBrokenTileTex(6, 6);
  const woodLightPbr = makeWeatheredWoodTex(false, 1, 1);
  const woodDarkPbr = makeWeatheredWoodTex(true, 2, 1);
  const lockerPbr = makeRustedMetalTex(false);
  const cabPbr = makeRustedMetalTex(true);

  const extWallLongMat = new T.MeshStandardMaterial({ map: extLongPbr.map, bumpMap: extLongPbr.bumpMap, bumpScale: 0.04, color: 0x868a80, roughness: 0.98, envMapIntensity: 0.02 });
  const extWallWingMat = new T.MeshStandardMaterial({ map: extWingPbr.map, bumpMap: extWingPbr.bumpMap, bumpScale: 0.04, color: 0x868a80, roughness: 0.98, envMapIntensity: 0.02 });
  const intCorridorMat = new T.MeshStandardMaterial({ map: intCorrPbr.map, bumpMap: intCorrPbr.bumpMap, bumpScale: 0.05, roughness: 0.97, envMapIntensity: 0.01 });
  const intRoomMat = new T.MeshStandardMaterial({ map: intRoomPbr.map, bumpMap: intRoomPbr.bumpMap, bumpScale: 0.05, roughness: 0.97, envMapIntensity: 0.01 });
  const mainFloorMat = new T.MeshStandardMaterial({ map: tileMainPbr.map, bumpMap: tileMainPbr.bumpMap, bumpScale: 0.014, roughness: 0.90, envMapIntensity: 0.02 });
  const wingFloorMat = new T.MeshStandardMaterial({ map: tileWingPbr.map, bumpMap: tileWingPbr.bumpMap, bumpScale: 0.014, roughness: 0.90, envMapIntensity: 0.02 });
  const upperFloorMat = new T.MeshStandardMaterial({ map: tileUpperPbr.map, bumpMap: tileUpperPbr.bumpMap, bumpScale: 0.014, roughness: 0.92, envMapIntensity: 0.01 });
  const semiPorchMat = new T.MeshStandardMaterial({ map: semiPorchPbr.map, bumpMap: semiPorchPbr.bumpMap, bumpScale: 0.014, roughness: 0.92, envMapIntensity: 0.02 });
  const makePlinthStoneMat = (repX: number, repY: number) => {
    const src = mats.expStoneWellMat;
    if (!src) return new T.MeshStandardMaterial({ color: 0x454942, roughness: 0.97 });
    const m = src.clone();
    m.color.setHex(0x4a4e46);
    m.envMapIntensity = 0.02;
    if (src.map) { m.map = src.map.clone(); m.map.repeat.set(repX, repY); m.map.needsUpdate = true; }
    if (src.normalMap) { m.normalMap = src.normalMap.clone(); m.normalMap.repeat.set(repX, repY); m.normalMap.needsUpdate = true; }
    return m;
  };
  const schoolPlinthMat = makePlinthStoneMat(20, 1.2);
  const semiPlinthMat = makePlinthStoneMat(10, 1.0);
  const agedTrimMat = new T.MeshStandardMaterial({ map: extWingPbr.map, color: 0x45463e, roughness: 0.95, envMapIntensity: 0.02 });
  const dullFenceMat = new T.MeshStandardMaterial({ map: makeDullWhiteFenceTex(1, 1), color: 0x5c5e57, roughness: 0.96, envMapIntensity: 0.02 });
  const ceilingPlasterMat = new T.MeshStandardMaterial({ map: intRoomPbr.map, color: 0x242420, roughness: 0.97, envMapIntensity: 0.01 });
  const mossScarMat = new T.MeshStandardMaterial({ map: makeWallScarTex(true), transparent: true, depthWrite: false, roughness: 0.96, side: T.DoubleSide });
  const crackScarMat = new T.MeshStandardMaterial({ map: makeWallScarTex(false), transparent: true, depthWrite: false, roughness: 0.96, side: T.DoubleSide });
  const yardPbr = makeCrackedCourtyardTex();
  const crackedYardMat = new T.MeshStandardMaterial({ map: yardPbr.map, bumpMap: yardPbr.bumpMap, bumpScale: 0.016, roughness: 0.98, envMapIntensity: 0.02 });
  const cardboardMat = new T.MeshStandardMaterial({ map: woodLightPbr.map, color: 0x3b2f24, roughness: 0.96, envMapIntensity: 0.02 });
  const schoolWeedMat = mats.grassTuftMat ? mats.grassTuftMat.clone() : new T.MeshStandardMaterial({ color: 0x242b1a, roughness: 0.99 });
  schoolWeedMat.color.setHex(0x28301e); schoolWeedMat.roughness = 0.99; schoolWeedMat.envMapIntensity = 0.004;
  const schoolShrubMat = mats.pineCrownLeafMat ? mats.pineCrownLeafMat.clone() : new T.MeshStandardMaterial({ color: 0x1a2216, roughness: 0.99 });
  schoolShrubMat.color.setHex(0x1b2317); schoolShrubMat.roughness = 0.99; schoolShrubMat.envMapIntensity = 0.004;
  const schoolRockMat = mats.rockMat ? mats.rockMat.clone() : new T.MeshStandardMaterial({ color: 0x161915, roughness: 0.99 });
  schoolRockMat.color.setHex(0x171a16); schoolRockMat.roughness = 0.99; schoolRockMat.envMapIntensity = 0.01;
  const darkWoodMat = new T.MeshStandardMaterial({ map: woodDarkPbr.map, bumpMap: woodDarkPbr.bumpMap, bumpScale: 0.03, color: 0x766c62, roughness: 0.90, envMapIntensity: 0.05 });
  const propWoodMat = new T.MeshStandardMaterial({ map: woodLightPbr.map, bumpMap: woodLightPbr.bumpMap, bumpScale: 0.035, color: 0x847a6e, roughness: 0.88, envMapIntensity: 0.06 });
  const metalLockerMat = new T.MeshStandardMaterial({ map: lockerPbr.map, bumpMap: lockerPbr.bumpMap, bumpScale: 0.03, roughness: 0.72, metalness: 0.45, envMapIntensity: 0.15 });
  const cabinetMat = new T.MeshStandardMaterial({ map: cabPbr.map, bumpMap: cabPbr.bumpMap, bumpScale: 0.03, roughness: 0.70, metalness: 0.45, envMapIntensity: 0.15 });
  const shelfMat = new T.MeshStandardMaterial({ map: makeBookshelfTex(), roughness: 0.90, envMapIntensity: 0.08 });
  const dirtyBedMat = new T.MeshStandardMaterial({ map: makeDirtyBedTex(), roughness: 0.94, envMapIntensity: 0.08 });
  const vineMat = new T.MeshStandardMaterial({ color: 0x162618, roughness: 0.96 });
  const chalkMat = new T.MeshStandardMaterial({ color: 0x0f1d16, roughness: 0.94, envMapIntensity: 0.05 });
  const paperMat = new T.MeshStandardMaterial({ color: 0x8f8872, roughness: 0.95, envMapIntensity: 0.06 });

  // Streetlamps along campus road
  buildStreetLampRow(sectorGrp, frames, 0.18, 0.82, 14, 0);

  // 2 Teacher Colonial Houses along road far from campus
  for (const cfg of [
    { u: 0.23, side: -1, label: 'RUMAH DINAS GURU' },
    { u: 0.78, side: -1, label: 'PERUMAHAN KEPSEK' }
  ]) {
    const f = frames[Math.floor(cfg.u * (frames.length - 1))];
    const hx = f.x + f.rx * (f.halfW + 20.5) * cfg.side;
    const hz = f.z + f.rz * (f.halfW + 20.5) * cfg.side;
    const rot = f.heading + (cfg.side > 0 ? -Math.PI / 2 : Math.PI / 2);
    buildColonialHouse(sectorGrp, hx, hz, rot, {
      w: 22.0, d: 18.6, h: 4.25,
      signLabel: cfg.label,
      hideLabel: `Dalam ${cfg.label}`
    });
  }

  // =========================================================================
  // MAIN CAMPUS: MONUMENTAL 2-STORY U-SHAPED ABANDONED SCHOOL (SMA HINDIA 1938)
  // =========================================================================
  const a = EXPLORE_ANCHORS.sekolahTua;
  const { g, rotY } = createZoneBase(a, 78, sectorGrp);
  const cosR = Math.cos(rotY), sinR = Math.sin(rotY);

  g.updateMatrixWorld(true);
  const campusBaseY = g.position.y;
  const localToWorldXZ = (lx: number, lz: number): [number, number] => [
    g.position.x + lx * cosR + lz * sinR,
    g.position.z - lx * sinR + lz * cosR
  ];
  const worldToLocalXZ = (wx: number, wz: number): [number, number] => {
    const dx = wx - g.position.x, dz = wz - g.position.z;
    return [dx * cosR - dz * sinR, dx * sinR + dz * cosR];
  };

  const yardPad = new T.Mesh(new T.BoxGeometry(64, 0.22, 54), crackedYardMat);
  yardPad.position.set(0, 0.11, 3.0); yardPad.receiveShadow = true; g.add(yardPad);

  // 1. SHORT SCALLOPED DULL-WHITE CURTAIN FENCE ("tembok pendek tirai melengkung putih kusam")
  const gateZ = 30.0;
  const backFenceZ = -24.5;
  const fenceSpanX = 33.2;

  for (const px of [-3.9, 3.9]) {
    const pil = new T.Mesh(new T.BoxGeometry(1.45, 4.4, 1.45), dullFenceMat);
    pil.position.set(px, 2.2, gateZ); pil.castShadow = true; g.add(pil);
    const cap = new T.Mesh(new T.BoxGeometry(1.75, 0.36, 1.75), agedTrimMat);
    cap.position.set(px, 4.55, gateZ); g.add(cap);
    const lamp = new T.Mesh(new T.SphereGeometry(0.18, 8, 8), new T.MeshBasicMaterial({ color: 0x524938 }));
    lamp.position.set(px, 4.9, gateZ); g.add(lamp);
    addWorldWallCollider(g, px, gateZ, rotY, 0.85, 0.85, 'sekolah-gate-pillar');
  }
  for (const side of [-1, 1]) {
    const wing = new T.Group();
    wing.position.set(side * 3.15, 1.65, gateZ);
    wing.rotation.y = side * -0.82;
    const barTop = new T.Mesh(new T.BoxGeometry(3.0, 0.12, 0.08), mats.ironRustMat);
    barTop.position.set(-side * 1.5, 1.35, 0); wing.add(barTop);
    const barBot = new T.Mesh(new T.BoxGeometry(3.0, 0.15, 0.08), mats.ironRustMat);
    barBot.position.set(-side * 1.5, -1.35, 0); wing.add(barBot);
    for (let bi = 0; bi < 8; bi++) {
      const sp = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 2.9, 6), mats.ironRustMat);
      sp.position.set(-side * (0.25 + bi * 0.36), 0, 0); wing.add(sp);
    }
    g.add(wing);
  }
  const gateSign = new T.Mesh(new T.BoxGeometry(8.6, 1.05, 0.14), makeSignBoardMat('SMA KOLONIAL HINDIA • 1938', '#111613', '#64748b', '#cbd5e1', 28));
  gateSign.position.set(0, 4.85, gateZ); g.add(gateSign);

  // Scalloped curtain fence geometry & instanced bays + piers
  const bayShape = new T.Shape();
  bayShape.moveTo(-2.0, 0);
  bayShape.lineTo(2.0, 0);
  bayShape.lineTo(2.0, 1.48);
  bayShape.quadraticCurveTo(0, 0.72, -2.0, 1.48);
  bayShape.closePath();
  const bayGeo = new T.ExtrudeGeometry(bayShape, { depth: 0.28, bevelEnabled: false, curveSegments: 10 });
  bayGeo.translate(0, 0, -0.14);

  const bayCapGeo = new T.BoxGeometry(0.46, 1.72, 0.46);
  const bayPlacements: Array<{ x: number; z: number; ry: number }> = [];
  const pierPlacements: Array<{ x: number; z: number }> = [];

  const pushFenceRun = (x1: number, z1: number, x2: number, z2: number, tag: string) => {
    const dx = x2 - x1, dz = z2 - z1;
    const dist = Math.hypot(dx, dz);
    const segs = Math.max(1, Math.round(dist / 4.0));
    const ry = Math.atan2(-dz, dx);
    for (let i = 0; i < segs; i++) {
      bayPlacements.push({ x: x1 + dx * ((i + 0.5) / segs), z: z1 + dz * ((i + 0.5) / segs), ry });
      pierPlacements.push({ x: x1 + dx * (i / segs), z: z1 + dz * (i / segs) });
    }
    pierPlacements.push({ x: x2, z: z2 });
    addWorldWallCollider(g, (x1 + x2) * 0.5, (z1 + z2) * 0.5, rotY, Math.max(0.38, Math.abs(dx) * 0.5), Math.max(0.38, Math.abs(dz) * 0.5), tag);
  };

  pushFenceRun(-fenceSpanX, gateZ, -4.4, gateZ, 'sekolah-fence-front-l');
  pushFenceRun(4.4, gateZ, fenceSpanX, gateZ, 'sekolah-fence-front-r');
  pushFenceRun(-fenceSpanX, backFenceZ, -fenceSpanX, gateZ, 'sekolah-fence-left');
  pushFenceRun(fenceSpanX, backFenceZ, fenceSpanX, gateZ, 'sekolah-fence-right');
  pushFenceRun(-fenceSpanX, backFenceZ, fenceSpanX, backFenceZ, 'sekolah-fence-back');

  const bayInst = new T.InstancedMesh(bayGeo, dullFenceMat, bayPlacements.length);
  const pierInst = new T.InstancedMesh(bayCapGeo, dullFenceMat, pierPlacements.length);
  const dumF = new T.Object3D();
  bayPlacements.forEach((bp, idx) => {
    dumF.position.set(bp.x, 0.05, bp.z); dumF.rotation.set(0, bp.ry, 0); dumF.updateMatrix();
    bayInst.setMatrixAt(idx, dumF.matrix);
  });
  bayInst.instanceMatrix.needsUpdate = true;
  bayInst.castShadow = true; bayInst.receiveShadow = true; g.add(bayInst);

  pierPlacements.forEach((pp, idx) => {
    dumF.position.set(pp.x, 0.90, pp.z); dumF.rotation.set(0, 0, 0); dumF.updateMatrix();
    pierInst.setMatrixAt(idx, dumF.matrix);
  });
  pierInst.instanceMatrix.needsUpdate = true;
  pierInst.castShadow = true; g.add(pierInst);

  // Weathered Gate Information Plaque (replaces NPC guard)
  const gatePlaque = new T.Mesh(new T.BoxGeometry(2.2, 1.35, 0.14), makeSignBoardMat('TERLARANG MASUK • TUTUP 1989', '#1e1612', '#78350f', '#fde68a', 20));
  gatePlaque.position.set(-6.0, 1.55, gateZ - 0.8); gatePlaque.rotation.y = 0.35; g.add(gatePlaque);
  const fpBase = new T.Mesh(new T.CylinderGeometry(1.1, 1.4, 0.45, 8), agedTrimMat);
  fpBase.position.set(0, 0.34, 15.5); g.add(fpBase);
  const fpPole = new T.Mesh(new T.CylinderGeometry(0.06, 0.11, 14.5, 8), mats.ironRustMat);
  fpPole.position.set(0, 7.6, 15.5); g.add(fpPole);
  const fpW = expPt(g, 0, 0, 15.5);
  registerWalkBox(fpW.x, fpW.z, rotY, 1.2, 1.2, 'sekolah-flagpole', true, false);

  // 2. MONUMENTAL 2-STORY U-SHAPED ARCHITECTURAL SHELL
  const mainZ = -14.0;
  const plinthH = 0.52;
  const floorH = 4.65;
  const upperH = 4.55;
  const totalH = floorH + upperH; // 9.20m
  const floor2Y = plinthH + floorH; // 5.17m
  const f1MaxWorld = campusBaseY + plinthH + floorH - 0.40;
  const f2MinWorld = campusBaseY + floor2Y - 0.65;
  const f2MaxWorld = campusBaseY + plinthH + totalH + 2.0;

  // Filthy Ground Floors
  const floorMain = new T.Mesh(new T.PlaneGeometry(64.2, 16.0), mainFloorMat);
  floorMain.rotation.x = -Math.PI / 2; floorMain.position.set(0, plinthH + 0.04, mainZ - 0.7); g.add(floorMain);
  for (const side of [-1, 1]) {
    const wingFloor = new T.Mesh(new T.PlaneGeometry(14.6, 18.4), wingFloorMat);
    wingFloor.rotation.x = -Math.PI / 2; wingFloor.position.set(side * 24.75, plinthH + 0.04, mainZ + 16.35); g.add(wingFloor);
  }
  const schoolBasePad = new T.Mesh(new T.BoxGeometry(64.8, plinthH, 16.4), schoolPlinthMat);
  schoolBasePad.position.set(0, plinthH * 0.5, mainZ - 0.7); g.add(schoolBasePad);

  // Grand Semicircular Central Entrance Rotunda (wide open gaps between all pillars!)
  const semiPad = new T.Mesh(new T.CylinderGeometry(7.9, 8.4, plinthH, 20, 1, false, -Math.PI * 0.5, Math.PI), semiPlinthMat);
  semiPad.position.set(0, plinthH * 0.5, mainZ + 7.2); g.add(semiPad);
  const semiPorchFloor = new T.Mesh(new T.CylinderGeometry(7.92, 7.92, 0.04, 24, 1, false, -Math.PI * 0.5, Math.PI), semiPorchMat);
  semiPorchFloor.position.set(0, plinthH + 0.02, mainZ + 7.2); semiPorchFloor.receiveShadow = true; g.add(semiPorchFloor);
  const semiCanopy = new T.Mesh(new T.CylinderGeometry(8.2, 8.2, 0.40, 20, 1, false, -Math.PI * 0.5, Math.PI), agedTrimMat);
  semiCanopy.position.set(0, plinthH + floorH + 0.15, mainZ + 7.2); g.add(semiCanopy);
  const semiUpperBalcony = new T.Mesh(new T.CylinderGeometry(7.8, 7.8, 1.12, 20, 1, false, -Math.PI * 0.5, Math.PI), extWallWingMat);
  semiUpperBalcony.position.set(0, plinthH + floorH + 0.9, mainZ + 7.2); g.add(semiUpperBalcony);
  for (let ai = -3; ai <= 3; ai++) {
    const ang = ai * 0.42;
    const px = Math.sin(ang) * 7.25, pz = mainZ + 7.2 + Math.cos(ang) * 7.25;
    const col = new T.Mesh(new T.CylinderGeometry(0.24, 0.28, floorH, 10), agedTrimMat);
    col.position.set(px, plinthH + floorH * 0.5, pz); col.castShadow = true; g.add(col);
    const pw = expPt(g, px, 0, pz);
    registerWalkBox(pw.x, pw.z, rotY, 0.24, 0.24, 'sekolah-porch-pillar', false, false);
  }
  for (const vx of [-5.2, -3.5, 3.8, 5.4]) {
    const vine = new T.Mesh(new T.BoxGeometry(0.65, 2.8, 0.25), vineMat);
    vine.position.set(vx, plinthH + floorH - 0.9, mainZ + 13.6); g.add(vine);
  }

  const wingGlassMat = new T.MeshStandardMaterial({ color: 0x05090c, roughness: 0.38, metalness: 0.2, envMapIntensity: 0.04 });

  // Squared proportionate colonial multi-pane window helper flush inside 0.55m walls
  const addDetailedWindow = (wx: number, wy: number, wz: number, rotAngleY: number) => {
    const wg = new T.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotAngleY;
    const outerFrame = new T.Mesh(new T.BoxGeometry(1.68, 2.15, 0.58), agedTrimMat);
    wg.add(outerFrame);
    const glass = new T.Mesh(new T.BoxGeometry(1.36, 1.82, 0.62), wingGlassMat);
    wg.add(glass);
    for (const mx of [-0.34, 0.34]) {
      const m = new T.Mesh(new T.BoxGeometry(0.06, 1.82, 0.65), darkWoodMat);
      m.position.x = mx; wg.add(m);
    }
    for (const my of [-0.34, 0.34]) {
      const m = new T.Mesh(new T.BoxGeometry(1.36, 0.06, 0.65), darkWoodMat);
      m.position.y = my; wg.add(m);
    }
    const sill = new T.Mesh(new T.BoxGeometry(1.86, 0.14, 0.72), agedTrimMat);
    sill.position.y = -1.10; wg.add(sill);
    g.add(wg);
  };

  // Helper to build a solid wall with collider
  const addSchoolWall = (
    lx: number, lz: number, wx: number, wz: number, h: number, yBase: number,
    mat: any, tag: string, minY = -999, maxY = 999
  ) => {
    const mesh = new T.Mesh(new T.BoxGeometry(wx, h, wz), mat);
    mesh.position.set(lx, yBase + h * 0.5, lz);
    mesh.castShadow = true; mesh.receiveShadow = true;
    g.add(mesh);
    addWorldWallCollider(g, lx, lz, rotY, Math.max(0.32, wx * 0.5), Math.max(0.32, wz * 0.5), tag, minY, maxY, false);
  };

  // Grounded Doorway Helper: full-height timber jambs + header flush to ceiling + open creaking wood door slab!
  const addGroundedDoorway = (
    lx: number, lz: number, yBase: number, storyH: number, width: number,
    doorLabel: string, rotAngleY = 0
  ) => {
    const dg = new T.Group();
    dg.position.set(lx, yBase, lz);
    dg.rotation.y = rotAngleY;
    const doorH = 2.95;
    const hdrH = Math.max(0.3, storyH - doorH);
    // Floor-to-ceiling timber jambs on both sides
    for (const sx of [-width * 0.5 - 0.08, width * 0.5 + 0.08]) {
      const jamb = new T.Mesh(new T.BoxGeometry(0.18, storyH, 0.44), darkWoodMat);
      jamb.position.set(sx, storyH * 0.5, 0); dg.add(jamb);
    }
    // Solid upper header wall segment flush to ceiling (zero floating gap!)
    const hdr = new T.Mesh(new T.BoxGeometry(width + 0.34, hdrH, 0.40), intRoomMat);
    hdr.position.set(0, doorH + hdrH * 0.5, 0); dg.add(hdr);
    // Textured half-open wooden door leaf hinged on left jamb
    const leafPivot = new T.Group();
    leafPivot.position.set(-width * 0.48, 0, 0);
    leafPivot.rotation.y = 0.72;
    const leaf = new T.Mesh(new T.BoxGeometry(width * 0.52, doorH - 0.06, 0.08), propWoodMat);
    leaf.position.set(width * 0.26, doorH * 0.5, 0); leafPivot.add(leaf);
    dg.add(leafPivot);
    // Room plaque mounted directly on the solid header
    const sign = new T.Mesh(new T.BoxGeometry(Math.min(2.4, width * 0.9), 0.38, 0.08), makeSignBoardMat(doorLabel, '#0c120f', '#475569', '#fde68a', 24));
    sign.position.set(0, doorH + 0.28, -0.22); dg.add(sign);
    const signBack = sign.clone();
    signBack.position.z = 0.22; dg.add(signBack);
    g.add(dg);
  };

  // SEALED OUTER SHELL WALLS (ZERO MISSING CORNERS!)
  // Back exterior wall (full U-width 64m, full 2-story height)
  addSchoolWall(0, mainZ - 8.6, 64.0, 0.55, totalH, plinthH, extWallLongMat, 'sekolah-back-wall');
  // FULL LEFT & RIGHT EXTERIOR SIDE WALLS from mainZ - 8.6 ALL THE WAY to mainZ + 25.5 (34.1m continuous!)
  for (const side of [-1, 1]) {
    addSchoolWall(side * 32.0, mainZ + 8.45, 0.55, 34.1, totalH, plinthH, extWallWingMat, 'sekolah-side-outer-full');
  }
  // Main front wall Floor 1 (leaving 5.2m wide Grand Atrium doorway at x ∈ [-2.6, +2.6])
  for (const side of [-1, 1]) {
    addSchoolWall(side * 17.3, mainZ + 7.2, 29.4, 0.55, floorH, plinthH, extWallLongMat, 'sekolah-front-wall-f1', -999, f1MaxWorld);
  }
  // Main front doorway upper spandrel & Floor 2 Overlook Front Wall
  const frontOverDoor = new T.Mesh(new T.BoxGeometry(5.4, upperH + 1.15, 0.56), extWallLongMat);
  frontOverDoor.position.set(0, plinthH + floorH + upperH * 0.5 - 0.55, mainZ + 7.2); g.add(frontOverDoor);
  const archHeader = new T.Mesh(new T.BoxGeometry(5.8, 0.65, 0.68), agedTrimMat);
  archHeader.position.set(0, plinthH + floorH - 0.85, mainZ + 7.2); g.add(archHeader);

  // Exterior Horizontal Cornices & Strictly-Exterior Pilasters (mounted outside facade z=mainZ+7.55 so never block indoor hallways!)
  for (const cy of [plinthH + floorH + 0.04, plinthH + totalH - 0.12]) {
    const corn = new T.Mesh(new T.BoxGeometry(64.8, 0.28, 0.68), agedTrimMat);
    corn.position.set(0, cy, mainZ + 7.30); g.add(corn);
  }
  for (let px = -31.5; px <= 31.5; px += 9.0) {
    const pil = new T.Mesh(new T.BoxGeometry(0.55, totalH, 0.28), agedTrimMat);
    pil.position.set(px, plinthH + totalH * 0.5, mainZ + 7.56); g.add(pil);
  }
  const centerPavilion = new T.Mesh(new T.BoxGeometry(22.0, 2.5, 17.5), extWallWingMat);
  centerPavilion.position.set(0, plinthH + totalH + 1.15, mainZ - 0.6); g.add(centerPavilion);
  const centerCrown = new T.Mesh(new T.ConeGeometry(15.2, 4.2, 4), mats.expRoofSlateMat);
  centerCrown.position.set(0, plinthH + totalH + 4.1, mainZ - 0.6); centerCrown.rotation.y = Math.PI / 4; g.add(centerCrown);
  const mainRoof = new T.Mesh(new T.BoxGeometry(66.6, 0.58, 18.2), mats.expRoofMat);
  mainRoof.position.set(0, plinthH + totalH + 0.25, mainZ - 0.7); g.add(mainRoof);

  // Squared Colonial Facade Windows across Main Building (skip windows near ±25.5 doorways on Floor 2!)
  for (let wx = -27.5; wx <= 27.5; wx += 4.6) {
    if (Math.abs(wx) < 3.6) continue;
    addDetailedWindow(wx, plinthH + 2.25, mainZ + 7.2, 0);
    if (Math.abs(Math.abs(wx) - 25.5) > 2.8) {
      addDetailedWindow(wx, plinthH + floorH + 2.25, mainZ + 7.2, 0);
    }
  }

  // Symmetrical 2-Story Wings (closed seamlessly from mainZ + 7.2 to mainZ + 25.5!)
  for (const side of [-1, 1]) {
    const cx = side * 24.75;
    addSchoolWall(cx, mainZ + 25.5, 14.6, 0.55, totalH, plinthH, extWallWingMat, 'sekolah-wing-end');

    // Ground Floor inner courtyard wing wall (mainZ + 7.2 .. +13.0 and mainZ + 16.1 .. +25.5, leaving 3.1m doorway at mainZ + 14.5)
    addSchoolWall(side * 17.5, mainZ + 10.1, 0.55, 5.8, floorH, plinthH, extWallWingMat, 'sekolah-wing-f1-a', -999, f1MaxWorld);
    addSchoolWall(side * 17.5, mainZ + 20.8, 0.55, 9.4, floorH, plinthH, extWallWingMat, 'sekolah-wing-f1-b', -999, f1MaxWorld);
    addGroundedDoorway(side * 17.5, mainZ + 14.5, plinthH, floorH, 3.0, side < 0 ? 'KELAS XI-IPS' : 'R. PIKET', Math.PI / 2);

    // 2nd Floor inner courtyard wing wall (mainZ + 7.2 .. +25.5 solid!)
    addSchoolWall(side * 17.5, mainZ + 16.35, 0.55, 18.3, upperH, floor2Y, extWallWingMat, 'sekolah-wing-f2-inner', f2MinWorld, f2MaxWorld);

    // Courtyard Selasar Canopy + Walkable Pillars
    const selasarCanopy = new T.Mesh(new T.BoxGeometry(3.2, 0.24, 18.4), agedTrimMat);
    selasarCanopy.position.set(side * 16.0, plinthH + floorH - 0.1, mainZ + 16.2); g.add(selasarCanopy);
    for (let pz = mainZ + 8.5; pz <= mainZ + 24.5; pz += 4.0) {
      const col = new T.Mesh(new T.BoxGeometry(0.28, floorH - 0.1, 0.28), agedTrimMat);
      col.position.set(side * 14.7, plinthH + floorH * 0.5, pz); g.add(col);
      const pw = expPt(g, side * 14.7, 0, pz);
      registerWalkBox(pw.x, pw.z, rotY, 0.20, 0.20, 'sekolah-selasar-pillar', false, false);
    }

    // 2nd-Floor Wing Slab flush with Main Wing at mainZ + 7.2 (no overlap!)
    const wingFloor2Slab = new T.Mesh(new T.BoxGeometry(14.6, 0.24, 18.3), upperFloorMat);
    wingFloor2Slab.position.set(cx, floor2Y - 0.12, mainZ + 16.35); g.add(wingFloor2Slab);
    // 2nd-Floor Wing Ceiling + Roof flush at mainZ + 7.2
    const wingCeil2 = new T.Mesh(new T.BoxGeometry(14.6, 0.20, 18.4), ceilingPlasterMat);
    wingCeil2.position.set(cx, plinthH + totalH - 0.06, mainZ + 16.4); g.add(wingCeil2);
    const wRoof = new T.Mesh(new T.ConeGeometry(13.8, 3.2, 4), mats.expRoofMat);
    wRoof.position.set(cx, plinthH + totalH + 1.5, mainZ + 16.3); wRoof.rotation.y = Math.PI / 4; g.add(wRoof);

    for (let wz = mainZ + 9.2; wz <= mainZ + 22.7; wz += 4.5) {
      if (Math.abs(wz - (mainZ + 14.5)) >= 2.2) addDetailedWindow(side * 17.5, plinthH + 2.25, wz, Math.PI / 2);
      addDetailedWindow(side * 17.5, floor2Y + 2.25, wz, Math.PI / 2);
    }
    registerCarOnlyBox(g, cx, mainZ + 16.35, rotY, 7.6, 9.5, 'sekolah-wing-car-hull');
  }
  registerCarOnlyBox(g, 0, mainZ - 0.7, rotY, 32.5, 8.4, 'sekolah-main-car-hull');
  registerCarOnlyBox(g, 0, mainZ + 7.2, rotY, 7.8, 5.4, 'sekolah-porch-car-hull');

  // =========================================================================
  // 3. GRAND DOUBLE-HEIGHT ATRIUM HALL & SPLIT IMPERIAL STAIRCASE
  // =========================================================================
  for (const side of [-1, 1]) {
    const slab = new T.Mesh(new T.BoxGeometry(20.5, 0.24, 15.8), upperFloorMat);
    slab.position.set(side * 21.75, floor2Y - 0.12, mainZ - 0.7); g.add(slab);
  }
  const frontGallerySlab = new T.Mesh(new T.BoxGeometry(23.2, 0.24, 3.6), upperFloorMat);
  frontGallerySlab.position.set(0, floor2Y - 0.12, mainZ + 5.4); g.add(frontGallerySlab);
  const atriumCeil = new T.Mesh(new T.BoxGeometry(64.2, 0.20, 16.2), ceilingPlasterMat);
  atriumCeil.position.set(0, plinthH + totalH - 0.06, mainZ - 0.7); g.add(atriumCeil);
  for (let bx = -28; bx <= 28; bx += 4.6) {
    const beam = new T.Mesh(new T.BoxGeometry(0.32, 0.38, 15.4), darkWoodMat);
    beam.position.set(bx, plinthH + totalH - 0.26, mainZ - 0.7); g.add(beam);
  }
  for (const cz of [mainZ + 1.8, mainZ - 3.6]) {
    const chain = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 2.2, 6), mats.ironRustMat);
    chain.position.set(0, plinthH + totalH - 1.25, cz); g.add(chain);
    const ring = new T.Mesh(new T.TorusGeometry(1.15, 0.08, 6, 16), mats.ironRustMat);
    ring.rotation.x = Math.PI / 2; ring.position.set(0, plinthH + totalH - 2.35, cz); g.add(ring);
  }
  for (const px of [-9.4, 9.4]) {
    for (const pz of [mainZ + 4.4, mainZ - 1.2]) {
      const col = new T.Mesh(new T.CylinderGeometry(0.34, 0.42, totalH - 0.1, 12), agedTrimMat);
      col.position.set(px, plinthH + totalH * 0.5, pz); col.castShadow = true; g.add(col);
      const pw = expPt(g, px, 0, pz);
      registerWalkBox(pw.x, pw.z, rotY, 0.38, 0.38, 'sekolah-atrium-pillar', false, false);
    }
  }

  // Grand Split Imperial Staircase with Solid Masonry Skirt Walls & Handrail Balustrades (NO floating steps!)
  const mezzY = plinthH + 2.42;
  for (let st = 0; st < 11; st++) {
    const hY = plinthH + (st + 1) * 0.22;
    const stepM = new T.Mesh(new T.BoxGeometry(4.6, 0.24, 0.44), darkWoodMat);
    stepM.position.set(0, hY - 0.12, mainZ - 1.6 - st * 0.42); g.add(stepM);
    // Solid stepped support masonry underneath center flight & stepped side balustrade posts!
    const riserWall = new T.Mesh(new T.BoxGeometry(4.56, hY - plinthH, 0.42), intRoomMat);
    riserWall.position.set(0, plinthH + (hY - plinthH) * 0.5, mainZ - 1.6 - st * 0.42); g.add(riserWall);
    for (const sx of [-2.42, 2.42]) {
      const bal = new T.Mesh(new T.BoxGeometry(0.28, (hY - plinthH) + 0.92, 0.44), extWallWingMat);
      bal.position.set(sx, plinthH + ((hY - plinthH) + 0.92) * 0.5, mainZ - 1.6 - st * 0.42); g.add(bal);
      const cap = new T.Mesh(new T.BoxGeometry(0.34, 0.10, 0.46), darkWoodMat);
      cap.position.set(sx, hY + 0.95, mainZ - 1.6 - st * 0.42); g.add(cap);
    }
  }
  // Colliders for Central Staircase Side Balustrade Walls (keep player smoothly inside stair lane!)
  for (const sx of [-2.42, 2.42]) {
    addWorldWallCollider(g, sx, mainZ - 3.7, rotY, 0.20, 2.25, 'sekolah-stair-sidewall', -999, campusBaseY + mezzY + 1.0, true);
  }
  // Solid Under-Mezzanine Support Wall
  const mezzUnder = new T.Mesh(new T.BoxGeometry(11.6, mezzY - plinthH, 2.5), intRoomMat);
  mezzUnder.position.set(0, plinthH + (mezzY - plinthH) * 0.5, mainZ - 7.2); g.add(mezzUnder);
  const mezzSlab = new T.Mesh(new T.BoxGeometry(11.6, 0.28, 2.5), darkWoodMat);
  mezzSlab.position.set(0, mezzY - 0.14, mainZ - 7.2); g.add(mezzSlab);
  const emblemSign = new T.Mesh(new T.BoxGeometry(3.8, 0.72, 0.10), makeSignBoardMat('AULA UTAMA • HINDIA 1938', '#111613', '#475569', '#cbd5e1', 26));
  emblemSign.position.set(0, mezzY + 2.8, mainZ - 8.25); g.add(emblemSign);

  for (const side of [-1, 1]) {
    // Solid masonry parapet skirt beneath upper flights + front atrium balustrade
    for (let st = 0; st < 10; st++) {
      const hY = mezzY + (st + 1) * ((floor2Y - mezzY) / 10);
      const tx = side * (6.05 + st * 0.56);
      const stepM = new T.Mesh(new T.BoxGeometry(0.60, 0.24, 2.4), darkWoodMat);
      stepM.position.set(tx, hY - 0.12, mainZ - 7.2); g.add(stepM);
      const support = new T.Mesh(new T.BoxGeometry(0.58, hY - plinthH, 2.36), intRoomMat);
      support.position.set(tx, plinthH + (hY - plinthH) * 0.5, mainZ - 7.2); g.add(support);
      const frontBal = new T.Mesh(new T.BoxGeometry(0.60, (hY - plinthH) + 0.96, 0.28), extWallWingMat);
      frontBal.position.set(tx, plinthH + ((hY - plinthH) + 0.96) * 0.5, mainZ - 5.88); g.add(frontBal);
      const balCap = new T.Mesh(new T.BoxGeometry(0.62, 0.10, 0.34), darkWoodMat);
      balCap.position.set(tx, hY + 0.98, mainZ - 5.88); g.add(balCap);
    }
    // Mezzanine front parapet wall beside center stair opening
    addSchoolWall(side * 4.15, mainZ - 5.88, 3.5, 0.28, (mezzY - plinthH) + 0.98, plinthH, extWallWingMat, 'sekolah-mezz-front-wall', -999, campusBaseY + mezzY + 1.1);
    const railInner = new T.Mesh(new T.BoxGeometry(0.16, 1.02, 8.8), darkWoodMat);
    railInner.position.set(side * 11.4, floor2Y + 0.51, mainZ - 1.0); g.add(railInner);
    addWorldWallCollider(g, side * 11.4, mainZ - 1.0, rotY, 0.22, 4.4, 'sekolah-f2-rail-side', f2MinWorld, f2MaxWorld, true);
    addWorldWallCollider(g, side * 8.6, mainZ - 5.85, rotY, 2.8, 0.24, 'sekolah-f2-rail-stair', f2MinWorld, f2MaxWorld, true);
  }
  const railFront = new T.Mesh(new T.BoxGeometry(22.8, 1.02, 0.16), darkWoodMat);
  railFront.position.set(0, floor2Y + 0.51, mainZ + 3.65); g.add(railFront);
  addWorldWallCollider(g, 0, mainZ + 3.65, rotY, 11.3, 0.22, 'sekolah-f2-rail-front', f2MinWorld, f2MaxWorld, true);

  // Solid heavy reception counter with Floor 1 collider!
  const recDesk = new T.Mesh(new T.BoxGeometry(3.4, 0.96, 0.88), propWoodMat);
  recDesk.position.set(-7.6, plinthH + 0.48, mainZ + 4.4); g.add(recDesk);
  addWorldWallCollider(g, -7.6, mainZ + 4.4, rotY, 1.72, 0.46, 'sekolah-recdesk-f1', -999, f1MaxWorld, true);

  // =========================================================================
  // 4. FLOOR 1 ROOMS & CORRIDOR (GROUNDED JAMBS, DOORS, RUSTED LOCKERS, BEDS)
  // =========================================================================
  const addCorridorSegment = (
    xStart: number, xEnd: number, lz: number, h: number, yBase: number, minY: number, maxY: number, doorLabel?: string
  ) => {
    const len = xEnd - xStart;
    if (len <= 0.1) return;
    addSchoolWall((xStart + xEnd) * 0.5, lz, len, 0.36, h, yBase, intCorridorMat, 'sekolah-corridor-wall', minY, maxY);
    if (doorLabel) addGroundedDoorway(xEnd + 1.2, lz, yBase, h, 2.35, doorLabel, 0);
  };

  addCorridorSegment(-31.7, -25.7, mainZ + 1.2, floorH - 0.1, plinthH, -999, f1MaxWorld, 'R. UKS');
  addCorridorSegment(-23.3, -17.7, mainZ + 1.2, floorH - 0.1, plinthH, -999, f1MaxWorld, 'KELAS X-A');
  addCorridorSegment(-15.3, -11.5, mainZ + 1.2, floorH - 0.1, plinthH, -999, f1MaxWorld);
  addCorridorSegment(11.5, 15.3, mainZ + 1.2, floorH - 0.1, plinthH, -999, f1MaxWorld, 'R. GURU');
  addCorridorSegment(17.7, 23.3, mainZ + 1.2, floorH - 0.1, plinthH, -999, f1MaxWorld, 'TATA USAHA');
  addCorridorSegment(25.7, 31.7, mainZ + 1.2, floorH - 0.1, plinthH, -999, f1MaxWorld);

  for (const dx of [-20.0, -11.5, 11.5, 20.0]) {
    addSchoolWall(dx, mainZ - 3.6, 0.36, 9.4, floorH - 0.1, plinthH, intRoomMat, 'sekolah-room-divider-f1', -999, f1MaxWorld);
  }
  for (const lx of [-28.8, -21.2, 21.2, 28.8]) {
    const locker = new T.Mesh(new T.BoxGeometry(2.4, 2.15, 0.65), metalLockerMat);
    locker.position.set(lx, plinthH + 1.08, mainZ + 1.65); g.add(locker);
    addWorldWallCollider(g, lx, mainZ + 1.65, rotY, 1.22, 0.34, 'sekolah-locker-f1', -999, f1MaxWorld, true);
  }
  const mading = new T.Mesh(new T.BoxGeometry(2.8, 1.35, 0.12), makeSignBoardMat('MADING SISWA • 1998', '#221710', '#78350f', '#fde68a', 24));
  mading.position.set(-13.4, plinthH + 1.85, mainZ + 1.45); g.add(mading);

  const cb1 = new T.Mesh(new T.BoxGeometry(3.8, 1.45, 0.14), chalkMat);
  cb1.position.set(-16.0, plinthH + 1.95, mainZ - 7.9); g.add(cb1);
  const cb2 = new T.Mesh(new T.BoxGeometry(0.14, 1.5, 4.4), chalkMat);
  cb2.position.set(-31.5, plinthH + 2.0, mainZ + 14.5); g.add(cb2);

  // RUANG UKS (-25.5, mainZ - 4.0) with Dirty Beds (Colliders!) + Curtain
  const uksSpot = expPt(g, -25.5, plinthH, mainZ - 4.0);
  for (const bx of [-28.0, -23.0]) {
    const uksFrame = new T.Mesh(new T.BoxGeometry(1.18, 0.32, 2.24), metalLockerMat);
    uksFrame.position.set(bx, plinthH + 0.20, mainZ - 4.8); g.add(uksFrame);
    const uksMattress = new T.Mesh(new T.BoxGeometry(1.08, 0.20, 2.14), dirtyBedMat);
    uksMattress.position.set(bx, plinthH + 0.44, mainZ - 4.8); g.add(uksMattress);
    addWorldWallCollider(g, bx, mainZ - 4.8, rotY, 0.62, 1.15, 'sekolah-uks-bed', -999, f1MaxWorld, true);
  }
  const uksScreen = new T.Mesh(new T.BoxGeometry(0.12, 1.95, 2.4), mats.tarpBlueMat);
  uksScreen.position.set(-25.6, plinthH + 0.98, mainZ - 4.8); g.add(uksScreen);
  HIDING_SPOTS.push({ x: uksSpot.x, z: uksSpot.z, r: 2.8, label: 'Dalam Bilik Ruang UKS Sekolah', sectorTag: 'sekolah' });

  // Forward-declared props array so heavy room desks (Piket, Guru, TU, Kepsek) also respond physically!
  const props: DynamicSchoolProp[] = [];
  const spawnHeavyDeskProp = (lx: number, lz: number, yBase: number, floorLevel: 0 | 1 | 2, w: number, d: number) => {
    const dGrp = new T.Group();
    dGrp.position.set(lx, yBase, lz);
    const piv = new T.Group();
    const body = new T.Mesh(new T.BoxGeometry(w, 0.84, d), propWoodMat);
    body.position.y = 0.42; piv.add(body);
    dGrp.add(piv); g.add(dGrp);
    props.push({
      lx, lz, baseY: yBase, halfR: Math.max(w, d) * 0.44, rotY: 0,
      vx: 0, vz: 0, vRot: 0, tipAngle: 0, tipTarget: 0, tipSpeed: 0, tipDir: 1,
      rollAngle: 0, canRoll: false, floorLevel, clattered: false, mesh: dGrp
    });
    return dGrp;
  };

  // RUANG GURU & PIKET (movable heavy desks with collisions + Kunci TU!)
  spawnHeavyDeskProp(16.0, mainZ - 3.8, plinthH, 1, 2.2, 0.95);
  const piketDeskGrp = spawnHeavyDeskProp(24.5, mainZ + 17.5, plinthH, 1, 1.8, 0.95);
  const keyMesh = api.createGlbKey();
  const keyPosLocal = new T.Vector3(24.5, plinthH + 1.06, mainZ + 17.5);
  keyMesh.position.set(0, 1.04, 0);
  keyMesh.rotation.y = 0.55;
  piketDeskGrp.children[0].add(keyMesh);
  const keyAura = api.createItemAura({ radius: 0.38, height: 1.15 });
  keyAura.position.set(0, 0.845, 0);
  piketDeskGrp.children[0].add(keyAura);
  if (story.hasSchoolKey) { keyMesh.visible = false; keyAura.visible = false; }
  const keyWorld = expPt(g, keyPosLocal.x, 0, keyPosLocal.z);

  // RUANG TATA USAHA / ARSIP
  const tuSpot = expPt(g, 25.5, plinthH, mainZ - 4.0);
  spawnHeavyDeskProp(25.5, mainZ - 4.0, plinthH, 1, 2.2, 1.0);
  const tuCabinet = new T.Mesh(new T.BoxGeometry(2.2, 2.4, 0.85), cabinetMat);
  tuCabinet.position.set(29.2, plinthH + 1.2, mainZ - 7.4); g.add(tuCabinet);
  addWorldWallCollider(g, 29.2, mainZ - 7.4, rotY, 1.12, 0.45, 'sekolah-tu-cabinet', -999, f1MaxWorld, true);

  // =========================================================================
  // 5. DETAILED WALKABLE LANTAI 2 (FULL ROOM WALLS, PROPORTIONATE DOORS, COLLIDERS)
  // =========================================================================
  // Partition walls at ±11.5 (enclosing XII-IPA & Lab Biologi from Grand Atrium, leaving upper stair opening at mainZ - 8.4..-5.85!)
  for (const side of [-1, 1]) {
    addSchoolWall(side * 11.5, mainZ - 2.3, 0.36, 7.0, upperH - 0.1, floor2Y, intRoomMat, 'sekolah-room-divider-f2', f2MinWorld, f2MaxWorld);
  }
  addCorridorSegment(-31.7, -23.0, mainZ + 1.2, upperH - 0.1, floor2Y, f2MinWorld, f2MaxWorld, 'XII-IPA');
  addCorridorSegment(-20.4, -14.2, mainZ + 1.2, upperH - 0.1, floor2Y, f2MinWorld, f2MaxWorld);
  addCorridorSegment(14.2, 20.4, mainZ + 1.2, upperH - 0.1, floor2Y, f2MinWorld, f2MaxWorld, 'LAB BIOLOGI');
  addCorridorSegment(23.0, 31.7, mainZ + 1.2, upperH - 0.1, floor2Y, f2MinWorld, f2MaxWorld);

  // Proportionate 2.35m doorways into Perpustakaan Tua & R. Kepala Sekolah at mainZ + 7.2
  for (const side of [-1, 1]) {
    addSchoolWall(side * 13.45, mainZ + 7.2, 21.7, 0.55, upperH, floor2Y, extWallLongMat, 'sekolah-front-wall-f2-in', f2MinWorld, f2MaxWorld);
    addSchoolWall(side * 29.35, mainZ + 7.2, 5.3, 0.55, upperH, floor2Y, extWallLongMat, 'sekolah-front-wall-f2-out', f2MinWorld, f2MaxWorld);
    addGroundedDoorway(side * 25.5, mainZ + 7.2, floor2Y, upperH, 2.35, side < 0 ? 'PERPUSTAKAAN TUA' : 'R. KEPALA SEKOLAH', 0);
  }

  for (const sx of [-29.2, -21.0]) {
    for (const sz of [mainZ + 12.5, mainZ + 19.5]) {
      const shelf = new T.Mesh(new T.BoxGeometry(1.1, 2.7, 3.4), shelfMat);
      shelf.position.set(sx, floor2Y + 1.35, sz); g.add(shelf);
      addWorldWallCollider(g, sx, sz, rotY, 0.58, 1.72, 'sekolah-lib-shelf', f2MinWorld, f2MaxWorld, true);
    }
  }
  const libHideSpot = expPt(g, -29.2, floor2Y, mainZ + 22.8);
  HIDING_SPOTS.push({ x: libHideSpot.x, z: libHideSpot.z, r: 2.6, label: 'Di Balik Rak Perpustakaan Lt. 2', sectorTag: 'sekolah' });

  const cbF2 = new T.Mesh(new T.BoxGeometry(4.0, 1.45, 0.14), chalkMat);
  cbF2.position.set(-21.7, floor2Y + 1.95, mainZ - 7.9); g.add(cbF2);
  const labCab = new T.Mesh(new T.BoxGeometry(3.2, 2.2, 0.85), cabinetMat);
  labCab.position.set(21.7, floor2Y + 1.1, mainZ - 7.4); g.add(labCab);
  addWorldWallCollider(g, 21.7, mainZ - 7.4, rotY, 1.62, 0.45, 'sekolah-lab-cabinet', f2MinWorld, f2MaxWorld, true);
  spawnHeavyDeskProp(25.5, mainZ + 20.5, floor2Y, 2, 2.4, 1.1);

  // Scattered Fallen Rubble, Peeling Plaster & Strewn Old Exam Papers (Instanced!)
  const dTmp = new T.Object3D();
  const grimeLeafMat = new T.MeshStandardMaterial({ color: 0x181b15, roughness: 0.97, envMapIntensity: 0.01 });
  const rubbleCoords: Array<[number, number, number]> = [];
  for (let i = 0; i < 24; i++) {
    const fl = i < 14 ? plinthH + 0.02 : floor2Y + 0.02;
    const rx = (pr(i * 37) - 0.5) * 56;
    const rz = mainZ - 7.5 + pr(i * 53) * 14.0;
    rubbleCoords.push([rx, fl + 0.04, rz]);
  }
  const rubbleGeo = new T.DodecahedronGeometry(0.18, 0);
  const rubbleInst = new T.InstancedMesh(rubbleGeo, grimeLeafMat, rubbleCoords.length);
  rubbleCoords.forEach(([x, y, z], i) => {
    dTmp.position.set(x, y, z); dTmp.scale.set(1.2, 0.35, 1.0); dTmp.rotation.set(0, pr(i * 23) * Math.PI, 0); dTmp.updateMatrix();
    rubbleInst.setMatrixAt(i, dTmp.matrix);
  });
  rubbleInst.instanceMatrix.needsUpdate = true; g.add(rubbleInst);

  // =========================================================================
  // 6. INTERACTIVE SCATTERED TEXTURED DESKS & CHAIRS ("bergeser atau jatuh")
  // =========================================================================
  const spawnDeskOrChair = (lx: number, lz: number, baseY: number, floorLevel: 1 | 2, isChair: boolean, preTilted = false, preRot = 0) => {
    const grp = new T.Group();
    grp.position.set(lx, baseY, lz);
    grp.rotation.y = preRot;
    const pivot = new T.Group();
    if (isChair) {
      const seat = new T.Mesh(new T.BoxGeometry(0.52, 0.06, 0.52), propWoodMat);
      seat.position.y = 0.44; pivot.add(seat);
      const back = new T.Mesh(new T.BoxGeometry(0.52, 0.44, 0.06), propWoodMat);
      back.position.set(0, 0.68, -0.23); pivot.add(back);
      for (const sx of [-0.21, 0.21]) for (const sz of [-0.21, 0.21]) {
        const leg = new T.Mesh(new T.BoxGeometry(0.055, 0.44, 0.055), darkWoodMat);
        leg.position.set(sx, 0.22, sz); pivot.add(leg);
      }
    } else {
      const top = new T.Mesh(new T.BoxGeometry(1.24, 0.07, 0.66), propWoodMat);
      top.position.y = 0.74; pivot.add(top);
      const shelf = new T.Mesh(new T.BoxGeometry(1.12, 0.05, 0.54), darkWoodMat);
      shelf.position.y = 0.56; pivot.add(shelf);
      for (const sx of [-0.54, 0.54]) for (const sz of [-0.26, 0.26]) {
        const leg = new T.Mesh(new T.BoxGeometry(0.065, 0.72, 0.065), darkWoodMat);
        leg.position.set(sx, 0.36, sz); pivot.add(leg);
      }
    }
    grp.add(pivot);
    const tipAng = preTilted ? 1.48 : 0;
    pivot.rotation.x = tipAng;
    pivot.position.y = preTilted ? 0.24 : 0;
    g.add(grp);
    props.push({
      lx, lz, baseY, halfR: isChair ? 0.34 : 0.62, rotY: preRot,
      vx: 0, vz: 0, vRot: 0,
      tipAngle: tipAng, tipTarget: tipAng, tipSpeed: 0, tipDir: 1,
      rollAngle: 0, canRoll: false,
      floorLevel, clattered: preTilted, mesh: grp
    });
  };

  [
    [-18.2, mainZ - 5.2, false, false, 0.22], [-15.8, mainZ - 4.8, false, true, -0.45], [-13.5, mainZ - 5.5, false, false, -0.18],
    [-18.0, mainZ - 2.6, true, true, 0.8], [-15.2, mainZ - 2.0, true, false, -0.4], [-13.6, mainZ - 2.3, true, false, 0.5],
    [-28.5, mainZ + 9.2, false, false, -0.15], [-25.0, mainZ + 9.5, false, true, 0.52], [-21.5, mainZ + 9.0, false, false, 0.12],
    [-28.0, mainZ + 13.5, false, false, 0.35], [-24.5, mainZ + 14.0, true, false, -0.7], [-21.2, mainZ + 13.8, true, true, 1.1],
    [-28.4, mainZ + 18.2, false, false, -0.28], [-24.8, mainZ + 18.5, true, false, 0.42],
    [-8.5, mainZ + 1.5, true, true, 0.9], [8.6, mainZ + 1.8, false, false, -0.35], [8.2, mainZ - 2.5, true, false, 0.6],
  ].forEach(([lx, lz, ch, fallen, r]) => spawnDeskOrChair(lx as number, lz as number, plinthH, 1, ch as boolean, fallen as boolean, r as number));

  [
    [-25.5, mainZ - 5.0, false, false, 0.25], [-22.2, mainZ - 4.6, false, true, -0.55], [-19.0, mainZ - 5.1, false, false, 0.18],
    [-25.0, mainZ - 2.4, true, false, -0.4], [-21.8, mainZ - 2.0, true, true, 1.2],
    [-25.0, mainZ + 11.2, false, false, 0.15], [-25.2, mainZ + 16.5, true, false, -0.8],
    [18.5, mainZ - 4.8, false, false, -0.22], [22.4, mainZ - 4.5, false, true, 0.48], [26.0, mainZ - 5.0, true, false, 0.6],
    [19.2, mainZ - 2.1, true, true, -1.0], [24.8, mainZ + 14.5, false, false, 0.12], [23.8, mainZ + 17.8, true, false, -0.45],
  ].forEach(([lx, lz, ch, fallen, r]) => spawnDeskOrChair(lx as number, lz as number, floor2Y, 2, ch as boolean, fallen as boolean, r as number));

  // =========================================================================
  // 7. FLOOR ELEVATION + PROP PHYSICS + HORROR INDOOR DARKNESS HOOKS
  // =========================================================================
  let smoothedDark = 0;
  let targetInside = false;
  let lastFootAt = 0;
  let enterHintShown = false;

  const evalFloorY = (wx: number, wz: number, curY: number): number | null => {
    const [lx, lz] = worldToLocalXZ(wx, wz);
    const relY = curY - campusBaseY;

    const distSemi = Math.hypot(lx, lz - (mainZ + 7.2));
    if (distSemi <= 8.6 && lz >= mainZ + 7.0) {
      if (distSemi <= 7.6) return campusBaseY + plinthH + 0.04;
      const t = 1 - (distSemi - 7.6) / 1.0;
      return campusBaseY + Math.max(0, Math.min(1, t)) * plinthH;
    }

    const inMainRect = Math.abs(lx) <= 32.0 && lz >= mainZ - 8.7 && lz <= mainZ + 7.3;
    const inWingRect = Math.abs(lx) >= 17.2 && Math.abs(lx) <= 32.0 && lz > mainZ + 7.2 && lz <= mainZ + 25.5;
    if (!inMainRect && !inWingRect) return null;

    if (Math.abs(lx) <= 2.4 && lz <= mainZ - 1.35 && lz >= mainZ - 6.05 && relY < mezzY + 1.2) {
      const t = Math.max(0, Math.min(1, (mainZ - 1.4 - lz) / 4.5));
      return campusBaseY + plinthH + t * (mezzY - plinthH);
    }
    if (Math.abs(lx) <= 5.9 && lz <= mainZ - 5.85 && lz >= mainZ - 8.5 && relY >= plinthH + 0.9) {
      return campusBaseY + mezzY;
    }
    if (Math.abs(lx) > 5.85 && Math.abs(lx) <= 11.7 && lz <= mainZ - 5.85 && lz >= mainZ - 8.5 && relY >= plinthH + 1.4) {
      const t = Math.max(0, Math.min(1, (Math.abs(lx) - 5.85) / 5.65));
      return campusBaseY + mezzY + t * (floor2Y - mezzY);
    }

    const inAtriumHole = Math.abs(lx) < 11.45 && lz < mainZ + 3.65 && lz > mainZ - 6.05;
    if (relY >= floor2Y - 1.15 && !inAtriumHole) {
      return campusBaseY + floor2Y + 0.04;
    }
    return campusBaseY + plinthH + 0.04;
  };

  const resolveProps = (nx: number, nz: number, curY: number, rad: number): [number, number] => {
    let [lx, lz] = worldToLocalXZ(nx, nz);
    const inMainOrWing = (Math.abs(lx) <= 32.0 && lz >= mainZ - 8.7 && lz <= mainZ + 7.3) || (Math.abs(lx) >= 17.2 && Math.abs(lx) <= 32.0 && lz > mainZ + 7.2 && lz <= mainZ + 25.5);
    const playerFloor: 0 | 1 | 2 = (curY - campusBaseY) >= floor2Y - 1.15 ? 2 : (inMainOrWing ? 1 : 0);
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
        lx += ux * overlap * 0.32;
        lz += uz * overlap * 0.32;
        p.lx -= ux * overlap * 0.68;
        p.lz -= uz * overlap * 0.68;
        p.vx -= ux * (p.canRoll ? 3.8 : 3.1);
        p.vz -= uz * (p.canRoll ? 3.8 : 3.1);
        if (p.canRoll) {
          p.rotY = Math.atan2(-p.vx, -p.vz);
        } else {
          p.vRot += (ux * 1.4 - uz * 1.1) * 2.2;
        }
        if (!p.clattered && Math.abs(overlap) > 0.012) {
          p.clattered = true;
          p.tipTarget = p.canRoll ? Math.PI * 0.5 : 1.48;
          p.tipDir = ux >= 0 ? 1 : -1;
          sound.playNoiseTrap(false);
        }
        moved = true;
      }
    }
    if (!moved) return [nx, nz];
    return localToWorldXZ(lx, lz);
  };

  const updatePropsAndMood = (dt: number) => {
    const targetDark = targetInside ? 0.94 : 0;
    if (targetInside && !enterHintShown) {
      enterHintShown = true;
      showToast('Di dalam sekolah tua gelap berkabut — Gunakan Senter (L)');
    }
    smoothedDark += (targetDark - smoothedDark) * Math.min(1, dt * 5.0);
    setIndoorDarkness(smoothedDark);

    if (dt <= 0) return;
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      const damp = Math.exp(-dt * (p.canRoll ? 2.4 : 5.8));
      const moving = Math.abs(p.vx) > 0.01 || Math.abs(p.vz) > 0.01 || Math.abs(p.vRot) > 0.01;
      const tipping = Math.abs(p.tipTarget - p.tipAngle) > 0.005;
      if (!moving && !tipping) continue;

      if (moving) {
        const dxStep = p.vx * dt, dzStep = p.vz * dt;
        p.lx += dxStep;
        p.lz += dzStep;
        if (p.canRoll) {
          const stepMag = Math.hypot(dxStep, dzStep);
          p.rollAngle += (stepMag / Math.max(0.25, p.halfR)) * p.tipDir;
          if (stepMag > 0.001) p.rotY = Math.atan2(dxStep, dzStep);
        } else {
          p.rotY += p.vRot * dt;
        }
        p.vx *= damp; p.vz *= damp; p.vRot *= damp;
        if (Math.abs(p.vx) < 0.01) p.vx = 0;
        if (Math.abs(p.vz) < 0.01) p.vz = 0;
        if (Math.abs(p.vRot) < 0.01) p.vRot = 0;

        for (let j = 0; j < props.length; j++) {
          if (i === j) continue;
          const q = props[j];
          if (q.floorLevel !== p.floorLevel) continue;
          const dx = q.lx - p.lx, dz = q.lz - p.lz;
          const minD = p.halfR + q.halfR;
          const dist = Math.hypot(dx, dz);
          if (dist < minD && dist > 0.0001) {
            const ux = dx / dist, uz = dz / dist;
            const pen = (minD - dist) * 0.5;
            p.lx -= ux * pen; p.lz -= uz * pen;
            q.lx += ux * pen; q.lz += uz * pen;
            q.vx += ux * Math.max(1.2, Math.hypot(p.vx, p.vz) * 0.72);
            q.vz += uz * Math.max(1.2, Math.hypot(p.vx, p.vz) * 0.72);
            q.vRot += 2.4;
            if (!q.clattered) { q.clattered = true; q.tipTarget = q.canRoll ? Math.PI * 0.5 : 1.48; }
          }
        }

        const [wx, wz] = localToWorldXZ(p.lx, p.lz);
        const [rx, rz] = resolveWalkBoxes(wx, wz, p.halfR, false, campusBaseY + p.baseY + 0.1);
        if (rx !== wx || rz !== wz) {
          const [nlx, nlz] = worldToLocalXZ(rx, rz);
          p.lx = nlx; p.lz = nlz;
          p.vx *= -0.35; p.vz *= -0.35;
        }
      }

      if (tipping) {
        p.tipSpeed += (p.tipTarget - p.tipAngle) * 28.0 * dt;
        p.tipSpeed *= Math.exp(-dt * 7.5);
        p.tipAngle += p.tipSpeed * dt;
      }
      const piv = p.mesh.children[0];
      if (piv) {
        if (p.canRoll) {
          piv.rotation.z = p.tipAngle * p.tipDir;
          piv.rotation.y = p.rollAngle;
          piv.position.y = Math.min(0.42, (p.tipAngle / (Math.PI * 0.5)) * 0.42);
        } else {
          piv.rotation.x = p.tipAngle * p.tipDir;
          piv.position.y = Math.min(0.24, Math.abs(p.tipAngle) * 0.17);
        }
      }
      p.mesh.position.set(p.lx, p.baseY, p.lz);
      p.mesh.rotation.y = p.rotY;
    }
  };

  setIndoorHooks({
    evalFloorY: (wx, wz, curY) => {
      lastFootAt = 0.25;
      const [plx, plz] = worldToLocalXZ(wx, wz);
      const inMain = Math.abs(plx) <= 32.0 && plz >= mainZ - 8.6 && plz <= mainZ + 7.2;
      const inWing = Math.abs(plx) >= 17.5 && Math.abs(plx) <= 32.0 && plz > mainZ + 7.2 && plz <= mainZ + 25.5;
      targetInside = inMain || inWing;
      return evalFloorY(wx, wz, curY);
    },
    resolveProps: (nx, nz, curY, rad) => {
      lastFootAt = 0.25;
      return resolveProps(nx, nz, curY, rad);
    },
    update: (dt) => {
      if (lastFootAt > 0) lastFootAt = Math.max(0, lastFootAt - dt);
      else targetInside = false;
      updatePropsAndMood(dt);
    }
  });

  // Moss & Crack Decals Strictly Flush Against Real Solid Wall Surfaces (zero floating planes!)
  const scarGeo = new T.PlaneGeometry(3.0, 2.8);
  const mossPlacements: Array<[number, number, number, number, number, boolean]> = [
    [-25.5, plinthH + 1.5, mainZ - 8.28, 0, 1.2, true],
    [-16.2, plinthH + 1.8, mainZ - 8.28, 0, 1.1, false],
    [15.8, plinthH + 2.1, mainZ - 8.28, 0, 1.3, true],
    [26.0, plinthH + 1.4, mainZ - 8.28, 0, 1.0, false],
    [-31.68, plinthH + 1.6, mainZ + 12.5, Math.PI / 2, 1.3, true],
    [31.68, plinthH + 1.8, mainZ + 18.0, -Math.PI / 2, 1.15, true],
    [-23.5, floor2Y + 1.7, mainZ - 8.28, 0, 1.2, false],
    [-31.68, floor2Y + 1.5, mainZ + 16.0, Math.PI / 2, 1.35, true],
    [22.0, floor2Y + 1.6, mainZ - 8.28, 0, 1.1, true],
    [31.68, floor2Y + 1.6, mainZ + 14.0, -Math.PI / 2, 1.25, true],
  ];
  mossPlacements.forEach(([x, y, z, ry, sc, isMoss]) => {
    const dc = new T.Mesh(scarGeo, isMoss ? mossScarMat : crackScarMat);
    dc.position.set(x, y, z); dc.rotation.y = ry; dc.scale.set(sc, sc, 1); g.add(dc);
  });

  // Exterior Grounded Overgrown Night Grass & Wild Shrubs using bush 1-3 GLBs
  const schoolGrassSpots: any[] = [];
  const grassCount = 165;
  for (let i = 0; i < grassCount; i++) {
    let gx: number, gz: number;
    if (i < 60) {
      const side = i % 4;
      const t = (pr(i * 19 + 3) - 0.5) * 60;
      if (side === 0) { gx = -32.2 + pr(i) * 2.2; gz = -22 + pr(i * 5) * 51; }
      else if (side === 1) { gx = 30.0 + pr(i) * 2.2; gz = -22 + pr(i * 5) * 51; }
      else if (side === 2) { gx = t; gz = 27.5 + pr(i * 7) * 2.0; }
      else { gx = t; gz = -23.5 + pr(i * 11) * 2.0; }
    } else {
      gx = (pr(i * 31 + 1) - 0.5) * 56;
      gz = -4.0 + pr(i * 47 + 2) * 32.0;
      if (Math.abs(gx) > 16 && gz < 12) gx *= 0.55;
    }
    const sc = 0.65 + pr(i * 29) * 0.85;
    schoolGrassSpots.push({
      x: gx, y: 0.19, z: gz,
      rotY: pr(i * 61) * Math.PI * 2,
      sx: sc * 0.72, sy: sc * 0.54, sz: sc * 0.72,
      tint: 0.76 + pr(i * 13) * 0.28
    });
  }
  api.spawnBushInstances(g, schoolGrassSpots, {
    lowDetail: true,
    baseTint: [0.28, 0.34, 0.23],
    fallbackGeo: geos?.grassTuftGeo,
    fallbackMat: schoolWeedMat
  });

  const schoolShrubSpots: any[] = [];
  const shCount = 22;
  for (let i = 0; i < shCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const sx = side * (12.0 + pr(i * 23) * 19.5);
    const sz = 14.5 + pr(i * 41) * 14.0;
    const sc = 0.60 + pr(i * 17) * 0.55;
    schoolShrubSpots.push({
      x: sx, y: 0.19, z: sz,
      rotY: pr(i * 37) * Math.PI,
      sx: sc * 1.85, sy: sc * 1.55, sz: sc * 1.85,
      tint: 0.78 + pr(i * 43) * 0.26
    });
  }
  api.spawnBushInstances(g, schoolShrubSpots, {
    lowDetail: false,
    baseTint: [0.24, 0.30, 0.20],
    fallbackGeo: geos?.shrubGeo,
    fallbackMat: schoolShrubMat
  });
  // Small dark pebbles resting properly atop yardPad surface (y = 0.22)
  const stoneGeo = new T.DodecahedronGeometry(0.14, 1);
  const stoneInst = new T.InstancedMesh(stoneGeo, schoolRockMat, 22);
  for (let i = 0; i < 22; i++) {
    const sx = (pr(i * 53 + 7) - 0.5) * 54;
    const sz = 4.0 + pr(i * 71 + 3) * 24.5;
    dTmp.position.set(sx, 0.24, sz);
    dTmp.scale.set(0.70 + pr(i) * 0.45, 0.42 + pr(i * 7) * 0.20, 0.65 + pr(i * 3) * 0.45);
    dTmp.rotation.set(pr(i) * 0.5, pr(i * 11) * Math.PI, pr(i * 5) * 0.5);
    dTmp.updateMatrix();
    stoneInst.setMatrixAt(i, dTmp.matrix);
  }
  stoneInst.instanceMatrix.needsUpdate = true; g.add(stoneInst);

  // Realistic Multi-Part Rolling Rusted Steel Drums + Sculpted Tied Trash Bags (with Collision & Rolling Physics!)
  const barrelShellGeo = new T.CylinderGeometry(0.40, 0.40, 0.96, 14);
  const barrelRimGeo = new T.TorusGeometry(0.41, 0.028, 6, 14);
  const spawnCourtyardDrum = (lx: number, lz: number, alreadyTipped: boolean, rotYaw: number) => {
    const grp = new T.Group();
    grp.position.set(lx, 0.22, lz);
    grp.rotation.y = rotYaw;
    const pivot = new T.Group();
    if (api.createGlbBarrel) {
      pivot.add(api.createGlbBarrel(alreadyTipped ? 'metal' : 'oil', 0.92));
    } else {
      const shell = new T.Mesh(barrelShellGeo, metalLockerMat);
      shell.position.y = 0.48; pivot.add(shell);
      for (const ry of [0.12, 0.48, 0.84]) {
        const rim = new T.Mesh(barrelRimGeo, cabinetMat);
        rim.rotation.x = Math.PI / 2; rim.position.y = ry; pivot.add(rim);
      }
    }
    const tipAng = alreadyTipped ? Math.PI * 0.5 : 0;
    pivot.rotation.z = tipAng;
    pivot.position.y = alreadyTipped ? 0.40 : 0;
    grp.add(pivot);
    g.add(grp);
    props.push({
      lx, lz, baseY: 0.22, halfR: 0.46, rotY: rotYaw,
      vx: 0, vz: 0, vRot: 0,
      tipAngle: tipAng, tipTarget: tipAng, tipSpeed: 0, tipDir: 1,
      rollAngle: 0, canRoll: true,
      floorLevel: 0, clattered: alreadyTipped, mesh: grp
    });
  };
  [
    [-11.8, 26.2, false, 0.2], [-12.9, 25.4, true, 0.65], [11.5, 26.8, false, -0.3],
    [13.0, 15.0, true, 1.1], [-13.5, 12.2, false, 0.5], [9.8, 4.2, true, -0.8],
    [4.5, 21.5, false, 0.1]
  ].forEach(([dx, dz, tipped, ry]) => spawnCourtyardDrum(dx as number, dz as number, tipped as boolean, ry as number));

  // Weathered Slatted Crates & Damp Cardboard Boxes (pushable/slideable with collision — no sphere balls!)
  const crateBoxGeo = new T.BoxGeometry(0.56, 0.36, 0.44);
  const crateLidGeo = new T.BoxGeometry(0.58, 0.05, 0.22);
  for (let bi = 0; bi < 14; bi++) {
    const bx = (pr(bi * 31 + 9) - 0.5) * 44;
    const bz = 5.5 + pr(bi * 43 + 3) * 23.0;
    const ry = pr(bi * 17) * Math.PI * 2;
    const bGrp = new T.Group();
    bGrp.position.set(bx, 0.22, bz);
    bGrp.rotation.y = ry;
    const piv = new T.Group();
    const matBox = bi % 2 === 0 ? cardboardMat : propWoodMat;
    const box = new T.Mesh(crateBoxGeo, matBox);
    box.position.y = 0.18; piv.add(box);
    const flap = new T.Mesh(crateLidGeo, matBox);
    flap.position.set(0, 0.37, -0.10); flap.rotation.x = 0.45; piv.add(flap);
    bGrp.add(piv); g.add(bGrp);
    props.push({
      lx: bx, lz: bz, baseY: 0.22, halfR: 0.38, rotY: ry,
      vx: 0, vz: 0, vRot: 0,
      tipAngle: 0, tipTarget: 0, tipSpeed: 0, tipDir: 1,
      rollAngle: 0, canRoll: false,
      floorLevel: 0, clattered: false, mesh: bGrp
    });
  }

  // Dark Mulch & Wet Mud Spots on Cracked Courtyard
  const mulchGeo = new T.CylinderGeometry(0.28, 0.34, 0.03, 7);
  const mulchInst = new T.InstancedMesh(mulchGeo, grimeLeafMat, 32);
  for (let i = 0; i < 32; i++) {
    dTmp.position.set((pr(i * 47 + 2) - 0.5) * 50, 0.22, 4.0 + pr(i * 61 + 5) * 25.0);
    dTmp.scale.set(1 + pr(i) * 1.4, 1, 0.8 + pr(i * 3) * 1.2);
    dTmp.rotation.set(0, pr(i * 19) * Math.PI * 2, 0);
    dTmp.updateMatrix();
    mulchInst.setMatrixAt(i, dTmp.matrix);
  }
  mulchInst.instanceMatrix.needsUpdate = true; g.add(mulchInst);

  // Faint Gate Glow Kept Minimal (dark abandoned school exterior)
  const gateLampW = expPt(g, 0, 4.2, gateZ - 1.5);
  registerWarmLight(gateLampW.x, gateLampW.y, gateLampW.z, 0xfdba74, 0.12, 8);

  // NO NPC GUARD ("gausah ada penjaga sekolah")
  exploreZones.push({
    id: a.id, name: a.name, peaceful: false, group: g, x: a.x, y: a.y, z: a.z, radius: 68,
    patPts: [
      expPt(g, -8, 0, 14), expPt(g, 8, 0, 14),
      expPt(g, 0, plinthH, mainZ + 4.2),
      expPt(g, -18, plinthH, mainZ + 4.2),
      expPt(g, 18, plinthH, mainZ + 4.2),
      expPt(g, -24, plinthH, mainZ + 14),
      expPt(g, 24, plinthH, mainZ + 14)
    ],
    sectorTag: 'sekolah'
  });

  activeSectorInteractables.push(
    {
      id: 'take-school-key',
      label: '🔑 Ambil Kunci Ruang Tata Usaha Sekolah',
      x: keyWorld.x, z: keyWorld.z, radius: 3.6,
      canInteract: () => !getStory().hasSchoolKey,
      onInteract: () => {
        const s = getStory();
        s.hasSchoolKey = true;
        keyMesh.visible = false;
        keyAura.visible = false;
        sound.playUnlock();
        showSubtitle('Pengemudi', '"Kunci Ruang Tata Usaha SMA Kolonial! Sekarang cari Ruang Tata Usaha di pojok kanan belakang gedung utama."', null, 4.8);
        updateStoryUI();
      }
    },
    {
      id: 'read-school-archive',
      label: () => getStory().hasSchoolKey ? '📚 Buka Lemari Arsip Tata Usaha Sekolah' : '🔒 Arsip Tata Usaha Terkunci (Butuh Kunci Piket)',
      x: tuSpot.x, z: tuSpot.z, radius: 4.8,
      canInteract: () => !getStory().schoolArchiveRead,
      onInteract: () => {
        const s = getStory();
        if (!s.hasSchoolKey) {
          sound.playNoiseTrap(false);
          showSubtitle('Pengemudi', '"Lemari besi Tata Usaha terkunci rapat. Mungkin kuncinya tertinggal di meja piket sayap kanan depan..."', null, 4.8);
          return;
        }
        s.schoolArchiveRead = true;
        s.sanity = Math.min(100, s.sanity + 25);
        sound.playCheckpointChime();
        showToast('Arsip Sekolah Kolonial Terbuka! (+25% Fokus)');
        updateStoryUI();
        if (openDocumentModal) {
          openDocumentModal({
            id: 'doc-arsip-sekolah',
            title: 'Buku Induk SMA Kolonial 1938',
            source: 'Ruang Tata Usaha Sekolah Tua',
            style: 'printed',
            header: 'BUKU INDUK & BERITA ACARA 1938',
            subHeader: 'Hogere Burgerschool • Arsip Tata Usaha',
            lines: [
              'DAFTAR PENELUSUR TERAKHIR : [[RAKA PRATAMA]]',
              'TEMUAN : Peta lorong bawah kabut terhubung hingga Dermaga & Mobil Tua.',
              'PERINGATAN KEPALA SEKOLAH : "Jangan pernah membiarkan lorong ini dibuka malam hari."',
              'LANGKAH BERIKUT : Segera bawa semua bukti kembali ke Warung / Gerbang Awal!'
            ],
            stamp: 'RAHASIA 1938',
            footerNote: 'Lembar buku induk cetak arsip SMA Kolonial.',
            targetX: tuSpot.x, targetY: tuSpot.y + 1.2, targetZ: tuSpot.z,
            onAfterClose: () => {
              showSubtitle('Catatan Buku Induk 1938', '"Tertulis nama siswa terakhir dan peta lorong kabut... Tiba-tiba terdengar suara langkah berat mendekat di koridor!!"', null, 5.6);
              triggerAmbush(true);
            }
          });
        }
      }
    }
  );
}
