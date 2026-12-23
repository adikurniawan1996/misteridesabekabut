import * as THREE from 'three';

/**
 * Reusable organic, joint-articulated character rig with exact pivot hierarchy:
 *   root -> hips -> spine -> neck -> head
 *   spine -> leftShoulder -> leftElbow -> leftWrist
 *   spine -> rightShoulder -> rightElbow -> rightWrist
 *   hips -> leftHip -> leftKnee -> leftAnkle
 *   hips -> rightHip -> rightKnee -> rightAnkle
 *
 * Geometry rules: CapsuleGeometry (radialSegments 8-10) for all limb segments,
 * tapered CylinderGeometry for torso/pelvis/neck, oval SphereGeometry for head,
 * and open-ended flattened CylinderGeometry for garments/aprons (zero BoxGeometry).
 */
export interface HumanoidRigParams {
  height?: number;
  shoulderWidth?: number;
  hipWidth?: number;
  armScale?: number;
  legScale?: number;
  hunchAngle?: number;
  /** Optional proportional tuning while staying within unified humanoid hierarchy */
  leftArmScale?: number;
  rightArmScale?: number;
  armThickness?: number;
  leftArmThickness?: number;
  rightArmThickness?: number;
  legThickness?: number;
  torsoWidth?: number;
  waistWidth?: number;
  torsoDepthScale?: number;
  headScale?: [number, number, number];
  headRadius?: number;
  neckLength?: number;
  baseNeckAngle?: number;
  neckOffset?: [number, number, number];
  handScale?: number;
  footScale?: number;
  hasHeadMesh?: boolean;
  /** Keeps elbows bent in a constant two-handed tool grip (e.g. Mandor Gergaji) */
  twoHandedToolGrip?: boolean;
  materials?: {
    skin?: THREE.Material;
    torso?: THREE.Material;
    pants?: THREE.Material;
    forearm?: THREE.Material;
    boots?: THREE.Material;
    head?: THREE.Material;
    neck?: THREE.Material;
  };
  /** Optional fitted contoured apron layer closely hugging torso profile (+0.012m max offset, zero straight barrel) */
  contouredApron?: {
    material: THREE.Material;
    bottomFlare?: number;
  };
}

export interface HumanoidRig {
  kind: 'humanoid';
  root: THREE.Group;
  hips: THREE.Group;
  spine: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;

  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  leftWrist: THREE.Group;

  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  rightWrist: THREE.Group;

  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  leftAnkle: THREE.Group;

  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  rightAnkle: THREE.Group;

  woundLayer: THREE.Group;
  baseHipY: number;
  baseSpineY: number;
  baseShoulderY: number;
  baseHunchAngle: number;
  baseNeckAngle: number;
  torsoHalfW: number;
  torsoHalfD: number;
  headThresholdY: number;
  totalHeight: number;
  twoHandedToolGrip: boolean;
}

export interface PocongRig {
  kind: 'pocong';
  root: THREE.Group;
  spine: THREE.Group;
  head: THREE.Group;
  baseHunchAngle: number;
  totalHeight: number;
}

function makeTaperedLimbMesh(
  topR: number,
  midR: number,
  botR: number,
  segLen: number,
  mat: THREE.Material,
  radialSegs = 10
): THREE.Mesh {
  const half = segLen * 0.5;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.005, -half - botR * 0.42),
    new THREE.Vector2(botR * 0.80, -half - botR * 0.12),
    new THREE.Vector2(botR, -half + botR * 0.30),
    new THREE.Vector2(midR, -segLen * 0.05),
    new THREE.Vector2(midR * 0.96, segLen * 0.22),
    new THREE.Vector2(topR, half - topR * 0.22),
    new THREE.Vector2(topR * 0.72, half + topR * 0.12),
    new THREE.Vector2(0.005, half + topR * 0.28)
  ];
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = -segLen * 0.5;
  return mesh;
}

function seededRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s & 0xffff) / 0xffff;
  };
}

/**
 * 1. ONLY for Zombie Dirantai: rough pitted wounds ("boncel"), dark blood smears, & rust/grime + bumpMap.
 */
