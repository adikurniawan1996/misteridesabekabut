import * as THREE from 'three';

export interface IntroCinematicOptions {
  keepBlackCurtainOnResolve?: boolean;
  onFirstFrameReady?: () => void;
}

interface IntroBeat {
  start: number;
  end: number;
  tag: string;
  speaker: string;
  text: string;
}

const TOTAL_DURATION = 21.6;

const INTRO_BEATS: IntroBeat[] = [
  {
    start: 0.25,
    end: 5.3,
    tag: '21:40 WIB • JALUR SELATAN, KM 14',
    speaker: 'NARASI AWAL',
    text: 'Malam ini kabut turun lebih pekat dari biasanya. Dua jam lalu, Raka berangkat lebih dulu melewati jalur hutan selatan yang sepi.'
  },
  {
    start: 5.45,
    end: 10.8,
    tag: 'REKAMAN SUARA TERAKHIR — RAKA',
    speaker: 'PESAN SUARA RAKA (STATIS)',
    text: '"Jangan turun di pasar kalau listriknya mati... kalau dengar lonceng di kabut, matikan senter—ada yang mengikuti mobilku..."'
  },
  {
    start: 10.95,
    end: 16.2,
    tag: 'PERBATASAN PASAR MALAM DESA BERKABUT',
    speaker: 'PENGEMUDI',
    text: 'Sinyal ponselnya terputus tepat di depan Pasar Malam Desa Berkabut. Kata orang tua di jalan ini, pantangan setempat tak boleh dilanggar.'
  },
  {
    start: 16.35,
    end: 21.2,
    tag: 'HUTAN ALAS KABUT • STAGE 1',
    speaker: 'PENGEMUDI',
    text: 'Mesin masih menyala. Aku harus menyusuri jalan berkabut ini, mencari petunjuk di setiap wilayah, dan membawa Raka pulang.'
  }
];

function seededRand(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 100000) / 100000;
  };
}

function createSoftMistTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(176, 212, 204, 0.34)');
    g.addColorStop(0.5, 'rgba(110, 152, 144, 0.14)');
    g.addColorStop(1, 'rgba(110, 152, 144, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createRoadTextures(): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const rnd = seededRand(4109);
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  const rc = document.createElement('canvas');
  rc.width = 512;
  rc.height = 512;
  const rctx = rc.getContext('2d');

  if (ctx && rctx) {
    ctx.fillStyle = '#151b1e';
    ctx.fillRect(0, 0, 512, 512);
    rctx.fillStyle = '#787878';
    rctx.fillRect(0, 0, 512, 512);

    // Fine mineral asphalt grain
    for (let i = 0; i < 6500; i++) {
      const x = rnd() * 512;
      const y = rnd() * 512;
      const v = 16 + Math.floor(rnd() * 26);
      ctx.fillStyle = `rgb(${v},${v + 3},${v + 6})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Damp tire-track sheen & rain puddles (low roughness = specular headlight reflections!)
    for (let p = 0; p < 18; p++) {
      const px = 70 + rnd() * 372;
      const py = rnd() * 512;
      const rx = 24 + rnd() * 44;
      const ry = 48 + rnd() * 90;
      const gCol = ctx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
      gCol.addColorStop(0, 'rgba(8, 13, 16, 0.52)');
      gCol.addColorStop(1, 'rgba(8, 13, 16, 0)');
      ctx.fillStyle = gCol;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      const gRgh = rctx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
      gRgh.addColorStop(0, 'rgba(18, 18, 18, 0.92)');
      gRgh.addColorStop(1, 'rgba(120, 120, 120, 0)');
      rctx.fillStyle = gRgh;
      rctx.beginPath();
      rctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      rctx.fill();
    }

    // Worn edge & center dashed lane markings
    ctx.fillStyle = 'rgba(218, 224, 232, 0.62)';
    ctx.fillRect(16, 0, 8, 512);
    ctx.fillRect(488, 0, 8, 512);
    ctx.fillStyle = 'rgba(245, 194, 42, 0.72)';
    for (let y = 18; y < 512; y += 84) {
      ctx.fillRect(251, y, 10, 44);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 12);
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = THREE.ClampToEdgeWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1, 12);
  roughnessMap.needsUpdate = true;
  return { map, roughnessMap };
}

function createForestGroundTexture(): THREE.CanvasTexture {
  const rnd = seededRand(8821);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0e1911';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1800; i++) {
      const x = rnd() * 256;
      const y = rnd() * 256;
      const kind = rnd();
      ctx.fillStyle = kind < 0.35 ? '#162518' : kind < 0.7 ? '#1d2e1b' : '#241d15';
      ctx.fillRect(x, y, 2 + rnd() * 4, 2 + rnd() * 5);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 22);
  tex.needsUpdate = true;
  return tex;
}

function createBarkTexture(): THREE.CanvasTexture {
  const rnd = seededRand(712);
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#2a1f17';
    ctx.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 520; i++) {
      const x = rnd() * 128;
      const y = rnd() * 256;
      const h = 12 + rnd() * 34;
      ctx.fillStyle = rnd() < 0.45 ? 'rgba(14, 10, 7, 0.78)' : 'rgba(64, 49, 36, 0.56)';
      ctx.fillRect(x, y, 2 + rnd() * 3, h);
    }
    ctx.fillStyle = 'rgba(28, 48, 26, 0.35)';
    for (let i = 0; i < 36; i++) {
      ctx.beginPath();
      ctx.ellipse(rnd() * 128, rnd() * 256, 6 + rnd() * 10, 12 + rnd() * 20, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  tex.needsUpdate = true;
  return tex;
}

function createPineSprayTexture(): THREE.CanvasTexture {
  const rnd = seededRand(9921);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    // Natural forked dark woody branchlets
    ctx.strokeStyle = '#2a1f16';
    ctx.lineCap = 'round';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(128, 246);
    ctx.quadraticCurveTo(124 + (rnd() - 0.5) * 14, 140, 128, 28);
    ctx.stroke();

    // Irregular layered clusters of fine pine needles along asymmetric side twigs
    for (let t = 0; t < 24; t++) {
      const frac = t / 23;
      const yBase = 232 - frac * 194;
      const maxReach = (1 - frac * 0.72) * (76 + rnd() * 38);
      for (const side of [-1, 1]) {
        const endX = 128 + side * maxReach * (0.65 + rnd() * 0.45);
        const endY = yBase - 10 - rnd() * 22;
        ctx.strokeStyle = '#271e15';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(128, yBase);
        ctx.quadraticCurveTo(128 + side * maxReach * 0.45, yBase - 4, endX, endY);
        ctx.stroke();

        const needleSteps = 14;
        for (let n = 1; n <= needleSteps; n++) {
          const u = n / needleSteps;
          const bx = 128 + (endX - 128) * u;
          const by = yBase + (endY - yBase) * u;
          for (let k = 0; k < 4; k++) {
            const ang = (side > 0 ? -0.35 : Math.PI + 0.35) + (rnd() - 0.5) * 1.65;
            const len = 7 + rnd() * 11;
            const g = 52 + Math.floor(rnd() * 38);
            ctx.strokeStyle = `rgb(${Math.floor(g * 0.36)}, ${g}, ${Math.floor(g * 0.54)})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(ang) * len, by + Math.sin(ang) * len);
            ctx.stroke();
          }
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createJungleLeafTexture(): THREE.CanvasTexture {
  const rnd = seededRand(5321);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    // Thin interior twigs
    ctx.strokeStyle = '#251c13';
    ctx.lineWidth = 3;
    for (let b = 0; b < 5; b++) {
      const a = (b / 5) * Math.PI * 2 + rnd() * 0.4;
      ctx.beginPath();
      ctx.moveTo(128, 178);
      ctx.lineTo(128 + Math.cos(a) * 76, 128 + Math.sin(a) * 70);
      ctx.stroke();
    }
    // Over 140 pointed overlapping botanical leaves with jagged perimeter (non-circular!)
    for (let i = 0; i < 148; i++) {
      const ang = rnd() * Math.PI * 2;
      const dist = Math.pow(rnd(), 0.65) * 96;
      const x = 128 + Math.cos(ang) * dist;
      const y = 126 + Math.sin(ang) * dist * 0.88;
      const leafLen = 11 + rnd() * 14;
      const leafWid = 4 + rnd() * 5;
      const rot = ang + (rnd() - 0.5) * 0.9;
      const shade = 38 + Math.floor(rnd() * 44);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = `rgb(${Math.floor(shade * 0.42)}, ${shade}, ${Math.floor(shade * 0.48)})`;
      ctx.beginPath();
      ctx.moveTo(-leafLen * 0.4, 0);
      ctx.quadraticCurveTo(0, -leafWid, leafLen * 0.65, 0);
      ctx.quadraticCurveTo(0, leafWid, -leafLen * 0.4, 0);
      ctx.fill();
      ctx.restore();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createDashClusterTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#071013';
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(62, 52, 30, Math.PI * 0.78, Math.PI * 2.22);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(194, 52, 30, Math.PI * 0.78, Math.PI * 2.22);
    ctx.stroke();
    ctx.strokeStyle = '#4ade80';
    ctx.beginPath();
    ctx.moveTo(62, 52);
    ctx.lineTo(80, 34);
    ctx.moveTo(194, 52);
    ctx.lineTo(175, 34);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('58 KM/J', 128, 38);
    ctx.fillStyle = '#f59e0b';
    ctx.font = '11px monospace';
    ctx.fillText('21:40  KABUT', 128, 62);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createSignboardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f3326';
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 172);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PASAR MALAM & DESA BERKABUT', 256, 78);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('JALUR SELATAN • CURUG & HUTAN KABUT', 256, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createPhoneRadioTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 240;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#071015';
    ctx.fillRect(0, 0, 160, 240);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 152, 232);
    ctx.fillStyle = '#0f222d';
    ctx.fillRect(12, 14, 136, 36);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('VOICE NOTE #1', 80, 37);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('RAKA', 80, 80);
    ctx.fillStyle = '#f59e0b';
    ctx.font = '12px monospace';
    ctx.fillText('SINYAL TERPUTUS', 80, 102);

    const heights = [18, 34, 52, 28, 62, 40, 24, 48, 30, 16];
    for (let i = 0; i < heights.length; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#4ade80' : '#38bdf8';
      ctx.fillRect(20 + i * 12, 155 - heights[i] / 2, 7, heights[i]);
    }
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.fillText('21:32 • KM 14', 80, 214);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createSculptedSedanShellGeo(): THREE.ExtrudeGeometry {
  // Side silhouette along +X (which maps to -Z forward after rotation.y = PI/2)
  const s = new THREE.Shape();
  s.moveTo(-2.12, 0.30);
  s.lineTo(-2.22, 0.44);
  s.lineTo(-2.18, 0.72);
  s.quadraticCurveTo(-2.10, 0.86, -1.62, 0.90);
  s.lineTo(-0.92, 0.95);
  // Sloped windshield A-pillar -> curved roof -> fastback rear glass -> trunk deck
  s.lineTo(-0.34, 1.44);
  s.quadraticCurveTo(0.24, 1.48, 0.74, 1.42);
  s.lineTo(1.36, 1.00);
  s.lineTo(1.98, 0.93);
  s.quadraticCurveTo(2.14, 0.89, 2.16, 0.64);
  s.lineTo(2.12, 0.32);
  s.lineTo(1.66, 0.32);
  // Rear wheel arch cutout
  s.absarc(1.32, 0.32, 0.36, 0, Math.PI, false);
  s.lineTo(-0.94, 0.30);
  // Front wheel arch cutout
  s.absarc(-1.32, 0.32, 0.36, 0, Math.PI, false);
  s.lineTo(-2.12, 0.30);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 1.66,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
    curveSegments: 10
  });
  geo.translate(0, 0, -0.83);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

interface SculptedCarResult {
  group: THREE.Group;
  exteriorGroup: THREE.Group;
  cockpitGroup: THREE.Group;
  wheels: THREE.Group[];
  hazardLights?: THREE.Mesh[];
  hazardGlow?: THREE.PointLight;
}

function createShadowTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 128, 12, 64, 128, 60);
    g.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
    g.addColorStop(0.6, 'rgba(0, 0, 0, 0.52)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function buildSculptedVehicle(
  track: <T extends { dispose: () => void }>(res: T) => T,
  paintHex: number,
  options: { headlightsOn?: boolean; taillightsOn?: boolean; hazards?: boolean; interiorDome?: boolean; hasCockpitVariant?: boolean }
): SculptedCarResult {
  const g = new THREE.Group();
  const exteriorGroup = new THREE.Group();
  const cockpitGroup = new THREE.Group();
  g.add(exteriorGroup, cockpitGroup);

  const paintMat = track(new THREE.MeshStandardMaterial({
    color: paintHex,
    roughness: 0.24,
    metalness: 0.68
  }));
  const trimMat = track(new THREE.MeshStandardMaterial({
    color: 0x0e1215,
    roughness: 0.72,
    metalness: 0.22
  }));
  const alloyMat = track(new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.26,
    metalness: 0.86
  }));
  const glassMat = track(new THREE.MeshStandardMaterial({
    color: 0x132229,
    roughness: 0.08,
    metalness: 0.45,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide
  }));
  const cockpitGlassMat = track(new THREE.MeshStandardMaterial({
    color: 0x182b33,
    roughness: 0.08,
    metalness: 0.3,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide
  }));

  // Contact shadow grounding car onto wet asphalt
  const shadowMat = track(new THREE.MeshBasicMaterial({
    map: track(createShadowTex()),
    transparent: true,
    depthWrite: false,
    opacity: 0.92
  }));
  const shadowPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(2.55, 4.95)), shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.025;
  g.add(shadowPlane);

  // Full solid sculpted automotive exterior shell (used in Shot 1, Shot 3, Shot 4!)
  const shell = new THREE.Mesh(track(createSculptedSedanShellGeo()), paintMat);
  exteriorGroup.add(shell);

  const fWindExt = new THREE.Mesh(track(new THREE.PlaneGeometry(1.50, 0.78)), glassMat);
  fWindExt.position.set(0, 1.21, -0.62);
  fWindExt.rotation.x = -0.84;
  exteriorGroup.add(fWindExt);

  const rWindExt = new THREE.Mesh(track(new THREE.PlaneGeometry(1.44, 0.74)), glassMat);
  rWindExt.position.set(0, 1.22, 1.05);
  rWindExt.rotation.x = 0.74;
  exteriorGroup.add(rWindExt);

  const sideWinGeo = track(new THREE.PlaneGeometry(1.52, 0.38));
  for (const sx of [-0.90, 0.90]) {
    const sw = new THREE.Mesh(sideWinGeo, glassMat);
    sw.position.set(sx, 1.20, 0.20);
    sw.rotation.y = sx < 0 ? -Math.PI / 2 : Math.PI / 2;
    exteriorGroup.add(sw);
  }

  // Open Cockpit Variant (active ONLY during Shot 2 Driver POV)
  if (options.hasCockpitVariant) {
    const hood = new THREE.Mesh(track(new THREE.BoxGeometry(1.74, 0.14, 1.44)), paintMat);
    hood.position.set(0, 0.86, -1.42);
    hood.rotation.x = 0.06;
    cockpitGroup.add(hood);

    const roof = new THREE.Mesh(track(new THREE.BoxGeometry(1.60, 0.08, 1.66)), paintMat);
    roof.position.set(0, 1.52, 0.24);
    cockpitGroup.add(roof);

    for (const sx of [-0.81, 0.81]) {
      const aPil = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.74, 0.07)), trimMat);
      aPil.position.set(sx, 1.21, -0.58);
      aPil.rotation.x = 0.54;
      cockpitGroup.add(aPil);
    }

    const windshield = new THREE.Mesh(track(new THREE.PlaneGeometry(1.56, 0.84)), cockpitGlassMat);
    windshield.position.set(0, 1.21, -0.58);
    windshield.rotation.x = -0.98;
    cockpitGroup.add(windshield);
  }
  cockpitGroup.visible = false;

  // Shared Bumpers, Grille, Side Mirrors & Lights
  const fBumper = new THREE.Mesh(track(new THREE.BoxGeometry(1.86, 0.20, 0.18)), trimMat);
  fBumper.position.set(0, 0.36, -2.18);
  g.add(fBumper);
  const rBumper = new THREE.Mesh(track(new THREE.BoxGeometry(1.84, 0.22, 0.18)), trimMat);
  rBumper.position.set(0, 0.37, 2.13);
  g.add(rBumper);

  const grille = new THREE.Mesh(track(new THREE.BoxGeometry(0.78, 0.18, 0.05)), trimMat);
  grille.position.set(0, 0.58, -2.23);
  g.add(grille);

  for (const sx of [-0.95, 0.95]) {
    const mirror = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.09, 0.11)), paintMat);
    mirror.position.set(sx, 1.01, -0.48);
    g.add(mirror);
  }

  const headMat = track(new THREE.MeshBasicMaterial({
    color: options.headlightsOn ? 0xfef3c7 : 0x1e293b
  }));
  const tailMat = track(new THREE.MeshBasicMaterial({
    color: options.taillightsOn ? 0xef4444 : 0x3b0d0d
  }));
  for (const sx of [-0.66, 0.66]) {
    const hLens = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.11, 0.06)), headMat);
    hLens.position.set(sx, 0.63, -2.21);
    hLens.rotation.y = sx < 0 ? 0.14 : -0.14;
    g.add(hLens);

    const tLens = new THREE.Mesh(track(new THREE.BoxGeometry(0.34, 0.09, 0.06)), tailMat);
    tLens.position.set(sx, 0.72, 2.15);
    g.add(tLens);
  }

  const tireGeo = track(new THREE.CylinderGeometry(0.33, 0.33, 0.22, 18));
  const rimGeo = track(new THREE.CylinderGeometry(0.20, 0.20, 0.23, 14));
  const spokeGeo = track(new THREE.BoxGeometry(0.24, 0.032, 0.34));
  const wheels: THREE.Group[] = [];
  for (const [wx, wz] of [[-0.86, -1.32], [0.86, -1.32], [-0.86, 1.32], [0.86, 1.32]]) {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.33, wz);
    const tire = new THREE.Mesh(tireGeo, trimMat);
    tire.rotation.z = Math.PI / 2;
    wg.add(tire);
    const rim = new THREE.Mesh(rimGeo, alloyMat);
    rim.rotation.z = Math.PI / 2;
    wg.add(rim);
    const sp1 = new THREE.Mesh(spokeGeo, alloyMat);
    wg.add(sp1);
    const sp2 = new THREE.Mesh(spokeGeo, alloyMat);
    sp2.rotation.x = Math.PI / 2;
    wg.add(sp2);
    g.add(wg);
    wheels.push(wg);
  }

  let hazardLights: THREE.Mesh[] | undefined;
  let hazardGlow: THREE.PointLight | undefined;
  if (options.hazards) {
    const hazMat = track(new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
    const hazGeo = track(new THREE.BoxGeometry(0.14, 0.09, 0.05));
    hazardLights = [];
    for (const sx of [-0.74, 0.74]) {
      for (const sz of [-2.22, 2.16]) {
        const hm = new THREE.Mesh(hazGeo, hazMat);
        hm.position.set(sx, 0.65, sz);
        g.add(hm);
        hazardLights.push(hm);
      }
    }
    hazardGlow = new THREE.PointLight(0xf59e0b, 2.8, 14);
    hazardGlow.position.set(0, 0.75, 2.45);
    g.add(hazardGlow);
  }

  if (options.interiorDome) {
    const dome = new THREE.PointLight(0xfde68a, 0.9, 6);
    dome.position.set(0, 1.32, 0);
    g.add(dome);
  }

  return { group: g, exteriorGroup, cockpitGroup, wheels, hazardLights, hazardGlow };
}

