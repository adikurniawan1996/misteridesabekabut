import * as THREE from 'three';
import type { SectorApi } from '../types/sector';

export interface FactoryColliderAABB {
  tag: string;
  floor: 0 | 1 | 2;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface ColonialFactoryInstance {
  group: THREE.Group;
  plinthH: number;
  floor1Y: number;
  floor2Y: number;
  colliders: FactoryColliderAABB[];
  sawBladeMesh: THREE.Mesh;
  boilerValveWheel: THREE.Mesh;
  emberSlitMat: THREE.MeshStandardMaterial;
  evalFloorY: (wx: number, wz: number, curY: number) => number | null;
  worldToLocalXZ: (wx: number, wz: number) => [number, number];
  localToWorldXZ: (lx: number, lz: number) => [number, number];
  spots: {
    boilerSwitch: THREE.Vector3;
    sawBlade: THREE.Vector3;
    mandorDesk: THREE.Vector3;
    mandorArchive: THREE.Vector3;
    mezzanineEast: THREE.Vector3;
    loadingDock: THREE.Vector3;
    courtyardFront: THREE.Vector3;
  };
}

class StaticBoxBatcher {
  private pools = new Map<string, { pos: number[]; norm: number[]; uv: number[]; idx: number[] }>();

  public addBox(
    pool: string,
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    uvPerM_U = 0.25,
    uvPerM_V = 0.25,
    rx = 0,
    ry = 0,
    rz = 0
  ) {
    let p = this.pools.get(pool);
    if (!p) {
      p = { pos: [], norm: [], uv: [], idx: [] };
      this.pools.set(pool, p);
    }

    const hw = w * 0.5, hh = h * 0.5, hd = d * 0.5;
    const baseVertex = p.pos.length / 3;
    const faces: Array<{ n: [number, number, number]; c: Array<[number, number, number]>; fu: number; fv: number }> = [
      { n: [0, 0, 1], c: [[-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd]], fu: w, fv: h },
      { n: [0, 0, -1], c: [[hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd]], fu: w, fv: h },
      { n: [1, 0, 0], c: [[hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd]], fu: d, fv: h },
      { n: [-1, 0, 0], c: [[-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd]], fu: d, fv: h },
      { n: [0, 1, 0], c: [[-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd]], fu: w, fv: d },
      { n: [0, -1, 0], c: [[-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd]], fu: w, fv: d }
    ];

    const sx = Math.sin(rx), cxr = Math.cos(rx);
    const sy = Math.sin(ry), cyr = Math.cos(ry);
    const sz = Math.sin(rz), czr = Math.cos(rz);
    const hasRot = rx !== 0 || ry !== 0 || rz !== 0;

    const rotVec = (vx: number, vy: number, vz: number): [number, number, number] => {
      if (!hasRot) return [vx, vy, vz];
      const y1 = vy * cxr - vz * sx, z1 = vy * sx + vz * cxr;
      const x2 = vx * cyr + z1 * sy, z2 = -vx * sy + z1 * cyr;
      const x3 = x2 * czr - y1 * sz, y3 = x2 * sz + y1 * czr;
      return [x3, y3, z2];
    };

    for (let fi = 0; fi < 6; fi++) {
      const f = faces[fi];
      const [nx, ny, nz] = rotVec(f.n[0], f.n[1], f.n[2]);
      const vOff = baseVertex + fi * 4;
      const uvs: Array<[number, number]> = [[0, 0], [f.fu * uvPerM_U, 0], [f.fu * uvPerM_U, f.fv * uvPerM_V], [0, f.fv * uvPerM_V]];
      for (let ci = 0; ci < 4; ci++) {
        const [rxp, ryp, rzp] = rotVec(f.c[ci][0], f.c[ci][1], f.c[ci][2]);
        p.pos.push(cx + rxp, cy + ryp, cz + rzp);
        p.norm.push(nx, ny, nz);
        p.uv.push(uvs[ci][0], uvs[ci][1]);
      }
      p.idx.push(vOff, vOff + 1, vOff + 2, vOff, vOff + 2, vOff + 3);
    }
  }