export function createWoundChainTexture(
  baseColor = '#5a5044',
  stainColor = '#3f0b0e',
  seed = 88401
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);

  const rnd = seededRng(seed);
  // Rough decayed grit & dark rust smudges
  for (let i = 0; i < 820; i++) {
    const x = rnd() * 256, y = rnd() * 256;
    const w = 2 + rnd() * 10, h = 2 + rnd() * 7;
    const dark = rnd() > 0.45;
    ctx.fillStyle = dark ? 'rgba(18, 12, 10, 0.28)' : 'rgba(162, 146, 128, 0.12)';
    ctx.fillRect(x, y, w, h);
    bctx.fillStyle = dark ? 'rgba(32, 32, 32, 0.46)' : 'rgba(214, 214, 214, 0.34)';
    bctx.fillRect(x, y, w, h);
  }

  // Deep pitted wound lesions & dried blood blotches (exclusive to Zombie Dirantai)
  for (let m = 0; m < 26; m++) {
    const bx = rnd() * 256, by = rnd() * 256, br = 7 + rnd() * 20;
    const gr = ctx.createRadialGradient(bx, by, 1.5, bx, by, br);
    gr.addColorStop(0, stainColor);
    gr.addColorStop(0.65, stainColor);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = 0.52 + rnd() * 0.35;
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    bctx.fillStyle = 'rgba(24, 24, 24, 0.55)';
    bctx.beginPath();
    bctx.arc(bx, by, br * 0.65, 0, Math.PI * 2);
    bctx.fill();
  }

  const vGrad = ctx.createLinearGradient(0, 128, 0, 256);
  vGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vGrad.addColorStop(1, 'rgba(12, 9, 7, 0.78)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 128, 256, 128);

  const map = new THREE.CanvasTexture(c);
  map.encoding = THREE.sRGBEncoding;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  return { map, bumpMap };
}

/**
 * 2. Smooth subtle woven cloth / apron / shroud fabric noise (NO pitted wounds or craters).
 */
