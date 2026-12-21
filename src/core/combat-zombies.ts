import * as THREE from 'three';
import { RT } from './runtime';
import { camera, computeWorldTerrainHeight, queryNearestRoad, scene, skyUniforms } from './world-data-audio';
import {
  colonialProps,
  resolveCircleObstacles,
  resolveWalkBoxes,
  sampleVisualTerrainSurfaceY
} from './world-geometry';
import { createZombieRig } from '../assets/enemies/registry';
import { attachWoundDecal } from '../assets/enemies/zombie-wounds';
import type {
  WeaponDamageType,
  ZombieSpawnOptions,
  ZombieVisualRig
} from '../assets/enemies/zombie-types';

export type { WeaponDamageType, ZombieSpawnOptions, ZombieVisualRig };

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
}

export const activeZombies: ZombieEntity[] = [];
const thrownProjectiles: ThrownProjectile[] = [];
const bloodDroplets: BloodDroplet[] = [];
let nextZombieId = 1;
let meleeSwingTimer = 0;
let meleeCooldown = 0;
let meleeSwingHitApplied = false;
let lastZombieDanger = 0;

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

function spawnBloodBurst(wx: number, wy: number, wz: number, dirX: number, dirZ: number, count: number) {
  const mat = new THREE.MeshBasicMaterial({ color: 0x8a070b });
  const geo = new THREE.SphereGeometry(0.038, 5, 5);
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(wx + (Math.random() - 0.5) * 0.18, wy + (Math.random() - 0.5) * 0.20, wz + (Math.random() - 0.5) * 0.18);
    scene.add(m);
    bloodDroplets.push({
      mesh: m,
      vx: dirX * (2.5 + Math.random() * 2.5) + (Math.random() - 0.5) * 3.0,
      vy: 1.4 + Math.random() * 2.6,
      vz: dirZ * (2.5 + Math.random() * 2.5) + (Math.random() - 0.5) * 3.0,
      life: 0.45 + Math.random() * 0.25
    });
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

/** Spawns any registered zombie variant into the active world with optional tuning. */
export function spawnZombie(x: number, z: number, heading = 0, opts: ZombieSpawnOptions = {}): ZombieEntity {
  const rig = createZombieRig(opts.variant || 'chained-armless', opts.scale ?? 1.0);
  const baseY = resolveGroundY(x, z, RT.player.y);
  rig.group.position.set(x, baseY, z);
  rig.group.rotation.y = heading;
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
    slideTimer: 0
  };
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

export function getMeleeSwingProgress(): number {
  return meleeSwingTimer > 0 ? (1 - meleeSwingTimer / 0.42) : 0;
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
  zmb.hp = Math.max(0, zmb.hp - amount);

  const cosY = Math.cos(zmb.yaw), sinY = Math.sin(zmb.yaw);
  const dx = hitX - zmb.x, dz = hitZ - zmb.z;
  const lx = dx * cosY - dz * sinY;
  const lz = dx * sinY + dz * cosY;
  const ly = Math.max(0.20, Math.min(0.74, hitY - zmb.y - 0.88));
  attachWoundDecal(zmb, kind, new THREE.Vector3(lx, ly, lz));
  spawnBloodBurst(hitX, hitY, hitZ, dirX, dirZ, kind === 'thrown' ? 6 : 10);

  const dLen = Math.hypot(dirX, dirZ) || 1;
  const nx = dirX / dLen, nz = dirZ / dLen;
  const staggerDur = knockForceOverride ? Math.min(1.4, 0.55 + knockForceOverride * 0.04) : (kind === 'thrown' ? 0.78 : (kind === 'firearm' ? 0.56 : 0.48));
  const kbForce = knockForceOverride ?? (kind === 'thrown' ? 6.2 : (kind === 'firearm' ? 4.8 : 4.2));
  zmb.staggerTimer = Math.max(zmb.staggerTimer, staggerDur);
  zmb.knockVx = nx * kbForce;
  zmb.knockVz = nz * kbForce;
  if (knockUpOverride > 0) zmb.knockVy = Math.max(zmb.knockVy, knockUpOverride);

  RT.sound?.playZombieHit?.(kind);

  if (zmb.hp <= 0) {
    zmb.alive = false;
    zmb.deadTimer = 0;
    RT.hooks.showToast('💀 Zombie tumbang!');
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

export function triggerFootPrimaryAttack(): boolean {
  if (!RT.player.onFoot || RT.player.inDialogue || RT.player.knockdown || RT.isPaused) return false;
  if (RT.carriedProp) return throwCarriedProp();
  if (meleeCooldown > 0) return false;
  meleeSwingTimer = 0.42;
  meleeCooldown = 0.58;
  meleeSwingHitApplied = false;
  RT.player.stamina = Math.max(0, (RT.player.stamina || 100) - 7);
  RT.sound?.playNoiseTrap?.(true);
  return true;
}

function applyMeleeHitCheck() {
  const hasCrowbar = !!RT.story?.hasCrowbar;
  const range = hasCrowbar ? 2.65 : 2.15;
  const dmg = hasCrowbar ? 38 : 12;
  const fx = -Math.sin(RT.player.yaw);
  const fz = -Math.cos(RT.player.yaw);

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
    if (dot > 0.34 && d < bestD) {
      bestD = d;
      hitTarget = zmb;
    }
  }
  if (hitTarget) {
    damageZombie(hitTarget, dmg, hitTarget.x, hitTarget.y + 1.32, hitTarget.z, fx, fz, 'blunt');
  }
}

export function updateCombatZombies(dt: number, clockTime: number) {
  if (meleeCooldown > 0 && dt > 0) meleeCooldown = Math.max(0, meleeCooldown - dt);
  if (meleeSwingTimer > 0 && dt > 0) {
    meleeSwingTimer = Math.max(0, meleeSwingTimer - dt);
    if (!meleeSwingHitApplied && meleeSwingTimer <= 0.25) {
      meleeSwingHitApplied = true;
      applyMeleeHitCheck();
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

    // 2. Raycast check for melee / future weapon target highlight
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
    }

    if (retEl) {
      retEl.classList.add('active');
      retEl.classList.toggle('locked', aimLockedZombie);
      retEl.classList.toggle('carrying', !!RT.carriedProp);
      if (retLblEl) {
        if (RT.carriedProp) {
          retLblEl.textContent = aimLockedZombie ? `🎯 BIDIK ZOMBIE (${aimTargetDist.toFixed(1)}m) • Klik Kiri Lempar!` : '📦 Klik Kiri: Lempar ke Lingkaran';
        } else if (aimLockedZombie && aimTargetDist <= (RT.story?.hasCrowbar ? 2.8 : 2.3)) {
          retLblEl.textContent = RT.story?.hasCrowbar ? '🎯 JANGKAUAN LINGGIS • Klik Kiri Hantam!' : '🎯 JANGKAUAN DEKAT • Klik Kiri Dorong!';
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

  for (let i = bloodDroplets.length - 1; i >= 0; i--) {
    const bd = bloodDroplets[i];
    bd.life -= dt;
    bd.vy -= 14.5 * dt;
    bd.mesh.position.x += bd.vx * dt;
    bd.mesh.position.y += bd.vy * dt;
    bd.mesh.position.z += bd.vz * dt;
    if (bd.life <= 0) {
      scene.remove(bd.mesh);
      bloodDroplets.splice(i, 1);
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

    const inCar = !RT.player.onFoot;
    const tgtX = inCar ? RT.car.x : RT.player.x;
    const tgtZ = inCar ? RT.car.z : RT.player.z;
    const dist = Math.hypot(tgtX - zmb.x, tgtZ - zmb.z);

    if (dist < 28) {
      peakDanger = Math.max(peakDanger, Math.max(0, 1 - dist / 24));
      zmb.groanTimer -= dt;
      if (zmb.groanTimer <= 0) {
        zmb.groanTimer = 2.4 + Math.random() * 1.8;
        RT.sound?.playZombieGroan?.(Math.max(0.15, 1 - dist / 24));
      }
    }

    if (zmb.staggerTimer > 0) {
      if (!airborne) zmb.y = resolveGroundY(zmb.x, zmb.z, zmb.y);
      zmb.torsoPivot.rotation.x = -0.34 * Math.min(1, zmb.staggerTimer / 0.65);
      zmb.torsoPivot.rotation.z = Math.sin(clockTime * 22) * 0.14;
      zmb.headPivot.rotation.x = -0.25;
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

    if (inCar && dist < 2.85) {
      // Keep zombie positioned flush outside the car OBB rather than inside the hood/doors
      const pushOut = pushOutsideCarOBB(zmb.x, zmb.z, RT.car.x, RT.car.z, RT.car.heading, 0.46);
      zmb.x = pushOut.x; zmb.z = pushOut.z;
      if (!airborne) zmb.y = resolveGroundY(zmb.x, zmb.z, zmb.y);
      const faceYaw = Math.atan2(RT.car.x - zmb.x, RT.car.z - zmb.z);
      zmb.yaw = faceYaw;
      zmb.group.rotation.y = faceYaw;
      zmb.bangCarTimer -= dt;
      const slamWave = Math.max(0, Math.sin(clockTime * 9.5));
      zmb.torsoPivot.rotation.x = 0.25 + slamWave * 0.42;
      zmb.headPivot.rotation.x = 0.20 + slamWave * 0.28;
      if (zmb.chainTail) zmb.chainTail.rotation.z = Math.sin(clockTime * 16) * 0.35;
      if (zmb.armL) zmb.armL.rotation.x = -0.75 + slamWave * 0.38;
      if (zmb.armR) zmb.armR.rotation.x = -0.85 - slamWave * 0.55;
      zmb.onCustomUpdate?.(dt, clockTime, false);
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

    zmb.limpPhase += dt * 5.8 * zmb.speedMult;
    const gaitPush = 0.72 + Math.max(0, Math.sin(zmb.limpPhase)) * 0.52;
    const speedBurst = 3.25 * gaitPush * zmb.speedMult;
    if (dist > 0.1) {
      const dx = (tgtX - zmb.x) / dist;
      const dz = (tgtZ - zmb.z) / dist;
      const targetYaw = Math.atan2(dx, dz);
      zmb.yaw = targetYaw;
      zmb.group.rotation.y = targetYaw;

      if (zmb.slideTimer > 0) zmb.slideTimer = Math.max(0, zmb.slideTimer - dt);
      const nx = zmb.x + dx * speedBurst * dt;
      const nz = zmb.z + dz * speedBurst * dt;
      const [rx, rz] = resolveZombieStaticAndProps(nx, nz, zmb.y, 0.40);
      const forwardMoved = Math.hypot(rx - zmb.x, rz - zmb.z);
      if (forwardMoved < speedBurst * dt * 0.35 && dist > 1.35) {
        if (zmb.slideTimer <= 0) {
          // Pick best lateral detour around wide carts/stalls/cars using 1.4m lookahead
          const pL = resolveZombieStaticAndProps(zmb.x - dz * 1.4, zmb.z + dx * 1.4, zmb.y, 0.40);
          const pR = resolveZombieStaticAndProps(zmb.x + dz * 1.4, zmb.z - dx * 1.4, zmb.y, 0.40);
          const moveL = Math.hypot(pL[0] - zmb.x, pL[1] - zmb.z);
          const moveR = Math.hypot(pR[0] - zmb.x, pR[1] - zmb.z);
          const scoreL = moveL < 0.55 ? 999 : Math.hypot(tgtX - pL[0], tgtZ - pL[1]);
          const scoreR = moveR < 0.55 ? 999 : Math.hypot(tgtX - pR[0], tgtZ - pR[1]);
          zmb.slideDir = scoreL <= scoreR ? 1 : -1;
          zmb.slideTimer = 0.90;
        }
        const latX = -dz * zmb.slideDir, latZ = dx * zmb.slideDir;
        const stepLat = speedBurst * dt * 0.92;
        const stepFwd = speedBurst * dt * 0.22;
        const [sx, sz] = resolveZombieStaticAndProps(
          zmb.x + latX * stepLat + dx * stepFwd,
          zmb.z + latZ * stepLat + dz * stepFwd,
          zmb.y,
          0.40
        );
        if (Math.hypot(sx - zmb.x, sz - zmb.z) < speedBurst * dt * 0.16) {
          zmb.slideDir *= -1;
          zmb.slideTimer = 0.65;
        } else {
          zmb.x = sx; zmb.z = sz;
        }
      } else {
        zmb.x = rx; zmb.z = rz;
      }
      // Keep zombie solid outside parked/moving car OBB and player body
      const carOut = pushOutsideCarOBB(zmb.x, zmb.z, RT.car.x, RT.car.z, RT.car.heading, 0.46);
      zmb.x = carOut.x; zmb.z = carOut.z;
      if (!inCar) {
        const dp = Math.hypot(zmb.x - RT.player.x, zmb.z - RT.player.z);
        if (dp < 0.88 && dp > 1e-4) {
          zmb.x = RT.player.x + ((zmb.x - RT.player.x) / dp) * 0.88;
          zmb.z = RT.player.z + ((zmb.z - RT.player.z) / dp) * 0.88;
        }
      }
    }

    zmb.y = resolveGroundY(zmb.x, zmb.z, zmb.y);
    const ph = zmb.limpPhase;
    const swingL = Math.sin(ph);
    const liftL = Math.max(0, -Math.cos(ph));
    const swingR = Math.sin(ph + Math.PI * 0.86);
    const liftR = Math.max(0, -Math.cos(ph + Math.PI * 0.86));
    zmb.legL.rotation.x = -swingL * 0.48;
    zmb.legR.rotation.x = -swingR * 0.30 + 0.08;
    zmb.legR.rotation.z = -0.05;
    if (zmb.kneeL) zmb.kneeL.rotation.x = 0.14 + liftL * 0.62;
    if (zmb.kneeR) zmb.kneeR.rotation.x = 0.20 + liftR * 0.34;
    zmb.torsoPivot.rotation.y = swingL * 0.14;
    zmb.torsoPivot.rotation.z = -swingL * 0.075 + 0.05;
    zmb.torsoPivot.rotation.x = 0.16 + Math.max(0, swingR) * 0.07;
    zmb.headPivot.rotation.y = -swingL * 0.09;
    zmb.headPivot.rotation.z = swingL * 0.06;
    zmb.headPivot.rotation.x = -0.10 + Math.sin(ph * 2) * 0.03;
    if (zmb.chainTail) zmb.chainTail.rotation.z = swingL * 0.22;
    if (zmb.armL) zmb.armL.rotation.x = -0.75 + swingL * 0.20;
    if (zmb.armR) zmb.armR.rotation.x = -0.85 + Math.cos(ph) * 0.10;
    zmb.onCustomUpdate?.(dt, clockTime, true);
    const hipDrop = Math.max(0, swingR) * -0.032;
    zmb.group.position.set(zmb.x, zmb.y + hipDrop, zmb.z);
    updateZombieGroundShadow(zmb, zmb.y);

    if (!inCar && dist < 1.18 && zmb.attackCooldown <= 0 && !RT.player.inDialogue && !RT.player.knockdown && (RT.player.ghostGraceTimer || 0) <= 0) {
      zmb.attackCooldown = 2.4;
      RT.story.caughtCount = (RT.story.caughtCount || 0) + 1;
      RT.story.hp = Math.max(0, (RT.story.hp ?? 100) - 24);
      RT.story.sanity = Math.max(10, (RT.story.sanity ?? 100) - 18);
      RT.sound?.playCaughtScare?.();
      document.getElementById('jumpscare-flash')?.classList.add('active');
      const kx = (RT.player.x - zmb.x) / (dist || 1);
      const kz = (RT.player.z - zmb.z) / (dist || 1);
      if (RT.story.hp <= 0) {
        RT.player.caughtTimer = 1.35;
        RT.hooks.showSubtitle('Pengemudi', '"TIDAKKKK—!!"', null, 1.5);
      } else {
        RT.player.knockdown = true;
        RT.player.knockdownTimer = 0;
        RT.player.knockbackVx = kx * 5.2;
        RT.player.knockbackVz = kz * 5.2;
        RT.player.knockRoll = (Math.random() < 0.5 ? 1 : -1) * 0.34;
        RT.player.pitch = -0.12;
        RT.player.ghostGraceTimer = 4.2;
        RT.player.caughtTimer = 0.38;
        zmb.staggerTimer = 1.3;
        RT.hooks.showSubtitle('Pengemudi', '"AARGH—! Dia menghantamku sampai jatuh! Cepat bangkit & balas pukul atau lempar benda!"', null, 4.4);
        RT.hooks.updateStoryUI();
      }
    }
  }
  lastZombieDanger = peakDanger;
}
