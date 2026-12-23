import * as THREE from 'three';
import type { ZombieVisualRig } from './zombie-types';
import { buildHumanoidRig, createFabricNoiseTexture, createSmoothDirtySkin } from './HumanoidRig';
import { animateEntity } from './RigAnimator';
import { getSharedContactShadowGeo, getSharedContactShadowTexture } from '../core/textures';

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
let villainJacketPair: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null = null;
let villainJeansPair: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null = null;
let villainSkinPair: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null = null;
let korsletSkinPair: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null = null;
let korsletRagPair: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null = null;

function ensureStage4Textures() {
  if (stage4AtlasReady || typeof document === 'undefined') return;
  stage4AtlasReady = true;

  villainJacketPair = createFabricNoiseTexture('#3a2e27', { hemStainHex: '#1d1612', hemHeightFrac: 0.16, seed: 40101 });
  villainJeansPair = createFabricNoiseTexture('#232c37', { hemStainHex: '#13161a', hemHeightFrac: 0.22, seed: 40102 });
  villainSkinPair = createSmoothDirtySkin('#987862', { extremityDarkHex: 'rgba(54, 38, 28, 0.24)', seed: 40104 });
  korsletRagPair = createFabricNoiseTexture('#22262b', { hemStainHex: '#121518', hemHeightFrac: 0.24, seed: 40201 });

  // Clean smooth charred monster skin with subtle glowing cyan electro-veins (no pitted boncel spots)
  korsletSkinPair = createSmoothDirtySkin('#3a424d', { extremityDarkHex: 'rgba(14, 18, 24, 0.44)', seed: 40202 });
  const kctx = (korsletSkinPair.map.image as HTMLCanvasElement).getContext('2d');
  if (kctx) {
    kctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    kctx.lineWidth = 1.6;
    for (let v = 0; v < 12; v++) {
      let vx = Math.random() * 256, vy = Math.random() * 256;
      kctx.beginPath();
      kctx.moveTo(vx, vy);
      for (let s = 0; s < 4; s++) {
        vx += (Math.random() - 0.5) * 40;
        vy += (Math.random() - 0.5) * 40;
        kctx.lineTo(vx, vy);
      }
      kctx.stroke();
    }
    korsletSkinPair.map.needsUpdate = true;
  }
}

/**
 * 1. Human Villain ("Penjahat Terowongan" - Pure Human Antagonist, 1.80m):
 * Clean human fabric jacket & jeans (createFabricNoiseTexture), clean human skin (createSmoothDirtySkin),
 * no pitted boncel texture and no puffy outer barrel garment.
 */
export function buildHumanVillainVisual(scale = 1.0): ZombieVisualRig {
  ensureStage4Textures();

  const skinMat = new THREE.MeshStandardMaterial({
    map: villainSkinPair!.map,
    bumpMap: villainSkinPair!.bumpMap,
    bumpScale: 0.005,
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.0
  });
  const jacketMat = new THREE.MeshStandardMaterial({
    map: villainJacketPair!.map,
    bumpMap: villainJacketPair!.bumpMap,
    bumpScale: 0.020,
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.0
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    map: villainJeansPair!.map,
    bumpMap: villainJeansPair!.bumpMap,
    bumpScale: 0.020,
    color: 0xffffff,
    roughness: 0.90,
    metalness: 0.0
  });
  const bootMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x171412).convertSRGBToLinear(), roughness: 0.90, metalness: 0.0 });
  const capMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x181615).convertSRGBToLinear(), roughness: 0.90, metalness: 0.0 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.45, metalness: 0.74 });
  const redTagMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x6b2222).convertSRGBToLinear(), roughness: 0.90, metalness: 0.0 });

  const rig = buildHumanoidRig({
    height: 1.80,
    shoulderWidth: 0.43,
    hipWidth: 0.20,
    armScale: 1.0,
    legScale: 1.0,
    hunchAngle: 0.04,
    torsoWidth: 0.21,
    waistWidth: 0.165,
    torsoDepthScale: 0.66,
    headScale: [0.90, 1.10, 0.96],
    materials: {
      skin: skinMat,
      torso: jacketMat,
      forearm: jacketMat,
      pants: pantsMat,
      boots: bootMat,
      head: skinMat,
      neck: skinMat
    }
  });

  const root = rig.root;
  if (scale !== 1.0) root.scale.setScalar(scale);

  const { groundShadow, groundShadowMat } = makeStage4Shadow(0.84, 0.96);
  root.add(groundShadow);

  // Rolled neck kerchief
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.026, 6, 14), redTagMat);
  scarf.rotation.x = Math.PI * 0.48;
  scarf.position.set(0, 0.52, 0.01);
  rig.spine.add(scarf);

  // Worker cap + rounded brim + miner/driver headlamp
  const capCrown = new THREE.Mesh(new THREE.SphereGeometry(0.128, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), capMat);
  capCrown.scale.set(0.92, 0.85, 1.0);
  capCrown.position.set(0, 0.15, -0.005);
  rig.head.add(capCrown);

  const capBrim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.132, 0.138, 0.018, 10, 1, false, -Math.PI * 0.38, Math.PI * 0.76),
    capMat
  );
  capBrim.scale.set(0.95, 1.0, 1.18);
  capBrim.position.set(0, 0.145, 0.065);
  rig.head.add(capBrim);

  const headlamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.032, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  headlamp.rotation.x = Math.PI * 0.5;
  headlamp.position.set(0, 0.185, 0.122);
  headlamp.userData.keepBright = true;
  rig.head.add(headlamp);

  // Scowling eyes
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
  for (const sx of [-0.040, 0.040]) {
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), eyeWhiteMat);
    ew.position.set(sx, 0.115, 0.112);
    rig.head.add(ew);
    const ep = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), pupilMat);
    ep.position.set(sx, 0.115, 0.125);
    rig.head.add(ep);
  }

  // Heavy steel pipe wrench gripped in right wrist
  const wrenchGrp = new THREE.Group();
  wrenchGrp.position.set(0, -0.045, 0.04);
  wrenchGrp.rotation.x = Math.PI * 0.44;
  const pipeShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.020, 0.58, 8), metalMat);
  pipeShaft.position.y = 0.22;
  wrenchGrp.add(pipeShaft);
  const wrenchJaw = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.10, 8), metalMat);
  wrenchJaw.scale.set(0.65, 1.0, 1.15);
  wrenchJaw.position.set(0, 0.50, 0.028);
  wrenchGrp.add(wrenchJaw);
  rig.rightWrist.add(wrenchGrp);

  animateEntity(rig, 0, 0, 'walkNormal');

  const onCustomUpdate = (_dt: number, time: number, isWalking: boolean) => {
    animateEntity(rig, time, isWalking ? 1.0 : 0, 'walkNormal');
  };

  return {
    variant: 'human-villain',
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
    animPreset: 'walkNormal',
    onCustomUpdate,
    torsoHalfW: rig.torsoHalfW,
    torsoHalfD: rig.torsoHalfD,
    headThresholdY: rig.headThresholdY * scale,
    totalHeight: 1.80 * scale
  };
}

