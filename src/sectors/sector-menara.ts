import type * as THREE from 'three';
import type { SectorApi } from '../types/sector';
import { buildColonialWaterTower } from '../builders/ColonialWaterTower';

export function buildSector(api: SectorApi, sectorGrp: THREE.Group): void {
  const {
    THREE: T, BRANCH_ROADS, EXPLORE_ANCHORS, exploreZones, computeWorldTerrainHeight,
    registerWarmLight, buildStreetLampRow, buildTownHouse, buildColonialHouse,
    createZoneBase, addCampfireProp, createVillagerNPC, activeSectorInteractables,
    setIndoorHooks, setIndoorDarkness, expPt, mats, getStory, sound, showToast,
    showSubtitle, updateStoryUI, openDocumentModal, spawnZombie, createItemAura
  } = api;
  const story = getStory();
  const frames = BRANCH_ROADS[7].frames;

  // 1. Continuous PJU Streetlamps along Kota Lereng & Menara Selatan
  buildStreetLampRow(sectorGrp, frames, 0.14, 0.86, 12, 0);

  // 2. Dense Urban Town Buildings, Shops (Ruko) flanking BOTH sides of highway
  const shopLabels = [
    'TOKO KELONTONG LERENG', 'WARUNG KOPI SELATAN', 'PENGINAPAN BUKIT', 'BENGKEL SELATAN',
    'MINIMARKET KABUT', 'POS KAMLING RW 04', 'KANTOR DESA SELATAN', 'APOTEK LERENG'
  ];
  let bCount = 0;
  const iMin = Math.floor(0.16 * (frames.length - 1));
  const iMax = Math.floor(0.84 * (frames.length - 1));
  for (let i = iMin; i <= iMax; i += 22) {
    const f = frames[i];
    if (Math.abs(f.u - 0.48) < 0.08) continue;
    for (const s of [-1, 1]) {
      if (((i / 22) + (s > 0 ? 1 : 0)) % 2 === 1 && bCount > 4) continue;
      const bx = f.x + f.rx * (f.halfW + 9.2) * s;
      const bz = f.z + f.rz * (f.halfW + 9.2) * s;
      const rot = f.heading + (s > 0 ? -Math.PI / 2 : Math.PI / 2);
      buildTownHouse(sectorGrp, bx, bz, rot, {
        w: bCount % 3 === 0 ? 8.6 : 7.4,
        d: 6.6,
        floors: bCount % 3 === 0 ? 2 : 1,
        teal: bCount % 2 === 1,
        signLabel: bCount % 2 === 0 ? shopLabels[(bCount / 2) % shopLabels.length] : null,
        hidingSpot: bCount % 3 === 0,
        hideLabel: 'Teras Ruko Kota Selatan'
      });
      bCount++;
    }
  }

  // 2B. Enterable Dutch Colonial Houses hosting Stage 6 Clues, Fuse & Firearms Supply
  const buildCityColonial = (u: number, side: 1 | -1, label: string) => {
    const cf = frames[Math.floor(u * (frames.length - 1))];
    const cx = cf.x + cf.rx * (cf.halfW + 13.5) * side;
    const cz = cf.z + cf.rz * (cf.halfW + 13.5) * side;
    const rot = cf.heading + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
    const grp = buildColonialHouse(sectorGrp, cx, cz, rot, {
      w: 11.4, d: 9.0, h: 4.0,
      signLabel: label,
      hideLabel: `Dalam ${label}`
    });
    return { grp, cf, cx, cz, rot };
  };

  const villa = buildCityColonial(0.28, -1, 'VILLA HINDIA TIMUR');
  const loji = buildCityColonial(0.62, 1, 'LOJI RESIDEN SELATAN');
  const kantorPos = buildCityColonial(0.74, -1, 'KANTOR POS KOLONIAL');

  // =========================================================================
  // 3. 4-STORY DUTCH COLONIAL WATER TOWER (6.50m x 6.50m x 24.00m)
  // =========================================================================
  const a = EXPLORE_ANCHORS.menaraPandang;
  const { g, rotY } = createZoneBase(a, 28, sectorGrp);
  const waterTower = buildColonialWaterTower(api, sectorGrp, a.x, a.y - 0.08, a.z, rotY, story.towerBeaconLit);
  if (story.towerBeaconLit) {
    waterTower.gaugePointer.position.y -= 1.65;
  } else if (story.stage6PumpStarted) {
    waterTower.panelLedMat.color.setHex(0xf59e0b);
  }

  let targetTowerDark = 0;
  let smoothedTowerDark = 0;
  setIndoorHooks({
    evalFloorY: (x, z, curY) => {
      const res = waterTower.evalFloorY(x, z, curY);
      targetTowerDark = res.indoorDark;
      return res.floorY;
    },
    update: (dt) => {
      smoothedTowerDark += (targetTowerDark - smoothedTowerDark) * Math.min(1, Math.max(0.016, dt) * 6.0);
      setIndoorDarkness(smoothedTowerDark);
    }
  });

  addCampfireProp(g, 6.2, 4.0);

  createVillagerNPC({
    id: 'pakWawanMenara',
    name: 'Pak Wawan',
    role: 'Petugas Kota Menara Air Kolonial',
    parentGroup: g,
    lx: 4.5, lz: 6.0, rotY: 0.2,
    shirtHex: 0x1d4ed8, hatStyle: 'cap', capHex: 0x1e40af, hasLantern: true, canWarm: true,
    greeting: '"Syukurlah kamu tiba! Penjaga jalan selatan mengejar Raka dan menyembunyikan Sekring Suar Menara Air. Cek dulu Telegram di Kantor Pos Kolonial (u ~ 74%), lalu rebut sekringnya di Villa Hindia Timur (u ~ 28%)!"',
    loreLines: [
      '"Menara Air Kolonial ini punya 4 tingkat: Ruang Pompa di bawah, Tangga Spiral di lantai 2–3, sampai Tangki Baja raksasa di lantai 4 (+15m)."',
      '"Begitu pompa Lantai 1 nyala, suara mesinnya akan menarik Jagal Menara! Hajar dia, rebut Kunci Katupnya, lalu naik ke Lantai 4 untuk membuka katup & menyalakan suar puncak!"'
    ],
    tipText: '"Jangan lupa periksa meja di dalam Loji Residen Selatan (u ~ 62%) untuk tambahan peluru Pistol/Shotgun & perban!"'
  });

  exploreZones.push({ id: a.id, name: a.name, peaceful: true, group: g, x: a.x, y: a.y, z: a.z, radius: 28, patPts: [], sectorTag: 'menara' });

  // =========================================================================
  // 4. BABAK 1 — KANTOR POS KOLONIAL (TELEGRAM RAKA 1938) + PATROLI WATCHER
  // =========================================================================
  const posDeskPt = expPt(kantorPos.grp, 2.2, 1.16, 1.6);
  const telegramMesh = new T.Mesh(
    new T.BoxGeometry(0.32, 0.04, 0.24),
    new T.MeshStandardMaterial({ color: 0xd6caa8, roughness: 0.85 })
  );
  telegramMesh.position.set(posDeskPt.x, posDeskPt.y, posDeskPt.z);
  const telegramAura = createItemAura({ radius: 0.42, height: 1.25 });
  telegramAura.position.set(posDeskPt.x, posDeskPt.y - 0.10, posDeskPt.z);
  if (story.stage6PosRead) {
    telegramMesh.visible = false;
    telegramAura.visible = false;
  }
  sectorGrp.add(telegramMesh, telegramAura);

  if (spawnZombie && !story.stage6PosRead) {
    const posPatX = kantorPos.cf.x + kantorPos.cf.rx * (kantorPos.cf.halfW + 4.5) * -1;
    const posPatZ = kantorPos.cf.z + kantorPos.cf.rz * (kantorPos.cf.halfW + 4.5) * -1;
    spawnZombie(posPatX, posPatZ, kantorPos.rot, { variant: 'watcher', hp: 105, speedMult: 0.94, aggroRange: 34 });
  }

  activeSectorInteractables.push({
    id: 'stage6-pos-telegram',
    label: '✉️ Baca Telegram Rahasia 1938 (Kantor Pos Kolonial)',
    x: posDeskPt.x, z: posDeskPt.z, radius: 3.4,
    canInteract: () => !getStory().stage6PosRead,
    onInteract: () => {
      const s = getStory();
      s.stage6PosRead = true;
      telegramMesh.visible = false;
      telegramAura.visible = false;
      sound.playUnlock();
      sound.playCheckpointChime();
      showToast('✉️ Telegram 1938 ditemukan! Cek Villa Hindia Timur (u ~ 28%) untuk Sekring Suar!');
      updateStoryUI();
      if (openDocumentModal) {
        openDocumentModal({
          id: 'doc-telegram-menara',
          title: 'Telegram Pos Kota Selatan 1938',
          source: 'Meja Telegraf — Kantor Pos Kolonial',
          style: 'printed',
          header: 'PTT HINDIA BELANDA — KAWAT DARURAT',
          subHeader: 'Diterima Pos Kota Lereng Selatan • Pukul 00:08 WIB',
          lines: [
            'KEPADA PENJAGA KOTA SELATAN : SANDERA [[RAKA PRATAMA]] SUDAH DIALIHKAN.',
            'LOKASI AKHIR : SAYAP KANAN [[SEKOLAH KOLONIAL 1938]] (STAGE 7).',
            'SEKRING UTAMA SUAR MENARA AIR DIAMANKAN DI [[VILLA HINDIA TIMUR]].',
            'WASPADAI JAGAL PENJAGA RESERVOIR BILA MESIN POMPA LANTAI 1 DINYALAKAN.'
          ],
          stamp: 'KAWAT POS 1938',
          footerNote: 'Rebut Sekring Suar di ruang tamu Villa Hindia Timur (u ~ 28%), lalu masuk Menara Air!',
          onAfterClose: () => {
            showSubtitle('Pengemudi', '"Raka sudah dibawa ke Sekolah Kolonial 1938! Aku harus mengambil Sekring Suar di Villa Hindia Timur dulu sebelum masuk ke Menara Air!"', null, 5.6);
          }
        });
      }
    }
  });

  // =========================================================================
  // 5. BABAK 2 — VILLA HINDIA TIMUR (SEKRING 220V) & LOJI RESIDEN (AMUNISI)
  // =========================================================================
  const fuseTablePt = expPt(villa.grp, -6.5, 1.05, 5.2);
  const fuseMesh = new T.Mesh(
    new T.BoxGeometry(0.28, 0.24, 0.18),
    new T.MeshStandardMaterial({ color: 0xeab308, emissive: 0xa16207, emissiveIntensity: 0.45, roughness: 0.48 })
  );
  fuseMesh.position.set(fuseTablePt.x, fuseTablePt.y, fuseTablePt.z);
  const fuseAura = createItemAura({ radius: 0.44, height: 1.30 });
  fuseAura.position.set(fuseTablePt.x, fuseTablePt.y - 0.12, fuseTablePt.z);
  if (story.hasTowerFuse) {
    fuseMesh.visible = false;
    fuseAura.visible = false;
  }
  sectorGrp.add(fuseMesh, fuseAura);

  if (spawnZombie && !story.hasTowerFuse) {
    const vYardPt = expPt(villa.grp, 1.2, 0.18, 10.6);
    const vHallPt = expPt(villa.grp, -2.5, 0.38, 1.2);
    spawnZombie(vYardPt.x, vYardPt.z, villa.rot, { variant: 'chained-armless', hp: 115, speedMult: 0.96, aggroRange: 34 });
    spawnZombie(vHallPt.x, vHallPt.z, villa.rot + Math.PI * 0.5, { variant: 'crawler', hp: 85, speedMult: 1.0, aggroRange: 30 });
  }

  activeSectorInteractables.push({
    id: 'take-menara-fuse',
    label: '⚡ Ambil Sekring Suar 220V (Villa Hindia Timur)',
    x: fuseTablePt.x, z: fuseTablePt.z, radius: 3.4,
    canInteract: () => !getStory().hasTowerFuse,
    onInteract: () => {
      const s = getStory();
      s.hasTowerFuse = true;
      s.stage6PosRead = true;
      telegramMesh.visible = false;
      telegramAura.visible = false;
      fuseMesh.visible = false;
      fuseAura.visible = false;
      sound.playUnlock();
      sound.playCheckpointChime();
      showToast('⚡ Sekring Suar 220V didapat! Bawa ke Ruang Pompa Lantai 1 Menara Air!');
      showSubtitle('Pengemudi', '"Sekring Utama Menara Air ketemu! Sekarang masuk ke Ruang Pompa Lantai 1 Menara Air Kolonial dan nyalakan panel SUAR 220V!"', null, 5.2);
      updateStoryUI();
    }
  });

  // Loji Residen Selatan indoor ammo & bandage supply + roadside emergency ammo crate
  let lojiSupplyTaken = false;
  const lojiSupplyPt = expPt(loji.grp, 4.8, 1.02, 1.4);
  const lojiBoxMesh = new T.Mesh(
    new T.BoxGeometry(0.42, 0.22, 0.28),
    new T.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.62, metalness: 0.22 })
  );
  lojiBoxMesh.position.set(lojiSupplyPt.x, lojiSupplyPt.y, lojiSupplyPt.z);
  const lojiAura = createItemAura({ radius: 0.42, height: 1.2 });
  lojiAura.position.set(lojiSupplyPt.x, lojiSupplyPt.y - 0.10, lojiSupplyPt.z);
  sectorGrp.add(lojiBoxMesh, lojiAura);

  if (spawnZombie && !story.towerBeaconLit) {
    const lGuardPt = expPt(loji.grp, -1.5, 0.2, 9.8);
    spawnZombie(lGuardPt.x, lGuardPt.z, loji.rot, { variant: 'chained-armless', hp: 115, speedMult: 0.94, aggroRange: 30 });
  }

  let menaraAmmoTaken = false;
  const ammoF = frames[Math.floor(0.32 * (frames.length - 1))];
  const ammoX = ammoF.x - ammoF.rx * (ammoF.halfW + 3.8);
  const ammoZ = ammoF.z - ammoF.rz * (ammoF.halfW + 3.8);
  const ammoGY = computeWorldTerrainHeight(ammoX, ammoZ);
  const ammoBoxMesh = new T.Mesh(
    new T.BoxGeometry(0.36, 0.20, 0.24),
    new T.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.65, metalness: 0.22 })
  );
  ammoBoxMesh.position.set(ammoX, ammoGY + 0.12, ammoZ);
  const ammoAura = createItemAura({ radius: 0.36, height: 1.15 });
  ammoAura.position.set(ammoX, ammoGY + 0.04, ammoZ);
  sectorGrp.add(ammoBoxMesh, ammoAura);

  activeSectorInteractables.push(
    {
      id: 'take-loji-supply',
      label: '💥 Ambil Suplai Tempur Loji (+6 Pistol, +4 Shell Shotgun, +1 Perban)',
      x: lojiSupplyPt.x, z: lojiSupplyPt.z, radius: 3.2,
      canInteract: () => !lojiSupplyTaken,
      onInteract: () => {
        lojiSupplyTaken = true;
        const s = getStory();
        s.pistolAmmo = (s.pistolAmmo || 0) + 6;
        s.shotgunAmmo = (s.shotgunAmmo || 0) + 4;
        s.bandages = (s.bandages || 0) + 1;
        lojiBoxMesh.visible = false;
        lojiAura.visible = false;
        sound.playCheckpointChime();
        showToast(`🔫 +6 Pistol (${s.pistolAmmo}), 💥 +4 Shotgun (${s.shotgunAmmo}), 🩹 +1 Perban!`);
        updateStoryUI();
      }
    },
    {
      id: 'take-menara-ammo',
      label: '💥 Ambil Kotak Amunisi Jalan (+5 Pistol, +3 Shell Shotgun)',
      x: ammoX, z: ammoZ, radius: 3.2,
      canInteract: () => !menaraAmmoTaken,
      onInteract: () => {
        menaraAmmoTaken = true;
        const s = getStory();
        s.pistolAmmo = (s.pistolAmmo || 0) + 5;
        s.shotgunAmmo = (s.shotgunAmmo || 0) + 3;
        ammoBoxMesh.visible = false;
        ammoAura.visible = false;
        sound.playCheckpointChime();
        showToast(`🔫 +5 Peluru Pistol (${s.pistolAmmo}) & 💥 +3 Shell Shotgun (${s.shotgunAmmo})!`);
        updateStoryUI();
      }
    }
  );

  // =========================================================================
  // 6. BABAK 3–5 — POMPA L1 -> MINI-BOSS JAGAL MENARA -> KATUP RESERVOIR L4 (+15m)
  // =========================================================================
  const pumpAura = createItemAura({ radius: 0.44, height: 1.35 });
  pumpAura.position.set(0.45, waterTower.plinthH + 0.04, -1.95);
  if (story.stage6PumpStarted) pumpAura.visible = false;
  waterTower.group.add(pumpAura);

  // Visual glowing red valve aura on Floor 4 Reservoir Tank (+15.00m)
  const l4ValveAura = createItemAura({ radius: 0.46, height: 1.40 });
  l4ValveAura.position.set(2.08, waterTower.plinthH + 15.04, -2.05);
  if (story.towerBeaconLit) l4ValveAura.visible = false;
  waterTower.group.add(l4ValveAura);

  let bossWaveSpawned = false;
  const spawnTowerBossWave = () => {
    const s = getStory();
    if (bossWaveSpawned || s.stage6ValveKeyTaken || !spawnZombie) return;
    bossWaveSpawned = true;
    const bossPt = expPt(waterTower.group, -3.5, 0.1, 7.2);
    spawnZombie(bossPt.x, bossPt.z, rotY, {
      variant: 'brute',
      hp: 240,
      speedMult: 0.96,
      aggroRange: 58,
      dropPickup: {
        id: 'stage6-valve-key-drop',
        kind: 'tower-boss-key',
        label: '🗝️ Ambil Kunci Katup Reservoir Lantai 4'
      }
    });
    const fl1 = expPt(waterTower.group, 4.6, 0.1, 5.4);
    const fl2 = expPt(waterTower.group, -5.2, 0.1, -3.8);
    spawnZombie(fl1.x, fl1.z, rotY - 0.5, { variant: 'chained-armless', hp: 115, speedMult: 0.98, aggroRange: 46 });
    spawnZombie(fl2.x, fl2.z, rotY + 0.5, { variant: 'crawler', hp: 85, speedMult: 1.0, aggroRange: 44 });
  };

  if (story.stage6PumpStarted && !story.stage6ValveKeyTaken) {
    spawnTowerBossWave();
  }

  activeSectorInteractables.push(
    {
      id: 'activate-menara-pump',
      label: () => getStory().hasTowerFuse
        ? '⚡ Pasang Sekring 220V & Nyalakan Pompa Utama (Lantai 1)'
        : '🔌 Panel SUAR 220V Mati (Ambil Sekring di Villa Hindia Timur)',
      x: waterTower.spots.pumpRoom.x,
      z: waterTower.spots.pumpRoom.z,
      radius: 3.4,
      canInteract: () => !getStory().stage6PumpStarted && waterTower.isOnFloor1(),
      onInteract: () => {
        const s = getStory();
        if (!s.hasTowerFuse) {
          sound.playNoiseTrap(false);
          showSubtitle('Panel SUAR 220V Mati', '"Panel pompa & suar Menara Air ini kehilangan sekringnya. Periksa Kantor Pos Kolonial lalu ambil sekringnya di Villa Hindia Timur!"', null, 5.0);
          return;
        }
        s.stage6PumpStarted = true;
        pumpAura.visible = false;
        waterTower.panelLedMat.color.setHex(0xf59e0b);
        sound.playUnlock();
        sound.playCheckpointChime();
        spawnTowerBossWave();
        showToast('⚙️ Mesin Pompa Menyala! AWAS — Jagal Penjaga Menara Menyerbu!');
        showSubtitle('GEMURUH POMPA MEMANCING ANCAMAN!', '"Mesin pompa bergetar keras dan tekanan reservoir naik! Dari kabut luar muncul Jagal Penjaga Menara — tumbangkan dia untuk merebut Kunci Katup Lantai 4!"', null, 6.2);
        updateStoryUI();
      }
    },
    {
      id: 'release-tower-valve',
      label: () => {
        const s = getStory();
        if (!s.stage6PumpStarted) return '🔒 Katup Reservoir Terkunci (Nyalakan Pompa Lantai 1 Dulu)';
        if (!s.stage6ValveKeyTaken) return '👹 Rebut Kunci Katup dari Jagal Menara di Halaman Bawah!';
        return '🔴 Putar Katup Pelepas Tekanan & Nyalakan Suar Puncak (Lantai 4)';
      },
      x: waterTower.spots.floor4TankWalk.x,
      z: waterTower.spots.floor4TankWalk.z,
      radius: 3.8,
      canInteract: () => !getStory().towerBeaconLit && waterTower.isOnFloor4(),
      onInteract: () => {
        const s = getStory();
        if (!s.stage6PumpStarted) {
          sound.playNoiseTrap(false);
          showSubtitle('Pompa Mati', '"Katup reservoir bertekanan kosong! Turun ke Ruang Pompa Lantai 1 dan pasang Sekring 220V dulu."', null, 4.8);
          return;
        }
        if (!s.stage6ValveKeyTaken) {
          sound.playNoiseTrap(false);
          showSubtitle('Katup Terkunci Rantai', '"Roda katup tekanan digembok! Kalahkan Jagal Penjaga Menara di lantai bawah / halaman menara untuk merebut kuncinya!"', null, 5.2);
          return;
        }
        s.towerBeaconLit = true;
        s.hasSchoolKey = true;
        s.unlockedStage = Math.max(s.unlockedStage || 1, 7);
        s.currentStage = Math.max(s.currentStage || 1, 7);
        s.sanity = Math.min(100, s.sanity + 30);
        l4ValveAura.visible = false;
        waterTower.gaugePointer.position.y -= 1.65;
        waterTower.panelLedMat.color.setHex(0x22c55e);
        waterTower.beaconMat.color.setHex(0xfef08a);
        const bp = waterTower.spots.beaconTop;
        registerWarmLight(bp.x, bp.y, bp.z, 0xfef08a, 2.8, 70);
        sound.playUnlock();
        sound.playCheckpointChime();
        showToast('🏁 Stage 6 Selesai! Suar Menara Air Menyala -> Sekolah Kolonial 1938 (Stage 7) Terbuka!');
        updateStoryUI();
        if (openDocumentModal) {
          openDocumentModal({
            id: 'doc-menara-suar',
            title: 'Catatan Reservoir & Kunci Gerbang 1938',
            source: 'Dek Tangki Baja Lantai 4 — Menara Air Kolonial',
            style: 'printed',
            header: 'WATERLEIDING ZUID — LOG RESERVOIR 200 M³',
            subHeader: 'Ketinggian +15.00 m • Pipa Distribusi Selatan',
            lines: [
              'TEKANAN PIPA TURUN AMAN -> DAYA SUAR PUNCAK (+24.0 M) AKTIF PENUH.',
              'DITEMUKAN DI KOTAK KATUP : [[KUNCI GERBANG SEKOLAH KOLONIAL 1938]].',
              'TARGET TERAKHIR : SELAMATKAN RAKA DI [[SEKOLAH TUA 1938]] (STAGE 7)!'
            ],
            stamp: 'STAGE 7 TERBUKA',
            footerNote: 'Kembali ke mobil lalu melaju ke Sekolah Kolonial 1938 (Stage 7)!',
            onAfterClose: () => {
              showSubtitle('Suar Menara Air Aktif!', '"Cahaya suar 24 meter menyibak kabut kota selatan! Kunci Gerbang Sekolah Kolonial 1938 sudah di tangan — saatnya menjemput Raka di Stage 7!"', null, 6.0);
            }
          });
        }
      }
    }
  );
}
