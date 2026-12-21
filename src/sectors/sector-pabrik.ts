import type * as THREE from 'three';
import type { SectorApi } from '../types/sector';

interface DynamicFactoryProp {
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
  clattered: boolean;
  mesh: THREE.Object3D;
}

export function buildSector(api: SectorApi, sectorGrp: THREE.Group): void {
  const {
    THREE: T, BRANCH_ROADS, EXPLORE_ANCHORS, HIDING_SPOTS, exploreZones, randomLootSpots,
    computeWorldTerrainHeight, addWorldWallCollider, registerWarmLight, resolveWalkBoxes,
    buildStreetLampRow, buildColonialHouse, buildTownHouse, createVillagerNPC,
    setIndoorHooks, setIndoorDarkness, activeSectorInteractables,
    expPt, mats, geos, getStory, sound, showToast, showSubtitle, updateStoryUI, openDocumentModal
  } = api;
  const story = getStory();
  const frames = BRANCH_ROADS[6].frames;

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

    if (isInterior) {
      ctx.fillStyle = '#33342c'; ctx.fillRect(0, 0, sz, sz * 0.58);
      ctx.fillStyle = '#1b1d18'; ctx.fillRect(0, sz * 0.58, sz, sz * 0.42);
      ctx.fillStyle = '#10120e'; ctx.fillRect(0, sz * 0.565, sz, 9);
      bCtx.fillStyle = '#848484'; bCtx.fillRect(0, 0, sz, sz);
    } else {
      // Aged colonial dull off-white / soiled cream plaster
      ctx.fillStyle = '#5c5b4e'; ctx.fillRect(0, 0, sz, sz);
      bCtx.fillStyle = '#848484'; bCtx.fillRect(0, 0, sz, sz);
    }

    // Damp soot streaks, water run-off & aged moss near plinth
    for (let i = 0; i < 65; i++) {
      const gx = pr(i * 31) * sz;
      const gy = pr(i * 53) * sz;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(18, 22, 16, 0.24)' : 'rgba(92, 86, 68, 0.14)';
      ctx.fillRect(gx, gy, 18 + pr(i * 7) * 52, 24 + pr(i * 11) * 76);
      bCtx.fillStyle = 'rgba(46,46,46,0.20)';
      bCtx.fillRect(gx, gy, 18 + pr(i * 7) * 44, 24 + pr(i * 11) * 60);
    }
    const bottomGrad = ctx.createLinearGradient(0, sz * 0.65, 0, sz);
    bottomGrad.addColorStop(0, 'rgba(16, 24, 14, 0)');
    bottomGrad.addColorStop(1, 'rgba(14, 20, 11, 0.72)');
    ctx.fillStyle = bottomGrad; ctx.fillRect(0, sz * 0.65, sz, sz * 0.35);

    const map = new T.CanvasTexture(c); map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(repX, repY);
    const bumpMap = new T.CanvasTexture(b);
    bumpMap.wrapS = bumpMap.wrapT = T.RepeatWrapping; bumpMap.repeat.set(repX, repY);
    return { map, bumpMap };
  };

  const makeCrackedFactoryFloorTex = (repX: number, repY: number) => {
    const sz = 512;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const b = document.createElement('canvas'); b.width = sz; b.height = sz;
    const ctx = c.getContext('2d')!;
    const bCtx = b.getContext('2d')!;
    ctx.fillStyle = '#252621'; ctx.fillRect(0, 0, sz, sz);
    bCtx.fillStyle = '#888888'; bCtx.fillRect(0, 0, sz, sz);

    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(14,16,12,0.38)' : (i % 2 === 0 ? 'rgba(52,48,38,0.22)' : 'rgba(26,34,20,0.30)');
      ctx.fillRect(pr(i * 19) * sz, pr(i * 37) * sz, 8 + pr(i * 5) * 32, 8 + pr(i * 11) * 28);
    }
    ctx.strokeStyle = 'rgba(6,8,6,0.85)'; bCtx.strokeStyle = '#1d1d1d';
    for (let ci = 0; ci < 20; ci++) {
      let x = pr(ci * 17) * sz, y = pr(ci * 41) * sz;
      ctx.lineWidth = 2 + pr(ci) * 2.5; bCtx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, y); bCtx.beginPath(); bCtx.moveTo(x, y);
      for (let s = 0; s < 7; s++) {
        x += (pr(ci * 71 + s * 9) - 0.5) * 52; y += (pr(ci * 83 + s * 13) - 0.5) * 52;
        ctx.lineTo(x, y); bCtx.lineTo(x, y);
      }
      ctx.stroke(); bCtx.stroke();
    }
    const map = new T.CanvasTexture(c); map.encoding = T.sRGBEncoding;
    map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(repX, repY);
    const bumpMap = new T.CanvasTexture(b);
    bumpMap.wrapS = bumpMap.wrapT = T.RepeatWrapping; bumpMap.repeat.set(repX, repY);
    return { map, bumpMap };
  };

  const makeRustSteelDrumTex = () => {
    const sz = 256;
    const c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#363b40'; ctx.fillRect(0, 0, sz, sz);
    for (let y = 0; y < sz; y += 64) {
      ctx.fillStyle = 'rgba(84, 44, 24, 0.35)';
      ctx.fillRect(0, y, sz, 18);
    }
    for (let i = 0; i < 190; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(104, 48, 22, 0.42)' : 'rgba(18, 20, 22, 0.40)';
      ctx.fillRect(pr(i * 23) * sz, pr(i * 47) * sz, 6 + pr(i) * 24, 5 + pr(i * 3) * 16);
    }
    const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding;
    return tex;
  };

  const extPlasterPbr = makeIndustrialPlasterTex(false, 4, 1);
  const intPlasterPbr = makeIndustrialPlasterTex(true, 4, 1);
  const floorPbr = makeCrackedFactoryFloorTex(7, 5);
  const yardPbr = makeCrackedFactoryFloorTex(9, 6);

  const extStuccoMat = new T.MeshStandardMaterial({ map: extPlasterPbr.map, bumpMap: extPlasterPbr.bumpMap, bumpScale: 0.045, color: 0x828172, roughness: 0.96, envMapIntensity: 0.03 });
  const intStuccoMat = new T.MeshStandardMaterial({ map: intPlasterPbr.map, bumpMap: intPlasterPbr.bumpMap, bumpScale: 0.05, roughness: 0.97, envMapIntensity: 0.02 });
  const factoryTrimMat = new T.MeshStandardMaterial({ map: extPlasterPbr.map, color: 0x3f4139, roughness: 0.95, envMapIntensity: 0.02 });
  const factoryFloorMat = new T.MeshStandardMaterial({ map: floorPbr.map, bumpMap: floorPbr.bumpMap, bumpScale: 0.045, roughness: 0.96, envMapIntensity: 0.02 });
  const yardFloorMat = new T.MeshStandardMaterial({ map: yardPbr.map, bumpMap: yardPbr.bumpMap, bumpScale: 0.05, color: 0x525248, roughness: 0.98, envMapIntensity: 0.02 });
  const brickChimneyMat = new T.MeshStandardMaterial({ map: mats.graveyardStoneMat.map, color: 0x5b4d40, roughness: 0.95, envMapIntensity: 0.03 });
  const boilerSteelMat = new T.MeshStandardMaterial({ color: 0x26292d, roughness: 0.80, metalness: 0.55, envMapIntensity: 0.08 });
  const drumRustMat = new T.MeshStandardMaterial({ map: makeRustSteelDrumTex(), roughness: 0.82, metalness: 0.45, envMapIntensity: 0.08 });
  const crateWoodMat = mats.expWallDarkPlankMat || new T.MeshStandardMaterial({ color: 0x3b3027, roughness: 0.95, envMapIntensity: 0.04 });
  const tinRoofMat = mats.tinRustMat || new T.MeshStandardMaterial({ color: 0x3f3c37, roughness: 0.88, metalness: 0.4 });
  const tinGalvDarkMat = new T.MeshStandardMaterial({ map: mats.tinGalvMat.map, color: 0x585e62, roughness: 0.82, metalness: 0.42, envMapIntensity: 0.06 });
  const ironBarMat = mats.ironRustMat || new T.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.85, metalness: 0.6 });
  const factoryWeedMat = (mats.grassTuftMat ? mats.grassTuftMat.clone() : new T.MeshStandardMaterial({ color: 0x252d1a }));
  factoryWeedMat.color.setHex(0x28321c); factoryWeedMat.roughness = 0.99; factoryWeedMat.envMapIntensity = 0.005;
  const factoryShrubMat = (mats.pineCrownLeafMat ? mats.pineCrownLeafMat.clone() : new T.MeshStandardMaterial({ color: 0x1b2316 }));
  factoryShrubMat.color.setHex(0x1b2317); factoryShrubMat.roughness = 0.99; factoryShrubMat.envMapIntensity = 0.005;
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

  // Industrial Floodlight Streetlamps along highway
  buildStreetLampRow(sectorGrp, frames, 0.14, 0.86, 15, 0);

  // =========================================================================
  // 2. GRAND COLONIAL TRIPLE-GABLE FACTORY COMPLEX (u = 0.58, Side +1)
  // =========================================================================
  const fAnchor = EXPLORE_ANCHORS.pabrikKayu;
  const pf = frames[Math.floor(0.58 * (frames.length - 1))];
  const fx = fAnchor.x;
  const fz = fAnchor.z;
  const groundY = computeWorldTerrainHeight(fx, fz);
  const rotY = Math.atan2(pf.x - fx, pf.z - fz); // Local +Z faces the main highway courtyard!

  const g = new T.Group();
  g.position.set(fx, groundY - 0.10, fz);
  g.rotation.y = rotY;
  sectorGrp.add(g);

  const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
  const worldToLocalXZ = (wx: number, wz: number): [number, number] => {
    const dx = wx - fx, dz = wz - fz;
    return [dx * cosR - dz * sinR, dx * sinR + dz * cosR];
  };

  const addFacWall = (lx: number, lz: number, w: number, d: number, h: number, yBase: number, mat: THREE.Material, addCol = true, tag = 'pabrik-wall') => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(lx, yBase + h * 0.5, lz);
    m.receiveShadow = true;
    g.add(m);
    if (addCol) addWorldWallCollider(g, lx, lz, rotY, w * 0.5, d * 0.5, tag, -999, 999, true);
  };

  // Helper: Pitched Gable Pediment + Steel Corrugated / Plaster Roof Spanning Z (zLen deep, centered at cx, cz)
  const buildGableHallShell = (cx: number, cz: number, spanW: number, depthZ: number, eaveH: number, peakAdd: number, wallMat: THREE.Material, roofMat: THREE.Material, oculusLabel = '') => {
    // Triangular front/rear gable masonry walls
    const halfW = spanW * 0.5;
    const gableShape = new T.Shape();
    gableShape.moveTo(-halfW, 0);
    gableShape.lineTo(halfW, 0);
    gableShape.lineTo(0, peakAdd);
    gableShape.closePath();
    const gableGeo = new T.ExtrudeGeometry(gableShape, { depth: 0.48, bevelEnabled: false });
    gableGeo.translate(0, 0, -0.24);
    for (const gz of [cz + depthZ * 0.5 - 0.24, cz - depthZ * 0.5 + 0.24]) {
      const gm = new T.Mesh(gableGeo, wallMat);
      gm.position.set(cx, eaveH, gz);
      g.add(gm);
    }
    // Round Colonial Oculus Attic Vent + Emblem Plaque on Front Gable
    const oculusRim = new T.Mesh(new T.TorusGeometry(0.68, 0.12, 8, 20), factoryTrimMat);
    oculusRim.position.set(cx, eaveH + peakAdd * 0.48, cz + depthZ * 0.5 + 0.04);
    g.add(oculusRim);
    const oculusDark = new T.Mesh(new T.CircleGeometry(0.62, 16), new T.MeshBasicMaterial({ color: 0x090b09 }));
    oculusDark.position.set(cx, eaveH + peakAdd * 0.48, cz + depthZ * 0.5 + 0.03);
    g.add(oculusDark);
    if (oculusLabel) {
      const pl = new T.Mesh(new T.BoxGeometry(4.4, 0.92, 0.14), makeFactoryPlaqueMat(oculusLabel, 'HINDIA TIMBER & STEAM 1928'));
      pl.position.set(cx, eaveH + peakAdd * 0.20, cz + depthZ * 0.5 + 0.08);
      g.add(pl);
    }
    // Sloped twin roof panels
    const slopeLen = Math.hypot(halfW + 0.7, peakAdd + 0.25);
    const slopeAng = Math.atan2(peakAdd, halfW);
    for (const side of [-1, 1]) {
      const rPanel = new T.Mesh(new T.BoxGeometry(slopeLen, 0.22, depthZ + 1.4), roofMat);
      rPanel.position.set(cx + side * (halfW * 0.5 + 0.15), eaveH + peakAdd * 0.5, cz);
      rPanel.rotation.z = -side * slopeAng;
      rPanel.receiveShadow = true;
      g.add(rPanel);
    }
  };

  // Helper: Colonial Brick Arched Bay Facade Segment (true open arch or barred window!)
  const buildColonialArchBay = (cx: number, lz: number, bayW: number, wallH: number, archTopY: number, isOpenDoorway: boolean, barredWindow: boolean) => {
    const pierW = (bayW - 2.65) * 0.5;
    for (const s of [-1, 1]) {
      addFacWall(cx + s * (bayW * 0.5 - pierW * 0.5), lz, pierW, 0.58, wallH, 0.24, extStuccoMat, true, 'pabrik-arch-pier');
    }
    // Upper header above arch
    const hdrH = Math.max(0.5, wallH - archTopY + 0.24);
    addFacWall(cx, lz, bayW, 0.58, hdrH, archTopY, extStuccoMat, false);
    // Decorative semi-circular masonry arch ring
    const archRing = new T.Mesh(new T.TorusGeometry(1.32, 0.22, 8, 16, Math.PI), factoryTrimMat);
    archRing.position.set(cx, archTopY - 0.95, lz + 0.20);
    g.add(archRing);

    if (!isOpenDoorway) {
      // Lower masonry window sill + solid collider blocking walking through windows
      addFacWall(cx, lz, 2.70, 0.56, 1.05, 0.24, extStuccoMat, true, 'pabrik-win-sill');
      if (barredWindow) {
        addWorldWallCollider(g, cx, lz, rotY, 1.38, 0.34, 'pabrik-win-bars', -999, 999, true);
        for (const bx of [-0.90, -0.45, 0, 0.45, 0.90]) {
          const bar = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, archTopY - 1.2, 6), ironBarMat);
          bar.position.set(cx + bx, (archTopY + 1.25) * 0.5, lz);
          g.add(bar);
        }
        const crossBar = new T.Mesh(new T.BoxGeometry(2.65, 0.07, 0.08), ironBarMat);
        crossBar.position.set(cx, 2.45, lz);
        g.add(crossBar);
      }
    }
  };

  // --- A. CAMPUS GROUND SLAB, FRONT COURTYARD & RUSTED LORI RAIL TRACK ---
  const plinthH = 0.24;
  // Interior concrete floor slab spanning all 3 bays (x = -23..+25, z = -14.5..+10.5)
  const mainSlab = new T.Mesh(new T.BoxGeometry(49.0, plinthH, 25.4), factoryFloorMat);
  mainSlab.position.set(1.0, plinthH * 0.5, -2.0); mainSlab.receiveShadow = true; g.add(mainSlab);
  // Cracked industrial courtyard pad out front facing the road (z = +10.5..+31.5)
  const frontYard = new T.Mesh(new T.BoxGeometry(58.0, 0.14, 21.5), yardFloorMat);
  frontYard.position.set(1.0, 0.07, 21.2); frontYard.receiveShadow = true; g.add(frontYard);
  // Concrete entrance ramp smoothly meeting yard at front center
  const ramp = new T.Mesh(new T.BoxGeometry(15.0, 0.22, 2.6), factoryFloorMat);
  ramp.position.set(1.0, 0.11, 11.4); g.add(ramp);

  // Rusted Decauville / Lori Narrow-Gauge Steel Track across Front Yard (matches historic photo!)
  for (let rx = -24; rx <= 26; rx += 1.1) {
    const tie = new T.Mesh(new T.BoxGeometry(0.24, 0.08, 1.55), crateWoodMat);
    tie.position.set(rx, 0.16, 17.5); g.add(tie);
  }
  for (const rz of [16.95, 18.05]) {
    const rail = new T.Mesh(new T.BoxGeometry(52.0, 0.09, 0.08), ironBarMat);
    rail.position.set(1.0, 0.22, rz); g.add(rail);
  }

  // --- B. LEFT BAY (BOILER & STEAM HALL: x = -22..-7, z = -14..+10, eaveH = 5.4, peak = 3.5) ---
  const hallW = 15.0, hallD = 24.0, eaveH = 5.4;
  buildGableHallShell(-14.5, -2.0, hallW, hallD, eaveH, 3.5, extStuccoMat, tinRoofMat);
  // Front triple arched barred colonial windows
  for (const bx of [-19.5, -14.5, -9.5]) {
    buildColonialArchBay(bx, 10.0, 5.0, eaveH, 4.45, false, true);
  }
  // Exterior Left Wall & Rear Wall (100% solid colliders!)
  addFacWall(-22.0, -2.0, 0.60, hallD, eaveH, plinthH, extStuccoMat, true, 'pabrik-left-wall');
  addFacWall(-14.5, -14.0, hallW, 0.60, eaveH, plinthH, extStuccoMat, true, 'pabrik-rear-left');

  // Towering 22m Colonial Brick Smokestack Chimney + Iron Reinforcement Bands behind Left Hall
  const chimX = -16.8, chimZ = -10.5;
  const chimneyBase = new T.Mesh(new T.BoxGeometry(3.6, 5.8, 3.6), brickChimneyMat);
  chimneyBase.position.set(chimX, 2.9, chimZ); g.add(chimneyBase);
  const chimneyShaft = new T.Mesh(new T.CylinderGeometry(0.92, 1.55, 17.5, 14), brickChimneyMat);
  chimneyShaft.position.set(chimX, 14.2, chimZ); chimneyShaft.castShadow = true; g.add(chimneyShaft);
  for (const ringY of [8.5, 12.0, 15.5, 19.0, 22.8]) {
    const rBand = new T.Mesh(new T.TorusGeometry(1.48 - (ringY - 8.5) * 0.038, 0.07, 6, 16), boilerSteelMat);
    rBand.rotation.x = Math.PI / 2; rBand.position.set(chimX, ringY, chimZ); g.add(rBand);
  }
  addWorldWallCollider(g, chimX, chimZ, rotY, 1.9, 1.9, 'pabrik-chimney', -999, 999, true);

  // Rooftop Steel Water-Tank Trellis Cage above Left Hall (matches left gable silhouette in photo!)
  const wtFrame = new T.Group();
  wtFrame.position.set(-18.5, eaveH + 1.8, 4.5);
  for (const [px, pz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) {
    const leg = new T.Mesh(new T.CylinderGeometry(0.08, 0.09, 3.4, 6), boilerSteelMat);
    leg.position.set(px, 1.7, pz); wtFrame.add(leg);
  }
  const wtBox = new T.Mesh(new T.BoxGeometry(2.3, 1.5, 2.3), tinGalvDarkMat);
  wtBox.position.set(0, 3.6, 0); wtFrame.add(wtBox);
  g.add(wtFrame);

  // Twin Giant Riveted Steam Boilers, Domed End Caps, Firebox Slit & Cast-Iron Valve Wheel inside Left Hall
  const brassValveMat = new T.MeshStandardMaterial({ color: 0xb48a38, roughness: 0.38, metalness: 0.82, envMapIntensity: 0.05 });
  const emberSlitMat = new T.MeshStandardMaterial({ color: 0x7c2d12, emissive: 0xea580c, emissiveIntensity: 0.38 });
  for (const bz of [-6.0, 1.5]) {
    const boiler = new T.Mesh(new T.CylinderGeometry(1.45, 1.45, 7.2, 16), boilerSteelMat);
    boiler.rotation.z = Math.PI / 2;
    boiler.position.set(-14.5, plinthH + 2.05, bz);
    g.add(boiler);
    for (const ex of [-18.1, -10.9]) {
      const cap = new T.Mesh(new T.SphereGeometry(1.44, 14, 10), boilerSteelMat);
      cap.scale.set(0.42, 1, 1); cap.position.set(ex, plinthH + 2.05, bz); g.add(cap);
    }
    for (const bx of [-16.6, -14.5, -12.4]) {
      const band = new T.Mesh(new T.TorusGeometry(1.48, 0.05, 6, 16), factoryTrimMat);
      band.rotation.y = Math.PI / 2; band.position.set(bx, plinthH + 2.05, bz); g.add(band);
    }
    const cradle = new T.Mesh(new T.BoxGeometry(6.8, 1.1, 2.5), factoryTrimMat);
    cradle.position.set(-14.5, plinthH + 0.55, bz);
    g.add(cradle);
    const fireboxDoor = new T.Mesh(new T.BoxGeometry(0.18, 0.72, 0.92), ironBarMat);
    fireboxDoor.position.set(-10.32, plinthH + 1.45, bz); g.add(fireboxDoor);
    const fSlit = new T.Mesh(new T.BoxGeometry(0.06, 0.16, 0.62), emberSlitMat);
    fSlit.position.set(-10.22, plinthH + 1.48, bz); g.add(fSlit);
    const dialRim = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 0.08, 12), brassValveMat);
    dialRim.rotation.z = Math.PI / 2; dialRim.position.set(-10.32, plinthH + 2.65, bz + 0.35); g.add(dialRim);
    const valveWheel = new T.Mesh(new T.TorusGeometry(0.22, 0.032, 6, 12), brassValveMat);
    valveWheel.position.set(-10.30, plinthH + 2.15, bz - 0.55); valveWheel.rotation.y = Math.PI / 2; g.add(valveWheel);
    addWorldWallCollider(g, -14.5, bz, rotY, 3.85, 1.55, 'pabrik-boiler', -999, 999, true);
    const pipe = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 4.8, 8), ironBarMat);
    pipe.position.set(-16.5, plinthH + 4.4, bz);
    g.add(pipe);
  }

  // --- C. CENTER MAIN HALL (OPEN WALKABLE GRAND HALL + MANDOR ARCHIVE OFFICE: x = -7..+9, z = -14..+10) ---
  buildGableHallShell(1.0, -2.0, 16.0, hallD, eaveH, 3.5, extStuccoMat, tinRoofMat, 'PABRIK TUA 1928');
  // Front triple grand OPEN arched entrance bays (players walk right through any arch into the factory!)
  for (const bx of [-4.2, 1.0, 6.2]) {
    buildColonialArchBay(bx, 10.0, 5.2, eaveH, 4.45, true, false);
  }
  addFacWall(1.0, -14.0, 16.0, 0.60, eaveH, plinthH, intStuccoMat, true, 'pabrik-rear-center');
  // Partition piers dividing Left Hall <-> Center Hall (leaving 2 wide 4.8m arch passages open!)
  addFacWall(-7.0, 7.6, 0.55, 4.8, eaveH, plinthH, intStuccoMat, true, 'pabrik-div-lc-1');
  addFacWall(-7.0, -2.0, 0.55, 4.8, eaveH, plinthH, intStuccoMat, true, 'pabrik-div-lc-2');
  addFacWall(-7.0, -11.4, 0.55, 5.2, eaveH, plinthH, intStuccoMat, true, 'pabrik-div-lc-3');

  // Overhead Steel Gantry Crane Bridge Beam inside Center Hall
  const craneBeam = new T.Mesh(new T.BoxGeometry(15.2, 0.52, 0.72), boilerSteelMat);
  craneBeam.position.set(1.0, plinthH + 4.55, -2.5); g.add(craneBeam);
  const craneHook = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 2.2, 6), ironBarMat);
  craneHook.position.set(1.0, plinthH + 3.25, -2.5); g.add(craneHook);

  // Interior Mandor Office Booth (back-left corner of Center Hall: x = -6.5..-0.5, z = -13.6..-7.8)
  addFacWall(-0.5, -12.6, 0.35, 2.2, 3.3, plinthH, intStuccoMat, true, 'pabrik-mandor-e1');
  addFacWall(-0.5, -8.8, 0.35, 2.0, 3.3, plinthH, intStuccoMat, true, 'pabrik-mandor-e2');
  addFacWall(-3.5, -7.8, 6.2, 0.35, 3.3, plinthH, intStuccoMat, true, 'pabrik-mandor-front');
  const mandorRoof = new T.Mesh(new T.BoxGeometry(6.4, 0.20, 6.2), crateWoodMat);
  mandorRoof.position.set(-3.5, plinthH + 3.4, -10.8); g.add(mandorRoof);
  const mandorPlaque = new T.Mesh(new T.BoxGeometry(2.2, 0.42, 0.08), makeFactoryPlaqueMat('KANTOR MANDOR'));
  mandorPlaque.position.set(-0.5, plinthH + 2.8, -10.7); mandorPlaque.rotation.y = Math.PI / 2; g.add(mandorPlaque);

  // Detailed 2-Door Steel Filing Archive Locker & Desk inside Mandor Office
  {
    const lckG = new T.Group(); lckG.position.set(-5.8, plinthH, -12.8);
    const lBody = new T.Mesh(new T.BoxGeometry(1.15, 2.05, 0.72), boilerSteelMat); lBody.position.y = 1.025; lckG.add(lBody);
    const lCrown = new T.Mesh(new T.BoxGeometry(1.20, 0.08, 0.76), factoryTrimMat); lCrown.position.y = 2.07; lckG.add(lCrown);
    for (const dx of [-0.27, 0.27]) {
      const door = new T.Mesh(new T.BoxGeometry(0.48, 1.72, 0.05), tinGalvDarkMat); door.position.set(dx, 1.02, 0.37); lckG.add(door);
      const handle = new T.Mesh(new T.BoxGeometry(0.04, 0.14, 0.04), brassValveMat); handle.position.set(dx + (dx < 0 ? 0.16 : -0.16), 1.02, 0.41); lckG.add(handle);
      for (let vy = 1.62; vy <= 1.78; vy += 0.06) {
        const vent = new T.Mesh(new T.BoxGeometry(0.32, 0.02, 0.02), boilerSteelMat); vent.position.set(dx, vy, 0.40); lckG.add(vent);
      }
    }
    const clasp = new T.Mesh(new T.BoxGeometry(0.10, 0.12, 0.06), brassValveMat); clasp.position.set(0, 1.02, 0.41); lckG.add(clasp);
    g.add(lckG);
  }
  addWorldWallCollider(g, -5.8, -12.8, rotY, 0.62, 0.42, 'pabrik-archive-locker', -999, 999, true);
  {
    const dskG = new T.Group(); dskG.position.set(-3.6, plinthH, -12.6);
    const dTop = new T.Mesh(new T.BoxGeometry(1.9, 0.07, 0.95), crateWoodMat); dTop.position.y = 0.80; dskG.add(dTop);
    const dPed = new T.Mesh(new T.BoxGeometry(0.56, 0.74, 0.84), factoryTrimMat); dPed.position.set(0.62, 0.37, 0); dskG.add(dPed);
    for (const lz of [-0.36, 0.36]) {
      const leg = new T.Mesh(new T.BoxGeometry(0.09, 0.76, 0.09), factoryTrimMat); leg.position.set(-0.84, 0.38, lz); dskG.add(leg);
    }
    g.add(dskG);
  }
  addWorldWallCollider(g, -3.6, -12.6, rotY, 0.98, 0.50, 'pabrik-mandor-desk', -999, 999, true);

  // --- D. RIGHT BAY (OPEN CORRUGATED SAWMILL HANGAR SHED WITH MONITOR ROOF: x = +9..+24, z = -14..+10) ---
  buildGableHallShell(16.5, -2.0, 15.0, hallD, eaveH, 2.8, tinGalvDarkMat, tinGalvDarkMat);
  // Clerestory monitor ridge vent on top of Right Hangar (distinct silhouette on right side of photo!)
  const monitor = new T.Mesh(new T.BoxGeometry(3.8, 1.35, 16.0), tinGalvDarkMat);
  monitor.position.set(16.5, eaveH + 3.15, -2.0); g.add(monitor);

  // Steel Hangar Structural Columns along Right & Partition Lines (all solid colliders!)
  for (const czCol of [-13.5, -6.0, 2.0, 9.6]) {
    for (const cxCol of [9.0, 23.8]) {
      addFacWall(cxCol, czCol, 0.46, 0.46, eaveH, plinthH, boilerSteelMat, true, 'pabrik-shed-col');
    }
  }
  addFacWall(16.5, -14.0, 15.0, 0.45, eaveH, plinthH, tinRoofMat, true, 'pabrik-rear-right');
  addFacWall(24.0, -2.0, 0.45, hallD, 2.4, plinthH, tinRoofMat, true, 'pabrik-right-dwarf-wall');

  // Detailed Heavy Circular Sawmill Carriage Machine (roller conveyor + vertical saw blade + pulley + chute)
  {
    const sawG = new T.Group(); sawG.position.set(16.5, plinthH, -2.0);
    const sawBench = new T.Mesh(new T.BoxGeometry(2.6, 0.72, 8.2), boilerSteelMat);
    sawBench.position.y = 0.44; sawG.add(sawBench);
    for (const lx of [-1.1, 1.1]) for (const lz of [-3.6, -1.2, 1.2, 3.6]) {
      const leg = new T.Mesh(new T.BoxGeometry(0.18, 0.82, 0.18), factoryTrimMat);
      leg.position.set(lx, 0.41, lz); sawG.add(leg);
    }
    for (let rz = -3.4; rz <= 3.4; rz += 1.1) {
      const roller = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 2.2, 10), ironBarMat);
      roller.rotation.z = Math.PI / 2; roller.position.set(0, 0.88, rz); sawG.add(roller);
    }
    const sawCol = new T.Mesh(new T.BoxGeometry(0.65, 2.9, 1.1), drumRustMat);
    sawCol.position.set(-0.95, 1.65, -1.5); sawG.add(sawCol);
    const sawArm = new T.Mesh(new T.BoxGeometry(2.2, 0.48, 0.9), drumRustMat);
    sawArm.position.set(-0.1, 2.95, -1.5); sawG.add(sawArm);
    const sawBlade = new T.Mesh(new T.CylinderGeometry(0.86, 0.86, 0.045, 24), tinGalvDarkMat);
    sawBlade.rotation.z = Math.PI / 2; sawBlade.position.set(0.25, 1.72, -1.5); sawG.add(sawBlade);
    const sawHub = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 0.14, 12), brassValveMat);
    sawHub.rotation.z = Math.PI / 2; sawHub.position.set(0.25, 1.72, -1.5); sawG.add(sawHub);
    const drivePulley = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.24, 14), boilerSteelMat);
    drivePulley.rotation.z = Math.PI / 2; drivePulley.position.set(-1.38, 1.15, -1.5); sawG.add(drivePulley);
    g.add(sawG);
  }
  addWorldWallCollider(g, 16.5, -2.0, rotY, 1.50, 4.25, 'pabrik-saw-machine', -999, 999, true);

  // =========================================================================
  // 3. INTERACTIVE ROLLING OIL DRUMS & PUSHABLE WOODEN CRATES (With Collision!)
  // =========================================================================
  const props: DynamicFactoryProp[] = [];
  const barrelGeo = new T.CylinderGeometry(0.42, 0.42, 0.98, 14);
  const barrelRimGeo = new T.TorusGeometry(0.43, 0.03, 6, 14);
  const crateGeo = new T.BoxGeometry(1.10, 0.95, 1.10);

  const spawnOilDrum = (lx: number, lz: number, baseY: number, preTipped: boolean, yaw: number) => {
    const grp = new T.Group();
    grp.position.set(lx, baseY, lz);
    grp.rotation.y = yaw;
    const piv = new T.Group();
    if (api.createGlbBarrel) {
      piv.add(api.createGlbBarrel(preTipped ? 'metal' : 'oil', 0.94));
    } else {
      const shell = new T.Mesh(barrelGeo, drumRustMat);
      shell.position.y = 0.49; piv.add(shell);
      for (const ry of [0.18, 0.50, 0.84]) {
        const r = new T.Mesh(barrelRimGeo, boilerSteelMat);
        r.rotation.x = Math.PI / 2; r.position.y = ry; piv.add(r);
      }
    }
    grp.add(piv); g.add(grp);
    const tip = preTipped ? Math.PI * 0.5 : 0;
    piv.rotation.z = tip;
    if (preTipped) piv.position.y = 0.42;
    props.push({
      lx, lz, baseY, halfR: 0.48, rotY: yaw,
      vx: 0, vz: 0, vRot: 0, tipAngle: tip, tipTarget: tip, tipSpeed: 0, tipDir: 1,
      rollAngle: 0, canRoll: true, clattered: false, mesh: grp
    });
  };

  const spawnWoodenCrate = (lx: number, lz: number, baseY: number, scale = 1.0, yaw = 0) => {
    const grp = new T.Group();
    grp.position.set(lx, baseY, lz);
    grp.rotation.y = yaw;
    const piv = new T.Group();
    const isCardboard = Math.abs(Math.round(lx + lz)) % 2 === 0;
    if (isCardboard && api.createCardboardBox) {
      const cb = api.createCardboardBox(Math.abs(Math.round(lx * 7 + lz * 11)));
      cb.scale.setScalar(scale);
      piv.add(cb);
    } else {
      const cMat = isCardboard ? (mats.cardboardBoxMat || crateWoodMat) : (mats.woodCrateMat || crateWoodMat);
      const bx = new T.Mesh(crateGeo, cMat);
      bx.scale.set(scale, scale, scale);
      bx.position.y = 0.48 * scale;
      piv.add(bx);
      if (!isCardboard) {
        const cap = new T.Mesh(new T.BoxGeometry(1.14 * scale, 0.05 * scale, 1.14 * scale), factoryTrimMat);
        cap.position.y = 0.94 * scale;
        piv.add(cap);
      }
    }
    grp.add(piv); g.add(grp);
    props.push({
      lx, lz, baseY, halfR: (isCardboard ? 0.36 : 0.54) * scale, rotY: yaw,
      vx: 0, vz: 0, vRot: 0, tipAngle: 0, tipTarget: 0, tipSpeed: 0, tipDir: 1,
      rollAngle: 0, canRoll: false, clattered: false, mesh: grp
    });
  };

  // Scatter rolling drums & crates across Main Hall, Boiler Hall, Hangar & Front Courtyard
  [
    [-3.5, 5.5, false, 0.4], [-1.2, 1.2, true, 1.2], [4.8, 4.2, false, 0.9], [6.5, -4.5, false, 2.1],
    [-11.2, 5.0, false, 0.3], [-19.0, -3.2, true, 0.7], [12.2, 5.5, false, 1.5], [20.5, 3.2, false, 0.2],
    [13.5, -8.5, true, 2.4], [-8.5, 13.8, false, 0.5], [4.2, 14.5, true, 1.1], [15.5, 15.2, false, 0.8]
  ].forEach(([x, z, tip, yaw]) => spawnOilDrum(x as number, z as number, (z as number) > 10.5 ? 0.14 : plinthH, tip as boolean, yaw as number));

  [
    [3.8, -1.8, 1.0, 0.25], [4.9, -2.5, 0.88, 0.65], [-2.5, -3.8, 0.95, 0.12],
    [12.0, 0.8, 1.05, 0.4], [20.8, -7.2, 1.1, 0.18], [-11.5, -9.8, 0.92, 0.8],
    [7.2, 13.5, 0.95, 0.3], [-14.2, 14.8, 1.0, 0.5], [19.0, 14.2, 0.9, 1.1]
  ].forEach(([x, z, sc, yaw]) => spawnWoodenCrate(x as number, z as number, (z as number) > 10.5 ? 0.14 : plinthH, sc as number, yaw as number));

  // =========================================================================
  // 4. OVERGROWN ABANDONED COURTYARD WEEDS, SHRUBS & GROUNDED STONES
  // =========================================================================
  const objTmp = new T.Object3D();
  const facWeedSpots: any[] = [];
  const grassN = 150;
  for (let i = 0; i < grassN; i++) {
    const sideEdge = i < 70;
    const gx = sideEdge ? ((i % 2 === 0 ? -24.5 : 24.5) + (pr(i * 19) - 0.5) * 6.5) : (-25.0 + pr(i * 31) * 52.0);
    const gz = sideEdge ? (-15.0 + pr(i * 41) * 44.0) : (10.8 + pr(i * 47) * 21.0);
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
  const shN = 20;
  for (let i = 0; i < shN; i++) {
    const sx = -24.0 + pr(i * 29 + 3) * 50.0;
    const sz = 12.0 + pr(i * 53 + 7) * 18.5;
    const sc = 0.65 + pr(i * 13) * 0.65;
    facShrubSpots.push({
      x: sx, y: 0.11, z: sz,
      rotY: pr(i * 17) * Math.PI,
      sx: sc * 1.85, sy: sc * 1.60, sz: sc * 1.85,
      tint: 0.78 + pr(i * 31) * 0.24
    });
  }
  api.spawnBushInstances(g, facShrubSpots, {
    lowDetail: false,
    baseTint: [0.25, 0.31, 0.21],
    fallbackGeo: geos?.shrubGeo,
    fallbackMat: factoryShrubMat
  });
  const stoneInst = new T.InstancedMesh(new T.DodecahedronGeometry(0.16, 1), factoryStoneMat, 24);
  for (let i = 0; i < 24; i++) {
    const sx = -23.0 + pr(i * 43 + 5) * 48.0;
    const sz = 11.0 + pr(i * 67 + 2) * 19.5;
    objTmp.position.set(sx, 0.16, sz);
    objTmp.scale.set(0.8 + pr(i) * 0.6, 0.45 + pr(i * 7) * 0.3, 0.7 + pr(i * 3) * 0.55);
    objTmp.rotation.set(pr(i) * 0.4, pr(i * 11) * Math.PI, pr(i * 5) * 0.4);
    objTmp.updateMatrix();
    stoneInst.setMatrixAt(i, objTmp.matrix);
  }
  stoneInst.instanceMatrix.needsUpdate = true;
  g.add(stoneInst);

  // =========================================================================
  // 5. PROP PUSH/ROLL PHYSICS + INDOOR DARKNESS MOOD HOOKS
  // =========================================================================
  let lastFootSeenAt = 0;
  let targetInside = false;
  let curDark = 0;
  let prevPlx = 0, prevPlz = 0, hasPrevP = false;

  const resolveProps = (nx: number, nz: number, _curY: number, rad: number): [number, number] => {
    const [plx0, plz0] = worldToLocalXZ(nx, nz);
    const velX = hasPrevP ? (plx0 - prevPlx) : 0;
    const velZ = hasPrevP ? (plz0 - prevPlz) : 0;
    hasPrevP = true;
    let plx = plx0, plz = plz0;

    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      const dx = plx - p.lx, dz = plz - p.lz;
      const minD = p.halfR + rad;
      const dist = Math.hypot(dx, dz);
      if (dist < minD && dist > 1e-4) {
        const pushNx = dx / dist, pushNz = dz / dist;
        const pen = minD - dist;
        // Player nudges prop & pushes gently aside cleanly
        const pushStr = Math.max(0.65, Math.min(2.8, Math.hypot(velX, velZ) * 45));
        p.vx -= pushNx * (0.45 + pushStr * 0.65);
        p.vz -= pushNz * (0.45 + pushStr * 0.65);
        p.vRot += ((pushNz * velX - pushNx * velZ) * 4.5 + (pushNx - pushNz) * 0.35);
        if (p.tipTarget === 0) {
          p.tipTarget = p.canRoll ? Math.PI * 0.5 : 1.48;
          p.tipDir = pushNx >= 0 ? -1 : 1;
        }
        if (!p.clattered) {
          p.clattered = true;
          sound.playNoiseTrap(false);
        }
        plx += pushNx * pen * 0.45;
        plz += pushNz * pen * 0.45;
      }
    }
    prevPlx = plx; prevPlz = plz;
    return [fx + plx * cosR + plz * sinR, fz - plx * sinR + plz * cosR];
  };

  const updatePropsAndMood = (dt: number) => {
    const goalDark = targetInside ? 0.72 : 0.0;
    curDark += (goalDark - curDark) * Math.min(1, dt * 4.8);
    if (curDark > 0.01) setIndoorDarkness(curDark);
    else setIndoorDarkness(0);

    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      const moving = Math.abs(p.vx) > 0.005 || Math.abs(p.vz) > 0.005;
      const tipping = Math.abs(p.tipTarget - p.tipAngle) > 0.005 || Math.abs(p.tipSpeed) > 0.005;
      if (!moving && !tipping) continue;

      if (moving) {
        p.lx += p.vx * dt;
        p.lz += p.vz * dt;
        p.rotY += p.vRot * dt;
        const spd = Math.hypot(p.vx, p.vz);
        if (p.canRoll && p.tipAngle > 0.45) p.rollAngle += spd * dt * 2.2;
        const drag = Math.exp(-dt * (p.canRoll ? 3.2 : 6.0));
        p.vx *= drag; p.vz *= drag; p.vRot *= drag;
        p.lx = Math.max(-21.2, Math.min(23.2, p.lx));
        p.lz = Math.max(-13.2, Math.min(28.0, p.lz));

        // Collide sliding/rolling props against solid factory walls
        const wx = fx + p.lx * cosR + p.lz * sinR;
        const wz = fz - p.lx * sinR + p.lz * cosR;
        const [rx, rz] = resolveWalkBoxes(wx, wz, p.halfR, false, p.baseY);
        if (Math.hypot(rx - wx, rz - wz) > 0.005) {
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
    evalFloorY: (wx, wz) => {
      lastFootSeenAt = 0.25;
      const [plx, plz] = worldToLocalXZ(wx, wz);
      const insideClosed = plx >= -22.2 && plx <= 9.2 && plz >= -14.2 && plz <= 10.2;
      const insideHangar = plx > 9.2 && plx <= 24.2 && plz >= -14.2 && plz <= 10.2;
      targetInside = insideClosed || insideHangar;
      if (insideClosed || insideHangar) return groundY - 0.10 + plinthH;
      if (plx >= -28 && plx <= 29 && plz > 10.2 && plz <= 32.0) return groundY - 0.10 + 0.14;
      return null;
    },
    resolveProps: (nx, nz, curY, rad) => {
      lastFootSeenAt = 0.25;
      return resolveProps(nx, nz, curY, rad);
    },
    update: (dt) => {
      if (lastFootSeenAt > 0) lastFootSeenAt = Math.max(0, lastFootSeenAt - dt);
      else targetInside = false;
      updatePropsAndMood(dt);
    }
  });

  g.updateMatrixWorld(true);
  const hallLight = new T.Vector3(1.0, 4.8, 0).applyMatrix4(g.matrixWorld);
  registerWarmLight(hallLight.x, hallLight.y, hallLight.z, 0xf59e0b, 0.85, 26);

  // Hiding spots & clue spawn spots inside factory bays
  const hideCenter = expPt(g, -13.5, plinthH, -2.5);
  HIDING_SPOTS.push({ x: hideCenter.x, z: hideCenter.z, r: 2.8, label: 'Balik Boiler Uap Pabrik 1928', sectorTag: 'pabrik' });
  const hideRight = expPt(g, 19.5, plinthH, -4.5);
  HIDING_SPOTS.push({ x: hideRight.x, z: hideRight.z, r: 2.6, label: 'Balik Mesin Gergaji Hanggar', sectorTag: 'pabrik' });

  const arsipWorld = expPt(g, -5.8, plinthH + 0.4, -12.2);
  randomLootSpots.push({ x: arsipWorld.x + 1.8, y: groundY + plinthH, z: arsipWorld.z + 1.2, zoneId: 'pabrikKayu', zoneName: 'Pabrik Kayu Tua 1928' });

  exploreZones.push({
    id: 'pabrik-main', name: 'Pabrik Kayu Kolonial 1928', peaceful: false,
    group: g, x: fx, y: groundY, z: fz, radius: 38,
    patPts: [expPt(g, 1, plinthH, 4), expPt(g, -13, plinthH, 0), expPt(g, 16, plinthH, 2)],
    sectorTag: 'pabrik'
  });

  // =========================================================================
  // 6. SATELLITE INDUSTRIAL OUTBUILDINGS + NPC PAK RIDWAN + ACCESS CARD MISSION
  // =========================================================================
  for (const hc of [
    { u: 0.22, side: 1, title: 'GUDANG LOGISTIK SELATAN' },
    { u: 0.36, side: -1, title: 'POS TIMBANGAN KAYU' },
    { u: 0.78, side: 1, title: 'DEPOT KONTAINER UTARA' }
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

  // Colonial Administrator Villa & Security Gatehouse + Pak Ridwan
  const admF = frames[Math.floor(0.43 * (frames.length - 1))];
  const admX = admF.x + admF.rx * (admF.halfW + 14.5), admZ = admF.z + admF.rz * (admF.halfW + 14.5);
  buildColonialHouse(sectorGrp, admX, admZ, admF.heading - Math.PI / 2, {
    w: 11.6, d: 9.2, h: 4.0,
    signLabel: 'LOJI ADMINISTRATUR 1928',
    hideLabel: 'Dalam Loji Administratur Pabrik'
  });

  const secF = frames[Math.floor(0.26 * (frames.length - 1))];
  const secX = secF.x - secF.rx * (secF.halfW + 9.0), secZ = secF.z - secF.rz * (secF.halfW + 9.0);
  buildTownHouse(sectorGrp, secX, secZ, secF.heading + Math.PI / 2, { w: 5.4, d: 4.8, floors: 1, signLabel: 'POS SATPAM PABRIK', hidingSpot: true });
  createVillagerNPC({
    id: 'pakRidwanPabrik',
    name: 'Pak Ridwan',
    role: 'Satpam Shift Malam Pabrik',
    wx: secX + 3.2, wz: secZ + 3.2, rotY: 0.4,
    shirtHex: 0x1e3a8a, hatStyle: 'cap', capHex: 0x172554, hasLantern: true, canWarm: true,
    greeting: '"Pabrik tua 1928 di depan sana sekarang kosong bersemak. Kartu akses kantor mandornya tadi jatuh dekat Depot Kontainer Utara!"',
    loreLines: ['"Hati-hati masuk ke aula mesin pabrik tua itu — gelap dan penuh drum oli berkarat."'],
    tipText: '"Cari Kartu Akses Mandor di dekat Depot Kontainer Utara (u ~ 76%), lalu buka Loker Arsip di Kantor Mandor pabrik utama!"'
  });

  const cardF = frames[Math.floor(0.76 * (frames.length - 1))];
  const cardX = cardF.x + cardF.rx * (cardF.halfW + 4.4), cardZ = cardF.z + cardF.rz * (cardF.halfW + 4.4);
  const cardGroundY = computeWorldTerrainHeight(cardX, cardZ);
  const cardCrate = new T.Mesh(new T.BoxGeometry(0.68, 0.46, 0.68), mats.expWoodMat);
  cardCrate.position.set(cardX, cardGroundY + 0.21, cardZ);
  sectorGrp.add(cardCrate);
  const cardMesh = new T.Mesh(
    new T.BoxGeometry(0.28, 0.025, 0.18),
    new T.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.35, roughness: 0.4 })
  );
  cardMesh.position.set(cardX, cardGroundY + 0.46, cardZ);
  cardMesh.rotation.y = 0.45;
  sectorGrp.add(cardMesh);
  const cardAura = api.createItemAura({ radius: 0.44, height: 1.32 });
  cardAura.position.set(cardX, cardGroundY + 0.445, cardZ);
  sectorGrp.add(cardAura);
  if (story.hasFactoryCard) { cardMesh.visible = false; cardAura.visible = false; }

  activeSectorInteractables.push(
    {
      id: 'take-factory-card',
      label: '🪪 Ambil Kartu Akses Mandor Pabrik',
      x: cardX, z: cardZ, radius: 3.5,
      canInteract: () => !getStory().hasFactoryCard,
      onInteract: () => {
        const s = getStory();
        s.hasFactoryCard = true;
        cardMesh.visible = false;
        cardAura.visible = false;
        sound.playUnlock();
        showSubtitle('Pengemudi', '"Kartu Akses Mandor! Sekarang buka Loker Arsip di Kantor Mandor dalam Pabrik Tua 1928!"', null, 4.6);
        updateStoryUI();
      }
    },
    {
      id: 'open-factory-archive',
      label: () => getStory().hasFactoryCard ? '🔐 Buka Loker Arsip Mandor' : '🔒 Loker Arsip Terkunci (Butuh Kartu Mandor)',
      x: arsipWorld.x, z: arsipWorld.z, radius: 4.2,
      canInteract: () => !getStory().factoryArchiveOpened,
      onInteract: () => {
        const s = getStory();
        if (!s.hasFactoryCard) {
          sound.playNoiseTrap(false);
          showSubtitle('Pengemudi', '"Loker arsip mandor terkunci kartu elektronik. Coba periksa sekitar Depot Kontainer di bagian utara pabrik!"', null, 4.8);
          return;
        }
        s.factoryArchiveOpened = true;
        s.sanity = Math.min(100, s.sanity + 25);
        sound.playCheckpointChime();
        showToast('Arsip Pabrik Terbuka! (+25% Fokus)');
        updateStoryUI();
        if (openDocumentModal) {
          openDocumentModal({
            id: 'doc-log-pabrik',
            title: 'Catatan Shift Malam Pabrik',
            source: 'Loker Arsip Blok D (Pabrik 1928)',
            style: 'printed',
            header: 'LOG PENJAGAAN SHIFT MALAM PABRIK',
            subHeader: 'NV Houtzagerij Kolonial • Sektor Industri Barat',
            lines: [
              'PUKUL 23:15 WIB — Mobil luar terlihat berteduh di aula gergaji.',
              'PENGEMUDI : [[RAKA PRATAMA]] (tampak panik membawa kamera)',
              'ARAH BERANGKAT : Melaju menuju Jalur Menara Pandang Selatan.',
              'CATATAN : Mesin gergaji mati mendadak saat kabut masuk hanggar.'
            ],
            stamp: 'ARSIP BLOK D',
            footerNote: 'Formulir cetak shift harian pabrik kayu.',
            targetX: arsipWorld.x, targetY: arsipWorld.y + 1.2, targetZ: arsipWorld.z,
            onAfterClose: () => showSubtitle('Catatan Shift Malam Pabrik', '"Tertulis log gerbang: Raka sempat berteduh di aula pabrik sebelum melaju menuju Jalur Menara Pandang Selatan!"', null, 5.4)
          });
        }
      }
    }
  );
}