/**
 * 2. Mutan Korslet ("Mutan Tegangan Tinggi" - Boss Gardu Timur, 2.05m):
 * Slightly asymmetrical build with copper coils, thin live cables & electric spark
 * filaments on the shoulders, glowing eyes & blue electro-veins.
 */
export function buildMutantKorsletVisual(scale = 1.0): ZombieVisualRig {
  ensureStage4Textures();

  const skinMat = new THREE.MeshStandardMaterial({
    map: korsletSkinPair!.map,
    bumpMap: korsletSkinPair!.bumpMap,
    bumpScale: 0.014,
    color: 0xffffff,
    roughness: 0.90,
    metalness: 0.0
  });
  const ragMat = new THREE.MeshStandardMaterial({
    map: korsletRagPair!.map,
    bumpMap: korsletRagPair!.bumpMap,
    bumpScale: 0.020,
    color: 0xffffff,
    roughness: 0.90,
    metalness: 0.0,
    side: THREE.DoubleSide
  });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.45, metalness: 0.72 });
  // Thin dim cyan-blue emissive glow on shoulder cables & veins so they stand out in dark fog
  const wireMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x162433).convertSRGBToLinear(),
    emissive: new THREE.Color(0x0ea5e9).convertSRGBToLinear(),
    emissiveIntensity: 0.58,
    roughness: 0.84,
    metalness: 0.08
  });
  const elecMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 });
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.92 });
  const arcRingMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.0, side: THREE.DoubleSide });

  const rig = buildHumanoidRig({
    height: 2.05,
    shoulderWidth: 0.50,
    hipWidth: 0.22,
    armScale: 1.04,
    legScale: 1.0,
    hunchAngle: 0.14,
    torsoWidth: 0.25,
    waistWidth: 0.18,
    torsoDepthScale: 0.70,
    rightArmScale: 1.12,
    leftArmThickness: 0.90,
    rightArmThickness: 1.24,
    legThickness: 1.08,
    handScale: 1.18,
    headScale: [0.92, 1.12, 0.98],
    materials: {
      skin: skinMat,
      torso: skinMat,
      forearm: skinMat,
      pants: ragMat,
      boots: skinMat,
      head: skinMat,
      neck: skinMat
    }
  });

  const root = rig.root;
  if (scale !== 1.0) root.scale.setScalar(scale);

  const { groundShadow, groundShadowMat } = makeStage4Shadow(0.95, 1.08);
  root.add(groundShadow);

  const arcRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.78, 22), arcRingMat);
  arcRing.rotation.x = -Math.PI / 2;
  arcRing.position.y = 0.04;
  arcRing.userData.keepBright = true;
  root.add(arcRing);

  // Asymmetrical fused shoulder mass on right side + copper transformer coils
  const asymHump = new THREE.Mesh(new THREE.SphereGeometry(0.14, 9, 8), skinMat);
  asymHump.scale.set(1.1, 0.95, 0.9);
  asymHump.position.set(0.22, 0.56, -0.02);
  rig.spine.add(asymHump);

  const sparkNodes: THREE.Mesh[] = [];
  const coilSpecs = [
    { parent: rig.leftShoulder, x: -0.04, y: 0.07, z: -0.03, rz: 0.45, s: 0.85 },
    { parent: rig.rightShoulder, x: 0.06, y: 0.11, z: -0.03, rz: -0.35, s: 1.15 }
  ];
  for (const cs of coilSpecs) {
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.046 * cs.s, 0.054 * cs.s, 0.20 * cs.s, 9), copperMat);
    coil.position.set(cs.x, cs.y, cs.z);
    coil.rotation.z = cs.rz;
    cs.parent.add(coil);

    // Thin copper wire windings & glowing cyan-blue shoulder vein/cable filaments
    const cableArc = new THREE.Mesh(new THREE.TorusGeometry(0.08 * cs.s, 0.011, 6, 12, Math.PI * 1.25), wireMat);
    cableArc.position.set(cs.x, cs.y + 0.04, cs.z + 0.02);
    cableArc.rotation.set(0.6, 0.4, cs.rz);
    cs.parent.add(cableArc);

    const shoulderVein = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.007, 6, 12, Math.PI * 1.35), wireMat);
    shoulderVein.position.set(0, -0.02, 0);
    shoulderVein.rotation.set(Math.PI * 0.42, 0.3, cs.rz);
    cs.parent.add(shoulderVein);

    const sparkBolt = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.16 * cs.s, 5), sparkMat);
    sparkBolt.position.set(cs.x * 1.4, cs.y + 0.12 * cs.s, cs.z);
    sparkBolt.rotation.z = cs.rz * 1.2;
    sparkBolt.userData.keepBright = true;
    cs.parent.add(sparkBolt);
    sparkNodes.push(sparkBolt);
  }

  // Thin live cable loops wrapped asymmetrically across torso
  const cableLoop = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.014, 6, 18), elecMat);
  cableLoop.rotation.set(Math.PI * 0.42, 0.28, 0.12);
  cableLoop.position.set(0.02, 0.34, 0);
  cableLoop.userData.keepBright = true;
  rig.spine.add(cableLoop);

  const wireLoopDark = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.012, 6, 18), wireMat);
  wireLoopDark.rotation.set(Math.PI * 0.48, -0.32, -0.18);
  wireLoopDark.position.set(-0.02, 0.26, 0);
  rig.spine.add(wireLoopDark);

  for (const ex of [-0.044, 0.044]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), elecMat);
    eye.position.set(ex, 0.12, 0.118);
    eye.userData.keepBright = true;
    rig.head.add(eye);
  }

  animateEntity(rig, 0, 0, 'walkZombieLimp');

  const onCustomUpdate = (_dt: number, time: number, isWalking: boolean) => {
    animateEntity(rig, time, isWalking ? 1.0 : 0, 'walkZombieLimp');

    const overcharged = !!root.userData.overcharged;
    const stunned = !!root.userData.stunned;
    if (stunned) {
      elecMat.color.setHex(0xf59e0b);
      elecMat.opacity = 0.45 + Math.sin(time * 28) * 0.25;
      sparkMat.opacity = 0.35 + Math.sin(time * 32) * 0.30;
      arcRingMat.color.setHex(0xfbbf24);
      arcRingMat.opacity = 0.55;
      rig.head.rotation.z += Math.sin(time * 36) * 0.24;
      rig.spine.rotation.z += Math.sin(time * 24) * 0.12;
    } else if (overcharged) {
      elecMat.color.setHex(0x38bdf8);
      elecMat.opacity = 0.96;
      sparkMat.opacity = 0.95;
      arcRingMat.color.setHex(0x38bdf8);
      arcRingMat.opacity = 0.42 + Math.sin(time * 22) * 0.28;
      arcRing.rotation.z = time * 4.5;
    } else {
      elecMat.color.setHex(0x0284c7);
      elecMat.opacity = 0.48 + Math.sin(time * 8) * 0.16;
      sparkMat.opacity = 0.52 + Math.sin(time * 16) * 0.38;
      arcRingMat.opacity = 0.0;
    }
    sparkNodes.forEach((sp, idx) => {
      const sc = overcharged ? (1.25 + Math.sin(time * 28 + idx * 2.3) * 0.35) : (0.75 + Math.sin(time * 18 + idx * 1.9) * 0.28);
      sp.scale.set(sc, sc * 1.1, sc);
      sp.rotation.y += 0.18;
    });
    cableLoop.rotation.z = 0.12 + Math.sin(time * (overcharged ? 18 : 5)) * 0.08;
  };

  return {
    variant: 'mutant-korslet',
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
    animPreset: 'walkZombieLimp',
    onCustomUpdate,
    torsoHalfW: rig.torsoHalfW,
    torsoHalfD: rig.torsoHalfD,
    headThresholdY: rig.headThresholdY * scale,
    totalHeight: 2.05 * scale
  };
}
