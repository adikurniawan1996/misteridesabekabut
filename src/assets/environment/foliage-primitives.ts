import * as THREE from 'three';

export interface FoliageGeomBuffer {
  pos: number[];
  norm: number[];
  uv: number[];
}

export function appendGeometry(target: FoliageGeomBuffer, geom: THREE.BufferGeometry) {
  const g = geom.index ? geom.toNonIndexed() : geom;
  const p = (g.attributes.position as THREE.BufferAttribute).array;
  const n = (g.attributes.normal as THREE.BufferAttribute).array;
  const u = (g.attributes.uv as THREE.BufferAttribute).array;
  for (let i = 0; i < p.length; i++) target.pos.push(p[i]);
  for (let i = 0; i < n.length; i++) target.norm.push(n[i]);
  for (let i = 0; i < u.length; i++) target.uv.push(u[i]);
}

const _tubePrev = new THREE.Vector3();
const _tubeTan = new THREE.Vector3();
const _tubeUp = new THREE.Vector3(0, 1, 0);
const _tubeSide = new THREE.Vector3();
const _tubeBin = new THREE.Vector3();

export function addCurvedBranchTube(
  buf: FoliageGeomBuffer,
  points: THREE.Vector3[],
  radii: number[],
  rSegs = 6,
  uvScaleY = 0.35
) {
  const rings0 = points.length;
  if (rings0 < 2) return;
  // Main trunks (start buried below ground): add intermediate rings, smoother radial sides & organic buttressed root flare
  let rootFlare = false;
  if (radii[0] >= 0.4 && points[0].y < -0.2) {
    const np: THREE.Vector3[] = [];
    const nr: number[] = [];
    // Subdivide base segment + lower trunk segment so the flare curves smoothly like a real tree base
    for (const t of [0.0, 0.25, 0.50, 0.72, 0.88]) {
      np.push(new THREE.Vector3().lerpVectors(points[0], points[1], t));
      nr.push(radii[0] + (radii[1] - radii[0]) * t);
    }
    np.push(points[1]);
    nr.push(radii[1]);
    if (points.length >= 3) {
      np.push(new THREE.Vector3().lerpVectors(points[1], points[2], 0.42));
      nr.push(radii[1] + (radii[2] - radii[1]) * 0.42);
    }
    for (let i = 2; i < points.length; i++) {
      np.push(points[i]);
      nr.push(radii[i]);
    }
    points = np;
    radii = nr;
    rSegs = Math.max(rSegs, 10);
    rootFlare = true;
  }
  const rings = points.length;
  const ringVerts: Array<Array<{ x: number; y: number; z: number; nx: number; ny: number; nz: number; u: number; v: number }>> = [];
  let vCoord = 0;
  for (let r = 0; r < rings; r++) {
    const pt = points[r];
    if (r === 0) _tubeTan.subVectors(points[1], pt);
    else if (r === rings - 1) _tubeTan.subVectors(pt, points[r - 1]);
    else _tubeTan.subVectors(points[r + 1], points[r - 1]);
    if (r > 0) vCoord += pt.distanceTo(_tubePrev) * uvScaleY;
    _tubePrev.copy(pt);
    if (_tubeTan.lengthSq() < 1e-6) _tubeTan.set(0, 1, 0);
    else _tubeTan.normalize();

    if (Math.abs(_tubeTan.dot(_tubeUp)) > 0.94) _tubeSide.set(1, 0, 0).cross(_tubeTan).normalize();
    else _tubeSide.copy(_tubeUp).cross(_tubeTan).normalize();
    _tubeBin.copy(_tubeTan).cross(_tubeSide).normalize();

    const rad = radii[r];
    const row = [];
    // Compute smooth outward flare normal tilt for lower rings so light rolls naturally into the ground
    let flareTiltY = 0;
    if (rootFlare && pt.y < 1.75) {
      const tf0 = Math.max(0, Math.min(1, 1 - Math.max(pt.y, -0.15) / 1.75));
      flareTiltY = tf0 * tf0 * 0.68;
    }
    for (let s = 0; s <= rSegs; s++) {
      // Exact wrap at seam (s===rSegs uses ang=0) so vertex positions & normals match identically
      const ang = s === rSegs ? 0 : (s / rSegs) * Math.PI * 2;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      let flute = r <= 1 ? 1.0 + 0.14 * Math.sin(ang * 4.0 + r * 0.5) : 1.0;
      if (rootFlare && pt.y < 1.85) {
        const tf = Math.max(0, Math.min(1, 1 - Math.max(pt.y, -0.15) / 1.85));
        // Pure integer harmonics guarantee 100% periodic seamlessness around the trunk!
        const buttress = 0.5 + 0.5 * Math.cos(ang * 5.0 + 0.6);
        const asym = 0.5 + 0.5 * Math.sin(ang * 3.0 + 0.9);
        const lobe = Math.pow(buttress, 2.2) * (0.72 + 0.28 * asym);
        flute = (1.0 + 0.04 * Math.sin(ang * 7.0)) * (1.0 + tf * tf * (0.14 + 0.58 * lobe));
      }
      const rx = _tubeSide.x * ca + _tubeBin.x * sa;
      const ry = _tubeSide.y * ca + _tubeBin.y * sa;
      const rz = _tubeSide.z * ca + _tubeBin.z * sa;
      let nx = rx, ny = ry + flareTiltY, nz = rz;
      if (flareTiltY > 0) {
        const inv = 1 / Math.hypot(nx, ny, nz);
        nx *= inv; ny *= inv; nz *= inv;
      }
      row.push({
        x: pt.x + rx * rad * flute,
        y: pt.y + ry * rad * flute,
        z: pt.z + rz * rad * flute,
        nx, ny, nz,
        u: s / rSegs,
        v: vCoord
      });
    }
    ringVerts.push(row);
  }
  for (let r = 0; r < rings - 1; r++) {
    const rowA = ringVerts[r], rowB = ringVerts[r + 1];
    for (let s = 0; s < rSegs; s++) {
      const a = rowA[s], b = rowA[s + 1], c = rowB[s], d = rowB[s + 1];
      buf.pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      buf.norm.push(a.nx, a.ny, a.nz, b.nx, b.ny, b.nz, c.nx, c.ny, c.nz);
      buf.uv.push(a.u, a.v, b.u, b.v, c.u, c.v);
      buf.pos.push(b.x, b.y, b.z, d.x, d.y, d.z, c.x, c.y, c.z);
      buf.norm.push(b.nx, b.ny, b.nz, d.nx, d.ny, d.nz, c.nx, c.ny, c.nz);
      buf.uv.push(b.u, b.v, d.u, d.v, c.u, c.v);
    }
  }
}

