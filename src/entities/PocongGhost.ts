import * as THREE from 'three';
import { generateShroudTextures } from '../core/textures';
import { maxAniso } from '../core/world-data-audio';
import { RT } from '../core/runtime';
import { buildPocongRig, createFabricNoiseTexture, type PocongRig } from './HumanoidRig';
import { animateEntity } from './RigAnimator';

export const shroudTex = generateShroudTextures(256, maxAniso);

// Dull off-white bone fabric shroud with ONLY light soil dirt at bottom edge (no heavy boncel blotches)
const cleanShroudPair = createFabricNoiseTexture('#cfc7b8', { hemStainHex: '#46392a', hemHeightFrac: 0.22, seed: 13379 });
const cleanRagPair = createFabricNoiseTexture('#a99f8e', { hemStainHex: '#3c3024', hemHeightFrac: 0.28, seed: 13384 });
export const bloodyShroudTex = cleanShroudPair.map;

export const pocongBaseMat = new THREE.MeshStandardMaterial({
  map: cleanShroudPair.map,
  bumpMap: cleanShroudPair.bumpMap,
  bumpScale: 0.008,
  color: 0xffffff,
  roughness: 0.90,
  metalness: 0.0,
  transparent: true,
  opacity: 0.98
});

export const pocongRagMatBase = new THREE.MeshStandardMaterial({
  map: cleanRagPair.map,
  bumpMap: cleanRagPair.bumpMap,
  bumpScale: 0.008,
  color: 0xffffff,
  roughness: 0.90,
  metalness: 0.0,
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.92
});

export const pocongTieMatBase = new THREE.MeshStandardMaterial({
  color: new THREE.Color(0x2a241d).convertSRGBToLinear(),
  bumpMap: cleanRagPair.bumpMap,
  bumpScale: 0.008,
  roughness: 0.92,
  metalness: 0.0,
  transparent: true,
  opacity: 0.98
});

