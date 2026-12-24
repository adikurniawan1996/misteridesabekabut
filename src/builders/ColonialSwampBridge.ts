import * as THREE from 'three';

export interface SwampBridgeFrame {
  x: number;
  y: number;
  z: number;
  rx: number;
  rz: number;
  heading: number;
}

export interface SwampBridgeCollider {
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

export interface ColonialSwampBridgeOptions {
  /** Optional world-space path frames (e.g. BRANCH_ROADS[5] where isSwampBridge === true). If omitted, builds a straight 45m bridge. */
  frames?: SwampBridgeFrame[];
  /** Standalone straight span length (default: 45.0m = 3 arch spans x 15m). */
  lengthMeters?: number;
  /** Target arch span length (default: 15.0m -> 3 arches for 45m). */
  targetArchSpan?: number;
  /** Clear road width between mossy curbs (default: 7.40m). */
  roadWidth?: number;
  /** Side curb/parapet width on each side (default: 0.55m -> total ~8.50m). */
  curbWidth?: number;
  /** Swamp water elevation (default: deckY - 2.20m). */
  waterY?: number;
  /** Optional callback to register extracted parapet & pylon colliders. */
  onRegisterCollider?: (col: SwampBridgeCollider) => void;
  /** Optional callback to register warm gooseneck street lights. */
  onRegisterLight?: (x: number, y: number, z: number, colorHex: number, intensity: number, dist: number) => void;
}

export interface ColonialSwampBridgeResult {
  group: THREE.Group;
  colliders: SwampBridgeCollider[];
  archCount: number;
  totalLengthMeters: number;
  stats: {
    railingInstances: number;
    finialInstances: number;
    lampCount: number;
    reedInstances: number;
    pierCount: number;
  };
}

interface SwampBridgeTexCache {
  mossyBrick: THREE.CanvasTexture;
  weatheredPlaster: THREE.CanvasTexture;
  cobbleClinker: THREE.CanvasTexture;
  annoPlaque: THREE.CanvasTexture;
  swampReed: THREE.CanvasTexture;
  lampGlow: THREE.CanvasTexture;
}

let cachedSwampTex: SwampBridgeTexCache | null = null;

function ensureSwampBridgeTextures(T: typeof THREE): SwampBridgeTexCache {
  if (cachedSwampTex) return cachedSwampTex;

  const mk = (w: number, h: number) => {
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

  // 1. Natural Seamless Dark Weathered Colonial Brick (no mid-pillar moss band!)
  const bc = mk(256, 256);
  const bctx = bc.getContext('2d');
  if (bctx) {
    bctx.fillStyle = '#1b1a17'; // recessed dark mortar
    bctx.fillRect(0, 0, 256, 256);
    const rows = 12;
    const cols = 6;
    const rh = 256 / rows;
    const cw = 256 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const h1 = ((r * 41 + c * 67 + r * c * 13) & 255) / 255;
        const h2 = ((r * 83 + c * 29) & 255) / 255;
        const red = Math.round(44 + h1 * 24 + (h2 > 0.82 ? -10 : 0));
        const grn = Math.round(28 + h1 * 14 + (h2 > 0.82 ? -4 : 0));
        const blu = Math.round(23 + h1 * 10);
        bctx.fillStyle = `rgb(${red},${grn},${blu})`;
        const bx = c * cw + off + 1.8;
        const by = r * rh + 1.8;
        const bw = cw - 3.6;
        const bh = rh - 3.6;
        bctx.fillRect(bx, by, bw, bh);
        // Subtle weathered brick highlight & soot shadow inside each brick
        bctx.fillStyle = 'rgba(0,0,0,0.18)';
        bctx.fillRect(bx, by + bh - 3, bw, 3);
        if (h2 < 0.28) {
          bctx.fillStyle = 'rgba(20, 30, 18, 0.24)'; // natural patchy lichen/moss speck
          bctx.fillRect(bx + 2, by + 2, bw * 0.45, bh * 0.6);
        }
      }
    }
    // Fine organic surface grit across all bricks
    for (let i = 0; i < 360; i++) {
      const gx = (i * 73) % 256;
      const gy = (i * 137) % 256;
      bctx.fillStyle = i % 2 === 0 ? 'rgba(10, 10, 8, 0.22)' : 'rgba(74, 66, 56, 0.10)';
      bctx.fillRect(gx, gy, 2 + (i % 3), 2);
    }
  }
  const mossyBrick = wrap(bc, 1, 1);

