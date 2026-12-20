import type * as THREE from 'three';
import type { SectorApi } from '../types/sector';

export function buildSector(api: SectorApi, sectorGrp: THREE.Group): void {
  const {
    THREE: T, BRANCH_ROADS, EXPLORE_ANCHORS, exploreZones,
    addWorldWallCollider, registerWarmLight, buildStreetLampRow, buildTownHouse,
    createZoneBase, createVillagerNPC, activeSectorInteractables, mats,
    getStory, sound, showToast, showSubtitle, updateStoryUI
  } = api;
  const story = getStory();
  const frames = BRANCH_ROADS[4].frames;

  buildStreetLampRow(sectorGrp, frames, 0.58, 0.86, 14, 0);

  // Expanded High-Voltage Substation Yard at Gardu Timur
  const a = EXPLORE_ANCHORS.garduTimur;
  const { g, rotY } = createZoneBase(a, 42, sectorGrp);

  const pad = new T.Mesh(new T.BoxGeometry(34, 0.28, 30), mats.industrialConcreteMat);
  pad.position.set(0, 0.14, 0); pad.receiveShadow = true; g.add(pad);

  for (const px of [-13, 13]) {
    const pylon = new T.Mesh(new T.CylinderGeometry(0.45, 1.5, 20, 4), mats.ironRustMat);
    pylon.position.set(px, 10, -10); pylon.rotation.y = Math.PI / 4; g.add(pylon);
    const cross = new T.Mesh(new T.BoxGeometry(8.2, 0.35, 0.45), mats.ironRustMat);
    cross.position.set(px, 17, -10); g.add(cross);
  }

  const trafoMat = new T.MeshStandardMaterial({ color: 0x272e33, metalness: 0.22, roughness: 0.88, envMapIntensity: 0.01 });
  const trafoFinMat = new T.MeshStandardMaterial({ color: 0x1b2024, metalness: 0.22, roughness: 0.90, envMapIntensity: 0.01 });
  const porcelainMat = new T.MeshStandardMaterial({ color: 0x572614, roughness: 0.78, metalness: 0.12 });
  for (const tx of [-9.5, 0, 9.5]) {
    for (const tz of [-5.0, 2.5]) {
      const trGrp = new T.Group();
      trGrp.position.set(tx, 0.28, tz);
      const plinth = new T.Mesh(new T.BoxGeometry(3.4, 0.28, 2.7), mats.industrialConcreteMat);
      plinth.position.y = 0.14; trGrp.add(plinth);
      const trBody = new T.Mesh(new T.BoxGeometry(2.6, 2.35, 2.0), trafoMat);
      trBody.position.y = 1.45; trGrp.add(trBody);
      // Side cooling radiator fins
      for (const sx of [-1.46, 1.46]) {
        for (let f = -2; f <= 2; f++) {
          const fin = new T.Mesh(new T.BoxGeometry(0.28, 1.95, 0.09), trafoFinMat);
          fin.position.set(sx, 1.42, f * 0.34); trGrp.add(fin);
        }
      }
      // Top cylindrical oil conservator tank + steel brackets
      const tank = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 2.2, 12), trafoFinMat);
      tank.rotation.z = Math.PI / 2; tank.position.set(0, 3.05, -0.45); trGrp.add(tank);
      for (const bx of [-0.75, 0.75]) {
        const brk = new T.Mesh(new T.BoxGeometry(0.10, 0.45, 0.12), trafoFinMat);
        brk.position.set(bx, 2.75, -0.45); trGrp.add(brk);
      }
      // Ribbed high-voltage ceramic insulators on top
      for (const ix of [-0.72, 0, 0.72]) {
        const stalk = new T.Mesh(new T.CylinderGeometry(0.10, 0.15, 1.15, 8), porcelainMat);
        stalk.position.set(ix, 3.20, 0.42); trGrp.add(stalk);
        for (const dy of [2.88, 3.16, 3.44]) {
          const disc = new T.Mesh(new T.CylinderGeometry(0.21, 0.21, 0.08, 10), porcelainMat);
          disc.position.set(ix, dy, 0.42); trGrp.add(disc);
        }
      }
      // Front steel control panel cabinet + dial gauge
      const ctrlBox = new T.Mesh(new T.BoxGeometry(0.92, 1.15, 0.30), trafoFinMat);
      ctrlBox.position.set(0, 1.32, 1.14); trGrp.add(ctrlBox);
      const gauge = new T.Mesh(new T.CircleGeometry(0.12, 12), new T.MeshStandardMaterial({ color: 0x6f747a, roughness: 0.88 }));
      gauge.position.set(-0.22, 1.56, 1.30); trGrp.add(gauge);
      g.add(trGrp);
      addWorldWallCollider(g, tx, tz, rotY, 1.75, 1.4, 'gardu-trafo');
    }
  }

  const ctrlX = a.x + Math.cos(rotY) * 14, ctrlZ = a.z - Math.sin(rotY) * 14;
  buildTownHouse(sectorGrp, ctrlX, ctrlZ, rotY, { w: 6.4, d: 5.2, floors: 1, teal: true, signLabel: 'RUANG KONTROL GARDU', hidingSpot: true, hideLabel: 'Teras Ruang Kontrol Gardu' });

  const statusLampMat = new T.MeshBasicMaterial({ color: story.substationFixed ? 0x38bdf8 : 0xf97316 });
  const warnLamp = new T.Mesh(new T.SphereGeometry(0.24, 10, 10), statusLampMat);
  warnLamp.position.set(0, 4.2, 9.5); g.add(warnLamp);

  g.updateMatrixWorld(true);
  const glPos = new T.Vector3(0, 4.0, 2.0).applyMatrix4(g.matrixWorld);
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
    canInteract: () => !getStory().substationFixed,
    onInteract: () => {
      const s = getStory();
      s.substationFixed = true;
      s.sanity = Math.min(100, s.sanity + 25);
      statusLampMat.color.setHex(0x38bdf8);
      registerWarmLight(a.x, a.y + 6, a.z, 0x38bdf8, 2.0, 45);
      sound.playCheckpointChime();
      showToast('Gardu Induk Timur Pulih! (+25% Fokus)');
      showSubtitle('Gardu Induk Aktif', '"Listrik terowongan dan jaringan lampu jalur timur kembali menyala stabil!"', null, 4.8);
      updateStoryUI();
    }
  });
}
