import * as THREE from 'three';
import type { ZombieVisualRig } from './zombie-types';
import { getSharedContactShadowGeo, getSharedContactShadowTexture } from '../../core/textures';

function makeStage4Shadow(sx: number, sz: number): { groundShadow: THREE.Mesh; groundShadowMat: THREE.MeshBasicMaterial } {
  const groundShadowMat = new THREE.MeshBasicMaterial({
    map: getSharedContactShadowTexture(),
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  const groundShadow = new THREE.Mesh(getSharedContactShadowGeo(), groundShadowMat);
  groundShadow.rotation.x = -Math.PI / 2;
  groundShadow.scale.set(sx, sz, 1);
  groundShadow.position.set(0.06, 0.02, 0.06);
  return { groundShadow, groundShadowMat };
}

let stage4AtlasReady = false;
let jacketMatTex: THREE.CanvasTexture | null = null;
let jeansMatTex: THREE.CanvasTexture | null = null;
let korsletSkinTex: THREE.CanvasTexture | null = null;

function ensureStage4Textures() {
  if (stage4AtlasReady || typeof document === 'undefined') return;
  stage4AtlasReady = true;

  // Worn dark leather jacket texture for Human Villain
  const jc = document.createElement('canvas');
  jc.width = 128; jc.height = 128;
  const jctx = jc.getContext('2d');
  if (jctx) {
    jctx.fillStyle = '#2d231e';
    jctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 420; i++) {
      jctx.fillStyle = i % 2 === 0 ? 'rgba(18,12,10,0.34)' : 'rgba(92,70,56,0.22)';
      jctx.fillRect(Math.random() * 128, Math.random() * 128, 3 + Math.random() * 6, 1 + Math.random() * 3);
    }
    jctx.fillStyle = '#475569';
    jctx.fillRect(60, 0, 8, 128); // zipper seam
    jacketMatTex = new THREE.CanvasTexture(jc);
    jacketMatTex.encoding = THREE.sRGBEncoding;
  }

  // Dirty denim texture
  const dc = document.createElement('canvas');
  dc.width = 128; dc.height = 128;
  const dctx = dc.getContext('2d');
  if (dctx) {
    dctx.fillStyle = '#1e2733';
    dctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 360; i++) {
      dctx.fillStyle = i % 3 === 0 ? 'rgba(12,16,22,0.32)' : 'rgba(64,82,102,0.18)';
      dctx.fillRect(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 5, 2);
    }
    jeansMatTex = new THREE.CanvasTexture(dc);
    jeansMatTex.encoding = THREE.sRGBEncoding;
  }

  // Charred electro-vein skin texture for Mutan Korslet
  const kc = document.createElement('canvas');
  kc.width = 128; kc.height = 128;
  const kctx = kc.getContext('2d');
  if (kctx) {
    kctx.fillStyle = '#252930';
    kctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 320; i++) {
      kctx.fillStyle = i % 2 === 0 ? 'rgba(12,14,18,0.45)' : 'rgba(65,75,88,0.28)';
      kctx.beginPath();
      kctx.arc(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 6, 0, Math.PI * 2);
      kctx.fill();
    }
    kctx.strokeStyle = 'rgba(56,189,248,0.68)';
    kctx.lineWidth = 1.6;
    for (let v = 0; v < 14; v++) {
      let vx = Math.random() * 128, vy = Math.random() * 128;
      kctx.beginPath();
      kctx.moveTo(vx, vy);
      for (let s = 0; s < 5; s++) {
        vx += (Math.random() - 0.5) * 26;
        vy += (Math.random() - 0.5) * 26;
        kctx.lineTo(vx, vy);
      }
      kctx.stroke();
    }
    korsletSkinTex = new THREE.CanvasTexture(kc);
    korsletSkinTex.encoding = THREE.sRGBEncoding;
  }
}

/**
 * 1. Human Villain ("Penjahat Terowongan" - Pure Human Antagonist, Stage 4):
 * Rusted-car driver armed with a heavy steel pipe wrench, dirty leather jacket,
 * stern scarred face & industrial miner/driver headlamp. Not a zombie!
 */
