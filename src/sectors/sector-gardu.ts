import type { SectorApi } from '../types/sector';
import { buildTunnelSequence } from './sector-terowongan';

/**
 * Sektor 4 — Stage 4: Terowongan Maut & Gardu Listrik Timur
 * Builds Pak Dani's Substation Control Room, 34x30m Transformer Yard with
 * 3 electrified cable puddles, SUTET towers, ammo pickups, throwable crates,
 * Mutan Korslet hood-crack ambush on tunnel exit, and Power Surge finale.
 */
export function buildSector(api: SectorApi, sectorGrp: any) {
  const { THREE, EXPLORE_ANCHORS, expPt, exploreZones, activeSectorInteractables } = api;
  const gAnc = EXPLORE_ANCHORS.garduTimur;
  if (!gAnc) return { dispose: () => {} };

  const story = api.getStory();
  const sound = api.getSound?.();
  const { g: garduZoneGrp, rotY: gRot } = api.createZoneBase(gAnc, 28, sectorGrp);

  const concreteMat = api.mats.industrialConcreteMat;
  const ironMat = api.mats.ironRustMat;
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.56, metalness: 0.68 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.52, metalness: 0.62 });
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.78 });
  const redWarnMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const blueSurgeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  // --- 1. Main Control House ("RUANG KONTROL GARDU") + Pak Dani ---
  api.buildTownHouse(garduZoneGrp, 0, -14.5, 0, {
    w: 11.4,
    d: 7.4,
    h: 4.1,
    signTitle: 'RUANG KONTROL GARDU TIMUR',
    wallMat: api.mats.townWallCremaMat,
    accentHex: '#0284c7',
    lightHex: 0x38bdf8
  });

  const panelSwitchGrp = new THREE.Group();
  panelSwitchGrp.position.set(0, 0, -9.8);
  const swBox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.05, 0.75), darkMetalMat);
  swBox.position.y = 1.02;
  panelSwitchGrp.add(swBox);
  const swLeverPivot = new THREE.Group();
  swLeverPivot.position.set(0.32, 1.38, 0.42);
  const swLeverArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.12), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 }));
  swLeverArm.position.y = 0.24;
  swLeverPivot.add(swLeverArm);
  swLeverPivot.rotation.x = story.substationFixed ? 0.55 : -0.65;
  panelSwitchGrp.add(swLeverPivot);
  const swStatusBulbMat = new THREE.MeshBasicMaterial({ color: story.substationFixed ? 0x22c55e : 0xef4444 });
  const swStatusBulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), swStatusBulbMat);
  swStatusBulb.position.set(-0.35, 1.68, 0.42);
  swStatusBulb.userData.keepBright = true;
  panelSwitchGrp.add(swStatusBulb);
  panelSwitchGrp.add(api.createItemAura({ radius: 0.72, height: 2.0 }));
  garduZoneGrp.add(panelSwitchGrp);
  api.addWorldWallCollider(garduZoneGrp, 0, -9.8, gRot, 0.85, 0.48, 'gardu-switch');

  const swPt = expPt(garduZoneGrp, 0, 1.2, -9.0);
  const garduInteract = {
    id: 'fix-gardu-timur-panel',
    x: swPt.x,
    z: swPt.z,
    radius: 3.4,
    label: '⚡ Tarik Sakelar Utama Gardu Darurat [Stage 4]',
    canInteract: () => !story.substationFixed,
    onInteract: () => {}
  };
  activeSectorInteractables.push(garduInteract);

  // Pak Dani inside/beside control shack entrance
  const pakDaniPt = expPt(garduZoneGrp, -4.6, 0, -9.0);
  api.createVillagerNPC({
    id: 'pakDani',
    name: 'Pak Dani',
    role: 'Teknisi Gardu Listrik Timur',
    parentGroup: garduZoneGrp,
    lx: -4.6,
    ly: 0.15,
    lz: -9.0,
    rotY: 0.18,
    shirtHex: 0x0284c7,
    pantsHex: 0x1e293b,
    greeting: story.substationFixed
      ? '"Power Surge gardu berhasil menormalkan jalur timur dan memulihkan kelistrikan mobilmu! Cepat melaju ke Pabrik Kayu Tua 1928 (Stage 5)!"'
      : '"Bahaya! Kabel tegangan tinggi putus merembet ke genangan air halaman! Pancing Mutan Korslet melintasi genangan berlistrik atau tembak pakai Pistol [4], lalu tarik Sakelar Utama di sebelahku!"',
    tipText: 'Mutan Korslet kebal senjata besi saat tubuh birunya Overcharge. Pancing ke genangan kabel atau tembak dengan Pistol [4], lalu tarik Sakelar Utama.',
    destName: 'Gardu Induk Timur & Jalan Keluar Pabrik (Stage 5)',
    destX: pakDaniPt.x,
    destZ: pakDaniPt.z,
    sectorTag: 'gardu'
  });

  // --- 2. 34x30m Industrial Transformer Yard & 6 High-Voltage Transformers ---
  const yardBase = new THREE.Mesh(new THREE.BoxGeometry(34, 0.22, 30), concreteMat);
  yardBase.position.set(0, 0.08, 1.5);
  yardBase.receiveShadow = true;
  garduZoneGrp.add(yardBase);

  const surgeBeacons: Array<{ mat: any }> = [];
  for (const gx of [-9.0, 0.0, 9.0]) {
    for (const gz of [-2.0, 6.2]) {
      const tr = new THREE.Group();
      tr.position.set(gx, 0.16, gz);
      const tank = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.9, 2.4), ironMat);
      tank.position.y = 1.45;
      tr.add(tank);
      for (const fx of [-1.8, 1.8]) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.3, 1.8), darkMetalMat);
        fin.position.set(fx, 1.35, 0);
        tr.add(fin);
      }
      for (const bx of [-0.95, 0, 0.95]) {
        const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.21, 1.1, 8), copperMat);
        ins.position.set(bx, 3.4, 0);
        tr.add(ins);
        const capMat = (story.substationFixed ? blueSurgeMat : redWarnMat).clone();
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 6, 6), capMat);
        cap.position.set(bx, 4.02, 0);
        cap.userData.keepBright = true;
        tr.add(cap);
        surgeBeacons.push({ mat: capMat });
      }
      garduZoneGrp.add(tr);
      api.addWorldWallCollider(garduZoneGrp, gx, gz, gRot, 2.05, 1.45, 'gardu-trafo');
    }
  }

  // Steel Lattice SUTET Pylon Towers flanking the transformer yard
  for (const [sx, sz] of [[-14.5, -10.5], [14.5, -10.5]]) {
    const pylon = new THREE.Group();
    pylon.position.set(sx, 0, sz);
    for (const [lx, lz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 15.5, 6), darkMetalMat);
      leg.position.set(lx * 0.65, 7.75, lz * 0.65);
      pylon.add(leg);
    }
    const crossArm = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.26, 0.42), darkMetalMat);
    crossArm.position.y = 13.6;
    pylon.add(crossArm);
    const beaconM = (story.substationFixed ? blueSurgeMat : redWarnMat).clone();
    const topL = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), beaconM);
    topL.position.y = 15.7;
    topL.userData.keepBright = true;
    pylon.add(topL);
    surgeBeacons.push({ mat: beaconM });
    garduZoneGrp.add(pylon);
    api.addWorldWallCollider(garduZoneGrp, sx, sz, gRot, 1.3, 1.3, 'gardu-sutet');
  }

  // Yard perimeter fence walls (front opening at z = +16.5 for road entry)
  const buildYardFence = (lx: number, lz: number, hx: number, hz: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, 2.5, hz * 2), darkMetalMat);
    mesh.position.set(lx, 1.25, lz);
    garduZoneGrp.add(mesh);
    api.addWorldWallCollider(garduZoneGrp, lx, lz, gRot, hx, hz, 'gardu-fence');
  };
  buildYardFence(-16.8, 1.5, 0.35, 15.2);
  buildYardFence(16.8, 1.5, 0.35, 15.2);
  buildYardFence(-10.5, 16.5, 6.2, 0.35);
  buildYardFence(10.5, 16.5, 6.2, 0.35);

  // --- 3. Three Electrified Cable Puddles (Snapped HV Wires + Stun Zones) ---
  interface ShockPuddle {
    x: number;
    z: number;
    radius: number;
    ringMat: any;
    sparkOrb: any;
    active: boolean;
  }
  const shockPuddles: ShockPuddle[] = [];
  const puddleCoords: Array<[number, number]> = [
    [-4.6, 2.0],
    [4.6, 2.0],
    [0.0, 9.8]
  ];
  for (let pi = 0; pi < puddleCoords.length; pi++) {
    const [pxL, pzL] = puddleCoords[pi];
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(2.25, 18),
      api.mats.expPuddleMat || new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.85 })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(pxL, 0.21, pzL);
    garduZoneGrp.add(disc);

    const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: story.substationFixed ? 0 : 0.72, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 2.15, 22), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pxL, 0.23, pzL);
    ring.userData.keepBright = true;
    garduZoneGrp.add(ring);

    // Snapped high-voltage cable hanging down into the puddle
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 4.2, 6), wireMat);
    wire.position.set(pxL + 0.3, 2.2, pzL - 0.3);
    wire.rotation.set(0.28, 0, -0.18);
    garduZoneGrp.add(wire);

    const sparkOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
    sparkOrb.position.set(pxL, 0.42, pzL);
    sparkOrb.userData.keepBright = true;
    sparkOrb.visible = !story.substationFixed;
    garduZoneGrp.add(sparkOrb);

    const wp = expPt(garduZoneGrp, pxL, 0.2, pzL);
    shockPuddles.push({
      x: wp.x,
      z: wp.z,
      radius: 2.35,
      ringMat,
      sparkOrb,
      active: !story.substationFixed
    });
  }

  // --- 4. Throwable Wooden Crates + Pistol Ammo Pickups in the Yard ---
  if (api.createCardboardBox) {
    for (let ci = 0; ci < 4; ci++) {
      const [cx, cz] = [[-5.2, -5.5], [5.2, -5.5], [-4.8, 10.6], [4.8, 10.6]][ci];
      const crate = api.createCardboardBox(ci + 10);
      crate.position.set(cx, 0.20, cz);
      crate.userData.sectorTag = 'gardu';
      garduZoneGrp.add(crate);
    }
  }

  const ammoPickups: Array<{ mesh: any; taken: boolean }> = [];
  for (let ai = 0; ai < 2; ai++) {
    const [ax, az] = ai === 0 ? [3.2, -9.2] : [-12.2, 2.2];
    const ammoBox = new THREE.Group();
    ammoBox.position.set(ax, 0.24, az);
    const boxMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.22, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65, metalness: 0.35 })
    );
    boxMesh.position.y = 0.11;
    ammoBox.add(boxMesh);
    ammoBox.add(api.createItemAura({ radius: 0.45, height: 1.25 }));
    garduZoneGrp.add(ammoBox);

    const awp = expPt(garduZoneGrp, ax, 0.3, az);
    const itemEntry = { mesh: ammoBox, taken: false };
    ammoPickups.push(itemEntry);
    activeSectorInteractables.push({
      id: `gardu-ammo-${ai}`,
      x: awp.x,
      z: awp.z,
      radius: 2.5,
      label: '🔫 Ambil Kotak Peluru Pistol (+4)',
      canInteract: () => !itemEntry.taken,
      onInteract: () => {
        if (itemEntry.taken) return;
        itemEntry.taken = true;
        ammoBox.visible = false;
        story.pistolAmmo = (story.pistolAmmo || 0) + 4;
        api.sound.playUnlock();
        api.showToast(`🔫 +4 Peluru Pistol diambil! Total: ${story.pistolAmmo}`);
        api.updateStoryUI();
      }
    });
  }

  // Register substation explore zone & tunnel street lamps
  const gp = expPt(garduZoneGrp, 0, 0, 1.5);
  exploreZones.push({
    id: 'gardu-timur-zone',
    name: 'Gardu Induk Listrik Timur',
    group: garduZoneGrp,
    x: gp.x,
    y: gp.y,
    z: gp.z,
    radius: 24,
    peaceful: true,
    patPts: [],
    sectorTag: 'gardu'
  });
  api.buildStreetLampRow(sectorGrp, api.BRANCH_ROADS[4].frames, 0.56, 0.88, 12, 5.2);
  api.registerWarmLight(gp.x, gp.y + 4.5, gp.z, story.substationFixed ? 0x38bdf8 : 0xef4444, story.substationFixed ? 1.8 : 1.0, 34, 'gardu');

  // --- 5. Mutan Korslet Tunnel-Exit Ambush & Power Surge Switch Logic ---
  let korsletAmbushTriggered = story.substationFixed;
  let surgeCleanupTimer = -1;
  let playerShockCd = 0;
  let puddleCheckCd = 0;
  let yardClock = 0;

  const triggerMutanKorsletAmbush = () => {
    if (korsletAmbushTriggered || story.substationFixed) return;
    korsletAmbushTriggered = true;

    const car = api.getCarState?.() || { x: gp.x, y: gp.y, z: gp.z + 18, heading: 0, speed: 0, onFoot: false };
    const cosH = Math.cos(car.heading), sinH = Math.sin(car.heading);
    const fx = -sinH, fz = -cosH;

    // 1. Mutan Korslet slams onto car hood, cracks windshield & shorts car electrics!
    api.setWindshieldCracked?.(true);
    api.setCarElectricalDisabled?.(true);
    sound?.playWindshieldCrack?.();
    sound?.playElectricShock?.();
    api.nudgeCarSpeed?.(-10, 0.14);
    api.forceExitCar?.();

    // 2. Spawn Mutan Korslet boss + 1 guard mutant in the transformer yard
    const bossPt = expPt(garduZoneGrp, 0, 0, 5.5);
    const guardPt = expPt(garduZoneGrp, -6.5, 0, 8.5);
    api.spawnZombie?.(bossPt.x, bossPt.z, gRot + Math.PI, {
      variant: 'mutant-korslet',
      hp: 215,
      speedMult: 1.0,
      aggroRange: 58
    });
    api.spawnZombie?.(guardPt.x, guardPt.z, gRot + Math.PI, {
      variant: 'chained-armless',
      hp: 105,
      speedMult: 0.96,
      aggroRange: 48
    });

    // Drop a quick visual warning near tunnel exit / car hood
    const hoodX = car.x + fx * 3.0;
    const hoodZ = car.z + fz * 3.0;
    api.triggerShockStunAt?.(hoodX, hoodZ, 0.1, 0);
    api.showToast('⚡ BRAK! Mutan Korslet meretakkan kaca depan & melumpuhkan mesin mobil!');
    api.showSubtitle('Pengemudi', '"SIAL!! Mutan bermuatan listrik menghantam kap mobil! Mesin mati dan kaca retak — lari masuk Gardu Timur, pancing dia ke genangan kabel & tembak dengan Pistol [4]!"', null, 6.8);
    api.updateStoryUI();
  };

  garduInteract.onInteract = () => {
    if (story.substationFixed) {
      api.showToast('⚡ Power Surge Gardu Timur sudah menyala penuh!');
      return;
    }
    story.substationFixed = true;
    story.stage4CarDisabled = false;
    story.unlockedStage = Math.max(story.unlockedStage || 1, 5);
    swLeverPivot.rotation.x = 0.55;
    swStatusBulbMat.color.setHex(0x22c55e);

    // Illuminate all transformers & SUTET beacons with blue surge power
    surgeBeacons.forEach((b) => b.mat.color.setHex(0x38bdf8));
    shockPuddles.forEach((sp) => {
      sp.active = false;
      sp.ringMat.opacity = 0;
      sp.sparkOrb.visible = false;
    });

    // Power Surge electrocutes remaining mutants in the transformer yard & fixes car electrics
    sound?.playElectricShock?.();
    api.triggerShockStunAt?.(gp.x, gp.z, 65, 3.0);
    surgeCleanupTimer = 0.85;
    api.sound.playUnlock();
    api.setCarElectricalDisabled?.(false);
    api.showToast('⚡ POWER SURGE! Listrik Gardu menyala — sisa mutan tersetrum & Stage 5 terbuka!');
    api.showSubtitle('Pak Dani & Pengemudi', '"BZZZTT—!! Arus balik gardu menghanguskan sisa mutan di halaman! Kelistrikan mobilmu sudah kembali — cepat menuju Pabrik Kayu Tua 1928 (Stage 5)!"', null, 6.6);
    api.updateStoryUI();
  };

  // Mount Part 1: Terowongan Maut chase sequence
  const tunnelCtrl = buildTunnelSequence(api, sectorGrp, triggerMutanKorsletAmbush);

  // If player jumped directly into Gardu Timur yard after escaping tunnel (e.g. Dev or checkpoint) without triggering ambush yet:
  api.setIndoorHooks({
    update: (dt: number) => {
      yardClock += dt;
      tunnelCtrl.update(dt);

      if (surgeCleanupTimer > 0) {
        surgeCleanupTimer -= dt;
        if (surgeCleanupTimer <= 0) {
          surgeCleanupTimer = -1;
          api.clearActiveZombies?.();
        }
      }

      if (!korsletAmbushTriggered && !story.substationFixed && story.stage4TunnelEscaped) {
        const car = api.getCarState?.();
        const pp = api.playerPos?.();
        const px = car && !car.onFoot ? car.x : (pp?.x ?? gp.x);
        const pz = car && !car.onFoot ? car.z : (pp?.z ?? gp.z);
        if (Math.hypot(px - gp.x, pz - gp.z) < 42) {
          triggerMutanKorsletAmbush();
        }
      }

      if (playerShockCd > 0) playerShockCd = Math.max(0, playerShockCd - dt);
      if (puddleCheckCd > 0) puddleCheckCd = Math.max(0, puddleCheckCd - dt);

      // Update electrified cable puddles (stun nearby mutants, zap careless player on foot)
      const pp = api.playerPos?.();
      for (let i = 0; i < shockPuddles.length; i++) {
        const sp = shockPuddles[i];
        if (!sp.active) continue;
        sp.ringMat.opacity = 0.48 + Math.sin(yardClock * 16 + i * 2.1) * 0.28;
        sp.sparkOrb.rotation.y += dt * 9;
        sp.sparkOrb.scale.setScalar(0.8 + Math.sin(yardClock * 22 + i) * 0.35);

        if (pp && pp.onFoot && playerShockCd <= 0 && Math.hypot(pp.x - sp.x, pp.z - sp.z) < sp.radius - 0.3) {
          playerShockCd = 1.65;
          story.hp = Math.max(5, (story.hp ?? 100) - 10);
          sound?.playElectricShock?.();
          api.showToast('⚡ Awas genangan kabel bertegangan tinggi! (-10 HP)');
          api.updateStoryUI();
        }
        if (puddleCheckCd <= 0) {
          const zapped = api.triggerShockStunAt?.(sp.x, sp.z, sp.radius, 2.8) ?? 0;
          if (zapped > 0) {
            puddleCheckCd = 1.8;
            api.showToast('⚡ Mutan kesetrum genangan kabel! Overcharge lumpuh — tembak atau hajar!');
          }
        }
      }
    }
  });

  return {
    dispose: () => {
      tunnelCtrl.dispose();
    }
  };
}
