import * as THREE from 'three';
import { RT } from './runtime';
import { camera, computeWorldTerrainHeight, queryNearestRoad, scene, skyUniforms } from './world-data-audio';
import {
  chainsawPickup,
  colonialProps,
  createItemYellowAura,
  createRealisticKeyModel,
  glbSharedItemAssets,
  HIDING_SPOTS,
  hunterPocong,
  mbahBodyGroup,
  mbahChestMesh,
  mbahHeadGroup,
  NPCS,
  resolveCircleObstacles,
  resolveWalkBoxes,
  sampleVisualTerrainSurfaceY,
  shovelPickup,
  warungGroup
} from './world-geometry';
import { createZombieRig } from '../entities/registry';
import { getWoundTexture } from '../entities/zombie-wounds';
import { HitEffects } from '../entities/hit-effects';
import type {
  WeaponDamageType,
  ZombieDropPickupOpts,
  ZombieNavNode,
  ZombieSpawnOptions,
  ZombieVisualRig
} from '../entities/zombie-types';

export type { WeaponDamageType, ZombieNavNode, ZombieSpawnOptions, ZombieVisualRig };

interface ZombieEntity extends ZombieVisualRig {
  id: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  speedMult: number;
  aggroRange: number;
  alive: boolean;
  deadTimer: number;
  limpPhase: number;
  staggerTimer: number;
  knockVx: number;
  knockVy: number;
  knockVz: number;
  airSpin: number;
  attackCooldown: number;
  groanTimer: number;
  bangCarTimer: number;
  lastCarWarnAt: number;
  slideDir: number;
  slideTimer: number;
  dropPickup?: ZombieDropPickupOpts;
  patrolPoints?: Array<{ x: number; z: number }>;
  patrolIdx: number;
  watcherAlertLevel: number;
  watcherScreamCd: number;
  watcherAlerted: boolean;
  overchargeTimer: number;
  isOvercharged: boolean;
  stunTimer: number;
  hpBarGroup: THREE.Group;
  hpBarFill: THREE.Mesh;
  hpBarFillMat: THREE.MeshBasicMaterial;
  navGraph?: ZombieNavNode[];
}

interface ThrownProjectile {
  prop: any;
  vx: number;
  vy: number;
  vz: number;
  wx: number;
  wy: number;
  wz: number;
  spinX: number;
  spinZ: number;
  hitZombie: boolean;
  life: number;
}

interface BloodDroplet {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  canDecal: boolean;
  baseScale: number;
}

interface BloodMist {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  startScale: number;
  endScale: number;
}

interface BloodDecal {
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  age: number;
  maxAge: number;
  baseOpacity: number;
}

export interface DroppedNpcPickup {
  id: string;
  kind: 'panel-keys' | 'chainsaw' | 'shovel' | 'fuel-can' | 'pendopo-key' | 'cungkup-seal' | 'walkie-pistol' | 'mandor-override-key' | 'tower-boss-key' | 'school-boss-key';
  label: string;
  x: number;
  y: number;
  z: number;
  mesh: THREE.Group;
  spinGroup: THREE.Group;
  collected: boolean;
  sectorTag: string | null;
}

export const activeZombies: ZombieEntity[] = [];
const thrownProjectiles: ThrownProjectile[] = [];
const bloodDroplets: BloodDroplet[] = [];
let hitFx: HitEffects | null = null;
const hitRaycaster = new THREE.Raycaster();
const hitRayOrigin = new THREE.Vector3();
const hitRayDir = new THREE.Vector3();
const hitPointTmp = new THREE.Vector3();
const getHitFx = () => {
  if (!hitFx) {
    hitFx = new HitEffects(scene, 0, (x, z, y) => resolveGroundY(x, z, y ?? RT.player.y));
  }
  return hitFx;
};
const bloodMists: BloodMist[] = [];
const bloodDecals: BloodDecal[] = [];
const droppedNpcPickups: DroppedNpcPickup[] = [];
const MAX_BLOOD_DECALS = 36;
const MELEE_SWING_DURATION = 0.46;
const FIST_SWING_DURATION = 0.28;
const getMeleeSwingDuration = (weapon: 'fist' | 'crowbar' | 'chainsaw') =>
  weapon === 'chainsaw' ? 0.62 : (weapon === 'crowbar' ? MELEE_SWING_DURATION : FIST_SWING_DURATION);
let nextZombieId = 1;
let meleeSwingTimer = 0;
let meleeCooldown = 0;
let meleeSwingHitApplied = false;
let meleeCombo = 0;
let meleeHitImpulse = 0;
let meleeHitCombo = 0;
let pistolRecoilTimer = 0;
let pistolMuzzleTimer = 0;
let shotgunRecoilTimer = 0;
let shotgunMuzzleTimer = 0;
let lastZombieDanger = 0;

let sharedBloodDropGeo: THREE.SphereGeometry | null = null;
let sharedBloodMats: THREE.MeshLambertMaterial[] | null = null;
let sharedBloodMistTex: THREE.CanvasTexture | null = null;
let sharedBloodDecalTex: THREE.CanvasTexture | null = null;
let sharedBloodDecalGeo: THREE.PlaneGeometry | null = null;
let mbahNpcActor: any = null;
const _npcTmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _npcTmpQuat = new THREE.Quaternion();
const _npcTmpVec = new THREE.Vector3();

// 3D Parabolic Throw Trajectory & Landing/Target Ring
const ARC_STEPS = 22;
let throwArcGroup: THREE.Group | null = null;
let throwArcLine: THREE.Line | null = null;
let throwArcMat: THREE.LineBasicMaterial | null = null;
let throwTargetRing: THREE.Mesh | null = null;
let throwRingMat: THREE.MeshBasicMaterial | null = null;

function ensureThrowPreview() {
  if (throwArcGroup) return;
  throwArcGroup = new THREE.Group();
  const pts = new Float32Array((ARC_STEPS + 1) * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  throwArcMat = new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.72, depthWrite: false });
  throwArcLine = new THREE.Line(geo, throwArcMat);
  throwArcLine.frustumCulled = false;

  throwRingMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
  throwTargetRing = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.34, 20), throwRingMat);
  throwTargetRing.rotation.x = -Math.PI / 2;

  throwArcGroup.add(throwArcLine, throwTargetRing);
  throwArcGroup.visible = false;
  scene.add(throwArcGroup);
}

/** Pushes point (x,z) outside car oriented bounding box so zombies never clip into the car hood/doors. */
function pushOutsideCarOBB(px: number, pz: number, carX: number, carZ: number, carHeading: number, marginRad = 0.44) {
  const cosH = Math.cos(carHeading), sinH = Math.sin(carHeading);
  const dx = px - carX, dz = pz - carZ;
  const lx = dx * cosH - dz * sinH;
  const lz = dx * sinH + dz * cosH;
  const limX = 1.06 + marginRad;
  const limZ = 2.22 + marginRad;
  if (Math.abs(lx) < limX && Math.abs(lz) < limZ) {
    const penX = limX - Math.abs(lx);
    const penZ = limZ - Math.abs(lz);
    let nlx = lx, nlz = lz;
    if (penX < penZ) nlx = lx >= 0 ? limX : -limX;
    else nlz = lz >= 0 ? limZ : -limZ;
    return {
      hit: true,
      x: carX + nlx * cosH + nlz * sinH,
      z: carZ - nlx * sinH + nlz * cosH
    };
  }
  return { hit: false, x: px, z: pz };
}

export function resolveZombieWalkCollision(nx: number, nz: number, rad = 0.42): [number, number] {
  let rx = nx, rz = nz;
  const minDist = rad + 0.46;
  for (let i = 0; i < activeZombies.length; i++) {
    const zmb = activeZombies[i];
    if (!zmb.alive) continue;
    const dx = rx - zmb.x, dz = rz - zmb.z;
    const d = Math.hypot(dx, dz);
    if (d < minDist && d > 1e-4) {
      const push = minDist - d;
      rx += (dx / d) * push;
      rz += (dz / d) * push;
    }
  }
  return [rx, rz];
}

export function resolveZombieCarCollision(carX: number, carZ: number, carHeading: number, carSpeed: number) {
  let hit = false;
  let rammed = false;
  const impactSpd = Math.abs(carSpeed);
  for (let i = 0; i < activeZombies.length; i++) {
    const zmb = activeZombies[i];
    if (!zmb.alive) continue;
    const res = pushOutsideCarOBB(zmb.x, zmb.z, carX, carZ, carHeading, 0.56);
    if (res.hit) {
      hit = true;
      zmb.x = res.x;
      zmb.z = res.z;
      if (impactSpd >= 4.5 && zmb.staggerTimer <= 0.2) {
        rammed = true;
        const dirSign = carSpeed >= 0 ? 1 : -1;
        const fCarX = -Math.sin(carHeading) * dirSign, fCarZ = -Math.cos(carHeading) * dirSign;
        // Speed-scaled knockback: faster car launches zombie much farther & into the air!
        const launchHoriz = Math.min(34, impactSpd * 1.45 + 5.5);
        const launchUp = Math.min(9.5, 2.2 + impactSpd * 0.28);
        const dmg = Math.round(14 + impactSpd * 2.4);
        // Push clear forward of bumper so next frame car never overtakes/clips inside body
        zmb.x += fCarX * 0.55;
        zmb.z += fCarZ * 0.55;
        const rePush = pushOutsideCarOBB(zmb.x, zmb.z, carX, carZ, carHeading, 0.62);
        zmb.x = rePush.x; zmb.z = rePush.z;
        damageZombie(zmb, dmg, zmb.x, zmb.y + 1.1, zmb.z, fCarX, fCarZ, 'blunt', launchHoriz, launchUp);
        RT.sound?.playCrash?.(Math.min(0.9, 0.25 + impactSpd / 28));
      } else {
        zmb.group.position.set(zmb.x, zmb.y, zmb.z);
      }
    }
  }
  return { hit, rammed };
}

function ensureBloodAssets() {
  if (!sharedBloodDropGeo) {
    sharedBloodDropGeo = new THREE.SphereGeometry(0.025, 5, 5);
  }
  if (!sharedBloodMats) {
    sharedBloodMats = [
      new THREE.MeshLambertMaterial({ color: 0x3b0204 }),
      new THREE.MeshLambertMaterial({ color: 0x5c0509 }),
      new THREE.MeshLambertMaterial({ color: 0x76090e })
    ];
  }
  if (!sharedBloodMistTex) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    g.addColorStop(0, 'rgba(96, 6, 10, 0.72)');
    g.addColorStop(0.45, 'rgba(64, 4, 7, 0.42)');
    g.addColorStop(1, 'rgba(30, 2, 4, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    sharedBloodMistTex = new THREE.CanvasTexture(c);
    sharedBloodMistTex.encoding = THREE.sRGBEncoding;
  }
  if (!sharedBloodDecalTex) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 256);
    const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 92);
    g.addColorStop(0, 'rgba(42, 2, 4, 0.94)');
    g.addColorStop(0.55, 'rgba(68, 4, 7, 0.78)');
    g.addColorStop(0.82, 'rgba(54, 4, 6, 0.35)');
    g.addColorStop(1, 'rgba(36, 2, 3, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(128, 128, 92, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + (i % 3) * 0.19;
      const dist = 42 + ((i * 37) % 62);
      const r = 6 + ((i * 19) % 14);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(48, 3, 5, 0.86)' : 'rgba(78, 6, 9, 0.72)';
      ctx.beginPath();
      ctx.ellipse(128 + Math.cos(ang) * dist, 128 + Math.sin(ang) * dist, r * 1.35, r * 0.75, ang, 0, Math.PI * 2);
      ctx.fill();
    }
    sharedBloodDecalTex = new THREE.CanvasTexture(c);
    sharedBloodDecalTex.encoding = THREE.sRGBEncoding;
  }
  if (!sharedBloodDecalGeo) {
    sharedBloodDecalGeo = new THREE.PlaneGeometry(1, 1);
  }
}

function spawnGroundBloodDecal(wx: number, wy: number, wz: number, scale = 0.52) {
  ensureBloodAssets();
  if (!sharedBloodDecalTex || !sharedBloodDecalGeo) return;
  if (bloodDecals.length >= MAX_BLOOD_DECALS) {
    const oldest = bloodDecals.shift();
    if (oldest) {
      scene.remove(oldest.mesh);
      oldest.mat.dispose();
    }
  }
  const baseOpacity = 0.78 + Math.random() * 0.16;
  const mat = new THREE.MeshStandardMaterial({
    map: sharedBloodDecalTex,
    transparent: true,
    opacity: baseOpacity,
    roughness: 0.22,
    metalness: 0.08,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2
  });
  const m = new THREE.Mesh(sharedBloodDecalGeo, mat);
  m.position.set(wx, wy + 0.018, wz);
  m.rotation.set(-Math.PI / 2, 0, Math.random() * Math.PI * 2);
  m.scale.set(scale * (0.85 + Math.random() * 0.45), scale * (0.85 + Math.random() * 0.45), 1);
  scene.add(m);
  bloodDecals.push({ mesh: m, mat, age: 0, maxAge: 14.0, baseOpacity });
}

function spawnBloodBurst(wx: number, wy: number, wz: number, dirX: number, dirZ: number, count: number, allowDecals = true) {
  ensureBloodAssets();
  if (!sharedBloodDropGeo || !sharedBloodMats) return;
  const dLen = Math.hypot(dirX, dirZ) || 1;
  const nx = dirX / dLen, nz = dirZ / dLen;
  for (let i = 0; i < count; i++) {
    const isBackSpatter = i >= Math.ceil(count * 0.78);
    const sign = isBackSpatter ? -0.45 : 1.0;
    const mat = sharedBloodMats[i % sharedBloodMats.length];
    const m = new THREE.Mesh(sharedBloodDropGeo, mat);
    const sz = 0.75 + Math.random() * 0.85;
    m.position.set(wx + (Math.random() - 0.5) * 0.16, wy + (Math.random() - 0.5) * 0.18, wz + (Math.random() - 0.5) * 0.16);
    m.scale.set(sz * 0.75, sz * 0.75, sz * 2.8);
    scene.add(m);
    bloodDroplets.push({
      mesh: m,
      vx: nx * sign * (2.6 + Math.random() * 3.6) + (Math.random() - 0.5) * 2.8,
      vy: (isBackSpatter ? 1.8 : 1.2) + Math.random() * 3.1,
      vz: nz * sign * (2.6 + Math.random() * 3.6) + (Math.random() - 0.5) * 2.8,
      life: 0.75 + Math.random() * 0.35,
      canDecal: allowDecals && i % 3 === 0,
      baseScale: sz
    });
  }
  if (sharedBloodMistTex) {
    const mistCount = count >= 8 ? 3 : 2;
    for (let mi = 0; mi < mistCount; mi++) {
      const mat = new THREE.SpriteMaterial({
        map: sharedBloodMistTex,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
        color: mi === 0 ? 0x880b10 : 0x560609
      });
      const sp = new THREE.Sprite(mat);
      const startScale = 0.18 + Math.random() * 0.10;
      sp.position.set(wx + nx * 0.08 + (Math.random() - 0.5) * 0.14, wy + (Math.random() - 0.5) * 0.14, wz + nz * 0.08 + (Math.random() - 0.5) * 0.14);
      sp.scale.set(startScale, startScale, 1);
      scene.add(sp);
      bloodMists.push({
        sprite: sp,
        mat,
        vx: nx * (1.2 + Math.random() * 1.4) + (Math.random() - 0.5) * 0.9,
        vy: 0.25 + Math.random() * 0.6,
        vz: nz * (1.2 + Math.random() * 1.4) + (Math.random() - 0.5) * 0.9,
        age: 0,
        maxAge: 0.36 + Math.random() * 0.14,
        startScale,
        endScale: startScale * 3.1
      });
    }
  }
}

function resolveZombieStaticAndProps(nx: number, nz: number, zy: number, rad = 0.42): [number, number] {
  const resC = resolveCircleObstacles(nx, nz, rad);
  let [rx, rz] = resolveWalkBoxes(resC.x, resC.z, rad * 0.9, false, zy);
  if (RT.activeSectorWalkResolveFn) {
    [rx, rz] = RT.activeSectorWalkResolveFn(rx, rz, zy, rad);
  }
  if (Array.isArray(colonialProps)) {
    for (let pi = 0; pi < colonialProps.length; pi++) {
      const p: any = colonialProps[pi];
      if (!p || p.pickedUp) continue;
      const py = p.worldY ?? p.baseY ?? zy;
      if (Math.abs(zy - py) > 1.5) continue;
      const dx = rx - p.wx, dz = rz - p.wz;
      const minD = (p.halfR || 0.4) + rad;
      const d = Math.hypot(dx, dz);
      if (d < minD && d > 1e-4) {
        const pNx = dx / d, pNz = dz / d, pen = minD - d;
        p.vx = (p.vx || 0) - pNx * 2.1;
        p.vz = (p.vz || 0) - pNz * 2.1;
        p.vRot = (p.vRot || 0) + (pNx - pNz) * 1.4;
        let nextPx = p.wx - pNx * pen * 0.35;
        let nextPz = p.wz - pNz * pen * 0.35;
        [nextPx, nextPz] = resolveWalkBoxes(nextPx, nextPz, p.halfR || 0.4, false, py);
        p.wx = nextPx; p.wz = nextPz;
        if (p.mesh) placePropMeshAtWorld(p, p.wx, py, p.wz);
        const nDx = rx - p.wx, nDz = rz - p.wz, nD = Math.hypot(nDx, nDz);
        if (nD < minD && nD > 1e-4) {
          rx = p.wx + (nDx / nD) * minD;
          rz = p.wz + (nDz / nD) * minD;
        }
      }
    }
  }
  return [rx, rz];
}

