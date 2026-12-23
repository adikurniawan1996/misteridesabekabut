import * as THREE from 'three';
import { createZombieRig } from '../entities/registry';
import { buildVillagerVisual } from '../entities/VillagerNPC';
import { buildPocongMesh } from '../entities/PocongGhost';
import type { ZombieVisualRig } from '../entities/zombie-types';
import { animateEntity, type AnimatableRig, type AnimationPreset } from '../entities/RigAnimator';
import { glbSharedItemAssets } from './world-geometry';

export interface EntityCatalogItem {
  id: string;
  name: string;
  category: 'zombie' | 'ghost' | 'npc';
  badge: string;
  stageTag: string;
  heightLabel: string;
  desc: string;
  defaultCamY: number;
  defaultDist: number;
  animPreset?: AnimationPreset;
  build: () => {
    root: THREE.Group;
    rig?: ZombieVisualRig;
    animRig?: AnimatableRig;
    animPreset?: AnimationPreset;
  };
}

const ENTITY_CATALOG: EntityCatalogItem[] = [
  {
    id: 'chainsaw',
    name: 'Mandor Gergaji (Chainsaw Zombie)',
    category: 'zombie',
    badge: 'Boss • Stage 5 • walkHeavy',
    stageTag: 'Pabrik Kayu 1928',
    heightLabel: '2.10 m',
    desc: 'HumanoidRig 2.10m berbahu lebar, apron kain goni terbuka, kepala terbalut cincin perban berdarah tanpa wajah, kedua siku menekuk konstan memegang gergaji mesin vintage 1.10 m.',
    defaultCamY: 1.05,
    defaultDist: 3.1,
    animPreset: 'walkHeavy',
    build: () => {
      const rig = createZombieRig('chainsaw', 1.0);
      return { root: rig.group, rig, animRig: rig.humanoidRig, animPreset: rig.animPreset ?? 'walkHeavy' };
    }
  },
  {
    id: 'chained-armless',
    name: 'Zombie Dirantai (Chained)',
    category: 'zombie',
    badge: 'Mutan • Stage 1–5 • walkZombieLimp',
    stageTag: 'Pasar, Kebun Teh & Pabrik',
    heightLabel: '1.88 m',
    desc: 'Proporsi sedikit kurus (1.88m) dengan belenggu & rantai besi menggantung di kedua wrist & bahu, lilitan rantai torso, kepala berbalut perban berdarah.',
    defaultCamY: 0.96,
    defaultDist: 2.8,
    animPreset: 'walkZombieLimp',
    build: () => {
      const rig = createZombieRig('chained-armless', 1.0);
      return { root: rig.group, rig, animRig: rig.humanoidRig, animPreset: rig.animPreset ?? 'walkZombieLimp' };
    }
  },
  {
    id: 'crawler',
    name: 'Swamp Crawler (Perangkak)',
    category: 'zombie',
    badge: 'Mutan • Stage 3 & 5 • crawl',
    stageTag: 'Dusun Kosong & Pabrik',
    heightLabel: '1.05 m (Merangkak)',
    desc: 'HumanoidRig posisi merangkak rendah dengan lengan memanjang (armScale 1.3), kulit abu-abu berlumut gelap, tulang belakang menonjol, & cakar di pergelangan.',
    defaultCamY: 0.45,
    defaultDist: 2.4,
    animPreset: 'crawl',
    build: () => {
      const rig = createZombieRig('crawler', 1.0);
      return { root: rig.group, rig, animRig: rig.humanoidRig, animPreset: rig.animPreset ?? 'crawl' };
    }
  },
  {
    id: 'watcher',
    name: 'The Watcher (Bermata Banyak)',
    category: 'zombie',
    badge: 'Stealth Threat • Stage 3 • stalk',
    stageTag: 'Kuburan Keramat',
    heightLabel: '2.48 m',
    desc: 'Sosok tinggi kurus (armScale 1.35, legScale 1.25), bahu bungkuk, & titik-titik mata putih redup menyala di kepala serta torso yang menembus kabut.',
    defaultCamY: 1.28,
    defaultDist: 3.6,
    animPreset: 'stalk',
    build: () => {
      const rig = createZombieRig('watcher', 1.0);
      return { root: rig.group, rig, animRig: rig.humanoidRig, animPreset: rig.animPreset ?? 'stalk' };
    }
  },
  {
    id: 'brute',
    name: 'Grave Brute (Jagal Tanah)',
    category: 'zombie',
    badge: 'Mini-Boss • Stage 3 • walkHeavy',
    stageTag: 'Cungkup Kuburan Agung',
    heightLabel: '2.15 m',
    desc: 'Bahu sangat lebar, tangan besar berskala ganda, tekstur tanah kuburan & lumpur gelap, menyeret sekop besi berat.',
    defaultCamY: 1.08,
    defaultDist: 3.3,
    animPreset: 'walkHeavy',
    build: () => {
      const rig = createZombieRig('brute', 1.0);
      return { root: rig.group, rig, animRig: rig.humanoidRig, animPreset: rig.animPreset ?? 'walkHeavy' };
    }
  },
  {
    id: 'mutant-korslet',
    name: 'Mutan Korslet (Overcharged)',
    category: 'zombie',
    badge: 'Boss • Stage 4 • walkZombieLimp',
    stageTag: 'Gardu Listrik Timur',
    heightLabel: '2.05 m',
    desc: 'Tubuh sedikit tidak simetris dengan kumparan tembaga, kabel tipis & percikan listrik di bahu serta urat berpendar biru.',
    defaultCamY: 1.05,
    defaultDist: 3.1,
    animPreset: 'walkZombieLimp',
    build: () => {
      const rig = createZombieRig('mutant-korslet', 1.0);
      return { root: rig.group, rig, animRig: rig.humanoidRig, animPreset: rig.animPreset ?? 'walkZombieLimp' };
    }
  },
  {
    id: 'human-villain',
    name: 'Penjahat Terowongan (Manusia)',
    category: 'zombie',
    badge: 'Antagonis • Stage 4 • walkNormal',
    stageTag: 'Terowongan Maut',
    heightLabel: '1.80 m',
    desc: 'Proporsi manusia normal (1.80m), pakaian kerja kusam terbuka, topi berlampu kepala, & kunci inggris besi di tangan kanan.',
    defaultCamY: 0.94,
    defaultDist: 2.8,
    animPreset: 'walkNormal',
    build: () => {
      const rig = createZombieRig('human-villain', 1.0);
      return { root: rig.group, rig, animRig: rig.humanoidRig, animPreset: rig.animPreset ?? 'walkNormal' };
    }
  },
  {
    id: 'pocong-0',
    name: 'Pocong Kain Kafan — Darah',
    category: 'ghost',
    badge: 'Hantu • Varian 1 • hop',
    stageTag: 'Jalan Hutan & Pasar',
    heightLabel: '2.30 m',
    desc: 'Rig sederhana (root → spine → head), silinder kain kafan kotor berdarah meruncing dengan ikatan TorusGeometry di kepala, leher, pinggang, dan kaki.',
    defaultCamY: 1.15,
    defaultDist: 3.1,
    animPreset: 'hop',
    build: () => {
      const p = buildPocongMesh(0);
      return { root: p.mesh, animRig: p.rig, animPreset: 'hop' };
    }
  },
  {
    id: 'pocong-1',
    name: 'Pocong — Seringai Sobek',
    category: 'ghost',
    badge: 'Hantu • Varian 2 • hop',
    stageTag: 'Hutan & Kebun Teh',
    heightLabel: '2.30 m',
    desc: 'Basis kain kafan kotor dengan tambahan aksen robekan gelap & sayatan di area wajah serta mulut sobek terjahit.',
    defaultCamY: 1.15,
    defaultDist: 3.1,
    animPreset: 'hop',
    build: () => {
      const p = buildPocongMesh(1);
      return { root: p.mesh, animRig: p.rig, animPreset: 'hop' };
    }
  },
  {
    id: 'pocong-2',
    name: 'Pocong — Tengkorak Tanah',
    category: 'ghost',
    badge: 'Hantu • Varian 3 • hop',
    stageTag: 'Jalan & Kuburan',
    heightLabel: '2.30 m',
    desc: 'Basis kain kafan berdarah dengan kepala SphereGeometry lonjong berwarna tanah/tulang gelap.',
    defaultCamY: 1.15,
    defaultDist: 3.1,
    animPreset: 'hop',
    build: () => {
      const p = buildPocongMesh(2);
      return { root: p.mesh, animRig: p.rig, animPreset: 'hop' };
    }
  },
  {
    id: 'pocong-3',
    name: 'Pocong — Cakaran Merah',
    category: 'ghost',
    badge: 'Hantu • Varian 4 • hop',
    stageTag: 'Sektor Horor Malam',
    heightLabel: '2.30 m',
    desc: 'Varian pocong dengan luka cakaran merah diagonal dan rahang ternganga gelap.',
    defaultCamY: 1.15,
    defaultDist: 3.1,
    animPreset: 'hop',
    build: () => {
      const p = buildPocongMesh(3);
      return { root: p.mesh, animRig: p.rig, animPreset: 'hop' };
    }
  },
  {
    id: 'npc-mamat',
    name: 'Pak Mamat (Pedagang Bensin)',
    category: 'npc',
    badge: 'NPC • Peci & Lentera',
    stageTag: 'Kios Rawa Stage 3',
    heightLabel: '1.72 m',
    desc: 'Model NPC warga pria berpeci hitam, kemeja hijau tua, syal hangat, dan lentera minyak di tangan.',
    defaultCamY: 0.90,
    defaultDist: 2.6,
    build: () => {
      const v = buildVillagerVisual(
        { shirtHex: 0x166534, pantsHex: 0x1e293b, scarfHex: 0xf59e0b, hatStyle: 'peci', hasLantern: true },
        glbSharedItemAssets.lanternMiniTemplate
      );
      return { root: v.group };
    }
  },
  {
    id: 'npc-ridwan',
    name: 'Pak Ridwan / Petugas Keamanan',
    category: 'npc',
    badge: 'NPC • Topi Petugas',
    stageTag: 'Pos Satpam & Pasar',
    heightLabel: '1.72 m',
    desc: 'Model NPC petugas shift malam memakai topi pet biru tua, seragam kerja, dan membawa lentera patroli.',
    defaultCamY: 0.90,
    defaultDist: 2.6,
    build: () => {
      const v = buildVillagerVisual(
        { shirtHex: 0x1e3a8a, pantsHex: 0x1e242b, scarfHex: 0x475569, hatStyle: 'cap', capHex: 0x172554, hasLantern: true },
        glbSharedItemAssets.lanternMiniTemplate
      );
      return { root: v.group };
    }
  },
  {
    id: 'npc-hendra',
    name: 'Pak Hendra (Penjaga Rimba)',
    category: 'npc',
    badge: 'NPC • Topi Rimba',
    stageTag: 'Pos Tepi Danau',
    heightLabel: '1.72 m',
    desc: 'Model NPC pengawas jalur hutan & tebing dengan topi rimba lebar dan kemeja cokelat lapangan.',
    defaultCamY: 0.90,
    defaultDist: 2.6,
    build: () => {
      const v = buildVillagerVisual(
        { shirtHex: 0x7c2d12, pantsHex: 0x1f2937, scarfHex: 0x92400e, hatStyle: 'rimba', hasLantern: true },
        glbSharedItemAssets.lanternMiniTemplate
      );
      return { root: v.group };
    }
  },
  {
    id: 'npc-ibu',
    name: 'Mbah Sari / Ibu Warga',
    category: 'npc',
    badge: 'NPC • Kebaya & Konde',
    stageTag: 'Warung Hutan & Kampung',
    heightLabel: '1.68 m',
    desc: 'Model NPC wanita dengan rambut bersanggul konde, kebaya gelap tradisional, kain sarung panjang, & selendang.',
    defaultCamY: 0.88,
    defaultDist: 2.6,
    build: () => {
      const v = buildVillagerVisual(
        { shirtHex: 0x4a2f22, pantsHex: 0x241913, scarfHex: 0x92400e, hatStyle: 'konde', skirt: true, hasLantern: false },
        glbSharedItemAssets.lanternMiniTemplate
      );
      return { root: v.group };
    }
  }
];

