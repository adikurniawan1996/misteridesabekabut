import * as THREE from 'three';
import type { ZombieVisualRig } from './zombie-types';
import { buildHumanoidRig, createWoundChainTexture } from './HumanoidRig';
import { animateEntity } from './RigAnimator';
import {
  enableHierarchyShadows,
  getSharedContactShadowGeo,
  getSharedContactShadowTexture,
  isMobileDevice
} from '../core/textures';

let torsoTex: THREE.CanvasTexture | null = null;
let torsoBumpTex: THREE.CanvasTexture | null = null;
let roughTex: THREE.CanvasTexture | null = null;
let bandageTex: THREE.CanvasTexture | null = null;
let bandageBumpTex: THREE.CanvasTexture | null = null;
let pantsTex: THREE.CanvasTexture | null = null;
let pantsBumpTex: THREE.CanvasTexture | null = null;
let chainTex: THREE.CanvasTexture | null = null;

function seeded(n: number) {
  let s = (n * 1103515245 + 12345) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s & 0xffff) / 0xffff;
  };
}

function ensureChainedTextures() {
  if (torsoTex && torsoBumpTex && roughTex && bandageTex && bandageBumpTex && pantsTex && pantsBumpTex && chainTex) return;
  const rng = seeded(1998);

  // 1. Gritty mangled rotting flesh, exposed ragged ribs & congealed gore texture
  const tc = document.createElement('canvas'); tc.width = 256; tc.height = 256;
  const tctx = tc.getContext('2d')!;
  const bc = document.createElement('canvas'); bc.width = 256; bc.height = 256;
  const bctx = bc.getContext('2d')!;
  const rc = document.createElement('canvas'); rc.width = 256; rc.height = 256;
  const rctx = rc.getContext('2d')!;

  tctx.fillStyle = '#4a322d';
  tctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#787878';
  bctx.fillRect(0, 0, 256, 256);
  rctx.fillStyle = '#e0e0e0';
  rctx.fillRect(0, 0, 256, 256);

  // Coarse gritty skin decay & ragged muscle grain (no smooth plastic patches)
  for (let i = 0; i < 950; i++) {
    const x = rng() * 256, y = rng() * 256;
    const w = 2 + rng() * 8, h = 2 + rng() * 7;
    const dark = rng() > 0.45;
    tctx.fillStyle = dark ? `rgba(28, 11, 12, ${0.28 + rng() * 0.35})` : `rgba(88, 62, 54, ${0.18 + rng() * 0.28})`;
    tctx.fillRect(x, y, w, h);
    bctx.fillStyle = dark ? 'rgba(34, 34, 34, 0.42)' : 'rgba(195, 195, 195, 0.32)';
    bctx.fillRect(x, y, w, h);
  }

  // Deep ripped sternum trench & uneven broken/exposed pale ribcage
  tctx.fillStyle = 'rgba(26, 4, 6, 0.92)';
  tctx.fillRect(118, 22, 20, 146);
  bctx.fillStyle = '#1c1c1c';
  bctx.fillRect(118, 22, 20, 146);

  for (let r = 0; r < 6; r++) {
    const ry = 34 + r * 18;
    for (const s of [-1, 1]) {
      // Torn raw muscle cavity behind ribs
      tctx.strokeStyle = 'rgba(42, 4, 7, 0.94)';
      tctx.lineWidth = 9;
      tctx.beginPath();
      tctx.moveTo(128 + s * 6, ry + 3);
      tctx.quadraticCurveTo(128 + s * 38, ry + 11, 128 + s * 64, ry - 2);
      tctx.stroke();

      // Jagged exposed yellowed-white bone rib ridges
      tctx.strokeStyle = 'rgba(154, 134, 112, 0.85)';
      tctx.lineWidth = 4.2;
      tctx.beginPath();
      tctx.moveTo(128 + s * 8, ry);
      tctx.quadraticCurveTo(128 + s * 36, ry + 7, 128 + s * 60, ry - 5);
      tctx.stroke();

      bctx.strokeStyle = '#efefef';
      bctx.lineWidth = 5;
      bctx.beginPath();
      bctx.moveTo(128 + s * 8, ry);
      bctx.quadraticCurveTo(128 + s * 36, ry + 7, 128 + s * 60, ry - 5);
      bctx.stroke();
    }
  }

  // Heavy shredded chest/abdomen gore & ragged blood streaks
  for (let b = 0; b < 55; b++) {
    const bx = 12 + rng() * 232, by = 10 + rng() * 210;
    const rad = 6 + rng() * 16;
    const bg = tctx.createRadialGradient(bx, by, 1, bx, by, rad);
    bg.addColorStop(0, 'rgba(68, 4, 7, 0.94)');
    bg.addColorStop(0.6, 'rgba(38, 3, 6, 0.72)');
    bg.addColorStop(1, 'rgba(38, 3, 6, 0)');
    tctx.fillStyle = bg;
    tctx.beginPath(); tctx.arc(bx, by, rad, 0, Math.PI * 2); tctx.fill();

    const dripH = 18 + rng() * 48;
    tctx.fillStyle = 'rgba(54, 3, 6, 0.72)';
    tctx.fillRect(bx - 2, by, 3 + rng() * 3, dripH);

    bctx.fillStyle = 'rgba(26, 26, 26, 0.48)';
    bctx.fillRect(bx - 2, by, 4, 14);
    rctx.fillStyle = 'rgba(78, 78, 78, 0.78)';
    rctx.fillRect(bx - 3, by, 6, dripH * 0.6);
  }

  torsoTex = new THREE.CanvasTexture(tc); torsoTex.encoding = THREE.sRGBEncoding;
  torsoBumpTex = new THREE.CanvasTexture(bc);
  roughTex = new THREE.CanvasTexture(rc);

  // 2. Dirty, ragged, blood-soaked gauze bandage wrap texture covering entire head & face
  const fc = document.createElement('canvas'); fc.width = 256; fc.height = 256;
  const fctx = fc.getContext('2d')!;
  const fbc = document.createElement('canvas'); fbc.width = 256; fbc.height = 256;
  const fbctx = fbc.getContext('2d')!;

  fctx.fillStyle = '#7b7160';
  fctx.fillRect(0, 0, 256, 256);
  fbctx.fillStyle = '#808080';
  fbctx.fillRect(0, 0, 256, 256);

  // Grimy dirt mottling & damp discoloration across old cloth
  for (let i = 0; i < 650; i++) {
    const x = rng() * 256, y = rng() * 256;
    const w = 3 + rng() * 14, h = 2 + rng() * 7;
    fctx.fillStyle = rng() > 0.45 ? 'rgba(42, 35, 26, 0.24)' : 'rgba(138, 128, 108, 0.18)';
    fctx.fillRect(x, y, w, h);
  }

  // Organic coarse gauze fibers (no straight horizontal grid lines!)
  for (let i = 0; i < 650; i++) {
    const x = rng() * 256, y = rng() * 256;
    const w = 2 + rng() * 10, h = 1.5 + rng() * 5;
    fctx.fillStyle = rng() > 0.48 ? 'rgba(52, 44, 34, 0.24)' : 'rgba(148, 138, 118, 0.16)';
    fctx.fillRect(x, y, w, h);
    fbctx.fillStyle = rng() > 0.5 ? 'rgba(42, 42, 42, 0.40)' : 'rgba(212, 212, 212, 0.30)';
    fbctx.fillRect(x, y, w, h);
  }

  // Irregular curved wrap fold wisps
  for (let k = 0; k < 20; k++) {
    const y0 = rng() * 256;
    const dy = (rng() - 0.5) * 44;
    const cy = (y0 + y0 + dy) * 0.5 + (rng() - 0.5) * 20;
    fctx.strokeStyle = 'rgba(28, 22, 16, 0.46)';
    fctx.lineWidth = 2.2 + rng() * 2;
    fctx.beginPath(); fctx.moveTo(0, y0); fctx.quadraticCurveTo(128, cy, 256, y0 + dy); fctx.stroke();

    fbctx.strokeStyle = 'rgba(24, 24, 24, 0.65)';
    fbctx.lineWidth = 2.8 + rng() * 2;
    fbctx.beginPath(); fbctx.moveTo(0, y0); fbctx.quadraticCurveTo(128, cy, 256, y0 + dy); fbctx.stroke();
  }

  // Soaked dark dried blood blotches bleeding through gauze around eyes, nose & mouth
  const bleedZones: Array<[number, number, number]> = [
    [108, 116, 26], [148, 116, 24], [128, 152, 34], [126, 184, 30], [92, 84, 22], [164, 146, 20]
  ];
  for (const [bx, by, rad] of bleedZones) {
    const bg = fctx.createRadialGradient(bx, by, 2, bx, by, rad);
    bg.addColorStop(0, 'rgba(54, 4, 7, 0.90)');
    bg.addColorStop(0.55, 'rgba(66, 8, 10, 0.68)');
    bg.addColorStop(1, 'rgba(66, 8, 10, 0)');
    fctx.fillStyle = bg;
    fctx.beginPath(); fctx.arc(bx, by, rad, 0, Math.PI * 2); fctx.fill();
  }
  for (let d = 0; d < 28; d++) {
    const dx = 72 + rng() * 112, dy = 60 + rng() * 110;
    fctx.fillStyle = d % 2 === 0 ? 'rgba(58, 5, 8, 0.62)' : 'rgba(38, 3, 5, 0.52)';
    fctx.fillRect(dx, dy, 2 + rng() * 5, 14 + rng() * 34);
  }

  bandageTex = new THREE.CanvasTexture(fc); bandageTex.encoding = THREE.sRGBEncoding;
  bandageBumpTex = new THREE.CanvasTexture(fbc);

  // 3. Tattered filthy blood-stained torn cloth trousers texture
  const pc = document.createElement('canvas'); pc.width = 256; pc.height = 256;
  const pctx = pc.getContext('2d')!;
  const pbc = document.createElement('canvas'); pbc.width = 256; pbc.height = 256;
  const pbctx = pbc.getContext('2d')!;

  pctx.fillStyle = '#181614';
  pctx.fillRect(0, 0, 256, 256);
  pbctx.fillStyle = '#707070';
  pbctx.fillRect(0, 0, 256, 256);

  // Woven gritty fabric grime, mud splatters, and ragged rips exposing bloody flesh
  for (let i = 0; i < 600; i++) {
    const x = rng() * 256, y = rng() * 256;
    pctx.fillStyle = rng() > 0.5 ? 'rgba(42, 34, 26, 0.35)' : 'rgba(10, 9, 8, 0.45)';
    pctx.fillRect(x, y, 3 + rng() * 9, 2 + rng() * 14);
    pbctx.fillStyle = rng() > 0.5 ? 'rgba(140,140,140,0.4)' : 'rgba(35,35,35,0.5)';
    pbctx.fillRect(x, y, 3 + rng() * 7, 2 + rng() * 10);
  }
  // Ripped knee & shin holes exposing mangled dark bloody leg meat
  for (const [hx, hy, rx, ry] of [[86, 118, 34, 22], [170, 140, 32, 24], [122, 198, 28, 18]]) {
    pctx.fillStyle = '#3e070a';
    pctx.beginPath(); pctx.ellipse(hx, hy, rx, ry, 0.2, 0, Math.PI * 2); pctx.fill();
    pctx.strokeStyle = '#0d0c0a'; pctx.lineWidth = 4; pctx.stroke();
    pbctx.fillStyle = '#202020';
    pbctx.beginPath(); pbctx.ellipse(hx, hy, rx, ry, 0.2, 0, Math.PI * 2); pbctx.fill();
  }
  // Dried mud & blood streaks down legs
  for (let s = 0; s < 26; s++) {
    const sx = rng() * 256, sy = rng() * 220;
    pctx.fillStyle = s % 2 === 0 ? 'rgba(54, 5, 8, 0.65)' : 'rgba(44, 34, 22, 0.55)';
    pctx.fillRect(sx, sy, 3 + rng() * 6, 18 + rng() * 45);
  }

  pantsTex = new THREE.CanvasTexture(pc); pantsTex.encoding = THREE.sRGBEncoding;
  pantsBumpTex = new THREE.CanvasTexture(pbc);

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

function createSculptedTorsoGeo(): THREE.BufferGeometry {
  // Anatomical gaunt hunched torso: narrow waist widening to ribcage, then naturally sloping trapezius shoulders up to the neck
  const geo = new THREE.CylinderGeometry(0.26, 0.19, 0.90, 24, 20, false);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const yn = Math.max(0, Math.min(1, (y + 0.45) / 0.90));

    // V-taper chest peaking at yn ~ 0.72, then sloping/tapering naturally inward to neck collar at yn = 1.0
    let chestExp = 0.78 + Math.sin(Math.min(1, yn / 0.78) * Math.PI * 0.5) * 0.28;
    if (yn > 0.72) {
      const topT = (yn - 0.72) / 0.28;
      chestExp *= 1 - topT * topT * 0.58;
    }
    let depthExp = 0.60 + Math.sin(yn * Math.PI * 0.88) * 0.22;
    if (yn > 0.78) {
      const topT = (yn - 0.78) / 0.22;
      depthExp *= 1 - topT * 0.40;
    }
    x *= chestExp;
    z *= depthExp;

    // Anatomical downward-sloping human shoulders (trapezius drops diagonally down toward deltoids)
    if (yn > 0.64) {
      const shT = (yn - 0.64) / 0.36;
      const radialSlope = Math.max(0, Math.abs(x) - 0.085);
      y -= radialSlope * 0.46 * shT;
      z += shT * 0.07; // slight hunched forward neck/upper back
    }
    if (z < -0.04) z += Math.exp(-(x * x) * 40) * 0.036;

    // Prominent broken rib ridges + deeply hollowed sternum & abdomen
    if (z > 0.03 && yn > 0.34 && yn < 0.82) {
      const sternum = Math.exp(-(x * x) * 85);
      const ribWave = Math.sin(yn * 38) * 0.015 * (1 - sternum);
      z += ribWave - sternum * 0.028;
    }
    if (z > 0.02 && yn > 0.10 && yn < 0.38) {
      z -= 0.030 * Math.sin(((yn - 0.10) / 0.28) * Math.PI);
    }
    const ang = Math.atan2(z, x);
    const grit = Math.sin(ang * 9 + yn * 22) * 0.005;
    x += Math.cos(ang) * grit;
    z += Math.sin(ang) * grit;

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSculptedHeadGeo(): THREE.BufferGeometry {
  // Angular gaunt battered skull (flatter cheeks/temples, brow ridge, crooked jaw — NOT a round sphere)
  const geo = new THREE.SphereGeometry(0.145, 18, 14);
  geo.rotateY(-Math.PI * 0.5);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    x *= 0.84; // narrow gaunt skull width
    y *= 1.30; // taller skull & hanging jaw
    z *= 1.12;

    // Flatten temples & hollow gaunt lower cheeks sharply
    if (Math.abs(x) > 0.065) {
      x = Math.sign(x) * (0.065 + (Math.abs(x) - 0.065) * 0.65);
    }
    // Heavy brow ridge jutting over deep eye pits
    if (z > 0.04 && y > 0.035 && y < 0.085) z += 0.024;
    if (z > 0.04 && y > -0.005 && y < 0.040 && Math.abs(x) > 0.018 && Math.abs(x) < 0.085) {
      z -= 0.036;
    }
    // Narrow elongated broken lower jaw & protruding chin
    if (y < -0.01) {
      const jt = Math.min(1, (-y - 0.01) / 0.17);
      x *= 1 - jt * 0.44;
      if (z > 0.02) z += jt * 0.028;
      // Asymmetric jaw offset for mangled horror silhouette
      x += jt * 0.009;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createRaggedLimbGeo(rTop: number, rBot: number, len: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(rTop, rBot, len, 12, 8);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const t = (y + len * 0.5) / len;
    const ang = Math.atan2(z, x);
    // Ragged irregular tattered cloth folds along leg cylinder
    const fold = 1 + Math.sin(ang * 5 + t * 14) * 0.09 + Math.cos(t * 20) * 0.04;
    x *= fold;
    z *= fold;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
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
  return new THREE.TubeGeometry(curve, 22, wireR, 6, true);
}

/** Samples tight torso surface contour at height y (0..0.90) & angle so chain links hug the body without floating. */
function sampleTorsoRingPoint(yn: number, theta: number): THREE.Vector3 {
  let chestExp = 0.78 + Math.sin(Math.min(1, yn / 0.78) * Math.PI * 0.5) * 0.28;
  if (yn > 0.72) {
    const topT = (yn - 0.72) / 0.28;
    chestExp *= 1 - topT * topT * 0.58;
  }
  let depthExp = 0.60 + Math.sin(yn * Math.PI * 0.88) * 0.22;
  if (yn > 0.78) {
    const topT = (yn - 0.78) / 0.22;
    depthExp *= 1 - topT * 0.40;
  }
  const rBase = 0.19 * (1 - yn) + 0.26 * yn;
  let x = Math.cos(theta) * rBase * chestExp;
  let z = Math.sin(theta) * rBase * depthExp;
  let y = yn * 0.90;
  if (yn > 0.64) {
    const shT = (yn - 0.64) / 0.36;
    z += shT * 0.07;
  }
  // Account for slight sternum hollow & belly hollow + 0.008m link thickness offset so iron sits right on skin
  const sternum = z > 0.03 ? Math.exp(-(x * x) * 60) * 0.015 : 0;
  const nLen = Math.hypot(x, z) || 1;
  const off = 0.011 - sternum;
  x += (x / nLen) * off;
  z += (z / nLen) * off;
  return new THREE.Vector3(x, y, z);
}

/** Places a tight sequence of slim, 90°-interlocked iron chain links hugging the zombie's torso. */
function addChainTorsoWrap(
  parent: THREE.Group,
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
    const yn = Math.max(0.08, Math.min(0.76, ynCenter + Math.sin(th + phase) * ynTiltAmp));
    loopPts.push(sampleTorsoRingPoint(yn, th));
  }
  const curve = new THREE.CatmullRomCurve3(loopPts, true);
  const totalLen = curve.getLength();
  const pitch = 0.029; // slim 5.2cm stadium links spaced 2.9cm apart interlock cleanly link-inside-link
  const linkCount = Math.max(24, Math.round(totalLen / pitch));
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

let chainedForearmFade: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null = null;
let chainedLegFade: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null = null;
let chainedRagTex: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null = null;

/** Builds an articulated, lean, chain-shackled zombie rig (1.88m) — ONLY entity using createWoundChainTexture(). */
export function buildChainedZombieVisual(scale = 1.0): ZombieVisualRig {
  ensureChainedTextures();
  if (!chainedForearmFade) {
    chainedForearmFade = createWoundChainTexture('#5a5045', '#421111', 88412);
    chainedLegFade = createWoundChainTexture('#2e2c28', '#330c0e', 88423);
    chainedRagTex = createWoundChainTexture('#463d34', '#3d0b0d', 88435);
  }

  const fleshMat = new THREE.MeshStandardMaterial({
    map: chainedRagTex!.map,
    bumpMap: chainedRagTex!.bumpMap,
    bumpScale: 0.03,
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.01
  });
  const forearmMat = new THREE.MeshStandardMaterial({
    map: chainedForearmFade!.map,
    bumpMap: chainedForearmFade!.bumpMap,
    bumpScale: 0.03,
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.01
  });
  const goreMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x3b0d0f).convertSRGBToLinear(),
    bumpMap: torsoBumpTex,
    bumpScale: 0.03,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.01
  });
  const bandageMat = new THREE.MeshStandardMaterial({
    map: bandageTex,
    bumpMap: bandageBumpTex,
    bumpScale: 0.028,
    color: 0xd8cfc2,
    roughness: 0.92,
    metalness: 0.0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.01
  });
  const bandageBloodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x4b1817).convertSRGBToLinear(),
    map: bandageTex,
    bumpMap: bandageBumpTex,
    bumpScale: 0.028,
    roughness: 0.92,
    metalness: 0.0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.01
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    map: chainedLegFade!.map,
    bumpMap: chainedLegFade!.bumpMap,
    bumpScale: 0.03,
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.01
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x1e1915).convertSRGBToLinear(),
    bumpMap: chainedLegFade!.bumpMap,
    bumpScale: 0.03,
    roughness: 0.92,
    metalness: 0.0
  });
  const chainMat = new THREE.MeshStandardMaterial({
    map: chainTex,
    bumpMap: torsoBumpTex,
    bumpScale: 0.008,
    roughness: 0.72,
    metalness: 0.56,
    envMapIntensity: 0.04
  });

  // Slightly thin & hunched 1.88m proportions (wound/chain texture applied directly on torso mesh, zero barrel garment)
  const rig = buildHumanoidRig({
    height: 1.88,
    shoulderWidth: 0.40,
    hipWidth: 0.195,
    armScale: 1.0,
    legScale: 0.98,
    hunchAngle: 0.16,
    torsoWidth: 0.195,
    waistWidth: 0.15,
    torsoDepthScale: 0.64,
    armThickness: 0.82,
    legThickness: 0.86,
    handScale: 0.92,
    headScale: [0.88, 1.10, 0.94],
    materials: {
      skin: forearmMat,
      torso: fleshMat,
      forearm: forearmMat,
      pants: pantsMat,
      boots: bootMat,
      head: bandageMat,
      neck: fleshMat
    }
  });

  const group = rig.root;
  if (scale !== 1.0) group.scale.setScalar(scale);

  // Exposed decayed wound stripe on torso chest
  const ribWound = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.12, 0.24, 8, 1, true, -0.55, 1.10),
    goreMat
  );
  ribWound.scale.set(1.0, 1.0, 0.70);
  ribWound.position.set(0.02, 0.36, 0.025);
  rig.spine.add(ribWound);

  // Realistic slim interlocking dark rusted iron chains hugging the torso & waist
  const chainLinkGeo = createChainLinkGeo(0.011, 0.0095, 0.0046);
  addChainTorsoWrap(rig.spine, 0.44, 0.09, 0.32, chainLinkGeo, chainMat);
  addChainTorsoWrap(rig.spine, 0.30, -0.09, -0.22, chainLinkGeo, chainMat);
  addChainTorsoWrap(rig.spine, 0.12, 0.03, 0.10, chainLinkGeo, chainMat);

  // Rusted iron shackles & dangling chains at BOTH wrists and shoulders
  const hangingChains: Array<{ grp: THREE.Group; shoulder: THREE.Group; elbow?: THREE.Group; wrist?: THREE.Group }> = [];
  const attachHangingChain = (pivot: THREE.Group, yOffset: number, links: number, shackleR: number, chainMeta?: { shoulder: THREE.Group; elbow?: THREE.Group; wrist?: THREE.Group }) => {
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(shackleR, 0.011, 6, 14), chainMat);
    cuff.rotation.x = Math.PI * 0.5;
    cuff.position.y = yOffset;
    pivot.add(cuff);

    const chainGrp = new THREE.Group();
    chainGrp.position.set(0, yOffset - 0.01, shackleR * 0.9);
    for (let li = 0; li < links; li++) {
      const link = new THREE.Mesh(chainLinkGeo, chainMat);
      link.rotation.z = Math.PI * 0.5;
      link.rotation.y = li % 2 === 0 ? 0.15 : Math.PI * 0.5 + 0.15;
      link.position.y = -li * 0.026;
      chainGrp.add(link);
    }
    pivot.add(chainGrp);
    if (chainMeta) hangingChains.push({ grp: chainGrp, ...chainMeta });
  };
  attachHangingChain(rig.leftWrist, 0.01, 6, 0.048, { shoulder: rig.leftShoulder, elbow: rig.leftElbow, wrist: rig.leftWrist });
  attachHangingChain(rig.rightWrist, 0.01, 7, 0.048, { shoulder: rig.rightShoulder, elbow: rig.rightElbow, wrist: rig.rightWrist });
  attachHangingChain(rig.leftShoulder, -0.04, 4, 0.068, { shoulder: rig.leftShoulder });
  attachHangingChain(rig.rightShoulder, -0.04, 4, 0.068, { shoulder: rig.rightShoulder });

  // Compact rusted iron padlock & dangling waist tail
  const lockHook = sampleTorsoRingPoint(0.14, Math.PI * 0.5 - 0.32);
  const lockGrp = new THREE.Group();
  lockGrp.position.set(lockHook.x, lockHook.y - 0.02, lockHook.z + 0.016);
  const padlockBody = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.030, 0.062, 6), chainMat);
  padlockBody.scale.set(1.0, 1.0, 0.55);
  lockGrp.add(padlockBody);
  const padlockShackle = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.005, 6, 12, Math.PI), chainMat);
  padlockShackle.position.y = 0.030;
  lockGrp.add(padlockShackle);
  rig.spine.add(lockGrp);

  const tailAnchor = sampleTorsoRingPoint(0.12, Math.PI * 0.5 + 0.48);
  const chainTail = new THREE.Group();
  chainTail.position.set(tailAnchor.x, tailAnchor.y - 0.01, tailAnchor.z + 0.01);
  for (let li = 0; li < 8; li++) {
    const link = new THREE.Mesh(chainLinkGeo, chainMat);
    link.rotation.z = Math.PI * 0.5;
    link.position.y = -li * 0.028;
    link.rotation.y = li % 2 === 0 ? 0.1 : Math.PI * 0.5 + 0.1;
    chainTail.add(link);
  }
  rig.spine.add(chainTail);

  // Layered tilted blood-stained bandage rings + open-ended cloth strips around head
  const wrapSpecs: Array<[number, number, number, number, number, boolean]> = [
    [0.14, 0.01, 0.116, Math.PI * 0.5 + 0.18, -0.14, false],
    [0.10, 0.01, 0.120, Math.PI * 0.5 - 0.16, 0.12, true],
    [0.06, 0.01, 0.114, Math.PI * 0.5 + 0.22, 0.09, true],
    [0.18, 0.01, 0.106, Math.PI * 0.5 + 0.28, 0.20, false]
  ];
  for (const [wy, wz, rad, rx, rz, bloody] of wrapSpecs) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(rad, 0.018, 6, 14),
      bloody ? bandageBloodyMat : bandageMat
    );
    ring.scale.set(0.92, 1.12, 1.0);
    ring.position.set(0, wy, wz);
    ring.rotation.set(rx, 0, rz);
    rig.head.add(ring);
  }
  const looseTailL = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.010, 0.15, 5, 1, true), bandageMat);
  looseTailL.scale.set(1.2, 1.0, 0.25);
  looseTailL.position.set(-0.095, 0.02, 0.02);
  looseTailL.rotation.set(0.18, -0.35, -0.22);
  rig.head.add(looseTailL);

  const looseTailR = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.009, 0.13, 5, 1, true), bandageBloodyMat);
  looseTailR.scale.set(1.2, 1.0, 0.25);
  looseTailR.position.set(0.090, 0.03, -0.02);
  looseTailR.rotation.set(-0.14, 0.42, 0.28);
  rig.head.add(looseTailR);

  enableHierarchyShadows(group, isMobileDevice);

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
  groundShadow.scale.set(0.95, 1, 1.32);
  groundShadow.position.set(0, 0.018, 0.14);
  groundShadow.renderOrder = 2;
  groundShadow.userData.isContactShadow = true;
  group.add(groundShadow);

  animateEntity(rig, 0, 0, 'walkZombieLimp');

  const onCustomUpdate = (_dt: number, time: number, isWalking: boolean) => {
    animateEntity(rig, time, isWalking ? 1.0 : 0, 'walkZombieLimp');
    // Gravity-plumb chains hang vertically down from spine & bent wrists with gentle sway
    const swayZ = isWalking ? Math.sin(time * 4.0) * 0.14 : Math.sin(time * 1.5) * 0.04;
    chainTail.rotation.x = -rig.spine.rotation.x;
    chainTail.rotation.z = -rig.spine.rotation.z + swayZ;
    for (const hc of hangingChains) {
      const sumX = rig.spine.rotation.x + hc.shoulder.rotation.x + (hc.elbow?.rotation.x || 0) + (hc.wrist?.rotation.x || 0);
      hc.grp.rotation.x = -sumX;
      hc.grp.rotation.z = -rig.spine.rotation.z + swayZ * 0.6;
    }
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
    headThresholdY: rig.headThresholdY * scale,
    totalHeight: 1.88 * scale
  };
}
