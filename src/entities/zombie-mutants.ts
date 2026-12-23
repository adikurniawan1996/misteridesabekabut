import * as THREE from 'three';
import type { ZombieVisualRig } from './zombie-types';
import { buildHumanoidRig, createFabricNoiseTexture, createSmoothDirtySkin } from './HumanoidRig';
import { animateEntity } from './RigAnimator';
import {
  enableHierarchyShadows,
  getSharedContactShadowGeo,
  getSharedContactShadowTexture,
  isMobileDevice
} from '../core/textures';

let mutantSkinTex: THREE.CanvasTexture | null = null;
let mutantGoreTex: THREE.CanvasTexture | null = null;

function ensureMutantTextures() {
  if (mutantSkinTex && mutantGoreTex) return;

  // Mottled swamp/grave decayed greenish-gray flesh texture
  const sc = document.createElement('canvas'); sc.width = 256; sc.height = 256;
  const sctx = sc.getContext('2d')!;
  sctx.fillStyle = '#3f453b';
  sctx.fillRect(0, 0, 256, 256);
  let seed = 7731;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed & 0xffff) / 0xffff;
  };
  for (let i = 0; i < 650; i++) {
    const x = rnd() * 256, y = rnd() * 256, r = 2 + rnd() * 11;
    sctx.fillStyle = rnd() > 0.45
      ? `rgba(24, 29, 22, ${0.22 + rnd() * 0.30})`
      : `rgba(88, 96, 78, ${0.14 + rnd() * 0.22})`;
    sctx.fillRect(x, y, r, r * (0.5 + rnd()));
  }
  // Dark veins & mud crust
  sctx.strokeStyle = 'rgba(32, 10, 14, 0.55)';
  for (let v = 0; v < 26; v++) {
    sctx.lineWidth = 1 + rnd() * 2.2;
    let vx = rnd() * 256, vy = rnd() * 256;
    sctx.beginPath(); sctx.moveTo(vx, vy);
    for (let s = 0; s < 5; s++) {
      vx += (rnd() - 0.5) * 44; vy += (rnd() - 0.5) * 44;
      sctx.lineTo(vx, vy);
    }
    sctx.stroke();
  }
  mutantSkinTex = new THREE.CanvasTexture(sc);
  mutantSkinTex.encoding = THREE.sRGBEncoding;

  // Split exposed muscle / coagulated blood gore texture
  const gc = document.createElement('canvas'); gc.width = 256; gc.height = 256;
  const gctx = gc.getContext('2d')!;
  gctx.fillStyle = '#3b1517';
  gctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = rnd() * 256, y = rnd() * 256, w = 3 + rnd() * 14, h = 2 + rnd() * 10;
    gctx.fillStyle = rnd() > 0.38
      ? `rgba(92, 12, 16, ${0.35 + rnd() * 0.45})`
      : `rgba(22, 6, 8, ${0.40 + rnd() * 0.40})`;
    gctx.fillRect(x, y, w, h);
  }
  for (let b = 0; b < 8; b++) {
    gctx.fillStyle = 'rgba(176, 162, 138, 0.65)';
    gctx.fillRect(36 + (b % 4) * 52, 24 + Math.floor(b / 4) * 104, 28, 7);
  }
  mutantGoreTex = new THREE.CanvasTexture(gc);
  mutantGoreTex.encoding = THREE.sRGBEncoding;
}

