import * as THREE from 'three';
import type { ZombieVisualRig } from './zombie-types';
import {
  enableHierarchyShadows,
  getSharedContactShadowGeo,
  getSharedContactShadowTexture,
  isMobileDevice
} from '../../core/textures';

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
 * 1. Swamp Crawler ("Si Perangkak Leher Patah"):
 * Low quadrupedal horror pulling mangled lower half forward with reversed long arms,
 * head violently twisted sideways (~118 deg) and jaw split open.
 */
export function buildCrawlerZombieVisual(scale = 1.0): ZombieVisualRig {
  ensureMutantTextures();
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const skinMat = new THREE.MeshStandardMaterial({ map: mutantSkinTex, roughness: 0.88, metalness: 0.06 });
  const goreMat = new THREE.MeshStandardMaterial({ map: mutantGoreTex, roughness: 0.62, metalness: 0.08 });
  const ragMat = new THREE.MeshStandardMaterial({ color: 0x222620, roughness: 0.96 });
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xbcb096, roughness: 0.72 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xe2f5b5 });

  // Torso pitched nearly horizontal low to the swamp/grave floor
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.44, 0.06);
  torsoPivot.rotation.x = 1.12;
  root.add(torsoPivot);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.24), skinMat);
  chest.position.set(0, 0.14, 0);
  torsoPivot.add(chest);

  const splitBack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.08), goreMat);
  splitBack.position.set(0, 0.12, -0.11);
  torsoPivot.add(splitBack);

  // Jagged spine vertebrae protruding up from its hunched back
  for (let vi = 0; vi < 5; vi++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 5), boneMat);
    spike.rotation.x = -Math.PI * 0.5;
    spike.position.set((vi % 2 === 0 ? -1 : 1) * 0.015, -0.02 + vi * 0.09, -0.17);
    torsoPivot.add(spike);
  }

  // Mangled lower torso & dragging twisted legs
  const legL = new THREE.Group();
  legL.position.set(-0.13, -0.14, 0.02);
  const legLMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.045, 0.52, 7), ragMat);
  legLMesh.rotation.set(0.45, 0, 0.24);
  legLMesh.position.set(-0.04, -0.22, -0.10);
  legL.add(legLMesh);
  torsoPivot.add(legL);

  const legR = new THREE.Group();
  legR.position.set(0.13, -0.14, 0.02);
  const legRMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.04, 0.44, 7), goreMat);
  legRMesh.rotation.set(0.52, 0, -0.28);
  legRMesh.position.set(0.05, -0.18, -0.09);
  legR.add(legRMesh);
  torsoPivot.add(legR);

  // Crooked broken neck + split-jaw head twisted violently sideways
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.42, 0.03);
  headPivot.rotation.set(-0.88, 0.14, 1.48); // tilted sideways like snapped neck
  torsoPivot.add(headPivot);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), skinMat);
  cranium.scale.set(0.92, 1.08, 1.05);
  cranium.position.set(0, 0.10, 0);
  headPivot.add(cranium);

  const jawSplit = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.10, 0.12), goreMat);
  jawSplit.position.set(0, -0.02, 0.06);
  jawSplit.rotation.x = 0.45;
  headPivot.add(jawSplit);

  for (const ex of [-0.048, 0.048]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), eyeMat);
    eye.position.set(ex, 0.12, 0.125);
    headPivot.add(eye);
  }

  // Reversed elongated insectoid crawling arms pulling forward
  const buildCrawlArm = (side: -1 | 1): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.25, 0.30, 0.02);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.042, 0.42, 7), skinMat);
    upper.rotation.set(-1.15, 0, side * 0.42);
    upper.position.set(side * 0.08, 0.06, 0.18);
    arm.add(upper);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.026, 0.46, 7), goreMat);
    fore.rotation.set(0.28, 0, -side * 0.18);
    fore.position.set(side * 0.15, -0.14, 0.34);
    arm.add(fore);
    for (let ci = -1; ci <= 1; ci++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.11, 5), boneMat);
      claw.rotation.x = Math.PI * 0.65;
      claw.position.set(side * 0.15 + ci * 0.028, -0.35, 0.42);
      arm.add(claw);
    }
    torsoPivot.add(arm);
    return arm;
  };
  const armL = buildCrawlArm(-1);
  const armR = buildCrawlArm(1);

  const woundLayer = new THREE.Group();
  torsoPivot.add(woundLayer);

  const { mesh: groundShadow, mat: groundShadowMat } = makeContactShadow(1.18, 1.48, 0.02);
  root.add(groundShadow);
  enableHierarchyShadows(root, isMobileDevice);

  const onCustomUpdate = (_dt: number, time: number, isWalking: boolean): void => {
    const spd = isWalking ? 9.4 : 2.6;
    const ph = time * spd;
    torsoPivot.rotation.x = 1.12 + Math.sin(ph * 2) * 0.05;
    torsoPivot.rotation.z = Math.sin(ph) * 0.14;
    headPivot.rotation.set(-0.88 + Math.sin(ph * 1.5) * 0.12, Math.cos(ph) * 0.20, 1.48 + Math.sin(ph * 2.2) * 0.18);
    armL.rotation.x = Math.sin(ph) * 0.48;
    armR.rotation.x = -Math.sin(ph) * 0.48;
    legL.rotation.x = Math.cos(ph) * 0.22;
    legR.rotation.x = -Math.cos(ph) * 0.22;
  };

  return {
    variant: 'crawler',
    group: root,
    torsoPivot,
    headPivot,
    legL,
    legR,
    armL,
    armR,
    chainTail: null,
    groundShadow,
    groundShadowMat,
    woundLayer,
    onCustomUpdate,
    torsoHalfW: 0.28,
    torsoHalfD: 0.34,
    headThresholdY: 0.68 * scale,
    totalHeight: 1.05 * scale
  };
}