function updateZombieGroundShadow(zmb: ZombieEntity, baseG: number) {
  const gs = zmb.groundShadow;
  const gsMat = zmb.groundShadowMat;
  if (!gs || !gsMat) return;
  const sDir = skyUniforms?.sunDir?.value;
  let castX = sDir ? -sDir.x : 0.35;
  let castZ = sDir ? -sDir.z : 0.85;
  let castMag = 0.24;

  if (RT.player.onFoot && RT.player.flashlightOn) {
    const dx = zmb.x - RT.player.x, dz = zmb.z - RT.player.z;
    const d = Math.hypot(dx, dz);
    if (d < 22 && d > 0.2) {
      const w = 1 - d / 22;
      castX = castX * (1 - w * 0.85) + (dx / d) * (w * 0.85);
      castZ = castZ * (1 - w * 0.85) + (dz / d) * (w * 0.85);
      castMag = 0.22 + w * 0.22;
    }
  } else if (!RT.player.onFoot && (RT.lightsMode || 0) > 0) {
    const dx = zmb.x - RT.car.x, dz = zmb.z - RT.car.z;
    const d = Math.hypot(dx, dz);
    if (d < 36 && d > 0.5) {
      const w = 1 - d / 36;
      castX = castX * (1 - w * 0.85) + (dx / d) * (w * 0.85);
      castZ = castZ * (1 - w * 0.85) + (dz / d) * (w * 0.85);
      castMag = 0.22 + w * 0.24;
    }
  }
  const cLen = Math.hypot(castX, castZ) || 1;
  castX /= cLen; castZ /= cLen;

  const airH = Math.max(0, zmb.y - baseG);
  const sinY = Math.sin(zmb.yaw), cosY = Math.cos(zmb.yaw);
  const worldOffX = castX * castMag, worldOffZ = castZ * castMag;
  // Convert world shadow offset & angle into zmb.group local coordinates (rotated by zmb.yaw)
  const lx = worldOffX * cosY - worldOffZ * sinY;
  const lz = worldOffX * sinY + worldOffZ * cosY;
  const corpseExtra = zmb.alive ? 0 : Math.min(1, zmb.deadTimer / 0.52);
  const corpseZOffset = corpseExtra * -0.58;
  const posY = Math.max(0.016, baseG - zmb.group.position.y + 0.020);
  gs.position.set(lx, posY, lz + corpseZOffset);
  gs.rotation.set(-zmb.group.rotation.x, Math.atan2(castX, castZ) - zmb.yaw, 0);
  const airScale = 1 / (1 + airH * 0.38);
  gs.scale.set((0.92 + corpseExtra * 0.22) * airScale, 1, (1.28 + castMag * 0.9 + corpseExtra * 0.65) * airScale);
  gsMat.opacity = Math.max(0.14, (0.68 - corpseExtra * 0.08) / (1 + airH * 0.55));
}

function resolveGroundY(x: number, z: number, refY: number): number {
  let gy = sampleVisualTerrainSurfaceY(x, z);
  if (RT.activeSectorFloorFn) {
    const sy = RT.activeSectorFloorFn(x, z, refY + 0.35);
    if (sy !== null && sy !== undefined && Number.isFinite(sy)) gy = Math.max(gy, sy);
  }
  return gy;
}

function createZombieOverheadHpBar(heightHint: number): {
  hpBarGroup: THREE.Group;
  hpBarFill: THREE.Mesh;
  hpBarFillMat: THREE.MeshBasicMaterial;
} {
  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.set(0, Math.max(1.25, heightHint + 0.28), 0);

  const bgMat = new THREE.MeshBasicMaterial({
    color: 0x090d14,
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.125), bgMat);
  bg.renderOrder = 10;

  const trackMat = new THREE.MeshBasicMaterial({
    color: 0x2a1417,
    transparent: true,
    opacity: 0.90,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const track = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.072), trackMat);
  track.position.z = 0.002;
  track.renderOrder = 11;

  const fillGeo = new THREE.PlaneGeometry(0.88, 0.072);
  fillGeo.translate(0.44, 0, 0);
  const hpBarFillMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const hpBarFill = new THREE.Mesh(fillGeo, hpBarFillMat);
  hpBarFill.position.set(-0.44, 0, 0.004);
  hpBarFill.renderOrder = 12;

  hpBarGroup.add(bg, track, hpBarFill);
  return { hpBarGroup, hpBarFill, hpBarFillMat };
}

function updateZombieHpBar(zmb: ZombieEntity) {
  if (!zmb.hpBarGroup) return;
  if (!zmb.alive) {
    zmb.hpBarGroup.visible = false;
    return;
  }
  const distCam = Math.hypot(camera.position.x - zmb.x, camera.position.z - zmb.z);
  zmb.hpBarGroup.visible = distCam < 38;
  if (!zmb.hpBarGroup.visible) return;
  const ratio = Math.max(0.001, Math.min(1, zmb.hp / Math.max(1, zmb.maxHp)));
  zmb.hpBarFill.scale.x = ratio;
  if (ratio > 0.6) zmb.hpBarFillMat.color.setHex(0x22c55e);
  else if (ratio > 0.3) zmb.hpBarFillMat.color.setHex(0xf59e0b);
  else zmb.hpBarFillMat.color.setHex(0xef4444);
  zmb.hpBarGroup.rotation.y = Math.atan2(camera.position.x - zmb.x, camera.position.z - zmb.z) - zmb.yaw;
}

/** Runs short BFS over optional building room-to-room navGraph to step around multi-room walls & stairs. */
function pickNavGraphStep(nav: ZombieNavNode[], curX: number, curY: number, curZ: number, tgtX: number, tgtY: number, tgtZ: number): { x: number; z: number } | null {
  const n = nav.length;
  if (n === 0) return null;
  let startIdx = 0;
  let goalIdx = 0;
  let bestS = Infinity;
  let bestG = Infinity;
  for (let i = 0; i < n; i++) {
    const nd = nav[i];
    const ds = Math.hypot(nd.x - curX, nd.z - curZ) + Math.abs(nd.y - curY) * 6.0;
    if (ds < bestS) { bestS = ds; startIdx = i; }
    const dg = Math.hypot(nd.x - tgtX, nd.z - tgtZ) + Math.abs(nd.y - tgtY) * 6.0;
    if (dg < bestG) { bestG = dg; goalIdx = i; }
  }
  const sameFloor = Math.abs(tgtY - curY) < 1.35;
  if (startIdx === goalIdx && sameFloor) return null;
  if (sameFloor && Math.hypot(tgtX - curX, tgtZ - curZ) < 6.0) return null;

  const parent = new Int16Array(n).fill(-1);
  const visited = new Uint8Array(n);
  const queue: number[] = [startIdx];
  visited[startIdx] = 1;
  let found = false;
  for (let qi = 0; qi < queue.length && !found; qi++) {
    const u = queue[qi];
    if (u === goalIdx) { found = true; break; }
    const nbs = nav[u].neighbors;
    for (let j = 0; j < nbs.length; j++) {
      const v = nbs[j];
      if (v >= 0 && v < n && !visited[v]) {
        visited[v] = 1;
        parent[v] = u;
        queue.push(v);
        if (v === goalIdx) { found = true; break; }
      }
    }
  }
  if (!found) return nav[startIdx];
  let stepIdx = goalIdx;
  while (parent[stepIdx] !== -1 && parent[stepIdx] !== startIdx) {
    stepIdx = parent[stepIdx];
  }
  const dStart = Math.hypot(nav[startIdx].x - curX, nav[startIdx].z - curZ);
  if (dStart > 1.85 && Math.abs(nav[startIdx].y - curY) < 1.3) {
    return nav[startIdx];
  }
  return nav[stepIdx];
}

/** Spawns any registered zombie variant into the active world with optional tuning. */
export function spawnZombie(x: number, z: number, heading = 0, opts: ZombieSpawnOptions = {}): ZombieEntity {
  const rig = createZombieRig(opts.variant || 'chained-armless', opts.scale ?? 1.0);
  const baseY = resolveGroundY(x, z, RT.player.y);
  rig.group.position.set(x, baseY, z);
  rig.group.rotation.y = heading;
  const { hpBarGroup, hpBarFill, hpBarFillMat } = createZombieOverheadHpBar(rig.totalHeight);
  rig.group.add(hpBarGroup);
  scene.add(rig.group);

  const hp = opts.hp ?? 120;
  const ent: ZombieEntity = {
    id: nextZombieId++,
    ...rig,
    x,
    y: baseY,
    z,
    yaw: heading,
    hp,
    maxHp: hp,
    speedMult: opts.speedMult ?? 1.0,
    aggroRange: opts.aggroRange ?? 48,
    alive: true,
    deadTimer: 0,
    limpPhase: Math.random() * Math.PI * 2,
    staggerTimer: 0,
    knockVx: 0,
    knockVy: 0,
    knockVz: 0,
    airSpin: 0,
    attackCooldown: 0.5,
    groanTimer: 0.6,
    bangCarTimer: 0.35,
    lastCarWarnAt: 0,
    slideDir: Math.random() < 0.5 ? 1 : -1,
    slideTimer: 0,
    dropPickup: opts.dropPickup,
    patrolPoints: opts.patrolPoints,
    patrolIdx: 0,
    watcherAlertLevel: 0,
    watcherScreamCd: 0,
    watcherAlerted: false,
    overchargeTimer: opts.variant === 'mutant-korslet' ? 2.4 : 0,
    isOvercharged: false,
    stunTimer: 0,
    hpBarGroup,
    hpBarFill,
    hpBarFillMat,
    navGraph: opts.navGraph
  };
  updateZombieHpBar(ent);
  activeZombies.push(ent);
  return ent;
}

export function spawnChainedZombie(x: number, z: number, heading = 0, opts: ZombieSpawnOptions = {}): ZombieEntity {
  return spawnZombie(x, z, heading, { ...opts, variant: 'chained-armless' });
}

export function clearCombatZombies() {
  for (let i = activeZombies.length - 1; i >= 0; i--) {
    scene.remove(activeZombies[i].group);
  }
  activeZombies.length = 0;
  for (let i = thrownProjectiles.length - 1; i >= 0; i--) {
    const p = thrownProjectiles[i].prop;
    if (p) p.pickedUp = false;
  }
  thrownProjectiles.length = 0;
  for (let i = bloodDroplets.length - 1; i >= 0; i--) {
    scene.remove(bloodDroplets[i].mesh);
  }
  bloodDroplets.length = 0;
  for (let i = bloodMists.length - 1; i >= 0; i--) {
    scene.remove(bloodMists[i].sprite);
    bloodMists[i].mat.dispose();
  }
  bloodMists.length = 0;
  for (let i = bloodDecals.length - 1; i >= 0; i--) {
    scene.remove(bloodDecals[i].mesh);
    bloodDecals[i].mat.dispose();
  }
  bloodDecals.length = 0;
  hitFx?.clear();
  for (let i = droppedNpcPickups.length - 1; i >= 0; i--) {
    scene.remove(droppedNpcPickups[i].mesh);
  }
  droppedNpcPickups.length = 0;
  RT.carriedProp = null;
  lastZombieDanger = 0;
  if (throwArcGroup) throwArcGroup.visible = false;
}

export function getActiveZombiesCount() {
  return activeZombies.filter((z) => z.alive).length;
}

export function getZombieDangerLevel() {
  return lastZombieDanger;
}

/** Determines the active first-person weapon equipped by the player (including Pistol & Shotgun). */
export function getEquippedWeapon(): 'fist' | 'crowbar' | 'chainsaw' | 'pistol' | 'shotgun' {
  const s = RT.story;
  if (!s) return 'fist';
  const g = s.activeGear;
  if (g === 'shotgun' && s.hasShotgun) return 'shotgun';
  if (g === 'pistol' && s.hasPistol) return 'pistol';
  if (g === 'chainsaw' && s.hasChainsaw) return 'chainsaw';
  if (g === 'fist') return 'fist';
  if (g === 'crowbar' && s.hasCrowbar) return 'crowbar';
  if (s.hasCrowbar) return 'crowbar';
  if (s.hasChainsaw) return 'chainsaw';
  if (s.hasPistol) return 'pistol';
  if (s.hasShotgun) return 'shotgun';
  return 'fist';
}

/** Determines the active first-person melee weapon equipped by the player. */
export function getEquippedMeleeWeapon(): 'fist' | 'crowbar' | 'chainsaw' {
  const w = getEquippedWeapon();
  return (w === 'pistol' || w === 'shotgun') ? 'fist' : w;
}

export function getPistolShotState() {
  return {
    equipped: getEquippedWeapon() === 'pistol',
    recoil: pistolRecoilTimer > 0 ? pistolRecoilTimer / 0.24 : 0,
    muzzleFlash: pistolMuzzleTimer > 0
  };
}

export function getShotgunShotState() {
  return {
    equipped: getEquippedWeapon() === 'shotgun',
    recoil: shotgunRecoilTimer > 0 ? shotgunRecoilTimer / 0.42 : 0,
    muzzleFlash: shotgunMuzzleTimer > 0
  };
}

export function damageZombiesInRadius(
  x: number,
  y: number,
  z: number,
  radius = 2.0,
  dmg = 45,
  dirX = 0,
  dirZ = 1
): number {
  let hits = 0;
  for (let i = 0; i < activeZombies.length; i++) {
    const zmb = activeZombies[i];
    if (!zmb.alive) continue;
    if (Math.abs(zmb.y - y) > 2.2) continue;
    const dx = zmb.x - x, dz = zmb.z - z;
    if (Math.hypot(dx, dz) <= radius) {
      damageZombie(zmb, dmg, zmb.x, zmb.y + 1.15, zmb.z, dx || dirX, dz || dirZ, 'sharp', 7.5);
      hits++;
    }
  }
  return hits;
}

export function stunZombiesInRadius(x: number, z: number, radius = 3.2, stunSec = 2.4): number {
  let hits = 0;
  for (let i = 0; i < activeZombies.length; i++) {
    const zmb = activeZombies[i];
    if (!zmb.alive) continue;
    if (Math.hypot(zmb.x - x, zmb.z - z) <= radius) {
      zmb.stunTimer = Math.max(zmb.stunTimer, stunSec);
      zmb.isOvercharged = false;
      zmb.overchargeTimer = 0;
      zmb.staggerTimer = Math.max(zmb.staggerTimer, stunSec * 0.72);
      zmb.group.userData.overcharged = false;
      zmb.group.userData.stunned = true;
      hits++;
    }
  }
  if (hits > 0) RT.sound?.playElectricShock?.();
  return hits;
}

export function getMeleeSwingProgress(): number {
  const dur = getMeleeSwingDuration(getEquippedMeleeWeapon());
  return meleeSwingTimer > 0 ? (1 - meleeSwingTimer / dur) : 0;
}

export function getMeleeSwingState() {
  const weapon = getEquippedMeleeWeapon();
  return {
    active: meleeSwingTimer > 0,
    progress: getMeleeSwingProgress(),
    combo: meleeHitCombo,
    isCrowbar: weapon === 'crowbar',
    isChainsaw: weapon === 'chainsaw',
    weapon,
    hitImpulse: meleeHitImpulse
  };
}

export function getMeleeCameraKick(): { pitch: number; yaw: number; roll: number } {
  const p = getMeleeSwingProgress();
  if (p <= 0 && meleeHitImpulse <= 0.001) return { pitch: 0, yaw: 0, roll: 0 };
  const weapon = getEquippedMeleeWeapon();
  const isSaw = weapon === 'chainsaw';
  const isCb = weapon === 'crowbar';
  const comboSign = meleeHitCombo % 2 === 0 ? 1 : -1;
  let pitch = 0, yaw = 0, roll = 0;
  if (p > 0) {
    if (p < 0.22) {
      const k = Math.sin((p / 0.22) * Math.PI * 0.5);
      pitch += k * (isSaw ? 0.036 : (isCb ? 0.032 : 0.018));
      roll -= k * comboSign * (isSaw ? 0.028 : (isCb ? 0.024 : 0.014));
    } else if (p < 0.52) {
      const k = Math.sin(((p - 0.22) / 0.30) * Math.PI);
      pitch -= k * (isSaw ? 0.064 : (isCb ? 0.056 : 0.032));
      yaw += k * comboSign * (isSaw ? 0.044 : (isCb ? 0.036 : 0.022));
      roll += k * comboSign * (isSaw ? 0.052 : (isCb ? 0.044 : 0.026));
    }
  }
  if (meleeHitImpulse > 0.001) {
    const shk = Math.sin(meleeHitImpulse * Math.PI * (isSaw ? 5 : 3)) * meleeHitImpulse;
    pitch += shk * (isSaw ? 0.052 : (isCb ? 0.038 : 0.024));
    roll += shk * comboSign * (isSaw ? 0.042 : (isCb ? 0.032 : 0.020));
  }
  return { pitch, yaw, roll };
}

