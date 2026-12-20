import type * as THREE from 'three';
import type { SectorApi } from '../types/sector';

export function buildSector(api: SectorApi, sectorGrp: THREE.Group): void {
  const {
    THREE: T, EXPLORE_ANCHORS, HIDING_SPOTS, exploreZones,
    addWorldWallCollider, registerWarmLight, buildVillageHouse,
    createZoneBase, createVillagerNPC, activeSectorInteractables,
    expPt, mats, getStory, sound, showToast, showSubtitle, updateStoryUI, openDocumentModal
  } = api;

  // 1. KIOS BENSIN ECERAN PAK MAMAT
  {
    const a = EXPLORE_ANCHORS.kiosBensinEceran;
    const { g, rotY } = createZoneBase(a, 18, sectorGrp);
    const deck = new T.Mesh(new T.BoxGeometry(5.6, 0.16, 4.2), mats.expPlankMat);
    deck.position.set(0, 0.08, 0); deck.receiveShadow = true; g.add(deck);

    const boothW = 3.8, boothD = 2.6, boothH = 2.55;
    const backWall = new T.Mesh(new T.BoxGeometry(boothW, boothH, 0.16), mats.expWallDarkPlankMat);
    backWall.position.set(0, 1.35, -1.6); backWall.castShadow = true; g.add(backWall);
    for (const sx of [-boothW * 0.5, boothW * 0.5]) {
      const sideW = new T.Mesh(new T.BoxGeometry(0.16, boothH, boothD), mats.expWallDarkPlankMat);
      sideW.position.set(sx, 1.35, -0.3); sideW.castShadow = true; g.add(sideW);
    }
    const counter = new T.Mesh(new T.BoxGeometry(boothW, 1.05, 0.55), mats.expPlankMat);
    counter.position.set(0, 0.65, 0.85); counter.castShadow = true; g.add(counter);
    const roof = new T.Mesh(new T.BoxGeometry(boothW + 1.4, 0.12, boothD + 1.9), mats.tarpBlueMat);
    roof.position.set(0, 2.75, 0.0); roof.rotation.x = 0.18; g.add(roof);

    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512; signCanvas.height = 160;
    const sCtx = signCanvas.getContext('2d')!;
    sCtx.fillStyle = '#eab308'; sCtx.fillRect(0, 0, 512, 160);
    sCtx.strokeStyle = '#1e3a8a'; sCtx.lineWidth = 10; sCtx.strokeRect(8, 8, 496, 144);
    sCtx.fillStyle = '#0f172a'; sCtx.font = 'bold 54px sans-serif'; sCtx.textAlign = 'center';
    sCtx.fillText('BENSIN ECERAN', 256, 72);
    sCtx.fillStyle = '#b91c1c'; sCtx.font = 'bold 30px sans-serif';
    sCtx.fillText('PERTALITE BOTOL • TANYA ARAH', 256, 126);
    const signTex = new T.CanvasTexture(signCanvas); signTex.encoding = T.sRGBEncoding;
    const signBoard = new T.Mesh(new T.BoxGeometry(2.8, 0.85, 0.08), new T.MeshBasicMaterial({ map: signTex }));
    signBoard.position.set(0, 2.72, 1.52); g.add(signBoard);

    const rackFrame = new T.Mesh(new T.BoxGeometry(1.55, 1.35, 0.45), mats.expWoodMat);
    rackFrame.position.set(2.45, 0.78, 0.75); g.add(rackFrame);
    const bottleGreenMat = new T.MeshStandardMaterial({ color: 0x1c4a2e, roughness: 0.72, metalness: 0.1 });
    const bottleAmberMat = new T.MeshStandardMaterial({ color: 0x6d4214, roughness: 0.72, metalness: 0.1 });
    for (let row = 0; row < 2; row++) {
      for (let bi = -2; bi <= 2; bi++) {
        const bBody = new T.Mesh(new T.CylinderGeometry(0.06, 0.065, 0.30, 8), (bi + row) % 2 === 0 ? bottleGreenMat : bottleAmberMat);
        bBody.position.set(2.45 + bi * 0.26, 0.56 + row * 0.52, 0.82); g.add(bBody);
      }
    }

    const drum = new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 0.96, 12), new T.MeshStandardMaterial({ color: 0x66221f, roughness: 0.88, metalness: 0.20 }));
    drum.position.set(-2.55, 0.56, 0.55); g.add(drum);
    const jCanMat = new T.MeshStandardMaterial({ color: 0x786424, roughness: 0.88 });
    for (let ji = 0; ji < 2; ji++) {
      const jc = new T.Mesh(new T.BoxGeometry(0.34, 0.46, 0.24), jCanMat);
      jc.position.set(-2.35 + ji * 0.44, 0.38, 1.25); g.add(jc);
    }

    addWorldWallCollider(g, 0, -0.3, rotY, boothW * 0.52, boothD * 0.65, 'kios-bensin-booth');
    addWorldWallCollider(g, 2.45, 0.8, rotY, 0.85, 0.45, 'kios-bensin-rack');
    addWorldWallCollider(g, -2.5, 0.75, rotY, 0.65, 0.65, 'kios-bensin-drum');

    g.updateMatrixWorld(true);
    const lp = new T.Vector3(0, 2.45, 1.15).applyMatrix4(g.matrixWorld);
    registerWarmLight(lp.x, lp.y, lp.z, 0xfdba74, 1.45, 22);

    createVillagerNPC({
      id: 'pakMamat', name: 'Pak Mamat', role: 'Pedagang Bensin Eceran',
      parentGroup: g, lx: 0.95, lz: 1.85, rotY: -0.25,
      shirtHex: 0x166534, pantsHex: 0x1e293b, scarfHex: 0xf59e0b, hatStyle: 'peci', hasLantern: true,
      isGasKeeper: true, isFuelVendor: true, stationName: a.name,
      greeting: '"Silakan merapat, Nak! Butuh bensin eceran botolan atau mau tanya arah jalan sebelum lewat dusun kosong dan Kuburan Keramat?"',
      loreLines: [
        '"Dulu warga Dusun Pra-Makam di depan itu ramai, tapi sejak kabut tebal sering turun tiap malam, semua rumah ditinggal kosong tanpa penghuni."',
        '"Aku tetap buka kios bensin eceran di tepi rawa ini supaya pengemudi yang kehabisan bensin tidak terjebak di tengah gelapnya hutan utara."',
        '"Kalau lewat area Kuburan Keramat di depan nanti, perhatikan tembok batu dan gapuranya. Banyak sosok pocong berpatroli di dalam kompleks makam!"'
      ],
      tipText: '"Jangan paksakan masuk halaman kuburan dengan mobil—parkir di luar gapura, nyalakan senter, dan periksa Cungkup Makam Agung!"'
    });

    exploreZones.push({ id: a.id, name: a.name, peaceful: true, isGasStation: true, group: g, x: a.x, y: a.y, z: a.z, radius: 18, patPts: [], sectorTag: 'kuburan' });
  }

  // 2. DUSUN KOSONG PRA-MAKAM
  {
    const a = EXPLORE_ANCHORS.bangunanKosongMakam;
    const { g, rotY } = createZoneBase(a, 54, sectorGrp);
    buildVillageHouse(g, a, -13.5, 4.5, 0.35, 6.2, 5.2, 2.75, { wallStyle: 'plank', roofStyle: 'thatch', roofShape: 'gable', porchLamp: true, hidingSpot: true, hideLabel: 'Dalam Rumah Kosong Barat' });
    buildVillageHouse(g, a, 13.0, 5.2, -0.42, 6.4, 5.4, 2.8, { wallStyle: 'stone', roofStyle: 'slate', roofShape: 'steep', porchLamp: false, hidingSpot: true, hideLabel: 'Dalam Rumah Batu Terbengkalai' });
    buildVillageHouse(g, a, -11.5, -10.5, 0.18, 6.8, 5.6, 2.9, { wallStyle: 'stone', roofStyle: 'slate', roofShape: 'joglo', porchLamp: false, hidingSpot: true, hideLabel: 'Dalam Pendopo Kosong Tua' });
    buildVillageHouse(g, a, 11.8, -11.2, -0.28, 5.8, 5.0, 2.65, { wallStyle: 'plank', roofStyle: 'thatch', roofShape: 'gable', porchLamp: true, hidingSpot: true, hideLabel: 'Dalam Gubuk Penjaga Kubur Lama' });

    const ruinWalls = [
      { lx: -5.2, lz: 15.0, ry: 0.12, hx: 3.4, hz: 0.35, h: 1.55 },
      { lx: 6.4, lz: 14.5, ry: -0.08, hx: 3.2, hz: 0.35, h: 1.35 },
      { lx: 0.4, lz: -15.5, ry: 0.04, hx: 5.5, hz: 0.38, h: 1.65 }
    ];
    ruinWalls.forEach((rw) => {
      const mesh = new T.Mesh(new T.BoxGeometry(rw.hx * 2, rw.h, rw.hz * 2), mats.graveyardStoneMat);
      mesh.position.set(rw.lx, rw.h * 0.5, rw.lz); mesh.rotation.y = rw.ry; mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh);
      addWorldWallCollider(g, rw.lx, rw.lz, rotY + rw.ry, rw.hx, rw.hz, 'ruin-wall');
    });

    for (const [bx, bz] of [[-4.2, 0.5], [4.6, -2.8], [-2.8, -7.5]]) {
      const crate = new T.Mesh(new T.BoxGeometry(1.15, 0.95, 1.15), mats.expPlankMat);
      crate.position.set(bx, 0.48, bz); crate.rotation.y = bx * 0.3; g.add(crate);
      addWorldWallCollider(g, bx, bz, rotY + bx * 0.3, 0.65, 0.65, 'ruin-crate');
    }

    exploreZones.push({
      id: a.id, name: a.name, peaceful: false, group: g, x: a.x, y: a.y, z: a.z, radius: 34,
      patPts: [expPt(g, -4, 0, 10), expPt(g, 4, 0, 2), expPt(g, -5, 0, -6), expPt(g, 5, 0, -8)],
      sectorTag: 'kuburan'
    });
  }

  // 3. KOMPLEKS KUBURAN KERAMAT AGUNG (56x52m + Solid Stone Perimeter Walls + Gapura)
  {
    const a = EXPLORE_ANCHORS.kuburanKeramat;
    const { g, rotY } = createZoneBase(a, 66, sectorGrp);
    const cemHalfW = 28.0, cemHalfD = 26.0;

    const gravelFloor = new T.Mesh(
      new T.PlaneGeometry(cemHalfW * 2 - 0.8, cemHalfD * 2 - 0.8),
      new T.MeshStandardMaterial({ map: mats.expDirtMat.map, normalMap: mats.expDirtMat.normalMap, color: 0x3b4139, roughness: 0.98 })
    );
    gravelFloor.rotation.x = -Math.PI / 2; gravelFloor.position.y = 0.05; gravelFloor.receiveShadow = true; g.add(gravelFloor);

    const mainWalk = new T.Mesh(new T.PlaneGeometry(3.4, cemHalfD * 2 - 4), mats.graveyardStoneMat);
    mainWalk.rotation.x = -Math.PI / 2; mainWalk.position.set(0, 0.07, 1.5); g.add(mainWalk);
    const crossWalk = new T.Mesh(new T.PlaneGeometry(cemHalfW * 2 - 8, 2.8), mats.graveyardStoneMat);
    crossWalk.rotation.x = -Math.PI / 2; crossWalk.position.set(0, 0.07, 2.0); g.add(crossWalk);

    const gapuraZ = cemHalfD;
    for (const px of [-2.4, 2.4]) {
      const gp = new T.Mesh(new T.BoxGeometry(1.15, 4.1, 1.15), mats.graveyardStoneMat);
      gp.position.set(px, 2.05, gapuraZ); gp.castShadow = true; g.add(gp);
      const cap = new T.Mesh(new T.ConeGeometry(1.05, 1.15, 4), mats.graveyardStoneMat);
      cap.position.set(px, 4.65, gapuraZ); cap.rotation.y = Math.PI / 4; g.add(cap);
      const oil = new T.Mesh(new T.SphereGeometry(0.14, 8, 8), new T.MeshBasicMaterial({ color: 0xfb923c }));
      oil.position.set(px, 2.95, gapuraZ + 0.68); g.add(oil);
      addWorldWallCollider(g, px, gapuraZ, rotY, 0.68, 0.68, 'kuburan-gapura-pillar', -999, 999, true);
    }
    const gBeam = new T.Mesh(new T.BoxGeometry(6.4, 0.72, 0.76), mats.graveyardStoneMat);
    gBeam.position.set(0, 3.85, gapuraZ); g.add(gBeam);

    for (const bx of [-1.28, 1.28]) {
      const bol = new T.Mesh(new T.CylinderGeometry(0.24, 0.30, 1.15, 8), mats.graveyardStoneMat);
      bol.position.set(bx, 0.58, gapuraZ - 0.55); bol.castShadow = true; g.add(bol);
      addWorldWallCollider(g, bx, gapuraZ - 0.55, rotY, 0.28, 0.28, 'kuburan-gapura-bollard', -999, 999, true);
    }

    const addPerimeterWall = (lx: number, lz: number, len: number, isHorizontal: boolean) => {
      const wThick = 0.72, baseH = 1.48;
      const wallMesh = new T.Mesh(
        isHorizontal ? new T.BoxGeometry(len, baseH, wThick) : new T.BoxGeometry(wThick, baseH, len),
        mats.graveyardStoneMat
      );
      wallMesh.position.set(lx, baseH * 0.5, lz); wallMesh.castShadow = true; wallMesh.receiveShadow = true; g.add(wallMesh);
      const railMesh = new T.Mesh(
        isHorizontal ? new T.BoxGeometry(len, 0.95, 0.14) : new T.BoxGeometry(0.14, 0.95, len),
        mats.ironRustMat
      );
      railMesh.position.set(lx, baseH + 0.48, lz); g.add(railMesh);
      const pillarCount = Math.max(2, Math.round(len / 7.0));
      for (let pi = 0; pi <= pillarCount; pi++) {
        const off = -len * 0.5 + (len * pi) / pillarCount;
        const px = lx + (isHorizontal ? off : 0), pz = lz + (isHorizontal ? 0 : off);
        const pil = new T.Mesh(new T.BoxGeometry(0.88, 2.75, 0.88), mats.graveyardStoneMat);
        pil.position.set(px, 1.38, pz); pil.castShadow = true; g.add(pil);
      }
      addWorldWallCollider(g, lx, lz, rotY, isHorizontal ? len * 0.5 : wThick * 0.55, isHorizontal ? wThick * 0.55 : len * 0.5, 'kuburan-wall', -999, 999, true);
    };
    const frontWingLen = cemHalfW - 2.95;
    addPerimeterWall(-(2.95 + frontWingLen * 0.5), cemHalfD, frontWingLen, true);
    addPerimeterWall(+(2.95 + frontWingLen * 0.5), cemHalfD, frontWingLen, true);
    addPerimeterWall(0, -cemHalfD, cemHalfW * 2, true);
    addPerimeterWall(-cemHalfW, 0, cemHalfD * 2, false);
    addPerimeterWall(+cemHalfW, 0, cemHalfD * 2, false);

    const graveQuadrants = [
      { xMin: -23, xMax: -4.8, zMin: 6.5, zMax: 21.0 },
      { xMin: 4.8, xMax: 23, zMin: 6.5, zMax: 21.0 },
      { xMin: -23, xMax: -4.8, zMin: -13.0, zMax: -2.0 },
      { xMin: 4.8, xMax: 23, zMin: -13.0, zMax: -2.0 }
    ];
    const kainWhiteMat = new T.MeshStandardMaterial({ color: 0x7a7770, roughness: 0.95 });
    graveQuadrants.forEach((q, qi) => {
      for (let gx = q.xMin; gx <= q.xMax; gx += 4.3) {
        for (let gz = q.zMin; gz <= q.zMax; gz += 4.6) {
          if (qi === 0 && gx < -14 && gz < 12) continue;
          const jitterX = ((Math.abs(gx * 7 + gz) % 5) - 2) * 0.16;
          const tx = gx + jitterX, tz = gz;
          const isKeramat = (Math.abs(Math.round(gx + gz + qi)) % 7 === 0);
          const slab = new T.Mesh(new T.BoxGeometry(1.15, 0.22, 2.05), mats.graveyardStoneMat);
          slab.position.set(tx, 0.11, tz); g.add(slab);
          const headH = isKeramat ? 1.25 : 0.78 + ((Math.abs(Math.round(gx + gz)) % 3) * 0.18);
          const headstone = new T.Mesh(new T.BoxGeometry(0.58, headH, 0.20), mats.graveyardStoneMat);
          headstone.position.set(tx, headH * 0.5 + 0.14, tz - 0.72); g.add(headstone);
          if (isKeramat) {
            const cloth = new T.Mesh(new T.CylinderGeometry(0.32, 0.34, 0.42, 8), kainWhiteMat);
            cloth.position.set(tx, headH * 0.62, tz - 0.72); g.add(cloth);
          }
        }
      }
    });

    const cPlinth = new T.Mesh(new T.BoxGeometry(6.2, 0.30, 5.6), mats.graveyardStoneMat);
    cPlinth.position.set(0, 0.15, -18.5); g.add(cPlinth);
    [[-2.5, -20.8], [2.5, -20.8], [-2.5, -16.2], [2.5, -16.2]].forEach(([px, pz]) => {
      const p = new T.Mesh(new T.BoxGeometry(0.42, 3.1, 0.42), mats.graveyardStoneMat);
      p.position.set(px, 1.7, pz); g.add(p);
      addWorldWallCollider(g, px, pz, rotY, 0.32, 0.32, 'cungkup-pillar', -999, 999, true);
    });
    const cRoof = new T.Mesh(new T.ConeGeometry(4.6, 1.85, 4), mats.expRoofSlateMat);
    cRoof.position.set(0, 4.15, -18.5); cRoof.rotation.y = Math.PI / 4; g.add(cRoof);
    const cTomb = new T.Mesh(new T.BoxGeometry(1.6, 0.55, 2.5), kainWhiteMat);
    cTomb.position.set(0, 0.55, -18.5); g.add(cTomb);
    const cHide = expPt(g, 0, 0, -18.5);
    HIDING_SPOTS.push({ x: cHide.x, z: cHide.z, r: 2.6, label: 'Dalam Cungkup Makam Agung', sectorTag: 'kuburan' });

    const pPlinth = new T.Mesh(new T.BoxGeometry(4.8, 0.24, 4.2), mats.graveyardStoneMat);
    pPlinth.position.set(-19.5, 0.12, 9.5); g.add(pPlinth);
    [[-21.4, 7.8], [-17.6, 7.8], [-21.4, 11.2], [-17.6, 11.2]].forEach(([px, pz]) => {
      const pil = new T.Mesh(new T.BoxGeometry(0.26, 2.4, 0.26), mats.expWoodMat);
      pil.position.set(px, 1.32, pz); g.add(pil);
      addWorldWallCollider(g, px, pz, rotY, 0.25, 0.25, 'pendopo-makam-pillar', -999, 999, true);
    });
    const pRoof = new T.Mesh(new T.ConeGeometry(3.6, 1.3, 4), mats.expRoofThatchMat);
    pRoof.position.set(-19.5, 3.15, 9.5); pRoof.rotation.y = Math.PI / 4; g.add(pRoof);
    const pHide = expPt(g, -19.5, 0, 9.5);
    HIDING_SPOTS.push({ x: pHide.x, z: pHide.z, r: 2.2, label: 'Dalam Pendopo Juru Kunci Makam', sectorTag: 'kuburan' });

    for (const [lx, lz] of [[0, 23.0], [-14.0, 2.0], [14.0, 2.0], [0, -14.5]]) {
      g.updateMatrixWorld(true);
      const gl = new T.Vector3(lx, 2.5, lz).applyMatrix4(g.matrixWorld);
      registerWarmLight(gl.x, gl.y, gl.z, 0xfb923c, 0.95, 22);
    }

    exploreZones.push({
      id: a.id, name: a.name, peaceful: false, group: g, x: a.x, y: a.y, z: a.z, radius: 48,
      patPts: [
        expPt(g, -10, 0, 14), expPt(g, 10, 0, 14),
        expPt(g, -14, 0, 2), expPt(g, 14, 0, 2),
        expPt(g, -10, 0, -11), expPt(g, 10, 0, -11)
      ],
      sectorTag: 'kuburan'
    });

    activeSectorInteractables.push({
      id: 'inspect-cungkup-kuburan',
      label: '🪦 Periksa Prasasti Cungkup Makam Agung',
      x: cHide.x, z: cHide.z + 2.0, radius: 4.5,
      canInteract: () => !getStory().cemeterySearched,
      onInteract: () => {
        const s = getStory();
        s.cemeterySearched = true;
        s.sanity = Math.min(100, s.sanity + 25);
        sound.playCheckpointChime();
        showToast('Prasasti Cungkup Keramat Terbaca! (+25% Fokus)');
        updateStoryUI();
        if (openDocumentModal) {
          openDocumentModal({
            id: 'doc-catatan-makam',
            title: 'Catatan Juru Kunci Makam',
            source: 'Cungkup Kuburan Keramat',
            style: 'handwritten',
            header: 'Buku Catatan Juru Kunci Makam',
            subHeader: 'Lembar Kusut — Ditemukan di Atas Cungkup Batu',
            lines: [
              'Malam ini kabut turun terlalu pekat di tepi rawa.',
              'Nama [[RAKA]] tertulis pada nisan tanpa tanggal.',
              'Barang-barang pribadinya tersebar di hutan dan kampung tua.',
              'Hati-hati saat melintas jembatan danau menuju gardu timur.'
            ],
            stamp: 'KERAMAT',
            footerNote: 'Tulisan tangan juru kunci dengan tinta hitam pudar.',
            targetX: cHide.x, targetY: a.y + 0.6, targetZ: cHide.z,
            onAfterClose: () => showSubtitle('Prasasti Cungkup Makam Agung', '"Tertulis nama Raka terikat di batas kabut utara—dan hanya lengkap setelah ke-6 barang pribadinya ditemukan di hutan & kampung!"', null, 5.4)
          });
        }
      }
    });
  }
}
