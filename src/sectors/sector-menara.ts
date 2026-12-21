import type * as THREE from 'three';
import type { SectorApi } from '../types/sector';

export function buildSector(api: SectorApi, sectorGrp: THREE.Group): void {
  const {
    THREE: T, BRANCH_ROADS, EXPLORE_ANCHORS, exploreZones, computeWorldTerrainHeight,
    addSolidObstacle, registerWarmLight, buildStreetLampRow, buildTownHouse, buildColonialHouse,
    createZoneBase, addCampfireProp, createVillagerNPC, activeSectorInteractables,
    mats, getStory, sound, showToast, showSubtitle, updateStoryUI
  } = api;
  const story = getStory();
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

  // 2B. Enterable Dutch Colonial Residential Block (Kompleks Perumahan Kolonial Kota Selatan)
  [
    { u: 0.28, side: -1, label: 'VILLA HINDIA TIMUR' },
    { u: 0.62, side: 1, label: 'LOJI RESIDEN SELATAN' },
    { u: 0.74, side: -1, label: 'KANTOR POS KOLONIAL' }
  ].forEach((colCfg) => {
    const cf = frames[Math.floor(colCfg.u * (frames.length - 1))];
    const cx = cf.x + cf.rx * (cf.halfW + 13.5) * colCfg.side;
    const cz = cf.z + cf.rz * (cf.halfW + 13.5) * colCfg.side;
    const rot = cf.heading + (colCfg.side > 0 ? -Math.PI / 2 : Math.PI / 2);
    buildColonialHouse(sectorGrp, cx, cz, rot, {
      w: 11.4, d: 9.0, h: 4.0,
      signLabel: colCfg.label,
      hideLabel: `Dalam ${colCfg.label}`
    });
  });

  // 3. Towering Menara Pandang Agung Complex at Summit
  const a = EXPLORE_ANCHORS.menaraPandang;
  const { g } = createZoneBase(a, 28, sectorGrp);
  const tDeck = new T.Mesh(new T.BoxGeometry(8.5, 0.30, 8.5), mats.industrialConcreteMat);
  tDeck.position.set(0, 0.15, 0); g.add(tDeck);

  const tH = 17.5;
  [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]].forEach(([px, pz]) => {
    const leg = new T.Mesh(new T.CylinderGeometry(0.18, 0.28, tH, 6), mats.ironRustMat);
    leg.position.set(px * 0.85, tH * 0.5, pz * 0.85); leg.castShadow = true; g.add(leg);
  });
  for (const tierY of [5.8, 11.6, tH]) {
    const wDeck = tierY === tH ? 6.2 : 5.0;
    const deck = new T.Mesh(new T.BoxGeometry(wDeck, 0.28, wDeck), mats.expPlankMat);
    deck.position.set(0, tierY, 0); g.add(deck);
  }
  const topRoof = new T.Mesh(new T.ConeGeometry(4.4, 2.0, 4), mats.tinGalvMat);
  topRoof.position.set(0, tH + 3.0, 0); topRoof.rotation.y = Math.PI / 4; g.add(topRoof);

  const beaconMat = new T.MeshBasicMaterial({ color: story.towerBeaconLit ? 0xfef08a : 0xef4444 });
  const beacon = new T.Mesh(new T.SphereGeometry(0.45, 10, 10), beaconMat);
  beacon.position.set(0, tH + 4.35, 0); g.add(beacon);

  addCampfireProp(g, 6.2, 4.0);
  g.updateMatrixWorld(true);
  const baseW = new T.Vector3(0, 0, 0).applyMatrix4(g.matrixWorld);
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
  const fuseGroundY = computeWorldTerrainHeight(fuseX, fuseZ);
  const fuseCrate = new T.Mesh(new T.BoxGeometry(0.62, 0.44, 0.62), mats.expWoodMat);
  fuseCrate.position.set(fuseX, fuseGroundY + 0.20, fuseZ);
  sectorGrp.add(fuseCrate);
  const fuseMesh = new T.Mesh(
    new T.BoxGeometry(0.28, 0.24, 0.18),
    new T.MeshStandardMaterial({ color: 0xeab308, emissive: 0xa16207, emissiveIntensity: 0.42, roughness: 0.45 })
  );
  fuseMesh.position.set(fuseX, fuseGroundY + 0.54, fuseZ);
  sectorGrp.add(fuseMesh);
  const fuseAura = api.createItemAura({ radius: 0.44, height: 1.32 });
  fuseAura.position.set(fuseX, fuseGroundY + 0.425, fuseZ);
  sectorGrp.add(fuseAura);
  if (story.hasTowerFuse) { fuseMesh.visible = false; fuseAura.visible = false; }

  activeSectorInteractables.push(
    {
      id: 'take-menara-fuse',
      label: '⚡ Ambil Sekring Utama Menara Pandang',
      x: fuseX, z: fuseZ, radius: 3.4,
      canInteract: () => !getStory().hasTowerFuse,
      onInteract: () => {
        const s = getStory();
        s.hasTowerFuse = true;
        fuseMesh.visible = false;
        fuseAura.visible = false;
        sound.playUnlock();
        showSubtitle('Pengemudi', '"Sekring Utama Menara Pandang! Sekarang bawa ke Panel Kaki Menara Pandang untuk menyalakan suar!"', null, 4.6);
        updateStoryUI();
      }
    },
    {
      id: 'activate-menara-beacon',
      label: () => getStory().hasTowerFuse ? '🔦 Pasang Sekring & Nyalakan Suar Menara' : '🔌 Panel Menara Mati (Cari Sekring di Ruko Selatan)',
      x: a.x, z: a.z, radius: 5.5,
      canInteract: () => !getStory().towerBeaconLit,
      onInteract: () => {
        const s = getStory();
        if (!s.hasTowerFuse) {
          sound.playNoiseTrap(false);
          showSubtitle('Pengemudi', '"Panel listrik Menara Pandang ini kehilangan sekringnya. Aku harus mencarinya di sekitar pertokoan kota di selatan!"', null, 4.8);
          return;
        }
        s.towerBeaconLit = true;
        s.sanity = Math.min(100, s.sanity + 25);
        beaconMat.color.setHex(0xfef08a);
        registerWarmLight(a.x, a.y + tH, a.z, 0xfef08a, 2.2, 55);
        sound.playCheckpointChime();
        showToast('Suar Menara Pandang Menyala Terang! (+25% Fokus)');
        showSubtitle('Suar Menara Aktif', '"Cahaya suar menyala menembus kabut lembah selatan! Jalan raya kota & arah jalur barat menuju Pabrik Kayu kini jauh lebih jelas."', null, 5.2);
        updateStoryUI();
      }
    }
  );
}
