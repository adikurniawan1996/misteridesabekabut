'use strict';

window.__SECTOR_BUILDERS = window.__SECTOR_BUILDERS || {};
window.__SECTOR_BUILDERS.menara = function (api, sectorGrp) {
  const { THREE, BRANCH_ROADS, EXPLORE_ANCHORS, exploreZones, computeWorldTerrainHeight, addSolidObstacle, registerWarmLight, buildStreetLampRow, buildTownHouse, createZoneBase, addCampfireProp, createVillagerNPC, activeSectorInteractables, mats } = api;
  const frames = BRANCH_ROADS[7].frames;

  // 1. Continuous PJU Streetlamps along Kota Lereng & Menara Selatan
  buildStreetLampRow(sectorGrp, frames, 0.14, 0.86, 12, 0);

  // 2. Dense Urban Town Buildings, Shops (Ruko) & Hillside Villas flanking BOTH sides of highway!
  const shopLabels = [
    'TOKO KELONTONG LERENG', 'WARUNG KOPI SELATAN', 'PENGINAPAN BUKIT', 'BENGKEL SELATAN',
    'MINIMARKET KABUT', 'POS KAMLING RW 04', 'KANTOR DESA SELATAN', 'APOTEK LERENG'
  ];
  let bCount = 0;
  const iMin = Math.floor(0.16 * (frames.length - 1));
  const iMax = Math.floor(0.84 * (frames.length - 1));
  for (let i = iMin; i <= iMax; i += 22) {
    const f = frames[i];
    if (Math.abs(f.u - 0.48) < 0.08) continue; // Keep summit Menara plaza open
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

  // 3. Towering Menara Pandang Agung Complex at Summit
  const a = EXPLORE_ANCHORS.menaraPandang;
  const { g, rotY } = createZoneBase(a, 28, sectorGrp);
  const tDeck = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.30, 8.5), mats.industrialConcreteMat);
  tDeck.position.set(0, 0.15, 0); g.add(tDeck);

  const tH = 17.5;
  [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]].forEach(([px, pz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, tH, 6), mats.ironRustMat);
    leg.position.set(px * 0.85, tH * 0.5, pz * 0.85); leg.castShadow = true; g.add(leg);
  });
  for (const tierY of [5.8, 11.6, tH]) {
    const wDeck = tierY === tH ? 6.2 : 5.0;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(wDeck, 0.28, wDeck), mats.expPlankMat);
    deck.position.set(0, tierY, 0); g.add(deck);
  }
  const topRoof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.0, 4), mats.tinGalvMat);
  topRoof.position.set(0, tH + 3.0, 0); topRoof.rotation.y = Math.PI / 4; g.add(topRoof);

  const beaconMat = new THREE.MeshBasicMaterial({ color: (window.story && story.towerBeaconLit) ? 0xfef08a : 0xef4444 });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), beaconMat);
  beacon.position.set(0, tH + 4.35, 0); g.add(beacon);

  addCampfireProp(g, 6.2, 4.0);
  g.updateMatrixWorld(true);
  const baseW = new THREE.Vector3(0, 0, 0).applyMatrix4(g.matrixWorld);
  addSolidObstacle(baseW.x, baseW.z, 2.6);

  createVillagerNPC({
    id: 'pakWawanMenara',
    name: 'Pak Wawan',
    role: 'Petugas Kota Menara Pandang',
    parentGroup: g,
    lx: 4.5, lz: 6.0, rotY: 0.2,
    shirtHex: 0x1d4ed8, hatStyle: 'cap', capHex: 0x1e40af, hasLantern: true, canWarm: true,
    greeting: '"Selamat datang di Kota Lereng Selatan! Lampu Suar Menara Pandang padam—cari sekring cadangan di ruko kota barat daya (u ~ 24%) untuk menyalakannya!"',
    loreLines: ['"Kalau suar menara menyala terang, kabut sekitar bukit selatan sedikit mereda dan arah jejak Raka terlihat lebih jelas."'],
    tipText: '"Semua teras ruko di sepanjang jalan ini bisa jadi tempat bersembunyi!"'
  });

  exploreZones.push({ id: a.id, name: a.name, peaceful: true, group: g, x: a.x, y: a.y, z: a.z, radius: 28, patPts: [], sectorTag: 'menara' });

  // 4. Sector Mission: Fuse Pickup + Tower Beacon Panel
  const fuseF = frames[Math.floor(0.24 * (frames.length - 1))];
  const fuseX = fuseF.x + fuseF.rx * (fuseF.halfW + 4.2);
  const fuseZ = fuseF.z + fuseF.rz * (fuseF.halfW + 4.2);
  const fuseY = computeWorldTerrainHeight(fuseX, fuseZ) + 0.65;
  const fuseMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.45, 0.35),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.75 })
  );
  fuseMesh.position.set(fuseX, fuseY, fuseZ);
  sectorGrp.add(fuseMesh);
  if (story.hasTowerFuse) fuseMesh.visible = false;

  activeSectorInteractables.push(
    {
      id: 'take-menara-fuse',
      label: '⚡ Ambil Sekring Utama Menara Pandang',
      x: fuseX, z: fuseZ, radius: 3.4,
      canInteract: () => !story.hasTowerFuse,
      onInteract: () => {
        story.hasTowerFuse = true;
        fuseMesh.visible = false;
        sound.playUnlock();
        showSubtitle('Pengemudi', '"Sekring Utama Menara Pandang! Sekarang bawa ke Panel Kaki Menara Pandang untuk menyalakan suar!"', null, 4.6);
        updateStoryUI();
      }
    },
    {
      id: 'activate-menara-beacon',
      label: () => story.hasTowerFuse ? '🔦 Pasang Sekring & Nyalakan Suar Menara' : '🔌 Panel Menara Mati (Cari Sekring di Ruko Selatan)',
      x: a.x, z: a.z, radius: 5.5,
      canInteract: () => !story.towerBeaconLit,
      onInteract: () => {
        if (!story.hasTowerFuse) {
          sound.playNoiseTrap(false);
          showSubtitle('Pengemudi', '"Panel listrik Menara Pandang ini kehilangan sekringnya. Aku harus mencarinya di sekitar pertokoan kota di selatan!"', null, 4.8);
          return;
        }
        story.towerBeaconLit = true;
        story.sanity = Math.min(100, story.sanity + 25);
        beaconMat.color.setHex(0xfef08a);
        registerWarmLight(a.x, a.y + tH, a.z, 0xfef08a, 2.2, 55);
        sound.playCheckpointChime();
        showToast('Suar Menara Pandang Menyala Terang! (+25% Fokus)');
        showSubtitle('Suar Menara Aktif', '"Cahaya suar menyala menembus kabut lembah selatan! Jalan raya kota & arah jalur barat menuju Pabrik Kayu kini jauh lebih jelas."', null, 5.2);
        updateStoryUI();
      }
    }
  );
};