function makeContactShadow(sx: number, sz: number, zOff = 0.08): { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial } {
  const mat = new THREE.MeshBasicMaterial({
    map: getSharedContactShadowTexture(),
    transparent: true,
    opacity: 0.70,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  const mesh = new THREE.Mesh(getSharedContactShadowGeo(), mat);
  mesh.scale.set(sx, 1, sz);
  mesh.position.set(0, 0.018, zOff);
  mesh.renderOrder = 2;
  mesh.userData.isContactShadow = true;
  return { mesh, mat };
}

/**
 * 1. Swamp Crawler ("Si Perangkak Leher Patah", 1.05m):
 * Organic HumanoidRig pitched horizontally in crawl posture with armScale: 1.3,
 * mossy dark-gray flesh, exposed dorsal vertebrae, and twisted broken-neck skull.
 */
export function buildCrawlerZombieVisual(scale = 1.0): ZombieVisualRig {
  ensureMutantTextures();

  const crawlerSkin = createSmoothDirtySkin('#555e52', { extremityDarkHex: 'rgba(22, 26, 20, 0.42)', seed: 77311 });
  const crawlerGore = createSmoothDirtySkin('#4b2425', { extremityDarkHex: 'rgba(20, 8, 8, 0.45)', seed: 77312 });
  const skinMat = new THREE.MeshStandardMaterial({
    map: crawlerSkin.map,
    bumpMap: crawlerSkin.bumpMap,
    bumpScale: 0.012,
    color: 0xffffff,
    roughness: 0.90,
    metalness: 0.0
  });
  const goreMat = new THREE.MeshStandardMaterial({
    map: crawlerGore.map,
    bumpMap: crawlerGore.bumpMap,
    bumpScale: 0.012,
    color: 0xffffff,
    roughness: 0.90,
    metalness: 0.0
  });
  const ragFade = createFabricNoiseTexture('#2c3129', { hemStainHex: '#181d14', hemHeightFrac: 0.28, seed: 77401 });
  const ragMat = new THREE.MeshStandardMaterial({
    map: ragFade.map,
    bumpMap: ragFade.bumpMap,
    bumpScale: 0.020,
    color: 0xffffff,
    roughness: 0.90,
    metalness: 0.0,
    side: THREE.DoubleSide
  });
  const boneMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x877e6c).convertSRGBToLinear(), roughness: 0.92, metalness: 0.0 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xd0dbb4 });

  const rig = buildHumanoidRig({
    height: 1.56,
    shoulderWidth: 0.44,
    hipWidth: 0.21,
    armScale: 1.3,
    legScale: 0.88,
    hunchAngle: 0.16,
    torsoWidth: 0.20,
    waistWidth: 0.145,
    torsoDepthScale: 0.62,
    armThickness: 0.86,
    legThickness: 0.78,
    handScale: 1.15,
    headScale: [0.90, 1.08, 1.04],
    materials: {
      skin: skinMat,
      torso: skinMat,
      forearm: goreMat,
      pants: ragMat,
      boots: skinMat,
      head: skinMat,
      neck: skinMat
    }
  });

  const root = rig.root;
  if (scale !== 1.0) root.scale.setScalar(scale);

  // Exposed split dorsal muscle & jagged vertebrae spikes along spine
  const splitBack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.09, 0.36, 8),
    goreMat
  );
  splitBack.scale.set(0.85, 1.0, 0.45);
  splitBack.position.set(0, 0.24, -0.09);
  rig.spine.add(splitBack);

  for (let vi = 0; vi < 5; vi++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.10, 5), boneMat);
    spike.rotation.x = -Math.PI * 0.52;
    spike.position.set((vi % 2 === 0 ? -1 : 1) * 0.014, 0.06 + vi * 0.085, -0.145);
    rig.spine.add(spike);
  }

  // Split jaw + glowing pale eyes on twisted head
  const jawSplit = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.055, 4, 8), goreMat);
  jawSplit.scale.set(1.05, 0.85, 1.15);
  jawSplit.position.set(0, 0.01, 0.075);
  jawSplit.rotation.x = 0.55;
  rig.head.add(jawSplit);

  for (const ex of [-0.044, 0.044]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.020, 6, 6), eyeMat);
    eye.position.set(ex, 0.125, 0.115);
    eye.userData.keepBright = true;
    rig.head.add(eye);
  }

  // Bone claws on both crawling wrists
  for (const wrist of [rig.leftWrist, rig.rightWrist]) {
    for (let ci = -1; ci <= 1; ci++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.11, 5), boneMat);
      claw.rotation.x = Math.PI * 0.72;
      claw.position.set(ci * 0.024, -0.075, 0.045);
      wrist.add(claw);
    }
  }

  const { mesh: groundShadow, mat: groundShadowMat } = makeContactShadow(1.18, 1.48, 0.02);
  root.add(groundShadow);
  enableHierarchyShadows(root, isMobileDevice);

  animateEntity(rig, 0, 0, 'crawl');

  const onCustomUpdate = (_dt: number, time: number, isWalking: boolean): void => {
    animateEntity(rig, time, isWalking ? 1.0 : 0, 'crawl');
  };

  return {
    variant: 'crawler',
    group: root,
    torsoPivot: rig.spine,
    headPivot: rig.head,
    legL: rig.leftHip,
    legR: rig.rightHip,
    kneeL: rig.leftKnee,
    kneeR: rig.rightKnee,
    armL: rig.leftShoulder,
    armR: rig.rightShoulder,
    chainTail: null,
    groundShadow,
    groundShadowMat,
    woundLayer: rig.woundLayer,
    humanoidRig: rig,
    animPreset: 'crawl',
    onCustomUpdate,
    torsoHalfW: rig.torsoHalfW,
    torsoHalfD: rig.torsoHalfD,
    headThresholdY: 0.68 * scale,
    totalHeight: 1.05 * scale
  };
}