class IntroSoundBed {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private staticGain: GainNode | null = null;
  private started = false;
  public enabled = false;

  public tryStart(): boolean {
    if (this.started && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      this.enabled = true;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0.24, this.ctx.currentTime, 0.2);
      }
      return true;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;
      const master = ctx.createGain();
      master.gain.value = 0.001;
      master.connect(ctx.destination);
      this.masterGain = master;

      const drone = ctx.createOscillator();
      drone.type = 'sawtooth';
      drone.frequency.value = 50;
      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 110;
      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.30;
      drone.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(master);
      drone.start();

      const eng = ctx.createOscillator();
      eng.type = 'triangle';
      eng.frequency.value = 72;
      const engGain = ctx.createGain();
      engGain.gain.value = 0.14;
      eng.connect(engGain);
      engGain.connect(master);
      eng.start();

      const bufSize = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = buf;
      rainSrc.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'lowpass';
      rainFilter.frequency.value = 560;
      rainFilter.Q.value = 0.4;
      const rainGain = ctx.createGain();
      rainGain.gain.value = 0.065;
      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(master);
      rainSrc.start();

      const staticSrc = ctx.createBufferSource();
      staticSrc.buffer = buf;
      staticSrc.loop = true;
      const staticFilter = ctx.createBiquadFilter();
      staticFilter.type = 'bandpass';
      staticFilter.frequency.value = 2200;
      staticFilter.Q.value = 2.4;
      const staticGain = ctx.createGain();
      staticGain.gain.value = 0;
      staticSrc.connect(staticFilter);
      staticFilter.connect(staticGain);
      staticGain.connect(master);
      staticSrc.start();
      this.staticGain = staticGain;

      this.started = true;
      this.enabled = ctx.state === 'running';
      if (this.enabled) {
        master.gain.setTargetAtTime(0.24, ctx.currentTime, 0.35);
      } else {
        void ctx.resume().then(() => {
          this.enabled = true;
          master.gain.setTargetAtTime(0.24, ctx.currentTime, 0.35);
        }).catch(() => {});
      }
      return this.enabled;
    } catch {
      return false;
    }
  }

  public setMuted(muted: boolean): void {
    this.enabled = !muted;
    if (this.masterGain && this.ctx) {
      if (!muted && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.24, this.ctx.currentTime, 0.18);
    }
  }

  public update(elapsed: number): void {
    if (!this.ctx || !this.staticGain || !this.enabled) return;
    const inRadioBeat = elapsed >= 5.3 && elapsed <= 10.9;
    const pulse = inRadioBeat ? 0.045 + Math.abs(Math.sin(elapsed * 9.5)) * 0.04 : 0;
    this.staticGain.gain.setTargetAtTime(pulse, this.ctx.currentTime, 0.08);
  }

  public stop(): void {
    if (!this.ctx) return;
    try {
      this.ctx.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.masterGain = null;
    this.staticGain = null;
    this.started = false;
    this.enabled = false;
  }
}

export function hideIntroCurtain(immediate = false): void {
  const wrap = document.getElementById('intro-cinematic');
  if (!wrap) return;
  wrap.classList.remove('intro-active');
  if (immediate) {
    wrap.classList.remove('fading-out');
    wrap.classList.add('hidden');
    return;
  }
  wrap.classList.add('fading-out');
  window.setTimeout(() => {
    wrap.classList.add('hidden');
  }, 650);
}

