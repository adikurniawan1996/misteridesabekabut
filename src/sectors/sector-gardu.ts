import type { SectorApi } from '../types/sector';
import { buildTunnelSequence } from './sector-terowongan';
import { buildColonialSubstation } from '../builders/ColonialSubstation';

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
  const { g: garduZoneGrp, rotY: gRot } = api.createZoneBase(gAnc, 26, sectorGrp);
  garduZoneGrp.updateMatrixWorld(true);
  const gOrigin = expPt(garduZoneGrp, 0, 0, 0);
  const cosG = Math.cos(gRot);
  const sinG = Math.sin(gRot);

  const wireMat = new THREE.MeshStandardMaterial({ color: 0x0b0d0f, roughness: 0.92, metalness: 0.12, envMapIntensity: 0.01 });
  const poleSteelMat = new THREE.MeshStandardMaterial({ color: 0x262a2e, roughness: 0.86, metalness: 0.38, envMapIntensity: 0.02 });
  const poleInsMat = new THREE.MeshStandardMaterial({ color: 0x767268, roughness: 0.55, metalness: 0.05 });
  const frayedCopperMat = new THREE.MeshStandardMaterial({ color: 0x9a4d22, roughness: 0.50, metalness: 0.68 });

  // --- 1. Standalone Colonial Substation Complex ("Gardu Induk 1928" — 24m x 24m) ---
  const substation = buildColonialSubstation(THREE, {
    powered: !!story.substationFixed,
    concreteMat: api.mats.industrialConcreteMat,
    onRegisterCollider: (c) => {
      const wp = expPt(garduZoneGrp, c.cx, 0, c.cz);
      api.registerWalkBox(
        wp.x,
        wp.z,
        gRot,
        c.hx,
        c.hz,
        c.tag,
        c.carSolid,
        false,
        gOrigin.y + c.minY,
        gOrigin.y + c.maxY
      );
    }
  });
  garduZoneGrp.add(substation.group);

  // Glowing objective aura on the Main Switch inside the Control Building
  const swPos = substation.switchLocalPos;
  const swAura = api.createItemAura({ radius: 0.72, height: 1.9 });
  swAura.position.set(swPos.x, swPos.y - 0.6, swPos.z);
  garduZoneGrp.add(swAura);

  const swPt = expPt(garduZoneGrp, swPos.x, swPos.y, swPos.z);
  const garduInteract = {
    id: 'fix-gardu-timur-panel',
    x: swPt.x,
    z: swPt.z,
    radius: 3.4,
    label: '⚡ Tarik Sakelar Utama Gardu Induk 1928 [Stage 4]',
    canInteract: () => !story.substationFixed,
    onInteract: () => {}
  };
  activeSectorInteractables.push(garduInteract);

  // Pak Dani beside the Control Building front steps
  const pdPos = substation.pakDaniLocalPos;
  const pakDaniPt = expPt(garduZoneGrp, pdPos.x, pdPos.y, pdPos.z);
  api.createVillagerNPC({
    id: 'pakDani',
    name: 'Pak Dani',
    role: 'Teknisi Gardu Listrik Timur',
    parentGroup: garduZoneGrp,
    lx: pdPos.x,
    ly: pdPos.y,
    lz: pdPos.z,
    rotY: 0.24,
    shirtHex: 0x0284c7,
    pantsHex: 0x1e293b,
    greeting: story.substationFixed
      ? '"Power Surge Gardu Induk 1928 berhasil menormalkan jalur timur dan memulihkan kelistrikan mobilmu! Cepat melaju ke Pabrik Kayu Tua 1928 (Stage 5)!"'
      : '"Bahaya! Kabel tegangan tinggi putus merembet ke genangan air halaman! Pancing Mutan Korslet melintasi genangan berlistrik atau tembak pakai Pistol [4], lalu masuk ke Ruang Panel untuk tarik Sakelar Utama!"',
    tipText: 'Mutan Korslet kebal senjata besi saat tubuh birunya Overcharge. Pancing ke genangan kabel atau tembak dengan Pistol [4], lalu tarik Sakelar Utama di dalam Gedung Kontrol.',
    destName: 'Gardu Induk 1928 & Jalan Keluar Pabrik (Stage 5)',
    destX: pakDaniPt.x,
    destZ: pakDaniPt.z,
    sectorTag: 'gardu'
  });

  // --- 2. Three Electrified Cable Puddles (Organic Dark Oily Water + Crackling Electric Arcs) ---
  const makeOrganicPuddleTextures = () => {
    // 1. Irregular organic dark oily puddle (soft muddy edges, reflective wet center)
    const wc = document.createElement('canvas');
    wc.width = 256; wc.height = 256;
    const wctx = wc.getContext('2d');
    if (wctx) {
      wctx.clearRect(0, 0, 256, 256);
      wctx.save();
      wctx.beginPath();
      const lobes = 24;
      for (let i = 0; i <= lobes; i++) {
        const a = (i / lobes) * Math.PI * 2;
        const r = 84 + Math.sin(a * 3 + 0.6) * 18 + Math.cos(a * 5 - 1.1) * 12 + Math.sin(a * 7) * 6;
        const px = 128 + Math.cos(a) * r;
        const py = 128 + Math.sin(a) * r;
        if (i === 0) wctx.moveTo(px, py);
        else wctx.lineTo(px, py);
      }
      wctx.closePath();
      const grad = wctx.createRadialGradient(122, 122, 14, 128, 128, 114);
      grad.addColorStop(0, 'rgba(10, 15, 22, 0.94)');
      grad.addColorStop(0.55, 'rgba(14, 20, 26, 0.86)');
      grad.addColorStop(0.82, 'rgba(22, 26, 24, 0.45)');
      grad.addColorStop(1, 'rgba(22, 26, 24, 0)');
      wctx.fillStyle = grad;
      wctx.fill();
      // Subtle oil sheen swirl & damp ripples
      wctx.strokeStyle = 'rgba(56, 94, 112, 0.22)';
      wctx.lineWidth = 2;
      wctx.beginPath();
      wctx.ellipse(120, 124, 52, 34, 0.4, 0, Math.PI * 2);
      wctx.stroke();
      wctx.restore();
    }
    const puddleTex = new THREE.CanvasTexture(wc);
    puddleTex.encoding = THREE.sRGBEncoding;

    // 2. Jagged electric arc crackles across puddle surface (subtle cyan-blue bolts, no solid ring!)
    const ec = document.createElement('canvas');
    ec.width = 256; ec.height = 256;
    const ectx = ec.getContext('2d');
    if (ectx) {
      ectx.clearRect(0, 0, 256, 256);
      const glow = ectx.createRadialGradient(128, 128, 2, 128, 128, 72);
      glow.addColorStop(0, 'rgba(125, 211, 252, 0.55)');
      glow.addColorStop(0.4, 'rgba(56, 189, 248, 0.16)');
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ectx.fillStyle = glow;
      ectx.fillRect(0, 0, 256, 256);

      ectx.strokeStyle = 'rgba(186, 230, 253, 0.92)';
      ectx.lineWidth = 2.2;
      for (let b = 0; b < 6; b++) {
        const ang = (b / 6) * Math.PI * 2 + 0.35;
        let cx = 128;
        let cy = 128;
        ectx.beginPath();
        ectx.moveTo(cx, cy);
        for (let s = 1; s <= 5; s++) {
          const dist = s * 17;
          const jitter = (((b * 31 + s * 17) % 21) - 10) * 1.4;
          cx = 128 + Math.cos(ang) * dist - Math.sin(ang) * jitter;
          cy = 128 + Math.sin(ang) * dist + Math.cos(ang) * jitter;
          ectx.lineTo(cx, cy);
        }
        ectx.stroke();
      }
    }
    const arcTex = new THREE.CanvasTexture(ec);
    arcTex.encoding = THREE.sRGBEncoding;
    return { puddleTex, arcTex };
  };
  const { puddleTex, arcTex } = makeOrganicPuddleTextures();

  interface ShockPuddle {
    x: number;
    z: number;
    radius: number;
    arcMesh: any;
    ringMat: any;
    sparkOrb: any;
    active: boolean;
  }
  const shockPuddles: ShockPuddle[] = [];
  const puddleCoords = substation.puddleLocalCoords;
  for (let pi = 0; pi < puddleCoords.length; pi++) {
    const [pxL, pzL] = puddleCoords[pi];
    const pMat = new THREE.MeshStandardMaterial({
      map: puddleTex,
      transparent: true,
      roughness: 0.14,
      metalness: 0.52,
      depthWrite: false,
      envMapIntensity: 0.18
    });
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4.5), pMat);
    disc.rotation.x = -Math.PI / 2;
    disc.rotation.z = pi * 1.9 + 0.4;
    disc.position.set(pxL, 0.175, pzL);
    garduZoneGrp.add(disc);

    const ringMat = new THREE.MeshBasicMaterial({
      map: arcTex,
      transparent: true,
      opacity: story.substationFixed ? 0 : 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const arcMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8), ringMat);
    arcMesh.rotation.x = -Math.PI / 2;
    arcMesh.position.set(pxL, 0.19, pzL);
    arcMesh.userData.keepBright = true;
    garduZoneGrp.add(arcMesh);

    // Steel utility isolator pole anchoring the snapped HV cable (no floating wire in mid-air!)
    const poleOffX = pxL < 0 ? -1.45 : 1.45;
    const poleOffZ = -1.25;
    const poleX = Math.max(-11.0, Math.min(11.0, pxL + poleOffX));
    const poleZ = Math.max(-11.0, Math.min(11.0, pzL + poleOffZ));
    const poleH = 4.9;
    const poleGrp = new THREE.Group();
    poleGrp.position.set(poleX, 0.16, poleZ);
    const footing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.42), api.mats.industrialConcreteMat);
    footing.position.y = 0.17;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.10, poleH, 8), poleSteelMat);
    shaft.position.y = poleH * 0.5;
    const crossArm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.09, 0.10), poleSteelMat);
    crossArm.position.y = poleH - 0.35;
    for (const ix of [-0.42, 0.42]) {
      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.24, 7), poleInsMat);
      ins.position.set(ix, poleH - 0.20, 0);
      poleGrp.add(ins);
    }
    poleGrp.add(footing, shaft, crossArm);
    garduZoneGrp.add(poleGrp);

    // Snapped black rubberized HV cable drooping naturally from the pole insulator into the oily puddle
    const anchorX = poleX + (pxL >= poleX ? 0.42 : -0.42);
    const anchorY = 0.16 + poleH - 0.22;
    const midX = (anchorX + pxL) * 0.5;
    const midZ = (poleZ + pzL) * 0.5;
    const wireCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(anchorX, anchorY, poleZ),
      new THREE.Vector3(anchorX + (pxL - anchorX) * 0.28, anchorY - 1.35, poleZ + (pzL - poleZ) * 0.25),
      new THREE.Vector3(midX + 0.18, 1.35, midZ + 0.12),
      new THREE.Vector3(pxL + 0.08, 0.42, pzL + 0.06),
      new THREE.Vector3(pxL, 0.19, pzL)
    ]);
    const wire = new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 14, 0.028, 5, false), wireMat);
    garduZoneGrp.add(wire);

    // Cracked hanging insulator collar & frayed copper conductor tip resting in puddle
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.16, 7), poleInsMat);
    collar.position.set(pxL + 0.07, 0.34, pzL + 0.05);
    collar.rotation.set(0.55, 0.3, -0.4);
    const copperTip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.14, 6), frayedCopperMat);
    copperTip.position.set(pxL + 0.02, 0.21, pzL + 0.02);
    copperTip.rotation.set(1.1, 0.4, 0.2);
    garduZoneGrp.add(collar, copperTip);

    // Small crackling electric spark at the exposed copper tip
    const sparkOrb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.09, 0),
      new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.88 })
    );
    sparkOrb.position.set(pxL, 0.23, pzL);
    sparkOrb.userData.keepBright = true;
    sparkOrb.visible = !story.substationFixed;
    garduZoneGrp.add(sparkOrb);

    const wp = expPt(garduZoneGrp, pxL, 0.18, pzL);
    shockPuddles.push({
      x: wp.x,
      z: wp.z,
      radius: 2.25,
      arcMesh,
      ringMat,
      sparkOrb,
      active: !story.substationFixed
    });
  }

  // --- 3. Overgrown Corner Weeds/Bushes, Throwable Crates & Pistol Ammo ---
  if (api.spawnBushInstances) {
    const cornerBushes = [
      // North-West fence corner
      { x: -11.1, y: 0.16, z: -11.0, sx: 1.05, sy: 0.85, sz: 1.05, rotY: 0.4 },
      { x: -9.8, y: 0.16, z: -11.3, sx: 0.85, sy: 0.68, sz: 0.85, rotY: 1.7 },
      { x: -11.3, y: 0.16, z: -9.5, sx: 0.90, sy: 0.72, sz: 0.90, rotY: 2.5 },
      // North-East fence corner
      { x: 11.0, y: 0.16, z: -11.0, sx: 1.10, sy: 0.82, sz: 1.10, rotY: 0.9 },
      { x: 9.6, y: 0.16, z: -11.2, sx: 0.82, sy: 0.65, sz: 0.82, rotY: 2.2 },
      // South-West fence corner
      { x: -11.1, y: 0.16, z: 11.0, sx: 1.05, sy: 0.80, sz: 1.05, rotY: 1.2 },
      { x: -9.6, y: 0.16, z: 11.2, sx: 0.78, sy: 0.62, sz: 0.78, rotY: 3.1 },
      { x: -11.2, y: 0.16, z: 9.4, sx: 0.82, sy: 0.66, sz: 0.82, rotY: 0.6 },
      // Along back of Control Building
      { x: -6.4, y: 0.16, z: -6.8, sx: 0.78, sy: 0.62, sz: 0.78, rotY: 1.9 },
      { x: 2.4, y: 0.16, z: -6.9, sx: 0.75, sy: 0.60, sz: 0.75, rotY: 2.8 }
    ];
    api.spawnBushInstances(garduZoneGrp, cornerBushes, {
      variant: 'bush',
      contactShadow: true,
      baseTint: [0.22, 0.28, 0.20]
    });
  }

  if (api.createCardboardBox) {
    const crateCoords: Array<[number, number]> = [
      [-9.2, -3.5],
      [-9.2, 8.2],
      [2.8, 10.0],
      [7.8, -9.2]
    ];
    for (let ci = 0; ci < crateCoords.length; ci++) {
      const [cx, cz] = crateCoords[ci];
      const crate = api.createCardboardBox(ci + 10);
      crate.position.set(cx, 0.17, cz);
      crate.userData.sectorTag = 'gardu';
      garduZoneGrp.add(crate);
    }
  }

  const ammoPickups: Array<{ mesh: any; taken: boolean }> = [];
  const ammoCoords: Array<[number, number, number]> = [
    [0.2, 0.62, 3.6],   // Inside Control Building near officer nook
    [-9.4, 0.18, -8.4]  // North-West transformer yard corner
  ];
  for (let ai = 0; ai < ammoCoords.length; ai++) {
    const [ax, ay, az] = ammoCoords[ai];
    const ammoBox = new THREE.Group();
    ammoBox.position.set(ax, ay, az);
    const boxMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.22, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65, metalness: 0.35 })
    );
    boxMesh.position.y = 0.11;
    ammoBox.add(boxMesh);
    ammoBox.add(api.createItemAura({ radius: 0.45, height: 1.25 }));
    garduZoneGrp.add(ammoBox);

    const awp = expPt(garduZoneGrp, ax, ay + 0.1, az);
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
  const gp = expPt(garduZoneGrp, 0, 0, 0);
  exploreZones.push({
    id: 'gardu-timur-zone',
    name: 'Gardu Induk Listrik 1928',
    group: garduZoneGrp,
    x: gp.x,
    y: gp.y,
    z: gp.z,
    radius: 22,
    peaceful: true,
    patPts: [],
    sectorTag: 'gardu'
  });
  api.buildStreetLampRow(sectorGrp, api.BRANCH_ROADS[4].frames, 0.56, 0.88, 12, 5.2);
  // Moody horror lighting (dimmer yard glow + subtle warm interior control room light)
  api.registerWarmLight(gp.x, gp.y + 4.2, gp.z, story.substationFixed ? 0x2a88b8 : 0x992626, story.substationFixed ? 1.05 : 0.52, 22, 'gardu');
  const ctrlRoomPt = expPt(garduZoneGrp, -2.0, 3.6, -0.5);
  api.registerWarmLight(ctrlRoomPt.x, ctrlRoomPt.y, ctrlRoomPt.z, story.substationFixed ? 0x38bdf8 : 0xb45309, story.substationFixed ? 0.85 : 0.48, 11, 'gardu');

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
    substation.setPowered(true);
    swAura.visible = false;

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
    evalFloorY: (wx: number, wz: number) => {
      const dx = wx - gOrigin.x;
      const dz = wz - gOrigin.z;
      const lx = dx * cosG - dz * sinG;
      const lz = dx * sinG + dz * cosG;
      const ly = substation.evalLocalFloorY(lx, lz);
      return ly !== null ? gOrigin.y + ly : null;
    },
    update: (dt: number) => {
      yardClock += dt;
      tunnelCtrl.update(dt);
      substation.update(dt);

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

      // Update electrified cable puddles (organic crackling electric arcs, stun nearby mutants)
      const pp = api.playerPos?.();
      for (let i = 0; i < shockPuddles.length; i++) {
        const sp = shockPuddles[i];
        if (!sp.active) continue;
        const crackle = Math.sin(yardClock * 23 + i * 3.7) * Math.sin(yardClock * 11.3 + i * 1.9);
        sp.ringMat.opacity = crackle > 0.15 ? 0.55 + crackle * 0.35 : 0.14;
        if (crackle > 0.45 && sp.arcMesh) {
          sp.arcMesh.rotation.z = (yardClock * 4.7 + i * 2.1) % (Math.PI * 2);
        }
        sp.sparkOrb.rotation.y += dt * 14;
        sp.sparkOrb.scale.setScalar(crackle > 0.2 ? 0.95 + crackle * 0.65 : 0.35);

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