/**
 * 2. The Watcher ("Zombie Leher Panjang Bermata Banyak", 2.48m):
 * Tall, gaunt silhouette (armScale: 1.35, legScale: 1.25), hunched shoulders,
 * and dim glowing pale-white eye dots on head & torso visible through fog.
 */
export function buildWatcherZombieVisual(scale = 1.0): ZombieVisualRig {
  ensureMutantTextures();

  const watcherSkin = createSmoothDirtySkin('#656c60', { extremityDarkHex: 'rgba(20, 24, 18, 0.42)', seed: 77410 });
  const watcherGore = createSmoothDirtySkin('#451e1f', { extremityDarkHex: 'rgba(18, 7, 8, 0.45)', seed: 77411 });
  const skinMat = new THREE.MeshStandardMaterial({
    map: watcherSkin.map,
    bumpMap: watcherSkin.bumpMap,
    bumpScale: 0.012,
    roughness: 0.90,
    metalness: 0.0,
    color: 0xffffff
  });
  const goreMat = new THREE.MeshStandardMaterial({
    map: watcherGore.map,
    bumpMap: watcherGore.bumpMap,
    bumpScale: 0.012,
    roughness: 0.90,
    metalness: 0.0,
    emissive: 0x1e0708,
    emissiveIntensity: 0.14
  });
  const ribBoneMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x8b8677).convertSRGBToLinear(),
    roughness: 0.90,
    metalness: 0.0
  });
  // Dim pale-white eyes glowing softly through fog
  const dimWhiteEyeMat = new THREE.MeshBasicMaterial({ color: 0xe2ece4 });
  const watcherRagFade = createFabricNoiseTexture('#252926', { hemStainHex: '#121611', hemHeightFrac: 0.26, seed: 77402 });
  const ragMat = new THREE.MeshStandardMaterial({
    map: watcherRagFade.map,
    bumpMap: watcherRagFade.bumpMap,
    bumpScale: 0.008,
    color: 0xffffff,
    roughness: 0.90,
    metalness: 0.0,
    side: THREE.DoubleSide
  });

  const rig = buildHumanoidRig({
    height: 2.48,
    shoulderWidth: 0.45,
    hipWidth: 0.20,
    armScale: 1.35,
    legScale: 1.25,
    hunchAngle: 0.22,
    torsoWidth: 0.185,
    waistWidth: 0.125,
    torsoDepthScale: 0.58,
    armThickness: 0.70,
    legThickness: 0.74,
    neckLength: 0.34,
    headRadius: 0.142,
    headScale: [0.88, 1.26, 1.02],
    handScale: 1.08,
    materials: {
      skin: skinMat,
      torso: skinMat,
      forearm: goreMat,
      pants: ragMat,
      boots: ragMat,
      head: skinMat,
      neck: skinMat
    }
  });

  const root = rig.root;
  if (scale !== 1.0) root.scale.setScalar(scale);

  // Split sunken chest cavity & curved rib arcs on spine
  const sternumCavity = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.24, 4, 8), goreMat);
  sternumCavity.scale.set(1.15, 1.0, 0.55);
  sternumCavity.position.set(0, 0.42, 0.065);
  rig.spine.add(sternumCavity);

  for (let ri = 0; ri < 4; ri++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.014, 6, 12, Math.PI * 1.1), ribBoneMat);
    rib.rotation.set(Math.PI * 0.5, 0, -0.06);
    rib.position.set(0, 0.26 + ri * 0.09, 0.04);
    rig.spine.add(rib);
  }

  // Hollow dark mouth pit
  const mouthHole = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), goreMat);
  mouthHole.scale.set(0.85, 1.35, 0.65);
  mouthHole.position.set(0, 0.055, 0.125);
  rig.head.add(mouthHole);

  // Dim pale-white eyes scattered on head & torso/shoulders to catch player attention in fog
  const headEyeCoords: Array<[number, number, number, number]> = [
    [-0.052, 0.18, 0.132, 0.020],
    [0.050, 0.16, 0.130, 0.018],
    [0.004, 0.23, 0.118, 0.016],
    [-0.075, 0.11, 0.112, 0.014],
    [0.072, 0.21, 0.105, 0.013]
  ];
  for (const [ex, ey, ez, er] of headEyeCoords) {
    const eMesh = new THREE.Mesh(new THREE.SphereGeometry(er, 6, 6), dimWhiteEyeMat);
    eMesh.position.set(ex, ey, ez);
    eMesh.userData.keepBright = true;
    rig.head.add(eMesh);
  }

  const torsoEyeCoords: Array<[number, number, number, number]> = [
    [0.14, 0.64, 0.095, 0.020],
    [-0.12, 0.54, 0.098, 0.016],
    [0.04, 0.44, 0.118, 0.018],
    [-0.06, 0.31, 0.108, 0.015]
  ];
  for (const [tx, ty, tz, tr] of torsoEyeCoords) {
    const tEye = new THREE.Mesh(new THREE.SphereGeometry(tr, 6, 6), dimWhiteEyeMat);
    tEye.position.set(tx, ty, tz);
    tEye.userData.keepBright = true;
    rig.spine.add(tEye);
  }

  const { mesh: groundShadow, mat: groundShadowMat } = makeContactShadow(0.95, 1.15, 0.10);
  root.add(groundShadow);
  enableHierarchyShadows(root, isMobileDevice);

  animateEntity(rig, 0, 0, 'stalk');

  const onCustomUpdate = (_dt: number, time: number, isWalking: boolean): void => {
    animateEntity(rig, time, isWalking ? 1.0 : 0, 'stalk');
  };

  return {
    variant: 'watcher',
    group: root,
    torsoPivot: rig.spine,
    headPivot: rig.head,
    legL: rig.leftHip,
    legR: rig.rightHip,
    kneeL: rig.leftKnee,
    kneeR: rig.rightKnee,
    armL: rig.leftShoulder,
    armR: rig.rightShoulder,
    chainTail: null,
    groundShadow,
    groundShadowMat,
    woundLayer: rig.woundLayer,
    humanoidRig: rig,
    animPreset: 'stalk',
    onCustomUpdate,
    torsoHalfW: rig.torsoHalfW,
    torsoHalfD: rig.torsoHalfD,
    headThresholdY: 2.02 * scale,
    totalHeight: 2.48 * scale
  };
}

