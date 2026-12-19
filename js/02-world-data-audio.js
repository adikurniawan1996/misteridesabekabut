'use strict';

// =========================================================================
// 2. CLOSED-LOOP WINDING SCENIC CIRCUIT SPLINE, WARUNG & HORROR STORY
// =========================================================================
const CIRCUIT_WAYPOINTS = [
  // Zone 0: Jalan Pohon Rindang (berkelok-kelok sejak awal rute!)
  new THREE.Vector3(-240,  1.0,  520),
  new THREE.Vector3( -90,  1.8,  415),
  new THREE.Vector3(  65,  2.4,  545),
  new THREE.Vector3( 235,  3.2,  405),
  new THREE.Vector3( 410,  4.4,  480),
  new THREE.Vector3( 530,  5.5,  310),
  // Zone 1: Lembah Padang Rumput (kelokan bukit & lembah timur)
  new THREE.Vector3( 445,  8.0,  160),
  new THREE.Vector3( 620,  9.5,   20),
  new THREE.Vector3( 475,  6.5, -140),
  new THREE.Vector3( 625,  9.0, -290),
  new THREE.Vector3( 475,  5.8, -445),
  new THREE.Vector3( 285,  2.8, -545),
  // Zone 2: Danau & Jembatan Hutan (lake shore & wooden bridge)
  new THREE.Vector3(  95,  0.6, -505),
  new THREE.Vector3( -65,  2.6, -420),
  new THREE.Vector3(-230,  2.8, -405),
  new THREE.Vector3(-395,  3.5, -470),
  // Zone 3: Jurang Tebing Sempit (narrow winding cliff-edge & ravine S-curves)
  new THREE.Vector3(-565, 14.0, -415),
  new THREE.Vector3(-480, 18.5, -285),
  new THREE.Vector3(-625, 23.0, -175),
  new THREE.Vector3(-515, 26.5,  -55),
  new THREE.Vector3(-645, 24.0,   65),
  // Zone 4: Pegunungan Pinus (winding pine switchbacks back to start)
  new THREE.Vector3(-555, 19.5,  210),
  new THREE.Vector3(-615, 14.5,  345),
  new THREE.Vector3(-475, 10.0,  430),
  new THREE.Vector3(-375,  4.5,  490)
];

const routeCurve = new THREE.CatmullRomCurve3(CIRCUIT_WAYPOINTS, true, 'catmullrom', 0.45);
const ROUTE_LENGTH_M = routeCurve.getLength();
const ROAD_SAMPLES = 3200;
const roadFrames = new Array(ROAD_SAMPLES);

const LAKE_CENTER_X = -150;
const LAKE_CENTER_Z = -412;
const LAKE_WATER_Y = -1.65;

const ZONES = [
  { id: 0, name: 'Jalan Pohon Rindang', tStart: 0.00, tEnd: 0.24, spawnT: 0.015, color: '#4ade80', desc: 'Hutan berkelok & Warung Mbah Sari' },
  { id: 1, name: 'Lembah Padang Rumput', tStart: 0.24, tEnd: 0.46, spawnT: 0.27, color: '#a3e635', desc: 'Perbukitan berkelok & jejak pertama' },
  { id: 2, name: 'Danau & Jembatan Hutan', tStart: 0.46, tEnd: 0.65, spawnT: 0.48, color: '#38bdf8', desc: 'Danau berkabut & jembatan tua' },
  { id: 3, name: 'Jurang Tebing Sempit', tStart: 0.65, tEnd: 0.83, spawnT: 0.66, color: '#fb7185', desc: 'Jalan sempit berkelok di tepi tebing & jurang' },
  { id: 4, name: 'Pegunungan Pinus', tStart: 0.83, tEnd: 1.00, spawnT: 0.87, color: '#fbbf24', desc: 'Tanjakan hutan pinus berhantu & tikungan' }
];

const CHECKPOINTS = [
  { id: 0, t: 0.015, label: 'Gerbang Hutan Awal' },
  { id: 1, t: 0.145, label: 'Warung Mbah Sari' },
  { id: 2, t: 0.290, label: 'Kelokan Lembah Timur' },
  { id: 3, t: 0.465, label: 'Tepi Danau Kabut' },
  { id: 4, t: 0.560, label: 'Jembatan Danau' },
  { id: 5, t: 0.660, label: 'Gerbang Tebing Jurang' },
  { id: 6, t: 0.755, label: 'Kelokan Jurang Sempit' },
  { id: 7, t: 0.875, label: 'Puncak Hutan Pinus' }
];

function getZoneAtT(t) {
  const wt = ((t % 1) + 1) % 1;
  for (let i = 0; i < ZONES.length; i++) {
    if (wt >= ZONES[i].tStart && wt < ZONES[i].tEnd) return ZONES[i];
  }
  return ZONES[0];
}

function smoothstep01(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
function wrapAngle(a) {
  return Number.isFinite(a) ? Math.atan2(Math.sin(a), Math.cos(a)) : 0;
}

for (let i = 0; i < ROAD_SAMPLES; i++) {
  const t = i / ROAD_SAMPLES;
  const pt = routeCurve.getPointAt(t);
  const tan = routeCurve.getTangentAt(t);
  const xzLen = Math.hypot(tan.x, tan.z) || 1;
  const rx = -tan.z / xzLen;
  const rz = tan.x / xzLen;
  const heading = Math.atan2(-tan.x, -tan.z);
  const lakeDist = Math.hypot((pt.x - LAKE_CENTER_X) / 1.25, pt.z - LAKE_CENTER_Z);
  const isBridge = t >= 0.47 && t <= 0.63 && lakeDist < 108;
  const cliffBlend = smoothstep01(0.645, 0.675, t) * (1 - smoothstep01(0.805, 0.835, t));
  const halfW = 4.65 - cliffBlend * 0.80;
  roadFrames[i] = {
    idx: i, t, x: pt.x, y: pt.y, z: pt.z,
    tx: tan.x, ty: tan.y, tz: tan.z,
    rx, rz, heading, isBridge,
    cliffBlend, halfW,
    zone: getZoneAtT(t).id
  };
}

for (let i = 0; i < ROAD_SAMPLES; i++) {
  const prev = roadFrames[(i - 6 + ROAD_SAMPLES) % ROAD_SAMPLES];
  const next = roadFrames[(i + 6) % ROAD_SAMPLES];
  roadFrames[i].curv = Math.abs(wrapAngle(next.heading - prev.heading));
}

const GRID_MIN = -1550, GRID_MAX = 1550, GRID_CELL = 24;
const GRID_DIM = Math.ceil((GRID_MAX - GRID_MIN) / GRID_CELL);
const roadGrid = new Array(GRID_DIM * GRID_DIM).fill(null).map(() => []);

for (let i = 0; i < ROAD_SAMPLES; i++) {
  const f = roadFrames[i];
  const gx = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((f.x - GRID_MIN) / GRID_CELL)));
  const gz = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((f.z - GRID_MIN) / GRID_CELL)));
  roadGrid[gz * GRID_DIM + gx].push(f);
}

