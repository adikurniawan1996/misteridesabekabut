import * as THREE from 'three';

export interface BridgePathFrame {
  x: number;
  y: number;
  z: number;
  rx: number;
  rz: number;
  heading: number;
}

export interface BridgeCollider {
  cx: number;
  cz: number;
  rotY: number;
  hx: number;
  hz: number;
  minY: number;
  maxY: number;
  tag: string;
  carSolid: boolean;
}

export interface ColonialBridgeOptions {
  /** Optional world-space path frames (supports curved or sloped bridges). If omitted, builds a straight bridge of `lengthMeters`. */
  frames?: BridgePathFrame[];
  /** Total span length when building a standalone straight bridge (default: 60.0m = 3 x 20m segments). */
  lengthMeters?: number;
  /** Target modular truss segment length (default: 20.0m). */
  segmentLength?: number;
  /** Clear road width between curbs (default: 7.50m). */
  roadWidth?: number;
  /** Sidewalk width on each side (default: 0.75m -> outer width ~9.0m). */
  sidewalkWidth?: number;
  /** Truss / portal clear height (default: 5.80m). */
  trussHeight?: number;
  /** Water surface elevation so piers anchor solidly below the riverbed (default: -6.0m relative to deck if omitted). */
  waterY?: number;
  /** Optional shared road asphalt material. */
  asphaltMat?: THREE.Material;
  /** Optional callback to register each extracted AABB/OBB collider. */
  onRegisterCollider?: (col: BridgeCollider) => void;
  /** Optional callback to register warm gooseneck street lights. */
  onRegisterLight?: (x: number, y: number, z: number, colorHex: number, intensity: number, dist: number) => void;
}

export interface ColonialBridgeResult {
  group: THREE.Group;
  colliders: BridgeCollider[];
  segmentCount: number;
  totalLengthMeters: number;
  stats: {
    trussInstances: number;
    girderInstances: number;
    railInstances: number;
    pierCount: number;
    lampCount: number;
  };
}

interface BridgeTexCache {
  rivetedSteel: THREE.CanvasTexture;
  weatheredConcrete: THREE.CanvasTexture;
  abutmentStone: THREE.CanvasTexture;
  wetAsphalt: THREE.CanvasTexture;
  lampGlow: THREE.CanvasTexture;
}

let cachedBridgeTex: BridgeTexCache | null = null;

