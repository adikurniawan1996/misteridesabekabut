import * as THREE from 'three';
import { createFabricNoiseTexture, createSmoothDirtySkin } from './HumanoidRig';

export function createMbahFaceTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  // Warm weathered Indonesian skin base
  ctx.fillStyle = '#8d6245';
  ctx.fillRect(0, 0, 256, 256);
  // Soft facial cheek & forehead warm shading
  const fg = ctx.createRadialGradient(128, 124, 18, 128, 128, 108);
  fg.addColorStop(0, '#9d6f4f');
  fg.addColorStop(0.7, '#875c40');
  fg.addColorStop(1, '#68442e');
  ctx.fillStyle = fg;
  ctx.fillRect(0, 0, 256, 256);
  // Hairline & gentle age lines near forehead/cheeks
  ctx.fillStyle = '#252120';
  ctx.fillRect(0, 0, 256, 48);
  ctx.strokeStyle = 'rgba(58, 34, 22, 0.36)';
  ctx.lineWidth = 2;
  for (let w = 0; w < 3; w++) {
    ctx.beginPath();
    ctx.moveTo(86, 68 + w * 8);
    ctx.quadraticCurveTo(128, 65 + w * 8, 170, 68 + w * 8);
    ctx.stroke();
  }
  // Subtle eyebrows, expressive eyes (sclera + dark iris + catchlight)
  ctx.strokeStyle = '#332924';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(78, 96);
  ctx.quadraticCurveTo(96, 89, 113, 95);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(143, 95);
  ctx.quadraticCurveTo(160, 89, 178, 96);
  ctx.stroke();
  for (const ex of [96, 160]) {
    ctx.fillStyle = '#e7dfd7';
    ctx.beginPath();
    ctx.ellipse(ex, 112, 13, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#23160f';
    ctx.beginPath();
    ctx.arc(ex, 112, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 2, 110, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(58, 34, 22, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ex, 115, 11, 0.25, Math.PI - 0.25);
    ctx.stroke();
  }
  // Nose bridge shading & nostrils
  ctx.fillStyle = 'rgba(58, 34, 22, 0.28)';
  ctx.beginPath();
  ctx.ellipse(128, 144, 11, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3c2419';
  ctx.beginPath();
  ctx.arc(122, 146, 2.5, 0, Math.PI * 2);
  ctx.arc(134, 146, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Smile lines & warm calm lips
  ctx.strokeStyle = 'rgba(65, 38, 25, 0.38)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(106, 148);
  ctx.quadraticCurveTo(98, 164, 102, 178);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(150, 148);
  ctx.quadraticCurveTo(158, 164, 154, 178);
  ctx.stroke();
  ctx.fillStyle = '#714038';
  ctx.beginPath();
  ctx.ellipse(128, 170, 17, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3f201b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(111, 170);
  ctx.quadraticCurveTo(128, 173, 145, 170);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

export function createLurikClothTexture(): THREE.CanvasTexture {
  return createFabricNoiseTexture('#3a291f', { hemStainHex: '#1c140e', hemHeightFrac: 0.16, seed: 55101 }).map;
}

const npcSkinPair = createSmoothDirtySkin('#845d43', { extremityDarkHex: 'rgba(42, 28, 20, 0.20)', seed: 55103 });
const npcClothBump = createFabricNoiseTexture('#666666', { seed: 55102 }).bumpMap;
export const sharedNpcFaceTex = createMbahFaceTexture();
export const sharedNpcSkinMat = new THREE.MeshStandardMaterial({
  map: npcSkinPair.map,
  bumpMap: npcSkinPair.bumpMap,
  bumpScale: 0.005,
  roughness: 0.86,
  metalness: 0.0
});
export const sharedNpcFaceMat = new THREE.MeshStandardMaterial({ map: sharedNpcFaceTex, roughness: 0.86, metalness: 0.0 });
export const sharedNpcHairMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x241f1d).convertSRGBToLinear(), roughness: 0.90, metalness: 0.0 });

export interface VillagerMeshResult {
  group: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  pendingLanternHolder: THREE.Group | null;
}

/** Builds articulated 3D villager/guard/sector-NPC character rig. */
export function buildVillagerVisual(
  cfg: Record<string, any>,
  lanternMiniTemplate?: THREE.Object3D | null
): VillagerMeshResult {
  const g = new THREE.Group();
  const shirtHexStr = '#' + new THREE.Color(cfg.shirtHex).getHexString();
  const pantsHexStr = '#' + new THREE.Color(cfg.pantsHex || 0x1e242b).getHexString();
  const scarfHexStr = '#' + new THREE.Color(cfg.scarfHex || 0x6e2c14).getHexString();
  const shirtPair = createFabricNoiseTexture(shirtHexStr, { seed: cfg.shirtHex & 0xffff });
  const pantsPair = createFabricNoiseTexture(pantsHexStr, { hemStainHex: '#15120e', hemHeightFrac: 0.16, seed: (cfg.pantsHex || 0x1e242b) & 0xffff });
  const scarfPair = createFabricNoiseTexture(scarfHexStr, { seed: (cfg.scarfHex || 0x6e2c14) & 0xffff });

  const shirtMat = new THREE.MeshStandardMaterial({ map: shirtPair.map, bumpMap: shirtPair.bumpMap, bumpScale: 0.008, roughness: 0.88, metalness: 0.0 });
  const pantsMat = new THREE.MeshStandardMaterial({ map: pantsPair.map, bumpMap: pantsPair.bumpMap, bumpScale: 0.008, roughness: 0.90, metalness: 0.0 });
  const scarfMat = new THREE.MeshStandardMaterial({ map: scarfPair.map, bumpMap: scarfPair.bumpMap, bumpScale: 0.008, roughness: 0.88, metalness: 0.0 });

  const lower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, cfg.skirt ? 0.25 : 0.20, 0.78, 10),
    pantsMat
  );
  lower.position.y = 0.39;
  g.add(lower);

  const chest = new THREE.Group();
  chest.position.y = 1.05;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.17, 0.56, 10), shirtMat);
  chest.add(torso);
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), shirtMat);
  shoulders.scale.set(1.20, 0.50, 0.76);
  shoulders.position.y = 0.22;
  chest.add(shoulders);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.038, 6, 14), scarfMat);
  scarf.position.set(0, 0.24, 0.02);
  scarf.rotation.x = Math.PI * 0.45;
  chest.add(scarf);

  for (const s of [-1, 1]) {
    const upperA = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.050, 0.32, 8), shirtMat);
    upperA.position.set(s * 0.24, 0.06, 0.04);
    upperA.rotation.set(-0.28, 0, s * 0.18);
    chest.add(upperA);
    const foreA = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.040, 0.28, 8), sharedNpcSkinMat);
    foreA.position.set(s * 0.22, -0.10, 0.16);
    foreA.rotation.set(0.85, 0, -s * 0.12);
    chest.add(foreA);
  }

  let pendingLanternHolder: THREE.Group | null = null;
  if (cfg.hasLantern) {
    const lanHolder = new THREE.Group();
    lanHolder.position.set(0.22, -0.22, 0.28);
    if (lanternMiniTemplate) {
      lanHolder.add(lanternMiniTemplate.clone(true));
    } else {
      const lanBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.07, 0.18, 8),
        new THREE.MeshBasicMaterial({ color: 0xffd27a })
      );
      lanHolder.add(lanBody);
      pendingLanternHolder = lanHolder;
    }
    chest.add(lanHolder);
  }
  g.add(chest);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.078, 0.13, 8), sharedNpcSkinMat);
  neck.position.y = 1.37;
  g.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 1.53, 0.02);
  const faceMesh = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), sharedNpcFaceMat);
  faceMesh.scale.set(0.92, 1.07, 0.95);
  faceMesh.rotation.y = -Math.PI / 2;
  head.add(faceMesh);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.06, 6), sharedNpcSkinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, -0.015, 0.15);
  head.add(nose);

  if (cfg.hatStyle === 'peci') {
    const peci = new THREE.Mesh(
      new THREE.CylinderGeometry(0.135, 0.145, 0.13, 12),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(0x111315).convertSRGBToLinear(),
        bumpMap: npcClothBump,
        bumpScale: 0.03,
        roughness: 0.92,
        metalness: 0.0
      })
    );
    peci.position.set(0, 0.12, -0.01);
    peci.rotation.x = -0.15;
    head.add(peci);
  } else if (cfg.hatStyle === 'rimba') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.03, 12), scarfMat);
    brim.position.set(0, 0.11, 0);
    head.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.145, 0.12, 10), scarfMat);
    crown.position.set(0, 0.17, 0);
    head.add(crown);
  } else if (cfg.hatStyle === 'konde') {
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.153, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      sharedNpcHairMat
    );
    hairCap.position.set(0, 0.02, -0.02);
    hairCap.rotation.x = -0.2;
    head.add(hairCap);
    const konde = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), sharedNpcHairMat);
    konde.position.set(0, -0.02, -0.16);
    head.add(konde);
  } else if (cfg.hatStyle === 'cap') {
    const capMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(cfg.capHex || 0xb91c1c).convertSRGBToLinear(),
      bumpMap: npcClothBump,
      bumpScale: 0.03,
      roughness: 0.92,
      metalness: 0.0
    });
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(0.155, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      capMat
    );
    crown.position.set(0, 0.03, -0.01);
    head.add(crown);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.025, 0.15), capMat);
    visor.position.set(0, 0.055, 0.15);
    visor.rotation.x = 0.15;
    head.add(visor);
  } else {
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.154, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
      sharedNpcHairMat
    );
    hairCap.position.set(0, 0.02, -0.02);
    hairCap.rotation.x = -0.18;
    head.add(hairCap);
  }
  g.add(head);

  return { group: g, chest, head, pendingLanternHolder };
}