// Center Branching Forest Roads + 5 Major Outer Highways (~15 km interconnected road network!)
const naturalRollingH = (wx, wz) => fbm2D(wx * 0.0032 + 10, wz * 0.0032 + 10, 4) * 18 - 5 + Math.sin(wx * 0.012) * Math.cos(wz * 0.012) * 2.4;
const HUB_CEN_X = 0, HUB_CEN_Z = 15;
const HUB_CEN_Y = Math.max(2.2, naturalRollingH(HUB_CEN_X, HUB_CEN_Z));
const HUB_NORTH_X = 55, HUB_NORTH_Z = -195;
const HUB_NORTH_Y = Math.max(2.2, naturalRollingH(HUB_NORTH_X, HUB_NORTH_Z));
const SWAMP_CENTER_X = 45, SWAMP_CENTER_Z = -945, SWAMP_WATER_Y = -0.90;

const branchPoint = (wx, wz, minY = 1.8) => new THREE.Vector3(wx, Math.max(minY, naturalRollingH(wx, wz)), wz);
const mainPtAtT = (tVal) => {
  const rf = roadFrames[Math.floor((((tVal % 1) + 1) % 1) * ROAD_SAMPLES)];
  return new THREE.Vector3(rf.x, rf.y, rf.z);
};

const BRANCH_SPECS = [
  {
    id: 0,
    name: 'Jalur Pintas Selatan–Utara',
    bSecBase: 0,
    samples: 480,
    halfW: 4.30,
    color: '#2dd4bf',
    points: [
      mainPtAtT(0.045),
      branchPoint(18, 240),
      new THREE.Vector3(HUB_CEN_X, HUB_CEN_Y, HUB_CEN_Z),
      new THREE.Vector3(HUB_NORTH_X, HUB_NORTH_Y, HUB_NORTH_Z),
      branchPoint(145, -365),
      mainPtAtT(0.452)
    ],
    junctions: [
      { tMain: 0.045, top: 'SIMPANG TENGAH', sub: '⇄ Danau & Pinus (Pintasan)' },
      { tMain: 0.452, top: 'SIMPANG DANAU TIMUR', sub: '⇄ Jalan Pintas Hutan Tengah' }
    ]
  },
  {
    id: 1,
    name: 'Jalur Tengah Barat–Timur',
    bSecBase: 4,
    samples: 520,
    halfW: 4.30,
    color: '#f59e0b',
    points: [
      mainPtAtT(0.255),
      branchPoint(260, 88),
      new THREE.Vector3(HUB_CEN_X, HUB_CEN_Y, HUB_CEN_Z),
      branchPoint(-225, 115),
      branchPoint(-395, 255),
      mainPtAtT(0.945)
    ],
    junctions: [
      { tMain: 0.255, top: 'SIMPANG LEMBAH', sub: '⇄ Hutan Tengah & Pasar Malam' },
      { tMain: 0.945, top: 'SIMPANG PINUS', sub: '⇄ Hutan Tengah & Lembah' }
    ]
  },
  {
    id: 2,
    name: 'Cabang Lembah Timur Laut',
    bSecBase: 8,
    samples: 300,
    halfW: 4.30,
    color: '#38bdf8',
    points: [
      new THREE.Vector3(HUB_NORTH_X, HUB_NORTH_Y, HUB_NORTH_Z),
      branchPoint(265, -245),
      branchPoint(425, -325),
      mainPtAtT(0.395)
    ],
    junctions: [
      { tMain: 0.395, top: 'SIMPANG UTARA', sub: '⇄ Simpang Tengah Hutan' }
    ]
  },
  {
    id: 3,
    name: 'Jalan Raya Pasar Malam & Kebun Teh',
    bSecBase: 12,
    samples: 620,
    halfW: 4.85,
    color: '#fb7185',
    isOuterHighway: true,
    points: [
      mainPtAtT(0.145),
      branchPoint(510, 620),
      branchPoint(880, 745),
      branchPoint(1105, 510),
      branchPoint(985, 195),
      branchPoint(720, 120),
      mainPtAtT(0.255)
    ],
    junctions: [
      { tMain: 0.145, top: 'JALUR PASAR MALAM', sub: '→ Pasar Desa & Bukit Teh Selatan' }
    ]
  },
  {
    id: 4,
    name: 'Jalur Terowongan & Gardu Timur',
    bSecBase: 16,
    samples: 620,
    halfW: 4.85,
    color: '#60a5fa',
    isOuterHighway: true,
    points: [
      mainPtAtT(0.345),
      branchPoint(785, -135),
      new THREE.Vector3(1070, 5.8, -325),
      new THREE.Vector3(1140, 6.2, -555),
      new THREE.Vector3(1035, 6.0, -830),
      branchPoint(760, -760),
      mainPtAtT(0.452)
    ],
    junctions: [
      { tMain: 0.345, top: 'TOL TEROWONGAN TIMUR', sub: '→ Terowongan Batu & Gardu Listrik' }
    ]
  },
  {
    id: 5,
    name: 'Jalan Rawa & Kuburan Keramat Utara',
    bSecBase: 20,
    samples: 660,
    halfW: 4.50,
    color: '#2dd4bf',
    isOuterHighway: true,
    swampRange: [0.16, 0.38],
    points: [
      mainPtAtT(0.505),
      branchPoint(215, -735, 0.9),
      new THREE.Vector3(45, 0.95, -945),
      branchPoint(-210, -1105, 2.2),
      branchPoint(-580, -980),
      branchPoint(-520, -685),
      mainPtAtT(0.635)
    ],
    junctions: [
      { tMain: 0.505, top: 'JALUR RAWA & MAKAM', sub: '→ Jembatan Rawa & Kuburan Keramat' },
      { tMain: 0.635, top: 'SIMPANG DANAU BARAT', sub: '⇄ Kuburan Keramat & Rawa Utara' }
    ]
  },
  {
    id: 6,
    name: 'Jalur Industri Pabrik Kayu Barat',
    bSecBase: 24,
    samples: 600,
    halfW: 4.85,
    color: '#f97316',
    isOuterHighway: true,
    points: [
      mainPtAtT(0.648),
      branchPoint(-760, -445),
      branchPoint(-1080, -210),
      branchPoint(-1135, 130),
      branchPoint(-885, 375),
      mainPtAtT(0.905)
    ],
    junctions: [
      { tMain: 0.648, top: 'JALUR PABRIK BARAT', sub: '→ Pabrik Pengolahan Kayu Tua' },
      { tMain: 0.905, top: 'SIMPANG PABRIK PINUS', sub: '⇄ Jalur Industri Kayu Barat' }
    ]
  },
  {
    id: 7,
    name: 'Lingkar Menara Pandang Selatan',
    bSecBase: 28,
    samples: 580,
    halfW: 4.75,
    color: '#a3e635',
    isOuterHighway: true,
    points: [
      mainPtAtT(0.955),
      branchPoint(-645, 725),
      branchPoint(-535, 1020),
      branchPoint(-165, 955),
      branchPoint(-85, 675),
      mainPtAtT(0.045)
    ],
    junctions: [
      { tMain: 0.955, top: 'LINGKAR MENARA PANDANG', sub: '→ Menara Pandang Lembah Selatan' }
    ]
  }
];