/**
 * Adds organic curved buttress/surface roots hugging the terrain and plunging cleanly underground
 * so trunks never look pasted onto flat grass (even on gentle slopes).
 */
export function addSurfaceRoots(
  buf: FoliageGeomBuffer,
  seed: number,
  count: number,
  trunkBaseR: number,
  spreadR: number,
  topY = 0.72
) {
  for (let i = 0; i < count; i++) {
    const h1 = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
    const f1 = h1 - Math.floor(h1);
    const h2 = Math.sin(seed * 39.3468 + i * 11.135) * 24634.6345;
    const f2 = h2 - Math.floor(h2);

    const ang = (i / count) * Math.PI * 2 + (f1 - 0.5) * 0.55;
    const bend = (f2 - 0.5) * 0.42;
    const rLen = spreadR * (0.82 + f1 * 0.36);
    const ryTop = topY * (0.76 + f2 * 0.36);
    const rootR0 = trunkBaseR * (0.29 + f1 * 0.08);
    const rootR1 = rootR0 * 0.62;
    const rootR2 = rootR0 * 0.36;
    const rootR3 = Math.max(0.03, rootR0 * 0.16);

    const ca0 = Math.cos(ang), sa0 = Math.sin(ang);
    const ca1 = Math.cos(ang + bend * 0.55), sa1 = Math.sin(ang + bend * 0.55);
    const ca2 = Math.cos(ang + bend), sa2 = Math.sin(ang + bend);

    addCurvedBranchTube(
      buf,
      [
        new THREE.Vector3(ca0 * trunkBaseR * 0.34, ryTop, sa0 * trunkBaseR * 0.34),
        new THREE.Vector3(ca1 * (trunkBaseR * 0.78 + rLen * 0.28), ryTop * 0.28, sa1 * (trunkBaseR * 0.78 + rLen * 0.28)),
        new THREE.Vector3(ca2 * (trunkBaseR * 0.72 + rLen * 0.66), 0.04, sa2 * (trunkBaseR * 0.72 + rLen * 0.66)),
        new THREE.Vector3(ca2 * (trunkBaseR * 0.70 + rLen), -0.52, sa2 * (trunkBaseR * 0.70 + rLen))
      ],
      [rootR0, rootR1, rootR2, rootR3],
      4,
      0.52
    );
  }
}