let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let pedestalGrp: THREE.Group | null = null;
let previewRoot: THREE.Group | null = null;
let activeRig: ZombieVisualRig | undefined;
let activeAnimRig: AnimatableRig | undefined;
let activePreset: AnimationPreset | undefined;
let keyLight: THREE.DirectionalLight | null = null;
let fillLight: THREE.DirectionalLight | null = null;
let rimLight: THREE.PointLight | null = null;
let hemiLight: THREE.HemisphereLight | null = null;

let rafId = 0;
let lastFrameMs = 0;
let simClock = 0;
let activeFilter: 'all' | 'zombie' | 'ghost' | 'npc' = 'all';
let selectedEntityId = ENTITY_CATALOG[0].id;
let autoRotate = true;
let walkAnim = true;
let studioLight = true;

let orbitYaw = 0.42;
let orbitPitch = 0.14;
let orbitDist = 3.1;
let targetCamY = 1.05;
let dragging = false;
let dragLastX = 0;
let dragLastY = 0;
let boundEvents = false;

function disposeHierarchy(obj: THREE.Object3D) {
  obj.traverse((ch: any) => {
    if (ch.geometry && typeof ch.geometry.dispose === 'function' && !ch.userData?.isContactShadow) {
      // Keep shared base geometries safe; only dispose procedural entity parts if unique
    }
    if (ch.material) {
      const mats = Array.isArray(ch.material) ? ch.material : [ch.material];
      for (const m of mats) {
        if (m && typeof m.dispose === 'function') {
          m.dispose();
        }
      }
    }
  });
}