function getOrInitMbahNpcActor() {
  if (!mbahBodyGroup || !warungGroup) return null;
  if (!mbahNpcActor) {
    warungGroup.updateMatrixWorld(true);
    mbahNpcActor = {
      id: 'mbah-sari',
      name: 'Mbah Sari',
      isMbah: true,
      group: mbahBodyGroup,
      chestMesh: mbahChestMesh,
      headGroup: mbahHeadGroup,
      yawBase: mbahBodyGroup.rotation.y,
      x: 0, y: 0, z: 0
    };
  }
  return mbahNpcActor;
}

function getParentWorldYaw(obj: THREE.Object3D | null | undefined): number {
  if (!obj || !obj.parent) return 0;
  obj.parent.updateMatrixWorld(true);
  const q = new THREE.Quaternion();
  obj.parent.getWorldQuaternion(q);
  return new THREE.Euler().setFromQuaternion(q, 'YXZ').y;
}

function ensureNpcCombatFields(n: any) {
  if (!n || !n.group || n._combatInited) return;
  n.group.parent?.updateMatrixWorld(true);
  const wp = new THREE.Vector3();
  n.group.getWorldPosition(wp);
  n.homeWorldX = wp.x;
  n.homeWorldY = wp.y;
  n.homeWorldZ = wp.z;
  n.curWx = wp.x;
  n.curWy = wp.y;
  n.curWz = wp.z;
  n.homeLocalRotY = n.group.rotation.y;
  n.hitState = 'idle';
  n.hitTimer = 0;
  n.hp = 100;
  n.maxHp = 100;
  n.hitCount = 0;
  n.dead = false;
  n.fallAngle = 0;
  n.fallRoll = 0;
  n.knockVx = 0;
  n.knockVy = 0;
  n.knockVz = 0;
  n.lastHitReactionAt = -99;
  n.x = wp.x;
  n.z = wp.z;
  n.group.rotation.order = 'YXZ';
  n._combatInited = true;
}

function createDroppedPickupVisual(kind: DroppedNpcPickup['kind']): { root: THREE.Group; spin: THREE.Group } {
  const root = new THREE.Group();
  root.add(createItemYellowAura({ radius: 0.40, height: 1.35 }));

  const spin = new THREE.Group();
  spin.position.y = 0.36;
  if (kind === 'panel-keys' || kind === 'pendopo-key' || kind === 'mandor-override-key' || kind === 'tower-boss-key' || kind === 'school-boss-key') {
    if (glbSharedItemAssets.keyTemplate) {
      const heroKey = glbSharedItemAssets.keyTemplate.clone(true);
      heroKey.scale.setScalar(0.88);
      heroKey.rotation.set(0.88, 0.25, 0.22);
      spin.add(heroKey);
    } else {
      const keyMesh = createRealisticKeyModel();
      keyMesh.scale.setScalar(0.62);
      spin.add(keyMesh);
    }
  } else if (kind === 'cungkup-seal') {
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.72, roughness: 0.32 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0x78350f, emissiveIntensity: 0.28, metalness: 0.80, roughness: 0.26 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.028, 10, 20), brassMat);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), ironMat);
    spin.add(ring, core);
  } else if (kind === 'walkie-pistol') {
    const gunMetal = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.76, roughness: 0.32 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.82 });
    const radioMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.065, 0.28), gunMetal);
    slide.position.set(-0.07, 0.04, 0.02);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.14, 0.072), gripMat);
    grip.position.set(-0.07, -0.04, -0.06);
    grip.rotation.x = 0.22;
    const walkie = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.18, 0.055), radioMat);
    walkie.position.set(0.09, 0.0, 0.02);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.16, 6), gunMetal);
    ant.position.set(0.11, 0.16, 0.02);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    led.position.set(0.09, 0.06, 0.052);
    spin.add(slide, grip, walkie, ant, led);
  } else if (kind === 'chainsaw' && chainsawPickup?.spinGroup) {
    const cm = chainsawPickup.spinGroup.clone(true);
    cm.position.set(0, 0, 0);
    spin.add(cm);
  } else if (kind === 'shovel' && shovelPickup?.spinGroup) {
    const sm = shovelPickup.spinGroup.clone(true);
    sm.position.set(0, 0, 0);
    spin.add(sm);
  } else {
    const redMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45, metalness: 0.12 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.25 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.15), redMat);
    spin.add(body);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.05), redMat);
    handle.position.set(-0.04, 0.15, 0);
    spin.add(handle);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.10, 8), darkMat);
    spout.position.set(0.07, 0.16, 0);
    spout.rotation.z = -0.45;
    spin.add(spout);
  }
  root.add(spin);
  return { root, spin };
}

function spawnNpcDroppedPickup(
  n: any,
  kind: DroppedNpcPickup['kind'],
  label: string,
  wx: number,
  wy: number,
  wz: number
) {
  const existing = droppedNpcPickups.find((d) => !d.collected && d.id === `${n.id || 'npc'}-${kind}`);
  if (existing) return existing;
  const { root, spin } = createDroppedPickupVisual(kind);
  root.position.set(wx, wy + 0.02, wz);
  scene.add(root);
  const entry: DroppedNpcPickup = {
    id: `${n.id || 'npc'}-${kind}`,
    kind,
    label,
    x: wx,
    y: wy,
    z: wz,
    mesh: root,
    spinGroup: spin,
    collected: false,
    sectorTag: n.sectorTag ?? RT.activeOuterSectorKey ?? null
  };
  droppedNpcPickups.push(entry);
  return entry;
}

export function getNearbyDroppedPickup(px: number, pz: number, py: number, maxDist = 2.7): DroppedNpcPickup | null {
  let best: DroppedNpcPickup | null = null;
  let bestD = maxDist;
  for (let i = 0; i < droppedNpcPickups.length; i++) {
    const dp = droppedNpcPickups[i];
    if (!dp || dp.collected) continue;
    if (Math.abs(dp.y - py) > 2.2) continue;
    const d = Math.hypot(px - dp.x, pz - dp.z);
    if (d < bestD) { bestD = d; best = dp; }
  }
  return best;
}

export function collectDroppedPickup(dp: DroppedNpcPickup) {
  if (!dp || dp.collected) return;
  dp.collected = true;
  dp.mesh.visible = false;
  if (dp.kind === 'panel-keys') {
    if (RT.story) {
      RT.story.stage1KangAsepMet = true;
      RT.story.stage1HasPanelKeys = true;
    }
    RT.sound?.playUnlock?.();
    RT.hooks.showToast('🔑 Kunci 3 Rumah Panel Pasar diambil & disimpan ke Tas!');
    RT.hooks.showSubtitle('Pengemudi', '"Kunci rumah panel milik Kang Asep... Sekarang aku bisa membuka Rumah Indische, Kios Pak Wira, dan Ruang Genset Bianglala."', null, 4.8);
  } else if (dp.kind === 'chainsaw') {
    if (RT.story) RT.story.hasChainsaw = true;
    if (chainsawPickup) {
      chainsawPickup.collected = true;
      chainsawPickup.mesh.visible = false;
    }
    RT.sound?.playCheckpointChime?.();
    RT.hooks.showToast('🪚 Gergaji Mesin diambil!');
  } else if (dp.kind === 'shovel') {
    if (RT.story) RT.story.hasShovel = true;
    if (shovelPickup) {
      shovelPickup.collected = true;
      shovelPickup.mesh.visible = false;
    }
    RT.sound?.playCheckpointChime?.();
    RT.hooks.showToast('⛏️ Sekop & Linggis diambil!');
  } else if (dp.kind === 'pendopo-key') {
    if (RT.story) RT.story.stage3HasPendopoKey = true;
    RT.sound?.playUnlock?.();
    RT.hooks.showToast('🔑 Kunci Pendopo Juru Kunci diambil & disimpan ke Tas!');
    RT.hooks.showSubtitle('Pengemudi', '"Ini kunci gembok Pendopo Juru Kunci di dalam Kompleks Kuburan Keramat!"', null, 4.8);
  } else if (dp.kind === 'cungkup-seal') {
    if (RT.story) RT.story.stage3HasCungkupSeal = true;
    RT.sound?.playUnlock?.();
    RT.hooks.showToast('🗝️ Segel Besi Cungkup Makam diambil! Segera periksa Cungkup Agung!');
    RT.hooks.showSubtitle('Pengemudi', '"Segel besi Cungkup akhirnya jatuh! Sekarang periksa Prasasti Cungkup Makam Agung di ujung utara!"', null, 5.0);
  } else if (dp.kind === 'mandor-override-key') {
    if (RT.story) {
      RT.story.stage5MandorDefeated = true;
      RT.story.stage5MandorCodeTaken = true;
    }
    RT.sound?.playUnlock?.();
    RT.hooks.showToast('🔑 Kode Override Lantai 2 Mandor diambil! Naik tangga ke Ruang Kontrol & Arsip (+4.5m)!');
    RT.hooks.showSubtitle('Pengemudi', '"Akhirnya monster gergaji itu tumbang! Kode override ini untuk membuka Ruang Kontrol & Arsip Kantor Mandor di Lantai 2!"', null, 5.4);
  } else if (dp.kind === 'tower-boss-key') {
    if (RT.story) {
      RT.story.stage6ValveKeyTaken = true;
    }
    RT.sound?.playUnlock?.();
    RT.sound?.playCheckpointChime?.();
    RT.hooks.showToast('🗝️ Kunci Katup Reservoir Lantai 4 (+15m) diambil!');
    RT.hooks.showSubtitle('Pengemudi', '"Jagal Menara tumbang! Sekarang naik tangga spiral ke Lantai 4 (+15m) dan putar Katup Tangki Baja untuk menyalakan Suar Menara!"', null, 5.8);
  } else if (dp.kind === 'school-boss-key') {
    if (RT.story) {
      RT.story.stage7CellKeyTaken = true;
    }
    RT.sound?.playUnlock?.();
    RT.sound?.playCheckpointChime?.();
    RT.hooks.showToast('🗝️ Kunci Master Gudang Belakang diambil! Bebaskan Raka sekarang!');
    RT.hooks.showSubtitle('Pengemudi', '"Penunggu Sekolah 1938 akhirnya tumbang! Kunci master ini membuka gembok rantai Gudang Belakang tempat Raka disekap!"', null, 5.8);
  } else if (dp.kind === 'walkie-pistol') {
    if (RT.story) {
      RT.story.hasPistol = true;
      RT.story.pistolAmmo = (RT.story.pistolAmmo || 0) + 9;
      RT.story.stage4VillainDefeated = true;
      RT.story.stage4HasWalkie = true;
      RT.story.activeGear = 'pistol';
    }
    RT.sound?.playUnlock?.();
    RT.hooks.showToast('🔫 Walkie-Talkie & Pistol [4] (+9 Peluru) diambil! Segera naik mobil & kabur keluar terowongan!');
    RT.hooks.showSubtitle('Walkie-Talkie (Suara Raka Samar)', '"...Tolong... bawa mereka pergi ke Pabrik Kayu Tua 1928..." — Terowongan mulai runtuh! Cepat kembali ke mobil [E] & tancap gas keluar!', null, 6.2);
  } else if (dp.kind === 'fuel-can') {
    if (RT.player.carryingEmptyBottle) {
      RT.player.carryingEmptyBottle = false;
      RT.player.carryingFullBottle = true;
      RT.sound?.playCheckpointChime?.();
      RT.hooks.showToast('⛽ Bensin dari jerigen dituang penuh ke botolmu! Bawa ke mobil.');
    } else if (RT.story) {
      RT.story.fuel = Math.min(100, (RT.story.fuel || 0) + 55);
      RT.story.lowFuelWarned = false;
      RT.story.emptyFuelWarned = false;
      RT.player.carryingFullBottle = true;
      RT.sound?.playCheckpointChime?.();
      RT.hooks.showToast('⛽ Jerigen Bensin Darurat diambil! Tuang ke tangki mobil.');
    }
  }
  RT.hooks.updateStoryUI?.();
}

function handleFatalNpcDrops(n: any, wx: number, gy: number, wz: number, dirX: number, dirZ: number): string | null {
  const [dropX, dropZ] = resolveNpcPoint(wx + dirX * 0.28, wz + dirZ * 0.28, gy + 0.10, 0.26, !!n.isMbah);
  const dropY = n.isMbah ? Math.max(resolveGroundY(dropX, dropZ, gy), n.homeWorldY) : resolveGroundY(dropX, dropZ, gy);

  if (n.id === 'kangAsep' && RT.story && !RT.story.stage1HasPanelKeys) {
    spawnNpcDroppedPickup(n, 'panel-keys', '🔑 Ambil Kunci Rumah Panel (Kang Asep)', dropX, dropY, dropZ);
    return `💀 ${n.name} tewas! 🔑 Kunci Rumah Panel terjatuh di lantai — tekan [E] untuk ambil!`;
  }
  if (n.id === 'mangUjang' && RT.story && !RT.story.treeCleared && !RT.story.hasChainsaw) {
    spawnNpcDroppedPickup(n, 'chainsaw', '🪚 Ambil Gergaji Mesin (Mang Ujang)', dropX, dropY, dropZ);
    return `💀 ${n.name} tewas! 🪚 Gergaji Mesin terjatuh — tekan [E] untuk ambil!`;
  }
  if (n.id === 'pakHendra' && RT.story && !RT.story.landslideCleared && !RT.story.hasShovel) {
    spawnNpcDroppedPickup(n, 'shovel', '⛏️ Ambil Sekop & Linggis (Pak Hendra)', dropX, dropY, dropZ);
    return `💀 ${n.name} tewas! ⛏️ Sekop & Linggis terjatuh — tekan [E] untuk ambil!`;
  }
  if ((n.isGasKeeper || n.isMbah) && !n._fuelDropped) {
    n._fuelDropped = true;
    spawnNpcDroppedPickup(n, 'fuel-can', '⛽ Ambil Jerigen Bensin Darurat', dropX, dropY, dropZ);
    return `💀 ${n.name || 'Penjaga'} tewas! ⛽ Jerigen Bensin Darurat terjatuh di dekatnya!`;
  }
  return null;
}

const NPC_HIT_QUOTES = [
  '"Aduh!! Apa-apaan kamu ini main pukul?!"',
  '"Tolong! Kenapa saya dihantam begini?!"',
  '"Aduh pinggangku... Jangan sembarangan mukul orang!"',
  '"Astaga! Kamu kesurupan apa gimana?!"'
];

export function hitNpc(n: any, dirX: number, dirZ: number, powerKind: 'fist' | 'crowbar' | 'thrown') {
  if (!n || !n.group) return;
  ensureNpcCombatFields(n);
  if (n.dead) return;

  if (RT.player.inDialogue) {
    RT.hooks.closeWarungDialogue?.();
    RT.hooks.hideSubtitle?.();
  }
  if (n.walkBox) n.walkBox.enabled = false;
  if (n.isMbah) RT.mbahDown = true;

  n.hitCount = (n.hitCount || 0) + 1;
  const dmg = powerKind === 'crowbar' ? 46 : (powerKind === 'thrown' ? 34 : 24);
  n.hp = Math.max(0, (n.hp ?? 100) - dmg);
  const fatal = n.hp <= 0;

  const dLen = Math.hypot(dirX, dirZ) || 1;
  const nx = dirX / dLen, nz = dirZ / dLen;
  const wasDown = n.hitState === 'down' || n.hitState === 'fall';
  const mult = wasDown ? 0.45 : 1.0;
  const hSpeed = (powerKind === 'crowbar' ? 8.2 : (powerKind === 'thrown' ? 6.8 : 5.2)) * mult;
  const vSpeed = wasDown ? 0.9 : (powerKind === 'crowbar' ? 3.2 : (powerKind === 'thrown' ? 2.4 : 2.0));

  n.knockVx = nx * hSpeed;
  n.knockVz = nz * hSpeed;
  n.knockVy = Math.max(n.knockVy || 0, vSpeed);
  n.hitTimer = 0;

  if (!wasDown) {
    n.hitState = fatal ? 'dead' : 'fall';
    n.fallRoll = (Math.random() < 0.5 ? 1 : -1) * (0.12 + Math.random() * 0.14);
    const parentYaw = getParentWorldYaw(n.group);
    const faceAttackerWorldYaw = Math.atan2(-nx, -nz);
    n.hitWorldYaw = faceAttackerWorldYaw;
    n.hitLocalYaw = wrapWorldAngle(faceAttackerWorldYaw - parentYaw);
    n.group.rotation.y = n.hitLocalYaw;
    n.fallDirX = nx;
    n.fallDirZ = nz;
  } else if (fatal) {
    n.hitState = 'dead';
  }

  // Hit location: chest/head area (lower when already lying on the floor)
  const hitPos = getNpcSpineWorldOffset(n, wasDown ? 1.05 : 0);
  const hitWx = n.curWx + hitPos.x;
  const hitWz = n.curWz + hitPos.z;
  const hitWy = n.curWy + (wasDown ? 0.22 : 1.28);

  // Repeated hits or heavy crowbar hits cause progressive real arterial bleeding & ground blood pools
  if (fatal || n.hitCount >= 2 || powerKind === 'crowbar') {
    const dropCount = fatal ? 22 : (n.hitCount >= 3 ? 16 : 10);
    spawnBloodBurst(hitWx, hitWy, hitWz, nx, nz, dropCount, true);
  } else {
    spawnBloodBurst(hitWx, hitWy, hitWz, nx, nz, 4, false);
  }

  attachNpcBruise(n, powerKind, n.hitCount >= 2);
  RT.sound?.playZombieHit?.(powerKind === 'thrown' ? 'thrown' : (powerKind === 'crowbar' || n.hitCount >= 2 ? 'blunt' : 'fist'));

  if (fatal) {
    n.dead = true;
    n.hitState = 'dead';
    const gy = resolveGroundY(hitWx, hitWz, n.curWy);
    const groundDropY = n.isMbah ? Math.max(gy, n.homeWorldY) : gy;
    spawnGroundBloodDecal(hitWx, groundDropY, hitWz, 0.92);
    const dropMsg = handleFatalNpcDrops(n, hitWx, groundDropY, hitWz, nx, nz);
    RT.hooks.showToast(dropMsg || `💀 ${n.name || 'Warga'} tewas!`);
    RT.hooks.hideSubtitle?.();
    return;
  }

  const nowSec = performance.now() * 0.001;
  if (nowSec - (n.lastHitReactionAt || -99) > 2.0) {
    n.lastHitReactionAt = nowSec;
    const line = n.isMbah
      ? '"Astagfirullah!! Nak, kenapa kamu mukul Mbah?!"'
      : NPC_HIT_QUOTES[Math.floor(Math.random() * NPC_HIT_QUOTES.length)];
    RT.hooks.showSubtitle(n.name || 'Warga', line, null, 3.6);
  }
}