export function generatePocongFaceTexture(variant = 0): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const v = ((variant % 4) + 4) % 4;
  const bgColors = ['#1d1414', '#747b74', '#8b8372', '#4f463d'];
  ctx.fillStyle = bgColors[v];
  ctx.fillRect(0, 0, 256, 256);

  const g = ctx.createRadialGradient(128, 124, 16, 128, 128, 114);
  g.addColorStop(0, v === 0 ? '#2b1e1e' : (v === 1 ? '#8c948b' : (v === 2 ? '#a89f8e' : '#655a4e')));
  g.addColorStop(0.65, bgColors[v]);
  g.addColorStop(1, '#090707');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  if (v === 0) {
    ctx.fillStyle = 'rgba(130, 8, 12, 0.78)';
    for (const ex of [96, 160]) {
      ctx.fillRect(ex - 5, 116, 10, 48);
      ctx.beginPath();
      ctx.arc(ex, 164, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(10, 5, 5, 0.75)';
    ctx.lineWidth = 3;
    for (let k = 0; k < 6; k++) {
      ctx.beginPath();
      ctx.moveTo(70 + k * 22, 60);
      ctx.lineTo(82 + k * 18, 140);
      ctx.stroke();
    }
  } else if (v === 1) {
    ctx.strokeStyle = '#1b0708';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(74, 164);
    ctx.quadraticCurveTo(128, 198, 182, 162);
    ctx.stroke();
    ctx.strokeStyle = '#0f1210';
    ctx.lineWidth = 2.5;
    for (let sx = 82; sx <= 174; sx += 15) {
      ctx.beginPath();
      ctx.moveTo(sx, 158);
      ctx.lineTo(sx + 3, 184);
      ctx.stroke();
    }
  } else if (v === 2) {
    ctx.fillStyle = '#110d0b';
    ctx.beginPath();
    ctx.moveTo(120, 142);
    ctx.lineTo(128, 126);
    ctx.lineTo(136, 142);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1c1714';
    ctx.fillRect(92, 162, 72, 26);
    ctx.fillStyle = '#d6ceb8';
    for (let tx = 96; tx <= 156; tx += 11) {
      ctx.fillRect(tx, 163, 7, 10);
      ctx.fillRect(tx, 176, 7, 10);
    }
  } else {
    ctx.strokeStyle = 'rgba(155, 16, 20, 0.85)';
    ctx.lineWidth = 4;
    for (let cLine = 0; cLine < 3; cLine++) {
      ctx.beginPath();
      ctx.moveTo(84 + cLine * 14, 72);
      ctx.lineTo(148 + cLine * 14, 178);
      ctx.stroke();
    }
    ctx.fillStyle = '#090405';
    ctx.beginPath();
    ctx.ellipse(128, 176, 20, 26, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const ex of [96, 160]) {
    ctx.fillStyle = '#080506';
    ctx.beginPath();
    ctx.ellipse(ex, 110, v === 2 ? 19 : 16, v === 3 ? 18 : 13, ex < 128 ? -0.15 : 0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

export const pocongFaceTexPool = [0, 1, 2, 3].map((v) => generatePocongFaceTexture(v));
export const pocongEyeColors = [0xff1e1e, 0xff5a00, 0xfca5a5, 0xe11d48];

export const redGlowCanvas = document.createElement('canvas');
redGlowCanvas.width = 64;
redGlowCanvas.height = 64;
export const rgCtx = redGlowCanvas.getContext('2d')!;
export const rgGrad = rgCtx.createRadialGradient(32, 32, 2, 32, 32, 31);
rgGrad.addColorStop(0, 'rgba(255, 65, 65, 0.95)');
rgGrad.addColorStop(0.35, 'rgba(220, 20, 20, 0.55)');
rgGrad.addColorStop(1, 'rgba(140, 0, 0, 0)');
rgCtx.fillStyle = rgGrad;
rgCtx.fillRect(0, 0, 64, 64);
export const redGlowTex = new THREE.CanvasTexture(redGlowCanvas);
redGlowTex.encoding = THREE.sRGBEncoding;

export const pocongPts = [
  [0.03, 0.00], [0.16, 0.05], [0.18, 0.14], [0.10, 0.23],
  [0.21, 0.42], [0.25, 0.68], [0.17, 0.90], [0.29, 1.15],
  [0.31, 1.38], [0.14, 1.54], [0.23, 1.66], [0.24, 1.84],
  [0.18, 1.96], [0.085, 2.04], [0.17, 2.16], [0.20, 2.26], [0.03, 2.30]
].map(([r, y]) => new THREE.Vector2(r, y));

export const pocongBodyGeo = new THREE.LatheGeometry(pocongPts, 18);
{
  const posAttr = pocongBodyGeo.getAttribute('position') as THREE.BufferAttribute;
  for (let vi = 0; vi < posAttr.count; vi++) {
    const vx = posAttr.getX(vi), vy = posAttr.getY(vi), vz = posAttr.getZ(vi);
    const angle = Math.atan2(vz, vx);
    const crinkle = 1 + Math.sin(angle * 5 + vy * 7.2) * 0.045 + Math.cos(vy * 13.0) * 0.025;
    const tuftTiltX = vy > 2.04 ? (vy - 2.04) * 0.24 : 0;
    const tuftTiltZ = vy > 2.04 ? (vy - 2.04) * 0.16 : 0;
    posAttr.setXYZ(vi, vx * crinkle + tuftTiltX, vy, vz * crinkle + tuftTiltZ);
  }
  pocongBodyGeo.computeVertexNormals();
}

export const pocongTieGeos = [
  { y: 0.23, r: 0.112, tilt: 0.08 },
  { y: 0.90, r: 0.182, tilt: -0.06 },
  { y: 1.54, r: 0.152, tilt: 0.05 },
  { y: 2.04, r: 0.095, tilt: -0.09 }
].map((t) => ({ ...t, geo: new THREE.TorusGeometry(t.r, 0.024, 6, 16) }));

export const pocongRagGeo = new THREE.PlaneGeometry(0.16, 0.48, 2, 4);
{
  const rp = pocongRagGeo.getAttribute('position') as THREE.BufferAttribute;
  for (let ri = 0; ri < rp.count; ri++) {
    const ry = rp.getY(ri), rx = rp.getX(ri);
    const tNorm = Math.max(0, 0.24 - ry) / 0.48;
    rp.setX(ri, rx * (1 - tNorm * 0.45));
    rp.setZ(ri, Math.sin(tNorm * Math.PI * 1.4) * 0.05);
  }
  pocongRagGeo.computeVertexNormals();
}
export const pocongFaceGeo = new THREE.SphereGeometry(0.145, 12, 10);
export const pocongEyeGeo = new THREE.SphereGeometry(0.022, 8, 8);
export const pocongHaloGeo = new THREE.PlaneGeometry(0.16, 0.16);
export const pocongMouthGeo = new THREE.CapsuleGeometry(0.013, 0.048, 4, 8);

export interface PocongVisualEntity {
  mesh: THREE.Group;
  rig: PocongRig;
  bodyMat: THREE.MeshStandardMaterial;
  ragMat: THREE.MeshStandardMaterial;
  tieMat: THREE.MeshStandardMaterial;
  faceMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshBasicMaterial;
  haloMat: THREE.MeshBasicMaterial;
  mouth: THREE.Mesh;
  tearAccents: THREE.Group;
  x: number;
  y: number;
  z: number;
  triggered: boolean;
  fade: number;
  baseT?: number;
}

export function buildPocongMesh(variantIdx = 0): PocongVisualEntity {
  const g = new THREE.Group();
  const rig = buildPocongRig(2.30);
  g.add(rig.root);

  const v = ((variantIdx % 4) + 4) % 4;
  const bodyMat = pocongBaseMat.clone();
  const ragMat = pocongRagMatBase.clone();
  const tieMat = pocongTieMatBase.clone();
  const faceMat = new THREE.MeshStandardMaterial({
    map: pocongFaceTexPool[v],
    color: v === 2 ? 0x766854 : 0xe4ddd2,
    roughness: 0.92,
    metalness: 0.0,
    transparent: true,
    opacity: 0.98
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: pocongEyeColors[v], transparent: true, opacity: 1.0 });
  const haloMat = new THREE.MeshBasicMaterial({
    map: redGlowTex,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  // Tapered organic shroud body attached to spine
  const body = new THREE.Mesh(pocongBodyGeo, bodyMat);
  body.castShadow = !RT.isMobileDevice;
  rig.spine.add(body);

  // Shroud knots (TorusGeometry) at ankles/feet (y=0.23), waist, neck (y=1.54), and head tuft (y=2.04)
  pocongTieGeos.forEach((t) => {
    const tie = new THREE.Mesh(t.geo, tieMat);
    tie.position.y = t.y;
    tie.rotation.x = Math.PI / 2 + t.tilt;
    tie.rotation.y = variantIdx * 0.7;
    rig.spine.add(tie);
  });

  const ragSpecs = [
    { x: -0.22, y: 0.76, z: 0.08, ry: -0.45, rz: -0.14 },
    { x: 0.23, y: 0.80, z: -0.05, ry: 0.55, rz: 0.16 },
    { x: -0.16, y: 0.38, z: -0.14, ry: -2.4, rz: -0.12 },
    { x: 0.17, y: 0.42, z: 0.13, ry: 0.25, rz: 0.15 }
  ];
  ragSpecs.forEach((rs) => {
    const rag = new THREE.Mesh(pocongRagGeo, ragMat);
    rag.position.set(rs.x, rs.y, rs.z);
    rag.rotation.set(0.08, rs.ry, rs.rz);
    rig.spine.add(rag);
  });

  // Oval head sphere attached to rig.head (relative to head pivot at y = 2.30 * 0.78 = 1.794)
  const headBaseY = rig.head.position.y;
  const face = new THREE.Mesh(pocongFaceGeo, faceMat);
  face.scale.set(0.88, 1.18, 0.76);
  face.position.set(0, 1.79 - headBaseY, 0.13);
  face.rotation.y = -Math.PI / 2;
  rig.head.add(face);

  const mouth = new THREE.Mesh(
    pocongMouthGeo,
    new THREE.MeshBasicMaterial({ color: 0x0b0405, transparent: true, opacity: 0.96 })
  );
  mouth.rotation.z = Math.PI * 0.5;
  mouth.position.set(0, 1.69 - headBaseY, 0.232);
  mouth.scale.set(v === 1 ? 1.55 : 1.0, v === 3 ? 1.75 : 1.0, 1.0);
  rig.head.add(mouth);

  // Dark shroud tear accents around face (especially prominent on variant 1: Seringai Sobek)
  const tearAccents = new THREE.Group();
  const tearMat = new THREE.MeshStandardMaterial({ color: 0x160c0c, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide });
  const slashCoords: Array<[number, number, number, number]> = [
    [-0.085, 1.73 - headBaseY, 0.20, 0.42],
    [0.085, 1.74 - headBaseY, 0.20, -0.38],
    [0.0, 1.88 - headBaseY, 0.21, 0.08]
  ];
  for (const [sx, sy, sz, rz] of slashCoords) {
    const gash = new THREE.Mesh(new THREE.CapsuleGeometry(0.010, 0.075, 4, 6), tearMat);
    gash.position.set(sx, sy, sz);
    gash.rotation.z = rz;
    tearAccents.add(gash);
  }
  tearAccents.visible = v === 1 || v === 3;
  rig.head.add(tearAccents);

  for (const es of [-1, 1]) {
    const ex = es * 0.056;
    const eye = new THREE.Mesh(pocongEyeGeo, eyeMat);
    eye.position.set(ex, 1.815 - headBaseY, 0.234);
    rig.head.add(eye);
    const halo = new THREE.Mesh(pocongHaloGeo, haloMat);
    halo.position.set(ex, 1.815 - headBaseY, 0.250);
    rig.head.add(halo);
  }

  animateEntity(rig, 0, 0, 'hop');

  return {
    mesh: g,
    rig,
    bodyMat,
    ragMat,
    tieMat,
    faceMat,
    eyeMat,
    haloMat,
    mouth,
    tearAccents,
    x: 0,
    y: 0,
    z: 0,
    triggered: false,
    fade: 1.0
  };
}

export function setPocongVariant(ent: PocongVisualEntity, vIdx: number): void {
  const v = ((vIdx % 4) + 4) % 4;
  ent.faceMat.map = pocongFaceTexPool[v];
  ent.faceMat.color.setHex(v === 2 ? 0x85755e : 0xffffff);
  ent.faceMat.needsUpdate = true;
  ent.eyeMat.color.setHex(pocongEyeColors[v]);
  if (ent.mouth) ent.mouth.scale.set(v === 1 ? 1.55 : 1.0, v === 3 ? 1.75 : 1.0, 1.0);
  if (ent.tearAccents) ent.tearAccents.visible = v === 1 || v === 3;
}
