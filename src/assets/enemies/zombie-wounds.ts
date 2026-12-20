import * as THREE from 'three';
import type { WeaponDamageType, ZombieVisualRig } from './zombie-types';

const woundTexCache: Partial<Record<WeaponDamageType, THREE.CanvasTexture>> = {};

/** Generates & caches distinct procedural wound decals per weapon category. */
export function getWoundTexture(kind: WeaponDamageType): THREE.CanvasTexture {
  const existing = woundTexCache[kind];
  if (existing) return existing;

  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  if (kind === 'thrown') {
    // Wide purple-crimson bruised impact welt & scraped blood (efek kebentur benda)
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 56);
    g.addColorStop(0, 'rgba(72, 12, 22, 0.92)');
    g.addColorStop(0.55, 'rgba(64, 18, 34, 0.68)');
    g.addColorStop(1, 'rgba(40, 10, 20, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(64, 64, 56, 0, Math.PI * 2);
    ctx.fill();
    for (let s = 0; s < 6; s++) {
      ctx.strokeStyle = 'rgba(128, 12, 18, 0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(28 + s * 11, 36 + (s % 2) * 14);
      ctx.lineTo(44 + s * 10, 88 - (s % 3) * 10);
      ctx.stroke();
    }
  } else if (kind === 'blunt') {
    // Split flesh laceration from crowbar / blunt strike
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 44);
    g.addColorStop(0, 'rgba(110, 8, 12, 0.95)');
    g.addColorStop(0.6, 'rgba(62, 10, 16, 0.72)');
    g.addColorStop(1, 'rgba(40, 4, 8, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(64, 64, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#380306';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(24, 50);
    ctx.lineTo(104, 80);
    ctx.stroke();
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(28, 52);
    ctx.lineTo(100, 78);
    ctx.stroke();
  } else if (kind === 'sharp') {
    // Clean razor diagonal slash with dark arterial line
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 40);
    g.addColorStop(0, 'rgba(130, 8, 14, 0.85)');
    g.addColorStop(1, 'rgba(80, 4, 8, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(64, 64, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#180203';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(16, 102);
    ctx.lineTo(112, 24);
    ctx.stroke();
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(18, 100);
    ctx.lineTo(110, 26);
    ctx.stroke();
  } else {
    // Firearm entry hole: charred powder ring + crimson splatter halo
    const halo = ctx.createRadialGradient(64, 64, 6, 64, 64, 42);
    halo.addColorStop(0, 'rgba(120, 10, 14, 0.94)');
    halo.addColorStop(0.45, 'rgba(72, 6, 10, 0.72)');
    halo.addColorStop(1, 'rgba(40, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(64, 64, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#090202';
    ctx.beginPath();
    ctx.arc(64, 64, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  woundTexCache[kind] = tex;
  return tex;
}

/** Projects a wound decal onto any ZombieVisualRig torso surface at local hit coordinates. */
export function attachWoundDecal(rig: ZombieVisualRig, kind: WeaponDamageType, hitLocalOffset: THREE.Vector3) {
  const tex = getWoundTexture(kind);
  const size = kind === 'thrown' ? 0.34 : (kind === 'sharp' ? 0.28 : (kind === 'blunt' ? 0.26 : 0.18));
  const decalMat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    side: THREE.DoubleSide
  });
  const decal = new THREE.Mesh(new THREE.PlaneGeometry(size, size), decalMat);
  const limX = Math.max(0.08, rig.torsoHalfW - 0.08);
  const clampedX = Math.max(-limX, Math.min(limX, hitLocalOffset.x));
  const clampedY = Math.max(0.16, Math.min(0.76, hitLocalOffset.y));
  const faceZ = rig.torsoHalfD + 0.008;
  const frontZ = hitLocalOffset.z >= 0 ? faceZ : -faceZ;
  decal.position.set(clampedX, clampedY, frontZ);
  if (frontZ < 0) decal.rotation.y = Math.PI;
  decal.rotation.z = (Math.random() - 0.5) * 0.7;
  rig.woundLayer.add(decal);
}
