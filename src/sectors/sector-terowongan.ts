import type { RoadFrame, SectorApi } from '../types/sector';

export interface TunnelSequenceController {
  update: (dt: number) => void;
  dispose: () => void;
}

/**
 * Stage 4 Part 1 — Terowongan Maut (`BRANCH_ROADS[4]`, u = 0.34..0.55):
 * Intro cutscene -> Branching car chase with 2 shortcuts + 1 slippery dead-end ->
 * Villain wreck -> Armed pure-human villain melee duel -> Walkie + [4] Pistol ->
 * Falling boulder tunnel collapse escape -> Exit to Gardu Timur.
 */
export function buildTunnelSequence(
  api: SectorApi,
  sectorGrp: any,
  onTunnelExited?: () => void
): TunnelSequenceController {
  const { THREE } = api;
  const story = api.getStory();
  const branch = api.BRANCH_ROADS[4];
  const frames: RoadFrame[] = branch?.frames || [];
  const tunnelSys = api.getTunnelSystem?.() || null;
  if (frames.length < 20) {
    return { update: () => {}, dispose: () => {} };
  }

  const chaseFrames: Array<{ x: number; y: number; z: number; rx: number; rz: number; tx: number; tz: number; heading: number }> =
    tunnelSys && tunnelSys.mainChaseFrames.length >= 20 ? tunnelSys.mainChaseFrames : frames;
  const chaseLengthM = tunnelSys ? tunnelSys.mainPathLengthMeters : 2150;

  const sampleFrameAtU = (u: number) => {
    const clamped = Math.max(0, Math.min(1, u));
    const exact = clamped * (frames.length - 1);
    const i0 = Math.floor(exact);
    const i1 = Math.min(frames.length - 1, i0 + 1);
    const f0 = frames[i0], f1 = frames[i1];
    const t = exact - i0;
    return {
      ...f0,
      u: clamped,
      x: f0.x + (f1.x - f0.x) * t,
      y: f0.y + (f1.y - f0.y) * t,
      z: f0.z + (f1.z - f0.z) * t,
      rx: f0.rx + (f1.rx - f0.rx) * t,
      rz: f0.rz + (f1.rz - f0.rz) * t,
      tx: f0.tx + (f1.tx - f0.tx) * t,
      tz: f0.tz + (f1.tz - f0.tz) * t,
      heading: f0.heading + Math.atan2(Math.sin(f1.heading - f0.heading), Math.cos(f1.heading - f0.heading)) * t
    };
  };

  const sampleChaseP = (p01: number) => {
    if (tunnelSys) return tunnelSys.sampleChaseAtProgress(p01);
    // Fallback to u 0.36..0.54 on branch 4
    return sampleFrameAtU(0.36 + Math.max(0, Math.min(1, p01)) * 0.18);
  };

  const findCarU = (x: number, z: number): number => {
    let bestI = 0;
    let bestD = Infinity;
    for (let i = 0; i < frames.length; i += 2) {
      const f = frames[i];
      const d = (f.x - x) * (f.x - x) + (f.z - z) * (f.z - z);
      if (d < bestD) { bestD = d; bestI = i; }
    }
    return bestI / Math.max(1, frames.length - 1);
  };

  const findCarChaseP = (x: number, y: number, z: number): number => {
    if (tunnelSys) return tunnelSys.findProgressOnChase(x, z, y);
    const u = findCarU(x, z);
    return Math.max(0, Math.min(1, (u - 0.36) / 0.18));
  };

  // --- 1. Labyrinth Props, Ammo Caches in Dead-End Spurs & Slippery Oil Slick ---
  const tunGrp = new THREE.Group();
  sectorGrp.add(tunGrp);

  const staticBoxes: any[] = [];
  const sampleRoadTopY = (x: number, z: number, fallbackY: number): number => {
    const base = tunnelSys?.sampleSurfaceY?.(x, z, fallbackY);
    return (base !== null && base !== undefined ? base : fallbackY) + 0.06;
  };
  const registerBoxSafe = (
    cx: number,
    cz: number,
    rotY: number,
    hx: number,
    hz: number,
    keyTag: string,
    carSolid: boolean,
    minY: number,
    maxY: number
  ) => {
    if (!api.registerWalkBox) return null;
    const b = api.registerWalkBox(cx, cz, rotY, hx, hz, keyTag, carSolid, false, minY, maxY);
    return b;
  };

  const concreteSepMat = new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.90 });
  const emergencyRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const woodHazardGeo = new THREE.BoxGeometry(0.95, 0.85, 0.95);
  woodHazardGeo.translate(0, 0.425, 0);

  const oilSpot = tunnelSys ? tunnelSys.oilSlickSpot : (() => {
    const f = sampleFrameAtU(0.425);
    return { x: f.x + f.rx * 8.4, y: f.y, z: f.z + f.rz * 8.4 };
  })();
  const oilMesh = new THREE.Mesh(
    new THREE.CircleGeometry(3.4, 20),
    new THREE.MeshStandardMaterial({ color: 0x090b0f, roughness: 0.08, metalness: 0.72, transparent: true, opacity: 0.88 })
  );
  oilMesh.rotation.x = -Math.PI / 2;
  oilMesh.position.set(oilSpot.x, oilSpot.y + 0.05, oilSpot.z);
  tunGrp.add(oilMesh);

  // Emergency wall-mounted strobe beacons attached cleanly to portal piers & cavern wall (zero floating mid-air spheres!)
  const redBeaconLights: Array<{ mesh: any; mat: any; phase: number }> = [];
  const mountBeacon = (bx: number, by: number, bz: number, phase: number) => {
    const mat = emergencyRedMat.clone();
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), mat);
    lamp.position.set(bx, by, bz);
    lamp.userData.keepBright = true;
    tunGrp.add(lamp);
    redBeaconLights.push({ mesh: lamp, mat, phase });
  };
  if (tunnelSys) {
    mountBeacon(tunnelSys.entryPortal.x - tunnelSys.entryPortal.rx * 4.5, tunnelSys.entryPortal.y + 4.9, tunnelSys.entryPortal.z - tunnelSys.entryPortal.rz * 4.5, 0.2);
    mountBeacon(tunnelSys.cavernHubCenter.x + 8.3, tunnelSys.cavernHubCenter.y + 3.8, tunnelSys.cavernHubCenter.z, 2.3);
    const midP = sampleChaseP(0.55);
    mountBeacon(midP.x + midP.rx * 4.6, midP.y + 3.5, midP.z + midP.rz * 4.6, 4.1);
    mountBeacon(tunnelSys.exitPortal.x + tunnelSys.exitPortal.rx * 4.5, tunnelSys.exitPortal.y + 4.9, tunnelSys.exitPortal.z + tunnelSys.exitPortal.rz * 4.5, 5.8);
  } else {
    for (const bu of [0.364, 0.42, 0.48, 0.535]) {
      const bf = sampleFrameAtU(bu);
      mountBeacon(bf.x + bf.rx * 4.5, bf.y + 3.6, bf.z + bf.rz * 4.5, bu * 18);
    }
  }

  // Colonial Ammunition Depot Crates & Bonus Pistol Ammo at Dead-End Spurs (Sektor 3)
  if (tunnelSys && api.activeSectorInteractables) {
    tunnelSys.deadEndSpots.forEach((ds, di) => {
      let taken = false;
      const tx = -Math.sin(ds.heading);
      const tz = -Math.cos(ds.heading);
      const rx = Math.cos(ds.heading);
      const rz = -Math.sin(ds.heading);
      // Place concrete barrier collider right at deadGrp and spawn depot props 3.6m cleanly in front of it
      const barBox = registerBoxSafe(
        ds.x - tx * 0.9,
        ds.z - tz * 0.9,
        ds.heading,
        4.0,
        0.72,
        `tunnel-deadend-bar-${di}`,
        true,
        ds.y - 0.5,
        ds.y + 3.4
      );
      if (barBox) staticBoxes.push(barBox);

      const frontX = ds.x - tx * 3.6;
      const frontZ = ds.z - tz * 3.6;
      if (api.createCardboardBox && api.createGlbBarrel) {
        const cx = frontX - rx * 1.4;
        const cz = frontZ - rz * 1.4;
        const cy = sampleRoadTopY(cx, cz, ds.y);
        const crate = api.createCardboardBox(di + 3);
        crate.position.set(cx, cy, cz);
        crate.rotation.y = ds.heading;
        tunGrp.add(crate);
        const crateBox = registerBoxSafe(cx, cz, ds.heading, 0.36, 0.36, `tunnel-deadend-crate-${di}`, true, cy - 0.5, cy + 1.4);
        if (crateBox) staticBoxes.push(crateBox);

        const bx = frontX + rx * 1.5;
        const bz = frontZ + rz * 1.5;
        const by = sampleRoadTopY(bx, bz, ds.y);
        const barrel = api.createGlbBarrel('metal', 0.84);
        barrel.position.set(bx, by, bz);
        tunGrp.add(barrel);
        const barrelBox = registerBoxSafe(bx, bz, 0, 0.36, 0.36, `tunnel-deadend-barrel-${di}`, true, by - 0.5, by + 1.4);
        if (barrelBox) staticBoxes.push(barrelBox);
      }
      const ax = frontX - tx * 0.4;
      const az = frontZ - tz * 0.4;
      const ay = sampleRoadTopY(ax, az, ds.y);
      const ammoMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.20, 0.24),
        new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.55, metalness: 0.35 })
      );
      ammoMesh.position.set(ax, ay + 0.10, az);
      const aura = api.createItemAura({ radius: 0.38, height: 1.15 });
      aura.position.set(ax, ay + 0.01, az);
      tunGrp.add(ammoMesh, aura);
      api.activeSectorInteractables.push({
        id: `tunnel-deadend-ammo-${di}`,
        label: '🔫 Ambil Peti Amunisi Kolonial (+6 Peluru Pistol)',
        x: ax,
        z: az,
        radius: 3.2,
        canInteract: () => !taken,
        onInteract: () => {
          taken = true;
          ammoMesh.visible = false;
          aura.visible = false;
          const s = api.getStory();
          s.pistolAmmo = (s.pistolAmmo || 0) + 6;
          api.sound.playCheckpointChime();
          api.showToast(`🔫 +6 Peluru Pistol dari Gudang Amunisi Kolonial! Total: ${s.pistolAmmo}`);
          api.updateStoryUI();
        }
      });
    });
  }

  // --- 2. Build Rusted Villain Sedan Car ---
  const villainCar = new THREE.Group();
  const rustPaintMat = new THREE.MeshStandardMaterial({ color: 0x5c3627, roughness: 0.78, metalness: 0.38 });
  const rustAccentMat = new THREE.MeshStandardMaterial({ color: 0x3b2a22, roughness: 0.88, metalness: 0.32 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.62, metalness: 0.68 });
  const vGlassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.8 });
  const vHeadMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const vTailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.64, 4.32), rustPaintMat);
  chassis.position.set(0, 0.62, 0);
  villainCar.add(chassis);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.56, 2.08), rustPaintMat);
  cabin.position.set(0, 1.18, 0.16);
  villainCar.add(cabin);
  const windshieldPane = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.44, 0.10), vGlassMat);
  windshieldPane.position.set(0, 1.16, -0.84);
  windshieldPane.rotation.x = 0.32;
  villainCar.add(windshieldPane);
  const rearPane = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.42, 0.10), vGlassMat);
  rearPane.position.set(0, 1.16, 1.18);
  rearPane.rotation.x = -0.34;
  villainCar.add(rearPane);
  const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.32, 0.16), darkMetalMat);
  frontGrille.position.set(0, 0.58, -2.18);
  villainCar.add(frontGrille);
  const rearBumperBar = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.20, 0.24), rustAccentMat);
  rearBumperBar.position.set(0, 0.46, 2.20);
  villainCar.add(rearBumperBar);

  for (const sx of [-0.66, 0.66]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), vHeadMat);
    hl.position.set(sx, 0.62, -2.17);
    hl.userData.keepBright = true;
    villainCar.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.15, 0.08), vTailMat);
    tl.position.set(sx, 0.68, 2.17);
    tl.userData.keepBright = true;
    villainCar.add(tl);
  }
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14);
  wheelGeo.rotateZ(Math.PI * 0.5);
  for (const [wx, wz] of [[-0.96, -1.36], [0.96, -1.36], [-0.96, 1.36], [0.96, 1.36]]) {
    const w = new THREE.Mesh(wheelGeo, darkMetalMat);
    w.position.set(wx, 0.36, wz);
    villainCar.add(w);
  }
  // Hood smoke emitter box when wrecked
  const wreckSmoke = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.48 })
  );
  wreckSmoke.position.set(0, 1.25, -1.55);
  wreckSmoke.visible = false;
  villainCar.add(wreckSmoke);
  tunGrp.add(villainCar);

  // --- 3. Chase Hazards (Dropped Drums/Crates) & Collapse Falling Boulders ---
  interface TunnelHazard {
    mesh: any;
    x: number;
    y: number;
    baseY: number;
    z: number;
    hit: boolean;
    isBarrel?: boolean;
    radius: number;
    vx: number;
    vz: number;
    tipAngle: number;
    tipTarget: number;
    fallY?: number;
    restY?: number;
    vy?: number;
    walkBox?: any;
  }
  const droppedHazards: TunnelHazard[] = [];
  const fallingRocks: TunnelHazard[] = [];

  const spawnDroppedHazard = (x: number, y: number, z: number, heading: number, isBarrel: boolean) => {
    const surfY = sampleRoadTopY(x, z, y);
    const radius = isBarrel ? 0.38 : 0.54;
    const m = isBarrel && api.createGlbBarrel
      ? api.createGlbBarrel('oil', 0.90)
      : new THREE.Mesh(woodHazardGeo, api.mats.woodCrateMat || concreteSepMat);
    m.position.set(x, surfY, z);
    m.rotation.y = heading + (Math.random() - 0.5) * 0.8;
    tunGrp.add(m);
    // Solid for on-foot player via walkBox (carSolid=false so car physically knocks & separates prop smoothly without wall-reversing)
    const walkBox = registerBoxSafe(x, z, m.rotation.y, radius, radius, 'tunnel-hazard-walk', false, surfY - 0.5, surfY + 1.5);
    droppedHazards.push({
      mesh: m,
      x,
      y: surfY,
      baseY: surfY,
      z,
      hit: false,
      isBarrel,
      radius,
      vx: 0,
      vz: 0,
      tipAngle: 0,
      tipTarget: 0,
      walkBox
    });
  };

  const spawnFallingRock = (pChase: number, lat: number) => {
    const f = sampleChaseP(pChase);
    const rx = f.x + f.rx * lat;
    const rz = f.z + f.rz * lat;
    const radius = 0.88 + Math.random() * 0.38;
    const surfY = sampleRoadTopY(rx, rz, f.y);
    const restY = surfY + radius * 0.72;
    const m = new THREE.Mesh(
      new THREE.DodecahedronGeometry(radius, 0),
      api.mats.rockMat || concreteSepMat
    );
    m.position.set(rx, f.y + 6.5, rz);
    tunGrp.add(m);
    const walkBox = registerBoxSafe(rx, rz, 0, radius * 0.78, radius * 0.78, 'tunnel-rock', true, surfY - 0.5, surfY + 2.5);
    if (walkBox) walkBox.enabled = false;
    fallingRocks.push({
      mesh: m,
      x: rx,
      y: surfY,
      baseY: surfY,
      z: rz,
      hit: false,
      radius,
      vx: 0,
      vz: 0,
      tipAngle: 0,
      tipTarget: 0,
      fallY: f.y + 6.5,
      restY,
      vy: -8.5,
      walkBox
    });
  };

  const clearDynamicHazards = () => {
    for (let i = droppedHazards.length - 1; i >= 0; i--) {
      if (droppedHazards[i].walkBox) droppedHazards[i].walkBox.enabled = false;
      tunGrp.remove(droppedHazards[i].mesh);
    }
    droppedHazards.length = 0;
    for (let i = fallingRocks.length - 1; i >= 0; i--) {
      if (fallingRocks[i].walkBox) fallingRocks[i].walkBox.enabled = false;
      tunGrp.remove(fallingRocks[i].mesh);
    }
    fallingRocks.length = 0;
  };

  // --- 4. State Machine ---
  type TunnelPhase = 'approach' | 'intro' | 'chase' | 'duel' | 'collapse' | 'retry_wait' | 'done';
  let phase: TunnelPhase = story.stage4TunnelEscaped ? 'done' : (story.stage4ChaseWon && story.hasPistol ? 'collapse' : (story.stage4ChaseWon ? 'duel' : 'approach'));
  let phaseTimer = 0;
  let villainP = story.stage4ChaseWon ? 0.72 : 0.04;
  let villainLat = 0;
  let villainHP = story.stage4ChaseWon ? 0 : 100;
  let ramCooldown = 0;
  let dropCooldown = 1.4;
  let oilWarnCooldown = 0;
  let collapseTimer = 34.0;
  let rockSpawnCooldown = 0.4;
  let introLineStep = 0;
  let retryTargetPhase: 'chase' | 'collapse' = 'chase';
  let duelVillainSpawned = false;
  let clock = 0;

  const sound = api.getSound?.();

  const villainWalkBox = registerBoxSafe(0, 0, 0, 1.05, 2.25, 'tunnel-villain-car', true, -999, -998);
  if (villainWalkBox) villainWalkBox.enabled = false;

  const positionVillainCarAt = (p01: number, lat: number, tiltZ = 0, yawTwist = 0) => {
    const f = sampleChaseP(p01);
    const vx = f.x + f.rx * lat;
    const vz = f.z + f.rz * lat;
    const surfY = sampleRoadTopY(vx, vz, f.y);
    const yaw = f.heading + yawTwist;
    villainCar.position.set(vx, surfY, vz);
    villainCar.rotation.set(0, yaw, tiltZ);
    if (villainWalkBox) {
      villainWalkBox.cx = vx;
      villainWalkBox.cz = vz;
      villainWalkBox.cos = Math.cos(yaw);
      villainWalkBox.sin = Math.sin(yaw);
      villainWalkBox.minY = surfY - 0.5;
      villainWalkBox.maxY = surfY + 2.0;
      villainWalkBox.enabled = villainCar.visible && (phase === 'duel' || phase === 'collapse');
    }
    return f;
  };

  if (phase === 'done') {
    villainCar.visible = false;
    api.setTunnelChaseHud?.(null);
  } else {
    positionVillainCarAt(villainP, villainLat);
    wreckSmoke.visible = story.stage4ChaseWon;
  }

  const resetForLocalRetry = (target: 'chase' | 'collapse') => {
    clearDynamicHazards();
    api.clearActiveZombies?.();
    api.setCutsceneOverlay?.(false);
    duelVillainSpawned = false;
    if (target === 'chase') {
      story.stage4ChaseWon = false;
      story.stage4VillainDefeated = false;
      villainHP = 100;
      villainP = 0.05;
      villainLat = 0;
      villainCar.visible = true;
      wreckSmoke.visible = false;
      positionVillainCarAt(villainP, 0);
      api.forceEnterCar?.();
      api.placeCarAtBranchU?.(4, 0.352);
      phase = 'chase';
      dropCooldown = 1.5;
      api.showToast('🔄 Mengulang pengejaran dari Portal ANNO 1938!');
      api.showSubtitle('Pengemudi', '"Jangan sampai dia lolos keluar labirin! Pakai jalur bypass, spiral, atau crossover untuk memotongnya!"', null, 4.8);
    } else {
      collapseTimer = 34.0;
      rockSpawnCooldown = 0.3;
      villainCar.visible = true;
      wreckSmoke.visible = true;
      positionVillainCarAt(0.72, -2.1, 0.08, 0.65);
      api.forceEnterCar?.();
      const cp = sampleChaseP(0.68);
      api.setCarPhysicsTransform?.(cp.x, cp.y + 0.04, cp.z, cp.heading, 8.0);
      phase = 'collapse';
      api.showToast('🔄 Mengulang pelarian runtuhan terowongan!');
      api.showSubtitle('Pengemudi', '"Cepat injak gas melewati Akuaduk & Canyon Loop menuju Portal Keluar!"', null, 4.2);
    }
    api.updateStoryUI();
  };

  const spawnDuelHumanVillain = () => {
    if (duelVillainSpawned) return;
    duelVillainSpawned = true;
    const vf = positionVillainCarAt(Math.min(0.90, Math.max(0.10, villainP)), -1.8, 0.09, 0.68);
    wreckSmoke.visible = true;
    const sx = vf.x + vf.rx * 1.4 - vf.tx * 2.5;
    const sz = vf.z + vf.rz * 1.4 - vf.tz * 2.5;
    api.spawnZombie?.(sx, sz, vf.heading + Math.PI, {
      variant: 'human-villain',
      hp: 135,
      speedMult: 1.0,
      aggroRange: 38,
      dropPickup: {
        id: 'stage4-walkie-pistol',
        kind: 'walkie-pistol',
        label: '📻 Walkie-Talkie & 🔫 Pistol [4]'
      }
    });
    api.showToast('🔧 Mobil penjahat hancur! Penjahat bersenjata keluar dari rongsokan!');
    api.showSubtitle('Penjahat Terowongan', '"BERANI SEKALI KAU MENABRAK MOBILKU! Turun sini, kubuat remuk kepalamu pakai kunci pipa ini!"', null, 5.4);
    api.updateStoryUI();
  };

  const update = (dt: number) => {
    clock += dt;
    for (let i = 0; i < redBeaconLights.length; i++) {
      const rb = redBeaconLights[i];
      const pulse = phase === 'collapse'
        ? (0.4 + 0.6 * Math.abs(Math.sin(clock * 11 + rb.phase)))
        : (0.25 + 0.75 * Math.max(0, Math.sin(clock * 4.5 + rb.phase)));
      rb.mat.color.setRGB(pulse, 0.08 * pulse, 0.08 * pulse);
    }

    if (phase === 'done') return;

    const car = api.getCarState?.() || { x: 0, y: 0, z: 0, heading: 0, speed: 0, onFoot: false };
    const refX = car.onFoot ? (api.playerPos?.().x ?? car.x) : car.x;
    const refY = car.onFoot ? (api.playerPos?.().y ?? car.y) : car.y;
    const refZ = car.onFoot ? (api.playerPos?.().z ?? car.z) : car.z;
    const playerU = findCarU(refX, refZ);
    const playerChaseP = findCarChaseP(refX, refY, refZ);
    const exitPos = tunnelSys ? tunnelSys.exitPortal : sampleFrameAtU(0.542);

    if (ramCooldown > 0) ramCooldown = Math.max(0, ramCooldown - dt);
    if (oilWarnCooldown > 0) oilWarnCooldown = Math.max(0, oilWarnCooldown - dt);

    if (phase === 'approach') {
      api.setTunnelChaseHud?.(null);
      if ((playerU >= 0.340 && playerU <= 0.56) || (tunnelSys && tunnelSys.evaluatePoint(refX, refZ, refY, 0.8)?.inTunnel)) {
        if (story.stage4IntroDone) {
          phase = 'chase';
          villainP = 0.05;
          villainHP = 100;
        } else {
          phase = 'intro';
          phaseTimer = 0;
          introLineStep = 0;
          api.setCutsceneOverlay?.(true);
          if (!car.onFoot) api.placeCarAtBranchU?.(4, 0.352);
          villainP = 0.03;
          positionVillainCarAt(villainP, 0);
          sound?.playHorrorSting?.();
        }
      }
      return;
    }

    if (phase === 'intro') {
      phaseTimer += dt;
      // Hold player car smoothly at tunnel mouth during brief intro cutscene
      if (!car.onFoot) api.placeCarAtBranchU?.(4, 0.352);
      if (introLineStep === 0) {
        introLineStep = 1;
        api.showSubtitle('Transmisi Radio Penjahat (Depan)', '"...Raka sudah kita ikat aman. Tidak lama lagi kita habisi dia di Pabrik Kayu Tua..."', null, 3.0);
      } else if (phaseTimer >= 2.3 && introLineStep === 1) {
        introLineStep = 2;
        sound?.playHorrorSting?.();
        api.showSubtitle('Penjahat Terowongan', '"APA?! Ada sorot lampu mobil mengikuti di belakang! MASUK LABIRIN 2,5 KM, TANCAP GAS!"', null, 3.2);
      }
      if (phaseTimer >= 4.2) {
        story.stage4IntroDone = true;
        phase = 'chase';
        phaseTimer = 0;
        villainP = 0.05;
        villainHP = 100;
        dropCooldown = 1.4;
        api.setCutsceneOverlay?.(false);
        api.setTunnelChaseHud?.({
          visible: true,
          phase: 'chase',
          title: 'KEJAR & HANCURKAN MOBIL PENJAHAT',
          hpFrac: 1,
          distLeft: Math.max(0, (1 - playerChaseP) * chaseLengthM)
        });
        api.updateStoryUI();
      }
      return;
    }

    if (phase === 'chase') {
      // Advance villain car smoothly along the 2.5km main chase labyrinth spline
      const villainSpeedMps = 20.5 + (1 - villainHP / 100) * 3.5;
      villainP += (villainSpeedMps * dt) / Math.max(400, chaseLengthM);
      villainLat = Math.sin(clock * 1.45) * 1.95;
      const vf = positionVillainCarAt(villainP, villainLat);

      const distLeft = Math.max(0, (1 - playerChaseP) * chaseLengthM);
      api.setTunnelChaseHud?.({
        visible: true,
        phase: 'chase',
        title: 'KEJAR & HANCURKAN MOBIL PENJAHAT',
        hpFrac: Math.max(0, villainHP / 100),
        distLeft
      });

      // Drop barrels / crates behind villain
      dropCooldown -= dt;
      if (dropCooldown <= 0 && villainP < 0.94) {
        dropCooldown = 2.45 + Math.random() * 1.0;
        spawnDroppedHazard(
          vf.x + vf.rx * villainLat - vf.tx * 2.8,
          vf.y,
          vf.z + vf.rz * villainLat - vf.tz * 2.8,
          vf.heading,
          Math.random() < 0.55
        );
      }

      // Check oil bay slip & barrier hazards
      if (!car.onFoot && Math.hypot(car.x - oilSpot.x, car.z - oilSpot.z) < 3.6 && Math.abs(car.y - oilSpot.y) < 3.5 && oilWarnCooldown <= 0) {
        oilWarnCooldown = 2.0;
        api.nudgeCarSpeed?.(-3.8, 0.045);
        api.showToast('🛢️ Lantai berminyak & Gudang Amunisi Buntu! Cepat mundur!');
      }

      // Update dynamic dropped hazards (car bumper push + solid on-foot walkBox + never sink below asphalt)
      const carFwdX = -Math.sin(car.heading);
      const carFwdZ = -Math.cos(car.heading);
      const carBodyFwd = [-0.95, 0.05, 1.05, 2.05];
      let carPushX = 0;
      let carPushZ = 0;
      for (let hi = droppedHazards.length - 1; hi >= 0; hi--) {
        const hz = droppedHazards[hi];
        if (Math.abs(hz.vx) > 0.02 || Math.abs(hz.vz) > 0.02) {
          hz.x += hz.vx * dt;
          hz.z += hz.vz * dt;
          const damp = Math.exp(-5.0 * dt);
          hz.vx *= damp;
          hz.vz *= damp;
          if (tunnelSys) {
            const ev = tunnelSys.evaluatePoint(hz.x, hz.z, hz.baseY, hz.radius + 0.08);
            if (ev?.inTunnel) {
              if (ev.hitWall) {
                hz.x += ev.pushX;
                hz.z += ev.pushZ;
                hz.vx *= -0.35;
                hz.vz *= -0.35;
              }
              hz.baseY = ev.floorY + 0.06;
            }
          }
        }

        if (!car.onFoot && Math.abs(hz.baseY - car.y) < 2.2) {
          const minSep = 0.94 + hz.radius;
          let bestD = Infinity;
          let bestBx = car.x;
          let bestBz = car.z;
          for (let bi = 0; bi < carBodyFwd.length; bi++) {
            const bx = car.x + carFwdX * carBodyFwd[bi];
            const bz = car.z + carFwdZ * carBodyFwd[bi];
            const bd = Math.hypot(hz.x - bx, hz.z - bz);
            if (bd < bestD) { bestD = bd; bestBx = bx; bestBz = bz; }
          }
          if (bestD < minSep) {
            let nx = bestD > 0.001 ? (hz.x - bestBx) / bestD : carFwdX;
            let nz = bestD > 0.001 ? (hz.z - bestBz) / bestD : carFwdZ;
            const sep = minSep - bestD + 0.06;
            hz.x += nx * sep;
            hz.z += nz * sep;
            if (tunnelSys) {
              const ev = tunnelSys.evaluatePoint(hz.x, hz.z, hz.baseY, hz.radius + 0.08);
              if (ev?.inTunnel) {
                if (ev.hitWall) {
                  hz.x += ev.pushX;
                  hz.z += ev.pushZ;
                  // If trapped against tunnel wall, push car away from hazard so car never clips through
                  const remD = Math.hypot(hz.x - bestBx, hz.z - bestBz);
                  if (remD < minSep && remD > 0.001) {
                    const pBack = minSep - remD;
                    carPushX -= ((hz.x - bestBx) / remD) * pBack;
                    carPushZ -= ((hz.z - bestBz) / remD) * pBack;
                  }
                }
                hz.baseY = ev.floorY + 0.06;
              }
            }
            const impactSpd = Math.max(4.5, Math.abs(car.speed) * 0.85);
            const sideBias = ((hz.x - car.x) * Math.cos(car.heading) - (hz.z - car.z) * Math.sin(car.heading)) >= 0 ? 1 : -1;
            hz.vx = nx * impactSpd + Math.cos(car.heading) * sideBias * 2.4;
            hz.vz = nz * impactSpd - Math.sin(car.heading) * sideBias * 2.4;
            hz.tipTarget = Math.PI * 0.45;
            if (!hz.hit) {
              hz.hit = true;
              api.nudgeCarSpeed?.(-6.5, 0.075);
              sound?.playCrash?.(0.65);
              api.showToast('💥 Menabrak drum/peti rintangan! Gunakan crossover & bypass!');
            }
          }
        }

        if (hz.tipAngle < hz.tipTarget) {
          hz.tipAngle = Math.min(hz.tipTarget, hz.tipAngle + dt * 5.2);
          hz.mesh.rotation.z = hz.tipAngle;
        }
        hz.y = hz.baseY;
        hz.mesh.position.set(
          hz.x,
          hz.baseY + Math.sin(hz.tipAngle) * (hz.isBarrel ? 0.28 : 0.36),
          hz.z
        );
        if (hz.walkBox) {
          hz.walkBox.cx = hz.x;
          hz.walkBox.cz = hz.z;
          hz.walkBox.minY = hz.baseY - 0.5;
          hz.walkBox.maxY = hz.baseY + 1.5;
        }
      }
      if (!car.onFoot && (carPushX !== 0 || carPushZ !== 0)) {
        api.setCarPhysicsTransform?.(car.x + carPushX, car.y, car.z + carPushZ, car.heading, car.speed * 0.72);
      }

      // Check ramming / cornering collision with villain car + solid car-to-car separation
      const vDist = Math.hypot(villainCar.position.x - car.x, villainCar.position.z - car.z);
      if (!car.onFoot && vDist < 4.5 && Math.abs(villainCar.position.y - car.y) < 3.2) {
        if (ramCooldown <= 0) {
          const relDmg = Math.max(24, Math.min(44, Math.abs(car.speed) * 1.45));
          villainHP = Math.max(0, villainHP - relDmg);
          ramCooldown = 0.50;
          sound?.playCrash?.(0.88);
          api.nudgeCarSpeed?.(-4.2, 0.095);
          villainP += 0.008;
          if (villainHP > 0) {
            api.showToast(`💥 TABRAKAN TELAK! Kondisi Mobil Penjahat: ${Math.round(villainHP)}%`);
          }
        }
        if (vDist < 3.75 && vDist > 0.01) {
          const sepNx = (car.x - villainCar.position.x) / vDist;
          const sepNz = (car.z - villainCar.position.z) / vDist;
          api.setCarPhysicsTransform?.(
            villainCar.position.x + sepNx * 3.78,
            car.y,
            villainCar.position.z + sepNz * 3.78,
            car.heading,
            car.speed * 0.78
          );
          villainP += 0.004;
        }
      }

      if (villainHP <= 0) {
        story.stage4ChaseWon = true;
        phase = 'duel';
        phaseTimer = 0;
        positionVillainCarAt(Math.min(0.90, Math.max(0.10, villainP)), -1.8, 0.09, 0.68);
        api.setTunnelChaseHud?.(null);
        spawnDuelHumanVillain();
        return;
      }

      if (villainP >= 0.992) {
        phase = 'retry_wait';
        phaseTimer = 0;
        retryTargetPhase = 'chase';
        api.setTunnelChaseHud?.(null);
        sound?.playTunnelExplosion?.();
        api.setDamageVignette?.(1.0);
        api.showSubtitle('Ledakan Mulut Keluar!', '"KABOOM!! Penjahat lolos keluar labirin & meledakkan gerbang! Mengulang kejaran dari Portal ANNO 1938..."', null, 3.0);
        return;
      }
      return;
    }

    if (phase === 'duel') {
      if (!duelVillainSpawned) {
        spawnDuelHumanVillain();
      }
      if (story.hasPistol && story.stage4HasWalkie) {
        phase = 'collapse';
        phaseTimer = 0;
        collapseTimer = 34.0;
        rockSpawnCooldown = 0.35;
        sound?.playTunnelExplosion?.();
        api.nudgeCarSpeed?.(0, 0.11);
        api.setTunnelChaseHud?.({
          visible: true,
          phase: 'collapse',
          title: 'TEROWONGAN RUNTUH — KABUR KELUAR!',
          hpFrac: 1,
          distLeft: Math.max(0, (1 - playerChaseP) * chaseLengthM),
          timerSec: collapseTimer
        });
      }
      return;
    }

    if (phase === 'collapse') {
      collapseTimer = Math.max(0, collapseTimer - dt);
      const distLeft = Math.hypot(exitPos.x - refX, exitPos.z - refZ);
      const routeLeft = Math.max(distLeft, (1 - playerChaseP) * chaseLengthM);
      api.setTunnelChaseHud?.({
        visible: true,
        phase: 'collapse',
        title: 'TEROWONGAN RUNTUH — KABUR KELUAR!',
        hpFrac: Math.max(0, collapseTimer / 34.0),
        distLeft: distLeft < 30 ? distLeft : routeLeft,
        timerSec: collapseTimer
      });

      rockSpawnCooldown -= dt;
      if (rockSpawnCooldown <= 0 && fallingRocks.length < 18) {
        rockSpawnCooldown = 0.65 + Math.random() * 0.45;
        const aheadP = Math.min(0.98, Math.max(0.05, playerChaseP + 0.025 + Math.random() * 0.045));
        spawnFallingRock(aheadP, (Math.random() - 0.5) * 6.2);
      }

      for (let ri = fallingRocks.length - 1; ri >= 0; ri--) {
        const rk = fallingRocks[ri];
        const restY = rk.restY ?? (rk.y + rk.radius * 0.72);
        if ((rk.fallY ?? restY) > restY + 0.04) {
          rk.vy = (rk.vy || -8.5) - 14.0 * dt;
          rk.fallY = Math.max(restY, (rk.fallY ?? restY) + rk.vy * dt);
          rk.mesh.position.y = rk.fallY;
          if (rk.walkBox && rk.fallY <= restY + 1.4) {
            rk.walkBox.enabled = true;
          }
          if (rk.fallY <= restY + 0.18 && Math.hypot(rk.x - refX, rk.z - refZ) < 28) {
            sound?.playCrash?.(0.35);
            api.nudgeCarSpeed?.(0, 0.045);
          }
        }
        if (!rk.hit && !car.onFoot && (rk.fallY ?? restY) <= restY + 1.8 && Math.hypot(rk.x - car.x, rk.z - car.z) < 1.85 + rk.radius * 0.45 && Math.abs(rk.y - car.y) < 3.5) {
          rk.hit = true;
          api.nudgeCarSpeed?.(-5.8, 0.08);
          sound?.playCrash?.(0.70);
          api.showToast('🪨 Terkena reruntuhan batu! Hindari & tancap gas!');
        }
      }

      const exitedPortal = (tunnelSys && distLeft < 14.0 && Math.abs(refY - exitPos.y) < 4.5) || playerU >= 0.544;
      if (exitedPortal) {
        story.stage4TunnelEscaped = true;
        phase = 'done';
        api.setTunnelChaseHud?.(null);
        api.sound.playCheckpointChime();
        api.updateStoryUI();
        if (onTunnelExited) onTunnelExited();
        return;
      }

      if (collapseTimer <= 0) {
        phase = 'retry_wait';
        phaseTimer = 0;
        retryTargetPhase = 'chase';
        api.setTunnelChaseHud?.(null);
        sound?.playTunnelExplosion?.();
        api.setDamageVignette?.(1.0);
        api.showSubtitle('Runtuhan Total!', '"KRAK—KABOOM! Atap terowongan ambruk menimpamu! Mengulang pengejaran terowongan..."', null, 2.8);
      }
      return;
    }

    if (phase === 'retry_wait') {
      phaseTimer += dt;
      if (phaseTimer >= 2.4) {
        api.setDamageVignette?.(0);
        resetForLocalRetry(retryTargetPhase);
      }
    }
  };

  return {
    update,
    dispose: () => {
      clearDynamicHazards();
      if (villainWalkBox) villainWalkBox.enabled = false;
      for (let i = 0; i < staticBoxes.length; i++) {
        if (staticBoxes[i]) staticBoxes[i].enabled = false;
      }
      api.setTunnelChaseHud?.(null);
      api.setCutsceneOverlay?.(false);
    }
  };
}
