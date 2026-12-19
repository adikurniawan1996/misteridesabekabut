'use strict';

window.__SECTOR_BUILDERS = window.__SECTOR_BUILDERS || {};
window.__SECTOR_BUILDERS.pasar = function (api, sectorGrp) {
  const { THREE, BRANCH_ROADS, EXPLORE_ANCHORS, exploreZones, HIDING_SPOTS, computeWorldTerrainHeight, addSolidObstacle, registerWalkBox, addWorldWallCollider, registerWarmLight, createZoneBase, createVillagerNPC, activeSectorInteractables, mats } = api;
  const frames = BRANCH_ROADS[3].frames;

  // 1. PASAR MALAM STREET CORRIDOR (u = 0.22..0.48): 14 Tents + Glowing Overhead Lampion Strings!
  const iMMin = Math.floor(0.22 * (frames.length - 1));
  const iMMax = Math.floor(0.48 * (frames.length - 1));
  for (let i = iMMin; i <= iMMax; i += 14) {
    const f = frames[i];
    for (const s of [-1, 1]) {
      const sx = f.x + f.rx * (f.halfW + 4.8) * s;
      const sz = f.z + f.rz * (f.halfW + 4.8) * s;
      const sy = computeWorldTerrainHeight(sx, sz) - 0.08;
      const rot = f.heading + (s > 0 ? -Math.PI / 2 : Math.PI / 2);

      const kiosk = new THREE.Group();
      kiosk.position.set(sx, sy, sz); kiosk.rotation.y = rot;
      const cntr = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.95, 1.5), mats.expPlankMat);
      cntr.position.set(0, 0.48, 0); kiosk.add(cntr);
      const backP = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.4, 0.14), mats.expWallMat);
      backP.position.set(0, 1.2, -1.05); kiosk.add(backP);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.12, 2.8), ((i / 14) + (s > 0 ? 1 : 0)) % 2 === 0 ? mats.tarpRedMat : mats.tarpBlueMat);
      roof.position.set(0, 2.45, 0.05); roof.rotation.x = 0.15; kiosk.add(roof);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
      bulb.position.set(0, 2.25, 0.65); kiosk.add(bulb);
      sectorGrp.add(kiosk);
      addWorldWallCollider(kiosk, 0, 0, rot, 2.2, 1.2, 'pasar-stall');
    }
    // Overhead Festival Lampion String across highway!
    if ((i / 14) % 2 === 0) {
      const lg = new THREE.Group();
      lg.position.set(f.x, f.y + 4.5, f.z); lg.rotation.y = f.heading;
      for (let lx = -4.2; lx <= 4.2; lx += 1.4) {
        const lmp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), new THREE.MeshBasicMaterial({ color: Math.round(lx) % 2 === 0 ? 0xf97316 : 0xfacc15 }));
        lmp.position.set(lx, -Math.cos(lx * 0.28) * 0.35, 0); lg.add(lmp);
      }
      sectorGrp.add(lg);
      registerWarmLight(f.x, f.y + 4.1, f.z, 0xfb923c, 1.35, 22);
    }
  }

  // Main Pasar Plaza + Kang Asep NPC
  const ap = EXPLORE_ANCHORS.pasarMalam;
  const { g: pg } = createZoneBase(ap, 32, sectorGrp);
  createVillagerNPC({
    id: 'kangAsep', name: 'Kang Asep', role: 'Pedagang Pasar Malam',
    shirtHex: 0x0f766e, scarfHex: 0xfef08a, hatStyle: 'peci', hasLantern: true,
    parentGroup: pg, lx: 0, lz: -2.0, rotY: 0,
    greeting: '"Malam, Mas! Kemarin senja Raka sempat mampir beli air lalu melanjutkan perjalanan ke Perkebunan Teh Berteras di depan!"',
    loreLines: [
      '"Di puncak kebun teh sebelah kanan ada Gudang Pengeringan Daun Teh—katanya penjaganya sempat melihat barang Raka terjatuh di sekitar gudang."',
      '"Kalau mau aman dari pocong kabut, masuklah ke Mushola Al-Ikhlas tidak jauh dari bazar sini."'
    ],
    tipText: '"Periksa Gudang Pengeringan Teh di lereng perkebunan teh timur!"'
  });
  exploreZones.push({ id: ap.id, name: ap.name, peaceful: true, group: pg, x: ap.x, y: ap.y, z: ap.z, radius: 24, patPts: [], sectorTag: 'pasar' });

  // 2. TERRACED EMERALD TEA PLANTATION HILLS (u = 0.56..0.86) — Lush Stepped Hedges!
  const hedgeGeo = new THREE.BoxGeometry(1.25, 0.95, 11.0);
  const hedgeCoords = [];
  const iTMin = Math.floor(0.56 * (frames.length - 1));
  const iTMax = Math.floor(0.85 * (frames.length - 1));
  for (let i = iTMin; i <= iTMax; i += 10) {
    const f = frames[i];
    for (const s of [-1, 1]) {
      for (let tier = 0; tier < 3; tier++) {
        const dist = f.halfW + 7.2 + tier * 5.2;
        const hx = f.x + f.rx * dist * s, hz = f.z + f.rz * dist * s;
        const hy = computeWorldTerrainHeight(hx, hz) + 0.42;
        hedgeCoords.push({ x: hx, y: hy, z: hz, ry: f.heading });
        if (tier === 0) addSolidObstacle(hx, hz, 0.85);
      }
    }
  }
  if (hedgeCoords.length > 0) {
    const teaInst = new THREE.InstancedMesh(hedgeGeo, mats.teaHedgeMat, hedgeCoords.length);
    const dummy = new THREE.Object3D();
    hedgeCoords.forEach((h, idx) => {
      dummy.position.set(h.x, h.y, h.z); dummy.rotation.set(0, h.ry, 0); dummy.updateMatrix();
      teaInst.setMatrixAt(idx, dummy.matrix);
    });
    teaInst.instanceMatrix.needsUpdate = true;
    sectorGrp.add(teaInst);
  }

  // Tea Drying Warehouse + Bamboo Gazebo at Tea Estate Anchor
  const at = EXPLORE_ANCHORS.teaEstate;
  const { g: tg, rotY: tRot } = createZoneBase(at, 36, sectorGrp);
  const wh = new THREE.Mesh(new THREE.BoxGeometry(10.0, 4.2, 13.5), mats.tinGalvMat);
  wh.position.set(0, 2.1, -3.5); tg.add(wh);
  addWorldWallCollider(tg, 0, -3.5, tRot, 5.1, 6.8, 'tea-warehouse');
  HIDING_SPOTS.push({ x: at.x, z: at.z + 5.5, r: 2.5, label: 'Teras Gudang Kebun Teh', sectorTag: 'pasar' });
  registerWarmLight(at.x, at.y + 3.0, at.z + 4.5, 0xfde047, 1.3, 24);
  exploreZones.push({ id: at.id, name: at.name, peaceful: true, group: tg, x: at.x, y: at.y, z: at.z, radius: 28, patPts: [], sectorTag: 'pasar' });

  // Mission: Periksa Gudang Pengeringan Kebun Teh
  activeSectorInteractables.push({
    id: 'inspect-tea-warehouse',
    label: '🌿 Periksa Catatan Gudang Pengeringan Kebun Teh',
    x: at.x, z: at.z + 4.2, radius: 5.5,
    canInteract: () => !story.teaWarehouseChecked,
    onInteract: () => {
      story.teaWarehouseChecked = true;
      story.sanity = Math.min(100, story.sanity + 25);
      sound.playCheckpointChime();
      showToast('Bukti Kebun Teh Tercatat! (+25% Fokus)');
      showSubtitle('Catatan Gudang Teh', '"Saksi pemetik teh mencatat mobil Raka melintas menuju jalur timur melewati Terowongan Batu & Gardu Induk!"', null, 5.2);
      updateStoryUI();
    }
  });
};