const BRANCH_ROADS = [];
const allBranchFrames = [];
BRANCH_SPECS.forEach((spec) => {
  const curve = new THREE.CatmullRomCurve3(spec.points, false, 'catmullrom', 0.48);
  const length = curve.getLength();
  const bFrames = new Array(spec.samples);
  let arcLen = 0, prevPt = null;
  for (let i = 0; i < spec.samples; i++) {
    const u = i / (spec.samples - 1);
    const pt = curve.getPointAt(u);
    const tan = curve.getTangentAt(u);
    if (prevPt) arcLen += Math.hypot(pt.x - prevPt.x, pt.z - prevPt.z);
    prevPt = pt;
    const xzLen = Math.hypot(tan.x, tan.z) || 1;
    const rx = -tan.z / xzLen;
    const rz = tan.x / xzLen;
    const heading = Math.atan2(-tan.x, -tan.z);

    // Map nearest main road index for HUD fallback / progress metrics
    let mainIdx = 0, bestSq = Infinity;
    for (let m = 0; m < ROAD_SAMPLES; m += 8) {
      const rf = roadFrames[m];
      const dsq = (pt.x - rf.x) * (pt.x - rf.x) + (pt.z - rf.z) * (pt.z - rf.z);
      if (dsq < bestSq) { bestSq = dsq; mainIdx = m; }
    }
    const bSec = spec.bSecBase + Math.min(3, Math.floor(u * 4));
    const inSwampBridge = !!(spec.swampRange && u >= spec.swampRange[0] && u <= spec.swampRange[1]);
    bFrames[i] = {
      isBranch: true,
      branchId: spec.id,
      branchName: spec.name,
      isOuterHighway: !!spec.isOuterHighway,
      idx: i,
      mainIdx,
      t: roadFrames[mainIdx].t,
      u,
      arcLen,
      bSec,
      x: pt.x, y: pt.y, z: pt.z,
      tx: tan.x, ty: tan.y, tz: tan.z,
      rx, rz, heading,
      isBridge: inSwampBridge,
      isSwampBridge: inSwampBridge,
      cliffBlend: 0,
      halfW: spec.halfW || 4.30,
      zone: roadFrames[mainIdx].zone,
      curv: 0
    };
  }
  for (let i = 0; i < spec.samples; i++) {
    const prev = bFrames[Math.max(0, i - 4)];
    const next = bFrames[Math.min(spec.samples - 1, i + 4)];
    bFrames[i].curv = Math.abs(wrapAngle(next.heading - prev.heading));
    const f = bFrames[i];
    const gx = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((f.x - GRID_MIN) / GRID_CELL)));
    const gz = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((f.z - GRID_MIN) / GRID_CELL)));
    roadGrid[gz * GRID_DIM + gx].push(f);
    allBranchFrames.push(f);
  }
  BRANCH_ROADS.push({ id: spec.id, name: spec.name, color: spec.color, length, frames: bFrames, junctions: spec.junctions });
});

function queryNearestRoad(wx, wz) {
  const gx = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((wx - GRID_MIN) / GRID_CELL)));
  const gz = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((wz - GRID_MIN) / GRID_CELL)));
  let bestFrame = null, bestDistSq = Infinity;
  for (let dz = -2; dz <= 2; dz++) {
    const nz = gz + dz;
    if (nz < 0 || nz >= GRID_DIM) continue;
    for (let dx = -2; dx <= 2; dx++) {
      const nx = gx + dx;
      if (nx < 0 || nx >= GRID_DIM) continue;
      const list = roadGrid[nz * GRID_DIM + nx];
      for (let k = 0; k < list.length; k++) {
        const f = list[k];
        const dsq = (wx - f.x) * (wx - f.x) + (wz - f.z) * (wz - f.z);
        if (dsq < bestDistSq) { bestDistSq = dsq; bestFrame = f; }
      }
    }
  }
  return { frame: bestFrame, dist: Math.sqrt(bestDistSq) };
}

const WARUNG_FRAME = roadFrames[Math.floor(0.145 * ROAD_SAMPLES)];
const WARUNG_POS = {
  x: WARUNG_FRAME.x + WARUNG_FRAME.rx * (WARUNG_FRAME.halfW + 4.4),
  y: WARUNG_FRAME.y,
  z: WARUNG_FRAME.z + WARUNG_FRAME.rz * (WARUNG_FRAME.halfW + 4.4),
  heading: WARUNG_FRAME.heading
};
const isNearWarungArea = (px, pz) => Math.hypot(px - WARUNG_POS.x, pz - WARUNG_POS.z) < 13.5;

// Off-Road Exploration Anchors (4 Horror Mystery Zones + 3 Central Inhabited Villages)
function makeExploreAnchor(id, t, latSign, latDist, clearRad, name) {
  const f = roadFrames[Math.floor(t * ROAD_SAMPLES) % ROAD_SAMPLES];
  let sign = latSign;
  if (latSign === 'lake') {
    const dot = (LAKE_CENTER_X - f.x) * f.rx + (LAKE_CENTER_Z - f.z) * f.rz;
    sign = dot >= 0 ? 1 : -1;
  }
  const dist = f.halfW + latDist;
  return {
    id,
    t,
    name,
    roadX: f.x,
    roadY: f.y,
    roadZ: f.z,
    rx: f.rx * sign,
    rz: f.rz * sign,
    heading: f.heading,
    sign,
    x: f.x + f.rx * sign * dist,
    y: f.y,
    z: f.z + f.rz * sign * dist,
    clearRad
  };
}

function makeBranchAnchor(id, branchIdx, u, latSign, latDist, clearRad, name) {
  const bfList = BRANCH_ROADS[branchIdx].frames;
  const f = bfList[Math.min(bfList.length - 1, Math.max(0, Math.floor(u * (bfList.length - 1))))];
  const dist = f.halfW + latDist;
  return {
    id,
    t: f.t,
    isBranchAnchor: true,
    name,
    roadX: f.x,
    roadY: f.y,
    roadZ: f.z,
    rx: f.rx * latSign,
    rz: f.rz * latSign,
    heading: f.heading,
    sign: latSign,
    x: f.x + f.rx * latSign * dist,
    y: f.y,
    z: f.z + f.rz * latSign * dist,
    clearRad
  };
}