export function createFabricNoiseTexture(
  baseColor: string,
  opts: {
    seed?: number;
    hemStainHex?: string;
    hemHeightFrac?: number;
    splatterHex?: string;
    topShade?: boolean;
  } = {}
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const { seed = 4100, hemStainHex, hemHeightFrac = 0.22, splatterHex, topShade = true } = opts;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);

  const rnd = seededRng(seed + baseColor.length * 41);
  // Subtle micro-weave variation & natural cloth creases — clean textile look without crater holes
  for (let i = 0; i < 1500; i++) {
    const x = rnd() * 256, y = rnd() * 256;
    const w = 1.4 + rnd() * 2.8, h = 1.4 + rnd() * 3.4;
    const dark = rnd() > 0.5;
    ctx.fillStyle = dark ? 'rgba(0, 0, 0, 0.09)' : 'rgba(255, 255, 255, 0.055)';
    ctx.fillRect(x, y, w, h);
    bctx.fillStyle = dark ? 'rgba(92, 92, 92, 0.34)' : 'rgba(164, 164, 164, 0.28)';
    bctx.fillRect(x, y, w, h);
  }

  // Soft curved cloth drape folds
  for (let f = 0; f < 14; f++) {
    const sx = rnd() * 256, sy = rnd() * 256;
    const ang = Math.PI * 0.45 + (rnd() - 0.5) * 0.7;
    const len = 32 + rnd() * 72;
    const ex = sx + Math.cos(ang) * len, ey = sy + Math.sin(ang) * len;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
    ctx.lineWidth = 1.5 + rnd() * 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + ex) * 0.5 + (rnd() - 0.5) * 18, (sy + ey) * 0.5, ex, ey);
    ctx.stroke();
    bctx.strokeStyle = 'rgba(54, 54, 54, 0.32)';
    bctx.lineWidth = 2 + rnd() * 2;
    bctx.beginPath();
    bctx.moveTo(sx, sy);
    bctx.quadraticCurveTo((sx + ex) * 0.5 + (rnd() - 0.5) * 18, (sy + ey) * 0.5, ex, ey);
    bctx.stroke();
  }

  if (splatterHex) {
    for (let k = 0; k < 18; k++) {
      const bx = rnd() * 256, by = 36 + rnd() * 210, br = 7 + rnd() * 19;
      const gr = ctx.createRadialGradient(bx, by, 1.5, bx, by, br);
      gr.addColorStop(0, splatterHex);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.globalAlpha = 0.46 + rnd() * 0.34;
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Gentle soft shadow near upper collar/armpits
  if (topShade) {
    const topAo = ctx.createLinearGradient(0, 0, 0, 48);
    topAo.addColorStop(0, 'rgba(0, 0, 0, 0.32)');
    topAo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = topAo;
    ctx.fillRect(0, 0, 256, 48);
  }

  // Localized grime/stain along bottom edge
  if (hemStainHex) {
    const startY = Math.round(256 * (1 - Math.max(0.08, Math.min(0.45, hemHeightFrac))));
    const hemGrad = ctx.createLinearGradient(0, startY, 0, 256);
    hemGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    hemGrad.addColorStop(0.50, hemStainHex);
    hemGrad.addColorStop(1, hemStainHex);
    ctx.save();
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = hemGrad;
    ctx.fillRect(0, startY, 256, 256 - startY);
    ctx.restore();
  }

  const map = new THREE.CanvasTexture(c);
  map.encoding = THREE.sRGBEncoding;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  return { map, bumpMap };
}

/**
 * 3. Smooth dull skin for human & monsters (gritty mottled tone variation without craters/holes).
 */
export function createSmoothDirtySkin(
  baseColor: string,
  opts: { extremityDarkHex?: string; grimeAlpha?: number; seed?: number } = {}
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const { extremityDarkHex = 'rgba(18, 15, 12, 0.44)', grimeAlpha = 0.14, seed = 5200 } = opts;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);

  const rnd = seededRng(seed + baseColor.length * 53);
  // Subtle organic skin pore & smudge variation — never flat plastic, zero crater boncel spots
  for (let i = 0; i < 900; i++) {
    const x = rnd() * 256, y = rnd() * 256;
    ctx.fillStyle = rnd() > 0.5 ? `rgba(0, 0, 0, ${grimeAlpha * 0.55})` : `rgba(255, 255, 255, ${grimeAlpha * 0.25})`;
    ctx.fillRect(x, y, 2 + rnd() * 4, 2 + rnd() * 4);
    bctx.fillStyle = rnd() > 0.5 ? 'rgba(104, 104, 104, 0.24)' : 'rgba(150, 150, 150, 0.20)';
    bctx.fillRect(x, y, 2, 2);
  }
  for (let m = 0; m < 12; m++) {
    const bx = rnd() * 256, by = rnd() * 256, br = 16 + rnd() * 32;
    const gr = ctx.createRadialGradient(bx, by, 2, bx, by, br);
    gr.addColorStop(0, `rgba(18, 16, 12, ${grimeAlpha})`);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft shadow gradient toward distal ends (hands/feet/calves)
  const extGrad = ctx.createLinearGradient(0, 130, 0, 256);
  extGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  extGrad.addColorStop(1, extremityDarkHex);
  ctx.fillStyle = extGrad;
  ctx.fillRect(0, 130, 256, 126);

  const map = new THREE.CanvasTexture(c);
  map.encoding = THREE.sRGBEncoding;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  return { map, bumpMap };
}

/** Fitted contoured apron geometry hugging torso profile (+0.012m max radius offset, full front & sides around +Z). */
function buildContouredApronGeometry(
  chestTopR: number,
  waistR: number,
  hipR: number,
  torsoLen: number,
  depthScale: number,
  bottomFlare = 0.035
): THREE.LatheGeometry {
  const pad = 0.012;
  const botY = -0.38 * (torsoLen / 0.54);
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(hipR + pad + bottomFlare, botY),
    new THREE.Vector2(hipR + pad + bottomFlare * 0.5, -0.14 * torsoLen),
    new THREE.Vector2(hipR * 0.96 + pad, 0.02 * torsoLen),
    new THREE.Vector2(waistR * 0.97 + pad, 0.24 * torsoLen),
    new THREE.Vector2(waistR * 1.02 + pad, 0.42 * torsoLen),
    new THREE.Vector2(chestTopR * 0.96 + pad, 0.68 * torsoLen),
    new THREE.Vector2(chestTopR * 0.99 + pad, 0.78 * torsoLen)
  ];
  const geo = new THREE.LatheGeometry(pts, 16, -Math.PI * 0.58, Math.PI * 1.16);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const yNorm = Math.max(0, Math.min(1, y / torsoLen));
    const zScale = depthScale + (yNorm > 0.45 && z > 0 ? 0.06 : 0);
    pos.setXYZ(i, x, y, z * zScale);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Smooth continuous LatheGeometry torso: rounded hips -> tapered waist -> broad chest -> sloping trapezius into neck. */
function buildSculptedTorsoGeometry(
  chestTopR: number,
  waistR: number,
  hipR: number,
  torsoLen: number,
  depthScale: number
): THREE.LatheGeometry {
  const botY = -0.075 * (torsoLen / 0.54);
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, botY),
    new THREE.Vector2(hipR * 0.78, botY + 0.02),
    new THREE.Vector2(hipR * 0.96, 0.02 * torsoLen),
    new THREE.Vector2(waistR * 0.96, 0.24 * torsoLen),
    new THREE.Vector2(waistR * 1.02, 0.42 * torsoLen),
    new THREE.Vector2(chestTopR * 0.95, 0.66 * torsoLen),
    new THREE.Vector2(chestTopR * 0.99, 0.77 * torsoLen),
    new THREE.Vector2(chestTopR * 0.88, 0.86 * torsoLen),
    new THREE.Vector2(chestTopR * 0.68, 0.94 * torsoLen),
    new THREE.Vector2(chestTopR * 0.44, 1.00 * torsoLen),
    new THREE.Vector2(chestTopR * 0.24, 1.04 * torsoLen),
    new THREE.Vector2(0.01, 1.05 * torsoLen)
  ];
  const geo = new THREE.LatheGeometry(pts, 16);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Subtle chest pectoral protrusion at upper front + anatomical back depth flattening
    const yNorm = Math.max(0, Math.min(1, y / torsoLen));
    const zScale = depthScale + (yNorm > 0.45 && yNorm < 0.86 && z > 0 ? 0.06 : 0);
    pos.setXYZ(i, x, y, z * zScale);
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildHumanoidRig(params: HumanoidRigParams = {}): HumanoidRig {
  const height = params.height ?? 1.80;
  const heightRatio = height / 1.80;
  const shoulderWidth = params.shoulderWidth ?? 0.42 * heightRatio;
  // Tighter, anatomical hip width so thighs sit naturally close rather than splayed apart
  const hipWidth = params.hipWidth ?? 0.20 * heightRatio;
  const armScale = params.armScale ?? 1.0;
  const legScale = params.legScale ?? 1.0;
  const hunchAngle = params.hunchAngle ?? 0.08;

  const skinMat = params.materials?.skin ?? new THREE.MeshStandardMaterial({ color: 0x5d5a50, roughness: 0.92, metalness: 0.0 });
  const torsoMat = params.materials?.torso ?? skinMat;
  const pantsMat = params.materials?.pants ?? new THREE.MeshStandardMaterial({ color: 0x262826, roughness: 0.92, metalness: 0.0 });
  const forearmMat = params.materials?.forearm ?? skinMat;
  const bootsMat = params.materials?.boots ?? pantsMat;
  const headMat = params.materials?.head ?? skinMat;
  const neckMat = params.materials?.neck ?? skinMat;

  // Vertical anatomical proportions scaled organically to target total height
  const legTotal = 0.88 * heightRatio * legScale;
  const thighLen = legTotal * 0.48;
  const calfLen = legTotal * 0.44;
  const ankleH = legTotal * 0.08;

  const torsoLen = 0.54 * heightRatio;
  const neckLen = params.neckLength ?? 0.11 * heightRatio;
  const headR = params.headRadius ?? 0.125 * Math.pow(heightRatio, 0.72);

  const legThick = (params.legThickness ?? 1.0) * Math.pow(heightRatio, 0.85);
  const armThickL = (params.leftArmThickness ?? params.armThickness ?? 1.0) * Math.pow(heightRatio, 0.85);
  const armThickR = (params.rightArmThickness ?? params.armThickness ?? 1.0) * Math.pow(heightRatio, 0.85);

  const upperArmLenL = 0.30 * heightRatio * armScale * (params.leftArmScale ?? 1.0);
  const forearmLenL = 0.27 * heightRatio * armScale * (params.leftArmScale ?? 1.0);
  const upperArmLenR = 0.30 * heightRatio * armScale * (params.rightArmScale ?? 1.0);
  const forearmLenR = 0.27 * heightRatio * armScale * (params.rightArmScale ?? 1.0);

  const root = new THREE.Group();

  // Hips / Pelvis pivot
  const hips = new THREE.Group();
  hips.position.set(0, legTotal, 0);
  root.add(hips);

  const hipR = Math.max(0.115, hipWidth * 0.72);
  const waistR = params.waistWidth ?? hipR * 0.86;
  const chestTopR = params.torsoWidth ?? Math.max(waistR * 1.18, shoulderWidth * 0.46);
  const torsoDepthScale = params.torsoDepthScale ?? 0.68;

  // Spine pivot sits at hip height so the single continuous LatheGeometry connects hips -> waist -> chest smoothly
  const baseSpineY = 0.01 * heightRatio;
  const spine = new THREE.Group();
  spine.position.set(0, baseSpineY, 0);
  spine.rotation.x = hunchAngle;
  hips.add(spine);

  const torsoGeo = buildSculptedTorsoGeometry(chestTopR, waistR, hipR, torsoLen, torsoDepthScale);
  const torsoMesh = new THREE.Mesh(torsoGeo, torsoMat);
  spine.add(torsoMesh);

  // Sloped trapezius collar muscle bridging neck base seamlessly down toward both shoulder sockets
  const trapeziusMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(headR * 0.56, chestTopR * 0.86, torsoLen * 0.16, 12),
    torsoMat
  );
  trapeziusMesh.scale.set(1.04, 1.0, Math.max(0.58, torsoDepthScale * 0.84));
  trapeziusMesh.position.y = torsoLen * 0.93;
  spine.add(trapeziusMesh);

  // Optional fitted contoured apron layer closely hugging torso profile (+0.012m max offset, no puffy barrel)
  if (params.contouredApron) {
    const apronGeo = buildContouredApronGeometry(
      chestTopR,
      waistR,
      hipR,
      torsoLen,
      torsoDepthScale,
      params.contouredApron.bottomFlare ?? 0.035
    );
    const apronMesh = new THREE.Mesh(apronGeo, params.contouredApron.material);
    spine.add(apronMesh);
  }

  const woundLayer = new THREE.Group();
  woundLayer.position.set(0, torsoLen * 0.5, 0);
  spine.add(woundLayer);

  // Neck -> Head pivots
  const baseNeckAngle = params.baseNeckAngle ?? 0;
  const neckOff = params.neckOffset ?? [0, 0, 0];
  const neck = new THREE.Group();
  neck.position.set(neckOff[0], torsoLen * 0.96 + neckOff[1], 0.02 * heightRatio + neckOff[2]);
  neck.rotation.x = baseNeckAngle;
  spine.add(neck);

  const neckMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(headR * 0.46, headR * 0.58, neckLen, 10),
    neckMat
  );
  neckMesh.position.y = neckLen * 0.5;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, neckLen * 0.92, 0.01 * heightRatio);
  neck.add(head);

  if (params.hasHeadMesh !== false) {
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(headR, 14, 12), headMat);
    const hs = params.headScale ?? [0.88, 1.10, 0.94];
    headMesh.scale.set(hs[0], hs[1], hs[2]);
    headMesh.position.y = headR * hs[1] * 0.90;
    head.add(headMesh);
  }

  // Arms: spine -> shoulder -> elbow -> wrist
  // Tucked cleanly inside upper torso shoulder slope so no round knob sticks out on the side, while tapered meshes eliminate joint pinches
  const baseShoulderY = torsoLen * 0.82;
  const handR = 0.042 * (params.handScale ?? 1.0) * Math.pow(heightRatio, 0.8);
  const buildArmBranch = (side: -1 | 1, uLen: number, fLen: number, thick: number) => {
    const upperR = Math.min(0.058 * thick, chestTopR * 0.34);
    const foreR = Math.min(upperR * 0.86, 0.048 * thick);

    const shoulder = new THREE.Group();
    const shoulderOffsetX = chestTopR * 0.82;
    shoulder.position.set(side * shoulderOffsetX, baseShoulderY, 0.01 * heightRatio);
    spine.add(shoulder);

    const upperMesh = makeTaperedLimbMesh(upperR * 0.90, upperR, foreR, uLen, torsoMat, 10);
    shoulder.add(upperMesh);

    const elbow = new THREE.Group();
    elbow.position.set(0, -uLen, 0);
    shoulder.add(elbow);

    // Exact-radius joint sphere matching forearm top & upperArm bottom so bending leaves zero crease
    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(foreR, 10, 8), forearmMat);
    elbow.add(elbowJoint);

    const foreMesh = makeTaperedLimbMesh(foreR, foreR * 0.92, foreR * 0.78, fLen, forearmMat, 10);
    elbow.add(foreMesh);

    const wrist = new THREE.Group();
    wrist.position.set(0, -fLen, 0);
    elbow.add(wrist);

    const handMesh = new THREE.Mesh(new THREE.SphereGeometry(handR, 8, 8), skinMat);
    handMesh.scale.set(0.84, 1.24, 0.96);
    handMesh.position.y = -handR * 0.85;
    wrist.add(handMesh);

    return { shoulder, elbow, wrist };
  };

  const leftArm = buildArmBranch(-1, upperArmLenL, forearmLenL, armThickL);
  const rightArm = buildArmBranch(1, upperArmLenR, forearmLenR, armThickR);

  // Legs: hips -> hip -> knee -> ankle (smooth 1:1 radius taper & equal-radius knee sphere so thighs flow seamlessly into shins)
  const footScale = (params.footScale ?? 1.0) * Math.pow(heightRatio, 0.85);
  const buildLegBranch = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * (hipWidth * 0.5), 0.01 * heightRatio, 0);
    hips.add(hip);

    const thighR = 0.078 * legThick;
    const calfR = 0.062 * legThick;

    const hipJoint = new THREE.Mesh(new THREE.SphereGeometry(thighR * 0.94, 10, 8), pantsMat);
    hip.add(hipJoint);

    const thighMesh = makeTaperedLimbMesh(thighR * 0.96, thighR, calfR, thighLen, pantsMat, 10);
    hip.add(thighMesh);

    const knee = new THREE.Group();
    knee.position.set(0, -thighLen, 0);
    hip.add(knee);

    const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(calfR, 10, 8), pantsMat);
    knee.add(kneeJoint);

    const calfMesh = makeTaperedLimbMesh(calfR, calfR * 0.92, calfR * 0.78, calfLen, pantsMat, 10);
    knee.add(calfMesh);

    const ankle = new THREE.Group();
    ankle.position.set(0, -calfLen, 0);
    knee.add(ankle);

    const ankleJoint = new THREE.Mesh(new THREE.SphereGeometry(calfR * 0.78, 8, 8), bootsMat);
    ankle.add(ankleJoint);

    const footR = 0.055 * footScale;
    const footMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(footR, 0.11 * footScale, 4, 8),
      bootsMat
    );
    footMesh.rotation.x = Math.PI * 0.5;
    footMesh.scale.set(0.95, 1.0, 0.62);
    footMesh.position.set(0, -ankleH * 0.55, 0.045 * footScale);
    ankle.add(footMesh);

    return { hip, knee, ankle };
  };

  const leftLeg = buildLegBranch(-1);
  const rightLeg = buildLegBranch(1);

  const headThresholdY = Math.max(0.55, legTotal + torsoLen * 0.92);

  return {
    kind: 'humanoid',
    root,
    hips,
    spine,
    neck,
    head,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    leftWrist: leftArm.wrist,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    rightWrist: rightArm.wrist,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    leftAnkle: leftLeg.ankle,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    rightAnkle: rightLeg.ankle,
    woundLayer,
    baseHipY: legTotal,
    baseSpineY,
    baseShoulderY,
    baseHunchAngle: hunchAngle,
    baseNeckAngle,
    torsoHalfW: Math.max(0.20, chestTopR * 1.08),
    torsoHalfD: Math.max(0.14, chestTopR * torsoDepthScale * 1.05),
    headThresholdY,
    totalHeight: height,
    twoHandedToolGrip: !!params.twoHandedToolGrip
  };
}

/** Simple rigid Pocong rig: root -> spine -> head */
export function buildPocongRig(height = 2.30): PocongRig {
  const root = new THREE.Group();
  const spine = new THREE.Group();
  root.add(spine);
  const head = new THREE.Group();
  head.position.set(0, height * 0.78, 0);
  spine.add(head);

  return {
    kind: 'pocong',
    root,
    spine,
    head,
    baseHunchAngle: 0.04,
    totalHeight: height
  };
}