function attachNpcBruise(n: any, powerKind: 'fist' | 'crowbar' | 'thrown', bloody = false) {
  if (!n) return;
  if (!Array.isArray(n.bruiseDecals)) n.bruiseDecals = [];
  if (n.bruiseDecals.length >= 8) {
    const old = n.bruiseDecals.shift();
    if (old && old.mesh) {
      old.mesh.parent?.remove(old.mesh);
      old.mat?.dispose?.();
    }
  }
  const hitIdx = n.bruiseDecals.length;
  const kind = (bloody && hitIdx >= 2) ? 'blunt' : (powerKind === 'crowbar' ? 'blunt' : (powerKind === 'thrown' ? 'thrown' : 'fist'));
  const tex = getWoundTexture(kind);
  const putOnFace = !!n.headGroup && (hitIdx < 2 || hitIdx % 2 === 0);

  if (putOnFace && n.headGroup) {
    const spots: Array<[number, number, number, number]> = [
      [-0.074, -0.022, 0.122, 0.090], // Left cheek hematoma
      [0.074, 0.014, 0.123, 0.088],  // Right cheek/brow
      [-0.052, 0.068, 0.118, 0.082], // Left temple/forehead
      [0.044, -0.064, 0.116, 0.080]  // Jaw/chin scrape
    ];
    const [sx, sy, sz, size] = spots[hitIdx % spots.length];
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      opacity: 0.90,
      roughness: 0.45,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      side: THREE.DoubleSide
    });
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
    decal.position.set(sx, sy, sz);
    decal.lookAt(sx * 2.2, sy * 2.2, sz * 2.2);
    decal.rotateZ((Math.random() - 0.5) * 0.8);
    n.headGroup.add(decal);
    n.bruiseDecals.push({ mesh: decal, mat });
  } else if (n.chestMesh) {
    const torsoSpots: Array<[number, number, number, number]> = [
      [-0.07, 0.08, 0.195, 0.24],
      [0.08, -0.02, 0.190, 0.24],
      [0.0, 0.12, -0.192, 0.24]
    ];
    const [sx, sy, sz, size] = torsoSpots[hitIdx % torsoSpots.length];
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      opacity: 0.86,
      roughness: 0.65,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      side: THREE.DoubleSide
    });
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
    decal.position.set(sx, sy, sz);
    decal.lookAt(sx * 2.2, sy, sz * 2.2);
    decal.rotateZ((Math.random() - 0.5) * 0.7);
    n.chestMesh.add(decal);
    n.bruiseDecals.push({ mesh: decal, mat });
  }
}

function getNpcSpineWorldOffset(n: any, spineH: number): { x: number; z: number } {
  if (!n || spineH <= 0.001) return { x: 0, z: 0 };
  const worldYaw = n.hitWorldYaw !== undefined ? n.hitWorldYaw : getParentWorldYaw(n.group) + (n.group?.rotation?.y || 0);
  const roll = (n.hitState === 'fall' || n.hitState === 'down' || n.hitState === 'dead')
    ? (n.fallRoll || 0) * Math.min(1, (n.fallAngle || 0) / 1.44)
    : (n.group?.rotation?.z || 0);
  _npcTmpEuler.set(-(n.fallAngle || 0), worldYaw, roll);
  _npcTmpQuat.setFromEuler(_npcTmpEuler);
  _npcTmpVec.set(0, spineH, 0).applyQuaternion(_npcTmpQuat);
  return { x: _npcTmpVec.x, z: _npcTmpVec.z };
}

function resolveNpcPoint(px: number, pz: number, refY: number, rad: number, isMbah: boolean): [number, number] {
  if (isMbah && warungGroup) {
    warungGroup.updateMatrixWorld(true);
    const inv = warungGroup.matrixWorld.clone().invert();
    const lp = new THREE.Vector3(px, refY, pz).applyMatrix4(inv);
    lp.x = Math.max(0.84, Math.min(2.04, lp.x));
    lp.z = Math.max(-2.06, Math.min(2.06, lp.z));
    const wp = lp.applyMatrix4(warungGroup.matrixWorld);
    return [wp.x, wp.z];
  }
  const resC = resolveCircleObstacles(px, pz, rad);
  let [rwx, rwz] = resolveWalkBoxes(resC.x, resC.z, rad, false, refY);
  if (RT.activeSectorWalkResolveFn) {
    [rwx, rwz] = RT.activeSectorWalkResolveFn(rwx, rwz, refY, rad);
  }
  const carOut = pushOutsideCarOBB(rwx, rwz, RT.car.x, RT.car.z, RT.car.heading, rad + 0.06);
  return [carOut.x, carOut.z];
}

function pushNpcBodyOutsideObstacles(n: any, refY: number) {
  let blockedAny = false;
  // Pass 1: Keep feet grounded cleanly outside obstacles first
  const [fx0, fz0] = resolveNpcPoint(n.curWx, n.curWz, refY, 0.36, !!n.isMbah);
  if (Math.hypot(fx0 - n.curWx, fz0 - n.curWz) <= 0.55) {
    n.curWx = fx0;
    n.curWz = fz0;
  }

  if ((n.fallAngle || 0) <= 0.16) return blockedAny;

  const spineHeights = [0.56, 1.14, 1.72];
  const fdx = n.fallDirX || 0, fdz = n.fallDirZ || 0;
  for (let pass = 0; pass < 3; pass++) {
    for (let fi = 0; fi < spineHeights.length; fi++) {
      const off = getNpcSpineWorldOffset(n, spineHeights[fi]);
      const sx = n.curWx + off.x;
      const sz = n.curWz + off.z;
      const [rx, rz] = resolveNpcPoint(sx, sz, refY, 0.38, !!n.isMbah);
      let dx = rx - sx, dz = rz - sz;
      const dLen = Math.hypot(dx, dz);
      if (dLen <= 0.004) continue;
      blockedAny = true;

      // Guard against thin-counter wrap-around: if resolveWalkBoxes tried pushing forward past centerline,
      // push backward (-fallDir) instead so the NPC never teleports onto the far side of a desk!
      const alongFall = dx * fdx + dz * fdz;
      if (alongFall > 0.05 || dLen > 0.45) {
        const backStep = Math.min(0.32, dLen + 0.06);
        dx = -fdx * backStep;
        dz = -fdz * backStep;
      }
      const candX = n.curWx + dx, candZ = n.curWz + dz;
      const [checkFx, checkFz] = resolveNpcPoint(candX, candZ, refY, 0.34, !!n.isMbah);
      if (Math.hypot(checkFx - candX, checkFz - candZ) < 0.08) {
        n.curWx = candX;
        n.curWz = candZ;
      } else {
        // Caught in a tight space between two obstacles: keep feet fixed & fold torso slightly against obstacle
        n.fallAngle = Math.max(0.45, (n.fallAngle || 1.44) - 0.14);
      }
    }
  }
  return blockedAny;
}

/** Multi-angle 2-step lookahead steering so zombies & hunter ghosts cleanly walk around counters, walls, and cars. */
export function stepChaseWithObstacleAvoidance(
  curX: number,
  curZ: number,
  curY: number,
  tgtX: number,
  tgtZ: number,
  speed: number,
  dt: number,
  rad: number,
  stateObj: any,
  useZombieCollider = true
): { x: number; z: number; yaw: number } {
  const dist = Math.hypot(tgtX - curX, tgtZ - curZ);
  if (dist < 0.05 || dt <= 0) return { x: curX, z: curZ, yaw: stateObj?.yaw || 0 };
  const dirX = (tgtX - curX) / dist;
  const dirZ = (tgtZ - curZ) / dist;
  const desiredStep = speed * dt;

  const resolvePos = (px: number, pz: number): [number, number] => {
    let [rx, rz] = useZombieCollider
      ? resolveZombieStaticAndProps(px, pz, curY, rad)
      : (() => {
          const rc = resolveCircleObstacles(px, pz, rad);
          let [wx, wz] = resolveWalkBoxes(rc.x, rc.z, rad, false, curY);
          if (RT.activeSectorWalkResolveFn) [wx, wz] = RT.activeSectorWalkResolveFn(wx, wz, curY, rad);
          return [wx, wz];
        })();
    const co = pushOutsideCarOBB(rx, rz, RT.car.x, RT.car.z, RT.car.heading, rad + 0.08);
    return [co.x, co.z];
  };

  if (stateObj.steerTimer > 0) stateObj.steerTimer = Math.max(0, stateObj.steerTimer - dt);

  // Check immediate step + short 1.1m whisker straight toward target
  const probeDist = Math.min(dist, 1.15);
  const [pxDirect, pzDirect] = resolvePos(curX + dirX * probeDist, curZ + dirZ * probeDist);
  const directProbeClear = Math.hypot(pxDirect - (curX + dirX * probeDist), pzDirect - (curZ + dirZ * probeDist)) < 0.14;
  const [stepX, stepZ] = resolvePos(curX + dirX * desiredStep, curZ + dirZ * desiredStep);
  const stepMoved = Math.hypot(stepX - curX, stepZ - curZ);

  let moveX = dirX, moveZ = dirZ;
  if (directProbeClear && stepMoved >= desiredStep * 0.72 && (stateObj.steerTimer || 0) <= 0) {
    // Clear path straight toward player
    return { x: stepX, z: stepZ, yaw: Math.atan2(dirX, dirZ) };
  }

  // Re-evaluate best obstacle-clearing tangent angle using 9 radial whiskers
  if ((stateObj.steerTimer || 0) <= 0 || stepMoved < desiredStep * 0.35) {
    const baseAng = Math.atan2(dirX, dirZ);
    const candDegs = [0, 28, -28, 56, -56, 86, -86, 118, -118];
    let bestScore = Infinity;
    let bestAng = baseAng;
    let bestSide = stateObj.steerSide || 1;
    const prefSide = stateObj.steerSide || 1;

    for (let ci = 0; ci < candDegs.length; ci++) {
      const deg = candDegs[ci];
      const relRad = (deg * Math.PI) / 180;
      const candYaw = baseAng + relRad;
      const vx = Math.sin(candYaw), vz = Math.cos(candYaw);

      // Two-stage probe (0.85m then 1.75m) so wide counters/cars get properly rounded
      const [p1x, p1z] = resolvePos(curX + vx * 0.85, curZ + vz * 0.85);
      const err1 = Math.hypot(p1x - (curX + vx * 0.85), p1z - (curZ + vz * 0.85));
      const [p2x, p2z] = resolvePos(curX + vx * 1.75, curZ + vz * 1.75);
      const err2 = Math.hypot(p2x - (curX + vx * 1.75), p2z - (curZ + vz * 1.75));

      const moved1 = Math.hypot(p1x - curX, p1z - curZ);
      const blockPenalty = err1 * 18.0 + err2 * 8.5 + (moved1 < 0.45 ? 14.0 : 0);
      const distAfter = Math.hypot(tgtX - p2x, tgtZ - p2z);
      const sideSign = deg === 0 ? prefSide : (deg > 0 ? 1 : -1);
      const sideBias = sideSign === prefSide ? -0.45 : 0.45;
      const angleCost = Math.abs(relRad) * 0.75;
      const score = distAfter + blockPenalty + sideBias + angleCost;

      if (score < bestScore) {
        bestScore = score;
        bestAng = candYaw;
        if (deg !== 0) bestSide = sideSign;
      }
    }

    stateObj.steerAng = bestAng;
    stateObj.steerSide = bestSide;
    stateObj.steerTimer = 0.55;
  }

  const chosenAng = stateObj.steerAng !== undefined ? stateObj.steerAng : Math.atan2(dirX, dirZ);
  moveX = Math.sin(chosenAng);
  moveZ = Math.cos(chosenAng);
  const [fx, fz] = resolvePos(curX + moveX * desiredStep, curZ + moveZ * desiredStep);
  if (Math.hypot(fx - curX, fz - curZ) < desiredStep * 0.20) {
    stateObj.steerSide = -(stateObj.steerSide || 1);
    stateObj.steerTimer = 0;
  }
  return { x: fx, z: fz, yaw: chosenAng };
}

export function resolveNpcWalkCollision(nx: number, nz: number, py: number, rad = 0.40): [number, number] {
  let rx = nx, rz = nz;
  const checkNpc = (n: any) => {
    if (!n || !n.hitState || n.hitState === 'idle') return;
    if (Math.abs((n.curWy ?? py) - py) > 1.7) return;
    const spineHeights = (n.fallAngle || 0) > 0.25 ? [0.15, 0.85, 1.45] : [0];
    for (let si = 0; si < spineHeights.length; si++) {
      const off = getNpcSpineWorldOffset(n, spineHeights[si]);
      const cx = n.curWx + off.x;
      const cz = n.curWz + off.z;
      const dx = rx - cx, dz = rz - cz;
      const minDist = rad + 0.35;
      const d = Math.hypot(dx, dz);
      if (d < minDist && d > 1e-4) {
        const push = minDist - d;
        rx += (dx / d) * push;
        rz += (dz / d) * push;
      }
    }
  };
  for (let i = 0; i < NPCS.length; i++) checkNpc(NPCS[i]);
  if (mbahNpcActor) checkNpc(mbahNpcActor);
  return [rx, rz];
}

function wrapWorldAngle(a: number): number {
  let r = (a + Math.PI) % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r - Math.PI;
}

