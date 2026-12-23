import * as THREE from 'three';
import type { ZombieVisualRig } from './zombie-types';
import { buildHumanoidRig, createFabricNoiseTexture, createSmoothDirtySkin, type HumanoidRig } from './HumanoidRig';
import { animateEntity } from './RigAnimator';
import {
  enableHierarchyShadows,
  getSharedContactShadowGeo,
  getSharedContactShadowTexture,
  isMobileDevice
} from '../core/textures';

let bandageTex: THREE.CanvasTexture | null = null;
let bandageBumpTex: THREE.CanvasTexture | null = null;
let apronTex: THREE.CanvasTexture | null = null;
let apronBumpTex: THREE.CanvasTexture | null = null;
let shirtTex: THREE.CanvasTexture | null = null;
let shirtBumpTex: THREE.CanvasTexture | null = null;
let engineRustTex: THREE.CanvasTexture | null = null;
let engineRustBumpTex: THREE.CanvasTexture | null = null;
let pantsFadeTex: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null = null;
let forearmFadeTex: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null = null;
let chainsawBarTex: THREE.CanvasTexture | null = null;

function makeSeededRand(seedInit: number) {
  let s = seedInit >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s & 0xffff) / 0xffff;
  };
}

function ensureChainsawTextures() {
  if (bandageTex && bandageBumpTex && apronTex && apronBumpTex && shirtTex && shirtBumpTex && engineRustTex && engineRustBumpTex && pantsFadeTex && forearmFadeTex && chainsawBarTex) return;
  if (typeof document === 'undefined') return;
  const rnd = makeSeededRand(193802);

  // 1. Cream head wrap bandage (#8a8172) with blood smears (#421111) across gauze folds
  {
    const base = createFabricNoiseTexture('#8a8172', {
      hemStainHex: '#421111',
      hemHeightFrac: 0.24,
      splatterHex: '#421111',
      seed: 193802
    });
    const ctx = (base.map.image as HTMLCanvasElement).getContext('2d')!;
    const bctx = (base.bumpMap.image as HTMLCanvasElement).getContext('2d')!;
    for (let k = 0; k < 16; k++) {
      const y0 = rnd() * 256;
      const dy = (rnd() - 0.5) * 42;
      const cy = (y0 + (y0 + dy)) * 0.5 + (rnd() - 0.5) * 18;
      ctx.strokeStyle = 'rgba(34, 28, 22, 0.42)';
      ctx.lineWidth = 2.0 + rnd() * 2.0;
      ctx.beginPath();
      ctx.moveTo(0, y0);
      ctx.quadraticCurveTo(128, cy, 256, y0 + dy);
      ctx.stroke();

      bctx.strokeStyle = 'rgba(28, 28, 28, 0.55)';
      bctx.lineWidth = 2.4 + rnd() * 2.0;
      bctx.beginPath();
      bctx.moveTo(0, y0);
      bctx.quadraticCurveTo(128, cy, 256, y0 + dy);
      bctx.stroke();
    }
    base.map.needsUpdate = true;
    base.bumpMap.needsUpdate = true;
    bandageTex = base.map;
    bandageBumpTex = base.bumpMap;
  }

  // 2. Cream-brown burlap apron with dark-red blood stain at bottom edge & light splatter streaks
  {
    const apr = createFabricNoiseTexture('#84745c', {
      hemStainHex: '#421111',
      hemHeightFrac: 0.26,
      splatterHex: '#461212',
      seed: 193805
    });
    apronTex = apr.map;
    apronBumpTex = apr.bumpMap;
  }

  // 3. Muted grimy colonial work shirt (#454037)
  {
    const sh = createFabricNoiseTexture('#454037', {
      hemStainHex: '#25211c',
      hemHeightFrac: 0.18,
      splatterHex: '#3b1414',
      seed: 193809
    });
    shirtTex = sh.map;
    shirtBumpTex = sh.bumpMap;
  }

  // 3B. Rusted cast-metal motor housing texture + coarse pitted rust bump (#4a4742)
  {
    const ec = document.createElement('canvas');
    ec.width = 128; ec.height = 128;
    const ectx = ec.getContext('2d')!;
    const eb = document.createElement('canvas');
    eb.width = 128; eb.height = 128;
    const ebctx = eb.getContext('2d')!;
    ectx.fillStyle = '#4a4742';
    ectx.fillRect(0, 0, 128, 128);
    ebctx.fillStyle = '#808080';
    ebctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 380; i++) {
      const rx = rnd() * 128, ry = rnd() * 128, rw = 2 + rnd() * 8, rh = 2 + rnd() * 5;
      ectx.fillStyle = rnd() > 0.5 ? 'rgba(28, 22, 18, 0.45)' : 'rgba(92, 62, 42, 0.28)';
      ectx.fillRect(rx, ry, rw, rh);
      ebctx.fillStyle = rnd() > 0.5 ? 'rgba(35,35,35,0.48)' : 'rgba(210,210,210,0.34)';
      ebctx.fillRect(rx, ry, rw, rh);
    }
    ectx.fillStyle = 'rgba(18, 16, 14, 0.85)';
    for (let v = 24; v < 96; v += 10) {
      ectx.fillRect(16, v, 36, 4);
      ebctx.fillStyle = '#202020';
      ebctx.fillRect(16, v, 36, 4);
    }
    engineRustTex = new THREE.CanvasTexture(ec);
    engineRustTex.encoding = THREE.sRGBEncoding;
    engineRustBumpTex = new THREE.CanvasTexture(eb);
  }

  // 4. Clean fabric trousers + dirty scarred forearms
  pantsFadeTex = createFabricNoiseTexture('#2f322f', { hemStainHex: '#181612', hemHeightFrac: 0.24, seed: 193811 });
  forearmFadeTex = createSmoothDirtySkin('#5e5448', { extremityDarkHex: 'rgba(48, 16, 14, 0.56)', grimeAlpha: 0.18, seed: 193822 });

  // 5. Rusted chainsaw guide bar texture stained with dark blood
  {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#4e4c48';
    ctx.fillRect(0, 0, 256, 64);
    for (let i = 0; i < 220; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(24, 20, 18, 0.42)' : 'rgba(98, 94, 86, 0.22)';
      ctx.fillRect(rnd() * 256, rnd() * 64, 4 + rnd() * 12, 2 + rnd() * 6);
    }
    for (let b = 0; b < 18; b++) {
      ctx.fillStyle = 'rgba(66, 17, 17, 0.85)';
      ctx.beginPath();
      ctx.arc(40 + rnd() * 210, 8 + rnd() * 48, 6 + rnd() * 14, 0, Math.PI * 2);
      ctx.fill();
    }
    chainsawBarTex = new THREE.CanvasTexture(c);
    chainsawBarTex.encoding = THREE.sRGBEncoding;
  }
}

