import * as THREE from 'three';
import type { ZombieVisualRig } from './zombie-types';
import { buildHumanoidRig, type HumanoidRig } from './HumanoidRig';
import {
  enableHierarchyShadows,
  getSharedContactShadowGeo,
  getSharedContactShadowTexture,
  isMobileDevice
} from '../core/textures';

/** Mandor Gergaji: konstruk besi, kayu & goni. Tanpa wajah, mata, mulut, atau daging. */

type MatKey = 'metal' | 'matte' | 'tar' | 'ember';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const srgb = (hex: number) => new THREE.Color(hex).convertSRGBToLinear();
const noise = (x: number, y: number, z: number) =>
  Math.sin(x * 31.7 + y * 17.3) * Math.sin(y * 29.1 - z * 23.9) * Math.sin(z * 37.3 + x * 13.1);

const RUST = 0x5a3524, IRON = 0x45423e, DARK = 0x1b1917, BURLAP = 0x1e1b18, TARP = 0x2b261e, WOOD = 0x4a3220, BLOOD = 0x3d0d0a;

/** Kumpulkan banyak bentuk, lalu gabungkan jadi satu mesh per material (hemat draw call). */
class Kit {
  private parts = new Map<MatKey, { p: number[]; n: number[]; c: number[] }>();

  add(
    mat: MatKey, geo: THREE.BufferGeometry, color: number,
    pos: THREE.Vector3 = V(0, 0, 0), rot: [number, number, number] = [0, 0, 0],
    scale: [number, number, number] = [1, 1, 1], rough = 0
  ) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(...scale)));
    const p = g.attributes.position as THREE.BufferAttribute;
    if (rough) {
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        p.setXYZ(i, x + noise(x, y, z) * rough, y + noise(y, z, x) * rough, z + noise(z, x, y) * rough);
      }
    }
    g.computeVertexNormals();
    const n = g.attributes.normal as THREE.BufferAttribute;
    let part = this.parts.get(mat);
    if (!part) this.parts.set(mat, (part = { p: [], n: [], c: [] }));
    const base = new THREE.Color(color), rust = new THREE.Color(RUST), blood = new THREE.Color(BLOOD), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      c.copy(base);
      if (mat === 'metal') {
        c.lerp(rust, THREE.MathUtils.smoothstep(noise(x * 0.5, y * 0.5, z * 0.5) + noise(x * 1.7, y * 1.7, z * 1.7) * 0.4, -0.1, 0.45));
        c.lerp(blood, THREE.MathUtils.smoothstep(noise(y * 0.35, z * 0.35, x * 0.35), 0.45, 0.8));
      }
      c.multiplyScalar(1 + noise(x * 4, y * 4, z * 4) * 0.22).convertSRGBToLinear();
      part.p.push(x, y, z);
      part.n.push(n.getX(i), n.getY(i), n.getZ(i));
      part.c.push(c.r, c.g, c.b);
    }
    g.dispose();
    geo.dispose();
  }

  /** Batang/pipa dari titik a ke b. */
  rod(mat: MatKey, color: number, a: THREE.Vector3, b: THREE.Vector3, r0: number, r1 = r0, sides = 6) {
    const dir = b.clone().sub(a);
    const geo = new THREE.CylinderGeometry(r1, r0, dir.length(), sides);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.normalize()));
    this.add(mat, geo, color, a.clone().add(b).multiplyScalar(0.5));
  }

  /** Rantai melingkar (elips) yang bisa dimiringkan. */
  chainLoop(center: THREE.Vector3, rx: number, rz: number, tiltX = 0, tiltZ = 0, link = 0.035) {
    const count = Math.round((Math.PI * (rx + rz)) / (link * 1.45));
    const e = new THREE.Euler(tiltX, 0, tiltZ);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const p = V(Math.cos(a) * rx, 0, Math.sin(a) * rz).applyEuler(e).add(center);
      const t = V(-Math.sin(a) * rx, 0, Math.cos(a) * rz).applyEuler(e).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), t);
      q.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), i % 2 ? Math.PI / 2 : 0));
      const geo = new THREE.TorusGeometry(link * 0.72, link * 0.2, 4, 8);
      geo.scale(1.35, 0.8, 1);
      geo.applyQuaternion(q);
      this.add('metal', geo, IRON, p);
    }
  }

  /** Kawat berduri melingkar. */
  barbedLoop(center: THREE.Vector3, rx: number, rz: number, tiltX = 0, tiltZ = 0) {
    const e = new THREE.Euler(tiltX, 0, tiltZ);
    const at = (a: number) => V(Math.cos(a) * rx, Math.sin(a * 7) * 0.008, Math.sin(a) * rz).applyEuler(e).add(center);
    const N = 16;
    for (let i = 0; i < N; i++) {
      const a = at((i / N) * Math.PI * 2), b = at(((i + 1) / N) * Math.PI * 2);
      this.rod('metal', IRON, a, b, 0.006, 0.006, 4);
      for (const s of [-1, 1]) this.rod('metal', 0x77736b, a, a.clone().add(V(noise(i, s, 1) * 0.05, s * 0.035, noise(1, i, s) * 0.05)), 0.006, 0.001, 3);
    }
  }

  attach(parent: THREE.Object3D, mats: Record<MatKey, THREE.Material>) {
    this.parts.forEach((part, key) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(part.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(part.n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(part.c, 3));
      parent.add(new THREE.Mesh(g, mats[key]));
    });
    this.parts.clear();
  }
}