  public flush(
    T: typeof THREE,
    parent: THREE.Group,
    materials: Record<string, THREE.Material>,
    noShadowPools: Set<string> = new Set()
  ) {
    for (const [pool, data] of this.pools.entries()) {
      const mat = materials[pool];
      if (!mat || data.idx.length === 0) continue;
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(data.pos, 3));
      geo.setAttribute('normal', new T.Float32BufferAttribute(data.norm, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute(data.uv, 2));
      geo.setIndex(data.idx);
      const mesh = new T.Mesh(geo, mat);
      mesh.receiveShadow = true;
      mesh.castShadow = !noShadowPools.has(pool);
      if (noShadowPools.has(pool)) mesh.userData.noCastShadow = true;
      parent.add(mesh);
    }
  }
}

export interface ColonialFactoryMaterials {
  extStuccoMat: THREE.Material;
  intStuccoMat: THREE.Material;
  factoryTrimMat: THREE.Material;
  factoryFloorMat: THREE.Material;
  yardFloorMat: THREE.Material;
  brickChimneyMat: THREE.Material;
  boilerSteelMat: THREE.Material;
  drumRustMat: THREE.Material;
  crateWoodMat: THREE.Material;
  tinRoofMat: THREE.Material;
  tinGalvDarkMat: THREE.Material;
  ironBarMat: THREE.Material;
  makePlaqueMat: (txt: string, subTxt?: string) => THREE.Material;
}

/**
 * Builds the 42.0m x 24.0m 2-Story Colonial Timber & Steam Factory ("Pabriek 1904 / 1928")
 * matching the architectural L1 + L2 Mezzanine floor plans and Front Elevation blueprints:
 * - Sayap Barat (X: -21..-7): Boiler & Steam Engine Hall, 3 arched barred windows, +22m brick chimney
 * - Sayap Tengah (X: -7..+7): Open Production & Saw Hall, 3 grand arched gates, staircase L1->L2
 * - Sayap Timur (X: +7..+21): Open Steel-Frame Warehouse Shed, 5m Loading Canopy, staircase L1->L2
 * - Lantai 2 (+4.50m Mezzanine): Iron walkways + railings overlooking voids, Kantor Mandor & Ruang Arsip,
 *   and East Canning/Spare-parts Storage Mezzanine.
 */
export function buildColonialFactory(
  api: SectorApi,
  parentGrp: THREE.Group,
  wx: number,
  wyGround: number,
  wz: number,
  rotY: number,
  fMats: ColonialFactoryMaterials
): ColonialFactoryInstance {
  const { THREE: T, addWorldWallCollider, registerWarmLight, expPt } = api;

  const g = new THREE.Group();
  g.position.set(wx, wyGround - 0.10, wz);
  g.rotation.y = rotY;
  parentGrp.add(g);

  const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
  const worldToLocalXZ = (pwx: number, pwz: number): [number, number] => {
    const dx = pwx - wx, dz = pwz - wz;
    return [dx * cosR - dz * sinR, dx * sinR + dz * cosR];
  };
  const localToWorldXZ = (lx: number, lz: number): [number, number] => [
    wx + lx * cosR + lz * sinR,
    wz - lx * sinR + lz * cosR
  ];

  // Global Elevations matching blueprint
  const plinthH = 0.24;
  const floor1Y = wyGround - 0.10 + plinthH;
  const floor2Rel = 4.50; // Mezzanine elevation above L1
  const floor2Y = floor1Y + floor2Rel;
  const eaveRel = 6.20;   // Roof eaves
  const wingPeakAdd = 4.80; // Main roof ridge at +11.0m above L1

  const colliders: FactoryColliderAABB[] = [];
  const batch = new StaticBoxBatcher();

  const registerCol = (
    lx: number,
    lyMid: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    tag: string,
    floor: 0 | 1 | 2
  ) => {
    const minY = floor === 0 ? -999 : (floor === 1 ? floor1Y - 0.5 : floor2Y - 0.35);
    const maxY = floor === 0 ? 999 : (floor === 1 ? floor2Y - 0.25 : floor2Y + 4.3);
    colliders.push({
      tag,
      floor,
      minX: lx - w * 0.5,
      maxX: lx + w * 0.5,
      minY: lyMid - h * 0.5,
      maxY: lyMid + h * 0.5,
      minZ: lz - d * 0.5,
      maxZ: lz + d * 0.5
    });
    addWorldWallCollider(g, lx, lz, rotY, w * 0.5, d * 0.5, tag, minY, maxY, true);
  };

  const addBatchedWall = (
    pool: string,
    lx: number,
    lyBase: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    floor: 0 | 1 | 2 | null,
    tag = 'pabrik-wall',
    uvRate = 0.25
  ) => {
    batch.addBox(pool, lx, lyBase + h * 0.5, lz, w, h, d, uvRate, uvRate);
    if (floor !== null) registerCol(lx, lyBase + h * 0.5, lz, w, h, d, tag, floor);
  };

  // --- 1. BASE SLAB, LOADING DOCK & FRONT LORI COURTYARD ---
  // Main 42.0m x 24.0m factory floor slab (X: -21..+21, Z: -12..+12)
  batch.addBox('floor', 0, plinthH * 0.5, 0, 42.4, plinthH, 24.4, 0.22, 0.22);
  // Front industrial courtyard pad (X: -24..+24, Z: +12..+26)
  batch.addBox('yard', 0, 0.07, 19.0, 48.0, 0.14, 14.0, 0.16, 0.16);
  // Smooth front entrance ramp across Center & East loading dock
  batch.addBox('floor', 6.5, 0.11, 13.0, 27.5, 0.22, 2.4, 0.22, 0.22);

  // Rusted Decauville / Lori Narrow-Gauge Steel Track across front yard (Z = +19.5)
  for (let rx = -22; rx <= 22; rx += 1.1) {
    batch.addBox('wood', rx, 0.16, 19.5, 0.24, 0.08, 1.55, 0.8, 0.8);
  }
  for (const rz of [18.95, 20.05]) {
    batch.addBox('iron', 0, 0.22, rz, 45.0, 0.09, 0.08, 0.5, 0.5);
  }

  // --- 2. GABLE ROOF & COLONIAL ARCH HELPERS ---
  const buildGableHallShell = (
    cx: number,
    spanW: number,
    depthZ: number,
    eaveY: number,
    peakAdd: number,
    gableMat: THREE.Material,
    roofPool: string,
    hasOculus: boolean,
    plaqueTitle = '',
    flagpole = false
  ) => {
    const halfW = spanW * 0.5;
    const gableShape = new T.Shape();
    gableShape.moveTo(-halfW, 0);
    gableShape.lineTo(halfW, 0);
    gableShape.lineTo(0, peakAdd);
    gableShape.closePath();
    const gableGeo = new T.ExtrudeGeometry(gableShape, { depth: 0.44, bevelEnabled: false });
    gableGeo.translate(0, 0, -0.22);
    for (const gz of [depthZ * 0.5 - 0.22, -depthZ * 0.5 + 0.22]) {
      const gm = new T.Mesh(gableGeo, gableMat);
      gm.position.set(cx, eaveY, gz);
      gm.userData.noCastShadow = true;
      g.add(gm);
    }
    if (hasOculus) {
      const rim = new T.Mesh(new T.TorusGeometry(0.68, 0.12, 8, 20), fMats.factoryTrimMat);
      rim.position.set(cx, eaveY + peakAdd * 0.48, depthZ * 0.5 + 0.05);
      g.add(rim);
      const dark = new T.Mesh(new T.CircleGeometry(0.62, 16), new T.MeshBasicMaterial({ color: 0x090b09 }));
      dark.position.set(cx, eaveY + peakAdd * 0.48, depthZ * 0.5 + 0.04);
      g.add(dark);
    }
    if (plaqueTitle) {
      const pl = new T.Mesh(
        new T.BoxGeometry(4.4, 0.96, 0.14),
        fMats.makePlaqueMat(plaqueTitle, 'HINDIA TIMBER & STEAM 1928')
      );
      pl.position.set(cx, eaveY + peakAdd * 0.34, depthZ * 0.5 + 0.08);
      g.add(pl);
    }
    if (flagpole) {
      const pole = new T.Mesh(new T.CylinderGeometry(0.05, 0.08, 4.4, 8), fMats.ironBarMat);
      pole.position.set(cx + 0.4, eaveY + peakAdd + 1.4, depthZ * 0.5 - 0.2);
      pole.rotation.z = -0.22;
      g.add(pole);
    }
    const slopeLen = Math.hypot(halfW + 0.65, peakAdd + 0.2);
    const slopeAng = Math.atan2(peakAdd, halfW);
    for (const side of [-1, 1]) {
      batch.addBox(
        roofPool,
        cx + side * (halfW * 0.5 + 0.12),
        eaveY + peakAdd * 0.5,
        0,
        slopeLen,
        0.22,
        depthZ + 1.2,
        0.22,
        0.22,
        0,
        0,
        -side * slopeAng
      );
    }
  };

  const buildArchBay = (cx: number, lz: number, bayW: number, wallH: number, archTopY: number, openGate: boolean) => {
    const pierW = (bayW - 2.60) * 0.5;
    for (const s of [-1, 1]) {
      addBatchedWall('ext', cx + s * (bayW * 0.5 - pierW * 0.5), plinthH, lz, pierW, wallH, 0.56, 0, 'pabrik-arch-pier');
    }
    const hdrH = Math.max(0.5, wallH - archTopY + 0.24);
    batch.addBox('ext', cx, plinthH + archTopY + hdrH * 0.5, lz, bayW, hdrH, 0.56, 0.25, 0.25);

    const archRing = new T.Mesh(new T.TorusGeometry(1.30, 0.20, 8, 16, Math.PI), fMats.factoryTrimMat);
    archRing.position.set(cx, plinthH + archTopY - 0.90, lz + 0.20);
    g.add(archRing);

    if (!openGate) {
      addBatchedWall('ext', cx, plinthH, lz, 2.65, 1.10, 0.52, 0, 'pabrik-win-sill');
      registerCol(cx, plinthH + 2.6, lz, 2.65, 3.0, 0.34, 'pabrik-win-bars', 0);
      for (const bx of [-0.90, -0.45, 0, 0.45, 0.90]) {
        batch.addBox('iron', cx + bx, plinthH + 2.75, lz, 0.06, 3.1, 0.06, 1, 1);
      }
      batch.addBox('iron', cx, plinthH + 2.55, lz, 2.60, 0.07, 0.07, 1, 1);
    }
  };

  // --- 3. SAYAP BARAT: RUANG MESIN & BOILER (X: -21..-7, Z: -12..+12) ---
  buildGableHallShell(-14.0, 14.0, 24.0, plinthH + eaveRel, wingPeakAdd, fMats.extStuccoMat, 'roof', true);
  // 3 front barred arched windows
  for (const bx of [-18.67, -14.0, -9.33]) {
    buildArchBay(bx, 12.0, 4.66, eaveRel, 4.45, false);
  }
  // West exterior wall & rear north wall (solid full height)
  addBatchedWall('ext', -21.0, plinthH, 0, 0.58, eaveRel, 24.0, 0, 'pabrik-west-wall');
  addBatchedWall('ext', -14.0, plinthH, -12.0, 14.0, eaveRel, 0.58, 0, 'pabrik-north-west');

  // Towering +22.0m Brick Smokestack Chimney (dia 3.0m base) behind Sayap Barat
  const chimX = -15.5, chimZ = -15.0;
  const chimBase = new T.Mesh(new T.CylinderGeometry(1.50, 1.65, 4.8, 16), fMats.brickChimneyMat);
  chimBase.position.set(chimX, 2.4, chimZ);
  g.add(chimBase);
  const chimShaft = new T.Mesh(new T.CylinderGeometry(0.95, 1.50, 17.5, 16), fMats.brickChimneyMat);
  chimShaft.position.set(chimX, 13.4, chimZ);
  chimShaft.castShadow = true;
  g.add(chimShaft);
  for (const ry of [6.0, 10.0, 14.0, 18.0, 21.8]) {
    const rad = 1.48 - (ry - 6.0) * 0.032;
    const band = new T.Mesh(new T.TorusGeometry(rad, 0.075, 6, 16), fMats.boilerSteelMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.set(chimX, ry, chimZ);
    g.add(band);
  }
  // Flue duct linking Boiler -> Chimney
  const flueDuct = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 5.2, 10), fMats.boilerSteelMat);
  flueDuct.rotation.x = Math.PI * 0.5;
  flueDuct.position.set(-15.5, plinthH + 2.8, -12.6);
  g.add(flueDuct);
  registerCol(chimX, 3.0, chimZ, 3.3, 6.0, 3.3, 'pabrik-chimney', 0);