function updateSingleNpcCombat(n: any, dt: number, clockTime: number) {
  if (!n || !n.group) return;
  if (!n.hitState || n.hitState === 'idle') return;
  ensureNpcCombatFields(n);

  n.hitTimer += dt;
  const isAirborne = Math.abs(n.knockVy) > 0.05 || n.curWy > resolveGroundY(n.curWx, n.curWz, n.curWy) + 0.04;

  let gy = resolveGroundY(n.curWx, n.curWz, n.curWy);
  if (n.isMbah) gy = Math.max(gy, n.homeWorldY);
  const colCheckY = Math.min(n.curWy, gy + 0.14);

  // Integrate horizontal knockback in fine 0.12m substeps so NPCs never cross thin counters or walls
  const kbHorizDist = Math.hypot(n.knockVx, n.knockVz) * dt;
  if (kbHorizDist > 0.002) {
    const subSteps = Math.min(6, Math.max(1, Math.ceil(kbHorizDist / 0.12)));
    const sx = (n.knockVx * dt) / subSteps;
    const sz = (n.knockVz * dt) / subSteps;
    for (let ss = 0; ss < subSteps; ss++) {
      const prevX = n.curWx, prevZ = n.curWz;
      n.curWx += sx;
      n.curWz += sz;
      const [rx, rz] = resolveNpcPoint(n.curWx, n.curWz, colCheckY, 0.36, !!n.isMbah);
      const pushErr = Math.hypot(rx - n.curWx, rz - n.curWz);
      n.curWx = rx;
      n.curWz = rz;
      const hitObs = pushNpcBodyOutsideObstacles(n, colCheckY) || pushErr > 0.015;
      if (hitObs && Math.hypot(n.curWx - prevX, n.curWz - prevZ) < Math.hypot(sx, sz) * 0.35) {
        n.knockVx *= -0.15;
        n.knockVz *= -0.15;
        break;
      }
    }
  } else if (n.hitState === 'fall' || n.hitState === 'down' || n.hitState === 'getup' || n.hitState === 'dead') {
    pushNpcBodyOutsideObstacles(n, colCheckY);
  }

  gy = resolveGroundY(n.curWx, n.curWz, n.curWy);
  if (n.isMbah) gy = Math.max(gy, n.homeWorldY);

  n.knockVy -= 17.5 * dt;
  n.curWy += n.knockVy * dt;
  if (n.curWy <= gy) {
    n.curWy = gy;
    if (n.knockVy < -2.6) {
      n.knockVy = -n.knockVy * 0.16;
      RT.sound?.playNoiseTrap?.(false);
    } else {
      n.knockVy = 0;
    }
  }
  const drag = Math.exp(-dt * (isAirborne ? 1.8 : 7.8));
  n.knockVx *= drag;
  n.knockVz *= drag;

  if (n.hitState === 'fall' || n.hitState === 'dead') {
    const t = Math.min(1, n.hitTimer / 0.44);
    const ease = 1 - Math.pow(1 - t, 2.2);
    n.fallAngle = Math.max(n.fallAngle || 0, ease * 1.44);
    pushNpcBodyOutsideObstacles(n, gy + 0.12);
    if (n.chestMesh) n.chestMesh.rotation.x = -0.22 * (n.fallAngle / 1.44);
    if (n.headGroup) n.headGroup.rotation.x = -0.28 * (n.fallAngle / 1.44);
    if (n.hitState === 'fall' && n.hitTimer >= 0.48 && n.curWy <= gy + 0.03) {
      n.hitState = 'down';
      n.hitTimer = 0;
    }
  } else if (n.hitState === 'down') {
    n.fallAngle = 1.44;
    pushNpcBodyOutsideObstacles(n, gy + 0.12);
    if (n.chestMesh) n.chestMesh.scale.y = 1 + Math.sin(clockTime * 3.8) * 0.03;
    if (n.headGroup) {
      n.headGroup.rotation.y = Math.sin(clockTime * 5.2) * 0.14;
      n.headGroup.rotation.x = -0.18;
    }
    if (n.hitTimer >= 2.15) {
      n.hitState = 'getup';
      n.hitTimer = 0;
    }
  } else if (n.hitState === 'getup') {
    const t = Math.min(1, n.hitTimer / 0.95);
    const smooth = t * t * (3 - 2 * t);
    n.fallAngle = 1.44 * (1 - smooth);
    const curRoll = (n.fallRoll || 0) * (1 - smooth);
    n.group.rotation.z = curRoll;
    if (n.chestMesh) n.chestMesh.rotation.x = Math.sin(t * Math.PI) * 0.34;
    if (n.headGroup) {
      n.headGroup.rotation.x = Math.sin(t * Math.PI) * -0.18;
      n.headGroup.rotation.y *= Math.max(0, 1 - dt * 5);
    }
    if (t >= 1) {
      // Stand right back up where the NPC fell instead of snapping/walking back behind counters
      const [rx, rz] = resolveNpcPoint(n.curWx, n.curWz, gy + 0.12, 0.38, !!n.isMbah);
      n.curWx = rx;
      n.curWz = rz;
      n.curWy = n.isMbah ? Math.max(resolveGroundY(n.curWx, n.curWz, n.curWy), n.homeWorldY) : resolveGroundY(n.curWx, n.curWz, n.curWy);
      n.fallAngle = 0;
      n.fallRoll = 0;
      n.group.rotation.x = 0;
      n.group.rotation.z = 0;
      if (n.chestMesh) { n.chestMesh.rotation.z = 0; n.chestMesh.rotation.x = 0; }
      if (n.headGroup) { n.headGroup.rotation.x = 0; }
      n.hitState = 'idle';
      n.x = n.curWx;
      n.z = n.curWz;
      n.y = n.curWy + 1.53;
      n.yawBase = getParentWorldYaw(n.group) + n.group.rotation.y;
      if (n.walkBox) {
        n.walkBox.cx = n.curWx;
        n.walkBox.cz = n.curWz;
        n.walkBox.enabled = true;
      }
      if (n.isMbah) RT.mbahDown = false;
    }
  }

  if (n.hitState !== 'idle') {
    n.x = n.curWx;
    n.z = n.curWz;
    n.group.rotation.x = -n.fallAngle;
    if (n.hitState === 'fall' || n.hitState === 'down') {
      n.group.rotation.z = (n.fallRoll || 0) * Math.min(1, n.fallAngle / 1.44);
    }
  }
  const liftY = n.curWy + Math.sin(n.fallAngle || 0) * 0.17;
  placePropMeshAtWorld({ mesh: n.group }, n.curWx, liftY, n.curWz);
}

export function damageZombie(
  zmb: ZombieEntity,
  amount: number,
  hitX: number,
  hitY: number,
  hitZ: number,
  dirX: number,
  dirZ: number,
  kind: WeaponDamageType,
  knockForceOverride?: number,
  knockUpOverride = 0
) {
  if (!zmb.alive) return;
  const isBrute = zmb.variant === 'brute';
  const isVillain = zmb.variant === 'human-villain';
  const isKorslet = zmb.variant === 'mutant-korslet';
  let effAmt = (isBrute && kind === 'fist') ? Math.max(5, amount * 0.45) : amount;
  if (isKorslet && kind === 'firearm' && zmb.isOvercharged) {
    effAmt *= 1.28;
    zmb.isOvercharged = false;
    zmb.overchargeTimer = 0;
    zmb.stunTimer = Math.max(zmb.stunTimer, 1.1);
    zmb.group.userData.overcharged = false;
    zmb.group.userData.stunned = true;
    RT.sound?.playElectricShock?.();
  }
  zmb.hp = Math.max(0, zmb.hp - effAmt);
  updateZombieHpBar(zmb);

  if (zmb.variant === 'watcher') {
    zmb.watcherAlertLevel = 1.0;
    zmb.watcherAlerted = true;
  }
  if (isBrute && kind === 'fist') {
    RT.hooks.showToast('💪 Kulit Brute terlalu tebal untuk tangan kosong! Gunakan Linggis, Gergaji Mesin, atau lempar peti!');
  }

  const dLen = Math.hypot(dirX, dirZ) || 1;
  const nx = dirX / dLen, nz = dirZ / dLen;
  // Use HitEffects (curved bruise decal + directional droplets + terrain-grounded drying splats)
  const fx = getHitFx();
  const bloodColor = zmb.variant === 'crawler' ? 0x0c0d0b : 0x4a0306;
  const dropCount = kind === 'sharp' ? 55 : (kind === 'thrown' ? 32 : 42);
  hitRayOrigin.set(hitX - nx * 1.4, hitY, hitZ - nz * 1.4);
  hitRayDir.set(nx, 0, nz).normalize();
  hitRaycaster.set(hitRayOrigin, hitRayDir);
  hitRaycaster.far = 3.2;
  zmb.group.updateMatrixWorld(true);
  const hit = hitRaycaster.intersectObject(zmb.group, true).find((h) => !h.object.userData?.isContactShadow);
  if (hit) {
    fx.hit(hit, hitRayDir, bloodColor);
  } else {
    hitPointTmp.set(hitX, hitY, hitZ);
    fx.burst(hitPointTmp, hitRayDir, bloodColor, dropCount);
  }
  let staggerDur = knockForceOverride ? Math.min(1.4, 0.55 + knockForceOverride * 0.04) : (kind === 'thrown' ? 0.78 : (kind === 'sharp' ? 0.62 : (kind === 'firearm' ? 0.56 : 0.48)));
  let kbForce = knockForceOverride ?? (kind === 'thrown' ? 6.2 : (kind === 'sharp' ? 5.6 : (kind === 'firearm' ? 4.8 : 4.2)));
  if (isBrute) {
    if (kind === 'thrown') {
      staggerDur = 1.45;
      kbForce = 6.8;
    } else if (kind === 'fist') {
      staggerDur = 0.14;
      kbForce = 1.4;
    } else {
      staggerDur *= 0.68;
      kbForce *= 0.65;
    }
  }
  zmb.staggerTimer = Math.max(zmb.staggerTimer, staggerDur);
  zmb.knockVx = nx * kbForce;
  zmb.knockVz = nz * kbForce;
  if (knockUpOverride > 0) zmb.knockVy = Math.max(zmb.knockVy, knockUpOverride);

  RT.sound?.playZombieHit?.(kind);

  if (zmb.hp <= 0) {
    zmb.alive = false;
    zmb.deadTimer = 0;
    if (isKorslet) {
      zmb.isOvercharged = false;
      zmb.group.userData.overcharged = false;
      zmb.group.userData.stunned = false;
    }
    if (isVillain && RT.story) {
      RT.story.stage4VillainDefeated = true;
    }
    if (zmb.dropPickup) {
      const dpId = zmb.dropPickup.id || `zmb-${zmb.id}-${zmb.dropPickup.kind}`;
      const existing = droppedNpcPickups.find((d) => d.id === dpId);
      if (!existing) {
        const dropY = resolveGroundY(zmb.x, zmb.z, zmb.y);
        const { root, spin } = createDroppedPickupVisual(zmb.dropPickup.kind);
        root.position.set(zmb.x, dropY + 0.02, zmb.z);
        scene.add(root);
        droppedNpcPickups.push({
          id: dpId,
          kind: zmb.dropPickup.kind,
          label: zmb.dropPickup.label,
          x: zmb.x,
          y: dropY,
          z: zmb.z,
          mesh: root,
          spinGroup: spin,
          collected: false,
          sectorTag: RT.activeOuterSectorKey ?? null
        });
        RT.hooks.showToast(isVillain
          ? '💀 Penjahat tumbang & menjatuhkan Walkie-Talkie + Pistol [4]! Tekan [E] ambil!'
          : `💀 ${isBrute ? 'Grave Brute' : (isKorslet ? 'Mutan Korslet' : 'Mutan')} tumbang & menjatuhkan item penting! Tekan [E] untuk mengambil!`);
        RT.hooks.updateStoryUI?.();
        return;
      }
    }
    RT.hooks.showToast(isBrute ? '💀 Grave Brute tumbang!' : (isVillain ? '💀 Penjahat Terowongan dilumpuhkan!' : (isKorslet ? '⚡ Mutan Korslet padam & tumbang!' : '💀 Zombie tumbang!')));
  }
}

export function findNearbyThrowableProp(px: number, pz: number, py: number, maxDist = 2.45): any | null {
  let best: any = null;
  let bestD = maxDist;
  const lists = [RT.sectorProps, colonialProps];
  for (let li = 0; li < lists.length; li++) {
    const arr = lists[li];
    if (!Array.isArray(arr)) continue;
    for (let i = 0; i < arr.length; i++) {
      const p = arr[i];
      if (!p || p.pickedUp || !p.mesh) continue;
      if (Math.abs((p.worldY ?? p.baseY ?? py) - py) > 1.7) continue;
      const d = Math.hypot(px - p.wx, pz - p.wz);
      if (d < bestD) { bestD = d; best = p; }
    }
  }
  return best;
}

export function getPropDisplayName(prop: any): string {
  if (!prop) return 'Benda';
  if (prop.kind === 'barrel' || prop.canRoll) return 'Tong Besi';
  if (prop.kind === 'chair') return 'Kursi Kayu';
  return 'Peti / Kardus';
}

function placePropMeshAtWorld(p: any, wx: number, wy: number, wz: number) {
  if (!p || !p.mesh) return;
  const par = p.mesh.parent;
  if (par) {
    par.updateMatrixWorld(true);
    const inv = par.matrixWorld.clone().invert();
    const lp = new THREE.Vector3(wx, wy, wz).applyMatrix4(inv);
    p.mesh.position.set(lp.x, lp.y, lp.z);
  } else {
    p.mesh.position.set(wx, wy, wz);
  }
}

function resetPropTipUpright(p: any) {
  if (!p) return;
  p.tipAngle = 0;
  p.tipTarget = 0;
  p.tipSpeed = 0;
  p.rollAngle = 0;
  if (p.mesh) {
    p.mesh.rotation.x = 0;
    p.mesh.rotation.z = 0;
    const piv = p.mesh.children && p.mesh.children[0];
    if (piv) {
      piv.rotation.set(0, 0, 0);
      piv.position.y = 0;
    }
  }
}

function setPropShadowVisible(p: any, vis: boolean) {
  if (!p?.mesh) return;
  for (let i = 0; i < p.mesh.children.length; i++) {
    const ch = p.mesh.children[i];
    if (ch?.userData?.isContactShadow) ch.visible = vis;
  }
}

function settlePropAtWorld(p: any, wx: number, gy: number, wz: number, vx = 0, vz = 0) {
  const landY = gy + 0.02;
  p.wx = wx;
  p.wz = wz;
  p.vx = vx * 0.14;
  p.vz = vz * 0.14;
  p.pickedUp = false;
  resetPropTipUpright(p);
  setPropShadowVisible(p, true);
  if (p.mesh) {
    placePropMeshAtWorld(p, wx, landY, wz);
    if (p.startWx !== undefined) {
      p.worldY = landY;
      p.baseY = p.mesh.position.y;
    } else {
      p.baseY = landY;
    }
    p.mesh.visible = true;
  } else {
    p.baseY = landY;
  }
}

export function pickupEnvironmentProp(prop: any): boolean {
  if (!prop || prop.pickedUp || RT.carriedProp) return false;
  prop.pickedUp = true;
  prop.vx = 0; prop.vz = 0; prop.vRot = 0;
  resetPropTipUpright(prop);
  if (prop.mesh) {
    prop.mesh.traverse((ch: any) => {
      if (ch.userData?.isCobweb) ch.visible = false;
    });
    prop.mesh.visible = false;
  }
  RT.carriedProp = prop;
  RT.sound?.playUnlock?.();
  RT.hooks.showToast(`📦 Mengangkat ${getPropDisplayName(prop)} — Klik Kiri untuk lempar!`);
  return true;
}

export function dropCarriedProp(): void {
  const p = RT.carriedProp;
  if (!p) return;
  const fx = -Math.sin(RT.player.yaw), fz = -Math.cos(RT.player.yaw);
  const dropX = RT.player.x + fx * 0.95;
  const dropZ = RT.player.z + fz * 0.95;
  const pRad = p.halfR || 0.4;
  const cObs = resolveCircleObstacles(dropX, dropZ, pRad);
  let [rx, rz] = resolveWalkBoxes(cObs.x, cObs.z, pRad, false, RT.player.y);
  if (RT.activeSectorWalkResolveFn) {
    [rx, rz] = RT.activeSectorWalkResolveFn(rx, rz, RT.player.y, pRad);
  }
  const gy = resolveGroundY(rx, rz, RT.player.y);
  settlePropAtWorld(p, rx, gy, rz);
  RT.carriedProp = null;
}

export function throwCarriedProp(): boolean {
  const p = RT.carriedProp;
  if (!p) return false;
  RT.carriedProp = null;

  const yaw = RT.player.camYaw ?? RT.player.yaw;
  const pitch = RT.player.camPitch ?? RT.player.pitch ?? 0;
  const cp = Math.cos(pitch);
  const fx = -Math.sin(yaw) * cp;
  const fy = Math.sin(pitch);
  const fz = -Math.cos(yaw) * cp;

  const startX = camera.position.x + fx * 0.85;
  const startY = camera.position.y - 0.14 + fy * 0.5;
  const startZ = camera.position.z + fz * 0.85;
  const speed = 20.5;

  if (p.mesh) {
    setPropShadowVisible(p, false);
    p.mesh.visible = true;
    placePropMeshAtWorld(p, startX, startY, startZ);
  }
  p.pickedUp = true;
  RT.sound?.playNoiseTrap?.(false);

  thrownProjectiles.push({
    prop: p,
    vx: fx * speed,
    vy: fy * speed + 3.8,
    vz: fz * speed,
    wx: startX,
    wy: startY,
    wz: startZ,
    spinX: 6.5,
    spinZ: 4.2,
    hitZombie: false,
    life: 2.8
  });
  return true;
}

export function fireRaycastWeapon(kind: 'firearm' | 'sharp', baseDamage: number, range = 28): boolean {
  if (!RT.player.onFoot || RT.player.inDialogue || RT.player.knockdown) return false;
  const yaw = RT.player.camYaw ?? RT.player.yaw;
  const pitch = RT.player.camPitch ?? RT.player.pitch ?? 0;
  const cp = Math.cos(pitch);
  const fx = -Math.sin(yaw) * cp, fy = Math.sin(pitch), fz = -Math.cos(yaw) * cp;

  let bestZ: ZombieEntity | null = null;
  let bestDist = range;
  let hitY = 1.2;
  for (let i = 0; i < activeZombies.length; i++) {
    const zmb = activeZombies[i];
    if (!zmb.alive) continue;
    const dx = zmb.x - camera.position.x;
    const dz = zmb.z - camera.position.z;
    const proj = dx * fx + dz * fz;
    if (proj <= 0.3 || proj > bestDist) continue;
    const rayY = camera.position.y + fy * proj;
    const perpDist = Math.hypot(dx - fx * proj, dz - fz * proj);
    if (perpDist < 0.56 && rayY >= zmb.y && rayY <= zmb.y + zmb.totalHeight) {
      bestDist = proj;
      bestZ = zmb;
      hitY = rayY;
    }
  }
  if (!bestZ) return false;
  const isHead = hitY > bestZ.y + bestZ.headThresholdY;
  const dmg = kind === 'firearm' && isHead ? baseDamage * 1.9 : baseDamage;
  damageZombie(bestZ, dmg, bestZ.x, hitY, bestZ.z, fx, fz, kind);
  return true;
}