let bruteBodyFade: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null = null;
let bruteLimbFade: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null = null;

/**
 * 3. Grave Brute ("Jagal Tanah Asimetris", 2.15m):
 * Very broad hunched shoulders, oversized hands, dark grave-earth & mud skin/rags,
 * asymmetrical swollen right arm dragging heavy iron grave spade.
 */
export function buildBruteZombieVisual(scale = 1.0): ZombieVisualRig {
  ensureMutantTextures();
  if (!bruteBodyFade) {
    bruteBodyFade = createSmoothDirtySkin('#574b3c', { extremityDarkHex: 'rgba(26, 20, 14, 0.44)', seed: 99101 });
    bruteLimbFade = createSmoothDirtySkin('#483d30', { extremityDarkHex: 'rgba(18, 14, 10, 0.50)', seed: 99102 });
  }
  const brutePantsFade = createFabricNoiseTexture('#2b2721', { hemStainHex: '#14110c', hemHeightFrac: 0.28, seed: 99103 });

  // Clean desaturated grave-earth skin & worn trousers (zero boncel holes)
  const mudSkinMat = new THREE.MeshStandardMaterial({
    map: bruteBodyFade.map,
    bumpMap: bruteBodyFade.bumpMap,
    bumpScale: 0.016,
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0
  });
  const mudGoreMat = new THREE.MeshStandardMaterial({
    map: bruteLimbFade!.map,
    bumpMap: bruteLimbFade!.bumpMap,
    bumpScale: 0.016,
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0
  });
  const tumorMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x452b22).convertSRGBToLinear(),
    bumpMap: bruteBodyFade.bumpMap,
    bumpScale: 0.005,
    emissive: 0x1c0605,
    emissiveIntensity: 0.14,
    roughness: 0.90,
    metalness: 0.0
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x3b2c25, roughness: 0.78, metalness: 0.55 });
  const woodMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x38261a).convertSRGBToLinear(), roughness: 0.90, metalness: 0.0 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xd97736 });
  const ragMat = new THREE.MeshStandardMaterial({
    map: brutePantsFade.map,
    bumpMap: brutePantsFade.bumpMap,
    bumpScale: 0.008,
    color: 0xffffff,
    roughness: 0.90,
    metalness: 0.0,
    side: THREE.DoubleSide
  });

  const rig = buildHumanoidRig({
    height: 2.15,
    shoulderWidth: 0.76,
    hipWidth: 0.29,
    armScale: 1.08,
    legScale: 0.98,
    hunchAngle: 0.28,
    torsoWidth: 0.36,
    waistWidth: 0.27,
    torsoDepthScale: 0.78,
    armThickness: 1.38,
    rightArmThickness: 1.62,
    leftArmThickness: 1.15,
    legThickness: 1.30,
    handScale: 1.75,
    footScale: 1.30,
    neckLength: 0.05,
    baseNeckAngle: 0.44,
    neckOffset: [0, -0.08, 0.09],
    headRadius: 0.162,
    headScale: [1.14, 0.84, 1.06],
    materials: {
      skin: mudSkinMat,
      torso: mudSkinMat,
      forearm: mudGoreMat,
      pants: ragMat,
      boots: ragMat,
      head: mudSkinMat,
      neck: mudSkinMat
    }
  });

  const root = rig.root;
  if (scale !== 1.0) root.scale.setScalar(scale);

  // Bloated mud-caked shoulder hump & fleshy nodules on right shoulder/torso
  const rightHump = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), mudGoreMat);
  rightHump.scale.set(1.08, 1.12, 0.95);
  rightHump.position.set(0.26, 0.56, -0.04);
  rig.spine.add(rightHump);

  for (const [tx, ty, tz, tr] of [
    [0.34, 0.68, 0.10, 0.10],
    [0.18, 0.44, 0.20, 0.085],
    [-0.14, 0.50, -0.20, 0.095]
  ]) {
    const tum = new THREE.Mesh(new THREE.SphereGeometry(tr, 8, 8), tumorMat);
    tum.position.set(tx, ty, tz);
    rig.spine.add(tum);
  }

  // Scarred asymmetrical face on sunken flattened skull between broad shoulders
  const cleft = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.10, 4, 8), mudGoreMat);
  cleft.position.set(0.04, 0.11, 0.13);
  rig.head.add(cleft);

  for (const [ex, ey, ez] of [[-0.062, 0.125, 0.152], [0.060, 0.095, 0.148]]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), eyeMat);
    eye.position.set(ex, ey, ez);
    eye.userData.keepBright = true;
    rig.head.add(eye);
  }

  // Heavy iron grave-spade mounted to right wrist
  const weaponGrp = new THREE.Group();
  weaponGrp.position.set(0.02, -0.06, 0.04);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.030, 1.24, 7), woodMat);
  shaft.rotation.x = Math.PI * 0.46;
  shaft.position.z = 0.26;
  weaponGrp.add(shaft);
  const spadeNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.046, 0.14, 8), ironMat);
  spadeNeck.rotation.x = Math.PI * 0.46;
  spadeNeck.position.set(0, -0.06, 0.72);
  weaponGrp.add(spadeNeck);
  const spadeBlade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.36, 6), ironMat);
  spadeBlade.scale.set(1.0, 1.0, 0.18);
  spadeBlade.rotation.x = Math.PI * 0.56;
  spadeBlade.position.set(0, -0.10, 0.88);
  weaponGrp.add(spadeBlade);
  rig.rightWrist.add(weaponGrp);

  const { mesh: groundShadow, mat: groundShadowMat } = makeContactShadow(1.36, 1.62, 0.16);
  root.add(groundShadow);
  enableHierarchyShadows(root, isMobileDevice);

  animateEntity(rig, 0, 0, 'walkHeavy');

  const onCustomUpdate = (_dt: number, time: number, isWalking: boolean): void => {
    animateEntity(rig, time, isWalking ? 1.0 : 0, 'walkHeavy');
  };

  return {
    variant: 'brute',
    group: root,
    torsoPivot: rig.spine,
    headPivot: rig.head,
    legL: rig.leftHip,
    legR: rig.rightHip,
    kneeL: rig.leftKnee,
    kneeR: rig.rightKnee,
    armL: rig.leftShoulder,
    armR: rig.rightShoulder,
    chainTail: null,
    groundShadow,
    groundShadowMat,
    woundLayer: rig.woundLayer,
    humanoidRig: rig,
    animPreset: 'walkHeavy',
    onCustomUpdate,
    torsoHalfW: rig.torsoHalfW,
    torsoHalfD: rig.torsoHalfD,
    headThresholdY: rig.headThresholdY * scale,
    totalHeight: 2.15 * scale
  };
}
