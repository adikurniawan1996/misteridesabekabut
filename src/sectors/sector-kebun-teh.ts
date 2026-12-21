import type * as THREE from 'three';
import type { SectorApi } from '../types/sector';
import { createSectorEnvHelpers } from './sector-props';

// STAGE 2: PERKEBUNAN TEH BERTERAS & KOMPLEKS GUDANG PENGERINGAN TEH (BRANCH_ROADS[9])
export function buildSector(api: SectorApi, sectorGrp: THREE.Group): void {
  const {
    THREE: T, BRANCH_ROADS, EXPLORE_ANCHORS, exploreZones, HIDING_SPOTS,
    computeWorldTerrainHeight, addSolidObstacle, registerCarOnlyBox,
    addWorldWallCollider, registerWarmLight, createZoneBase,
    activeSectorInteractables, mats, getStory, sound, showToast,
    showSubtitle, updateStoryUI, triggerAmbushAt, openDocumentModal
  } = api;

  const frames = BRANCH_ROADS[9].frames;
  const h = createSectorEnvHelpers(api);
  const rackBambooMat = new T.MeshStandardMaterial({ color: 0x5c472e, roughness: 0.90, envMapIntensity: 0.03 });
  const emberGlowMat = new T.MeshBasicMaterial({ color: 0xf97316 });

  const portalStoneMat = (mats.expStoneWellMat || mats.rockMat).clone();
  portalStoneMat.color.setHex(0x4b5147);
  portalStoneMat.envMapIntensity = 0.02;
  if (portalStoneMat.map) { portalStoneMat.map = portalStoneMat.map.clone(); portalStoneMat.map.repeat.set(6, 1.5); portalStoneMat.map.needsUpdate = true; }
  if (portalStoneMat.normalMap) { portalStoneMat.normalMap = portalStoneMat.normalMap.clone(); portalStoneMat.normalMap.repeat.set(6, 1.5); portalStoneMat.normalMap.needsUpdate = true; }

  // 1. PALANG PORTAL BESI PERKEBUNAN & POS TIMBANGAN TEH (u = 0.22)
  const fPortal = frames[Math.floor(0.22 * (frames.length - 1))];
  let portalArmPivot: THREE.Group | null = null;
  let portalArmAngle = 0;
  {
    const portG = new T.Group();
    portG.position.set(fPortal.x, fPortal.y, fPortal.z);
    portG.rotation.y = fPortal.heading;
    sectorGrp.add(portG);

    const postX = fPortal.halfW + 0.9;
    h.addBox(portG, -(postX + 7.2), 0, fPortal.heading, 14.0, 0.85, 1.65, -0.3, portalStoneMat, true, 'portal-wing-l');
    h.addBox(portG, +(postX + 7.2), 0, fPortal.heading, 14.0, 0.85, 1.65, -0.3, portalStoneMat, true, 'portal-wing-r');
    h.addBox(portG, -postX, 0, fPortal.heading, 0.72, 0.72, 2.6, -0.2, h.steelMat, true, 'portal-post-l');
    h.addBox(portG, postX, 0, fPortal.heading, 0.72, 0.72, 2.6, -0.2, h.steelMat, true, 'portal-post-r');

    portalArmPivot = new T.Group();
    portalArmPivot.position.set(-postX, 1.15, 0);
    const armLen = postX * 2;
    const armBar = new T.Mesh(new T.BoxGeometry(armLen, 0.22, 0.22), h.ironBarMat);
    armBar.position.set(armLen * 0.5, 0, 0);
    portalArmPivot.add(armBar);
    for (let sx = 0.6; sx < armLen - 0.5; sx += 1.2) {
      const band = new T.Mesh(new T.BoxGeometry(0.42, 0.24, 0.24), h.paperNoteMat);
      band.position.set(sx, 0, 0);
      portalArmPivot.add(band);
    }
    const pSign = new T.Mesh(new T.BoxGeometry(2.6, 0.65, 0.10), h.makeSignMat('PORTAL PERKEBUNAN TEH', '#7f1d1d', '#fca5a5', '#fef2f2', 24));
    pSign.position.set(armLen * 0.5, 0.42, 0);
    portalArmPivot.add(pSign);
    portG.add(portalArmPivot);
    if (getStory().stage1PortalOpened) {
      portalArmAngle = 1.35;
      portalArmPivot.rotation.z = 1.35;
    }

    h.registerDoorCollider(portG, 0, 0, fPortal.heading, postX, 0.48, () => !getStory().stage1PortalOpened);
    const portalCarWb = registerCarOnlyBox(portG, 0, 0, fPortal.heading, postX, 0.48, 'portal-car-block');
    if (portalCarWb && getStory().stage1PortalOpened) portalCarWb.enabled = false;
    registerWarmLight(fPortal.x - postX * fPortal.rx, fPortal.y + 2.6, fPortal.z - postX * fPortal.rz, 0xef4444, 1.1, 14);

    activeSectorInteractables.push({
      id: 'stage1-portal-lock',
      label: () => getStory().stage1HasPortalKey ? '🔑 Buka Rantai Palang Portal Kebun Teh' : '🔒 Terkunci (Butuh Kunci Brankas Mandor di Pasar)',
      x: fPortal.x, z: fPortal.z, radius: fPortal.halfW + 3.8,
      canInteract: () => !getStory().stage1PortalOpened,
      onInteract: () => {
        const st = getStory();
        if (!st.stage1HasPortalKey) {
          sound.playNoiseTrap(false);
          showSubtitle('Palang Portal Terkunci', '"Rantainya digembok kuat! Kunci portal ini tersimpan di Brankas Rumah Mandor (Stage 1 — Kampung Pemetik Teh)."', null, 4.8);
          return;
        }
        st.stage1PortalOpened = true;
        if (portalCarWb) portalCarWb.enabled = false;
        sound.playUnlock();
        sound.playCheckpointChime();
        showToast('🚧 Palang Portal Perkebunan Terbuka! Lanjut ke Gudang Teh!');
        showSubtitle('Pengemudi', '"Klik—! Rantai portal lepas! Sekarang mobil bisa melaju ke lereng Kebun Teh & Gudang Pengeringan Atas."', null, 4.5);
        updateStoryUI();
      }
    });

    // Pos Timbangan & Pengawas Kebun Teh beside Portal (side = -1)
    const wx = fPortal.x + fPortal.rx * (fPortal.halfW + 7.2) * -1;
    const wz = fPortal.z + fPortal.rz * (fPortal.halfW + 7.2) * -1;
    const wRot = fPortal.heading + Math.PI / 2;
    const wy = h.sampleFootprintMaxY(wx, wz, wRot, 3.3, 2.8);
    const wGrp = new T.Group();
    wGrp.position.set(wx, wy, wz); wGrp.rotation.y = wRot;
    sectorGrp.add(wGrp);
    const ph = 0.32, wh = 2.95;
    h.addBox(wGrp, 0, 0, wRot, 6.4, 5.4, ph + 1.5, ph - (ph + 1.5), portalStoneMat, false);
    const fl = new T.Mesh(new T.PlaneGeometry(6.1, 5.1), mats.expPlankMat);
    fl.rotation.x = -Math.PI / 2; fl.position.y = ph + 0.02; wGrp.add(fl);
    h.addBox(wGrp, 0, -2.6, wRot, 6.4, 0.34, wh, ph, mats.expWallLimeMat, true, 'tea-pos-b');
    h.addBox(wGrp, -3.05, 0, wRot, 0.34, 5.4, wh, ph, mats.expWallLimeMat, true, 'tea-pos-l');
    h.addBox(wGrp, 3.05, 0, wRot, 0.34, 5.4, wh, ph, mats.expWallLimeMat, true, 'tea-pos-r');
    h.addBox(wGrp, -1.9, 2.6, wRot, 2.4, 0.34, wh, ph, mats.expWallLimeMat, true, 'tea-pos-fl');
    h.addBox(wGrp, 1.9, 2.6, wRot, 2.4, 0.34, wh, ph, mats.expWallLimeMat, true, 'tea-pos-fr');
    const rf = new T.Mesh(new T.BoxGeometry(7.0, 0.16, 6.2), mats.tinRustMat);
    rf.position.set(0, ph + wh + 0.22, 0); rf.rotation.x = 0.14; wGrp.add(rf);
    h.addBox(wGrp, 0, -1.5, wRot, 2.8, 0.85, 0.88, ph, mats.expPlankMat, true, 'tea-pos-desk');
    h.spawnDynamicProp(wGrp, -1.6, 0.4, ph, 'chair', 0.5);
    h.spawnDynamicProp(wGrp, 1.8, 0.6, ph, 'crate', 0.3);
    h.addCobwebCornerCluster(wGrp, -2.9, 2.9, -2.4, 2.4, ph + wh - 0.05, 0.78);
    h.floorZones.push({ wx, wz, cosR: Math.cos(wRot), sinR: Math.sin(wRot), hx: 3.2, hz: 2.7, floorY: wy + ph, darkIndoor: false });
  }

  // 2. HAMPARAN KEBUN TEH BERTERAS RAPAT DI SEPANJANG JALAN (u = 0.08..0.95) — tea-1..3.glb + stems + chunk frustum culling
  const chunks: Array<Array<{ x: number; y: number; z: number; rotY: number; sx: number; sy: number; sz: number; tint: number }>> = [[], [], [], []];
  const iTMin = Math.floor(0.08 * (frames.length - 1));
  const iTMax = Math.floor(0.95 * (frames.length - 1));
  const iSpan = Math.max(1, iTMax - iTMin);
  const at = EXPLORE_ANCHORS.teaEstate;

  for (let i = iTMin; i <= iTMax; i++) {
    const f = frames[i];
    const chunkIdx = Math.min(3, Math.floor(((i - iTMin) / iSpan) * 4));
    const maxTier = (i % 2 === 0) ? 7 : 3; // 3 dense roadside hedge rows every frame (~3m), +4 upper hillside terraces every 2 frames
    for (const s of [-1, 1]) {
      for (let tier = 0; tier < maxTier; tier++) {
        const seed = i * 31 + tier * 17 + (s > 0 ? 3 : 9);
        const jLat = ((seed % 7) - 3) * 0.14;
        const jLon = (((i * 11 + tier * 5) % 5) - 2) * 0.24;
        const dist = f.halfW + 1.95 + tier * 2.55 + jLat;
        const bx = f.x + f.rx * dist * s + f.tx * jLon;
        const bz = f.z + f.rz * dist * s + f.tz * jLon;
        if (Math.hypot(bx - at.x, bz - at.z) < 25.5) continue;
        if (Math.hypot(bx - fPortal.x, bz - fPortal.z) < 13.5) continue;
        // Blend center & footprint terrain height so tea bushes anchor on slopes without sinking on mounds
        const hc = computeWorldTerrainHeight(bx, bz);
        const minH = Math.min(
          hc,
          computeWorldTerrainHeight(bx - 0.85, bz),
          computeWorldTerrainHeight(bx + 0.85, bz),
          computeWorldTerrainHeight(bx, bz - 0.85),
          computeWorldTerrainHeight(bx, bz + 0.85)
        );
        const by = Math.max(hc - 0.10, minH * 0.5 + hc * 0.5) - 0.06;
        const isFront = tier < 3;
        const sx = (isFront ? 2.08 : 2.38) + (seed % 5) * 0.10;
        const sy = (isFront ? 1.24 : 1.36) + ((seed * 3) % 5) * 0.08;
        const sz = (isFront ? 2.08 : 2.38) + ((seed * 7) % 5) * 0.10;
        chunks[chunkIdx].push({
          x: bx,
          y: by,
          z: bz,
          rotY: f.heading + ((seed % 11) - 5) * 0.14,
          sx, sy, sz,
          tint: 0.84 + (seed % 4) * 0.08
        });
        if (tier === 0 && i % 4 === 0) addSolidObstacle(bx, bz, 0.82);
      }
    }
  }

  const teaLeafBaseMat = mats.teaCrownLeafMat || mats.treeCrownLeafMat || mats.pineCrownLeafMat || mats.grassTuftMat;
  let fbTeaMat = null;
  if (teaLeafBaseMat) {
    fbTeaMat = teaLeafBaseMat.clone();
    fbTeaMat.color.setHex(0xffffff);
  }
  for (let c = 0; c < chunks.length; c++) {
    if (chunks[c].length === 0) continue;
    const chunkGrp = new T.Group();
    sectorGrp.add(chunkGrp);
    api.spawnBushInstances(chunkGrp, chunks[c], {
      lowDetail: true,
      variant: 'tea',
      contactShadow: false,
      baseTint: [0.58, 0.84, 0.48],
      fallbackGeo: api.geos?.shrubGeo,
      fallbackMat: fbTeaMat
    });
  }

  // Sparse shade trees ("pohon pelindung kebun teh") scattered thinly across the tea terraces
  const shadeTreeSpots: Array<{ x: number; y: number; z: number; rotY: number; sc: number; tint: number }> = [];
  for (let i = iTMin + 6; i <= iTMax - 6; i += 10) {
    const f = frames[i];
    const side = ((i / 10) | 0) % 2 === 0 ? -1 : 1;
    const seed = i * 43 + (side > 0 ? 7 : 19);
    const dist = f.halfW + 7.2 + (seed % 11) * 1.15;
    const tx = f.x + f.rx * dist * side + f.tx * ((seed % 5) - 2) * 0.9;
    const tz = f.z + f.rz * dist * side + f.tz * ((seed % 5) - 2) * 0.9;
    if (Math.hypot(tx - at.x, tz - at.z) < 28.0) continue;
    if (Math.hypot(tx - fPortal.x, tz - fPortal.z) < 16.0) continue;
    const ty = computeWorldTerrainHeight(tx, tz) - 0.18;
    const sc = 0.88 + (seed % 6) * 0.06;
    shadeTreeSpots.push({
      x: tx,
      y: ty,
      z: tz,
      rotY: ((seed * 13) % 628) * 0.01,
      sc,
      tint: 0.82 + (seed % 4) * 0.08
    });
    addSolidObstacle(tx, tz, 0.56 * sc);
  }
  if (shadeTreeSpots.length > 0) {
    api.spawnTreeInstances(sectorGrp, shadeTreeSpots, { baseLeafTint: [0.80, 0.95, 0.68] });
  }

  // 3. KOMPLEKS GUDANG PENGERINGAN DAUN TEH 20m x 16m (DAPAT DIMASUKI)
  const { g: tg, rotY: tRot } = createZoneBase(at, 44, sectorGrp);
  const cosW = Math.cos(tRot), sinW = Math.sin(tRot);
  const whY = h.sampleFootprintMaxY(at.x, at.z, tRot, 10.2, 8.2);
  const whGrp = new T.Group();
  whGrp.position.set(at.x, whY, at.z); whGrp.rotation.y = tRot;
  sectorGrp.add(whGrp);

  const whP = 0.38, whH = 4.55;
  h.addBox(whGrp, 0, 0, tRot, 20.4, 16.4, whP + 2.0, whP - (whP + 2.0), mats.industrialConcreteMat, false);
  const whFl = new T.Mesh(new T.PlaneGeometry(19.8, 15.8), mats.industrialConcreteMat);
  whFl.rotation.x = -Math.PI / 2; whFl.position.y = whP + 0.02; whFl.receiveShadow = true; whGrp.add(whFl);
  for (let s = 0; s < 3; s++) {
    const st = new T.Mesh(new T.BoxGeometry(3.8, 0.14, 0.42), mats.industrialConcreteMat);
    st.position.set(0, (s + 0.5) * 0.14, 8.2 + (2 - s) * 0.38); whGrp.add(st);
  }

  h.addBox(whGrp, -10.0, 0, tRot, 0.42, 16.2, whH, whP, mats.tinGalvMat, true, 'tea-wh-l');
  h.addBox(whGrp, 10.0, 0, tRot, 0.42, 16.2, whH, whP, mats.tinGalvMat, true, 'tea-wh-r');
  h.addBox(whGrp, -5.9, 7.9, tRot, 8.2, 0.42, whH, whP, mats.tinGalvMat, true, 'tea-wh-fl');
  h.addBox(whGrp, 5.9, 7.9, tRot, 8.2, 0.42, whH, whP, mats.tinGalvMat, true, 'tea-wh-fr');
  h.addBox(whGrp, 0, 7.9, tRot, 3.8, 0.42, 1.25, whP + 3.3, mats.tinGalvMat, false);
  h.addBox(whGrp, -5.4, -7.9, tRot, 9.2, 0.42, whH, whP, mats.tinGalvMat, true, 'tea-wh-bl');
  h.addBox(whGrp, 5.6, -7.9, tRot, 8.8, 0.42, whH, whP, mats.tinGalvMat, true, 'tea-wh-br');
  h.addBox(whGrp, 0.1, -7.9, tRot, 2.2, 0.42, 1.4, whP + 3.15, mats.tinGalvMat, false);

  for (const s of [-1, 1]) {
    const rP = new T.Mesh(new T.BoxGeometry(11.4, 0.18, 17.6), mats.tinRustMat);
    rP.position.set(s * 5.2, whP + whH + 1.05, 0); rP.rotation.z = -s * 0.24; whGrp.add(rP);
  }
  const whCeil = new T.Mesh(new T.BoxGeometry(19.6, 0.16, 15.6), h.timberDarkMat);
  whCeil.position.set(0, whP + whH - 0.04, 0); whGrp.add(whCeil);

  const whSign = new T.Mesh(new T.BoxGeometry(4.4, 0.84, 0.12), h.makeSignMat('GUDANG PENGERINGAN TEH', '#142018', '#4ade80', '#ecfdf5', 24));
  whSign.position.set(0, whP + 4.15, 8.22); whGrp.add(whSign);

  for (const rx of [-5.8, -2.5, 2.5]) {
    for (const rz of [-2.4, 2.8]) {
      const rGrp = new T.Group(); rGrp.position.set(rx, whP, rz);
      for (let tier = 0; tier < 3; tier++) {
        const tray = new T.Mesh(new T.BoxGeometry(1.45, 0.12, 3.4), rackBambooMat);
        tray.position.y = 0.72 + tier * 0.78; rGrp.add(tray);
      }
      for (const px of [-0.65, 0.65]) for (const pz of [-1.55, 1.55]) {
        const post = new T.Mesh(new T.BoxGeometry(0.12, 2.45, 0.12), h.timberDarkMat);
        post.position.set(px, 1.22, pz); rGrp.add(post);
      }
      whGrp.add(rGrp);
      addWorldWallCollider(whGrp, rx, rz, tRot, 0.78, 1.75, 'tea-drying-rack', -999, 999, true);
    }
  }

  // Detailed Tea-Withering Steam Boiler Furnace ("Mesin Pengeringan Teh") + Chimney + Copper Pipes
  {
    const boilG = new T.Group();
    boilG.position.set(-8.3, whP, -5.8);
    const ironDarkMat = new T.MeshStandardMaterial({ color: 0x1c1f23, roughness: 0.88, metalness: 0.24, envMapIntensity: 0.01 });
    const copperPipeMat = new T.MeshStandardMaterial({ color: 0x4c3020, roughness: 0.82, metalness: 0.26, envMapIntensity: 0.01 });
    const brassDialMat = new T.MeshStandardMaterial({ color: 0x695124, roughness: 0.78, metalness: 0.28, envMapIntensity: 0.01 });
    const brickPlinth = new T.Mesh(new T.BoxGeometry(2.5, 0.85, 2.7), mats.ironRustMat);
    brickPlinth.position.y = 0.425; boilG.add(brickPlinth);
    const drum = new T.Mesh(new T.CylinderGeometry(0.92, 0.92, 2.35, 16), ironDarkMat);
    drum.rotation.x = Math.PI / 2; drum.position.set(0, 1.68, 0); boilG.add(drum);
    for (const rz of [-0.78, 0, 0.78]) {
      const band = new T.Mesh(new T.TorusGeometry(0.94, 0.04, 6, 16), copperPipeMat);
      band.position.set(0, 1.68, rz); boilG.add(band);
    }
    const flue = new T.Mesh(new T.CylinderGeometry(0.24, 0.28, 3.1, 10), ironDarkMat);
    flue.position.set(0, 3.25, -0.55); boilG.add(flue);
    const dialRim = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 0.08, 12), brassDialMat);
    dialRim.rotation.x = Math.PI / 2; dialRim.position.set(0.55, 1.95, 1.22); boilG.add(dialRim);
    const dialFace = new T.Mesh(new T.CircleGeometry(0.13, 12), new T.MeshStandardMaterial({ color: 0x6f6c64, roughness: 0.88 }));
    dialFace.position.set(0.55, 1.95, 1.265); boilG.add(dialFace);
    const wheel = new T.Mesh(new T.TorusGeometry(0.16, 0.025, 6, 12), brassDialMat);
    wheel.position.set(-0.62, 1.48, 1.24); boilG.add(wheel);
    const steamPipe = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 4.4, 8), copperPipeMat);
    steamPipe.rotation.z = Math.PI / 2; steamPipe.position.set(2.2, 2.35, 0); boilG.add(steamPipe);
    const ember = new T.Mesh(new T.BoxGeometry(0.75, 0.42, 0.10), new T.MeshStandardMaterial({ color: 0x7c2d12, emissive: 0xea580c, emissiveIntensity: 0.45 }));
    ember.position.set(0, 0.56, 1.38); boilG.add(ember);
    whGrp.add(boilG);
    addWorldWallCollider(whGrp, -8.3, -5.8, tRot, 1.35, 1.45, 'tea-boiler', -999, 999, true);
    whGrp.updateMatrixWorld(true);
    const bGlowWp = new T.Vector3(-8.3, whP + 0.9, -4.2).applyMatrix4(whGrp.matrixWorld);
    registerWarmLight(bGlowWp.x, bGlowWp.y, bGlowWp.z, 0xf97316, 0.48, 7.5);
  }

  h.addBox(whGrp, 3.8, -4.6, tRot, 0.36, 6.4, whH, whP, h.plasterDarkMat, true, 'tea-office-w');
  h.addBox(whGrp, 5.1, -1.5, tRot, 2.8, 0.36, whH, whP, h.plasterDarkMat, true, 'tea-office-f1');
  h.addBox(whGrp, 8.9, -1.5, tRot, 2.2, 0.36, whH, whP, h.plasterDarkMat, true, 'tea-office-f2');
  const officeDoor = h.addSwingDoor(whGrp, 7.15, -1.5, tRot, whP, whH, 1.50, 2.45, 'Pintu Kantor Kepala Gudang', -1.55, true);
  if (getStory().stage1WarehouseOfficePrized) {
    officeDoor.isOpen = true; officeDoor.angle = -1.55; officeDoor.targetAngle = -1.55;
    officeDoor.pivot.rotation.y = -1.55;
  }

  h.addBox(whGrp, 7.2, -6.2, tRot, 2.6, 1.0, 0.85, whP, h.timberDarkMat, true, 'tea-office-desk');
  const ledgerBook = new T.Mesh(new T.BoxGeometry(0.46, 0.06, 0.34), new T.MeshStandardMaterial({ color: 0x4f1c1c, roughness: 0.88 }));
  ledgerBook.position.set(7.2, whP + 0.885, -6.1); whGrp.add(ledgerBook);
  const ledgerAura = api.createItemAura({ radius: 0.40, height: 1.18 });
  ledgerAura.position.set(7.2, whP + 0.855, -6.1);
  if (getStory().teaWarehouseChecked) { ledgerBook.visible = false; ledgerAura.visible = false; }
  whGrp.add(ledgerAura);
  const offPlaque = new T.Mesh(new T.BoxGeometry(2.4, 0.52, 0.08), h.makeSignMat('KANTOR KEPALA GUDANG', '#181410', '#d97706', '#fef3c7', 22));
  offPlaque.position.set(7.15, whP + 2.85, -1.28); whGrp.add(offPlaque);

  for (const [px, pz, k, yaw] of [
    [-4.1, 5.8, 'crate', 0.3], [0.8, 5.2, 'barrel', 0], [4.5, 5.4, 'crate', 0.1],
    [-0.4, 0.4, 'chair', 0.8], [1.2, -3.5, 'barrel', 0], [4.6, 1.8, 'crate', 0.5],
    [8.2, 3.8, 'barrel', 0], [7.2, -4.4, 'chair', 3.0], [-4.2, -6.0, 'crate', 0.2]
  ] as Array<[number, number, 'chair' | 'crate' | 'barrel', number]>) {
    h.spawnDynamicProp(whGrp, px, pz, whP, k, yaw);
  }
  h.addCobwebCornerCluster(whGrp, -9.8, 9.8, -7.8, 7.8, whP + 4.4, 1.15);

  h.floorZones.push({ wx: at.x, wz: at.z, cosR: cosW, sinR: sinW, hx: 10.1, hz: 8.1, floorY: whY + whP, darkIndoor: true });
  // Overgrown wild grass around empty walls of the dark Tea Drying Warehouse
  const whWeeds: Array<[number, number, number]> = [];
  for (let i = 0; i < 42; i++) {
    const side = i % 4;
    const u = ((i * 0.33) % 1) - 0.5;
    const wx = side === 0 ? -10.8 - (i % 3) * 0.7 : (side === 1 ? 10.8 + (i % 3) * 0.7 : u * 18.0);
    const wz = side === 2 ? -8.8 - (i % 3) * 0.7 : (side === 3 ? (i % 2 === 0 ? -1 : 1) * (4.5 + (i % 4) * 1.2) : u * 15.0);
    if (side === 3) whWeeds.push([wx, 8.8 + (i % 3) * 0.6, 0.92 + (i % 4) * 0.18]);
    else whWeeds.push([wx, wz, 0.92 + (i % 4) * 0.18]);
  }
  h.scatterPerimeterWeeds(whGrp, at.x, at.z, whY, tRot, whWeeds);
  HIDING_SPOTS.push({ x: at.x, z: at.z, r: 3.0, label: 'Balik Rak Pengering Teh', sectorTag: 'kebun_teh' });
  registerWarmLight(at.x, whY + whP + 2.2, at.z + 9.2, 0xfde047, 0.65, 12);
  exploreZones.push({ id: at.id, name: at.name, peaceful: false, group: tg, x: at.x, y: at.y, z: at.z, radius: 32, patPts: [], sectorTag: 'kebun_teh' });

  whGrp.updateMatrixWorld(true);
  const offDoorWp = new T.Vector3(7.15, whP, -1.5).applyMatrix4(whGrp.matrixWorld);
  const ledgerWp = new T.Vector3(7.2, whP, -6.1).applyMatrix4(whGrp.matrixWorld);

  activeSectorInteractables.push({
    id: 'stage1-pry-office',
    label: () => getStory().hasCrowbar ? '🧰 Congkel Pintu Kantor dengan Linggis' : '🔒 Dipaku Rapat (Butuh Linggis dari Kampung Teh)',
    x: offDoorWp.x, z: offDoorWp.z, radius: 2.7,
    canInteract: () => !getStory().stage1WarehouseOfficePrized,
    onInteract: () => {
      const st = getStory();
      if (!st.hasCrowbar) {
        sound.playNoiseTrap(false);
        showSubtitle('Pintu Kantor Dipaku', '"Pintunya dipaku rapat! Linggis Besi ada di Gudang Perkakas Kampung Pemetik Teh (Stage 1)."', null, 4.8);
        return;
      }
      st.stage1WarehouseOfficePrized = true;
      officeDoor.isOpen = true;
      officeDoor.targetAngle = officeDoor.openAngle;
      sound.playUnlock();
      showToast('💥 KRAK—! Pintu Kantor Kepala Gudang berhasil dicongkel!');
      updateStoryUI();
    }
  });

  activeSectorInteractables.push({
    id: 'inspect-tea-warehouse',
    label: '📄 Ambil Surat Jalan & Kunci Sektor 3',
    x: ledgerWp.x, z: ledgerWp.z, radius: 2.8,
    canInteract: () => getStory().stage1WarehouseOfficePrized && !getStory().teaWarehouseChecked,
    onInteract: () => {
      const s = getStory();
      s.teaWarehouseChecked = true;
      s.unlockedStage = Math.max(s.unlockedStage || 1, 3);
      s.currentStage = 3;
      s.cluesFound = Math.max(s.cluesFound, 1);
      s.sanity = Math.min(100, s.sanity + 25);
      ledgerBook.visible = false;
      ledgerAura.visible = false;
      sound.playCheckpointChime();
      showToast('🏁 Stage 2 Selesai! Jalur Stage 3 (Rawa & Kuburan) Terbuka! (+25% Fokus)');
      updateStoryUI();
      if (openDocumentModal) {
        openDocumentModal({
          id: 'doc-surat-jalan-teh',
          title: 'Surat Jalan Ekspedisi Teh',
          source: 'Kantor Kepala Gudang Teh',
          style: 'printed',
          header: 'SURAT JALAN EKSPEDISI PERKEBUNAN',
          subHeader: 'Onderneming Pangalengan • Sektor Kebun Teh Atas',
          lines: [
            'OBJEK EVAKUASI : KENDARAAN TAMU HILANG (RAKA)',
            'LOKASI PENARIKAN : [[JALUR RAWA & KUBURAN KERAMAT]]',
            'STATUS JALUR : POHON TUMBANG DI LEMBAH TIMUR',
            'LAMPIRAN : Kunci Sektor 3 diserahkan ke pembawa surat ini.'
          ],
          stamp: 'DISETUJUI',
          footerNote: 'Dokumen cetak kantor kepala gudang perkebunan teh.',
          targetX: ledgerWp.x, targetY: whY + whP + 0.96, targetZ: ledgerWp.z,
          onAfterClose: () => {
            showSubtitle('Surat Jalan Sektor 3', '"Catatan membuktikan mobil Raka ditarik menuju Rawa & Kuburan Keramat! Tunggu—ada sesuatu mengejar di lorong rak teh! Lari ke mobil menuju Stage 3!"', null, 6.2);
            if (triggerAmbushAt) triggerAmbushAt(at.x, at.z + 10.5, true);
          }
        });
      }
    }
  });

  h.wireHooks((dt) => {
    if (portalArmPivot) {
      const tgtArm = getStory().stage1PortalOpened ? 1.35 : 0;
      portalArmAngle += (tgtArm - portalArmAngle) * Math.min(1, dt * 5.5);
      portalArmPivot.rotation.z = portalArmAngle;
    }
  });
}