export class ChainsawZombie {
  public readonly rig: HumanoidRig;
  public readonly group: THREE.Group;
  public readonly torso: THREE.Group;
  public readonly head: THREE.Group;
  public readonly leftArm: THREE.Group;
  public readonly rightArm: THREE.Group;
  public readonly leftLeg: THREE.Group;
  public readonly rightLeg: THREE.Group;
  public readonly chainsaw = new THREE.Group();
  public readonly woundLayer: THREE.Group;
  public readonly groundShadow: THREE.Mesh;
  public readonly groundShadowMat: THREE.MeshBasicMaterial;

  private readonly sawBar: THREE.Mesh;
  private readonly sawTeeth: THREE.Group;
  private readonly beltChain: THREE.Group;
  private walkPhase = 0;
  private attackSwingPhase = 0;
  private vibPhase = 0;
  private onEngineApproach?: (proximity: number) => void;

  constructor(scale = 1.0, onEngineApproach?: (proximity: number) => void) {
    ensureChainsawTextures();
    this.onEngineApproach = onEngineApproach;

    const bandageMat = new THREE.MeshStandardMaterial({
      map: bandageTex,
      bumpMap: bandageBumpTex,
      bumpScale: 0.028,
      color: 0xffffff,
      roughness: 0.90,
      metalness: 0.0
    });
    const apronMat = new THREE.MeshStandardMaterial({
      map: apronTex,
      bumpMap: apronBumpTex,
      bumpScale: 0.026,
      color: 0xffffff,
      roughness: 0.90,
      metalness: 0.0,
      side: THREE.DoubleSide
    });
    const shirtMat = new THREE.MeshStandardMaterial({
      map: shirtTex,
      bumpMap: shirtBumpTex,
      bumpScale: 0.022,
      color: 0xffffff,
      roughness: 0.90,
      metalness: 0.0
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      map: pantsFadeTex!.map,
      bumpMap: pantsFadeTex!.bumpMap,
      bumpScale: 0.022,
      color: 0xffffff,
      roughness: 0.90,
      metalness: 0.0
    });
    const leatherMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0x2a1e16).convertSRGBToLinear(),
      roughness: 0.90,
      metalness: 0.0
    });
    const bootMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0x181410).convertSRGBToLinear(),
      roughness: 0.90,
      metalness: 0.0
    });
    const skinScarMat = new THREE.MeshStandardMaterial({
      map: forearmFadeTex!.map,
      bumpMap: forearmFadeTex!.bumpMap,
      bumpScale: 0.012,
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.0
    });
    const metalSawMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0x4a4742).convertSRGBToLinear(),
      roughness: 0.65,
      metalness: 0.60
    });
    const engineCaseMat = new THREE.MeshStandardMaterial({
      map: engineRustTex,
      bumpMap: engineRustBumpTex,
      bumpScale: 0.025,
      color: 0xffffff,
      roughness: 0.65,
      metalness: 0.60
    });
    const sawGripRubberMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0x161616).convertSRGBToLinear(),
      roughness: 0.88,
      metalness: 0.05
    });
    const barMat = new THREE.MeshStandardMaterial({
      map: chainsawBarTex,
      color: 0xffffff,
      roughness: 0.64,
      metalness: 0.62
    });
    const chainIronMat = new THREE.MeshStandardMaterial({
      color: 0x3b3d40,
      roughness: 0.55,
      metalness: 0.78
    });

    // Organic articulated HumanoidRig (2.10m broad-shouldered colonial brute, spine hunched 0.20, flared mud apron)
    this.rig = buildHumanoidRig({
      height: 2.10,
      shoulderWidth: 0.62,
      hipWidth: 0.25,
      armScale: 1.0,
      legScale: 1.0,
      hunchAngle: 0.20,
      torsoWidth: 0.30,
      waistWidth: 0.22,
      torsoDepthScale: 0.74,
      armThickness: 1.16,
      legThickness: 1.12,
      handScale: 1.18,
      footScale: 1.15,
      headRadius: 0.145,
      headScale: [0.88, 1.08, 0.92],
      twoHandedToolGrip: true,
      materials: {
        skin: skinScarMat,
        torso: shirtMat,
        forearm: skinScarMat,
        pants: pantsMat,
        boots: bootMat,
        head: bandageMat,
        neck: bandageMat
      },
      contouredApron: {
        material: apronMat,
        bottomFlare: 0.032
      }
    });

    this.group = this.rig.root;
    if (scale !== 1.0) this.group.scale.setScalar(scale);
    this.torso = this.rig.spine;
    this.head = this.rig.head;
    this.leftArm = this.rig.leftShoulder;
    this.rightArm = this.rig.rightShoulder;
    this.leftLeg = this.rig.leftHip;
    this.rightLeg = this.rig.rightHip;
    this.woundLayer = this.rig.woundLayer;

    // Back X-straps & tied cloth knot seated flush against back surface
    for (const sx of [-1, 1]) {
      const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 6), apronMat);
      strap.scale.set(1.2, 1.0, 0.4);
      strap.position.set(sx * 0.035, 0.36, -0.162);
      strap.rotation.z = sx * 0.50;
      this.torso.add(strap);
    }
    const backKnot = new THREE.Mesh(new THREE.SphereGeometry(0.040, 8, 8), apronMat);
    backKnot.position.set(0, 0.14, -0.175);
    this.torso.add(backKnot);

    // Fitted leather waist belt hugging waist contour cleanly + buckle + dangling waist chains
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.224, 0.022, 6, 18), leatherMat);
    belt.rotation.x = Math.PI * 0.5;
    belt.scale.set(1.0, 0.78, 1.0);
    belt.position.set(0, 0.14, 0.0);
    this.torso.add(belt);

    const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.030, 0.008, 6, 10), metalSawMat);
    buckle.position.set(0, 0.14, 0.180);
    this.torso.add(buckle);

    this.beltChain = new THREE.Group();
    this.beltChain.position.set(-0.22, 0.13, 0.02);
    for (let ci = 0; ci < 5; ci++) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.030, 0.008, 6, 10), chainIronMat);
      link.position.set(0, -ci * 0.048, -0.018 * ci);
      link.rotation.y = ci % 2 === 0 ? 0 : Math.PI * 0.5;
      this.beltChain.add(link);
    }
    const chainHook = new THREE.Mesh(new THREE.TorusGeometry(0.040, 0.009, 6, 10, Math.PI * 1.4), metalSawMat);
    chainHook.position.set(0, -0.26, -0.07);
    this.beltChain.add(chainHook);
    this.torso.add(this.beltChain);

    // Head: Single elongated SphereGeometry (scale 0.88, 1.08, 0.92) already built on this.rig.head
    // wrapped in procedural dull-cream bloody bandage CanvasTexture + bumpMap (zero torus rings!)

    // Vintage 1938 Chainsaw (total length = 1.10m) held in front of body by both bent elbows
    this.chainsaw.position.set(0.02, 0.20, 0.39);
    this.chainsaw.rotation.set(0.14, 0.32, -0.12);

    const motorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.21, 0.34), engineCaseMat);
    motorHousing.position.set(0, 0.02, -0.10);
    this.chainsaw.add(motorHousing);

    const fuelTank = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.078, 0.22, 10), metalSawMat);
    fuelTank.rotation.z = Math.PI * 0.5;
    fuelTank.position.set(0.02, 0.11, -0.14);
    this.chainsaw.add(fuelTank);

    // Small detailed muffler drum + angled exhaust tailpipe
    const mufflerDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.044, 0.11, 10), chainIronMat);
    mufflerDrum.rotation.z = Math.PI * 0.5;
    mufflerDrum.position.set(-0.13, 0.03, -0.12);
    this.chainsaw.add(mufflerDrum);

    const exhaustPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.020, 0.12, 8), chainIronMat);
    exhaustPipe.rotation.set(Math.PI * 0.38, 0, 0.32);
    exhaustPipe.position.set(-0.16, 0.01, -0.18);
    this.chainsaw.add(exhaustPipe);

    // Prominent matte-black top wrap-around handlebar (TorusGeometry) + padded grip bar
    const frontHandle = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.019, 7, 16, Math.PI * 1.25), sawGripRubberMat);
    frontHandle.position.set(-0.01, 0.12, 0.02);
    frontHandle.rotation.set(0.24, 0.16, -0.14);
    this.chainsaw.add(frontHandle);

    const topGripBar = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.24, 8), sawGripRubberMat);
    topGripBar.rotation.z = Math.PI * 0.5;
    topGripBar.position.set(0, 0.255, -0.02);
    this.chainsaw.add(topGripBar);

    const rearGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.15, 8), leatherMat);
    rearGrip.rotation.x = Math.PI * 0.45;
    rearGrip.position.set(0.03, 0.07, -0.32);
    this.chainsaw.add(rearGrip);

    this.sawBar = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.112, 0.74), barMat);
    this.sawBar.position.set(0, 0.0, 0.42);
    this.chainsaw.add(this.sawBar);

    const barTip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.026, 12), barMat);
    barTip.rotation.z = Math.PI * 0.5;
    barTip.position.set(0, 0.0, 0.79);
    this.chainsaw.add(barTip);

    this.sawTeeth = new THREE.Group();
    const toothGeo = new THREE.ConeGeometry(0.015, 0.028, 4);
    for (let ti = 0; ti < 12; ti++) {
      const tz = 0.10 + ti * 0.058;
      const tTop = new THREE.Mesh(toothGeo, chainIronMat);
      tTop.position.set(0, 0.066, tz);
      const tBot = new THREE.Mesh(toothGeo, chainIronMat);
      tBot.rotation.x = Math.PI;
      tBot.position.set(0, -0.066, tz);
      this.sawTeeth.add(tTop, tBot);
    }
    this.chainsaw.add(this.sawTeeth);
    this.torso.add(this.chainsaw);

    // Contact shadow flush on ground
    this.groundShadowMat = new THREE.MeshBasicMaterial({
      map: getSharedContactShadowTexture(),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
    this.groundShadow = new THREE.Mesh(getSharedContactShadowGeo(), this.groundShadowMat);
    this.groundShadow.scale.set(1.06, 1, 1.44);
    this.groundShadow.position.set(0, 0.018, 0.12);
    this.groundShadow.renderOrder = 2;
    this.groundShadow.userData.isContactShadow = true;
    this.group.add(this.groundShadow);

    animateEntity(this.rig, 0, 0, 'walkHeavy');
    enableHierarchyShadows(this.group, isMobileDevice);
  }

  public triggerAttackSwing(): void {
    this.attackSwingPhase = 1.0;
  }

  public update(delta: number, speed: number, time = 0, isAttacking = false, playerDist = Infinity): void {
    const dt = Math.max(0.001, Math.min(0.1, delta));
    const walking = speed > 0.2;
    this.vibPhase += dt * 78;

    if (isAttacking && this.attackSwingPhase <= 0.05) {
      this.attackSwingPhase = 1.0;
    }

    if (walking) {
      this.walkPhase += dt * Math.max(0.5, speed * 0.45);
    }

    // Drive organic knees, hips, hunched spine, and constant elbow chainsaw grip via RigAnimator
    const animClock = time || this.vibPhase * 0.015;
    animateEntity(this.rig, animClock, walking ? 1.0 : 0, 'walkHeavy');

    // Subtle chainsaw motor vibration & teeth rattle
    const vibAmp = walking || this.attackSwingPhase > 0 ? 0.011 : 0.0045;
    const vx = Math.sin(this.vibPhase) * vibAmp;
    const vy = Math.cos(this.vibPhase * 1.18) * vibAmp;
    this.sawTeeth.position.z = Math.sin(this.vibPhase * 1.5) * 0.022;
    this.beltChain.rotation.z = walking ? Math.sin(animClock * 3.1) * 0.24 : Math.sin(animClock * 2.2) * 0.05;

    if (playerDist < 24 && this.onEngineApproach) {
      this.onEngineApproach(Math.max(0, 1 - playerDist / 24));
    }

    // Horizontal forward chainsaw slash when attacking
    let slashYaw = 0.32;
    let slashZ = 0.39;
    if (this.attackSwingPhase > 0) {
      this.attackSwingPhase = Math.max(0, this.attackSwingPhase - dt * 2.1);
      const sw = Math.sin((1 - this.attackSwingPhase) * Math.PI);
      slashYaw = 0.32 - sw * 0.95;
      slashZ = 0.39 + sw * 0.24;
      this.rig.leftShoulder.rotation.x -= sw * 0.36;
      this.rig.rightShoulder.rotation.x -= sw * 0.36;
    }

    this.chainsaw.position.set(0.02 + vx, 0.20 + vy, slashZ);
    this.chainsaw.rotation.set(0.14, slashYaw, -0.12 + Math.sin(this.vibPhase * 0.7) * 0.02);
  }
}