  // 2. Aged Dark Colonial Plaster Cap / Coping (blends with night swamp fog)
  const pc = mk(128, 128);
  const pctx = pc.getContext('2d');
  if (pctx) {
    pctx.fillStyle = '#47463e';
    pctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 36; i++) {
      pctx.fillStyle = i % 2 === 0 ? 'rgba(18, 24, 16, 0.32)' : 'rgba(14, 13, 11, 0.28)';
      pctx.fillRect((i * 29) % 120, (i * 19) % 90, 5 + (i % 7), 22 + (i % 24));
    }
  }
  const weatheredPlaster = wrap(pc, 1, 1);

  // 3. Damp Mossy Cobblestone / Brick Clinker Pavement (roughness: 0.90)
  const cc = mk(256, 256);
  const cctx = cc.getContext('2d');
  if (cctx) {
    cctx.fillStyle = '#161915'; // mossy damp joints
    cctx.fillRect(0, 0, 256, 256);
    const rows = 12;
    const cols = 8;
    const rh = 256 / rows;
    const cw = 256 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const h = ((r * 53 + c * 89) & 255) / 255;
        const base = Math.round(34 + h * 20);
        const warm = (r + c) % 3 === 0 ? 5 : 0;
        cctx.fillStyle = `rgb(${base + warm},${base},${base - 3})`;
        cctx.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }
    // Moss streaks along wheel edges (left & right borders)
    const ml = cctx.createLinearGradient(0, 0, 48, 0);
    ml.addColorStop(0, 'rgba(24, 38, 20, 0.65)');
    ml.addColorStop(1, 'rgba(24, 38, 20, 0)');
    cctx.fillStyle = ml;
    cctx.fillRect(0, 0, 48, 256);
    const mr = cctx.createLinearGradient(256, 0, 208, 0);
    mr.addColorStop(0, 'rgba(24, 38, 20, 0.65)');
    mr.addColorStop(1, 'rgba(24, 38, 20, 0)');
    cctx.fillStyle = mr;
    cctx.fillRect(208, 0, 48, 256);
  }
  const cobbleClinker = wrap(cc, 2, 1);

  // 4. Gateway Keystone Plaque "ANNO 1924" (weathered dark stone)
  const ac = mk(256, 96);
  const actx = ac.getContext('2d');
  if (actx) {
    actx.fillStyle = '#4c4a40';
    actx.fillRect(0, 0, 256, 96);
    for (let i = 0; i < 16; i++) {
      actx.fillStyle = 'rgba(18, 20, 14, 0.24)';
      actx.fillRect((i * 37) % 240, 0, 6 + (i % 8), 30 + (i % 5) * 12);
    }
    actx.strokeStyle = '#24221c';
    actx.lineWidth = 6;
    actx.strokeRect(6, 6, 244, 84);
    actx.fillStyle = '#141614';
    actx.font = 'bold 34px Georgia, serif';
    actx.textAlign = 'center';
    actx.textBaseline = 'middle';
    actx.fillText('ANNO 1924', 128, 38);
    actx.font = 'bold 14px monospace';
    actx.fillStyle = '#21221d';
    actx.fillText('BRUG VAN HET MOERAS', 128, 70);
  }
  const annoPlaque = new T.CanvasTexture(ac);
  annoPlaque.encoding = T.sRGBEncoding;

  // 5. Swamp Reeds & Marsh Grass Clump (alphaTest: 0.5)
  const rc = mk(128, 128);
  const rctx = rc.getContext('2d');
  if (rctx) {
    rctx.clearRect(0, 0, 128, 128);
    for (let b = 0; b < 15; b++) {
      const bx = 14 + b * 7 + ((b * 13) % 5);
      const lean = ((b % 5) - 2) * 10;
      const bh = 74 + ((b * 23) % 44);
      rctx.strokeStyle = b % 3 === 0 ? '#202e18' : '#2f3a1e';
      rctx.lineWidth = 4 + (b % 3);
      rctx.beginPath();
      rctx.moveTo(bx, 128);
      rctx.quadraticCurveTo(bx + lean * 0.4, 128 - bh * 0.55, bx + lean, 128 - bh);
      rctx.stroke();
      // Dark brown cattail tip on a few reeds
      if (b % 4 === 1) {
        rctx.fillStyle = '#2c1d13';
        rctx.fillRect(bx + lean - 3, 128 - bh, 6, 16);
      }
    }
  }
  const swampReed = new T.CanvasTexture(rc);
  swampReed.encoding = T.sRGBEncoding;

  // 6. Warm Dim Amber Gooseneck Glow
  const lc = mk(64, 64);
  const lctx = lc.getContext('2d');
  if (lctx) {
    const g = lctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(235, 180, 92, 0.72)');
    g.addColorStop(0.4, 'rgba(195, 122, 42, 0.22)');
    g.addColorStop(1, 'rgba(195, 122, 42, 0)');
    lctx.fillStyle = g;
    lctx.fillRect(0, 0, 64, 64);
  }
  const lampGlow = new T.CanvasTexture(lc);
  lampGlow.encoding = T.sRGBEncoding;

  cachedSwampTex = {
    mossyBrick,
    weatheredPlaster,
    cobbleClinker,
    annoPlaque,
    swampReed,
    lampGlow
  };
  return cachedSwampTex;
}