export function applyTrunkAoVertexColors(buf: FoliageGeomBuffer): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
  const vertCount = buf.pos.length / 3;
  const vCols = new Float32Array(vertCount * 3);
  for (let vi = 0; vi < vertCount; vi++) {
    const ni = vi * 3;
    const py = buf.pos[ni + 1];
    const distXZ = Math.hypot(buf.pos[ni], buf.pos[ni + 2]);
    const hFrac = Math.max(0, Math.min(1, py / 2.8));
    // Deep damp ambient occlusion near ground & exposed surface roots so base blends smoothly into forest floor
    const ao = 0.44 + hFrac * 0.58;
    const soilH = Math.max(0, Math.min(1, 1 - Math.max(py, -0.05) / 1.65));
    const rootMoss = distXZ > 0.72 && py < 0.75 ? Math.min(1, (distXZ - 0.72) * 1.15) * 0.35 : 0;
    const soil = Math.min(0.84, soilH * soilH * 0.78 + rootMoss);
    vCols[ni] = (ao * 0.95) * (1 - soil) + 0.14 * soil;
    vCols[ni + 1] = (ao * 0.98) * (1 - soil) + 0.17 * soil;
    vCols[ni + 2] = (ao * 0.88) * (1 - soil) + 0.10 * soil;
  }
  // Keep smooth radial + flare normals so headlights & flashlights shade the 3D bark relief naturally!
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.norm, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(vCols, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
  return geo;
}

export const _shellZ = new THREE.Vector3(0, 0, 1);
export const _shellUp = new THREE.Vector3(0, 1, 0);
export const _shellOut = new THREE.Vector3();
export const _shellQuat = new THREE.Quaternion();

export function addCuppedLeafSpray(
  buf: FoliageGeomBuffer,
  cx: number,
  cy: number,
  cz: number,
  sz: number,
  rand: () => number,
  outX = 0,
  outY = 0.6,
  outZ = 1,
  aspect = 1.0,
  cupAmt = 0.24,
  crossed = true
) {
  const makeCard = (rotOffset: number, scaleMul: number, tiltPitch: number) => {
    const w = sz * scaleMul, h = sz * aspect * scaleMul;
    const card = new THREE.PlaneGeometry(w, h, 1, 2);
    const sp = card.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < sp.count; k++) {
      let x = sp.getX(k), y = sp.getY(k);
      const ny = y / (h * 0.5);
      if (Math.abs(ny) > 0.5) x *= 0.78;
      const archZ = (ny === 0 ? 0.14 : -0.18) * w * cupAmt * 2.2;
      sp.setXYZ(k, x, y, archZ);
    }
    card.rotateX(tiltPitch);
    card.rotateZ((rand() - 0.5) * 0.95);
    if (rotOffset !== 0) card.rotateY(rotOffset);
    _shellOut.set(outX + (rand() - 0.5) * 0.36, outY + (rand() - 0.5) * 0.32, outZ + (rand() - 0.5) * 0.36).normalize();
    _shellQuat.setFromUnitVectors(_shellZ, _shellOut);
    card.applyQuaternion(_shellQuat);
    card.translate(cx, cy, cz);
    card.computeVertexNormals();
    appendGeometry(buf, card);
  };
  makeCard(0, 1.0, -0.14);
  if (crossed) makeCard(Math.PI * 0.42, 0.88, 0.16);
}

