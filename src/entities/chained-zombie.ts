import * as THREE from 'three';
import type { ZombieVisualRig } from './zombie-types';
import { buildHumanoidRig } from './HumanoidRig';
import { animateEntity } from './RigAnimator';
import { attachZombieBody, torsoRingPoint } from './zombie-body';
import {
  getSharedContactShadowGeo,
  getSharedContactShadowTexture,
  isMobileDevice
} from '../core/textures';

let chainTex: THREE.CanvasTexture | null = null;

function seeded(n: number) {
  let s = (n * 1103515245 + 12345) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s & 0xffff) / 0xffff;
  };
}

function ensureChainedTextures() {
  if (chainTex) return;
  const rng = seeded(1998);

  // 4. Oxidized dark rusted wrought-iron texture for realistic horror chains (zero bright white shine)
  const cc = document.createElement('canvas'); cc.width = 128; cc.height = 128;
  const cctx = cc.getContext('2d')!;
  cctx.fillStyle = '#25211f';
  cctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 420; i++) {
    const x = rng() * 128, y = rng() * 128;
    const isRust = rng() > 0.45;
    cctx.fillStyle = isRust ? `rgba(74, 34, 18, ${0.28 + rng() * 0.35})` : `rgba(14, 13, 13, ${0.35 + rng() * 0.35})`;
    cctx.fillRect(x, y, 2 + rng() * 7, 2 + rng() * 6);
  }
  chainTex = new THREE.CanvasTexture(cc); chainTex.encoding = THREE.sRGBEncoding;
}

