import type * as THREE from 'three';
import type { SectorApi } from '../types/sector';
import { RT } from '../core/runtime';
import { createContactShadowMesh, enableHierarchyShadows, isMobileDevice } from '../core/textures';

export interface DynamicProp {
  kind?: 'chair' | 'crate' | 'barrel';
  pickedUp?: boolean;
  wx: number;
  wz: number;
  baseY: number;
  halfR: number;
  rotY: number;
  vx: number;
  vz: number;
  vRot: number;
  tipAngle: number;
  tipTarget: number;
  tipSpeed: number;
  tipDir: number;
  rollAngle: number;
  canRoll: boolean;
  clattered: boolean;
  mesh: THREE.Group;
}

export interface SwingDoor {
  wx: number;
  wz: number;
  pivot: THREE.Group;
  isOpen: boolean;
  angle: number;
  targetAngle: number;
  openAngle: number;
  label: string;
}

export interface FloorRect {
  wx: number;
  wz: number;
  cosR: number;
  sinR: number;
  hx: number;
  hz: number;
  floorY: number;
  darkIndoor: boolean;
  darkLevel?: number;
  maxY?: number;
  rampY?: (lx: number, lz: number) => number;
}

export interface BarrierBox {
  cx: number;
  cz: number;
  cos: number;
  sin: number;
  hx: number;
  hz: number;
  enabled: () => boolean;
  minY?: number;
  maxY?: number;
}

