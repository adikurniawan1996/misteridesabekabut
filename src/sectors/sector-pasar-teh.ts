import type * as THREE from 'three';
import type { SectorApi } from '../types/sector';
import { createSectorEnvHelpers } from './sector-props';

// STAGE 1: PASAR MALAM & KAMPUNG PEMETIK TEH (BRANCH_ROADS[3] — Compact Loop)
export function buildSector(api: SectorApi, sectorGrp: THREE.Group): void {
  const {
    THREE: T, BRANCH_ROADS, EXPLORE_ANCHORS, exploreZones, HIDING_SPOTS,
    computeWorldTerrainHeight, addWorldWallCollider, registerWarmLight, buildVillageHouse,
    createZoneBase, createVillagerNPC, activeSectorInteractables, mats,
    getStory, sound, showToast, showSubtitle, updateStoryUI, triggerAmbushAt, openPadlockModal
  } = api;

  const frames = BRANCH_ROADS[3].frames;
  const h = createSectorEnvHelpers(api);

  // Dark moody horror materials for dead Pasar Malam & Dutch Indische colonial buildings
  const deadBulbMat = new T.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.45, metalness: 0.35 });
  const darkMetalMat = new T.MeshStandardMaterial({ color: 0x24282d, roughness: 0.62, metalness: 0.72, envMapIntensity: 0.02 });
  const darkWireMat = new T.MeshStandardMaterial({ color: 0x16181c, roughness: 0.85, metalness: 0.4 });
  const colExtMat = (mats.colonialPlasterMat || h.plasterDarkMat).clone();
  colExtMat.color.setHex(0x8e897d);
  colExtMat.roughness = 0.96;
  colExtMat.envMapIntensity = 0.008;
  const colIntMat = (mats.colonialIntMat || h.plasterDarkMat).clone();
  colIntMat.color.setHex(0x6e695e);
  colIntMat.roughness = 0.98;
  colIntMat.envMapIntensity = 0.006;
  const colStoneBase = (mats.expStoneWellMat || mats.rockMat).clone();
  colStoneBase.color.setHex(0x3b3834);
  colStoneBase.envMapIntensity = 0.01;
  const colRoofMat = (mats.colonialRoofMat || mats.expRoofMat).clone();
  colRoofMat.color.setHex(0x615349);
  colRoofMat.envMapIntensity = 0.01;
  const colTileFloor = (mats.colonialTileMat || colStoneBase).clone();
  colTileFloor.color.setHex(0x7c786e);
  colTileFloor.envMapIntensity = 0.008;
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
    signTxt: string, tagPrefix: string, withPediment = true, darkLevel = 0.90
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
    const fl = new T.Mesh(new T.PlaneGeometry(w - 0.15, d - 0.15), colTileFloor);
    fl.rotation.x = -Math.PI / 2; fl.position.y = ph + 0.02; sg.add(fl);
    const porchFl = new T.Mesh(new T.PlaneGeometry(w + 0.2, 1.75), colStoneBase);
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
    const posPav = buildColonialPasarPavilion(px, pz, pRot, 6.8, 5.4, 'POS RETRIBUSI (1926)', 'pos-ret', true);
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
        showSubtitle('Pengumuman Retribusi', '"Listrik pasar malam diputus total! Semua pedagang mengungsi karena portal Perkebunan Teh Atas digembok Mandor. Temui Kang Asep di Pos Pasar Malam!"', null, 5.2);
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
      addWorldWallCollider(kiosk, 0, -0.1, rot, 2.25, 1.25, 'pasar-stall', -999, 999, true);
      if (api.registerDamageableShack) api.registerDamageableShack(kiosk, sx, sz, rot, 2.3, 1.3);
    }
  }

  const ap = EXPLORE_ANCHORS.pasarMalam;
  const { g: pg, rotY: pPlazaRot } = createZoneBase(ap, 68, sectorGrp);
  const cosPlz = Math.cos(pPlazaRot), sinPlz = Math.sin(pPlazaRot);

  // Dark Carnival Tent Helper (conical carnival stall tents with hanging dead bulb sockets & tables!)
  const buildCarnivalTent = (lx: number, lz: number, yaw: number, w: number, d: number, redTarp: boolean, title?: string) => {
    const tWx = ap.x + lx * cosPlz + lz * sinPlz;
    const tWz = ap.z - lx * sinPlz + lz * cosPlz;
    const ty = computeWorldTerrainHeight(tWx, tWz) - ap.y;
    const tg = new T.Group();
    tg.position.set(lx, ty, lz); tg.rotation.y = yaw;
    pg.add(tg);
    const poleH = 2.65;
    for (const px of [-w * 0.46, w * 0.46]) for (const pz of [-d * 0.46, d * 0.46]) {
      const p = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, poleH, 6), darkMetalMat);
      p.position.set(px, poleH * 0.5, pz); tg.add(p);
    }
    const peakH = 1.65;
    const tentTop = new T.Mesh(new T.ConeGeometry(Math.hypot(w, d) * 0.54, peakH, 4), redTarp ? darkTarpRed : darkTarpBlue);
    tentTop.position.set(0, poleH + peakH * 0.46, 0);
    tentTop.rotation.y = Math.PI / 4;
    tg.add(tentTop);
    // Hanging valance trim + back cloth screen + merchant counter inside
    const backCloth = new T.Mesh(new T.BoxGeometry(w * 0.92, 2.0, 0.08), redTarp ? darkTarpRed : darkTarpBlue);
    backCloth.position.set(0, 1.15, -d * 0.44); tg.add(backCloth);
    const table = new T.Mesh(new T.BoxGeometry(w * 0.78, 0.85, 0.95), mats.expWallDarkPlankMat);
    table.position.set(0, 0.42, 0.15); tg.add(table);
    for (const bx of [-w * 0.25, 0, w * 0.25]) {
      const db = new T.Mesh(new T.SphereGeometry(0.075, 6, 6), deadBulbMat);
      db.position.set(bx, poleH - 0.12, d * 0.44); tg.add(db);
    }
    if (title) {
      const sign = new T.Mesh(new T.BoxGeometry(2.4, 0.44, 0.08), h.makeSignMat(title, '#181412', '#52525b', '#a1a1aa', 22));
      sign.position.set(0, poleH + 0.15, d * 0.47); tg.add(sign);
    }
    const totalRot = pPlazaRot + yaw;
    addWorldWallCollider(pg, lx, lz, totalRot, w * 0.44, d * 0.44, 'carnival-tent', -999, 999, true);
  };

  // Many Dark Carnival Tents flanking the fairground paths!
  buildCarnivalTent(-10.5, 9.5, 0.28, 4.8, 4.4, true, 'TENDA LEMPAR GELANG');
  buildCarnivalTent(-12.5, 3.2, 1.45, 5.2, 4.2, false, 'TENDA PANCING MAINAN');
  buildCarnivalTent(10.5, 9.5, -0.35, 5.0, 4.4, false, 'TENDA RUMAH HANTU');
  buildCarnivalTent(13.5, 3.0, -1.55, 4.8, 4.2, true, 'KIOS KEMBANG GULA');
  buildCarnivalTent(-12.5, -13.5, 0.65, 4.8, 4.2, true);
  buildCarnivalTent(13.5, -13.5, -0.75, 5.0, 4.4, false);
  buildCarnivalTent(-5.5, 13.8, 0.12, 4.6, 4.0, false);
  buildCarnivalTent(4.5, 14.2, -0.15, 4.6, 4.0, true);

  // Dead Power Truss Tower + Sagging Overhead Unlit String Light Wire (matching reference photo!)
  for (const [lx, lz] of [[-7.2, 6.2], [7.2, 6.2]]) {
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
  const wireSpan = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 14.6, 6), darkWireMat);
  wireSpan.position.set(0, 6.25, 6.2); wireSpan.rotation.z = Math.PI / 2; pg.add(wireSpan);
  for (let b = -5; b <= 5; b++) {
    const bDead = new T.Mesh(new T.SphereGeometry(0.07, 6, 6), deadBulbMat);
    bDead.position.set(b * 1.25, 6.12 - (1 - Math.abs(b) / 6) * 0.25, 6.2); pg.add(bDead);
  }

  // DEAD FERRIS WHEEL (BIANGLALA LISTRIK MATI) — 14.5m tall silhouette grounded firmly on flat terrace!
  {
    const fwX = 0.0, fwZ = -23.5;
    const fwWx = ap.x + fwX * cosPlz + fwZ * sinPlz;
    const fwWz = ap.z - fwX * sinPlz + fwZ * cosPlz;
    const fwGroundOffset = computeWorldTerrainHeight(fwWx, fwWz) - ap.y;
    const fwG = new T.Group();
    fwG.position.set(fwX, fwGroundOffset, fwZ);
    pg.add(fwG);
    const hubY = 8.4, wheelR = 5.4;
    // Twin A-frame steel support towers + deep grounded stone anchor piers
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
    // Double spoked outer rims + 10 hanging blacked-out gondolas
    for (const rz of [-1.05, 1.05]) {
      const rim = new T.Mesh(new T.TorusGeometry(wheelR, 0.10, 6, 28), darkMetalMat);
      rim.position.set(0, hubY, rz); fwG.add(rim);
      const innerRim = new T.Mesh(new T.TorusGeometry(wheelR * 0.58, 0.06, 5, 24), darkMetalMat);
      innerRim.position.set(0, hubY, rz); fwG.add(innerRim);
      for (let sp = 0; sp < 10; sp++) {
        const ang = (sp / 10) * Math.PI * 2;
        const spoke = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, wheelR * 2, 6), darkMetalMat);
        spoke.position.set(0, hubY, rz); spoke.rotation.z = ang; fwG.add(spoke);
      }
    }
    for (let gIdx = 0; gIdx < 10; gIdx++) {
      const ang = (gIdx / 10) * Math.PI * 2 + 0.18;
      const gx = Math.cos(ang) * wheelR;
      const gy = hubY + Math.sin(ang) * wheelR;
      const gond = new T.Group();
      gond.position.set(gx, gy, 0);
      const hanger = new T.Mesh(new T.BoxGeometry(0.08, 0.72, 2.2), darkMetalMat);
      hanger.position.y = -0.35; gond.add(hanger);
      const cabin = new T.Mesh(new T.BoxGeometry(1.15, 0.95, 1.35), gIdx % 2 === 0 ? darkTarpRed : darkTarpBlue);
      cabin.position.y = -0.95; gond.add(cabin);
      const cabRoof = new T.Mesh(new T.BoxGeometry(1.28, 0.10, 1.48), darkMetalMat);
      cabRoof.position.y = -0.45; gond.add(cabRoof);
      const deadCabBulb = new T.Mesh(new T.SphereGeometry(0.08, 6, 6), deadBulbMat);
      deadCabBulb.position.y = -1.46; gond.add(deadCabBulb);
      fwG.add(gond);
    }
    // Snapped dangling power cable near base of Ferris Wheel
    const cutBox = new T.Mesh(new T.BoxGeometry(0.75, 1.25, 0.55), darkMetalMat);
    cutBox.position.set(3.8, 0.62, 1.5); fwG.add(cutBox);
    addWorldWallCollider(pg, fwX, fwZ, pPlazaRot, 4.4, 2.4, 'ferris-wheel-base', -999, 999, true);
  }

  // ABANDONED HORSE CAROUSEL (KOMEDI PUTAR KUDA MATI) — Center-East Plaza!
  {
    const cx = 1.2, cz = -2.2;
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

    // 6 Carousel Horses suspended on thin vertical iron rods + dead unlit bulbs!
    const horsePaleMat = new T.MeshStandardMaterial({ color: 0x9b9484, roughness: 0.78, envMapIntensity: 0.01 });
    const horseSaddleMat = new T.MeshStandardMaterial({ color: 0x5c2424, roughness: 0.85, envMapIntensity: 0.01 });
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
    // Low perimeter lattice fence matching reference photo!
    for (let fi = 0; fi < 12; fi++) {
      const a = (fi / 12) * Math.PI * 2;
      if (Math.sin(a) > 0.85) continue; // front entry opening
      const fx = Math.cos(a) * 4.55, fz = Math.sin(a) * 4.55;
      const rail = new T.Mesh(new T.BoxGeometry(2.1, 0.72, 0.08), darkMetalMat);
      rail.position.set(fx, 0.88, fz);
      rail.rotation.y = -a + Math.PI * 0.5;
      carG.add(rail);
    }
    addWorldWallCollider(pg, cx, cz, pPlazaRot, 4.4, 4.4, 'pasar-carousel', -999, 999, true);
  }

  const buildPlazaShop = (lx: number, lz: number, yaw: number, w: number, d: number, signTxt: string, darkLevel = 0.90) => {
    const localRot = pPlazaRot + yaw;
    const wx = ap.x + lx * cosPlz + lz * sinPlz;
    const wz = ap.z - lx * sinPlz + lz * cosPlz;
    const pav = buildColonialPasarPavilion(wx, wz, localRot, w, d, signTxt, 'pasar-shop', true, darkLevel);
    return { sg: pav.sg, localRot: pav.localRot, ph: pav.ph, wx: pav.wx, wz: pav.wz, wy: pav.wy };
  };

  // Shop 1: Kantor & Warung Kopi Kang Asep / Mang Asep (menyala hangat redup)
  const shopAsep = buildPlazaShop(-15.5, -4.5, Math.PI / 2, 9.6, 7.6, 'POS PASAR KOLONIAL • KANG ASEP', 0.36);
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
    greeting: '"Syukurlah ada orang! Listrik bianglala dan pasar malam padam semua sejak portal Perkebunan Teh Atas (Stage 2) digembok Mandor. Raka sempat berjalan ke Kampung Pemetik Teh di ujung jalan pasar sebelum portal ditutup!"',
    loreLines: [
      '"Kunci Portal Kebun Teh ada di Brankas Rumah Mandor di Kampung Pemetik Teh depan. Nota di Los Gudang Pasar seberang mencantumkan 2 angka akhir kode brankas!"',
      '"Jangan lupa ambil Linggis Besi di gudang kampung untuk membuka jalur Gudang Teh di Stage 2!"'
    ],
    tipText: '"Baca Nota Teh di Los Gudang seberang, lalu lanjut ke Kampung Pemetik Teh mencari Linggis & Rumah Mandor!"'
  });

  // Shop 2: Kios Klontong Pak Wira (1 Bandage)
  const shopWira = buildPlazaShop(2.0, -14.5, 0, 9.2, 7.2, 'KIOS KOLONIAL PAK WIRA');
  h.addBox(shopWira.sg, -3.4, -1.5, shopWira.localRot, 0.85, 3.6, 2.0, shopWira.ph, mats.expWoodMat, true, 'wira-shelf-l');
  h.addBox(shopWira.sg, 2.8, -1.8, shopWira.localRot, 2.4, 0.85, 0.92, shopWira.ph, mats.expPlankMat, true, 'wira-desk');
  h.spawnDynamicProp(shopWira.sg, -1.2, 0.6, shopWira.ph, 'crate', 0.2);
  h.spawnDynamicProp(shopWira.sg, 1.0, 1.2, shopWira.ph, 'barrel', 0);
  const bandageMesh = new T.Mesh(new T.BoxGeometry(0.46, 0.24, 0.34), new T.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.7 }));
  bandageMesh.position.set(2.8, shopWira.ph + 1.06, -1.8);
  const bCross = new T.Mesh(new T.BoxGeometry(0.22, 0.04, 0.08), h.ironBarMat);
  bCross.position.y = 0.13; bandageMesh.add(bCross);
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
      const st = getStory();
      st.bandages = (st.bandages || 0) + 1;
      sound.playUnlock();
      showToast('🩹 Mendapat 1 Perban P3K! (Tekan Q saat jalan untuk pulih +35 HP)');
      updateStoryUI();
    }
  });

  // Shop 3: Los Karcis & Gudang Pasar (Receipt with LAST 2 DIGITS)
  const shopLos = buildPlazaShop(16.0, -3.5, -Math.PI / 2, 9.6, 7.6, 'LOS KARCIS & GUDANG (1928)');
  h.addBox(shopLos.sg, 0.2, -1.9, shopLos.localRot, 3.2, 0.9, 0.90, shopLos.ph, mats.expPlankMat, true, 'los-desk');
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
    canInteract: () => true,
    onInteract: () => {
      const st = getStory();
      const tail2 = (st.stage1MandorCode || '4827').slice(2, 4);
      if (!st.stage1ReceiptRead) {
        st.stage1ReceiptRead = true;
        sound.playCheckpointChime();
        updateStoryUI();
      }
      showToast(`🧾 Nota Pasar mencatat 2 angka akhir: _ _ ${tail2}`);
      showSubtitle('Nota Pengiriman Teh', `"Tercatat di sobekan nota: 'Brankas Mandor akhir angka ${tail2}. Dua angka awalnya catat di Kalender Kamar Rumah Mandor.'"`, null, 5.4);
    }
  });

  h.addBox(pg, -4.5, 6.2, pPlazaRot, 2.4, 1.35, 0.95, 0, mats.expWoodMat, true, 'pasar-cart-1');
  h.addBox(pg, 6.2, 7.5, pPlazaRot, 2.4, 1.35, 0.95, 0, mats.expWoodMat, true, 'pasar-cart-2');
  h.spawnDynamicProp(pg, -3.2, 3.8, 0, 'crate', 0.3);
  h.spawnDynamicProp(pg, 4.5, 3.2, 0, 'chair', 1.2);
  h.spawnDynamicProp(pg, 7.5, 5.0, 0, 'barrel', 0);
  h.spawnDynamicProp(pg, -7.2, 4.2, 0, 'barrel', 0);
  // Wild overgrown weeds around outer walls of colonial shops, tents & Dead Ferris Wheel
  const pasarWeeds: Array<[number, number, number]> = [];
  for (let i = 0; i < 42; i++) {
    const side = i % 3;
    const u = ((i * 0.37) % 1) - 0.5;
    const wx = side === 0 ? -21.8 - (i % 3) * 0.9 : (side === 1 ? 22.0 + (i % 3) * 0.9 : u * 34.0);
    const wz = side === 2 ? -27.5 - (i % 3) * 0.9 : -3.0 + u * 22.0;
    pasarWeeds.push([wx, wz, 0.85 + (i % 4) * 0.18]);
  }
  h.scatterPerimeterWeeds(pg, ap.x, ap.z, ap.y, pPlazaRot, pasarWeeds);
  exploreZones.push({ id: ap.id, name: ap.name, peaceful: true, group: pg, x: ap.x, y: ap.y, z: ap.z, radius: 34, patPts: [], sectorTag: 'pasar' });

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
    h.addBox(tGrp, -1.9, 2.8, gRot, 2.2, 0.34, wh, ph, mats.expWallDarkPlankMat, true, 'tool-shed-fl');
    h.addBox(tGrp, 1.9, 2.8, gRot, 2.2, 0.34, wh, ph, mats.expWallDarkPlankMat, true, 'tool-shed-fr');
    const rf = new T.Mesh(new T.BoxGeometry(6.8, 0.16, 6.5), mats.tinRustMat);
    rf.position.set(0, ph + wh + 0.22, 0); rf.rotation.x = 0.14; tGrp.add(rf);
    h.addBox(tGrp, 0, -1.8, gRot, 2.8, 0.9, 0.85, ph, mats.expPlankMat, true, 'tool-bench');
    h.spawnDynamicProp(tGrp, -1.6, 0.5, ph, 'crate', 0.2);
    h.spawnDynamicProp(tGrp, 1.7, 0.4, ph, 'barrel', 0);

    const crowG = new T.Group();
    crowG.position.set(0.2, ph + 0.92, -1.8);
    const bar = new T.Mesh(new T.CylinderGeometry(0.032, 0.032, 1.05, 8), h.steelMat);
    bar.rotation.z = Math.PI / 2; crowG.add(bar);
    const hook = new T.Mesh(new T.BoxGeometry(0.18, 0.06, 0.06), h.ironBarMat);
    hook.position.set(0.54, 0.04, 0); hook.rotation.z = 0.55; crowG.add(hook);
    tGrp.add(crowG);
    tGrp.updateMatrixWorld(true);
    const cWp = new T.Vector3(0.2, ph, -1.8).applyMatrix4(tGrp.matrixWorld);
    h.floorZones.push({ wx: gx, wz: gz, cosR: Math.cos(gRot), sinR: Math.sin(gRot), hx: 3.1, hz: 2.9, floorY: gy + ph, darkIndoor: false });
    activeSectorInteractables.push({
      id: 'stage1-take-crowbar',
      label: '🧰 Ambil Linggis Besi Perkebunan',
      x: cWp.x, z: cWp.z, radius: 2.6,
      canInteract: () => !getStory().hasCrowbar,
      onInteract: () => {
        const st = getStory();
        st.hasCrowbar = true;
        crowG.visible = false;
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

    const darkFloorMat = (mats.expWallDarkPlankMat || mats.expPlankMat).clone();
    darkFloorMat.color.setHex(0x463a2e);
    darkFloorMat.roughness = 0.94;
    darkFloorMat.envMapIntensity = 0.01;

    // Antique dark tiled floor (ubin kolonial) for ALL Rumah Mandor floors!
    const tileStepMat = (mats.colonialTileMat || stoneBaseMat).clone();
    tileStepMat.color.setHex(0x8a8579);
    tileStepMat.roughness = 0.91;
    tileStepMat.envMapIntensity = 0.008;
    const mandorTileMat = tileStepMat.clone();
    if (mandorTileMat.map) {
      mandorTileMat.map = mandorTileMat.map.clone();
      mandorTileMat.map.repeat.set(7, 6);
      mandorTileMat.map.needsUpdate = true;
    }

    const roofClayMat = (mats.colonialRoofMat || mats.expRoofMat).clone();
    roofClayMat.color.setHex(0x6b5d52);
    roofClayMat.envMapIntensity = 0.01;

    const glassDarkMat = mats.colonialGlassDarkMat || new T.MeshStandardMaterial({ color: 0x090d10, roughness: 0.35, metalness: 0.25 });
    const shutterMat = mats.colonialShutterMat || h.timberDarkMat;
    const doorWoodMat = mats.colonialDoorMat || mats.expWallDarkPlankMat;

    const ph = 0.72, wh = 3.55, roofH2 = 4.65;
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
    const fl1 = new T.Mesh(new T.PlaneGeometry(15.2, 12.0), mandorTileMat);
    fl1.rotation.x = -Math.PI / 2; fl1.position.set(0, ph + 0.02, 0.2); mGrp.add(fl1);
    const flKitchen = new T.Mesh(new T.PlaneGeometry(6.8, 5.8), tileStepMat);
    flKitchen.rotation.x = -Math.PI / 2; flKitchen.position.set(4.0, ph + 0.02, -8.6); mGrp.add(flKitchen);
    // Porch Pillars
    for (const px of [-2.4, 0.85, 4.05, 7.3]) {
      h.addBox(mGrp, px, 7.9, mRot, 0.26, 0.26, wh - 0.1, ph, extPlasterMat, true, 'mandor-porch-post', -999, gMaxY);
    }

    // Ground Floor Exterior Walls (dull cracked colonial plaster + dark stone base)
    addPlantationWall(-3.4, 6.0, 8.8, 0.36, wh, ph, 'mandor-f1');
    addPlantationWall(5.1, 6.0, 5.4, 0.36, wh, ph, 'mandor-f2');
    h.addSwingDoor(mGrp, 1.70, 6.0, mRot, ph, wh, 1.42, 2.48, 'Pintu Utama Rumah Mandor', 1.55, false, 0, -999, gMaxY);
    addWindowCluster(-5.5, 6.0, 3);
    addWindowCluster(-2.1, 6.0, 2);
    addWindowCluster(4.9, 6.0, 3);

    addPlantationWall(-7.6, 0.2, 0.36, 12.0, wh, ph, 'mandor-l');
    addPlantationWall(7.6, 0.2, 0.36, 12.0, wh, ph, 'mandor-r');
    addWindowCluster(-7.6, 2.4, 3, Math.PI / 2);
    addWindowCluster(7.6, 2.4, 3, Math.PI / 2);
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

    // Interior Furniture & Interactive Clues (dark weathered timber & moldy mattress)
    h.addBox(mGrp, -0.6, 2.8, mRot, 1.7, 0.9, 0.56, ph, h.timberDarkMat, true, 'mandor-tamu-table', -999, gMaxY);
    h.addBox(mGrp, 0.6, -4.6, mRot, 1.8, 0.85, 0.82, ph, h.timberDarkMat, true, 'mandor-sofa', -999, gMaxY);
    h.addBox(mGrp, -6.2, 4.2, mRot, 1.65, 2.25, 0.64, ph, intPlasterMat, true, 'mandor-bed', -999, gMaxY);
    h.addBox(mGrp, -4.2, 0.15, mRot, 1.45, 0.72, 2.1, ph, doorWoodMat, true, 'mandor-wardrobe', -999, gMaxY);
    const calBoard = new T.Mesh(new T.BoxGeometry(0.95, 1.15, 0.08), h.makeSignMat('KALENDER MERAH', '#c8c0b0', '#991b1b', '#7f1d1d', 34));
    calBoard.position.set(-7.36, ph + 1.85, 2.2); calBoard.rotation.y = Math.PI / 2; mGrp.add(calBoard);

    h.addBox(mGrp, 6.2, -2.0, mRot, 1.85, 0.95, 0.82, ph, h.timberDarkMat, true, 'mandor-desk', -999, gMaxY);
    const safeBox = new T.Mesh(new T.BoxGeometry(0.96, 1.12, 0.86), h.steelMat);
    safeBox.position.set(6.5, ph + 0.56, -4.7); mGrp.add(safeBox);
    addWorldWallCollider(mGrp, 6.5, -4.7, mRot, 0.55, 0.50, 'mandor-safe-col', -999, gMaxY, true);
    h.addBox(mGrp, 1.6, -9.8, mRot, 1.5, 2.4, 0.88, ph, stoneBaseMat, true, 'mandor-stove', -999, gMaxY);
    h.addBox(mGrp, 6.2, -9.2, mRot, 1.4, 1.9, 0.78, ph, darkFloorMat, true, 'mandor-kitchen-tbl', -999, gMaxY);

    h.spawnDynamicProp(mGrp, 1.2, 3.6, ph, 'chair', 0.4);
    h.spawnDynamicProp(mGrp, -1.5, 1.4, ph, 'chair', 1.8);
    h.spawnDynamicProp(mGrp, 5.2, -1.2, ph, 'chair', 2.4);
    h.spawnDynamicProp(mGrp, 2.2, -8.2, ph, 'crate', 0.3);
    h.spawnDynamicProp(mGrp, 5.2, -7.8, ph, 'barrel', 0);

    // Interior Timber Staircase ascending to 2nd Floor Attic
    const stairSteps = 12;
    for (let s = 0; s < stairSteps; s++) {
      const frac = (s + 0.5) / stairSteps;
      const stMesh = new T.Mesh(new T.BoxGeometry(2.15, 0.24, 0.38), h.timberDarkMat);
      stMesh.position.set(-6.1, ph + frac * wh - 0.12, -5.0 + frac * 4.0);
      mGrp.add(stMesh);
    }
    h.addBox(mGrp, -4.95, -3.4, mRot, 0.22, 3.8, wh + 0.95, ph, intPlasterMat, true, 'mandor-stair-rail', -999, 999);

    // 2nd Floor Deck + Protruding Wooden Front Balcony (all tiled ubin!)
    const deckY = ph + wh;
    const makeFloorSlab = (lx: number, lz: number, w: number, d: number, yPos = deckY) => {
      const slab = new T.Mesh(new T.BoxGeometry(w, 0.18, d), mandorTileMat);
      slab.position.set(lx, yPos - 0.08, lz);
      mGrp.add(slab);
    };
    makeFloorSlab(1.2, 0.2, 12.2, 11.4);
    makeFloorSlab(-6.15, 2.55, 2.5, 6.7);
    makeFloorSlab(-3.0, 6.85, 5.8, 1.85, deckY);
    for (const bx of [-5.5, -3.0, -0.5]) {
      const strut = new T.Mesh(new T.BoxGeometry(0.16, 1.75, 0.16), h.timberDarkMat);
      strut.position.set(bx, deckY - 0.72, 6.6);
      strut.rotation.x = 0.65;
      mGrp.add(strut);
    }
    h.addBox(mGrp, -3.0, 7.68, mRot, 5.8, 0.22, 1.15, deckY, extPlasterMat, true, 'mandor-balc-f', f2MinY, 999);
    h.addBox(mGrp, -5.8, 6.85, mRot, 0.22, 1.85, 1.15, deckY, extPlasterMat, true, 'mandor-balc-l', f2MinY, 999);
    h.addBox(mGrp, -0.2, 6.85, mRot, 0.22, 1.85, 1.15, deckY, extPlasterMat, true, 'mandor-balc-r', f2MinY, 999);

    // 2nd Floor Front Attic Wall + Multi-Pane Attic Windows + Balcony Door [E]
    addPlantationWall(-6.5, 6.0, 1.9, 0.30, 2.45, deckY, 'mandor-f2-l', f2MinY, 999);
    addPlantationWall(3.6, 6.0, 7.6, 0.30, 2.45, deckY, 'mandor-f2-r', f2MinY, 999);
    addWindowCluster(-3.8, 6.0, 4, 0, deckY + 0.35, 1.55);
    h.addBox(mGrp, -3.8, 6.0, mRot, 3.3, 0.28, 0.9, deckY, extPlasterMat, true, 'mandor-f2-winwall', f2MinY, 999);
    h.addSwingDoor(mGrp, -1.25, 6.0, mRot, deckY, 2.45, 1.38, 2.15, 'Pintu Balkon Loteng', 1.55, false, 0, f2MinY, 999);
    h.addBox(mGrp, -7.2, 0.2, mRot, 0.30, 11.4, 2.3, deckY, intPlasterMat, true, 'mandor-f2-wl', f2MinY, 999);
    h.addBox(mGrp, 5.2, 0.2, mRot, 0.30, 11.4, 2.3, deckY, intPlasterMat, true, 'mandor-f2-wr', f2MinY, 999);
    h.addBox(mGrp, -1.0, -5.5, mRot, 12.6, 0.30, 2.5, deckY, intPlasterMat, true, 'mandor-f2-wb', f2MinY, 999);
    h.addBox(mGrp, 1.5, -2.2, mRot, 1.2, 0.9, 0.72, deckY, darkFloorMat, true, 'mandor-attic-trunk', f2MinY, 999);
    h.spawnDynamicProp(mGrp, -2.8, 3.4, deckY, 'chair', 0.2);
    h.spawnDynamicProp(mGrp, 2.4, 2.1, deckY, 'crate', 0.5);

    // Steep Dark Mossy Clay-Tile A-Frame Gable Roof + Gable Triangular Infills + Rear Kitchen Gable
    const ridgeY = deckY + roofH2;
    const slopeAng = Math.atan2(ridgeY - (ph + 2.10), 10.2);
    const slopeLen = Math.hypot(10.2, ridgeY - (ph + 2.10)) + 0.55;
    for (const side of [-1, 1]) {
      const rPanel = new T.Mesh(new T.BoxGeometry(slopeLen, 0.22, 13.8), roofClayMat);
      rPanel.position.set(side * 5.05, (ridgeY + ph + 2.10) * 0.5, 0.2);
      rPanel.rotation.z = -side * slopeAng;
      mGrp.add(rPanel);
    }
    const gableShape = new T.Shape();
    gableShape.moveTo(-7.6, 0);
    gableShape.lineTo(7.6, 0);
    gableShape.lineTo(0, ridgeY - (deckY + 2.42));
    gableShape.closePath();
    const gableGeo = new T.ExtrudeGeometry(gableShape, { depth: 0.26, bevelEnabled: false });
    for (const gz of [5.87, -5.93]) {
      const gb = new T.Mesh(gableGeo, extPlasterMat);
      gb.position.set(0, deckY + 2.42, gz);
      mGrp.add(gb);
    }
    for (const side of [-1, 1]) {
      const kr = new T.Mesh(new T.BoxGeometry(4.4, 0.18, 6.4), roofClayMat);
      kr.position.set(4.0 + side * 1.8, ph + wh + 0.65, -8.6);
      kr.rotation.z = -side * 0.62;
      mGrp.add(kr);
    }

    // 3 Huge Dark Gnarled Ancient Trees Flanking Rumah Mandor (Atmospheric silhouette!)
    if (api.geos?.forkedTrunkGeo && api.geos?.broadleafCrownGeo) {
      const darkCanopyMat = (mats.treeCrownLeafMat || mats.pineCrownLeafMat).clone();
      darkCanopyMat.color.setHex(0x162417);
      const darkBark = mats.oakBarkMat.clone();
      darkBark.color.setHex(0x3a2f26);
      for (const [tx, tz, scT] of [[-11.2, 2.8, 1.38], [-10.6, -4.8, 1.24], [10.8, 2.6, 1.35]]) {
        const treeWx = mx + tx * cosM + tz * sinM, treeWz = mz - tx * sinM + tz * cosM;
        const treeLocalY = computeWorldTerrainHeight(treeWx, treeWz) - my;
        const tGrp = new T.Group();
        tGrp.position.set(tx, treeLocalY - 0.12, tz);
        tGrp.scale.setScalar(scT);
        tGrp.rotation.y = tx * 0.5 + tz * 0.3;
        const trk = new T.Mesh(api.geos.forkedTrunkGeo, darkBark);
        tGrp.add(trk);
        const crn = new T.Mesh(api.geos.broadleafCrownGeo, darkCanopyMat);
        tGrp.add(crn);
        mGrp.add(tGrp);
        addWorldWallCollider(mGrp, tx, tz, mRot, 0.72 * scT, 0.72 * scT, 'mandor-side-tree', -999, 999, true);
      }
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
    if (api.geos?.shrubGeo && mats.grassTuftMat) {
      for (const [sx, sz, ss] of [[-8.6, 5.2, 0.82], [-8.8, -4.4, 0.90], [8.6, 4.8, 0.84], [8.2, -9.8, 0.88], [-1.8, 8.9, 0.72]]) {
        const sWx = mx + sx * cosM + sz * sinM, sWz = mz - sx * sinM + sz * cosM;
        const sh = new T.Mesh(api.geos.shrubGeo, mats.grassTuftMat);
        sh.position.set(sx, computeWorldTerrainHeight(sWx, sWz) - my + 0.24, sz);
        sh.scale.setScalar(ss);
        mGrp.add(sh);
      }
    }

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
    h.floorZones.push({ wx: mx, wz: mz, cosR: cosM, sinR: sinM, hx: 6.4, hz: 5.7, floorY: f2FloorY, darkIndoor: true });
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
        const head2 = (st.stage1MandorCode || '4827').slice(0, 2);
        if (!st.stage1CalendarRead) {
          st.stage1CalendarRead = true;
          sound.playCheckpointChime();
          updateStoryUI();
        }
        showToast(`📅 Kalender dilingkari tinta merah: ${head2} _ _`);
        showSubtitle('Kalender Mandor', `"Tanggal merah dilingkari tebal dengan tulisan tangan: '${head2}..' — dua angka pertama kode brankas kerja Mandor."`, null, 5.0);
      }
    });
    activeSectorInteractables.push({
      id: 'stage1-mandor-safe',
      label: () => getStory().stage1SafeUnlocked ? '🔓 Brankas Sudah Terbuka' : '🔐 Buka Brankas Kombinasi 4-Digit',
      x: safeWp.x, z: safeWp.z, radius: 2.6,
      canInteract: () => !getStory().stage1SafeUnlocked,
      onInteract: () => {
        const st = getStory();
        const c = st.stage1MandorCode || '4827';
        const h1 = st.stage1CalendarRead ? c.slice(0, 2) : '??';
        const h2 = st.stage1ReceiptRead ? c.slice(2, 4) : '??';
        if (openPadlockModal) {
          openPadlockModal({
            title: 'Brankas Rantai Mandor',
            subtitle: 'Masukkan 4 digit kode kombinasi untuk mengambil Kunci Portal Kebun Teh (Stage 2).',
            code: c,
            hintText: `Petunjuk ditemukan → Kalender Mandor: [${h1}]  •  Nota Pasar Kang Asep: [${h2}]`,
            onSuccess: () => {
              st.stage1SafeUnlocked = true;
              st.stage1HasPortalKey = true;
              st.unlockedStage = Math.max(st.unlockedStage || 1, 2);
              st.currentStage = 2;
              st.bandages = (st.bandages || 0) + 1;
              sound.playCheckpointChime();
              showToast('🏁 Stage 1 Tuntas! Dapat Kunci Portal Kebun Teh & Stage 2 Terbuka!');
              showSubtitle('Brankas Mandor Terbuka', '"Dapat Kunci Portal Perkebunan & 1 Perban! Ada catatan Raka: \'Mereka bawa barangku ke Gudang Teh Atas!\'... Awas, suara langkah di luar! Matikan senter (L) & jongkok (C) atau lari ke mobil menuju Stage 2!"', null, 6.2);
              updateStoryUI();
              if (triggerAmbushAt) triggerAmbushAt(kAnchor.x, kAnchor.z, true);
            }
          });
        }
      }
    });
  }
  exploreZones.push({ id: kAnchor.id, name: kAnchor.name, peaceful: false, group: kGrp, x: kAnchor.x, y: kAnchor.y, z: kAnchor.z, radius: 28, patPts: [], sectorTag: 'pasar' });

  h.wireHooks();
}