function makeBarMatrix(
  T: typeof THREE,
  p0: THREE.Vector3,
  p1: THREE.Vector3,
  thickX: number,
  thickZ: number
): THREE.Matrix4 {
  const dir = p1.clone().sub(p0);
  const len = dir.length();
  const mid = p0.clone().add(p1).multiplyScalar(0.5);
  const quat = new T.Quaternion();
  if (len > 1e-5) {
    quat.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.divideScalar(len));
  }
  return new T.Matrix4().compose(mid, quat, new T.Vector3(thickX, Math.max(0.01, len), thickZ));
}

/**
 * Builds a single arched brick masonry spandrel geometry (ExtrudeGeometry)
 * spanning `spanLen` along local Z, height `archDepth` downward from y=0, width `bridgeWidth` along X.
 */
function createBrickArchSpanGeo(
  T: typeof THREE,
  spanLen: number,
  archDepth: number,
  bridgeWidth: number
): THREE.BufferGeometry {
  const halfS = spanLen * 0.5;
  const archClearR = halfS * 0.84;
  const archRise = Math.min(archDepth * 0.72, archClearR * 0.52);

  const shape = new T.Shape();
  shape.moveTo(-halfS, 0);
  shape.lineTo(halfS, 0);
  shape.lineTo(halfS, -archDepth);
  shape.lineTo(archClearR, -archDepth);
  // Smooth semi-elliptical brick arch vault underside
  const segs = 14;
  for (let i = 0; i <= segs; i++) {
    const theta = (i / segs) * Math.PI; // 0 (right) -> PI (left)
    const ax = Math.cos(theta) * archClearR;
    const ay = -archDepth + Math.sin(theta) * archRise;
    shape.lineTo(ax, ay);
  }
  shape.lineTo(-halfS, -archDepth);
  shape.closePath();

  const geo = new T.ExtrudeGeometry(shape, {
    depth: bridgeWidth,
    bevelEnabled: false,
    curveSegments: 10
  });
  // Center along extrusion axis (Z -> X after rotating Y by PI/2)
  geo.translate(0, 0, -bridgeWidth * 0.5);
  geo.rotateY(Math.PI * 0.5);
  // Scale UVs cleanly so brick texture tiles properly in meters
  const uv = geo.attributes.uv as THREE.BufferAttribute | undefined;
  if (uv) {
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * 0.35, uv.getY(i) * 0.35);
    }
    uv.needsUpdate = true;
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Reusable 1924 Dutch Colonial Multi-Arch Brick & Wrought-Iron Swamp Bridge ("Brug van 1924").
 * - Multi-span arched brick vaults (ExtrudeGeometry) on submerged mossy brick piers
 * - Colonial brick-and-plaster entrance pylons with wrought-iron overhead arch & "ANNO 1924" plaque
 * - Mossy cobblestone/clinker road deck (roughness: 0.90), concrete curbs, low brick parapets
 * - InstancedMesh wrought-iron vertical balustrade, finials, gooseneck street lamps, and marsh reeds
 * - Automatic AABB/OBB collider extraction for parapets & gateway pylons
 */