export function buildHumanVillainVisual(scale = 1.0): ZombieVisualRig {
  ensureStage4Textures();
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb08669, roughness: 0.84 });
  const jacketMat = new THREE.MeshStandardMaterial({ map: jacketMatTex, color: 0x3b2c25, roughness: 0.82, metalness: 0.08 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.90 });
  const pantsMat = new THREE.MeshStandardMaterial({ map: jeansMatTex, color: 0x24303f, roughness: 0.88 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x171412, roughness: 0.86 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x181514, roughness: 0.92 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.42, metalness: 0.78 });
  const redTagMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.75 });

  const { groundShadow, groundShadowMat } = makeStage4Shadow(0.84, 0.96);
  root.add(groundShadow);

  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.90, 0);
  root.add(pelvis);

  const legL = new THREE.Group();
  legL.position.set(-0.125, 0, 0);
  const thighL = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.072, 0.44, 10), pantsMat);
  thighL.position.y = -0.22;
  legL.add(thighL);
  const kneeL = new THREE.Group();
  kneeL.position.set(0, -0.44, 0);
  legL.add(kneeL);
  const shinL = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.40, 10), pantsMat);
  shinL.position.y = -0.20;
  kneeL.add(shinL);
  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.095, 0.22), bootMat);
  bootL.position.set(0, -0.41, 0.045);
  kneeL.add(bootL);
  pelvis.add(legL);

  const legR = new THREE.Group();
  legR.position.set(0.125, 0, 0);
  const thighR = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.072, 0.44, 10), pantsMat);
  thighR.position.y = -0.22;
  legR.add(thighR);
  const kneeR = new THREE.Group();
  kneeR.position.set(0, -0.44, 0);
  legR.add(kneeR);
  const shinR = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.40, 10), pantsMat);
  shinR.position.y = -0.20;
  kneeR.add(shinR);
  const bootR = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.095, 0.22), bootMat);
  bootR.position.set(0, -0.41, 0.045);
  kneeR.add(bootR);
  pelvis.add(legR);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.04, 0);
  pelvis.add(torsoPivot);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 0.24), jacketMat);
  torso.position.set(0, 0.28, 0);
  torsoPivot.add(torso);

  const innerShirt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.252), shirtMat);
  innerShirt.position.set(0, 0.30, 0);
  torsoPivot.add(innerShirt);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 6, 14), redTagMat);
  scarf.rotation.x = Math.PI * 0.48;
  scarf.position.set(0, 0.56, 0.01);
  torsoPivot.add(scarf);

  const woundLayer = new THREE.Group();
  woundLayer.position.set(0, 0.28, 0);
  torsoPivot.add(woundLayer);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.62, 0.02);
  torsoPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), skinMat);
  head.scale.set(0.92, 1.08, 0.96);
  head.position.y = 0.11;
  headPivot.add(head);

  const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.128, 0.09, 12), hairMat);
  capCrown.position.set(0, 0.19, -0.01);
  headPivot.add(capCrown);
  const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.018, 0.11), hairMat);
  capBrim.position.set(0, 0.16, 0.105);
  headPivot.add(capBrim);

  const headlamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.03, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  headlamp.rotation.x = Math.PI * 0.5;
  headlamp.position.set(0, 0.195, 0.125);
  headlamp.userData.keepBright = true;
  headPivot.add(headlamp);

  // Scowling eyes
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
  for (const sx of [-0.042, 0.042]) {
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), eyeWhiteMat);
    ew.position.set(sx, 0.12, 0.115);
    headPivot.add(ew);
    const ep = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), pupilMat);
    ep.position.set(sx, 0.12, 0.128);
    headPivot.add(ep);
  }

  // Articulated arms
  const armL = new THREE.Group();
  armL.position.set(-0.26, 0.49, 0);
  const sleeveL = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.50, 10), jacketMat);
  sleeveL.position.y = -0.24;
  armL.add(sleeveL);
  const fistL = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), skinMat);
  fistL.position.y = -0.50;
  armL.add(fistL);
  torsoPivot.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.26, 0.49, 0);
  const sleeveR = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.50, 10), jacketMat);
  sleeveR.position.y = -0.24;
  armR.add(sleeveR);
  const fistR = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), skinMat);
  fistR.position.y = -0.50;
  armR.add(fistR);

  // Heavy steel pipe wrench held in right hand
  const wrenchGrp = new THREE.Group();
  wrenchGrp.position.set(0, -0.50, 0.05);
  wrenchGrp.rotation.x = Math.PI * 0.42;
  const pipeShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.022, 0.62, 8), metalMat);
  pipeShaft.position.y = 0.24;
  wrenchGrp.add(pipeShaft);
  const wrenchJaw = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.12, 0.10), metalMat);
  wrenchJaw.position.set(0, 0.53, 0.03);
  wrenchGrp.add(wrenchJaw);
  armR.add(wrenchGrp);
  torsoPivot.add(armR);

  const onCustomUpdate = (_dt: number, time: number, isWalking: boolean) => {
    // Menacing pipe-wrench ready pose while chasing
    const swing = isWalking ? Math.sin(time * 7.2) * 0.26 : Math.sin(time * 2.5) * 0.06;
    armR.rotation.x = -0.92 + swing;
    armR.rotation.z = -0.14;
    armL.rotation.x = -0.42 - swing * 0.6;
  };

  return {
    variant: 'human-villain',
    group: root,
    torsoPivot,
    headPivot,
    legL,
    legR,
    kneeL,
    kneeR,
    armL,
    armR,
    chainTail: null,
    groundShadow,
    groundShadowMat,
    woundLayer,
    onCustomUpdate,
    torsoHalfW: 0.21,
    torsoHalfD: 0.13,
    headThresholdY: 1.46 * scale,
    totalHeight: 1.84 * scale
  };
}