/** Creates an authentic elongated stadium-shaped steel chain link (straight parallel sides + rounded ends). */
function createChainLinkGeo(halfStraight = 0.011, arcR = 0.0095, wireR = 0.0046): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  const arcSegs = 6;
  for (let i = 0; i <= arcSegs; i++) {
    const a = -Math.PI * 0.5 + (i / arcSegs) * Math.PI;
    pts.push(new THREE.Vector3(halfStraight + Math.cos(a) * arcR, Math.sin(a) * arcR, 0));
  }
  for (let i = 0; i <= arcSegs; i++) {
    const a = Math.PI * 0.5 + (i / arcSegs) * Math.PI;
    pts.push(new THREE.Vector3(-halfStraight + Math.cos(a) * arcR, Math.sin(a) * arcR, 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.14);
  return new THREE.TubeGeometry(curve, 14, wireR, 5, true);
}

/** Places a tight sequence of slim, 90°-interlocked iron chain links hugging the zombie's torso. */
function addChainTorsoWrap(
  parent: THREE.Group,
  torsoH: number,
  ynCenter: number,
  ynTiltAmp: number,
  phase: number,
  linkGeo: THREE.BufferGeometry,
  mat: THREE.Material
) {
  const sampleCount = 96;
  const loopPts: THREE.Vector3[] = [];
  for (let i = 0; i < sampleCount; i++) {
    const th = (i / sampleCount) * Math.PI * 2;
    const yn = ynCenter + Math.sin(th + phase) * ynTiltAmp;
    loopPts.push(torsoRingPoint(torsoH, yn * torsoH, th));
  }
  const curve = new THREE.CatmullRomCurve3(loopPts, true);
  const totalLen = curve.getLength();
  const pitch = 0.037; // slim 5.2cm stadium links spaced 2.9cm apart interlock cleanly link-inside-link
  const linkCount = Math.max(20, Math.round(totalLen / pitch));
  const inst = new THREE.InstancedMesh(linkGeo, mat, linkCount);
  const dummy = new THREE.Object3D();
  const qBasis = new THREE.Quaternion();
  const mRot = new THREE.Matrix4();
  const xAxis = new THREE.Vector3(), yAxis = new THREE.Vector3(), zAxis = new THREE.Vector3();

  for (let i = 0; i < linkCount; i++) {
    const u = i / linkCount;
    const p = curve.getPointAt(u);
    const tang = curve.getTangentAt(u).normalize();
    const out = new THREE.Vector3(p.x, 0, p.z).normalize();
    xAxis.copy(tang);
    zAxis.crossVectors(xAxis, out).normalize();
    yAxis.crossVectors(zAxis, xAxis).normalize();
    if (i % 2 === 1) {
      // Alternate perpendicular 90° around chain axis so each link passes through its neighbors' holes
      const tmp = yAxis.clone();
      yAxis.copy(zAxis);
      zAxis.copy(tmp).negate();
    }
    mRot.makeBasis(xAxis, yAxis, zAxis);
    qBasis.setFromRotationMatrix(mRot);
    dummy.position.copy(p);
    dummy.quaternion.copy(qBasis);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  parent.add(inst);
}

/** Builds an armless, chain-bound zombie rig (1.88m) — ONLY entity using createWoundChainTexture(). */
export function buildChainedZombieVisual(scale = 1.0): ZombieVisualRig {
  ensureChainedTextures();

  const chainMat = new THREE.MeshStandardMaterial({
    map: chainTex,
    roughness: 0.72,
    metalness: 0.56,
    envMapIntensity: 0.04
  });

  // Towering, broad-shouldered & imposing chained zombie (~2.15m base before caller scale)
  const effectiveScale = scale * 1.15;
  const rig = buildHumanoidRig({
    height: 1.98,
    shoulderWidth: 0.48,
    hipWidth: 0.225,
    armScale: 1.0,
    legScale: 1.0,
    hunchAngle: 0.18,
    torsoWidth: 0.235,
    waistWidth: 0.185,
    torsoDepthScale: 0.78,
    armThickness: 0.96,
    legThickness: 1.06,
    handScale: 1.0,
    headScale: [0.94, 1.08, 0.96]
  });

  const group = rig.root;
  if (effectiveScale !== 1.0) group.scale.setScalar(effectiveScale);

  const { torsoH } = attachZombieBody(rig, isMobileDevice);

  // Realistic slim interlocking dark rusted iron chains hugging the torso & waist
  const chainLinkGeo = createChainLinkGeo(0.014, 0.012, 0.0055);
  // dua lilitan menyilang di dada (membentuk X) + lilitan perut & pinggang
  addChainTorsoWrap(rig.spine, torsoH, 0.55, 0.22, Math.PI * 0.5, chainLinkGeo, chainMat);
  addChainTorsoWrap(rig.spine, torsoH, 0.55, 0.22, -Math.PI * 0.5, chainLinkGeo, chainMat);
  addChainTorsoWrap(rig.spine, torsoH, 0.31, -0.04, -0.22, chainLinkGeo, chainMat);
  addChainTorsoWrap(rig.spine, torsoH, 0.16, 0.04, 0.10, chainLinkGeo, chainMat);

  const makeDangling = (links: number, gap: number) => {
    const inst = new THREE.InstancedMesh(chainLinkGeo, chainMat, links);
    const d = new THREE.Object3D();
    for (let li = 0; li < links; li++) {
      d.position.set(0, -li * gap, 0);
      d.rotation.set(0, li % 2 === 0 ? 0.15 : Math.PI * 0.5 + 0.15, Math.PI * 0.5);
      d.updateMatrix();
      inst.setMatrixAt(li, d.matrix);
    }
    return inst;
  };

  // Compact rusted iron padlock & dangling waist tail
  const lockHook = torsoRingPoint(torsoH, 0.16 * torsoH, Math.PI * 0.5 - 0.32);
  const lockGrp = new THREE.Group();
  lockGrp.position.set(lockHook.x, lockHook.y - 0.02, lockHook.z + 0.016);
  const padlockBody = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.030, 0.062, 6), chainMat);
  padlockBody.scale.set(1.0, 1.0, 0.55);
  lockGrp.add(padlockBody);
  const padlockShackle = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.005, 6, 12, Math.PI), chainMat);
  padlockShackle.position.y = 0.030;
  lockGrp.add(padlockShackle);
  rig.spine.add(lockGrp);

  // ujung rantai yang menjuntai dari pinggang
  const tails = [Math.PI * 0.5 + 0.48, Math.PI * 0.5 - 0.9].map((theta, i) => {
    const anchor = torsoRingPoint(torsoH, 0.15 * torsoH, theta, 0.02);
    const tail = new THREE.Group();
    tail.position.copy(anchor);
    tail.add(makeDangling(i === 0 ? 10 : 7, 0.036));
    rig.spine.add(tail);
    return tail;
  });
  const chainTail = tails[0];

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
  groundShadow.scale.set(1.18, 1, 1.56);
  groundShadow.position.set(0, 0.018, 0.14);
  groundShadow.renderOrder = 2;
  groundShadow.userData.isContactShadow = true;
  group.add(groundShadow);

  animateEntity(rig, 0, 0, 'walkZombieLimp');

  const onCustomUpdate = (_dt: number, time: number, isWalking: boolean) => {
    animateEntity(rig, time, isWalking ? 1.0 : 0, 'walkZombieLimp');
    // rantai menjuntai mengikuti gravitasi dengan ayunan pelan
    const swayZ = isWalking ? Math.sin(time * 4.0) * 0.14 : Math.sin(time * 1.5) * 0.04;
    tails.forEach((tail, i) => {
      tail.rotation.x = -rig.spine.rotation.x;
      tail.rotation.z = -rig.spine.rotation.z + swayZ * (i === 0 ? 1 : -0.7);
    });
  };

  return {
    variant: 'chained-armless',
    group,
    torsoPivot: rig.spine,
    headPivot: rig.head,
    legL: rig.leftHip,
    legR: rig.rightHip,
    kneeL: rig.leftKnee,
    kneeR: rig.rightKnee,
    armL: rig.leftShoulder,
    armR: rig.rightShoulder,
    groundShadow,
    groundShadowMat,
    chainTail,
    woundLayer: rig.woundLayer,
    humanoidRig: rig,
    animPreset: 'walkZombieLimp',
    onCustomUpdate,
    torsoHalfW: rig.torsoHalfW,
    torsoHalfD: rig.torsoHalfD,
    headThresholdY: rig.headThresholdY * effectiveScale,
    totalHeight: 1.98 * effectiveScale
  };
}