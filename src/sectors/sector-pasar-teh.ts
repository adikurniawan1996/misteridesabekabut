import type * as THREE from 'three';
import type { SectorApi } from '../types/sector';
import { createSectorEnvHelpers } from './sector-props';

// STAGE 1: PASAR MALAM & KAMPUNG PEMETIK TEH (BRANCH_ROADS[3] — Compact Loop)
export function buildSector(api: SectorApi, sectorGrp: THREE.Group): void {
  const {
    THREE: T, BRANCH_ROADS, EXPLORE_ANCHORS, exploreZones, HIDING_SPOTS,
    computeWorldTerrainHeight, addWorldWallCollider, registerWarmLight, buildVillageHouse,
    createZoneBase, createVillagerNPC, activeSectorInteractables, mats,
    getStory, sound, showToast, showSubtitle, updateStoryUI, triggerAmbushAt, openPadlockModal, openDocumentModal, triggerSompralViolation, playerPos
  } = api;

  const frames = BRANCH_ROADS[3].frames;
  const h = createSectorEnvHelpers(api);

  // Dark moody horror materials for dead Pasar Malam & Dutch Indische colonial buildings
  const deadBulbMat = new T.MeshStandardMaterial({ color: 0x16191e, roughness: 0.72, metalness: 0.18, envMapIntensity: 0 });
  const darkMetalMat = new T.MeshStandardMaterial({ color: 0x181b1e, roughness: 0.92, metalness: 0.14, envMapIntensity: 0 });
  const darkWireMat = new T.MeshStandardMaterial({ color: 0x141619, roughness: 0.94, metalness: 0.10, envMapIntensity: 0 });
  const colExtMat = (mats.colonialPlasterMat || h.plasterDarkMat).clone();
  colExtMat.color.setHex(0x666258);
  colExtMat.roughness = 0.97;
  colExtMat.envMapIntensity = 0.004;
  const colIntMat = (mats.colonialIntMat || h.plasterDarkMat).clone();
  colIntMat.color.setHex(0x4e4a42);
  colIntMat.roughness = 0.98;
  colIntMat.envMapIntensity = 0.004;
  const colStoneBase = (mats.expStoneWellMat || mats.rockMat).clone();
  colStoneBase.color.setHex(0x2d2b28);
  colStoneBase.envMapIntensity = 0.006;
  if (colStoneBase.map) { colStoneBase.map = colStoneBase.map.clone(); colStoneBase.map.repeat.set(5, 1.5); colStoneBase.map.needsUpdate = true; }
  if (colStoneBase.normalMap) { colStoneBase.normalMap = colStoneBase.normalMap.clone(); colStoneBase.normalMap.repeat.set(5, 1.5); colStoneBase.normalMap.needsUpdate = true; }
  const colRoofMat = (mats.colonialRoofMat || mats.expRoofMat).clone();
  colRoofMat.color.setHex(0x4f433b);
  colRoofMat.envMapIntensity = 0.006;
  const colTileFloor = (mats.colonialTileMat || colStoneBase).clone();
  colTileFloor.color.setHex(0x636058);
  colTileFloor.envMapIntensity = 0.005;
  const colShutterMat = mats.colonialShutterMat || h.timberDarkMat;
  const colGlassMat = mats.colonialGlassDarkMat || new T.MeshStandardMaterial({ color: 0x0a0f14, roughness: 0.35, metalness: 0.25 });

  // Desaturated dark weathered striped tent canvas for dead night market stalls & carnival rides
  const darkTarpRed = mats.tarpRedMat.clone();
  darkTarpRed.color.setHex(0x624440);
  darkTarpRed.envMapIntensity = 0.01;
  const darkTarpBlue = mats.tarpBlueMat.clone();
  darkTarpBlue.color.setHex(0x3d4b5c);
  darkTarpBlue.envMapIntensity = 0.01;

  // Shared helper: Dutch East Indies (Indische 1920s) Pos / Shop pavilion with stone plinth, paired veranda columns,
  // steep clay-tile roof + front gable pediment (bovenlicht) + tall louvered krepyak windows + tiled floor!
  const buildColonialPasarPavilion = (
    wx: number, wz: number, rotY: number, w: number, d: number,
    signTxt: string, tagPrefix: string, withPediment = true, darkLevel = 0.90,
    floorMat: THREE.Material = colTileFloor
  ) => {
    const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
    const wy = h.sampleFootprintMaxY(wx, wz, rotY, w * 0.5 + 0.5, d * 0.5 + 1.4);
    const sg = new T.Group();
    sg.position.set(wx, wy, wz); sg.rotation.y = rotY;
    sectorGrp.add(sg);

    const ph = 0.42, wh = 3.45, doorW = 1.65;
    // Ground foundation + tiled interior + concrete veranda deck + front steps
    h.addBox(sg, 0, 0, rotY, w + 0.4, d + 0.4, ph + 1.6, ph - (ph + 1.6), colStoneBase, false);
    h.addBox(sg, 0, d * 0.5 + 0.85, rotY, w + 0.4, 1.8, ph + 1.5, ph - (ph + 1.5), colStoneBase, false);
    for (let st = 0; st < 3; st++) {
      const step = new T.Mesh(new T.BoxGeometry(2.4, 0.14, 0.38), colStoneBase);
      step.position.set(0, (st + 0.5) * 0.14, d * 0.5 + 1.75 + (2 - st) * 0.34);
      sg.add(step);
    }
    const fl = new T.Mesh(new T.PlaneGeometry(w - 0.15, d - 0.15), floorMat);
    fl.rotation.x = -Math.PI / 2; fl.position.y = ph + 0.02; sg.add(fl);
    const porchFl = new T.Mesh(new T.PlaneGeometry(w + 0.2, 1.75), mats.plainCementTileMat || colTileFloor);
    porchFl.rotation.x = -Math.PI / 2; porchFl.position.set(0, ph + 0.015, d * 0.5 + 0.85); sg.add(porchFl);

    // Exterior walls: stone skirting + weathered colonial stucco
    const addColWall = (lx: number, lz: number, bw: number, bd: number, bh: number, yBase: number, tag: string, solid = true) => {
      const sk = Math.min(0.68, bh * 0.3);
      if (yBase <= ph + 0.05) {
        h.addBox(sg, lx, lz, rotY, bw, bd, sk, yBase, colStoneBase, false, tag);
        h.addBox(sg, lx, lz, rotY, bw, bd, bh - sk, yBase + sk, colExtMat, false, tag);
      } else {
        h.addBox(sg, lx, lz, rotY, bw, bd, bh, yBase, colExtMat, false, tag);
      }
      if (solid) addWorldWallCollider(sg, lx, lz, rotY, bw * 0.5, bd * 0.5, tag, -999, 999, true);
    };
    addColWall(0, -d * 0.5, w, 0.34, wh, ph, `${tagPrefix}-b`);
    addColWall(-w * 0.5, 0, 0.34, d, wh, ph, `${tagPrefix}-l`);
    addColWall(w * 0.5, 0, 0.34, d, wh, ph, `${tagPrefix}-r`);
    const segW = (w - doorW) * 0.5;
    addColWall(-(doorW * 0.5 + segW * 0.5), d * 0.5, segW, 0.34, wh, ph, `${tagPrefix}-fl`);
    addColWall(+(doorW * 0.5 + segW * 0.5), d * 0.5, segW, 0.34, wh, ph, `${tagPrefix}-fr`);
    addColWall(0, d * 0.5, doorW, 0.34, 0.85, ph + 2.6, `${tagPrefix}-hdr`, false);

    // Tall Dutch colonial krepyak windows on front flanking doorway + sides
    const addDutchWin = (lx: number, lz: number, ry = 0) => {
      const wg = new T.Group();
      wg.position.set(lx, ph + 1.75, lz); wg.rotation.y = ry;
      const frm = new T.Mesh(new T.BoxGeometry(1.18, 1.62, 0.40), colShutterMat); wg.add(frm);
      const gl = new T.Mesh(new T.BoxGeometry(0.98, 1.44, 0.42), colGlassMat); wg.add(gl);
      const trs = new T.Mesh(new T.BoxGeometry(1.04, 0.07, 0.44), colShutterMat); trs.position.y = 0.42; wg.add(trs);
      const mul = new T.Mesh(new T.BoxGeometry(0.06, 1.44, 0.44), colShutterMat); wg.add(mul);
      sg.add(wg);
    };
    if (segW >= 1.6) {
      addDutchWin(-(doorW * 0.5 + segW * 0.5), d * 0.5);
      addDutchWin(+(doorW * 0.5 + segW * 0.5), d * 0.5);
    }
    addDutchWin(-w * 0.5, 0, Math.PI / 2);
    addDutchWin(w * 0.5, 0, Math.PI / 2);

    // Front veranda square Dutch colonial columns + projecting front canopy (luifel)
    const colXs = [-w * 0.46, -doorW * 0.65, doorW * 0.65, w * 0.46];
    for (const cx of colXs) {
      const col = new T.Mesh(new T.BoxGeometry(0.28, wh - 0.55, 0.28), colExtMat);
      col.position.set(cx, ph + (wh - 0.55) * 0.5, d * 0.5 + 1.55); sg.add(col);
      const cap = new T.Mesh(new T.BoxGeometry(0.36, 0.14, 0.36), colStoneBase);
      cap.position.set(cx, ph + wh - 0.58, d * 0.5 + 1.55); sg.add(cap);
      addWorldWallCollider(sg, cx, d * 0.5 + 1.55, rotY, 0.18, 0.18, `${tagPrefix}-col`, -999, 999, true);
    }
    const luifel = new T.Mesh(new T.BoxGeometry(w + 0.6, 0.12, 2.05), colRoofMat);
    luifel.position.set(0, ph + wh - 0.42, d * 0.5 + 0.95);
    luifel.rotation.x = 0.22;
    sg.add(luifel);

    // Steep pitched clay-tile roof + triangular colonial voorgevel pediment with 3 bovenlicht vents
    const roofRise = 1.95;
    const slopeAng = Math.atan2(roofRise, w * 0.58);
    const slopeLen = Math.hypot(w * 0.58, roofRise) + 0.45;
    for (const s of [-1, 1]) {
      const rp = new T.Mesh(new T.BoxGeometry(slopeLen, 0.16, d + 1.15), colRoofMat);
      rp.position.set(s * w * 0.29, ph + wh + roofRise * 0.48, 0);
      rp.rotation.z = -s * slopeAng;
      sg.add(rp);
    }
    if (withPediment) {
      const pedSh = new T.Shape();
      pedSh.moveTo(-w * 0.5, 0); pedSh.lineTo(w * 0.5, 0); pedSh.lineTo(0, roofRise); pedSh.closePath();
      const pedGeo = new T.ExtrudeGeometry(pedSh, { depth: 0.24, bevelEnabled: false });
      for (const pz of [d * 0.5 - 0.12, -d * 0.5 - 0.12]) {
        const ped = new T.Mesh(pedGeo, colExtMat);
        ped.position.set(0, ph + wh, pz);
        sg.add(ped);
      }
      for (const vx of [-0.55, 0, 0.55]) {
        const vent = new T.Mesh(new T.BoxGeometry(0.28, 0.36, 0.30), colShutterMat);
        vent.position.set(vx, ph + wh + 0.78, d * 0.5);
        sg.add(vent);
      }
    }

    const ceil = new T.Mesh(new T.BoxGeometry(w - 0.2, 0.12, d - 0.2), colIntMat);
    ceil.position.set(0, ph + wh - 0.04, 0); sg.add(ceil);

    const sb = new T.Mesh(new T.BoxGeometry(3.2, 0.58, 0.10), h.makeSignMat(signTxt, '#181410', '#8c7244', '#d6cdb8', 22));
    sb.position.set(0, ph + wh + 0.12, d * 0.5 + 0.24); sg.add(sb);

    h.addCobwebCornerCluster(sg, -w * 0.45, w * 0.45, -d * 0.45, d * 0.45, ph + wh - 0.05, 0.85);
    h.floorZones.push({ wx, wz, cosR, sinR, hx: w * 0.5 + 0.1, hz: d * 0.5 + 0.1, floorY: wy + ph, darkIndoor: true, darkLevel });
    h.floorZones.push({
      wx: wx + 0 * cosR + (d * 0.5 + 0.85) * sinR,
      wz: wz - 0 * sinR + (d * 0.5 + 0.85) * cosR,
      cosR, sinR, hx: w * 0.5 + 0.1, hz: 0.95, floorY: wy + ph, darkIndoor: false
    });
    return { sg, localRot: rotY, ph, wx, wz, wy };
  };

  // 1. GERBANG SPANDUK PASAR & POS RETRIBUSI KOLONIAL BELANDA (u = 0.14..0.21, gelap mati listrik)
  const fGate = frames[Math.floor(0.15 * (frames.length - 1))];
  {
    const archG = new T.Group();
    archG.position.set(fGate.x, fGate.y, fGate.z);
    archG.rotation.y = fGate.heading;
    sectorGrp.add(archG);
    const span = fGate.halfW + 1.4;
    for (const sx of [-span, span]) {
      h.addBox(archG, sx, 0, fGate.heading, 0.65, 0.65, 4.8, -0.2, h.timberDarkMat, true, 'pasar-arch-pole');
    }
    const banner = new T.Mesh(
      new T.BoxGeometry(span * 2 + 0.8, 1.05, 0.16),
      h.makeSignMat('PASAR MALAM & KAMPUNG TEH', '#161210', '#854d0e', '#d6cbb0', 24)
    );
    banner.position.set(0, 4.45, 0);
    archG.add(banner);
  }

  // Pos Retribusi Pasar bergaya Hindia Belanda (gelap di dalam!)
  {
    const fPos = frames[Math.floor(0.18 * (frames.length - 1))];
    const px = fPos.x + fPos.rx * (fPos.halfW + 7.5) * -1;
    const pz = fPos.z + fPos.rz * (fPos.halfW + 7.5) * -1;
    const pRot = fPos.heading + Math.PI / 2;
    const posPav = buildColonialPasarPavilion(px, pz, pRot, 6.8, 5.4, 'POS RETRIBUSI (1926)', 'pos-ret', true, 0.90, mats.plainCementTileMat || colTileFloor);
    h.addBox(posPav.sg, -1.3, -1.2, pRot, 2.4, 0.85, 0.92, posPav.ph, mats.expPlankMat, true, 'pos-ret-desk');
    const noteM = new T.Mesh(new T.BoxGeometry(0.42, 0.03, 0.30), h.paperNoteMat);
    noteM.position.set(-1.2, posPav.ph + 0.94, -1.15); posPav.sg.add(noteM);
    h.spawnDynamicProp(posPav.sg, 1.5, -0.5, posPav.ph, 'chair', 0.4);
    h.spawnDynamicProp(posPav.sg, 1.9, 1.2, posPav.ph, 'crate', 0.2);

    posPav.sg.updateMatrixWorld(true);
    const nWp = new T.Vector3(-1.2, posPav.ph, -0.4).applyMatrix4(posPav.sg.matrixWorld);
    activeSectorInteractables.push({
      id: 'pos-retribusi-note',
      label: '📋 Baca Catatan Pos Retribusi Pasar',
      x: nWp.x, z: nWp.z, radius: 2.4,
      canInteract: () => true,
      onInteract: () => {
        if (openDocumentModal) {
          openDocumentModal({
            id: 'doc-pos-retribusi',
            title: 'Catatan Teknisi Listrik Pasar',
            source: 'Pos Retribusi (1926)',
            style: 'handwritten',
            header: 'CATATAN DARURAT TEKNISI PASAR',
            subHeader: 'Memo Pemadaman Sektor Pasar Malam',
            lines: [
              'Listrik pasar sengaja kupadamkan malam ini agar korsleting tidak menjalar.',
              'Kalau perlu masuk Los Gudang, masuklah ke dalam ruangan untuk menyalakan 3 panel BERURUTAN:',
              '[[1. Panel Dapur Rumah Indische]]  →  [[2. Panel Dalam Kios Pak Wira]]  →  [[3. Panel Ruang Genset Bianglala]]',
              'PAMALI: Jangan bunyikan klakson atau menginjak sesajen dupa di alun-alun!'
            ],
            stamp: 'TEKNISI',
            footerNote: 'Catatan tangan petugas listrik pasar.',
            targetX: nWp.x, targetY: posPav.wy + posPav.ph + 0.94, targetZ: nWp.z,
            onAfterClose: () => showSubtitle('Memo Teknisi', '"Untuk membuka pintu Los Gudang, masuklah ke 3 ruangan berurutan: Dapur Rumah Indische → Dalam Kios Pak Wira → Ruang Genset Bianglala!"', null, 5.6)
          });
        }
      }
    });
  }

  // 2. ALUN-ALUN PASAR MALAM (72x72m): BIANGLALA MATI, KOMEDI PUTAR KUDA, TENDA-TENDA GELAP & POS KOLONIAL!
  const iMMin = Math.floor(0.24 * (frames.length - 1));
  const iMMax = Math.floor(0.54 * (frames.length - 1));
  for (let i = iMMin; i <= iMMax; i += 12) {
    const f = frames[i];
    for (const s of [-1, 1]) {
      if (s === 1 && f.u >= 0.33 && f.u <= 0.50) continue;
      const sx = f.x + f.rx * (f.halfW + 5.2) * s;
      const sz = f.z + f.rz * (f.halfW + 5.2) * s;
      const sy = computeWorldTerrainHeight(sx, sz) - 0.08;
      const rot = f.heading + (s > 0 ? -Math.PI / 2 : Math.PI / 2);

      const kiosk = new T.Group();
      kiosk.position.set(sx, sy, sz); kiosk.rotation.y = rot;
      const cntr = new T.Mesh(new T.BoxGeometry(4.4, 0.95, 1.45), mats.expWallDarkPlankMat);
      cntr.position.set(0, 0.48, 0); kiosk.add(cntr);
      for (const px of [-2.1, 2.1]) for (const pz of [-1.2, 1.1]) {
        const pole = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 2.55, 6), darkMetalMat);
        pole.position.set(px, 1.28, pz); kiosk.add(pole);
      }
      const canopy = new T.Mesh(new T.ConeGeometry(3.2, 1.35, 4), ((i / 12) + (s > 0 ? 1 : 0)) % 2 === 0 ? darkTarpRed : darkTarpBlue);
      canopy.position.set(0, 3.15, 0); canopy.rotation.y = Math.PI / 4; kiosk.add(canopy);
      const deadBulb = new T.Mesh(new T.SphereGeometry(0.09, 6, 6), deadBulbMat);
      deadBulb.position.set(0, 2.45, 0.55); kiosk.add(deadBulb);
      sectorGrp.add(kiosk);
      kiosk.updateMatrixWorld(true);
      addWorldWallCollider(kiosk, 0, -0.1, rot, 2.20, 1.20, 'pasar-stall', -999, 999, true);
      for (const px of [-2.1, 2.1]) for (const pz of [-1.2, 1.1]) {
        addWorldWallCollider(kiosk, px, pz, rot, 0.14, 0.14, 'pasar-stall-pole', -999, 999, true);
      }
      if (api.registerDamageableShack) api.registerDamageableShack(kiosk, sx, sz, rot, 2.3, 1.3);
    }
  }

  const ap = EXPLORE_ANCHORS.pasarMalam;
  const { g: pg, rotY: pPlazaRot } = createZoneBase(ap, 96, sectorGrp);
  const cosPlz = Math.cos(pPlazaRot), sinPlz = Math.sin(pPlazaRot);

  // Dark Walkable Carnival Tent Helper (open front entrance so player can enter & explore inside!)
  const buildCarnivalTent = (lx: number, lz: number, yaw: number, w: number, d: number, redTarp: boolean, title?: string) => {
    const tWx = ap.x + lx * cosPlz + lz * sinPlz;
    const tWz = ap.z - lx * sinPlz + lz * cosPlz;
    const ty = computeWorldTerrainHeight(tWx, tWz) - ap.y;
    const tg = new T.Group();
    tg.position.set(lx, ty, lz); tg.rotation.y = yaw;
    pg.add(tg);
    const poleH = 2.75;
    for (const px of [-w * 0.46, w * 0.46]) for (const pz of [-d * 0.46, d * 0.46]) {
      const p = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, poleH, 6), darkMetalMat);
      p.position.set(px, poleH * 0.5, pz); tg.add(p);
    }
    const peakH = 1.65;
    const tentTop = new T.Mesh(new T.ConeGeometry(Math.hypot(w, d) * 0.54, peakH, 4), redTarp ? darkTarpRed : darkTarpBlue);
    tentTop.position.set(0, poleH + peakH * 0.46, 0);
    tentTop.rotation.y = Math.PI / 4;
    tg.add(tentTop);

    const totalRot = pPlazaRot + yaw;
    const sideMat = redTarp ? darkTarpRed : darkTarpBlue;
    pg.updateMatrixWorld(true);
    tg.updateMatrixWorld(true);
    // Solid thick back & side cloth walls + corner poles, leaving +Z front cleanly open to walk inside!
    h.addBox(tg, 0, -d * 0.45, totalRot, w * 0.94, 0.36, 2.25, 0, sideMat, true, 'carnival-tent', -999, 999, true);
    h.addBox(tg, -w * 0.47, -d * 0.04, totalRot, 0.36, d * 0.86, 2.15, 0, sideMat, true, 'carnival-tent-wall', -999, 999, true);
    h.addBox(tg, w * 0.47, -d * 0.04, totalRot, 0.36, d * 0.86, 2.15, 0, sideMat, true, 'carnival-tent-wall', -999, 999, true);
    for (const px of [-w * 0.46, w * 0.46]) {
      addWorldWallCollider(tg, px, d * 0.44, totalRot, 0.20, 0.20, 'carnival-tent-pole', -999, 999, true);
    }
    // Interior weathered merchant table + crates + rusted tin cans
    h.addBox(tg, 0, -d * 0.16, totalRot, w * 0.68, 0.92, 0.82, 0, mats.expPlankMat, true, 'tent-table', -999, 999, true);
    h.spawnTinCanCluster(tg, -w * 0.16, -d * 0.16, 0.83, 3);
    h.spawnDynamicProp(tg, w * 0.24, 0.85, 0, 'crate', 0.25);

    for (const bx of [-w * 0.25, 0, w * 0.25]) {
      const db = new T.Mesh(new T.SphereGeometry(0.075, 6, 6), deadBulbMat);
      db.position.set(bx, poleH - 0.12, d * 0.44); tg.add(db);
    }
    if (title) {
      const sign = new T.Mesh(new T.BoxGeometry(2.8, 0.46, 0.08), h.makeSignMat(title, '#181412', '#52525b', '#a1a1aa', 20));
      sign.position.set(0, poleH + 0.15, d * 0.47); tg.add(sign);
    }
  };

  // Expanded Fairground Tent Avenue (10 walkable tents lining left & right sides of the street!)
  buildCarnivalTent(-14.5, 19.5, Math.PI * 0.5, 5.4, 4.6, true, 'TENDA LEMPAR GELANG');
  buildCarnivalTent(-14.5, 9.5, Math.PI * 0.5, 5.4, 4.6, false, 'TENDA PANCING MAINAN');
  buildCarnivalTent(-14.5, -0.5, Math.PI * 0.5, 5.4, 4.6, true, 'KIOS KARTU & RAMALAN');
  buildCarnivalTent(-14.5, -10.5, Math.PI * 0.5, 5.4, 4.6, false, 'TENDA BALON & TOPENG');

  buildCarnivalTent(14.5, 19.5, -Math.PI * 0.5, 5.4, 4.6, false, 'TENDA RUMAH HANTU');
  buildCarnivalTent(14.5, 9.5, -Math.PI * 0.5, 5.4, 4.6, true, 'KIOS KEMBANG GULA');
  buildCarnivalTent(14.5, -0.5, -Math.PI * 0.5, 5.4, 4.6, false, 'TENDA BOLA GELINDING');
  buildCarnivalTent(14.5, -10.5, -Math.PI * 0.5, 5.4, 4.6, true, 'TENDA KOPI & JAJAN');

  buildCarnivalTent(-17.5, -22.0, 0.45, 5.2, 4.4, true);
  buildCarnivalTent(17.5, -22.0, -0.45, 5.2, 4.4, false);

  // Dead Power Truss Tower + Sagging Overhead Unlit String Light Wire (matching reference photo!)
  for (const [lx, lz] of [[-8.6, 12.5], [8.6, 12.5]]) {
    const tower = new T.Group();
    tower.position.set(lx, 0, lz);
    for (const px of [-0.25, 0.25]) for (const pz of [-0.25, 0.25]) {
      const col = new T.Mesh(new T.CylinderGeometry(0.035, 0.04, 6.8, 6), darkMetalMat);
      col.position.set(px, 3.4, pz); tower.add(col);
    }
    for (let hLvl = 1.0; hLvl <= 6.2; hLvl += 1.05) {
      const ring = new T.Mesh(new T.BoxGeometry(0.56, 0.06, 0.56), darkMetalMat);
      ring.position.set(0, hLvl, 0); tower.add(ring);
    }
    pg.add(tower);
    addWorldWallCollider(pg, lx, lz, pPlazaRot, 0.42, 0.42, 'carnival-truss', -999, 999, true);
  }
  const wireSpan = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 17.4, 6), darkWireMat);
  wireSpan.position.set(0, 6.25, 12.5); wireSpan.rotation.z = Math.PI / 2; pg.add(wireSpan);
  for (let b = -6; b <= 6; b++) {
    const bDead = new T.Mesh(new T.SphereGeometry(0.07, 6, 6), deadBulbMat);
    bDead.position.set(b * 1.25, 6.12 - (1 - Math.abs(b) / 7) * 0.25, 12.5); pg.add(bDead);
  }

  // DEAD FERRIS WHEEL (BIANGLALA LISTRIK MATI) — pivots when emergency power is restored!
  let ferrisWheelPivot: THREE.Group | null = null;
  let ferrisSpinTimer = 0;
  const ferrisBulbMats: THREE.MeshStandardMaterial[] = [];
  {
    const fwX = 0.0, fwZ = -30.5;
    const fwWx = ap.x + fwX * cosPlz + fwZ * sinPlz;
    const fwWz = ap.z - fwX * sinPlz + fwZ * cosPlz;
    const fwGroundOffset = computeWorldTerrainHeight(fwWx, fwWz) - ap.y;
    const fwG = new T.Group();
    fwG.position.set(fwX, fwGroundOffset, fwZ);
    pg.add(fwG);
    const hubY = 8.4, wheelR = 5.4;
    for (const sideZ of [-1.45, 1.45]) {
      for (const legS of [-1, 1]) {
        const leg = new T.Mesh(new T.CylinderGeometry(0.14, 0.19, 9.6, 8), darkMetalMat);
        leg.position.set(legS * 2.15, hubY * 0.5, sideZ);
        leg.rotation.z = legS * 0.46;
        fwG.add(leg);
      }
      const pier = new T.Mesh(new T.BoxGeometry(6.2, 3.2, 0.92), colStoneBase);
      pier.position.set(0, -1.1, sideZ); fwG.add(pier);
    }
    const axle = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 3.6, 10), darkMetalMat);
    axle.rotation.x = Math.PI / 2; axle.position.set(0, hubY, 0); fwG.add(axle);
    ferrisWheelPivot = new T.Group();
    ferrisWheelPivot.position.set(0, hubY, 0);
    fwG.add(ferrisWheelPivot);
    for (const rz of [-1.05, 1.05]) {
      const rim = new T.Mesh(new T.TorusGeometry(wheelR, 0.10, 6, 28), darkMetalMat);
      rim.position.set(0, 0, rz); ferrisWheelPivot.add(rim);
      const innerRim = new T.Mesh(new T.TorusGeometry(wheelR * 0.58, 0.06, 5, 24), darkMetalMat);
      innerRim.position.set(0, 0, rz); ferrisWheelPivot.add(innerRim);
      for (let sp = 0; sp < 10; sp++) {
        const ang = (sp / 10) * Math.PI * 2;
        const spoke = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, wheelR * 2, 6), darkMetalMat);
        spoke.position.set(0, 0, rz); spoke.rotation.z = ang; ferrisWheelPivot.add(spoke);
      }
    }
    for (let gIdx = 0; gIdx < 10; gIdx++) {
      const ang = (gIdx / 10) * Math.PI * 2 + 0.18;
      const gx = Math.cos(ang) * wheelR;
      const gy = Math.sin(ang) * wheelR;
      const gond = new T.Group();
      gond.position.set(gx, gy, 0);
      const hanger = new T.Mesh(new T.BoxGeometry(0.08, 0.72, 2.2), darkMetalMat);
      hanger.position.y = -0.35; gond.add(hanger);
      const cabin = new T.Mesh(new T.BoxGeometry(1.15, 0.95, 1.35), gIdx % 2 === 0 ? darkTarpRed : darkTarpBlue);
      cabin.position.y = -0.95; gond.add(cabin);
      const cabRoof = new T.Mesh(new T.BoxGeometry(1.28, 0.10, 1.48), darkMetalMat);
      cabRoof.position.y = -0.45; gond.add(cabRoof);
      const cabBulbMat = new T.MeshStandardMaterial({ color: 0x2a2e33, emissive: 0x000000, roughness: 0.55 });
      ferrisBulbMats.push(cabBulbMat);
      const deadCabBulb = new T.Mesh(new T.SphereGeometry(0.08, 6, 6), cabBulbMat);
      deadCabBulb.position.y = -1.46; gond.add(deadCabBulb);
      ferrisWheelPivot.add(gond);
    }
    const cutBox = new T.Mesh(new T.BoxGeometry(0.75, 1.25, 0.55), darkMetalMat);
    cutBox.position.set(3.8, 0.62, 1.5); fwG.add(cutBox);
    addWorldWallCollider(pg, fwX, fwZ, pPlazaRot, 4.4, 2.4, 'ferris-wheel-base', -999, 999, true);
  }

  // ABANDONED HORSE CAROUSEL (KOMEDI PUTAR KUDA MATI) — Center Plaza!
  {
    const cx = -0.6, cz = -4.8;
    const carG = new T.Group();
    carG.position.set(cx, 0, cz);
    pg.add(carG);
    const plat = new T.Mesh(new T.CylinderGeometry(4.4, 4.7, 0.58, 12), mats.expWallDarkPlankMat);
    plat.position.y = 0.29; carG.add(plat);
    const centerPillar = new T.Mesh(new T.CylinderGeometry(0.48, 0.56, 3.85, 10), colStoneBase);
    centerPillar.position.y = 2.0; carG.add(centerPillar);
    const coneRoof = new T.Mesh(new T.ConeGeometry(5.1, 2.35, 12), darkTarpRed);
    coneRoof.position.y = 4.95; carG.add(coneRoof);
    const rimRing = new T.Mesh(new T.CylinderGeometry(5.05, 5.05, 0.28, 12, 1, true), darkTarpBlue);
    rimRing.position.y = 3.72; carG.add(rimRing);

    // 6 Carousel Horses suspended on thin vertical iron rods + weathered chipped-paint fence panels!
    const carouselPanelTex = (() => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 128;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#474b49'; ctx.fillRect(0, 0, 256, 128);
        ctx.strokeStyle = '#2b241d'; ctx.lineWidth = 10; ctx.strokeRect(5, 5, 246, 118);
        ctx.fillStyle = '#574e42'; ctx.fillRect(14, 16, 228, 13);
        ctx.fillRect(14, 99, 228, 13);
        // Vertical grime drips & soft blurred weathered patches (never hard circles!)
        for (let s = 0; s < 26; s++) {
          const sx = (s * 17 + 9) % 250;
          const len = 34 + (s % 5) * 18;
          const g = ctx.createLinearGradient(sx, 14, sx, 14 + len);
          g.addColorStop(0, 'rgba(26,20,14,0.18)');
          g.addColorStop(1, 'rgba(26,20,14,0)');
          ctx.fillStyle = g; ctx.fillRect(sx, 14, 5 + (s % 4), len);
        }
        for (let i = 0; i < 18; i++) {
          const px = (i * 41) % 256, py = (i * 59) % 128, rad = 14 + (i % 14);
          const rg = ctx.createRadialGradient(px, py, 1, px, py, rad);
          rg.addColorStop(0, i % 2 === 0 ? 'rgba(32,22,14,0.14)' : 'rgba(20,22,20,0.12)');
          rg.addColorStop(1, 'rgba(20,22,20,0)');
          ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
        }
      }
      const tex = new T.CanvasTexture(c);
      tex.encoding = T.sRGBEncoding;
      return tex;
    })();
    const carouselFenceMat = new T.MeshStandardMaterial({ map: carouselPanelTex, roughness: 0.92, metalness: 0.12, envMapIntensity: 0.01 });
    const horsePaleMat = new T.MeshStandardMaterial({
      map: colIntMat.map || null, color: 0x625c4f, roughness: 0.90, envMapIntensity: 0.01
    });
    const horseSaddleMat = new T.MeshStandardMaterial({
      map: colIntMat.map || null, color: 0x451f1f, roughness: 0.92, envMapIntensity: 0.01
    });
    for (let hi = 0; hi < 6; hi++) {
      const a = (hi / 6) * Math.PI * 2;
      const hx = Math.cos(a) * 3.1, hz = Math.sin(a) * 3.1;
      const rod = new T.Mesh(new T.CylinderGeometry(0.042, 0.042, 3.45, 6), darkMetalMat);
      rod.position.set(hx, 2.25, hz); carG.add(rod);

      const horseG = new T.Group();
      const hy = 1.45 + (hi % 2 === 0 ? 0.28 : -0.08);
      horseG.position.set(hx, hy, hz);
      horseG.rotation.y = -a + Math.PI * 0.5;
      const body = new T.Mesh(new T.BoxGeometry(0.38, 0.36, 0.92), horsePaleMat);
      horseG.add(body);
      const saddle = new T.Mesh(new T.BoxGeometry(0.42, 0.12, 0.36), horseSaddleMat);
      saddle.position.y = 0.18; horseG.add(saddle);
      const neck = new T.Mesh(new T.BoxGeometry(0.20, 0.48, 0.22), horsePaleMat);
      neck.position.set(0, 0.32, 0.36); neck.rotation.x = 0.42; horseG.add(neck);
      const head = new T.Mesh(new T.BoxGeometry(0.18, 0.18, 0.34), horsePaleMat);
      head.position.set(0, 0.52, 0.54); head.rotation.x = 0.32; horseG.add(head);
      for (const lx of [-0.12, 0.12]) for (const lz of [-0.32, 0.32]) {
        const leg = new T.Mesh(new T.BoxGeometry(0.08, 0.42, 0.09), horsePaleMat);
        leg.position.set(lx, -0.30, lz);
        leg.rotation.x = lz > 0 ? -0.35 : 0.32;
        horseG.add(leg);
      }
      carG.add(horseG);

      const deadCarBulb = new T.Mesh(new T.SphereGeometry(0.08, 6, 6), deadBulbMat);
      deadCarBulb.position.set(Math.cos(a) * 4.85, 3.62, Math.sin(a) * 4.85); carG.add(deadCarBulb);
    }
    // Weathered painted perimeter enclosure panels (never shiny bare metal)
    for (let fi = 0; fi < 12; fi++) {
      const a = (fi / 12) * Math.PI * 2;
      if (Math.sin(a) > 0.85) continue; // front entry opening
      const fx = Math.cos(a) * 4.55, fz = Math.sin(a) * 4.55;
      const rail = new T.Mesh(new T.BoxGeometry(2.1, 0.72, 0.08), carouselFenceMat);
      rail.position.set(fx, 0.88, fz);
      rail.rotation.y = -a + Math.PI * 0.5;
      carG.add(rail);
    }
    addWorldWallCollider(pg, cx, cz, pPlazaRot, 4.4, 4.4, 'pasar-carousel', -999, 999, true);
  }

  const buildPlazaShop = (lx: number, lz: number, yaw: number, w: number, d: number, signTxt: string, darkLevel = 0.90, floorMat?: THREE.Material) => {
    const localRot = pPlazaRot + yaw;
    const wx = ap.x + lx * cosPlz + lz * sinPlz;
    const wz = ap.z - lx * sinPlz + lz * cosPlz;
    const pav = buildColonialPasarPavilion(wx, wz, localRot, w, d, signTxt, 'pasar-shop', true, darkLevel, floorMat || colTileFloor);
    return { sg: pav.sg, localRot: pav.localRot, ph: pav.ph, wx: pav.wx, wz: pav.wz, wy: pav.wy };
  };

  // Shared helper: every Pasar Malam panel house door starts closed & locked until Kang Asep hands over the key!
  const registerPanelHouseDoor = (door: { wx: number; wz: number; isOpen: boolean; targetAngle: number; openAngle: number }, id: string, title: string) => {
    activeSectorInteractables.push({
      id,
      label: () => getStory().stage1HasPanelKeys
        ? (door.isOpen ? `🚪 Tutup ${title}` : `🚪 Buka ${title}`)
        : `🔒 ${title} Terkunci (Minta Kunci ke Kang Asep)`,
      x: door.wx, z: door.wz, radius: 2.6,
      canInteract: () => true,
      onInteract: () => {
        if (!getStory().stage1HasPanelKeys) {
          sound.playNoiseTrap(false);
          showSubtitle('Pintu Digembok Rapat', `"${title} masih terkunci dari luar! Temui Kang Asep di Pos Pasar yang lampunya menyala redup untuk meminta kuncinya terlebih dahulu."`, null, 5.2);
          return;
        }
        door.isOpen = !door.isOpen;
        door.targetAngle = door.isOpen ? door.openAngle : 0;
        sound.playUnlock();
        showToast(door.isOpen ? `🔓 ${title} dibuka` : `🚪 ${title} ditutup`);
      }
    });
  };

  // Shop 1: Kantor & Warung Kopi Kang Asep / Mang Asep (tegel oker karpet kolonial)
  const shopAsep = buildPlazaShop(22.5, 21.5, -Math.PI * 0.52, 9.6, 7.6, 'POS PASAR KOLONIAL • KANG ASEP', 0.36, mats.ochreCarpetTileMat || colTileFloor);
  const asepBulbMat = new T.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 0.72, roughness: 0.4 });
  const asepBulb = new T.Mesh(new T.SphereGeometry(0.11, 8, 8), asepBulbMat);
  asepBulb.position.set(0, shopAsep.ph + 3.05, -0.4);
  shopAsep.sg.add(asepBulb);
  const asepCord = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 0.42, 6), darkMetalMat);
  asepCord.position.set(0, shopAsep.ph + 3.28, -0.4);
  shopAsep.sg.add(asepCord);
  registerWarmLight(shopAsep.wx, shopAsep.wy + shopAsep.ph + 2.85, shopAsep.wz, 0xfbbf74, 0.68, 10.5);
  h.addBox(shopAsep.sg, -0.5, -1.8, shopAsep.localRot, 4.5, 0.85, 0.92, shopAsep.ph, mats.expPlankMat, true, 'asep-counter');
  h.spawnDynamicProp(shopAsep.sg, 2.4, 0.8, shopAsep.ph, 'chair', 0.3);
  h.spawnDynamicProp(shopAsep.sg, -2.8, 1.2, shopAsep.ph, 'crate', 0.5);
  HIDING_SPOTS.push({ x: shopAsep.wx, z: shopAsep.wz, r: 2.8, label: 'Dalam Warung Pasar Kang Asep', sectorTag: 'pasar' });

  createVillagerNPC({
    id: 'kangAsep', name: 'Kang Asep', role: 'Pedagang Pasar Malam',
    shirtHex: 0x0f766e, scarfHex: 0xfef08a, hatStyle: 'peci', hasLantern: false,
    parentGroup: shopAsep.sg, lx: -0.6, lz: -2.6, rotY: 0,
    greeting: '"Syukurlah ada yang datang! Malam ini listrik pasar dipadamkan paksa setelah mobil Raka diseret Mandor ke arah Kebun Teh Atas. Semua pintu rumah panel—Rumah Indische, Kios Pak Wira, dan Ruang Genset—masih kugembok rapat. Mintalah kuncinya padaku dulu sebelum menyusuri pasar!"',
    loreLines: [
      '"Setelah menerima kunci dariku, cek catatan teknisi di Pos Retribusi depan, lalu masuk ke 3 ruangan untuk menyalakan sakelar berurutan: Dapur Rumah Indische → Dalam Kios Pak Wira → Ruang Genset Bianglala."',
      '"Hati-hati setelah listrik hidup—suara genset dan bianglala bisa memancing sosok pengintai. Matikan senter (L) atau bersembunyilah di dalam pos ini jika terdengar langkah!"'
    ],
    tipText: '"Minta kunci rumah panel dariku, nyalakan 3 panel listrik berurutan, buka Los Gudang & baca Nota Seri Teh, lalu cari Linggis & Rumah Mandor!"'
  });

  // L-SHAPED INDISCHE GABLE HOUSE (Ruang Tamu, Kamar Tidur, Dapur + Panel Listrik 1 di Dapur)
  const indRot = pPlazaRot + Math.PI * 0.44;
  const indWx = ap.x + (-24.5) * cosPlz + (22.5) * sinPlz;
  const indWz = ap.z - (-24.5) * sinPlz + (22.5) * cosPlz;
  const indWy = h.sampleFootprintMaxY(indWx, indWz, indRot, 6.8, 6.5);
  const indGrp = new T.Group();
  indGrp.position.set(indWx, indWy, indWz); indGrp.rotation.y = indRot;
  sectorGrp.add(indGrp);
  {
    const ph = 0.45, wh = 3.35, cosI = Math.cos(indRot), sinI = Math.sin(indRot);
    // Stone plinth & per-room framed heritage floors (ochre carpet rug framed cleanly inside each room!)
    const indOchreMat = mats.ochreCarpetTileMat || colTileFloor;
    h.addBox(indGrp, 0, -0.2, indRot, 12.8, 11.4, ph + 1.5, ph - (ph + 1.5), colStoneBase, false);
    const mainFl = new T.Mesh(new T.PlaneGeometry(12.2, 8.3), mats.plainCementTileMat || colTileFloor);
    mainFl.rotation.x = -Math.PI / 2; mainFl.position.set(0, ph + 0.018, -1.4); indGrp.add(mainFl);
    for (const [rx, rz, rw, rd] of [[-2.9, 1.25, 6.0, 2.65], [3.35, 2.6, 5.3, 5.5], [0.0, -2.95, 12.0, 5.0]]) {
      const rmFl = new T.Mesh(new T.PlaneGeometry(rw, rd), indOchreMat);
      rmFl.rotation.x = -Math.PI / 2; rmFl.position.set(rx, ph + 0.025, rz); indGrp.add(rmFl);
    }
    const verFl = new T.Mesh(new T.PlaneGeometry(6.4, 2.85), colTileFloor);
    verFl.rotation.x = -Math.PI / 2; verFl.position.set(-2.9, ph + 0.015, 4.15); indGrp.add(verFl);
    // Veranda front steps & ramp
    for (let st = 0; st < 3; st++) {
      const step = new T.Mesh(new T.BoxGeometry(2.2, 0.15, 0.42), colStoneBase);
      step.position.set(-2.3, (st + 0.5) * 0.15, 5.75 + (2 - st) * 0.36); indGrp.add(step);
    }
    const indRampWx = indWx + (-2.3) * cosI + (6.2) * sinI, indRampWz = indWz - (-2.3) * sinI + (6.2) * cosI;
    h.floorZones.push({
      wx: indRampWx, wz: indRampWz, cosR: cosI, sinR: sinI, hx: 1.25, hz: 0.72,
      floorY: indWy + ph * 0.5, darkIndoor: false,
      rampY: (_lx, lz) => indWy + ph * Math.max(0, Math.min(1, (0.68 - lz) / 1.32))
    });
    const mWx = indWx + (-1.4) * sinI, mWz = indWz + (-1.4) * cosI;
    h.floorZones.push({ wx: mWx, wz: mWz, cosR: cosI, sinR: sinI, hx: 6.25, hz: 4.35, floorY: indWy + ph, darkIndoor: true, darkLevel: 0.84 });
    const kWx = indWx + 3.3 * cosI + 4.1 * sinI, kWz = indWz - 3.3 * sinI + 4.1 * cosI;
    h.floorZones.push({ wx: kWx, wz: kWz, cosR: cosI, sinR: sinI, hx: 2.9, hz: 1.6, floorY: indWy + ph, darkIndoor: true, darkLevel: 0.84 });
    const vWx = indWx + (-2.9) * cosI + 4.15 * sinI, vWz = indWz - (-2.9) * sinI + 4.15 * cosI;
    h.floorZones.push({ wx: vWx, wz: vWz, cosR: cosI, sinR: sinI, hx: 3.2, hz: 1.45, floorY: indWy + ph, darkIndoor: false });

    const addIndWall = (lx: number, lz: number, bw: number, bd: number, bh: number, yB: number, tag: string, solid = true) => {
      const sk = Math.min(0.55, bh * 0.25);
      if (yB <= ph + 0.05) {
        h.addBox(indGrp, lx, lz, indRot, bw, bd, sk, yB, colStoneBase, false, tag);
        h.addBox(indGrp, lx, lz, indRot, bw, bd, bh - sk, yB + sk, colExtMat, false, tag);
      } else {
        h.addBox(indGrp, lx, lz, indRot, bw, bd, bh, yB, colExtMat, false, tag);
      }
      if (solid) addWorldWallCollider(indGrp, lx, lz, indRot, bw * 0.5, bd * 0.5, tag, -999, 999, true);
    };

    // Exterior Perimeter: Left wing veranda wall (z=2.7), Projecting right bedroom gable wall (z=5.55), Sides, & Back
    addIndWall(-6.2, -1.4, 0.34, 8.4, wh, ph, 'ind-wl');
    addIndWall(6.2, 0.0, 0.34, 11.2, wh, ph, 'ind-wr');
    addIndWall(-4.7, -5.6, 3.3, 0.34, wh, ph, 'ind-bl');
    addIndWall(2.1, -5.6, 8.5, 0.34, wh, ph, 'ind-br');
    addIndWall(-2.55, -5.6, 1.45, 0.34, 0.9, ph + 2.45, 'ind-bhdr', false);
    addIndWall(-4.7, 2.7, 3.2, 0.34, wh, ph, 'ind-fl');
    addIndWall(-0.55, 2.7, 2.0, 0.34, wh, ph, 'ind-fr');
    addIndWall(-2.3, 2.7, 1.55, 0.34, 0.9, ph + 2.45, 'ind-fhdr', false);
    addIndWall(3.3, 5.55, 6.1, 0.34, wh, ph, 'ind-gfront');
    // Low veranda balustrade wall (tembok pendek depan) + paired arched columns + corrugated iron luifel!
    addIndWall(-4.75, 5.55, 2.6, 0.24, 0.88, ph, 'ind-bal-l');
    addIndWall(-0.4, 5.55, 1.55, 0.24, 0.88, ph, 'ind-bal-r');
    for (const cx of [-6.0, -3.45, -1.15, 0.25]) {
      const col = new T.Mesh(new T.BoxGeometry(0.30, wh - 0.55, 0.30), colExtMat);
      col.position.set(cx, ph + (wh - 0.55) * 0.5, 5.55); indGrp.add(col);
    }
    for (const [ax, sp] of [[-4.72, 2.4], [-2.3, 2.2], [-0.45, 1.35]]) {
      const archHdr = new T.Mesh(new T.BoxGeometry(sp, 0.55, 0.24), colExtMat);
      archHdr.position.set(ax, ph + wh - 0.42, 5.55); indGrp.add(archHdr);
    }
    const luifel = new T.Mesh(new T.BoxGeometry(6.8, 0.12, 3.35), mats.tinRustMat);
    luifel.position.set(-2.9, ph + wh - 0.12, 4.35); luifel.rotation.x = 0.20; indGrp.add(luifel);

    // Tall louvered shuttered windows + Steep Right Triangular Gable (Image 2 style!)
    const addIndWin = (lx: number, lz: number, ry = 0, wW = 1.32, wH = 1.85) => {
      const wg = new T.Group(); wg.position.set(lx, ph + 1.80, lz); wg.rotation.y = ry;
      wg.add(new T.Mesh(new T.BoxGeometry(wW, wH, 0.40), colShutterMat));
      wg.add(new T.Mesh(new T.BoxGeometry(wW - 0.18, wH - 0.18, 0.42), colGlassMat));
      wg.add(new T.Mesh(new T.BoxGeometry(0.06, wH - 0.18, 0.44), colShutterMat));
      indGrp.add(wg);
    };
    addIndWin(3.3, 5.55, 0, 1.48, 1.98);
    addIndWin(-4.7, 2.7, 0, 1.28, 1.65);
    addIndWin(6.2, 2.4, Math.PI / 2, 1.32, 1.75);
    addIndWin(-6.2, -2.2, Math.PI / 2, 1.22, 1.55);

    const gPeak = 2.85;
    const gShape = new T.Shape();
    gShape.moveTo(-3.1, 0); gShape.lineTo(3.1, 0); gShape.lineTo(0, gPeak); gShape.closePath();
    const gGeo = new T.ExtrudeGeometry(gShape, { depth: 11.4, bevelEnabled: false });
    const gableWall = new T.Mesh(gGeo, colExtMat);
    gableWall.position.set(3.25, ph + wh, -5.75); indGrp.add(gableWall);
    const vent = new T.Mesh(new T.BoxGeometry(0.75, 0.72, 0.16), colShutterMat);
    vent.position.set(3.25, ph + wh + 1.05, 5.66); indGrp.add(vent);
    for (const side of [-1, 1]) {
      const ang = Math.atan2(gPeak, 3.3);
      const len = Math.hypot(3.3, gPeak) + 0.45;
      const rSl = new T.Mesh(new T.BoxGeometry(len, 0.16, 12.0), colRoofMat);
      rSl.position.set(3.25 + side * 1.65, ph + wh + gPeak * 0.5, -0.05);
      rSl.rotation.z = -side * ang; indGrp.add(rSl);
    }
    const leftHipRoof = new T.Mesh(new T.ConeGeometry(5.6, 2.25, 4), colRoofMat);
    leftHipRoof.position.set(-2.9, ph + wh + 1.05, -1.4); leftHipRoof.rotation.y = Math.PI / 4; indGrp.add(leftHipRoof);

    // Interior Partitions creating 3 distinct rooms: Ruang Tamu, Kamar Tidur, Dapur!
    h.addBox(indGrp, 0.45, 0.15, indRot, 0.28, 0.80, wh, ph, colIntMat, true, 'ind-part-bed1', -999, 999, true);
    h.addBox(indGrp, 0.45, 3.70, indRot, 0.28, 3.60, wh, ph, colIntMat, true, 'ind-part-bed2', -999, 999, true);
    h.addBox(indGrp, -4.85, -0.25, indRot, 2.6, 0.28, wh, ph, colIntMat, true, 'ind-part-kit1', -999, 999, true);
    h.addBox(indGrp, 2.10, -0.25, indRot, 8.2, 0.28, wh, ph, colIntMat, true, 'ind-part-kit2', -999, 999, true);

    // Hinged Front & Back Doors [E] — locked initially until Kang Asep hands over keys!
    const indFrontDoor = h.addSwingDoor(indGrp, -2.3, 2.7, indRot, ph, wh, 1.50, 2.40, 'Pintu Depan Rumah Indische', 1.55, true);
    const indKitchenDoor = h.addSwingDoor(indGrp, -2.55, -5.6, indRot, ph, wh, 1.40, 2.40, 'Pintu Dapur Rumah Indische', 1.55, true);
    registerPanelHouseDoor(indFrontDoor, 'stage1-ind-front-door', 'Pintu Depan Rumah Indische');
    registerPanelHouseDoor(indKitchenDoor, 'stage1-ind-kitchen-door', 'Pintu Dapur Rumah Indische');

    // Room 1 (Ruang Tamu): table, chairs, tin cans, crates
    h.addBox(indGrp, -4.2, 1.25, indRot, 1.65, 0.95, 0.78, ph, mats.expPlankMat, true, 'ind-tamu-tbl', -999, 999, true);
    h.spawnTinCanCluster(indGrp, -4.0, 1.25, ph + 0.79, 3);
    h.spawnDynamicProp(indGrp, -4.2, 2.05, ph, 'chair', 3.1);
    h.spawnDynamicProp(indGrp, -1.2, 1.9, ph, 'crate', 0.3);

    // Room 2 (Kamar Tidur): bed frame + mattress, wardrobe, bedside table
    h.addBox(indGrp, 4.3, 2.2, indRot, 1.55, 2.15, 0.56, ph, mats.expWallDarkPlankMat, true, 'ind-bed', -999, 999, true);
    const mattress = new T.Mesh(new T.BoxGeometry(1.42, 0.16, 1.95), h.plasterDarkMat);
    mattress.position.set(4.3, ph + 0.62, 2.2); indGrp.add(mattress);
    h.addBox(indGrp, 5.4, 0.55, indRot, 0.95, 1.35, 2.05, ph, mats.expWoodMat, true, 'ind-wardrobe', -999, 999, true);
    h.addBox(indGrp, 4.8, 3.85, indRot, 0.75, 0.75, 0.72, ph, mats.expPlankMat, true, 'ind-bedside', -999, 999, true);
    h.spawnDynamicProp(indGrp, 2.1, 3.8, ph, 'chair', 0.5);

    // Room 3 (Dapur): stone stove, kitchen prep table, rusted barrel/crate, tin cans
    h.addBox(indGrp, 4.3, -4.6, indRot, 2.2, 1.15, 0.92, ph, colStoneBase, true, 'ind-stove', -999, 999, true);
    h.addBox(indGrp, 0.9, -4.5, indRot, 2.4, 0.95, 0.85, ph, mats.expPlankMat, true, 'ind-kit-tbl', -999, 999, true);
    h.spawnTinCanCluster(indGrp, 0.7, -4.4, ph + 0.86, 4);
    h.spawnDynamicProp(indGrp, -0.9, -2.5, ph, 'barrel', 0);
    h.spawnDynamicProp(indGrp, 4.6, -2.1, ph, 'crate', 0.4);
    h.addCobwebCornerCluster(indGrp, -5.9, 5.9, -5.3, 2.5, ph + wh - 0.06, 0.95);
    h.addCobwebCornerCluster(indGrp, 0.6, 5.9, 0.0, 5.2, ph + wh - 0.06, 0.95);
  }

  // Meja Sesajen Keramat & Ancak Tanah Pasar Malam (Inspeksi [E] Monolog + Tabrak Berserakan Smooth!)
  let sesajenKicked = false;
  let sesajenKickTimer = 0;
  let sesajenTrayWx = ap.x;
  let sesajenTrayWz = ap.z;
  let sesajenTrayGrp: THREE.Group | null = null;
  let sesajenSmoke: THREE.Mesh[] = [];
  const sesajenScatterParts: {
    mesh: THREE.Object3D;
    vx: number;
    vy: number;
    vz: number;
    vrX: number;
    vrY: number;
    vrZ: number;
    baseY: number;
    flatOnly?: boolean;
  }[] = [];
  {
    const ox = -5.4, oz = 14.2;
    const sesajenGrp = new T.Group();
    sesajenGrp.position.set(ox, 0, oz);
    // Bamboo/wood 4-leg altar stand (solid collider added below!)
    const tblTop = new T.Mesh(new T.BoxGeometry(1.18, 0.07, 0.84), mats.expPlankMat);
    tblTop.position.y = 0.62; sesajenGrp.add(tblTop);
    for (const lx of [-0.50, 0.50]) for (const lz of [-0.34, 0.34]) {
      const leg = new T.Mesh(new T.CylinderGeometry(0.036, 0.032, 0.62, 6), h.timberDarkMat);
      leg.position.set(lx, 0.31, lz); sesajenGrp.add(leg);
    }
    const bambooMat = new T.MeshStandardMaterial({ color: 0x5c472c, roughness: 0.94 });
    const leafBaseMat = new T.MeshStandardMaterial({ color: 0x24421d, roughness: 0.85 });
    const petalRedMat = new T.MeshStandardMaterial({ color: 0x881337, roughness: 0.8 });
    const petalWhiteMat = new T.MeshStandardMaterial({ color: 0x8e8d86, roughness: 0.92, envMapIntensity: 0 });
    const petalYellowMat = new T.MeshStandardMaterial({ color: 0xa16207, roughness: 0.82 });
    const clayPotMat = new T.MeshStandardMaterial({ color: 0x3b2820, roughness: 0.92 });

    // Ground Ancak offering basket sitting right on path edge so player can accidentally kick it smoothly!
    sesajenTrayGrp = new T.Group();
    sesajenTrayGrp.position.set(1.05, 0.03, 0.55);
    const addScatterPart = (mesh: THREE.Object3D, baseY: number, flatOnly = false) => {
      sesajenTrayGrp!.add(mesh);
      sesajenScatterParts.push({ mesh, vx: 0, vy: 0, vz: 0, vrX: 0, vrY: 0, vrZ: 0, baseY, flatOnly });
    };
    const ancakRim = new T.Mesh(new T.BoxGeometry(0.68, 0.06, 0.68), bambooMat);
    addScatterPart(ancakRim, 0.0, true);
    const bananaLeaf = new T.Mesh(new T.CylinderGeometry(0.28, 0.27, 0.02, 10), leafBaseMat);
    bananaLeaf.position.y = 0.04; addScatterPart(bananaLeaf, 0.04, true);
    // Small tumpeng + 3-color Kembang Tujuh Rupa (mawar, melati, kenanga)
    const tumpeng = new T.Mesh(new T.ConeGeometry(0.11, 0.19, 10), petalYellowMat);
    tumpeng.position.set(-0.08, 0.14, -0.05); addScatterPart(tumpeng, 0.09);
    for (let p = 0; p < 9; p++) {
      const a = (p / 9) * Math.PI * 2;
      const pMat = p % 3 === 0 ? petalRedMat : (p % 3 === 1 ? petalWhiteMat : petalYellowMat);
      const flower = new T.Mesh(new T.DodecahedronGeometry(0.038, 0), pMat);
      flower.position.set(Math.cos(a) * 0.16, 0.075, Math.sin(a) * 0.16);
      addScatterPart(flower, 0.03);
    }
    // Clay incense burner (anglo) + glowing ember + 3 incense sticks + thin smoke wisps
    const anglo = new T.Mesh(new T.CylinderGeometry(0.09, 0.07, 0.11, 10), clayPotMat);
    anglo.position.set(0.14, 0.10, 0.10); addScatterPart(anglo, 0.05);
    const emberPt = new T.Mesh(new T.SphereGeometry(0.032, 6, 6), new T.MeshBasicMaterial({ color: 0xf97316 }));
    emberPt.position.set(0.14, 0.16, 0.10); addScatterPart(emberPt, 0.02);
    for (const dx of [-0.02, 0, 0.02]) {
      const hio = new T.Mesh(new T.CylinderGeometry(0.005, 0.005, 0.22, 4), petalRedMat);
      hio.position.set(0.14 + dx, 0.24, 0.10); hio.rotation.z = dx * 2.5;
      addScatterPart(hio, 0.01);
      const smk = new T.Mesh(new T.PlaneGeometry(0.14, 0.35), new T.MeshBasicMaterial({
        color: 0xcbd5e1, transparent: true, opacity: 0.18, depthWrite: false, side: T.DoubleSide
      }));
      smk.position.set(0.14 + dx, 0.44, 0.10);
      sesajenSmoke.push(smk);
      sesajenTrayGrp.add(smk);
    }
    sesajenGrp.add(sesajenTrayGrp);

    // Table items: earthen coffee cup, folded banana-leaf packet, brass candle dish
    const coffeeCup = new T.Mesh(new T.CylinderGeometry(0.06, 0.05, 0.09, 10), clayPotMat);
    coffeeCup.position.set(-0.24, 0.70, 0.12); sesajenGrp.add(coffeeCup);
    const coffeeLiq = new T.Mesh(new T.CircleGeometry(0.052, 10), new T.MeshBasicMaterial({ color: 0x0c0907 }));
    coffeeLiq.rotation.x = -Math.PI / 2; coffeeLiq.position.set(-0.24, 0.746, 0.12); sesajenGrp.add(coffeeLiq);
    const leafWrap = new T.Mesh(new T.CylinderGeometry(0.16, 0.18, 0.03, 8), leafBaseMat);
    leafWrap.position.set(0.18, 0.67, -0.08); sesajenGrp.add(leafWrap);
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      const fl = new T.Mesh(new T.DodecahedronGeometry(0.036, 0), p % 2 === 0 ? petalRedMat : petalWhiteMat);
      fl.position.set(0.18 + Math.cos(a) * 0.09, 0.70, -0.08 + Math.sin(a) * 0.09); sesajenGrp.add(fl);
    }

    pg.add(sesajenGrp);
    pg.updateMatrixWorld(true);
    addWorldWallCollider(sesajenGrp, 0, 0, pPlazaRot, 0.66, 0.50, 'sesajen-table', -999, 999, true);
    const sWp = new T.Vector3(ox, 0.7, oz).applyMatrix4(pg.matrixWorld);
    const tWp = new T.Vector3(ox + 1.05, 0.1, oz + 0.55).applyMatrix4(pg.matrixWorld);
    sesajenTrayWx = tWp.x;
    sesajenTrayWz = tWp.z;
    registerWarmLight(tWp.x, tWp.y + 0.25, tWp.z, 0xf97316, 0.36, 4.5);

    let sesajenInspected = false;
    activeSectorInteractables.push({
      id: 'stage1-inspect-sesajen',
      label: '🕯️ Periksa Sesajen Pasar',
      x: sWp.x, z: sWp.z, radius: 2.6,
      canInteract: () => !sesajenInspected && !sesajenKicked,
      onInteract: () => {
        sesajenInspected = true;
        sound.playCheckpointChime();
        showSubtitle('Pengemudi', '"Ada sesajen kembang tujuh rupa dan dupa masih menyala di sini... Siapa yang baru saja menaruhnya di tengah pasar gelap begini?"', null, 5.2);
      }
    });
  }

  // Shop 2: Kios Klontong Pak Wira (tegel teraso bintang merah-hitam & lis Yunani)
  const shopWira = buildPlazaShop(-24.0, -15.5, Math.PI * 0.5, 9.2, 7.2, 'KIOS KOLONIAL PAK WIRA', 0.90, mats.starTileMat || colTileFloor);
  const wiraDoor = h.addSwingDoor(shopWira.sg, 0, 3.6, shopWira.localRot, shopWira.ph, 3.45, 1.65, 2.45, 'Pintu Kios Pak Wira', 1.55, true);
  registerPanelHouseDoor(wiraDoor, 'stage1-wira-door', 'Pintu Kios Pak Wira');
  h.addBox(shopWira.sg, -3.4, -1.5, shopWira.localRot, 0.85, 3.6, 2.0, shopWira.ph, mats.expWoodMat, true, 'wira-shelf-l');
  h.addBox(shopWira.sg, 2.8, -1.8, shopWira.localRot, 2.4, 0.85, 0.92, shopWira.ph, mats.expPlankMat, true, 'wira-desk');
  h.spawnTinCanCluster(shopWira.sg, 1.9, -1.8, shopWira.ph + 0.92, 3);
  h.spawnDynamicProp(shopWira.sg, -1.2, 0.6, shopWira.ph, 'crate', 0.2);
  h.spawnDynamicProp(shopWira.sg, 1.0, 1.2, shopWira.ph, 'barrel', 0);

  // Detailed Vintage Kotak Obat P3K (weathered cream enamel tin + rust chips + cross emblem + clasps + carry handle + gauze/bottle)
  const p3kTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 192;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#787d75'; ctx.fillRect(0, 0, 256, 192);
      ctx.strokeStyle = '#3b3731'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, 248, 184);
      // Muted Red Cross Emblem
      ctx.fillStyle = '#6f1d1d';
      ctx.fillRect(114, 44, 28, 84);
      ctx.fillRect(86, 72, 84, 28);
      ctx.fillStyle = '#1f2937'; ctx.font = 'bold 20px monospace'; ctx.textAlign = 'center';
      ctx.fillText('KOTAK P3K • PMR', 128, 158);
      for (let r = 0; r < 14; r++) {
        const g = ctx.createRadialGradient((r * 43) % 256, (r * 61) % 192, 1, (r * 43) % 256, (r * 61) % 192, 18);
        g.addColorStop(0, 'rgba(66,34,18,0.34)'); g.addColorStop(1, 'rgba(66,34,18,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc((r * 43) % 256, (r * 61) % 192, 18, 0, Math.PI * 2); ctx.fill();
      }
    }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  })();
  const p3kTinMat = new T.MeshStandardMaterial({ map: p3kTex, roughness: 0.88, metalness: 0.16, envMapIntensity: 0.01 });
  const bandageMesh = new T.Group();
  bandageMesh.position.set(2.8, shopWira.ph + 0.92, -1.8);
  bandageMesh.scale.setScalar(0.80);
  const p3kBody = new T.Mesh(new T.BoxGeometry(0.46, 0.20, 0.32), p3kTinMat);
  p3kBody.position.y = 0.10; bandageMesh.add(p3kBody);
  const p3kLid = new T.Mesh(new T.BoxGeometry(0.48, 0.04, 0.34), p3kTinMat);
  p3kLid.position.y = 0.215; bandageMesh.add(p3kLid);
  // Chrome latch clasps + carry handle + side gauze roll & amber antiseptic bottle
  for (const cx of [-0.14, 0.14]) {
    const clasp = new T.Mesh(new T.BoxGeometry(0.045, 0.07, 0.03), h.steelMat);
    clasp.position.set(cx, 0.17, 0.168); bandageMesh.add(clasp);
  }
  const handle = new T.Mesh(new T.TorusGeometry(0.075, 0.012, 6, 14, Math.PI), h.steelMat);
  handle.position.set(0, 0.15, 0.17); handle.rotation.x = Math.PI * 0.5; bandageMesh.add(handle);
  const gauzeRoll = new T.Mesh(new T.CylinderGeometry(0.042, 0.042, 0.11, 10), h.paperNoteMat);
  gauzeRoll.rotation.z = Math.PI / 2; gauzeRoll.position.set(0.32, 0.042, 0.05); bandageMesh.add(gauzeRoll);
  const bottle = new T.Mesh(new T.CylinderGeometry(0.032, 0.035, 0.13, 10), new T.MeshStandardMaterial({ color: 0x5c2d12, roughness: 0.28 }));
  bottle.position.set(0.32, 0.065, -0.07); bandageMesh.add(bottle);

  const bandageAura = api.createItemAura({ radius: 0.42, height: 1.20 });
  bandageAura.position.set(2.8, shopWira.ph + 0.925, -1.8);
  shopWira.sg.add(bandageAura);
  shopWira.sg.add(bandageMesh);
  shopWira.sg.updateMatrixWorld(true);
  const bwWp = new T.Vector3(2.8, shopWira.ph, -1.8).applyMatrix4(shopWira.sg.matrixWorld);
  let wiraBandageTaken = false;
  activeSectorInteractables.push({
    id: 'stage1-wira-bandage',
    label: '🩹 Ambil Kotak Perban P3K',
    x: bwWp.x, z: bwWp.z, radius: 2.5,
    canInteract: () => !wiraBandageTaken,
    onInteract: () => {
      wiraBandageTaken = true;
      bandageMesh.visible = false;
      bandageAura.visible = false;
      const st = getStory();
      st.bandages = (st.bandages || 0) + 1;
      sound.playUnlock();
      showToast('🩹 Mendapat 1 Perban P3K! (Tekan [I] Tas saat perlu pulih +35 HP)');
      updateStoryUI();
    }
  });

  // Shop 3: Los Karcis & Gudang Pasar (LOCKED behind 3-Switch Power Puzzle!)
  const shopLos = buildPlazaShop(24.5, -6.5, -Math.PI / 2, 9.6, 7.6, 'LOS KARCIS & GUDANG (1928)', 0.90, mats.starTileMat || colTileFloor);
  const losDoor = h.addSwingDoor(shopLos.sg, 0, 3.8, shopLos.localRot, shopLos.ph, 3.45, 1.65, 2.45, 'Pintu Los Karcis & Gudang', 1.55, true);
  h.spawnDynamicProp(pg, 11.5, -2.5, 0, 'barrel', 0);
  h.spawnDynamicProp(pg, 16.0, -9.2, 0, 'crate', 0.3);
  let losZombieSpawned = false;
  if (getStory().stage1MarketPowerOn && getStory().stage1ReceiptRead) {
    losDoor.isOpen = true; losDoor.angle = 1.55; losDoor.targetAngle = 1.55;
    losDoor.pivot.rotation.y = 1.55;
  }
  activeSectorInteractables.push({
    id: 'stage1-los-door',
    label: () => getStory().stage1MarketPowerOn ? (losDoor.isOpen ? '🚪 Tutup Pintu Los Gudang' : '🔓 Buka Pintu Los Karcis & Gudang') : '🔒 Pintu Los Terkunci Listrik (Nyalakan 3 Panel Pasar)',
    x: losDoor.wx, z: losDoor.wz, radius: 2.6,
    canInteract: () => true,
    onInteract: () => {
      if (!getStory().stage1MarketPowerOn) {
        sound.playNoiseTrap(false);
        showSubtitle('Kait Listrik Mati', '"Pintu kait magnet ini terkunci! Masuk ke 3 ruangan untuk menyalakan panel listrik: 1. Dapur Rumah Indische → 2. Dalam Kios Pak Wira → 3. Ruang Genset Bianglala."', null, 5.5);
        return;
      }
      losDoor.isOpen = !losDoor.isOpen;
      losDoor.targetAngle = losDoor.isOpen ? losDoor.openAngle : 0;
      sound.playUnlock();
      if (losDoor.isOpen && !losZombieSpawned && getStory().mode === 'horror') {
        losZombieSpawned = true;
        const zWx = ap.x + 9.2 * cosPlz + (-5.8) * sinPlz;
        const zWz = ap.z - 9.2 * sinPlz + (-5.8) * cosPlz;
        const zYaw = Math.atan2(losDoor.wx - zWx, losDoor.wz - zWz);
        api.spawnChainedZombie?.(zWx, zWz, zYaw);
        showToast('🧟 Sosok Zombie Berantai menghadang di depan Los Karcis!');
        showSubtitle('Sosok Zombie Berantai!', '"GRAAAHH...!! Sosok tak berlengan penuh darah & rantai mengejar terseok-seok! Angkat tong/benda sekitar [E] lalu lempar [Klik Kiri], atau lawan dengan Linggis!"', null, 6.2);
      }
    }
  });

  // Ruang Genset Bianglala (enclosed dark shed with plain cement tile floor housing Panel 3!)
  const gensetHut = buildPlazaShop(9.5, -31.0, -0.35, 6.2, 5.4, 'RUANG GENSET BIANGLALA', 0.90, mats.plainCementTileMat || colTileFloor);
  const gensetDoor = h.addSwingDoor(gensetHut.sg, 0, 2.7, gensetHut.localRot, gensetHut.ph, 3.45, 1.55, 2.40, 'Pintu Ruang Genset Bianglala', 1.55, true);
  registerPanelHouseDoor(gensetDoor, 'stage1-genset-door', 'Pintu Ruang Genset Bianglala');
  // Detailed weathered diesel generator assembly (textured casing, cooling louvers, skid frame, exhaust muffler & cable)
  {
    const gTex = (() => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 192;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#262d29'; ctx.fillRect(0, 0, 256, 192);
        ctx.strokeStyle = '#141816'; ctx.lineWidth = 6; ctx.strokeRect(4, 4, 248, 184);
        ctx.fillStyle = '#1c221f'; ctx.fillRect(16, 20, 128, 146);
        for (let v = 0; v < 9; v++) {
          ctx.fillStyle = '#0f1311'; ctx.fillRect(26, 30 + v * 14, 108, 6);
        }
        // Gauge cluster & nameplate on right half
        ctx.fillStyle = '#181c1e'; ctx.fillRect(156, 22, 84, 72);
        ctx.fillStyle = '#9ca3af'; ctx.beginPath(); ctx.arc(180, 50, 14, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(216, 50, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#111827'; ctx.fillRect(178, 40, 3, 12); ctx.fillRect(214, 42, 3, 10);
        ctx.fillStyle = '#92400e'; ctx.fillRect(164, 110, 68, 20);
        ctx.fillStyle = '#e5e7eb'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center'; ctx.fillText('DIESEL 15KVA', 198, 124);
        for (let r = 0; r < 12; r++) {
          const rx = (r * 29) % 256, ry = 148 + (r % 4) * 11;
          const rg = ctx.createRadialGradient(rx, ry, 1, rx, ry, 18);
          rg.addColorStop(0, 'rgba(66,30,12,0.36)'); rg.addColorStop(1, 'rgba(66,30,12,0)');
          ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(rx, ry, 18, 0, Math.PI * 2); ctx.fill();
        }
      }
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
    })();
    const gBodyMat = new T.MeshStandardMaterial({ map: gTex, roughness: 0.88, metalness: 0.18, envMapIntensity: 0.01 });
    const gSteelMat = new T.MeshStandardMaterial({ color: 0x22262a, roughness: 0.90, metalness: 0.18, envMapIntensity: 0 });
    const genG = new T.Group();
    genG.position.set(-1.25, gensetHut.ph, -0.65);
    const skid = new T.Mesh(new T.BoxGeometry(1.72, 0.14, 1.16), darkMetalMat);
    skid.position.y = 0.07; genG.add(skid);
    const hull = new T.Mesh(new T.BoxGeometry(1.52, 0.88, 0.96), gBodyMat);
    hull.position.y = 0.58; genG.add(hull);
    const topTank = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 1.12, 10), gSteelMat);
    topTank.rotation.z = Math.PI / 2; topTank.position.set(-0.14, 1.16, -0.22); genG.add(topTank);
    const muffler = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.52, 10), mats.tinRustMat);
    muffler.position.set(-0.42, 1.38, 0.18); genG.add(muffler);
    const tailPipe = new T.Mesh(new T.CylinderGeometry(0.055, 0.06, 1.75, 8), darkMetalMat);
    tailPipe.position.set(-0.42, 2.25, 0.18); genG.add(tailPipe);
    // Dark steel radiator fan grille + spoke blades (muted iron, no chalky glare)
    const grilleRim = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.08, 12), gSteelMat);
    grilleRim.rotation.z = Math.PI / 2; grilleRim.position.set(0.78, 0.58, 0); genG.add(grilleRim);
    for (let sp = 0; sp < 4; sp++) {
      const bar = new T.Mesh(new T.BoxGeometry(0.04, 0.54, 0.04), h.steelMat);
      bar.position.set(0.81, 0.58, 0); bar.rotation.x = (sp / 4) * Math.PI; genG.add(bar);
    }
    const cable = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 2.55, 6), darkWireMat);
    cable.rotation.z = Math.PI / 2; cable.rotation.y = 0.58; cable.position.set(1.38, 0.04, -0.78); genG.add(cable);
    gensetHut.sg.add(genG);
    addWorldWallCollider(gensetHut.sg, -1.25, -0.65, gensetHut.localRot, 0.86, 0.62, 'genset-engine', -999, 999, true);
  }
  h.spawnDynamicProp(gensetHut.sg, 1.75, 0.85, gensetHut.ph, 'barrel', 0);
  h.addCobwebCornerCluster(gensetHut.sg, -2.9, 2.9, -2.5, 2.5, gensetHut.ph + 3.1, 0.90);

  // 3 Detailed Industrial Electrical Breaker Boxes mounted INSIDE 3 separate dark buildings!
  const makeBreakerPanelTex = (num: number, title: string) => {
    const c = document.createElement('canvas'); c.width = 192; c.height = 320;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#333b42'; ctx.fillRect(0, 0, 192, 320);
      ctx.strokeStyle = '#1e2429'; ctx.lineWidth = 10; ctx.strokeRect(5, 5, 182, 310);
      // Recessed door seam + top louvers
      ctx.strokeStyle = '#1b2025'; ctx.lineWidth = 3; ctx.strokeRect(18, 20, 156, 280);
      for (let v = 0; v < 5; v++) {
        ctx.fillStyle = '#161a1d'; ctx.fillRect(34, 34 + v * 11, 124, 5);
      }
      // Yellow-black high-voltage hazard warning plate
      ctx.fillStyle = '#b45309';
      ctx.beginPath(); ctx.moveTo(96, 108); ctx.lineTo(132, 166); ctx.lineTo(60, 166); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#111827'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#111827'; ctx.font = 'bold 28px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('⚡', 96, 156);
      // Stencil panel plate
      ctx.fillStyle = '#1e2429'; ctx.fillRect(28, 182, 136, 52);
      ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 16px monospace'; ctx.fillText(`PANEL #0${num} • 220V`, 96, 205);
      ctx.fillStyle = '#94a3b8'; ctx.font = '12px monospace'; ctx.fillText(title, 96, 224);
      // Soft rust smudges along bottom seam
      for (let r = 0; r < 10; r++) {
        const rg = ctx.createRadialGradient((r * 23) % 192, 278 + (r % 3) * 14, 1, (r * 23) % 192, 278 + (r % 3) * 14, 18);
        rg.addColorStop(0, 'rgba(72,34,14,0.34)'); rg.addColorStop(1, 'rgba(72,34,14,0)');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc((r * 23) % 192, 278 + (r % 3) * 14, 18, 0, Math.PI * 2); ctx.fill();
      }
    }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  };

  const switchSpecs = [
    {
      bit: 1, order: 1, mountGroup: indGrp, mountRot: indRot,
      lx: -4.3, ly: 0.45, lz: -5.20, ry: 0,
      tag: 'DAPUR INDISCHE', label: '⚡ Sakelar 1: Panel Dapur Rumah Indische'
    },
    {
      bit: 2, order: 2, mountGroup: shopWira.sg, mountRot: shopWira.localRot,
      lx: -0.9, ly: shopWira.ph, lz: -3.20, ry: 0,
      tag: 'KIOS PAK WIRA', label: '⚡ Sakelar 2: Panel Dalam Kios Pak Wira'
    },
    {
      bit: 4, order: 3, mountGroup: gensetHut.sg, mountRot: gensetHut.localRot,
      lx: 1.35, ly: gensetHut.ph, lz: -2.30, ry: 0,
      tag: 'RUANG GENSET', label: '⚡ Sakelar 3: Tuas Genset Bianglala'
    }
  ];
  const switchLeds: THREE.MeshBasicMaterial[] = [];
  const switchLevers: THREE.Mesh[] = [];
  switchSpecs.forEach((sw, idx) => {
    const swG = new T.Group();
    swG.position.set(sw.lx, sw.ly, sw.lz);
    swG.rotation.y = sw.ry;
    const panelFaceMat = new T.MeshStandardMaterial({ map: makeBreakerPanelTex(sw.order, sw.tag), roughness: 0.72, metalness: 0.35 });
    // Wall-mounted steel conduit pipe down to floor
    const conduit = new T.Mesh(new T.CylinderGeometry(0.032, 0.032, 0.76, 8), darkMetalMat);
    conduit.position.set(-0.14, 0.38, -0.02); swG.add(conduit);

    const cabinet = new T.Mesh(new T.BoxGeometry(0.60, 1.05, 0.30), darkMetalMat);
    cabinet.position.y = 1.18; swG.add(cabinet);
    const doorFront = new T.Mesh(new T.PlaneGeometry(0.56, 1.00), panelFaceMat);
    doorFront.position.set(0, 1.18, 0.155); swG.add(doorFront);
    const topHood = new T.Mesh(new T.BoxGeometry(0.64, 0.06, 0.36), darkMetalMat);
    topHood.position.set(0, 1.72, 0.02); swG.add(topHood);

    // Recessed pilot bezel + glass LED + hinged side throw-lever
    const ledBezel = new T.Mesh(new T.CylinderGeometry(0.055, 0.06, 0.04, 12), h.steelMat);
    ledBezel.rotation.x = Math.PI / 2; ledBezel.position.set(0.16, 1.54, 0.158); swG.add(ledBezel);
    const ledMat = new T.MeshBasicMaterial({ color: getStory().stage1MarketPowerOn ? 0x22c55e : 0xef4444 });
    switchLeds.push(ledMat);
    const led = new T.Mesh(new T.SphereGeometry(0.038, 10, 10), ledMat);
    led.position.set(0.16, 1.54, 0.175); swG.add(led);

    const lever = new T.Mesh(new T.BoxGeometry(0.06, 0.32, 0.06), h.ironBarMat);
    lever.position.set(0.32, 1.24, 0.08);
    lever.rotation.x = getStory().stage1MarketPowerOn ? -0.6 : 0.55;
    switchLevers.push(lever);
    swG.add(lever);
    const grip = new T.Mesh(new T.CylinderGeometry(0.026, 0.026, 0.11, 8), darkMetalMat);
    grip.rotation.z = Math.PI / 2; grip.position.set(0.05, 0.14, 0); lever.add(grip);

    sw.mountGroup.add(swG);
    addWorldWallCollider(sw.mountGroup, sw.lx, sw.lz, sw.mountRot + sw.ry, 0.34, 0.22, `pasar-panel-${sw.order}`, -999, 999, true);
    sw.mountGroup.updateMatrixWorld(true);
    const swWp = new T.Vector3(sw.lx, sw.ly + 0.9, sw.lz).applyMatrix4(sw.mountGroup.matrixWorld);
    activeSectorInteractables.push({
      id: `stage1-power-sw-${sw.order}`,
      label: sw.label,
      x: swWp.x, z: swWp.z, radius: 2.8,
      canInteract: () => !getStory().stage1MarketPowerOn && ((getStory().stage1PowerMask || 0) & sw.bit) === 0,
      onInteract: () => {
        const st = getStory();
        const needPrevMask = sw.order === 1 ? 0 : (sw.order === 2 ? 1 : 3);
        if ((st.stage1PowerMask || 0) !== needPrevMask) {
          st.stage1PowerMask = 0;
          switchLeds.forEach((m) => m.color.setHex(0xef4444));
          switchLevers.forEach((lv) => { lv.rotation.x = 0.55; });
          sound.playNoiseTrap(false);
          showToast('⚡ Korsleting! Urutan sakelar keliru—reset dari Panel 1 (Dapur Rumah Indische)!');
          showSubtitle('Panel Korsleting', '"Bukan urutan ini! Catatan teknisi di Pos Retribusi menyebut urutan: 1. Dapur Rumah Indische → 2. Dalam Kios Pak Wira → 3. Ruang Genset Bianglala."', null, 5.4);
          return;
        }
        st.stage1PowerMask = (st.stage1PowerMask || 0) | sw.bit;
        switchLeds[idx].color.setHex(0x22c55e);
        switchLevers[idx].rotation.x = -0.6;
        sound.playUnlock();
        if (st.stage1PowerMask === 7) {
          st.stage1MarketPowerOn = true;
          ferrisSpinTimer = 7.5;
          ferrisBulbMats.forEach((bm) => { bm.emissive.setHex(0xd97706); bm.emissiveIntensity = 0.65; });
          sound.playCheckpointChime();
          showToast('⚡ Listrik Pasar Pulih! Kait Pintu Los Gudang terbuka — datangi & buka Pintunya [E]!');
          showSubtitle('Suara Genset Bergema!', '"KRIEEEK—! Bianglala tua mulai bergerak dan kunci listrik Pintu Los Karcis & Gudang terbuka! Cepat buka Pintunya untuk mengambil Nota!"', null, 5.8);
          updateStoryUI();
        } else {
          showToast(`⚡ Sakelar ${sw.order}/3 aktif! Lanjut ke Panel ${sw.order + 1}.`);
        }
      }
    });
  });

  h.addBox(shopLos.sg, 0.2, -1.9, shopLos.localRot, 3.2, 0.9, 0.90, shopLos.ph, mats.expPlankMat, true, 'los-desk');
  h.spawnTinCanCluster(shopLos.sg, -0.9, -1.9, shopLos.ph + 0.91, 3);
  const receiptNote = new T.Mesh(new T.BoxGeometry(0.45, 0.03, 0.34), h.paperNoteMat);
  receiptNote.position.set(0.2, shopLos.ph + 0.93, -1.85); shopLos.sg.add(receiptNote);
  h.spawnDynamicProp(shopLos.sg, -2.5, 0.8, shopLos.ph, 'crate', 0.4);
  h.spawnDynamicProp(shopLos.sg, 2.6, 0.5, shopLos.ph, 'chair', 2.4);
  h.spawnDynamicProp(shopLos.sg, -1.8, -1.2, shopLos.ph, 'barrel', 0);
  shopLos.sg.updateMatrixWorld(true);
  const rcWp = new T.Vector3(0.2, shopLos.ph, -1.85).applyMatrix4(shopLos.sg.matrixWorld);
  activeSectorInteractables.push({
    id: 'stage1-read-receipt',
    label: '🧾 Baca Nota Pengiriman Teh Pasar',
    x: rcWp.x, z: rcWp.z, radius: 2.6,
    canInteract: () => getStory().stage1MarketPowerOn,
    onInteract: () => {
      const st = getStory();
      const tail2 = (st.stage1MandorCode || '1827').slice(2, 4);
      if (!st.stage1ReceiptRead) {
        st.stage1ReceiptRead = true;
        sound.playCheckpointChime();
        updateStoryUI();
      }
      if (openDocumentModal) {
        openDocumentModal({
          id: 'doc-nota-teh',
          title: 'Nota Pengiriman Teh Pasar',
          source: 'Los Karcis & Gudang Pasar',
          style: 'printed',
          header: 'FAKTUR EKSPEDISI TEH & GUDANG',
          subHeader: `No. Faktur Seri: PT-[[${tail2}]] • Koperasi Pasar`,
          lines: [
            'BARANG : 18 PETI DAUN TEH KERING GRADE-A',
            `KODE SERI FAKTUR : PT-[[${tail2}]]`,
            'CATATAN AKUNTAN :',
            '"Gembok brankas kerja memakai [Tanggal Lingkaran Kalender] disambung [2 Digit Nomor Seri Faktur]."'
          ],
          stamp: 'LUNAS',
          footerNote: 'Struk cetakan mesin kasir gudang pasar.',
          targetX: rcWp.x, targetY: shopLos.wy + shopLos.ph + 0.94, targetZ: rcWp.z,
          onAfterClose: () => showToast(`🧾 Seri Faktur tercatat: PT-${tail2}`)
        });
      }
    }
  });

  const buildWoodenMarketCart = (lx: number, lz: number, yaw: number, tag: string) => {
    const cGrp = new T.Group();
    const wx = ap.x + lx * cosPlz + lz * sinPlz;
    const wz = ap.z - lx * sinPlz + lz * cosPlz;
    const wy = api.sampleVisualTerrainSurfaceY ? api.sampleVisualTerrainSurfaceY(wx, wz) : computeWorldTerrainHeight(wx, wz);
    cGrp.position.set(lx, wy - ap.y + 0.16, lz);
    cGrp.rotation.y = yaw;
    pg.add(cGrp);

    // Bed floor & slatted low side walls (open low profile so player & thrown objects see & arc cleanly above!)
    const bedFloor = new T.Mesh(new T.BoxGeometry(1.92, 0.08, 1.06), mats.expPlankMat);
    bedFloor.position.set(0, 0.38, 0); cGrp.add(bedFloor);
    for (const sz of [-0.50, 0.50]) {
      const sideSlats = new T.Mesh(new T.BoxGeometry(1.92, 0.36, 0.07), mats.expWoodMat);
      sideSlats.position.set(0, 0.58, sz); cGrp.add(sideSlats);
    }
    for (const sx of [-0.93, 0.93]) {
      const endSlats = new T.Mesh(new T.BoxGeometry(0.07, 0.36, 1.06), mats.expWoodMat);
      endSlats.position.set(sx, 0.58, 0); cGrp.add(endSlats);
    }
    // Dual large spoked wooden wheels + iron rims + rear handles + front rest legs
    for (const sz of [-0.60, 0.60]) {
      const rim = new T.Mesh(new T.TorusGeometry(0.34, 0.04, 6, 16), darkMetalMat);
      rim.position.set(-0.18, 0.36, sz); cGrp.add(rim);
      for (let sp = 0; sp < 4; sp++) {
        const spoke = new T.Mesh(new T.BoxGeometry(0.64, 0.04, 0.03), mats.expWoodMat);
        spoke.position.set(-0.18, 0.36, sz);
        spoke.rotation.z = (sp * Math.PI) / 4;
        cGrp.add(spoke);
      }
      const handle = new T.Mesh(new T.BoxGeometry(0.65, 0.06, 0.06), mats.expWoodMat);
      handle.position.set(1.18, 0.58, sz * 0.72); cGrp.add(handle);
    }
    const axle = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 1.24, 8), darkMetalMat);
    axle.rotation.x = Math.PI / 2; axle.position.set(-0.18, 0.36, 0); cGrp.add(axle);
    for (const sz of [-0.36, 0.36]) {
      const standLeg = new T.Mesh(new T.BoxGeometry(0.08, 0.38, 0.08), mats.expWoodMat);
      standLeg.position.set(0.74, 0.19, sz); cGrp.add(standLeg);
    }
    // Small goods crate inside tray bed
    const crateIn = new T.Mesh(new T.BoxGeometry(0.54, 0.32, 0.50), mats.woodCrateMat || mats.expPlankMat);
    crateIn.position.set(-0.35, 0.56, 0.05); crateIn.rotation.y = 0.22; cGrp.add(crateIn);

    cGrp.updateMatrixWorld(true);
    addWorldWallCollider(cGrp, 0, 0, pPlazaRot + yaw, 0.98, 0.58, tag, wy - 0.65, wy + 0.78, true);
  };
  buildWoodenMarketCart(-4.5, 6.2, 0.18, 'pasar-cart-1');
  buildWoodenMarketCart(6.2, 7.5, -0.35, 'pasar-cart-2');
  h.spawnDynamicProp(pg, -3.2, 3.8, 0, 'crate', 0.3);
  h.spawnDynamicProp(pg, 4.5, 3.2, 0, 'chair', 1.2);
  h.spawnDynamicProp(pg, 7.5, 5.0, 0, 'barrel', 0);
  h.spawnDynamicProp(pg, -7.2, 4.2, 0, 'barrel', 0);
  // Wild overgrown weeds around outer walls of expanded Pasar Malam
  const pasarWeeds: Array<[number, number, number]> = [];
  for (let i = 0; i < 48; i++) {
    const side = i % 3;
    const u = ((i * 0.37) % 1) - 0.5;
    const wx = side === 0 ? -29.0 - (i % 3) * 0.9 : (side === 1 ? 29.5 + (i % 3) * 0.9 : u * 44.0);
    const wz = side === 2 ? -35.5 - (i % 3) * 0.9 : -3.0 + u * 34.0;
    pasarWeeds.push([wx, wz, 0.85 + (i % 4) * 0.18]);
  }
  h.scatterPerimeterWeeds(pg, ap.x, ap.z, ap.y, pPlazaRot, pasarWeeds);
  exploreZones.push({ id: ap.id, name: ap.name, peaceful: true, group: pg, x: ap.x, y: ap.y, z: ap.z, radius: 48, patPts: [], sectorTag: 'pasar' });

  // 3. KAMPUNG PEMETIK TEH, GUDANG PERKAKAS (LINGGIS) & RUMAH MANDOR (u = 0.70, side = +1)
  const fKamp = frames[Math.floor(0.70 * (frames.length - 1))];
  const kAnchor = {
    id: 'kampungPemetikTeh',
    name: 'Kampung Pemetik Teh & Rumah Mandor',
    x: fKamp.x + fKamp.rx * (fKamp.halfW + 28.0) * 1,
    y: 0,
    z: fKamp.z + fKamp.rz * (fKamp.halfW + 28.0) * 1,
    roadX: fKamp.x,
    roadZ: fKamp.z,
    heading: fKamp.heading - Math.PI / 2,
    isBranch: true, branchId: 3
  };
  kAnchor.y = computeWorldTerrainHeight(kAnchor.x, kAnchor.z);
  const { g: kGrp, rotY: kRot } = createZoneBase(kAnchor, 54, sectorGrp);
  const cosK = Math.cos(kRot), sinK = Math.sin(kRot);

  buildVillageHouse(kGrp, kAnchor, -17.5, -4.5, 0.15, 5.6, 5.0, 2.8, { hidingSpot: true, hideLabel: 'Dalam Pondok Pemetik Teh', wallStyle: 'plank', roofStyle: 'thatch', porchLamp: false });
  buildVillageHouse(kGrp, kAnchor, 17.5, -5.5, -0.18, 5.4, 4.8, 2.75, { hidingSpot: true, hideLabel: 'Dalam Rumah Pekerja Utara', wallStyle: 'lime', roofStyle: 'slate', porchLamp: false });
  buildVillageHouse(kGrp, kAnchor, -15.5, 11.5, Math.PI - 0.12, 5.2, 4.6, 2.7, { hidingSpot: true, hideLabel: 'Dalam Rumah Pekerja Selatan', wallStyle: 'bamboo', roofStyle: 'thatch', porchLamp: false });
  h.spawnDynamicProp(kGrp, -9.5, 4.5, 0, 'crate', 0.4);
  h.spawnDynamicProp(kGrp, 10.5, 5.5, 0, 'barrel', 0);

  // Gudang Perkakas Kampung (Linggis Besi)
  {
    const gx = kAnchor.x + 15.5 * cosK + 8.0 * sinK;
    const gz = kAnchor.z - 15.5 * sinK + 8.0 * cosK;
    const gRot = kRot - Math.PI / 2;
    const gy = h.sampleFootprintMaxY(gx, gz, gRot, 3.2, 3.0);
    const tGrp = new T.Group();
    tGrp.position.set(gx, gy, gz); tGrp.rotation.y = gRot;
    sectorGrp.add(tGrp);
    if (api.registerDamageableShack) api.registerDamageableShack(tGrp, gx, gz, gRot, 3.2, 3.0);
    const ph = 0.25, wh = 2.95;
    h.addBox(tGrp, 0, 0, gRot, 6.2, 5.8, ph + 1.4, ph - (ph + 1.4), mats.expStoneWellMat, false);
    const fl = new T.Mesh(new T.PlaneGeometry(6.0, 5.6), mats.expDirtMat);
    fl.rotation.x = -Math.PI / 2; fl.position.y = ph + 0.02; tGrp.add(fl);
    h.addBox(tGrp, 0, -2.8, gRot, 6.2, 0.34, wh, ph, mats.expWallDarkPlankMat, true, 'tool-shed-b');
    h.addBox(tGrp, -2.95, 0, gRot, 0.34, 5.8, wh, ph, mats.expWallDarkPlankMat, true, 'tool-shed-l');
    h.addBox(tGrp, 2.95, 0, gRot, 0.34, 5.8, wh, ph, mats.expWallDarkPlankMat, true, 'tool-shed-r');
    h.addBox(tGrp, -2.05, 2.8, gRot, 2.0, 0.34, wh, ph, mats.expWallDarkPlankMat, true, 'tool-shed-fl');
    h.addBox(tGrp, 2.05, 2.8, gRot, 2.0, 0.34, wh, ph, mats.expWallDarkPlankMat, true, 'tool-shed-fr');
    const stepPlank = new T.Mesh(new T.BoxGeometry(2.1, 0.14, 0.55), mats.expPlankMat);
    stepPlank.position.set(0, ph * 0.5, 3.05); tGrp.add(stepPlank);
    const rf = new T.Mesh(new T.BoxGeometry(6.8, 0.16, 6.5), mats.tinRustMat);
    rf.position.set(0, ph + wh + 0.22, 0); rf.rotation.x = 0.14; tGrp.add(rf);
    h.addBox(tGrp, 0, -1.8, gRot, 2.8, 0.9, 0.85, ph, mats.expPlankMat, true, 'tool-bench');
    h.spawnDynamicProp(tGrp, -1.6, 0.5, ph, 'crate', 0.2);
    h.spawnDynamicProp(tGrp, 1.7, 0.4, ph, 'barrel', 0);

    h.spawnTinCanCluster(tGrp, -0.8, -1.8, ph + 0.86, 3);
    // Detailed GLB forged gooseneck crowbar resting on workbench inside yellow aura
    const crowG = api.createGlbCrowbar ? api.createGlbCrowbar() : new T.Group();
    crowG.position.set(0.25, ph + 0.90, -1.8);
    crowG.rotation.set(0, 0.25, 0);
    crowG.scale.setScalar(0.96);
    const crowAura = api.createItemAura({ radius: 0.46, height: 1.28 });
    crowAura.position.set(0.25, ph + 0.855, -1.8);
    tGrp.add(crowAura);
    tGrp.add(crowG);
    tGrp.updateMatrixWorld(true);
    const cWp = new T.Vector3(0.25, ph, -1.8).applyMatrix4(tGrp.matrixWorld);
    const cosG = Math.cos(gRot), sinG = Math.sin(gRot);
    h.floorZones.push({
      wx: gx + 3.05 * sinG, wz: gz + 3.05 * cosG, cosR: cosG, sinR: sinG, hx: 1.15, hz: 0.45,
      floorY: gy + ph * 0.5, darkIndoor: false,
      rampY: (_lx, lz) => gy + ph * Math.max(0, Math.min(1, (0.40 - lz) / 0.78))
    });
    h.floorZones.push({ wx: gx, wz: gz, cosR: cosG, sinR: sinG, hx: 3.1, hz: 2.9, floorY: gy + ph, darkIndoor: true, darkLevel: 0.25 });
    activeSectorInteractables.push({
      id: 'stage1-take-crowbar',
      label: '🧰 Ambil Linggis Besi Perkebunan',
      x: cWp.x, z: cWp.z, radius: 2.6,
      canInteract: () => !getStory().hasCrowbar,
      onInteract: () => {
        const st = getStory();
        st.hasCrowbar = true;
        crowG.visible = false;
        crowAura.visible = false;
        sound.playUnlock();
        showToast('🧰 Linggis Besi diambil! Berguna untuk mencongkel pintu terkunci.');
        showSubtitle('Pengemudi', '"Linggis baja berat! Ini pasti berguna untuk membongkar pintu terkunci di Perkebunan Teh nanti."', null, 4.8);
        updateStoryUI();
      }
    });
  }

  // Spacious 2-Story Old Plantation Rumah Mandor (Rumah Pengabdi Setan silhouette + Colonial Kepsek cracked weathered plaster + dark interior!)
  {
    const mx = kAnchor.x + 0.0 * cosK + (-12.0) * sinK;
    const mz = kAnchor.z - 0.0 * sinK + (-12.0) * cosK;
    const mRot = kRot;
    const cosM = Math.cos(mRot), sinM = Math.sin(mRot);
    const my = h.sampleFootprintMaxY(mx, mz, mRot, 8.2, 8.6);
    const mGrp = new T.Group();
    mGrp.position.set(mx, my, mz); mGrp.rotation.y = mRot;
    sectorGrp.add(mGrp);

    // Exterior: dark weathered horizontal wooden plank siding (Rumah Pengabdi Setan clapboard look!)
    const plankCanvas = document.createElement('canvas');
    plankCanvas.width = 256; plankCanvas.height = 256;
    const plCtx = plankCanvas.getContext('2d')!;
    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = 256; bumpCanvas.height = 256;
    const bmCtx = bumpCanvas.getContext('2d')!;
    const plankRows = 12, rowH = 256 / plankRows;
    for (let r = 0; r < plankRows; r++) {
      const py = Math.floor(r * rowH), phRow = Math.ceil(rowH);
      const tone = 66 + ((r * 37) % 18);
      plCtx.fillStyle = `rgb(${tone}, ${Math.round(tone * 0.84)}, ${Math.round(tone * 0.68)})`;
      plCtx.fillRect(0, py, 256, phRow);
      // Horizontal plank grain streaks & subtle weathering
      for (let g = 0; g < 16; g++) {
        const gy = py + 2 + ((g * 5) % Math.max(4, phRow - 4));
        plCtx.fillStyle = g % 2 === 0 ? 'rgba(26,20,14,0.22)' : 'rgba(104,88,70,0.16)';
        plCtx.fillRect((g * 43 + r * 29) % 220, gy, 38 + (g % 3) * 22, 1.5);
      }
      // Subtle top bevel & crisp dark overlap groove at bottom of each horizontal board
      plCtx.fillStyle = 'rgba(115,98,80,0.18)';
      plCtx.fillRect(0, py, 256, 2);
      plCtx.fillStyle = 'rgba(14,10,8,0.72)';
      plCtx.fillRect(0, py + phRow - 3, 256, 3);

      // Matching bump height gradient per clapboard plank
      const bmGrd = bmCtx.createLinearGradient(0, py, 0, py + phRow);
      bmGrd.addColorStop(0, '#888');
      bmGrd.addColorStop(0.84, '#d8d8d8');
      bmGrd.addColorStop(0.92, '#222');
      bmGrd.addColorStop(1, '#111');
      bmCtx.fillStyle = bmGrd;
      bmCtx.fillRect(0, py, 256, phRow);
    }
    const dampGrad = plCtx.createLinearGradient(0, 145, 0, 256);
    dampGrad.addColorStop(0, 'rgba(14,12,9,0)');
    dampGrad.addColorStop(1, 'rgba(14,12,9,0.44)');
    plCtx.fillStyle = dampGrad; plCtx.fillRect(0, 145, 256, 111);

    const extPlankTex = new T.CanvasTexture(plankCanvas);
    extPlankTex.encoding = T.sRGBEncoding;
    extPlankTex.wrapS = extPlankTex.wrapT = T.RepeatWrapping;
    extPlankTex.repeat.set(3, 2);
    const extPlankBump = new T.CanvasTexture(bumpCanvas);
    extPlankBump.wrapS = extPlankBump.wrapT = T.RepeatWrapping;
    extPlankBump.repeat.set(3, 2);

    const extPlasterMat = new T.MeshStandardMaterial({
      map: extPlankTex,
      bumpMap: extPlankBump,
      bumpScale: 0.045,
      color: 0xb8ad9c,
      roughness: 0.94,
      metalness: 0.02,
      envMapIntensity: 0.008
    });

    // Interior: keep grungy damp cracked off-white colonial plaster
    const intPlasterMat = (mats.colonialIntMat || h.plasterDarkMat).clone();
    intPlasterMat.color.setHex(0x746f64);
    intPlasterMat.roughness = 0.98;
    intPlasterMat.envMapIntensity = 0.006;

    const stoneBaseMat = (mats.expStoneWellMat || mats.rockMat).clone();
    stoneBaseMat.color.setHex(0x3a3733);
    stoneBaseMat.roughness = 0.96;
    stoneBaseMat.envMapIntensity = 0.01;
    if (stoneBaseMat.map) { stoneBaseMat.map = stoneBaseMat.map.clone(); stoneBaseMat.map.repeat.set(6, 1.6); stoneBaseMat.map.needsUpdate = true; }
    if (stoneBaseMat.normalMap) { stoneBaseMat.normalMap = stoneBaseMat.normalMap.clone(); stoneBaseMat.normalMap.repeat.set(6, 1.6); stoneBaseMat.normalMap.needsUpdate = true; }

    const darkFloorMat = (mats.expWallDarkPlankMat || mats.expPlankMat).clone();
    darkFloorMat.color.setHex(0x463a2e);
    darkFloorMat.roughness = 0.94;
    darkFloorMat.envMapIntensity = 0.01;

    // Dark Javanese slate tiles with cream floral border frame (Gambar 1 motif) for Rumah Mandor!
    const tileStepMat = (mats.mandorSlateTileMat || mats.colonialTileMat || stoneBaseMat);
    const mandorTileMat = (mats.mandorBorderTileMat || tileStepMat);

    const roofClayMat = (mats.colonialRoofMat || mats.expRoofMat).clone();
    roofClayMat.color.setHex(0x6b5d52);
    roofClayMat.envMapIntensity = 0.01;

    const glassDarkMat = mats.colonialGlassDarkMat || new T.MeshStandardMaterial({ color: 0x090d10, roughness: 0.35, metalness: 0.25 });
    const shutterMat = mats.colonialShutterMat || h.timberDarkMat;
    const doorWoodMat = mats.colonialDoorMat || mats.expWallDarkPlankMat;

    const ph = 0.72, wh = 3.55, wh2 = 3.25, roofH2 = 5.45;
    const groundFloorY = my + ph;
    const gMaxY = groundFloorY + 3.1;
    const f2FloorY = groundFloorY + wh;
    const f2MinY = f2FloorY - 0.5;

    // Helper for weathered cracked off-white plantation wall (dark stone base + cracked off-white exterior/grungy interior)
    const addPlantationWall = (lx: number, lz: number, w: number, d: number, hTot = wh, baseY = ph, tag = 'm-wall', minY = -999, maxY = gMaxY) => {
      const skirtH = Math.min(0.82, hTot * 0.30);
      h.addBox(mGrp, lx, lz, mRot, w, d, skirtH, baseY, stoneBaseMat, false, tag);
      h.addBox(mGrp, lx, lz, mRot, w, d, hTot - skirtH, baseY + skirtH, extPlasterMat, false, tag);
      addWorldWallCollider(mGrp, lx, lz, mRot, w * 0.5, d * 0.5, tag, minY, maxY, minY < 0);
    };

    const addWindowCluster = (lx: number, lz: number, panes = 3, rotY = 0, baseY = ph + 1.05, winH = 1.45) => {
      const wg = new T.Group();
      wg.position.set(lx, baseY + winH * 0.5, lz);
      wg.rotation.y = rotY;
      const totW = panes * 0.78;
      const frame = new T.Mesh(new T.BoxGeometry(totW + 0.16, winH + 0.14, 0.42), shutterMat);
      wg.add(frame);
      const pane = new T.Mesh(new T.BoxGeometry(totW, winH, 0.44), glassDarkMat);
      wg.add(pane);
      for (let p = 1; p < panes; p++) {
        const mull = new T.Mesh(new T.BoxGeometry(0.06, winH, 0.46), shutterMat);
        mull.position.x = -totW * 0.5 + p * 0.78;
        wg.add(mull);
      }
      const midBar = new T.Mesh(new T.BoxGeometry(totW + 0.04, 0.06, 0.46), shutterMat);
      wg.add(midBar);
      mGrp.add(wg);
    };

    // Deep slope-proof dark stone plinth under Main House (15.6 x 12.4), Front Veranda (10.6 x 2.2), & Rear Kitchen Wing (7.0 x 5.8)
    h.addBox(mGrp, 0, 0, mRot, 15.6, 12.4, ph + 2.4, ph - (ph + 2.4), stoneBaseMat, false);
    h.addBox(mGrp, 2.4, 7.0, mRot, 10.6, 2.2, ph + 2.4, ph - (ph + 2.4), stoneBaseMat, false);
    h.addBox(mGrp, 4.0, -8.6, mRot, 7.0, 5.8, ph + 2.4, ph - (ph + 2.4), stoneBaseMat, false);

    // Solid ground-level front plinth colliders left & right of entrance stairs so nobody passes through porch walls!
    addWorldWallCollider(mGrp, -0.55, 8.05, mRot, 2.25, 0.34, 'mandor-plinth-fl', -999, gMaxY, true);
    addWorldWallCollider(mGrp, 5.45, 8.05, mRot, 2.25, 0.34, 'mandor-plinth-fr', -999, gMaxY, true);
    addWorldWallCollider(mGrp, -2.85, 7.0, mRot, 0.25, 1.15, 'mandor-plinth-side-l', -999, gMaxY, true);
    addWorldWallCollider(mGrp, 7.65, 7.0, mRot, 0.25, 1.15, 'mandor-plinth-side-r', -999, gMaxY, true);

    // Low stone planter box framing left of porch stairs (matching reference photo!)
    h.addBox(mGrp, -0.45, 8.25, mRot, 2.1, 1.25, 0.62, ph - 0.1, stoneBaseMat, true, 'mandor-planter', -999, gMaxY);
    h.addBox(mGrp, -0.45, 8.25, mRot, 1.7, 0.85, 0.35, ph + 0.35, mats.expDirtMat, false);

    // Solid grounded Entrance Staircase reaching all the way down to terrain + cheek walls + ramp collider!
    const stairX = 2.45;
    const stairFootWx = mx + stairX * cosM + 10.55 * sinM;
    const stairFootWz = mz - stairX * sinM + 10.55 * cosM;
    const stairGroundLocalY = computeWorldTerrainHeight(stairFootWx, stairFootWz) - my;
    const stairBotY = Math.min(-0.25, stairGroundLocalY - 0.20);
    const frontSteps = Math.max(6, Math.ceil((ph - stairBotY) / 0.16));
    const stepZStart = 10.45, stepZEnd = 8.05, stepSpan = stepZStart - stepZEnd;
    for (let s = 0; s < frontSteps; s++) {
      const t0 = s / frontSteps, t1 = (s + 1) / frontSteps;
      const stepTop = stairBotY + (ph - stairBotY) * t1;
      const stepH = Math.max(0.24, stepTop - stairBotY + 0.35);
      const szCenter = stepZStart - ((t0 + t1) * 0.5) * stepSpan;
      const szDepth = (stepSpan / frontSteps) + 0.18;
      const riser = new T.Mesh(new T.BoxGeometry(2.75, stepH, szDepth), stoneBaseMat);
      riser.position.set(stairX, stepTop - stepH * 0.5, szCenter); riser.receiveShadow = true; mGrp.add(riser);
      const tread = new T.Mesh(new T.BoxGeometry(2.82, 0.06, szDepth + 0.03), tileStepMat);
      tread.position.set(stairX, stepTop + 0.025, szCenter); tread.receiveShadow = true; mGrp.add(tread);
    }
    h.addBox(mGrp, stairX - 1.50, 9.25, mRot, 0.24, 2.55, ph - stairBotY + 0.42, stairBotY, extPlasterMat, true, 'mandor-stair-cheek-l', -999, gMaxY);
    h.addBox(mGrp, stairX + 1.50, 9.25, mRot, 0.24, 2.55, ph - stairBotY + 0.42, stairBotY, extPlasterMat, true, 'mandor-stair-cheek-r', -999, gMaxY);

    const porchFl = new T.Mesh(new T.PlaneGeometry(10.4, 2.2), tileStepMat);
    porchFl.rotation.x = -Math.PI / 2; porchFl.position.set(2.4, ph + 0.02, 7.1); mGrp.add(porchFl);
    const fl1Base = new T.Mesh(new T.PlaneGeometry(15.2, 12.0), tileStepMat);
    fl1Base.rotation.x = -Math.PI / 2; fl1Base.position.set(0, ph + 0.016, 0.2); mGrp.add(fl1Base);
    // Per-room framed Javanese slate & cream floral border floors (never cuts across partitions!)
    for (const [rx, rz, rw, rd] of [
      [0.0, 0.2, 5.28, 11.44],
      [-5.2, 2.6, 4.48, 6.08],
      [-5.2, -3.2, 4.48, 4.88],
      [5.2, -1.7, 4.48, 7.88],
      [5.2, 4.2, 4.48, 3.28],
      [4.0, -8.6, 6.46, 5.26]
    ]) {
      const rFl = new T.Mesh(new T.PlaneGeometry(rw, rd), mandorTileMat);
      rFl.rotation.x = -Math.PI / 2; rFl.position.set(rx, ph + 0.026, rz); mGrp.add(rFl);
    }
    // Porch Pillars
    for (const px of [-2.4, 0.85, 4.05, 7.3]) {
      h.addBox(mGrp, px, 7.9, mRot, 0.26, 0.26, wh - 0.1, ph, extPlasterMat, true, 'mandor-porch-post', -999, gMaxY);
    }

    // Ground Floor Exterior Walls (dull cracked colonial plaster + dark stone base)
    addPlantationWall(-3.4, 6.0, 8.8, 0.36, wh, ph, 'mandor-f1');
    addPlantationWall(5.1, 6.0, 5.4, 0.36, wh, ph, 'mandor-f2');
    const frontMandorDoor = h.addSwingDoor(mGrp, 1.70, 6.0, mRot, ph, wh, 1.42, 2.48, 'Pintu Utama Rumah Mandor', 1.55, true, 0, -999, gMaxY);
    activeSectorInteractables.push({
      id: 'stage1-mandor-front-door',
      label: () => (getStory().stage1FrontDoorLocked && !getStory().stage1SafeUnlocked)
        ? '🔒 Pintu Utama Terkunci! (Cari jalan keluar Balkon / Dapur!)'
        : (frontMandorDoor.isOpen ? '🚪 Tutup Pintu Utama Rumah Mandor' : '🚪 Buka Pintu Utama Rumah Mandor'),
      x: frontMandorDoor.wx, z: frontMandorDoor.wz, radius: 2.6,
      canInteract: () => true,
      onInteract: () => {
        if (getStory().stage1FrontDoorLocked && !getStory().stage1SafeUnlocked) {
          sound.playNoiseTrap(false);
          showSubtitle('Pintu Terbanting Kunci!', '"Pintu utama terkunci rapat dari luar! Cari jalan keluar lewat Pintu Balkon Loteng (Lantai 2) atau Pintu Belakang Dapur!"', null, 5.0);
          return;
        }
        frontMandorDoor.isOpen = !frontMandorDoor.isOpen;
        frontMandorDoor.targetAngle = frontMandorDoor.isOpen ? frontMandorDoor.openAngle : 0;
        sound.playUnlock();
      }
    });
    addWindowCluster(-5.5, 6.0, 3);
    addWindowCluster(-0.9, 6.0, 2);
    addWindowCluster(4.9, 6.0, 3);

    addPlantationWall(-7.6, 0.2, 0.36, 12.0, wh, ph, 'mandor-l');
    addPlantationWall(7.6, 0.2, 0.36, 12.0, wh, ph, 'mandor-r');
    addWindowCluster(-7.6, 4.2, 2, Math.PI / 2);
    addWindowCluster(7.6, 4.2, 2, Math.PI / 2);
    addWindowCluster(7.6, -2.5, 2, Math.PI / 2);

    addPlantationWall(-2.2, -5.8, 11.0, 0.36, wh, ph, 'mandor-b1');
    addPlantationWall(6.2, -5.8, 2.8, 0.36, wh, ph, 'mandor-b2');

    // Rear Kitchen Wing Exterior Walls (x = 0.6..7.4, z = -11.4..-5.8)
    addPlantationWall(0.6, -8.6, 0.34, 5.6, wh - 0.3, ph, 'mandor-kl');
    addPlantationWall(7.4, -8.6, 0.34, 5.6, wh - 0.3, ph, 'mandor-kr');
    addPlantationWall(1.9, -11.4, 2.6, 0.34, wh - 0.3, ph, 'mandor-kb1');
    addPlantationWall(6.1, -11.4, 2.6, 0.34, wh - 0.3, ph, 'mandor-kb2');
    h.addSwingDoor(mGrp, 4.0, -11.4, mRot, ph, wh - 0.3, 1.56, 2.38, 'Pintu Belakang Dapur', 1.55, false, 0, -999, gMaxY);

    // Grungy Stained & Cracked Interior Walls (intPlasterMat!)
    h.addBox(mGrp, -2.8, 0.55, mRot, 0.32, 2.3, wh, ph, intPlasterMat, true, 'mandor-int-l1', -999, gMaxY);
    h.addBox(mGrp, -2.8, 4.7, mRot, 0.32, 2.6, wh, ph, intPlasterMat, true, 'mandor-int-l2', -999, gMaxY);
    h.addSwingDoor(mGrp, -2.8, 2.55, mRot, ph, wh, 1.48, 2.40, 'Pintu Kamar Kiri', 1.55, false, Math.PI / 2, -999, gMaxY);
    h.addBox(mGrp, -5.2, -0.6, mRot, 4.8, 0.32, wh, ph, intPlasterMat, true, 'mandor-int-lb', -999, gMaxY);

    h.addBox(mGrp, 2.8, -3.3, mRot, 0.32, 5.0, wh, ph, intPlasterMat, true, 'mandor-int-r1', -999, gMaxY);
    h.addBox(mGrp, 2.8, 1.65, mRot, 0.32, 1.5, wh, ph, intPlasterMat, true, 'mandor-int-r2', -999, gMaxY);
    h.addSwingDoor(mGrp, 2.8, 0.05, mRot, ph, wh, 1.52, 2.40, 'Pintu Ruang Kerja Mandor', 1.55, false, Math.PI / 2, -999, gMaxY);
    h.addBox(mGrp, 5.2, 2.4, mRot, 4.8, 0.32, wh, ph, intPlasterMat, true, 'mandor-int-rf', -999, gMaxY);

    // Interior Furniture & Interactive Clues (weathered aged colonial timber, stained cushions, cabinets, desk, stove)
    const furnBrassMat = new T.MeshStandardMaterial({ color: 0xb68a36, roughness: 0.36, metalness: 0.85, envMapIntensity: 0.04 });
    const furnFabricMat = mats.wornFabricMat || new T.MeshStandardMaterial({ color: 0x3a3229, roughness: 0.94, envMapIntensity: 0.03 });
    const furnBedSheetMat = mats.wornMattressMat || new T.MeshStandardMaterial({ color: 0x8d8472, roughness: 0.95, envMapIntensity: 0.03 });

    // Living room center table with 4 legs
    {
      const tg = new T.Group(); tg.position.set(-0.6, ph, 2.8);
      const tTop = new T.Mesh(new T.BoxGeometry(1.70, 0.07, 0.90), h.timberDarkMat); tTop.position.y = 0.52; tg.add(tTop);
      const tApron = new T.Mesh(new T.BoxGeometry(1.52, 0.09, 0.72), darkFloorMat); tApron.position.y = 0.44; tg.add(tApron);
      for (const lx of [-0.72, 0.72]) for (const lz of [-0.32, 0.32]) {
        const leg = new T.Mesh(new T.BoxGeometry(0.08, 0.50, 0.08), h.timberDarkMat); leg.position.set(lx, 0.25, lz); tg.add(leg);
      }
      mGrp.add(tg);
      addWorldWallCollider(mGrp, -0.6, 2.8, mRot, 0.85, 0.45, 'mandor-tamu-table', -999, gMaxY, true);
    }
    // Living room sofa with armrests & backrest cushion
    {
      const sg = new T.Group(); sg.position.set(0.6, ph, -4.6);
      const sBase = new T.Mesh(new T.BoxGeometry(1.80, 0.28, 0.84), h.timberDarkMat); sBase.position.y = 0.18; sg.add(sBase);
      const sSeat = new T.Mesh(new T.BoxGeometry(1.56, 0.16, 0.72), furnFabricMat); sSeat.position.set(0, 0.38, 0.04); sg.add(sSeat);
      const sBack = new T.Mesh(new T.BoxGeometry(1.76, 0.52, 0.18), furnFabricMat); sBack.position.set(0, 0.62, -0.32); sg.add(sBack);
      for (const ax of [-0.82, 0.82]) {
        const arm = new T.Mesh(new T.BoxGeometry(0.18, 0.38, 0.82), h.timberDarkMat); arm.position.set(ax, 0.46, 0); sg.add(arm);
      }
      mGrp.add(sg);
      addWorldWallCollider(mGrp, 0.6, -4.6, mRot, 0.90, 0.42, 'mandor-sofa', -999, gMaxY, true);
    }
    // Bedroom bed with headboard, footboard, mattress & pillow
    {
      const bg = new T.Group(); bg.position.set(-6.2, ph, 4.2);
      const bFr = new T.Mesh(new T.BoxGeometry(1.65, 0.24, 2.25), h.timberDarkMat); bFr.position.y = 0.20; bg.add(bFr);
      const bMt = new T.Mesh(new T.BoxGeometry(1.52, 0.22, 2.10), furnBedSheetMat); bMt.position.y = 0.42; bg.add(bMt);
      const bHb = new T.Mesh(new T.BoxGeometry(1.66, 0.98, 0.11), doorWoodMat); bHb.position.set(0, 0.52, 1.08); bg.add(bHb);
      const bFb = new T.Mesh(new T.BoxGeometry(1.66, 0.54, 0.09), doorWoodMat); bFb.position.set(0, 0.30, -1.08); bg.add(bFb);
      const bPil = new T.Mesh(new T.BoxGeometry(0.95, 0.13, 0.40), intPlasterMat); bPil.position.set(0, 0.58, 0.72); bg.add(bPil);
      mGrp.add(bg);
      addWorldWallCollider(mGrp, -6.2, 4.2, mRot, 0.82, 1.12, 'mandor-bed', -999, gMaxY, true);
    }
    // Antique 2-door teak wardrobe ("lemari") with cornice, recessed door panels, brass knobs & drawer
    {
      const wg = new T.Group(); wg.position.set(-4.2, ph, 0.15);
      for (const fx of [-0.62, 0.62]) for (const fz of [-0.28, 0.28]) {
        const leg = new T.Mesh(new T.BoxGeometry(0.09, 0.14, 0.09), h.timberDarkMat); leg.position.set(fx, 0.07, fz); wg.add(leg);
      }
      const wBody = new T.Mesh(new T.BoxGeometry(1.45, 1.88, 0.70), doorWoodMat); wBody.position.y = 1.06; wg.add(wBody);
      const wCrown = new T.Mesh(new T.BoxGeometry(1.55, 0.10, 0.78), h.timberDarkMat); wCrown.position.y = 2.04; wg.add(wCrown);
      for (const dx of [-0.34, 0.34]) {
        const dPan = new T.Mesh(new T.BoxGeometry(0.58, 1.24, 0.04), h.timberDarkMat); dPan.position.set(dx, 1.26, 0.36); wg.add(dPan);
        const knob = new T.Mesh(new T.SphereGeometry(0.032, 8, 8), furnBrassMat); knob.position.set(dx + (dx < 0 ? 0.20 : -0.20), 1.22, 0.40); wg.add(knob);
      }
      const wDrw = new T.Mesh(new T.BoxGeometry(1.26, 0.30, 0.04), h.timberDarkMat); wDrw.position.set(0, 0.42, 0.36); wg.add(wDrw);
      for (const kx of [-0.28, 0.28]) {
        const pull = new T.Mesh(new T.BoxGeometry(0.09, 0.03, 0.03), furnBrassMat); pull.position.set(kx, 0.42, 0.39); wg.add(pull);
      }
      mGrp.add(wg);
      addWorldWallCollider(mGrp, -4.2, 0.15, mRot, 0.72, 0.36, 'mandor-wardrobe', -999, gMaxY, true);
    }
    const calBoard = new T.Mesh(new T.BoxGeometry(0.95, 1.15, 0.08), h.makeSignMat('KALENDER MERAH', '#c8c0b0', '#991b1b', '#7f1d1d', 34));
    calBoard.position.set(-7.36, ph + 1.85, 2.2); calBoard.rotation.y = Math.PI / 2; mGrp.add(calBoard);

    // Study desk with legs & drawer pedestal
    {
      const dg = new T.Group(); dg.position.set(6.2, ph, -2.0);
      const dTop = new T.Mesh(new T.BoxGeometry(0.95, 0.07, 1.85), h.timberDarkMat); dTop.position.y = 0.78; dg.add(dTop);
      const dPed = new T.Mesh(new T.BoxGeometry(0.84, 0.72, 0.56), doorWoodMat); dPed.position.set(0, 0.36, -0.58); dg.add(dPed);
      for (const lz of [-0.74, -0.42]) {
        const pull = new T.Mesh(new T.BoxGeometry(0.03, 0.03, 0.12), furnBrassMat); pull.position.set(-0.44, 0.54, lz); dg.add(pull);
      }
      for (const lx of [-0.36, 0.36]) {
        const leg = new T.Mesh(new T.BoxGeometry(0.08, 0.74, 0.08), h.timberDarkMat); leg.position.set(lx, 0.37, 0.80); dg.add(leg);
      }
      mGrp.add(dg);
      addWorldWallCollider(mGrp, 6.2, -2.0, mRot, 0.48, 0.92, 'mandor-desk', -999, gMaxY, true);
    }
    // Detailed Antique Steel Bank Vault Safe ("Brankas Kombinasi")
    const safeGroup = new T.Group();
    safeGroup.position.set(6.5, ph, -4.7);
    safeGroup.rotation.y = -1.25;
    const safeBodyMat = new T.MeshStandardMaterial({ color: 0x1e252c, roughness: 0.48, metalness: 0.78 });
    const safeTrimMat = new T.MeshStandardMaterial({ color: 0x11161b, roughness: 0.38, metalness: 0.85 });
    const safeBrassMat = new T.MeshStandardMaterial({ color: 0xc2933a, roughness: 0.32, metalness: 0.88 });
    const safeChromeMat = new T.MeshStandardMaterial({ color: 0xb6c0c9, roughness: 0.24, metalness: 0.92 });
    for (const fx of [-0.38, 0.38]) for (const fz of [-0.32, 0.32]) {
      const foot = new T.Mesh(new T.CylinderGeometry(0.065, 0.08, 0.09, 10), safeTrimMat);
      foot.position.set(fx, 0.045, fz); safeGroup.add(foot);
    }
    const sCabinet = new T.Mesh(new T.BoxGeometry(0.96, 1.10, 0.82), safeBodyMat);
    sCabinet.position.y = 0.64; sCabinet.castShadow = true; safeGroup.add(sCabinet);
    const sTopCrown = new T.Mesh(new T.BoxGeometry(1.02, 0.07, 0.88), safeTrimMat);
    sTopCrown.position.y = 1.21; safeGroup.add(sTopCrown);
    const sBotSkirt = new T.Mesh(new T.BoxGeometry(1.00, 0.06, 0.86), safeTrimMat);
    sBotSkirt.position.y = 0.11; safeGroup.add(sBotSkirt);
    // Recessed thick heavy door on +Z face + perimeter bevel frame + dual side barrel hinges
    const sDoorFrame = new T.Mesh(new T.BoxGeometry(0.84, 0.96, 0.05), safeTrimMat);
    sDoorFrame.position.set(0, 0.64, 0.415); safeGroup.add(sDoorFrame);
    const sDoorLeaf = new T.Mesh(new T.BoxGeometry(0.74, 0.86, 0.06), safeBodyMat);
    sDoorLeaf.position.set(0, 0.64, 0.44); safeGroup.add(sDoorLeaf);
    for (const hy of [0.36, 0.92]) {
      const hinge = new T.Mesh(new T.CylinderGeometry(0.042, 0.042, 0.16, 10), safeBrassMat);
      hinge.position.set(-0.40, hy, 0.445); safeGroup.add(hinge);
    }
    // Engraved brass nameplate ("BRANDKAST 1924")
    const sPlaque = new T.Mesh(new T.BoxGeometry(0.36, 0.085, 0.02), h.makeSignMat('BRANDKAST', '#1f1810', '#b45309', '#fde68a', 26));
    sPlaque.position.set(0, 1.00, 0.475); safeGroup.add(sPlaque);
    // Combination dial (0-90 numbered canvas dial + chrome ring + red marker)
    const dialCan = document.createElement('canvas'); dialCan.width = 128; dialCan.height = 128;
    const dCtx = dialCan.getContext('2d');
    if (dCtx) {
      dCtx.fillStyle = '#0f172a'; dCtx.beginPath(); dCtx.arc(64, 64, 60, 0, Math.PI * 2); dCtx.fill();
      dCtx.strokeStyle = '#cbd5e1'; dCtx.lineWidth = 4; dCtx.stroke();
      for (let t = 0; t < 24; t++) {
        const a = (t / 24) * Math.PI * 2;
        dCtx.strokeStyle = t % 6 === 0 ? '#f8fafc' : '#94a3b8'; dCtx.lineWidth = t % 6 === 0 ? 3 : 1.5;
        dCtx.beginPath(); dCtx.moveTo(64 + Math.cos(a) * 42, 64 + Math.sin(a) * 42);
        dCtx.lineTo(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54); dCtx.stroke();
      }
      dCtx.fillStyle = '#ef4444'; dCtx.fillRect(62, 6, 4, 14);
    }
    const dialTex = new T.CanvasTexture(dialCan); dialTex.encoding = T.sRGBEncoding;
    const sDialRim = new T.Mesh(new T.CylinderGeometry(0.095, 0.105, 0.04, 16), safeChromeMat);
    sDialRim.rotation.x = Math.PI / 2; sDialRim.position.set(-0.12, 0.78, 0.48); safeGroup.add(sDialRim);
    const sDialFace = new T.Mesh(new T.CircleGeometry(0.085, 18), new T.MeshBasicMaterial({ map: dialTex }));
    sDialFace.position.set(-0.12, 0.78, 0.502); safeGroup.add(sDialFace);
    const sDialKnob = new T.Mesh(new T.CylinderGeometry(0.036, 0.042, 0.045, 12), safeChromeMat);
    sDialKnob.rotation.x = Math.PI / 2; sDialKnob.position.set(-0.12, 0.78, 0.515); safeGroup.add(sDialKnob);
    // 3-spoke heavy brass vault wheel + keyhole plate + locking bar bolts
    const wheelG = new T.Group();
    wheelG.position.set(0.14, 0.62, 0.515);
    const wRing = new T.Mesh(new T.TorusGeometry(0.115, 0.018, 8, 18), safeBrassMat);
    wheelG.add(wRing);
    const wHub = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.045, 10), safeBrassMat);
    wHub.rotation.x = Math.PI / 2; wheelG.add(wHub);
    for (let sp = 0; sp < 3; sp++) {
      const spk = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.22, 6), safeBrassMat);
      spk.rotation.z = (sp / 3) * Math.PI; wheelG.add(spk);
    }
    safeGroup.add(wheelG);
    const sKeyPlate = new T.Mesh(new T.BoxGeometry(0.06, 0.11, 0.025), safeBrassMat);
    sKeyPlate.position.set(-0.12, 0.54, 0.478); safeGroup.add(sKeyPlate);
    for (const bx of [-0.34, 0.34]) for (const by of [0.38, 0.64, 0.90]) {
      const rivet = new T.Mesh(new T.SphereGeometry(0.018, 6, 6), safeChromeMat);
      rivet.position.set(bx, by, 0.47); safeGroup.add(rivet);
    }
    mGrp.add(safeGroup);
    addWorldWallCollider(mGrp, 6.5, -4.7, mRot, 0.55, 0.50, 'mandor-safe-col', -999, gMaxY, true);
    h.addBox(mGrp, 1.6, -9.8, mRot, 1.5, 2.4, 0.88, ph, stoneBaseMat, true, 'mandor-stove', -999, gMaxY);
    h.addBox(mGrp, 6.2, -9.2, mRot, 1.4, 1.9, 0.78, ph, darkFloorMat, true, 'mandor-kitchen-tbl', -999, gMaxY);

    h.spawnDynamicProp(mGrp, 1.2, 3.6, ph, 'chair', 0.4);
    h.spawnDynamicProp(mGrp, -1.5, 1.4, ph, 'chair', 1.8);
    h.spawnDynamicProp(mGrp, 5.2, -1.2, ph, 'chair', 2.4);
    h.spawnDynamicProp(mGrp, 2.2, -8.2, ph, 'crate', 0.3);
    h.spawnDynamicProp(mGrp, 5.2, -7.8, ph, 'barrel', 0);
    h.addCobwebCornerCluster(mGrp, -7.2, 7.2, -10.2, 5.0, ph + wh - 0.08, 1.0);
    h.addCobwebCornerCluster(mGrp, -7.2, 7.2, -10.2, 5.0, ph + wh * 2 - 0.08, 1.05);

    // Interior Timber Staircase ascending to 2nd Floor Attic (textured wood treads, risers, stringers & solid under-stair spandrel)
    const stairSteps = 12;
    for (let s = 0; s < stairSteps; s++) {
      const frac = (s + 0.5) / stairSteps;
      const stepTop = ph + ((s + 1) / stairSteps) * wh;
      const tread = new T.Mesh(new T.BoxGeometry(2.16, 0.08, 0.38), darkFloorMat);
      tread.position.set(-6.1, stepTop - 0.04, -5.0 + frac * 4.0);
      mGrp.add(tread);
      const riser = new T.Mesh(new T.BoxGeometry(2.10, wh / stairSteps + 0.04, 0.07), h.timberDarkMat);
      riser.position.set(-6.1, stepTop - (wh / stairSteps) * 0.5, -5.0 + (s / stairSteps) * 4.0 + 0.03);
      mGrp.add(riser);
    }
    const inStrLen = Math.hypot(4.0, wh);
    const inStrAng = Math.atan2(wh, 4.0);
    for (const sx of [-7.14, -5.06]) {
      const str = new T.Mesh(new T.BoxGeometry(0.12, 0.24, inStrLen), h.timberDarkMat);
      str.position.set(sx, ph + wh * 0.5 - 0.14, -3.0);
      str.rotation.x = -inStrAng;
      mGrp.add(str);
      const rail = new T.Mesh(new T.BoxGeometry(0.08, 0.08, inStrLen), h.timberDarkMat);
      rail.position.set(sx, ph + wh * 0.5 + 0.86, -3.0);
      rail.rotation.x = -inStrAng;
      mGrp.add(rail);
    }
    // Weathered wooden bookshelf/console tucked cleanly beneath the high end of the stairs (no plaster box clipping!)
    {
      const bsG = new T.Group();
      bsG.position.set(-6.1, ph, -1.55);
      const bsW = 1.68, bsH = 1.56, bsD = 0.56;
      for (const lx of [-bsW * 0.44, bsW * 0.44]) for (const lz of [-bsD * 0.40, bsD * 0.40]) {
        const leg = new T.Mesh(new T.BoxGeometry(0.08, 0.14, 0.08), h.timberDarkMat);
        leg.position.set(lx, 0.07, lz); bsG.add(leg);
      }
      const backP = new T.Mesh(new T.BoxGeometry(bsW - 0.06, bsH - 0.14, 0.04), h.timberDarkMat);
      backP.position.set(0, 0.14 + (bsH - 0.14) * 0.5, -bsD * 0.5 + 0.02); bsG.add(backP);
      for (const sx of [-bsW * 0.5 + 0.04, bsW * 0.5 - 0.04]) {
        const sideP = new T.Mesh(new T.BoxGeometry(0.06, bsH - 0.14, bsD), darkFloorMat);
        sideP.position.set(sx, 0.14 + (bsH - 0.14) * 0.5, 0); bsG.add(sideP);
      }
      for (const sy of [0.16, 0.62, 1.08, bsH]) {
        const shelf = new T.Mesh(new T.BoxGeometry(bsW + 0.04, 0.05, bsD + 0.04), darkFloorMat);
        shelf.position.set(0, sy, 0); bsG.add(shelf);
      }
      // Dusty worn books & old ledgers on shelves
      const bookCols = [0x3d241c, 0x26322b, 0x453b2c, 0x3b1f22, 0x2c2b33];
      for (let row = 0; row < 2; row++) {
        const baseSy = row === 0 ? 0.645 : 1.105;
        for (let bi = 0; bi < 7; bi++) {
          const bkH = 0.24 + ((bi * 17 + row * 7) % 9) * 0.014;
          const bkM = new T.Mesh(
            new T.BoxGeometry(0.055, bkH, 0.22),
            new T.MeshStandardMaterial({ color: bookCols[(bi + row * 2) % bookCols.length], roughness: 0.96, envMapIntensity: 0.01 })
          );
          bkM.position.set(-0.56 + bi * 0.15 + (row * 0.06), baseSy + bkH * 0.5, 0.04);
          if (bi === 5) bkM.rotation.z = -0.18;
          bsG.add(bkM);
        }
      }
      mGrp.add(bsG);
    }
    // Floor-1-only bookshelf collider tucked under the high end of the stairs (never blocks climbing!)
    addWorldWallCollider(mGrp, -6.1, -1.55, mRot, 0.88, 0.34, 'mandor-stair-under', -999, groundFloorY + 1.55, true);
    h.addBox(mGrp, -4.95, -3.35, mRot, 0.22, 4.45, 1.05, ph + wh, h.timberDarkMat, true, 'mandor-stair-rail', f2MinY, 999);
    h.addBox(mGrp, -6.1, -5.55, mRot, 2.35, 0.22, 1.05, ph + wh, h.timberDarkMat, true, 'mandor-stair-rail-back', f2MinY, 999);

    // Full-Width 2nd Floor Deck (top = Javanese tiles, bottom = weathered timber plank ceiling!) + Front Balcony
    const deckY = ph + wh;
    const slabMats = [h.timberDarkMat, h.timberDarkMat, mandorTileMat, darkFloorMat, h.timberDarkMat, h.timberDarkMat];
    const makeFloorSlab = (lx: number, lz: number, w: number, d: number, yPos = deckY) => {
      const slab = new T.Mesh(new T.BoxGeometry(w, 0.18, d), slabMats);
      slab.position.set(lx, yPos - 0.08, lz);
      mGrp.add(slab);
    };
    makeFloorSlab(1.25, 0.1, 12.5, 11.6);
    makeFloorSlab(-6.2, 2.45, 2.6, 6.9);
    makeFloorSlab(-3.0, 6.85, 5.8, 1.85, deckY);
    // Exposed weathered timber ceiling joists across 1st floor ceiling
    for (const bz of [-3.6, -1.2, 1.2, 3.6]) {
      const beam = new T.Mesh(new T.BoxGeometry(12.2, 0.14, 0.18), h.timberDarkMat);
      beam.position.set(1.2, deckY - 0.22, bz);
      mGrp.add(beam);
    }
    for (const bx of [-5.5, -3.0, -0.5]) {
      const strut = new T.Mesh(new T.BoxGeometry(0.16, 1.75, 0.16), h.timberDarkMat);
      strut.position.set(bx, deckY - 0.72, 6.6);
      strut.rotation.x = 0.65;
      mGrp.add(strut);
    }
    h.addBox(mGrp, -3.0, 7.68, mRot, 5.8, 0.22, 1.15, deckY, extPlasterMat, true, 'mandor-balc-f', f2MinY, 999);
    // Leave left balcony edge (-5.8, z=6.85) open to connect Exterior Wooden Emergency Staircase down to front lawn!
    h.addBox(mGrp, -0.2, 6.85, mRot, 0.22, 1.85, 1.15, deckY, extPlasterMat, true, 'mandor-balc-r', f2MinY, 999);
    for (let es = 0; es < 10; es++) {
      const f = (es + 0.5) / 10;
      const step = new T.Mesh(new T.BoxGeometry(0.42, 0.14, 1.45), h.timberDarkMat);
      step.position.set(-5.95 - f * 3.4, deckY * (1 - f), 6.85);
      mGrp.add(step);
    }
    // Structural diagonal stringer beams, grounded stone landing plinth, support posts & handrail (no floating steps!)
    const strLen = Math.hypot(3.6, deckY);
    const strAng = Math.atan2(deckY, 3.6);
    for (const sz of [6.18, 7.52]) {
      const stringer = new T.Mesh(new T.BoxGeometry(strLen, 0.24, 0.14), h.timberDarkMat);
      stringer.position.set(-7.65, deckY * 0.5 - 0.12, sz);
      stringer.rotation.z = strAng;
      mGrp.add(stringer);
      const rail = new T.Mesh(new T.BoxGeometry(strLen, 0.08, 0.08), h.timberDarkMat);
      rail.position.set(-7.65, deckY * 0.5 + 0.88, sz);
      rail.rotation.z = strAng;
      mGrp.add(rail);
    }
    const landingPad = new T.Mesh(new T.BoxGeometry(1.25, 1.35, 1.75), stoneBaseMat);
    landingPad.position.set(-9.65, -0.58, 6.85);
    mGrp.add(landingPad);
    for (const [px, pyTop] of [[-5.95, deckY], [-7.65, deckY * 0.52], [-9.25, 0.25]]) {
      for (const pz of [6.18, 7.52]) {
        const postH = pyTop + 1.2;
        const post = new T.Mesh(new T.BoxGeometry(0.16, postH, 0.16), h.timberDarkMat);
        post.position.set(px, pyTop - postH * 0.5, pz);
        mGrp.add(post);
        const railPost = new T.Mesh(new T.BoxGeometry(0.08, 0.98, 0.08), h.timberDarkMat);
        railPost.position.set(px, pyTop + 0.44, pz);
        mGrp.add(railPost);
      }
    }
    const escWx = mx + (-7.65) * cosM + 6.85 * sinM, escWz = mz - (-7.65) * sinM + 6.85 * cosM;
    h.floorZones.push({
      wx: escWx, wz: escWz, cosR: cosM, sinR: sinM, hx: 1.85, hz: 0.90,
      floorY: f2FloorY * 0.5, darkIndoor: false,
      rampY: (lx) => {
        const frac = Math.max(0, Math.min(1, (-lx + 1.8) / 3.6));
        return groundFloorY + (1 - frac) * wh;
      }
    });

    // Cracked Cursed Mirror inside Bedroom & Polaroid Photo Climax on 2nd Floor Attic Trunk
    const mirrorFrm = new T.Mesh(new T.BoxGeometry(0.08, 1.35, 0.86), doorWoodMat);
    mirrorFrm.position.set(-7.38, ph + 1.65, -0.1); mGrp.add(mirrorFrm);
    const mirrorGlass = new T.Mesh(new T.PlaneGeometry(0.72, 1.18), new T.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.22 }));
    mirrorGlass.position.set(-7.33, ph + 1.65, -0.1); mirrorGlass.rotation.y = Math.PI / 2; mGrp.add(mirrorGlass);
    mGrp.updateMatrixWorld(true);
    const mirWp = new T.Vector3(-6.4, ph, -0.1).applyMatrix4(mGrp.matrixWorld);
    let mirrorChecked = false;
    activeSectorInteractables.push({
      id: 'stage1-mandor-mirror',
      label: '🪞 Periksa Cermin Retak (Matikan Senter [L] dulu!)',
      x: mirWp.x, z: mirWp.z, radius: 2.4,
      canInteract: () => !mirrorChecked,
      onInteract: () => {
        mirrorChecked = true;
        const flOn = playerPos ? !!playerPos().flashlightOn : false;
        if (flOn) {
          if (triggerSompralViolation) triggerSompralViolation('Menyorot cermin kamar tua dengan senter menyala!', 1);
          return;
        }
        const st = getStory();
        st.sanity = Math.min(100, (st.sanity ?? 100) + 12);
        sound.playCheckpointChime();
        showToast('🪞 Kamu mematikan senter tepat waktu (+12% Fokus)');
        showSubtitle('Goresan Cermin Tua', '"Tertulis tipis di bingkai cermin: \'Jika pintu depan terkunci saat naik loteng, turunlah lewat Pintu Balkon sebelah tangga darurat.\'"', null, 5.4);
        updateStoryUI();
      }
    });

    // Detailed Vintage Box/Rangefinder Camera + Sepia Polaroid Photo Print on Floor 2 Trunk
    const polaroidMesh = new T.Group();
    polaroidMesh.position.set(1.5, deckY + 0.72, -2.2);
    const camLeatherMat = new T.MeshStandardMaterial({ color: 0x16181c, roughness: 0.85 });
    const camGlassMat = new T.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.88, roughness: 0.12 });
    const camBody = new T.Mesh(new T.BoxGeometry(0.24, 0.15, 0.12), camLeatherMat);
    camBody.position.set(-0.18, 0.075, -0.04); camBody.rotation.y = 0.35; polaroidMesh.add(camBody);
    const camTop = new T.Mesh(new T.BoxGeometry(0.245, 0.045, 0.125), h.steelMat);
    camTop.position.set(-0.18, 0.16, -0.04); camTop.rotation.y = 0.35; polaroidMesh.add(camTop);
    const camLens = new T.Mesh(new T.CylinderGeometry(0.052, 0.056, 0.08, 14), h.steelMat);
    camLens.rotation.x = Math.PI / 2; camLens.position.set(-0.15, 0.075, 0.04); polaroidMesh.add(camLens);
    const camOptic = new T.Mesh(new T.CylinderGeometry(0.038, 0.038, 0.015, 14), camGlassMat);
    camOptic.rotation.x = Math.PI / 2; camOptic.position.set(-0.15, 0.075, 0.08); polaroidMesh.add(camOptic);
    const flashBar = new T.Mesh(new T.BoxGeometry(0.07, 0.04, 0.05), h.steelMat);
    flashBar.position.set(-0.22, 0.195, -0.04); flashBar.rotation.y = 0.35; polaroidMesh.add(flashBar);
    // Sepia Polaroid Photo Print beside the camera
    const polCard = new T.Mesh(new T.BoxGeometry(0.28, 0.012, 0.32), h.paperNoteMat);
    polCard.position.set(0.14, 0.008, 0.06); polCard.rotation.y = -0.22; polaroidMesh.add(polCard);
    const polImg = new T.Mesh(new T.PlaneGeometry(0.23, 0.22), new T.MeshStandardMaterial({ color: 0x2f2920, roughness: 0.9 }));
    polImg.rotation.x = -Math.PI / 2; polImg.position.set(0.14, 0.016, 0.04); polImg.rotation.z = -0.22; polaroidMesh.add(polImg);
    mGrp.add(polaroidMesh);
    const polWp = new T.Vector3(1.5, deckY, -2.2).applyMatrix4(mGrp.matrixWorld);
    activeSectorInteractables.push({
      id: 'stage1-mandor-polaroid',
      label: '📸 Periksa Foto Polaroid di Peti Loteng',
      x: polWp.x, z: polWp.z, radius: 2.6,
      canInteract: () => !getStory().stage1MandorPhotoFound,
      onInteract: () => {
        const st = getStory();
        st.stage1MandorPhotoFound = true;
        st.stage1FrontDoorLocked = true;
        frontMandorDoor.isOpen = false;
        frontMandorDoor.targetAngle = 0;
        sound.playNoiseTrap(false);
        updateStoryUI();
        const lockTrap = () => {
          showToast('🚪 BRAK—! Pintu utama di lantai 1 terbanting terkunci! Ada suara gergaji mesin di bawah—kabur lewat Balkon / Dapur!');
          showSubtitle('Jebakan Rumah Mandor', '"Pintu utama di lantai bawah terkunci dari luar dan terdengar deru gergaji mesin! Ambil Kunci Brankas jika belum, lalu kabur lewat Pintu Balkon Loteng atau Pintu Belakang Dapur!"', null, 6.4);
          api.spawnZombie?.(mx + 1.4, mz + 2.8, Math.PI, { variant: 'chainsaw', hp: 140, speedMult: 0.96, aggroRange: 48 });
        };
        if (openDocumentModal) {
          openDocumentModal({
            id: 'doc-polaroid-mandor',
            title: 'Foto Polaroid Rahasia Mandor',
            source: 'Loteng Lantai 2 Rumah Mandor',
            style: 'handwritten',
            header: 'BALIK FOTO POLAROID 02:10 WIB',
            subHeader: 'Ditemukan di Peti Loteng Lantai 2',
            lines: [
              'Foto menampilkan mobil Raka sedang ditarik truk derek melewati Portal Kebun Teh.',
              'Tulisan tergesa-gesa di balik kertas foto:',
              '"[[MANDOR SENDIRI YANG MEMBAWA RAKA]] ke Gudang Pengeringan Atas—bukan kecelakaan!"'
            ],
            stamp: 'RAHASIA',
            footerNote: 'Foto Polaroid lama bertuliskan tinta pena biru.',
            targetX: polWp.x, targetY: my + deckY + 0.74, targetZ: polWp.z,
            onAfterClose: lockTrap
          });
        } else {
          lockTrap();
        }
      }
    });

    // 2nd Floor Front Attic Wall (full 15.2m width, tall 3.25m walls) + Balcony Door [E] + Spacious Partitioned Rooms
    addPlantationWall(-6.55, 6.0, 2.2, 0.32, wh2, deckY, 'mandor-f2-l', f2MinY, 999);
    addPlantationWall(3.65, 6.0, 8.2, 0.32, wh2, deckY, 'mandor-f2-r', f2MinY, 999);
    addWindowCluster(-3.8, 6.0, 4, 0, deckY + 0.95, 1.55);
    h.addBox(mGrp, -3.8, 6.0, mRot, 3.4, 0.30, 0.95, deckY, extPlasterMat, true, 'mandor-f2-winwall', f2MinY, 999);
    h.addBox(mGrp, -3.8, 6.0, mRot, 3.4, 0.30, 0.75, deckY + 2.50, extPlasterMat, false, 'mandor-f2-winhdr');
    h.addSwingDoor(mGrp, -1.25, 6.0, mRot, deckY, wh2, 1.38, 2.32, 'Pintu Balkon Loteng', 1.55, false, 0, f2MinY, 999);

    // Full-perimeter 2nd floor solid exterior walls aligned cleanly to 1st floor (-7.6..+7.6, z = -5.8..+6.0)
    addPlantationWall(-7.6, 0.1, 0.34, 12.0, wh2, deckY, 'mandor-f2-wl', f2MinY, 999);
    addPlantationWall(7.6, 0.1, 0.34, 12.0, wh2, deckY, 'mandor-f2-wr', f2MinY, 999);
    addPlantationWall(0.0, -5.8, 15.5, 0.34, wh2, deckY, 'mandor-f2-wb', f2MinY, 999);
    addWindowCluster(-7.6, 2.6, 2, Math.PI / 2, deckY + 0.95, 1.45);
    addWindowCluster(7.6, 2.6, 2, Math.PI / 2, deckY + 0.95, 1.45);
    addWindowCluster(7.6, -2.6, 2, Math.PI / 2, deckY + 0.95, 1.45);

    // 2nd Floor Interior Room Partition (Kamar Tidur Loteng on east side x = +1.8..+7.4) with interactive swing door
    h.addBox(mGrp, 1.8, -2.65, mRot, 0.30, 6.1, wh2, deckY, intPlasterMat, true, 'mandor-f2-part1', f2MinY, 999);
    h.addBox(mGrp, 1.8, 4.05, mRot, 0.30, 3.6, wh2, deckY, intPlasterMat, true, 'mandor-f2-part2', f2MinY, 999);
    h.addSwingDoor(mGrp, 1.8, 1.35, mRot, deckY, wh2, 1.48, 2.32, 'Pintu Kamar Loteng', 1.55, false, Math.PI / 2, f2MinY, 999);

    // Floor 2 Furniture (worn bed, wardrobe, grungy sofa, table, trunk) — all with solid f2MinY..999 colliders!
    h.addBox(mGrp, 1.5, -2.2, mRot, 1.2, 0.9, 0.72, deckY, darkFloorMat, true, 'mandor-attic-trunk', f2MinY, 999);
    {
      const s2g = new T.Group(); s2g.position.set(-2.6, deckY, -4.6);
      const sBase = new T.Mesh(new T.BoxGeometry(1.80, 0.28, 0.84), h.timberDarkMat); sBase.position.y = 0.18; s2g.add(sBase);
      const sSeat = new T.Mesh(new T.BoxGeometry(1.56, 0.16, 0.72), furnFabricMat); sSeat.position.set(0, 0.38, 0.04); s2g.add(sSeat);
      const sBack = new T.Mesh(new T.BoxGeometry(1.76, 0.52, 0.18), furnFabricMat); sBack.position.set(0, 0.62, -0.32); s2g.add(sBack);
      for (const ax of [-0.82, 0.82]) {
        const arm = new T.Mesh(new T.BoxGeometry(0.18, 0.38, 0.82), h.timberDarkMat); arm.position.set(ax, 0.46, 0); s2g.add(arm);
      }
      mGrp.add(s2g);
      addWorldWallCollider(mGrp, -2.6, -4.6, mRot, 0.92, 0.44, 'mandor-f2-sofa', f2MinY, 999, true);
    }
    {
      const b2g = new T.Group(); b2g.position.set(5.9, deckY, -3.5);
      const bFr = new T.Mesh(new T.BoxGeometry(1.65, 0.24, 2.25), h.timberDarkMat); bFr.position.y = 0.20; b2g.add(bFr);
      const bMt = new T.Mesh(new T.BoxGeometry(1.52, 0.22, 2.10), furnBedSheetMat); bMt.position.y = 0.42; b2g.add(bMt);
      const bHb = new T.Mesh(new T.BoxGeometry(1.66, 0.98, 0.11), doorWoodMat); bHb.position.set(0, 0.52, -1.08); b2g.add(bHb);
      const bPil = new T.Mesh(new T.BoxGeometry(0.95, 0.13, 0.40), furnBedSheetMat); bPil.position.set(0, 0.58, -0.72); b2g.add(bPil);
      mGrp.add(b2g);
      addWorldWallCollider(mGrp, 5.9, -3.5, mRot, 0.84, 1.14, 'mandor-f2-bed', f2MinY, 999, true);
    }
    {
      const t2g = new T.Group(); t2g.position.set(4.8, deckY, 3.4);
      const tTop = new T.Mesh(new T.BoxGeometry(1.60, 0.08, 0.90), h.timberDarkMat); tTop.position.y = 0.68; t2g.add(tTop);
      for (const lx of [-0.68, 0.68]) for (const lz of [-0.34, 0.34]) {
        const leg = new T.Mesh(new T.BoxGeometry(0.09, 0.66, 0.09), h.timberDarkMat); leg.position.set(lx, 0.33, lz); t2g.add(leg);
      }
      mGrp.add(t2g);
      addWorldWallCollider(mGrp, 4.8, 3.4, mRot, 0.82, 0.48, 'mandor-f2-table', f2MinY, 999, true);
    }
    h.spawnDynamicProp(mGrp, -2.8, 3.4, deckY, 'chair', 0.2);
    h.spawnDynamicProp(mGrp, 0.2, 2.4, deckY, 'crate', 0.5);
    h.spawnDynamicProp(mGrp, 4.2, -1.2, deckY, 'chair', 1.1);
    h.spawnDynamicProp(mGrp, 6.2, 4.2, deckY, 'barrel', 0.0);

    // Tall Steep Dark Mossy Clay-Tile A-Frame Gable Roof (eaves raised cleanly to deckY + wh2 so 2nd floor never clips!)
    const ridgeY = deckY + roofH2;
    const eaveY = deckY + wh2 - 0.15;
    const slopeAng = Math.atan2(ridgeY - eaveY, 9.2);
    const slopeLen = Math.hypot(9.2, ridgeY - eaveY) + 0.55;
    for (const side of [-1, 1]) {
      const rPanel = new T.Mesh(new T.BoxGeometry(slopeLen, 0.22, 13.8), roofClayMat);
      rPanel.position.set(side * 4.55, (ridgeY + eaveY) * 0.5, 0.2);
      rPanel.rotation.z = -side * slopeAng;
      mGrp.add(rPanel);
    }
    const gableShape = new T.Shape();
    gableShape.moveTo(-7.75, 0);
    gableShape.lineTo(7.75, 0);
    gableShape.lineTo(0, ridgeY - (deckY + wh2 - 0.05));
    gableShape.closePath();
    const gableGeo = new T.ExtrudeGeometry(gableShape, { depth: 0.28, bevelEnabled: false });
    for (const gz of [5.87, -5.93]) {
      const gb = new T.Mesh(gableGeo, extPlasterMat);
      gb.position.set(0, deckY + wh2 - 0.05, gz);
      mGrp.add(gb);
    }
    for (const side of [-1, 1]) {
      const kr = new T.Mesh(new T.BoxGeometry(4.4, 0.18, 6.4), roofClayMat);
      kr.position.set(4.0 + side * 1.8, ph + wh + 0.65, -8.6);
      kr.rotation.z = -side * 0.62;
      mGrp.add(kr);
    }

    // 3 Huge Dark Gnarled Ancient Trees Flanking Rumah Mandor (GLB tree 1-3!)
    for (const [tx, tz, scT] of [[-11.2, 2.8, 1.38], [-10.6, -4.8, 1.24], [10.8, 2.6, 1.35]]) {
      const treeWx = mx + tx * cosM + tz * sinM, treeWz = mz - tx * sinM + tz * cosM;
      const treeLocalY = computeWorldTerrainHeight(treeWx, treeWz) - my;
      api.spawnGlbTree(mGrp, tx, treeLocalY - 0.12, tz, scT, tx * 0.5 + tz * 0.3, { barkHex: 0x5c4f44, leafHex: 0x3b4d38 });
      addWorldWallCollider(mGrp, tx, tz, mRot, 0.72 * scT, 0.72 * scT, 'mandor-side-tree', -999, 999, true);
    }

    // Wild overgrown tall grass & weeds around empty foundation, sides, rear kitchen wing & base of trees
    const mandorWeeds: Array<[number, number, number]> = [];
    for (let i = 0; i < 64; i++) {
      const zone = i % 5;
      const u = ((i * 0.31) % 1) - 0.5;
      let wx = 0, wz = 0;
      if (zone === 0) { wx = -8.4 - (i % 4) * 1.1; wz = u * 14.0; }
      else if (zone === 1) { wx = 8.4 + (i % 4) * 1.1; wz = u * 16.0; }
      else if (zone === 2) { wx = -4.0 + u * 8.0; wz = -6.8 - (i % 3) * 1.0; }
      else if (zone === 3) { wx = 4.0 + u * 8.4; wz = -12.2 - (i % 3) * 0.9; }
      else { wx = -7.8 + ((i % 7) * 0.95); wz = 6.9 + (i % 3) * 0.85; }
      mandorWeeds.push([wx, wz, 0.90 + (i % 4) * 0.22]);
    }
    // Also flank the entrance planter and porch corners
    mandorWeeds.push([-2.2, 8.7, 1.15], [-1.3, 9.2, 1.05], [4.5, 8.8, 1.15], [6.8, 8.6, 1.25], [8.1, 7.6, 1.20]);
    h.scatterPerimeterWeeds(mGrp, mx, mz, my, mRot, mandorWeeds);
    const mandorShrubSpots = [[-8.6, 5.2, 0.82], [-8.8, -4.4, 0.90], [8.6, 4.8, 0.84], [8.2, -9.8, 0.88], [-1.8, 8.9, 0.72]].map(([sx, sz, ss]) => {
      const sWx = mx + sx * cosM + sz * sinM, sWz = mz - sx * sinM + sz * cosM;
      return {
        x: sx,
        y: computeWorldTerrainHeight(sWx, sWz) - my - 0.02,
        z: sz,
        rotY: sx * 1.3 + sz,
        sx: ss * 1.75,
        sy: ss * 1.55,
        sz: ss * 1.75,
        tint: 0.82
      };
    });
    api.spawnBushInstances(mGrp, mandorShrubSpots, {
      lowDetail: false,
      baseTint: [0.35, 0.43, 0.29],
      fallbackGeo: api.geos?.shrubGeo,
      fallbackMat: mats.grassTuftMat
    });

    const mSign = new T.Mesh(new T.BoxGeometry(3.2, 0.66, 0.10), h.makeSignMat('RUMAH MANDOR (EST. 1924)', '#14110e', '#78633b', '#cfc6b2', 22));
    mSign.position.set(4.2, ph + 3.05, 6.26); mGrp.add(mSign);

    // Multi-level walkable floors: Front Stair Ramp + Ground Floor + Interior Stair Ramp + 2nd Floor Attic + Balcony!
    const entWx = mx + stairX * cosM + 9.25 * sinM, entWz = mz - stairX * sinM + 9.25 * cosM;
    h.floorZones.push({
      wx: entWx, wz: entWz, cosR: cosM, sinR: sinM, hx: 1.38, hz: 1.40,
      floorY: groundFloorY * 0.5, darkIndoor: false, maxY: groundFloorY + 1.4,
      rampY: (_lx, lz) => {
        const frac = Math.max(0, Math.min(1, (1.20 - lz) / 2.40));
        return my + stairBotY + frac * (ph - stairBotY);
      }
    });
    h.floorZones.push({ wx: mx, wz: mz, cosR: cosM, sinR: sinM, hx: 7.7, hz: 6.2, floorY: groundFloorY, darkIndoor: true, maxY: groundFloorY + 2.2 });
    const kWx = mx + 4.0 * cosM + (-8.6) * sinM, kWz = mz - 4.0 * sinM + (-8.6) * cosM;
    h.floorZones.push({ wx: kWx, wz: kWz, cosR: cosM, sinR: sinM, hx: 3.5, hz: 3.0, floorY: groundFloorY, darkIndoor: true, maxY: groundFloorY + 2.2 });
    const prWx = mx + 2.4 * cosM + 7.1 * sinM, prWz = mz - 2.4 * sinM + 7.1 * cosM;
    h.floorZones.push({ wx: prWx, wz: prWz, cosR: cosM, sinR: sinM, hx: 5.3, hz: 1.25, floorY: groundFloorY, darkIndoor: false, maxY: groundFloorY + 2.2 });
    const stWx = mx + (-6.1) * cosM + (-3.05) * sinM, stWz = mz - (-6.1) * sinM + (-3.05) * cosM;
    h.floorZones.push({
      wx: stWx, wz: stWz, cosR: cosM, sinR: sinM, hx: 1.15, hz: 2.2,
      floorY: groundFloorY + wh * 0.5, darkIndoor: true,
      rampY: (_lx, lz) => groundFloorY + Math.max(0, Math.min(1, (lz + 2.0) / 4.0)) * wh
    });
    h.floorZones.push({ wx: mx, wz: mz, cosR: cosM, sinR: sinM, hx: 7.55, hz: 5.85, floorY: f2FloorY, darkIndoor: true });
    const blWx = mx + (-3.0) * cosM + 6.85 * sinM, blWz = mz - (-3.0) * sinM + 6.85 * cosM;
    h.floorZones.push({ wx: blWx, wz: blWz, cosR: cosM, sinR: sinM, hx: 2.9, hz: 0.95, floorY: f2FloorY, darkIndoor: false });

    HIDING_SPOTS.push({ x: mx, z: mz, r: 2.8, label: 'Dalam Rumah Mandor Kuno', sectorTag: 'pasar' });

    mGrp.updateMatrixWorld(true);
    const calWp = new T.Vector3(-6.2, ph, 2.2).applyMatrix4(mGrp.matrixWorld);
    const safeWp = new T.Vector3(5.6, ph, -4.4).applyMatrix4(mGrp.matrixWorld);
    activeSectorInteractables.push({
      id: 'stage1-mandor-calendar',
      label: '📅 Periksa Kalender Dinding Mandor',
      x: calWp.x, z: calWp.z, radius: 2.6,
      canInteract: () => true,
      onInteract: () => {
        const st = getStory();
        const head2 = (st.stage1MandorCode || '1827').slice(0, 2);
        if (!st.stage1CalendarRead) {
          st.stage1CalendarRead = true;
          sound.playCheckpointChime();
          updateStoryUI();
        }
        if (openDocumentModal) {
          openDocumentModal({
            id: 'doc-kalender-mandor',
            title: 'Kalender Merah Rumah Mandor',
            source: 'Kamar Kiri Rumah Mandor',
            style: 'handwritten',
            header: 'Sobekan Kalender Dinding Mandor',
            subHeader: 'Catatan Tinta Merah — Kamar Pribadi',
            lines: [
              'Jangan sampai lupa tanggal penting bulan ini...',
              `Tanggal yang dilingkari tebal tinta merah: Tanggal [[${head2}]]`,
              'Catatan kecil di pinggir kertas:',
              '"Gabungkan tanggal merah ini dengan 2 digit seri Faktur Teh di Los Gudang Pasar."'
            ],
            stamp: 'LINGKARAN MERAH',
            footerNote: 'Tulisan tangan miring dengan tinta pena di atas kertas kalender.',
            targetX: calWp.x, targetY: my + ph + 1.85, targetZ: calWp.z,
            onAfterClose: () => showToast(`📅 Kalender melingkari Tanggal ${head2}`)
          });
        }
      }
    });
    activeSectorInteractables.push({
      id: 'stage1-mandor-safe',
      label: () => getStory().stage1SafeUnlocked ? '🔓 Brankas Sudah Terbuka' : '🔐 Buka Brankas Kombinasi 4-Digit',
      x: safeWp.x, z: safeWp.z, radius: 2.6,
      canInteract: () => !getStory().stage1SafeUnlocked,
      onInteract: () => {
        const st = getStory();
        const c = st.stage1MandorCode || '1827';
        if (openPadlockModal) {
          openPadlockModal({
            title: 'Brankas Rantai Mandor',
            subtitle: 'Masukkan 4 digit kode kombinasi untuk mengambil Kunci Portal Kebun Teh (Stage 2).',
            code: c,
            onSuccess: () => {
              st.stage1SafeUnlocked = true;
              st.stage1FrontDoorLocked = false;
              st.stage1HasPortalKey = true;
              st.unlockedStage = Math.max(st.unlockedStage || 1, 2);
              st.currentStage = 2;
              st.bandages = (st.bandages || 0) + 1;
              sound.playCheckpointChime();
              showToast('🏁 Stage 1 Tuntas! Dapat Kunci Portal Kebun Teh & Surat Perintah Mandor!');
              updateStoryUI();
              const runSafeOutro = () => {
                showSubtitle('Brankas Mandor Terbuka', '"Dapat Kunci Portal Kebun Teh! Surat ini membuktikan Raka masih hidup saat diseret ke Gudang Pengeringan Atas... Suara gergaji mesin mendekat—lari ke mobil menuju Stage 2!"', null, 6.4);
                api.spawnZombie?.(kAnchor.x, kAnchor.z, 0, { variant: 'chainsaw', hp: 140, speedMult: 0.98, aggroRange: 52 });
              };
              if (openDocumentModal) {
                openDocumentModal({
                  id: 'doc-surat-mandor',
                  title: 'Surat Perintah Rahasia Mandor',
                  source: 'Dalam Brankas Mandor',
                  style: 'printed',
                  header: 'SURAT PERINTAH INTERN MANDOR',
                  subHeader: 'Onderneming Pangalengan • Rahasia Stage 1',
                  lines: [
                    'PERIHAL : PENAHANAN KENDARAAN TAMU (RAKA)',
                    'STATUS : [[MASIH HIDUP]] saat tiba di Pos Perkebunan.',
                    'INSTRUKSI : Kunci seluruh gerbang & simpan barang bukti di Gudang Pengeringan Atas (Stage 2).'
                  ],
                  stamp: 'SANGAT RAHASIA',
                  footerNote: 'Tanda tangan basah Mandor Perkebunan Teh.',
                  onAfterClose: runSafeOutro
                });
              } else {
                runSafeOutro();
              }
            }
          });
        }
      }
    });
  }
  exploreZones.push({ id: kAnchor.id, name: kAnchor.name, peaceful: false, group: kGrp, x: kAnchor.x, y: kAnchor.y, z: kAnchor.z, radius: 28, patPts: [], sectorTag: 'pasar' });

  h.wireHooks((dt) => {
    if (!sesajenKicked && sesajenTrayGrp && playerPos && dt > 0) {
      const pp = playerPos();
      if (pp.onFoot && Math.hypot(pp.x - sesajenTrayWx, pp.z - sesajenTrayWz) < 0.92) {
        sesajenKicked = true;
        sesajenKickTimer = 0.90;
        const dxW = sesajenTrayWx - pp.x;
        const dzW = sesajenTrayWz - pp.z;
        const pushX = dxW * cosPlz - dzW * sinPlz;
        const pushZ = dxW * sinPlz + dzW * cosPlz;
        const dLen = Math.hypot(pushX, pushZ) || 1;
        const nx = pushX / dLen;
        const nz = pushZ / dLen;
        sesajenScatterParts.forEach((pt, idx) => {
          const spread = ((idx % 5) - 2) * 0.42;
          const speed = pt.flatOnly ? 1.55 : (2.1 + (idx % 4) * 0.58);
          pt.vx = nx * speed - nz * spread;
          pt.vz = nz * speed + nx * spread;
          pt.vy = pt.flatOnly ? 0.55 : (1.75 + (idx % 3) * 0.55);
          pt.vrY = ((idx % 2 === 0 ? 1 : -1) * (2.6 + idx * 0.3));
          pt.vrX = pt.flatOnly ? 0 : (1.8 + (idx % 3));
          pt.vrZ = pt.flatOnly ? 0 : (-1.6 - (idx % 2));
        });
        sesajenSmoke.forEach((sm) => { sm.visible = false; });
        sound.playNoiseTrap(false);
        showSubtitle('Pengemudi', '"Ah! Aku tidak sengaja menendang sesajen ini! Siapa yang taruh di jalan pasar?!"', null, 5.2);
        if (triggerSompralViolation) triggerSompralViolation('Tidak sengaja menendang sesajen kembang & dupa di alun-alun Pasar Malam!', 1);
      }
    }
    if (sesajenKickTimer > 0 && dt > 0) {
      sesajenKickTimer = Math.max(0, sesajenKickTimer - dt);
      sesajenScatterParts.forEach((pt) => {
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.z += pt.vz * dt;
        pt.vy -= 12.5 * dt;
        pt.mesh.position.y += pt.vy * dt;
        if (pt.mesh.position.y <= pt.baseY) {
          pt.mesh.position.y = pt.baseY;
          if (pt.vy < -0.6) pt.vy = -pt.vy * 0.28;
          else pt.vy = 0;
          pt.vx *= Math.max(0, 1 - 6.8 * dt);
          pt.vz *= Math.max(0, 1 - 6.8 * dt);
        } else {
          pt.mesh.rotation.x += pt.vrX * dt;
          pt.mesh.rotation.z += pt.vrZ * dt;
        }
        pt.mesh.rotation.y += pt.vrY * dt;
        if (sesajenKickTimer <= 0.05) {
          if (pt.flatOnly) {
            pt.mesh.rotation.x = 0;
            pt.mesh.rotation.z = 0;
          }
          pt.mesh.position.y = Math.max(pt.baseY, pt.mesh.position.y);
        }
      });
    }
    if (ferrisSpinTimer > 0 && ferrisWheelPivot && dt > 0) {
      ferrisSpinTimer = Math.max(0, ferrisSpinTimer - dt);
      ferrisWheelPivot.rotation.z += dt * 0.24;
      if (ferrisSpinTimer <= 0) {
        ferrisBulbMats.forEach((bm) => { bm.emissiveIntensity = 0.08; });
      }
    }
  });
}
