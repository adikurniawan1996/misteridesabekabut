import type * as THREE from 'three';
import type { SectorApi } from '../types/sector';
import { createSectorEnvHelpers } from './sector-props';

export function buildSector(api: SectorApi, sectorGrp: THREE.Group): void {
  const {
    THREE: T, EXPLORE_ANCHORS, HIDING_SPOTS, exploreZones,
    addWorldWallCollider, registerWarmLight, buildVillageHouse,
    createZoneBase, createVillagerNPC, activeSectorInteractables,
    expPt, mats, getStory, sound, showToast, showSubtitle, updateStoryUI, openDocumentModal,
    spawnZombie, createItemAura
  } = api;

  const h = createSectorEnvHelpers(api);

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
      greeting: '"Akhirnya ada pengemudi lewat! Tadi malam truk gelap baru saja menyeret mobil ringsek dari arah Kebun Teh masuk ke Dusun Kosong dan Kuburan Keramat!"',
      loreLines: [
        '"Setelah kabut rawa turun tadi malam, mayat-mayat di Dusun Kosong berubah mengerikan—ada yang merangkak patah leher di semak, dan satu mutan bermata banyak memindai sorot senter di kuburan!"',
        '"Juru Kunci makam sempat lari mengunci Pendoponya sebelum gerbang Gardu Timur di seberang dimatikan listriknya. Kalau kamu membawa Gergaji Mesin, tekan [3] untuk mengayunkannya!"',
        '"Kunci Pendopo Juru Kunci dibawa salah satu penjaga terinfeksi yang berkeliaran di Dusun Kosong Pra-Makam di depan. Hantam pakai Linggis atau lempar peti kayu!"'
      ],
      tipText: '"Parkir mobil di luar gapura batu kuburan! Matikan senter [L] & jongkok [C] saat The Watcher lewat, lalu buka buku nisan di Pendopo sebelum memeriksa Cungkup Agung!"'
    });

    exploreZones.push({ id: a.id, name: a.name, peaceful: true, isGasStation: true, group: g, x: a.x, y: a.y, z: a.z, radius: 18, patPts: [], sectorTag: 'kuburan' });
  }

  // 2. DUSUN KOSONG PRA-MAKAM (Investigation, Throwable Crates & Pendopo Key Guardian)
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

    // Throwable crates & iron barrels scattered around Dusun Kosong
    for (const [px, pz, k, yaw] of [
      [-4.2, 1.5, 'crate', 0.3],
      [4.6, -2.2, 'barrel', 0],
      [-2.8, -7.5, 'crate', 0.4],
      [1.8, 8.2, 'barrel', 0],
      [-6.8, -3.2, 'crate', 0.9]
    ] as Array<[number, number, 'chair' | 'crate' | 'barrel', number]>) {
      h.spawnDynamicProp(g, px, pz, 0.05, k, yaw);
    }

    // Jejak Barang Raka (Dompet & Foto Raka) at porch of Rumah Batu Terbengkalai
    const rakaWalletGrp = new T.Group();
    rakaWalletGrp.position.set(9.4, 0.24, 7.2);
    const walletMesh = new T.Mesh(new T.BoxGeometry(0.24, 0.05, 0.16), new T.MeshStandardMaterial({ color: 0x3b2214, roughness: 0.85 }));
    const photoSlip = new T.Mesh(new T.BoxGeometry(0.14, 0.015, 0.18), new T.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.78 }));
    photoSlip.position.set(0.06, 0.03, 0.04); photoSlip.rotation.y = 0.42;
    rakaWalletGrp.add(walletMesh, photoSlip);
    const walletAura = createItemAura({ radius: 0.38, height: 1.15 });
    walletAura.position.set(9.4, 0.04, 7.2);
    if (getStory().stage3RakaTraceFound) { rakaWalletGrp.visible = false; walletAura.visible = false; }
    g.add(rakaWalletGrp, walletAura);

    const traceWp = expPt(g, 9.4, 0, 7.2);
    activeSectorInteractables.push({
      id: 'stage3-raka-trace',
      label: '🪪 Periksa Dompet & Foto Raka',
      x: traceWp.x, z: traceWp.z, radius: 2.7,
      canInteract: () => !getStory().stage3RakaTraceFound,
      onInteract: () => {
        const s = getStory();
        s.stage3RakaTraceFound = true;
        s.cluesFound = (s.cluesFound || 0) + 1;
        s.sanity = Math.min(100, (s.sanity ?? 100) + 12);
        rakaWalletGrp.visible = false;
        walletAura.visible = false;
        sound.playCheckpointChime();
        showToast('🪪 Dompet & Foto Raka ditemukan! (+12% Fokus)');
        showSubtitle('Pengemudi', '"Dompet Raka jatuh di teras rumah batu ini... Ada sobekan kertas bertuliskan Pendopo Juru Kunci Kuburan Keramat!"', null, 5.4);
        updateStoryUI();
      }
    });

    // Emergency Medkit inside/near Gubuk Penjaga Kubur Lama
    const medGrp = new T.Group();
    medGrp.position.set(9.0, 0.24, -8.8);
    const medBox = new T.Mesh(new T.BoxGeometry(0.32, 0.14, 0.24), new T.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.6 }));
    const medCross1 = new T.Mesh(new T.BoxGeometry(0.14, 0.02, 0.04), new T.MeshBasicMaterial({ color: 0xfef2f2 }));
    medCross1.position.y = 0.075;
    const medCross2 = new T.Mesh(new T.BoxGeometry(0.04, 0.02, 0.14), new T.MeshBasicMaterial({ color: 0xfef2f2 }));
    medCross2.position.y = 0.075;
    medGrp.add(medBox, medCross1, medCross2);
    const medAura = createItemAura({ radius: 0.34, height: 1.05 });
    medAura.position.set(9.0, 0.04, -8.8);
    if (getStory().stage3MedkitTaken) { medGrp.visible = false; medAura.visible = false; }
    g.add(medGrp, medAura);

    const medWp = expPt(g, 9.0, 0, -8.8);
    activeSectorInteractables.push({
      id: 'stage3-dusun-medkit',
      label: '🩹 Ambil Kotak Perban P3K',
      x: medWp.x, z: medWp.z, radius: 2.5,
      canInteract: () => !getStory().stage3MedkitTaken,
      onInteract: () => {
        const s = getStory();
        s.stage3MedkitTaken = true;
        s.bandages = (s.bandages || 0) + 1;
        medGrp.visible = false;
        medAura.visible = false;
        sound.playUnlock();
        showToast(`🩹 Kotak P3K diambil! Perban +1 (Total: ${s.bandages}, tekan [Q] untuk memakai)`);
        updateStoryUI();
      }
    });

    // Spawn Swamp Crawlers & Pendopo Key Guardian inside Dusun Kosong
    if (spawnZombie) {
      const c1 = expPt(g, -6.5, 0, 7.5);
      const c2 = expPt(g, 6.2, 0, -4.5);
      const guardPos = expPt(g, -2.5, 0, -1.8);
      spawnZombie(c1.x, c1.z, rotY + 0.6, { variant: 'crawler', hp: 90, speedMult: 0.92, aggroRange: 34 });
      spawnZombie(c2.x, c2.z, rotY - 1.4, { variant: 'crawler', hp: 95, speedMult: 0.96, aggroRange: 36 });
      if (!getStory().stage3HasPendopoKey) {
        spawnZombie(guardPos.x, guardPos.z, rotY, {
          variant: 'chained-armless',
          hp: 120,
          speedMult: 0.94,
          aggroRange: 38,
          dropPickup: {
            id: 'stage3-pendopo-key-drop',
            kind: 'pendopo-key',
            label: '🔑 Ambil Kunci Pendopo Juru Kunci'
          }
        });
      }
    }

    exploreZones.push({
      id: a.id, name: a.name, peaceful: false, group: g, x: a.x, y: a.y, z: a.z, radius: 34,
      patPts: [expPt(g, -4, 0, 10), expPt(g, 4, 0, 2), expPt(g, -5, 0, -6), expPt(g, 5, 0, -8)],
      sectorTag: 'kuburan'
    });
  }

  // 3. KOMPLEKS KUBURAN KERAMAT AGUNG (56x52m + Watcher Stealth + 3 Nisan Clues + Grave Brute Mini-Boss)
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

    // Throwable crates & barrels placed along cemetery walkways for tactical Brute duel
    for (const [px, pz, k, yaw] of [
      [-1.3, 12.0, 'crate', 0.2],
      [-6.5, 2.2, 'barrel', 0],
      [6.5, 2.2, 'crate', 0.5],
      [1.2, -9.2, 'barrel', 0]
    ] as Array<[number, number, 'chair' | 'crate' | 'barrel', number]>) {
      h.spawnDynamicProp(g, px, pz, 0.08, k, yaw);
    }

    const graveQuadrants = [
      { xMin: -23, xMax: -4.8, zMin: 6.5, zMax: 21.0 },
      { xMin: 4.8, xMax: 23, zMin: 6.5, zMax: 21.0 },
      { xMin: -23, xMax: -4.8, zMin: -13.0, zMax: -2.0 },
      { xMin: 4.8, xMax: 23, zMin: -13.0, zMax: -2.0 }
    ];
    const kainWhiteMat = new T.MeshStandardMaterial({ color: 0x7a7770, roughness: 0.95 });
    const kainClueMat = new T.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0x450a0a, emissiveIntensity: 0.25, roughness: 0.90 });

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

    // Helper to trigger Mini-Boss Grave Brute once all 3 Clue Keramat Graves are inspected
    const spawnGraveBruteMiniBoss = () => {
      const s = getStory();
      if (s.stage3BruteSpawned || s.stage3HasCungkupSeal || !spawnZombie) return;
      s.stage3BruteSpawned = true;
      const bWp = expPt(g, 0, 0, -13.2);
      spawnZombie(bWp.x, bWp.z, rotY, {
        variant: 'brute',
        hp: 220,
        speedMult: 0.96,
        aggroRange: 52,
        dropPickup: {
          id: 'stage3-cungkup-seal-drop',
          kind: 'cungkup-seal',
          label: '🗝️ Ambil Segel Besi Cungkup Makam'
        }
      });
      sound.playNoiseTrap(true);
      showToast('👹 JAGAL TANAH ASIMETRIS BANGKIT DI DEPAN CUNGKUP!');
      showSubtitle('Mutan Raksasa Bangkit!', '"Tanah depan Cungkup retak!! Sosok Jagal Tanah raksasa keluar menyeret sekop besi—lempar peti/tong agar dia sempoyongan, lalu habisi pakai Linggis atau Gergaji Mesin [3]!"', null, 6.2);
      updateStoryUI();
    };

    // 3 Clue Keramat Graves with Year Plaques & Subtle Red Cloth Bands + Auras
    const clueGraves: Array<{ bit: number; lx: number; lz: number; title: string; year: string; clueLine: string }> = [
      { bit: 1, lx: 13.4, lz: 11.2, title: 'Nisan Timur [1942]', year: '1942', clueLine: '"Terukir di balik kain merah: Jalur timur Gardu diputus sebelum fajar."' },
      { bit: 2, lx: -12.6, lz: -6.8, title: 'Nisan Barat Laut [1968]', year: '1968', clueLine: '"Ada noda oli truk derek segar menempel di batu nisan 1968 ini!"' },
      { bit: 4, lx: 13.2, lz: -6.8, title: 'Nisan Timur Laut [1984]', year: '1984', clueLine: '"Kode terakhir segel Cungkup cocok! Ketiga segel batu bergetar membuka makam utama!"' }
    ];
    clueGraves.forEach((cg) => {
      const gg = new T.Group();
      gg.position.set(cg.lx, 0, cg.lz);
      const slab = new T.Mesh(new T.BoxGeometry(1.32, 0.28, 2.25), mats.graveyardStoneMat);
      slab.position.y = 0.14; gg.add(slab);
      const stone = new T.Mesh(new T.BoxGeometry(0.66, 1.48, 0.24), mats.graveyardStoneMat);
      stone.position.set(0, 0.88, -0.78); gg.add(stone);
      const band = new T.Mesh(new T.CylinderGeometry(0.36, 0.38, 0.44, 8), kainClueMat);
      band.position.set(0, 1.04, -0.78); gg.add(band);
      const plaque = new T.Mesh(
        new T.BoxGeometry(0.46, 0.22, 0.04),
        h.makeSignMat(cg.year, '#1f1612', '#b45309', '#fef3c7', 26)
      );
      plaque.position.set(0, 1.28, -0.64); gg.add(plaque);
      const aura = createItemAura({ radius: 0.48, height: 1.45 });
      aura.position.set(0, 0.08, 0);
      if ((getStory().stage3GravesMask & cg.bit) !== 0) aura.visible = false;
      gg.add(aura);
      g.add(gg);

      const gWp = expPt(g, cg.lx, 0, cg.lz);
      activeSectorInteractables.push({
        id: `stage3-grave-clue-${cg.bit}`,
        label: () => getStory().stage3PendopoRead ? `🪦 Periksa ${cg.title}` : '🪦 Nisan Kain Merah (Cek Buku Pendopo Dulu!)',
        x: gWp.x, z: gWp.z, radius: 2.9,
        canInteract: () => (getStory().stage3GravesMask & cg.bit) === 0,
        onInteract: () => {
          const s = getStory();
          if (!s.stage3PendopoRead) {
            sound.playNoiseTrap(false);
            showSubtitle('Belum Tahu Urutannya', '"Kain merah di nisan ini punya ukiran angka tahun... Aku harus membaca Buku Daftar Nisan di Pendopo Juru Kunci dulu!"', null, 4.8);
            return;
          }
          s.stage3GravesMask = (s.stage3GravesMask || 0) | cg.bit;
          aura.visible = false;
          sound.playCheckpointChime();
          const cnt = (s.stage3GravesMask & 1) + ((s.stage3GravesMask >> 1) & 1) + ((s.stage3GravesMask >> 2) & 1);
          showToast(`🪦 ${cg.title} terverifikasi (${cnt}/3)!`);
          showSubtitle(cg.title, cg.clueLine, null, 5.0);
          if (s.stage3GravesMask === 7) {
            spawnGraveBruteMiniBoss();
          }
          updateStoryUI();
        }
      });
    });

    // 2 Decoy Shrouded Trap Graves: inspecting carelessly spawns a Swamp Crawler ambush!
    const decoyCoords: Array<[number, number, string]> = [
      [-10.2, 16.5, 'Nisan Tua Retak Barat'],
      [17.5, -10.5, 'Nisan Tanpa Nama Timur']
    ];
    decoyCoords.forEach(([dx, dz], di) => {
      let sprung = false;
      const dWp = expPt(g, dx, 0, dz);
      activeSectorInteractables.push({
        id: `stage3-decoy-grave-${di}`,
        label: `🪦 Periksa ${dz > 0 ? 'Nisan Kain Putih Barat' : 'Nisan Kain Putih Timur'}`,
        x: dWp.x, z: dWp.z, radius: 2.5,
        canInteract: () => !sprung && getStory().stage3GravesMask < 7,
        onInteract: () => {
          sprung = true;
          sound.playNoiseTrap(true);
          if (spawnZombie) {
            spawnZombie(dWp.x + 1.4, dWp.z + 1.2, rotY, { variant: 'crawler', hp: 85, speedMult: 1.05, aggroRange: 42 });
          }
          showToast('🧟 JEBAKAN NISAN! Perangkak rawa keluar dari balik batu nisan!');
          showSubtitle('Pengemudi', '"Sial! Ini nisan palsu jebakan—makhluk merangkak muncul dari balik tanah makam!"', null, 4.6);
        }
      });
    });

    // Cungkup Makam Agung (North End, z = -18.5)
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
    const cungkupAura = createItemAura({ radius: 0.45, height: 1.4 });
    cungkupAura.position.set(0, 0.85, -18.5);
    if (getStory().cemeterySearched) cungkupAura.visible = false;
    g.add(cungkupAura);
    const cHide = expPt(g, 0, 0, -18.5);
    HIDING_SPOTS.push({ x: cHide.x, z: cHide.z, r: 2.6, label: 'Dalam Cungkup Makam Agung', sectorTag: 'kuburan' });

    // Pendopo Juru Kunci Makam (-19.5, 9.5) + Buku Daftar Nisan Interactable
    const pPlinth = new T.Mesh(new T.BoxGeometry(4.8, 0.24, 4.2), mats.graveyardStoneMat);
    pPlinth.position.set(-19.5, 0.12, 9.5); g.add(pPlinth);
    [[-21.4, 7.8], [-17.6, 7.8], [-21.4, 11.2], [-17.6, 11.2]].forEach(([px, pz]) => {
      const pil = new T.Mesh(new T.BoxGeometry(0.26, 2.4, 0.26), mats.expWoodMat);
      pil.position.set(px, 1.32, pz); g.add(pil);
      addWorldWallCollider(g, px, pz, rotY, 0.25, 0.25, 'pendopo-makam-pillar', -999, 999, true);
    });
    const pRoof = new T.Mesh(new T.ConeGeometry(3.6, 1.3, 4), mats.expRoofThatchMat);
    pRoof.position.set(-19.5, 3.15, 9.5); pRoof.rotation.y = Math.PI / 4; g.add(pRoof);

    const pDesk = new T.Mesh(new T.BoxGeometry(1.4, 0.72, 0.8), mats.expWoodMat);
    pDesk.position.set(-19.5, 0.58, 9.5); g.add(pDesk);
    const pBook = new T.Mesh(new T.BoxGeometry(0.42, 0.07, 0.30), new T.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 }));
    pBook.position.set(-19.5, 0.98, 9.5); g.add(pBook);
    const pBookAura = createItemAura({ radius: 0.36, height: 1.15 });
    pBookAura.position.set(-19.5, 0.95, 9.5);
    if (getStory().stage3PendopoRead) pBookAura.visible = false;
    g.add(pBookAura);

    const pHide = expPt(g, -19.5, 0, 9.5);
    HIDING_SPOTS.push({ x: pHide.x, z: pHide.z, r: 2.2, label: 'Dalam Pendopo Juru Kunci Makam', sectorTag: 'kuburan' });

    activeSectorInteractables.push({
      id: 'stage3-pendopo-book',
      label: () => getStory().stage3HasPendopoKey
        ? '📖 Buka & Baca Buku Daftar Nisan Juru Kunci'
        : '🔒 Peti Pendopo Terkunci (Cari Kunci di Penjaga Dusun Kosong!)',
      x: pHide.x, z: pHide.z + 1.4, radius: 3.0,
      canInteract: () => !getStory().stage3PendopoRead,
      onInteract: () => {
        const s = getStory();
        if (!s.stage3HasPendopoKey) {
          sound.playNoiseTrap(false);
          showSubtitle('Peti Pendopo Terkunci', '"Kotak buku juru kunci ini digembok! Kuncinya pasti dibawa penjaga terinfeksi di Dusun Kosong Pra-Makam!"', null, 5.2);
          return;
        }
        s.stage3PendopoRead = true;
        pBookAura.visible = false;
        sound.playUnlock();
        sound.playCheckpointChime();
        showToast('📖 Buku Daftar Nisan terbaca! Cari 3 Nisan Kain Merah [1942, 1968, 1984]!');
        updateStoryUI();
        if (openDocumentModal) {
          openDocumentModal({
            id: 'doc-daftar-nisan',
            title: 'Buku Daftar Nisan Juru Kunci',
            source: 'Pendopo Juru Kunci Makam',
            style: 'handwritten',
            header: 'CATATAN PENJAGA MAKAM KERAMAT',
            subHeader: 'Kode Segel Cungkup Makam Agung',
            lines: [
              'Jangan sentuh nisan berbalut kain putih polos!',
              'Hanya 3 NISAN BERKAIN MERAH yang terhubung ke segel Cungkup:',
              '1) [[NISAN TIMUR — TAHUN 1942]]',
              '2) [[NISAN BARAT LAUT — TAHUN 1968]]',
              '3) [[NISAN TIMUR LAUT — TAHUN 1984]]'
            ],
            stamp: 'RAHASIA',
            footerNote: 'Waspadai The Watcher bermata banyak—matikan senter [L] saat ia melintas.',
            targetX: pHide.x, targetY: a.y + 0.98, targetZ: pHide.z,
            onAfterClose: () => showSubtitle('Petunjuk Pendopo Jelas!', '"Berarti aku harus memeriksa ke-3 Nisan Kain Merah [1942, 1968, 1984] di empat sudut makam, sambil menghindari sorot mata The Watcher!"', null, 5.6)
          });
        }
      }
    });

    for (const [lx, lz] of [[0, 23.0], [-14.0, 2.0], [14.0, 2.0], [0, -14.5]]) {
      g.updateMatrixWorld(true);
      const gl = new T.Vector3(lx, 2.5, lz).applyMatrix4(g.matrixWorld);
      registerWarmLight(gl.x, gl.y, gl.z, 0xfb923c, 0.95, 22);
    }

    // Spawn patrolling The Watcher & a cemetery Swamp Crawler
    if (spawnZombie) {
      const wStart = expPt(g, 0, 0, 2.0);
      spawnZombie(wStart.x, wStart.z, rotY, {
        variant: 'watcher',
        hp: 170,
        speedMult: 1.0,
        aggroRange: 44,
        patrolPoints: [
          expPt(g, 0, 0, 14.0),
          expPt(g, 14.0, 0, 2.0),
          expPt(g, 0, 0, -10.0),
          expPt(g, -14.0, 0, 2.0)
        ]
      });
      const cemCrawler = expPt(g, 15.0, 0, 9.5);
      spawnZombie(cemCrawler.x, cemCrawler.z, rotY - 0.8, { variant: 'crawler', hp: 100, speedMult: 0.98, aggroRange: 34 });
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

    const escapeWatcherPos = expPt(g, -4.5, 0, 18.5);
    const escapeCrawler1Pos = expPt(g, 5.2, 0, 17.5);
    const escapeCrawler2Pos = expPt(g, 0.5, 0, 11.5);

    activeSectorInteractables.push({
      id: 'inspect-cungkup-kuburan',
      label: () => {
        const s = getStory();
        if (!s.stage3PendopoRead || s.stage3GravesMask < 7) {
          return '🔒 Cungkup Tersegel (Periksa Buku Pendopo & 3 Nisan Kain Merah)';
        }
        if (!s.stage3HasCungkupSeal) {
          return '👹 Kalahkan Jagal Tanah & Ambil Segel Besi Cungkup!';
        }
        return '🪦 Buka Kotak Cungkup & Ambil Kunci Gardu Timur (Stage 4)';
      },
      x: cHide.x, z: cHide.z + 2.0, radius: 4.5,
      canInteract: () => !getStory().cemeterySearched,
      onInteract: () => {
        const s = getStory();
        if (!s.stage3PendopoRead || (s.stage3GravesMask || 0) < 7) {
          sound.playNoiseTrap(false);
          showSubtitle('Segel Cungkup Terkunci', '"Kotak besi di bawah Cungkup terkunci rapat! Baca Buku Pendopo lalu periksa 3 Nisan Kain Merah dulu!"', null, 5.0);
          return;
        }
        if (!s.stage3HasCungkupSeal) {
          spawnGraveBruteMiniBoss();
          sound.playNoiseTrap(false);
          showSubtitle('Jagal Tanah Menghadang!', '"Ambil Segel Besi yang dibawa Jagal Tanah Asimetris untuk membuka kotak Cungkup!"', null, 4.8);
          return;
        }
        s.cemeterySearched = true;
        s.unlockedStage = Math.max(s.unlockedStage || 1, 4);
        s.currentStage = Math.max(s.currentStage || 1, 4);
        s.sanity = Math.min(100, s.sanity + 25);
        cungkupAura.visible = false;
        sound.playCheckpointChime();
        showToast('🏁 Stage 3 Selesai! Kunci Gardu Timur (Stage 4) Didapat! (+25% Fokus)');
        updateStoryUI();
        if (openDocumentModal) {
          openDocumentModal({
            id: 'doc-catatan-makam',
            title: 'Catatan Juru Kunci & Kunci Gardu',
            source: 'Cungkup Kuburan Keramat',
            style: 'handwritten',
            header: 'CATATAN TERAKHIR JURU KUNCI MAKAM',
            subHeader: 'Kotak Segel Cungkup Agung • Lampiran Kunci Sektor 4',
            lines: [
              'Truk penculik membawa [[RAKA]] melintas jembatan danau menuju timur.',
              'Mereka sengaja memutus sekring induk di [[GARDU TIMUR]] agar area gelap.',
              'Kunci gerbang Gardu Timur kusimpan di bawah segel cungkup ini.',
              'Jangan berlama-lama saat kabut bergetar — gerombolan mutan mengepung gapura!'
            ],
            stamp: 'SEKTOR 4',
            footerNote: 'Kunci Gerbang Gardu Timur otomatis disimpan ke Tas.',
            targetX: cHide.x, targetY: a.y + 0.6, targetZ: cHide.z,
            onAfterClose: () => {
              if (spawnZombie) {
                spawnZombie(escapeWatcherPos.x, escapeWatcherPos.z, rotY + Math.PI, { variant: 'watcher', hp: 165, speedMult: 1.08, aggroRange: 54 });
                spawnZombie(escapeCrawler1Pos.x, escapeCrawler1Pos.z, rotY + Math.PI, { variant: 'crawler', hp: 90, speedMult: 1.12, aggroRange: 54 });
                spawnZombie(escapeCrawler2Pos.x, escapeCrawler2Pos.z, rotY + Math.PI, { variant: 'crawler', hp: 90, speedMult: 1.12, aggroRange: 54 });
              }
              sound.playNoiseTrap(true);
              showToast('🚨 KEADAAN DARURAT! Mutan mengepung gapura keluar — LARI KE MOBIL!');
              showSubtitle('Kabur Menuju Stage 4!', '"Jalur keluar gapura dikepung para perangkak & The Watcher! Terobos keluar pagar makam menuju mobil dan pacu ke Gardu Timur (Stage 4)!"', null, 6.4);
            }
          });
        }
      }
    });
  }
}
