import * as THREE from 'three';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';

type Draw = (g: CanvasRenderingContext2D) => void;

function makeTexture(draw: Draw): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  return t;
}

function blob(g: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, a: number, soft = 0) {
  const gr = g.createRadialGradient(x, y, r * soft, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Lebam: tepi kuning-kehijauan samar, tengah ungu gelap berbintik, tanpa garis tepi */
const bruiseDraw: Draw = (g) => {
  const cluster = (n: number, spread: number, r: number, rgb: string, a: number) => {
    for (let i = 0; i < n; i++) blob(g, 64 + rand(-spread, spread), 64 + rand(-spread, spread), r * rand(0.6, 1.2), rgb, a);
  };
  cluster(8, 16, 34, '96,92,40', 0.16);
  cluster(12, 14, 24, '72,28,62', 0.24);
  cluster(9, 9, 15, '36,12,38', 0.3);
  cluster(60, 26, 3, '88,10,18', 0.35); // pembuluh pecah
};

/** Percikan: genangan tak beraturan + tetesan satelit memanjang */
const splatDraw: Draw = (g) => {
  for (let i = 0; i < 14; i++) blob(g, 64 + rand(-13, 13), 64 + rand(-13, 13), rand(8, 20), '255,255,255', 0.95, 0.75);
  for (let i = 0; i < 45; i++) {
    const a = rand(0, Math.PI * 2), d = rand(24, 58), r = rand(1, 4) * (1 - d / 90);
    g.save(); g.translate(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); g.rotate(a); g.scale(rand(1, 2.6), 1);
    blob(g, 0, 0, r + 0.6, '255,255,255', 0.95, 0.7);
    g.restore();
  }
};

interface Drop { p: THREE.Vector3; v: THREE.Vector3; size: number; life: number; color: THREE.Color; }

const MAX_DROPS = 240, MAX_SPLATS = 60, MAX_BRUISES = 30;
const Z = new THREE.Vector3(0, 0, 1);

export class HitEffects {
  private drops: Drop[] = [];
  private splats: THREE.Mesh[] = [];
  private bruises: THREE.Mesh[] = [];
  private dropMesh: THREE.InstancedMesh;
  private bruiseTex = makeTexture(bruiseDraw);
  private splatTex = makeTexture(splatDraw);
  private splatGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  private dummy = new THREE.Object3D();
  private getGroundY: (x: number, z: number, curY?: number) => number;
  private invMat = new THREE.Matrix4();

  constructor(
    private scene: THREE.Scene,
    public groundY = 0,
    getGroundY?: (x: number, z: number, curY?: number) => number
  ) {
    this.getGroundY = getGroundY || (() => this.groundY);
    this.dropMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 5, 4),
      // Keep base color white so per-drop instanceColor supports simultaneous red blood & black oil!
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 }),
      MAX_DROPS
    );
    this.dropMesh.count = 0;
    this.dropMesh.frustumCulled = false;
    this.dropMesh.raycast = () => {};
    // Initialize instanceColor buffer right away
    const white = new THREE.Color(0xffffff);
    this.dropMesh.setColorAt(0, white);
    scene.add(this.dropMesh);
  }

  /**
   * Panggil saat peluru/pukulan kena.
   * @param hit hasil raycaster.intersectObject(...)
   * @param dir arah serangan (world space)
   * @param color darah 0x4a0306; untuk anomali oli pakai 0x0c0d0b
   */
  hit(hit: THREE.Intersection, dir: THREE.Vector3, color = 0x4a0306): void {
    this.addBruise(hit);
    this.burst(hit.point, dir, color);
  }

  /** Semburan darah/oli tanpa decal badan (fallback bila raycast tidak mengenai face mesh). */
  burst(point: THREE.Vector3, dir: THREE.Vector3, color = 0x4a0306, count = 55): void {
    const d = dir.clone();
    if (d.lengthSq() < 1e-6) d.set(0, 0, 1);
    else d.normalize();
    const dropCol = new THREE.Color(color).convertSRGBToLinear();

    // 70% tembus searah serangan (cepat), 30% muncrat balik (pelan)
    const exitCount = Math.round(count * 0.7);
    for (let i = 0; i < count; i++) {
      const exit = i < exitCount;
      const v = d.clone().multiplyScalar(exit ? rand(1, 4.5) : -rand(0.4, 1.6));
      v.x += rand(-0.9, 0.9); v.y += rand(-0.3, 1.4); v.z += rand(-0.9, 0.9);
      // kebanyakan butiran halus, sedikit yang besar
      this.drops.push({ p: point.clone(), v, size: 0.004 + Math.pow(Math.random(), 3) * 0.018, life: rand(0.6, 1.4), color: dropCol });
    }
    if (this.drops.length > MAX_DROPS) this.drops.splice(0, this.drops.length - MAX_DROPS);
  }

  /** Decal yang mengikuti lekuk permukaan dan ikut bergerak bersama bagian tubuhnya */
  private addBruise(hit: THREE.Intersection): void {
    const mesh = hit.object as THREE.Mesh;
    if (
      !mesh.isMesh ||
      (mesh as THREE.InstancedMesh).isInstancedMesh ||
      (mesh as THREE.SkinnedMesh).isSkinnedMesh ||
      !hit.face
    ) return;
    try {
      mesh.updateWorldMatrix(true, false);
      const normal = hit.face.normal.clone().transformDirection(mesh.matrixWorld);
      const q = new THREE.Quaternion().setFromUnitVectors(Z, normal)
        .multiply(new THREE.Quaternion().setFromAxisAngle(Z, rand(0, Math.PI * 2)));
      const s = rand(0.13, 0.2);
      const geo = new DecalGeometry(mesh, hit.point, new THREE.Euler().setFromQuaternion(q), new THREE.Vector3(s, s * rand(0.7, 1), 0.1));
      this.invMat.copy(mesh.matrixWorld).invert();
      geo.applyMatrix4(this.invMat);
      const decal = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
        map: this.bruiseTex, transparent: true, depthWrite: false, roughness: 0.75,
        polygonOffset: true, polygonOffsetFactor: -4
      }));
      decal.raycast = () => {};
      mesh.add(decal);
      this.bruises.push(decal);
      if (this.bruises.length > MAX_BRUISES) this.dispose(this.bruises.shift()!);
    } catch {
      // Ignore rare non-standard geometry decal projection failures
    }
  }

  private addSplat(p: THREE.Vector3, v: THREE.Vector3, size: number, color: THREE.Color, floorY: number): void {
    const m = new THREE.Mesh(this.splatGeo, new THREE.MeshStandardMaterial({
      map: this.splatTex, color: color.clone(), transparent: true, depthWrite: false, roughness: 0.25,
      polygonOffset: true, polygonOffsetFactor: -2
    }));
    const stretch = 1 + Math.min(Math.hypot(v.x, v.z) * 0.35, 1.5);
    const s = size * rand(8, 14);
    m.position.set(p.x, floorY + 0.008 + Math.random() * 0.003, p.z);
    m.rotation.y = -Math.atan2(v.z, v.x); // memanjang searah jatuhnya
    m.scale.set(s * stretch, 1, s);
    m.userData.age = 0;
    m.raycast = () => {};
    this.scene.add(m);
    this.splats.push(m);
    if (this.splats.length > MAX_SPLATS) this.dispose(this.splats.shift()!);
  }

  /** Bersihkan seluruh partikel, noda lantai, dan decal saat reset/ganti stage. */
  clear(): void {
    this.drops.length = 0;
    this.dropMesh.count = 0;
    this.dropMesh.instanceMatrix.needsUpdate = true;
    for (const m of this.splats) this.dispose(m);
    this.splats.length = 0;
    for (const m of this.bruises) this.dispose(m);
    this.bruises.length = 0;
  }

  private dispose(m: THREE.Mesh): void {
    m.removeFromParent();
    if (m.geometry !== this.splatGeo) m.geometry.dispose();
    (m.material as THREE.Material).dispose();
  }

  /** Panggil tiap frame */
  update(dt: number): void {
    let n = 0;
    this.drops = this.drops.filter((q) => {
      q.life -= dt;
      q.v.y -= 9.8 * dt;
      q.v.multiplyScalar(Math.exp(-1.2 * dt));
      q.p.addScaledVector(q.v, dt);
      const gy = this.getGroundY(q.p.x, q.p.z, q.p.y);
      if (q.p.y <= gy) {
        if (q.size > 0.008) this.addSplat(q.p, q.v, q.size, q.color, gy);
        return false;
      }
      if (q.life <= 0) return false;
      // tetesan memanjang sesuai kecepatan
      this.dummy.position.copy(q.p);
      this.dummy.quaternion.setFromUnitVectors(Z, q.v.clone().normalize());
      this.dummy.scale.set(q.size, q.size, q.size * (1 + q.v.length() * 0.9));
      this.dummy.updateMatrix();
      this.dropMesh.setMatrixAt(n, this.dummy.matrix);
      this.dropMesh.setColorAt(n, q.color);
      n++;
      return true;
    });
    this.dropMesh.count = n;
    this.dropMesh.instanceMatrix.needsUpdate = true;
    if (n > 0 && this.dropMesh.instanceColor) this.dropMesh.instanceColor.needsUpdate = true;

    // darah di lantai mengering lalu hilang
    this.splats = this.splats.filter((m) => {
      const age = (m.userData.age += dt);
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.roughness = Math.min(0.25 + age * 0.04, 0.85);
      mat.opacity = Math.min(1, (25 - age) / 5);
      if (age < 25) return true;
      this.dispose(m);
      return false;
    });
  }
}