const EXPLORE_ANCHORS = {
  pondok: makeExploreAnchor('pondok', 0.088, -1, 22.0, 18.0, 'Pondok Pembalak Hutan'),
  village: makeExploreAnchor('village', 0.345, 1, 42.0, 44.0, 'Perkampungan Tua Terbengkalai'),
  pier: makeExploreAnchor('pier', 0.556, 'lake', 4.6, 10.5, 'Dermaga Tua Danau Kabut'),
  rakaCar: makeExploreAnchor('rakaCar', 0.905, 1, 14.5, 13.5, 'Mobil Raka Terbengkalai'),
  villageSouth: makeBranchAnchor('villageSouth', 0, 0.24, 1, 36.0, 32.0, 'Dusun Lembah Selatan'),
  villageMid: makeBranchAnchor('villageMid', 1, 0.65, -1, 36.0, 34.0, 'Kampung Tengah Kabut'),
  villageNorth: makeBranchAnchor('villageNorth', 2, 0.45, 1, 36.0, 32.0, 'Dusun Simpang Utara'),
  pasarMalam: makeBranchAnchor('pasarMalam', 3, 0.42, 1, 22.0, 24.0, 'Pasar Malam Desa Berkabut'),
  teaEstate: makeBranchAnchor('teaEstate', 3, 0.72, -1, 18.0, 22.0, 'Perkebunan Teh Berteras'),
  garduTimur: makeBranchAnchor('garduTimur', 4, 0.72, 1, 14.0, 16.0, 'Gardu Listrik & Bukit Timur'),
  kiosBensinEceran: makeBranchAnchor('kiosBensinEceran', 5, 0.425, 1, 10.5, 13.0, 'Kios Bensin Eceran Pak Mamat'),
  bangunanKosongMakam: makeBranchAnchor('bangunanKosongMakam', 5, 0.485, 1, 24.5, 32.0, 'Dusun Kosong Pra-Makam'),
  kuburanKeramat: makeBranchAnchor('kuburanKeramat', 5, 0.56, 1, 39.0, 48.0, 'Kompleks Kuburan Keramat'),
  pabrikKayu: makeBranchAnchor('pabrikKayu', 6, 0.58, 1, 24.0, 26.0, 'Pabrik Kayu Tua Barat'),
  menaraPandang: makeBranchAnchor('menaraPandang', 7, 0.48, -1, 16.0, 18.0, 'Menara Pandang Lembah Selatan')
};
const EXPLORE_ANCHOR_LIST = Object.values(EXPLORE_ANCHORS);

// Lone Forest NPC Camps + 6 Gas Stations (Pom Bensin) + 6 Safe Sanctuary Musholas
const campHendraAnchor = makeBranchAnchor('campHendra', 0, 0.80, -1, 10.5, 8.5, 'Pos Tepi Danau Pak Hendra');
const LONE_CAMPS = [
  { id: 'mangUjang', name: 'Api Unggun Mang Ujang', x: HUB_CEN_X - 16.5, z: HUB_CEN_Z - 6.5, clearRad: 8.5 },
  { id: 'pakHendra', name: 'Pos Tepi Danau Pak Hendra', x: campHendraAnchor.x, z: campHendraAnchor.z, clearRad: 8.5 }
];
const GAS_STATIONS = [
  makeBranchAnchor('pomTengah', 1, 0.22, -1, 11.2, 11.5, 'Pom Mini Simpang Tengah'),
  makeExploreAnchor('pomPinus', 0.852, 1, 11.5, 11.5, 'SPBU Pegunungan Pinus'),
  makeExploreAnchor('pomLembah', 0.422, 1, 11.5, 11.5, 'SPBU Lembah Timur'),
  makeExploreAnchor('pomDanau', 0.642, 1, 11.5, 11.5, 'Pom Mini Tepi Danau Barat'),
  makeBranchAnchor('pomPasar', 3, 0.24, -1, 11.5, 11.5, 'SPBU Pasar Selatan'),
  makeBranchAnchor('pomPabrik', 6, 0.30, -1, 11.5, 11.5, 'Pom Mini Lintas Barat')
];
const MUSHOLA_LIST = [
  makeExploreAnchor('musholaHidayah', 0.215, -1, 10.5, 11.5, 'Mushola Al-Hidayah'),
  makeExploreAnchor('musholaNurulIman', 0.525, -1, 10.5, 11.5, 'Mushola Nurul Iman'),
  makeExploreAnchor('musholaAsSalam', 0.968, 1, 10.5, 11.5, 'Mushola As-Salam'),
  makeBranchAnchor('musholaAtTaqwa', 0, 0.56, -1, 10.5, 11.5, 'Mushola At-Taqwa'),
  makeBranchAnchor('musholaBaitulJannah', 5, 0.44, -1, 10.5, 11.5, 'Mushola Baitul Jannah'),
  makeBranchAnchor('musholaAlIkhlas', 3, 0.52, -1, 10.5, 11.5, 'Mushola Al-Ikhlas Pasar')
];

function distToSegmentXZ(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const lenSq = vx * vx + vz * vz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq));
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
}

function isNearExploreZone(px, pz) {
  for (let i = 0; i < EXPLORE_ANCHOR_LIST.length; i++) {
    const a = EXPLORE_ANCHOR_LIST[i];
    if (Math.hypot(px - a.x, pz - a.z) < a.clearRad) return true;
    if (a.id !== 'pier' && distToSegmentXZ(px, pz, a.roadX, a.roadZ, a.x, a.z) < 7.5) return true;
  }
  for (let i = 0; i < GAS_STATIONS.length; i++) {
    const gs = GAS_STATIONS[i];
    if (Math.hypot(px - gs.x, pz - gs.z) < gs.clearRad + 2.5) return true;
  }
  for (let i = 0; i < MUSHOLA_LIST.length; i++) {
    const ms = MUSHOLA_LIST[i];
    if (Math.hypot(px - ms.x, pz - ms.z) < ms.clearRad + 2.5) return true;
    if (distToSegmentXZ(px, pz, ms.roadX, ms.roadZ, ms.x, ms.z) < 6.8) return true;
  }
  for (let i = 0; i < LONE_CAMPS.length; i++) {
    if (Math.hypot(px - LONE_CAMPS[i].x, pz - LONE_CAMPS[i].z) < LONE_CAMPS[i].clearRad) return true;
  }
  return false;
}

