import * as THREE from 'three';

export interface PovSharedItemAssets {
  crowbarTemplate?: THREE.Object3D | null;
  onCrowbarReady?: ((tpl: THREE.Object3D | null) => void) | null;
  chainsawTemplate?: THREE.Object3D | null;
  onChainsawReady?: ((tpl: THREE.Object3D | null) => void) | null;
}

export interface PovHandsOptions {
  /** Optional camera to attach all POV hand groups to automatically. */
  camera?: THREE.Object3D;
  /** Optional shared GLB item templates for crowbar & chainsaw upgrades. */
  glbSharedItemAssets?: PovSharedItemAssets;
}

export interface PovHandsRig {
  povFlashlightGroup: THREE.Group;
  povFistGroup: THREE.Group;
  povCrowbarGroup: THREE.Group;
  povChainsawGroup: THREE.Group;
  povPistolGroup: THREE.Group;
  povPistolFlash: THREE.Group;
  povShotgunGroup: THREE.Group;
  povShotgunFlash: THREE.Group;
  skinMat: THREE.MeshStandardMaterial;
  sleeveCuffMat: THREE.MeshStandardMaterial;
  /** 0 = rileks, 1 = mengepal */
  setFistClench: (amount: number) => void;
  /** Panggil saat memukul */
  punch: () => void;
}

/**
 * Standalone reusable First-Person POV Hands & Held Gear Rig:
 * - Left hand holding tactical flashlight
 * - Right hand: empty fist, crowbar, chainsaw, pistol (+muzzle flash), shotgun (+muzzle flash)
 * Centralizes skin/sleeve procedural materials, articulated 2-joint fingers, and forearms in one asset file.
 */