/** Pose serangan: lengan gergaji, badan, dan arah bilah (yaw: + ke kiri monster, pitch: + ke atas). */
interface Pose {
  sx: number; sz: number; el: number; // bahu & siku lengan gergaji
  twist: number; lean: number; yaw: number; pitch: number; lunge: number;
}

const READY: Pose = { sx: -0.8, sz: -0.35, el: -0.9, twist: -0.1, lean: 0.5, yaw: -0.15, pitch: 0.1, lunge: 0 };

/** [durasi detik, pose tujuan, sedang menebas?] */
const COMBO: Array<[number, Pose, boolean]> = [
  // tebasan mendatar
  [0.26, { sx: -1.35, sz: -1.15, el: -0.6, twist: -0.85, lean: 0.35, yaw: -2.1, pitch: 0.25, lunge: 0 }, false],
  [0.13, { sx: -1.45, sz: 0.55, el: -0.2, twist: 0.8, lean: 0.55, yaw: 1.5, pitch: -0.05, lunge: 0.22 }, true],
  // tebasan balik
  [0.14, { sx: -1.8, sz: 0.7, el: -1.2, twist: 0.95, lean: 0.4, yaw: 2.0, pitch: 0.55, lunge: 0.18 }, false],
  [0.12, { sx: -1.1, sz: -1.0, el: -0.15, twist: -0.8, lean: 0.65, yaw: -1.6, pitch: -0.25, lunge: 0.3 }, true],
  // bacokan dari atas
  [0.24, { sx: -3.0, sz: -0.35, el: -0.9, twist: -0.25, lean: 0.05, yaw: -0.2, pitch: 2.25, lunge: 0.15 }, false],
  [0.12, { sx: -0.65, sz: 0.1, el: -0.1, twist: 0.25, lean: 1.0, yaw: 0.1, pitch: -0.75, lunge: 0.45 }, true],
  // sabetan menyilang ke atas
  [0.17, { sx: -0.4, sz: -0.9, el: -0.5, twist: -0.65, lean: 0.8, yaw: -1.2, pitch: -0.55, lunge: 0.3 }, false],
  [0.14, { sx: -2.5, sz: 0.4, el: -0.3, twist: 0.65, lean: 0.2, yaw: 0.9, pitch: 1.15, lunge: 0.35 }, true],
  // kembali siaga
  [0.38, READY, false]
];

const mixPose = (a: Pose, b: Pose, t: number): Pose => {
  const out = {} as Pose;
  (Object.keys(a) as Array<keyof Pose>).forEach((k) => (out[k] = a[k] + (b[k] - a[k]) * t));
  return out;
};