function computeWorldTerrainHeight(wx, wz) {
  const warungDist = Math.hypot(wx - WARUNG_POS.x, wz - WARUNG_POS.z);
  const distFromCenter = Math.hypot(wx, wz);
  const rolling = fbm2D(wx * 0.0032 + 10, wz * 0.0032 + 10, 4) * 18 - 5 + Math.sin(wx * 0.012) * Math.cos(wz * 0.012) * 2.4;
  const outerRim = distFromCenter > 1340 ? Math.pow((distFromCenter - 1340) / 160, 1.45) * 38 : 0;
  const lakeDist = Math.hypot((wx - LAKE_CENTER_X) / 1.25, wz - LAKE_CENTER_Z);
  const lakeDepth = lakeDist < 125 ? (1 - Math.pow(lakeDist / 125, 2)) * 7.8 : 0;
  const swampDist = Math.hypot((wx - SWAMP_CENTER_X) / 1.45, wz - SWAMP_CENTER_Z);
  const swampDepth = swampDist < 165 ? (1 - Math.pow(swampDist / 165, 2)) * 2.15 : 0;
  const natY = Math.max(swampDist < 165 ? SWAMP_WATER_Y - 1.15 : -20, rolling + outerRim - lakeDepth - swampDepth);
  if (warungDist < 12) return WARUNG_POS.y - 0.16;

  for (let i = 0; i < GAS_STATIONS.length; i++) {
    const gs = GAS_STATIONS[i];
    if (Math.hypot(wx - gs.x, wz - gs.z) < gs.clearRad - 2.0) return gs.y - 0.16;
  }
  for (let i = 0; i < MUSHOLA_LIST.length; i++) {
    const ms = MUSHOLA_LIST[i];
    if (Math.hypot(wx - ms.x, wz - ms.z) < ms.clearRad - 2.0) return ms.y - 0.16;
  }

  // Flatten wide clearings & continuous access paths for off-road exploration zones
  for (let i = 0; i < EXPLORE_ANCHOR_LIST.length; i++) {
    const a = EXPLORE_ANCHOR_LIST[i];
    if (a.id === 'pier') continue;
    const dA = Math.hypot(wx - a.x, wz - a.z);
    if (dA < a.clearRad - 3) return a.y - 0.18;
    if (distToSegmentXZ(wx, wz, a.roadX, a.roadZ, a.x, a.z) < 6.8) return a.y - 0.20;
  }

  const near = queryNearestRoad(wx, wz);
  if (near.frame) {
    const f = near.frame;
    if (f.isSwampBridge) return Math.min(natY, SWAMP_WATER_Y - 0.95);
    if (f.isBridge) return Math.min(natY, LAKE_WATER_Y - 2.6);
    const edge = f.halfW + 0.85;
    if (near.dist <= edge) return f.y - 0.28;

    if (f.cliffBlend > 0.01) {
      const signedPerp = (wx - f.x) * f.rx + (wz - f.z) * f.rz;
      const crag = fbm2D(wx * 0.045, wz * 0.045, 3) * 5.5;
      let cliffY = f.y - 0.55;
      const innerApron = f.halfW + 10.5;
      if (signedPerp < -innerApron) {
        const inDist = -signedPerp - innerApron;
        cliffY = f.y + Math.min(34, inDist * 1.32 + (inDist > 2 ? crag : 0));
      } else if (signedPerp < edge) {
        // Keep coarse green terrain safely tucked beneath road & rocky cliff ribbon
        cliffY = f.y - 0.65;
      } else {
        const outDist = signedPerp - edge;
        cliffY = f.y - Math.min(34, outDist * 1.48) + crag * 0.28;
      }
      const outDistAny = Math.max(0, Math.abs(signedPerp) - edge);
      const farBlend = smoothstep01(34, 62, near.dist);
      const cliffTarget = cliffY * (1 - farBlend) + natY * farBlend;
      const normT = Math.min(1, outDistAny / 21.0);
      const normS = normT * normT * (3 - 2 * normT);
      const normTarget = (f.y - 0.28) * (1 - normS) + natY * normS;
      return normTarget * (1 - f.cliffBlend) + cliffTarget * f.cliffBlend;
    }

    if (near.dist < 26) {
      const t = (near.dist - edge) / Math.max(1, 26 - edge);
      const s = t * t * (3 - 2 * t);
      return (f.y - 0.28) * (1 - s) + natY * s;
    }
  }
  return natY;
}

