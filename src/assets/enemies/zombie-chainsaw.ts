import * as THREE from 'three';
import type { ZombieVisualRig } from './zombie-types';
import {
  enableHierarchyShadows,
  getSharedContactShadowGeo,
  getSharedContactShadowTexture,
  isMobileDevice
} from '../../core/textures';

export interface ZombieChainsawInstance {
  mesh: THREE.Group;
  update: (time: number, isWalking?: boolean) => void;
}

interface BandageConfig {
  y: number;
  rX: number;
  rY: number;
  s: [number, number, number];
  mat: THREE.MeshStandardMaterial;
}

export function buildChainsawZombieVisual(scale = 1.0): ZombieVisualRig {
  const root = new THREE.Group();
  if (scale !== 1.0) root.scale.setScalar(scale);

  // --- MATERIAL REALISTIS & LUSUH (PBR) ---
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x4d5e49, // Kulit zombie hijau-pucat memar
    roughness: 0.85,
    metalness: 0.05,
  });

  const bandageMat = new THREE.MeshStandardMaterial({
    color: 0xd6cdb8, // Perban lusuh/kekuningan
    roughness: 0.95,
  });

  const bloodBandageMat = new THREE.MeshStandardMaterial({
    color: 0x540b0b, // Darah kering kental pada perban
    roughness: 0.85,
  });

  const bloodFreshMat = new THREE.MeshStandardMaterial({
    color: 0x6e0909, // Darah lebih gelap/segar di gergaji
    roughness: 0.4,
    metalness: 0.2,
  });

  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0x423d35, // Kemeja robek kelabu kecokelatan
    roughness: 0.95,
  });

  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x24282e, // Celana kerja lusuh sobek-sobek
    roughness: 0.95,
  });

  const bootsMat = new THREE.MeshStandardMaterial({
    color: 0x211b17, // Sepatu bot kotor penuh tanah
    roughness: 0.9,
  });

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x6e7278, // Logam gergaji berkarat
    roughness: 0.45,
    metalness: 0.85,
  });

  const engineMat = new THREE.MeshStandardMaterial({
    color: 0xa84a14, // Oranye mesin karat
    roughness: 0.6,
    metalness: 0.4,
  });

  const blackMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1c1d1f,
    roughness: 0.7,
    metalness: 0.8,
  });

  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xffeed1,
    emissive: 0xb5651d,
    emissiveIntensity: 1.5,
  });

  // Helper bayangan
  const cast = <T extends THREE.Object3D>(obj: T): T => {
    obj.castShadow = true;
    obj.receiveShadow = true;
    return obj;
  };

  // --- HIERARKI TUBUH ORGANIK ---
  // Aligned so bottom of boots (pelvis 0.855 - 0.81 - 0.045) sits flush at y = 0.00
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.855;
  root.add(pelvis);

  const torso = new THREE.Group();
  pelvis.add(torso);

  // Pinggul & Perut
  const hips = cast(
    new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.25, 8), pantsMat)
  );
  hips.position.y = 0.05;
  torso.add(hips);

  // Dada / Torso atas (agak membungkuk)
  const chest = cast(
    new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 10), shirtMat)
  );
  chest.position.set(0, 0.32, 0.05);
  chest.scale.set(1.1, 1, 0.8);
  torso.add(chest);

  // Sobekan/lubang baju di dada yang berlumuran darah
  const tear1 = cast(
    new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.15, 6), bloodBandageMat)
  );
  tear1.position.set(0.06, 0.36, 0.12);
  tear1.rotation.z = 0.4;
  torso.add(tear1);

  // --- LEHER & KEPALA DENGAN PERBAN BERDARAH ---
  const neck = cast(
    new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 8), skinMat)
  );
  neck.position.set(0, 0.54, 0.08);
  neck.rotation.x = 0.25;
  torso.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.62, 0.1);
  headGroup.rotation.set(0.22, -0.05, 0.12);
  torso.add(headGroup);

  // Bentuk dasar kepala (oval)
  const headBase = cast(
    new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), skinMat)
  );
  headBase.scale.set(1, 1.15, 1.05);
  headBase.position.y = 0.12;
  headGroup.add(headBase);

  // LAPISAN PERBAN (Bandages) memutar di kepala
  const bandageGroup = new THREE.Group();
  headGroup.add(bandageGroup);

  const bAngles: BandageConfig[] = [
    { y: 0.14, rX: 0.1, rY: 0, s: [1.03, 0.06, 1.03], mat: bandageMat },
    { y: 0.18, rX: -0.05, rY: 0.3, s: [1.04, 0.055, 1.04], mat: bloodBandageMat },
    { y: 0.09, rX: 0.15, rY: -0.2, s: [1.04, 0.06, 1.04], mat: bandageMat },
    { y: 0.22, rX: -0.2, rY: 0.5, s: [1.02, 0.06, 1.02], mat: bandageMat },
    { y: 0.14, rX: 0.6, rY: 1.2, s: [1.05, 0.05, 1.05], mat: bloodBandageMat },
    { y: 0.12, rX: -0.4, rY: -0.6, s: [1.06, 0.05, 1.06], mat: bandageMat },
    { y: 0.25, rX: 0.8, rY: 0.1, s: [1.01, 0.07, 1.01], mat: bandageMat },
  ];

  bAngles.forEach((b) => {
    const ring = cast(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.145, 1, 10, 1, true),
        b.mat
      )
    );
    ring.scale.set(b.s[0], b.s[1], b.s[2]);
    ring.position.y = b.y;
    ring.rotation.set(b.rX, b.rY, 0);
    bandageGroup.add(ring);
  });

  // Ujung perban menjuntai di belakang/leher
  const danglingBandage = cast(
    new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.01), bandageMat)
  );
  danglingBandage.position.set(-0.04, 0.01, -0.12);
  danglingBandage.rotation.set(0.3, 0.1, -0.2);
  headGroup.add(danglingBandage);

  // Mata bersinar samar dari sela perban
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeMat);
  eyeL.position.set(-0.045, 0.15, 0.115);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.045;
  headGroup.add(eyeL, eyeR);

  // --- KAKI LUSUH & SOBEK ---
  const createLeg = (xPos: number, isRight: boolean = false): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xPos, 0, 0);

    const thigh = cast(
      new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.44, 8), pantsMat)
    );
    thigh.position.y = -0.22;
    legPivot.add(thigh);

    if (!isRight) {
      const tearKnee = cast(
        new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 6), skinMat)
      );
      tearKnee.position.set(0, -0.42, 0.03);
      legPivot.add(tearKnee);
    }

    const calf = cast(
      new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.38, 8), pantsMat)
    );
    calf.position.y = -0.58;
    legPivot.add(calf);

    const foot = cast(
      new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.22), bootsMat)
    );
    foot.position.set(0, -0.81, 0.04);
    legPivot.add(foot);

    return legPivot;
  };

  const leftLeg = createLeg(-0.13, false);
  const rightLeg = createLeg(0.13, true);
  pelvis.add(leftLeg, rightLeg);

  // --- LENGAN KIRI (Terkulai & Sobek) ---
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.25, 0.46, 0.05);
  torso.add(leftArmPivot);

  const leftShoulder = cast(
    new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), shirtMat)
  );
  leftArmPivot.add(leftShoulder);

  const leftUpperArm = cast(
    new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.32, 8), shirtMat)
  );
  leftUpperArm.position.y = -0.16;
  leftArmPivot.add(leftUpperArm);

  const leftForearm = cast(
    new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.3, 8), skinMat)
  );
  leftForearm.position.set(-0.02, -0.42, 0.06);
  leftForearm.rotation.x = -0.35;
  leftArmPivot.add(leftForearm);

  // --- LENGAN KANAN (Memegang Gergaji) ---
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.26, 0.46, 0.05);
  torso.add(rightArmPivot);

  const rightShoulder = cast(
    new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), shirtMat)
  );
  rightArmPivot.add(rightShoulder);

  const rightUpperArm = cast(
    new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.32, 8), shirtMat)
  );
  rightUpperArm.position.y = -0.16;
  rightArmPivot.add(rightUpperArm);

  const rightForearm = cast(
    new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.32, 8), skinMat)
  );
  rightForearm.position.set(0.02, -0.42, 0.12);
  rightForearm.rotation.x = -0.75;
  rightArmPivot.add(rightForearm);

  // --- GERGAJI MESIN REALISTIS (Chainsaw) ---
  const chainsaw = new THREE.Group();
  chainsaw.position.set(0.04, -0.56, 0.32);
  chainsaw.rotation.set(0.65, -0.1, 0.1);
  rightArmPivot.add(chainsaw);

  const engine = cast(
    new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.28), engineMat)
  );
  chainsaw.add(engine);

  const exhaust = cast(
    new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 6), blackMetalMat)
  );
  exhaust.position.set(0.09, 0.05, -0.05);
  exhaust.rotation.z = 1.4;
  chainsaw.add(exhaust);

  const handleBar = cast(
    new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.015, 6, 12, Math.PI), blackMetalMat)
  );
  handleBar.position.set(0, 0.12, 0.04);
  handleBar.rotation.x = 0.4;
  chainsaw.add(handleBar);

  const blade = cast(
    new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.12, 0.72), metalMat)
  );
  blade.position.set(0, 0.01, 0.46);
  chainsaw.add(blade);

  const teethGroup = new THREE.Group();
  blade.add(teethGroup);
  for (let z = -0.32; z <= 0.32; z += 0.06) {
    const toothT = cast(
      new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.02, 4), metalMat)
    );
    toothT.position.set(0, 0.065, z);
    toothT.rotation.x = 0.5;

    const toothB = cast(
      new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.02, 4), metalMat)
    );
    toothB.position.set(0, -0.065, z);
    toothB.rotation.x = -0.5;

    teethGroup.add(toothT, toothB);
  }

  const bloodSplat = cast(
    new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.125, 0.32), bloodFreshMat)
  );
  bloodSplat.position.set(0, 0.01, 0.65);
  chainsaw.add(bloodSplat);

  const woundLayer = new THREE.Group();
  torso.add(woundLayer);

  // --- POSTUR BUNGKUK ALAMI ---
  torso.rotation.x = 0.28;
  leftArmPivot.rotation.set(-0.75, 0.1, -0.1);
  rightArmPivot.rotation.set(-0.85, -0.15, 0.05);

  enableHierarchyShadows(root, isMobileDevice);

  const groundShadowMat = new THREE.MeshBasicMaterial({
    map: getSharedContactShadowTexture(),
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  const groundShadow = new THREE.Mesh(getSharedContactShadowGeo(), groundShadowMat);
  groundShadow.scale.set(0.98, 1, 1.38);
  groundShadow.position.set(0, 0.018, 0.14);
  groundShadow.renderOrder = 2;
  groundShadow.userData.isContactShadow = true;
  root.add(groundShadow);

  const onCustomUpdate = (_dt: number, time: number, _isWalking: boolean): void => {
    chainsaw.position.x = 0.04 + Math.sin(time * 75) * 0.012;
    chainsaw.position.y = -0.56 + Math.cos(time * 80) * 0.012;
    chainsaw.rotation.z = 0.1 + Math.sin(time * 65) * 0.02;
    teethGroup.position.z = Math.sin(time * 90) * 0.02;
  };

  return {
    variant: 'chainsaw',
    group: root,
    torsoPivot: torso,
    headPivot: headGroup,
    legL: leftLeg,
    legR: rightLeg,
    armL: leftArmPivot,
    armR: rightArmPivot,
    chainTail: null,
    groundShadow,
    groundShadowMat,
    woundLayer,
    onCustomUpdate,
    torsoHalfW: 0.27,
    torsoHalfD: 0.19,
    headThresholdY: 1.48 * scale,
    totalHeight: 1.88 * scale
  };
}

export function createZombieChainsaw(): ZombieChainsawInstance {
  const rig = buildChainsawZombieVisual(1.0);
  const update = (time: number, isWalking: boolean = true): void => {
    const speed = isWalking ? 3.6 : 1.3;
    rig.onCustomUpdate?.(0.016, time, isWalking);
    if (isWalking) {
      const step = time * speed;
      rig.legL.rotation.x = Math.sin(step) * 0.42;
      rig.legR.rotation.x = -Math.sin(step + 0.3) * 0.22 - 0.1;
      rig.torsoPivot.rotation.z = Math.sin(step) * 0.06;
      rig.torsoPivot.rotation.x = 0.28 + Math.cos(step * 2) * 0.03;
      rig.headPivot.rotation.x = 0.22 + Math.sin(step * 1.5) * 0.06;
      if (rig.armL) rig.armL.rotation.x = -0.75 + Math.sin(step) * 0.18;
      if (rig.armR) rig.armR.rotation.x = -0.85 + Math.cos(step) * 0.08;
    } else {
      rig.torsoPivot.rotation.x = 0.28 + Math.sin(time * 1.8) * 0.02;
      rig.headPivot.rotation.z = 0.12 + Math.sin(time * 1.2) * 0.04;
    }
  };
  return { mesh: rig.group, update };
}