const SAW_TIP = 1.1; // jarak genggaman -> ujung bilah (panjang total gergaji 1.30 m)
const SPARKS = isMobileDevice ? 20 : 40;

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

  private readonly sawArm: THREE.Group;
  private readonly sawElbow: THREE.Group;
  private readonly sawWrist: THREE.Group;
  private readonly hookArm: THREE.Group;
  private readonly hookElbow: THREE.Group;
  private readonly hookWrist: THREE.Group;
  private readonly teeth = new THREE.Group();
  private readonly hooks: THREE.Group[] = [];
  private readonly emberMat: THREE.MeshStandardMaterial;
  private readonly sparks: THREE.Points;
  private readonly sparkVel = new Float32Array(SPARKS * 3);
  private readonly sparkLife = new Float32Array(SPARKS);
  private walkPhase = 0;
  private clock = 0;
  private moveBlend = 0;
  private attackTime = -1;
  private onEngineApproach?: (proximity: number) => void;

  constructor(scale = 1.0, onEngineApproach?: (proximity: number) => void) {
    this.onEngineApproach = onEngineApproach;
    const rig = buildHumanoidRig({ height: 2.1 });
    this.rig = rig;
    this.group = rig.root;

    // mesh manusia bawaan disembunyikan; hanya sendinya yang dipakai
    const hidden = new THREE.MeshBasicMaterial({ visible: false });
    rig.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.material = hidden;
        m.raycast = () => {};
      }
    });

    // proporsi raksasa bungkuk
    rig.baseHipY = 1.06;
    rig.baseShoulderY = 0.52;
    rig.baseHunchAngle = 0.5;
    rig.baseNeckAngle = -0.3;
    rig.hips.position.set(0, rig.baseHipY, 0);
    rig.spine.position.set(0, 0.05, 0);
    rig.neck.position.set(0.03, 0.66, 0.1);
    rig.head.position.set(0, 0.06, 0.05);
    for (const [sh, el, wr, hip, knee, ankle] of [
      [rig.leftShoulder, rig.leftElbow, rig.leftWrist, rig.leftHip, rig.leftKnee, rig.leftAnkle],
      [rig.rightShoulder, rig.rightElbow, rig.rightWrist, rig.rightHip, rig.rightKnee, rig.rightAnkle]
    ]) {
      const s = Math.sign(sh.position.x) || 1;
      sh.position.set(s * 0.47, s < 0 ? 0.52 : 0.58, 0.04); // bahu asimetris
      el.position.set(0, -0.42, 0);
      wr.position.set(0, -0.38, 0);
      hip.position.set(s * 0.21, 0, 0);
      knee.position.set(0, -0.48, 0);
      ankle.position.set(0, -0.46, 0);
    }

    // karakter menghadap +Z, jadi tangan kanannya ada di sisi -X
    const leftIsSawSide = rig.leftShoulder.position.x < 0;
    this.sawArm = leftIsSawSide ? rig.leftShoulder : rig.rightShoulder;
    this.sawElbow = leftIsSawSide ? rig.leftElbow : rig.rightElbow;
    this.sawWrist = leftIsSawSide ? rig.leftWrist : rig.rightWrist;
    this.hookArm = leftIsSawSide ? rig.rightShoulder : rig.leftShoulder;
    this.hookElbow = leftIsSawSide ? rig.rightElbow : rig.leftElbow;
    this.hookWrist = leftIsSawSide ? rig.rightWrist : rig.leftWrist;

    this.torso = rig.spine;
    this.head = rig.head;
    this.leftArm = rig.leftShoulder;
    this.rightArm = rig.rightShoulder;
    this.leftLeg = rig.leftHip;
    this.rightLeg = rig.rightHip;
    this.woundLayer = rig.woundLayer;

    const mats: Record<MatKey, THREE.Material> = {
      metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.45 }),
      matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side: THREE.DoubleSide }),
      tar: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, metalness: 0.2 }),
      ember: (this.emberMat = new THREE.MeshStandardMaterial({
        color: srgb(0x200404), emissive: srgb(0x8f1414), emissiveIntensity: 1.2, roughness: 0.8
      }))
    };
    const kit = new Kit();

    this.buildTorso(kit, mats);
    this.buildFurnace(kit, mats);
    this.buildArms(kit, mats);
    this.buildLegs(kit, mats);
    this.buildSaw(kit, mats);
    this.buildHooks(kit, mats);

    if (scale !== 1.0) this.group.scale.setScalar(scale);

    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARKS * 3).fill(-50), 3));
    this.sparks = new THREE.Points(
      sparkGeo,
      new THREE.PointsMaterial({ color: 0xffb347, size: 0.035, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    this.sparks.frustumCulled = false;
    this.sparks.raycast = () => {};
    this.group.add(this.sparks);

    this.groundShadowMat = new THREE.MeshBasicMaterial({
      map: getSharedContactShadowTexture(),
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
    this.groundShadow = new THREE.Mesh(getSharedContactShadowGeo(), this.groundShadowMat);
    this.groundShadow.scale.set(1.7, 1, 1.9);
    this.groundShadow.position.set(0, 0.018, 0.15);
    this.groundShadow.renderOrder = 2;
    this.groundShadow.userData.isContactShadow = true;
    this.groundShadow.raycast = () => {};
    this.group.add(this.groundShadow);

    this.update(0.016, 0, 0);
    enableHierarchyShadows(this.group, isMobileDevice);
  }

  private buildTorso(kit: Kit, mats: Record<MatKey, THREE.Material>) {
    const rig = this.rig;
    const lump = (r: number) => new THREE.IcosahedronGeometry(r, 2);
    // dada, perut, dan punuk berbalut goni
    kit.add('matte', lump(1), BURLAP, V(0, 0.42, 0.0), [0, 0, 0], [0.4, 0.34, 0.27], 0.035);
    kit.add('matte', lump(1), BURLAP, V(0, 0.14, 0.02), [0, 0, 0], [0.27, 0.24, 0.21], 0.03);
    kit.add('matte', lump(1), TARP, V(0.04, 0.6, -0.14), [0.3, 0, -0.1], [0.36, 0.24, 0.24], 0.045);
    // celemek goni robek di depan
    for (let i = 0; i < 7; i++) {
      const x = -0.21 + i * 0.07;
      const len = 0.42 + Math.abs(noise(i, 2, 5)) * 0.25 + (i % 2) * 0.08;
      const geo = new THREE.CylinderGeometry(0.052, 0.018 + (i % 3) * 0.012, len, 3, 3, true);
      kit.add('matte', geo, i % 3 ? TARP : 0x34291c, V(x, 0.28 - len / 2, 0.24 + noise(i, 1, 1) * 0.02), [-0.08, i, 0], [1, 1, 0.18], 0.014);
    }
    // pelat bahu bengkok + paku keling
    for (const sh of [rig.leftShoulder, rig.rightShoulder]) {
      const s = Math.sign(sh.position.x), y = sh.position.y;
      kit.add('metal', new THREE.SphereGeometry(0.19, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.55), IRON,
        V(s * 0.43, y + 0.01, 0.02), [0, 0, -s * 0.45], [1.15, 0.85, 1.2], 0.012);
      for (let i = 0; i < 5; i++) {
        const a = -1.2 + i * 0.6;
        kit.add('metal', new THREE.SphereGeometry(0.018, 5, 3), IRON, V(s * (0.47 + Math.cos(a) * 0.1), y + 0.07, 0.02 + Math.sin(a) * 0.21));
      }
    }
    // paku rebar mencuat dari bahu & punggung
    for (let i = 0; i < 24; i++) {
      const side = i % 2 ? 1 : -1;
      const u = (i % 12) / 11;
      const from = i < 12
        ? V(side * (0.2 + u * 0.34), 0.66 - u * 0.08, -0.04 - Math.abs(noise(i, 3, 7)) * 0.14)
        : V(side * (0.04 + u * 0.24), 0.72 - u * 0.36, -0.28 - Math.sin(u * Math.PI) * 0.08);
      const dir = V(side * (0.25 + u * 0.6), 0.9 - (i < 12 ? 0 : u * 0.5), -0.3 - (i < 12 ? 0 : 0.6)).normalize();
      const len = 0.2 + Math.abs(noise(i, 9, 4)) * 0.22 + (i % 5 === 0 ? 0.1 : 0);
      kit.rod('metal', RUST, from, from.clone().addScaledVector(dir, len), 0.022, 0.002, 5);
      kit.add('metal', new THREE.TorusGeometry(0.02, 0.007, 3, 6), IRON, from.clone().addScaledVector(dir, len * 0.3), [Math.PI / 2, 0, -side * u]);
    }
    // lilitan rantai
    kit.chainLoop(V(0, 0.4, 0.0), 0.41, 0.29, 0, 0.42);
    kit.chainLoop(V(0, 0.4, 0.0), 0.41, 0.29, 0, -0.42);
    kit.chainLoop(V(0, 0.12, 0.02), 0.29, 0.25, 0.08, 0.05, 0.04);
    for (let i = 0; i < 9; i++) {
      kit.add('metal', new THREE.TorusGeometry(0.034, 0.01, 4, 8), IRON, V(0.06, 0.1 - i * 0.055, 0.29), [0, i % 2 ? Math.PI / 2 : 0, 0], [0.75, 1.15, 1]);
    }
    kit.attach(rig.spine, mats);

    // terpal busuk menjuntai dari pinggang (depan terbuka agar kaki bisa melangkah)
    const skirt = new THREE.CylinderGeometry(0.29, 0.4, 0.62, 18, 4, true, Math.PI * 0.3, Math.PI * 1.4);
    const p = skirt.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) < -0.3) p.setY(i, p.getY(i) + Math.abs(noise(p.getX(i), 3, p.getZ(i))) * 0.34);
    }
    kit.add('matte', skirt, BURLAP, V(0, -0.24, -0.02), [0, 0, 0], [1, 1, 0.78], 0.025);
    kit.add('matte', new THREE.CylinderGeometry(0.26, 0.29, 0.2, 12), BURLAP, V(0, 0.0, 0), [0, 0, 0], [1, 1, 0.8], 0.015);
    kit.chainLoop(V(0, 0.05, 0), 0.31, 0.26, -0.05, 0.08, 0.04);
    kit.attach(rig.hips, mats);
  }

  private buildFurnace(kit: Kit, mats: Record<MatKey, THREE.Material>) {
    // tungku remuk: bibir atas bergerigi & satu sisi penyok
    const can = new THREE.CylinderGeometry(0.2, 0.235, 0.46, 16, 5, true);
    const p = can.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (y > 0.22) y += noise(x * 2, 1, z * 2) * 0.16 - 0.02;
      const dent = Math.max(0, 1 - Math.hypot(x - 0.17, y - 0.1, z - 0.07) / 0.2) * 0.09;
      x -= dent;
      z -= dent * 0.5;
      p.setXYZ(i, x, y, z);
    }
    kit.add('matte', can.clone(), 0x0a0807, V(0, 0.17, 0), [0, 0, 0], [0.93, 0.98, 0.93]);
    kit.add('metal', can, IRON, V(0, 0.17, 0), [0, 0, 0], [1, 1, 1], 0.008);
    for (const y of [-0.03, 0.29]) kit.add('metal', new THREE.TorusGeometry(y < 0 ? 0.236 : 0.213, 0.018, 4, 18), RUST, V(0, y, 0), [Math.PI / 2, 0, 0]);
    // celah kisi dengan bara hampir padam
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.25;
      const at = (r: number, y: number) => V(Math.sin(a) * r, y, Math.cos(a) * r);
      const h = 0.16 - Math.abs(i) * 0.012;
      kit.add('ember', new THREE.PlaneGeometry(0.03, h), 0xffffff, at(0.228, 0.11), [0, a, 0]);
      kit.add('ember', new THREE.CircleGeometry(0.015, 8, 0, Math.PI), 0xffffff, at(0.227, 0.11 + h / 2), [0, a, 0]);
      const b = a + 0.125;
      kit.rod('metal', DARK, V(Math.sin(b) * 0.232, 0.0, Math.cos(b) * 0.232), V(Math.sin(b) * 0.222, 0.23, Math.cos(b) * 0.222), 0.011);
    }
    kit.rod('metal', DARK, V(-0.15, 0.01, 0.18), V(0.15, 0.01, 0.18), 0.02);
    // tar hitam kental menetes
    for (let i = 0; i < 9; i++) {
      const a = -1.4 + i * 0.35 + noise(i, 1, 2) * 0.1;
      const len = 0.07 + Math.abs(noise(i, 5, 3)) * 0.2;
      const top = V(Math.sin(a) * 0.238, -0.02, Math.cos(a) * 0.238);
      const end = top.clone().add(V(0, -len, 0.01));
      kit.rod('tar', 0x060505, top, end, 0.022, 0.006, 5);
      kit.add('tar', new THREE.SphereGeometry(0.014, 5, 4), 0x060505, end);
    }
    kit.barbedLoop(V(0, 0.27, 0), 0.23, 0.23, 0.18, -0.2);
    kit.barbedLoop(V(0, 0.02, 0), 0.25, 0.25, -0.12, 0.16);
    kit.chainLoop(V(0, -0.07, 0), 0.25, 0.25, 0.1, -0.12, 0.032);
    // kerah goni
    kit.add('matte', new THREE.CylinderGeometry(0.2, 0.31, 0.17, 12, 2, true), BURLAP, V(0, -0.13, -0.01), [0, 0, 0], [1, 1, 1], 0.022);

    const furnace = new THREE.Group();
    furnace.name = 'furnace';
    furnace.position.set(0, 0.05, 0.02);
    kit.attach(furnace, mats);
    this.rig.head.add(furnace);
  }

  private buildArms(kit: Kit, mats: Record<MatKey, THREE.Material>) {
    const limb = (parent: THREE.Object3D, length: number, r: number, wire: boolean) => {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.6;
        const o = V(Math.cos(a) * r * 0.55, 0, Math.sin(a) * r * 0.55);
        kit.rod('matte', i % 2 ? WOOD : 0x392617, o.clone().setY(-0.02), o.clone().setY(-length + 0.02), r * 0.52, r * 0.44, 5);
      }
      kit.rod('metal', RUST, V(r, -0.03, 0), V(r * 0.9, -length + 0.03, 0.02), 0.016);
      for (const t of [0.22, 0.75]) kit.add('metal', new THREE.TorusGeometry(r * 1.05, 0.022, 4, 12), IRON, V(0, -length * t, 0), [Math.PI / 2, 0, 0]);
      kit.add('metal', new THREE.CylinderGeometry(r * 0.85, r * 0.85, r * 2.5, 10), IRON, V(0, -length, 0), [0, 0, Math.PI / 2]);
      if (wire) for (const t of [0.4, 0.55]) kit.barbedLoop(V(0, -length * t, 0), r * 1.15, r * 1.15, t - 0.5, 0.3);
      else kit.chainLoop(V(0, -length * 0.5, 0), r * 1.15, r * 1.15, 0.2, 0.35, 0.03);
      kit.attach(parent, mats);
    };
    limb(this.sawArm, 0.42, 0.12, false);
    limb(this.sawElbow, 0.38, 0.11, false);
    limb(this.hookArm, 0.42, 0.11, false);
    limb(this.hookElbow, 0.38, 0.12, true);
    // tinju balok besi
    for (const wrist of [this.sawWrist, this.hookWrist]) {
      kit.add('metal', new THREE.BoxGeometry(0.15, 0.13, 0.16, 2, 2, 2), IRON, V(0, -0.06, 0), [0, 0, 0], [1, 1, 1], 0.012);
      for (let i = 0; i < 4; i++) kit.rod('metal', RUST, V(-0.054 + i * 0.036, -0.1, 0.07), V(-0.054 + i * 0.036, -0.17, 0.02), 0.019, 0.013);
      kit.attach(wrist, mats);
    }
  }

  private buildLegs(kit: Kit, mats: Record<MatKey, THREE.Material>) {
    const rig = this.rig;
    for (const [hip, knee, ankle] of [
      [rig.leftHip, rig.leftKnee, rig.leftAnkle],
      [rig.rightHip, rig.rightKnee, rig.rightAnkle]
    ]) {
      kit.rod('matte', BURLAP, V(0, 0.04, 0), V(0, -0.46, 0), 0.155, 0.11, 9);
      kit.add('metal', new THREE.CylinderGeometry(0.105, 0.105, 0.29, 12), IRON, V(0, -0.48, 0), [0, 0, Math.PI / 2]);
      kit.chainLoop(V(0, -0.2, 0), 0.15, 0.15, 0.25, -0.2, 0.03);
      kit.attach(hip, mats);

      for (const x of [-0.06, 0.06]) kit.rod('matte', WOOD, V(x, -0.03, 0), V(x, -0.44, 0), 0.068, 0.06, 6);
      for (const y of [-0.13, -0.34]) kit.add('metal', new THREE.TorusGeometry(0.128, 0.022, 4, 12), RUST, V(0, y, 0), [Math.PI / 2, 0, 0]);
      kit.chainLoop(V(0, -0.38, 0), 0.14, 0.14, -0.2, 0.15, 0.032);
      kit.chainLoop(V(0, -0.43, 0), 0.15, 0.15, 0.15, -0.1, 0.032);
      kit.attach(knee, mats);

      kit.add('metal', new THREE.BoxGeometry(0.23, 0.11, 0.36, 2, 2, 3), IRON, V(0, -0.045, 0.06), [0, 0, 0], [1, 1, 1], 0.012);
      kit.add('metal', new THREE.BoxGeometry(0.2, 0.07, 0.12), RUST, V(0, 0.02, -0.02));
      kit.add('tar', new THREE.CylinderGeometry(0.15, 0.19, 0.015, 10), 0x060505, V(0, -0.092, 0.06), [0, 0, 0], [1, 1, 1.25], 0.01);
      kit.attach(ankle, mats);
    }
  }

  /** Gergaji kayu industri 1,30 m. Titik (0,0,0) = genggaman, bilah mengarah +Z. */
  private buildSaw(kit: Kit, mats: Record<MatKey, THREE.Material>) {
    const metal = (geo: THREE.BufferGeometry, color: number, pos: THREE.Vector3, rot: [number, number, number] = [0, 0, 0]) =>
      kit.add('metal', geo, color, pos, rot);
    metal(new THREE.BoxGeometry(0.2, 0.22, 0.3), 0x6a3a22, V(0, -0.02, 0.1));
    metal(new THREE.BoxGeometry(0.17, 0.08, 0.2), IRON, V(0, 0.12, 0.09));
    metal(new THREE.CylinderGeometry(0.085, 0.085, 0.24, 12), IRON, V(0, -0.03, 0.06), [0, 0, Math.PI / 2]);
    for (let i = 0; i < 5; i++) metal(new THREE.BoxGeometry(0.22, 0.012, 0.2), DARK, V(0, -0.09 + i * 0.035, 0.14));
    kit.rod('metal', DARK, V(-0.1, 0.06, 0.06), V(-0.17, 0.17, -0.06), 0.035, 0.028, 8); // knalpot
    kit.rod('metal', DARK, V(-0.09, -0.11, -0.17), V(0, 0.01, -0.04), 0.02);
    metal(new THREE.TorusGeometry(0.075, 0.02, 5, 12), DARK, V(0, 0, -0.04), [0, Math.PI / 2, 0]); // gagang belakang
    metal(new THREE.TorusGeometry(0.15, 0.018, 5, 14, Math.PI), DARK, V(0, 0.06, 0.2)); // gagang depan
    // bilah
    metal(new THREE.BoxGeometry(0.028, 0.17, 0.82), 0x6e6a63, V(0, -0.02, 0.66));
    metal(new THREE.CylinderGeometry(0.085, 0.085, 0.028, 14), 0x6e6a63, V(0, -0.02, 1.07), [0, 0, Math.PI / 2]);
    kit.add('tar', new THREE.BoxGeometry(0.032, 0.03, 0.66), BLOOD, V(0, -0.02, 0.66));
    for (const z of [0.3, 0.55, 0.8, 1.05]) metal(new THREE.SphereGeometry(0.02, 6, 4), IRON, V(0, -0.02, z));
    kit.attach(this.chainsaw, mats);

    // gigi rantai (digeser tiap frame agar tampak berputar)
    for (let i = 0; i < 17; i++) {
      const z = 0.27 + i * 0.05;
      for (const s of [-1, 1]) kit.rod('metal', 0x8a857c, V(0, -0.02 + s * 0.082, z), V(0, -0.02 + s * 0.128, z + 0.02), 0.017, 0.002, 3);
    }
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.55;
      const d = V(0, Math.sin(a), Math.cos(a));
      const c = V(0, -0.02, 1.07);
      kit.rod('metal', 0x8a857c, c.clone().addScaledVector(d, 0.082), c.clone().addScaledVector(d, 0.128), 0.017, 0.002, 3);
    }
    kit.attach(this.teeth, mats);
    this.chainsaw.add(this.teeth);
    this.group.add(this.chainsaw);
  }

  /** Dua kait besi bergantung pada rantai di tangan kiri. */
  private buildHooks(kit: Kit, mats: Record<MatKey, THREE.Material>) {
    for (let h = 0; h < 2; h++) {
      const hook = new THREE.Group();
      hook.position.set(h ? 0.08 : -0.07, -0.08, 0.03 * h);
      const links = h ? 6 : 8;
      for (let i = 0; i < links; i++) {
        kit.add('metal', new THREE.TorusGeometry(0.03, 0.009, 4, 8), IRON, V(0, -0.03 - i * 0.048, 0), [0, i % 2 ? Math.PI / 2 : 0, 0], [0.75, 1.15, 1]);
      }
      const y = -0.04 - links * 0.048;
      kit.rod('metal', RUST, V(0, y + 0.02, 0), V(0, y - 0.08, 0), 0.015);
      kit.add('metal', new THREE.TorusGeometry(0.065, 0.015, 5, 12, Math.PI * 1.35), RUST, V(0.065, y - 0.08, 0), [0, 0, Math.PI]);
      kit.attach(hook, mats);
      this.hookWrist.add(hook);
      this.hooks.push(hook);
    }
  }

  public triggerAttackSwing(): void {
    if (this.attackTime < 0) this.attackTime = 0;
  }

  public update(delta: number, speed: number, time = 0, isAttacking = false, playerDist = Infinity): void {
    const dt = Math.max(0.001, Math.min(0.1, delta));
    const rig = this.rig;
    this.clock += dt;
    const t = time || this.clock;
    if (isAttacking) this.triggerAttackSwing();
    if (playerDist < 24 && this.onEngineApproach) this.onEngineApproach(Math.max(0, 1 - playerDist / 24));

    this.moveBlend += ((speed > 0.2 ? 1 : 0) - this.moveBlend) * Math.min(1, dt * 6);
    const walk = this.moveBlend;
    this.walkPhase += dt * 3.3 * walk;
    const s = Math.sin(this.walkPhase);

    // pose serangan saat ini
    let pose = READY;
    let striking = false;
    if (this.attackTime >= 0) {
      this.attackTime += dt;
      let from = READY;
      let start = 0;
      let found = false;
      for (const [dur, to, hit] of COMBO) {
        if (this.attackTime < start + dur) {
          const k = (this.attackTime - start) / dur;
          // tebasan meledak cepat; ancang-ancang halus
          pose = mixPose(from, to, hit ? 1 - Math.pow(1 - k, 3) : k * k * (3 - 2 * k));
          striking = hit;
          found = true;
          break;
        }
        start += dur;
        from = to;
      }
      if (!found) this.attackTime = -1;
    }
    this.group.userData.sawStrike = striking; // dipakai game untuk menghitung damage
    const fighting = this.attackTime >= 0;
    const drag = fighting ? 0 : walk;

    // kaki & pinggul: langkah lambat dan berat
    const amp = 0.42 * walk;
    const lungeStep = pose.lunge;
    const legs: Array<[THREE.Object3D, THREE.Object3D, THREE.Object3D, number]> = [
      [rig.leftHip, rig.leftKnee, rig.leftAnkle, 0],
      [rig.rightHip, rig.rightKnee, rig.rightAnkle, Math.PI]
    ];
    let height = 0;
    for (const [hip, knee, ankle, offset] of legs) {
      const ph = this.walkPhase + offset;
      const front = offset === 0 ? 1 : -1;
      hip.rotation.set(-0.18 - Math.sin(ph) * amp - front * lungeStep * 0.9, 0, Math.sign(hip.position.x) * 0.08);
      knee.rotation.x = 0.36 + Math.max(0, Math.cos(ph)) * 0.75 * walk + lungeStep * (front > 0 ? 0.9 : 0.15);
      const a = hip.rotation.x, b = a + knee.rotation.x;
      ankle.rotation.x = -b;
      height = Math.max(height, 0.48 * Math.cos(a) + 0.46 * Math.cos(b));
    }
    rig.hips.position.set(s * 0.05 * walk, height + 0.1, lungeStep * 0.35);
    rig.hips.rotation.set(0, pose.twist * 0.25 + s * 0.08 * walk, s * 0.06 * walk);

    const breath = Math.sin(t * 2.1);
    rig.spine.rotation.set(pose.lean + breath * 0.02 + Math.abs(s) * 0.06 * walk, pose.twist * 0.75 - s * 0.14 * walk, -s * 0.11 * walk);
    rig.neck.rotation.set(rig.baseNeckAngle - (pose.lean - 0.5) * 0.6, -pose.twist * 0.45, 0);
    // tungku miring bergetar
    const rattle = (walk * 0.6 + (fighting ? 1 : 0.25)) * 0.02;
    rig.head.rotation.set(0.04 + Math.sin(t * 37) * rattle, Math.sin(t * 1.3) * 0.08, 0.22 + Math.sin(t * 29) * rattle);

    // lengan gergaji: menyeret saat jalan, siaga saat diam
    this.sawArm.rotation.set(
      THREE.MathUtils.lerp(pose.sx, -0.5 + s * 0.12, drag), 0,
      THREE.MathUtils.lerp(pose.sz, -0.32, drag)
    );
    this.sawElbow.rotation.x = THREE.MathUtils.lerp(pose.el, -0.3, drag);
    // lengan kait: mengayun berat, ikut terlempar saat menebas
    this.hookArm.rotation.set(-0.5 - s * 0.3 * walk - pose.twist * 0.7 - pose.lunge, 0, 0.3 + (fighting ? 0.35 + pose.twist * 0.25 : 0));
    this.hookElbow.rotation.x = -0.4 - (fighting ? 0.5 : Math.max(0, s) * 0.3 * walk);

    this.placeSaw(t, pose, drag, fighting);
    this.swingHooks(t, walk, pose.twist);
    this.updateSparks(dt, drag > 0.6 || (striking && pose.pitch < -0.5));

    this.emberMat.emissiveIntensity = (fighting ? 2.0 : 1.0) + Math.sin(t * 9) * 0.25 + Math.sin(t * 23) * 0.15;
    this.teeth.position.z = (this.clock * (fighting ? 2.4 : 0.7)) % 0.05;
  }

  private readonly tmpA = new THREE.Vector3();
  private readonly tmpDir = new THREE.Vector3();
  private readonly tip = new THREE.Vector3();

  /** Gergaji ditempatkan di genggaman, lalu diarahkan; ujungnya tidak pernah menembus lantai. */
  private placeSaw(t: number, pose: Pose, drag: number, fighting: boolean) {
    this.group.updateMatrixWorld(true);
    const grip = this.group.worldToLocal(this.sawWrist.localToWorld(this.tmpA.set(0, -0.08, 0)));
    const floor = 0.14;
    const dragPitch = -Math.asin(THREE.MathUtils.clamp((grip.y - floor) / SAW_TIP, -0.95, 0.95));
    const yaw = THREE.MathUtils.lerp(pose.yaw, -0.2 + Math.sin(this.walkPhase) * 0.07, drag);
    let pitch = THREE.MathUtils.lerp(pose.pitch, dragPitch, drag);
    pitch = Math.max(pitch, dragPitch);
    this.tmpDir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));

    const shake = fighting ? 0.012 : 0.005;
    this.chainsaw.position.set(grip.x + Math.sin(t * 83) * shake, grip.y + Math.cos(t * 97) * shake, grip.z);
    this.chainsaw.rotation.set(-pitch, yaw, 0, 'YXZ');
    this.tip.copy(this.chainsaw.position).addScaledVector(this.tmpDir, SAW_TIP);
  }

  private swingHooks(t: number, walk: number, twist: number) {
    // kait selalu menggantung mengikuti gravitasi, dengan ayunan
    const inv = this.hookWrist.getWorldQuaternion(new THREE.Quaternion()).invert();
    const root = this.group.getWorldQuaternion(new THREE.Quaternion());
    this.hooks.forEach((hook, i) => {
      const sway = new THREE.Quaternion().setFromEuler(new THREE.Euler(
        Math.sin(this.walkPhase - 0.8 - i) * 0.35 * walk + Math.sin(t * 1.7 + i * 2) * 0.05,
        0,
        -twist * 0.6 + Math.sin(t * 2.3 + i) * 0.06
      ));
      hook.quaternion.copy(inv).multiply(root).multiply(sway);
    });
  }

  private updateSparks(dt: number, emit: boolean) {
    const attr = this.sparks.geometry.attributes.position as THREE.BufferAttribute;
    const grinding = emit && this.tip.y < 0.24 && Math.sin(this.clock * 7) > -0.3;
    let budget = grinding ? 3 : 0;
    for (let i = 0; i < SPARKS; i++) {
      this.sparkLife[i] -= dt;
      const j = i * 3;
      if (this.sparkLife[i] <= 0) {
        if (budget > 0) {
          budget--;
          this.sparkLife[i] = 0.18 + Math.random() * 0.25;
          attr.setXYZ(i, this.tip.x, 0.04, this.tip.z);
          this.sparkVel[j] = (Math.random() - 0.5) * 2.2;
          this.sparkVel[j + 1] = 0.6 + Math.random() * 1.8;
          this.sparkVel[j + 2] = -Math.random() * 1.8;
        } else attr.setXYZ(i, 0, -50, 0);
        continue;
      }
      this.sparkVel[j + 1] -= 9 * dt;
      attr.setXYZ(
        i,
        attr.getX(i) + this.sparkVel[j] * dt,
        Math.max(0.02, attr.getY(i) + this.sparkVel[j + 1] * dt),
        attr.getZ(i) + this.sparkVel[j + 2] * dt
      );
    }
    attr.needsUpdate = true;
  }
}

/** Registry adapter untuk Mandor Gergaji (tinggi ±2,25 m). */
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
    torsoHalfW: 0.55,
    torsoHalfD: 0.35,
    headThresholdY: 1.72 * scale,
    totalHeight: 2.25 * scale
  };
}