export function fireShotgunSpread(range = 20): boolean {
  if (!RT.player.onFoot || RT.player.inDialogue || RT.player.knockdown) return false;
  const yaw = RT.player.camYaw ?? RT.player.yaw;
  const pitch = RT.player.camPitch ?? RT.player.pitch ?? 0;
  const cp = Math.cos(pitch);
  const fx0 = -Math.sin(yaw) * cp, fy0 = Math.sin(pitch), fz0 = -Math.cos(yaw) * cp;

  const pelletOffsets: Array<[number, number]> = [
    [0, 0],
    [-0.065, 0.015],
    [0.065, -0.015],
    [-0.032, 0.048],
    [0.032, -0.048],
    [0.0, 0.068]
  ];
  const hitDamageByZombie = new Map<ZombieEntity, { dmg: number; hitY: number; dist: number; pfx: number; pfz: number }>();

  for (let pi = 0; pi < pelletOffsets.length; pi++) {
    const [oyaw, opitch] = pelletOffsets[pi];
    const py = yaw + oyaw;
    const pp = pitch + opitch;
    const pcp = Math.cos(pp);
    const fx = -Math.sin(py) * pcp, fy = Math.sin(pp), fz = -Math.cos(py) * pcp;

    let bestZ: ZombieEntity | null = null;
    let bestD = range;
    let hitY = 1.2;
    for (let i = 0; i < activeZombies.length; i++) {
      const zmb = activeZombies[i];
      if (!zmb.alive) continue;
      const dx = zmb.x - camera.position.x, dz = zmb.z - camera.position.z;
      const proj = dx * fx + dz * fz;
      if (proj <= 0.3 || proj > bestD) continue;
      const rayY = camera.position.y + fy * proj;
      const perp = Math.hypot(dx - fx * proj, dz - fz * proj);
      if (perp < 0.72 && rayY >= zmb.y && rayY <= zmb.y + zmb.totalHeight) {
        bestD = proj;
        bestZ = zmb;
        hitY = rayY;
      }
    }
    if (bestZ) {
      const falloff = bestD <= 7.5 ? 1.0 : Math.max(0.32, 1 - (bestD - 7.5) / 14);
      const isHead = hitY > bestZ.y + bestZ.headThresholdY;
      const pelletDmg = 19 * falloff * (isHead ? 1.35 : 1.0);
      const prev = hitDamageByZombie.get(bestZ);
      hitDamageByZombie.set(bestZ, {
        dmg: (prev ? prev.dmg : 0) + pelletDmg,
        hitY,
        dist: Math.min(prev ? prev.dist : bestD, bestD),
        pfx: fx,
        pfz: fz
      });
    }
  }

  let hitAny = false;
  for (const [zmb, info] of hitDamageByZombie.entries()) {
    hitAny = true;
    const kb = info.dist < 8 ? 9.4 : 6.0;
    damageZombie(zmb, info.dmg, zmb.x, info.hitY, zmb.z, info.pfx, info.pfz, 'firearm', kb);
  }
  if (!hitAny) {
    const npcList: any[] = [...NPCS];
    const mbah = getOrInitMbahNpcActor();
    if (mbah) npcList.push(mbah);
    for (let i = 0; i < npcList.length; i++) {
      const n = npcList[i];
      if (!n || !n.group) continue;
      ensureNpcCombatFields(n);
      if (n.dead) continue;
      const dx = n.curWx - camera.position.x, dz = n.curWz - camera.position.z;
      const proj = dx * fx0 + dz * fz0;
      if (proj <= 0.4 || proj > 16) continue;
      const rayY = camera.position.y + fy0 * proj;
      const perp = Math.hypot(dx - fx0 * proj, dz - fz0 * proj);
      if (perp < 0.78 && rayY >= n.curWy && rayY <= n.curWy + 1.85) {
        hitNpc(n, fx0, fz0, 'crowbar');
        hitAny = true;
        break;
      }
    }
  }
  return hitAny;
}

export function triggerFootPrimaryAttack(): boolean {
  if (!RT.player.onFoot || RT.player.inDialogue || RT.player.knockdown || RT.isPaused) return false;
  if (RT.carriedProp) return throwCarriedProp();
  if (meleeCooldown > 0) return false;
  const activeWeap = getEquippedWeapon();
  if (activeWeap === 'shotgun') {
    const ammo = RT.story?.shotgunAmmo ?? 0;
    if (ammo <= 0) {
      meleeCooldown = 0.35;
      RT.sound?.playEmptyClick?.();
      RT.hooks.showToast('💥 Peluru Shotgun habis! Ganti ke Pistol [4] / Linggis [2] atau cari kotak peluru.');
      return false;
    }
    if (RT.story) RT.story.shotgunAmmo = Math.max(0, ammo - 1);
    meleeCooldown = 1.05;
    shotgunRecoilTimer = 0.42;
    shotgunMuzzleTimer = 0.11;
    meleeHitImpulse = 1.0;
    RT.sound?.playShotgunBlast?.();
    fireShotgunSpread(20);
    RT.hooks.updateStoryUI?.();
    return true;
  }
  if (activeWeap === 'pistol') {
    const ammo = RT.story?.pistolAmmo ?? 0;
    if (ammo <= 0) {
      meleeCooldown = 0.35;
      RT.sound?.playEmptyClick?.();
      RT.hooks.showToast('🔫 Peluru Pistol habis! Ganti ke Linggis [2] atau cari peluru cadangan.');
      return false;
    }
    if (RT.story) RT.story.pistolAmmo = Math.max(0, ammo - 1);
    meleeCooldown = 0.38;
    pistolRecoilTimer = 0.24;
    pistolMuzzleTimer = 0.08;
    meleeHitImpulse = 0.72;
    RT.sound?.playGunshot?.();
    const hitZmb = fireRaycastWeapon('firearm', 44, 38);
    if (!hitZmb) {
      // Allow pistol shots to also hit combat NPCs along sightline if no zombie was struck
      const yaw = RT.player.camYaw ?? RT.player.yaw;
      const pitch = RT.player.camPitch ?? RT.player.pitch ?? 0;
      const cp = Math.cos(pitch);
      const fx = -Math.sin(yaw) * cp, fy = Math.sin(pitch), fz = -Math.cos(yaw) * cp;
      const npcList: any[] = [...NPCS];
      const mbah = getOrInitMbahNpcActor();
      if (mbah) npcList.push(mbah);
      for (let i = 0; i < npcList.length; i++) {
        const n = npcList[i];
        if (!n || !n.group) continue;
        ensureNpcCombatFields(n);
        if (n.dead) continue;
        const dx = n.curWx - camera.position.x, dz = n.curWz - camera.position.z;
        const proj = dx * fx + dz * fz;
        if (proj <= 0.4 || proj > 26) continue;
        const rayY = camera.position.y + fy * proj;
        const perp = Math.hypot(dx - fx * proj, dz - fz * proj);
        if (perp < 0.52 && rayY >= n.curWy && rayY <= n.curWy + 1.85) {
          hitNpc(n, fx, fz, 'crowbar');
          break;
        }
      }
    }
    RT.hooks.updateStoryUI?.();
    return true;
  }

  const weapon = getEquippedMeleeWeapon();
  meleeSwingTimer = getMeleeSwingDuration(weapon);
  meleeCooldown = weapon === 'chainsaw' ? 0.70 : (weapon === 'crowbar' ? 0.50 : 0.30);
  meleeSwingHitApplied = false;
  meleeHitCombo = meleeCombo;
  meleeCombo = (meleeCombo + 1) % 2;
  RT.player.stamina = Math.max(0, (RT.player.stamina || 100) - (weapon === 'chainsaw' ? 11 : 7));
  if (weapon === 'chainsaw') {
    RT.sound?.playZombieHit?.('sharp');
  } else {
    RT.sound?.playNoiseTrap?.(true);
  }
  return true;
}

function applyMeleeHitCheck() {
  const weapon = getEquippedMeleeWeapon();
  const hasCrowbar = weapon === 'crowbar';
  const hasChainsaw = weapon === 'chainsaw';
  const range = hasChainsaw ? 2.85 : (hasCrowbar ? 2.70 : 2.20);
  const dmg = hasChainsaw ? 68 : (hasCrowbar ? 38 : 14);
  const dmgKind: WeaponDamageType = hasChainsaw ? 'sharp' : (hasCrowbar ? 'blunt' : 'fist');
  const fx = -Math.sin(RT.player.yaw);
  const fz = -Math.cos(RT.player.yaw);
  let struckSomething = false;

  let hitTarget: ZombieEntity | null = null;
  let bestD = range;
  for (let i = 0; i < activeZombies.length; i++) {
    const zmb = activeZombies[i];
    if (!zmb.alive) continue;
    const dx = zmb.x - RT.player.x;
    const dz = zmb.z - RT.player.z;
    const d = Math.hypot(dx, dz);
    if (d > range || d < 0.01) continue;
    const dot = (dx / d) * fx + (dz / d) * fz;
    if (dot > 0.28 && d < bestD) {
      bestD = d;
      hitTarget = zmb;
    }
  }
  if (hitTarget) {
    if (hitTarget.variant === 'mutant-korslet' && hitTarget.isOvercharged && hitTarget.stunTimer <= 0 && (hasCrowbar || hasChainsaw)) {
      // Metal weapon receives high-voltage counter-shock when hitting Overcharged Mutan Korslet!
      RT.sound?.playElectricShock?.();
      if (RT.story) RT.story.hp = Math.max(5, (RT.story.hp ?? 100) - 14);
      const kx = (RT.player.x - hitTarget.x) / (bestD || 1);
      const kz = (RT.player.z - hitTarget.z) / (bestD || 1);
      const [rx, rz] = resolveWalkBoxes(RT.player.x + kx * 1.15, RT.player.z + kz * 1.15, 0.42);
      RT.player.x = rx; RT.player.z = rz;
      document.getElementById('jumpscare-flash')?.classList.add('active');
      setTimeout(() => document.getElementById('jumpscare-flash')?.classList.remove('active'), 220);
      RT.hooks.showToast('⚡ KORSLETING! Mutan sedang Overcharge — senjata besi menyetrum balik! Tembak Pistol [4]!');
      RT.hooks.updateStoryUI?.();
      meleeHitImpulse = 1.0;
      return;
    }
    const hitY = hitTarget.y + (hitTarget.variant === 'crawler' ? 0.52 : (Math.random() < 0.55 ? 1.54 : 1.24));
    damageZombie(hitTarget, dmg, hitTarget.x, hitY, hitTarget.z, fx, fz, dmgKind);
    struckSomething = true;
  }

  // Also check living NPCs & Mbah Sari within melee strike arc (including knocked-down bodies!)
  const npcList: any[] = [...NPCS];
  const mbah = getOrInitMbahNpcActor();
  if (mbah) npcList.push(mbah);
  let hitNpcTarget: any = null;
  let bestNpcD = range + 0.25;
  for (let i = 0; i < npcList.length; i++) {
    const n = npcList[i];
    if (!n || !n.group) continue;
    ensureNpcCombatFields(n);
    if (n.dead) continue;
    const midOff = (n.fallAngle || 0) > 0.25 ? getNpcSpineWorldOffset(n, 0.85) : { x: 0, z: 0 };
    const dxF = n.curWx - RT.player.x, dzF = n.curWz - RT.player.z;
    const dxM = (n.curWx + midOff.x) - RT.player.x, dzM = (n.curWz + midOff.z) - RT.player.z;
    const dF = Math.hypot(dxF, dzF), dM = Math.hypot(dxM, dzM);
    const useMid = dM < dF;
    const dx = useMid ? dxM : dxF, dz = useMid ? dzM : dzF, d = useMid ? dM : dF;
    if (d > range + 0.25 || d < 0.01) continue;
    if (Math.abs(n.curWy - RT.player.y) > 2.2) continue;
    const dot = (dx / d) * fx + (dz / d) * fz;
    if (dot > 0.22 && d < bestNpcD) {
      bestNpcD = d;
      hitNpcTarget = n;
    }
  }
  if (hitNpcTarget) {
    const dx = hitNpcTarget.curWx - RT.player.x;
    const dz = hitNpcTarget.curWz - RT.player.z;
    const npcPowerKind = hasChainsaw || hasCrowbar ? 'crowbar' : 'fist';
    hitNpc(hitNpcTarget, dx, dz, npcPowerKind);
    struckSomething = true;
  }

  // Allow punching/crowbar hitting hunterPocong — knocks it back temporarily while keeping it hunting!
  const hpGhost: any = hunterPocong;
  if (hpGhost && hpGhost.active) {
    const gdx = hpGhost.x - RT.player.x;
    const gdz = hpGhost.z - RT.player.z;
    const gd = Math.hypot(gdx, gdz);
    if (gd <= range + 0.25 && gd > 0.01) {
      const dot = (gdx / gd) * fx + (gdz / gd) * fz;
      if (dot > 0.26) {
        const force = hasChainsaw ? 8.8 : (hasCrowbar ? 7.8 : 4.8);
        hpGhost.knockVx = (gdx / gd) * force;
        hpGhost.knockVz = (gdz / gd) * force;
        hpGhost.staggerTimer = hasChainsaw ? 0.80 : (hasCrowbar ? 0.65 : 0.42);
        hpGhost.state = 'chase';
        hpGhost.alertTimer = 0;
        hpGhost.targetX = RT.player.x;
        hpGhost.targetZ = RT.player.z;
        spawnBloodBurst(hpGhost.x, (hpGhost.y || RT.player.y) + 1.25, hpGhost.z, gdx, gdz, hasChainsaw || hasCrowbar ? 12 : 6, true);
        RT.sound?.playZombieHit?.(hasChainsaw ? 'sharp' : (hasCrowbar ? 'blunt' : 'fist'));
        RT.hooks.showToast('💥 Pocong terpental — dia tetap memburumu!');
        struckSomething = true;
      }
    }
  }

  if (struckSomething) {
    meleeHitImpulse = 1.0;
  }
}