/** Registry adapter returning a ZombieVisualRig with full 2.1m colonial ChainsawZombie geometry. */
export function buildColonialChainsawZombieRig(scale = 1.0): ZombieVisualRig {
  const cz = new ChainsawZombie(scale);
  return {
    variant: 'chainsaw',
    group: cz.group,
    torsoPivot: cz.torso,
    headPivot: cz.head,
    legL: cz.rig.leftHip,
    legR: cz.rig.rightHip,
    kneeL: cz.rig.leftKnee,
    kneeR: cz.rig.rightKnee,
    armL: cz.rig.leftShoulder,
    armR: cz.rig.rightShoulder,
    chainTail: null,
    groundShadow: cz.groundShadow,
    groundShadowMat: cz.groundShadowMat,
    woundLayer: cz.woundLayer,
    humanoidRig: cz.rig,
    animPreset: 'walkHeavy',
    onCustomUpdate: (dt, time, isWalking) => {
      const attacking = !!cz.group.userData.isAttacking;
      if (attacking) cz.group.userData.isAttacking = false;
      cz.update(dt, isWalking ? 2.4 : 0, time, attacking);
    },
    torsoHalfW: cz.rig.torsoHalfW,
    torsoHalfD: cz.rig.torsoHalfD,
    headThresholdY: cz.rig.headThresholdY * scale,
    totalHeight: 2.10 * scale
  };
}