/**
 * 2. Mutan Korslet ("Mutan Tegangan Tinggi" - Boss Gardu Timur, Stage 4):
 * Burned, wire-tangled mutant from snapped substation cables. Cycles into
 * a glowing electric blue Overcharge state that shocks metal melee weapons,
 * while remaining vulnerable to [4] Pistol, thrown wooden crates, or puddles.
 */
export function buildMutantKorsletVisual(scale = 1.0): ZombieVisualRig {
  ensureStage4Textures();
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const skinMat = new THREE.MeshStandardMaterial({ map: korsletSkinTex, color: 0x3b4452, roughness: 0.86, metalness: 0.12 });
  const ragMat = new THREE.MeshStandardMaterial({ color: 0x1f242c, roughness: 0.94 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.45, metalness: 0.72 });
  const elecMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
  const arcRingMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.0, side: THREE.DoubleSide });

  const { groundShadow, groundShadowMat } = makeStage4Shadow(0.95, 1.08);
  root.add(groundShadow);

  // Electric ground arc ring (lights up cyan during Overcharge, turns dim orange if stunned)
  const arcRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.78, 22), arcRingMat);
  arcRing.rotation.x = -Math.PI / 2;
  arcRing.position.y = 0.04;
  arcRing.userData.keepBright = true;
  root.add(arcRing);

  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.96, 0);
  root.add(pelvis);

  const legL = new THREE.Group();
  legL.position.set(-0.145, 0, 0);
  const thighL = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.08, 0.48, 8), ragMat);
  thighL.position.y = -0.24;
  legL.add(thighL);
  const kneeL = new THREE.Group();
  kneeL.position.set(0, -0.48, 0);
  legL.add(kneeL);
  const shinL = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.45, 8), skinMat);
  shinL.position.y = -0.22;
  kneeL.add(shinL);
  pelvis.add(legL);

  const legR = new THREE.Group();
  legR.position.set(0.145, 0, 0);
  const thighR = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.08, 0.48, 8), ragMat);
  thighR.position.y = -0.24;
  legR.add(thighR);
  const kneeR = new THREE.Group();
  kneeR.position.set(0, -0.48, 0);
  legR.add(kneeR);
  const shinR = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.45, 8), skinMat);
  shinR.position.y = -0.22;
  kneeR.add(shinR);
  pelvis.add(legR);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.06, 0);
  pelvis.add(torsoPivot);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.62, 0.30), skinMat);
  chest.position.set(0, 0.32, 0);
  torsoPivot.add(chest);

  // Embedded transformer copper coils & ceramic insulator horns on back/shoulders
  const coilCoils: THREE.Mesh[] = [];
  for (const sx of [-0.21, 0.21]) {
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.26, 10), copperMat);
    coil.position.set(sx, 0.56, -0.05);
    coil.rotation.z = sx < 0 ? 0.38 : -0.38;
    torsoPivot.add(coil);

    const sparkOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), elecMat);
    sparkOrb.position.set(sx * 1.24, 0.70, -0.05);
    sparkOrb.userData.keepBright = true;
    torsoPivot.add(sparkOrb);
    coilCoils.push(sparkOrb);
  }

  // Wrapped live cable bands around torso
  const cableLoop = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 6, 18), elecMat);
  cableLoop.rotation.set(Math.PI * 0.42, 0.25, 0);
  cableLoop.position.set(0, 0.34, 0);
  cableLoop.userData.keepBright = true;
  torsoPivot.add(cableLoop);

  const woundLayer = new THREE.Group();
  woundLayer.position.set(0, 0.32, 0);
  torsoPivot.add(woundLayer);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.66, 0.06);
  torsoPivot.add(headPivot);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), skinMat);
  skull.scale.set(0.92, 1.10, 0.98);
  skull.position.y = 0.11;
  headPivot.add(skull);

  for (const ex of [-0.046, 0.046]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), elecMat);
    eye.position.set(ex, 0.125, 0.125);
    eye.userData.keepBright = true;
    headPivot.add(eye);
  }

  // Clawed wire-bound arms
  const armL = new THREE.Group();
  armL.position.set(-0.29, 0.56, 0);
  const aMeshL = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.048, 0.62, 8), skinMat);
  aMeshL.position.y = -0.29;
  armL.add(aMeshL);
  torsoPivot.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.29, 0.56, 0);
  const aMeshR = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.048, 0.62, 8), skinMat);
  aMeshR.position.y = -0.29;
  armR.add(aMeshR);
  torsoPivot.add(armR);

  const onCustomUpdate = (_dt: number, time: number) => {
    const overcharged = !!root.userData.overcharged;
    const stunned = !!root.userData.stunned;
    if (stunned) {
      elecMat.color.setHex(0xf59e0b);
      elecMat.opacity = 0.45 + Math.sin(time * 28) * 0.25;
      arcRingMat.color.setHex(0xfbbf24);
      arcRingMat.opacity = 0.55;
      headPivot.rotation.z = Math.sin(time * 36) * 0.26;
      torsoPivot.rotation.z = Math.sin(time * 24) * 0.14;
    } else if (overcharged) {
      elecMat.color.setHex(0x38bdf8);
      elecMat.opacity = 0.96;
      arcRingMat.color.setHex(0x38bdf8);
      arcRingMat.opacity = 0.42 + Math.sin(time * 22) * 0.28;
      arcRing.rotation.z = time * 4.5;
    } else {
      elecMat.color.setHex(0x0284c7);
      elecMat.opacity = 0.42 + Math.sin(time * 8) * 0.12;
      arcRingMat.opacity = 0.0;
    }
    coilCoils.forEach((orb, idx) => {
      const sc = overcharged ? (1.28 + Math.sin(time * 26 + idx * 2.1) * 0.35) : (stunned ? 0.65 : 0.85);
      orb.scale.setScalar(sc);
      orb.rotation.y += 0.12;
    });
    cableLoop.rotation.z = Math.sin(time * (overcharged ? 18 : 5)) * 0.08;
  };

  return {
    variant: 'mutant-korslet',
    group: root,
    torsoPivot,
    headPivot,
    legL,
    legR,
    kneeL,
    kneeR,
    armL,
    armR,
    chainTail: null,
    groundShadow,
    groundShadowMat,
    woundLayer,
    onCustomUpdate,
    torsoHalfW: 0.25,
    torsoHalfD: 0.16,
    headThresholdY: 1.56 * scale,
    totalHeight: 1.98 * scale
  };
}
