'use strict';

window.__SECTOR_BUILDERS = window.__SECTOR_BUILDERS || {};
window.__SECTOR_BUILDERS.pabrik = function (api, sectorGrp) {
  const { THREE, BRANCH_ROADS, EXPLORE_ANCHORS, HIDING_SPOTS, exploreZones, randomLootSpots, computeWorldTerrainHeight, addSolidObstacle, registerWalkBox, addWorldWallCollider, registerWarmLight, buildStreetLampRow, buildTownHouse, createZoneBase, createVillagerNPC, activeSectorInteractables, expPt, mats } = api;
  const frames = BRANCH_ROADS[6].frames;

  // Industrial Floodlight Streetlamps
  buildStreetLampRow(sectorGrp, frames, 0.14, 0.86, 15, 0);

  // Build 5 Huge Walkable Sawmill Hangars + Brick Chimneys + Containers flanking BOTH sides of the road!
  const hangarConfigs = [
    { u: 0.22, side: 1, title: 'POS & GUDANG LOGISTIK A' },
    { u: 0.36, side: -1, title: 'SAWMILL PENGGERGAJIAN B' },
    { u: 0.50, side: 1, title: 'HANGGAR PENGOLAHAN KAYU C' },
    { u: 0.64, side: -1, title: 'GUDANG ARSIP MANDOR D' },
    { u: 0.78, side: 1, title: 'DEPOT KONTAINER & EKSPOR E' }
  ];

  let arsipCoords = { x: EXPLORE_ANCHORS.pabrikKayu.x, z: EXPLORE_ANCHORS.pabrikKayu.z };

  hangarConfigs.forEach((hc, idx) => {
    const f = frames[Math.floor(hc.u * (frames.length - 1))];
    const hx = f.x + f.rx * (f.halfW + 15.0) * hc.side;
    const hz = f.z + f.rz * (f.halfW + 15.0) * hc.side;
    const hy = computeWorldTerrainHeight(hx, hz) - 0.12;
    const rotY = f.heading + (hc.side > 0 ? -Math.PI / 2 : Math.PI / 2);

    const hg = new THREE.Group();
    hg.position.set(hx, hy, hz);
    hg.rotation.y = rotY;
    sectorGrp.add(hg);

    const whW = 11.5, whD = 17.5, whH = 5.2;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(24, 0.24, 24), mats.industrialConcreteMat);
    slab.position.set(0, 0.12, 0); slab.receiveShadow = true; hg.add(slab);

    for (const sx of [-whW * 0.5, whW * 0.5]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.26, whH, whD), mats.tinRustMat);
      wall.position.set(sx, whH * 0.5 + 0.2, 0); wall.castShadow = true; hg.add(wall);
      addWorldWallCollider(hg, sx, 0, rotY, 0.35, whD * 0.5, 'factory-wall');
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(whW + 1.4, 0.22, whD + 1.2), mats.tinGalvMat);
    roof.position.set(0, whH + 0.25, 0); hg.add(roof);

    // Tall brick smokestack beside alternating hangars
    if (idx % 2 === 0) {
      const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.3, 15.5, 10), mats.graveyardStoneMat);
      chimney.position.set(-8.2, 7.6, -5.5); chimney.castShadow = true; hg.add(chimney);
      addWorldWallCollider(hg, -8.2, -5.5, rotY, 1.15, 1.15, 'factory-chimney');
    }

    // Timber log piles inside & beside hangar
    for (let row = 0; row < 2; row++) {
      for (let lx = 0; lx < 3 - row; lx++) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 5.6, 8), mats.oakBarkMat);
        log.rotation.x = Math.PI / 2;
        log.position.set(-2.2 + lx * 0.92 + row * 0.46, 0.65 + row * 0.78, -2.0);
        hg.add(log);
      }
    }

    // Shipping Container beside depot
    const container = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.7, 6.4), idx % 2 === 0 ? mats.tinRustMat : mats.tarpBlueMat);
    container.position.set(8.4, 1.45, 2.2); container.rotation.y = 0.16; hg.add(container);
    addWorldWallCollider(hg, 8.4, 2.2, rotY + 0.16, 1.4, 3.3, 'factory-container');

    hg.updateMatrixWorld(true);
    const fl = new THREE.Vector3(0, 4.6, 0).applyMatrix4(hg.matrixWorld);
    registerWarmLight(fl.x, fl.y, fl.z, 0xf59e0b, 1.45, 30);

    const fSpot = expPt(hg, -2.2, 0.45, 2.5);
    HIDING_SPOTS.push({ x: fSpot.x, z: fSpot.z, r: 2.5, label: `Dalam ${hc.title}`, sectorTag: 'pabrik' });

    if (idx === 3) {
      arsipCoords = { x: hx, z: hz };
      randomLootSpots.push({ x: fSpot.x + 1.5, y: hy + 0.5, z: fSpot.z - 2.0, zoneId: 'pabrikKayu', zoneName: 'Pabrik Kayu Tua Barat' });
    }
    exploreZones.push({
      id: `pabrik-${idx}`, name: hc.title, peaceful: false, group: hg, x: hx, y: hy, z: hz, radius: 28,
      patPts: [expPt(hg, 0, 0, -5), expPt(hg, 0, 0, 5), expPt(hg, -7, 0, 2)],
      sectorTag: 'pabrik'
    });
  });

  // Elevated Steel Water Tower + Security Post + Solid Concrete Industrial Perimeter Fence Segments
  const wtF = frames[Math.floor(0.45 * (frames.length - 1))];
  const wtX = wtF.x - wtF.rx * (wtF.halfW + 11.5), wtZ = wtF.z - wtF.rz * (wtF.halfW + 11.5);
  const wtY = computeWorldTerrainHeight(wtX, wtZ);
  const wtGrp = new THREE.Group();
  wtGrp.position.set(wtX, wtY, wtZ);
  sectorGrp.add(wtGrp);
  for (const [px, pz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 12.0, 6), mats.ironRustMat);
    leg.position.set(px, 6.0, pz); wtGrp.add(leg);
  }
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 3.5, 14), mats.tinGalvMat);
  tank.position.y = 13.4; wtGrp.add(tank);
  addWorldWallCollider(wtGrp, 0, 0, 0, 2.2, 2.2, 'water-tower');

  // Security Post + NPC Pak Ridwan near Block A
  const secF = frames[Math.floor(0.26 * (frames.length - 1))];
  const secX = secF.x - secF.rx * (secF.halfW + 9.0), secZ = secF.z - secF.rz * (secF.halfW + 9.0);
  buildTownHouse(sectorGrp, secX, secZ, secF.heading + Math.PI / 2, { w: 5.4, d: 4.8, floors: 1, signLabel: 'POS SATPAM PABRIK', hidingSpot: true });
  createVillagerNPC({
    id: 'pakRidwanPabrik',
    name: 'Pak Ridwan',
    role: 'Satpam Shift Malam Pabrik',
    wx: secX + 3.2, wz: secZ + 3.2, rotY: 0.4,
    shirtHex: 0x1e3a8a, hatStyle: 'cap', capHex: 0x172554, hasLantern: true, canWarm: true,
    greeting: '"Kawasan industri kayu barat ini sudah tutup, tapi tadi malam mobil Raka terlihat masuk sampai Blok D! Kartu akses mandor terjatuh di area kontainer selatan."',
    loreLines: ['"Semua hanggar seng sepanjang jalan ini bisa kamu masuki untuk berlindung di balik tumpukan balok kayu."'],
    tipText: '"Cari Kartu Akses Mandor di dekat Blok Kontainer E (u ~ 76%), lalu buka Loker Arsip di Blok D!"'
  });

  // Mission: Kartu Akses Mandor (at Depot Blok E) -> Open Loker Arsip (at Blok D)
  const cardF = frames[Math.floor(0.75 * (frames.length - 1))];
  const cardX = cardF.x + cardF.rx * (cardF.halfW + 6.8), cardZ = cardF.z + cardF.rz * (cardF.halfW + 6.8);
  const cardY = computeWorldTerrainHeight(cardX, cardZ) + 0.65;
  const cardMesh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.24), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  cardMesh.position.set(cardX, cardY, cardZ);
  sectorGrp.add(cardMesh);
  if (story.hasFactoryCard) cardMesh.visible = false;

  activeSectorInteractables.push(
    {
      id: 'take-factory-card',
      label: '🪪 Ambil Kartu Akses Mandor Pabrik',
      x: cardX, z: cardZ, radius: 3.5,
      canInteract: () => !story.hasFactoryCard,
      onInteract: () => {
        story.hasFactoryCard = true;
        cardMesh.visible = false;
        sound.playUnlock();
        showSubtitle('Pengemudi', '"Kartu Akses Mandor! Sekarang buka Loker Arsip di Hanggar Gudang Arsip Blok D!"', null, 4.6);
        updateStoryUI();
      }
    },
    {
      id: 'open-factory-archive',
      label: () => story.hasFactoryCard ? '🔐 Buka Loker Arsip Mandor Blok D' : '🔒 Loker Arsip Terkunci (Butuh Kartu Mandor)',
      x: arsipCoords.x, z: arsipCoords.z, radius: 5.5,
      canInteract: () => !story.factoryArchiveOpened,
      onInteract: () => {
        if (!story.hasFactoryCard) {
          sound.playNoiseTrap(false);
          showSubtitle('Pengemudi', '"Loker arsip mandor terkunci kartu elektronik. Coba periksa sekitar Depot Kontainer di bagian utara pabrik!"', null, 4.8);
          return;
        }
        story.factoryArchiveOpened = true;
        story.sanity = Math.min(100, story.sanity + 25);
        sound.playCheckpointChime();
        showToast('Arsip Pabrik Terbuka! (+25% Fokus)');
        showSubtitle('Catatan Shift Malam Pabrik', '"Tertulis log gerbang: Raka sempat singgah di pos pabrik sebelum melaju ke arah utara menuju Jalur Rawa & Kuburan Keramat!"', null, 5.4);
        updateStoryUI();
      }
    }
  );
};