export function createSectorEnvHelpers(api: SectorApi) {
  const {
    THREE: T, computeWorldTerrainHeight, sampleVisualTerrainSurfaceY, addWorldWallCollider, resolveWalkBoxes,
    activeSectorInteractables, mats, sound, showToast, setIndoorHooks, setIndoorDarkness
  } = api;

  const props: DynamicProp[] = [];
  const doors: SwingDoor[] = [];
  const floorZones: FloorRect[] = [];
  const doorBarriers: BarrierBox[] = [];
  let targetInside = false;
  let targetDarkLevel = 0;
  let smoothedDark = 0;
  let enterHintShown = false;

  const plasterDarkMat = new T.MeshStandardMaterial({ color: 0x545048, map: mats.colonialIntMat?.map || null, roughness: 0.98, envMapIntensity: 0.01 });
  const timberDarkMat = new T.MeshStandardMaterial({
    color: 0x56483a,
    map: mats.expWallDarkPlankMat?.map || null,
    normalMap: mats.expWallDarkPlankMat?.normalMap || null,
    roughness: 0.97,
    envMapIntensity: 0.01
  });
  const steelMat = new T.MeshStandardMaterial({ color: 0x2b3036, roughness: 0.88, metalness: 0.20, envMapIntensity: 0.01 });
  const ironBarMat = new T.MeshStandardMaterial({ color: 0x4d1f1d, roughness: 0.86, metalness: 0.20, envMapIntensity: 0.01 });
  const paperNoteMat = new T.MeshStandardMaterial({ color: 0x9b927d, roughness: 0.94, envMapIntensity: 0.01 });

  const makeCobwebTex = () => {
    const sz = 128, c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, sz, sz);
      // Anchor radial silk spokes from top-left corner (0,0) across diagonal corner triangle
      const spokes = 7;
      ctx.strokeStyle = 'rgba(218, 224, 228, 0.52)';
      ctx.lineWidth = 1.1;
      for (let i = 0; i < spokes; i++) {
        const ang = (i / (spokes - 1)) * (Math.PI * 0.48) + 0.02;
        ctx.beginPath();
        ctx.moveTo(2, 2);
        ctx.lineTo(2 + Math.cos(ang) * 124, 2 + Math.sin(ang) * 124);
        ctx.stroke();
      }
      // Sagging concentric silk arcs
      ctx.strokeStyle = 'rgba(205, 212, 218, 0.38)';
      ctx.lineWidth = 0.9;
      for (let r = 18; r <= 108; r += 16) {
        ctx.beginPath();
        for (let i = 0; i < spokes; i++) {
          const ang = (i / (spokes - 1)) * (Math.PI * 0.48) + 0.02;
          const x = 2 + Math.cos(ang) * r;
          const y = 2 + Math.sin(ang) * r;
          if (i === 0) ctx.moveTo(x, y);
          else {
            const prevA = ((i - 1) / (spokes - 1)) * (Math.PI * 0.48) + 0.02;
            const mx = 2 + Math.cos((prevA + ang) * 0.5) * (r * 0.88);
            const my = 2 + Math.sin((prevA + ang) * 0.5) * (r * 0.88);
            ctx.quadraticCurveTo(mx, my, x, y);
          }
        }
        ctx.stroke();
      }
    }
    const tex = new T.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  };
  const cobwebMat = new T.MeshStandardMaterial({
    map: makeCobwebTex(),
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    roughness: 0.95,
    side: T.DoubleSide
  });
  const cobwebGeo = new T.PlaneGeometry(1.1, 1.1);

  const addCobweb = (
    parent: THREE.Group, x: number, y: number, z: number,
    rotY = 0, scale = 1, rotX = 0
  ) => {
    const m = new T.Mesh(cobwebGeo, cobwebMat);
    m.position.set(x, y, z);
    m.rotation.set(rotX, rotY, 0);
    m.scale.setScalar(scale);
    m.userData.isCobweb = true;
    parent.add(m);
    return m;
  };

  const addCobwebCornerCluster = (
    parent: THREE.Group, minX: number, maxX: number, minZ: number, maxZ: number,
    ceilingY: number, scale = 0.95
  ) => {
    const o = 0.42 * scale;
    const cy = ceilingY - 0.46 * scale;
    addCobweb(parent, minX + o, cy, minZ + o, Math.PI * 0.25, scale, 0.22);
    addCobweb(parent, maxX - o, cy, minZ + o, -Math.PI * 0.25, scale, 0.22);
    addCobweb(parent, minX + o, cy, maxZ - o, Math.PI * 0.75, scale, 0.22);
    addCobweb(parent, maxX - o, cy, maxZ - o, -Math.PI * 0.75, scale, 0.22);
  };

  const makeTinCanTex = () => {
    const sz = 128, c = document.createElement('canvas'); c.width = sz; c.height = sz;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#47494b'; ctx.fillRect(0, 0, sz, sz);
      // Faded peeling vintage food/oil tin label band
      ctx.fillStyle = '#6c5d47'; ctx.fillRect(0, 24, sz, 78);
      ctx.fillStyle = '#5c2623'; ctx.fillRect(0, 24, sz, 14);
      ctx.fillRect(0, 88, sz, 14);
      for (let r = 0; r < 14; r++) {
        const px = (r * 23) % sz, py = (r * 37) % sz;
        const g = ctx.createRadialGradient(px, py, 1, px, py, 14);
        g.addColorStop(0, 'rgba(54,28,14,0.34)');
        g.addColorStop(1, 'rgba(54,28,14,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, 14, 0, Math.PI * 2); ctx.fill();
      }
    }
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    return t;
  };
  const tinCanMat = new T.MeshStandardMaterial({ map: makeTinCanTex(), roughness: 0.88, metalness: 0.20, envMapIntensity: 0.01 });
  const tinCanGeo = new T.CylinderGeometry(0.055, 0.055, 0.13, 10);
  const spawnTinCanCluster = (parent: THREE.Group, lx: number, lz: number, yBase: number, count = 3) => {
    for (let i = 0; i < count; i++) {
      const m = new T.Mesh(tinCanGeo, tinCanMat);
      const a = i * 2.1 + lx;
      const tip = i === count - 1;
      m.position.set(lx + Math.cos(a) * 0.12, yBase + (tip ? 0.055 : 0.065), lz + Math.sin(a) * 0.11);
      if (tip) { m.rotation.z = Math.PI / 2; m.rotation.y = a; }
      m.castShadow = !isMobileDevice;
      m.receiveShadow = true;
      parent.add(m);
    }
    const cs = createContactShadowMesh(0.42, 0.42, 0.62, 0.008);
    cs.position.set(lx, yBase + 0.008, lz);
    parent.add(cs);
  };

  const chairSeatGeo = new T.BoxGeometry(0.46, 0.055, 0.46);
  const chairBackGeo = new T.BoxGeometry(0.46, 0.40, 0.055);
  const chairLegGeo = new T.BoxGeometry(0.048, 0.42, 0.048);
  const crateGeo = new T.BoxGeometry(0.54, 0.46, 0.54);
  const barrelGeo = new T.CylinderGeometry(0.21, 0.21, 0.50, 12);

  /**
   * Scatters lightweight instanced wild grass clumps around empty house yards / wall foundations.
   */
  const scatterPerimeterWeeds = (
    parent: THREE.Group,
    parentWx: number,
    parentWz: number,
    parentBaseY: number,
    parentRotY: number,
    spots: Array<[number, number, number]>
  ) => {
    if (!spots || spots.length === 0) return;
    const cosR = Math.cos(parentRotY), sinR = Math.sin(parentRotY);
    const bushSpots = spots.map(([lx, lz, sc], i) => {
      const wx = parentWx + lx * cosR + lz * sinR;
      const wz = parentWz - lx * sinR + lz * cosR;
      const groundOffset = computeWorldTerrainHeight(wx, wz) - parentBaseY;
      return {
        x: lx,
        y: groundOffset - 0.04,
        z: lz,
        rotY: (i * 2.39996) % (Math.PI * 2),
        sx: sc * 0.72 * (0.9 + (i % 3) * 0.14),
        sy: sc * 0.54 * (0.85 + (i % 4) * 0.15),
        sz: sc * 0.72 * (0.9 + ((i + 1) % 3) * 0.14),
        tint: 0.72 + (i % 4) * 0.10
      };
    });
    api.spawnBushInstances(parent, bushSpots, {
      lowDetail: true,
      baseTint: [0.36, 0.44, 0.30],
      fallbackGeo: api.geos?.grassTuftGeo,
      fallbackMat: mats.grassTuftMat
    });
  };

  const sampleFootprintMaxY = (wx: number, wz: number, rotY: number, hx: number, hz: number): number => {
    const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
    let mY = computeWorldTerrainHeight(wx, wz);
    for (const [cx, cz] of [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]]) {
      mY = Math.max(mY, computeWorldTerrainHeight(wx + cx * cosR + cz * sinR, wz - cx * sinR + cz * cosR));
    }
    return mY + 0.04;
  };

  const makeSignMat = (title: string, bg: string, border: string, fg: string, fontSize = 30) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = border; ctx.lineWidth = 8; ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = fg; ctx.font = `bold ${fontSize}px Georgia, serif`; ctx.textAlign = 'center';
    ctx.fillText(title, 256, 76);
    const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding;
    return new T.MeshBasicMaterial({ map: tex });
  };

  const addBox = (
    parent: THREE.Group, lx: number, lz: number, rotY: number,
    bw: number, bd: number, bh: number, yBase: number,
    mat: THREE.Material, solid = true, tag = 'sector-wall',
    minY = -999, maxY = 999, skipCircleObstacles = true
  ) => {
    const m = new T.Mesh(new T.BoxGeometry(bw, bh, bd), mat);
    m.position.set(lx, yBase + bh * 0.5, lz);
    m.castShadow = !isMobileDevice && bh >= 0.12 && Math.max(bw, bd) < 28;
    m.receiveShadow = true;
    parent.add(m);
    if (solid) {
      let effMinY = minY;
      let effMaxY = maxY;
      if (minY === -999 || maxY === 999) {
        parent.updateMatrixWorld(true);
        const wbPosY = new T.Vector3(lx, yBase, lz).applyMatrix4(parent.matrixWorld).y;
        if (effMinY === -999) effMinY = wbPosY - 0.85;
        if (effMaxY === 999) effMaxY = wbPosY + Math.max(0.25, bh);
      }
      addWorldWallCollider(parent, lx, lz, rotY, bw * 0.5, bd * 0.5, tag, effMinY, effMaxY, skipCircleObstacles);
    }
    return m;
  };

  const spawnDynamicProp = (
    parent: THREE.Group, lx: number, lz: number, baseY: number,
    kind: 'chair' | 'crate' | 'barrel', yaw = 0
  ) => {
    const pGrp = new T.Group();
    pGrp.position.set(lx, baseY, lz);
    pGrp.rotation.y = yaw;
    const piv = new T.Group();
    let halfR = 0.44, canRoll = false;
    if (kind === 'chair') {
      const s = new T.Mesh(chairSeatGeo, mats.expPlankMat); s.position.y = 0.44; piv.add(s);
      const b = new T.Mesh(chairBackGeo, mats.expPlankMat); b.position.set(0, 0.67, -0.21); piv.add(b);
      for (const sx of [-0.19, 0.19]) for (const sz of [-0.19, 0.19]) {
        const l = new T.Mesh(chairLegGeo, mats.expWoodMat); l.position.set(sx, 0.22, sz); piv.add(l);
      }
      const rung = new T.Mesh(new T.BoxGeometry(0.38, 0.035, 0.035), mats.expWoodMat);
      rung.position.set(0, 0.16, 0.19); piv.add(rung);
      halfR = 0.34;
    } else if (kind === 'crate') {
      const isCardboard = Math.abs(Math.round(lx * 3 + lz * 5)) % 2 === 0;
      if (isCardboard) {
        const cbSeed = Math.abs(Math.round(lx * 13 + lz * 17));
        if (api.createCardboardBox) {
          piv.add(api.createCardboardBox(cbSeed));
        } else {
          const fb = new T.Mesh(new T.BoxGeometry(0.58, 0.38, 0.40), mats.cardboardBoxMat || mats.expWallDarkPlankMat);
          fb.position.y = 0.19;
          piv.add(fb);
        }
        halfR = 0.36;
      } else {
        const cMat = mats.woodCrateMat || mats.expWallDarkPlankMat;
        const c = new T.Mesh(crateGeo, cMat); c.position.y = 0.23; piv.add(c);
        const lid = new T.Mesh(new T.BoxGeometry(0.57, 0.035, 0.57), timberDarkMat);
        lid.position.y = 0.46; piv.add(lid);
        halfR = 0.36;
      }
      if (Math.abs(Math.round(lx * 7 + lz * 11)) % 2 === 0) {
        addCobweb(piv, 0.14, 0.36, 0.22, 0.28, 0.26, 0.22);
      }
    } else {
      const kindStr = Math.abs(Math.round(lx + lz)) % 2 === 0 ? 'oil' : 'metal';
      if (api.createGlbBarrel) {
        piv.add(api.createGlbBarrel(kindStr, 0.54));
      } else {
        const br = new T.Mesh(barrelGeo, mats.tinRustMat); br.position.y = 0.25; piv.add(br);
        for (const ry of [0.12, 0.38]) {
          const hoop = new T.Mesh(new T.TorusGeometry(0.215, 0.018, 6, 12), steelMat);
          hoop.rotation.x = Math.PI / 2; hoop.position.y = ry; piv.add(hoop);
        }
        const cap = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.035, 8), steelMat);
        cap.position.set(0.08, 0.51, 0.04); piv.add(cap);
      }
      halfR = 0.30; canRoll = true;
      if (Math.abs(Math.round(lx * 5 + lz * 3)) % 2 === 0) {
        addCobweb(piv, 0.12, 0.42, 0.15, 0.22, 0.26, 0.28);
      }
    }
    pGrp.add(piv);
    enableHierarchyShadows(piv, isMobileDevice);
    const csW = kind === 'crate' ? 0.72 : (kind === 'barrel' ? 0.58 : 0.62);
    pGrp.add(createContactShadowMesh(csW, csW, 0.68, 0.015));
    parent.add(pGrp);
    parent.updateMatrixWorld(true);
    const wp = new T.Vector3(lx, baseY, lz).applyMatrix4(parent.matrixWorld);
    // Snap outdoor ground-placed props flush onto the visual terrain triangle so they never sink into grass!
    if (baseY <= 0.06) {
      const groundH = sampleVisualTerrainSurfaceY
        ? sampleVisualTerrainSurfaceY(wp.x, wp.z)
        : computeWorldTerrainHeight(wp.x, wp.z);
      if (wp.y < groundH + 0.02) {
        pGrp.position.y += (groundH + 0.02) - wp.y;
        wp.y = groundH + 0.02;
      }
    }
    const propObj: DynamicProp = {
      kind, pickedUp: false,
      wx: wp.x, wz: wp.z, baseY: wp.y, halfR, rotY: yaw,
      vx: 0, vz: 0, vRot: 0, tipAngle: 0, tipTarget: 0, tipSpeed: 0, tipDir: 1,
      rollAngle: 0, canRoll, clattered: false, mesh: pGrp
    };
    props.push(propObj);
    RT.sectorProps.push(propObj);
  };

  const registerDoorCollider = (
    parent: THREE.Group, lx: number, lz: number, totalRotY: number,
    hx: number, hz: number, enabledFn: () => boolean,
    minY = -999, maxY = 999
  ): BarrierBox => {
    parent.updateMatrixWorld(true);
    const wp = new T.Vector3(lx, 0, lz).applyMatrix4(parent.matrixWorld);
    const box: BarrierBox = {
      cx: wp.x, cz: wp.z, cos: Math.cos(totalRotY), sin: Math.sin(totalRotY), hx, hz, enabled: enabledFn, minY, maxY
    };
    doorBarriers.push(box);
    return box;
  };

  const doorBoxUpdaters: Array<() => void> = [];

  const addSwingDoor = (
    parent: THREE.Group, lx: number, lz: number, parentRotY: number, plinthH: number, wallH: number,
    doorW: number, doorH: number, label: string, openAngle = 1.55, initiallyLocked = false,
    localRotY = 0, minY = -999, maxY = 999
  ): SwingDoor => {
    const dGrp = new T.Group();
    dGrp.position.set(lx, plinthH, lz);
    dGrp.rotation.y = localRotY;
    const fL = new T.Mesh(new T.BoxGeometry(0.14, doorH + 0.04, 0.40), timberDarkMat);
    fL.position.set(-doorW * 0.5 - 0.06, (doorH + 0.04) * 0.5, 0); fL.castShadow = !isMobileDevice; fL.receiveShadow = true; dGrp.add(fL);
    const fR = new T.Mesh(new T.BoxGeometry(0.14, doorH + 0.04, 0.40), timberDarkMat);
    fR.position.set(doorW * 0.5 + 0.06, (doorH + 0.04) * 0.5, 0); fR.castShadow = !isMobileDevice; fR.receiveShadow = true; dGrp.add(fR);
    const hdr = new T.Mesh(new T.BoxGeometry(doorW + 0.28, Math.max(0.35, wallH - doorH), 0.38), plasterDarkMat);
    hdr.position.set(0, doorH + (wallH - doorH) * 0.5, 0); hdr.castShadow = !isMobileDevice; hdr.receiveShadow = true; dGrp.add(hdr);

    const piv = new T.Group();
    piv.position.set(-doorW * 0.5, 0, 0);
    const leaf = new T.Mesh(new T.BoxGeometry(doorW, doorH - 0.04, 0.10), mats.expWallDarkPlankMat);
    leaf.position.set(doorW * 0.5, (doorH - 0.04) * 0.5, 0);
    leaf.castShadow = !isMobileDevice; leaf.receiveShadow = true;
    piv.add(leaf);
    const knob = new T.Mesh(new T.SphereGeometry(0.055, 8, 8), ironBarMat);
    knob.position.set(doorW - 0.16, 1.02, 0.08);
    piv.add(knob);
    dGrp.add(piv);
    if (Math.abs(Math.round(lx * 3 + lz * 5)) % 3 !== 0) {
      addCobweb(dGrp, doorW * 0.32, doorH - 0.36, 0.22, 0.12, 0.55);
    }
    parent.add(dGrp);

    parent.updateMatrixWorld(true);
    const wp = new T.Vector3(lx, plinthH, lz).applyMatrix4(parent.matrixWorld);
    const totalRot = parentRotY + localRotY;
    const doorObj: SwingDoor = {
      wx: wp.x, wz: wp.z, pivot: piv, isOpen: false, angle: 0, targetAngle: 0, openAngle, label
    };
    doors.push(doorObj);
    // Dynamic door-leaf collider tracks the exact swung wooden panel at all angles (open OR closed!)
    const leafBox = registerDoorCollider(parent, lx, lz, totalRot, doorW * 0.5, 0.16, () => true, minY, maxY);
    const syncLeafBox = () => {
      const a = doorObj.isOpen
        ? (Math.abs(doorObj.angle) < Math.abs(doorObj.openAngle) * 0.5 ? doorObj.openAngle : doorObj.angle)
        : doorObj.angle;
      const halfW = doorW * 0.5;
      const midLx = -halfW + halfW * Math.cos(a);
      const midLz = -halfW * Math.sin(a);
      leafBox.cx = wp.x + midLx * Math.cos(totalRot) + midLz * Math.sin(totalRot);
      leafBox.cz = wp.z - midLx * Math.sin(totalRot) + midLz * Math.cos(totalRot);
      const leafRot = totalRot + a;
      leafBox.cos = Math.cos(leafRot);
      leafBox.sin = Math.sin(leafRot);
    };
    doorBoxUpdaters.push(syncLeafBox);
    syncLeafBox();
    if (!initiallyLocked) {
      activeSectorInteractables.push({
        id: `sec-door-${doors.length}`,
        label: () => doorObj.isOpen ? `🚪 Tutup ${label}` : `🚪 Buka ${label}`,
        x: wp.x, z: wp.z, radius: 2.5,
        canInteract: () => true,
        onInteract: () => {
          doorObj.isOpen = !doorObj.isOpen;
          doorObj.targetAngle = doorObj.isOpen ? doorObj.openAngle : 0;
          sound.playUnlock();
          showToast(doorObj.isOpen ? `🚪 ${label} dibuka` : `🚪 ${label} ditutup`);
        }
      });
    }
    return doorObj;
  };

  const wireHooks = (onUpdateExtra?: (dt: number) => void) => {
    setIndoorHooks({
      evalFloorY: (x, z, curY) => {
        let bestFloor: number | null = null;
        let insideDark = false;
        let insideDarkLevel = 0;
        const playerCurY = typeof curY === 'number' && Number.isFinite(curY) ? curY : -999;
        for (let i = 0; i < floorZones.length; i++) {
          const fz = floorZones[i];
          const dx = x - fz.wx, dz = z - fz.wz;
          const lx = dx * fz.cosR - dz * fz.sinR;
          const lz = dx * fz.sinR + dz * fz.cosR;
          if (Math.abs(lx) <= fz.hx && Math.abs(lz) <= fz.hz) {
            const targetY = fz.rampY ? fz.rampY(lx, lz) : fz.floorY;
            if (fz.maxY !== undefined && playerCurY > fz.maxY) continue;
            if (playerCurY > -900 && targetY > playerCurY + 1.55) continue;
            if (bestFloor === null || targetY > bestFloor) bestFloor = targetY;
            if (fz.darkIndoor) {
              insideDark = true;
              insideDarkLevel = Math.max(insideDarkLevel, fz.darkLevel ?? 0.90);
            }
          }
        }
        targetInside = insideDark;
        targetDarkLevel = insideDarkLevel;
        return bestFloor;
      },
      resolveProps: (nx, nz, curY, rad) => {
        for (let i = 0; i < doorBoxUpdaters.length; i++) doorBoxUpdaters[i]();
        const pushOutsideDoors = (x0: number, z0: number, r0: number, y0: number): [number, number] => {
          let tx = x0, tz = z0;
          for (let di = 0; di < doorBarriers.length; di++) {
            const b = doorBarriers[di];
            if (!b.enabled()) continue;
            if (b.minY !== undefined && y0 < b.minY) continue;
            if (b.maxY !== undefined && y0 > b.maxY) continue;
            const dx = tx - b.cx, dz = tz - b.cz;
            const lx = dx * b.cos - dz * b.sin, lz = dx * b.sin + dz * b.cos;
            const limX = b.hx + r0, limZ = b.hz + r0;
            if (Math.abs(lx) < limX && Math.abs(lz) < limZ) {
              const penX = limX - Math.abs(lx), penZ = limZ - Math.abs(lz);
              let nlx = lx, nlz = lz;
              if (penX < penZ) nlx = lx >= 0 ? limX : -limX;
              else nlz = lz >= 0 ? limZ : -limZ;
              tx = b.cx + nlx * b.cos + nlz * b.sin;
              tz = b.cz - nlx * b.sin + nlz * b.cos;
            }
          }
          return [tx, tz];
        };

        let rx = nx, rz = nz;
        const checkY = typeof curY === 'number' && Number.isFinite(curY) ? curY : 0;
        for (let pass = 0; pass < 3; pass++) {
          [rx, rz] = pushOutsideDoors(rx, rz, rad, checkY);
          for (let pi = 0; pi < props.length; pi++) {
            const p = props[pi];
            if (p.pickedUp) continue;
            if (Math.abs(rx - p.wx) > 1.8 || Math.abs(rz - p.wz) > 1.8) continue;
            if (Math.abs(checkY - p.baseY) > 1.6) continue;
            const dx = rx - p.wx, dz = rz - p.wz;
            const minD = p.halfR + rad;
            const d = Math.hypot(dx, dz);
            if (d < minD && d > 1e-4) {
              const pNx = dx / d, pNz = dz / d, pen = minD - d;
              p.vx -= pNx * 2.15; p.vz -= pNz * 2.15; p.vRot += (pNx - pNz) * 1.45;
              // Gently budge prop & clamp against walls/doors first so pinned props remain solid to player legs
              let nextPx = p.wx - pNx * pen * 0.35;
              let nextPz = p.wz - pNz * pen * 0.35;
              [nextPx, nextPz] = resolveWalkBoxes(nextPx, nextPz, p.halfR, false, p.baseY);
              [nextPx, nextPz] = pushOutsideDoors(nextPx, nextPz, p.halfR, p.baseY);
              p.wx = nextPx; p.wz = nextPz;
              if (p.tipTarget === 0) { p.tipTarget = p.canRoll ? Math.PI * 0.5 : 1.45; p.tipDir = pNx >= 0 ? -1 : 1; }
              if (!p.clattered) { p.clattered = true; sound.playNoiseTrap(false); }
              // Enforce clean separation from prop boundary so player legs never clip through
              const nDx = rx - p.wx, nDz = rz - p.wz;
              const nD = Math.hypot(nDx, nDz);
              if (nD < minD && nD > 1e-4) {
                rx = p.wx + (nDx / nD) * minD;
                rz = p.wz + (nDz / nD) * minD;
              }
            }
          }
        }
        return [rx, rz];
      },
      update: (dt) => {
        const wantDark = targetInside ? targetDarkLevel : 0;
        if (targetInside && targetDarkLevel >= 0.65 && !enterHintShown) {
          enterHintShown = true;
          showToast('Ruangan gelap berkabut — Gunakan Senter (L)');
        }
        smoothedDark += (wantDark - smoothedDark) * Math.min(1, dt * 5.0);
        setIndoorDarkness(smoothedDark);
        if (onUpdateExtra) onUpdateExtra(dt);
        if (dt <= 0) return;
        for (let i = 0; i < doors.length; i++) {
          const d = doors[i];
          const diff = d.targetAngle - d.angle;
          if (Math.abs(diff) > 0.005) {
            d.angle += diff * Math.min(1, dt * 7.5);
            d.pivot.rotation.y = d.angle;
          }
        }
        for (let i = 0; i < doorBoxUpdaters.length; i++) doorBoxUpdaters[i]();
        for (let i = 0; i < props.length; i++) {
          const p = props[i];
          if (p.pickedUp) continue;
          const moving = Math.abs(p.vx) > 0.005 || Math.abs(p.vz) > 0.005;
          const tipping = Math.abs(p.tipTarget - p.tipAngle) > 0.005 || Math.abs(p.tipSpeed) > 0.005;
          if (!moving && !tipping) continue;
          if (moving) {
            p.wx += p.vx * dt; p.wz += p.vz * dt; p.rotY += p.vRot * dt;
            const spd = Math.hypot(p.vx, p.vz);
            if (p.canRoll && p.tipAngle > 0.45) p.rollAngle += spd * dt * 2.2;
            const drag = Math.exp(-dt * (p.canRoll ? 2.6 : 4.2));
            p.vx *= drag; p.vz *= drag; p.vRot *= drag;
            let [rwX, rwZ] = resolveWalkBoxes(p.wx, p.wz, p.halfR, false, p.baseY);
            // Resolve moving prop against closed OR swung-open door leaves (`doorBarriers`) and sibling props!
            for (let di = 0; di < doorBarriers.length; di++) {
              const b = doorBarriers[di];
              if (!b.enabled()) continue;
              if (b.minY !== undefined && p.baseY < b.minY) continue;
              if (b.maxY !== undefined && p.baseY > b.maxY) continue;
              const dx = rwX - b.cx, dz = rwZ - b.cz;
              const lx = dx * b.cos - dz * b.sin, lz = dx * b.sin + dz * b.cos;
              const limX = b.hx + p.halfR, limZ = b.hz + p.halfR;
              if (Math.abs(lx) < limX && Math.abs(lz) < limZ) {
                const penX = limX - Math.abs(lx), penZ = limZ - Math.abs(lz);
                let nlx = lx, nlz = lz;
                if (penX < penZ) nlx = lx >= 0 ? limX : -limX;
                else nlz = lz >= 0 ? limZ : -limZ;
                rwX = b.cx + nlx * b.cos + nlz * b.sin;
                rwZ = b.cz - nlx * b.sin + nlz * b.cos;
              }
            }
            for (let oi = 0; oi < props.length; oi++) {
              if (oi === i) continue;
              const op = props[oi];
              if (op.pickedUp || Math.abs(p.baseY - op.baseY) > 1.4) continue;
              const odx = rwX - op.wx, odz = rwZ - op.wz;
              const oMin = p.halfR + op.halfR;
              const od = Math.hypot(odx, odz);
              if (od < oMin && od > 1e-4) {
                rwX = op.wx + (odx / od) * oMin;
                rwZ = op.wz + (odz / od) * oMin;
              }
            }
            if (Math.hypot(rwX - p.wx, rwZ - p.wz) > 0.004) {
              p.wx = rwX; p.wz = rwZ;
              p.vx *= -0.35; p.vz *= -0.35;
            }
            // Keep sliding prop flush above sloped ground or floor zones
            let floorH = computeWorldTerrainHeight(p.wx, p.wz);
            for (const [ox, oz] of [[0.26, 0], [-0.26, 0], [0, 0.26], [0, -0.26]]) {
              floorH = Math.max(floorH, computeWorldTerrainHeight(p.wx + ox, p.wz + oz) - 0.02);
            }
            for (let fi = 0; fi < floorZones.length; fi++) {
              const fz = floorZones[fi];
              const fdx = p.wx - fz.wx, fdz = p.wz - fz.wz;
              const flx = fdx * fz.cosR - fdz * fz.sinR, flz = fdx * fz.sinR + fdz * fz.cosR;
              if (Math.abs(flx) <= fz.hx && Math.abs(flz) <= fz.hz) {
                const ty = fz.rampY ? fz.rampY(flx, flz) : fz.floorY;
                if (fz.maxY === undefined || p.baseY <= fz.maxY) floorH = Math.max(floorH, ty);
              }
            }
            p.baseY = Math.max(p.baseY, floorH + 0.02);
          }
          if (tipping) {
            p.tipSpeed += (p.tipTarget - p.tipAngle) * 28.0 * dt;
            p.tipSpeed *= Math.exp(-dt * 7.5);
            p.tipAngle += p.tipSpeed * dt;
          }
          const piv = p.mesh.children[0];
          if (piv) {
            if (p.canRoll) {
              piv.rotation.z = p.tipAngle * p.tipDir;
              piv.rotation.y = p.rollAngle;
              piv.position.y = Math.min(0.28, (p.tipAngle / (Math.PI * 0.5)) * 0.28);
            } else {
              piv.rotation.x = p.tipAngle * p.tipDir;
              piv.position.y = Math.min(0.18, Math.abs(p.tipAngle) * 0.14);
            }
          }
          const par = p.mesh.parent;
          if (par) {
            par.updateMatrixWorld(true);
            const inv = par.matrixWorld.clone().invert();
            const lp = new T.Vector3(p.wx, p.baseY, p.wz).applyMatrix4(inv);
            p.mesh.position.set(lp.x, lp.y, lp.z);
            p.mesh.rotation.y = p.rotY;
          }
        }
      }
    });
  };

  return {
    plasterDarkMat, timberDarkMat, steelMat, ironBarMat, paperNoteMat, tinCanMat,
    floorZones, sampleFootprintMaxY, makeSignMat, addBox, spawnDynamicProp, spawnTinCanCluster, scatterPerimeterWeeds,
    registerDoorCollider, addSwingDoor, addCobweb, addCobwebCornerCluster, wireHooks
  };
}