// =========================================================================
// 3. WEB AUDIO ENGINE
// =========================================================================
class SoundEngine {
  constructor() {
    this.ctx = null; this.enabled = true; this.started = false;
    this.masterGain = null; this.oscSub = null; this.osc1 = null; this.osc2 = null; this.osc3 = null;
    this.engineGain = null; this.engineFilter = null; this.engineFilter2 = null;
    this.noiseGain = null; this.noiseFilter = null; this.screechGain = null;
    this.rainGain = null; this.staticGain = null;
  }
  init() {
    try {
      if (this.started) {
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.30 : 0;
      this.masterGain.connect(this.ctx.destination);

      // Warm soft-saturation curve for smooth realistic engine purr
      const shaper = this.ctx.createWaveShaper();
      const curve = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) {
        const x = (i * 2) / 1024 - 1;
        curve[i] = Math.tanh(x * 1.65);
      }
      shaper.curve = curve;

      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass'; this.engineFilter.frequency.value = 145; this.engineFilter.Q.value = 0.65;
      const cabinShelf = this.ctx.createBiquadFilter();
      cabinShelf.type = 'lowshelf'; cabinShelf.frequency.value = 120; cabinShelf.gain.value = 4.5;
      this.engineFilter2 = this.ctx.createBiquadFilter();
      this.engineFilter2.type = 'lowpass'; this.engineFilter2.frequency.value = 420; this.engineFilter2.Q.value = 0.55;
      this.engineGain = this.ctx.createGain(); this.engineGain.gain.value = 0.14;

      const subMix = this.ctx.createGain(); subMix.gain.value = 0.52;
      const mainMix = this.ctx.createGain(); mainMix.gain.value = 0.36;
      const detMix = this.ctx.createGain(); detMix.gain.value = 0.24;
      const harmMix = this.ctx.createGain(); harmMix.gain.value = 0.08;

      this.oscSub = this.ctx.createOscillator(); this.oscSub.type = 'sine'; this.oscSub.frequency.value = 30;
      this.osc1 = this.ctx.createOscillator(); this.osc1.type = 'triangle'; this.osc1.frequency.value = 60;
      this.osc2 = this.ctx.createOscillator(); this.osc2.type = 'triangle'; this.osc2.frequency.value = 60.5;
      this.osc3 = this.ctx.createOscillator(); this.osc3.type = 'sawtooth'; this.osc3.frequency.value = 90;

      this.oscSub.connect(subMix); subMix.connect(shaper);
      this.osc1.connect(mainMix); mainMix.connect(shaper);
      this.osc2.connect(detMix); detMix.connect(shaper);
      this.osc3.connect(harmMix); harmMix.connect(shaper);
      shaper.connect(this.engineFilter);
      this.engineFilter.connect(cabinShelf);
      cabinShelf.connect(this.engineFilter2);
      this.engineFilter2.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);
      this.oscSub.start(); this.osc1.start(); this.osc2.start(); this.osc3.start();

      const bufSize = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

      const noiseSrc = this.ctx.createBufferSource();
      noiseSrc.buffer = buf; noiseSrc.loop = true;
      this.noiseFilter = this.ctx.createBiquadFilter();
      this.noiseFilter.type = 'lowpass'; this.noiseFilter.frequency.value = 210; this.noiseFilter.Q.value = 0.55;
      this.noiseGain = this.ctx.createGain(); this.noiseGain.gain.value = 0.008;
      noiseSrc.connect(this.noiseFilter); this.noiseFilter.connect(this.noiseGain); this.noiseGain.connect(this.masterGain);
      noiseSrc.start();

      const rainSrc = this.ctx.createBufferSource();
      rainSrc.buffer = buf; rainSrc.loop = true;
      const rainFilter = this.ctx.createBiquadFilter();
      rainFilter.type = 'bandpass'; rainFilter.frequency.value = 1350; rainFilter.Q.value = 0.45;
      this.rainGain = this.ctx.createGain(); this.rainGain.gain.value = 0;
      rainSrc.connect(rainFilter); rainFilter.connect(this.rainGain); this.rainGain.connect(this.masterGain);
      rainSrc.start();

      const screechSrc = this.ctx.createBufferSource();
      screechSrc.buffer = buf; screechSrc.loop = true;
      const screechFilter = this.ctx.createBiquadFilter();
      screechFilter.type = 'bandpass'; screechFilter.frequency.value = 1450; screechFilter.Q.value = 6.0;
      this.screechGain = this.ctx.createGain(); this.screechGain.gain.value = 0;
      screechSrc.connect(screechFilter); screechFilter.connect(this.screechGain); this.screechGain.connect(this.masterGain);
      screechSrc.start();

      // Mystical car radio static loop (signals nearby Pocong in darkness)
      const staticSrc = this.ctx.createBufferSource();
      staticSrc.buffer = buf; staticSrc.loop = true;
      const staticFilter = this.ctx.createBiquadFilter();
      staticFilter.type = 'bandpass'; staticFilter.frequency.value = 2650; staticFilter.Q.value = 1.6;
      this.staticGain = this.ctx.createGain(); this.staticGain.gain.value = 0;
      staticSrc.connect(staticFilter); staticFilter.connect(this.staticGain); this.staticGain.connect(this.masterGain);
      staticSrc.start();
      this.started = true;
    } catch (_) {
      this.started = false;
    }
  }
  setEnabled(flag) {
    this.enabled = flag;
    if (this.masterGain && this.ctx) this.masterGain.gain.setTargetAtTime(flag ? 0.30 : 0, this.ctx.currentTime, 0.06);
  }
  playHorn() {
    if (!this.started || !this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    [370, 466].forEach((freq) => {
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain(), lp = this.ctx.createBiquadFilter();
      osc.type = 'sawtooth'; osc.frequency.value = freq;
      lp.type = 'lowpass'; lp.frequency.value = 1350;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
      gain.gain.setValueAtTime(0.18, now + 0.24);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(lp); lp.connect(gain); gain.connect(this.masterGain);
      osc.start(now); osc.stop(now + 0.34);
    });
  }
  playCrash(strength = 0.7) {
    if (!this.started || !this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const vol = Math.max(0.15, Math.min(0.65, strength * 0.55));
    // Low impact thud
    const osc = this.ctx.createOscillator(), oGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.26);
    oGain.gain.setValueAtTime(vol, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
    osc.connect(oGain); oGain.connect(this.masterGain);
    osc.start(now); osc.stop(now + 0.32);

    // Metallic crunch burst
    const len = Math.floor(this.ctx.sampleRate * 0.28);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 680; bp.Q.value = 0.9;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(vol * 0.85, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    src.connect(bp); bp.connect(nGain); nGain.connect(this.masterGain);
    src.start(now);
  }
  playBlinkerTick(high = true) {
    if (!this.started || !this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = high ? 920 : 680;
    gain.gain.setValueAtTime(0.06, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    osc.connect(gain); gain.connect(this.masterGain);
    osc.start(now); osc.stop(now + 0.032);
  }
  playCheckpointChime() {
    if (!this.started || !this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((f, idx) => {
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
      osc.type = 'triangle'; osc.frequency.value = f;
      const st = now + idx * 0.07;
      gain.gain.setValueAtTime(0.001, st);
      gain.gain.exponentialRampToValueAtTime(0.14, st + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.35);
      osc.connect(gain); gain.connect(this.masterGain);
      osc.start(st); osc.stop(st + 0.37);
    });
  }
  playSanctuaryChime() {
    if (!this.started || !this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    [392.0, 493.88, 587.33, 783.99].forEach((f, idx) => {
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = f;
      const st = now + idx * 0.09;
      gain.gain.setValueAtTime(0.001, st);
      gain.gain.exponentialRampToValueAtTime(0.11, st + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 1.15);
      osc.connect(gain); gain.connect(this.masterGain);
      osc.start(st); osc.stop(st + 1.2);
    });
  }
  playHorrorSting() {
    if (!this.started || !this.ctx || !this.enabled) return;
    try {
      const now = this.ctx.currentTime;
      // Eerie dissonant whisper/drone swell + minor second chime
      [110, 116.5, 440, 466.16].forEach((f, idx) => {
        const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
        osc.type = idx < 2 ? 'sawtooth' : 'sine';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.94, now + 1.3);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = idx < 2 ? 320 : 1200;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(idx < 2 ? 0.14 : 0.08, now + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
        osc.connect(lp); lp.connect(gain); gain.connect(this.masterGain);
        osc.start(now); osc.stop(now + 1.5);
      });
    } catch (_) {}
  }
  playHeartbeat() {
    if (!this.started || !this.ctx || !this.enabled) return;
    try {
      const now = this.ctx.currentTime;
      [0, 0.19].forEach((off, idx) => {
        const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(idx === 0 ? 64 : 54, now + off);
        osc.frequency.exponentialRampToValueAtTime(28, now + off + 0.14);
        gain.gain.setValueAtTime(0.001, now + off);
        gain.gain.exponentialRampToValueAtTime(idx === 0 ? 0.34 : 0.22, now + off + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + off + 0.18);
        osc.connect(gain); gain.connect(this.masterGain);
        osc.start(now + off); osc.stop(now + off + 0.2);
      });
    } catch (_) {}
  }
  playCollectClue() {
    if (!this.started || !this.ctx || !this.enabled) return;
    try {
      const now = this.ctx.currentTime;
      [392, 466.16, 587.33, 739.99].forEach((f, idx) => {
        const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
        osc.type = 'sine'; osc.frequency.value = f;
        const st = now + idx * 0.08;
        gain.gain.setValueAtTime(0.001, st);
        gain.gain.exponentialRampToValueAtTime(0.15, st + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, st + 0.48);
        osc.connect(gain); gain.connect(this.masterGain);
        osc.start(st); osc.stop(st + 0.5);
      });
    } catch (_) {}
  }
  playFootstep(sprinting = false) {
    if (!this.started || !this.ctx || !this.enabled) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(sprinting ? 115 : 85, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.08);
      gain.gain.setValueAtTime(sprinting ? 0.14 : 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain); gain.connect(this.masterGain);
      osc.start(now); osc.stop(now + 0.1);
    } catch (_) {}
  }
  playNoiseTrap(isWater = false) {
    if (!this.started || !this.ctx || !this.enabled) return;
    try {
      const now = this.ctx.currentTime;
      if (isWater) {
        const len = Math.floor(this.ctx.sampleRate * 0.24);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
        const src = this.ctx.createBufferSource(); src.buffer = buf;
        const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1150;
        const g = this.ctx.createGain(); g.gain.value = 0.28;
        src.connect(bp); bp.connect(g); g.connect(this.masterGain); src.start(now);
      } else {
        const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
        osc.type = 'sawtooth'; osc.frequency.setValueAtTime(195, now); osc.frequency.exponentialRampToValueAtTime(92, now + 0.22);
        g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(g); g.connect(this.masterGain); osc.start(now); osc.stop(now + 0.25);
      }
    } catch (_) {}
  }
  playUnlock() {
    if (!this.started || !this.ctx || !this.enabled) return;
    try {
      const now = this.ctx.currentTime;
      [880, 1240].forEach((f, idx) => {
        const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
        osc.type = 'square'; osc.frequency.value = f;
        const st = now + idx * 0.08;
        g.gain.setValueAtTime(0.09, st); g.gain.exponentialRampToValueAtTime(0.001, st + 0.09);
        osc.connect(g); g.connect(this.masterGain); osc.start(st); osc.stop(st + 0.1);
      });
    } catch (_) {}
  }
  playCaughtScare() {
    if (!this.started || !this.ctx || !this.enabled) return;
    try {
      const now = this.ctx.currentTime;
      [92, 98, 311, 466].forEach((f, i) => {
        const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
        osc.type = i < 2 ? 'sawtooth' : 'square';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.65, now + 0.9);
        g.gain.setValueAtTime(0.22, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
        osc.connect(g); g.connect(this.masterGain); osc.start(now); osc.stop(now + 1.0);
      });
    } catch (_) {}
  }
  setRadioStatic(intensity = 0) {
    if (!this.started || !this.ctx || !this.staticGain) return;
    const val = this.enabled ? Math.max(0, Math.min(0.14, intensity * 0.14)) : 0;
    this.staticGain.gain.setTargetAtTime(val, this.ctx.currentTime, 0.08);
  }
  update(rpm, speedAbs, throttle, offRoad, slip, onFoot = false, engineOff = false, isRaining = false) {
    if (!this.started || !this.ctx) return;
    const t = this.ctx.currentTime;
    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(isRaining ? (onFoot ? 0.055 : 0.028) : 0, t, 0.25);
    }
    if (onFoot || engineOff) {
      this.engineGain.gain.setTargetAtTime(engineOff ? 0 : 0.015, t, 0.14);
      this.noiseGain.gain.setTargetAtTime(0, t, 0.12);
      this.screechGain.gain.setTargetAtTime(0, t, 0.06);
      return;
    }
    const rpmNorm = Math.max(0, Math.min(1, (rpm - 800) / 6000));
    const fundFreq = 26 + rpmNorm * 58;
    this.oscSub.frequency.setTargetAtTime(fundFreq, t, 0.09);
    this.osc1.frequency.setTargetAtTime(fundFreq * 2.0, t, 0.09);
    this.osc2.frequency.setTargetAtTime(fundFreq * 2.012, t, 0.09);
    this.osc3.frequency.setTargetAtTime(fundFreq * 3.0, t, 0.09);

    this.engineFilter.frequency.setTargetAtTime(115 + throttle * 145 + rpmNorm * 235, t, 0.11);
    this.engineFilter2.frequency.setTargetAtTime(340 + throttle * 180 + rpmNorm * 320, t, 0.11);
    this.engineGain.gain.setTargetAtTime(0.11 + throttle * 0.095 + rpmNorm * 0.04, t, 0.12);

    const roadNoise = Math.min(0.14, speedAbs * 0.0028 + (offRoad ? speedAbs * 0.0045 : 0));
    this.noiseFilter.frequency.setTargetAtTime(offRoad ? 190 : 210 + speedAbs * 6.5, t, 0.12);
    this.noiseGain.gain.setTargetAtTime(roadNoise, t, 0.12);
    const screech = !offRoad && slip > 0.25 && speedAbs > 8 ? Math.min(0.11, (slip - 0.25) * 0.18) : 0;
    this.screechGain.gain.setTargetAtTime(screech, t, 0.06);
  }
}

// =========================================================================
// 4. THREE.JS SCENE, SKY SHADER, LIGHTING & IBL
// =========================================================================
const canvas = document.getElementById('game-canvas');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobileDevice || (window.devicePixelRatio || 1) < 2, powerPreference: 'high-performance' });
} catch (err) {
  showFatalError('WebGL tidak tersedia di browser HP ini. Coba buka menggunakan Google Chrome atau Safari terbaru.');
  throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobileDevice ? 1.05 : 1.35));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;