function applyViewerLighting() {
  if (!scene || !hemiLight || !keyLight || !fillLight || !rimLight) return;
  if (studioLight) {
    scene.background = new THREE.Color(0x111916);
    hemiLight.intensity = 0.72;
    keyLight.intensity = 1.15;
    fillLight.intensity = 0.52;
    rimLight.intensity = 0.90;
  } else {
    scene.background = new THREE.Color(0x060a08);
    hemiLight.intensity = 0.26;
    keyLight.intensity = 0.62;
    fillLight.intensity = 0.22;
    rimLight.intensity = 1.35;
  }
}

function ensureViewerScene(canvas: HTMLCanvasElement) {
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'default' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
  }
  if (!scene) {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x111916);
    camera = new THREE.PerspectiveCamera(42, 1, 0.1, 45);

    hemiLight = new THREE.HemisphereLight(0xd1fae5, 0x1c1917, 0.72);
    scene.add(hemiLight);
    keyLight = new THREE.DirectionalLight(0xfffbeb, 1.15);
    keyLight.position.set(2.8, 4.5, 3.6);
    scene.add(keyLight);
    fillLight = new THREE.DirectionalLight(0x93c5fd, 0.52);
    fillLight.position.set(-3.2, 2.2, -2.5);
    scene.add(fillLight);
    rimLight = new THREE.PointLight(0xf59e0b, 0.90, 14);
    rimLight.position.set(0, 2.4, -2.6);
    scene.add(rimLight);

    // Turntable stone pedestal + measurement ring (color converted to linear so dark slate stays dark!)
    pedestalGrp = new THREE.Group();
    const discColor = new THREE.Color(0x1e2622).convertSRGBToLinear();
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.28, 0.14, 32),
      new THREE.MeshStandardMaterial({ color: discColor, roughness: 0.88, metalness: 0.08 })
    );
    disc.position.y = -0.07;
    pedestalGrp.add(disc);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.12, 1.17, 48),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.y = 0.004;
    pedestalGrp.add(ring);

    const grid = new THREE.GridHelper(6.0, 12, 0x2dd4bf, 0x1e293b);
    grid.position.y = -0.14;
    pedestalGrp.add(grid);
    scene.add(pedestalGrp);
  }
  applyViewerLighting();
}