function ensureBridgeTextures(T: typeof THREE): BridgeTexCache {
  if (cachedBridgeTex) return cachedBridgeTex;

  const mkCanvas = (w: number, h: number) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  const wrap = (c: HTMLCanvasElement, rx = 1, ry = 1) => {
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    t.wrapS = T.RepeatWrapping;
    t.wrapT = T.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return t;
  };

  // 1. Dark Rusted Riveted Steel (#2d3133 base with rust streaks & rivets)
  const sc = mkCanvas(128, 128);
  const sctx = sc.getContext('2d');
  if (sctx) {
    sctx.fillStyle = '#2d3133';
    sctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 24; i++) {
      sctx.fillStyle = i % 2 === 0 ? 'rgba(72, 38, 22, 0.34)' : 'rgba(16, 18, 20, 0.36)';
      sctx.fillRect((i * 29) % 116, (i * 17) % 100, 10 + (i % 8), 24 + (i % 20));
    }
    sctx.fillStyle = '#474c50';
    for (let y = 10; y < 128; y += 22) {
      sctx.beginPath(); sctx.arc(14, y, 2.6, 0, Math.PI * 2); sctx.fill();
      sctx.beginPath(); sctx.arc(114, y, 2.6, 0, Math.PI * 2); sctx.fill();
    }
  }
  const rivetedSteel = wrap(sc, 1, 2);

  // 2. Weathered Concrete for Piers & Sidewalks (waterline moss & rain stains)
  const cc = mkCanvas(256, 256);
  const cctx = cc.getContext('2d');
  if (cctx) {
    cctx.fillStyle = '#5a5952';
    cctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 45; i++) {
      const sx = (i * 53) % 256;
      const sh = 40 + ((i * 29) % 170);
      const sg = cctx.createLinearGradient(0, 0, 0, sh);
      sg.addColorStop(0, 'rgba(24, 25, 22, 0.34)');
      sg.addColorStop(1, 'rgba(24, 25, 22, 0)');
      cctx.fillStyle = sg;
      cctx.fillRect(sx, 0, 5 + (i % 7), sh);
    }
    const mg = cctx.createLinearGradient(0, 160, 0, 256);
    mg.addColorStop(0, 'rgba(24, 34, 20, 0)');
    mg.addColorStop(1, 'rgba(20, 32, 18, 0.65)');
    cctx.fillStyle = mg;
    cctx.fillRect(0, 160, 256, 96);
  }
  const weatheredConcrete = wrap(cc, 2, 2);

  // 3. River-Stone Masonry for Abutments (Oprit Batu Kali)
  const ac = mkCanvas(256, 256);
  const actx = ac.getContext('2d');
  if (actx) {
    actx.fillStyle = '#282926';
    actx.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 10; r++) {
      const off = (r % 2) * 18;
      for (let c = -1; c < 8; c++) {
        const n = ((r * 41 + c * 67) & 255) / 255;
        const sh = Math.round(56 + n * 30);
        actx.fillStyle = `rgb(${sh},${sh - 1},${sh - 4})`;
        actx.fillRect(c * 36 + off + 2, r * 25.6 + 2, 32, 21.5);
      }
    }
  }
  const abutmentStone = wrap(ac, 2, 2);

  // 4. Wet Weathered Asphalt Deck with Center Dashed Line & Edge Stripes
  const rc = mkCanvas(256, 256);
  const rctx = rc.getContext('2d');
  if (rctx) {
    rctx.fillStyle = '#242628';
    rctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) {
      const x = (i * 73) % 256;
      const y = (i * 139) % 256;
      const sh = 26 + (i % 20);
      rctx.fillStyle = `rgb(${sh},${sh + 1},${sh + 2})`;
      rctx.fillRect(x, y, 3, 3);
    }
    // Faded white edge lines
    rctx.fillStyle = 'rgba(182, 180, 170, 0.55)';
    rctx.fillRect(10, 0, 6, 256);
    rctx.fillRect(240, 0, 6, 256);
    // Dashed center divider
    rctx.fillStyle = 'rgba(176, 170, 152, 0.52)';
    rctx.fillRect(125, 24, 6, 92);
    rctx.fillRect(125, 156, 6, 92);
  }
  const wetAsphalt = wrap(rc, 1, 1);

  // 5. Soft Warm Gooseneck Lamp Fake Glow
  const lc = mkCanvas(64, 64);
  const lctx = lc.getContext('2d');
  if (lctx) {
    const g = lctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255, 214, 130, 0.85)');
    g.addColorStop(0.35, 'rgba(245, 170, 66, 0.32)');
    g.addColorStop(1, 'rgba(245, 170, 66, 0)');
    lctx.fillStyle = g;
    lctx.fillRect(0, 0, 64, 64);
  }
  const lampGlow = new T.CanvasTexture(lc);
  lampGlow.encoding = T.sRGBEncoding;

  cachedBridgeTex = {
    rivetedSteel,
    weatheredConcrete,
    abutmentStone,
    wetAsphalt,
    lampGlow
  };
  return cachedBridgeTex;
}

/**
 * Helper to compute a 4x4 transformation matrix aligning a unit-Y box (1x1x1)
 * between two 3D points `p0` and `p1` with cross-section `(thickX, thickZ)`.
 */
function makeBeamMatrix(
  T: typeof THREE,
  p0: THREE.Vector3,
  p1: THREE.Vector3,
  thickX: number,
  thickZ: number
): THREE.Matrix4 {
  const dir = p1.clone().sub(p0);
  const len = dir.length();
  const mid = p0.clone().add(p1).multiplyScalar(0.5);
  const up = new T.Vector3(0, 1, 0);
  const quat = new T.Quaternion();
  if (len > 1e-5) {
    quat.setFromUnitVectors(up, dir.divideScalar(len));
  }
  return new T.Matrix4().compose(mid, quat, new T.Vector3(thickX, Math.max(0.01, len), thickZ));
}

/**
 * Reusable 1930s Dutch Colonial Riveted Steel Truss Bridge (Warren/Pratt style).
 * Supports BOTH:
 * - Standalone straight placement (`lengthMeters`, default 60m = 3 x 20m segments)
 * - Curved/sloped world road integration (`frames` from `roadFrames` where `isBridge === true`)
 * Uses InstancedMesh for all truss members, girders, and guardrails to keep draw calls minimal.
 */