export function updateCombatZombies(dt: number, clockTime: number) {
  if (meleeHitImpulse > 0 && dt > 0) meleeHitImpulse = Math.max(0, meleeHitImpulse - dt * 4.5);
  if (meleeCooldown > 0 && dt > 0) meleeCooldown = Math.max(0, meleeCooldown - dt);
  if (pistolRecoilTimer > 0 && dt > 0) pistolRecoilTimer = Math.max(0, pistolRecoilTimer - dt);
  if (pistolMuzzleTimer > 0 && dt > 0) pistolMuzzleTimer = Math.max(0, pistolMuzzleTimer - dt);
  if (shotgunRecoilTimer > 0 && dt > 0) shotgunRecoilTimer = Math.max(0, shotgunRecoilTimer - dt);
  if (shotgunMuzzleTimer > 0 && dt > 0) shotgunMuzzleTimer = Math.max(0, shotgunMuzzleTimer - dt);
  if (meleeSwingTimer > 0 && dt > 0) {
    meleeSwingTimer = Math.max(0, meleeSwingTimer - dt);
    const dur = getMeleeSwingDuration(getEquippedMeleeWeapon());
    if (!meleeSwingHitApplied && meleeSwingTimer <= dur * 0.62) {
      meleeSwingHitApplied = true;
      applyMeleeHitCheck();
    }
  }

  // Update knocked-down / getting-up NPCs, Mbah Sari, & dropped NPC keys/items
  if (dt > 0) {
    for (let i = 0; i < NPCS.length; i++) {
      updateSingleNpcCombat(NPCS[i], dt, clockTime);
    }
    const mbah = getOrInitMbahNpcActor();
    if (mbah) updateSingleNpcCombat(mbah, dt, clockTime);
    for (let i = droppedNpcPickups.length - 1; i >= 0; i--) {
      const dp = droppedNpcPickups[i];
      if (dp.sectorTag && dp.sectorTag !== RT.activeOuterSectorKey) {
        scene.remove(dp.mesh);
        droppedNpcPickups.splice(i, 1);
        continue;
      }
      if (!dp.collected) {
        dp.spinGroup.position.y = 0.36 + Math.sin(clockTime * 3.0 + i) * 0.045;
        dp.spinGroup.rotation.y = clockTime * 1.45;
      }
    }
  }

  // Update Aim Reticle & 3D Throw Trajectory Preview on foot
  const retEl = document.getElementById('aim-reticle');
  const retLblEl = document.getElementById('aim-reticle-label');
  const showAimHud = RT.player.onFoot && !RT.player.inDialogue && !RT.player.knockdown && !RT.isPaused && RT.gameStarted;
  let aimLockedZombie = false;
  let aimTargetDist = 999;

  if (showAimHud) {
    const yaw = RT.player.camYaw ?? RT.player.yaw;
    const pitch = RT.player.camPitch ?? RT.player.pitch ?? 0;
    const cp = Math.cos(pitch);
    const fx = -Math.sin(yaw) * cp, fy = Math.sin(pitch), fz = -Math.cos(yaw) * cp;

    // 1. Parabolic throw trajectory preview when carrying an object
    if (RT.carriedProp) {
      ensureThrowPreview();
      if (throwArcGroup && throwArcLine && throwTargetRing && throwArcMat && throwRingMat) {
        const speed = 20.5;
        let px = camera.position.x + fx * 0.85;
        let py = camera.position.y - 0.14 + fy * 0.5;
        let pz = camera.position.z + fz * 0.85;
        let pvx = fx * speed, pvy = fy * speed + 3.8, pvz = fz * speed;
        const posAttr = throwArcLine.geometry.getAttribute('position') as THREE.BufferAttribute;
        let endIdx = ARC_STEPS;
        let hitZ = false;
        let ringY = py;
        const stepDt = 0.052;

        posAttr.setXYZ(0, px, py, pz);
        for (let s = 1; s <= ARC_STEPS; s++) {
          pvy -= 17.0 * stepDt;
          px += pvx * stepDt; py += pvy * stepDt; pz += pvz * stepDt;
          posAttr.setXYZ(s, px, py, pz);

          for (let zi = 0; zi < activeZombies.length; zi++) {
            const zmb = activeZombies[zi];
            if (!zmb.alive) continue;
            if (Math.hypot(px - zmb.x, pz - zmb.z) < 0.88 && py >= zmb.y + 0.12 && py <= zmb.y + zmb.totalHeight) {
              hitZ = true; aimLockedZombie = true;
              aimTargetDist = Math.hypot(zmb.x - RT.player.x, zmb.z - RT.player.z);
              ringY = Math.max(zmb.y + 0.06, py);
              endIdx = s;
              break;
            }
          }
          if (hitZ) break;
          const gy = resolveGroundY(px, pz, py);
          if (py <= gy) {
            py = gy + 0.05; ringY = py;
            posAttr.setXYZ(s, px, py, pz);
            endIdx = s;
            break;
          }
          ringY = py;
        }
        posAttr.needsUpdate = true;
        throwArcLine.geometry.setDrawRange(0, endIdx + 1);
        throwTargetRing.position.set(px, ringY, pz);
        const colHex = hitZ ? 0xef4444 : 0xfbbf24;
        throwArcMat.color.setHex(colHex);
        throwRingMat.color.setHex(colHex);
        throwArcGroup.visible = true;
      }
    } else if (throwArcGroup) {
      throwArcGroup.visible = false;
    }

    // 2. Raycast check for melee / future weapon target highlight (Zombies + NPCs)
    let aimLockedNpc = false;
    if (!aimLockedZombie) {
      for (let zi = 0; zi < activeZombies.length; zi++) {
        const zmb = activeZombies[zi];
        if (!zmb.alive) continue;
        const dx = zmb.x - camera.position.x, dz = zmb.z - camera.position.z;
        const proj = dx * fx + dz * fz;
        if (proj <= 0.3 || proj > 30) continue;
        const rayY = camera.position.y + fy * proj;
        const perp = Math.hypot(dx - fx * proj, dz - fz * proj);
        if (perp < 0.62 && rayY >= zmb.y && rayY <= zmb.y + zmb.totalHeight) {
          aimLockedZombie = true;
          aimTargetDist = proj;
          break;
        }
      }
      if (!aimLockedZombie) {
        const npcScan: any[] = [...NPCS];
        const mbah = getOrInitMbahNpcActor();
        if (mbah) npcScan.push(mbah);
        for (let ni = 0; ni < npcScan.length; ni++) {
          const n = npcScan[ni];
          if (!n || !n.group) continue;
          ensureNpcCombatFields(n);
          if (n.dead) continue;
          const midOff = (n.fallAngle || 0) > 0.25 ? getNpcSpineWorldOffset(n, 0.85) : { x: 0, z: 0 };
          const dx = (n.curWx + midOff.x) - camera.position.x, dz = (n.curWz + midOff.z) - camera.position.z;
          const proj = dx * fx + dz * fz;
          if (proj <= 0.3 || proj > (RT.story?.hasCrowbar ? 3.2 : 2.6)) continue;
          const rayY = camera.position.y + fy * proj;
          const perp = Math.hypot(dx - fx * proj, dz - fz * proj);
          const maxH = (n.fallAngle || 0) > 0.25 ? 0.65 : 1.78;
          if (perp < 0.56 && rayY >= n.curWy && rayY <= n.curWy + maxH) {
            aimLockedNpc = true;
            aimTargetDist = proj;
            break;
          }
        }
      }
    }

    const activeWeap = getEquippedWeapon();
    const isPistol = activeWeap === 'pistol';
    const isShotgun = activeWeap === 'shotgun';
    const meleeMaxReach = activeWeap === 'chainsaw' ? 2.85 : (activeWeap === 'crowbar' ? 2.75 : 2.25);
    if (retEl) {
      retEl.classList.add('active');
      retEl.classList.toggle('locked', aimLockedZombie || aimLockedNpc);
      retEl.classList.toggle('carrying', !!RT.carriedProp);
      if (retLblEl) {
        if (RT.carriedProp) {
          retLblEl.textContent = aimLockedZombie ? `🎯 BIDIK TARGET (${aimTargetDist.toFixed(1)}m) • Klik Kiri Lempar!` : '📦 Klik Kiri: Lempar ke Lingkaran';
        } else if (isShotgun) {
          const sCnt = RT.story?.shotgunAmmo ?? 0;
          retLblEl.textContent = aimLockedZombie
            ? `💥 TEMBAK SHOTGUN (${aimTargetDist.toFixed(1)}m • Shell: ${sCnt})`
            : `💥 SHOTGUN SIAP (Shell: ${sCnt})`;
        } else if (isPistol) {
          const ammoCnt = RT.story?.pistolAmmo ?? 0;
          retLblEl.textContent = aimLockedZombie
            ? `🔫 TEMBAK TARGET (${aimTargetDist.toFixed(1)}m • Peluru: ${ammoCnt})`
            : `🔫 PISTOL SIAP (Peluru: ${ammoCnt})`;
        } else if (aimLockedZombie && aimTargetDist <= meleeMaxReach) {
          retLblEl.textContent = activeWeap === 'chainsaw'
            ? '🪚 JANGKAUAN GERGAJI • Klik Kiri Tebas!'
            : (activeWeap === 'crowbar' ? '🎯 JANGKAUAN LINGGIS • Klik Kiri Hantam!' : '🎯 JANGKAUAN DEKAT • Klik Kiri Pukul!');
        } else if (aimLockedNpc) {
          retLblEl.textContent = activeWeap === 'chainsaw'
            ? '🪚 Klik Kiri: Ayun Gergaji'
            : (activeWeap === 'crowbar' ? '💢 Klik Kiri: Ayun Linggis' : '✊ Klik Kiri: Pukul');
        } else if (aimLockedZombie) {
          retLblEl.textContent = `🎯 TARGET (${aimTargetDist.toFixed(1)}m)`;
        } else {
          retLblEl.textContent = '';
        }
      }
    }
  } else {
    if (throwArcGroup) throwArcGroup.visible = false;
    if (retEl) retEl.classList.remove('active', 'locked', 'carrying');
  }

  for (let i = thrownProjectiles.length - 1; i >= 0; i--) {
    const pr = thrownProjectiles[i];
    pr.life -= dt;
    pr.vy -= 17.0 * dt;
    pr.wx += pr.vx * dt;
    pr.wy += pr.vy * dt;
    pr.wz += pr.vz * dt;
    const p = pr.prop;
    if (p.mesh) {
      placePropMeshAtWorld(p, pr.wx, pr.wy + 0.30, pr.wz);
      p.mesh.rotation.x += pr.spinX * dt;
      p.mesh.rotation.z += pr.spinZ * dt;
    }

    if (!pr.hitZombie) {
      for (let zi = 0; zi < activeZombies.length; zi++) {
        const zmb = activeZombies[zi];
        if (!zmb.alive) continue;
        const dH = Math.hypot(pr.wx - zmb.x, pr.wz - zmb.z);
        if (dH < 0.92 && pr.wy >= zmb.y + 0.15 && pr.wy <= zmb.y + zmb.totalHeight) {
          pr.hitZombie = true;
          const baseDmg = (p.kind === 'barrel' || p.canRoll) ? 24 : 18;
          damageZombie(zmb, baseDmg, pr.wx, pr.wy, pr.wz, pr.vx, pr.vz, 'thrown');
          pr.vx *= -0.28; pr.vz *= -0.28; pr.vy = 2.2;
          break;
        }
      }
      if (!pr.hitZombie) {
        const npcScan: any[] = [...NPCS];
        const mbah = getOrInitMbahNpcActor();
        if (mbah) npcScan.push(mbah);
        for (let ni = 0; ni < npcScan.length; ni++) {
          const n = npcScan[ni];
          if (!n || !n.group) continue;
          ensureNpcCombatFields(n);
          if (n.dead) continue;
          const dH = Math.hypot(pr.wx - n.curWx, pr.wz - n.curWz);
          if (dH < 0.82 && pr.wy >= n.curWy + 0.10 && pr.wy <= n.curWy + 1.85) {
            pr.hitZombie = true;
            hitNpc(n, pr.vx, pr.vz, 'thrown');
            pr.vx *= -0.28; pr.vz *= -0.28; pr.vy = 2.2;
            break;
          }
        }
      }
      if (!pr.hitZombie) {
        const hpGhost: any = hunterPocong;
        if (hpGhost && hpGhost.active) {
          const dG = Math.hypot(pr.wx - hpGhost.x, pr.wz - hpGhost.z);
          if (dG < 0.92 && pr.wy >= (hpGhost.y || RT.player.y) + 0.1 && pr.wy <= (hpGhost.y || RT.player.y) + 2.0) {
            pr.hitZombie = true;
            const dLen = Math.hypot(pr.vx, pr.vz) || 1;
            hpGhost.knockVx = (pr.vx / dLen) * 6.8;
            hpGhost.knockVz = (pr.vz / dLen) * 6.8;
            hpGhost.staggerTimer = 0.65;
            hpGhost.state = 'chase';
            hpGhost.alertTimer = 0;
            spawnBloodBurst(pr.wx, pr.wy, pr.wz, pr.vx, pr.vz, 10, true);
            RT.sound?.playZombieHit?.('thrown');
            pr.vx *= -0.28; pr.vz *= -0.28; pr.vy = 2.2;
          }
        }
      }
    }

    const pRad = p.halfR || 0.36;
    const resCirc = resolveCircleObstacles(pr.wx, pr.wz, pRad);
    pr.wx = resCirc.x; pr.wz = resCirc.z;
    const [rwx, rwz] = resolveWalkBoxes(pr.wx, pr.wz, pRad, false, pr.wy);
    let hitBarrier = Math.hypot(rwx - pr.wx, rwz - pr.wz) > 0.02;
    pr.wx = rwx; pr.wz = rwz;
    if (RT.activeSectorWalkResolveFn) {
      const [sdx, sdz] = RT.activeSectorWalkResolveFn(pr.wx, pr.wz, pr.wy, pRad);
      if (Math.hypot(sdx - pr.wx, sdz - pr.wz) > 0.02) hitBarrier = true;
      pr.wx = sdx; pr.wz = sdz;
    }
    if (hitBarrier) {
      pr.vx *= -0.25; pr.vz *= -0.25;
    }
    const gy = resolveGroundY(pr.wx, pr.wz, pr.wy);
    if (pr.wy <= gy + 0.03 || pr.life <= 0) {
      settlePropAtWorld(p, pr.wx, gy, pr.wz, pr.vx, pr.vz);
      RT.sound?.playNoiseTrap?.(false);
      thrownProjectiles.splice(i, 1);
    }
  }

  hitFx?.update(dt);
  for (let i = bloodDroplets.length - 1; i >= 0; i--) {
    const bd = bloodDroplets[i];
    bd.life -= dt;
    bd.vy -= 15.5 * dt;
    bd.mesh.position.x += bd.vx * dt;
    bd.mesh.position.y += bd.vy * dt;
    bd.mesh.position.z += bd.vz * dt;
    bd.mesh.lookAt(
      bd.mesh.position.x + bd.vx,
      bd.mesh.position.y + bd.vy,
      bd.mesh.position.z + bd.vz
    );
    const gy = resolveGroundY(bd.mesh.position.x, bd.mesh.position.z, bd.mesh.position.y);
    if (bd.mesh.position.y <= gy + 0.02 || bd.life <= 0) {
      if (bd.canDecal && bd.mesh.position.y <= gy + 0.12) {
        spawnGroundBloodDecal(bd.mesh.position.x, gy, bd.mesh.position.z, 0.34 + bd.baseScale * 0.24);
      }
      scene.remove(bd.mesh);
      bloodDroplets.splice(i, 1);
    }
  }
  for (let i = bloodMists.length - 1; i >= 0; i--) {
    const bm = bloodMists[i];
    bm.age += dt;
    const t = Math.min(1, bm.age / bm.maxAge);
    bm.sprite.position.x += bm.vx * dt;
    bm.sprite.position.y += bm.vy * dt;
    bm.sprite.position.z += bm.vz * dt;
    const sc = bm.startScale + (bm.endScale - bm.startScale) * (1 - (1 - t) * (1 - t));
    bm.sprite.scale.set(sc, sc, 1);
    bm.mat.opacity = 0.65 * (1 - t) * (1 - t);
    if (bm.age >= bm.maxAge) {
      scene.remove(bm.sprite);
      bm.mat.dispose();
      bloodMists.splice(i, 1);
    }
  }
  for (let i = bloodDecals.length - 1; i >= 0; i--) {
    const dc = bloodDecals[i];
    dc.age += dt;
    if (dc.age > dc.maxAge - 3.0) {
      const fade = Math.max(0, (dc.maxAge - dc.age) / 3.0);
      dc.mat.opacity = dc.baseOpacity * fade;
    }
    if (dc.age >= dc.maxAge) {
      scene.remove(dc.mesh);
      dc.mat.dispose();
      bloodDecals.splice(i, 1);
    }
  }

  let peakDanger = 0;
  for (let i = activeZombies.length - 1; i >= 0; i--) {
    const zmb = activeZombies[i];

    // Integrate knockback & airborne flight (applies both while staggered and after fatal car launch!)
    const baseG = resolveGroundY(zmb.x, zmb.z, zmb.y);
    const airborne = zmb.y > baseG + 0.03 || zmb.knockVy > 0.05;
    if (dt > 0 && (Math.hypot(zmb.knockVx, zmb.knockVz) > 0.08 || airborne)) {
      const nkx = zmb.x + zmb.knockVx * dt;
      const nkz = zmb.z + zmb.knockVz * dt;
      const [rkx, rkz] = resolveZombieStaticAndProps(nkx, nkz, zmb.y, 0.40);
      const kbCarOut = pushOutsideCarOBB(rkx, rkz, RT.car.x, RT.car.z, RT.car.heading, 0.56);
      zmb.x = kbCarOut.x; zmb.z = kbCarOut.z;

      const curG = resolveGroundY(zmb.x, zmb.z, zmb.y);
      if (zmb.y > curG + 0.02 || zmb.knockVy > 0) {
        zmb.y += zmb.knockVy * dt;
        zmb.knockVy -= 18.0 * dt;
        if (zmb.y <= curG) {
          zmb.y = curG;
          zmb.knockVy = 0;
        }
      }
      const drag = Math.exp(-dt * (airborne ? 1.8 : 7.5));
      zmb.knockVx *= drag; zmb.knockVz *= drag;
    }

    if (!zmb.alive) {
      // Corpses persist permanently on the ground and rest cleanly on top of slopes!
      zmb.deadTimer += dt;
      const fallT = Math.min(1, zmb.deadTimer / 0.52);
      const backX = zmb.x - Math.sin(zmb.yaw) * 0.85;
      const backZ = zmb.z - Math.cos(zmb.yaw) * 0.85;
      const corpseGround = Math.max(resolveGroundY(zmb.x, zmb.z, zmb.y), resolveGroundY(backX, backZ, zmb.y));
      if (zmb.y <= corpseGround + 0.04) zmb.y = corpseGround;
      zmb.group.rotation.x = -fallT * (Math.PI * 0.48);
      zmb.group.position.set(zmb.x, zmb.y + fallT * 0.24, zmb.z);
      updateZombieGroundShadow(zmb, corpseGround);
      continue;
    }

    if (zmb.attackCooldown > 0) zmb.attackCooldown = Math.max(0, zmb.attackCooldown - dt);
    if (zmb.staggerTimer > 0) zmb.staggerTimer = Math.max(0, zmb.staggerTimer - dt);
    if (zmb.stunTimer > 0) {
      zmb.stunTimer = Math.max(0, zmb.stunTimer - dt);
      if (zmb.stunTimer <= 0) zmb.group.userData.stunned = false;
    }
    if (zmb.variant === 'mutant-korslet') {
      if (zmb.stunTimer > 0) {
        zmb.isOvercharged = false;
      } else {
        zmb.overchargeTimer += dt;
        const cycle = zmb.overchargeTimer % 6.6;
        const nextOver = cycle >= 4.0;
        if (nextOver && !zmb.isOvercharged && Math.hypot(RT.player.x - zmb.x, RT.player.z - zmb.z) < 22) {
          RT.sound?.playElectricShock?.();
        }
        zmb.isOvercharged = nextOver;
      }
      zmb.group.userData.overcharged = zmb.isOvercharged;
      zmb.group.userData.stunned = zmb.stunTimer > 0;
    }

    const inCar = !RT.player.onFoot;
    const tgtX = inCar ? RT.car.x : RT.player.x;
    const tgtY = inCar ? RT.car.y : RT.player.y;
    const tgtZ = inCar ? RT.car.z : RT.player.z;
    const dist = Math.hypot(tgtX - zmb.x, tgtZ - zmb.z);
    updateZombieHpBar(zmb);

    if (dist < 28 && zmb.variant !== 'human-villain') {
      peakDanger = Math.max(peakDanger, Math.max(0, 1 - dist / 24));
      zmb.groanTimer -= dt;
      if (zmb.groanTimer <= 0) {
        zmb.groanTimer = 2.4 + Math.random() * 1.8;
        RT.sound?.playZombieGroan?.(Math.max(0.15, 1 - dist / 24));
      }
    } else if (dist < 26 && zmb.variant === 'human-villain') {
      peakDanger = Math.max(peakDanger, Math.max(0, 0.78 * (1 - dist / 24)));
    }

    if (zmb.staggerTimer > 0) {
      updateZombieHpBar(zmb);
      if (!airborne) zmb.y = resolveGroundY(zmb.x, zmb.z, zmb.y);
      if (zmb.variant !== 'crawler') {
        zmb.torsoPivot.rotation.x = -0.34 * Math.min(1, zmb.staggerTimer / 0.65);
        zmb.torsoPivot.rotation.z = Math.sin(clockTime * 22) * 0.14;
        zmb.headPivot.rotation.x = -0.25;
      } else {
        zmb.torsoPivot.rotation.z = Math.sin(clockTime * 24) * 0.22;
      }
      zmb.group.position.set(zmb.x, zmb.y, zmb.z);
      updateZombieGroundShadow(zmb, resolveGroundY(zmb.x, zmb.z, zmb.y));
      continue;
    }

    if (inCar && dist > zmb.aggroRange) {
      zmb.y = resolveGroundY(zmb.x, zmb.z, zmb.y);
      zmb.group.position.set(zmb.x, zmb.y, zmb.z);
      updateZombieGroundShadow(zmb, zmb.y);
      continue;
    }

    // Special stealth & patrol logic for The Watcher ('watcher'): detects flashlight & sprinting noise!
    let chaseTgtX = tgtX;
    let chaseTgtZ = tgtZ;
    let isPatrolling = false;
    if (zmb.navGraph && zmb.navGraph.length > 0 && !inCar) {
      const nextNd = pickNavGraphStep(zmb.navGraph, zmb.x, zmb.y, zmb.z, tgtX, tgtY, tgtZ);
      if (nextNd) {
        chaseTgtX = nextNd.x;
        chaseTgtZ = nextNd.z;
      }
    }
    if (zmb.variant === 'watcher') {
      if (zmb.watcherScreamCd > 0) zmb.watcherScreamCd = Math.max(0, zmb.watcherScreamCd - dt);
      if (!inCar) {
        const isHiddenInSpot = HIDING_SPOTS.some((hs: any) => Math.hypot(RT.player.x - hs.x, RT.player.z - hs.z) <= (hs.r || 2.4));
        const flashOn = !!RT.player.flashlightOn;
        const sprinting = !!(RT.keys?.ShiftLeft || RT.keys?.ShiftRight);
        const crouching = !!RT.player.crouching;
        let detectRate = -0.65;
        if (isHiddenInSpot && !flashOn && dist > 2.4) {
          detectRate = -1.4;
        } else if (dist < 3.6) {
          detectRate = 2.4;
        } else if (flashOn && dist < 24.5) {
          detectRate = 1.65;
        } else if (sprinting && dist < 15.5) {
          detectRate = 1.35;
        } else if (!crouching && dist < 9.5) {
          detectRate = 0.65;
        }
        zmb.watcherAlertLevel = Math.max(0, Math.min(1, zmb.watcherAlertLevel + detectRate * dt));
        if (zmb.watcherAlertLevel >= 1 && !zmb.watcherAlerted) {
          zmb.watcherAlerted = true;
          if (zmb.watcherScreamCd <= 0) {
            zmb.watcherScreamCd = 7.5;
            RT.story.sanity = Math.max(10, (RT.story.sanity ?? 100) - 8);
            RT.sound?.playCaughtScare?.();
            RT.hooks.showToast('👁️ THE WATCHER MENGUNCI POSISIMU! Matikan Senter [L] & Sembunyi!');
            RT.hooks.showSubtitle('The Watcher Meraung!', '"KREEAAAKK!! Mutan bermata banyak itu mendeteksi cahayamu! Matikan senter [L], jongkok [C], atau berlindung ke Pendopo/Cungkup!"', null, 5.2);
            // Rally nearby Swamp Crawlers within 26 m
            for (let oi = 0; oi < activeZombies.length; oi++) {
              const oz = activeZombies[oi];
              if (oz.alive && oz.variant === 'crawler' && Math.hypot(oz.x - zmb.x, oz.z - zmb.z) < 28) {
                oz.aggroRange = Math.max(oz.aggroRange, 42);
              }
            }
            RT.hooks.updateStoryUI?.();
          }
        } else if (zmb.watcherAlertLevel <= 0.05 && zmb.watcherAlerted && dist > 12) {
          zmb.watcherAlerted = false;
        }
      } else if (dist > 14) {
        zmb.watcherAlerted = false;
        zmb.watcherAlertLevel = Math.max(0, zmb.watcherAlertLevel - dt * 0.6);
      }

      if (!zmb.watcherAlerted && zmb.patrolPoints && zmb.patrolPoints.length > 0) {
        isPatrolling = true;
        const wp = zmb.patrolPoints[zmb.patrolIdx % zmb.patrolPoints.length];
        if (Math.hypot(wp.x - zmb.x, wp.z - zmb.z) < 1.6) {
          zmb.patrolIdx = (zmb.patrolIdx + 1) % zmb.patrolPoints.length;
        }
        const curWp = zmb.patrolPoints[zmb.patrolIdx % zmb.patrolPoints.length];
        chaseTgtX = curWp.x;
        chaseTgtZ = curWp.z;
      }
    }

    if (inCar && dist < 2.85) {
      // Keep zombie positioned flush outside the car OBB rather than inside the hood/doors
      const pushOut = pushOutsideCarOBB(zmb.x, zmb.z, RT.car.x, RT.car.z, RT.car.heading, 0.46);
      zmb.x = pushOut.x; zmb.z = pushOut.z;
      if (!airborne) zmb.y = resolveGroundY(zmb.x, zmb.z, zmb.y);
      const faceYaw = Math.atan2(RT.car.x - zmb.x, RT.car.z - zmb.z);
      zmb.yaw = faceYaw;
      zmb.group.rotation.y = faceYaw;
      zmb.bangCarTimer -= dt;
      zmb.onCustomUpdate?.(dt, clockTime, false);
      const slamWave = Math.max(0, Math.sin(clockTime * 9.5));
      zmb.torsoPivot.rotation.x = 0.25 + slamWave * 0.42;
      zmb.headPivot.rotation.x = 0.20 + slamWave * 0.28;
      if (zmb.chainTail) zmb.chainTail.rotation.z = Math.sin(clockTime * 16) * 0.35;
      if (zmb.armL) zmb.armL.rotation.x = -0.75 + slamWave * 0.38;
      if (zmb.armR) zmb.armR.rotation.x = -0.85 - slamWave * 0.55;
      peakDanger = Math.max(peakDanger, 0.92);

      if (zmb.bangCarTimer <= 0) {
        zmb.bangCarTimer = 0.85 + Math.random() * 0.35;
        RT.car.shakeIntensity = Math.max(RT.car.shakeIntensity || 0, 0.095);
        RT.car.pitchKick = (RT.car.pitchKick || 0) + (Math.random() < 0.5 ? 0.036 : -0.028);
        const pushAway = 1.6;
        const dx = zmb.x - RT.car.x, dz = zmb.z - RT.car.z, dl = Math.hypot(dx, dz) || 1;
        RT.car.knockVx = (RT.car.knockVx || 0) - (dx / dl) * pushAway;
        RT.car.knockVz = (RT.car.knockVz || 0) - (dz / dl) * pushAway;
        RT.story.sanity = Math.max(8, (RT.story.sanity ?? 100) - 3.2);
        RT.sound?.playZombieCarBang?.();
        if (clockTime - zmb.lastCarWarnAt > 5.0) {
          zmb.lastCarWarnAt = clockTime;
          RT.hooks.showSubtitle('Suara Gedoran Keras!', '"BRAK!! Zombie menggedor pintu mobilmu — cepat tancap gas atau keluar hadapi!"', null, 4.4);
        }
      }
      zmb.group.position.set(zmb.x, zmb.y, zmb.z);
      updateZombieGroundShadow(zmb, zmb.y);
      continue;
    }

    const isCrawler = zmb.variant === 'crawler';
    const isWatcher = zmb.variant === 'watcher';
    const isBrute = zmb.variant === 'brute';
    const isVillain = zmb.variant === 'human-villain';
    const isKorslet = zmb.variant === 'mutant-korslet';

    zmb.limpPhase += dt * (isCrawler ? 8.2 : (isVillain ? 7.0 : (isBrute ? 4.4 : 5.8))) * zmb.speedMult;
    const gaitPush = (isCrawler || isVillain)
      ? (0.88 + Math.max(0, Math.sin(zmb.limpPhase)) * 0.30)
      : (0.72 + Math.max(0, Math.sin(zmb.limpPhase)) * 0.52);
    const baseSpd = isVillain ? 4.10 : (isKorslet ? (zmb.isOvercharged ? 4.05 : 3.35) : (isWatcher ? (isPatrolling ? 1.85 : 4.25) : (isCrawler ? 3.72 : (isBrute ? 2.75 : 3.25))));
    const speedBurst = baseSpd * gaitPush * zmb.speedMult;
    const moveDist = Math.hypot(chaseTgtX - zmb.x, chaseTgtZ - zmb.z);
    if (moveDist > 0.1) {
      const steered = stepChaseWithObstacleAvoidance(zmb.x, zmb.z, zmb.y, chaseTgtX, chaseTgtZ, speedBurst, dt, isBrute ? 0.52 : 0.40, zmb, true);
      zmb.x = steered.x;
      zmb.z = steered.z;
      const moveYaw = steered.yaw;
      const diffY = wrapWorldAngle(moveYaw - zmb.yaw);
      zmb.yaw = wrapWorldAngle(zmb.yaw + diffY * Math.min(1, dt * 10));
      zmb.group.rotation.y = zmb.yaw;

      // Keep zombie solid outside player body (car OBB is handled inside steering)
      if (!inCar) {
        const minSep = isBrute ? 1.05 : 0.88;
        const dp = Math.hypot(zmb.x - RT.player.x, zmb.z - RT.player.z);
        if (dp < minSep && dp > 1e-4) {
          zmb.x = RT.player.x + ((zmb.x - RT.player.x) / dp) * minSep;
          zmb.z = RT.player.z + ((zmb.z - RT.player.z) / dp) * minSep;
        }
      }
    }

    zmb.y = resolveGroundY(zmb.x, zmb.z, zmb.y);
    let hipDrop = 0;
    if (zmb.humanoidRig && zmb.animPreset) {
      // Modern HumanoidRig variants handle hip bobbing & knee/elbow bending inside animateEntity via onCustomUpdate
      zmb.onCustomUpdate?.(dt, clockTime, true);
    } else {
      const ph = zmb.limpPhase;
      const swingL = Math.sin(ph);
      const liftL = Math.max(0, -Math.cos(ph));
      const swingR = Math.sin(ph + Math.PI * 0.86);
      const liftR = Math.max(0, -Math.cos(ph + Math.PI * 0.86));
      if (!isCrawler) {
        zmb.legL.rotation.x = -swingL * 0.48;
        zmb.legR.rotation.x = -swingR * 0.30 + 0.08;
        zmb.legR.rotation.z = -0.05;
        if (zmb.kneeL) zmb.kneeL.rotation.x = 0.14 + liftL * 0.62;
        if (zmb.kneeR) zmb.kneeR.rotation.x = 0.20 + liftR * 0.34;
        zmb.torsoPivot.rotation.y = swingL * 0.14;
        zmb.torsoPivot.rotation.z = -swingL * 0.075 + 0.05;
        zmb.torsoPivot.rotation.x = (isBrute ? 0.24 : 0.16) + Math.max(0, swingR) * 0.07;
        if (!isWatcher) {
          zmb.headPivot.rotation.y = -swingL * 0.09;
          zmb.headPivot.rotation.z = swingL * 0.06;
          zmb.headPivot.rotation.x = -0.10 + Math.sin(ph * 2) * 0.03;
        }
        if (zmb.chainTail) zmb.chainTail.rotation.z = swingL * 0.22;
        if (zmb.armL && !isWatcher && !isVillain) zmb.armL.rotation.x = -0.75 + swingL * 0.20;
        if (zmb.armR && !isWatcher && !isBrute && !isVillain) zmb.armR.rotation.x = -0.85 + Math.cos(ph) * 0.10;
        hipDrop = Math.max(0, swingR) * -0.032;
      }
      zmb.onCustomUpdate?.(dt, clockTime, true);
    }
    zmb.group.position.set(zmb.x, zmb.y + hipDrop, zmb.z);
    updateZombieGroundShadow(zmb, zmb.y);

    const strikeRange = isBrute ? 1.48 : (isVillain ? 1.32 : 1.18);
    const canStrikePlayer = !isWatcher || zmb.watcherAlerted || dist < 1.35;
    if (!inCar && canStrikePlayer && dist < strikeRange && zmb.attackCooldown <= 0 && !RT.player.inDialogue && !RT.player.knockdown && (RT.player.ghostGraceTimer || 0) <= 0) {
      zmb.attackCooldown = isBrute ? 2.6 : (isVillain ? 1.85 : 2.4);
      zmb.group.userData.isAttacking = true;
      RT.story.caughtCount = (RT.story.caughtCount || 0) + 1;
      const dmgHit = isBrute ? 32 : (isKorslet && zmb.isOvercharged ? 28 : (isCrawler || isVillain ? 20 : 24));
      RT.story.hp = Math.max(0, (RT.story.hp ?? 100) - dmgHit);
      RT.story.sanity = Math.max(10, (RT.story.sanity ?? 100) - (isBrute ? 22 : (isVillain ? 12 : 18)));
      if (isKorslet && zmb.isOvercharged) RT.sound?.playElectricShock?.();
      else RT.sound?.playCaughtScare?.();
      document.getElementById('jumpscare-flash')?.classList.add('active');
      const kx = (RT.player.x - zmb.x) / (dist || 1);
      const kz = (RT.player.z - zmb.z) / (dist || 1);
      if (RT.story.hp <= 0) {
        RT.player.caughtTimer = 1.35;
        RT.hooks.showSubtitle('Pengemudi', '"TIDAKKKK—!!"', null, 1.5);
      } else {
        RT.player.knockdown = true;
        RT.player.knockdownTimer = 0;
        const kbPower = isBrute ? 7.2 : 5.2;
        RT.player.knockbackVx = kx * kbPower;
        RT.player.knockbackVz = kz * kbPower;
        RT.player.knockRoll = (Math.random() < 0.5 ? 1 : -1) * (isBrute ? 0.44 : 0.34);
        RT.player.pitch = -0.12;
        RT.player.ghostGraceTimer = 4.2;
        RT.player.caughtTimer = 0.38;
        zmb.staggerTimer = 1.3;
        RT.hooks.showSubtitle('Pengemudi', isBrute
          ? '"AARGH—! Hantaman Jagal Tanah itu keras sekali! Lempar peti dulu biar dia sempoyongan!"'
          : (isVillain
            ? '"AARGH—! Kunci pipanya keras sekali! Bangkit dan habisi dia!"'
            : (isKorslet
              ? '"AARGH—! Sengatan listrik Mutan Korslet! Pancing ke genangan kabel atau tembak dengan Pistol [4]!"'
              : '"AARGH—! Dia menghantamku sampai jatuh! Cepat bangkit & balas pukul atau lempar benda!"')), null, 4.4);
        RT.hooks.updateStoryUI();
      }
    }
  }
  lastZombieDanger = peakDanger;
}
