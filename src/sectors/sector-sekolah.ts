import type * as THREE from 'three';
import type { SectorApi } from '../types/sector';
import { buildIndischeWoonhuis } from '../assets/buildings/indische-woonhuis';
import { buildSekolahKolonialCompound } from '../assets/buildings/sekolah-kolonial';

/**
 * Sektor 7 — Stage 7: Kompleks Sekolah Kolonial (SMA Hindia 1938)
 * Refactored cleanly to mount modular 52x36m Sekolah Kolonial asset + surrounding compound
 * and 20x26m Indische Woonhuis while preserving mission & stealth gameplay hooks.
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
    triggerAmbush,
    setIndoorHooks,
    activeSectorInteractables,
    expPt,
    mats,
    getStory,
    sound,
    showToast,
    showSubtitle,
    updateStoryUI,
    openDocumentModal
  } = api;

  const story = getStory();
  const frames = BRANCH_ROADS[8].frames;

  // 1. Campus Road Streetlamps
  buildStreetLampRow(sectorGrp, frames, 0.18, 0.82, 14, 0);

  // 2. Standalone 20x26m Indische Woonhuis opposite School entrance
  {
    const hf = frames[Math.floor(0.49 * (frames.length - 1))];
    const hx = hf.x + hf.rx * (hf.halfW + 18.5);
    const hz = hf.z + hf.rz * (hf.halfW + 18.5);
    const hRot = Math.atan2(hf.x - hx, hf.z - hz);
    buildIndischeWoonhuis(api, sectorGrp, hx, hz, hRot, {
      signLabel: 'INDISCHE WOONHUIS (1926)',
      hideLabel: 'Dalam Indische Woonhuis',
      lit: true
    });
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

  // 3. Two Surrounding Colonial Teacher Houses along campus road
  for (const cfg of [
    { u: 0.23, side: -1, label: 'RUMAH DINAS GURU' },
    { u: 0.78, side: -1, label: 'PERUMAHAN KEPSEK' }
  ]) {
    const f = frames[Math.floor(cfg.u * (frames.length - 1))];
    const hx = f.x + f.rx * (f.halfW + 20.5) * cfg.side;
    const hz = f.z + f.rz * (f.halfW + 20.5) * cfg.side;
    const rot = f.heading + (cfg.side > 0 ? -Math.PI / 2 : Math.PI / 2);
    buildColonialHouse(sectorGrp, hx, hz, rot, {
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

  setIndoorHooks({
    evalFloorY: school.evalFloorY,
    resolveProps: school.resolveProps,
    update: school.updatePropsAndMood
  });

  // 5. Explore Zone & AI Patrol Points across Courtyard Depan, Central Aula, Halaman Belakang Beringin & North Service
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

  // 6. Stage 7 School Mission Interactables (Key on Piket Desk + Archive in Ruang TU + Rear Landmarks)
  const keySpot = school.spots.keyDesk;
  const tuSpot = school.spots.tuArchive;
  const wellSpot = school.spots.oldWell;
  const backGateSpot = school.spots.backGate;
  let inspectedWell = false;
  activeSectorInteractables.push(
    {
      id: 'take-school-key',
      label: '🔑 Ambil Kunci Ruang Tata Usaha Sekolah (Ruang Piket)',
      x: keySpot.x,
      z: keySpot.z,
      radius: 3.8,
      canInteract: () => !getStory().hasSchoolKey,
      onInteract: () => {
        const s = getStory();
        s.hasSchoolKey = true;
        keyRoot.visible = false;
        sound.playUnlock();
        showSubtitle('Pengemudi', '"Kunci Ruang Tata Usaha SMA Kolonial! Sekarang cari Ruang Tata Usaha (TU) di bangunan tengah."', null, 4.8);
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
        s.sanity = Math.min(100, s.sanity + 25);
        sound.playCheckpointChime();
        showToast('Arsip Sekolah Kolonial Terbuka! (+25% Fokus)');
        updateStoryUI();
        if (openDocumentModal) {
          openDocumentModal({
            id: 'doc-arsip-sekolah',
            title: 'Buku Induk SMA Kolonial 1938',
            source: 'Ruang Tata Usaha Sekolah Tua',
            style: 'printed',
            header: 'BUKU INDUK & BERITA ACARA 1938',
            subHeader: 'Hogere Burgerschool • Arsip Tata Usaha',
            lines: [
              'DAFTAR PENELUSUR TERAKHIR : [[RAKA PRATAMA]]',
              'TEMUAN : Peta lorong bawah kabut terhubung hingga Dermaga & Mobil Tua.',
              'PERINGATAN KEPALA SEKOLAH : "Jangan pernah membiarkan lorong ini dibuka malam hari."',
              'LANGKAH BERIKUT : Segera bawa semua bukti kembali ke Warung / Gerbang Awal!'
            ],
            stamp: 'RAHASIA 1938',
            footerNote: 'Lembar buku induk cetak arsip SMA Kolonial.',
            targetX: tuSpot.x,
            targetY: tuSpot.y + 1.2,
            targetZ: tuSpot.z,
            onAfterClose: () => {
              showSubtitle('Catatan Buku Induk 1938', '"Tertulis nama siswa terakhir dan peta lorong kabut... Tiba-tiba terdengar suara langkah berat mendekat di koridor lengkung!!"', null, 5.6);
              triggerAmbush(true);
            }
          });
        }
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
      label: '🚪 Periksa Pintu Gerbang Belakang Sekolah',
      x: backGateSpot.x,
      z: backGateSpot.z,
      radius: 3.8,
      canInteract: () => true,
      onInteract: () => {
        showSubtitle('Pintu Gerbang Belakang', '"Gerbang besi di pagar bata utara ini setengah terbuka — bisa dipakai sebagai jalur kabur jika dikepung di koridor."', null, 4.4);
      }
    }
  );
}
