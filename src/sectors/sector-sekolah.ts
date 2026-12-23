import type * as THREE from 'three';
import type { SectorApi } from '../types/sector';
import { buildIndischeWoonhuis } from '../assets/buildings/indische-woonhuis';
import { buildSekolahKolonialCompound } from '../assets/buildings/sekolah-kolonial';

/**
 * Sektor 7 — Stage 7 (Final): Kompleks Sekolah Kolonial (SMA Hindia 1938)
 * Menghadirkan kejar-kejaran horor antar-ruangan & tangga ala Garry's Mod:
 * 1) Supply amunisi darurat di Indische Woonhuis + Kunci Piket -> Arsip TU 1938.
 * 2) Membuka Arsip TU memicu lockdown & membangkitkan Penunggu Sekolah 1938 (520 HP) dengan BFS navGraph L1 <-> L2.
 * 3) Ambil Segel Lab IPA & Kunci Perpustakaan L2 sambil dikejar — ATAU habisi Penunggu dengan Shotgun/Pistol (bar nyawa di atas kepala).
 * 4) Buka Gudang Belakang, selamatkan Raka Pratama, lalu kabur lewat Gerbang Belakang menuju Ending!
 */
export function buildSector(api: SectorApi, sectorGrp: THREE.Group): void {
  const {
    THREE: T,
    BRANCH_ROADS,
    EXPLORE_ANCHORS,
    exploreZones,
    buildStreetLampRow,
    buildColonialHouse,
    createZoneBase,
    createVillagerNPC,
    setIndoorHooks,
    activeSectorInteractables,
    expPt,
    mats,
    getStory,
    sound,
    showToast,
    showSubtitle,
    updateStoryUI,
    openDocumentModal,
    spawnZombie,
    triggerEnding
  } = api;

  const story = getStory();
  const frames = BRANCH_ROADS[8].frames;

  // 1. Campus Road Streetlamps
  buildStreetLampRow(sectorGrp, frames, 0.18, 0.82, 14, 0);

  // 2. Standalone 20x26m Indische Woonhuis opposite School entrance (Kepsek Emergency Stash)
  const hf = frames[Math.floor(0.49 * (frames.length - 1))];
  const hx = hf.x + hf.rx * (hf.halfW + 18.5);
  const hz = hf.z + hf.rz * (hf.halfW + 18.5);
  const hRot = Math.atan2(hf.x - hx, hf.z - hz);
  const woonhuis = buildIndischeWoonhuis(api, sectorGrp, hx, hz, hRot, {
    signLabel: 'INDISCHE WOONHUIS (1926)',
    hideLabel: 'Dalam Indische Woonhuis',
    lit: true
  });
  {
    const pathLen = 8.5;
    const pathMesh = new T.Mesh(new T.PlaneGeometry(4.4, pathLen), mats.expDirtMat);
    pathMesh.rotation.x = -Math.PI / 2;
    pathMesh.rotation.z = -hRot;
    pathMesh.position.set(
      hx + Math.sin(hRot) * (13.2 + pathLen * 0.45),
      hf.y + 0.03,
      hz + Math.cos(hRot) * (13.2 + pathLen * 0.45)
    );
    sectorGrp.add(pathMesh);
  }

  const woonSupplyLocal = woonhuis.rooms.ruangKerja;
  const woonSupplyPt = expPt(woonhuis.group, woonSupplyLocal.x, 1.02, woonSupplyLocal.z);
  const woonSupplyMesh = new T.Mesh(
    new T.BoxGeometry(0.44, 0.24, 0.28),
    new T.MeshStandardMaterial({ color: 0x3f6212, emissive: 0x1a2e05, emissiveIntensity: 0.35, roughness: 0.60, metalness: 0.24 })
  );
  woonSupplyMesh.position.set(woonSupplyPt.x, woonSupplyPt.y, woonSupplyPt.z);
  const woonSupplyAura = api.createItemAura({ radius: 0.44, height: 1.25 });
  woonSupplyAura.position.set(woonSupplyPt.x, woonSupplyPt.y - 0.12, woonSupplyPt.z);
  if (story.stage7WoonhuisSuppliesTaken) {
    woonSupplyMesh.visible = false;
    woonSupplyAura.visible = false;
  }
  sectorGrp.add(woonSupplyMesh, woonSupplyAura);

  // 3. Two Surrounding Colonial Teacher Houses along campus road
  for (const cfg of [
    { u: 0.23, side: -1, label: 'RUMAH DINAS GURU' },
    { u: 0.78, side: -1, label: 'PERUMAHAN KEPSEK' }
  ]) {
    const f = frames[Math.floor(cfg.u * (frames.length - 1))];
    const thx = f.x + f.rx * (f.halfW + 20.5) * cfg.side;
    const thz = f.z + f.rz * (f.halfW + 20.5) * cfg.side;
    const rot = f.heading + (cfg.side > 0 ? -Math.PI / 2 : Math.PI / 2);
    buildColonialHouse(sectorGrp, thx, thz, rot, {
      w: 22.0,
      d: 18.6,
      h: 4.25,
      signLabel: cfg.label,
      hideLabel: `Dalam ${cfg.label}`
    });
  }

  // 4. Modular 52x56m 2-Story Sekolah Kolonial 1938 + Halaman Belakang Beringin Tua + Sumur Tua + Gudang Belakang
  const a = EXPLORE_ANCHORS.sekolahTua;
  const { g, rotY } = createZoneBase(a, 74, sectorGrp);

  const keyRoot = new T.Group();
  const keyMesh = api.createGlbKey();
  const keyAura = api.createItemAura({ radius: 0.36, height: 0.95 });
  keyRoot.add(keyMesh, keyAura);
  keyRoot.visible = !story.hasSchoolKey;

  const school = buildSekolahKolonialCompound(api, g, rotY, { spawnKeyMesh: keyRoot });

  // 5. Stage 7 Room Pickups (Lab IPA Seal + Floor 2 Library Key)
  const labPt = expPt(g, -20.8, school.plinthH + 0.96, -5.8);
  const labSealMesh = new T.Group();
  const labBox = new T.Mesh(
    new T.BoxGeometry(0.38, 0.20, 0.26),
    new T.MeshStandardMaterial({ color: 0x065f46, emissive: 0x064e3b, emissiveIntensity: 0.38, roughness: 0.52, metalness: 0.35 })
  );
  const labToken = new T.Mesh(
    new T.OctahedronGeometry(0.11, 0),
    new T.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.45, metalness: 0.78, roughness: 0.25 })
  );
  labToken.position.y = 0.16;
  labSealMesh.add(labBox, labToken);
  labSealMesh.position.set(labPt.x, labPt.y, labPt.z);
  const labAura = api.createItemAura({ radius: 0.42, height: 1.25 });
  labAura.position.set(labPt.x, labPt.y - 0.10, labPt.z);
  if (story.stage7LabSealTaken) {
    labSealMesh.visible = false;
    labAura.visible = false;
  }
  sectorGrp.add(labSealMesh, labAura);

  const libPt = expPt(g, -6.0, school.floor2Y + 0.84, 1.6);
  const libPickupMesh = new T.Group();
  const libBox = new T.Mesh(
    new T.BoxGeometry(0.36, 0.18, 0.24),
    new T.MeshStandardMaterial({ color: 0x7c2d12, emissive: 0x431407, emissiveIntensity: 0.35, roughness: 0.55, metalness: 0.32 })
  );
  const libKey = api.createGlbKey();
  libKey.scale.setScalar(0.82);
  libKey.position.set(0, 0.18, 0);
  libPickupMesh.add(libBox, libKey);
  libPickupMesh.position.set(libPt.x, libPt.y, libPt.z);
  const libAura = api.createItemAura({ radius: 0.42, height: 1.25 });
  libAura.position.set(libPt.x, libPt.y - 0.10, libPt.z);
  if (story.stage7LibraryKeyTaken) {
    libPickupMesh.visible = false;
    libAura.visible = false;
  }
  sectorGrp.add(libPickupMesh, libAura);

  // 6. Raka Pratama waiting in Gudang Belakang (until rescued or finished)
  const rakaLoc = { lx: -9.8, ly: school.plinthH, lz: -23.6 };
  const rakaPt = expPt(g, rakaLoc.lx, rakaLoc.ly, rakaLoc.lz);
  createVillagerNPC({
    id: 'rakaSekolah',
    name: 'Raka Pratama',
    role: 'Fotografer & Korban Penyekapan (Sekolah 1938)',
    parentGroup: g,
    lx: rakaLoc.lx,
    ly: rakaLoc.ly,
    lz: rakaLoc.lz,
    rotY: Math.PI * 0.85,
    shirtHex: 0x1d4ed8,
    pantsHex: 0x1e293b,
    scarfHex: 0xd97706,
    hasLantern: false,
    canWarm: false,
    greeting: '"Akhirnya kamu datang! Penunggu Sekolah itu mengunci gerbang gudang dari ruang arsip. Cepat buka gembok ini kalau sudah dapat 2 kunci ruangan atau Kunci Master-nya!"',
    loreLines: [
      '"Aku berhasil bersembunyi di gudang belakang sejak ditarik dari Menara Air. Gunakan tangga kembar untuk memancing monster itu ke lantai atas lalu selip turun ke sini!"',
      '"Kalau sudah membukanya, kita langsung lari lewat Gerbang Belakang menuju jalan pulang!"'
    ]
  });

  // 7. BFS Room-to-Room Navigation Graph for Stage 7 GMod-Style Chaser
  const navCoords: Array<{ lx: number; ly: number; lz: number; neighbors: number[] }> = [
    /* 0 */  { lx: 0.0,   ly: school.plinthH, lz: 4.0,   neighbors: [1, 2, 18, 19] }, // Aula Utama
    /* 1 */  { lx: 4.5,   ly: school.plinthH, lz: -0.4,  neighbors: [0, 2] },         // Ruang TU
    /* 2 */  { lx: 14.5,  ly: school.plinthH, lz: 4.5,   neighbors: [0, 1, 3, 4, 17] }, // Lorong Timur
    /* 3 */  { lx: 14.8,  ly: school.plinthH, lz: -10.0, neighbors: [2, 9] },         // Selasar Timur Belakang
    /* 4 */  { lx: 16.2,  ly: school.plinthH, lz: 1.3,   neighbors: [2, 5] },         // Kaki Tangga Timur
    /* 5 */  { lx: 24.2,  ly: school.mezzY,   lz: 2.0,   neighbors: [4, 6] },         // Bordes Tangga Timur
    /* 6 */  { lx: 15.2,  ly: school.floor2Y, lz: 2.7,   neighbors: [5, 7] },         // Puncak Tangga L2 Timur
    /* 7 */  { lx: -5.0,  ly: school.floor2Y, lz: 3.2,   neighbors: [6, 8] },         // Perpustakaan Lantai 2
    /* 8 */  { lx: -15.2, ly: school.floor2Y, lz: 2.7,   neighbors: [7, 10] },        // Puncak Tangga L2 Barat
    /* 9 */  { lx: 0.0,   ly: school.plinthH, lz: -18.8, neighbors: [3, 12, 13, 14] },// Selasar Utara Belakang
    /* 10 */ { lx: -24.2, ly: school.mezzY,   lz: 2.0,   neighbors: [8, 11] },        // Bordes Tangga Barat
    /* 11 */ { lx: -16.2, ly: school.plinthH, lz: 1.3,   neighbors: [10, 19] },       // Kaki Tangga Barat
    /* 12 */ { lx: -14.8, ly: school.plinthH, lz: -8.8,  neighbors: [9, 15, 18, 19] },// Selasar Barat Belakang
    /* 13 */ { lx: 0.0,   ly: 0.25,           lz: -13.0, neighbors: [9, 18] },        // Halaman Beringin
    /* 14 */ { lx: -13.5, ly: 0.25,           lz: -20.5, neighbors: [9, 16] },        // Teras Gudang Belakang
    /* 15 */ { lx: -19.5, ly: school.plinthH, lz: -8.5,  neighbors: [12] },           // Dalam Lab IPA
    /* 16 */ { lx: -13.8, ly: school.plinthH, lz: -23.8, neighbors: [14] },           // Dalam Gudang Belakang
    /* 17 */ { lx: 20.8,  ly: school.plinthH, lz: 14.5,  neighbors: [2] },            // Ruang Piket Sayap Timur
    /* 18 */ { lx: -5.8,  ly: school.plinthH, lz: -1.8,  neighbors: [0, 12, 13] },    // Pintu Utara Aula
    /* 19 */ { lx: -14.5, ly: school.plinthH, lz: 4.5,   neighbors: [0, 11, 12] }     // Lorong Barat
  ];
  const schoolNavGraph = navCoords.map((nc) => {
    const wp = expPt(g, nc.lx, nc.ly, nc.lz);
    return { x: wp.x, y: wp.y, z: wp.z, neighbors: nc.neighbors };
  });

  // 8. Spawn Enemies (Campus Patrol before TU Archive + Killable 520 HP Chaser after TU Archive)
  let chaserEnt: any = null;
  const spawnStage7Chaser = () => {
    if (!spawnZombie || chaserEnt || getStory().stage7ChaserDefeated || getStory().stage7CellKeyTaken) return;
    const spawnPt = expPt(g, -14.8, school.plinthH, -8.8);
    chaserEnt = spawnZombie(spawnPt.x, spawnPt.z, rotY, {
      variant: 'chainsaw',
      hp: 520,
      speedMult: 0.96,
      aggroRange: 140,
      scale: 1.05,
      navGraph: schoolNavGraph,
      dropPickup: {
        id: 'stage7-school-boss-key',
        kind: 'school-boss-key',
        label: '🗝️ Kunci Master Gudang Belakang (Raka)'
      }
    });
  };

  if (spawnZombie && !story.stage7RakaRescued) {
    const wPatrol = [0, 1, 2, 3].map((idx) => {
      const [px, py, pz] = school.patrolPoints[idx];
      const wp = expPt(g, px, py, pz);
      return { x: wp.x, z: wp.z };
    });
    const wSpawn = expPt(g, -6, 0.25, 19.5);
    spawnZombie(wSpawn.x, wSpawn.z, rotY, {
      variant: 'watcher',
      hp: 155,
      speedMult: 0.92,
      aggroRange: 38,
      patrolPoints: wPatrol
    });
    if (!story.hasSchoolKey) {
      const piketGuard = expPt(g, 16.0, school.plinthH, 10.5);
      spawnZombie(piketGuard.x, piketGuard.z, rotY + Math.PI, {
        variant: 'chained-armless',
        hp: 115,
        speedMult: 0.94,
        aggroRange: 34
      });
    }
    if (story.schoolArchiveRead && !story.stage7ChaserDefeated && !story.stage7CellKeyTaken) {
      spawnStage7Chaser();
    }
  }

  setIndoorHooks({
    evalFloorY: school.evalFloorY,
    resolveProps: school.resolveProps,
    update: (dt: number) => {
      school.updatePropsAndMood(dt);
      const s = getStory();
      if (chaserEnt && !chaserEnt.alive && !s.stage7ChaserDefeated) {
        s.stage7ChaserDefeated = true;
        updateStoryUI();
      }
      if (dt > 0) {
        if (labSealMesh.visible) labToken.rotation.y += dt * 1.9;
        if (libPickupMesh.visible) libKey.rotation.y += dt * 1.9;
      }
    }
  });

  // 9. Explore Zone
  exploreZones.push({
    id: a.id,
    name: a.name,
    peaceful: false,
    group: g,
    x: a.x,
    y: a.y,
    z: a.z,
    radius: 76,
    patPts: school.patrolPoints.map(([px, py, pz]) => expPt(g, px, py, pz)),
    sectorTag: 'sekolah'
  });

  // 10. Stage 7 Interactive Progression & Room-to-Room Horror Finale
  const keySpot = school.spots.keyDesk;
  const tuSpot = school.spots.tuArchive;
  const wellSpot = school.spots.oldWell;
  const backGateSpot = school.spots.backGate;
  let inspectedWell = false;

  const canUnlockRakaWarehouse = () => {
    const s = getStory();
    return Boolean((s.stage7LabSealTaken && s.stage7LibraryKeyTaken) || s.stage7CellKeyTaken || s.stage7ChaserDefeated);
  };

  activeSectorInteractables.push(
    {
      id: 'take-woonhuis-supply',
      label: '📦 Ambil Bekal Senjata Kepala Sekolah (Indische Woonhuis)',
      x: woonSupplyPt.x,
      z: woonSupplyPt.z,
      radius: 3.4,
      canInteract: () => !getStory().stage7WoonhuisSuppliesTaken,
      onInteract: () => {
        const s = getStory();
        s.stage7WoonhuisSuppliesTaken = true;
        s.hasPistol = true;
        s.hasShotgun = true;
        s.pistolAmmo = (s.pistolAmmo || 0) + 6;
        s.shotgunAmmo = (s.shotgunAmmo || 0) + 4;
        s.bandages = (s.bandages || 0) + 1;
        woonSupplyMesh.visible = false;
        woonSupplyAura.visible = false;
        sound.playCheckpointChime();
        showToast('📦 Supply Indische Woonhuis (+6 Peluru Pistol, +4 Shell Shotgun, +1 Perban)!');
        showSubtitle('Catatan Kepala Sekolah (1938)', '"Penunggu di dalam sekolah kebal kepanikan tapi TIDAK kebal peluru! Tembak ke arahnya dari balik koridor atau jatuhkan meja saat lari ke Gudang Belakang!"', null, 5.8);
        updateStoryUI();
      }
    },
    {
      id: 'take-school-key',
      label: '🔑 Ambil Kunci Ruang Tata Usaha (Ruang Piket)',
      x: keySpot.x,
      z: keySpot.z,
      radius: 3.8,
      canInteract: () => !getStory().hasSchoolKey,
      onInteract: () => {
        const s = getStory();
        s.hasSchoolKey = true;
        keyRoot.visible = false;
        sound.playUnlock();
        showSubtitle('Pengemudi', '"Kunci Ruang Tata Usaha SMA Kolonial! Sekarang buka Lemari Arsip di Ruang TU bangunan tengah — bersiaplah kalau sesuatu terbangun..."', null, 5.0);
        updateStoryUI();
      }
    },
    {
      id: 'read-school-archive',
      label: () => getStory().hasSchoolKey
        ? '📚 Buka Lemari Arsip Tata Usaha Sekolah'
        : '🔒 Arsip Tata Usaha Terkunci (Butuh Kunci Ruang Piket)',
      x: tuSpot.x,
      z: tuSpot.z,
      radius: 4.8,
      canInteract: () => !getStory().schoolArchiveRead,
      onInteract: () => {
        const s = getStory();
        if (!s.hasSchoolKey) {
          sound.playNoiseTrap(false);
          showSubtitle('Pengemudi', '"Lemari besi Tata Usaha terkunci rapat. Mungkin kuncinya tertinggal di meja Ruang Piket sayap timur..."', null, 4.8);
          return;
        }
        s.schoolArchiveRead = true;
        s.sanity = Math.min(100, s.sanity + 20);
        sound.playCheckpointChime();
        showToast('📚 Arsip Sekolah 1938 Terbuka! Raka ada di Gudang Belakang!');
        updateStoryUI();
        const launchChaserEvent = () => {
          spawnStage7Chaser();
          showToast('🚨 PENUNGGU SEKOLAH 1938 BANGKIT! Lari antar-ruangan atau tembak pakai Shotgun [5] / Pistol [4]!');
          showSubtitle('Suara Deru Gergaji Bergema di Koridor!', '"GRRROOAARR!! Raka disekap di GUDANG BELAKANG! Kumpulkan Segel LAB IPA & Kunci PERPUSTAKAAN L2 sambil kabur — ATAU tumbangkan monster ini dengan tembakan!"', null, 6.4);
          updateStoryUI();
        };
        if (openDocumentModal) {
          openDocumentModal({
            id: 'doc-arsip-sekolah',
            title: 'Buku Induk SMA Kolonial 1938',
            source: 'Ruang Tata Usaha Sekolah Tua',
            style: 'printed',
            header: 'BUKU INDUK & PROTOKOL DARURAT 1938',
            subHeader: 'Hogere Burgerschool • Arsip Tata Usaha',
            lines: [
              'TAHANAN BARU : [[RAKA PRATAMA]] -> Disekap di [[GUDANG BELAKANG (Utara Halaman Beringin)]].',
              'PEMBUKA GEMBOK RANTAI : Ambil [[Segel Lab IPA (Sayap Kiri)]] + [[Kunci Perpustakaan (Lantai 2)]], ATAU tumbangkan sang Penunggu yang memegang Kunci Master.',
              'PERINGATAN : "Begitu arsip dibuka, Penunggu Koridor akan mengejar dari ruangan ke ruangan & naik tangga ke Lantai 2!"',
              'TAKTIK : Lempar kursi/meja untuk menghalangi lajunya atau habisi dengan Shotgun [5] & Pistol [4]!'
            ],
            stamp: 'RAHASIA 1938',
            footerNote: 'Lembar buku induk cetak arsip SMA Kolonial.',
            targetX: tuSpot.x,
            targetY: tuSpot.y + 1.2,
            targetZ: tuSpot.z,
            onAfterClose: launchChaserEvent
          });
        } else {
          launchChaserEvent();
        }
      }
    },
    {
      id: 'take-school-lab-seal',
      label: () => getStory().schoolArchiveRead
        ? '🧪 Ambil Segel Gudang & Amunisi Lab IPA'
        : '🧪 Segel Lab IPA (Periksa Arsip TU dulu atau ambil langsung)',
      x: labPt.x,
      z: labPt.z,
      radius: 3.6,
      canInteract: () => !getStory().stage7LabSealTaken,
      onInteract: () => {
        const s = getStory();
        s.stage7LabSealTaken = true;
        s.hasShotgun = true;
        s.shotgunAmmo = (s.shotgunAmmo || 0) + 4;
        s.bandages = (s.bandages || 0) + 1;
        labSealMesh.visible = false;
        labAura.visible = false;
        sound.playUnlock();
        showToast('🧪 Segel Lab IPA didapat (+4 Shell Shotgun, +1 Perban)!');
        showSubtitle('Pengemudi', canUnlockRakaWarehouse()
          ? '"Segel Lab IPA & Kunci Perpustakaan lengkap! Lari ke GUDANG BELAKANG di utara Sumur Beringin dan selamatkan Raka!"'
          : '"Segel Lab IPA ketemu! Tinggal naik tangga kembar ke PERPUSTAKAAN LANTAI 2 untuk ambil kuncinya — awas Penunggu menyusul naik!"', null, 5.2);
        updateStoryUI();
      }
    },
    {
      id: 'take-school-library-key',
      label: '🗝️ Ambil Kunci Gudang & Peluru (Perpustakaan Lantai 2)',
      x: libPt.x,
      z: libPt.z,
      radius: 3.8,
      canInteract: () => !getStory().stage7LibraryKeyTaken,
      onInteract: () => {
        const s = getStory();
        s.stage7LibraryKeyTaken = true;
        s.hasPistol = true;
        s.pistolAmmo = (s.pistolAmmo || 0) + 6;
        s.shotgunAmmo = (s.shotgunAmmo || 0) + 2;
        libPickupMesh.visible = false;
        libAura.visible = false;
        sound.playUnlock();
        showToast('🗝️ Kunci Perpustakaan L2 didapat (+6 Peluru Pistol, +2 Shell Shotgun)!');
        showSubtitle('Pengemudi', canUnlockRakaWarehouse()
          ? '"Kedua kunci ruangan lengkap! Turun tangga & larilah menuju GUDANG BELAKANG untuk membebaskan Raka!"'
          : '"Kunci Perpustakaan L2 dapat! Turun tangga lalu ambil Segel di LAB IPA sayap barat lantai 1!"', null, 5.2);
        updateStoryUI();
      }
    },
    {
      id: 'rescue-raka-sekolah',
      label: () => {
        const s = getStory();
        if (s.stage7RakaRescued) return '🌅 Raka Selamat — Menuju Gerbang Belakang!';
        return canUnlockRakaWarehouse()
          ? '🔓 Buka Gembok & Bebaskan Raka Pratama (Gudang Belakang)'
          : '🔒 Gudang Terkunci (Butuh Segel Lab IPA + Kunci Perpustakaan L2, ATAU Kunci Master Boss)';
      },
      x: rakaPt.x,
      z: rakaPt.z,
      radius: 4.4,
      canInteract: () => !getStory().stage7RakaRescued,
      onInteract: () => {
        const s = getStory();
        if (!canUnlockRakaWarehouse()) {
          sound.playNoiseTrap(false);
          showSubtitle('Raka Pratama (Dari Balik Gudang)', '"Cepat! Pintu rantai ini butuh Segel Lab IPA (sayap kiri) DAN Kunci Perpustakaan Lantai 2 — atau tembak jatuh Penunggu itu untuk merampas Kunci Master-nya!"', null, 5.4);
          return;
        }
        s.stage7RakaRescued = true;
        s.cluesFound = Math.max((s.cluesFound || 0) + 1, 6);
        s.sanity = Math.min(100, s.sanity + 30);
        sound.playCheckpointChime();
        showToast('🎉 RAKA PRATAMA DISELAMATKAN! Menuju Gerbang Belakang!');
        showSubtitle('Raka Pratama', '"Terima kasih sudah datang menolongku! Ayo cepat keluar lewat PINTU GERBANG BELAKANG di utara sebelum bangunan ini runtuh ditelan kabut!"', null, 6.0);
        updateStoryUI();
      }
    },
    {
      id: 'inspect-school-well',
      label: '🪣 Periksa Sumur Tua Halaman Belakang',
      x: wellSpot.x,
      z: wellSpot.z,
      radius: 3.6,
      canInteract: () => true,
      onInteract: () => {
        if (!inspectedWell) {
          inspectedWell = true;
          const s = getStory();
          s.sanity = Math.min(100, s.sanity + 8);
          updateStoryUI();
        }
        sound.playNoiseTrap(false);
        showSubtitle('Sumur Tua 1938', '"Airnya hitam pekat di bawah naungan akar beringin... Tercium bau lumpur dan besi berkarat dari dasar sumur."', null, 4.6);
      }
    },
    {
      id: 'inspect-back-gate',
      label: () => getStory().stage7RakaRescued
        ? '🌅 Kabur Bersama Raka Lewat Gerbang Belakang! (Tamat Stage 7)'
        : '🚪 Periksa Pintu Gerbang Belakang Sekolah',
      x: backGateSpot.x,
      z: backGateSpot.z,
      radius: 4.2,
      canInteract: () => true,
      onInteract: () => {
        const s = getStory();
        if (!s.stage7RakaRescued) {
          showSubtitle('Pintu Gerbang Belakang', '"Gerbang besi di pagar bata utara terbuka... Tapi aku tidak mungkin pulang meninggalkan Raka di Gudang Belakang!"', null, 4.6);
          return;
        }
        sound.playCheckpointChime();
        showToast('🌅 Kamu & Raka berhasil meloloskan diri dari Sekolah Kolonial 1938!');
        triggerEnding?.();
      }
    }
  );
}
