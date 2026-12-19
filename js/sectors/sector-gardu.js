'use strict';

window.__SECTOR_BUILDERS = window.__SECTOR_BUILDERS || {};
window.__SECTOR_BUILDERS.gardu = function (api, sectorGrp) {
  const { THREE, BRANCH_ROADS, EXPLORE_ANCHORS, HIDING_SPOTS, exploreZones, computeWorldTerrainHeight, addSolidObstacle, addWorldWallCollider, registerWarmLight, buildStreetLampRow, buildTownHouse, createZoneBase, createVillagerNPC, activeSectorInteractables, mats } = api;
  const frames = BRANCH_ROADS[4].frames;

  buildStreetLampRow(sectorGrp, frames, 0.58, 0.86, 14, 0);

  // Expanded High-Voltage Substation Yard at Gardu Timur
  const a = EXPLORE_ANCHORS.garduTimur;
  const { g, rotY } = createZoneBase(a, 42, sectorGrp);

  const pad = new THREE.Mesh(new THREE.BoxGeometry(34, 0.28, 30), mats.industrialConcreteMat);
  pad.position.set(0, 0.14, 0); pad.receiveShadow = true; g.add(pad);

  // 2 Tall SUTET Steel Lattice Pylons
  for (const px of [-13, 13]) {
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.5, 20, 4), mats.ironRustMat);
    pylon.position.set(px, 10, -10); pylon.rotation.y = Math.PI / 4; g.add(pylon);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.35, 0.45), mats.ironRustMat);
    cross.position.set(px, 17, -10); g.add(cross);
  }

  // 6 Large Industrial Transformers in 2 Rows
  const trafoMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65, roughness: 0.35 });
  for (const tx of [-9.5, 0, 9.5]) {
    for (const tz of [-5.0, 2.5]) {
      const trBody = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 2.5), trafoMat);
      trBody.position.set(tx, 1.5, tz); g.add(trBody);
      for (const ix of [-0.8, 0, 0.8]) {
        const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.25, 8), new THREE.MeshStandardMaterial({ color: 0x991b1b }));
        ins.position.set(tx + ix, 3.4, tz); g.add(ins);
      }
      addWorldWallCollider(g, tx, tz, rotY, 1.75, 1.4, 'gardu-trafo');
    }
  }

  // Substation Control Building beside yard
  const ctrlX = a.x + Math.cos(rotY) * 14, ctrlZ = a.z - Math.sin(rotY) * 14;
  buildTownHouse(sectorGrp, ctrlX, ctrlZ, rotY, { w: 6.4, d: 5.2, floors: 1, teal: true, signLabel: 'RUANG KONTROL GARDU', hidingSpot: true, hideLabel: 'Teras Ruang Kontrol Gardu' });

  const statusLampMat = new THREE.MeshBasicMaterial({ color: (window.story && story.substationFixed) ? 0x38bdf8 : 0xf97316 });
  const warnLamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), statusLampMat);
  warnLamp.position.set(0, 4.2, 9.5); g.add(warnLamp);

  g.updateMatrixWorld(true);
  const glPos = new THREE.Vector3(0, 4.0, 2.0).applyMatrix4(g.matrixWorld);
  registerWarmLight(glPos.x, glPos.y, glPos.z, 0xfb923c, 1.45, 28);

  createVillagerNPC({
    id: 'pakDaniGardu', name: 'Pak Dani', role: 'Teknisi Gardu Induk Timur',
    parentGroup: g, lx: 5.0, lz: 11.5, rotY: 0.2,
    shirtHex: 0xc2410c, hatStyle: 'cap', capHex: 0xfacc15, hasLantern: true, canWarm: true,
    greeting: '"Gardu Timur sempat trip waktu kabut tebal masuk lewat terowongan! Tolong aktifkan sakelar darurat trafo utama!"',
    loreLines: ['"Kalau jalan tebing sebelum terowongan longsor, ambil sekop & linggis di SPBU Pegunungan Pinus atau pos Pak Hendra."'],
    tipText: '"Masuk ke Mushola terdekat jika dikejar sosok di sekitar terowongan!"'
  });

  exploreZones.push({ id: a.id, name: a.name, peaceful: true, group: g, x: a.x, y: a.y, z: a.z, radius: 28, patPts: [], sectorTag: 'gardu' });

  activeSectorInteractables.push({
    id: 'fix-gardu-timur-panel',
    label: '⚡ Aktifkan Sakelar Trafo Darurat Gardu Timur',
    x: a.x, z: a.z + 6.5, radius: 6.5,
    canInteract: () => !story.substationFixed,
    onInteract: () => {
      story.substationFixed = true;
      story.sanity = Math.min(100, story.sanity + 25);
      statusLampMat.color.setHex(0x38bdf8);
      registerWarmLight(a.x, a.y + 6, a.z, 0x38bdf8, 2.0, 45);
      sound.playCheckpointChime();
      showToast('Gardu Induk Timur Pulih! (+25% Fokus)');
      showSubtitle('Gardu Induk Aktif', '"Listrik terowongan dan jaringan lampu jalur timur kembali menyala stabil!"', null, 4.8);
      updateStoryUI();
    }
  });
};