/**
 * 2. The Watcher ("Zombie Leher Panjang Bermata Banyak"):
 * Unnaturally tall (~2.5 m), emaciated frame with split glowing chest cavity,
 * elongated swan-like crooked neck, and 5 glowing pale eyes scanning for flashlight/movement.
 */
export function buildWatcherZombieVisual(scale = 1.0): ZombieVisualRig {
  ensureMutantTextures();
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const skinMat = new THREE.MeshStandardMaterial({ map: mutantSkinTex, roughness: 0.86, color: 0x9aa38e });
  const goreMat = new THREE.MeshStandardMaterial({ map: mutantGoreTex, roughness: 0.56, emissive: 0x2f0b0e, emissiveIntensity: 0.24 });
  const ribGlowMat = new THREE.MeshStandardMaterial({ color: 0xd6d3c4, emissive: 0x84cc16, emissiveIntensity: 0.22, roughness: 0.65 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xd9f99d });
  const ragMat = new THREE.MeshStandardMaterial({ color: 0x1a1e1c, roughness: 0.96 });

  const pelvis = new THREE.Group();
  pelvis.position.set(0, 1.18, 0);
  root.add(pelvis);

  const legL = new THREE.Group();
  legL.position.set(-0.14, 0, 0);
  const legLMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.044, 1.18, 8), ragMat);
  legLMesh.position.y = -0.59;
  legL.add(legLMesh);
  pelvis.add(legL);

  const legR = new THREE.Group();
  legR.position.set(0.14, 0, 0);
  const legRMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.044, 1.18, 8), ragMat);
  legRMesh.position.y = -0.59;
  legR.add(legRMesh);
  pelvis.add(legR);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.06, 0);
  pelvis.add(torsoPivot);

  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.10, 0.68, 8), skinMat);
  spine.position.y = 0.34;
  torsoPivot.add(spine);

  // Split glowing hollow sternum + pale rib bars
  const cavity = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.42, 0.18), goreMat);
  cavity.position.set(0, 0.38, 0.06);
  torsoPivot.add(cavity);
  for (let ri = 0; ri < 4; ri++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.016, 6, 12, Math.PI * 1.1), ribGlowMat);
    rib.rotation.set(Math.PI * 0.5, 0, -0.08);
    rib.position.set(0, 0.24 + ri * 0.095, 0.04);
    torsoPivot.add(rib);
  }

  // Long crooked 3-segment neck leaning forward
  const neck1 = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.072, 0.28, 8), skinMat);
  neck1.position.set(0, 0.78, 0.05);
  neck1.rotation.x = 0.32;
  torsoPivot.add(neck1);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.94, 0.14);
  torsoPivot.add(headPivot);

  const neck2 = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.24, 8), skinMat);
  neck2.position.set(0, 0.08, 0.04);
  neck2.rotation.x = 0.25;
  headPivot.add(neck2);

  const headMass = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), skinMat);
  headMass.scale.set(0.95, 1.28, 1.05);
  headMass.position.set(0, 0.26, 0.08);
  headPivot.add(headMass);

  const gapingMouth = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.14, 0.09), goreMat);
  gapingMouth.position.set(0, 0.16, 0.19);
  headPivot.add(gapingMouth);

  // 5 asymmetrical glowing pale eyes on face & crooked shoulder growth
  const headEyeCoords: Array<[number, number, number, number]> = [
    [-0.062, 0.31, 0.21, 0.025],
    [0.058, 0.29, 0.21, 0.022],
    [0.005, 0.36, 0.19, 0.019],
    [-0.088, 0.23, 0.18, 0.017]
  ];
  for (const [ex, ey, ez, er] of headEyeCoords) {
    const eMesh = new THREE.Mesh(new THREE.SphereGeometry(er, 6, 6), eyeMat);
    eMesh.position.set(ex, ey, ez);
    headPivot.add(eMesh);
  }
  const shoulderEye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), eyeMat);
  shoulderEye.position.set(0.24, 0.64, 0.12);
  torsoPivot.add(shoulderEye);

  // Unnaturally long dangling skeletal arms
  const makeLongArm = (side: -1 | 1): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.23, 0.60, 0.02);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.036, 0.56, 7), skinMat);
    upper.position.y = -0.28;
    arm.add(upper);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.024, 0.58, 7), goreMat);
    fore.position.set(0, -0.78, 0.08);
    fore.rotation.x = -0.28;
    arm.add(fore);
    torsoPivot.add(arm);
    return arm;
  };
  const armL = makeLongArm(-1);
  const armR = makeLongArm(1);

  const woundLayer = new THREE.Group();
  torsoPivot.add(woundLayer);

  const { mesh: groundShadow, mat: groundShadowMat } = makeContactShadow(0.95, 1.15, 0.10);
  root.add(groundShadow);
  enableHierarchyShadows(root, isMobileDevice);

  const onCustomUpdate = (_dt: number, time: number, isWalking: boolean): void => {
    const scanRate = isWalking ? 2.4 : 1.1;
    headPivot.rotation.y = Math.sin(time * scanRate) * 0.42;
    headPivot.rotation.z = Math.cos(time * 1.7) * 0.18;
    torsoPivot.rotation.x = 0.18 + Math.sin(time * 1.9) * 0.04;
    armL.rotation.z = -0.08 + Math.sin(time * 1.6) * 0.06;
    armR.rotation.z = 0.08 - Math.sin(time * 1.6) * 0.06;
  };

  return {
    variant: 'watcher',
    group: root,
    torsoPivot,
    headPivot,
    legL,
    legR,
    armL,
    armR,
    chainTail: null,
    groundShadow,
    groundShadowMat,
    woundLayer,
    onCustomUpdate,
    torsoHalfW: 0.22,
    torsoHalfD: 0.18,
    headThresholdY: 2.02 * scale,
    totalHeight: 2.48 * scale
  };
}