renderer.shadowMap.enabled = !isMobileDevice;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const maxAniso = Math.min(isMobileDevice ? 2 : 8, renderer.capabilities.getMaxAnisotropy());
const HD_TEX = isMobileDevice ? 256 : 512;
const HD_LEAF = 512;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 620);

const skyUniforms = {
  topColor: { value: new THREE.Color(0x4573a8) },
  horizonColor: { value: new THREE.Color(0xd6e2e6) },
  sunDir: { value: new THREE.Vector3(0.76, 0.30, -0.57).normalize() },
  sunColor: { value: new THREE.Color(0xfff0d4) }
};

const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: skyUniforms,
  vertexShader: `
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform vec3 topColor;
    uniform vec3 horizonColor;
    uniform vec3 sunDir;
    uniform vec3 sunColor;
    varying vec3 vWorldPos;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
    float noise(vec2 p) {
      vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
    }
    float fbm(vec2 p) {
      float v = 0.0; float a = 0.5;
      for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.05; a *= 0.5; }
      return v;
    }
    void main() {
      vec3 dir = normalize(vWorldPos - cameraPosition);
      float h = clamp(dir.y, 0.0, 1.0);
      vec3 col = mix(horizonColor, topColor, pow(h, 0.50));
      float skyLum = dot(topColor, vec3(0.299, 0.587, 0.114));
      float nightFactor = smoothstep(0.18, 0.04, skyLum);
      float cloudMask = 0.0;
      if (dir.y > 0.01) {
        vec2 uv = dir.xz / (dir.y + 0.16) * 0.95;
        float c = fbm(uv + vec2(1.2, 0.7));
        cloudMask = smoothstep(0.44, 0.80, c) * smoothstep(0.01, 0.28, dir.y);
        vec3 cloudLit = mix(horizonColor * (0.95 - nightFactor * 0.25), vec3(1.0, 0.98, 0.94), 0.72 * (1.0 - nightFactor * 0.78));
        col = mix(col, cloudLit, cloudMask * (0.62 - nightFactor * 0.18));
        if (nightFactor > 0.05 && dir.y > 0.08) {
          vec2 sUv = floor((dir.xz / (dir.y + 0.1)) * 115.0);
          float sHash = fract(sin(dot(sUv, vec2(127.1, 311.7))) * 43758.5453);
          if (sHash > 0.9965) {
            float starBri = (sHash - 0.9965) / 0.0035 * (1.0 - cloudMask * 0.85) * nightFactor * smoothstep(0.08, 0.28, dir.y);
            col += vec3(0.78, 0.86, 1.0) * starBri * 0.9;
          }
        }
      }
      float sunDot = max(dot(dir, normalize(sunDir)), 0.0);
      float cloudFade = 1.0 - cloudMask * (0.35 + nightFactor * 0.45);
      col += sunColor * pow(sunDot, 10.0) * (0.24 - nightFactor * 0.14) * cloudFade;
      col += sunColor * pow(sunDot, 96.0) * (0.38 - nightFactor * 0.22) * cloudFade;
      col += sunColor * smoothstep(0.99915, 0.99972, sunDot) * (1.85 - nightFactor * 0.65) * cloudFade;
      gl_FragColor = vec4(col, 1.0);
    }
  `
});
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(560, 32, 20), skyMat);
scene.add(skyDome);

