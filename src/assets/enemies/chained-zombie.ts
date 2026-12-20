import * as THREE from 'three';
import type { ZombieVisualRig } from './zombie-types';
import {
  enableHierarchyShadows,
  getSharedContactShadowGeo,
  getSharedContactShadowTexture,
  isMobileDevice
} from '../../core/textures';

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

  // Woven linen gauze mesh threads
  fctx.strokeStyle = 'rgba(54, 46, 36, 0.22)';
  fctx.lineWidth = 1;
  fbctx.strokeStyle = 'rgba(195, 195, 195, 0.28)';
  fbctx.lineWidth = 1;
  for (let g = 0; g < 256; g += 5) {
    fctx.beginPath(); fctx.moveTo(0, g); fctx.lineTo(256, g); fctx.stroke();
    fctx.beginPath(); fctx.moveTo(g, 0); fctx.lineTo(g, 256); fctx.stroke();
    fbctx.beginPath(); fbctx.moveTo(0, g); fbctx.lineTo(256, g); fbctx.stroke();
  }

  // Overlapping diagonal cloth strip borders & fold shadows
  for (let s = -40; s < 290; s += 26) {
    fctx.strokeStyle = 'rgba(28, 22, 16, 0.56)';
    fctx.lineWidth = 3;
    fctx.beginPath(); fctx.moveTo(0, s); fctx.lineTo(256, s + 28); fctx.stroke();
    fctx.strokeStyle = 'rgba(146, 136, 114, 0.35)';
    fctx.lineWidth = 2;
    fctx.beginPath(); fctx.moveTo(0, s + 3); fctx.lineTo(256, s + 31); fctx.stroke();

    fbctx.strokeStyle = '#383838';
    fbctx.lineWidth = 3.5;
    fbctx.beginPath(); fbctx.moveTo(0, s); fbctx.lineTo(256, s + 28); fbctx.stroke();
    fbctx.strokeStyle = '#d4d4d4';
    fbctx.lineWidth = 2.5;
    fbctx.beginPath(); fbctx.moveTo(0, s + 4); fbctx.lineTo(256, s + 32); fbctx.stroke();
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

/** Builds a completely armless, hunched, chain-bound, mangled zombie visual rig. */
export function buildChainedZombieVisual(scale = 1.0): ZombieVisualRig {
  ensureChainedTextures();
  const group = new THREE.Group();
  if (scale !== 1.0) group.scale.setScalar(scale);

  const fleshMat = new THREE.MeshStandardMaterial({
    map: torsoTex,
    bumpMap: torsoBumpTex,
    bumpScale: 0.045,
    roughnessMap: roughTex,
    roughness: 0.86,
    metalness: 0.02,
    envMapIntensity: 0.01
  });
  const goreMat = new THREE.MeshStandardMaterial({
    color: 0x3b0508,
    bumpMap: torsoBumpTex,
    bumpScale: 0.035,
    roughness: 0.48,
    metalness: 0.04,
    envMapIntensity: 0.01
  });
  const boneMat = new THREE.MeshStandardMaterial({
    color: 0x8d8272,
    roughness: 0.88,
    envMapIntensity: 0.01
  });
  const bandageMat = new THREE.MeshStandardMaterial({
    map: bandageTex,
    bumpMap: bandageBumpTex,
    bumpScale: 0.028,
    roughness: 0.94,
    metalness: 0.0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.01
  });
  const bandageBloodyMat = new THREE.MeshStandardMaterial({
    color: 0x4b1817,
    map: bandageTex,
    bumpMap: bandageBumpTex,
    bumpScale: 0.032,
    roughness: 0.88,
    side: THREE.DoubleSide,
    envMapIntensity: 0.01
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    map: pantsTex,
    bumpMap: pantsBumpTex,
    bumpScale: 0.038,
    roughness: 0.96,
    envMapIntensity: 0.01
  });
  const chainMat = new THREE.MeshStandardMaterial({
    map: chainTex,
    bumpMap: torsoBumpTex,
    bumpScale: 0.008,
    roughness: 0.72,
    metalness: 0.52,
    envMapIntensity: 0.04
  });

  // Legs aligned so bottom of foot sole sits flush at y = 0.00 (no ground sinking!)
  const hipY = 0.92;
  const thighGeo = createRaggedLimbGeo(0.118, 0.088, 0.48);
  const calfGeo = createRaggedLimbGeo(0.086, 0.058, 0.46);
  const footGeo = new THREE.CapsuleGeometry(0.058, 0.14, 6, 10);

  const makeLeg = (sx: number) => {
    const legG = new THREE.Group();
    legG.position.set(sx, hipY, 0);
    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    thigh.position.y = -0.22; legG.add(thigh);

    const kneeG = new THREE.Group();
    kneeG.position.set(0, -0.44, 0);
    const shin = new THREE.Mesh(calfGeo, pantsMat);
    shin.position.y = -0.20; kneeG.add(shin);
    // Ragged frayed trouser cuff flaps around shin/ankle
    for (let f = 0; f < 4; f++) {
      const a = (f / 4) * Math.PI * 2 + sx;
      const flap = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.15), pantsMat);
      flap.position.set(Math.cos(a) * 0.075, -0.30, Math.sin(a) * 0.075);
      flap.rotation.y = -a + Math.PI * 0.5;
      flap.rotation.x = 0.18;
      kneeG.add(flap);
    }
    const foot = new THREE.Mesh(footGeo, fleshMat);
    foot.rotation.x = Math.PI * 0.5;
    foot.position.set(0, -0.42, 0.06); kneeG.add(foot);
    legG.add(kneeG);
    return { legG, kneeG };
  };
  const { legG: legL, kneeG: kneeL } = makeLeg(-0.15);
  const { legG: legR, kneeG: kneeR } = makeLeg(0.15);
  group.add(legL, legR);

  const pelvis = new THREE.Mesh(createRaggedLimbGeo(0.19, 0.21, 0.18), pantsMat);
  pelvis.scale.set(1.25, 1.0, 0.72);
  pelvis.position.set(0, hipY, 0);
  group.add(pelvis);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, hipY, 0);
  group.add(torsoPivot);

  const torsoMesh = new THREE.Mesh(createSculptedTorsoGeo(), fleshMat);
  torsoMesh.position.y = 0.45;
  torsoPivot.add(torsoMesh);

  // Anatomical downward-sloping shoulder deltoids + short severed upper-arm stumps (no circular sphere blobs!)
  const stumpGeo = createRaggedLimbGeo(0.068, 0.044, 0.18);
  for (const sx of [-1, 1]) {
    const shGrp = new THREE.Group();
    shGrp.position.set(sx * 0.215, 0.72, 0.02);
    shGrp.rotation.set(0.18, 0, sx * 0.36);

    const upperArm = new THREE.Mesh(stumpGeo, fleshMat);
    upperArm.position.y = -0.06;
    shGrp.add(upperArm);

    const stumpCap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.036, 0.035, 9), goreMat);
    stumpCap.position.y = -0.15;
    shGrp.add(stumpCap);

    const boneTip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.019, 0.045, 7), boneMat);
    boneTip.position.set(sx * 0.008, -0.17, 0);
    shGrp.add(boneTip);

    torsoPivot.add(shGrp);
  }

  // Realistic slim interlocking dark rusted iron chains hugging the torso & waist (NO huge donut rings!)
  const chainLinkGeo = createChainLinkGeo(0.011, 0.0095, 0.0046);
  addChainTorsoWrap(torsoPivot, 0.59, 0.11, 0.35, chainLinkGeo, chainMat);
  addChainTorsoWrap(torsoPivot, 0.44, -0.10, -0.25, chainLinkGeo, chainMat);
  addChainTorsoWrap(torsoPivot, 0.21, 0.03, 0.10, chainLinkGeo, chainMat);

  // Compact rusted iron padlock hooked at waist + slim dangling chain tail
  const lockHook = sampleTorsoRingPoint(0.21, Math.PI * 0.5 - 0.32);
  const lockGrp = new THREE.Group();
  lockGrp.position.set(lockHook.x, lockHook.y - 0.025, lockHook.z + 0.018);
  const padlockBody = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.068, 0.024), chainMat);
  lockGrp.add(padlockBody);
  const padlockShackle = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.005, 6, 12, Math.PI), chainMat);
  padlockShackle.position.y = 0.032;
  lockGrp.add(padlockShackle);
  torsoPivot.add(lockGrp);

  const tailAnchor = sampleTorsoRingPoint(0.20, Math.PI * 0.5 + 0.48);
  const chainTail = new THREE.Group();
  chainTail.position.set(tailAnchor.x, tailAnchor.y - 0.015, tailAnchor.z + 0.01);
  for (let li = 0; li < 9; li++) {
    const link = new THREE.Mesh(chainLinkGeo, chainMat);
    link.rotation.z = Math.PI * 0.5;
    link.position.y = -li * 0.028;
    link.rotation.y = li % 2 === 0 ? 0.1 : Math.PI * 0.5 + 0.1;
    chainTail.add(link);
  }
  torsoPivot.add(chainTail);

  const woundLayer = new THREE.Group();
  torsoPivot.add(woundLayer);

  // Hunched sunken head wrapped completely in layered dirty bloody bandages
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.85, 0.07);
  const neck = new THREE.Mesh(createRaggedLimbGeo(0.082, 0.115, 0.11), fleshMat);
  neck.position.y = 0.03;
  neck.rotation.x = 0.24;
  headPivot.add(neck);

  const headMesh = new THREE.Mesh(createSculptedHeadGeo(), bandageMat);
  headMesh.position.set(0, 0.20, 0.03);
  headPivot.add(headMesh);

  // Layered 3D overlapping diagonal bandage wraps across forehead, eyes, cheeks & jaw + loose torn gauze ends
  const wrapSpecs: Array<[number, number, number, number, number, number, boolean]> = [
    [0.245, 0.028, 0.048, 0.118, 0.18, -0.14, false],
    [0.205, 0.032, 0.052, 0.122, -0.16, 0.12, true],
    [0.160, 0.032, 0.046, 0.116, 0.22, 0.09, true],
    [0.115, 0.036, 0.044, 0.102, -0.12, -0.18, false],
    [0.290, 0.028, 0.044, 0.108, 0.28, 0.20, false]
  ];
  for (const [wy, wz, bh, rad, rx, rz, bloody] of wrapSpecs) {
    const strip = new THREE.Mesh(
      new THREE.CylinderGeometry(rad, rad * 0.98, bh, 18, 1, true),
      bloody ? bandageBloodyMat : bandageMat
    );
    strip.scale.set(0.92, 1.0, 1.24);
    strip.position.set(0, wy, wz);
    strip.rotation.set(rx, 0, rz);
    headPivot.add(strip);
  }
  // Loose tattered gauze tail strips dangling along jaw & cheek
  const looseTailL = new THREE.Mesh(new THREE.PlaneGeometry(0.036, 0.16), bandageMat);
  looseTailL.position.set(-0.105, 0.10, 0.04);
  looseTailL.rotation.set(0.18, -0.35, -0.22);
  headPivot.add(looseTailL);

  const looseTailR = new THREE.Mesh(new THREE.PlaneGeometry(0.032, 0.13), bandageBloodyMat);
  looseTailR.position.set(0.095, 0.11, -0.02);
  looseTailR.rotation.set(-0.14, 0.42, 0.28);
  headPivot.add(looseTailR);

  torsoPivot.add(headPivot);

  enableHierarchyShadows(group, isMobileDevice);

  // Soft directional contact & cast ground shadow under zombie feet (never clips below terrain/asphalt)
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

  return {
    variant: 'chained-armless',
    group,
    torsoPivot,
    headPivot,
    legL,
    legR,
    kneeL,
    kneeR,
    groundShadow,
    groundShadowMat,
    chainTail,
    woundLayer,
    torsoHalfW: 0.29,
    torsoHalfD: 0.185,
    headThresholdY: 1.56 * scale,
    totalHeight: 2.00 * scale
  };
}