export function playIntroCinematic(options: IntroCinematicOptions = {}): Promise<void> {
  const wrap = document.getElementById('intro-cinematic');
  const prevCanvas = document.getElementById('intro-canvas') as HTMLCanvasElement | null;
  const cutVeil = document.getElementById('intro-cut-veil');
  const sceneLoc = document.getElementById('intro-scene-loc');
  const subWrap = document.getElementById('intro-sub-wrap');
  const subSpeaker = document.getElementById('intro-sub-speaker');
  const subText = document.getElementById('intro-sub-text');
  const progFill = document.getElementById('intro-progress-fill');
  const skipBtn = document.getElementById('intro-skip-btn');
  const audioBtn = document.getElementById('intro-audio-btn');

  if (!wrap || !prevCanvas) {
    return Promise.resolve();
  }
  const canvas = document.createElement('canvas');
  canvas.id = 'intro-canvas';
  prevCanvas.replaceWith(canvas);

  wrap.classList.remove('hidden', 'fading-out');
  wrap.classList.add('intro-active');
  if (cutVeil) cutVeil.style.opacity = '0.9';

  return new Promise<void>((resolve) => {
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance'
      });
    } catch {
      options.onFirstFrameReady?.();
      if (!options.keepBlackCurtainOnResolve) hideIntroCurtain(true);
      resolve();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x061013);
    scene.fog = new THREE.FogExp2(0x081515, 0.021);

    const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 220);

    // Moonlit forest sky illumination
    const hemi = new THREE.HemisphereLight(0x528290, 0x0e1812, 0.92);
    scene.add(hemi);
    const moon = new THREE.DirectionalLight(0xa3cce0, 0.78);
    moon.position.set(-22, 32, -28);
    scene.add(moon);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(res: T): T => {
      disposables.push(res);
      return res;
    };

    const mistTex = track(createSoftMistTexture());
    const { map: roadTex, roughnessMap: roadRoughTex } = createRoadTextures();
    track(roadTex);
    track(roadRoughTex);
    const groundTex = track(createForestGroundTexture());
    const dashTex = track(createDashClusterTexture());
    const signTex = track(createSignboardTexture());
    const barkTex = track(createBarkTexture());
    const pineTex = track(createPineSprayTexture());
    const leafTex = track(createJungleLeafTexture());
    const phoneTex = track(createPhoneRadioTexture());

    // Wet forest road with puddle reflections
    const ROAD_LOOP = 180;
    const roadMat = track(new THREE.MeshStandardMaterial({
      map: roadTex,
      roughnessMap: roadRoughTex,
      roughness: 0.58,
      metalness: 0.24,
      color: 0xaabcc2
    }));
    const roadGeo = track(new THREE.PlaneGeometry(8.6, ROAD_LOOP));
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.z = -50;
    scene.add(roadMesh);

    // Undulating roadside forest embankments (vertex displaced outside road corridor!)
    const bankGeo = track(new THREE.PlaneGeometry(110, ROAD_LOOP, 28, 36));
    bankGeo.rotateX(-Math.PI / 2);
    const bankPos = bankGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < bankPos.count; i++) {
      const bx = bankPos.getX(i);
      const bz = bankPos.getZ(i);
      const absX = Math.abs(bx);
      if (absX > 4.6) {
        const slope = Math.min(1, (absX - 4.6) / 14);
        const roll = Math.sin(bz * 0.14 + bx * 0.21) * 0.55 + Math.cos(bz * 0.08 - bx * 0.12) * 0.45;
        bankPos.setY(i, slope * (0.45 + roll * 0.55));
      } else {
        bankPos.setY(i, -0.04);
      }
    }
    bankGeo.computeVertexNormals();
    const bankMat = track(new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: 0.94,
      color: 0x7e9482
    }));
    const bankMesh = new THREE.Mesh(bankGeo, bankMat);
    bankMesh.position.z = -50;
    scene.add(bankMesh);

    // Realistic forest materials & shared geometries
    const trunkMat = track(new THREE.MeshStandardMaterial({
      map: barkTex,
      color: 0x7d6b5c,
      roughness: 0.94
    }));
    const pineMat = track(new THREE.MeshStandardMaterial({
      map: pineTex,
      alphaTest: 0.26,
      side: THREE.DoubleSide,
      roughness: 0.88,
      color: 0x5b7361
    }));
    const leafMat = track(new THREE.MeshStandardMaterial({
      map: leafTex,
      alphaTest: 0.28,
      side: THREE.DoubleSide,
      roughness: 0.88,
      color: 0x536b56
    }));
    const fernMat = track(new THREE.MeshStandardMaterial({
      map: leafTex,
      alphaTest: 0.30,
      side: THREE.DoubleSide,
      roughness: 0.92,
      color: 0x3c4f3d
    }));
    const poleMat = track(new THREE.MeshStandardMaterial({ color: 0x2d241d, roughness: 0.9 }));
    const cableMat = track(new THREE.MeshBasicMaterial({ color: 0x0c1416 }));

    // Cupped curved foliage card geometry (naturally bent so sprays look volumetric rather than flat!)
    const cuppedSprayGeo = track(new THREE.PlaneGeometry(3.6, 3.3, 3, 3));
    const sprayPos = cuppedSprayGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < sprayPos.count; i++) {
      const sx = sprayPos.getX(i);
      const sy = sprayPos.getY(i);
      const dist = Math.hypot(sx, sy);
      sprayPos.setZ(i, -dist * dist * 0.085);
    }
    cuppedSprayGeo.computeVertexNormals();

    const pineSprayGeo = track(new THREE.PlaneGeometry(4.0, 3.6, 3, 3));
    const pSprayPos = pineSprayGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pSprayPos.count; i++) {
      const sx = pSprayPos.getX(i);
      const sy = pSprayPos.getY(i);
      pSprayPos.setZ(i, -(sx * sx * 0.07 + Math.max(0, 1.8 - sy) * 0.08));
    }
    pineSprayGeo.computeVertexNormals();

    const lowerTrunkGeo = track(new THREE.CylinderGeometry(0.18, 0.36, 4.2, 7));
    const upperTrunkGeo = track(new THREE.CylinderGeometry(0.09, 0.18, 3.8, 6));
    const limbGeo = track(new THREE.CylinderGeometry(0.04, 0.11, 2.5, 5));
    const fernCardGeo = track(new THREE.PlaneGeometry(1.5, 1.15));
    const utilityPoleGeo = track(new THREE.CylinderGeometry(0.09, 0.14, 7.2, 7));
    const crossArmGeo = track(new THREE.BoxGeometry(1.6, 0.09, 0.09));
    const cableGeo = track(new THREE.CylinderGeometry(0.014, 0.014, ROAD_LOOP / 10, 4));

    interface ScrollProp {
      group: THREE.Group;
      z: number;
    }
    const scrollProps: ScrollProp[] = [];
    const rndTree = seededRand(6024);
    const TREE_COUNT = 58;
    for (let i = 0; i < TREE_COUNT; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -150 + (i / TREE_COUNT) * ROAD_LOOP;
      const xOff = side * (6.2 + rndTree() * 16.5);
      const tg = new THREE.Group();
      const scale = 0.88 + rndTree() * 0.65;
      tg.rotation.y = rndTree() * Math.PI * 2;

      // Two-segment naturally bent trunk
      const trLow = new THREE.Mesh(lowerTrunkGeo, trunkMat);
      trLow.position.y = 2.0 * scale;
      trLow.rotation.z = (rndTree() - 0.5) * 0.08;
      trLow.scale.setScalar(scale);
      tg.add(trLow);

      const trHigh = new THREE.Mesh(upperTrunkGeo, trunkMat);
      trHigh.position.set(trLow.rotation.z * -1.4 * scale, 5.2 * scale, 0);
      trHigh.rotation.z = (rndTree() - 0.5) * 0.12;
      trHigh.scale.setScalar(scale);
      tg.add(trHigh);

      if (i % 3 !== 0) {
        // Organic drooping pine canopy built from 5 irregular tiers of cupped needle fronds
        for (let tier = 0; tier < 5; tier++) {
          const tScale = scale * (1.16 - tier * 0.16);
          const yTier = (3.3 + tier * 1.15) * scale;
          const cardCount = tier >= 3 ? 3 : 4;
          for (let card = 0; card < cardCount; card++) {
            const pm = new THREE.Mesh(pineSprayGeo, pineMat);
            const ang = tier * 0.72 + (card * Math.PI) / cardCount + rndTree() * 0.25;
            pm.position.set(Math.cos(ang) * 0.35 * tScale, yTier, Math.sin(ang) * 0.35 * tScale);
            pm.rotation.y = ang;
            pm.rotation.x = 0.24 + rndTree() * 0.14;
            pm.scale.setScalar(tScale);
            tg.add(pm);
          }
        }
      } else {
        // Forked rainforest tree with 4 crooked limbs + 10 cupped organic leaf sprays
        for (let b = 0; b < 4; b++) {
          const ang = (b * Math.PI) / 2 + rndTree() * 0.5;
          const limb = new THREE.Mesh(limbGeo, trunkMat);
          limb.position.set(Math.cos(ang) * 0.85 * scale, 4.6 * scale, Math.sin(ang) * 0.85 * scale);
          limb.rotation.z = -Math.cos(ang) * 0.68;
          limb.rotation.x = Math.sin(ang) * 0.68;
          limb.scale.setScalar(scale);
          tg.add(limb);

          for (let leafIdx = 0; leafIdx < 2; leafIdx++) {
            const lm = new THREE.Mesh(cuppedSprayGeo, leafMat);
            const r = (1.1 + leafIdx * 0.75) * scale;
            lm.position.set(
              Math.cos(ang + leafIdx * 0.45) * r,
              (5.2 + leafIdx * 0.7 + rndTree() * 0.5) * scale,
              Math.sin(ang + leafIdx * 0.45) * r
            );
            lm.rotation.y = ang + leafIdx * 1.1;
            lm.rotation.x = 0.25 + rndTree() * 0.35;
            lm.scale.setScalar(scale * (0.85 + rndTree() * 0.3));
            tg.add(lm);
          }
        }
        const crownTop = new THREE.Mesh(cuppedSprayGeo, leafMat);
        crownTop.position.y = 6.9 * scale;
        crownTop.rotation.x = 0.15;
        crownTop.scale.setScalar(scale * 1.1);
        tg.add(crownTop);
      }
      tg.position.set(xOff, 0.15, z);
      scene.add(tg);
      scrollProps.push({ group: tg, z });
    }

    // Lush roadside ferns + Indonesian utility poles along right road verge
    for (let i = 0; i < 40; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -150 + (i / 40) * ROAD_LOOP;
      const fg = new THREE.Group();
      for (let c = 0; c < 3; c++) {
        const fm = new THREE.Mesh(fernCardGeo, fernMat);
        fm.position.y = 0.46;
        fm.rotation.y = i * 0.8 + c * 1.05;
        fm.rotation.x = 0.22;
        fg.add(fm);
      }
      fg.position.set(side * (4.75 + (i % 4) * 0.35), 0, z);
      scene.add(fg);
      scrollProps.push({ group: fg, z });
    }

    for (let i = 0; i < 10; i++) {
      const z = -150 + (i / 10) * ROAD_LOOP;
      const ug = new THREE.Group();
      const pole = new THREE.Mesh(utilityPoleGeo, poleMat);
      pole.position.y = 3.6;
      ug.add(pole);
      const arm = new THREE.Mesh(crossArmGeo, poleMat);
      arm.position.y = 6.85;
      ug.add(arm);
      for (const cx of [-0.62, 0.62]) {
        const wire = new THREE.Mesh(cableGeo, cableMat);
        wire.rotation.x = Math.PI / 2;
        wire.position.set(cx, 6.72, ROAD_LOOP / 20);
        ug.add(wire);
      }
      ug.position.set(5.15, 0, z);
      scene.add(ug);
      scrollProps.push({ group: ug, z });
    }

    // Low ground fog wisps catching headlights
    const mistMat = track(new THREE.SpriteMaterial({
      map: mistTex,
      transparent: true,
      opacity: 0.44,
      depthWrite: false
    }));
    const mistSprites: Array<{ sp: THREE.Sprite; z: number; baseX: number; speedMult: number }> = [];
    for (let i = 0; i < 24; i++) {
      const sp = new THREE.Sprite(mistMat);
      const z = -140 + (i / 24) * 165;
      const baseX = ((i % 5) - 2) * 4.4;
      sp.position.set(baseX, 1.25 + (i % 3) * 0.65, z);
      sp.scale.set(12 + (i % 4) * 2.5, 4.4, 1);
      scene.add(sp);
      mistSprites.push({ sp, z, baseX, speedMult: 0.78 + (i % 3) * 0.12 });
    }

    // Fine diagonal rain streaks
    const RAIN_COUNT = 340;
    const rainPositions = new Float32Array(RAIN_COUNT * 6);
    for (let i = 0; i < RAIN_COUNT; i++) {
      const rx = (Math.random() - 0.5) * 24;
      const ry = Math.random() * 11;
      const rz = -35 + Math.random() * 44;
      rainPositions[i * 6] = rx;
      rainPositions[i * 6 + 1] = ry;
      rainPositions[i * 6 + 2] = rz;
      rainPositions[i * 6 + 3] = rx - 0.08;
      rainPositions[i * 6 + 4] = ry - 0.48;
      rainPositions[i * 6 + 5] = rz + 0.18;
    }
    const rainGeo = track(new THREE.BufferGeometry());
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = track(new THREE.LineBasicMaterial({
      color: 0xa7c4d0,
      transparent: true,
      opacity: 0.34
    }));
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    scene.add(rainLines);

    // Sculpted Hero Car (exterior shell for outside shots, cockpit interior ONLY for Shot 2 POV!)
    const heroCar = buildSculptedVehicle(track, 0x162421, {
      hasCockpitVariant: true,
      headlightsOn: true,
      taillightsOn: true
    });
    const carGroup = heroCar.group;
    scene.add(carGroup);

    const trimMat = track(new THREE.MeshStandardMaterial({ color: 0x0b0f10, roughness: 0.75 }));
    const dashMat = track(new THREE.MeshStandardMaterial({ color: 0x111719, roughness: 0.82 }));

    const wiperPivotL = new THREE.Group();
    wiperPivotL.position.set(-0.34, 0.94, -0.86);
    const wiperBladeL = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.022, 0.022)), trimMat);
    wiperBladeL.position.x = 0.26;
    wiperPivotL.add(wiperBladeL);
    wiperPivotL.rotation.x = -0.55;
    heroCar.cockpitGroup.add(wiperPivotL);

    const wiperPivotR = new THREE.Group();
    wiperPivotR.position.set(0.24, 0.94, -0.86);
    const wiperBladeR = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.022, 0.022)), trimMat);
    wiperBladeR.position.x = 0.24;
    wiperPivotR.add(wiperBladeR);
    wiperPivotR.rotation.x = -0.55;
    heroCar.cockpitGroup.add(wiperPivotR);

    const dashBody = new THREE.Mesh(track(new THREE.BoxGeometry(1.58, 0.34, 0.48)), dashMat);
    dashBody.position.set(0, 0.92, -0.62);
    heroCar.cockpitGroup.add(dashBody);

    const clusterScreen = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.46, 0.16)),
      track(new THREE.MeshBasicMaterial({ map: dashTex }))
    );
    clusterScreen.position.set(-0.36, 1.01, -0.37);
    clusterScreen.rotation.x = -0.18;
    heroCar.cockpitGroup.add(clusterScreen);

    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(-0.36, 0.99, -0.22);
    wheelGroup.rotation.x = -0.32;
    wheelGroup.add(new THREE.Mesh(track(new THREE.TorusGeometry(0.155, 0.018, 8, 22)), trimMat));
    wheelGroup.add(new THREE.Mesh(track(new THREE.BoxGeometry(0.29, 0.026, 0.02)), trimMat));
    heroCar.cockpitGroup.add(wheelGroup);

    // Compact center-console OLED phone showing Raka's broken voice message
    const sosPhone = new THREE.Mesh(track(new THREE.BoxGeometry(0.085, 0.135, 0.014)), trimMat);
    sosPhone.position.set(0.03, 1.05, -0.45);
    sosPhone.rotation.y = -0.28;
    sosPhone.rotation.x = -0.12;
    const sosGlow = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.075, 0.122)),
      track(new THREE.MeshBasicMaterial({ map: phoneTex }))
    );
    sosGlow.position.z = 0.008;
    sosPhone.add(sosGlow);
    heroCar.cockpitGroup.add(sosPhone);

    const cabinLight = new THREE.PointLight(0x38bdf8, 0.48, 2.2);
    cabinLight.position.set(-0.15, 1.32, -0.25);
    heroCar.cockpitGroup.add(cabinLight);

    // Volumetric headlights + soft light cones
    for (const hx of [-0.66, 0.66]) {
      const spot = new THREE.SpotLight(0xfef0c7, 11.5, 85, Math.PI / 3.9, 0.50, 1.05);
      spot.position.set(hx, 0.72, -2.14);
      spot.target.position.set(hx * 0.65, -0.45, -24);
      carGroup.add(spot);
      carGroup.add(spot.target);

      const coneGeo = track(new THREE.ConeGeometry(4.3, 24, 16, 1, true));
      const coneMat = track(new THREE.MeshBasicMaterial({
        color: 0xfde68a,
        transparent: true,
        opacity: 0.055,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
      }));
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.rotation.x = Math.PI / 2;
      cone.position.set(hx, 0.65, -14.1);
      carGroup.add(cone);
    }

    // Passing oncoming sculpted sedan (sweeps past in opposite lane during Shot 1)
    const oncomingCar = buildSculptedVehicle(track, 0x3b4854, {
      headlightsOn: true,
      taillightsOn: true
    });
    const onLight = new THREE.SpotLight(0xfef3c7, 9.0, 48, Math.PI / 4, 0.5, 1.1);
    onLight.position.set(0, 0.72, -2.2);
    onLight.target.position.set(0, 0.1, -18);
    oncomingCar.group.add(onLight, onLight.target);
    oncomingCar.group.rotation.y = Math.PI;
    oncomingCar.group.position.set(-2.15, 0, -90);
    oncomingCar.group.visible = false;
    scene.add(oncomingCar.group);

    // Shot 3 Milestone: Misty Desa Berkabut stone-and-timber gapura arch
    const gateGroup = new THREE.Group();
    const stonePostMat = track(new THREE.MeshStandardMaterial({ color: 0x3a403a, roughness: 0.9 }));
    const gPostGeo = track(new THREE.BoxGeometry(0.65, 5.4, 0.65));
    const gLeft = new THREE.Mesh(gPostGeo, stonePostMat);
    gLeft.position.set(-5.1, 2.7, 0);
    gateGroup.add(gLeft);
    const gRight = new THREE.Mesh(gPostGeo, stonePostMat);
    gRight.position.set(5.1, 2.7, 0);
    gateGroup.add(gRight);
    const signBoard = new THREE.Mesh(
      track(new THREE.BoxGeometry(9.6, 1.65, 0.25)),
      track(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.7 }))
    );
    signBoard.position.set(0, 4.75, 0);
    gateGroup.add(signBoard);
    const lanternMat = track(new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
    const lanternBulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 10, 10)), lanternMat);
    lanternBulb.position.set(-4.35, 3.65, 0.24);
    gateGroup.add(lanternBulb);
    const gateLight = new THREE.PointLight(0xf59e0b, 2.6, 18);
    gateLight.position.set(-4.35, 3.6, 0.4);
    gateGroup.add(gateLight);
    gateGroup.position.set(0, 0, -140);
    gateGroup.visible = false;
    scene.add(gateGroup);

    // Defer AudioContext creation until user interacts (avoids browser autoplay warnings in console)
    const soundBed = new IntroSoundBed();

    const syncAudioLabel = () => {
      if (!audioBtn) return;
      audioBtn.textContent = soundBed.enabled ? '🔊 Suara Film' : '🔇 Klik utk Suara';
      audioBtn.classList.toggle('active', soundBed.enabled);
    };
    syncAudioLabel();

    let finished = false;
    let rafId = 0;
    let gateZ = -92;

    // Pre-compile all WebGL shaders BEFORE starting playback clock
    try {
      oncomingCar.group.visible = true;
      gateGroup.visible = true;
      renderer.compile(scene, camera);
      oncomingCar.group.visible = false;
      gateGroup.visible = false;
    } catch {
      oncomingCar.group.visible = false;
      gateGroup.visible = false;
    }

    const watchdogTimer = setTimeout(() => {
      cleanupAndResolve();
    }, (TOTAL_DURATION + 1.5) * 1000);

    const startTime = performance.now();

    const cleanupAndResolve = () => {
      if (finished) return;
      finished = true;
      clearTimeout(watchdogTimer);
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      if (skipBtn) skipBtn.removeEventListener('click', onSkipClick);
      if (audioBtn) audioBtn.removeEventListener('click', onAudioClick);
      wrap.removeEventListener('click', onFirstGesture);
      soundBed.stop();

      for (const res of disposables) {
        try {
          res.dispose();
        } catch {
          // ignore
        }
      }
      renderer.dispose();
      canvas.width = 1;
      canvas.height = 1;

      if (!options.keepBlackCurtainOnResolve) {
        hideIntroCurtain();
      }
      resolve();
    };

    const triggerSkipFade = () => {
      if (finished) return;
      if (cutVeil) cutVeil.style.opacity = '1';
      window.setTimeout(cleanupAndResolve, 280);
    };

    const onSkipClick = (e: Event) => {
      e.stopPropagation();
      triggerSkipFade();
    };
    const onAudioClick = (e: Event) => {
      e.stopPropagation();
      if (!soundBed.enabled) {
        soundBed.tryStart();
        soundBed.setMuted(false);
      } else {
        soundBed.setMuted(true);
      }
      syncAudioLabel();
    };
    const onFirstGesture = () => {
      if (!soundBed.enabled) {
        soundBed.tryStart();
        syncAudioLabel();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        e.preventDefault();
        triggerSkipFade();
      }
    };
    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKeyDown);
    if (skipBtn) skipBtn.addEventListener('click', onSkipClick);
    if (audioBtn) audioBtn.addEventListener('click', onAudioClick);
    wrap.addEventListener('click', onFirstGesture, { once: true });

    let prevNow = startTime;
    let firstFrameSent = false;
    const step = (now: number) => {
      if (finished) return;
      rafId = requestAnimationFrame(step);
      const dt = Math.min(0.05, Math.max(0.001, (now - prevNow) / 1000));
      prevNow = now;
      const elapsed = Math.max(0, (now - startTime) / 1000);

      if (elapsed >= TOTAL_DURATION) {
        cleanupAndResolve();
        return;
      }

      soundBed.update(elapsed);

      const speed = elapsed < 16.3 ? 16.0 : Math.max(5.5, 16.0 - (elapsed - 16.3) * 2.0);
      const swayX = 1.65 + Math.sin(elapsed * 0.55) * 0.25;
      carGroup.position.x = swayX;
      carGroup.position.y = Math.sin(elapsed * 14) * 0.008;
      carGroup.rotation.z = Math.cos(elapsed * 0.55) * 0.012;
      wheelGroup.rotation.z = Math.cos(elapsed * 0.55) * 0.12;

      const wiperAngle = -0.25 + Math.sin(elapsed * 3.8) * 0.55;
      wiperPivotL.rotation.z = wiperAngle;
      wiperPivotR.rotation.z = wiperAngle;
      for (const wm of heroCar.wheels) wm.rotation.x -= speed * dt * 2.1;

      roadTex.offset.y -= (speed * dt) / 15.0;
      roadRoughTex.offset.y = roadTex.offset.y;
      for (const p of scrollProps) {
        p.z += speed * dt;
        if (p.z > 30) p.z -= ROAD_LOOP;
        p.group.position.z = p.z;
      }
      for (const m of mistSprites) {
        m.z += speed * dt * m.speedMult;
        if (m.z > 25) m.z -= 165;
        m.sp.position.z = m.z;
        m.sp.position.x = m.baseX + Math.sin(elapsed * 0.4 + m.z * 0.05) * 1.6;
      }

      // Passing sculpted oncoming vehicle during Shot 1
      if (elapsed >= 1.4 && elapsed <= 5.2) {
        oncomingCar.group.visible = true;
        oncomingCar.group.position.z = -95 + (elapsed - 1.4) * 32;
        for (const ow of oncomingCar.wheels) ow.rotation.x -= 24 * dt * 2.1;
      } else {
        oncomingCar.group.visible = false;
      }

      // Diagonal rain animation
      const rAttr = rainGeo.getAttribute('position') as THREE.BufferAttribute;
      const rArr = rAttr.array as Float32Array;
      for (let i = 0; i < RAIN_COUNT; i++) {
        const idx = i * 6;
        rArr[idx + 1] -= dt * 19;
        rArr[idx + 2] += dt * (speed * 0.85);
        rArr[idx + 4] = rArr[idx + 1] - 0.48;
        rArr[idx + 5] = rArr[idx + 2] + 0.18;
        if (rArr[idx + 1] < -0.5 || rArr[idx + 2] > 10) {
          const rx = (Math.random() - 0.5) * 24;
          const ry = 8 + Math.random() * 4;
          const rz = -35 + Math.random() * 14;
          rArr[idx] = rx; rArr[idx + 1] = ry; rArr[idx + 2] = rz;
          rArr[idx + 3] = rx - 0.08; rArr[idx + 4] = ry - 0.48; rArr[idx + 5] = rz + 0.18;
        }
      }
      rAttr.needsUpdate = true;

      if (elapsed >= 10.8 && elapsed < 16.6) {
        gateGroup.visible = true;
        gateZ += speed * dt;
        gateGroup.position.z = gateZ;
        lanternBulb.position.x = -4.35 + Math.sin(elapsed * 3.1) * 0.09;
      } else {
        gateGroup.visible = false;
      }

      // Toggle solid exterior sedan vs interior cockpit strictly by shot!
      const inCockpitShot = elapsed >= 5.4 && elapsed < 10.9;
      heroCar.exteriorGroup.visible = !inCockpitShot;
      heroCar.cockpitGroup.visible = inCockpitShot;

      // 4 Cinematic Camera Shots
      if (elapsed < 5.4) {
        const u = elapsed / 5.4;
        camera.fov = 54;
        camera.position.set(
          swayX - 2.35 + u * 0.65,
          1.38 + Math.sin(elapsed * 1.4) * 0.04,
          4.95 - u * 0.85
        );
        camera.lookAt(swayX - 0.45, 0.98, -14);
      } else if (elapsed < 10.9) {
        const u = (elapsed - 5.4) / 5.5;
        camera.fov = 62;
        camera.position.set(
          swayX - 0.36 + Math.sin(elapsed * 1.1) * 0.03,
          1.15 + Math.sin(elapsed * 13) * 0.005,
          0.14
        );
        camera.lookAt(swayX + 0.08 - u * 0.22, 1.07, -14);
      } else if (elapsed < 16.3) {
        const u = (elapsed - 10.9) / 5.4;
        camera.fov = 52;
        camera.position.set(
          swayX + 1.25 - u * 1.25,
          1.18,
          -0.65 - u * 0.8
        );
        camera.lookAt(swayX - 0.3, 1.55, -24);
      } else {
        const u = (elapsed - 16.3) / (TOTAL_DURATION - 16.3);
        camera.fov = 50 + u * 6;
        camera.position.set(
          swayX - 0.55,
          1.95 + u * 0.95,
          6.4 + u * 2.2
        );
        camera.lookAt(swayX * 0.75, 1.05, -22);
      }
      camera.updateProjectionMatrix();

      const activeBeat = INTRO_BEATS.find((b) => elapsed >= b.start && elapsed <= b.end);
      if (subWrap && subSpeaker && subText && sceneLoc) {
        if (activeBeat) {
          sceneLoc.textContent = activeBeat.tag;
          subSpeaker.textContent = activeBeat.speaker;
          subText.textContent = activeBeat.text;
          subWrap.classList.add('visible');
        } else {
          subWrap.classList.remove('visible');
        }
      }
      if (progFill) {
        progFill.style.width = `${Math.min(100, (elapsed / TOTAL_DURATION) * 100).toFixed(1)}%`;
      }

      if (cutVeil) {
        let veilAlpha = 0;
        if (elapsed < 0.25) {
          veilAlpha = 0.45 * (1 - elapsed / 0.25);
        } else if (elapsed > 5.25 && elapsed < 5.55) {
          veilAlpha = (1 - Math.abs(elapsed - 5.4) / 0.15) * 0.55;
        } else if (elapsed > 10.75 && elapsed < 11.05) {
          veilAlpha = (1 - Math.abs(elapsed - 10.9) / 0.15) * 0.55;
        } else if (elapsed > 16.15 && elapsed < 16.45) {
          veilAlpha = (1 - Math.abs(elapsed - 16.3) / 0.15) * 0.55;
        } else if (elapsed > TOTAL_DURATION - 1.15) {
          veilAlpha = Math.min(1, (elapsed - (TOTAL_DURATION - 1.15)) / 1.05);
        }
        cutVeil.style.opacity = veilAlpha.toFixed(3);
      }

      try {
        renderer.render(scene, camera);
      } catch {
        // tolerate transient driver hiccup and keep animation advancing
      }
      if (!firstFrameSent) {
        firstFrameSent = true;
        options.onFirstFrameReady?.();
      }
    };

    rafId = requestAnimationFrame(step);
  });
}