export function createPovHandsRig(
  T: typeof THREE,
  options: PovHandsOptions = {}
): PovHandsRig {
  const makePovSleeveMat = () => {
    const sz = 128;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#2e332f';
      ctx.fillRect(0, 0, sz, sz);
      ctx.fillStyle = 'rgba(18, 20, 18, 0.25)';
      for (let y = 0; y < sz; y += 6) ctx.fillRect(0, y, sz, 2);
    }
    const tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding;
    return new T.MeshStandardMaterial({ map: tex, roughness: 0.94, metalness: 0.0, envMapIntensity: 0.015 });
  };

  // warna kulit ada di vertex; skinMat.color tetap bisa dipakai untuk memberi tint
  const skinMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.0, envMapIntensity: 0.04, emissive: 0x160b07 });
  const sleeveCuffMat = makePovSleeveMat();
  const gripMat = new T.MeshStandardMaterial({ color: 0x1a1d20, roughness: 0.62, metalness: 0.26, envMapIntensity: 0.08 });
  const switchMat = new T.MeshStandardMaterial({ color: 0x992a2a, roughness: 0.55, envMapIntensity: 0.06 });
  const strapMat = new T.MeshStandardMaterial({ color: 0x121415, roughness: 0.88, envMapIntensity: 0.02 });

  type V3 = [number, number, number];
  const vec = (p: V3) => new T.Vector3(p[0], p[1], p[2]);

  /** Bentuk mulus bertampang elips sepanjang deretan titik (tanpa bola sambungan). */
  const loft = (
    pts: THREE.Vector3[],
    rx: number[],
    ry: number[],
    mat: THREE.Material,
    hint: THREE.Vector3 = new T.Vector3(0, 1, 0)
  ) => {
    const SIDES = 12;
    const rings: Array<{ p: THREE.Vector3; t: THREE.Vector3; a: number; b: number }> = [];
    const n = pts.length;
    const tan = (i: number) => pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
    // ujung membulat: dua cincin tambahan di tiap sisi
    const cap = (i: number, dir: number) => {
      const t = tan(i);
      const r = Math.min(rx[i], ry[i]);
      return [
        { p: pts[i].clone().addScaledVector(t, dir * r * 0.85), t, a: rx[i] * 0.08, b: ry[i] * 0.08 },
        { p: pts[i].clone().addScaledVector(t, dir * r * 0.55), t, a: rx[i] * 0.72, b: ry[i] * 0.72 }
      ];
    };
    rings.push(...cap(0, -1));
    pts.forEach((p, i) => rings.push({ p, t: tan(i), a: rx[i], b: ry[i] }));
    rings.push(...cap(n - 1, 1).reverse());

    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    let side = hint.clone().cross(rings[0].t);
    if (side.lengthSq() < 1e-6) side = new T.Vector3(1, 0, 0).cross(rings[0].t);
    side.normalize();
    rings.forEach((r, i) => {
      // bingkai digeser halus antar cincin agar tidak terpelintir
      side.addScaledVector(r.t, -side.dot(r.t)).normalize();
      const up = r.t.clone().cross(side);
      for (let k = 0; k <= SIDES; k++) {
        const ang = (k / SIDES) * Math.PI * 2;
        const v = r.p.clone().addScaledVector(side, Math.cos(ang) * r.a).addScaledVector(up, Math.sin(ang) * r.b);
        pos.push(v.x, v.y, v.z);
        uv.push(k / SIDES, i / (rings.length - 1));
      }
    });
    const W = SIDES + 1;
    for (let i = 0; i < rings.length - 1; i++) {
      for (let k = 0; k < SIDES; k++) {
        const a = i * W + k, d = a + W;
        idx.push(a, a + 1, d, a + 1, d + 1, d);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const nr = g.attributes.normal as THREE.BufferAttribute; // haluskan garis sambungan
    for (let i = 0; i < rings.length; i++) {
      const a = i * W, b = a + SIDES;
      const m = new T.Vector3(nr.getX(a) + nr.getX(b), nr.getY(a) + nr.getY(b), nr.getZ(a) + nr.getZ(b)).normalize();
      nr.setXYZ(a, m.x, m.y, m.z);
      nr.setXYZ(b, m.x, m.y, m.z);
    }
    return new T.Mesh(g, mat);
  };

  /** Satu ruas "daging": kapsul meruncing dari a ke b. */
  interface Seg { a: THREE.Vector3; b: THREE.Vector3; ra: number; rb: number }
  interface Nail { p: THREE.Vector3; along: THREE.Vector3; up: THREE.Vector3; r: number }
  interface Flesh { segs: Seg[]; nails: Nail[]; knuckles: THREE.Vector3[] }

  const chainSegs = (f: Flesh, pts: THREE.Vector3[], r: number[]) => {
    for (let i = 0; i < pts.length - 1; i++) f.segs.push({ a: pts[i], b: pts[i + 1], ra: r[i], rb: r[i + 1] });
  };

  /** Lengan bawah berpenampang lonjong (dua kapsul berdampingan). */
  const addForearm = (f: Flesh, W: THREE.Vector3, elbow: THREE.Vector3, across: THREE.Vector3) => {
    for (const s of [-1, 1]) {
      const pts = [0, 0.18, 0.55, 0.85].map((t) =>
        W.clone().lerp(elbow, t).addScaledVector(across, s * (0.010 + t * 0.007))
      );
      chainSegs(f, pts, [0.020, 0.020, 0.032, 0.038]);
    }
  };

  /** Haluskan benjolan tanpa mengecilkan bentuk (Taubin). */
  const smoothSurface = (g: THREE.BufferGeometry, passes: number) => {
    const p = g.attributes.position as THREE.BufferAttribute, ix = g.index!;
    const near = Array.from({ length: p.count }, () => new Set<number>());
    for (let i = 0; i < ix.count; i += 3) {
      const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)];
      for (let k = 0; k < 3; k++) near[t[k]].add(t[(k + 1) % 3]).add(t[(k + 2) % 3]);
    }
    const lists = near.map((n) => Array.from(n));
    const arr = p.array as Float32Array;
    for (let it = 0; it < passes * 2; it++) {
      const w = it % 2 ? -0.53 : 0.5;
      const src = arr.slice();
      lists.forEach((n, i) => {
        for (let a = 0; a < 3 && n.length; a++) {
          let sum = 0;
          for (const j of n) sum += src[j * 3 + a];
          arr[i * 3 + a] += (sum / n.length - src[i * 3 + a]) * w;
        }
      });
    }
    g.computeVertexNormals();
  };

  /** Lebur semua ruas jadi satu kulit mulus (surface nets), diwarnai per vertex. */
  const skinMesh = (f: Flesh, voxel = 0.0037, blend = 0.006) => {
    const min = new T.Vector3(1e9, 1e9, 1e9), max = new T.Vector3(-1e9, -1e9, -1e9);
    for (const s of f.segs) {
      const r = Math.max(s.ra, s.rb) + blend + voxel * 2;
      min.min(s.a.clone().subScalar(r)).min(s.b.clone().subScalar(r));
      max.max(s.a.clone().addScalar(r)).max(s.b.clone().addScalar(r));
    }
    const nx = Math.ceil((max.x - min.x) / voxel) + 1;
    const ny = Math.ceil((max.y - min.y) / voxel) + 1;
    const nz = Math.ceil((max.z - min.z) / voxel) + 1;
    const field = new Float32Array(nx * ny * nz).fill(1);
    for (const s of f.segs) {
      const bx = s.b.x - s.a.x, by = s.b.y - s.a.y, bz = s.b.z - s.a.z;
      const l2 = bx * bx + by * by + bz * bz || 1e-9;
      const r = Math.max(s.ra, s.rb) + blend + voxel * 2;
      const lo = (v: number, m: number) => Math.max(0, Math.floor((v - r - m) / voxel));
      const hi = (v: number, m: number, n: number) => Math.min(n - 1, Math.ceil((v + r - m) / voxel));
      for (let z = lo(Math.min(s.a.z, s.b.z), min.z); z <= hi(Math.max(s.a.z, s.b.z), min.z, nz); z++) {
        for (let y = lo(Math.min(s.a.y, s.b.y), min.y); y <= hi(Math.max(s.a.y, s.b.y), min.y, ny); y++) {
          for (let x = lo(Math.min(s.a.x, s.b.x), min.x); x <= hi(Math.max(s.a.x, s.b.x), min.x, nx); x++) {
            const px = min.x + x * voxel - s.a.x, py = min.y + y * voxel - s.a.y, pz = min.z + z * voxel - s.a.z;
            const t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / l2));
            const d = Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (s.ra + (s.rb - s.ra) * t);
            const i = x + nx * (y + ny * z);
            const h = Math.max(blend - Math.abs(field[i] - d), 0) / blend;
            field[i] = Math.min(field[i], d) - h * h * blend * 0.25; // gabungan halus
          }
        }
      }
    }

    const at = (x: number, y: number, z: number) =>
      field[Math.max(0, Math.min(nx - 1, x)) + nx * (Math.max(0, Math.min(ny - 1, y)) + ny * Math.max(0, Math.min(nz - 1, z)))];
    const cellVert = new Int32Array(nx * ny * nz).fill(-1);
    const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [];
    const base = new T.Color(0xc99673), red = new T.Color(0xb46a55), nailCol = new T.Color(0xd9a296), c = new T.Color();
    const p = new T.Vector3(), d = new T.Vector3();

    const addVertex = (x: number, y: number, z: number) => {
      // lewati cepat sel yang seluruhnya di luar atau di dalam kulit
      const i0 = x + nx * (y + ny * z), up = nx, far = nx * ny;
      const inside0 = field[i0] < 0;
      if (
        field[i0 + 1] < 0 === inside0 && field[i0 + up] < 0 === inside0 && field[i0 + up + 1] < 0 === inside0 &&
        field[i0 + far] < 0 === inside0 && field[i0 + far + 1] < 0 === inside0 &&
        field[i0 + far + up] < 0 === inside0 && field[i0 + far + up + 1] < 0 === inside0
      ) return;
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (let e = 0; e < 12; e++) {
        const axis = e >> 2, u = e & 1, v = (e >> 1) & 1;
        const o = axis === 0 ? [0, u, v] : axis === 1 ? [u, 0, v] : [u, v, 0];
        const q = [o[0], o[1], o[2]];
        q[axis] = 1;
        const f0 = at(x + o[0], y + o[1], z + o[2]), f1 = at(x + q[0], y + q[1], z + q[2]);
        if (f0 < 0 === f1 < 0) continue;
        const t = f0 / (f0 - f1);
        sx += o[0] + (q[0] - o[0]) * t;
        sy += o[1] + (q[1] - o[1]) * t;
        sz += o[2] + (q[2] - o[2]) * t;
        n++;
      }
      if (!n) return;
      sx /= n; sy /= n; sz /= n;
      cellVert[x + nx * (y + ny * z)] = pos.length / 3;
      p.set(min.x + (x + sx) * voxel, min.y + (y + sy) * voxel, min.z + (z + sz) * voxel);
      pos.push(p.x, p.y, p.z);
      // normal dari gradien medan (interpolasi 8 sudut sel)
      let gx = 0, gy = 0, gz = 0;
      for (let k = 0; k < 8; k++) {
        const i = k & 1, j = (k >> 1) & 1, m = k >> 2;
        const w = (i ? sx : 1 - sx) * (j ? sy : 1 - sy) * (m ? sz : 1 - sz);
        const X = x + i, Y = y + j, Z = z + m;
        gx += w * (at(X + 1, Y, Z) - at(X - 1, Y, Z));
        gy += w * (at(X, Y + 1, Z) - at(X, Y - 1, Z));
        gz += w * (at(X, Y, Z + 1) - at(X, Y, Z - 1));
      }
      const gl = Math.hypot(gx, gy, gz) || 1;
      nor.push(gx / gl, gy / gl, gz / gl);

      // warna: bercak halus, buku jari & ujung jari kemerahan, kuku
      c.copy(base);
      const mottle = Math.sin(p.x * 410 + p.z * 170) * Math.sin(p.y * 530 - p.z * 290) * Math.sin(p.x * 230 + p.y * 190);
      c.multiplyScalar(1 + mottle * 0.03);
      for (const k of f.knuckles) c.lerp(red, Math.max(0, 1 - p.distanceTo(k) / 0.018) * 0.22);
      for (const nl of f.nails) {
        d.copy(p).sub(nl.p);
        c.lerp(red, Math.max(0, 1 - d.length() / (nl.r * 2.2)) * 0.35);
        const a = d.dot(nl.along), h = d.dot(nl.up), side = Math.sqrt(Math.max(0, d.lengthSq() - a * a - h * h));
        if (h > nl.r * 0.45 && (a / (nl.r * 1.15)) ** 2 + (side / (nl.r * 0.78)) ** 2 < 1) c.copy(nailCol);
      }
      c.convertSRGBToLinear();
      col.push(c.r, c.g, c.b);
    };

    for (let z = 0; z < nz - 1; z++)
      for (let y = 0; y < ny - 1; y++)
        for (let x = 0; x < nx - 1; x++) addVertex(x, y, z);

    const quad = (a: number, b: number, e: number, g: number, flip: boolean) => {
      if (a < 0 || b < 0 || e < 0 || g < 0) return;
      if (flip) idx.push(a, e, b, b, e, g);
      else idx.push(a, b, e, b, g, e);
    };
    const cv = (x: number, y: number, z: number) => cellVert[x + nx * (y + ny * z)];
    for (let z = 1; z < nz - 1; z++) {
      for (let y = 1; y < ny - 1; y++) {
        for (let x = 1; x < nx - 1; x++) {
          const inside = at(x, y, z) < 0;
          if (inside !== at(x + 1, y, z) < 0) quad(cv(x, y - 1, z - 1), cv(x, y, z - 1), cv(x, y - 1, z), cv(x, y, z), !inside);
          if (inside !== at(x, y + 1, z) < 0) quad(cv(x - 1, y, z - 1), cv(x - 1, y, z), cv(x, y, z - 1), cv(x, y, z), !inside);
          if (inside !== at(x, y, z + 1) < 0) quad(cv(x - 1, y - 1, z), cv(x, y - 1, z), cv(x - 1, y, z), cv(x, y, z), !inside);
        }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    smoothSurface(g, 5);
    return new T.Mesh(g, skinMat);
  };

  /** Jari dari daftar sendi: ruas agak menggembung di sendi, plus data kuku. */
  const addDigit = (f: Flesh, joints: THREE.Vector3[], radii: number[], up: THREE.Vector3) => {
    chainSegs(f, joints, radii);
    for (let i = 1; i < joints.length - 1; i++) f.segs.push({ a: joints[i], b: joints[i], ra: radii[i] * 1.01, rb: radii[i] * 1.01 });
    const tip = joints[joints.length - 1], prev = joints[joints.length - 2];
    const along = tip.clone().sub(prev).normalize();
    const nUp = up.clone().addScaledVector(along, -up.dot(along)).normalize();
    f.nails.push({ p: tip.clone().addScaledVector(along, -0.004), along, up: nUp, r: radii[radii.length - 1] });
  };

  /** Tangan kosong: c = 0 rileks, c = 1 mengepal. Tangan kanan, jari ke -Z, punggung ke +Y. */
  const buildEmptyHand = (c: number) => {
    const f: Flesh = { segs: [], nails: [], knuckles: [] };
    const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
    const mix = (a: number, b: number) => a + (b - a) * c;
    const W = v(0, 0, 0);
    const fingers = [
      { k: v(-0.028, 0.001, -0.078), len: [0.036, 0.023, 0.019], bend: [6, 27, 22], yaw: 0.07 },
      { k: v(-0.008, 0.003, -0.082), len: [0.039, 0.026, 0.020], bend: [10, 33, 24], yaw: 0.0 },
      { k: v(0.012, 0.001, -0.078), len: [0.036, 0.024, 0.019], bend: [14, 39, 27], yaw: -0.05 },
      { k: v(0.030, -0.003, -0.070), len: [0.029, 0.019, 0.017], bend: [18, 43, 29], yaw: -0.12 }
    ];
    fingers.forEach((fg, i) => {
      const r0 = i === 3 ? 0.0092 : 0.0102;
      const joints = [fg.k];
      let angle = 0;
      fg.len.forEach((len, j) => {
        angle += (mix(fg.bend[j], [78, 98, 62][j]) * Math.PI) / 180;
        const yaw = fg.yaw * (1 - c);
        const step = v(-Math.sin(yaw) * Math.cos(angle), -Math.sin(angle), -Math.cos(yaw) * Math.cos(angle));
        joints.push(joints[j].clone().addScaledVector(step, len));
      });
      const a0 = angle - (mix(fg.bend[2], 62) * Math.PI) / 360;
      addDigit(f, joints, [r0, r0 * 0.93, r0 * 0.83, r0 * 0.72], v(0, Math.cos(a0), -Math.sin(a0)));
      // tulang telapak
      chainSegs(f, [v(-0.016 + i * 0.011, -0.003, -0.008), fg.k], [0.0145, 0.0097]);
      f.knuckles.push(fg.k.clone().add(v(0, 0.010, 0)));
    });
    // isi lekukan di antara tulang supaya punggung tangan rata
    for (let i = 0; i < 3; i++) {
      const a = fingers[i].k, b = fingers[i + 1].k;
      chainSegs(f, [a.clone().lerp(W, 0.14).setY(a.y - 0.002), b.clone().lerp(W, 0.14).setY(b.y - 0.002)], [0.0092, 0.0092]);
      chainSegs(f, [v(-0.011 + i * 0.011, -0.003, -0.012), a.clone().add(b).multiplyScalar(0.5).lerp(W, 0.2)], [0.0135, 0.009]);
    }
    // ibu jari
    const tm = (a: number[], b: number[]) => v(mix(a[0], b[0]), mix(a[1], b[1]), mix(a[2], b[2]));
    const thumb = [
      v(-0.016, -0.008, -0.010),
      tm([-0.041, -0.012, -0.040], [-0.043, -0.020, -0.046]),
      tm([-0.052, -0.020, -0.066], [-0.035, -0.040, -0.074]),
      tm([-0.050, -0.030, -0.089], [-0.013, -0.045, -0.084])
    ];
    addDigit(f, thumb, [0.019, 0.0132, 0.0108, 0.0085], v(-0.6, 0.6, -0.3).normalize());
    chainSegs(f, [thumb[1], fingers[0].k], [0.0095, 0.0075]); // selaput ibu jari
    const elbow = v(0.035, -0.035, 0.29);
    addForearm(f, W, elbow, v(1, 0, 0));

    const grp = new T.Group();
    grp.add(skinMesh(f));
    const along = (t: number) => W.clone().lerp(elbow, t);
    // Extend sleeve well past elbow into upper arm/shoulder so full-extension jab & hook never look cut off!
    const shoulder = elbow.clone().add(v(0.11, -0.05, 0.34));
    const upperMid = elbow.clone().lerp(shoulder, 0.52);
    grp.add(loft(
      [along(0.72), along(0.76), along(1.0), upperMid, shoulder],
      [0.047, 0.051, 0.056, 0.064, 0.072],
      [0.042, 0.046, 0.052, 0.060, 0.068],
      sleeveCuffMat
    ));
    return grp;
  };

  interface GripPose {
    center: V3;          // titik tengah genggaman
    axis: V3;            // arah dari telunjuk ke kelingking
    u: V3;               // sudut 0°
    v: V3;               // sudut 90°
    radius: number;      // jari-jari benda yang digenggam
    knuckleDeg: number;  // posisi buku jari
    wrist: V3;
    /** Sendi ibu jari sesudah pangkal: [sudut°, geser sepanjang axis, jarak dari sumbu] */
    thumb: Array<[number, number, number]>;
    isLeft?: boolean;
  }

  /** Tangan + lengan yang jari-jarinya melingkari gagang. */
  const buildHand = (o: GripPose) => {
    const f: Flesh = { segs: [], nails: [], knuckles: [] };
    const C = vec(o.center), A = vec(o.axis).normalize(), U = vec(o.u).normalize(), V = vec(o.v).normalize();
    const W = vec(o.wrist);
    const at = (deg: number, s: number, rho: number) => {
      const a = (deg * Math.PI) / 180;
      return C.clone().addScaledVector(A, s).addScaledVector(U, Math.cos(a) * rho).addScaledVector(V, Math.sin(a) * rho);
    };
    const outward = (p: THREE.Vector3) => {
      const d = p.clone().sub(C);
      return d.addScaledVector(A, -d.dot(A)).normalize();
    };

    const scale = [1.0, 1.04, 0.98, 0.84];
    const knuckles: THREE.Vector3[] = [];
    for (let i = 0; i < 4; i++) {
      const k = scale[i];
      const fr = 0.0098 * (0.4 + 0.6 * k);
      const s = (i - 1.5) * 0.0188;
      const rho = o.radius + fr * 0.95;
      let deg = o.knuckleDeg;
      const joints = [at(deg, s, rho + 0.002)];
      for (const len of [0.033, 0.023, 0.018]) {
        deg += Math.min(82, (2 * Math.asin(Math.min(1, (len * k) / (2 * rho))) * 180) / Math.PI);
        joints.push(at(deg, s, rho));
      }
      knuckles.push(joints[0]);
      addDigit(f, joints, [fr * 1.04, fr * 0.95, fr * 0.85, fr * 0.73], outward(joints[3]));
      chainSegs(f, [W.clone().addScaledVector(A, s * 0.6), joints[0]], [0.015, fr * 1.1]);
      f.knuckles.push(joints[0].clone().addScaledVector(outward(joints[0]), fr));
    }

    // ibu jari
    const base = W.clone().addScaledVector(A, -0.018);
    const chain = [base, ...o.thumb.map(([d, s, rho]) => at(d, s, rho))];
    addDigit(f, chain, [0.018, 0.0128, 0.0105, 0.0086].slice(0, chain.length), outward(chain[chain.length - 1]));
    chainSegs(f, [chain[1], knuckles[0]], [0.0095, 0.0075]);

    const mid = knuckles[0].clone().add(knuckles[3]).multiplyScalar(0.5);
    const across = knuckles[3].clone().sub(knuckles[0]).normalize();
    const back = mid.clone().sub(W).cross(across).normalize();
    const elbow = W.clone().add(new T.Vector3((o.isLeft ? -1 : 1) * 0.10, -0.13, 0.28));
    addForearm(f, W, elbow, across);

    const grp = new T.Group();
    grp.add(skinMesh(f));
    const along = (t: number) => W.clone().lerp(elbow, t);
    // Extend sleeve past elbow toward shoulder so extended swings never reveal a stump end
    const sideSign = o.isLeft ? -1 : 1;
    const shoulder = elbow.clone().add(new T.Vector3(sideSign * 0.12, -0.06, 0.34));
    const upperMid = elbow.clone().lerp(shoulder, 0.52);
    grp.add(loft(
      [along(0.6), along(0.64), along(0.95), upperMid, shoulder],
      [0.046, 0.050, 0.056, 0.064, 0.072],
      [0.042, 0.046, 0.052, 0.060, 0.068],
      sleeveCuffMat,
      back
    ));
    return grp;
  };

  // --- 1. Left Hand Holding Flashlight ---
  const povFlashlightGroup = new T.Group();
  povFlashlightGroup.position.set(-0.20, -0.20, -0.37);
  povFlashlightGroup.rotation.set(0.04, -0.24, 0.08);
  povFlashlightGroup.add(buildHand({
    center: [0, 0.006, -0.008], axis: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0],
    radius: 0.019, knuckleDeg: 205, wrist: [-0.040, -0.028, 0.072],
    thumb: [[168, 0.020, 0.033], [128, -0.006, 0.030], [104, -0.028, 0.027]],
    isLeft: true
  }));

  const bodyGroup = new T.Group();
  bodyGroup.position.set(0.0, 0.006, -0.015);
  const gripCore = new T.Mesh(new T.CylinderGeometry(0.019, 0.019, 0.135, 14), gripMat);
  gripCore.rotation.x = Math.PI / 2;
  bodyGroup.add(gripCore);
  const neckRim = new T.Mesh(new T.CylinderGeometry(0.028, 0.021, 0.040, 16), gripMat);
  neckRim.rotation.x = Math.PI / 2;
  neckRim.position.set(0, 0.0, -0.082);
  bodyGroup.add(neckRim);
  const lensMesh = new T.Mesh(new T.CircleGeometry(0.024, 14), new T.MeshBasicMaterial({ color: 0xffe8c2 }));
  lensMesh.rotation.y = Math.PI;
  lensMesh.position.set(0, 0.0, -0.103);
  bodyGroup.add(lensMesh);
  const btnMesh = new T.Mesh(new T.CylinderGeometry(0.0065, 0.0065, 0.006, 10), switchMat);
  btnMesh.position.set(0.0, 0.020, -0.040);
  bodyGroup.add(btnMesh);
  const strapLoop = new T.Mesh(new T.TorusGeometry(0.020, 0.0024, 6, 14, Math.PI * 1.3), strapMat);
  strapLoop.rotation.set(0.35, -Math.PI * 0.5, 0);
  strapLoop.position.set(-0.004, -0.020, 0.072);
  bodyGroup.add(strapLoop);
  povFlashlightGroup.add(bodyGroup);

  povFlashlightGroup.visible = false;

  // --- 2. Right Fist ---
  const fistFrames: THREE.Group[] = [];
  let punchStart = 0;
  const setFistClench = (amount: number) => {
    const shown = Math.round(Math.max(0, Math.min(1, amount)) * (fistFrames.length - 1));
    fistFrames.forEach((h, i) => (h.visible = i === shown));
  };
  /** Mengepal cepat, tahan sebentar, lalu rileks lagi. */
  const punch = () => {
    const start = (punchStart = performance.now());
    const tick = () => {
      if (start !== punchStart) return; // pukulan baru mengambil alih
      const t = performance.now() - start;
      setFistClench(t < 80 ? t / 80 : t < 300 ? 1 : 1 - (t - 300) / 180);
      if (t < 480) requestAnimationFrame(tick);
    };
    tick();
  };
  const povFistGroup = new T.Group();
  povFistGroup.position.set(0.21, -0.19, -0.37);
  povFistGroup.rotation.set(0.14, -0.22, 0.12);
  {
    // 5 tahap dari rileks ke mengepal; yang tampil hanya satu
    for (let i = 0; i < 5; i++) {
      const hand = buildEmptyHand(i / 4);
      hand.position.set(-0.004, 0.0, 0.035);
      hand.rotation.set(0.12, 0.18, -0.32);
      hand.visible = i === 0;
      fistFrames.push(hand);
      povFistGroup.add(hand);
    }
  }
  povFistGroup.visible = false;

  // --- 3. Right Hand Holding Crowbar ---
  const povCrowbarGroup = new T.Group();
  povCrowbarGroup.position.set(0.24, -0.19, -0.36);
  povCrowbarGroup.rotation.set(0.24, -0.26, 0.16);
  {
    povCrowbarGroup.add(buildHand({
      center: [0, -0.012, -0.043], axis: [0, -0.949, 0.315], u: [1, 0, 0], v: [0, -0.315, -0.949],
      radius: 0.016, knuckleDeg: 5, wrist: [0.040, -0.040, 0.030],
      thumb: [[272, -0.022, 0.028], [220, -0.033, 0.025], [175, -0.034, 0.024]]
    }));

    const cbIronMat = new T.MeshStandardMaterial({ color: 0x4b1d1c, roughness: 0.72, metalness: 0.35 });
    const cbSteelMat = new T.MeshStandardMaterial({ color: 0x525a64, roughness: 0.58, metalness: 0.52 });
    const cbShaft = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 0.56, 6), cbIronMat);
    cbShaft.rotation.x = -0.32;
    cbShaft.position.set(0, 0.16, -0.10);
    cbShaft.userData.isFallbackCrowbar = true;
    povCrowbarGroup.add(cbShaft);
    const cbHook = new T.Mesh(new T.TorusGeometry(0.055, 0.014, 6, 12, Math.PI * 0.85), cbSteelMat);
    cbHook.position.set(0, 0.40, -0.22);
    cbHook.rotation.set(0.25, Math.PI * 0.5, 0.4);
    cbHook.userData.isFallbackCrowbar = true;
    povCrowbarGroup.add(cbHook);
    const cbClaw = new T.Mesh(new T.BoxGeometry(0.028, 0.012, 0.07), cbSteelMat);
    cbClaw.position.set(0, 0.43, -0.26);
    cbClaw.rotation.x = 0.55;
    cbClaw.userData.isFallbackCrowbar = true;
    povCrowbarGroup.add(cbClaw);

    const applyPovCrowbarGlb = (tpl: THREE.Object3D | null) => {
      if (!tpl) return;
      for (let i = povCrowbarGroup.children.length - 1; i >= 0; i--) {
        if (povCrowbarGroup.children[i].userData?.isFallbackCrowbar) {
          povCrowbarGroup.remove(povCrowbarGroup.children[i]);
        }
      }
      const tiltPivot = new T.Group();
      tiltPivot.position.set(0.010, 0.19, -0.09);
      tiltPivot.rotation.set(-0.36, 0.08, -0.06);
      const barMesh = tpl.clone(true);
      barMesh.scale.setScalar(0.84);
      barMesh.rotation.set(0, 0, -Math.PI * 0.5);
      tiltPivot.add(barMesh);
      povCrowbarGroup.add(tiltPivot);
    };
    const shared = options.glbSharedItemAssets;
    if (shared?.crowbarTemplate) applyPovCrowbarGlb(shared.crowbarTemplate);
    else if (shared) shared.onCrowbarReady = applyPovCrowbarGlb;
  }
  povCrowbarGroup.visible = false;

  // --- 4. Right Hand Holding Chainsaw ---
  const povChainsawGroup = new T.Group();
  povChainsawGroup.position.set(0.24, -0.22, -0.44);
  povChainsawGroup.rotation.set(0.12, -0.18, 0.08);
  {
    const sawBodyMat = new T.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.52, metalness: 0.24 });
    const sawSteelMat = new T.MeshStandardMaterial({ color: 0x64748b, roughness: 0.42, metalness: 0.72 });
    const fbBody = new T.Mesh(new T.BoxGeometry(0.13, 0.14, 0.24), sawBodyMat);
    fbBody.position.set(0.0, 0.01, -0.04);
    fbBody.userData.isFallbackChainsaw = true;
    povChainsawGroup.add(fbBody);
    const fbBar = new T.Mesh(new T.BoxGeometry(0.032, 0.075, 0.36), sawSteelMat);
    fbBar.position.set(0.0, 0.015, -0.32);
    fbBar.userData.isFallbackChainsaw = true;
    povChainsawGroup.add(fbBar);

    const fbHandle = new T.Mesh(new T.CylinderGeometry(0.017, 0.017, 0.11, 8), gripMat);
    fbHandle.position.set(0, -0.004, 0.105);
    fbHandle.userData.isFallbackChainsaw = true;
    povChainsawGroup.add(fbHandle);
    povChainsawGroup.add(buildHand({
      center: [0, -0.004, 0.105], axis: [0, -1, 0], u: [1, 0, 0], v: [0, 0, -1],
      radius: 0.018, knuckleDeg: 0, wrist: [0.038, -0.026, 0.172],
      thumb: [[270, -0.022, 0.030], [220, -0.033, 0.027], [175, -0.034, 0.026]]
    }));

    const applyPovChainsawGlb = (tpl: THREE.Object3D | null) => {
      if (!tpl) return;
      for (let i = povChainsawGroup.children.length - 1; i >= 0; i--) {
        if (povChainsawGroup.children[i].userData?.isFallbackChainsaw) {
          povChainsawGroup.remove(povChainsawGroup.children[i]);
        }
      }
      const holder = new T.Group();
      holder.position.set(0.0, 0.02, -0.14);
      holder.rotation.set(0.04, Math.PI * 0.5, 0.02);
      const mesh = tpl.clone(true);
      mesh.scale.setScalar(0.54);
      holder.add(mesh);
      povChainsawGroup.add(holder);
    };
    const shared = options.glbSharedItemAssets;
    if (shared?.chainsawTemplate) applyPovChainsawGlb(shared.chainsawTemplate);
    else if (shared) shared.onChainsawReady = applyPovChainsawGlb;
  }
  povChainsawGroup.visible = false;

  // --- 5. Right Hand Holding Tactical Pistol + Muzzle Flash ---
  const povPistolGroup = new T.Group();
  povPistolGroup.position.set(0.22, -0.19, -0.40);
  povPistolGroup.rotation.set(0.03, -0.06, 0.02);
  const povPistolFlash = new T.Group();
  {
    povPistolGroup.add(buildHand({
      center: [0, -0.040, 0.014], axis: [0, -0.971, 0.238], u: [1, 0, 0], v: [0, -0.238, -0.971],
      radius: 0.021, knuckleDeg: 5, wrist: [0.030, -0.066, 0.078],
      thumb: [[262, -0.022, 0.031], [210, -0.032, 0.027], [168, -0.034, 0.026]]
    }));

    const gunSteelMat = new T.MeshStandardMaterial({ color: 0x334155, roughness: 0.34, metalness: 0.78 });
    const gunFrameMat = new T.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.62 });
    const gripWoodMat = new T.MeshStandardMaterial({ color: 0x5c2d16, roughness: 0.80 });
    const sightMat = new T.MeshBasicMaterial({ color: 0x22c55e });

    const slide = new T.Mesh(new T.BoxGeometry(0.034, 0.042, 0.21), gunSteelMat);
    slide.position.set(0, 0.028, -0.06);
    povPistolGroup.add(slide);
    const frame = new T.Mesh(new T.BoxGeometry(0.030, 0.024, 0.17), gunFrameMat);
    frame.position.set(0, 0.004, -0.042);
    povPistolGroup.add(frame);
    const grip = new T.Mesh(new T.BoxGeometry(0.028, 0.095, 0.044), gripWoodMat);
    grip.position.set(0, -0.042, 0.014);
    grip.rotation.x = 0.24;
    povPistolGroup.add(grip);
    const frontSight = new T.Mesh(new T.BoxGeometry(0.006, 0.008, 0.010), sightMat);
    frontSight.position.set(0, 0.052, -0.155);
    povPistolGroup.add(frontSight);

    const flashMat = new T.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.92, side: T.DoubleSide });
    const f1 = new T.Mesh(new T.ConeGeometry(0.048, 0.14, 6), flashMat);
    f1.rotation.x = -Math.PI * 0.5;
    const f2 = new T.Mesh(
      new T.OctahedronGeometry(0.045, 0),
      new T.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.88 })
    );
    povPistolFlash.add(f1, f2);
    povPistolFlash.position.set(0, 0.030, -0.21);
    povPistolFlash.visible = false;
    povPistolGroup.add(povPistolFlash);
  }
  povPistolGroup.visible = false;

  // --- 6. Right Hand Holding Pump-Action Shotgun + Muzzle Flash ---
  const povShotgunGroup = new T.Group();
  povShotgunGroup.position.set(0.18, -0.21, -0.38);
  povShotgunGroup.rotation.set(0.04, -0.05, 0.02);
  const povShotgunFlash = new T.Group();
  {
    povShotgunGroup.add(buildHand({
      center: [0, -0.012, 0.082], axis: [0, -0.90, 0.436], u: [1, 0, 0], v: [0, -0.436, -0.90],
      radius: 0.025, knuckleDeg: 0, wrist: [0.042, -0.040, 0.142],
      thumb: [[265, -0.022, 0.036], [215, -0.032, 0.032], [172, -0.034, 0.031]]
    }));

    const sgMetalMat = new T.MeshStandardMaterial({ color: 0x262b33, roughness: 0.36, metalness: 0.80 });
    const sgWoodMat = new T.MeshStandardMaterial({ color: 0x4b2814, roughness: 0.78 });
    const sgBeadMat = new T.MeshBasicMaterial({ color: 0xf97316 });

    const receiver = new T.Mesh(new T.BoxGeometry(0.046, 0.054, 0.22), sgMetalMat);
    receiver.position.set(0, 0.022, -0.04);
    povShotgunGroup.add(receiver);
    const stock = new T.Mesh(new T.BoxGeometry(0.040, 0.072, 0.18), sgWoodMat);
    stock.position.set(0, -0.018, 0.12);
    stock.rotation.x = 0.24;
    povShotgunGroup.add(stock);
    const barrel = new T.Mesh(new T.CylinderGeometry(0.014, 0.015, 0.46, 10), sgMetalMat);
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.set(0, 0.038, -0.35);
    povShotgunGroup.add(barrel);
    const magTube = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.38, 10), sgMetalMat);
    magTube.rotation.x = Math.PI * 0.5;
    magTube.position.set(0, 0.012, -0.31);
    povShotgunGroup.add(magTube);
    const pumpGrip = new T.Mesh(new T.CylinderGeometry(0.024, 0.024, 0.16, 10), sgWoodMat);
    pumpGrip.rotation.x = Math.PI * 0.5;
    pumpGrip.position.set(0, 0.010, -0.27);
    povShotgunGroup.add(pumpGrip);
    const bead = new T.Mesh(new T.SphereGeometry(0.005, 6, 6), sgBeadMat);
    bead.position.set(0, 0.054, -0.57);
    povShotgunGroup.add(bead);

    const flashMat = new T.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.94, side: T.DoubleSide });
    const f1 = new T.Mesh(new T.ConeGeometry(0.085, 0.22, 7), flashMat);
    f1.rotation.x = -Math.PI * 0.5;
    const f2 = new T.Mesh(
      new T.OctahedronGeometry(0.075, 0),
      new T.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.90 })
    );
    povShotgunFlash.add(f1, f2);
    povShotgunFlash.position.set(0, 0.038, -0.64);
    povShotgunFlash.visible = false;
    povShotgunGroup.add(povShotgunFlash);
  }
  povShotgunGroup.visible = false;

  if (options.camera) {
    options.camera.add(
      povFlashlightGroup,
      povFistGroup,
      povCrowbarGroup,
      povChainsawGroup,
      povPistolGroup,
      povShotgunGroup
    );
  }

  return {
    povFlashlightGroup,
    povFistGroup,
    povCrowbarGroup,
    povChainsawGroup,
    povPistolGroup,
    povPistolFlash,
    povShotgunGroup,
    povShotgunFlash,
    skinMat,
    sleeveCuffMat,
    setFistClench,
    punch
  };
}