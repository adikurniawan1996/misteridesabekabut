import * as THREE from 'three';
import type { HumanoidRig } from './HumanoidRig';

/** Zombie tanpa lengan: badan menyatu (surface nets) yang di-skin ke sendi HumanoidRig. */

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

interface Cap { a: THREE.Vector3; b: THREE.Vector3; ra: number; rb: number; bone: number; cut?: boolean }
type Paint = (p: THREE.Vector3, bone: number, out: THREE.Color) => void;

const noise = (p: THREE.Vector3, f: number) =>
  Math.sin(p.x * f + p.y * f * 0.7) * Math.sin(p.y * f * 1.3 - p.z * f * 0.6) * Math.sin(p.z * f + p.x * f * 0.4);

/** Lebar batang tubuh mengikuti posisi bahu rangka (1 = bahu di x ±0.2). */
let torsoK = 1;

/** Profil batang tubuh pada tinggi h (relatif sendi spine): setengah lebar, setengah tebal, geser z. */
function torsoProfile(h: number, H: number): [number, number, number] {
  const t = h / H;
  const keys: Array<[number, number, number, number]> = [
    [-0.24, 0.10, 0.075, 0.0], [-0.05, 0.140, 0.090, 0.0], [0.18, 0.108, 0.072, 0.0],
    [0.38, 0.122, 0.085, 0.008], [0.62, 0.165, 0.112, 0.012], [0.82, 0.180, 0.100, 0.006],
    [0.96, 0.120, 0.070, 0.0], [1.06, 0.050, 0.048, 0.0]
  ];
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1];
  const k = THREE.MathUtils.clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
  return [(a[1] + (b[1] - a[1]) * k) * torsoK, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
}

/** Titik di permukaan batang tubuh, dipakai rantai lilit agar menempel. */
export function torsoRingPoint(H: number, h: number, theta: number, off = 0.012): THREE.Vector3 {
  const [w, d, z] = torsoProfile(h, H);
  return V(Math.cos(theta) * (w + off), h, z + Math.sin(theta) * (d + off));
}

interface Torso { y0: number; H: number; hips: number; spine: number }