export function buildColonialBridge(
  T: typeof THREE,
  options: ColonialBridgeOptions = {}
): ColonialBridgeResult {
  const tex = ensureBridgeTextures(T);
  const grp = new T.Group();
  grp.name = 'ColonialSteelTrussBridge_1930';

  const roadW = options.roadWidth ?? 7.50;
  const walkW = options.sidewalkWidth ?? 0.75;
  const halfRoad = roadW * 0.5;          // 3.75m
  const halfOuter = halfRoad + walkW;    // 4.50m (total 9.0m)
  const trussX = halfRoad + 0.48;        // 4.23m (centered inside sidewalk/curb edge)
  const trussH = options.trussHeight ?? 5.80;
  const targetSegLen = options.segmentLength ?? 20.0;

  // Build or normalize path frames
  let srcFrames: BridgePathFrame[] = [];
  if (options.frames && options.frames.length >= 2) {
    srcFrames = options.frames;
  } else {
    const len = Math.max(20, options.lengthMeters ?? 60.0);
    const steps = Math.max(12, Math.round(len / 2.5));
    for (let i = 0; i <= steps; i++) {
      const z = -len * 0.5 + (i / steps) * len;
      srcFrames.push({ x: 0, y: 0, z, rx: 1, rz: 0, heading: 0 });
    }
  }

  // Compute cumulative arc length along frames
  const cumS: number[] = [0];
  for (let i = 1; i < srcFrames.length; i++) {
    const a = srcFrames[i - 1];
    const b = srcFrames[i];
    cumS.push(cumS[i - 1] + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z));
  }
  const totalLen = cumS[cumS.length - 1];
  const segmentCount = Math.max(1, Math.round(totalLen / targetSegLen));

  // Sample interpolated frame at arc distance `s` in [0, totalLen]
  const sampleAtS = (sRaw: number): BridgePathFrame => {
    const s = Math.max(0, Math.min(totalLen, sRaw));
    let lo = 0;
    let hi = cumS.length - 1;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (cumS[mid] <= s) lo = mid;
      else hi = mid;
    }
    const a = srcFrames[lo];
    const b = srcFrames[hi];
    const span = cumS[hi] - cumS[lo] || 1;
    const t = (s - cumS[lo]) / span;
    const rx = a.rx + (b.rx - a.rx) * t;
    const rz = a.rz + (b.rz - a.rz) * t;
    const rLen = Math.hypot(rx, rz) || 1;
    const dh = Math.atan2(Math.sin(b.heading - a.heading), Math.cos(b.heading - a.heading));
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      z: a.z + (b.z - a.z) * t,
      rx: rx / rLen,
      rz: rz / rLen,
      heading: a.heading + dh * t
    };
  };

  const ptOnFrame = (f: BridgePathFrame, lat: number, yOff: number): THREE.Vector3 =>
    new T.Vector3(f.x + f.rx * lat, f.y + yOff, f.z + f.rz * lat);

  // Materials (colonial rusted steel #2d3133, weathered concrete, wet asphalt)
  const steelMat = new T.MeshStandardMaterial({
    map: tex.rivetedSteel,
    color: 0xb8bec2,
    roughness: 0.75,
    metalness: 0.60,
    envMapIntensity: 0.08
  });
  const concreteMat = new T.MeshStandardMaterial({
    map: tex.weatheredConcrete,
    roughness: 0.92,
    metalness: 0.03,
    envMapIntensity: 0.03
  });
  const stoneMat = new T.MeshStandardMaterial({
    map: tex.abutmentStone,
    roughness: 0.94,
    metalness: 0.02,
    envMapIntensity: 0.02
  });
  const asphaltMat =
    options.asphaltMat ||
    new T.MeshStandardMaterial({
      map: tex.wetAsphalt,
      roughness: 0.78,
      metalness: 0.08,
      envMapIntensity: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
  const lampHousingMat = new T.MeshStandardMaterial({ color: 0x1e2226, roughness: 0.72, metalness: 0.55 });
  const lampBulbMat = new T.MeshBasicMaterial({ color: 0xf7c56e });
  const lampGlowMat = new T.MeshBasicMaterial({
    map: tex.lampGlow,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide
  });

  // =========================================================================
  // 1. CONTINUOUS WET ASPHALT DECK (7.50m) + CONCRETE SIDEWALKS (0.75m x 2) + DECK SLAB
  // =========================================================================
  const deckSteps = Math.max(16, Math.ceil(totalLen / 3.0));
  const roadPos: number[] = [];
  const roadUv: number[] = [];
  const roadIdx: number[] = [];
  const deckSlabPos: number[] = [];
  const deckSlabUv: number[] = [];
  const deckSlabIdx: number[] = [];
  const walkPos: number[] = [];
  const walkUv: number[] = [];
  const walkIdx: number[] = [];

  for (let i = 0; i <= deckSteps; i++) {
    const s = (i / deckSteps) * totalLen;
    const f = sampleAtS(s);
    const vCoord = s / 8.0;

    // Road asphalt surface (y + 0.045 so cleanly above road spline with zero z-fighting)
    const rl = ptOnFrame(f, -halfRoad, 0.045);
    const rr = ptOnFrame(f, halfRoad, 0.045);
    roadPos.push(rl.x, rl.y, rl.z, rr.x, rr.y, rr.z);
    roadUv.push(0, vCoord, 1, vCoord);

    // Underside structural deck slab & outer fascia beam (width = halfOuter*2, thickness 0.62m)
    const slTopL = ptOnFrame(f, -halfOuter - 0.12, 0.02);
    const slBotL = ptOnFrame(f, -halfOuter - 0.12, -0.60);
    const slBotR = ptOnFrame(f, halfOuter + 0.12, -0.60);
    const slTopR = ptOnFrame(f, halfOuter + 0.12, 0.02);
    deckSlabPos.push(
      slTopL.x, slTopL.y, slTopL.z,
      slBotL.x, slBotL.y, slBotL.z,
      slBotR.x, slBotR.y, slBotR.z,
      slTopR.x, slTopR.y, slTopR.z
    );
    deckSlabUv.push(0, vCoord, 0.25, vCoord, 0.75, vCoord, 1, vCoord);

    // Raised concrete sidewalks (0.75m each side, curb height +0.22m)
    for (const side of [-1, 1]) {
      const inFoot = ptOnFrame(f, side * halfRoad, 0.01);
      const inTop = ptOnFrame(f, side * (halfRoad + 0.06), 0.22);
      const outTop = ptOnFrame(f, side * halfOuter, 0.22);
      walkPos.push(inFoot.x, inFoot.y, inFoot.z, inTop.x, inTop.y, inTop.z, outTop.x, outTop.y, outTop.z);
      walkUv.push(0, vCoord, 0.25, vCoord, 1, vCoord);
    }

    if (i < deckSteps) {
      const a = i * 2;
      const b = (i + 1) * 2;
      roadIdx.push(a, b, a + 1, a + 1, b, b + 1);

      const d0 = i * 4;
      const d1 = (i + 1) * 4;
      for (let c = 0; c < 3; c++) {
        deckSlabIdx.push(d0 + c, d0 + c + 1, d1 + c, d0 + c + 1, d1 + c + 1, d1 + c);
      }

      for (let ws = 0; ws < 2; ws++) {
        const w0 = i * 6 + ws * 3;
        const w1 = (i + 1) * 6 + ws * 3;
        if (ws === 0) {
          walkIdx.push(w0, w1, w0 + 1, w0 + 1, w1, w1 + 1);
          walkIdx.push(w0 + 1, w1 + 1, w0 + 2, w0 + 2, w1 + 1, w1 + 2);
        } else {
          walkIdx.push(w0, w0 + 1, w1, w0 + 1, w1 + 1, w1);
          walkIdx.push(w0 + 1, w0 + 2, w1 + 1, w0 + 2, w1 + 2, w1 + 1);
        }
      }
    }
  }

  const mkGeo = (pos: number[], uv: number[], idx: number[]) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };

  const roadMesh = new T.Mesh(mkGeo(roadPos, roadUv, roadIdx), asphaltMat);
  roadMesh.receiveShadow = true;
  grp.add(roadMesh);

  const slabMesh = new T.Mesh(mkGeo(deckSlabPos, deckSlabUv, deckSlabIdx), concreteMat);
  slabMesh.castShadow = true;
  slabMesh.receiveShadow = true;
  grp.add(slabMesh);

  const walkMesh = new T.Mesh(mkGeo(walkPos, walkUv, walkIdx), concreteMat);
  walkMesh.castShadow = true;
  walkMesh.receiveShadow = true;
  grp.add(walkMesh);

  // =========================================================================
  // 2. WARREN / PRATT RIVETED STEEL TRUSS + I-BEAM GIRDERS + GUARDRAILS (INSTANCED)
  // =========================================================================
  const trussMatrices: THREE.Matrix4[] = [];
  const girderMatrices: THREE.Matrix4[] = [];
  const railMatrices: THREE.Matrix4[] = [];
  const colliders: BridgeCollider[] = [];

  const addCol = (cx: number, cz: number, rotY: number, hx: number, hz: number, minY: number, maxY: number, tag: string) => {
    const c: BridgeCollider = { cx, cz, rotY, hx, hz, minY, maxY, tag, carSolid: true };
    colliders.push(c);
    options.onRegisterCollider?.(c);
  };

  const actualSegLen = totalLen / segmentCount;
  const baysPerSeg = 6; // 6 bays per ~20m truss span (end sloped bays + 4 interior Warren/Pratt bays)
  const bayLen = actualSegLen / baysPerSeg;

  for (let seg = 0; seg < segmentCount; seg++) {
    const sStart = seg * actualSegLen;

    // Sample nodes along this segment
    const segFrames: BridgePathFrame[] = [];
    for (let b = 0; b <= baysPerSeg; b++) {
      segFrames.push(sampleAtS(sStart + b * bayLen));
    }

    // Bottom chords, top chords, verticals, Warren/Pratt diagonals & overhead portal/top bracing
    for (const side of [-1, 1]) {
      const lat = side * trussX;
      for (let b = 0; b < baysPerSeg; b++) {
        const f0 = segFrames[b];
        const f1 = segFrames[b + 1];

        const bot0 = ptOnFrame(f0, lat, 0.24);
        const bot1 = ptOnFrame(f1, lat, 0.24);
        // Bottom steel chord beam
        trussMatrices.push(makeBeamMatrix(T, bot0, bot1, 0.28, 0.28));

        // Trapezoidal colonial truss profile: first & last bay slope at 45° up to trussH!
        if (b === 0) {
          const top1 = ptOnFrame(f1, lat, trussH);
          trussMatrices.push(makeBeamMatrix(T, bot0, top1, 0.34, 0.34)); // sloped portal end-post
        } else if (b === baysPerSeg - 1) {
          const top0 = ptOnFrame(f0, lat, trussH);
          trussMatrices.push(makeBeamMatrix(T, top0, bot1, 0.34, 0.34)); // sloped portal end-post
        } else {
          const top0 = ptOnFrame(f0, lat, trussH);
          const top1 = ptOnFrame(f1, lat, trussH);
          // Heavy top chord
          trussMatrices.push(makeBeamMatrix(T, top0, top1, 0.32, 0.32));
          // Vertical post at b
          trussMatrices.push(makeBeamMatrix(T, bot0, top0, 0.22, 0.22));
          // Pratt/Warren X-diagonal web members
          trussMatrices.push(makeBeamMatrix(T, bot0, top1, 0.16, 0.16));
          trussMatrices.push(makeBeamMatrix(T, top0, bot1, 0.16, 0.16));
        }

        // Guardrail posts & 2 horizontal steel guard bars along outer sidewalk edge
        const railLat = side * (halfOuter - 0.08);
        const r0Low = ptOnFrame(f0, railLat, 0.22);
        const r0Top = ptOnFrame(f0, railLat, 1.18);
        railMatrices.push(makeBeamMatrix(T, r0Low, r0Top, 0.08, 0.08));
        const rMid0 = ptOnFrame(f0, railLat, 0.68);
        const rMid1 = ptOnFrame(f1, railLat, 0.68);
        const rTop0 = ptOnFrame(f0, railLat, 1.12);
        const rTop1 = ptOnFrame(f1, railLat, 1.12);
        railMatrices.push(makeBeamMatrix(T, rMid0, rMid1, 0.07, 0.09));
        railMatrices.push(makeBeamMatrix(T, rTop0, rTop1, 0.09, 0.11));
      }
      // Final vertical post at bay b = baysPerSeg - 1
      const fLastTop = segFrames[baysPerSeg - 1];
      trussMatrices.push(
        makeBeamMatrix(T, ptOnFrame(fLastTop, lat, 0.24), ptOnFrame(fLastTop, lat, trussH), 0.22, 0.22)
      );
    }

    // Overhead Portal Arch Frames (b = 1 and b = baysPerSeg - 1) & Top Lateral Wind Bracing
    for (let b = 1; b <= baysPerSeg - 1; b++) {
      const f = segFrames[b];
      const topL = ptOnFrame(f, -trussX, trussH);
      const topR = ptOnFrame(f, trussX, trussH);
      const isPortal = b === 1 || b === baysPerSeg - 1;

      // Top transverse crossbeam
      trussMatrices.push(makeBeamMatrix(T, topL, topR, isPortal ? 0.30 : 0.20, isPortal ? 0.30 : 0.20));

      if (isPortal) {
        // Iconic curved/arched colonial portal lower chord + lattice web & knee braces (clear headroom >= 5.2m)
        const lowL = ptOnFrame(f, -trussX, trussH - 0.85);
        const lowR = ptOnFrame(f, trussX, trussH - 0.85);
        const archMid = ptOnFrame(f, 0, trussH - 0.55);
        const archQ1 = ptOnFrame(f, -trussX * 0.55, trussH - 0.66);
        const archQ3 = ptOnFrame(f, trussX * 0.55, trussH - 0.66);
        trussMatrices.push(makeBeamMatrix(T, lowL, archQ1, 0.20, 0.20));
        trussMatrices.push(makeBeamMatrix(T, archQ1, archMid, 0.20, 0.20));
        trussMatrices.push(makeBeamMatrix(T, archMid, archQ3, 0.20, 0.20));
        trussMatrices.push(makeBeamMatrix(T, archQ3, lowR, 0.20, 0.20));
        // Knee-brace haunches down the portal columns
        trussMatrices.push(makeBeamMatrix(T, ptOnFrame(f, -trussX, trussH - 1.55), archQ1, 0.18, 0.18));
        trussMatrices.push(makeBeamMatrix(T, ptOnFrame(f, trussX, trussH - 1.55), archQ3, 0.18, 0.18));
        // Lattice vertical/diagonal ties inside portal header
        for (const frac of [-0.6, -0.25, 0.25, 0.6]) {
          trussMatrices.push(
            makeBeamMatrix(T, ptOnFrame(f, trussX * frac, trussH - 0.65), ptOnFrame(f, trussX * frac, trussH), 0.10, 0.10)
          );
        }
      }

      // Top overhead X-bracing between adjacent bays
      if (b < baysPerSeg - 1) {
        const fn = segFrames[b + 1];
        trussMatrices.push(makeBeamMatrix(T, topL, ptOnFrame(fn, trussX, trussH), 0.12, 0.12));
        trussMatrices.push(makeBeamMatrix(T, topR, ptOnFrame(fn, -trussX, trussH), 0.12, 0.12));
      }
    }

    // Under-Deck Steel I-Beam Girders & Transverse Floor Beams
    for (let b = 0; b <= baysPerSeg; b++) {
      const f = segFrames[b];
      // Transverse floor I-beam under deck
      girderMatrices.push(makeBeamMatrix(T, ptOnFrame(f, -halfOuter, -0.78), ptOnFrame(f, halfOuter, -0.78), 0.26, 0.34));
      if (b < baysPerSeg) {
        const fn = segFrames[b + 1];
        // 4 longitudinal I-beam stringers
        for (const gx of [-trussX, -1.65, 1.65, trussX]) {
          girderMatrices.push(makeBeamMatrix(T, ptOnFrame(f, gx, -0.82), ptOnFrame(fn, gx, -0.82), 0.24, 0.38));
        }
      }
    }

    // Automatic AABB/OBB Colliders for left & right guardrails/truss walls of this segment
    const fMid = sampleAtS(sStart + actualSegLen * 0.5);
    for (const side of [-1, 1]) {
      const cp = ptOnFrame(fMid, side * (halfRoad + 0.52), 0);
      addCol(cp.x, cp.z, fMid.heading, 0.42, actualSegLen * 0.5 + 0.15, fMid.y - 0.8, fMid.y + trussH, `bridge-rail-${seg}-${side > 0 ? 'r' : 'l'}`);
    }
  }

  // Build 3 lightweight InstancedMeshes for all steel structure
  const unitBoxGeo = new T.BoxGeometry(1, 1, 1);

  const trussInst = new T.InstancedMesh(unitBoxGeo, steelMat, trussMatrices.length);
  for (let i = 0; i < trussMatrices.length; i++) trussInst.setMatrixAt(i, trussMatrices[i]);
  trussInst.instanceMatrix.needsUpdate = true;
  trussInst.castShadow = true;
  trussInst.receiveShadow = true;
  trussInst.frustumCulled = false;
  grp.add(trussInst);

  const girderInst = new T.InstancedMesh(unitBoxGeo, steelMat, girderMatrices.length);
  for (let i = 0; i < girderMatrices.length; i++) girderInst.setMatrixAt(i, girderMatrices[i]);
  girderInst.instanceMatrix.needsUpdate = true;
  girderInst.frustumCulled = false;
  grp.add(girderInst);

  const railInst = new T.InstancedMesh(unitBoxGeo, steelMat, railMatrices.length);
  for (let i = 0; i < railMatrices.length; i++) railInst.setMatrixAt(i, railMatrices[i]);
  railInst.instanceMatrix.needsUpdate = true;
  railInst.castShadow = true;
  railInst.frustumCulled = false;
  grp.add(railInst);

  // =========================================================================
  // 3. CONCRETE WATER PIERS (ANCHORED BELOW RIVERBED), ABUTMENTS & GOOSENECK LAMPS
  // =========================================================================
  let pierCount = 0;
  let lampCount = 0;

  const addGooseneckLamp = (f: BridgePathFrame, side: -1 | 1, yBase: number) => {
    const lp = ptOnFrame(f, side * (halfOuter + 0.14), yBase);
    const lGrp = new T.Group();
    lGrp.position.set(lp.x, lp.y, lp.z);
    lGrp.rotation.y = f.heading;

    // Vertical cast-iron lamp post
    const post = new T.Mesh(new T.CylinderGeometry(0.055, 0.085, 4.3, 7), lampHousingMat);
    post.position.y = 2.15;
    lGrp.add(post);

    // Curved gooseneck arm reaching inward over the bridge sidewalk
    const armCurve = new T.CatmullRomCurve3([
      new T.Vector3(0, 4.25, 0),
      new T.Vector3(-side * 0.25, 4.65, 0),
      new T.Vector3(-side * 0.85, 4.55, 0),
      new T.Vector3(-side * 1.05, 4.22, 0)
    ]);
    const arm = new T.Mesh(new T.TubeGeometry(armCurve, 8, 0.032, 5, false), lampHousingMat);
    lGrp.add(arm);

    // Vintage enamel shade + warm amber bulb + soft fake glow halo
    const shade = new T.Mesh(new T.ConeGeometry(0.26, 0.18, 10), lampHousingMat);
    shade.position.set(-side * 1.05, 4.18, 0);
    lGrp.add(shade);

    const bulb = new T.Mesh(new T.SphereGeometry(0.09, 7, 7), lampBulbMat);
    bulb.position.set(-side * 1.05, 4.06, 0);
    bulb.userData.keepBright = true;
    lGrp.add(bulb);

    const glow = new T.Mesh(new T.PlaneGeometry(1.45, 1.45), lampGlowMat);
    glow.position.set(-side * 1.05, 4.02, 0);
    glow.userData.keepBright = true;
    lGrp.add(glow);

    grp.add(lGrp);
    lampCount++;

    // Register subtle warm pooled light if callback provided
    const worldBulb = ptOnFrame(f, side * (halfOuter - 0.9), yBase + 4.0);
    options.onRegisterLight?.(worldBulb.x, worldBulb.y, worldBulb.z, 0xf5b962, 0.75, 18);
  };

  // Massive Concrete Piers at every interior segment joint (1 .. segmentCount - 1)
  for (let p = 1; p < segmentCount; p++) {
    const f = sampleAtS(p * actualSegLen);
    const waterRef = options.waterY ?? (f.y - 6.0);
    const pierBotY = Math.min(f.y - 6.5, waterRef - 4.8);
    const pierTopY = f.y - 1.08;
    const pierH = Math.max(4.0, pierTopY - pierBotY);

    const pGrp = new T.Group();
    pGrp.position.set(f.x, 0, f.z);
    pGrp.rotation.y = f.heading;

    // Wide concrete pier cap (kepala pilar beton)
    const cap = new T.Mesh(new T.BoxGeometry(halfOuter * 2 + 1.3, 0.56, 2.35), concreteMat);
    cap.position.y = pierTopY - 0.28;
    cap.castShadow = true;
    cap.receiveShadow = true;
    pGrp.add(cap);

    // Steel roller bearings under the left & right truss chords
    for (const side of [-1, 1]) {
      const bearing = new T.Mesh(new T.BoxGeometry(0.68, 0.34, 0.72), steelMat);
      bearing.position.set(side * trussX, pierTopY + 0.17, 0);
      pGrp.add(bearing);
    }

    // Tapered massive concrete pier shaft extending deep below water level
    const shaft = new T.Mesh(new T.BoxGeometry(halfOuter * 2 + 0.45, pierH, 1.75), concreteMat);
    shaft.position.y = pierBotY + pierH * 0.5;
    shaft.receiveShadow = true;
    pGrp.add(shaft);

    // Rounded cutwater noses (upstream & downstream ends of pier)
    const noseGeo = new T.CylinderGeometry(0.86, 1.02, pierH, 10);
    for (const side of [-1, 1]) {
      const nose = new T.Mesh(noseGeo, concreteMat);
      nose.position.set(side * (halfOuter + 0.22), pierBotY + pierH * 0.5, 0);
      pGrp.add(nose);
    }

    // Wide underwater footing pad
    const footing = new T.Mesh(new T.BoxGeometry(halfOuter * 2 + 2.2, 1.1, 2.9), stoneMat);
    footing.position.y = pierBotY + 0.55;
    pGrp.add(footing);

    grp.add(pGrp);
    pierCount++;

    // Gooseneck street lamps at each pier joint (alternating or both sides)
    addGooseneckLamp(f, -1, 0.22);
    addGooseneckLamp(f, 1, 0.22);
  }

  // Stone/Concrete Abutments (Oprit Beton & Kepala Jembatan) at both ends (s = 0 and s = totalLen)
  for (const endIdx of [0, 1]) {
    const isStart = endIdx === 0;
    const f = sampleAtS(isStart ? 0 : totalLen);
    // Local -Z is forward into the bridge; +Z extends outward under the approach asphalt!
    const outSign = isStart ? 1 : -1;
    const waterRef = options.waterY ?? (f.y - 6.0);
    const abBotY = Math.min(f.y - 5.5, waterRef - 3.5);
    const abTopY = f.y - 0.04;
    const abH = Math.max(3.5, abTopY - abBotY);

    const aGrp = new T.Group();
    aGrp.position.set(f.x, 0, f.z);
    aGrp.rotation.y = f.heading;

    // Main stone abutment & 12m solid approach embankment under approach road
    const core = new T.Mesh(new T.BoxGeometry(halfOuter * 2 + 1.4, abH, 12.0), stoneMat);
    core.position.set(0, abBotY + abH * 0.5, outSign * 5.8);
    core.receiveShadow = true;
    aGrp.add(core);

    // Concrete bridge seat & coping
    const seat = new T.Mesh(new T.BoxGeometry(halfOuter * 2 + 1.8, 0.42, 12.4), concreteMat);
    seat.position.set(0, abTopY - 0.21, outSign * 5.8);
    aGrp.add(seat);

    // Flared stone/concrete wing-wall parapets along the approach road
    for (const side of [-1, 1]) {
      const wing = new T.Mesh(new T.BoxGeometry(0.68, 1.15, 5.4), concreteMat);
      wing.position.set(side * (halfOuter + 0.18), f.y + 0.56, outSign * 2.5);
      wing.castShadow = true;
      wing.receiveShadow = true;
      aGrp.add(wing);

      const postCap = new T.Mesh(new T.BoxGeometry(0.92, 1.45, 0.92), concreteMat);
      postCap.position.set(side * (halfOuter + 0.22), f.y + 0.72, outSign * 0.2);
      aGrp.add(postCap);
    }

    grp.add(aGrp);

    // Gooseneck portal lamps at both bridge entrances
    addGooseneckLamp(f, -1, 0.22);
    addGooseneckLamp(f, 1, 0.22);
  }

  return {
    group: grp,
    colliders,
    segmentCount,
    totalLengthMeters: totalLen,
    stats: {
      trussInstances: trussMatrices.length,
      girderInstances: girderMatrices.length,
      railInstances: railMatrices.length,
      pierCount,
      lampCount
    }
  };
}