/**
 * 3. Grave Brute ("Jagal Tanah Asimetris" - Mini-Boss Kuburan):
 * Massive hunched asymmetrical body with bloated tumorous right arm dragging a
 * giant rusted iron grave-spade/cleaver and split second-growth head on the shoulder.
 */
export function buildBruteZombieVisual(scale = 1.0): ZombieVisualRig {
  ensureMutantTextures();
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const skinMat = new THREE.MeshStandardMaterial({ map: mutantSkinTex, roughness: 0.88, color: 0x7c7b6e });
  const goreMat = new THREE.MeshStandardMaterial({ map: mutantGoreTex, roughness: 0.60, metalness: 0.08 });
  const tumorMat = new THREE.MeshStandardMaterial({ color: 0x6b211c, emissive: 0x450a0a, emissiveIntensity: 0.28, roughness: 0.48 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x3b2c25, roughness: 0.78, metalness: 0.55 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x3f2a1d, roughness: 0.90 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  const ragMat = new THREE.MeshStandardMaterial({ color: 0x262520, roughness: 0.95 });

  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.96, 0);
  root.add(pelvis);

  const legL = new THREE.Group();
  legL.position.set(-0.20, 0, 0);
  const thighL = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.10, 0.94, 8), ragMat);
  thighL.position.y = -0.47;
  legL.add(thighL);
  pelvis.add(legL);

  const legR = new THREE.Group();
  legR.position.set(0.22, 0, 0);
  const thighR = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.94, 8), ragMat);
  thighR.position.y = -0.47;
  legR.add(thighR);
  pelvis.add(legR);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.08, 0);
  pelvis.add(torsoPivot);

  const mainChest = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.76, 0.42), skinMat);
  mainChest.position.set(0.05, 0.40, 0);
  torsoPivot.add(mainChest);

  // Bloated fleshy shoulder & glowing tumorous nodules on the right side
  const rightHump = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), goreMat);
  rightHump.scale.set(1.05, 1.15, 0.95);
  rightHump.position.set(0.32, 0.72, -0.04);
  torsoPivot.add(rightHump);

  for (const [tx, ty, tz, tr] of [
    [0.42, 0.88, 0.12, 0.11],
    [0.24, 0.56, 0.22, 0.09],
    [-0.14, 0.62, -0.22, 0.10]
  ]) {
    const tum = new THREE.Mesh(new THREE.SphereGeometry(tr, 8, 8), tumorMat);
    tum.position.set(tx, ty, tz);
    torsoPivot.add(tum);
  }

  // Head fused crookedly into the swollen shoulder ridge
  const headPivot = new THREE.Group();
  headPivot.position.set(-0.04, 0.84, 0.08);
  headPivot.rotation.set(0.18, 0.06, -0.28);
  torsoPivot.add(headPivot);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), skinMat);
  skull.scale.set(1.06, 1.12, 1.0);
  skull.position.y = 0.14;
  headPivot.add(skull);

  const cleft = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.20, 0.14), goreMat);
  cleft.position.set(0.04, 0.16, 0.11);
  headPivot.add(cleft);

  for (const [ex, ey, ez] of [[-0.06, 0.17, 0.15], [0.06, 0.12, 0.14]]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), eyeMat);
    eye.position.set(ex, ey, ez);
    headPivot.add(eye);
  }

  // Shriveled stiff left arm
  const armL = new THREE.Group();
  armL.position.set(-0.34, 0.66, 0.05);
  const armLUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.44, 7), skinMat);
  armLUpper.position.y = -0.22;
  armL.add(armLUpper);
  torsoPivot.add(armL);

  // Massive mutated right arm dragging heavy grave-spade / iron cleaver
  const armR = new THREE.Group();
  armR.position.set(0.42, 0.68, 0.04);
  const armRUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.56, 8), goreMat);
  armRUpper.position.y = -0.28;
  armR.add(armRUpper);
  const armRFore = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.095, 0.52, 8), skinMat);
  armRFore.position.set(0.02, -0.72, 0.12);
  armRFore.rotation.x = -0.35;
  armR.add(armRFore);

  const weaponGrp = new THREE.Group();
  weaponGrp.position.set(0.02, -0.94, 0.24);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 1.32, 7), woodMat);
  shaft.rotation.x = Math.PI * 0.42;
  shaft.position.z = 0.28;
  weaponGrp.add(shaft);
  const spadeBlade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.42), ironMat);
  spadeBlade.position.set(0, -0.14, 0.88);
  spadeBlade.rotation.x = 0.45;
  weaponGrp.add(spadeBlade);
  armR.add(weaponGrp);
  torsoPivot.add(armR);

  const woundLayer = new THREE.Group();
  torsoPivot.add(woundLayer);

  const { mesh: groundShadow, mat: groundShadowMat } = makeContactShadow(1.36, 1.62, 0.16);
  root.add(groundShadow);
  enableHierarchyShadows(root, isMobileDevice);

  const onCustomUpdate = (_dt: number, time: number, isWalking: boolean): void => {
    if (isWalking) {
      const s = time * 4.2;
      torsoPivot.rotation.z = Math.sin(s) * 0.09;
      armR.rotation.x = -0.55 + Math.cos(s) * 0.22;
    } else {
      armR.rotation.x = -0.45 + Math.sin(time * 2.0) * 0.05;
    }
  };

  return {
    variant: 'brute',
    group: root,
    torsoPivot,
    headPivot,
    legL,
    legR,
    armL,
    armR,
    chainTail: null,
    groundShadow,
    groundShadowMat,
    woundLayer,
    onCustomUpdate,
    torsoHalfW: 0.40,
    torsoHalfD: 0.28,
    headThresholdY: 1.74 * scale,
    totalHeight: 2.15 * scale
  };
}