function loadEntityIntoStage(id: string) {
  const item = ENTITY_CATALOG.find((e) => e.id === id) || ENTITY_CATALOG[0];
  selectedEntityId = item.id;
  if (!scene) return;

  if (previewRoot) {
    scene.remove(previewRoot);
    disposeHierarchy(previewRoot);
    previewRoot = null;
  }
  activeRig = undefined;
  activeAnimRig = undefined;
  activePreset = undefined;

  const built = item.build();
  previewRoot = built.root;
  activeRig = built.rig;
  activeAnimRig = built.animRig ?? built.rig?.humanoidRig;
  activePreset = built.animPreset ?? built.rig?.animPreset ?? item.animPreset;
  scene.add(previewRoot);

  orbitDist = item.defaultDist;
  targetCamY = item.defaultCamY;

  const nameEl = document.getElementById('ev-entity-name');
  const metaEl = document.getElementById('ev-entity-meta');
  const descEl = document.getElementById('ev-entity-desc');
  if (nameEl) nameEl.textContent = item.name;
  if (metaEl) metaEl.textContent = `${item.badge} • ${item.stageTag} • Tinggi ${item.heightLabel}`;
  if (descEl) descEl.textContent = item.desc;

  document.querySelectorAll('#ev-entity-list .ev-item-btn').forEach((btn) => {
    btn.classList.toggle('active', (btn as HTMLElement).dataset.entityId === item.id);
  });
}