export function buildColonialSwampBridge(
  T: typeof THREE,
  options: ColonialSwampBridgeOptions = {}
): ColonialSwampBridgeResult {
  const tex = ensureSwampBridgeTextures(T);
  const grp = new T.Group();
  grp.name = 'ColonialSwampBridge_1924';

  const roadW = options.roadWidth ?? 7.40;
  const curbW = options.curbWidth ?? 0.55;
  const halfRoad = roadW * 0.5;        // 3.70m
  const halfOuter = halfRoad + curbW;  // 4.25m (total 8.50m)
  const targetArchSpan = options.targetArchSpan ?? 15.0;

  let srcFrames: SwampBridgeFrame[] = [];
  if (options.frames && options.frames.length >= 2) {
    srcFrames = options.frames;
  } else {
    const len = Math.max(30, options.lengthMeters ?? 45.0);
    const steps = Math.max(12, Math.round(len / 2.2));
    for (let i = 0; i <= steps; i++) {
      const z = -len * 0.5 + (i / steps) * len;
      srcFrames.push({ x: 0, y: 0, z, rx: 1, rz: 0, heading: 0 });
    }
  }

  const cumS: number[] = [0];
  for (let i = 1; i < srcFrames.length; i++) {
    const a = srcFrames[i - 1];
    const b = srcFrames[i];
    cumS.push(cumS[i - 1] + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z));
  }
  const totalLen = cumS[cumS.length - 1];
  const archCount = Math.max(3, Math.round(totalLen / targetArchSpan));
  const actualSpan = totalLen / archCount;

  const sampleAtS = (sRaw: number): SwampBridgeFrame => {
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

  const pt = (f: SwampBridgeFrame, lat: number, yOff: number): THREE.Vector3 =>
    new T.Vector3(f.x + f.rx * lat, f.y + yOff, f.z + f.rz * lat);

  // Scale BoxGeometry UVs proportionally to world meters so bricks never stretch vertically or horizontally!
  const mkBrickBoxGeo = (w: number, h: number, d: number, tileM = 1.8) => {
    const g = new T.BoxGeometry(w, h, d);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    // BoxGeometry face order: +x (d,h), -x (d,h), +y (w,d), -y (w,d), +z (w,h), -z (w,h)
    const faceDims: Array<[number, number]> = [
      [d, h], [d, h], [w, d], [w, d], [w, h], [w, h]
    ];
    for (let f = 0; f < 6; f++) {
      const [fw, fh] = faceDims[f];
      for (let v = 0; v < 4; v++) {
        const idx = f * 4 + v;
        uv.setXY(idx, (uv.getX(idx) * fw) / tileM, (uv.getY(idx) * fh) / tileM);
      }
    }
    uv.needsUpdate = true;
    return g;
  };

  // Materials (muted damp swamp horror palette — low metalness & envMapIntensity so iron/plaster never glow!)
  const brickMat = new T.MeshStandardMaterial({ map: tex.mossyBrick, roughness: 0.96, metalness: 0.01, envMapIntensity: 0.015 });
  const plasterMat = new T.MeshStandardMaterial({ map: tex.weatheredPlaster, roughness: 0.95, metalness: 0.01, envMapIntensity: 0.015 });
  const roadMat = new T.MeshStandardMaterial({ map: tex.cobbleClinker, roughness: 0.90, metalness: 0.02, envMapIntensity: 0.02 });
  const ironMat = new T.MeshStandardMaterial({ color: 0x181b1e, roughness: 0.86, metalness: 0.22, envMapIntensity: 0.02 });
  const plaqueMat = new T.MeshStandardMaterial({ map: tex.annoPlaque, roughness: 0.92, metalness: 0.01, envMapIntensity: 0.015 });
  const reedMat = new T.MeshStandardMaterial({
    map: tex.swampReed,
    alphaTest: 0.5,
    side: T.DoubleSide,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.015
  });
  const lampBulbMat = new T.MeshBasicMaterial({ color: 0xe6ad52 });
  const lampGlowMat = new T.MeshBasicMaterial({
    map: tex.lampGlow,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide
  });

  // =========================================================================
  // 1. CONTINUOUS MOSSY COBBLESTONE DECK (7.40m) + CONCRETE CURBS & LOW BRICK PARAPETS
  // =========================================================================
  const deckSteps = Math.max(18, Math.ceil(totalLen / 2.5));
  const roadPos: number[] = [];
  const roadUv: number[] = [];
  const roadIdx: number[] = [];
  const paraPos: number[] = [];
  const paraUv: number[] = [];
  const paraIdx: number[] = [];

  for (let i = 0; i <= deckSteps; i++) {
    const s = (i / deckSteps) * totalLen;
    const f = sampleAtS(s);
    const vCoord = s / 6.0;

    const rl = pt(f, -halfRoad, 0.02);
    const rr = pt(f, halfRoad, 0.02);
    roadPos.push(rl.x, rl.y, rl.z, rr.x, rr.y, rr.z);
    roadUv.push(0, vCoord, 1, vCoord);

    // Low mossy brick parapet + curb base (height +0.44m, width 0.55m each side)
    for (const side of [-1, 1]) {
      const inFoot = pt(f, side * halfRoad, 0.0);
      const inTop = pt(f, side * halfRoad, 0.44);
      const outTop = pt(f, side * halfOuter, 0.44);
      const outBot = pt(f, side * halfOuter, -0.35);
      paraPos.push(
        inFoot.x, inFoot.y, inFoot.z,
        inTop.x, inTop.y, inTop.z,
        outTop.x, outTop.y, outTop.z,
        outBot.x, outBot.y, outBot.z
      );
      paraUv.push(0, vCoord, 0.3, vCoord, 0.7, vCoord, 1, vCoord);
    }

    if (i < deckSteps) {
      const a = i * 2;
      const b = (i + 1) * 2;
      roadIdx.push(a, b, a + 1, a + 1, b, b + 1);

      for (let ps = 0; ps < 2; ps++) {
        const p0 = i * 8 + ps * 4;
        const p1 = (i + 1) * 8 + ps * 4;
        for (let c = 0; c < 3; c++) {
          if (ps === 0) {
            paraIdx.push(p0 + c, p1 + c, p0 + c + 1, p0 + c + 1, p1 + c, p1 + c + 1);
          } else {
            paraIdx.push(p0 + c, p0 + c + 1, p1 + c, p0 + c + 1, p1 + c + 1, p1 + c);
          }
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

  const roadMesh = new T.Mesh(mkGeo(roadPos, roadUv, roadIdx), roadMat);
  roadMesh.receiveShadow = true;
  grp.add(roadMesh);

  const paraMesh = new T.Mesh(mkGeo(paraPos, paraUv, paraIdx), brickMat);
  paraMesh.castShadow = true;
  paraMesh.receiveShadow = true;
  grp.add(paraMesh);

  // =========================================================================
  // 2. MULTI-ARCH BRICK VAULTS (ExtrudeGeometry) & SUBMERGED MOSSY PIERS
  // =========================================================================
  const archDepth = 2.65;
  const sharedArchGeo = createBrickArchSpanGeo(T, actualSpan + 0.6, archDepth, halfOuter * 2 + 0.08);
  const railMatrices: THREE.Matrix4[] = [];
  const finialMatrices: THREE.Matrix4[] = [];
  const reedMatrices: THREE.Matrix4[] = [];
  const colliders: SwampBridgeCollider[] = [];

  const addCol = (cx: number, cz: number, rotY: number, hx: number, hz: number, minY: number, maxY: number, tag: string) => {
    const c: SwampBridgeCollider = { cx, cz, rotY, hx, hz, minY, maxY, tag, carSolid: true };
    colliders.push(c);
    options.onRegisterCollider?.(c);
  };

  // Place brick arch vaults, wrought-iron vertical balustrades & parapet colliders per span
  for (let ai = 0; ai < archCount; ai++) {
    const s0 = ai * actualSpan;
    const s1 = (ai + 1) * actualSpan;
    const fMid = sampleAtS((s0 + s1) * 0.5);

    const archMesh = new T.Mesh(sharedArchGeo, brickMat);
    archMesh.position.set(fMid.x, fMid.y - 0.04, fMid.z);
    archMesh.rotation.y = fMid.heading;
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    grp.add(archMesh);

    // Wrought-iron balustrade (vertical pickets every 0.55m + top/bottom iron rails)
    const picketCount = Math.max(8, Math.round(actualSpan / 0.58));
    for (const side of [-1, 1]) {
      const rLat = side * (halfRoad + curbW * 0.5);
      for (let pi = 0; pi <= picketCount; pi++) {
        const fs = sampleAtS(s0 + (pi / picketCount) * actualSpan);
        const pBot = pt(fs, rLat, 0.44);
        const pTop = pt(fs, rLat, 1.18);
        railMatrices.push(makeBarMatrix(T, pBot, pTop, 0.045, 0.045));
        if (pi < picketCount) {
          const fn = sampleAtS(s0 + ((pi + 1) / picketCount) * actualSpan);
          railMatrices.push(makeBarMatrix(T, pt(fs, rLat, 1.16), pt(fn, rLat, 1.16), 0.075, 0.09));
          railMatrices.push(makeBarMatrix(T, pt(fs, rLat, 0.52), pt(fn, rLat, 0.52), 0.06, 0.07));
        }
      }
      // Parapet wall collider for this span
      const cp = pt(fMid, side * (halfRoad + curbW * 0.5), 0);
      addCol(cp.x, cp.z, fMid.heading, 0.36, actualSpan * 0.5 + 0.1, fMid.y - 0.6, fMid.y + 1.5, `swamp-bridge-parapet-${ai}-${side > 0 ? 'r' : 'l'}`);
    }
  }

  // Helper to scatter marsh reeds around a submerged pier / abutment base
  const dummy = new T.Object3D();
  const scatterReedsAround = (wx: number, wy: number, wz: number, radius: number, count: number, seed: number) => {
    for (let k = 0; k < count; k++) {
      const ang = ((seed * 1.7 + k * 2.399) % (Math.PI * 2));
      const r = radius + ((k * 37 + seed * 13) % 100) * 0.018;
      const rx = wx + Math.cos(ang) * r;
      const rz = wz + Math.sin(ang) * r;
      const sc = 0.85 + ((k * 19 + seed) % 10) * 0.07;
      // 2 crossed planes per clump
      for (let p = 0; p < 2; p++) {
        dummy.position.set(rx, wy + 0.55 * sc, rz);
        dummy.rotation.set(0, ang + p * Math.PI * 0.5, 0);
        dummy.scale.set(sc * 1.15, sc * 1.25, 1);
        dummy.updateMatrix();
        reedMatrices.push(dummy.matrix.clone());
      }
    }
  };

  // Helper to build a colonial gooseneck oil/gas lamp atop a pier pedestal
  let lampCount = 0;
  const addGooseneckPedestalLamp = (f: SwampBridgeFrame, side: -1 | 1, pedestalTopY: number) => {
    const lp = pt(f, side * (halfRoad + curbW * 0.5), pedestalTopY);
    const lGrp = new T.Group();
    lGrp.position.set(lp.x, lp.y, lp.z);
    lGrp.rotation.y = f.heading;

    const post = new T.Mesh(new T.CylinderGeometry(0.045, 0.072, 2.75, 7), ironMat);
    post.position.y = 1.375;
    lGrp.add(post);

    const armCurve = new T.CatmullRomCurve3([
      new T.Vector3(0, 2.72, 0),
      new T.Vector3(-side * 0.18, 3.08, 0),
      new T.Vector3(-side * 0.65, 3.02, 0),
      new T.Vector3(-side * 0.80, 2.72, 0)
    ]);
    const arm = new T.Mesh(new T.TubeGeometry(armCurve, 8, 0.028, 5, false), ironMat);
    lGrp.add(arm);

    const shade = new T.Mesh(new T.ConeGeometry(0.24, 0.16, 8), ironMat);
    shade.position.set(-side * 0.80, 2.68, 0);
    lGrp.add(shade);

    const bulb = new T.Mesh(new T.SphereGeometry(0.085, 7, 7), lampBulbMat);
    bulb.position.set(-side * 0.80, 2.56, 0);
    bulb.userData.keepBright = true;
    lGrp.add(bulb);

    const glow = new T.Mesh(new T.PlaneGeometry(1.35, 1.35), lampGlowMat);
    glow.position.set(-side * 0.80, 2.54, 0);
    glow.userData.keepBright = true;
    lGrp.add(glow);

    grp.add(lGrp);
    lampCount++;

    const worldBulb = pt(f, side * (halfRoad - 0.4), pedestalTopY + 2.55);
    options.onRegisterLight?.(worldBulb.x, worldBulb.y, worldBulb.z, 0xd99438, 0.42, 14);
  };

  // Submerged Massive Mossy Brick Piers at each interior arch joint
  let pierCount = 0;
  for (let p = 1; p < archCount; p++) {
    const f = sampleAtS(p * actualSpan);
    const wY = options.waterY ?? (f.y - 2.20);
    const pierBotY = Math.min(f.y - 4.2, wY - 3.6);
    const pierTopY = f.y + 1.32;
    const pierH = Math.max(3.5, pierTopY - pierBotY);

    const pGrp = new T.Group();
    pGrp.position.set(f.x, 0, f.z);
    pGrp.rotation.y = f.heading;

    // Main submerged brick pier body (proportional brick UVs)
    const shaft = new T.Mesh(mkBrickBoxGeo(halfOuter * 2 + 0.55, pierH - 1.32, 1.75), brickMat);
    shaft.position.y = pierBotY + (pierH - 1.32) * 0.5;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    pGrp.add(shaft);

    // Stepped submerged footing pad in swamp mud
    const mudPad = new T.Mesh(new T.BoxGeometry(halfOuter * 2 + 1.35, 1.0, 2.45), plasterMat);
    mudPad.position.y = pierBotY + 0.5;
    pGrp.add(mudPad);

    // Left & right parapet brick pedestals + plaster caps + finials + gooseneck lamps
    for (const side of [-1, 1]) {
      const ped = new T.Mesh(mkBrickBoxGeo(0.86, 1.38, 1.15), brickMat);
      ped.position.set(side * (halfRoad + curbW * 0.5), f.y + 0.69, 0);
      pGrp.add(ped);
      const cap = new T.Mesh(new T.BoxGeometry(0.98, 0.16, 1.28), plasterMat);
      cap.position.set(side * (halfRoad + curbW * 0.5), f.y + 1.40, 0);
      pGrp.add(cap);

      const fp = pt(f, side * (halfRoad + curbW * 0.5), 1.62);
      dummy.position.set(fp.x, fp.y, fp.z);
      dummy.rotation.set(0, f.heading, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      finialMatrices.push(dummy.matrix.clone());

      addGooseneckPedestalLamp(f, side as -1 | 1, 1.46);
    }

    grp.add(pGrp);
    pierCount++;

    // Swamp reeds & roots around the submerged pier base at water level
    for (const side of [-1, 1]) {
      const rp = pt(f, side * (halfOuter + 0.5), 0);
      scatterReedsAround(rp.x, wY, rp.z, 0.9, 6, p * 17 + (side > 0 ? 5 : 1));
    }
  }

  // =========================================================================
  // 3. COLONIAL ENTRANCE GATEWAYS ("ANNO 1924") & SOLID APPROACH ABUTMENTS
  // =========================================================================
  for (const endIdx of [0, 1]) {
    const isStart = endIdx === 0;
    const f = sampleAtS(isStart ? 0 : totalLen);
    // In heading convention (heading = atan2(-tx, -tz)), local -Z is forward into bridge and +Z is outward to approach road!
    const outSign = isStart ? 1 : -1;
    const wY = options.waterY ?? (f.y - 2.20);
    const abBotY = Math.min(f.y - 4.4, wY - 3.4);
    const abH = Math.max(3.8, f.y - 0.04 - abBotY);

    const eGrp = new T.Group();
    eGrp.position.set(f.x, 0, f.z);
    eGrp.rotation.y = f.heading;

    // Long solid brick abutment & approach embankment (14.5m outward under the approach asphalt — zero floating thin road!)
    const approachLen = 14.5;
    const abCore = new T.Mesh(mkBrickBoxGeo(halfOuter * 2 + 0.85, abH, approachLen), brickMat);
    abCore.position.set(0, abBotY + abH * 0.5, outSign * (approachLen * 0.5 - 0.25));
    abCore.receiveShadow = true;
    eGrp.add(abCore);

    // Thick concrete road-edge coping slab under the approach asphalt edges
    const abDeckSlab = new T.Mesh(new T.BoxGeometry(halfOuter * 2 + 1.15, 0.38, approachLen + 0.4), plasterMat);
    abDeckSlab.position.set(0, f.y - 0.22, outSign * (approachLen * 0.5 - 0.25));
    abDeckSlab.receiveShadow = true;
    eGrp.add(abDeckSlab);

    // Arched drainage culvert openings recessed into the abutment sides
    for (const side of [-1, 1]) {
      const drainDark = new T.Mesh(
        new T.CylinderGeometry(0.65, 0.65, 0.28, 10, 1, false, 0, Math.PI),
        new T.MeshBasicMaterial({ color: 0x070908 })
      );
      drainDark.rotation.z = Math.PI * 0.5;
      drainDark.position.set(side * (halfOuter + 0.44), wY + 0.55, outSign * 2.6);
      eGrp.add(drainDark);

      // Sloped stone/brick approach wing parapet extending along the approach road
      const wing = new T.Mesh(mkBrickBoxGeo(0.62, 0.92, 6.2), brickMat);
      wing.position.set(side * (halfRoad + curbW * 0.5), f.y + 0.44, outSign * 3.3);
      wing.castShadow = true;
      eGrp.add(wing);
      const wingCap = new T.Mesh(new T.BoxGeometry(0.74, 0.14, 6.3), plasterMat);
      wingCap.position.set(side * (halfRoad + curbW * 0.5), f.y + 0.94, outSign * 3.3);
      eGrp.add(wingCap);
    }

    // Two grand Colonial Gateway Pylons (left & right of 7.40m road, proportional brick UVs)
    const pylonH = 5.45;
    for (const side of [-1, 1]) {
      const px = side * (halfRoad + 0.65);
      const pylon = new T.Mesh(mkBrickBoxGeo(1.15, pylonH, 1.25), brickMat);
      pylon.position.set(px, f.y + pylonH * 0.5, 0);
      pylon.castShadow = true;
      pylon.receiveShadow = true;
      eGrp.add(pylon);

      const basePlinth = new T.Mesh(new T.BoxGeometry(1.32, 0.65, 1.42), plasterMat);
      basePlinth.position.set(px, f.y + 0.325, 0);
      eGrp.add(basePlinth);

      const cornice = new T.Mesh(new T.BoxGeometry(1.38, 0.26, 1.48), plasterMat);
      cornice.position.set(px, f.y + pylonH + 0.06, 0);
      eGrp.add(cornice);

      const fp = pt(f, px, pylonH + 0.36);
      dummy.position.set(fp.x, fp.y, fp.z);
      dummy.rotation.set(0, f.heading, 0);
      dummy.scale.set(1.35, 1.35, 1.35);
      dummy.updateMatrix();
      finialMatrices.push(dummy.matrix.clone());

      // Gateway pylon collider
      const wpCol = pt(f, px, 0);
      addCol(wpCol.x, wpCol.z, f.heading, 0.62, 0.68, f.y - 0.5, f.y + pylonH, `swamp-bridge-pylon-${endIdx}-${side > 0 ? 'r' : 'l'}`);
    }

    // Overhead Wrought-Iron Arch & "ANNO 1924" Keystone Pediment (clear headroom >= 5.15m!)
    const portalSpan = (halfRoad + 0.65) * 2;
    const topBeam = new T.Mesh(new T.BoxGeometry(portalSpan, 0.26, 0.32), ironMat);
    topBeam.position.set(0, f.y + pylonH - 0.10, 0);
    eGrp.add(topBeam);

    const archSpanR = halfRoad + 0.35;
    const archCurve = new T.CatmullRomCurve3([
      new T.Vector3(-archSpanR, f.y + pylonH - 1.15, 0),
      new T.Vector3(-archSpanR * 0.55, f.y + pylonH - 0.52, 0),
      new T.Vector3(0, f.y + pylonH - 0.28, 0),
      new T.Vector3(archSpanR * 0.55, f.y + pylonH - 0.52, 0),
      new T.Vector3(archSpanR, f.y + pylonH - 1.15, 0)
    ]);
    const ironArch = new T.Mesh(new T.TubeGeometry(archCurve, 14, 0.085, 6, false), ironMat);
    eGrp.add(ironArch);

    // Center "ANNO 1924" pediment tablet (double-sided so visible from both approaches!)
    const tablet = new T.Mesh(new T.BoxGeometry(2.65, 0.96, 0.34), plasterMat);
    tablet.position.set(0, f.y + pylonH + 0.32, 0);
    eGrp.add(tablet);
    const tabletCap = new T.Mesh(new T.CylinderGeometry(0.75, 1.38, 0.32, 4), plasterMat);
    tabletCap.rotation.y = Math.PI * 0.25;
    tabletCap.position.set(0, f.y + pylonH + 0.92, 0);
    eGrp.add(tabletCap);
    for (const faceZ of [-0.185, 0.185]) {
      const pq = new T.Mesh(new T.PlaneGeometry(2.45, 0.84), plaqueMat);
      pq.position.set(0, f.y + pylonH + 0.32, faceZ);
      if (faceZ < 0) pq.rotation.y = Math.PI;
      eGrp.add(pq);
    }

    grp.add(eGrp);

    // Reeds around abutment shoreline
    for (const side of [-1, 1]) {
      const rp = pt(f, side * (halfOuter + 0.7), 0);
      scatterReedsAround(rp.x, wY, rp.z, 1.0, 5, 90 + endIdx * 23 + (side > 0 ? 4 : 1));
    }
  }

  // =========================================================================
  // 4. BUILD INSTANCED MESHES (BALUSTRADE, FINIALS & MARSH REEDS)
  // =========================================================================
  const unitBoxGeo = new T.BoxGeometry(1, 1, 1);
  const railInst = new T.InstancedMesh(unitBoxGeo, ironMat, railMatrices.length);
  for (let i = 0; i < railMatrices.length; i++) railInst.setMatrixAt(i, railMatrices[i]);
  railInst.instanceMatrix.needsUpdate = true;
  railInst.castShadow = true;
  railInst.frustumCulled = false;
  grp.add(railInst);

  const finialGeo = new T.ConeGeometry(0.14, 0.42, 6);
  const finialInst = new T.InstancedMesh(finialGeo, ironMat, finialMatrices.length);
  for (let i = 0; i < finialMatrices.length; i++) finialInst.setMatrixAt(i, finialMatrices[i]);
  finialInst.instanceMatrix.needsUpdate = true;
  finialInst.frustumCulled = false;
  grp.add(finialInst);

  const reedGeo = new T.PlaneGeometry(1.1, 1.25);
  const reedInst = new T.InstancedMesh(reedGeo, reedMat, reedMatrices.length);
  for (let i = 0; i < reedMatrices.length; i++) reedInst.setMatrixAt(i, reedMatrices[i]);
  reedInst.instanceMatrix.needsUpdate = true;
  reedInst.frustumCulled = false;
  grp.add(reedInst);

  return {
    group: grp,
    colliders,
    archCount,
    totalLengthMeters: totalLen,
    stats: {
      railingInstances: railMatrices.length,
      finialInstances: finialMatrices.length,
      lampCount,
      reedInstances: reedMatrices.length,
      pierCount
    }
  };
}
