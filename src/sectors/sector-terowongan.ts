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
  if (frames.length < 20) {
    return { update: () => {}, dispose: () => {} };
  }

  const sampleFrameAtU = (u: number): RoadFrame => {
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

  const findCarU = (x: number, z: number): number => {
    let bestI = 0;
    let bestD = Infinity;
    for (let i = 0; i < frames.length; i += 2) {
      const f = frames[i];
      const d = (f.x - x) * (f.x - x) + (f.z - z) * (f.z - z);
      if (d < bestD) { bestD = d; bestI = i; }
    }
    const lo = Math.max(0, bestI - 2);
    const hi = Math.min(frames.length - 1, bestI + 2);
    for (let i = lo; i <= hi; i++) {
      const f = frames[i];
      const d = (f.x - x) * (f.x - x) + (f.z - z) * (f.z - z);
      if (d < bestD) { bestD = d; bestI = i; }
    }
    return bestI / Math.max(1, frames.length - 1);
  };

  // --- 1. Tunnel Shortcut Signs, Separator Wall Colliders & Oil Maintenance Slick ---
  const tunGrp = new THREE.Group();
  sectorGrp.add(tunGrp);

  const concreteSepMat = new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.90 });
  const signPostMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.6 });
  const emergencyRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

  const makeTunnelSign = (u: number, lat: number, title: string, sub: string, bgHex = '#111827', borderHex = '#f59e0b', textHex = '#fde047') => {
    const f = sampleFrameAtU(u);
    const c = document.createElement('canvas');
    c.width = 384; c.height = 128;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, 384, 128);
      ctx.strokeStyle = borderHex;
      ctx.lineWidth = 6;
      ctx.strokeRect(5, 5, 374, 118);
      ctx.fillStyle = textHex;
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, 192, 56);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 19px sans-serif';
      ctx.fillText(sub, 192, 94);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 0.12), new THREE.MeshBasicMaterial({ map: tex }));
    board.position.set(f.x + f.rx * lat, f.y + 3.45, f.z + f.rz * lat);
    board.rotation.y = f.heading;
    board.userData.keepBright = true;
    tunGrp.add(board);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 6), signPostMat);
    post.position.set(f.x + f.rx * lat, f.y + 1.6, f.z + f.rz * lat);
    tunGrp.add(post);
  };

  makeTunnelSign(0.381, -4.4, '⬅ PINTAS SERVIS KIRI', 'JALUR SEMPIT • POTONG TIKUNGAN');
  makeTunnelSign(0.407, 4.4, '⚠ BAY PERAWATAN KANAN', 'BUNTU! OLI LICIN', '#291515', '#ef4444', '#fca5a5');
  makeTunnelSign(0.455, 4.4, '➡ PINTAS SERVIS KANAN', 'CEPAT KEJAR & TABRAK!');

  // Concrete pillars & car-solid separators inside shortcut islands so player can cleanly weave around them
  for (let i = 0; i < frames.length; i += 2) {
    const f = frames[i];
    if (f.u >= 0.399 && f.u <= 0.419) {
      const px = f.x + f.rx * (-5.35);
      const pz = f.z + f.rz * (-5.35);
      api.registerWalkBox(px, pz, f.heading, 0.65, 2.2, 'tun-sep-left', true, false);
    }
    if (f.u >= 0.473 && f.u <= 0.495) {
      const px = f.x + f.rx * 5.35;
      const pz = f.z + f.rz * 5.35;
      api.registerWalkBox(px, pz, f.heading, 0.65, 2.2, 'tun-sep-right', true, false);
    }
  }
  // Dead-end concrete barricade at end of maintenance bay (u = 0.438, lat = +8.6)
  const deadEndF = sampleFrameAtU(0.438);
  const deX = deadEndF.x + deadEndF.rx * 8.6;
  const deZ = deadEndF.z + deadEndF.rz * 8.6;
  const deadWall = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.2, 1.2), concreteSepMat);
  deadWall.position.set(deX, deadEndF.y + 1.5, deZ);
  deadWall.rotation.y = deadEndF.heading;
  tunGrp.add(deadWall);
  const deStripe = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.45, 1.28), beaconMat);
  deStripe.position.set(deX, deadEndF.y + 1.4, deZ);
  deStripe.rotation.y = deadEndF.heading;
  deStripe.userData.keepBright = true;
  tunGrp.add(deStripe);
  api.registerWalkBox(deX, deZ, deadEndF.heading, 3.5, 0.85, 'tun-deadend', true, false);

  // Slippery Oil Slick inside the dead-end maintenance bay
  const oilF = sampleFrameAtU(0.425);
  const oilX = oilF.x + oilF.rx * 8.4;
  const oilZ = oilF.z + oilF.rz * 8.4;
  const oilMesh = new THREE.Mesh(
    new THREE.CircleGeometry(3.2, 20),
    new THREE.MeshStandardMaterial({ color: 0x090b0f, roughness: 0.08, metalness: 0.72, transparent: true, opacity: 0.88 })
  );
  oilMesh.rotation.x = -Math.PI / 2;
  oilMesh.position.set(oilX, oilF.y + 0.05, oilZ);
  tunGrp.add(oilMesh);

  // Emergency strobe lamps at tunnel mouth (u = 0.365) and mid-bypass portals
  const redBeaconLights: Array<{ mesh: any; mat: any; phase: number }> = [];
  for (const bu of [0.364, 0.383, 0.457, 0.528]) {
    const bf = sampleFrameAtU(bu);
    const mat = emergencyRedMat.clone();
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), mat);
    lamp.position.set(bf.x, bf.y + 4.4, bf.z);
    lamp.userData.keepBright = true;
    tunGrp.add(lamp);
    redBeaconLights.push({ mesh: lamp, mat, phase: bu * 18 });
  }

  // Throwable spare crates/drums along mid-tunnel walls for the human duel
  if (api.createCardboardBox && api.createGlbBarrel) {
    for (let k = 0; k < 4; k++) {
      const pf = sampleFrameAtU(0.44 + k * 0.022);
      const side = k % 2 === 0 ? -3.4 : 3.4;
      const box = k % 2 === 0 ? api.createCardboardBox(k + 1) : api.createGlbBarrel('metal', 0.82);
      box.position.set(pf.x + pf.rx * side, pf.y, pf.z + pf.rz * side);
      box.userData.sectorTag = 'gardu';
      tunGrp.add(box);
    }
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
    z: number;
    hit: boolean;
    fallY?: number;
    vy?: number;
  }
  const droppedHazards: TunnelHazard[] = [];
  const fallingRocks: TunnelHazard[] = [];

  const spawnDroppedHazard = (x: number, y: number, z: number, heading: number, isBarrel: boolean) => {
    const m = isBarrel && api.createGlbBarrel
      ? api.createGlbBarrel('oil', 0.90)
      : new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.95), api.mats.woodCrateMat || concreteSepMat);
    m.position.set(x, y, z);
    m.rotation.y = heading + (Math.random() - 0.5) * 0.8;
    tunGrp.add(m);
    droppedHazards.push({ mesh: m, x, y, z, hit: false });
  };

  const spawnFallingRock = (u: number, lat: number) => {
    const f = sampleFrameAtU(u);
    const rx = f.x + f.rx * lat;
    const rz = f.z + f.rz * lat;
    const m = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.88 + Math.random() * 0.38, 0),
      api.mats.rockMat || concreteSepMat
    );
    m.position.set(rx, f.y + 6.5, rz);
    tunGrp.add(m);
    fallingRocks.push({ mesh: m, x: rx, y: f.y, z: rz, hit: false, fallY: f.y + 6.5, vy: -8.5 });
  };

  const clearDynamicHazards = () => {
    for (let i = droppedHazards.length - 1; i >= 0; i--) {
      tunGrp.remove(droppedHazards[i].mesh);
    }
    droppedHazards.length = 0;
    for (let i = fallingRocks.length - 1; i >= 0; i--) {
      tunGrp.remove(fallingRocks[i].mesh);
    }
    fallingRocks.length = 0;
  };

  // --- 4. State Machine ---
  type TunnelPhase = 'approach' | 'intro' | 'chase' | 'duel' | 'collapse' | 'retry_wait' | 'done';
  let phase: TunnelPhase = story.stage4TunnelEscaped ? 'done' : (story.stage4ChaseWon && story.hasPistol ? 'collapse' : (story.stage4ChaseWon ? 'duel' : 'approach'));
  let phaseTimer = 0;
  let villainU = story.stage4ChaseWon ? 0.505 : 0.366;
  let villainLat = 0;
  let villainHP = story.stage4ChaseWon ? 0 : 100;
  let ramCooldown = 0;
  let dropCooldown = 1.4;
  let oilWarnCooldown = 0;
  let collapseTimer = 17.0;
  let rockSpawnCooldown = 0.4;
  let introLineStep = 0;
  let retryTargetPhase: 'chase' | 'collapse' = 'chase';
  let duelVillainSpawned = false;
  let clock = 0;

  const sound = api.getSound?.();

  const positionVillainCarAt = (u: number, lat: number, tiltZ = 0, yawTwist = 0) => {
    const f = sampleFrameAtU(u);
    villainCar.position.set(f.x + f.rx * lat, f.y, f.z + f.rz * lat);
    villainCar.rotation.set(0, f.heading + yawTwist, tiltZ);
    return f;
  };

  if (phase === 'done') {
    villainCar.visible = false;
    api.setTunnelChaseHud?.(null);
  } else {
    positionVillainCarAt(villainU, villainLat);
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
      villainU = 0.376;
      villainLat = 0;
      villainCar.visible = true;
      wreckSmoke.visible = false;
      positionVillainCarAt(villainU, 0);
      api.forceEnterCar?.();
      api.placeCarAtBranchU?.(4, 0.348);
      phase = 'chase';
      dropCooldown = 1.5;
      api.showToast('🔄 Mengulang pengejaran dari mulut terowongan!');
      api.showSubtitle('Pengemudi', '"Kali ini jangan sampai dia lolos keluar terowongan! Pakai jalur pintas servis di sisi kiri atau kanan!"', null, 4.6);
    } else {
      collapseTimer = 17.5;
      rockSpawnCooldown = 0.3;
      villainCar.visible = true;
      wreckSmoke.visible = true;
      positionVillainCarAt(0.495, -2.1, 0.08, 0.65);
      api.forceEnterCar?.();
      api.placeCarAtBranchU?.(4, 0.455);
      phase = 'collapse';
      api.showToast('🔄 Mengulang pelarian runtuhan terowongan!');
      api.showSubtitle('Pengemudi', '"Cepat injak gas penuh menuju pintu keluar sebelum batu atap menutup jalan!"', null, 4.2);
    }
    api.updateStoryUI();
  };

  const spawnDuelHumanVillain = () => {
    if (duelVillainSpawned) return;
    duelVillainSpawned = true;
    const vf = positionVillainCarAt(Math.min(0.515, Math.max(0.395, villainU)), -1.8, 0.09, 0.68);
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
    const refZ = car.onFoot ? (api.playerPos?.().z ?? car.z) : car.z;
    const playerU = findCarU(refX, refZ);

    if (ramCooldown > 0) ramCooldown = Math.max(0, ramCooldown - dt);
    if (oilWarnCooldown > 0) oilWarnCooldown = Math.max(0, oilWarnCooldown - dt);

    if (phase === 'approach') {
      api.setTunnelChaseHud?.(null);
      if (playerU >= 0.340 && playerU <= 0.56) {
        if (story.stage4IntroDone) {
          phase = 'chase';
          villainU = 0.372;
          villainHP = 100;
        } else {
          phase = 'intro';
          phaseTimer = 0;
          introLineStep = 0;
          api.setCutsceneOverlay?.(true);
          if (!car.onFoot) api.placeCarAtBranchU?.(4, 0.342);
          villainU = 0.366;
          positionVillainCarAt(villainU, 0);
          sound?.playHorrorSting?.();
        }
      }
      return;
    }

    if (phase === 'intro') {
      phaseTimer += dt;
      // Hold player car smoothly at tunnel mouth during brief intro cutscene
      if (!car.onFoot) api.placeCarAtBranchU?.(4, 0.342);
      if (introLineStep === 0) {
        introLineStep = 1;
        api.showSubtitle('Transmisi Radio Penjahat (Depan)', '"...Raka sudah kita ikat aman. Tidak lama lagi kita habisi dia di Pabrik Kayu Tua..."', null, 3.0);
      } else if (phaseTimer >= 2.3 && introLineStep === 1) {
        introLineStep = 2;
        sound?.playHorrorSting?.();
        api.showSubtitle('Penjahat Terowongan', '"APA?! Ada sorot lampu mobil mengikuti di belakang! TANCAP GAS, HABISI DIA DI DALAM TEROWONGAN!"', null, 3.2);
      }
      if (phaseTimer >= 4.2) {
        story.stage4IntroDone = true;
        phase = 'chase';
        phaseTimer = 0;
        villainU = 0.374;
        villainHP = 100;
        dropCooldown = 1.4;
        api.setCutsceneOverlay?.(false);
        const exitF0 = sampleFrameAtU(0.542);
        api.setTunnelChaseHud?.({
          visible: true,
          phase: 'chase',
          title: 'KEJAR & HANCURKAN MOBIL PENJAHAT',
          hpFrac: 1,
          distLeft: Math.hypot(exitF0.x - car.x, exitF0.z - car.z)
        });
        api.updateStoryUI();
      }
      return;
    }

    if (phase === 'chase') {
      // Advance villain car along tunnel spline
      const villainSpeedMps = 19.5 + (1 - villainHP / 100) * 3.8;
      // Total tunnel length (u 0.34..0.55) ~ 430 m -> u/sec ~ speed / 2100
      const branchLenApprox = 2150;
      villainU += (villainSpeedMps * dt) / branchLenApprox;
      villainLat = Math.sin(clock * 1.45) * 2.05;
      const vf = positionVillainCarAt(villainU, villainLat);

      const exitF = sampleFrameAtU(0.542);
      const distLeft = Math.hypot(exitF.x - car.x, exitF.z - car.z);
      api.setTunnelChaseHud?.({
        visible: true,
        phase: 'chase',
        title: 'KEJAR & HANCURKAN MOBIL PENJAHAT',
        hpFrac: Math.max(0, villainHP / 100),
        distLeft
      });

      // Drop barrels / crates behind villain
      dropCooldown -= dt;
      if (dropCooldown <= 0 && villainU < 0.525) {
        dropCooldown = 2.35 + Math.random() * 0.9;
        spawnDroppedHazard(
          vf.x + vf.rx * villainLat - vf.tx * 2.8,
          vf.y,
          vf.z + vf.rz * villainLat - vf.tz * 2.8,
          vf.heading,
          Math.random() < 0.55
        );
      }

      // Check oil bay slip & barrier hazards
      if (!car.onFoot && Math.hypot(car.x - oilX, car.z - oilZ) < 3.4 && oilWarnCooldown <= 0) {
        oilWarnCooldown = 2.0;
        api.nudgeCarSpeed?.(-3.8, 0.045);
        api.showToast('🛢️ Lantai berminyak & jalan buntu! Cepat mundur keluar!');
      }

      for (let hi = droppedHazards.length - 1; hi >= 0; hi--) {
        const hz = droppedHazards[hi];
        if (!hz.hit && !car.onFoot && Math.hypot(hz.x - car.x, hz.z - car.z) < 2.25) {
          hz.hit = true;
          hz.mesh.position.y -= 0.15;
          hz.mesh.rotation.z = 0.7;
          api.nudgeCarSpeed?.(-6.5, 0.075);
          sound?.playCrash?.(0.65);
          api.showToast('💥 Menabrak drum rintangan! Gunakan lorong pintas servis!');
        }
      }

      // Check ramming / cornering collision with villain car
      const vDist = Math.hypot(villainCar.position.x - car.x, villainCar.position.z - car.z);
      if (!car.onFoot && vDist < 4.5 && ramCooldown <= 0) {
        const relDmg = Math.max(24, Math.min(44, Math.abs(car.speed) * 1.45));
        villainHP = Math.max(0, villainHP - relDmg);
        ramCooldown = 0.50;
        sound?.playCrash?.(0.88);
        api.nudgeCarSpeed?.(-4.2, 0.095);
        // Push villain ahead slightly on hit
        villainU += 0.003;
        if (villainHP > 0) {
          api.showToast(`💥 TABRAKAN TELAK! Kondisi Mobil Penjahat: ${Math.round(villainHP)}%`);
        }
      }

      if (villainHP <= 0) {
        story.stage4ChaseWon = true;
        phase = 'duel';
        phaseTimer = 0;
        api.setTunnelChaseHud?.(null);
        spawnDuelHumanVillain();
        return;
      }

      if (villainU >= 0.542) {
        phase = 'retry_wait';
        phaseTimer = 0;
        retryTargetPhase = 'chase';
        api.setTunnelChaseHud?.(null);
        sound?.playTunnelExplosion?.();
        api.setDamageVignette?.(1.0);
        api.showSubtitle('Ledakan Mulut Keluar!', '"KABOOM!! Penjahat lolos & meledakkan terowongan! Mengulang kejaran dari awal terowongan..."', null, 3.0);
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
        collapseTimer = 17.5;
        rockSpawnCooldown = 0.35;
        sound?.playTunnelExplosion?.();
        api.nudgeCarSpeed?.(0, 0.11);
        const exitF0 = sampleFrameAtU(0.545);
        api.setTunnelChaseHud?.({
          visible: true,
          phase: 'collapse',
          title: 'TEROWONGAN RUNTUH — KABUR KELUAR!',
          hpFrac: 1,
          distLeft: Math.hypot(exitF0.x - refX, exitF0.z - refZ),
          timerSec: collapseTimer
        });
      }
      return;
    }

    if (phase === 'collapse') {
      collapseTimer = Math.max(0, collapseTimer - dt);
      const exitF = sampleFrameAtU(0.545);
      const distLeft = Math.hypot(exitF.x - refX, exitF.z - refZ);
      api.setTunnelChaseHud?.({
        visible: true,
        phase: 'collapse',
        title: 'TEROWONGAN RUNTUH — KABUR KELUAR!',
        hpFrac: Math.max(0, collapseTimer / 17.5),
        distLeft,
        timerSec: collapseTimer
      });

      rockSpawnCooldown -= dt;
      if (rockSpawnCooldown <= 0 && fallingRocks.length < 18) {
        rockSpawnCooldown = 0.65 + Math.random() * 0.45;
        const aheadU = Math.min(0.535, Math.max(0.38, playerU + 0.012 + Math.random() * 0.025));
        spawnFallingRock(aheadU, (Math.random() - 0.5) * 6.2);
      }

      for (let ri = fallingRocks.length - 1; ri >= 0; ri--) {
        const rk = fallingRocks[ri];
        if ((rk.fallY ?? rk.y) > rk.y + 0.25) {
          rk.vy = (rk.vy || -8.5) - 14.0 * dt;
          rk.fallY = Math.max(rk.y + 0.2, (rk.fallY ?? rk.y) + rk.vy * dt);
          rk.mesh.position.y = rk.fallY;
          if (rk.fallY <= rk.y + 0.35 && Math.hypot(rk.x - refX, rk.z - refZ) < 28) {
            sound?.playCrash?.(0.35);
            api.nudgeCarSpeed?.(0, 0.045);
          }
        }
        if (!rk.hit && !car.onFoot && Math.hypot(rk.x - car.x, rk.z - car.z) < 2.1) {
          rk.hit = true;
          api.nudgeCarSpeed?.(-5.8, 0.08);
          sound?.playCrash?.(0.70);
          api.showToast('🪨 Terkena reruntuhan batu! Hindari & tancap gas!');
        }
      }

      if (playerU >= 0.544) {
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
      api.setTunnelChaseHud?.(null);
      api.setCutsceneOverlay?.(false);
    }
  };
}