function renderEntityList() {
  const listEl = document.getElementById('ev-entity-list');
  if (!listEl) return;
  const rows = ENTITY_CATALOG.filter((e) => activeFilter === 'all' || e.category === activeFilter);
  listEl.innerHTML = rows
    .map((e) => {
      const catIco = e.category === 'zombie' ? '🧟' : (e.category === 'ghost' ? '👻' : '🧑');
      const activeCls = e.id === selectedEntityId ? 'active' : '';
      return `<button type="button" class="ev-item-btn ${activeCls}" data-entity-id="${e.id}">
        <span class="ev-item-title">${catIco} ${e.name}</span>
        <span class="ev-item-sub">${e.badge} • ${e.heightLabel}</span>
      </button>`;
    })
    .join('');
}

function updateCanvasSize() {
  const canvas = document.getElementById('ev-canvas') as HTMLCanvasElement | null;
  if (!canvas || !renderer || !camera) return;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(240, Math.floor(rect.width));
  const h = Math.max(220, Math.floor(rect.height));
  if (canvas.width !== w || canvas.height !== h) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
}

function tickViewer(nowMs: number) {
  const modal = document.getElementById('entities-modal');
  if (!modal || !modal.classList.contains('open')) {
    rafId = 0;
    return;
  }
  const dt = lastFrameMs ? Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) * 0.001)) : 0.016;
  lastFrameMs = nowMs;
  simClock += dt;

  updateCanvasSize();

  if (autoRotate && !dragging) {
    orbitYaw += dt * 0.55;
  }

  if (previewRoot) {
    const animSpeed = walkAnim ? 1.0 : 0;
    if (activeAnimRig && activePreset) {
      animateEntity(activeAnimRig, simClock, animSpeed, activePreset);
    }
    // Additional per-entity mechanical / atmospheric FX (chainsaw vibration, korslet spark pulse, etc.)
    if (activeRig?.onCustomUpdate) {
      activeRig.onCustomUpdate(dt, simClock, walkAnim);
    }
  }

  if (camera && renderer && scene) {
    const cp = Math.cos(orbitPitch);
    camera.position.set(
      Math.sin(orbitYaw) * cp * orbitDist,
      targetCamY + Math.sin(orbitPitch) * orbitDist,
      Math.cos(orbitYaw) * cp * orbitDist
    );
    camera.lookAt(0, targetCamY, 0);
    renderer.render(scene, camera);
  }

  const degEl = document.getElementById('ev-angle-badge');
  if (degEl) {
    const deg = (((orbitYaw * 180) / Math.PI) % 360 + 360) % 360;
    degEl.textContent = `${Math.round(deg)}°`;
  }

  rafId = requestAnimationFrame(tickViewer);
}