function buildSurface(caps: Cap[], voxel: number, blend: number, paint: Paint, torso?: Torso): THREE.BufferGeometry {
  const min = V(1e9, 1e9, 1e9), max = V(-1e9, -1e9, -1e9);
  for (const c of caps) {
    if (c.cut) continue;
    const r = Math.max(c.ra, c.rb) + blend + voxel * 2;
    min.min(c.a.clone().subScalar(r)).min(c.b.clone().subScalar(r));
    max.max(c.a.clone().addScalar(r)).max(c.b.clone().addScalar(r));
  }
  if (torso) {
    min.min(V(-0.29, torso.y0 - 0.3 * torso.H, -0.20));
    max.max(V(0.29, torso.y0 + 1.1 * torso.H, 0.22));
  }
  const nx = Math.ceil((max.x - min.x) / voxel) + 1, ny = Math.ceil((max.y - min.y) / voxel) + 1, nz = Math.ceil((max.z - min.z) / voxel) + 1;
  const field = new Float32Array(nx * ny * nz).fill(0.1);

  if (torso) {
    for (let y = 0; y < ny; y++) {
      const h = min.y + y * voxel - torso.y0;
      const [w, d, zo] = torsoProfile(h, torso.H);
      const ends = Math.max(-0.22 * torso.H - h, h - 1.04 * torso.H);
      const t = h / torso.H;
      for (let z = 0; z < nz; z++) {
        for (let x = 0; x < nx; x++) {
          const px = min.x + x * voxel, pz = min.z + z * voxel - zo;
          let dist = (Math.hypot(px / w, pz / d) - 1) * Math.min(w, d);
          // tulang rusuk, lekuk tulang dada, dan tulang belakang menonjol
          if (t > 0.42 && t < 0.8 && pz > -0.03) dist -= Math.max(0, Math.sin(h * 135)) * 0.006 * Math.min(1, Math.abs(px) * 22);
          if (pz > 0) dist += Math.exp(-px * px * 2500) * 0.01;
          if (pz < 0) dist -= Math.exp(-px * px * 3000) * Math.max(0, Math.sin(h * 120)) * 0.008;
          field[x + nx * (y + ny * z)] = Math.min(0.1, Math.max(dist, ends));
        }
      }
    }
  }

  for (const c of [...caps].sort((a, b) => Number(!!a.cut) - Number(!!b.cut))) {
    const bx = c.b.x - c.a.x, by = c.b.y - c.a.y, bz = c.b.z - c.a.z;
    const l2 = bx * bx + by * by + bz * bz || 1e-9;
    const r = Math.max(c.ra, c.rb) + blend + voxel * 2;
    const lo = (v: number, m: number) => Math.max(0, Math.floor((v - r - m) / voxel));
    const hi = (v: number, m: number, n: number) => Math.min(n - 1, Math.ceil((v + r - m) / voxel));
    for (let z = lo(Math.min(c.a.z, c.b.z), min.z); z <= hi(Math.max(c.a.z, c.b.z), min.z, nz); z++)
      for (let y = lo(Math.min(c.a.y, c.b.y), min.y); y <= hi(Math.max(c.a.y, c.b.y), min.y, ny); y++)
        for (let x = lo(Math.min(c.a.x, c.b.x), min.x); x <= hi(Math.max(c.a.x, c.b.x), min.x, nx); x++) {
          const px = min.x + x * voxel - c.a.x, py = min.y + y * voxel - c.a.y, pz = min.z + z * voxel - c.a.z;
          const t = THREE.MathUtils.clamp((px * bx + py * by + pz * bz) / l2, 0, 1);
          const d = Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (c.ra + (c.rb - c.ra) * t);
          const i = x + nx * (y + ny * z);
          if (c.cut) field[i] = Math.max(field[i], -d);
          else {
            const s = Math.max(blend - Math.abs(field[i] - d), 0) / blend;
            field[i] = Math.min(field[i], d) - s * s * blend * 0.25;
          }
        }
  }

  const vid = new Int32Array(nx * ny * nz).fill(-1);
  const pos: number[] = [], idx: number[] = [];
  const step = [1, nx, nx * ny];
  const corner = (i: number, k: number) => field[i + (k & 1) + ((k >> 1) & 1) * nx + (k >> 2) * nx * ny];
  for (let z = 0; z < nz - 1; z++)
    for (let y = 0; y < ny - 1; y++)
      for (let x = 0; x < nx - 1; x++) {
        const i = x + nx * (y + ny * z);
        let mask = 0;
        for (let k = 0; k < 8; k++) if (corner(i, k) < 0) mask |= 1 << k;
        if (mask === 0 || mask === 255) continue;
        let sx = 0, sy = 0, sz = 0, n = 0;
        for (let k = 0; k < 8; k++)
          for (let a = 0; a < 3; a++) {
            const j = k | (1 << a);
            if (j === k || ((mask >> k) & 1) === ((mask >> j) & 1)) continue;
            const t = corner(i, k) / (corner(i, k) - corner(i, j));
            sx += (k & 1) + (a === 0 ? t : 0);
            sy += ((k >> 1) & 1) + (a === 1 ? t : 0);
            sz += (k >> 2) + (a === 2 ? t : 0);
            n++;
          }
        vid[i] = pos.length / 3;
        pos.push(min.x + (x + sx / n) * voxel, min.y + (y + sy / n) * voxel, min.z + (z + sz / n) * voxel);
      }
  for (let z = 1; z < nz - 1; z++)
    for (let y = 1; y < ny - 1; y++)
      for (let x = 1; x < nx - 1; x++) {
        const i = x + nx * (y + ny * z);
        const inside = field[i] < 0;
        for (let a = 0; a < 3; a++) {
          if (inside === field[i + step[a]] < 0) continue;
          const u = step[(a + 1) % 3], v = step[(a + 2) % 3];
          const q = [vid[i - u - v], vid[i - v], vid[i], vid[i - u]];
          if (q.some((n) => n < 0)) continue;
          if (inside) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
          else idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
        }
      }

  // haluskan (Taubin)
  const near = Array.from({ length: pos.length / 3 }, () => new Set<number>());
  for (let i = 0; i < idx.length; i += 3)
    for (let k = 0; k < 3; k++) near[idx[i + k]].add(idx[i + ((k + 1) % 3)]).add(idx[i + ((k + 2) % 3)]);
  const lists = near.map((s) => Array.from(s));
  for (let it = 0; it < 4; it++) {
    const w = it % 2 ? -0.53 : 0.5;
    const src = pos.slice();
    lists.forEach((n, i) => {
      for (let a = 0; a < 3 && n.length; a++) {
        let sum = 0;
        for (const j of n) sum += src[j * 3 + a];
        pos[i * 3 + a] += (sum / n.length - src[i * 3 + a]) * w;
      }
    });
  }

  // warna per vertex + bobot skin
  const col: number[] = [], si: number[] = [], sw: number[] = [];
  const p = V(0, 0, 0), ab = V(0, 0, 0), ap = V(0, 0, 0), color = new THREE.Color();
  for (let i = 0; i < pos.length; i += 3) {
    p.set(pos[i], pos[i + 1], pos[i + 2]);
    const found: Array<[number, number]> = [];
    for (const c of caps) {
      if (c.cut) continue;
      ab.subVectors(c.b, c.a);
      ap.subVectors(p, c.a);
      const t = THREE.MathUtils.clamp(ap.dot(ab) / (ab.lengthSq() || 1e-9), 0, 1);
      found.push([c.bone, ap.addScaledVector(ab, -t).length() - (c.ra + (c.rb - c.ra) * t)]);
    }
    if (torso) {
      const h = p.y - torso.y0;
      if (h > -0.28 * torso.H && h < 1.08 * torso.H) {
        const [w, d, zo] = torsoProfile(h, torso.H);
        const dist = (Math.hypot(p.x / w, (p.z - zo) / d) - 1) * Math.min(w, d);
        const s = THREE.MathUtils.smoothstep(h, -0.05, 0.16);
        if (s > 0) found.push([torso.spine, dist - Math.log(s) * 0.018]);
        if (s < 1) found.push([torso.hips, dist - Math.log(1 - s) * 0.018]);
      }
    }
    const dmin = Math.min(...found.map((f) => f[1]));
    const weights = new Map<number, number>();
    for (const [bone, d] of found) {
      const w = Math.exp(-(d - dmin) / 0.018);
      weights.set(bone, Math.max(weights.get(bone) || 0, w));
    }
    const top = Array.from(weights).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const total = top.reduce((s, t) => s + t[1], 0);
    for (let k = 0; k < 4; k++) {
      si.push(top[k] ? top[k][0] : 0);
      sw.push(top[k] ? top[k][1] / total : 0);
    }
    paint(p, top[0][0], color);
    color.convertSRGBToLinear();
    col.push(color.r, color.g, color.b);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Kulit mayat berdarah & memar parah: daging gelap lembap berlumuran darah segar & beku. */
const rot: Paint = (p, _b, c) => {
  c.setHex(0x6e4a44); // muted bruised rotting flesh (not bright peach!)
  c.lerp(new THREE.Color(0x52292d), THREE.MathUtils.smoothstep(noise(p, 15), -0.18, 0.45));
  c.lerp(new THREE.Color(0x3a1e24), THREE.MathUtils.smoothstep(noise(p, 28), 0.05, 0.55) * 0.72);
  // Broad heavy blood stains across whole body
  const stain = noise(p, 13) + noise(p, 41) * 0.42 + noise(p, 87) * 0.22;
  c.lerp(new THREE.Color(0x5b0608), THREE.MathUtils.smoothstep(stain, 0.10, 0.46) * 0.94);
  c.lerp(new THREE.Color(0x280204), THREE.MathUtils.smoothstep(stain, 0.36, 0.72) * 0.88);
  c.multiplyScalar(1 + noise(p, 90) * 0.12);
};

let cachedKey = '';
let cached: { body: THREE.BufferGeometry; head: THREE.BufferGeometry; ribs: THREE.BufferGeometry };

/** Tulang rusuk & tulang dada berdarah di dalam rongga (ruang lokal spine). */
function buildRibs(H: number): THREE.BufferGeometry {
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const bone = new THREE.Color(0xd9cba6), blood = new THREE.Color(0x55070a), c = new THREE.Color();
  const tube = (pts: THREE.Vector3[], radius: number) => {
    const SEG = 14, SIDES = 7;
    const curve = new THREE.CatmullRomCurve3(pts);
    const frames = curve.computeFrenetFrames(SEG, false);
    const base = pos.length / 3;
    for (let i = 0; i <= SEG; i++) {
      const p = curve.getPointAt(i / SEG);
      const r = radius * (1.05 - 0.3 * (i / SEG));
      for (let k = 0; k < SIDES; k++) {
        const a = (k / SIDES) * Math.PI * 2;
        const v = p.clone().addScaledVector(frames.normals[i], Math.cos(a) * r).addScaledVector(frames.binormals[i], Math.sin(a) * r);
        pos.push(v.x, v.y, v.z);
        c.copy(bone).lerp(blood, THREE.MathUtils.smoothstep(noise(v, 75) + noise(v, 160) * 0.4, -0.05, 0.4));
        c.convertSRGBToLinear();
        col.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < SEG; i++)
      for (let k = 0; k < SIDES; k++) {
        const a = base + i * SIDES + k, b = base + i * SIDES + ((k + 1) % SIDES);
        idx.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
      }
  };
  const surface = (x: number, h: number, inset: number) => {
    const [w, d, z] = torsoProfile(h, H);
    return V(x, h, z + d * Math.sqrt(1 - Math.min(0.92, (x / w) ** 2)) - inset);
  };
  [0.69, 0.615, 0.54, 0.465, 0.395].forEach((t, row) => {
    for (const side of [-1, 1]) {
      const reach = 0.128 - row * 0.008;
      const pts = [0.06, 0.35, 0.65, 1].map((u) =>
        surface(side * reach * u, t * H + Math.sin(u * Math.PI) * 0.012 - u * u * 0.04, 0.004 + u * 0.008)
      );
      tube(pts, 0.0095 - row * 0.0006);
    }
  });
  tube([0.72, 0.62, 0.52, 0.43].map((t) => surface(0, t * H, 0.01)), 0.012); // tulang dada
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function attachZombieBody(rig: HumanoidRig, mobile: boolean): { torsoH: number } {
  const root = rig.root as THREE.Object3D;
  const bones = [
    rig.hips, rig.spine, rig.neck,
    rig.leftShoulder, rig.leftElbow, rig.leftWrist, rig.rightShoulder, rig.rightElbow, rig.rightWrist,
    rig.leftHip, rig.leftKnee, rig.leftAnkle, rig.rightHip, rig.rightKnee, rig.rightAnkle
  ] as THREE.Object3D[];

  // sembunyikan mesh lama tanpa menghapusnya (deteksi tembakan tetap bekerja)
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = hidden;
  });

  // pose ikat: tegak, lengan & kaki sedikit terbuka agar tidak saling menempel
  for (const b of bones) b.rotation.set(0, 0, 0);
  rig.head.rotation.set(0, 0, 0);
  rig.leftShoulder.rotation.z = -0.28;
  rig.rightShoulder.rotation.z = 0.28;
  rig.leftHip.rotation.z = -0.07;
  rig.rightHip.rotation.z = 0.07;
  root.updateMatrixWorld(true);

  const at = (o: THREE.Object3D) => root.worldToLocal(o.getWorldPosition(V(0, 0, 0)));
  const P = bones.map(at);
  const headP = at(rig.head);
  const H = P[2].y - P[1].y;
  torsoK = THREE.MathUtils.clamp(Math.abs(P[6].x) / 0.165, 0.9, 1.3); // dada bidang
  const key = P.map((v) => v.toArray().map((n) => n.toFixed(2)).join()).join() + mobile;

  if (key !== cachedKey) {
    cachedKey = key;
    const caps: Cap[] = [];
    const cap = (a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number, bone: number) => {
      const k = bone >= 9 ? 1.14 : 1; // kaki berbalut jeans
      caps.push({ a, b, ra: ra * k, rb: rb * k, bone });
    };
    const lerp = (a: THREE.Vector3, b: THREE.Vector3, t: number) => a.clone().lerp(b, t);
    cap(P[2].clone().add(V(0, -0.05, -0.01)), headP.clone().add(V(0, 0.05, 0.005)), 0.050, 0.043, 2);
    for (const s of [3, 6]) {
      const sh = P[s];
      const stump = V(sh.x * 1.06, sh.y - 0.035, sh.z);
      cap(P[2].clone().add(V(0, -0.02, -0.015)), lerp(P[2], sh, 0.75), 0.052, 0.052, 1); // trapesius
      cap(lerp(P[2], sh, 0.6), stump, 0.062, 0.058, 1);
      cap(stump, V(stump.x * 1.02, stump.y - 0.09, stump.z), 0.056, 0.030, 1);
      cap(P[2].clone().add(V(0, -0.075, 0.045)), sh, 0.018, 0.026, 1); // tulang selangka
      cap(V(0, P[1].y + H * 0.74, 0.045), V(sh.x * 0.62, P[1].y + H * 0.72, 0.040), 0.050, 0.056, 1); // otot dada
    }
    // rongga dada terbuka: daging dikeruk supaya rusuk terlihat
    const cavity: Array<[THREE.Vector3, THREE.Vector3, number]> = [];
    for (const x of [-0.055, 0, 0.055]) {
      const at = (t: number) => {
        const [w, d, z] = torsoProfile(t * H, H);
        return V(x, P[1].y + t * H, z + d * Math.sqrt(1 - Math.min(0.8, (x / w) ** 2)) + 0.012);
      };
      cavity.push([at(0.40), at(0.54), 0.052], [at(0.54), at(0.68), 0.052]);
    }
    for (const [a, b, r] of cavity) caps.push({ a, b, ra: r, rb: r, bone: 1, cut: true });
    for (const s of [9, 12]) {
      const hip = P[s], kn = P[s + 1], an = P[s + 2];
      cap(hip, lerp(hip, kn, 0.45), 0.078, 0.062, s);
      cap(lerp(hip, kn, 0.45), kn, 0.062, 0.043, s);
      cap(kn, kn, 0.052, 0.052, s + 1);
      cap(kn, lerp(kn, an, 0.3), 0.045, 0.055, s + 1);
      cap(lerp(kn, an, 0.3), an, 0.055, 0.030, s + 1);
      cap(an, V(an.x, 0.032, an.z + 0.12), 0.038, 0.028, s + 2); // telapak kaki telanjang
      cap(an, V(an.x, 0.035, an.z - 0.025), 0.038, 0.032, s + 2);
    }

    const waist = P[1].y;
    const inCavity = (p: THREE.Vector3) => {
      let best = 1;
      const ab = V(0, 0, 0), ap = V(0, 0, 0);
      for (const [a, b, r] of cavity) {
        ab.subVectors(b, a);
        const t = THREE.MathUtils.clamp(ap.subVectors(p, a).dot(ab) / ab.lengthSq(), 0, 1);
        best = Math.min(best, ap.addScaledVector(ab, -t).length() - r);
      }
      return best;
    };
    const bodyPaint: Paint = (p, bone, c) => {
      rot(p, bone, c);
      const h = (p.y - waist) / H;

      // Heavy soaked blood pouring from neck, shoulders & both amputated arm stumps down flanks
      const sideX = Math.abs(p.x);
      if (bone === 1 || bone === 2) {
        const stumpDist = Math.hypot(sideX - 0.18 * torsoK, h - 0.78);
        const stumpBlood = 1 - THREE.MathUtils.smoothstep(stumpDist + noise(p, 58) * 0.06, 0.06, 0.24);
        c.lerp(new THREE.Color(0x4f0306), stumpBlood * 0.96);
        c.lerp(new THREE.Color(0x1f0102), stumpBlood * THREE.MathUtils.smoothstep(noise(p, 110), 0.05, 0.45) * 0.78);

        // Thick bloody neck/throat gash pouring down upper chest & back
        if (bone === 2 || h > 0.78) {
          const neckWet = 0.48 + 0.5 * Math.max(0, noise(p, 48));
          c.lerp(new THREE.Color(0x540407), THREE.MathUtils.smoothstep(h, 0.68, 1.02) * neckWet * 0.85);
        }

        // Dense dripping blood streaks across chest, belly, flanks & back
        const dripWave = Math.sin(p.x * 165 + Math.sin(p.x * 47 + p.z * 23) * 3.2);
        const dripLen = 0.18 + 0.72 * Math.abs(Math.sin(p.x * 71 + p.z * 19));
        if (h < 0.82 && dripWave > 0.08 && h > 0.80 - dripLen) {
          const fresh = dripWave > 0.58 ? 0x7a080b : 0x360204;
          c.lerp(new THREE.Color(fresh), 0.88);
        }
      }

      const edge = inCavity(p);
      if (edge < 0.045) {
        c.setHex(0x520508);
        c.lerp(new THREE.Color(0x140102), THREE.MathUtils.smoothstep(noise(p, 70), -0.15, 0.25));
        c.lerp(new THREE.Color(0x8e0f12), THREE.MathUtils.smoothstep(noise(p, 120), 0.12, 0.48));
        if (edge > 0.008 && edge < 0.024) c.setHex(0x700a0e); // torn bloody wound rim
      }

      // Torn blood-soaked jeans & bloody ankles / bare feet
      const leg = bone >= 9 && bone !== 11 && bone !== 14;
      const top = waist + 0.035;
      const hem = P[11].y + 0.05 + noise(p, 55) * 0.05;
      if ((bone === 0 || leg || bone === 1) && p.y < top && p.y > hem) {
        const rip = noise(p, 24) + noise(p, 75) * 0.25;
        const knee = Math.hypot((p.x - P[10].x) * 1.3, p.y - P[10].y - 0.01) < 0.042 + noise(p, 85) * 0.024 && p.z > P[10].z + 0.015 && p.x < 0;
        if (rip > 0.62 || knee) {
          c.lerp(new THREE.Color(0x4b0407), 0.78); // bloody torn flesh under denim rips
          return;
        }
        c.setHex(0x28354b); // darker muddy denim
        c.lerp(new THREE.Color(0x4a596f), THREE.MathUtils.smoothstep(noise(p, 13), 0.1, 0.6) * 0.45);
        c.multiplyScalar(1 + Math.sin((p.x + p.y) * 900) * 0.07 + noise(p, 140) * 0.12);
        if (rip > 0.52) c.setHex(0x8c8784);
        // Heavy soaked crimson splatters & dripping streaks on jeans
        const jBlood = noise(p, 12) + noise(p, 37) * 0.48 + (p.y > top - 0.18 ? 0.28 : 0);
        c.lerp(new THREE.Color(0x4b0407), THREE.MathUtils.smoothstep(jBlood, 0.08, 0.42) * 0.92);
        c.lerp(new THREE.Color(0x200203), THREE.MathUtils.smoothstep(jBlood, 0.40, 0.72) * 0.85);
        if (p.y > top - 0.035) c.multiplyScalar(0.50);
      } else if (bone === 11 || bone === 14 || p.y <= hem) {
        // Bloody ankles & bare feet stained heavily from floor gore
        const footPool = 1 - THREE.MathUtils.smoothstep(p.y, 0.02, 0.19);
        c.lerp(new THREE.Color(0x4d0407), Math.max(0.45, footPool * 0.92));
        c.lerp(new THREE.Color(0x220203), footPool * 0.45);
      }
    };
    const body = buildSurface(caps, mobile ? 0.016 : 0.0122, 0.022, bodyPaint, { y0: waist, H, hips: 0, spine: 1 });

    // kepala: tengkorak kurus, rongga mata, rahang menganga, perban
    const hc: Cap[] = [];
    const h = (a: number[], b: number[], ra: number, rb: number, cut = false) =>
      hc.push({ a: V(a[0], a[1], a[2]), b: V(b[0], b[1], b[2]), ra, rb, bone: 0, cut });
    h([0, 0.135, -0.018], [0, 0.135, 0.012], 0.088, 0.082);
    h([-0.052, 0.128, 0.072], [0.052, 0.128, 0.072], 0.018, 0.018); // alis
    for (const s of [-1, 1]) {
      h([s * 0.055, 0.085, 0.055], [s * 0.028, 0.07, 0.074], 0.022, 0.018); // tulang pipi
      h([s * 0.060, 0.070, 0.005], [s * 0.025, 0.000, 0.068], 0.020, 0.018); // rahang
      h([s * 0.033, 0.104, 0.100], [s * 0.035, 0.102, 0.070], 0.024, 0.017, true); // rongga mata
    }
    h([0, 0.108, 0.082], [0, 0.072, 0.098], 0.011, 0.014);
    h([0, 0.050, 0.040], [0, 0.048, 0.063], 0.034, 0.030);
    h([0, 0.000, 0.070], [0, 0.000, 0.050], 0.022, 0.026); // dagu
    h([-0.022, 0.030, 0.096], [0.022, 0.028, 0.096], 0.017, 0.016, true); // mulut
    const headPaint: Paint = (p, _b, c) => {
      // lilitan perban berselang-seling arah
      const tilt = Math.sin(p.y * 55) * 0.35;
      const band = p.y + p.x * tilt + Math.sin(p.x * 38 + p.z * 31) * 0.006;
      const f = (((band * 44) % 1) + 1) % 1;
      c.setHex(0xb3a68c);
      c.multiplyScalar(f < 0.24 ? 0.45 : 0.78 + f * 0.3); // bayangan tiap lapisan
      c.multiplyScalar(1 + noise(p, 210) * 0.12);
      c.lerp(new THREE.Color(0x6b5a40), THREE.MathUtils.smoothstep(noise(p, 26), 0, 0.5) * 0.6);
      // rembesan darah berat di mata, mulut, rahang, dan pelipis
      for (const [x, y, r] of [[-0.035, 0.102, 0.052], [0.035, 0.100, 0.036], [0.004, 0.026, 0.062], [-0.06, 0.16, 0.048], [0.05, 0.145, 0.038]]) {
        const d = Math.hypot(p.x - x, (p.y - y) * 1.25) + noise(p, 95) * 0.014;
        if (p.z > -0.02) c.lerp(new THREE.Color(0x480306), (1 - THREE.MathUtils.smoothstep(d, r * 0.25, r)) * 0.96);
      }
      // satu mata mengintip di sela perban
      const eye = Math.hypot(p.x - 0.034, (p.y - 0.104) * 2);
      if (p.z > 0.05 && eye < 0.022) c.setHex(eye < 0.006 ? 0x1a0503 : eye < 0.015 ? 0xc9c2a8 : 0x200506);
    };
    const head = buildSurface(hc, mobile ? 0.0082 : 0.0062, 0.016, headPaint);

    cached = { body, head, ribs: buildRibs(H) };
  }

  // Slightly glossy damp flesh/blood sheen so flashlights catch wet gore without flat chalk look
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.56, metalness: 0.04, envMapIntensity: 0.08 });
  const mesh = new THREE.SkinnedMesh(cached.body, mat);
  mesh.raycast = () => {};
  mesh.castShadow = !mobile;
  mesh.receiveShadow = true;
  cached.body.boundingSphere = new THREE.Sphere(V(0, 1, 0), 1.6);
  root.add(mesh);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones as THREE.Bone[]), mesh.matrixWorld);

  const rigid = (parent: THREE.Object3D, geo: THREE.BufferGeometry) => {
    const m = new THREE.Mesh(geo, mat);
    m.raycast = () => {};
    m.castShadow = !mobile;
    parent.add(m);
  };
  rigid(rig.head, cached.head);
  rigid(rig.spine, cached.ribs);

  // lengan sudah tidak ada: mesh lengan lama juga tidak boleh kena tembak
  for (const shoulder of [rig.leftShoulder, rig.rightShoulder]) {
    shoulder.traverse((o) => {
      o.raycast = () => {};
    });
  }
  return { torsoH: H };
}