const hemiLight = new THREE.HemisphereLight(0xd8eaf8, 0x22301b, 0.62);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff0d4, 2.4);
sunLight.castShadow = !isMobileDevice;
sunLight.shadow.mapSize.set(isMobileDevice ? 1024 : 2048, isMobileDevice ? 1024 : 2048);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 190;
const dCam = 56;
sunLight.shadow.camera.left = -dCam;
sunLight.shadow.camera.right = dCam;
sunLight.shadow.camera.top = dCam;
sunLight.shadow.camera.bottom = -dCam;
sunLight.shadow.bias = -0.0005;
sunLight.shadow.normalBias = 0.02;
scene.add(sunLight);
scene.add(sunLight.target);

// Fixed-count pooled PointLights so NUM_POINT_LIGHTS never changes & WebGL never recompiles shaders mid-drive!
const warmLightSources = [];
const pooledWarmLights = [0, 1, 2].map(() => {
  const pl = new THREE.PointLight(0xff8c2a, 0, 28, 1.5);
  scene.add(pl);
  return pl;
});
let activeSectorBuildTag = null;
function setActiveSectorBuildTag(tag) {
  activeSectorBuildTag = tag;
}
function registerWarmLight(wx, wy, wz, colorHex, intensity, distance, sectorTag = null) {
  const src = { x: wx, y: wy, z: wz, color: colorHex, intensity, distance, sectorTag: sectorTag !== null ? sectorTag : activeSectorBuildTag };
  warmLightSources.push(src);
  return src;
}
function clearWarmLightsByTag(tag) {
  for (let i = warmLightSources.length - 1; i >= 0; i--) {
    if (warmLightSources[i].sectorTag === tag) warmLightSources.splice(i, 1);
  }
}

scene.fog = new THREE.FogExp2(0xcddae0, 0.0040);

const pmremGenerator = new THREE.PMREMGenerator(renderer);
let currentEnvRT = null;
function updateEnvironmentMap() {
  try {
    const envScene = new THREE.Scene();
    const envGeo = new THREE.SphereGeometry(50, 24, 16);
    envScene.add(new THREE.Mesh(envGeo, skyMat));
    if (currentEnvRT) currentEnvRT.dispose();
    currentEnvRT = pmremGenerator.fromScene(envScene, 0.04);
    scene.environment = currentEnvRT.texture;
    envGeo.dispose();
  } catch (_) {}
}

const TIME_PRESETS = [
  { name: 'Pagi Cerah', top: 0x4573a8, horizon: 0xd6e2e6, fog: 0xcddae0, fogDensity: 0.0028, sunDir: new THREE.Vector3(0.76, 0.30, -0.57), sunColor: 0xfff0d4, sunIntensity: 2.4, hemiSky: 0xd8eaf8, hemiGround: 0x26361d, hemiIntensity: 0.62, exposure: 0.98, autoLights: 0 },
  { name: 'Siang Terik', top: 0x2362a6, horizon: 0xc2def0, fog: 0xbdd8e8, fogDensity: 0.0022, sunDir: new THREE.Vector3(0.45, 0.72, -0.52), sunColor: 0xfff8ec, sunIntensity: 2.6, hemiSky: 0xdaf0ff, hemiGround: 0x2a3b20, hemiIntensity: 0.66, exposure: 0.96, autoLights: 0 },
  { name: 'Senja Emas', top: 0x243154, horizon: 0xc2927c, fog: 0x768290, fogDensity: 0.0046, sunDir: new THREE.Vector3(-0.68, 0.16, -0.71), sunColor: 0xffb37a, sunIntensity: 1.45, hemiSky: 0xaab8c9, hemiGround: 0x1a1e18, hemiIntensity: 0.44, exposure: 0.95, autoLights: 1 },
  { name: 'Malam Hutan', top: 0x050a14, horizon: 0x101d2b, fog: 0x0b141e, fogDensity: 0.0068, sunDir: new THREE.Vector3(-0.25, 0.45, -0.85), sunColor: 0x8cb2e8, sunIntensity: 0.46, hemiSky: 0x21354f, hemiGround: 0x070b08, hemiIntensity: 0.30, exposure: 1.08, autoLights: 2 },
  { name: 'Kabut Horor', top: 0x04070a, horizon: 0x121d20, fog: 0x0c1518, fogDensity: 0.0115, sunDir: new THREE.Vector3(-0.35, 0.25, -0.90), sunColor: 0x7aa3b8, sunIntensity: 0.38, hemiSky: 0x1b2d33, hemiGround: 0x060a08, hemiIntensity: 0.26, exposure: 1.05, autoLights: 2 }
];
let timeIdx = 0;