function bindViewerUI() {
  if (boundEvents) return;
  boundEvents = true;

  const canvas = document.getElementById('ev-canvas') as HTMLCanvasElement | null;
  if (canvas) {
    canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      dragLastX = e.clientX;
      dragLastY = e.clientY;
      canvas.setPointerCapture?.(e.pointerId);
    });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - dragLastX;
      const dy = e.clientY - dragLastY;
      dragLastX = e.clientX;
      dragLastY = e.clientY;
      orbitYaw -= dx * 0.012;
      orbitPitch = Math.max(-0.35, Math.min(0.85, orbitPitch + dy * 0.008));
    });
    window.addEventListener('pointerup', () => { dragging = false; });
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      orbitDist = Math.max(1.5, Math.min(6.2, orbitDist + Math.sign(e.deltaY) * 0.25));
    }, { passive: false });
  }

  document.getElementById('ev-filter-tabs')?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest('[data-ev-filter]') as HTMLElement | null;
    if (!btn) return;
    activeFilter = (btn.dataset.evFilter as any) || 'all';
    document.querySelectorAll('#ev-filter-tabs .ev-tab-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    renderEntityList();
    const visible = ENTITY_CATALOG.filter((it) => activeFilter === 'all' || it.category === activeFilter);
    if (visible.length > 0 && !visible.some((it) => it.id === selectedEntityId)) {
      loadEntityIntoStage(visible[0].id);
    }
  });

  document.getElementById('ev-entity-list')?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest('[data-entity-id]') as HTMLElement | null;
    if (!btn || !btn.dataset.entityId) return;
    loadEntityIntoStage(btn.dataset.entityId);
  });

  document.getElementById('ev-btn-autorotate')?.addEventListener('click', (e) => {
    autoRotate = !autoRotate;
    (e.currentTarget as HTMLElement).classList.toggle('active', autoRotate);
  });
  document.getElementById('ev-btn-anim')?.addEventListener('click', (e) => {
    walkAnim = !walkAnim;
    const btn = e.currentTarget as HTMLElement;
    btn.classList.toggle('active', walkAnim);
    btn.textContent = walkAnim ? '🏃 Pose: Jalan' : '🧍 Pose: Diam';
  });
  document.getElementById('ev-btn-light')?.addEventListener('click', (e) => {
    studioLight = !studioLight;
    const btn = e.currentTarget as HTMLElement;
    btn.classList.toggle('active', studioLight);
    btn.textContent = studioLight ? '💡 Terang' : '🌙 Horor';
    applyViewerLighting();
  });
  document.getElementById('ev-btn-reset-cam')?.addEventListener('click', () => {
    const item = ENTITY_CATALOG.find((e) => e.id === selectedEntityId) || ENTITY_CATALOG[0];
    orbitYaw = 0.42;
    orbitPitch = 0.14;
    orbitDist = item.defaultDist;
    targetCamY = item.defaultCamY;
  });
  document.getElementById('ev-btn-zoom-in')?.addEventListener('click', () => {
    orbitDist = Math.max(1.5, orbitDist - 0.35);
  });
  document.getElementById('ev-btn-zoom-out')?.addEventListener('click', () => {
    orbitDist = Math.min(6.2, orbitDist + 0.35);
  });
}

export function toggleEntitiesModal(forceState?: boolean, onPauseChange?: () => void) {
  const modal = document.getElementById('entities-modal');
  if (!modal) return;
  const shouldOpen = typeof forceState === 'boolean' ? forceState : !modal.classList.contains('open');
  modal.classList.toggle('open', shouldOpen);
  if (shouldOpen) {
    document.getElementById('mode-modal')?.classList.remove('open');
    document.getElementById('map-modal')?.classList.remove('open');
    const canvas = document.getElementById('ev-canvas') as HTMLCanvasElement | null;
    if (canvas) {
      ensureViewerScene(canvas);
      bindViewerUI();
      renderEntityList();
      loadEntityIntoStage(selectedEntityId);
      lastFrameMs = 0;
      if (!rafId) rafId = requestAnimationFrame(tickViewer);
    }
  } else if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
  onPauseChange?.();
}
