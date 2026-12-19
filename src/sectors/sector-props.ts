import type * as THREE from 'three';
import type { SectorApi } from '../types/sector';

export interface DynamicProp {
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
    THREE: T, computeWorldTerrainHeight, addWorldWallCollider, resolveWalkBoxes,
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

  const plasterDarkMat = new T.MeshStandardMaterial({ color: 0x9e988a, roughness: 0.94, envMapIntensity: 0.03 });
  const timberDarkMat = new T.MeshStandardMaterial({ color: 0x3b291c, roughness: 0.88, envMapIntensity: 0.04 });
  const steelMat = new T.MeshStandardMaterial({ color: 0x64748b, roughness: 0.42, metalness: 0.72 });
  const ironBarMat = new T.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.52, metalness: 0.45 });
  const paperNoteMat = new T.MeshStandardMaterial({ color: 0xe7dec8, roughness: 0.85 });

  const chairSeatGeo = new T.BoxGeometry(0.48, 0.06, 0.48);
  const chairBackGeo = new T.BoxGeometry(0.48, 0.42, 0.06);
  const chairLegGeo = new T.BoxGeometry(0.05, 0.44, 0.05);
  const crateGeo = new T.BoxGeometry(0.84, 0.72, 0.84);
  const barrelGeo = new T.CylinderGeometry(0.28, 0.28, 0.68, 12);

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
    const geos = api.geos;
    if (!geos?.grassTuftGeo || !mats.grassTuftMat || spots.length === 0) return;
    const im = new T.InstancedMesh(geos.grassTuftGeo, mats.grassTuftMat, spots.length);
    const dummy = new T.Object3D();
    const c = new T.Color();
    const cosR = Math.cos(parentRotY), sinR = Math.sin(parentRotY);
    for (let i = 0; i < spots.length; i++) {
      const [lx, lz, sc] = spots[i];
      const wx = parentWx + lx * cosR + lz * sinR;
      const wz = parentWz - lx * sinR + lz * cosR;
      const groundOffset = computeWorldTerrainHeight(wx, wz) - parentBaseY;
      dummy.position.set(lx, groundOffset - 0.04, lz);
      dummy.rotation.set(0, ((i * 2.39996) % (Math.PI * 2)), 0);
      dummy.scale.set(sc * (0.9 + (i % 3) * 0.16), sc * (0.85 + (i % 4) * 0.18), sc * (0.9 + ((i + 1) % 3) * 0.15));
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      const shade = 0.42 + (i % 4) * 0.08;
      c.setRGB(shade * 0.68, shade, shade * 0.56);
      im.setColorAt(i, c);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    parent.add(im);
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
    minY = -999, maxY = 999
  ) => {
    const m = new T.Mesh(new T.BoxGeometry(bw, bh, bd), mat);
    m.position.set(lx, yBase + bh * 0.5, lz);
    m.receiveShadow = true;
    parent.add(m);
    if (solid) addWorldWallCollider(parent, lx, lz, rotY, bw * 0.5, bd * 0.5, tag, minY, maxY, minY < 0);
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
      halfR = 0.38;
    } else if (kind === 'crate') {
      const c = new T.Mesh(crateGeo, mats.expWallDarkPlankMat); c.position.y = 0.36; piv.add(c);
      halfR = 0.52;
    } else {
      const br = new T.Mesh(barrelGeo, mats.tinRustMat); br.position.y = 0.34; piv.add(br);
      halfR = 0.36; canRoll = true;
    }
    pGrp.add(piv);
    parent.add(pGrp);
    parent.updateMatrixWorld(true);
    const wp = new T.Vector3(lx, baseY, lz).applyMatrix4(parent.matrixWorld);
    props.push({
      wx: wp.x, wz: wp.z, baseY: wp.y, halfR, rotY: yaw,
      vx: 0, vz: 0, vRot: 0, tipAngle: 0, tipTarget: 0, tipSpeed: 0, tipDir: 1,
      rollAngle: 0, canRoll, clattered: false, mesh: pGrp
    });
  };

  const registerDoorCollider = (
    parent: THREE.Group, lx: number, lz: number, totalRotY: number,
    hx: number, hz: number, enabledFn: () => boolean,
    minY = -999, maxY = 999
  ) => {
    parent.updateMatrixWorld(true);
    const wp = new T.Vector3(lx, 0, lz).applyMatrix4(parent.matrixWorld);
    doorBarriers.push({
      cx: wp.x, cz: wp.z, cos: Math.cos(totalRotY), sin: Math.sin(totalRotY), hx, hz, enabled: enabledFn, minY, maxY
    });
  };

  const addSwingDoor = (
    parent: THREE.Group, lx: number, lz: number, parentRotY: number, plinthH: number, wallH: number,
    doorW: number, doorH: number, label: string, openAngle = 1.55, initiallyLocked = false,
    localRotY = 0, minY = -999, maxY = 999
  ): SwingDoor => {
    const dGrp = new T.Group();
    dGrp.position.set(lx, plinthH, lz);
    dGrp.rotation.y = localRotY;
    const fL = new T.Mesh(new T.BoxGeometry(0.14, doorH + 0.04, 0.40), timberDarkMat);
    fL.position.set(-doorW * 0.5 - 0.06, (doorH + 0.04) * 0.5, 0); dGrp.add(fL);
    const fR = new T.Mesh(new T.BoxGeometry(0.14, doorH + 0.04, 0.40), timberDarkMat);
    fR.position.set(doorW * 0.5 + 0.06, (doorH + 0.04) * 0.5, 0); dGrp.add(fR);
    const hdr = new T.Mesh(new T.BoxGeometry(doorW + 0.28, Math.max(0.35, wallH - doorH), 0.38), plasterDarkMat);
    hdr.position.set(0, doorH + (wallH - doorH) * 0.5, 0); dGrp.add(hdr);

    const piv = new T.Group();
    piv.position.set(-doorW * 0.5, 0, 0);
    const leaf = new T.Mesh(new T.BoxGeometry(doorW, doorH - 0.04, 0.10), mats.expWallDarkPlankMat);
    leaf.position.set(doorW * 0.5, (doorH - 0.04) * 0.5, 0);
    piv.add(leaf);
    const knob = new T.Mesh(new T.SphereGeometry(0.055, 8, 8), ironBarMat);
    knob.position.set(doorW - 0.16, 1.02, 0.08);
    piv.add(knob);
    dGrp.add(piv);
    parent.add(dGrp);

    parent.updateMatrixWorld(true);
    const wp = new T.Vector3(lx, plinthH, lz).applyMatrix4(parent.matrixWorld);
    const doorObj: SwingDoor = {
      wx: wp.x, wz: wp.z, pivot: piv, isOpen: false, angle: 0, targetAngle: 0, openAngle, label
    };
    doors.push(doorObj);
    registerDoorCollider(parent, lx, lz, parentRotY + localRotY, doorW * 0.5, 0.26, () => !doorObj.isOpen, minY, maxY);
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
        let rx = nx, rz = nz;
        const checkY = typeof curY === 'number' && Number.isFinite(curY) ? curY : 0;
        for (let pass = 0; pass < 2; pass++) {
          for (let di = 0; di < doorBarriers.length; di++) {
            const b = doorBarriers[di];
            if (!b.enabled()) continue;
            if (b.minY !== undefined && checkY < b.minY) continue;
            if (b.maxY !== undefined && checkY > b.maxY) continue;
            const dx = rx - b.cx, dz = rz - b.cz;
            const lx = dx * b.cos - dz * b.sin, lz = dx * b.sin + dz * b.cos;
            const limX = b.hx + rad, limZ = b.hz + rad;
            if (Math.abs(lx) < limX && Math.abs(lz) < limZ) {
              const penX = limX - Math.abs(lx), penZ = limZ - Math.abs(lz);
              let nlx = lx, nlz = lz;
              if (penX < penZ) nlx = lx >= 0 ? limX : -limX;
              else nlz = lz >= 0 ? limZ : -limZ;
              rx = b.cx + nlx * b.cos + nlz * b.sin;
              rz = b.cz - nlx * b.sin + nlz * b.cos;
            }
          }
          for (let pi = 0; pi < props.length; pi++) {
            const p = props[pi];
            if (Math.abs(rx - p.wx) > 1.8 || Math.abs(rz - p.wz) > 1.8) continue;
            if (Math.abs(curY - p.baseY) > 1.6) continue;
            const dx = rx - p.wx, dz = rz - p.wz;
            const minD = p.halfR + rad;
            const d = Math.hypot(dx, dz);
            if (d < minD && d > 1e-4) {
              const pNx = dx / d, pNz = dz / d, pen = minD - d;
              p.vx -= pNx * 1.45; p.vz -= pNz * 1.45; p.vRot += (pNx - pNz) * 1.2;
              if (p.tipTarget === 0) { p.tipTarget = p.canRoll ? Math.PI * 0.5 : 1.45; p.tipDir = pNx >= 0 ? -1 : 1; }
              if (!p.clattered) { p.clattered = true; sound.playNoiseTrap(false); }
              rx += pNx * pen * 0.55; rz += pNz * pen * 0.55;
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
        for (let i = 0; i < props.length; i++) {
          const p = props[i];
          const moving = Math.abs(p.vx) > 0.005 || Math.abs(p.vz) > 0.005;
          const tipping = Math.abs(p.tipTarget - p.tipAngle) > 0.005 || Math.abs(p.tipSpeed) > 0.005;
          if (!moving && !tipping) continue;
          if (moving) {
            p.wx += p.vx * dt; p.wz += p.vz * dt; p.rotY += p.vRot * dt;
            const spd = Math.hypot(p.vx, p.vz);
            if (p.canRoll && p.tipAngle > 0.45) p.rollAngle += spd * dt * 2.2;
            const drag = Math.exp(-dt * (p.canRoll ? 3.2 : 6.0));
            p.vx *= drag; p.vz *= drag; p.vRot *= drag;
            const [rwX, rwZ] = resolveWalkBoxes(p.wx, p.wz, p.halfR, false, p.baseY);
            if (Math.hypot(rwX - p.wx, rwZ - p.wz) > 0.004) {
              p.wx = rwX; p.wz = rwZ;
              p.vx *= -0.35; p.vz *= -0.35;
            }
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
    plasterDarkMat, timberDarkMat, steelMat, ironBarMat, paperNoteMat,
    floorZones, sampleFootprintMaxY, makeSignMat, addBox, spawnDynamicProp, scatterPerimeterWeeds,
    registerDoorCollider, addSwingDoor, wireHooks
  };
}