  // Rooftop Water-Tank Trellis above West Hall
  for (const [px, pz] of [[-19.2, 3.8], [-17.2, 3.8], [-19.2, 5.8], [-17.2, 5.8]]) {
    batch.addBox('steel', px, plinthH + eaveRel + 2.1, pz, 0.16, 3.2, 0.16, 0.5, 0.5);
  }
  batch.addBox('galv', -18.2, plinthH + eaveRel + 4.3, 4.8, 2.3, 1.4, 2.3, 0.4, 0.4);

  // Interior Sayap Barat Machinery (Ketel Uap/Boiler, Pompa Air, Mesin Uap Utama, Turbin & Generator)
  const brassValveMat = new THREE.MeshStandardMaterial({ color: 0xb48a38, roughness: 0.38, metalness: 0.82 });
  const emberSlitMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, emissive: 0xea580c, emissiveIntensity: 0.12 });
  // Ketel Uap / Giant Steam Boiler (rear-west)
  const boilerBody = new T.Mesh(new T.CylinderGeometry(1.42, 1.42, 6.2, 16), fMats.boilerSteelMat);
  boilerBody.rotation.z = Math.PI * 0.5;
  boilerBody.position.set(-15.5, plinthH + 1.95, -7.2);
  g.add(boilerBody);
  for (const ex of [-18.6, -12.4]) {
    const cap = new T.Mesh(new T.SphereGeometry(1.40, 12, 10), fMats.boilerSteelMat);
    cap.scale.set(0.40, 1, 1);
    cap.position.set(ex, plinthH + 1.95, -7.2);
    g.add(cap);
  }
  batch.addBox('trim', -15.5, plinthH + 0.52, -7.2, 5.8, 1.04, 2.3, 0.3, 0.3);
  const fSlit = new T.Mesh(new T.BoxGeometry(0.08, 0.20, 0.85), emberSlitMat);
  fSlit.position.set(-12.25, plinthH + 1.40, -7.2);
  g.add(fSlit);
  const boilerValveWheel = new T.Mesh(new T.TorusGeometry(0.28, 0.04, 6, 12), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.52, metalness: 0.4 }));
  boilerValveWheel.position.set(-12.15, plinthH + 1.85, -6.2);
  boilerValveWheel.rotation.y = Math.PI * 0.5;
  g.add(boilerValveWheel);
  registerCol(-15.5, plinthH + 1.5, -7.2, 6.6, 3.0, 2.8, 'pabrik-boiler', 1);

  // Pompa Air & Steam Pipes
  batch.addBox('steel', -10.4, plinthH + 0.65, -7.6, 1.6, 1.3, 1.4, 0.4, 0.4);
  registerCol(-10.4, plinthH + 0.65, -7.6, 1.7, 1.4, 1.5, 'pabrik-pump', 1);
  // Mesin Uap Utama + Flywheel
  batch.addBox('steel', -15.8, plinthH + 1.05, -0.5, 4.6, 2.1, 2.6, 0.3, 0.3);
  const flywheel = new T.Mesh(new T.CylinderGeometry(1.15, 1.15, 0.28, 18), fMats.boilerSteelMat);
  flywheel.rotation.x = Math.PI * 0.5;
  flywheel.position.set(-13.8, plinthH + 1.35, 1.0);
  g.add(flywheel);
  registerCol(-15.5, plinthH + 1.1, -0.4, 5.0, 2.2, 3.1, 'pabrik-steam-engine', 1);
  // Turbin & Generator
  batch.addBox('steel', -14.2, plinthH + 0.90, 5.2, 4.2, 1.8, 2.2, 0.3, 0.3);
  registerCol(-14.2, plinthH + 0.9, 5.2, 4.4, 2.0, 2.4, 'pabrik-turbine', 1);

  // --- 4. SAYAP TENGAH: RUANG PRODUKSI & PENGGERGAJIAN (X: -7..+7, Z: -12..+12) ---
  buildGableHallShell(0.0, 14.0, 24.0, plinthH + eaveRel, wingPeakAdd, fMats.extStuccoMat, 'roof', false, 'PABRIEK 1904', true);
  // 3 Grand Open Arched Entrance Gates
  for (const bx of [-4.67, 0.0, 4.67]) {
    buildArchBay(bx, 12.0, 4.66, eaveRel, 4.45, true);
  }
  addBatchedWall('int', 0, plinthH, -12.0, 14.0, eaveRel, 0.58, 0, 'pabrik-north-center');

  // Partition piers dividing Sayap Barat <-> Sayap Tengah (openings at Z = +1.5..+6.5 and Z = -6.5..-1.5)
  for (const [pz, pd] of [[9.2, 5.2], [-1.0, 4.2], [-9.2, 5.2]]) {
    addBatchedWall('int', -7.0, plinthH, pz, 0.52, eaveRel, pd, 0, 'pabrik-div-wc');
  }

  // Mesin Gergaji Utama (Industrial Circular Saw + Conveyor Table) at (-3.5, -2.0)
  batch.addBox('steel', -3.5, plinthH + 0.42, -2.0, 2.4, 0.84, 7.6, 0.35, 0.35);
  for (let rz = -5.4; rz <= 1.4; rz += 0.95) {
    const roller = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 2.1, 10), fMats.ironBarMat);
    roller.rotation.z = Math.PI * 0.5;
    roller.position.set(-3.5, plinthH + 0.92, rz);
    g.add(roller);
  }
  batch.addBox('rust', -4.4, plinthH + 1.9, -2.8, 0.62, 2.6, 1.0, 0.5, 0.5);
  batch.addBox('rust', -3.6, plinthH + 2.95, -2.8, 2.0, 0.44, 0.85, 0.5, 0.5);
  const sawBladeMesh = new T.Mesh(new T.CylinderGeometry(0.88, 0.88, 0.05, 24), fMats.tinGalvDarkMat);
  sawBladeMesh.rotation.z = Math.PI * 0.5;
  sawBladeMesh.position.set(-3.2, plinthH + 1.72, -2.8);
  g.add(sawBladeMesh);
  const sawHub = new T.Mesh(new T.CylinderGeometry(0.20, 0.20, 0.12, 12), brassValveMat);
  sawHub.rotation.z = Math.PI * 0.5;
  sawHub.position.set(-3.2, plinthH + 1.72, -2.8);
  g.add(sawHub);
  registerCol(-3.5, plinthH + 1.2, -2.0, 2.6, 2.4, 7.8, 'pabrik-saw-machine', 1);

  // --- 5. SAYAP TIMUR: GUDANG & KANOPI MUAT 5.0M (X: +7..+21, Z: -12..+12 + Canopy +12..+17) ---
  buildGableHallShell(14.0, 14.0, 24.0, plinthH + eaveRel, 3.6, fMats.tinGalvDarkMat, 'galv', false);
  // Clerestory monitor ridge vent (+12.0m peak)
  batch.addBox('galv', 14.0, plinthH + eaveRel + 3.9, 0, 3.6, 1.4, 15.6, 0.25, 0.25);

  // Partition piers dividing Sayap Tengah <-> Sayap Timur (leaving wide passages!)
  for (const [pz, pd] of [[9.4, 4.8], [-1.0, 4.2], [-9.4, 4.8]]) {
    addBatchedWall('steel', 7.0, plinthH, pz, 0.42, eaveRel, pd, 0, 'pabrik-div-ce');
  }
  addBatchedWall('tin', 14.0, plinthH, -12.0, 14.0, eaveRel, 0.45, 0, 'pabrik-north-east');
  addBatchedWall('tin', 21.0, plinthH, 0, 0.45, eaveRel, 24.0, 0, 'pabrik-east-wall');

  // 5.0m Open Sloping Front Loading Dock Canopy (Z: +12..+17, X: +7..+21)
  batch.addBox('galv', 14.0, plinthH + 4.35, 14.5, 14.4, 0.16, 5.4, 0.25, 0.25, 0.14, 0, 0);
  for (const cxCol of [7.2, 14.0, 20.8]) {
    addBatchedWall('steel', cxCol, plinthH, 16.8, 0.34, 4.15, 0.34, 0, 'pabrik-canopy-col');
  }
  // Exposed Loading Dock Winch Machinery under Canopy (matches right wing of front elevation photo)
  batch.addBox('steel', 12.2, plinthH + 0.95, 13.8, 2.8, 1.9, 2.2, 0.35, 0.35);
  const winchWheel = new T.Mesh(new T.TorusGeometry(0.95, 0.14, 8, 16), fMats.boilerSteelMat);
  winchWheel.rotation.y = Math.PI * 0.5;
  winchWheel.position.set(14.2, plinthH + 1.15, 13.8);
  g.add(winchWheel);
  registerCol(12.8, plinthH + 1.0, 13.8, 3.8, 2.0, 2.4, 'pabrik-canopy-winch', 0);

  // --- 6. STAIRCASES L1 -> L2 (+4.50m) & L2 MEZZANINE / WALKWAYS / KANTOR MANDOR ---
  // Staircase 1 (Sayap Tengah East Side: X = +4.2..+6.0, rises South Z = +2.5 -> North Z = -4.5 onto L2 North walkway)
  const s1Steps = 15;
  for (let si = 0; si < s1Steps; si++) {
    const t = (si + 0.5) / s1Steps;
    const sz = 2.5 - t * 7.0;
    const sy = plinthH + (si + 1) * (floor2Rel / s1Steps) - 0.12;
    batch.addBox('steel', 5.1, sy, sz, 1.76, 0.22, 0.52, 0.5, 0.5);
  }
  addBatchedWall('steel', 4.15, plinthH + 1.5, -1.0, 0.14, 3.6, 7.2, 1, 'pabrik-stair1-rail-l');

  // Staircase 2 (Sayap Timur East Side: X = +18.2..+20.0, rises South Z = +10.2 -> North Z = +3.2 onto L2)
  for (let si = 0; si < s1Steps; si++) {
    const t = (si + 0.5) / s1Steps;
    const sz = 10.2 - t * 7.0;
    const sy = plinthH + (si + 1) * (floor2Rel / s1Steps) - 0.12;
    batch.addBox('steel', 19.1, sy, sz, 1.78, 0.22, 0.52, 0.5, 0.5);
  }
  addBatchedWall('steel', 18.15, plinthH + 1.5, 6.7, 0.14, 3.6, 7.2, 1, 'pabrik-stair2-rail-l');

  const l2FloorTop = plinthH + floor2Rel;
  const addL2Deck = (lx: number, lz: number, w: number, d: number) => {
    batch.addBox('steel', lx, l2FloorTop - 0.10, lz, w, 0.20, d, 0.35, 0.35);
  };
  const addL2Rail = (lx: number, lz: number, w: number, d: number, tag = 'pabrik-l2-rail') => {
    batch.addBox('iron', lx, l2FloorTop + 0.52, lz, w, 1.04, d, 0.4, 0.4);
    registerCol(lx, l2FloorTop + 0.55, lz, Math.max(w, 0.22), 1.15, Math.max(d, 0.22), tag, 2);
  };

  // A. Sayap Barat L2 Perimeter Iron Walkways around Void (Void X: -18.8..-8.8, Z: -9.6..+9.6)
  addL2Deck(-19.8, 0, 2.0, 23.6);    // West walkway
  addL2Deck(-14.0, 10.7, 13.6, 2.2); // South walkway
  addL2Deck(-14.0, -10.7, 13.6, 2.2);// North walkway
  addL2Deck(-7.9, 0, 1.8, 23.6);     // Inner bridge walkway along X = -7.9
  addL2Rail(-18.85, 0, 0.12, 19.2);
  addL2Rail(-13.85, 9.65, 10.0, 0.12);
  addL2Rail(-13.85, -9.65, 10.0, 0.12);
  addL2Rail(-8.85, 0, 0.12, 19.2);

  // B. Sayap Tengah L2: Kantor Mandor & Ruang Kontrol/Arsip (North Z: -11.8..-6.6) + Perimeter Walkways
  addL2Deck(0.0, -9.2, 13.6, 5.2);   // Kantor Mandor & Ruang Kontrol deck
  addL2Deck(0.0, -5.6, 13.6, 2.2);   // North Mezzanine walkway (connects Staircase 1 top at X=+5.1, Z=-4.5!)
  addL2Deck(0.0, 10.7, 13.6, 2.2);   // South Mezzanine walkway
  addL2Deck(-5.8, 2.5, 2.0, 14.4);   // West bridge walkway
  addL2Deck(6.45, 2.5, 0.9, 14.4);   // East narrow bridge beside Staircase 1
  // Iron railings framing the Central Production Void (gap at X = +4.2..+6.0 on Z = -4.5 for Staircase 1 entry)
  addL2Rail(-0.4, -4.55, 8.8, 0.12);
  addL2Rail(-4.85, 2.5, 0.12, 14.2);
  addL2Rail(0.4, 9.65, 10.8, 0.12);
  addL2Rail(5.98, 6.2, 0.12, 7.0);

  // Kantor Mandor & Ruang Kontrol Partition Walls + Open Doorway at X = 0.0, Z = -6.6
  addBatchedWall('int', -3.9, l2FloorTop, -6.6, 5.6, 3.0, 0.24, 2, 'pabrik-l2-mandor-front-w');
  addBatchedWall('int', 3.9, l2FloorTop, -6.6, 5.6, 3.0, 0.24, 2, 'pabrik-l2-mandor-front-e');
  batch.addBox('int', 0, l2FloorTop + 2.65, -6.6, 2.4, 0.70, 0.24, 0.3, 0.3);
  addBatchedWall('int', 0.4, l2FloorTop, -9.8, 0.22, 3.0, 3.8, 2, 'pabrik-l2-mandor-div');
  // Mandor Desk (West Room) + Control Console & Archive Locker (East Room: Ruang Kontrol / Arsip)
  addBatchedWall('wood', -3.6, l2FloorTop, -9.6, 2.0, 0.82, 0.95, 2, 'pabrik-l2-mandor-desk');
  addBatchedWall('steel', 3.8, l2FloorTop, -10.9, 1.5, 2.0, 0.72, 2, 'pabrik-l2-archive-locker');
  addBatchedWall('steel', 4.6, l2FloorTop, -8.8, 1.8, 1.05, 0.80, 2, 'pabrik-l2-control-desk');

  // C. Sayap Timur L2: Mezzanine Gudang Kaleng & Suku Cadang (X: +7.0..+20.8) with Staircase 2 Cutout
  addL2Deck(13.9, -4.5, 13.6, 14.6);  // North half solid deck (Z: -11.8..+2.8)
  addL2Deck(12.4, 7.2, 10.6, 9.0);    // West-side SW mezzanine deck (Z: +2.7..+11.7, leaves X: +17.7..+20.5 open for Stair 2!)
  addL2Rail(17.75, 6.9, 0.12, 8.2);   // Stairwell safety rail along X = +17.75
  // 4 Steel Shelving Racks in Mezzanine Gudang
  for (const rz of [-9.2, -5.8, -2.4, 1.0]) {
    addBatchedWall('steel', 12.6, l2FloorTop, rz, 6.4, 2.1, 0.85, 2, 'pabrik-l2-rack');
  }

  // --- 7. INSTANCED FACTORY PROPS (OIL DRUMS, TIN CANS, LOGS & WOOD CRATES) ---
  const noShadowSet = new Set(['floor', 'yard', 'roof', 'galv']);
  batch.flush(
    T,
    g,
    {
      ext: fMats.extStuccoMat,
      int: fMats.intStuccoMat,
      trim: fMats.factoryTrimMat,
      floor: fMats.factoryFloorMat,
      yard: fMats.yardFloorMat,
      steel: fMats.boilerSteelMat,
      rust: fMats.drumRustMat,
      wood: fMats.crateWoodMat,
      roof: fMats.tinRoofMat,
      galv: fMats.tinGalvDarkMat,
      tin: fMats.tinRoofMat,
      iron: fMats.ironBarMat
    },
    noShadowSet
  );

  // Instanced Tin Can Stacks (sayap tengah + rak mezzanine timur)
  const canSpots: Array<[number, number, number]> = [];
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 3; j++) {
      canSpots.push([2.2 + i * 0.42, plinthH + 0.18, 6.5 + j * 0.42]);
      canSpots.push([2.2 + i * 0.42, plinthH + 0.54, 6.5 + j * 0.42]);
      canSpots.push([10.5 + i * 0.45, l2FloorTop + 1.12, -9.2]);
      canSpots.push([10.5 + i * 0.45, l2FloorTop + 1.12, -5.8]);
    }
  }
  const canInst = new T.InstancedMesh(new T.CylinderGeometry(0.16, 0.16, 0.34, 8), fMats.tinGalvDarkMat, canSpots.length);
  const dummy = new T.Object3D();
  canSpots.forEach(([cx, cy, cz], idx) => {
    dummy.position.set(cx, cy, cz);
    dummy.rotation.set(0, idx * 0.5, 0);
    dummy.updateMatrix();
    canInst.setMatrixAt(idx, dummy.matrix);
  });
  canInst.instanceMatrix.needsUpdate = true;
  canInst.userData.noCastShadow = true;
  g.add(canInst);

  // Instanced Timber Log Stack near Saw Entrance (-4.5, +5.8)
  const logMat = new THREE.MeshStandardMaterial({ color: 0x4b3826, roughness: 0.94 });
  const logInst = new T.InstancedMesh(new T.CylinderGeometry(0.24, 0.26, 4.2, 8), logMat, 9);
  for (let li = 0; li < 9; li++) {
    const row = li < 5 ? 0 : (li < 8 ? 1 : 2);
    const colIdx = row === 0 ? li - 2 : (row === 1 ? li - 6 : 0);
    dummy.position.set(-4.6 + colIdx * 0.52, plinthH + 0.26 + row * 0.42, 6.2);
    dummy.rotation.set(Math.PI * 0.5, 0, 0);
    dummy.updateMatrix();
    logInst.setMatrixAt(li, dummy.matrix);
  }
  logInst.instanceMatrix.needsUpdate = true;
  g.add(logInst);
  registerCol(-4.6, plinthH + 0.6, 6.2, 2.5, 1.3, 4.3, 'pabrik-log-stack', 1);

  // Instanced Static Background Oil Drums (SW Boiler Corner & Sayap Timur Packing)
  const drumStaticSpots: Array<[number, number, number]> = [
    [-19.5, plinthH, 7.8], [-18.4, plinthH, 7.8], [-19.5, plinthH, 9.0], [-18.4, plinthH, 9.0],
    [-17.3, plinthH, 9.0], [9.2, plinthH, -6.5], [10.4, plinthH, -6.5], [9.2, plinthH, -7.7],
    [10.4, plinthH, -7.7], [17.8, plinthH, -9.8], [19.0, plinthH, -9.8]
  ];
  const drumInst = new T.InstancedMesh(new T.CylinderGeometry(0.42, 0.42, 0.96, 12), fMats.drumRustMat, drumStaticSpots.length);
  drumStaticSpots.forEach(([dx, dy, dz], idx) => {
    dummy.position.set(dx, dy + 0.48, dz);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.updateMatrix();
    drumInst.setMatrixAt(idx, dummy.matrix);
    registerCol(dx, dy + 0.5, dz, 0.95, 1.0, 0.95, 'pabrik-static-drum', 1);
  });
  drumInst.instanceMatrix.needsUpdate = true;
  g.add(drumInst);

  // --- 8. DIM INDUSTRIAL HANGING LIGHTS (NO SHADOWS FOR MOBILE FPS) ---
  g.updateMatrixWorld(true);
  for (const [lx, ly, lz, colHex, dist] of [
    [-14.5, plinthH + 4.9, -4.5, 0xf59e0b, 20],
    [0.0, plinthH + 5.2, -1.5, 0xfdba74, 24],
    [14.0, plinthH + 4.8, 1.0, 0xfde047, 20],
    [0.0, l2FloorTop + 2.7, -9.2, 0xf59e0b, 14],
    [13.5, l2FloorTop + 2.8, -3.5, 0xfdba74, 16]
  ] as Array<[number, number, number, number, number]>) {
    const lp = new T.Vector3(lx, ly, lz).applyMatrix4(g.matrixWorld);
    registerWarmLight(lp.x, lp.y, lp.z, colHex, 0.85, dist);
  }

  // Exact Multi-Floor Elevation Evaluator (L1 Slab, Stairs 1 & 2, L2 Mezzanine & Walkways)
  const evalFloorY = (pwx: number, pwz: number, curY: number): number | null => {
    const [lx, lz] = worldToLocalXZ(pwx, pwz);
    if (lx < -23.5 || lx > 23.5 || lz < -13.0 || lz > 25.0) return null;

    // Outside courtyard pad
    if (lz > 12.2) return wyGround - 0.10 + 0.14;

    const onL2Candidate = curY >= floor1Y + 1.55;

    // Staircase 1 (Sayap Tengah: X = +4.2..+6.0, Z = -4.5..+2.5 rising South->North)
    if (lx >= 4.1 && lx <= 6.1 && lz >= -4.6 && lz <= 2.65) {
      const t = Math.max(0, Math.min(1, (2.5 - lz) / 7.0));
      const stairY = floor1Y + t * floor2Rel;
      if (Math.abs(curY - stairY) <= 1.95) return stairY;
    }

    // Staircase 2 (Sayap Timur: X = +18.1..+20.1, Z = +3.2..+10.2 rising South->North)
    if (lx >= 18.0 && lx <= 20.2 && lz >= 3.0 && lz <= 10.35) {
      const t = Math.max(0, Math.min(1, (10.2 - lz) / 7.0));
      const stairY = floor1Y + t * floor2Rel;
      if (Math.abs(curY - stairY) <= 1.95) return stairY;
    }

    // Floor 2 Mezzanine & Iron Walkways check
    if (onL2Candidate) {
      const onWestWalkway =
        (lx >= -21.0 && lx <= -18.8 && lz >= -12.0 && lz <= 12.0) ||
        (lx >= -21.0 && lx <= -7.0 && (lz >= 9.5 && lz <= 12.0 || lz >= -12.0 && lz <= -9.5)) ||
        (lx >= -8.9 && lx <= -6.8 && lz >= -12.0 && lz <= 12.0);
      const onCenterWalkway =
        (lx >= -7.0 && lx <= 7.0 && lz >= -12.0 && lz <= -4.4) ||
        (lx >= -7.0 && lx <= 7.0 && lz >= 9.5 && lz <= 12.0) ||
        (lx >= -7.0 && lx <= -4.7 && lz >= -4.6 && lz <= 9.6) ||
        (lx >= 5.7 && lx <= 7.0 && lz >= -4.6 && lz <= 9.6);
      const onEastMezz =
        (lx >= 6.8 && lx <= 21.0 && lz >= -12.0 && lz <= 3.1) ||
        (lx >= 6.8 && lx <= 17.85 && lz >= 2.8 && lz <= 12.0);
      if (onWestWalkway || onCenterWalkway || onEastMezz) return floor2Y;
    }

    // Floor 1 Main Slab (X: -21..+21, Z: -12..+12)
    if (lx >= -21.2 && lx <= 21.2 && lz >= -12.2 && lz <= 12.2) {
      return floor1Y;
    }
    return null;
  };

  return {
    group: g,
    plinthH,
    floor1Y,
    floor2Y,
    colliders,
    sawBladeMesh,
    boilerValveWheel,
    emberSlitMat,
    evalFloorY,
    worldToLocalXZ,
    localToWorldXZ,
    spots: {
      boilerSwitch: expPt(g, -12.0, plinthH, -6.2),
      sawBlade: expPt(g, -3.2, plinthH + 1.2, -2.8),
      mandorDesk: expPt(g, -3.6, l2FloorTop, -8.5),
      mandorArchive: expPt(g, 3.8, l2FloorTop, -9.8),
      mezzanineEast: expPt(g, 13.5, l2FloorTop, -4.0),
      loadingDock: expPt(g, 14.0, plinthH, 14.5),
      courtyardFront: expPt(g, 0.0, 0.14, 17.5)
    }
  };
}