export function addRadiallyAnchoredSpray(
  buf: FoliageGeomBuffer,
  cx: number,
  cy: number,
  cz: number,
  sz: number,
  rand: () => number,
  outX: number,
  outY: number,
  outZ: number,
  aspect = 1.05,
  droopAmt = 0.22,
  crossed = true
) {
  const makeWing = (rotSpin: number, scaleMul: number) => {
    const w = sz * scaleMul, h = sz * aspect * scaleMul;
    const card = new THREE.PlaneGeometry(w, h, 1, 2);
    const sp = card.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < sp.count; k++) {
      let x = sp.getX(k), y = sp.getY(k);
      const ny = y / (h * 0.5);
      if (ny > 0.5) x *= 0.76;
      else if (ny < -0.5) x *= 0.56;
      const distNorm = (ny + 1.0) * 0.5;
      const archZ = (Math.sin(distNorm * Math.PI) * 0.16 - Math.pow(distNorm, 2) * droopAmt) * w;
      sp.setXYZ(k, x, y + h * 0.44, archZ);
    }
    if (rotSpin !== 0) card.rotateY(rotSpin);
    _shellOut.set(outX + (rand() - 0.5) * 0.22, outY + (rand() - 0.5) * 0.16, outZ + (rand() - 0.5) * 0.22).normalize();
    _shellQuat.setFromUnitVectors(_shellUp, _shellOut);
    card.applyQuaternion(_shellQuat);
    card.translate(cx, cy, cz);
    card.computeVertexNormals();
    appendGeometry(buf, card);
  };
  makeWing((rand() - 0.5) * 0.45, 1.0);
  if (crossed) makeWing(Math.PI * 0.46 + (rand() - 0.5) * 0.3, 0.86);
}

export function buildVolumetricCrownGeo(
  buf: FoliageGeomBuffer,
  cx: number,
  cy: number,
  cz: number,
  radX: number,
  radY: number,
  upBias = 0.28,
  aoMin = 0.42,
  sphereBlend = 0.86
): THREE.BufferGeometry {
  const pos = buf.pos, norm = buf.norm;
  const vCount = pos.length / 3;
  const colors = new Float32Array(vCount * 3);
  const keepBlend = 1.0 - sphereBlend;
  for (let i = 0; i < vCount; i++) {
    const i3 = i * 3;
    const dx = (pos[i3] - cx) / radX;
    const dy = (pos[i3 + 1] - cy) / radY;
    const dz = (pos[i3 + 2] - cz) / radX;
    let snx = dx, sny = dy * 0.85 + upBias, snz = dz;
    const sLen = Math.hypot(snx, sny, snz) || 1;
    snx /= sLen; sny /= sLen; snz /= sLen;

    const nx = snx * sphereBlend + norm[i3] * keepBlend;
    const ny = sny * sphereBlend + norm[i3 + 1] * keepBlend;
    const nz = snz * sphereBlend + norm[i3 + 2] * keepBlend;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    norm[i3] = nx / nLen; norm[i3 + 1] = ny / nLen; norm[i3 + 2] = nz / nLen;

    const distN = Math.min(1.18, Math.hypot(dx, dy, dz));
    const hN = Math.max(0, Math.min(1, (dy + 0.85) * 0.56));
    const ao = Math.max(aoMin, Math.min(1.05, aoMin + distN * (1 - aoMin) * 0.58 + hN * 0.30));
    colors[i3] = ao * 0.96;
    colors[i3 + 1] = ao;
    colors[i3 + 2] = ao * 0.93;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}
