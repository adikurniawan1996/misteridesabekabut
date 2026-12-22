// @ts-nocheck
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { showFatalError, isMobileDevice, mulberry32, hash2D, smoothNoise2D, fbm2D, createNormalFromHeight, createTextureFromArray, generateSmoothAsphaltTextures, generateSmoothMeadowTextures, generateSmoothBarkTextures, generateBirchBarkTextures, generateRockTextures, generateMossyBrickTextures, generateShroudTextures, generateDirtGroundTextures, generateFeatheredAlphaTex, generateBambooWeaveTextures, generateWoodPlankTextures, generateWeatheredFabricTextures, generateRoofTileTextures, generateMusholaTextureSet, generateSwampWaterTexture, generateLeafSprayTexture, tuneFoliageMaterial, generateGrassTuftTexture, generateWaterNormalMap, generateDashboardLeatherTexture, generateSoftParticleTexture, createContactShadowMesh, enableHierarchyShadows, getSharedContactShadowGeo, getSharedContactShadowMat, getSharedContactShadowTexture } from './textures';
import { CIRCUIT_WAYPOINTS, routeCurve, ROUTE_LENGTH_M, ROAD_SAMPLES, roadFrames, LAKE_CENTER_X, LAKE_CENTER_Z, LAKE_WATER_Y, ZONES, CHECKPOINTS, getZoneAtT, smoothstep01, wrapAngle, GRID_MIN, GRID_MAX, GRID_CELL, GRID_DIM, roadGrid, naturalRollingH, HUB_CEN_X, HUB_CEN_Z, HUB_CEN_Y, HUB_NORTH_X, HUB_NORTH_Z, HUB_NORTH_Y, SWAMP_CENTER_X, SWAMP_CENTER_Z, SWAMP_WATER_Y, branchPoint, mainPtAtT, BRANCH_SPECS, BRANCH_ROADS, allBranchFrames, queryNearestRoad, WARUNG_FRAME, WARUNG_POS, isNearWarungArea, makeExploreAnchor, makeBranchAnchor, EXPLORE_ANCHORS, EXPLORE_ANCHOR_LIST, campHendraAnchor, LONE_CAMPS, GAS_STATIONS, MUSHOLA_LIST, distToSegmentXZ, isNearExploreZone, computeWorldTerrainHeight, SoundEngine, canvas, renderer, maxAniso, HD_TEX, HD_LEAF, scene, camera, skyUniforms, skyMat, skyDome, hemiLight, sunLight, dCam, warmLightSources, pooledWarmLights, setActiveSectorBuildTag, registerWarmLight, clearWarmLightsByTag, pmremGenerator, updateEnvironmentMap, TIME_PRESETS } from './world-data-audio';
import { RT, getModelUrl } from './runtime';
import { SECTOR_LOADERS } from '../sectors/registry';
import {
  createColonialDoorAssembly,
  createColonialWindowAssembly,
  pickColonialTone
} from '../assets/buildings/colonial-doors-windows';
// =========================================================================
// 5. PBR MATERIALS & PROCEDURAL WORLD GEOMETRY (ZERO EXTERNAL ASSETS!)
// =========================================================================
export const asphaltTex = generateSmoothAsphaltTextures(512, maxAniso);
asphaltTex.map.repeat.set(1, 450);
asphaltTex.normalMap.repeat.set(1, 450);
asphaltTex.roughnessMap.repeat.set(1, 450);

export const roadMat = new THREE.MeshStandardMaterial({
  map: asphaltTex.map, normalMap: asphaltTex.normalMap, normalScale: new THREE.Vector2(0.32, 0.32),
  roughnessMap: asphaltTex.roughnessMap, roughness: 0.52, metalness: 0.07,
  polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
});

export const meadowTex = generateSmoothMeadowTextures(512, maxAniso);
meadowTex.map.repeat.set(360, 360);
export const terrainMat = new THREE.MeshLambertMaterial({
  map: meadowTex.map,
  vertexColors: true
});

export const oakBarkTex = generateSmoothBarkTextures(HD_TEX, false, maxAniso);
export const oakBarkMat = new THREE.MeshLambertMaterial({ map: oakBarkTex.map });

export const pineBarkTex = generateSmoothBarkTextures(HD_TEX, true, maxAniso);
export const pineBarkMat = new THREE.MeshLambertMaterial({ map: pineBarkTex.map });

export const birchBarkTex = generateBirchBarkTextures(HD_TEX, maxAniso);
export const birchBarkMat = new THREE.MeshLambertMaterial({ map: birchBarkTex.map });

export const rockTex = generateRockTextures(HD_TEX, maxAniso);
export const rockMat = new THREE.MeshLambertMaterial({ color: 0x7e7a70, map: rockTex.map });
export const cliffWallMat = new THREE.MeshLambertMaterial({ color: 0x767166, map: rockTex.map, vertexColors: true, side: THREE.DoubleSide });

export const oakLeafTex = generateLeafSprayTexture(HD_LEAF, 'oak', maxAniso);
export const oakLeafMat = new THREE.MeshLambertMaterial({ map: oakLeafTex, alphaTest: 0.36, side: THREE.DoubleSide });
export const treeCrownLeafMat = tuneFoliageMaterial(new THREE.MeshLambertMaterial({
  map: oakLeafTex,
  alphaTest: 0.36,
  side: THREE.DoubleSide,
  vertexColors: true
}));

export const teaLeafTex = generateLeafSprayTexture(HD_LEAF, 'tea', maxAniso);
export const teaCrownLeafMat = tuneFoliageMaterial(new THREE.MeshLambertMaterial({
  map: teaLeafTex,
  alphaTest: 0.30,
  side: THREE.DoubleSide,
  vertexColors: true
}));

export const pineLeafTex = generateLeafSprayTexture(HD_LEAF, 'pine', maxAniso);
export const pineLeafMat = new THREE.MeshLambertMaterial({ map: pineLeafTex, alphaTest: 0.30, side: THREE.DoubleSide });
export const pineCrownLeafMat = tuneFoliageMaterial(new THREE.MeshLambertMaterial({
  map: pineLeafTex,
  alphaTest: 0.30,
  side: THREE.DoubleSide,
  vertexColors: true
}));

export const grassTuftTex = generateGrassTuftTexture(HD_TEX, maxAniso);
export const grassTuftMat = new THREE.MeshLambertMaterial({ map: grassTuftTex, alphaTest: 0.36, side: THREE.DoubleSide });

export const woodFenceMat = new THREE.MeshLambertMaterial({ map: oakBarkTex.map, color: 0x4b3d30 });
export const railSteelMat = new THREE.MeshStandardMaterial({ color: 0x909aa3, roughness: 0.38, metalness: 0.80 });
export const waterNormal1 = generateWaterNormalMap(256);
waterNormal1.repeat.set(12, 12);

export const worldGroup = new THREE.Group();
scene.add(worldGroup);

export function resolveClearPortalOffsets(wx, wz, rotY, baseHalfSpan, minRoadMargin = 1.25) {
  const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
  const findClearX = (dir) => {
    let sx = dir * baseHalfSpan;
    for (let step = 0; step < 20; step++) {
      const px = wx + sx * cosR, pz = wz - sx * sinR;
      const q = queryNearestRoad(px, pz);
      if (!q.frame || q.dist >= q.frame.halfW + minRoadMargin) break;
      sx += dir * 0.85;
    }
    return sx;
  };
  return [findClearX(-1), findClearX(1)];
}
export const gantryPoleObstacles = [];

// Road Ribbon (variable width: narrows along cliff-edge zone!)
{
  const positions = new Float32Array((ROAD_SAMPLES + 1) * 3 * 3);
  const uvs = new Float32Array((ROAD_SAMPLES + 1) * 3 * 2);
  const indices = [];
  for (let i = 0; i <= ROAD_SAMPLES; i++) {
    const f = roadFrames[i % ROAD_SAMPLES];
    const hw = f.halfW;
    const base = i * 3;
    positions[base * 3] = f.x - f.rx * hw; positions[base * 3 + 1] = f.y + 0.032; positions[base * 3 + 2] = f.z - f.rz * hw;
    positions[(base + 1) * 3] = f.x; positions[(base + 1) * 3 + 1] = f.y + 0.068; positions[(base + 1) * 3 + 2] = f.z;
    positions[(base + 2) * 3] = f.x + f.rx * hw; positions[(base + 2) * 3 + 1] = f.y + 0.032; positions[(base + 2) * 3 + 2] = f.z + f.rz * hw;
    const v = i / ROAD_SAMPLES;
    uvs[base * 2] = 0; uvs[base * 2 + 1] = v;
    uvs[(base + 1) * 2] = 0.5; uvs[(base + 1) * 2 + 1] = v;
    uvs[(base + 2) * 2] = 1; uvs[(base + 2) * 2 + 1] = v;
  }
  for (let i = 0; i < ROAD_SAMPLES; i++) {
    for (let c = 0; c < 2; c++) {
      const a = i * 3 + c, b = a + 1, cIdx = (i + 1) * 3 + c, d = cIdx + 1;
      indices.push(a, b, cIdx, b, d, cIdx);
    }
  }
  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  roadGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  roadGeo.setIndex(indices);
  roadGeo.computeVertexNormals();
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  worldGroup.add(roadMesh);
}

// High-resolution grassy roadside verges (eliminates coarse terrain triangle bleeding across asphalt!)
export function buildRoadShoulderRibbon(framesList, isClosed) {
  const n = isClosed ? framesList.length + 1 : framesList.length;
  for (const side of [-1, 1]) {
    const pos = new Float32Array(n * 2 * 3);
    const uv = new Float32Array(n * 2 * 2);
    const col = new Float32Array(n * 2 * 3);
    const idx = [];
    for (let i = 0; i < n; i++) {
      const f = framesList[i % framesList.length];
      const hw = f.halfW;
      const inDist = hw - 0.12;
      const outDist = hw + 6.4;
      const hideLeftCliff = side === -1 && f.cliffBlend > 0.05;
      const inY = hideLeftCliff ? f.y - 0.65 : f.y + 0.015;
      const outY = hideLeftCliff ? f.y - 0.78 : f.y - 0.42;
      const b = i * 2;
      const ix = f.x + f.rx * side * inDist, iz = f.z + f.rz * side * inDist;
      const ox = f.x + f.rx * side * outDist, oz = f.z + f.rz * side * outDist;
      pos[b * 3] = ix; pos[b * 3 + 1] = inY; pos[b * 3 + 2] = iz;
      pos[(b + 1) * 3] = ox; pos[(b + 1) * 3 + 1] = outY; pos[(b + 1) * 3 + 2] = oz;
      uv[b * 2] = ix * 0.11; uv[b * 2 + 1] = iz * 0.11;
      uv[(b + 1) * 2] = ox * 0.11; uv[(b + 1) * 2 + 1] = oz * 0.11;
      col[b * 3] = 0.46; col[b * 3 + 1] = 0.56; col[b * 3 + 2] = 0.36;
      col[(b + 1) * 3] = 0.62; col[(b + 1) * 3 + 1] = 0.80; col[(b + 1) * 3 + 2] = 0.50;
    }
    for (let i = 0; i < n - 1; i++) {
      const f0 = framesList[i % framesList.length];
      const f1 = framesList[(i + 1) % framesList.length];
      if (f0.isBridge && f1.isBridge) continue;
      if (f0.isSwampBridge && f1.isSwampBridge) continue;
      if (f0.isBranch && f0.branchId === 4 && f0.u >= 0.35 && f0.u <= 0.55) continue;
      const a = i * 2, b = a + 1, c = (i + 1) * 2, d = c + 1;
      if (side > 0) idx.push(a, c, b, b, c, d);
      else idx.push(a, b, c, b, d, c);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, terrainMat);
    mesh.receiveShadow = true;
    worldGroup.add(mesh);
  }
}
buildRoadShoulderRibbon(roadFrames, true);

// Center Branch Road Ribbons + Junction Signs (Plang Simpang Hutan)
export const branchRoadMat = roadMat.clone();
{
  branchRoadMat.polygonOffset = true;
  branchRoadMat.polygonOffsetFactor = -2;
  branchRoadMat.polygonOffsetUnits = -2;

  BRANCH_ROADS.forEach((br) => {
    const bFrames = br.frames;
    const n = bFrames.length;
    const pos = new Float32Array(n * 3 * 3);
    const uv = new Float32Array(n * 3 * 2);
    const idx = [];
    for (let i = 0; i < n; i++) {
      const f = bFrames[i];
      const hw = f.halfW;
      const base = i * 3;
      pos[base * 3] = f.x - f.rx * hw; pos[base * 3 + 1] = f.y + 0.028; pos[base * 3 + 2] = f.z - f.rz * hw;
      pos[(base + 1) * 3] = f.x; pos[(base + 1) * 3 + 1] = f.y + 0.062; pos[(base + 1) * 3 + 2] = f.z;
      pos[(base + 2) * 3] = f.x + f.rx * hw; pos[(base + 2) * 3 + 1] = f.y + 0.028; pos[(base + 2) * 3 + 2] = f.z + f.rz * hw;
      const v = f.arcLen / ROUTE_LENGTH_M;
      uv[base * 2] = 0; uv[base * 2 + 1] = v;
      uv[(base + 1) * 2] = 0.5; uv[(base + 1) * 2 + 1] = v;
      uv[(base + 2) * 2] = 1; uv[(base + 2) * 2 + 1] = v;
    }
    for (let i = 0; i < n - 1; i++) {
      if (bFrames[i].isSwampBridge && bFrames[i + 1].isSwampBridge) continue; // Swamp timber boardwalk replaces asphalt seamlessly!
      for (let c = 0; c < 2; c++) {
        const a = i * 3 + c, b = a + 1, cIdx = (i + 1) * 3 + c, d = cIdx + 1;
        idx.push(a, b, cIdx, b, d, cIdx);
      }
    }
    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    bGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    bGeo.setIndex(idx);
    bGeo.computeVertexNormals();
    const bMesh = new THREE.Mesh(bGeo, branchRoadMat);
    bMesh.receiveShadow = true;
    worldGroup.add(bMesh);
    buildRoadShoulderRibbon(bFrames, false);
  });

  function createGantryPanelTex(arrowDir, labelTop, labelSub, distText) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#044d30';
    ctx.fillRect(0, 0, 512, 256);
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(255,255,255,0.05)');
    grad.addColorStop(1, 'rgba(0,0,0,0.20)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Classic Indonesian reflective white inner border
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 9;
    ctx.strokeRect(12, 12, 488, 232);

    // Crisp vector arrow icon on left or right side depending on turn direction
    const arrowLeft = arrowDir === 'left';
    const ax = arrowLeft ? 72 : 440;
    const ay = 94;
    ctx.save();
    ctx.translate(ax, ay);
    if (arrowDir === 'left') ctx.rotate(-0.62);
    else if (arrowDir === 'right') ctx.rotate(0.62);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 4;
    ctx.beginPath();
    ctx.moveTo(0, -35);
    ctx.lineTo(25, -4);
    ctx.lineTo(11, -4);
    ctx.lineTo(11, 35);
    ctx.lineTo(-11, 35);
    ctx.lineTo(-11, -4);
    ctx.lineTo(-25, -4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const textX = arrowLeft ? 130 : 32;
    const maxW = 342;
    ctx.textAlign = 'left';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowOffsetX = 1;
    ctx.shadowOffsetY = 2;
    ctx.shadowBlur = 3;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(labelTop, textX, 78, maxW);
    ctx.fillStyle = '#dcfce7';
    ctx.font = 'italic 600 22px sans-serif';
    ctx.fillText(labelSub, textX, 126, maxW);
    ctx.shadowColor = 'transparent';

    if (distText) {
      ctx.fillStyle = '#022c1b';
      ctx.fillRect(textX - 4, 158, 166, 46);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(textX - 4, 158, 166, 46);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText(distText, textX + 12, 191);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  const gantrySteelMat = new THREE.MeshStandardMaterial({ color: 0x8f9aa5, roughness: 0.42, metalness: 0.68 });
  const gantryFootMat = new THREE.MeshStandardMaterial({ color: 0x565e65, roughness: 0.88 });

  function addOverheadPortalGantry(wx, wz, rotY, roadHalfW, panelsSpec) {
    const panels = panelsSpec.filter(Boolean);
    if (!panels.length) return;
    const count = panels.length;
    const baseHalfSpan = Math.max(roadHalfW + 1.35, count >= 3 ? 6.0 : 5.0);
    const [leftX, rightX] = resolveClearPortalOffsets(wx, wz, rotY, baseHalfSpan, 1.25);
    const span = rightX - leftX;
    const midX = (leftX + rightX) * 0.5;
    const g = new THREE.Group();
    const gy = computeWorldTerrainHeight(wx, wz);
    g.position.set(wx, gy - 0.12, wz);
    g.rotation.y = rotY;

    const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
    const pillarTopY = 6.35;
    for (const sx of [leftX, rightX]) {
      const px = wx + sx * cosR, pz = wz - sx * sinR;
      const localBaseY = Math.min(0, computeWorldTerrainHeight(px, pz) - (gy - 0.12)) - 0.15;
      const poleH = pillarTopY - localBaseY;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.55, 0.62), gantryFootMat);
      foot.position.set(sx, localBaseY + 0.25, 0);
      g.add(foot);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, poleH, 10), gantrySteelMat);
      pole.position.set(sx, localBaseY + poleH * 0.5, 0);
      pole.castShadow = !RT.isMobileDevice;
      g.add(pole);
      const capBend = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), gantrySteelMat);
      capBend.position.set(sx, pillarTopY, 0);
      g.add(capBend);
      gantryPoleObstacles.push({ x: px, z: pz, r: 0.34 });
    }

    // Horizontal steel truss pipes kept slim inside backing center (radius 0.055) while sign faces sit cleanly outside at z = +-0.095!
    for (const barY of [4.90, 5.88]) {
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, span + 0.22, 8), gantrySteelMat);
      beam.rotation.z = Math.PI / 2;
      beam.position.set(midX, barY, 0);
      g.add(beam);
    }

    const innerSpan = Math.min(span - 0.85, count * 4.5 + (count - 1) * 0.24);
    const gap = 0.24;
    const panelW = Math.min(4.5, (innerSpan - gap * (count - 1)) / count);
    const panelH = Math.min(2.3, panelW * 0.54);
    const panelY = 5.39;
    const totalW = count * panelW + (count - 1) * gap;
    const startCenterX = midX - totalW * 0.5 + panelW * 0.5;

    panels.forEach((spec, idx) => {
      const px = startCenterX + idx * (panelW + gap);
      // Thick central casing (z = -0.075..+0.075) completely encloses the 0.055 truss bars so steel NEVER occludes text!
      const backing = new THREE.Mesh(new THREE.BoxGeometry(panelW + 0.10, panelH + 0.10, 0.15), gantrySteelMat);
      backing.position.set(px, panelY, 0);
      g.add(backing);
      const tex = createGantryPanelTex(spec.arrow, spec.top, spec.sub, spec.dist);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.82,
        metalness: 0.04,
        emissive: 0x033822,
        emissiveIntensity: 0.36
      });
      for (const zSign of [1, -1]) {
        const face = new THREE.Mesh(new THREE.PlaneGeometry(panelW, panelH), mat);
        face.position.set(px, panelY, zSign * 0.085);
        if (zSign < 0) face.rotation.y = Math.PI;
        g.add(face);
      }
    });

    worldGroup.add(g);
  }

  const fmtPortalDist = (meters) => meters >= 950
    ? `${(meters / 1000).toFixed(1).replace('.', ',')} km`
    : `${Math.max(120, Math.round(meters / 50) * 50)} m`;

  const getNearestForwardCp = (tMain) => {
    let bestCp = CHECKPOINTS[0], bestDt = Infinity;
    for (let c = 0; c < CHECKPOINTS.length; c++) {
      // Skip Warung Mbah Sari (id=1) from highway overhead directional gantries (shown on map & warung banner instead)
      if (CHECKPOINTS[c].id === 1) continue;
      const dt = (CHECKPOINTS[c].t - tMain + 1) % 1;
      if (dt > 0.010 && dt < bestDt) {
        bestDt = dt;
        bestCp = CHECKPOINTS[c];
      }
    }
    return { cp: bestCp, distM: bestDt * ROUTE_LENGTH_M };
  };

  // Destination metadata for every branch end connected to main road
  const BRANCH_DEST_INFO = {
    '0-start': { top: 'Simpang Tengah', sub: 'Danau & Pinus (Pintasan)' },
    '0-end': { top: 'Simpang Utara', sub: 'Hutan Tengah & Rawa' },
    '1-start': { top: 'Kampung Tengah', sub: 'Jalur Tengah Barat–Timur' },
    '1-end': { top: 'Simpang Tengah', sub: 'Kampung Tengah & Lembah' },
    '2-end': { top: 'Simpang Utara', sub: 'Dusun Simpang & Danau' },
    '3-start': { top: 'Pasar Malam', sub: 'Kebun Teh & Pasar Desa' },
    '3-end': { top: 'Kebun Teh Selatan', sub: 'Perkebunan Teh & Pasar' },
    '4-start': { top: 'Terowongan Batu', sub: 'Gardu Listrik Timur' },
    '4-end': { top: 'Gardu Timur', sub: 'Terowongan & Bukit Timur' },
    '5-start': { top: 'Rawa & Makam', sub: 'Rawa Berkabut & Kuburan' },
    '5-end': { top: 'Kuburan Keramat', sub: 'Dusun Kosong & Rawa' },
    '6-start': { top: 'Pabrik Kayu Tua', sub: 'Jalur Industri Barat' },
    '6-end': { top: 'Pabrik Kayu Barat', sub: 'Kawasan Pabrik & Pinus' },
    '7-start': { top: 'Menara Pandang', sub: 'Lingkar Lembah Selatan' },
    '7-end': { top: 'Menara Pandang', sub: 'Lembah & Tebing Selatan' },
    '8-start': { top: 'Sekolah Tua 1938', sub: 'Kampus Kolonial Selatan' },
    '8-end': { top: 'Sekolah Kolonial', sub: 'Aula Tua & Rumah Guru' }
  };

  // Collect every main-road fork endpoint + Dermaga turnoff into clusters so 4-way intersections get all 3 directions!
  const forkEvents = [];
  BRANCH_ROADS.forEach((br) => {
    [
      { end: 'start', f: br.frames[0], lookF: br.frames[Math.min(42, br.frames.length - 1)] },
      { end: 'end', f: br.frames[br.frames.length - 1], lookF: br.frames[Math.max(0, br.frames.length - 43)] }
    ].forEach(({ end, f, lookF }) => {
      const rf = roadFrames[f.mainIdx];
      if (Math.hypot(f.x - rf.x, f.z - rf.z) > 12) return; // Skip interior hub starts like BR 2 start
      const sideDot = (lookF.x - rf.x) * rf.rx + (lookF.z - rf.z) * rf.rz;
      const info = BRANCH_DEST_INFO[`${br.id}-${end}`] || { top: br.name.slice(0, 18), sub: 'Jalur Cabang' };
      forkEvents.push({
        t: rf.t,
        side: sideDot < 0 ? 'left' : 'right',
        panel: {
          arrow: sideDot < 0 ? 'left' : 'right',
          top: info.top,
          sub: info.sub,
          dist: fmtPortalDist(br.length * 0.45)
        }
      });
    });
  });
  // Include Dermaga turnoff on main road at t = 0.628
  forkEvents.push({
    t: EXPLORE_ANCHORS.pier.t,
    side: EXPLORE_ANCHORS.pier.sign < 0 ? 'left' : 'right',
    panel: {
      arrow: EXPLORE_ANCHORS.pier.sign < 0 ? 'left' : 'right',
      top: 'Dermaga Danau',
      sub: 'Jln. Setapak & Perahu',
      dist: '120 m'
    }
  });

  // Sort along main circuit and group nearby forks (< ~55m apart) into single 2-way or 3-way portal gantries
  forkEvents.sort((a, b) => a.t - b.t);
  const forkClusters = [];
  forkEvents.forEach((ev) => {
    const prev = forkClusters[forkClusters.length - 1];
    if (prev && Math.abs(ev.t - prev.t) < 0.014 && !prev[ev.side]) {
      prev[ev.side] = ev.panel;
    } else {
      forkClusters.push({ t: ev.t, left: ev.side === 'left' ? ev.panel : null, right: ev.side === 'right' ? ev.panel : null });
    }
  });

  forkClusters.forEach((cl) => {
    const fwd = getNearestForwardCp(cl.t);
    const nextZone = getZoneAtT((cl.t + 0.06) % 1);
    const mainPanel = {
      arrow: 'up',
      top: fwd.cp.label,
      sub: nextZone ? nextZone.name : 'Jalur Lingkar Utama',
      dist: fmtPortalDist(fwd.distM)
    };
    const panels = [];
    if (cl.left) panels.push(cl.left);
    panels.push(mainPanel);
    if (cl.right) panels.push(cl.right);

    // Place highway direction portal ~30-50m ahead of Y-fork where both poles sit strictly outside all road edges!
    const baseIdx = Math.floor(cl.t * ROAD_SAMPLES);
    const baseHalf = Math.max(4.65 + 1.35, panels.length >= 3 ? 6.0 : 5.0);
    let bestRf = roadFrames[(baseIdx - 24 + ROAD_SAMPLES) % ROAD_SAMPLES];
    let bestSpanScore = Infinity;
    for (let lead = 22; lead <= 44; lead += 2) {
      const cand = roadFrames[(baseIdx - lead + ROAD_SAMPLES) % ROAD_SAMPLES];
      if (!cand || cand.isBridge) continue;
      if (Math.hypot(cand.x - WARUNG_POS.x, cand.z - WARUNG_POS.z) < 16) continue;
      const [lx, rx] = resolveClearPortalOffsets(cand.x, cand.z, cand.heading, baseHalf, 1.35);
      const score = (rx - lx) + lead * 0.02;
      if (score < bestSpanScore) { bestSpanScore = score; bestRf = cand; }
      if (rx - lx <= baseHalf * 2 + 0.05) { bestRf = cand; break; }
    }
    addOverheadPortalGantry(bestRf.x, bestRf.z, bestRf.heading, bestRf.halfW, panels);
  });

  // Interior Hub Portals: Simpang Tengah (4-way perempatan) & Simpang Utara
  addOverheadPortalGantry(HUB_CEN_X, HUB_CEN_Z + 14.0, 0.0, 4.3, [
    { arrow: 'left', top: 'Hutan Pinus Barat', sub: 'Kampung Tengah • Simpang', dist: '780 m' },
    { arrow: 'up', top: 'Danau & Utara', sub: 'Pos Hendra • Lembah', dist: '680 m' },
    { arrow: 'right', top: 'Lembah Rumput', sub: 'Pasar Malam & Tebing', dist: '620 m' }
  ]);
  addOverheadPortalGantry(HUB_NORTH_X - 8.5, HUB_NORTH_Z - 4.0, 0.58, 4.3, [
    { arrow: 'left', top: 'Simpang Tengah', sub: 'Kampung & Hutan Awal', dist: '520 m' },
    { arrow: 'up', top: 'Danau Kabut Utara', sub: 'Pos Tepi Danau Hendra', dist: '380 m' },
    { arrow: 'right', top: 'Lembah Timur Laut', sub: 'Gerbang Lembah', dist: '640 m' }
  ]);
}

// Bridge (grouped for distance culling)
export const bridgeGroup = new THREE.Group();
worldGroup.add(bridgeGroup);
{
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x4b525a, roughness: 0.72, metalness: 0.25 });
  const pillarGeo = new THREE.CylinderGeometry(0.45, 0.55, 7, 10);
  for (let i = 0; i < ROAD_SAMPLES; i += 4) {
    const f = roadFrames[i];
    if (!f.isBridge) continue;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.45, 9.0), deckMat);
    deck.position.set(f.x, f.y - 0.24, f.z); deck.rotation.y = f.heading;
    deck.receiveShadow = true; deck.castShadow = true;
    bridgeGroup.add(deck);
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.95, 9.0), woodFenceMat);
      rail.position.set(f.x + f.rx * side * 4.85, f.y + 0.48, f.z + f.rz * side * 4.85);
      rail.rotation.y = f.heading; rail.castShadow = true;
      bridgeGroup.add(rail);
    }
    if (i % 16 === 0) {
      for (const side of [-1, 1]) {
        const pil = new THREE.Mesh(pillarGeo, deckMat);
        pil.position.set(f.x + f.rx * side * 3.8, f.y - 3.6, f.z + f.rz * side * 3.8);
        bridgeGroup.add(pil);
      }
    }
  }
}

// Lake & Misty Peat Swamp Water + Wooden Swamp Boardwalk + Mountain Stone Tunnel
export const swampGroup = new THREE.Group();
worldGroup.add(swampGroup);
export const tunnelGroup = new THREE.Group();
worldGroup.add(tunnelGroup);
{
  const lakeMat = new THREE.MeshStandardMaterial({
    color: 0x15414a, normalMap: waterNormal1, normalScale: new THREE.Vector2(0.45, 0.45), roughness: 0.08, metalness: 0.85, side: THREE.DoubleSide
  });
  const lakeMesh = new THREE.Mesh(new THREE.CircleGeometry(145, 48), lakeMat);
  lakeMesh.rotation.x = -Math.PI / 2; lakeMesh.scale.set(1.25, 1.0, 1.0);
  lakeMesh.position.set(LAKE_CENTER_X, LAKE_WATER_Y, LAKE_CENTER_Z);
  lakeMesh.receiveShadow = true;
  worldGroup.add(lakeMesh);

  const swampTex = generateSwampWaterTexture(256, maxAniso);
  const swampMat = new THREE.MeshStandardMaterial({
    map: swampTex.map, normalMap: swampTex.normalMap, normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.16, metalness: 0.58, side: THREE.DoubleSide
  });
  const swampMesh = new THREE.Mesh(new THREE.CircleGeometry(165, 44), swampMat);
  swampMesh.rotation.x = -Math.PI / 2; swampMesh.scale.set(1.45, 1.0, 1.0);
  swampMesh.position.set(SWAMP_CENTER_X, SWAMP_WATER_Y, SWAMP_CENTER_Z);
  swampMesh.receiveShadow = true;
  worldGroup.add(swampMesh);

  // Rich Timber Causeway Boardwalk across Northern Swamp (BRANCH_SPECS[5], zero asphalt Z-fighting!)
  const swampDeckMat = new THREE.MeshStandardMaterial({
    map: rockTex.map, color: 0x6b4d32, roughness: 0.88
  });
  const sPilGeo = new THREE.CylinderGeometry(0.19, 0.23, 4.5, 6);
  const sFrames = BRANCH_ROADS[5] ? BRANCH_ROADS[5].frames : [];
  for (let i = 0; i < sFrames.length; i += 4) {
    const f = sFrames[i];
    if (!f.isSwampBridge) continue;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.34, 8.8), swampDeckMat);
    deck.position.set(f.x, f.y - 0.11, f.z); deck.rotation.y = f.heading;
    deck.receiveShadow = true; swampGroup.add(deck);
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.88, 8.8), woodFenceMat);
      rail.position.set(f.x + f.rx * side * 4.55, f.y + 0.45, f.z + f.rz * side * 4.55);
      rail.rotation.y = f.heading; swampGroup.add(rail);
      if (i % 12 === 0) {
        const pil = new THREE.Mesh(sPilGeo, woodFenceMat);
        pil.position.set(f.x + f.rx * side * 4.05, f.y - 2.25, f.z + f.rz * side * 4.05);
        swampGroup.add(pil);
      }
    }
    if (i % 24 === 0) {
      const sLantern = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
      sLantern.position.set(f.x + f.rx * 4.55, f.y + 1.15, f.z + f.rz * 4.55);
      swampGroup.add(sLantern);
    }
  }

  // Scatter natural floating lily pads & marsh reeds cleanly in shallow swamp water (away from road!)
  const lilyMat = new THREE.MeshStandardMaterial({ color: 0x3b7a38, roughness: 0.72, side: THREE.DoubleSide });
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x5c7538, roughness: 0.88 });
  const lilyGeo = new THREE.CircleGeometry(0.65, 8, 0.25, Math.PI * 1.75);
  lilyGeo.rotateX(-Math.PI / 2);
  const reedGeo = new THREE.ConeGeometry(0.08, 1.85, 5);
  reedGeo.translate(0, 0.9, 0);
  const sRand = mulberry32(4141);
  const lilyList = [], reedList = [];
  for (let k = 0; k < 140; k++) {
    const ang = sRand() * Math.PI * 2;
    const rad = 16 + sRand() * 135;
    const lx = SWAMP_CENTER_X + Math.cos(ang) * rad * 1.38;
    const lz = SWAMP_CENTER_Z + Math.sin(ang) * rad * 0.92;
    const nr = queryNearestRoad(lx, lz);
    if (!nr.frame || nr.dist < 9.5) continue;
    lilyList.push({ x: lx, y: SWAMP_WATER_Y + 0.03, z: lz, rotY: sRand() * Math.PI * 2, sc: 0.8 + sRand() * 0.9, tint: 1 });
    if (k % 2 === 0) {
      for (let r = 0; r < 3; r++) {
        reedList.push({
          x: lx + (sRand() - 0.5) * 2.4, y: SWAMP_WATER_Y - 0.25, z: lz + (sRand() - 0.5) * 2.4,
          rotX: (sRand() - 0.5) * 0.22, rotY: sRand() * Math.PI * 2, rotZ: (sRand() - 0.5) * 0.22,
          sx: 1, sy: 0.8 + sRand() * 0.65, sz: 1, tint: 1
        });
      }
    }
  }
  const spawnStaticSwamp = (geo, mat, list) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    const d = new THREE.Object3D();
    list.forEach((it, idx) => {
      d.position.set(it.x, it.y, it.z); d.rotation.set(it.rotX || 0, it.rotY || 0, it.rotZ || 0);
      d.scale.set(it.sx || it.sc || 1, it.sy || it.sc || 1, it.sz || it.sc || 1);
      d.updateMatrix(); im.setMatrixAt(idx, d.matrix);
    });
    swampGroup.add(im);
  };
  spawnStaticSwamp(lilyGeo, lilyMat, lilyList);
  spawnStaticSwamp(reedGeo, reedMat, reedList);

  // Continuous Open-Ended Spline Mountain Stone Tunnel on Eastern Highway (BRANCH_SPECS[4], u = 0.36..0.54)
  const rawTunFrames = BRANCH_ROADS[4] ? BRANCH_ROADS[4].frames : [];
  const tunRing = rawTunFrames.filter((f) => f.u >= 0.36 && f.u <= 0.54);
  if (tunRing.length >= 2) {
    const tunConcreteMat = new THREE.MeshStandardMaterial({
      map: rockTex.map, normalMap: rockTex.normalMap, color: 0x3b4048, roughness: 0.88, side: THREE.DoubleSide
    });
    const tunRockCapMat = new THREE.MeshStandardMaterial({
      map: rockTex.map, normalMap: rockTex.normalMap, color: 0x4a453e, roughness: 0.95, side: THREE.DoubleSide
    });
    const tunLampMat = new THREE.MeshBasicMaterial({ color: 0xffc164 });
    const ANG_SEGS = 10;
    const isMainPortalCut = (u: number, c: number) => {
      if (c >= 8 && ((u >= 0.382 && u <= 0.398) || (u >= 0.420 && u <= 0.436))) return true; // Left bypass entry/exit
      if (c <= 1 && (u >= 0.408 && u <= 0.424)) return true; // Right oil maintenance bay entry
      if (c <= 1 && ((u >= 0.456 && u <= 0.472) || (u >= 0.496 && u <= 0.512))) return true; // Right bypass entry/exit
      return false;
    };
    const isRockPortalCut = (u: number, c: number) => {
      if (c >= 7 && u >= 0.380 && u <= 0.438) return true;
      if (c <= 2 && ((u >= 0.406 && u <= 0.442) || (u >= 0.454 && u <= 0.514))) return true;
      return false;
    };
    const buildSplineVault = (radX, radH, jaggedAmp, mat, cutMode = 'none') => {
      const verts = [], uvs = [], indices = [];
      const cols = ANG_SEGS + 1;
      for (let r = 0; r < tunRing.length; r++) {
        const f = tunRing[r];
        const arcU = r * 0.25;
        for (let c = 0; c <= ANG_SEGS; c++) {
          const theta = (c / ANG_SEGS) * Math.PI;
          const jg = jaggedAmp > 0 ? (fbm2D(r * 0.35 + c * 0.5, c * 0.7, 2) - 0.3) * jaggedAmp : 0;
          const lat = Math.cos(theta) * (radX + jg);
          const up = Math.sin(theta) * (radH + jg * 0.8) - 0.35;
          verts.push(f.x + f.rx * lat, f.y + up, f.z + f.rz * lat);
          uvs.push(c / ANG_SEGS * 3.0, arcU);
        }
      }
      for (let r = 0; r < tunRing.length - 1; r++) {
        const uMid = (tunRing[r].u + tunRing[r + 1].u) * 0.5;
        for (let c = 0; c < ANG_SEGS; c++) {
          if (cutMode === 'main' && isMainPortalCut(uMid, c)) continue;
          if (cutMode === 'rock' && isRockPortalCut(uMid, c)) continue;
          const a = r * cols + c, b = a + 1, d = (r + 1) * cols + c, e = d + 1;
          indices.push(a, d, b, b, d, e);
        }
      }
      const gVault = new THREE.BufferGeometry();
      gVault.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      gVault.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      gVault.setIndex(indices);
      gVault.computeVertexNormals();
      const mVault = new THREE.Mesh(gVault, mat);
      mVault.receiveShadow = true;
      tunnelGroup.add(mVault);
    };
    const buildBypassCorridor = (uStart: number, uEnd: number, latOffset: number, radX: number, radH: number, openMainSide: number) => {
      const subRing = tunRing.filter((f) => f.u >= uStart && f.u <= uEnd);
      if (subRing.length < 2) return;
      const verts = [], uvs = [], indices = [];
      const cols = ANG_SEGS + 1;
      for (let r = 0; r < subRing.length; r++) {
        const f = subRing[r];
        for (let c = 0; c <= ANG_SEGS; c++) {
          const theta = (c / ANG_SEGS) * Math.PI;
          const lat = latOffset + Math.cos(theta) * radX;
          const up = Math.sin(theta) * radH - 0.35;
          verts.push(f.x + f.rx * lat, f.y + up, f.z + f.rz * lat);
          uvs.push(c / ANG_SEGS * 2.0, r * 0.25);
        }
      }
      for (let r = 0; r < subRing.length - 1; r++) {
        const isCapPortion = (r < 5 || r > subRing.length - 7);
        for (let c = 0; c < ANG_SEGS; c++) {
          if (isCapPortion && ((openMainSide > 0 && c <= 2) || (openMainSide < 0 && c >= 7))) continue;
          const a = r * cols + c, b = a + 1, d = (r + 1) * cols + c, e = d + 1;
          indices.push(a, d, b, b, d, e);
        }
      }
      const gSub = new THREE.BufferGeometry();
      gSub.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      gSub.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      gSub.setIndex(indices);
      gSub.computeVertexNormals();
      const mSub = new THREE.Mesh(gSub, tunConcreteMat);
      mSub.receiveShadow = true;
      tunnelGroup.add(mSub);
      // Dark asphalt bed inside the service bypass corridor
      for (let r = 0; r < subRing.length - 1; r += 2) {
        const f = subRing[r];
        const fNext = subRing[Math.min(subRing.length - 1, r + 2)];
        const segLen = Math.hypot(fNext.x - f.x, fNext.z - f.z) + 1.8;
        const bed = new THREE.Mesh(new THREE.BoxGeometry(radX * 2.05, 0.24, segLen), roadMat);
        bed.position.set(f.x + f.rx * latOffset, f.y - 0.12, f.z + f.rz * latOffset);
        bed.rotation.y = f.heading;
        bed.receiveShadow = true;
        tunnelGroup.add(bed);
      }
    };
    buildSplineVault(5.35, 5.25, 0, tunConcreteMat, 'main');
    buildSplineVault(13.8, 12.2, 3.6, tunRockCapMat, 'rock');
    buildBypassCorridor(0.382, 0.436, -10.4, 5.2, 4.45, 1);
    buildBypassCorridor(0.408, 0.440, 8.6, 3.6, 4.15, -1);
    buildBypassCorridor(0.456, 0.512, 10.4, 5.2, 4.45, -1);

    [tunRing[0], tunRing[tunRing.length - 1]].forEach((pf, pIdx) => {
      for (const side of [-1, 1]) {
        const pCol = new THREE.Mesh(new THREE.BoxGeometry(1.6, 5.8, 1.8), tunRockCapMat);
        pCol.position.set(pf.x + pf.rx * side * 5.85, pf.y + 2.6, pf.z + pf.rz * side * 5.85);
        pCol.rotation.y = pf.heading; tunnelGroup.add(pCol);
      }
      const pHead = new THREE.Mesh(new THREE.BoxGeometry(13.4, 1.8, 2.0), tunRockCapMat);
      pHead.position.set(pf.x, pf.y + 5.75, pf.z); pHead.rotation.y = pf.heading; tunnelGroup.add(pHead);
      const ptCan = document.createElement('canvas'); ptCan.width = 512; ptCan.height = 96;
      const ptCtx = ptCan.getContext('2d');
      ptCtx.fillStyle = '#0f172a'; ptCtx.fillRect(0, 0, 512, 96);
      ptCtx.strokeStyle = '#f59e0b'; ptCtx.lineWidth = 6; ptCtx.strokeRect(5, 5, 502, 86);
      ptCtx.fillStyle = '#fde047'; ptCtx.font = 'bold 30px sans-serif'; ptCtx.textAlign = 'center';
      ptCtx.fillText('TEROWONGAN BATU TIMUR', 256, 44);
      ptCtx.fillStyle = '#e2e8f0'; ptCtx.font = 'bold 17px sans-serif';
      ptCtx.fillText('NYALAKAN LAMPU JAUH • JALUR LURUS', 256, 76);
      const ptTex = new THREE.CanvasTexture(ptCan); ptTex.encoding = THREE.sRGBEncoding;
      const ptSign = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.05, 0.14), new THREE.MeshBasicMaterial({ map: ptTex }));
      ptSign.position.set(pf.x, pf.y + 5.25, pf.z);
      ptSign.rotation.y = pf.heading + (pIdx === 1 ? Math.PI : 0);
      tunnelGroup.add(ptSign);
    });
    const tunStripMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    for (let r = 2; r < tunRing.length - 2; r += 6) {
      const lf = tunRing[r];
      for (const side of [-1, 1]) {
        const ref = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.22, 1.4), tunStripMat);
        ref.position.set(lf.x + lf.rx * side * 5.05, lf.y + 1.05, lf.z + lf.rz * side * 5.05);
        ref.rotation.y = lf.heading; tunnelGroup.add(ref);
      }
      if (r % 12 === 2) {
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.36), tunLampMat);
        bulb.position.set(lf.x, lf.y + 4.78, lf.z); bulb.rotation.y = lf.heading;
        tunnelGroup.add(bulb);
        registerWarmLight(lf.x, lf.y + 4.45, lf.z, 0xffaa44, 1.25, 24);
      }
    }
  }
}

// Terrain (Expanded 3100m x 3100m world!)
let _terGridY: Float32Array | null = null;
let _terGridSeg = 300;
const _TER_HALF = 1550;
let _terStep = 3100 / 300;

{
  const terSeg = RT.isMobileDevice ? 190 : 300;
  _terGridSeg = terSeg;
  _terStep = 3100 / terSeg;
  const terGeo = new THREE.PlaneGeometry(3100, 3100, terSeg, terSeg);
  terGeo.rotateX(-Math.PI / 2);
  const pos = terGeo.attributes.position;
  _terGridY = new Float32Array(pos.count);
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i), wz = pos.getZ(i);
    const hy = computeWorldTerrainHeight(wx, wz);
    pos.setY(i, hy);
    _terGridY[i] = hy;
    const near = queryNearestRoad(wx, wz);
    const lakeDist = Math.hypot((wx - LAKE_CENTER_X) / 1.25, wz - LAKE_CENTER_Z);
    const swampDist = Math.hypot((wx - SWAMP_CENTER_X) / 1.45, wz - SWAMP_CENTER_Z);
    let r = 0.68, g = 0.84, b = 0.56;
    if (lakeDist < 126) { r = 0.62; g = 0.56; b = 0.42; }
    else if (swampDist < 165) { r = 0.34; g = 0.44; b = 0.30; }
    else if (near.frame) {
      const zId = near.frame.zone;
      if (zId === 0) { r = 0.72; g = 0.88; b = 0.56; }
      else if (zId === 1) { r = 0.82; g = 0.96; b = 0.58; }
      else if (zId === 2) { r = 0.64; g = 0.82; b = 0.58; }
      else if (zId === 3) { r = 0.52; g = 0.62; b = 0.44; }
      else { r = 0.48; g = 0.64; b = 0.42; }

      if (near.frame.isBranch && near.frame.branchId === 3 && near.frame.u > 0.55) {
        // Vibrant terraced tea plantation lush green in SE hills
        r = 0.58; g = 0.92; b = 0.46;
      } else if (near.frame.isBranch && near.frame.branchId === 6) {
        // Gritty industrial timber yard earth in West plateau
        r = 0.54; g = 0.58; b = 0.44;
      }

      // Rocky granite cliff / ravine tint in Zone 3
      if (near.frame.cliffBlend > 0.15 && near.dist > near.frame.halfW + 0.5 && near.dist < 46) {
        const rockBlend = near.frame.cliffBlend * Math.min(1, (near.dist - near.frame.halfW) / 4.5);
        const patch = 0.42 + fbm2D(wx * 0.05, wz * 0.05, 2) * 0.20;
        r = r * (1 - rockBlend) + patch * rockBlend;
        g = g * (1 - rockBlend) + (patch * 0.95) * rockBlend;
        b = b * (1 - rockBlend) + (patch * 0.88) * rockBlend;
      }
      if (near.dist < near.frame.halfW + 1.5) { r *= 0.86; g *= 0.86; b *= 0.82; }
    }
    colors[i * 3] = r; colors[i * 3 + 1] = g; colors[i * 3 + 2] = b;
  }
  terGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terGeo.computeVertexNormals();
  const terMesh = new THREE.Mesh(terGeo, terrainMat);
  terMesh.receiveShadow = true;
  worldGroup.add(terMesh);
}

/** Exact walkable/drivable floor height of any gas station apron + road-entry ramp. */
export function sampleGasStationFloorY(wx: number, wz: number, refY: number | null = null): number | null {
  if (typeof gasStationGroups === 'undefined' || gasStationGroups.length === 0) return null;
  for (let i = 0; i < gasStationGroups.length; i++) {
    const gs = gasStationGroups[i];
    if (!gs || gs.floorY === undefined) continue;
    const dx = wx - gs.x, dz = wz - gs.z;
    if (dx * dx + dz * dz > 170) continue;
    const lx = dx * gs.cosG - dz * gs.sinG;
    const lz = dx * gs.sinG + dz * gs.cosG;
    if (Math.abs(lx) <= gs.halfX && Math.abs(lz) <= gs.halfZ) {
      // Prevent entities standing below side/back retaining walls from snapping upward onto the roof slab
      if (refY !== null && refY < gs.floorY - 0.65 && lx > -gs.halfX + 0.6) return null;
      return gs.floorY;
    }
    if (gs.rampLen && lx >= -gs.halfX - gs.rampLen && lx < -gs.halfX && Math.abs(lz) <= 7.25) {
      const t = Math.max(0, Math.min(1, (lx - (-gs.halfX - gs.rampLen)) / gs.rampLen));
      const rampStartY = (gs.baseY ?? (gs.floorY - 0.17)) + 0.08 - (gs.rampDrop ?? 0.1);
      return rampStartY * (1 - t) + gs.floorY * t;
    }
  }
  return null;
}

/** Exact visual surface height matching rendered terrain mesh triangles, SPBU slabs, and road/bridge/shoulder ribbons. */
export function sampleVisualTerrainSurfaceY(wx: number, wz: number, refY: number | null = null): number {
  let meshH = computeWorldTerrainHeight(wx, wz);
  if (_terGridY) {
    const gx = (wx + _TER_HALF) / _terStep;
    const gz = (wz + _TER_HALF) / _terStep;
    const ix = Math.max(0, Math.min(_terGridSeg - 1, Math.floor(gx)));
    const iz = Math.max(0, Math.min(_terGridSeg - 1, Math.floor(gz)));
    const fx = Math.max(0, Math.min(1, gx - ix));
    const fz = Math.max(0, Math.min(1, gz - iz));
    const stride = _terGridSeg + 1;
    const h00 = _terGridY[iz * stride + ix];
    const h10 = _terGridY[iz * stride + ix + 1];
    const h01 = _terGridY[(iz + 1) * stride + ix];
    const h11 = _terGridY[(iz + 1) * stride + ix + 1];
    meshH = (fx + fz <= 1)
      ? h00 + fx * (h10 - h00) + fz * (h01 - h00)
      : h11 + (1 - fx) * (h01 - h11) + (1 - fz) * (h10 - h11);
  }
  const gsFloorY = sampleGasStationFloorY(wx, wz, refY);
  if (gsFloorY !== null) meshH = Math.max(meshH, gsFloorY);
  const near = queryNearestRoad(wx, wz);
  if (near?.frame) {
    const qf = near.frame;
    const d = near.dist;
    if (d <= qf.halfW) {
      return Math.max(meshH, qf.y + 0.04);
    }
    if (!qf.isBridge && !qf.isSwampBridge && d < qf.halfW + 6.4) {
      const latSign = (wx - qf.x) * qf.rx + (wz - qf.z) * qf.rz;
      if (latSign < 0 && qf.cliffBlend > 0.05) return meshH;
      const tRib = Math.max(0, Math.min(1, (d - (qf.halfW - 0.12)) / 6.52));
      const ribY = (qf.y + 0.015) * (1 - tRib) + (qf.y - 0.42) * tRib;
      return Math.max(meshH, ribY);
    }
  }
  return meshH;
}

export const CLIFF_LAT = [0.05, 0.55, 2.3, 6.0, 11.8, 20.5];
export const CLIFF_H = [-1.1, 0.75, 4.8, 12.2, 21.0, 28.5];
export function evalCliffSurface(f, cIdx) {
  const cf = Math.min(1, f.cliffBlend * 1.35);
  const distOut = f.halfW + CLIFF_LAT[cIdx];
  const px = f.x - f.rx * distOut;
  const pz = f.z - f.rz * distOut;
  const nRock = fbm2D(px * 0.08 + 4.1, pz * 0.08 + 2.7, 3);
  const nFine = fbm2D(px * 0.22 - 1.3, pz * 0.22 + 5.9, 2);
  const jitterLat = cIdx >= 2 ? (nRock - 0.5) * 2.4 : (cIdx === 1 ? (nFine - 0.5) * 0.28 : 0);
  const wx = f.x - f.rx * (distOut + jitterLat);
  const wz = f.z - f.rz * (distOut + jitterLat);
  const wy = f.y + CLIFF_H[cIdx] * cf + (cIdx >= 2 ? (nRock - 0.35) * 3.8 * cf : 0) - (1 - cf) * 2.8;
  return { x: wx, y: wy, z: wz, nRock, nFine };
}

// High-Resolution Rocky Cliff Wall Ribbon along Zone 3 (sharp rock texture, never spills onto asphalt!)
{
  const cStart = Math.floor(0.640 * ROAD_SAMPLES);
  const cEnd = Math.ceil(0.840 * ROAD_SAMPLES);
  const COLS = 6;
  const rings = [];
  for (let idx = cStart; idx <= cEnd; idx += 2) rings.push(roadFrames[idx % ROAD_SAMPLES]);
  const cPos = new Float32Array(rings.length * COLS * 3);
  const cUvs = new Float32Array(rings.length * COLS * 2);
  const cCols = new Float32Array(rings.length * COLS * 3);
  const cIdx = [];
  const arcU = [0];
  for (let c = 1; c < COLS; c++) {
    arcU.push(arcU[c - 1] + Math.hypot(CLIFF_LAT[c] - CLIFF_LAT[c - 1], CLIFF_H[c] - CLIFF_H[c - 1]));
  }

  let roadArc = 0;
  for (let r = 0; r < rings.length; r++) {
    const f = rings[r];
    if (r > 0) roadArc += Math.hypot(f.x - rings[r - 1].x, f.z - rings[r - 1].z);
    for (let c = 0; c < COLS; c++) {
      const pt = evalCliffSurface(f, c);
      const vi = r * COLS + c;
      cPos[vi * 3] = pt.x; cPos[vi * 3 + 1] = pt.y; cPos[vi * 3 + 2] = pt.z;
      cUvs[vi * 2] = arcU[c] * 0.18; cUvs[vi * 2 + 1] = roadArc * 0.18;
      const moss = c >= 2 && pt.nRock > 0.55 ? (pt.nRock - 0.55) * 1.15 : 0;
      const shade = 0.62 + c * 0.05 + pt.nFine * 0.22;
      cCols[vi * 3] = shade * (1 - moss * 0.35);
      cCols[vi * 3 + 1] = shade * (0.98 + moss * 0.26);
      cCols[vi * 3 + 2] = shade * (0.92 - moss * 0.35);
    }
  }
  for (let r = 0; r < rings.length - 1; r++) {
    for (let c = 0; c < COLS - 1; c++) {
      const a = r * COLS + c, b = a + 1, d = (r + 1) * COLS + c, e = d + 1;
      cIdx.push(a, d, b, b, d, e);
    }
  }
  const cliffGeo = new THREE.BufferGeometry();
  cliffGeo.setAttribute('position', new THREE.BufferAttribute(cPos, 3));
  cliffGeo.setAttribute('uv', new THREE.BufferAttribute(cUvs, 2));
  cliffGeo.setAttribute('color', new THREE.BufferAttribute(cCols, 3));
  cliffGeo.setIndex(cIdx);
  cliffGeo.computeVertexNormals();
  const cliffMesh = new THREE.Mesh(cliffGeo, cliffWallMat);
  cliffMesh.receiveShadow = true;
  cliffMesh.castShadow = true;
  worldGroup.add(cliffMesh);
}

// Procedural Multi-Branch Curved Trees & Organic Botanical Foliage (60 FPS!)
export function appendGeometry(target, geom) {
  const g = geom.index ? geom.toNonIndexed() : geom;
  const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv.array;
  for (let i = 0; i < p.length; i++) target.pos.push(p[i]);
  for (let i = 0; i < n.length; i++) target.norm.push(n[i]);
  for (let i = 0; i < u.length; i++) target.uv.push(u[i]);
}

const _tubePrev = new THREE.Vector3();
const _tubeTan = new THREE.Vector3();
const _tubeUp = new THREE.Vector3(0, 1, 0);
const _tubeSide = new THREE.Vector3();
const _tubeBin = new THREE.Vector3();
export function addCurvedBranchTube(buf, points, radii, rSegs = 6, uvScaleY = 0.35) {
  const rings = points.length;
  if (rings < 2) return;
  const ringVerts = [];
  let vCoord = 0;
  for (let r = 0; r < rings; r++) {
    const pt = points[r];
    if (r === 0) _tubeTan.subVectors(points[1], pt);
    else if (r === rings - 1) _tubeTan.subVectors(pt, points[r - 1]);
    else _tubeTan.subVectors(points[r + 1], points[r - 1]);
    if (r > 0) vCoord += pt.distanceTo(_tubePrev) * uvScaleY;
    _tubePrev.copy(pt);
    if (_tubeTan.lengthSq() < 1e-6) _tubeTan.set(0, 1, 0);
    else _tubeTan.normalize();

    if (Math.abs(_tubeTan.dot(_tubeUp)) > 0.94) _tubeSide.set(1, 0, 0).cross(_tubeTan).normalize();
    else _tubeSide.copy(_tubeUp).cross(_tubeTan).normalize();
    _tubeBin.copy(_tubeTan).cross(_tubeSide).normalize();

    const rad = radii[r];
    const row = [];
    for (let s = 0; s <= rSegs; s++) {
      const ang = (s / rSegs) * Math.PI * 2;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const flute = (r <= 1) ? (1.0 + 0.16 * Math.sin(ang * 4.0 + r * 0.6)) : 1.0;
      const nx = _tubeSide.x * ca + _tubeBin.x * sa;
      const ny = _tubeSide.y * ca + _tubeBin.y * sa;
      const nz = _tubeSide.z * ca + _tubeBin.z * sa;
      row.push({
        x: pt.x + nx * rad * flute,
        y: pt.y + ny * rad * flute,
        z: pt.z + nz * rad * flute,
        nx, ny, nz,
        u: s / rSegs,
        v: vCoord
      });
    }
    ringVerts.push(row);
  }
  for (let r = 0; r < rings - 1; r++) {
    const rowA = ringVerts[r], rowB = ringVerts[r + 1];
    for (let s = 0; s < rSegs; s++) {
      const a = rowA[s], b = rowA[s + 1], c = rowB[s], d = rowB[s + 1];
      buf.pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      buf.norm.push(a.nx, a.ny, a.nz, b.nx, b.ny, b.nz, c.nx, c.ny, c.nz);
      buf.uv.push(a.u, a.v, b.u, b.v, c.u, c.v);
      buf.pos.push(b.x, b.y, b.z, d.x, d.y, d.z, c.x, c.y, c.z);
      buf.norm.push(b.nx, b.ny, b.nz, d.nx, d.ny, d.nz, c.nx, c.ny, c.nz);
      buf.uv.push(b.u, b.v, d.u, d.v, c.u, c.v);
    }
  }
}

export function createForkedTrunkGeo() {
  const buf = { pos: [], norm: [], uv: [] };
  // Organic curving trunk with deep root anchor (-0.78m) & buttress flare
  addCurvedBranchTube(buf, [
    new THREE.Vector3(0.02, -0.78, -0.02),
    new THREE.Vector3(0.0, 0.45, 0.0),
    new THREE.Vector3(0.11, 3.0, 0.03),
    new THREE.Vector3(0.06, 6.2, 0.02)
  ], [0.84, 0.56, 0.40, 0.25], 5, 0.42);

  const boughs = [
    { base: new THREE.Vector3(0.10, 4.5, 0.0),  mid: new THREE.Vector3(1.5, 6.6, 1.0),   tip: new THREE.Vector3(2.8, 8.7, 1.9),   r0: 0.23, r1: 0.14, r2: 0.07 },
    { base: new THREE.Vector3(0.12, 4.9, -0.04),mid: new THREE.Vector3(-1.4, 7.0, 1.2),  tip: new THREE.Vector3(-2.6, 9.2, 2.0),  r0: 0.22, r1: 0.13, r2: 0.065 },
    { base: new THREE.Vector3(0.08, 5.2, 0.0),  mid: new THREE.Vector3(-1.6, 7.2, -1.3), tip: new THREE.Vector3(-2.9, 9.6, -2.1), r0: 0.21, r1: 0.13, r2: 0.065 },
    { base: new THREE.Vector3(0.06, 5.6, 0.02), mid: new THREE.Vector3(1.4, 7.8, -1.4),  tip: new THREE.Vector3(2.5, 10.1, -2.2), r0: 0.20, r1: 0.12, r2: 0.06 },
    { base: new THREE.Vector3(0.06, 6.0, 0.02), mid: new THREE.Vector3(0.25, 9.0, 0.3),  tip: new THREE.Vector3(-0.2, 12.2, 0.2), r0: 0.19, r1: 0.12, r2: 0.055 }
  ];
  for (let i = 0; i < boughs.length; i++) {
    const b = boughs[i];
    addCurvedBranchTube(buf, [b.base, b.mid, b.tip], [b.r0, b.r1, b.r2], 4, 0.45);
    const twigTip = new THREE.Vector3(
      b.tip.x * 0.72 + (i % 2 === 0 ? 0.9 : -0.9),
      b.tip.y + 1.85,
      b.tip.z * 0.72 + (i % 2 === 0 ? -0.8 : 0.8)
    );
    addCurvedBranchTube(buf, [b.mid, twigTip], [b.r1 * 0.82, 0.045], 3, 0.50);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
  return geo;
}

// Volumetric 3D Chamfered & Arched Botanical Leaf Sprays (4 tris/wing — half the vertices, smooth curved silhouettes!)
export const _shellZ = new THREE.Vector3(0, 0, 1);
export const _shellUp = new THREE.Vector3(0, 1, 0);
export const _shellOut = new THREE.Vector3();
export const _shellQuat = new THREE.Quaternion();
export function addCuppedLeafSpray(buf, cx, cy, cz, sz, rand, outX = 0, outY = 0.6, outZ = 1, aspect = 1.0, cupAmt = 0.24, crossed = true) {
  const makeCard = (rotOffset, scaleMul, tiltPitch) => {
    const w = sz * scaleMul, h = sz * aspect * scaleMul;
    const card = new THREE.PlaneGeometry(w, h, 1, 2);
    const sp = card.attributes.position;
    for (let k = 0; k < sp.count; k++) {
      let x = sp.getX(k), y = sp.getY(k);
      const ny = y / (h * 0.5);
      if (Math.abs(ny) > 0.5) x *= 0.78;
      const archZ = (ny === 0 ? 0.14 : -0.18) * w * cupAmt * 2.2;
      sp.setXYZ(k, x, y, archZ);
    }
    card.rotateX(tiltPitch);
    card.rotateZ((rand() - 0.5) * 0.95);
    if (rotOffset !== 0) card.rotateY(rotOffset);
    _shellOut.set(outX + (rand() - 0.5) * 0.36, outY + (rand() - 0.5) * 0.32, outZ + (rand() - 0.5) * 0.36).normalize();
    _shellQuat.setFromUnitVectors(_shellZ, _shellOut);
    card.applyQuaternion(_shellQuat);
    card.translate(cx, cy, cz);
    card.computeVertexNormals();
    appendGeometry(buf, card);
  };
  makeCard(0, 1.0, -0.14);
  if (crossed) makeCard(Math.PI * 0.42, 0.88, 0.16);
}

// Anchors stem base (UV bottom) at (cx,cy,cz) while arching leafy branchlet outward along (outX,outY,outZ)
export function addRadiallyAnchoredSpray(buf, cx, cy, cz, sz, rand, outX, outY, outZ, aspect = 1.05, droopAmt = 0.22, crossed = true) {
  const makeWing = (rotSpin, scaleMul) => {
    const w = sz * scaleMul, h = sz * aspect * scaleMul;
    const card = new THREE.PlaneGeometry(w, h, 1, 2);
    const sp = card.attributes.position;
    for (let k = 0; k < sp.count; k++) {
      let x = sp.getX(k), y = sp.getY(k);
      const ny = y / (h * 0.5);
      if (ny > 0.5) x *= 0.76;
      else if (ny < -0.5) x *= 0.56;
      const distNorm = (ny + 1.0) * 0.5;
      const archZ = (Math.sin(distNorm * Math.PI) * 0.16 - Math.pow(distNorm, 2) * droopAmt) * w;
      sp.setXYZ(k, x, y + h * 0.44, archZ);
    }
    if (rotSpin !== 0) card.rotateY(rotSpin);
    _shellOut.set(outX + (rand() - 0.5) * 0.22, outY + (rand() - 0.5) * 0.16, outZ + (rand() - 0.5) * 0.22).normalize();
    _shellQuat.setFromUnitVectors(_shellUp, _shellOut);
    card.applyQuaternion(_shellQuat);
    card.translate(cx, cy, cz);
    card.computeVertexNormals();
    appendGeometry(buf, card);
  };
  makeWing((rand() - 0.5) * 0.45, 1.0);
  if (crossed) makeWing(Math.PI * 0.46 + (rand() - 0.5) * 0.3, 0.86);
}

// Smooths canopy normals & bakes natural 3D Ambient Occlusion so foliage blends smoothly with zero harsh card seams
export function buildVolumetricCrownGeo(buf, cx, cy, cz, radX, radY, upBias = 0.28, aoMin = 0.42, sphereBlend = 0.86) {
  const pos = buf.pos, norm = buf.norm;
  const vCount = pos.length / 3;
  const colors = new Float32Array(vCount * 3);
  const keepBlend = 1.0 - sphereBlend;
  for (let i = 0; i < vCount; i++) {
    const i3 = i * 3;
    const dx = (pos[i3] - cx) / radX;
    const dy = (pos[i3 + 1] - cy) / radY;
    const dz = (pos[i3 + 2] - cz) / radX;
    let snx = dx, sny = dy * 0.85 + upBias, snz = dz;
    const sLen = Math.hypot(snx, sny, snz) || 1;
    snx /= sLen; sny /= sLen; snz /= sLen;

    let nx = snx * sphereBlend + norm[i3] * keepBlend;
    let ny = sny * sphereBlend + norm[i3 + 1] * keepBlend;
    let nz = snz * sphereBlend + norm[i3 + 2] * keepBlend;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    norm[i3] = nx / nLen; norm[i3 + 1] = ny / nLen; norm[i3 + 2] = nz / nLen;

    const distN = Math.min(1.18, Math.hypot(dx, dy, dz));
    const hN = Math.max(0, Math.min(1, (dy + 0.85) * 0.56));
    const ao = Math.max(aoMin, Math.min(1.05, aoMin + distN * (1 - aoMin) * 0.58 + hN * 0.30));
    colors[i3] = ao * 0.96;
    colors[i3 + 1] = ao;
    colors[i3 + 2] = ao * 0.93;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

export function createBroadleafCrownGeo() {
  const buf = { pos: [], norm: [], uv: [] };
  const rand = mulberry32(4242);
  // 5 asymmetric botanical sub-canopy lobes aligned directly around the bough tips of createForkedTrunkGeo()
  const lobes = [
    { x: 2.5,  y: 9.4,  z: 1.7,  rad: 2.35, sprays: RT.isMobileDevice ? 3 : 4 },
    { x: -2.4, y: 9.9,  z: 1.8,  rad: 2.25, sprays: RT.isMobileDevice ? 3 : 4 },
    { x: -2.6, y: 10.3, z: -1.9, rad: 2.30, sprays: RT.isMobileDevice ? 3 : 4 },
    { x: 2.3,  y: 10.8, z: -2.0, rad: 2.20, sprays: RT.isMobileDevice ? 3 : 4 },
    { x: -0.1, y: 12.6, z: 0.1,  rad: 2.75, sprays: RT.isMobileDevice ? 4 : 5 }
  ];
  for (const lb of lobes) {
    for (let i = 0; i < lb.sprays; i++) {
      const ang = (i / lb.sprays) * Math.PI * 2 + rand() * 0.7;
      const elev = (i === 0 ? 0.75 : (0.15 + rand() * 0.55));
      const dx = Math.cos(ang), dz = Math.sin(ang);
      const r = i === 0 ? 0.25 : (0.35 + rand() * 0.75);
      const px = lb.x + dx * r * 0.8;
      const py = lb.y + (elev - 0.35) * lb.rad * 0.55;
      const pz = lb.z + dz * r * 0.8;
      const sz = 2.2 + rand() * 0.95;
      addRadiallyAnchoredSpray(buf, px, py, pz, sz, rand, dx, 0.38 + elev * 0.55, dz, 1.02, 0.20, i < 3);
    }
  }
  return buildVolumetricCrownGeo(buf, 0, 10.6, 0, 4.9, 3.8, 0.32, 0.42, 0.86);
}

export function createPineTrunkGeo() {
  const buf = { pos: [], norm: [], uv: [] };
  addCurvedBranchTube(buf, [
    new THREE.Vector3(0, -0.78, 0),
    new THREE.Vector3(0.02, 0.45, 0.01),
    new THREE.Vector3(0.14, 6.2, -0.05),
    new THREE.Vector3(-0.06, 12.5, 0.05),
    new THREE.Vector3(-0.02, 17.5, 0.0)
  ], [0.76, 0.48, 0.32, 0.18, 0.06], 5, 0.38);

  for (let b = 0; b < 7; b++) {
    const by = 4.4 + b * 1.55;
    const ang = b * 2.39996 + 0.4;
    const len = Math.max(0.85, 2.75 - b * 0.26);
    const dx = Math.cos(ang), dz = Math.sin(ang);
    addCurvedBranchTube(buf, [
      new THREE.Vector3(0, by, 0),
      new THREE.Vector3(dx * len * 0.55, by + 0.12, dz * len * 0.55),
      new THREE.Vector3(dx * len, by - 0.10, dz * len)
    ], [0.092 - b * 0.005, 0.052, 0.022], 3, 0.5);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
  return geo;
}

export function createPineCrownGeo() {
  const buf = { pos: [], norm: [], uv: [] };
  const rand = mulberry32(808);
  // 7 crisp spiraled drooping pine tiers (~176 tris total instead of 584!)
  const tiers = [
    { y: 4.5,  count: 4, sz: 3.10, dy: -0.02 },
    { y: 6.4,  count: 4, sz: 2.85, dy: 0.04 },
    { y: 8.3,  count: 4, sz: 2.55, dy: 0.10 },
    { y: 10.2, count: 4, sz: 2.25, dy: 0.16 },
    { y: 12.1, count: 3, sz: 1.95, dy: 0.24 },
    { y: 14.0, count: 3, sz: 1.65, dy: 0.34 },
    { y: 15.8, count: 3, sz: 1.32, dy: 0.52 }
  ];
  for (let ti = 0; ti < tiers.length; ti++) {
    const tier = tiers[ti];
    const bCount = RT.isMobileDevice && ti < 4 ? tier.count - 1 : tier.count;
    for (let b = 0; b < bCount; b++) {
      const ang = (b / bCount) * Math.PI * 2 + ti * 0.78 + (rand() - 0.5) * 0.28;
      const dx = Math.sin(ang), dz = Math.cos(ang);
      addRadiallyAnchoredSpray(buf, dx * 0.20, tier.y + (rand() - 0.5) * 0.24, dz * 0.20, tier.sz * 0.94, rand, dx, tier.dy + (rand() - 0.5) * 0.08, dz, 1.08, 0.24, ti < 4);
    }
  }
  addRadiallyAnchoredSpray(buf, 0, 16.8, 0, 1.25, rand, 0.08, 1.0, 0.08, 1.35, 0.08, true);
  return buildVolumetricCrownGeo(buf, 0, 10.6, 0, 3.6, 7.2, 0.24, 0.40, 0.85);
}

export function createBirchTrunkGeo() {
  const buf = { pos: [], norm: [], uv: [] };
  addCurvedBranchTube(buf, [
    new THREE.Vector3(0, -0.78, 0),
    new THREE.Vector3(0.02, 0.45, 0.02),
    new THREE.Vector3(0.18, 4.4, -0.05),
    new THREE.Vector3(-0.10, 9.2, 0.10),
    new THREE.Vector3(0.10, 13.4, -0.04)
  ], [0.54, 0.34, 0.24, 0.16, 0.075], 5, 0.44);

  addCurvedBranchTube(buf, [
    new THREE.Vector3(0.14, 4.6, -0.03),
    new THREE.Vector3(0.75, 8.0, -0.45),
    new THREE.Vector3(1.15, 11.8, -0.65)
  ], [0.16, 0.10, 0.045], 4, 0.46);

  for (let b = 0; b < 3; b++) {
    const ang = b * 2.1 + 0.5;
    const dx = Math.cos(ang), dz = Math.sin(ang);
    const by = 7.8 + b * 1.25;
    addCurvedBranchTube(buf, [
      new THREE.Vector3(0.0, by, 0.0),
      new THREE.Vector3(dx * 1.45, by + 2.2, dz * 1.45)
    ], [0.085, 0.025], 3, 0.50);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
  return geo;
}

export function createBirchCrownGeo() {
  const buf = { pos: [], norm: [], uv: [] };
  const rand = mulberry32(6161);
  const count = RT.isMobileDevice ? 13 : 16;
  for (let i = 0; i < count; i++) {
    const hNorm = (i + 0.4) / count;
    const env = Math.sin(hNorm * Math.PI);
    const r = (0.25 + rand() * 0.75) * (0.45 + env * 1.25);
    const ang = i * 2.39996 + rand() * 0.5;
    const dx = Math.cos(ang), dz = Math.sin(ang);
    const py = 7.4 + hNorm * 7.8;
    const sz = 1.65 + env * 0.75 + rand() * 0.45;
    addRadiallyAnchoredSpray(buf, dx * r * 0.55, py, dz * r * 0.55, sz, rand, dx, 0.42 + (1 - hNorm) * 0.15, dz, 1.05, 0.22, i < count - 5);
  }
  return buildVolumetricCrownGeo(buf, 0, 11.6, 0, 2.8, 4.6, 0.28, 0.44, 0.86);
}

export function createUmbrellaTrunkGeo() {
  const buf = { pos: [], norm: [], uv: [] };
  addCurvedBranchTube(buf, [
    new THREE.Vector3(0, -0.78, 0),
    new THREE.Vector3(0.05, 0.5, 0.02),
    new THREE.Vector3(0.28, 3.2, -0.06),
    new THREE.Vector3(0.18, 6.2, 0.04)
  ], [0.76, 0.52, 0.40, 0.29], 5, 0.42);

  for (let b = 0; b < 5; b++) {
    const ang = b * (Math.PI * 2 / 5) + 0.35;
    const dx = Math.cos(ang), dz = Math.sin(ang);
    const p0 = new THREE.Vector3(0.18, 5.7 + (b % 2) * 0.4, 0.04);
    const p1 = new THREE.Vector3(dx * 2.1, 8.2, dz * 2.1);
    const p2 = new THREE.Vector3(dx * 3.9, 10.2, dz * 3.9);
    addCurvedBranchTube(buf, [p0, p1, p2], [0.20, 0.13, 0.06], 4, 0.45);
    const sideAng = ang + (b % 2 === 0 ? 0.52 : -0.52);
    addCurvedBranchTube(buf, [
      p1,
      new THREE.Vector3(Math.cos(sideAng) * 3.4, 10.6, Math.sin(sideAng) * 3.4)
    ], [0.11, 0.045], 3, 0.50);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
  return geo;
}

export function createUmbrellaCrownGeo() {
  const buf = { pos: [], norm: [], uv: [] };
  const rand = mulberry32(9393);
  const count = RT.isMobileDevice ? 14 : 18;
  for (let i = 0; i < count; i++) {
    const rNorm = Math.sqrt((i + 0.4) / count);
    const r = rNorm * 4.2;
    const ang = i * 2.39996 + rand() * 0.4;
    const dx = Math.cos(ang), dz = Math.sin(ang);
    const domeY = 12.6 - rNorm * rNorm * 2.3 + (rand() - 0.5) * 0.7;
    const sz = 2.25 + (1 - rNorm * 0.25) * 0.90 + rand() * 0.45;
    addRadiallyAnchoredSpray(buf, dx * r * 0.68, domeY - 0.35, dz * r * 0.68, sz, rand, dx * 0.72, 0.65 - rNorm * 0.25, dz * 0.72, 0.96, 0.24, true);
  }
  return buildVolumetricCrownGeo(buf, 0, 11.3, 0, 5.4, 2.7, 0.36, 0.42, 0.86);
}

export function createShrubGeo() {
  const buf = { pos: [], norm: [], uv: [] };
  const rand = mulberry32(3131);
  const count = RT.isMobileDevice ? 7 : 9;
  for (let i = 0; i < count; i++) {
    const isTop = i < 1;
    const ang = (i / Math.max(1, count - 1)) * Math.PI * 2 + rand() * 0.5;
    const dx = isTop ? 0.08 : Math.cos(ang);
    const dz = isTop ? 0.08 : Math.sin(ang);
    const elev = isTop ? 0.94 : (i % 2 === 0 ? 0.36 : 0.64);
    const sz = isTop ? 1.25 : (1.16 + rand() * 0.38);
    addRadiallyAnchoredSpray(buf, dx * 0.14, 0.08 + elev * 0.18, dz * 0.14, sz, rand, dx, elev, dz, 1.02, 0.22, i < 3);
  }
  return buildVolumetricCrownGeo(buf, 0, 0.62, 0, 1.25, 0.98, 0.35, 0.44, 0.86);
}

export function createBoulderGeo(seedVal = 17, flatRatio = 0.68) {
  const geo = new THREE.IcosahedronGeometry(1.0, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n1 = fbm2D(x * 1.8 + seedVal, z * 1.8 + y * 1.3 + seedVal, 3);
    const n2 = fbm2D(y * 3.1 - seedVal, x * 2.7 + z * 2.2, 2);
    const disp = 0.74 + n1 * 0.42 + n2 * 0.16;
    x *= disp; y *= disp * flatRatio; z *= disp;
    if (y < -0.28 * flatRatio) y = -0.28 * flatRatio + (y + 0.28 * flatRatio) * 0.25;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createGrassTuftGeo() {
  const buf = { pos: [], norm: [], uv: [] };
  const rand = mulberry32(712);
  // 4 radially leaning curved grass tufts (16 tris total!)
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + (rand() - 0.5) * 0.35;
    const h = 0.72 + rand() * 0.24;
    const w = 0.80 + rand() * 0.22;
    const g = new THREE.PlaneGeometry(w, h, 1, 2);
    const sp = g.attributes.position;
    for (let k = 0; k < sp.count; k++) {
      let x = sp.getX(k), y = sp.getY(k);
      const dist = (y / h) + 0.5;
      x *= 1.0 - dist * 0.28;
      const lean = dist * dist * 0.24;
      sp.setXYZ(k, x, y + h * 0.42, lean);
    }
    g.rotateY(ang);
    g.computeVertexNormals();
    appendGeometry(buf, g);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
  return geo;
}

export const forkedTrunkGeo = createForkedTrunkGeo();
export const broadleafCrownGeo = createBroadleafCrownGeo();
export const pineTrunkGeo = createPineTrunkGeo();
export const pineCrownGeo = createPineCrownGeo();
export const birchTrunkGeo = createBirchTrunkGeo();
export const birchCrownGeo = createBirchCrownGeo();
export const umbrellaTrunkGeo = createUmbrellaTrunkGeo();
export const umbrellaCrownGeo = createUmbrellaCrownGeo();
export function createCompactBushGeo() {
  const buf = { pos: [], norm: [], uv: [] };
  const rand = mulberry32(4177);
  const count = RT.isMobileDevice ? 6 : 8;
  for (let i = 0; i < count; i++) {
    const isTop = i < 1;
    const ang = (i / Math.max(1, count - 1)) * Math.PI * 2 + rand() * 0.55;
    const dx = isTop ? 0.06 : Math.cos(ang);
    const dz = isTop ? 0.06 : Math.sin(ang);
    const elev = isTop ? 0.92 : (i % 2 === 0 ? 0.34 : 0.62);
    const sz = isTop ? 0.72 : (0.66 + rand() * 0.22);
    addRadiallyAnchoredSpray(buf, dx * 0.09, 0.04 + elev * 0.12, dz * 0.09, sz, rand, dx, elev, dz, 1.02, 0.22, i < 3);
  }
  return buildVolumetricCrownGeo(buf, 0, 0.42, 0, 0.72, 0.58, 0.35, 0.46, 0.86);
}

export const shrubGeo = createShrubGeo();
export const compactBushGeo = createCompactBushGeo();
export const boulderGeoA = createBoulderGeo(17, 0.72);
export const boulderGeoB = createBoulderGeo(53, 0.56);
export const grassTuftGeo = createGrassTuftGeo();
export const fencePostGeo = new THREE.BoxGeometry(0.13, 0.88, 0.13); fencePostGeo.translate(0, 0.44, 0);
export const fenceRailGeo = new THREE.BoxGeometry(0.08, 0.10, 4.2); fenceRailGeo.translate(0, 0.68, 0);
export const guardBeamGeo = new THREE.BoxGeometry(0.08, 0.24, 4.4); guardBeamGeo.translate(0, 0.52, 0);

export const NUM_SECTORS = 32;
export const NUM_BRANCH_SECTORS = 40;
export const TOTAL_SECTORS = NUM_SECTORS + NUM_BRANCH_SECTORS;
export const sectors = [];
export const sectorBuckets = [];
export const sectorCenters = [];
export const sectorBounds = [];
export const sectorProcTreeGroups = [];
export const sectorProcBgGroups = [];
export const sectorGlbTreeGroups = [];
export const extraProcFolMeshes: any[] = [];
export const extraGlbFoliageSpots: any[] = [];
export const glbSharedAssets: {
  bushLeafNear: any[];
  bushLeafFar: any[];
  bushStemNear: any[];
  bushStemFar: any[];
  teaLeafNear: any[];
  teaLeafFar: any[];
  teaStemNear: any[];
  teaStemFar: any[];
  oakLeafMat: any;
  oakBarkMat: any;
  treeTrunkNear: any[];
  treeLeafNear: any[];
} = {
  bushLeafNear: [],
  bushLeafFar: [],
  bushStemNear: [],
  bushStemFar: [],
  teaLeafNear: [],
  teaLeafFar: [],
  teaStemNear: [],
  teaStemFar: [],
  oakLeafMat: null,
  oakBarkMat: null,
  treeTrunkNear: [],
  treeLeafNear: []
};
export let glbTreeReady = false;
let glbPoolUpdater: ((vx: number, vz: number, force?: boolean) => void) | null = null;
let glbPoolGroup: any = null;

export function registerGlbStaticFoliage(mesh: any, wx: number, wy: number, wz: number, rotY: number, sx: number, sy: number, sz: number, kind: 'bush' | 'grass', tint = 1.0) {
  if (RT.activeSectorBuildTag) return;
  if (mesh) extraProcFolMeshes.push(mesh);
  extraGlbFoliageSpots.push({ x: wx, y: wy, z: wz, rotY, sx, sy, sz, kind, tint });
}
RT.lastActiveSector = -1;

export function updateSectorVisibility(viewX, viewZ, curSector, visRadiusOverride = null) {
  const secRadius = 1;
  const glbActive = !!(RT.useGlbTrees && glbTreeReady);
  const qMode = RT.qualityMode;
  const defaultDist = qMode === 'low'
    ? 88
    : (qMode === 'medium'
      ? 118
      : (qMode === 'high' ? (glbActive ? 132 : 135) : (glbActive ? 160 : 155)));
  const visDist = visRadiusOverride !== null ? visRadiusOverride : defaultDist;
  const visDistSq = visDist * visDist;
  const bgDist = qMode === 'low' ? 54 : 82;
  const bgDistSq = bgDist * bgDist;
  for (let s = 0; s < TOTAL_SECTORS; s++) {
    let show = false;
    let distSq = 1e12;
    const b = sectorBounds[s];
    if (b) {
      const dx = viewX < b.minX ? b.minX - viewX : (viewX > b.maxX ? viewX - b.maxX : 0);
      const dz = viewZ < b.minZ ? b.minZ - viewZ : (viewZ > b.maxZ ? viewZ - b.maxZ : 0);
      distSq = dx * dx + dz * dz;
    } else if (sectorCenters[s]) {
      const dx = viewX - sectorCenters[s].x, dz = viewZ - sectorCenters[s].z;
      distSq = dx * dx + dz * dz;
    }
    if (s < NUM_SECTORS && curSector >= 0) {
      const d = Math.min(Math.abs(s - curSector), NUM_SECTORS - Math.abs(s - curSector));
      if (d <= secRadius) show = true;
    }
    if (!show) show = distSq <= visDistSq;
    sectors[s].visible = show;
    if (sectorProcBgGroups[s]) {
      sectorProcBgGroups[s].visible = !glbActive && show && distSq <= bgDistSq;
    }
  }
  if (glbActive && glbPoolUpdater) {
    glbPoolUpdater(viewX, viewZ, false);
  }
}
export const solidObstacles = [];
export const OBS_CELL = 16, OBS_MIN = -1550, OBS_MAX = 1550;
export const OBS_DIM = Math.ceil((OBS_MAX - OBS_MIN) / OBS_CELL);
export const obsGrid = new Array(OBS_DIM * OBS_DIM).fill(null).map(() => []);
export function addSolidObstacle(x, z, r) {
  const ob = { x, z, r, sectorTag: RT.activeSectorBuildTag };
  solidObstacles.push(ob);
  const gx = Math.max(0, Math.min(OBS_DIM - 1, Math.floor((x - OBS_MIN) / OBS_CELL)));
  const gz = Math.max(0, Math.min(OBS_DIM - 1, Math.floor((z - OBS_MIN) / OBS_CELL)));
  obsGrid[gz * OBS_DIM + gx].push(ob);
}
gantryPoleObstacles.forEach((p) => addSolidObstacle(p.x, p.z, p.r));
export function clearSolidObstaclesByTag(tag) {
  for (let i = solidObstacles.length - 1; i >= 0; i--) {
    if (solidObstacles[i].sectorTag === tag) solidObstacles.splice(i, 1);
  }
  for (let k = 0; k < obsGrid.length; k++) {
    const cell = obsGrid[k];
    for (let i = cell.length - 1; i >= 0; i--) {
      if (cell[i].sectorTag === tag) cell.splice(i, 1);
    }
  }
}
export function resolveCircleObstacles(x, z, rad) {
  let rx = x, rz = z, hit = false;
  const gx = Math.max(0, Math.min(OBS_DIM - 1, Math.floor((rx - OBS_MIN) / OBS_CELL)));
  const gz = Math.max(0, Math.min(OBS_DIM - 1, Math.floor((rz - OBS_MIN) / OBS_CELL)));
  for (let dz = -1; dz <= 1; dz++) {
    const nz = gz + dz;
    if (nz < 0 || nz >= OBS_DIM) continue;
    for (let dx = -1; dx <= 1; dx++) {
      const nx = gx + dx;
      if (nx < 0 || nx >= OBS_DIM) continue;
      const list = obsGrid[nz * OBS_DIM + nx];
      for (let i = 0; i < list.length; i++) {
        const ob = list[i];
        const ox = rx - ob.x, oz = rz - ob.z;
        const minR = ob.r + rad;
        const dSq = ox * ox + oz * oz;
        if (dSq < minR * minR && dSq > 0.00001) {
          const d = Math.sqrt(dSq);
          const push = minR - d;
          rx += (ox / d) * push;
          rz += (oz / d) * push;
          hit = true;
        }
      }
    }
  }
  return { x: rx, z: rz, hit };
}

for (let s = 0; s < TOTAL_SECTORS; s++) {
  const grp = new THREE.Group();
  worldGroup.add(grp);
  sectors.push(grp);
  sectorBuckets.push({
    oakShadow: [], oakBg: [],
    pineShadow: [], pineBg: [],
    birchShadow: [], birchBg: [],
    umbrellaShadow: [], umbrellaBg: [],
    shrub: [], rockShadow: [], rockBg: [],
    grass: [], fence: [], rail: []
  });
  if (s < NUM_SECTORS) {
    const mf = roadFrames[Math.floor(((s + 0.5) / NUM_SECTORS) * ROAD_SAMPLES) % ROAD_SAMPLES];
    sectorCenters.push({ x: mf.x, z: mf.z });
  } else {
    const bId = s - NUM_SECTORS;
    const bList = allBranchFrames.filter((bf) => bf.bSec === bId);
    const midF = bList[Math.floor(bList.length * 0.5)] || { x: 0, z: 0 };
    sectorCenters.push({ x: midF.x, z: midF.z });
  }
}

export function spawnInstanced(parent, geo, mat, list, castShadow, tintFn = null) {
  if (list.length === 0) return;
  const mesh = new THREE.InstancedMesh(geo, mat, list.length);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  const d = new THREE.Object3D();
  const c = new THREE.Color();
  for (let i = 0; i < list.length; i++) {
    const it = list[i];
    d.position.set(it.x, it.y, it.z);
    d.rotation.set(it.rotX || 0, it.rotY || 0, it.rotZ || 0);
    d.scale.set(it.sx || it.sc || 1, it.sy || it.sc || 1, it.sz || it.sc || 1);
    d.updateMatrix();
    mesh.setMatrixAt(i, d.matrix);
    if (tintFn) { tintFn(c, it); mesh.setColorAt(i, c); }
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (tintFn) mesh.instanceColor.needsUpdate = true;
  parent.add(mesh);
}

export const propRand = mulberry32(202612);
export const isInsideLake = (px, pz) => Math.hypot((px - LAKE_CENTER_X) / 1.25, pz - LAKE_CENTER_Z) < 126;
export const isInsideSwamp = (px, pz) => Math.hypot((px - SWAMP_CENTER_X) / 1.45, pz - SWAMP_CENTER_Z) < 158;

export const isInTunnelClearance = (near) => near.frame && near.frame.isBranch && near.frame.branchId === 4 && near.frame.u >= 0.33 && near.frame.u <= 0.57 && near.dist < 22.0;

export const tryAddTree = (shadowList, bgList, px, pz, sc, addObs = true, minRoadDist = 6.9) => {
  if (isInsideLake(px, pz) || isNearWarungArea(px, pz) || isNearExploreZone(px, pz)) return;
  const near = queryNearestRoad(px, pz);
  if (!near.frame || near.dist < Math.max(minRoadDist, near.frame.halfW + 2.8)) return;
  if (near.frame.isBridge && near.dist < 15) return;
  if (isInTunnelClearance(near)) return;
  const h0 = computeWorldTerrainHeight(px, pz);
  const minH = Math.min(
    h0,
    computeWorldTerrainHeight(px - 0.45, pz),
    computeWorldTerrainHeight(px + 0.45, pz),
    computeWorldTerrainHeight(px, pz - 0.45),
    computeWorldTerrainHeight(px, pz + 0.45)
  );
  // Sink trunk base slightly on steeper slopes; underground root skirt finishes sealing the contact
  const py = Math.max(h0 - 0.34, minH * 0.45 + h0 * 0.55) - 0.18;
  if (isInsideSwamp(px, pz) && (near.dist < 12.5 || py < SWAMP_WATER_Y + 0.08)) return;
  const item = {
    x: px, y: py, z: pz, groundY: h0,
    rotY: propRand() * Math.PI * 2,
    sx: sc * (0.92 + propRand() * 0.18),
    sy: sc * (0.95 + propRand() * 0.25),
    sz: sc * (0.92 + propRand() * 0.18),
    tint: 0.78 + propRand() * 0.34
  };
  if (near.dist < 18) {
    shadowList.push(item);
  } else {
    bgList.push(item);
  }
  if (addObs || near.dist < 110) addSolidObstacle(px, pz, Math.max(0.52, 0.56 * sc));
};

export const addMixedTree = (b, px, pz, sc, wOak, wPine, wBirch, wUmb, addObs = true, minRoadDist = 6.9) => {
  const r = propRand();
  if (r < wOak) tryAddTree(b.oakShadow, b.oakBg, px, pz, sc, addObs, minRoadDist);
  else if (r < wOak + wPine) tryAddTree(b.pineShadow, b.pineBg, px, pz, sc * 1.02, addObs, minRoadDist);
  else if (r < wOak + wPine + wBirch) tryAddTree(b.birchShadow, b.birchBg, px, pz, sc * 1.05, addObs, minRoadDist);
  else tryAddTree(b.umbrellaShadow, b.umbrellaBg, px, pz, sc * 1.04, addObs, minRoadDist);
};

export const addShrub = (b, px, pz, sc) => {
  if (isInsideLake(px, pz) || isInsideSwamp(px, pz) || isNearWarungArea(px, pz) || isNearExploreZone(px, pz)) return;
  const near = queryNearestRoad(px, pz);
  if (near.dist < 6.2 || isInTunnelClearance(near)) return;
  if (near.frame && near.frame.isBridge && near.dist < 14) return;
  const h0 = computeWorldTerrainHeight(px, pz);
  const minH = Math.min(
    h0,
    computeWorldTerrainHeight(px - 0.65, pz),
    computeWorldTerrainHeight(px + 0.65, pz),
    computeWorldTerrainHeight(px, pz - 0.65),
    computeWorldTerrainHeight(px, pz + 0.65)
  );
  // Clamp sink below center so shrubs stay visible atop grassy mounds without floating on slopes
  const shrubY = Math.max(h0 - 0.09, minH * 0.45 + h0 * 0.55) - 0.05;
  b.shrub.push({
    x: px, y: shrubY, z: pz,
    rotY: propRand() * Math.PI * 2,
    sx: sc * (0.9 + propRand() * 0.3),
    sy: sc * (0.85 + propRand() * 0.35),
    sz: sc * (0.9 + propRand() * 0.3),
    tint: 0.78 + propRand() * 0.34
  });
};

export const addGroundedGrass = (b, gx, gz, sc) => {
  if (isInsideLake(gx, gz) || isInsideSwamp(gx, gz) || isNearWarungArea(gx, gz) || isNearExploreZone(gx, gz)) return;
  const near = queryNearestRoad(gx, gz);
  if (!near.frame || near.dist < near.frame.halfW + 0.95 || isInTunnelClearance(near)) return;
  if (near.frame.isBridge && near.dist < 14) return;
  const hC = computeWorldTerrainHeight(gx, gz);
  const h1 = computeWorldTerrainHeight(gx + 0.65, gz);
  const h2 = computeWorldTerrainHeight(gx - 0.65, gz);
  const h3 = computeWorldTerrainHeight(gx, gz + 0.65);
  const h4 = computeWorldTerrainHeight(gx, gz - 0.65);
  const minH = Math.min(hC, h1, h2, h3, h4);
  const maxH = Math.max(hC, h1, h2, h3, h4);
  if (maxH - minH > 0.55) return;
  b.grass.push({
    x: gx, y: minH - 0.08, z: gz,
    rotY: propRand() * Math.PI, sc
  });
};

export const addRockCluster = (b, px, pz, baseScale, withVegetation = true) => {
  if (isInsideLake(px, pz) || isInsideSwamp(px, pz) || isNearWarungArea(px, pz) || isNearExploreZone(px, pz)) return;
  const near = queryNearestRoad(px, pz);
  if (!near.frame || near.dist < near.frame.halfW + baseScale * 0.85 + 1.4 || isInTunnelClearance(near)) return;
  if (near.frame.isBridge && near.dist < 16) return;
  const mainH = computeWorldTerrainHeight(px, pz) - 0.18 * baseScale;
  const mainList = near.dist < 20 ? b.rockShadow : b.rockBg;
  mainList.push({
    x: px, y: mainH, z: pz,
    rotX: (propRand() - 0.5) * 0.32,
    rotY: propRand() * Math.PI * 2,
    rotZ: (propRand() - 0.5) * 0.32,
    sx: baseScale * (0.85 + propRand() * 0.45),
    sy: baseScale * (0.72 + propRand() * 0.50),
    sz: baseScale * (0.85 + propRand() * 0.45),
    tint: 0.60 + propRand() * 0.28,
    variant: propRand() < 0.55 ? 0 : 1
  });
  addSolidObstacle(px, pz, baseScale * 0.88);

  const subs = 1 + Math.floor(propRand() * 3);
  for (let k = 0; k < subs; k++) {
    const ang = propRand() * Math.PI * 2;
    const rad = baseScale * (0.9 + propRand() * 1.35);
    const sx = px + Math.cos(ang) * rad, sz = pz + Math.sin(ang) * rad;
    const sNear = queryNearestRoad(sx, sz);
    if (sNear.dist < 6.0 || isInsideLake(sx, sz)) continue;
    const subSc = baseScale * (0.35 + propRand() * 0.45);
    mainList.push({
      x: sx, y: computeWorldTerrainHeight(sx, sz) - 0.15 * subSc, z: sz,
      rotX: (propRand() - 0.5) * 0.45,
      rotY: propRand() * Math.PI * 2,
      rotZ: (propRand() - 0.5) * 0.45,
      sx: subSc * (0.85 + propRand() * 0.4),
      sy: subSc * (0.75 + propRand() * 0.45),
      sz: subSc * (0.85 + propRand() * 0.4),
      tint: 0.74 + propRand() * 0.32,
      variant: propRand() < 0.5 ? 0 : 1
    });
    addSolidObstacle(sx, sz, subSc * 0.82);
  }

  if (withVegetation) {
    const grasses = 3 + Math.floor(propRand() * 4);
    for (let g = 0; g < grasses; g++) {
      const ang = propRand() * Math.PI * 2;
      const rad = baseScale * (0.75 + propRand() * 1.8);
      addGroundedGrass(b, px + Math.cos(ang) * rad, pz + Math.sin(ang) * rad, 0.9 + propRand() * 0.75);
    }
    if (propRand() < 0.65) {
      const ang = propRand() * Math.PI * 2;
      addShrub(b, px + Math.cos(ang) * (baseScale * 1.15 + 0.6), pz + Math.sin(ang) * (baseScale * 1.15 + 0.6), 0.75 + propRand() * 0.65);
    }
  }
};

for (let i = 0; i < ROAD_SAMPLES; i += 5) {
  const f = roadFrames[i];
  if (f.isBridge) continue;
  const sIdx = Math.min(NUM_SECTORS - 1, Math.floor((i / ROAD_SAMPLES) * NUM_SECTORS));
  const b = sectorBuckets[sIdx];

  if (f.zone === 0) {
    // Dense sunlit forest tunnel + multi-layer woodland depth (broadleaf forest only)
    for (const side of [-1, 1]) {
      const edgeDist = 6.9 + propRand() * 1.8;
      const ex = f.x + f.rx * side * edgeDist + f.tx * (propRand() - 0.5) * 3.5;
      const ez = f.z + f.rz * side * edgeDist + f.tz * (propRand() - 0.5) * 3.5;
      addMixedTree(b, ex, ez, 1.02 + propRand() * 0.32, 0.50, 0.0, 0.26, 0.24, true, 6.8);

      for (let d = 0; d < 5; d++) {
        const dist = 11.5 + Math.pow(propRand(), 0.78) * 102;
        const px = f.x + f.rx * side * dist + f.tx * (propRand() - 0.5) * 9;
        const pz = f.z + f.rz * side * dist + f.tz * (propRand() - 0.5) * 9;
        addMixedTree(b, px, pz, 1.0 + propRand() * 0.48, 0.48, 0.0, 0.28, 0.24, true, 7.2);
      }

      for (let sh = 0; sh < 2; sh++) {
        const sDist = 7.4 + propRand() * 26;
        addShrub(b, f.x + f.rx * side * sDist + f.tx * (propRand() - 0.5) * 7, f.z + f.rz * side * sDist + f.tz * (propRand() - 0.5) * 7, 0.8 + propRand() * 0.65);
      }
      if (propRand() < 0.22) {
        const rDist = 11 + propRand() * 52;
        addRockCluster(b, f.x + f.rx * side * rDist + f.tx * (propRand() - 0.5) * 6, f.z + f.rz * side * rDist + f.tz * (propRand() - 0.5) * 6, 1.1 + propRand() * 1.6, true);
      }
    }
  } else if (f.zone === 1) {
    // Rolling hillside meadows with boulder outcrops, grass tufts, shrubs & tree groves
    for (const side of [-1, 1]) {
      const fx = f.x + f.rx * side * 6.2, fz = f.z + f.rz * side * 6.2;
      b.fence.push({ x: fx, y: computeWorldTerrainHeight(fx, fz) - 0.05, z: fz, rotY: f.heading });
    }
    for (const side of [-1, 1]) {
      for (let d = 0; d < 3; d++) {
        const dist = 16 + propRand() * 94;
        const px = f.x + f.rx * side * dist + f.tx * (propRand() - 0.5) * 9;
        const pz = f.z + f.rz * side * dist + f.tz * (propRand() - 0.5) * 9;
        const groveNoise = fbm2D(px * 0.022 + 3.1, pz * 0.022 + 7.4, 2);
        if (groveNoise > 0.36 || d === 0) {
          addMixedTree(b, px, pz, 1.04 + propRand() * 0.45, 0.48, 0.0, 0.30, 0.22, false, 10.5);
        }
      }
      if (propRand() < 0.58) {
        const rDist = 11 + propRand() * 78;
        const rx = f.x + f.rx * side * rDist + f.tx * (propRand() - 0.5) * 8;
        const rz = f.z + f.rz * side * rDist + f.tz * (propRand() - 0.5) * 8;
        addRockCluster(b, rx, rz, 1.35 + propRand() * 2.25, true);
      }
      for (let g = 0; g < 3; g++) {
        const gDist = 7.5 + propRand() * 58;
        addGroundedGrass(b, f.x + f.rx * side * gDist + f.tx * (propRand() - 0.5) * 8, f.z + f.rz * side * gDist + f.tz * (propRand() - 0.5) * 8, 0.9 + propRand() * 0.8);
      }
    }
  } else if (f.zone === 2) {
    // Lakeside lush mixed forest & rocky banks
    for (const side of [-1, 1]) {
      for (let d = 0; d < 4; d++) {
        const dist = 8.5 + propRand() * 90;
        const px = f.x + f.rx * side * dist + f.tx * (propRand() - 0.5) * 8;
        const pz = f.z + f.rz * side * dist + f.tz * (propRand() - 0.5) * 8;
        addMixedTree(b, px, pz, 0.98 + propRand() * 0.44, 0.48, 0.0, 0.28, 0.24, true, 7.2);
      }
      if (propRand() < 0.40) {
        const rDist = 9 + propRand() * 44;
        addRockCluster(b, f.x + f.rx * side * rDist + f.tx * (propRand() - 0.5) * 7, f.z + f.rz * side * rDist + f.tz * (propRand() - 0.5) * 7, 1.2 + propRand() * 1.8, true);
      }
      addShrub(b, f.x + f.rx * side * (7.5 + propRand() * 18), f.z + f.rz * side * (7.5 + propRand() * 18), 0.8 + propRand() * 0.6);
    }
  } else if (f.zone === 3) {
    // Winding cliff-edge pass: boulders, shrubs & grass anchored directly to exact cliff surface!
    for (let cl = 0; cl < 2; cl++) {
      const cCol = cl === 0 ? 1 : (propRand() < 0.5 ? 2 : 3);
      const pt = evalCliffSurface(f, cCol);
      const sc = 1.4 + propRand() * 2.0;
      const nearCl = queryNearestRoad(pt.x, pt.z);
      if (nearCl.frame && nearCl.dist > nearCl.frame.halfW + 0.4) {
        const list = cCol <= 2 ? b.rockShadow : b.rockBg;
        const sx = sc * (0.9 + propRand() * 0.4);
        const sz = sc * (0.9 + propRand() * 0.4);
        const rxPos = pt.x - f.rx * (sc * 0.45);
        const rzPos = pt.z - f.rz * (sc * 0.45);
        list.push({
          x: rxPos, y: pt.y - 0.5, z: rzPos,
          rotX: (propRand() - 0.5) * 0.35, rotY: propRand() * Math.PI * 2, rotZ: (propRand() - 0.5) * 0.35,
          sx, sy: sc * (1.1 + propRand() * 0.8), sz,
          tint: 0.56 + propRand() * 0.28, variant: propRand() < 0.5 ? 0 : 1
        });
        if (cCol <= 2) addSolidObstacle(rxPos, rzPos, Math.max(sx, sz) * 0.72);
      }
    }
    // Grounded grass strictly along the flat curb seam of the cliff wall & outer road shoulder
    for (let cg = 0; cg < 3; cg++) {
      const curbDist = f.halfW + 0.12 + propRand() * 0.36;
      const gx = f.x - f.rx * curbDist + f.tx * (propRand() - 0.5) * 4;
      const gz = f.z - f.rz * curbDist + f.tz * (propRand() - 0.5) * 4;
      b.grass.push({ x: gx, y: f.y - 0.16, z: gz, rotY: propRand() * Math.PI, sc: 0.85 + propRand() * 0.55 });
    }
    if (f.cliffBlend > 0.35 && propRand() < 0.65) {
      const lCol = propRand() < 0.55 ? 1 : 2;
      const sPt = evalCliffSurface(f, lCol);
      b.shrub.push({ x: sPt.x - f.rx * 0.25, y: sPt.y - 0.35, z: sPt.z - f.rz * 0.25, rotY: propRand() * Math.PI * 2, sx: 0.8, sy: 0.8, sz: 0.8, tint: 0.72 + propRand() * 0.25 });
    }
    // Outer shoulder grass strictly on the flat edge (never hanging out over the ravine!)
    const oDist = f.halfW + 0.08 + propRand() * 0.25;
    b.grass.push({ x: f.x + f.rx * oDist, y: f.y - 0.16, z: f.z + f.rz * oDist, rotY: propRand() * Math.PI, sc: 0.75 + propRand() * 0.4 });
    // Ridge trees on upper cliff & deep ravine forest (no pines outside Hutan Pinus!)
    for (let d = 0; d < 3; d++) {
      const inDist = 16 + propRand() * 80;
      addMixedTree(b, f.x - f.rx * inDist + f.tx * (propRand() - 0.5) * 8, f.z - f.rz * inDist + f.tz * (propRand() - 0.5) * 8, 1.0 + propRand() * 0.5, 0.48, 0.0, 0.32, 0.20, false, 12);
      const outDist = 20 + propRand() * 80;
      addMixedTree(b, f.x + f.rx * outDist + f.tx * (propRand() - 0.5) * 8, f.z + f.rz * outDist + f.tz * (propRand() - 0.5) * 8, 1.05 + propRand() * 0.5, 0.48, 0.0, 0.32, 0.20, false, 18);
    }
    if (propRand() < 0.45) {
      addRockCluster(b, f.x + f.rx * (14 + propRand() * 44), f.z + f.rz * (14 + propRand() * 44), 1.6 + propRand() * 2.2, true);
    }
    // Sparse edge warning posts on the cliff brink
    if (i % 15 === 0) {
      const px = f.x + f.rx * (f.halfW + 0.30), pz = f.z + f.rz * (f.halfW + 0.30);
      b.fence.push({ x: px, y: f.y - 0.04, z: pz, rotY: f.heading });
    }
  } else {
    // Zone 4 (Pegunungan Pinus): dedicated pure Pine forest, clear of road & guardrails
    for (const side of [-1, 1]) {
      for (let d = 0; d < 5; d++) {
        const dist = 8.6 + Math.pow(propRand(), 0.78) * 102;
        const px = f.x + f.rx * side * dist + f.tx * (propRand() - 0.5) * 9;
        const pz = f.z + f.rz * side * dist + f.tz * (propRand() - 0.5) * 9;
        addMixedTree(b, px, pz, 0.96 + propRand() * 0.54, 0.0, 1.0, 0.0, 0.0, true, 8.0);
      }
      if (propRand() < 0.45) {
        const rDist = 8.5 + propRand() * 62;
        addRockCluster(b, f.x + f.rx * side * rDist + f.tx * (propRand() - 0.5) * 7, f.z + f.rz * side * rDist + f.tz * (propRand() - 0.5) * 7, 1.3 + propRand() * 2.1, true);
      }
      addShrub(b, f.x + f.rx * side * (7.8 + propRand() * 22), f.z + f.rz * side * (7.8 + propRand() * 22), 0.75 + propRand() * 0.65);
    }
    if (f.curv > 0.045) {
      for (const side of [-1, 1]) {
        b.rail.push({ x: f.x + f.rx * side * (f.halfW + 0.4), y: f.y - 0.02, z: f.z + f.rz * side * (f.halfW + 0.4), rotY: f.heading });
      }
    }
  }

  if (f.zone !== 3) {
    for (let g = 0; g < 3; g++) {
      const side = g % 2 === 0 ? -1 : 1;
      const dist = f.halfW + 1.15 + propRand() * 4.5;
      addGroundedGrass(b, f.x + f.rx * side * dist, f.z + f.rz * side * dist, 0.8 + propRand() * 0.6);
    }
  }
}

export const isOuterBuiltCorridor = (nearF) => {
  if (!nearF || !nearF.isBranch) return false;
  const bid = nearF.branchId, u = nearF.u;
  if (bid === 3 && u >= 0.14 && u <= 0.88) return true; // Pasar Malam & Kampung Pemetik Teh
  if (bid === 9 && u >= 0.14 && u <= 0.88) return true; // Perkebunan Teh Berteras & Gudang Pengeringan
  if (bid === 4 && u >= 0.58 && u <= 0.88) return true; // Gardu Induk Timur
  if (bid === 5 && u >= 0.39 && u <= 0.65) return true; // Kios Pak Mamat, Dusun Kosong & Kuburan
  if (bid === 6 && u >= 0.14 && u <= 0.88) return true; // Kawasan Industri Pabrik Kayu Barat
  if (bid === 7 && u >= 0.14 && u <= 0.88) return true; // Kota Lereng & Menara Pandang Selatan
  if (bid === 8 && u >= 0.24 && u <= 0.80) return true; // Kompleks Kampus Sekolah Kolonial Tua
  return false;
};

// Scatter lush roadside woodland, rocks, shrubs & grass along all center & outer highways
for (let i = 0; i < allBranchFrames.length; i += 5) {
  const f = allBranchFrames[i];
  if (f.branchId === 4 && f.u >= 0.35 && f.u <= 0.55) continue; // Keep tunnel clear
  if (isOuterBuiltCorridor(f)) continue; // Leave built town, industrial, market & cemetery corridors open for buildings!
  const b = sectorBuckets[NUM_SECTORS + f.bSec];
  const isPineZone = f.zone === 4;
  for (const side of [-1, 1]) {
    const edgeDist = (f.halfW || 4.5) + (f.isOuterHighway ? 4.4 : 3.2) + propRand() * 2.8;
    const ex = f.x + f.rx * side * edgeDist + f.tx * (propRand() - 0.5) * 3.5;
    const ez = f.z + f.rz * side * edgeDist + f.tz * (propRand() - 0.5) * 3.5;
    addMixedTree(b, ex, ez, 1.0 + propRand() * 0.38, isPineZone ? 0 : 0.48, isPineZone ? 1 : 0, isPineZone ? 0 : 0.28, isPineZone ? 0 : 0.24, true, f.isOuterHighway ? 8.4 : 7.8);

    const bgCount = f.isOuterHighway ? 2 : 3;
    for (let d = 0; d < bgCount; d++) {
      const dist = 12.5 + Math.pow(propRand(), 0.82) * 82;
      const px = f.x + f.rx * side * dist + f.tx * (propRand() - 0.5) * 8;
      const pz = f.z + f.rz * side * dist + f.tz * (propRand() - 0.5) * 8;
      addMixedTree(b, px, pz, 0.98 + propRand() * 0.48, isPineZone ? 0 : 0.48, isPineZone ? 1 : 0, isPineZone ? 0 : 0.28, isPineZone ? 0 : 0.24, false, 7.2);
    }
    addShrub(b, f.x + f.rx * side * (7.5 + propRand() * 18), f.z + f.rz * side * (7.5 + propRand() * 18), 0.78 + propRand() * 0.6);
    if (propRand() < 0.30) {
      addRockCluster(b, f.x + f.rx * side * (10.5 + propRand() * 38), f.z + f.rz * side * (10.5 + propRand() * 38), 1.1 + propRand() * 1.6, true);
    }
  }
  for (let g = 0; g < 2; g++) {
    const side = g % 2 === 0 ? -1 : 1;
    const dist = f.halfW + 1.1 + propRand() * 4.2;
    addGroundedGrass(b, f.x + f.rx * side * dist, f.z + f.rz * side * dist, 0.8 + propRand() * 0.55);
  }
  if (f.curv > 0.05 && !f.isSwampBridge) {
    for (const side of [-1, 1]) {
      const fx = f.x + f.rx * side * (f.halfW + 0.55), fz = f.z + f.rz * side * (f.halfW + 0.55);
      if (queryNearestRoad(fx, fz).dist > f.halfW + 0.25) {
        b.fence.push({ x: fx, y: computeWorldTerrainHeight(fx, fz) - 0.05, z: fz, rotY: f.heading });
      }
    }
  }
}

// Backfill distant hills & interior forest clearings across the entire expanded 3km valley
for (let gx = -1340; gx <= 1340; gx += 38) {
  for (let gz = -1340; gz <= 1340; gz += 38) {
    const wx = gx + (propRand() - 0.5) * 24;
    const wz = gz + (propRand() - 0.5) * 24;
    if (isInsideLake(wx, wz)) continue;
    const near = queryNearestRoad(wx, wz);
    if (!near.frame || near.dist < 22 || near.dist > 280) continue;
    if (isOuterBuiltCorridor(near.frame) && near.dist < ((near.frame.branchId === 3 || near.frame.branchId === 9) ? 64 : 52)) continue;
    const sIdx = near.frame.isBranch
      ? (NUM_SECTORS + near.frame.bSec)
      : Math.min(NUM_SECTORS - 1, Math.floor((near.frame.idx / ROAD_SAMPLES) * NUM_SECTORS));
    const b = sectorBuckets[sIdx];
    const zId = near.frame.zone;

    if (zId === 1) {
      if (propRand() < 0.55) {
        addRockCluster(b, wx, wz, 1.5 + propRand() * 2.5, true);
      }
      const grove = fbm2D(wx * 0.018 + 5.2, wz * 0.018 + 1.9, 2);
      if (grove > 0.44) {
        const count = 1 + Math.floor(propRand() * 2);
        for (let t = 0; t < count; t++) {
          addMixedTree(b, wx + (propRand() - 0.5) * 16, wz + (propRand() - 0.5) * 16, 1.0 + propRand() * 0.45, 0.50, 0.0, 0.28, 0.22, false, 14);
        }
      }
    } else {
      const count = (zId === 2 || zId === 3 || near.frame.isOuterHighway) ? 1 : 2;
      for (let t = 0; t < count; t++) {
        const tx = wx + (propRand() - 0.5) * 16;
        const tz = wz + (propRand() - 0.5) * 16;
        if (zId === 4) addMixedTree(b, tx, tz, 1.05 + propRand() * 0.52, 0.0, 1.0, 0.0, 0.0, false, 16);
        else addMixedTree(b, tx, tz, 1.02 + propRand() * 0.48, 0.48, 0.0, 0.28, 0.24, false, 14);
      }
      if (propRand() < 0.28) {
        addRockCluster(b, wx + (propRand() - 0.5) * 12, wz + (propRand() - 0.5) * 12, 1.2 + propRand() * 1.9, true);
      }
    }
  }
}

for (let s = 0; s < TOTAL_SECTORS; s++) {
  const grp = sectors[s], b = sectorBuckets[s];
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  const expandList = (list) => {
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (it.x < minX) minX = it.x;
      if (it.x > maxX) maxX = it.x;
      if (it.z < minZ) minZ = it.z;
      if (it.z > maxZ) maxZ = it.z;
    }
  };
  expandList(b.oakShadow); expandList(b.oakBg);
  expandList(b.pineShadow); expandList(b.pineBg);
  expandList(b.birchShadow); expandList(b.birchBg);
  expandList(b.umbrellaShadow); expandList(b.umbrellaBg);
  expandList(b.shrub); expandList(b.rockShadow); expandList(b.rockBg);
  expandList(b.grass); expandList(b.fence); expandList(b.rail);
  if (!Number.isFinite(minX)) {
    const sc = sectorCenters[s] || { x: 0, z: 0 };
    minX = maxX = sc.x; minZ = maxZ = sc.z;
  }
  sectorBounds.push({ minX, maxX, minZ, maxZ });
  const procTreeGrp = new THREE.Group();
  const procBgGrp = new THREE.Group();
  grp.add(procTreeGrp);
  grp.add(procBgGrp);
  sectorProcTreeGroups.push(procTreeGrp);
  sectorProcBgGroups.push(procBgGrp);

  spawnInstanced(procTreeGrp, forkedTrunkGeo, oakBarkMat, b.oakShadow, true);
  spawnInstanced(procTreeGrp, broadleafCrownGeo, treeCrownLeafMat, b.oakShadow, false, (c, it) => c.setRGB(0.84 * it.tint, 0.98 * it.tint, 0.70 * it.tint));
  spawnInstanced(procBgGrp, forkedTrunkGeo, oakBarkMat, b.oakBg, false);
  spawnInstanced(procBgGrp, broadleafCrownGeo, treeCrownLeafMat, b.oakBg, false, (c, it) => c.setRGB(0.84 * it.tint, 0.98 * it.tint, 0.70 * it.tint));

  spawnInstanced(procTreeGrp, pineTrunkGeo, pineBarkMat, b.pineShadow, true);
  spawnInstanced(procTreeGrp, pineCrownGeo, pineCrownLeafMat, b.pineShadow, false, (c, it) => c.setRGB(0.74 * it.tint, 0.92 * it.tint, 0.68 * it.tint));
  spawnInstanced(procBgGrp, pineTrunkGeo, pineBarkMat, b.pineBg, false);
  spawnInstanced(procBgGrp, pineCrownGeo, pineCrownLeafMat, b.pineBg, false, (c, it) => c.setRGB(0.74 * it.tint, 0.92 * it.tint, 0.68 * it.tint));

  spawnInstanced(procTreeGrp, birchTrunkGeo, birchBarkMat, b.birchShadow, true);
  spawnInstanced(procTreeGrp, birchCrownGeo, treeCrownLeafMat, b.birchShadow, false, (c, it) => c.setRGB(0.95 * it.tint, 1.06 * it.tint, 0.66 * it.tint));
  spawnInstanced(procBgGrp, birchTrunkGeo, birchBarkMat, b.birchBg, false);
  spawnInstanced(procBgGrp, birchCrownGeo, treeCrownLeafMat, b.birchBg, false, (c, it) => c.setRGB(0.95 * it.tint, 1.06 * it.tint, 0.66 * it.tint));

  spawnInstanced(procTreeGrp, umbrellaTrunkGeo, oakBarkMat, b.umbrellaShadow, true);
  spawnInstanced(procTreeGrp, umbrellaCrownGeo, treeCrownLeafMat, b.umbrellaShadow, false, (c, it) => c.setRGB(0.78 * it.tint, 0.95 * it.tint, 0.66 * it.tint));
  spawnInstanced(procBgGrp, umbrellaTrunkGeo, oakBarkMat, b.umbrellaBg, false);
  spawnInstanced(procBgGrp, umbrellaCrownGeo, treeCrownLeafMat, b.umbrellaBg, false, (c, it) => c.setRGB(0.78 * it.tint, 0.95 * it.tint, 0.66 * it.tint));

  spawnInstanced(procTreeGrp, shrubGeo, treeCrownLeafMat, b.shrub, false, (c, it) => c.setRGB(0.76 * it.tint, 0.94 * it.tint, 0.64 * it.tint));

  const rockShadowA = b.rockShadow.filter((r) => r.variant === 0);
  const rockShadowB = b.rockShadow.filter((r) => r.variant === 1);
  const rockBgA = b.rockBg.filter((r) => r.variant === 0);
  const rockBgB = b.rockBg.filter((r) => r.variant === 1);
  spawnInstanced(grp, boulderGeoA, rockMat, rockShadowA, true, (c, it) => c.setRGB(it.tint, it.tint, it.tint * 0.97));
  spawnInstanced(grp, boulderGeoB, rockMat, rockShadowB, true, (c, it) => c.setRGB(it.tint, it.tint, it.tint * 0.97));
  spawnInstanced(procBgGrp, boulderGeoA, rockMat, rockBgA, false, (c, it) => c.setRGB(it.tint, it.tint, it.tint * 0.97));
  spawnInstanced(procBgGrp, boulderGeoB, rockMat, rockBgB, false, (c, it) => c.setRGB(it.tint, it.tint, it.tint * 0.97));

  spawnInstanced(procBgGrp, grassTuftGeo, grassTuftMat, b.grass, false);
  spawnInstanced(grp, fencePostGeo, woodFenceMat, b.fence, true);
  spawnInstanced(grp, fenceRailGeo, woodFenceMat, b.fence, false);
  spawnInstanced(grp, fencePostGeo, railSteelMat, b.rail, false);
  spawnInstanced(grp, guardBeamGeo, railSteelMat, b.rail, false);
}

let glbTreeLoadingStarted = false;
const activeFoliageSwappers: Array<{ group: any; lastGlb: boolean; apply: (wantGlb: boolean) => void }> = [];
function syncActiveFoliageSwappers(wantGlb: boolean) {
  for (let i = activeFoliageSwappers.length - 1; i >= 0; i--) {
    const sw = activeFoliageSwappers[i];
    if (!sw.group || !sw.group.parent) {
      activeFoliageSwappers.splice(i, 1);
      continue;
    }
    if (sw.lastGlb !== wantGlb) {
      sw.lastGlb = wantGlb;
      sw.apply(wantGlb);
    }
  }
}

export function setUseGlbTrees(enabled: boolean) {
  RT.useGlbTrees = !!enabled;
  if (RT.useGlbTrees && !glbTreeReady) {
    ensureGlbTreesLoaded();
    return;
  }
  const showGlb = !!(RT.useGlbTrees && glbTreeReady);
  syncActiveFoliageSwappers(showGlb);
  if (!glbTreeReady) return;
  for (let s = 0; s < TOTAL_SECTORS; s++) {
    if (sectorProcTreeGroups[s]) sectorProcTreeGroups[s].visible = !showGlb;
    if (sectorProcBgGroups[s] && showGlb) sectorProcBgGroups[s].visible = false;
  }
  for (let i = 0; i < extraProcFolMeshes.length; i++) {
    if (extraProcFolMeshes[i]) extraProcFolMeshes[i].visible = !showGlb;
  }
  if (glbPoolGroup) glbPoolGroup.visible = showGlb;
  if (showGlb && glbPoolUpdater) {
    const vx = RT.player?.onFoot ? RT.player.x : (RT.car?.x || 0);
    const vz = RT.player?.onFoot ? RT.player.z : (RT.car?.z || 0);
    glbPoolUpdater(vx, vz, true);
  }
  RT.needsPausedRender = true;
}

// Asynchronous loader + 3-tier LOD decimator + frustum-culled global InstancedMesh pool for tree.glb
export function ensureGlbTreesLoaded() {
  if (glbTreeLoadingStarted || glbTreeReady) return;
  glbTreeLoadingStarted = true;
  const downscaleGlbTex = (tex, maxSize, isColor) => {
    if (!tex || !tex.image || !tex.image.width) return tex;
    const tw = tex.image.width, th = tex.image.height;
    if (tw <= maxSize && th <= maxSize) {
      tex.encoding = isColor ? THREE.sRGBEncoding : THREE.LinearEncoding;
      tex.anisotropy = Math.min(2, maxAniso);
      tex.needsUpdate = true;
      return tex;
    }
    const sc = maxSize / Math.max(tw, th);
    const nw = Math.max(32, Math.round(tw * sc));
    const nh = Math.max(32, Math.round(th * sc));
    const cvs = document.createElement('canvas');
    cvs.width = nw; cvs.height = nh;
    const ctx = cvs.getContext('2d');
    if (!ctx) return tex;
    ctx.drawImage(tex.image, 0, 0, nw, nh);
    const out = new THREE.CanvasTexture(cvs);
    out.flipY = tex.flipY;
    out.wrapS = tex.wrapS; out.wrapT = tex.wrapT;
    out.repeat.copy(tex.repeat); out.offset.copy(tex.offset);
    out.rotation = tex.rotation;
    out.center.copy(tex.center);
    out.encoding = isColor ? THREE.sRGBEncoding : THREE.LinearEncoding;
    out.anisotropy = Math.min(2, maxAniso);
    out.minFilter = THREE.LinearMipmapLinearFilter;
    out.magFilter = THREE.LinearFilter;
    out.needsUpdate = true;
    return out;
  };

  // Ranks topology-connected cylindrical branch tubes by surface area (zero melted webs, 100% original bark shape)
  const filterTopBranchTubes = (srcGeo, keepTubeCount) => {
    const posAttr = srcGeo.attributes.position;
    const normAttr = srcGeo.attributes.normal;
    const uvAttr = srcGeo.attributes.uv;
    const idxAttr = srcGeo.index;
    const vertCount = posAttr.count;
    const totalIdx = idxAttr ? idxAttr.count : vertCount;

    const parent = new Int32Array(vertCount);
    for (let i = 0; i < vertCount; i++) parent[i] = i;
    const find = (x) => {
      while (parent[x] !== x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
      }
      return x;
    };
    const unite = (a, b) => {
      const ra = find(a), rb = find(b);
      if (ra !== rb) parent[rb] = ra;
    };

    for (let i = 0; i + 2 < totalIdx; i += 3) {
      const ia = idxAttr ? idxAttr.getX(i) : i;
      const ib = idxAttr ? idxAttr.getX(i + 1) : i + 1;
      const ic = idxAttr ? idxAttr.getX(i + 2) : i + 2;
      unite(ia, ib);
      unite(ib, ic);
    }

    const tubeAreas = new Map();
    for (let i = 0; i + 2 < totalIdx; i += 3) {
      const ia = idxAttr ? idxAttr.getX(i) : i;
      const ib = idxAttr ? idxAttr.getX(i + 1) : i + 1;
      const ic = idxAttr ? idxAttr.getX(i + 2) : i + 2;
      const root = find(ia);
      const ax = posAttr.getX(ia), ay = posAttr.getY(ia), az = posAttr.getZ(ia);
      const ux = posAttr.getX(ib) - ax, uy = posAttr.getY(ib) - ay, uz = posAttr.getZ(ib) - az;
      const vx = posAttr.getX(ic) - ax, vy = posAttr.getY(ic) - ay, vz = posAttr.getZ(ic) - az;
      const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
      const area = 0.5 * Math.hypot(cx, cy, cz);
      tubeAreas.set(root, (tubeAreas.get(root) || 0) + area);
    }

    const keptRoots = new Set(
      Array.from(tubeAreas.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, keepTubeCount)
        .map((entry) => entry[0])
    );

    const vertRemap = new Int32Array(vertCount).fill(-1);
    const outPos = [], outNorm = [], outUv = [], outIdx = [];
    let nextVert = 0;
    const mapVert = (vi) => {
      let nv = vertRemap[vi];
      if (nv === -1) {
        nv = nextVert++;
        vertRemap[vi] = nv;
        outPos.push(posAttr.getX(vi), posAttr.getY(vi), posAttr.getZ(vi));
        if (normAttr) outNorm.push(normAttr.getX(vi), normAttr.getY(vi), normAttr.getZ(vi));
        else outNorm.push(0, 1, 0);
        if (uvAttr) outUv.push(uvAttr.getX(vi), uvAttr.getY(vi));
        else outUv.push(0, 0);
      }
      return nv;
    };

    for (let i = 0; i + 2 < totalIdx; i += 3) {
      const ia = idxAttr ? idxAttr.getX(i) : i;
      const ib = idxAttr ? idxAttr.getX(i + 1) : i + 1;
      const ic = idxAttr ? idxAttr.getX(i + 2) : i + 2;
      if (!keptRoots.has(find(ia))) continue;
      outIdx.push(mapVert(ia), mapVert(ib), mapVert(ic));
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(outPos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(outNorm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(outUv, 2));
    geo.setIndex(outIdx);
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    return geo;
  };

  // Thins 4-vertex leaf quads & expands each kept quad around its center to preserve crown volume
  const decimateLeafQuads = (srcGeo, stride, quadScale) => {
    const posAttr = srcGeo.attributes.position;
    const normAttr = srcGeo.attributes.normal;
    const uvAttr = srcGeo.attributes.uv;
    const idxAttr = srcGeo.index;
    const totalIdx = idxAttr ? idxAttr.count : posAttr.count;
    const outPos = [], outNorm = [], outUv = [], outIdx = [];
    let outVertCursor = 0;

    for (let t = 0, qIdx = 0; t + 5 < totalIdx; t += 6, qIdx++) {
      if (qIdx % stride !== 0) continue;
      const rawIds = [
        idxAttr ? idxAttr.getX(t) : t,
        idxAttr ? idxAttr.getX(t + 1) : t + 1,
        idxAttr ? idxAttr.getX(t + 2) : t + 2,
        idxAttr ? idxAttr.getX(t + 3) : t + 3,
        idxAttr ? idxAttr.getX(t + 4) : t + 4,
        idxAttr ? idxAttr.getX(t + 5) : t + 5
      ];
      const localMap = new Map();
      const uniqueVerts = [];
      for (let k = 0; k < 6; k++) {
        if (!localMap.has(rawIds[k])) {
          localMap.set(rawIds[k], uniqueVerts.length);
          uniqueVerts.push(rawIds[k]);
        }
      }
      let cx = 0, cy = 0, cz = 0;
      for (let k = 0; k < uniqueVerts.length; k++) {
        const vi = uniqueVerts[k];
        cx += posAttr.getX(vi); cy += posAttr.getY(vi); cz += posAttr.getZ(vi);
      }
      cx /= uniqueVerts.length; cy /= uniqueVerts.length; cz /= uniqueVerts.length;

      for (let k = 0; k < uniqueVerts.length; k++) {
        const vi = uniqueVerts[k];
        outPos.push(
          cx + (posAttr.getX(vi) - cx) * quadScale,
          cy + (posAttr.getY(vi) - cy) * quadScale,
          cz + (posAttr.getZ(vi) - cz) * quadScale
        );
        if (normAttr) outNorm.push(normAttr.getX(vi), normAttr.getY(vi), normAttr.getZ(vi));
        else outNorm.push(0, 1, 0);
        if (uvAttr) outUv.push(uvAttr.getX(vi), uvAttr.getY(vi));
        else outUv.push(0, 0);
      }
      for (let k = 0; k < 6; k++) {
        outIdx.push(outVertCursor + localMap.get(rawIds[k]));
      }
      outVertCursor += uniqueVerts.length;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(outPos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(outNorm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(outUv, 2));
    geo.setIndex(outIdx);
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    return geo;
  };

  const useLowAssets = RT.qualityMode !== 'ultra';
  const ASSET_SPECS = [
    { kind: 'tree', texGroup: 'oak', url: getModelUrl('./assets/models/trees/tree.glb', useLowAssets), targetH: 17.0, nearTubes: useLowAssets ? 99 : 24, farTubes: 6, leafNearStride: useLowAssets ? 1 : 4, leafNearScale: useLowAssets ? 1.0 : 1.38, leafFarStride: useLowAssets ? 2 : 10, leafFarScale: useLowAssets ? 1.38 : 1.80 },
    { kind: 'tree', texGroup: 'oak', url: getModelUrl('./assets/models/trees/tree-2.glb', useLowAssets), targetH: 17.5, nearTubes: useLowAssets ? 99 : 24, farTubes: 6, leafNearStride: useLowAssets ? 1 : 4, leafNearScale: useLowAssets ? 1.0 : 1.38, leafFarStride: useLowAssets ? 2 : 10, leafFarScale: useLowAssets ? 1.38 : 1.80 },
    { kind: 'tree', texGroup: 'oak', url: getModelUrl('./assets/models/trees/tree-3.glb', useLowAssets), targetH: 16.8, nearTubes: useLowAssets ? 99 : 24, farTubes: 6, leafNearStride: useLowAssets ? 1 : 4, leafNearScale: useLowAssets ? 1.0 : 1.38, leafFarStride: useLowAssets ? 2 : 10, leafFarScale: useLowAssets ? 1.38 : 1.80 },
    { kind: 'pine', texGroup: 'pine', url: getModelUrl('./assets/models/trees/pine-1.glb', useLowAssets), targetH: 17.6, nearTubes: useLowAssets ? 99 : 22, farTubes: 5, leafNearStride: useLowAssets ? 1 : 3, leafNearScale: useLowAssets ? 1.0 : 1.34, leafFarStride: useLowAssets ? 2 : 8, leafFarScale: useLowAssets ? 1.38 : 1.78 },
    { kind: 'pine', texGroup: 'pine', url: getModelUrl('./assets/models/trees/pine-2.glb', useLowAssets), targetH: 19.2, nearTubes: useLowAssets ? 99 : 22, farTubes: 5, leafNearStride: useLowAssets ? 1 : 3, leafNearScale: useLowAssets ? 1.0 : 1.34, leafFarStride: useLowAssets ? 2 : 8, leafFarScale: useLowAssets ? 1.38 : 1.78 },
    { kind: 'pine', texGroup: 'pine', url: getModelUrl('./assets/models/trees/pine-3.glb', useLowAssets), targetH: 20.6, nearTubes: useLowAssets ? 99 : 22, farTubes: 5, leafNearStride: useLowAssets ? 1 : 3, leafNearScale: useLowAssets ? 1.0 : 1.34, leafFarStride: useLowAssets ? 2 : 8, leafFarScale: useLowAssets ? 1.38 : 1.78 },
    { kind: 'bush', texGroup: 'oak', url: getModelUrl('./assets/models/trees/bush-1.glb', useLowAssets), targetH: 1.0, nearTubes: useLowAssets ? 99 : 10, farTubes: 4, leafNearStride: useLowAssets ? 1 : 5, leafNearScale: useLowAssets ? 1.0 : 1.48, leafFarStride: useLowAssets ? 2 : 10, leafFarScale: useLowAssets ? 1.40 : 1.90 },
    { kind: 'bush', texGroup: 'oak', url: getModelUrl('./assets/models/trees/bush-2.glb', useLowAssets), targetH: 1.0, nearTubes: useLowAssets ? 99 : 10, farTubes: 4, leafNearStride: useLowAssets ? 1 : 5, leafNearScale: useLowAssets ? 1.0 : 1.48, leafFarStride: useLowAssets ? 2 : 10, leafFarScale: useLowAssets ? 1.40 : 1.90 },
    { kind: 'bush', texGroup: 'oak', url: getModelUrl('./assets/models/trees/bush-3.glb', useLowAssets), targetH: 1.0, nearTubes: useLowAssets ? 99 : 10, farTubes: 4, leafNearStride: useLowAssets ? 1 : 5, leafNearScale: useLowAssets ? 1.0 : 1.48, leafFarStride: useLowAssets ? 2 : 10, leafFarScale: useLowAssets ? 1.40 : 1.90 },
    { kind: 'tea', texGroup: 'oak', url: getModelUrl('./assets/models/trees/tea-1.glb', useLowAssets), targetH: 1.0, nearTubes: useLowAssets ? 99 : 8, farTubes: 4, leafNearStride: useLowAssets ? 1 : 6, leafNearScale: useLowAssets ? 1.0 : 1.48, leafFarStride: useLowAssets ? 2 : 9, leafFarScale: useLowAssets ? 1.38 : 1.76 },
    { kind: 'tea', texGroup: 'oak', url: getModelUrl('./assets/models/trees/tea-2.glb', useLowAssets), targetH: 1.0, nearTubes: useLowAssets ? 99 : 8, farTubes: 4, leafNearStride: useLowAssets ? 1 : 6, leafNearScale: useLowAssets ? 1.0 : 1.48, leafFarStride: useLowAssets ? 2 : 9, leafFarScale: useLowAssets ? 1.38 : 1.76 },
    { kind: 'tea', texGroup: 'oak', url: getModelUrl('./assets/models/trees/tea-3.glb', useLowAssets), targetH: 1.0, nearTubes: useLowAssets ? 99 : 8, farTubes: 4, leafNearStride: useLowAssets ? 1 : 6, leafNearScale: useLowAssets ? 1.0 : 1.48, leafFarStride: useLowAssets ? 2 : 9, leafFarScale: useLowAssets ? 1.38 : 1.76 }
  ];

  const gltfLoader = new GLTFLoader();
  const loadSingleGlb = (spec) => new Promise((resolve) => {
    gltfLoader.load(
      spec.url,
      (gltf) => {
        const trunkParts = [];
        const leafParts = [];
        gltf.scene.updateMatrixWorld(true);
        gltf.scene.traverse((obj) => {
          if (!obj.isMesh || !obj.geometry) return;
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          const primaryMat = mats[0];
          const matName = (primaryMat?.name || obj.name || '').toLowerCase();
          const isLeaf = matName.includes('leaf') || matName.includes('leaves') || matName.includes('foliage') || primaryMat?.alphaTest > 0 || primaryMat?.transparent;
          const clonedGeo = obj.geometry.clone();
          clonedGeo.applyMatrix4(obj.matrixWorld);
          if (isLeaf) leafParts.push({ geo: clonedGeo, mat: primaryMat });
          else trunkParts.push({ geo: clonedGeo, mat: primaryMat });
        });
        if (trunkParts.length === 0 && leafParts.length === 0) {
          resolve(null);
          return;
        }

        const stemBox = new THREE.Box3();
        const baseSource = trunkParts.length > 0 ? trunkParts : leafParts;
        baseSource.forEach((p) => {
          p.geo.computeBoundingBox();
          if (p.geo.boundingBox) stemBox.union(p.geo.boundingBox);
        });
        const fullBox = stemBox.clone();
        leafParts.forEach((p) => {
          p.geo.computeBoundingBox();
          if (p.geo.boundingBox) fullBox.union(p.geo.boundingBox);
        });
        const rawH = Math.max(0.1, fullBox.max.y - stemBox.min.y);
        // Sample only the lowest trunk foot ring (3% height) so wide lower branches never pull the origin off-center
        let sumX = 0, sumZ = 0, baseCnt = 0;
        for (const frac of [0.03, 0.08, 0.14]) {
          const baseThreshY = stemBox.min.y + rawH * frac;
          baseSource.forEach((p) => {
            const pos = p.geo.attributes.position;
            if (!pos) return;
            for (let i = 0; i < pos.count; i++) {
              if (pos.getY(i) <= baseThreshY) {
                sumX += pos.getX(i);
                sumZ += pos.getZ(i);
                baseCnt++;
              }
            }
          });
          if (baseCnt > 0) break;
        }
        const cx = baseCnt > 0 ? sumX / baseCnt : (stemBox.min.x + stemBox.max.x) * 0.5;
        const cz = baseCnt > 0 ? sumZ / baseCnt : (stemBox.min.z + stemBox.max.z) * 0.5;
        // Ground strictly by trunk/stem root (not drooping outer leaf cards!) so stems never float
        const minY = stemBox.min.y;
        const normScale = spec.targetH / rawH;

        const normalizeGeo = (g) => {
          g.translate(-cx, -minY, -cz);
          g.scale(normScale, normScale, normScale);
          g.computeBoundingBox();
          g.computeBoundingSphere();
          return g;
        };

        const mainTrunkPart = trunkParts[0];
        const mainLeafPart = leafParts[0];
        trunkParts.forEach((p) => normalizeGeo(p.geo));
        leafParts.forEach((p) => normalizeGeo(p.geo));

        const applyRootGrounding = (geo, isLargeTree) => {
          if (!geo || !geo.attributes?.position) return geo;
          const pos = geo.attributes.position;
          const count = pos.count;
          const cols = new Float32Array(count * 3);
          const aoHeight = isLargeTree ? 2.4 : 0.40;
          const minAo = isLargeTree ? 0.24 : 0.54;
          for (let i = 0; i < count; i++) {
            let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
            const origY = y;
            if (isLargeTree && origY < 1.9) {
              const t = Math.max(0, Math.min(1, 1 - origY / 1.9));
              const ang = Math.atan2(z, x);
              const lobe = 1.0 + 0.15 * Math.sin(ang * 5.0 + 0.7) + 0.08 * Math.cos(ang * 3.0 - 0.4);
              const flare = 1.0 + (t * t) * 0.36 * lobe;
              x *= flare;
              z *= flare;
              // Extend root bark cylinder smoothly below y=0 so trunks sink cleanly into mountain slopes
              if (origY < 0.35) {
                y -= 0.78 * (1 - Math.max(0, origY) / 0.35);
              }
              pos.setXYZ(i, x, y, z);
            }
            const up = Math.max(0, Math.min(1, y / aoHeight));
            const ao = minAo + (1.0 - minAo) * Math.pow(up, 0.76);
            cols[i * 3] = ao * (0.90 + 0.10 * up);
            cols[i * 3 + 1] = ao * (0.96 + 0.04 * up);
            cols[i * 3 + 2] = ao * (0.86 + 0.14 * up);
          }
          pos.needsUpdate = true;
          geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
          geo.computeBoundingBox();
          geo.computeBoundingSphere();
          return geo;
        };

        const applyLeafBaseAo = (geo, isLargeTree) => {
          if (!geo || !geo.attributes?.position) return geo;
          const pos = geo.attributes.position;
          const count = pos.count;
          const cols = new Float32Array(count * 3);
          const aoHeight = isLargeTree ? 3.8 : 0.30;
          const minAo = isLargeTree ? 0.72 : 0.36;
          for (let i = 0; i < count; i++) {
            const y = pos.getY(i);
            const up = Math.max(0, Math.min(1, y / aoHeight));
            const ao = minAo + (1.0 - minAo) * Math.pow(up, 0.75);
            cols[i * 3] = ao * (0.94 + 0.06 * up);
            cols[i * 3 + 1] = ao * (0.98 + 0.02 * up);
            cols[i * 3 + 2] = ao * (0.90 + 0.10 * up);
          }
          geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
          return geo;
        };

        const isLargeTree = spec.kind === 'tree' || spec.kind === 'pine';
        const trunkGeoNear = (mainTrunkPart && spec.nearTubes > 0)
          ? applyRootGrounding(spec.nearTubes >= 99 ? mainTrunkPart.geo.clone() : filterTopBranchTubes(mainTrunkPart.geo, spec.nearTubes), isLargeTree)
          : null;
        const trunkGeoFar = (mainTrunkPart && spec.farTubes > 0)
          ? applyRootGrounding(filterTopBranchTubes(mainTrunkPart.geo, spec.farTubes), isLargeTree)
          : null;
        const leafGeoNear = mainLeafPart
          ? applyLeafBaseAo(spec.leafNearStride <= 1 ? mainLeafPart.geo.clone() : decimateLeafQuads(mainLeafPart.geo, spec.leafNearStride, spec.leafNearScale), isLargeTree)
          : null;
        const leafGeoFar = mainLeafPart
          ? applyLeafBaseAo(decimateLeafQuads(mainLeafPart.geo, spec.leafFarStride, spec.leafFarScale), isLargeTree)
          : null;

        resolve({
          spec,
          rawBarkMap: mainTrunkPart?.mat?.map || null,
          rawLeafMap: mainLeafPart?.mat?.map || null,
          trunkColor: mainTrunkPart?.mat?.color ? mainTrunkPart.mat.color.clone() : new THREE.Color(0xffffff),
          trunkGeoNear,
          trunkGeoFar,
          leafGeoNear,
          leafGeoFar
        });
      },
      undefined,
      (err) => {
        console.warn(`[GLB foliage] Gagal memuat ${spec.url}:`, err);
        resolve(null);
      }
    );
  });

  Promise.all(ASSET_SPECS.map(loadSingleGlb)).then((loadedList) => {
    const valid = loadedList.filter(Boolean);
    if (valid.length === 0) return;

    // Deduplicate downscaled textures & shared Lambert materials per texGroup ('oak' & 'pine')
    const sharedMats: Record<string, { barkMat: any; leafMat: any }> = {};
    const isLowTier = !!(RT.isMobileDevice || RT.qualityMode === 'low' || RT.qualityMode === 'medium');
    const getMatsFor = (entry) => {
      const tg = entry.spec.texGroup;
      if (sharedMats[tg]) return sharedMats[tg];
      const barkTex = entry.rawBarkMap ? downscaleGlbTex(entry.rawBarkMap, isLowTier ? 128 : 256, true) : null;
      const leafTex = entry.rawLeafMap ? downscaleGlbTex(entry.rawLeafMap, isLowTier ? 256 : 512, true) : null;
      const barkMat = new THREE.MeshLambertMaterial({ map: barkTex, color: entry.trunkColor, vertexColors: true });
      const leafMat = tuneFoliageMaterial(new THREE.MeshLambertMaterial({
        map: leafTex,
        color: 0xffffff,
        alphaTest: 0.45,
        side: THREE.DoubleSide,
        vertexColors: true
      }));
      sharedMats[tg] = { barkMat, leafMat };
      return sharedMats[tg];
    };

    const makePoolMesh = (geo, mat, maxCount, castShadow, receiveShadow) => {
      if (!geo) return null;
      const m = new THREE.InstancedMesh(geo, mat, maxCount);
      m.count = 0;
      m.castShadow = castShadow;
      m.receiveShadow = receiveShadow;
      m.frustumCulled = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const initCol = new THREE.Color(0xffffff);
      for (let k = 0; k < maxCount; k++) m.setColorAt(k, initCol);
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      return m;
    };

    glbPoolGroup = new THREE.Group();
    glbPoolGroup.visible = false;
    worldGroup.add(glbPoolGroup);

    const pools: any[] = [];
    const treePoolIds: number[] = [];
    const pinePoolIds: number[] = [];
    const bushPoolIds: number[] = [];

    for (const entry of valid) {
      const { barkMat, leafMat } = getMatsFor(entry);
      const k = entry.spec.kind;
      const maxNear = k === 'tree'
        ? (isLowTier ? 18 : 56)
        : (k === 'pine' ? (isLowTier ? 16 : 48) : (isLowTier ? 24 : 96));
      const maxFar = k === 'tree'
        ? (isLowTier ? 38 : 70)
        : (k === 'pine' ? (isLowTier ? 34 : 64) : (isLowTier ? 42 : 112));
      const isStaticKind = k !== 'tea';
      const canCast = (k === 'tree' || k === 'pine') && !isLowTier;

      const mTrunkNear = isStaticKind ? makePoolMesh(entry.trunkGeoNear, barkMat, maxNear, canCast, canCast) : null;
      const mLeafNear = isStaticKind ? makePoolMesh(entry.leafGeoNear, leafMat, maxNear, false, false) : null;
      const mTrunkFar = isStaticKind ? makePoolMesh(entry.trunkGeoFar, barkMat, maxFar, false, false) : null;
      const mLeafFar = isStaticKind ? makePoolMesh(entry.leafGeoFar, leafMat, maxFar, false, false) : null;

      if (mTrunkNear) glbPoolGroup.add(mTrunkNear);
      if (mLeafNear) glbPoolGroup.add(mLeafNear);
      if (mTrunkFar) glbPoolGroup.add(mTrunkFar);
      if (mLeafFar) glbPoolGroup.add(mLeafFar);

      const id = pools.length;
      pools.push({
        kind: k,
        maxNear, maxFar,
        mTrunkNear, mLeafNear,
        mTrunkFar, mLeafFar,
        nNear: 0, nFar: 0
      });
      if (k === 'tree') {
        treePoolIds.push(id);
        if (entry.trunkGeoNear) glbSharedAssets.treeTrunkNear.push(entry.trunkGeoNear);
        if (entry.leafGeoNear) glbSharedAssets.treeLeafNear.push(entry.leafGeoNear);
        glbSharedAssets.oakBarkMat = barkMat;
      } else if (k === 'pine') pinePoolIds.push(id);
      else if (k === 'bush') {
        bushPoolIds.push(id);
        if (entry.leafGeoNear) glbSharedAssets.bushLeafNear.push(entry.leafGeoNear);
        if (entry.leafGeoFar) glbSharedAssets.bushLeafFar.push(entry.leafGeoFar);
        if (entry.trunkGeoNear) glbSharedAssets.bushStemNear.push(entry.trunkGeoNear);
        if (entry.trunkGeoFar) glbSharedAssets.bushStemFar.push(entry.trunkGeoFar);
        glbSharedAssets.oakLeafMat = leafMat;
        if (!glbSharedAssets.oakBarkMat) glbSharedAssets.oakBarkMat = barkMat;
      } else if (k === 'tea') {
        if (entry.leafGeoNear) glbSharedAssets.teaLeafNear.push(entry.leafGeoNear);
        if (entry.leafGeoFar) glbSharedAssets.teaLeafFar.push(entry.leafGeoFar);
        if (entry.trunkGeoNear) glbSharedAssets.teaStemNear.push(entry.trunkGeoNear);
        if (entry.trunkGeoFar) glbSharedAssets.teaStemFar.push(entry.trunkGeoFar);
        if (!glbSharedAssets.oakLeafMat) glbSharedAssets.oakLeafMat = leafMat;
        if (!glbSharedAssets.oakBarkMat) glbSharedAssets.oakBarkMat = barkMat;
      }
    }

    const fallbackTreeIds = treePoolIds.length ? treePoolIds : pinePoolIds;
    const fallbackPineIds = pinePoolIds.length ? pinePoolIds : treePoolIds;

    const maxContactShadows = isLowTier ? 64 : 145;
    const mTreeContactShadows = new THREE.InstancedMesh(getSharedContactShadowGeo(), getSharedContactShadowMat(), maxContactShadows);
    mTreeContactShadows.count = 0;
    mTreeContactShadows.frustumCulled = false;
    mTreeContactShadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    glbPoolGroup.add(mTreeContactShadows);

    // Collect all trees + pines + shrubs + grass into one 40m spatial grid, pre-assigned cleanly to variants
    const allFoliage: any[] = [];
    for (let s = 0; s < TOTAL_SECTORS; s++) {
      const b = sectorBuckets[s];

      const pushTrees = (list, _isPineBucket, isNearRoad) => {
        for (let i = 0; i < list.length; i++) {
          const it = list[i];
          const nearRoad = queryNearestRoad(it.x, it.z);
          const isPineSpot = nearRoad?.frame?.zone === 4;
          const choices = isPineSpot ? fallbackPineIds : fallbackTreeIds;
          if (!choices || choices.length === 0) continue;
          const h = Math.abs(Math.imul(Math.floor(it.x * 73) ^ Math.floor(it.z * 139), 2654435761)) >>> 0;
          const poolId = choices[h % choices.length];
          const groundY = it.groundY !== undefined ? it.groundY : computeWorldTerrainHeight(it.x, it.z);
          allFoliage.push({
            poolId,
            kind: isPineSpot ? 'pine' : 'tree',
            x: it.x, y: it.y, z: it.z, groundY,
            rotY: it.rotY || 0,
            sx: it.sx || 1, sy: it.sy || 1, sz: it.sz || 1,
            tint: it.tint || 1,
            isNearRoad,
            hash: h
          });
          // Natural root undergrowth collar hugging near-road trunks so roots blend seamlessly into terrain
          if (isNearRoad && bushPoolIds.length > 0 && (isPineSpot || (h % 10) < 8)) {
            const collarCount = isPineSpot ? 2 + (h % 2) : ((h % 3 === 0) ? 2 : 1);
            for (let cIdx = 0; cIdx < collarCount; cIdx++) {
              const ang = ((h * 0.017 + cIdx * (6.283 / collarCount)) % 6.283);
              const rad = (0.36 + ((h >> (cIdx * 3)) % 4) * 0.10) * (it.sx || 1);
              const cx = it.x + Math.cos(ang) * rad;
              const cz = it.z + Math.sin(ang) * rad;
              const collarRoad = queryNearestRoad(cx, cz);
              if (collarRoad?.frame && collarRoad.dist < collarRoad.frame.halfW + 1.9) continue;
              const cy = computeWorldTerrainHeight(cx, cz) - 0.09;
              const ch = (h ^ (cIdx * 104729)) >>> 0;
              allFoliage.push({
                poolId: bushPoolIds[ch % bushPoolIds.length],
                kind: 'grass',
                x: cx, y: cy, z: cz,
                rotY: ang + 0.8,
                sx: 0.78 + (ch % 4) * 0.12,
                sy: 0.42 + (ch % 3) * 0.09,
                sz: 0.78 + (ch % 4) * 0.12,
                tint: 0.78 * (it.tint || 1),
                isNearRoad: true,
                hash: ch
              });
            }
          }
        }
      };
      pushTrees(b.oakShadow, false, true);
      pushTrees(b.birchShadow, false, true);
      pushTrees(b.umbrellaShadow, false, true);
      pushTrees(b.pineShadow, true, true);
      pushTrees(b.oakBg, false, false);
      pushTrees(b.birchBg, false, false);
      pushTrees(b.umbrellaBg, false, false);
      pushTrees(b.pineBg, true, false);

      if (bushPoolIds.length > 0) {
        for (let i = 0; i < b.shrub.length; i++) {
          const it = b.shrub[i];
          const h = Math.abs(Math.imul(Math.floor(it.x * 59) ^ Math.floor(it.z * 107), 2654435761)) >>> 0;
          const poolId = bushPoolIds[h % bushPoolIds.length];
          allFoliage.push({
            poolId,
            kind: 'bush',
            x: it.x, y: it.y, z: it.z,
            rotY: it.rotY || 0,
            sx: (it.sx || 1) * 2.25,
            sy: (it.sy || 1) * 2.15,
            sz: (it.sz || 1) * 2.25,
            tint: it.tint || 1,
            isNearRoad: true,
            hash: h
          });
        }
        for (let i = 0; i < b.grass.length; i++) {
          const it = b.grass[i];
          const h = Math.abs(Math.imul(Math.floor(it.x * 89) ^ Math.floor(it.z * 173), 2654435761)) >>> 0;
          const poolId = bushPoolIds[h % bushPoolIds.length];
          const sc = it.sc || 1;
          allFoliage.push({
            poolId,
            kind: 'grass',
            x: it.x, y: it.y, z: it.z,
            rotY: it.rotY || 0,
            sx: sc * 0.68,
            sy: sc * 0.54,
            sz: sc * 0.68,
            tint: 0.96,
            isNearRoad: true,
            hash: h
          });
        }
      }
    }

    if (bushPoolIds.length > 0 && extraGlbFoliageSpots.length > 0) {
      for (let i = 0; i < extraGlbFoliageSpots.length; i++) {
        const sp = extraGlbFoliageSpots[i];
        const h = Math.abs(Math.imul(Math.floor(sp.x * 67) ^ Math.floor(sp.z * 131), 2654435761)) >>> 0;
        allFoliage.push({
          poolId: bushPoolIds[h % bushPoolIds.length],
          kind: sp.kind,
          x: sp.x, y: sp.y, z: sp.z,
          rotY: sp.rotY || 0,
          sx: sp.sx, sy: sp.sy, sz: sp.sz,
          tint: sp.tint || 1,
          isNearRoad: true,
          hash: h
        });
      }
    }

    const TCELL = 40, TMIN = -1550, TMAX = 1550;
    const TDIM = Math.ceil((TMAX - TMIN) / TCELL);
    const tGrid: number[][] = new Array(TDIM * TDIM);
    for (let i = 0; i < tGrid.length; i++) tGrid[i] = [];
    for (let i = 0; i < allFoliage.length; i++) {
      const tr = allFoliage[i];
      const gx = Math.max(0, Math.min(TDIM - 1, Math.floor((tr.x - TMIN) / TCELL)));
      const gz = Math.max(0, Math.min(TDIM - 1, Math.floor((tr.z - TMIN) / TCELL)));
      tGrid[gz * TDIM + gx].push(i);
    }

    const _camDir = new THREE.Vector3();
    const _tmpPos = new THREE.Vector3();
    const _tmpQuat = new THREE.Quaternion();
    const _tmpScale = new THREE.Vector3();
    const _tmpEuler = new THREE.Euler();
    const _tmpMat = new THREE.Matrix4();
    const _tmpCol = new THREE.Color();
    let lastPoolX = 1e9, lastPoolZ = 1e9, lastFwdX = 0, lastFwdZ = -1;
    let lastLowPerfState = !!(RT.isMobileDevice || RT.qualityMode !== 'ultra');

    glbPoolUpdater = (viewX: number, viewZ: number, force = false) => {
      const compactGlb = !!(RT.isMobileDevice || RT.qualityMode !== 'ultra');
      if (compactGlb !== lastLowPerfState) {
        lastLowPerfState = compactGlb;
        force = true;
      }
      camera.getWorldDirection(_camDir);
      const fLen = Math.hypot(_camDir.x, _camDir.z) || 1;
      const fwdX = _camDir.x / fLen, fwdZ = _camDir.z / fLen;
      const movedSq = (viewX - lastPoolX) * (viewX - lastPoolX) + (viewZ - lastPoolZ) * (viewZ - lastPoolZ);
      const rotDot = fwdX * lastFwdX + fwdZ * lastFwdZ;
      if (!force && movedSq < (compactGlb ? 18 : 9) && rotDot > 0.985) return;
      lastPoolX = viewX; lastPoolZ = viewZ; lastFwdX = fwdX; lastFwdZ = fwdZ;

      const rNearTreeSq = RT.isMobileDevice ? (20 * 20) : (compactGlb ? (30 * 30) : (68 * 68));
      const rNearBushSq = RT.isMobileDevice ? (12 * 12) : (compactGlb ? (18 * 18) : (38 * 38));
      const rMaxTree = RT.isMobileDevice ? 98 : (compactGlb ? 112 : 145);
      const rMaxTreeSq = rMaxTree * rMaxTree;
      const rMaxBushSq = RT.isMobileDevice ? (30 * 30) : (compactGlb ? (44 * 44) : (74 * 74));
      const rMaxGrassSq = RT.isMobileDevice ? (16 * 16) : (compactGlb ? (28 * 28) : (56 * 56));
      const rearFullSq = 24 * 24;
      const cosCone = -0.15;
      const shadowCap = RT.isMobileDevice ? 20 : (compactGlb ? 36 : maxContactShadows);

      for (let p = 0; p < pools.length; p++) {
        pools[p].nNear = 0;
        pools[p].nFar = 0;
      }
      let nShadow = 0;

      const gx0 = Math.max(0, Math.floor((viewX - rMaxTree - TMIN) / TCELL));
      const gx1 = Math.min(TDIM - 1, Math.floor((viewX + rMaxTree - TMIN) / TCELL));
      const gz0 = Math.max(0, Math.floor((viewZ - rMaxTree - TMIN) / TCELL));
      const gz1 = Math.min(TDIM - 1, Math.floor((viewZ + rMaxTree - TMIN) / TCELL));

      for (let gz = gz0; gz <= gz1; gz++) {
        const rowOff = gz * TDIM;
        for (let gx = gx0; gx <= gx1; gx++) {
          const cell = tGrid[rowOff + gx];
          for (let k = 0; k < cell.length; k++) {
            const tr = allFoliage[cell[k]];
            const dx = tr.x - viewX, dz = tr.z - viewZ;
            const dSq = dx * dx + dz * dz;
            const isSmall = (tr.kind === 'bush' || tr.kind === 'grass');
            const limitSq = tr.kind === 'grass' ? rMaxGrassSq : (tr.kind === 'bush' ? rMaxBushSq : rMaxTreeSq);
            if (dSq > limitSq) continue;

            if (dSq > rearFullSq) {
              const dist = Math.sqrt(dSq);
              if (dx * fwdX + dz * fwdZ < cosCone * dist) continue;
            }

            const pool = pools[tr.poolId];
            const nearSq = isSmall ? rNearBushSq : rNearTreeSq;

            if (dSq < nearSq && pool.nNear < pool.maxNear) {
              const idx = pool.nNear++;
              _tmpPos.set(tr.x, tr.y, tr.z);
              _tmpEuler.set(0, tr.rotY, 0);
              _tmpQuat.setFromEuler(_tmpEuler);
              _tmpScale.set(tr.sx, tr.sy, tr.sz);
              _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
              if (pool.mTrunkNear) {
                pool.mTrunkNear.setMatrixAt(idx, _tmpMat);
                _tmpCol.setRGB(0.95 * tr.tint, 0.93 * tr.tint, 0.90 * tr.tint);
                pool.mTrunkNear.setColorAt(idx, _tmpCol);
              }
              if (pool.mLeafNear) {
                pool.mLeafNear.setMatrixAt(idx, _tmpMat);
                if (isSmall) _tmpCol.setRGB(0.62 * tr.tint, 0.72 * tr.tint, 0.50 * tr.tint);
                else _tmpCol.setRGB(0.74 * tr.tint, 0.86 * tr.tint, 0.64 * tr.tint);
                pool.mLeafNear.setColorAt(idx, _tmpCol);
              }
              if (!isSmall && nShadow < shadowCap) {
                _tmpPos.set(tr.x, (tr.groundY ?? tr.y + 0.24) + 0.022, tr.z);
                _tmpEuler.set(0, tr.rotY, 0);
                _tmpQuat.setFromEuler(_tmpEuler);
                const shW = 3.2 * tr.sx;
                _tmpScale.set(shW, 1, shW);
                _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
                mTreeContactShadows.setMatrixAt(nShadow++, _tmpMat);
              }
            } else if (pool.nFar < pool.maxFar) {
              if (!isSmall && !tr.isNearRoad && (compactGlb ? (tr.hash & 3) === 3 : (tr.hash % 3) === 2)) continue;
              if (compactGlb && tr.kind === 'grass' && (tr.hash % 3) !== 0) continue;
              const idx = pool.nFar++;
              _tmpPos.set(tr.x, tr.y, tr.z);
              _tmpEuler.set(0, tr.rotY, 0);
              _tmpQuat.setFromEuler(_tmpEuler);
              _tmpScale.set(tr.sx, tr.sy, tr.sz);
              _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
              if (pool.mTrunkFar) {
                pool.mTrunkFar.setMatrixAt(idx, _tmpMat);
                _tmpCol.setRGB(0.92 * tr.tint, 0.90 * tr.tint, 0.87 * tr.tint);
                pool.mTrunkFar.setColorAt(idx, _tmpCol);
              }
              if (pool.mLeafFar) {
                pool.mLeafFar.setMatrixAt(idx, _tmpMat);
                if (isSmall) _tmpCol.setRGB(0.58 * tr.tint, 0.68 * tr.tint, 0.48 * tr.tint);
                else _tmpCol.setRGB(0.70 * tr.tint, 0.82 * tr.tint, 0.62 * tr.tint);
                pool.mLeafFar.setColorAt(idx, _tmpCol);
              }
            }
          }
        }
      }

      for (let p = 0; p < pools.length; p++) {
        const pl = pools[p];
        if (pl.mTrunkNear) {
          pl.mTrunkNear.count = pl.nNear;
          pl.mTrunkNear.instanceMatrix.needsUpdate = true;
          if (pl.mTrunkNear.instanceColor) pl.mTrunkNear.instanceColor.needsUpdate = true;
        }
        if (pl.mLeafNear) {
          pl.mLeafNear.count = pl.nNear;
          pl.mLeafNear.instanceMatrix.needsUpdate = true;
          if (pl.mLeafNear.instanceColor) pl.mLeafNear.instanceColor.needsUpdate = true;
        }
        if (pl.mTrunkFar) {
          pl.mTrunkFar.count = pl.nFar;
          pl.mTrunkFar.instanceMatrix.needsUpdate = true;
          if (pl.mTrunkFar.instanceColor) pl.mTrunkFar.instanceColor.needsUpdate = true;
        }
        if (pl.mLeafFar) {
          pl.mLeafFar.count = pl.nFar;
          pl.mLeafFar.instanceMatrix.needsUpdate = true;
          if (pl.mLeafFar.instanceColor) pl.mLeafFar.instanceColor.needsUpdate = true;
        }
      }
      mTreeContactShadows.count = nShadow;
      mTreeContactShadows.instanceMatrix.needsUpdate = true;
    };

    glbTreeReady = true;
    setUseGlbTrees(RT.useGlbTrees);
  });
}

// Checkpoints — Gapura Kuno Berlumut dengan Akar & Sulur Hutan
export const mossyBrickTex = generateMossyBrickTextures(HD_TEX, maxAniso);
mossyBrickTex.map.repeat.set(1.5, 2.2);
mossyBrickTex.normalMap.repeat.set(1.5, 2.2);
export const gapuraStoneMat = new THREE.MeshStandardMaterial({
  map: mossyBrickTex.map,
  normalMap: mossyBrickTex.normalMap,
  normalScale: new THREE.Vector2(1.3, 1.3),
  color: 0xb6beb0,
  roughness: 0.94,
  metalness: 0.04
});
export const gapuraTrimMat = new THREE.MeshStandardMaterial({
  map: mossyBrickTex.map,
  normalMap: mossyBrickTex.normalMap,
  normalScale: new THREE.Vector2(1.4, 1.4),
  color: 0x7b8475,
  roughness: 0.96,
  metalness: 0.04
});
export const gapuraMossMat = new THREE.MeshStandardMaterial({ color: 0x2d4a1e, roughness: 0.98 });
export const gapuraVineMat = oakLeafMat.clone();
gapuraVineMat.color = new THREE.Color(0x526b3f);
export const gapuraLanternMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

// Shared geometries across all 8 gapura to keep draw calls & memory lightweight
export const gpPlinthGeo = new THREE.BoxGeometry(1.56, 0.44, 1.56);
export const gpPedestalGeo = new THREE.BoxGeometry(1.24, 0.64, 1.24);
export const gpColGeo = new THREE.BoxGeometry(0.90, 3.32, 0.90);
export const gpCollarGeo = new THREE.BoxGeometry(1.16, 0.28, 1.16);
export const gpCorbelTopGeo = new THREE.BoxGeometry(1.40, 0.36, 1.34);
export const gpTier1Geo = new THREE.BoxGeometry(1.18, 0.46, 1.12);
export const gpTier2Geo = new THREE.BoxGeometry(0.84, 0.42, 0.82);
export const gpFinialGeo = new THREE.ConeGeometry(0.36, 0.86, 4);
export const gpBracketGeo = new THREE.BoxGeometry(1.12, 0.44, 0.78);
export const gpKalaGeo = new THREE.BoxGeometry(0.86, 0.56, 1.04);
export const gpLanternHousingGeo = new THREE.BoxGeometry(0.34, 0.42, 0.34);
export const gpLanternCoreGeo = new THREE.BoxGeometry(0.18, 0.24, 0.18);
export const gpMossPadGeo = new THREE.DodecahedronGeometry(0.28, 0);
export const gpVinePlaneGeo = new THREE.PlaneGeometry(0.74, 1.35);

export function addGapuraRootTube(parent, pts, rBase, mat) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, rBase, 6, false), mat);
  tube.castShadow = !RT.isMobileDevice;
  parent.add(tube);
}

export const timberGapuraMat = new THREE.MeshStandardMaterial({
  map: oakBarkTex.map,
  normalMap: oakBarkTex.normalMap,
  normalScale: new THREE.Vector2(1.0, 1.0),
  color: 0x453528,
  roughness: 0.96,
  envMapIntensity: 0.04
});
export const dockLanternMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

export const GAPURA_CONFIGS = [
  { style: 'candi', title: 'SELAMAT DATANG DI HUTAN RINDANG', sub: 'JALUR AWAL • TETAP WASPADA', accent: '#4ade80' },
  { style: 'pendopo', title: 'KELOKAN HUTAN TENGAH', sub: 'JALUR BERKABUT • TETAP WASPADA', accent: '#fbbf24' },
  { style: 'bentar', title: 'SELAMAT DATANG DI LEMBAH RUMPUT', sub: 'PERBUKITAN BERKELOK • HATI-HATI', accent: '#a3e635' },
  { style: 'dermaga', title: 'SELAMAT DATANG DI DANAU KABUT', sub: 'TEPI AIR BERKABUT • NYALAKAN LAMPU', accent: '#38bdf8' },
  { style: 'archbridge', title: 'MEMASUKI JEMBATAN TUA DANAU', sub: 'LINTASAN KAYU • KURANGI KECEPATAN', accent: '#7dd3fc' },
  { style: 'tebing', title: 'AWAS JALUR SEMPIT • JURANG TEBING', sub: 'TEPI JURANG CURAM • JAGA KEMUDI', accent: '#fb7185' },
  { style: 'akar', title: 'KELOKAN EKSTREM JURANG SEMPIT', sub: 'TIKUNGAN TAJAM • FOKUS BERKENDARA', accent: '#fda4af' },
  { style: 'pinus', title: 'SELAMAT DATANG DI HUTAN PINUS', sub: 'PUNCAK BERKABUT • JALAN MENANJAK', accent: '#fcd34d' }
];

export function createGapuraSignTexture(title, sub, accentColor, isWood) {
  const c = document.createElement('canvas');
  c.width = 768; c.height = 144;
  const ctx = c.getContext('2d');
  ctx.fillStyle = isWood ? '#24180f' : '#1d221d';
  ctx.fillRect(0, 0, 768, 144);
  // Subtle weathered moss & grain streaks on plaque
  for (let i = 0; i < 42; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(65, 98, 45, 0.22)' : 'rgba(0, 0, 0, 0.16)';
    ctx.fillRect((i * 73) % 740, (i * 29) % 130, 38 + (i % 5) * 14, 10);
  }
  ctx.strokeStyle = accentColor || '#d4a359';
  ctx.lineWidth = 6;
  ctx.strokeRect(7, 7, 754, 130);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(15, 15, 738, 114);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 31px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 384, 68);
  ctx.fillStyle = accentColor || '#86efac';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(sub, 384, 106);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  tex.anisotropy = maxAniso;
  return tex;
}

export function addGapuraSignPlaque(arch, span, yPos, zDist, cfg) {
  const isWood = cfg.style === 'pendopo' || cfg.style === 'dermaga' || cfg.style === 'pinus';
  const tex = createGapuraSignTexture(cfg.title, cfg.sub, cfg.accent, isWood);
  const signW = Math.min(7.8, span * 0.78);
  const signH = signW * 0.19;
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(signW + 0.18, signH + 0.16, 0.14),
    isWood ? timberGapuraMat : gapuraTrimMat
  );
  frame.position.set(0, yPos, 0);
  arch.add(frame);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.08 });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), mat);
  front.position.set(0, yPos, zDist);
  arch.add(front);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), mat);
  back.position.set(0, yPos, -zDist);
  back.rotation.y = Math.PI;
  arch.add(back);
}

export const checkpointArches = [];
CHECKPOINTS.forEach((cp, cpIdx) => {
  const fIdx = Math.floor(cp.t * ROAD_SAMPLES) % ROAD_SAMPLES;
  const f = roadFrames[fIdx];
  cp.frameIdx = fIdx;
  const rng = mulberry32(7103 + cpIdx * 131);
  const cfg = GAPURA_CONFIGS[cpIdx % GAPURA_CONFIGS.length];
  const arch = new THREE.Group();
  arch.position.set(f.x, f.y - 0.14, f.z);
  arch.rotation.y = f.heading;

  const [cpLeftX, cpRightX] = resolveClearPortalOffsets(f.x, f.z, f.heading, f.halfW + 0.96, 1.05);
  const archHalf = Math.max(-cpLeftX, cpRightX);
  const span = archHalf * 2;
  const cosH = Math.cos(f.heading);
  const sinH = Math.sin(f.heading);

  for (const side of [-1, 1]) {
    const px = side * archHalf;
    const lZ = 0.56; // +Z faces approaching vehicles driving along -Z

    if (cfg.style === 'pendopo' || cfg.style === 'pinus') {
      // Stone base plinth + tall carved timber/pine pillars
      const plinth = new THREE.Mesh(gpPlinthGeo, gapuraTrimMat);
      plinth.position.set(px, 0.22, 0); plinth.castShadow = !RT.isMobileDevice; plinth.receiveShadow = true; arch.add(plinth);
      const logPost = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.40, 4.35, 10), timberGapuraMat);
      logPost.position.set(px, 2.55, 0); logPost.castShadow = !RT.isMobileDevice; arch.add(logPost);
      const cap = new THREE.Mesh(gpCorbelTopGeo, gapuraTrimMat);
      cap.position.set(px, 4.82, 0); arch.add(cap);
      if (cfg.style === 'pinus') {
        const meruCap = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.15, 4), timberGapuraMat);
        meruCap.position.set(px, 5.55, 0); meruCap.rotation.y = Math.PI / 4; arch.add(meruCap);
      }
      const bracket = new THREE.Mesh(gpBracketGeo, timberGapuraMat);
      bracket.position.set(px - side * 0.62, 4.46, 0);
      bracket.rotation.z = side * 0.24;
      arch.add(bracket);
    } else if (cfg.style === 'bentar') {
      // Split Javanese Candi Bentar: jagged stepped mossy towers
      const plinth = new THREE.Mesh(gpPlinthGeo, gapuraTrimMat);
      plinth.position.set(px, 0.22, 0); plinth.castShadow = !RT.isMobileDevice; plinth.receiveShadow = true; arch.add(plinth);
      for (let step = 0; step < 6; step++) {
        const sw = 1.28 - step * 0.14;
        const sd = 1.26 - step * 0.12;
        const box = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.72, sd), step % 2 === 0 ? gapuraStoneMat : gapuraTrimMat);
        box.position.set(px + side * step * 0.04, 0.78 + step * 0.72, 0);
        box.castShadow = !RT.isMobileDevice;
        arch.add(box);
      }
      const finial = new THREE.Mesh(gpFinialGeo, gapuraTrimMat);
      finial.position.set(px + side * 0.24, 5.25, 0); finial.rotation.y = Math.PI / 4; arch.add(finial);
    } else if (cfg.style === 'tebing' || cfg.style === 'akar') {
      // Rugged stacked boulder/cliff-stone monoliths
      const plinth = new THREE.Mesh(gpPlinthGeo, rockMat);
      plinth.position.set(px, 0.24, 0); plinth.receiveShadow = true; arch.add(plinth);
      for (let b = 0; b < 4; b++) {
        const rad = 0.64 - b * 0.05;
        const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), b % 2 === 0 ? rockMat : gapuraTrimMat);
        boulder.scale.set(1.0, 1.25, 0.95);
        boulder.position.set(px + (rng() - 0.5) * 0.14, 0.95 + b * 1.04, (rng() - 0.5) * 0.14);
        boulder.rotation.set(rng() * 0.4, rng() * Math.PI, rng() * 0.4);
        boulder.castShadow = !RT.isMobileDevice;
        arch.add(boulder);
      }
    } else {
      // Classic mossy candi / river-stone / viaduct bridge towers
      const plinth = new THREE.Mesh(gpPlinthGeo, gapuraTrimMat);
      plinth.position.set(px, 0.22, 0); plinth.castShadow = !RT.isMobileDevice; plinth.receiveShadow = true; arch.add(plinth);
      const pedestal = new THREE.Mesh(gpPedestalGeo, gapuraStoneMat);
      pedestal.position.set(px, 0.76, 0); pedestal.castShadow = !RT.isMobileDevice; arch.add(pedestal);
      const col = new THREE.Mesh(gpColGeo, gapuraStoneMat);
      col.position.set(px, 2.74, 0); col.castShadow = !RT.isMobileDevice; arch.add(col);
      const collar = new THREE.Mesh(gpCollarGeo, gapuraTrimMat);
      collar.position.set(px, 4.54, 0); arch.add(collar);
      const corbelTop = new THREE.Mesh(gpCorbelTopGeo, gapuraTrimMat);
      corbelTop.position.set(px, 4.86, 0); arch.add(corbelTop);
      const tier1 = new THREE.Mesh(gpTier1Geo, gapuraStoneMat);
      tier1.position.set(px, 5.27, 0); arch.add(tier1);
      const tier2 = new THREE.Mesh(gpTier2Geo, gapuraTrimMat);
      tier2.position.set(px, 5.71, 0); arch.add(tier2);
      const finial = new THREE.Mesh(gpFinialGeo, gapuraTrimMat);
      finial.position.set(px, 6.35, 0); finial.rotation.y = Math.PI / 4; arch.add(finial);
      const bracket = new THREE.Mesh(gpBracketGeo, gapuraTrimMat);
      bracket.position.set(px - side * 0.62, 4.46, 0);
      bracket.rotation.z = side * 0.22;
      arch.add(bracket);
    }

    // Glowing carved stone lantern facing oncoming cars (+Z)
    const housing = new THREE.Mesh(gpLanternHousingGeo, gapuraTrimMat);
    housing.position.set(px - side * 0.14, 2.28, lZ); arch.add(housing);
    const isDockGlow = cfg.style === 'dermaga' || cfg.style === 'archbridge';
    const ember = new THREE.Mesh(gpLanternCoreGeo, isDockGlow ? dockLanternMat : gapuraLanternMat);
    ember.position.set(px - side * 0.14, 2.28, lZ + 0.11); arch.add(ember);

    // Moss cushions along ledges & pillar base
    for (let m = 0; m < 4; m++) {
      const moss = new THREE.Mesh(gpMossPadGeo, gapuraMossMat);
      const my = m < 2 ? 0.45 + m * 0.62 : 4.55 + (m - 2) * 0.42;
      moss.position.set(px + (rng() - 0.5) * 0.72, my, (rng() - 0.5) * 0.78);
      moss.scale.set(1.1 + rng() * 0.7, 0.42 + rng() * 0.25, 1.0 + rng() * 0.7);
      moss.rotation.y = rng() * Math.PI;
      arch.add(moss);
    }

    // Twisting 3D woody tree roots wrapping pillar base & shaft
    const dirIn = -side;
    addGapuraRootTube(arch, [
      [px - dirIn * (0.95 + rng() * 0.3), -0.08, 0.62 + rng() * 0.3],
      [px - dirIn * 0.52, 0.48, 0.52],
      [px + (rng() - 0.5) * 0.25, 1.45, 0.50],
      [px + dirIn * 0.48, 2.65, 0.22],
      [px + dirIn * 0.46, 3.85, -0.44],
      [px, 4.68, -0.52]
    ], 0.082 + rng() * 0.025, oakBarkMat);

    addGapuraRootTube(arch, [
      [px + dirIn * 0.55, -0.06, -0.88],
      [px + dirIn * 0.48, 0.62, -0.52],
      [px, 1.65, -0.48],
      [px - dirIn * 0.46, 2.78, -0.34],
      [px - dirIn * 0.42, 3.88, 0.42]
    ], 0.058 + rng() * 0.02, oakBarkMat);

    // Register solid stone pillar outside road shoulder
    addSolidObstacle(f.x + px * cosH, f.z - px * sinH, 0.62);
  }

  // Varied overhead arch span + welcome nameplate banner facing traffic (+Z)
  if (cfg.style === 'pendopo' || cfg.style === 'pinus') {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(span + 1.1, 0.46, 0.72), timberGapuraMat);
    beam.position.set(0, 4.92, 0); beam.castShadow = !RT.isMobileDevice; arch.add(beam);
    const roofW = span + 1.8;
    const slopeF = new THREE.Mesh(new THREE.BoxGeometry(roofW, 0.14, 1.25), gapuraTrimMat);
    slopeF.position.set(0, 5.52, 0.48); slopeF.rotation.x = 0.46; arch.add(slopeF);
    const slopeB = new THREE.Mesh(new THREE.BoxGeometry(roofW, 0.14, 1.25), gapuraTrimMat);
    slopeB.position.set(0, 5.52, -0.48); slopeB.rotation.x = -0.46; arch.add(slopeB);
    addGapuraSignPlaque(arch, span, 4.72, 0.44, cfg);
  } else if (cfg.style === 'bentar') {
    // High wooden/root cross-beam holding the welcome sign between split Candi Bentar towers
    const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, span + 0.6, 8), timberGapuraMat);
    spar.rotation.z = Math.PI / 2;
    spar.position.set(0, 4.88, 0);
    arch.add(spar);
    addGapuraSignPlaque(arch, span, 4.75, 0.24, cfg);
  } else if (cfg.style === 'akar' || cfg.style === 'tebing') {
    const timberLint = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, span + 1.2, 8), timberGapuraMat);
    timberLint.rotation.z = Math.PI / 2;
    timberLint.position.set(0, 4.86, 0);
    timberLint.castShadow = !RT.isMobileDevice;
    arch.add(timberLint);
    addGapuraSignPlaque(arch, span, 4.68, 0.38, cfg);
  } else {
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(span + 1.15, 0.58, 0.96), gapuraStoneMat);
    lintel.position.set(0, 4.95, 0); lintel.castShadow = !RT.isMobileDevice; arch.add(lintel);
    const crown1 = new THREE.Mesh(new THREE.BoxGeometry(span * 0.64, 0.38, 0.78), gapuraTrimMat);
    crown1.position.set(0, 5.43, 0); arch.add(crown1);
    const crown2 = new THREE.Mesh(new THREE.BoxGeometry(span * 0.34, 0.34, 0.60), gapuraStoneMat);
    crown2.position.set(0, 5.79, 0); arch.add(crown2);
    const kalaCrest = new THREE.Mesh(gpKalaGeo, gapuraTrimMat);
    kalaCrest.position.set(0, 5.60, 0); arch.add(kalaCrest);
    addGapuraSignPlaque(arch, span, 4.92, 0.52, cfg);
  }

  // Moss cushions & draping roots/vines on upper arch
  for (let m = 0; m < 4; m++) {
    const moss = new THREE.Mesh(gpMossPadGeo, gapuraMossMat);
    moss.position.set((rng() - 0.5) * span * 0.7, 5.18 + (m % 2) * 0.32, (rng() - 0.5) * 0.44);
    moss.scale.set(1.4 + rng() * 0.8, 0.45, 1.1 + rng() * 0.5);
    arch.add(moss);
  }

  addGapuraRootTube(arch, [
    [-archHalf + 0.35, 4.72, -0.48],
    [-archHalf * 0.52, 5.32, -0.38],
    [-0.3, 5.30, 0.44],
    [archHalf * 0.45, 5.18, 0.42],
    [archHalf - 0.38, 4.45, -0.44]
  ], 0.064, oakBarkMat);

  addGapuraRootTube(arch, [
    [archHalf * 0.68, 5.24, 0.44],
    [archHalf * 0.48, 4.72, 0.48],
    [archHalf * 0.36, 4.18, 0.40]
  ], 0.042, oakBarkMat);

  addGapuraRootTube(arch, [
    [-archHalf * 0.68, 5.24, 0.44],
    [-archHalf * 0.48, 4.72, 0.48],
    [-archHalf * 0.36, 4.18, 0.40]
  ], 0.040, oakBarkMat);

  const vineOffsets = [
    [-archHalf + 0.85, 4.24, -0.44],
    [-archHalf + 1.35, 4.30, 0.44],
    [archHalf - 0.85, 4.24, -0.44],
    [archHalf - 1.35, 4.30, 0.44]
  ];
  vineOffsets.forEach(([vx, vy, vz]) => {
    const vine = new THREE.Mesh(gpVinePlaneGeo, gapuraVineMat);
    vine.position.set(vx, vy, vz);
    vine.rotation.y = (rng() - 0.5) * 0.65;
    vine.rotation.z = (rng() - 0.5) * 0.16;
    arch.add(vine);
  });

  worldGroup.add(arch);
  checkpointArches.push({ group: arch, x: f.x, z: f.z });
});

// =========================================================================
// 5B. WARUNG TENGAH HUTAN (MBAH SARI), PETUNJUK MISTERI & SOSOK HOROR
// =========================================================================
export function createMbahFaceTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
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
    ctx.beginPath(); ctx.moveTo(86, 68 + w * 8); ctx.quadraticCurveTo(128, 65 + w * 8, 170, 68 + w * 8); ctx.stroke();
  }
  // Subtle eyebrows, expressive eyes (sclera + dark iris + catchlight)
  ctx.strokeStyle = '#332924';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(78, 96); ctx.quadraticCurveTo(96, 89, 113, 95); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(143, 95); ctx.quadraticCurveTo(160, 89, 178, 96); ctx.stroke();
  for (const ex of [96, 160]) {
    ctx.fillStyle = '#e7dfd7';
    ctx.beginPath(); ctx.ellipse(ex, 112, 13, 7.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#23160f';
    ctx.beginPath(); ctx.arc(ex, 112, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ex - 2, 110, 1.8, 0, Math.PI * 2); ctx.fill();
    // Under-eye gentle shadow
    ctx.strokeStyle = 'rgba(58, 34, 22, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ex, 115, 11, 0.25, Math.PI - 0.25); ctx.stroke();
  }
  // Nose bridge shading & nostrils
  ctx.fillStyle = 'rgba(58, 34, 22, 0.28)';
  ctx.beginPath(); ctx.ellipse(128, 144, 11, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3c2419';
  ctx.beginPath(); ctx.arc(122, 146, 2.5, 0, Math.PI * 2); ctx.arc(134, 146, 2.5, 0, Math.PI * 2); ctx.fill();
  // Smile lines & warm calm lips
  ctx.strokeStyle = 'rgba(65, 38, 25, 0.38)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(106, 148); ctx.quadraticCurveTo(98, 164, 102, 178); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(150, 148); ctx.quadraticCurveTo(158, 164, 154, 178); ctx.stroke();
  ctx.fillStyle = '#714038';
  ctx.beginPath(); ctx.ellipse(128, 170, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3f201b';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(111, 170); ctx.quadraticCurveTo(128, 173, 145, 170); ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

export function createLurikClothTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3a291f';
  ctx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 8) {
    ctx.fillStyle = x % 16 === 0 ? '#241913' : '#573d2c';
    ctx.fillRect(x, 0, 4, 128);
  }
  for (let y = 0; y < 128; y += 6) {
    ctx.fillStyle = 'rgba(180, 130, 75, 0.14)';
    ctx.fillRect(0, y, 128, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

export let mbahChestMesh: THREE.Group | null = null, mbahHeadGroup: THREE.Group | null = null, mbahBodyGroup: THREE.Group | null = null;
export const warungGroup = new THREE.Group();
warungGroup.position.set(WARUNG_POS.x, WARUNG_POS.y - 0.16, WARUNG_POS.z);
warungGroup.rotation.y = WARUNG_POS.heading;
{
  const gravelMat = new THREE.MeshStandardMaterial({ color: 0x25221e, roughness: 0.98 });
  const timberMat = new THREE.MeshStandardMaterial({
    map: oakBarkTex.map,
    normalMap: oakBarkTex.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    color: 0x4a3322,
    roughness: 0.95
  });
  const counterMat = new THREE.MeshStandardMaterial({
    map: oakBarkTex.map,
    color: 0x5c3e28,
    roughness: 0.90
  });
  const zincMat = new THREE.MeshStandardMaterial({ color: 0x2d343a, roughness: 0.72, metalness: 0.35 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

  // Roadside pull-off bay & stall floor
  const pad = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.14, 9.5), gravelMat);
  pad.position.set(-1.5, 0.04, 0); pad.receiveShadow = true; warungGroup.add(pad);

  // 4 support posts
  [[-0.2, -2.5], [2.4, -2.5], [-0.2, 2.5], [2.4, 2.5]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.75, 0.16), timberMat);
    post.position.set(px, 1.38, pz); post.castShadow = true; warungGroup.add(post);
  });
  // Back & side wooden walls
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.5, 5.1), timberMat);
  backWall.position.set(2.45, 1.3, 0); warungGroup.add(backWall);
  const sideWall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.2, 0.14), timberMat);
  sideWall.position.set(1.15, 0.65, -2.5); warungGroup.add(sideWall);

  // Slanted corrugated roof overhanging road edge
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 6.2), zincMat);
  roof.position.set(0.95, 2.75, 0); roof.rotation.z = -0.18; roof.castShadow = true; warungGroup.add(roof);

  // Counter, wooden bench, kettle & snack jars
  const counter = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.95, 4.4), counterMat);
  counter.position.set(0.25, 0.52, 0); warungGroup.add(counter);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.44, 3.6), counterMat);
  bench.position.set(-1.15, 0.25, 0); warungGroup.add(bench);

  const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.34, 12), new THREE.MeshStandardMaterial({ color: 0xb8c0c7, metalness: 0.8, roughness: 0.28 }));
  kettle.position.set(0.25, 1.15, -0.7); warungGroup.add(kettle);
  for (let j = 0; j < 3; j++) {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.26, 10), new THREE.MeshStandardMaterial({ color: [0x22c55e, 0xf59e0b, 0xef4444][j], roughness: 0.3, transparent: true, opacity: 0.85 }));
    jar.position.set(0.22, 1.12, 0.5 + j * 0.38); warungGroup.add(jar);
  }

  // Realistic sculpted 3D Mbah Sari behind counter (facing road / -X)
  const mbahGroup = new THREE.Group();
  mbahBodyGroup = mbahGroup;
  mbahGroup.position.set(1.18, 0.08, 0.12);
  mbahGroup.rotation.y = -Math.PI / 2; // Local +Z faces counter & oncoming customer

  const lurikTex = createLurikClothTexture();
  const faceTex = createMbahFaceTexture();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x8d6245, roughness: 0.82 });
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.78 });
  const kebayaMat = new THREE.MeshStandardMaterial({ map: lurikTex, roughness: 0.90 });
  const jarikMat = new THREE.MeshStandardMaterial({ color: 0x261d17, map: lurikTex, roughness: 0.92 });
  const shawlMat = new THREE.MeshStandardMaterial({ color: 0x5f2321, roughness: 0.88 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x2c2725, roughness: 0.94 });

  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.26, 0.78, 12), jarikMat);
  skirt.position.y = 0.39; mbahGroup.add(skirt);

  mbahChestMesh = new THREE.Group();
  mbahChestMesh.position.y = 1.06;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.17, 0.58, 12), kebayaMat);
  mbahChestMesh.add(torso);
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), kebayaMat);
  shoulders.scale.set(1.22, 0.52, 0.78);
  shoulders.position.y = 0.22;
  mbahChestMesh.add(shoulders);
  // Traditional maroon selendang sash across shoulder
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 6, 16), shawlMat);
  sash.position.set(0.02, 0.04, 0.02);
  sash.rotation.set(0.45, 0.3, -0.75);
  mbahChestMesh.add(sash);
  // Left & right arms reaching warmly toward counter
  for (const s of [-1, 1]) {
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.055, 0.34, 8), kebayaMat);
    upperArm.position.set(s * 0.24, 0.08, 0.06);
    upperArm.rotation.set(-0.55, 0, s * 0.22);
    mbahChestMesh.add(upperArm);
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.30, 8), skinMat);
    forearm.position.set(s * 0.21, -0.08, 0.24);
    forearm.rotation.set(1.15, 0, -s * 0.18);
    mbahChestMesh.add(forearm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), skinMat);
    hand.position.set(s * 0.16, -0.14, 0.37);
    mbahChestMesh.add(hand);
  }
  mbahGroup.add(mbahChestMesh);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.14, 10), skinMat);
  neck.position.y = 1.38; mbahGroup.add(neck);

  mbahHeadGroup = new THREE.Group();
  mbahHeadGroup.position.set(0, 1.54, 0.02);
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.155, 18, 16), faceMat);
  headMesh.scale.set(0.92, 1.08, 0.96);
  headMesh.rotation.y = -Math.PI / 2; // Align center of face canvas (+u=0.5) to local +Z
  mbahHeadGroup.add(headMesh);
  // Sculpted 3D nose & ears
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.065, 6), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, -0.015, 0.155);
  mbahHeadGroup.add(nose);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), skinMat);
    ear.scale.set(0.45, 0.95, 0.7);
    ear.position.set(s * 0.142, -0.01, -0.01);
    mbahHeadGroup.add(ear);
  }
  // Hair cap, Javanese konde (bun) & draped kerudung/headscarf
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.158, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hairCap.position.set(0, 0.02, -0.02);
  hairCap.rotation.x = -0.22;
  mbahHeadGroup.add(hairCap);
  const konde = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), hairMat);
  konde.scale.set(1.05, 0.95, 0.85);
  konde.position.set(0, -0.02, -0.165);
  mbahHeadGroup.add(konde);
  const kerudung = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.185, 0.24, 12, 1, true, Math.PI * 0.22, Math.PI * 1.56), shawlMat);
  kerudung.material.side = THREE.DoubleSide;
  kerudung.position.set(0, -0.02, -0.01);
  mbahHeadGroup.add(kerudung);
  mbahGroup.add(mbahHeadGroup);

  warungGroup.add(mbahGroup);

  // Signboard
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512; signCanvas.height = 128;
  const sCtx = signCanvas.getContext('2d');
  sCtx.fillStyle = '#1f1610'; sCtx.fillRect(0, 0, 512, 128);
  sCtx.strokeStyle = '#f59e0b'; sCtx.lineWidth = 6; sCtx.strokeRect(6, 6, 500, 116);
  sCtx.fillStyle = '#fef3c7'; sCtx.font = 'bold 34px sans-serif'; sCtx.textAlign = 'center';
  sCtx.fillText('WARUNG MBAH SARI', 256, 56);
  sCtx.fillStyle = '#4ade80'; sCtx.font = 'bold 22px sans-serif';
  sCtx.fillText('KOPI PANAS • BENSIN • REST AREA', 256, 96);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.encoding = THREE.sRGBEncoding;
  const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }));
  signMesh.position.set(-0.65, 2.38, 0); signMesh.rotation.y = -Math.PI / 2; warungGroup.add(signMesh);

  // Standing vertical roadside banner right beside Warung Mbah Sari (replacing highway road signs)
  const banGroup = new THREE.Group();
  banGroup.position.set(-1.65, 0, -3.6);
  banGroup.rotation.y = -Math.PI * 0.28;
  for (const bx of [-0.72, 0.72]) {
    const bp = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.45, 7), woodFenceMat);
    bp.position.set(bx, 1.22, 0); banGroup.add(bp);
  }
  const banTopBar = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.08, 0.08), woodFenceMat);
  banTopBar.position.set(0, 2.35, 0); banGroup.add(banTopBar);
  const banCan = document.createElement('canvas'); banCan.width = 256; banCan.height = 384;
  const bCtx = banCan.getContext('2d');
  bCtx.fillStyle = '#14261c'; bCtx.fillRect(0, 0, 256, 384);
  bCtx.strokeStyle = '#f59e0b'; bCtx.lineWidth = 8; bCtx.strokeRect(8, 8, 240, 368);
  bCtx.fillStyle = '#fde68a'; bCtx.font = 'bold 28px sans-serif'; bCtx.textAlign = 'center';
  bCtx.fillText('WARUNG', 128, 66);
  bCtx.fillStyle = '#ffffff'; bCtx.font = 'bold 31px sans-serif';
  bCtx.fillText('MBAH SARI', 128, 108);
  bCtx.fillStyle = '#4ade80'; bCtx.font = 'bold 20px sans-serif';
  bCtx.fillText('☕ KOPI & TEH', 128, 180);
  bCtx.fillText('⛽ BENSIN ECERAN', 128, 222);
  bCtx.fillText('🪵 ZONA AMAN', 128, 264);
  bCtx.fillStyle = '#fbbf24'; bCtx.font = 'bold 17px sans-serif';
  bCtx.fillText('MAMPIR [E]', 128, 336);
  const banTex = new THREE.CanvasTexture(banCan); banTex.encoding = THREE.sRGBEncoding;
  const banCloth = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.98), new THREE.MeshBasicMaterial({ map: banTex, side: THREE.DoubleSide }));
  banCloth.position.set(0, 1.32, 0.02); banGroup.add(banCloth);
  warungGroup.add(banGroup);

  // Warm lantern bulb & pooled PointLight (constant WebGL light count)
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), bulbMat);
  bulb.position.set(-0.55, 2.02, 0); warungGroup.add(bulb);
  warungGroup.updateMatrixWorld(true);
  const wlPos = new THREE.Vector3(-0.85, 2.15, 0).applyMatrix4(warungGroup.matrixWorld);
  registerWarmLight(wlPos.x, wlPos.y, wlPos.z, 0xff8c2a, 1.45, 30);
}
worldGroup.add(warungGroup);
addSolidObstacle(WARUNG_POS.x + WARUNG_FRAME.rx * 0.9, WARUNG_POS.z + WARUNG_FRAME.rz * 0.9, 2.0);

// =========================================================================
// 5C. EXPLORATION ZONES: PONDOK HUTAN, PERKAMPUNGAN TUA, DERMAGA, MOBIL RAKA
// =========================================================================
export const exploreZones = [];
export const HIDING_SPOTS = [];
export const NOISE_TRAPS = [];
export const walkBoxes = [];
export let villageDoorObj = null;
export let rakaHazardMats = [];

export const dirtTex = generateDirtGroundTextures(HD_TEX, maxAniso);
dirtTex.map.repeat.set(5, 5);
dirtTex.normalMap.repeat.set(5, 5);
export const featherAlphaTex = generateFeatheredAlphaTex(128);

export const bambooTex = generateBambooWeaveTextures(HD_TEX, maxAniso);
bambooTex.map.repeat.set(2.5, 1.5);
bambooTex.normalMap.repeat.set(2.5, 1.5);

export const plankTex = generateWoodPlankTextures(HD_TEX, maxAniso);
plankTex.map.repeat.set(2.2, 2.0);
plankTex.normalMap.repeat.set(2.2, 2.0);

export const roofTileTex = generateRoofTileTextures(HD_TEX, maxAniso);
roofTileTex.map.repeat.set(3.2, 2.2);
roofTileTex.normalMap.repeat.set(3.2, 2.2);

export const expWoodMat = new THREE.MeshStandardMaterial({
  map: oakBarkTex.map, normalMap: oakBarkTex.normalMap,
  normalScale: new THREE.Vector2(1.1, 1.1), color: 0x382e24, roughness: 0.97, envMapIntensity: 0.02
});
export const expRoofMat = new THREE.MeshStandardMaterial({
  map: roofTileTex.map, normalMap: roofTileTex.normalMap,
  normalScale: new THREE.Vector2(1.35, 1.35), color: 0x5e493c, roughness: 0.95, envMapIntensity: 0.04
});
export const expRoofSlateMat = new THREE.MeshStandardMaterial({
  map: roofTileTex.map, normalMap: roofTileTex.normalMap,
  normalScale: new THREE.Vector2(1.35, 1.35), color: 0x3b4540, roughness: 0.93, envMapIntensity: 0.04
});
export const expRoofThatchMat = new THREE.MeshStandardMaterial({
  map: oakBarkTex.map, normalMap: oakBarkTex.normalMap,
  normalScale: new THREE.Vector2(1.25, 1.25), color: 0x3e3426, roughness: 0.98, envMapIntensity: 0.03
});
export const expDirtMat = new THREE.MeshStandardMaterial({
  map: dirtTex.map, normalMap: dirtTex.normalMap,
  normalScale: new THREE.Vector2(1.25, 1.25),
  alphaMap: featherAlphaTex, transparent: true, depthWrite: false,
  color: 0x7e705c, roughness: 0.98
});
export const expWallMat = new THREE.MeshStandardMaterial({
  map: bambooTex.map, normalMap: bambooTex.normalMap,
  normalScale: new THREE.Vector2(1.45, 1.45), color: 0x4d453a, roughness: 0.97, envMapIntensity: 0.04
});
export const expWallLimeMat = new THREE.MeshStandardMaterial({
  map: mossyBrickTex.map, normalMap: mossyBrickTex.normalMap,
  normalScale: new THREE.Vector2(1.30, 1.30), color: 0x54554b, roughness: 0.98, envMapIntensity: 0.04
});
export const expPlankMat = new THREE.MeshStandardMaterial({
  map: plankTex.map, normalMap: plankTex.normalMap,
  normalScale: new THREE.Vector2(1.25, 1.25), color: 0x352d25, roughness: 0.97, envMapIntensity: 0.02
});
export const expWallDarkPlankMat = new THREE.MeshStandardMaterial({
  map: plankTex.map, normalMap: plankTex.normalMap,
  normalScale: new THREE.Vector2(1.4, 1.4), color: 0x332b23, roughness: 0.97, envMapIntensity: 0.04
});
export const expStoneWellMat = new THREE.MeshStandardMaterial({
  map: mossyBrickTex.map, normalMap: mossyBrickTex.normalMap,
  normalScale: new THREE.Vector2(1.3, 1.3), color: 0x545b51, roughness: 0.97, envMapIntensity: 0.05
});
export const colonialPlinthMat = (() => {
  const m = expStoneWellMat.clone();
  m.color.setHex(0x4a5047);
  m.map = mossyBrickTex.map.clone(); m.map.repeat.set(6, 1.5); m.map.needsUpdate = true;
  m.normalMap = mossyBrickTex.normalMap.clone(); m.normalMap.repeat.set(6, 1.5); m.normalMap.needsUpdate = true;
  return m;
})();
export const expPuddleMat = new THREE.MeshStandardMaterial({
  color: 0x182529, normalMap: waterNormal1, normalScale: new THREE.Vector2(0.5, 0.5),
  roughness: 0.12, metalness: 0.70
});
export const plainCementTileMat = new THREE.MeshStandardMaterial({
  map: makeHeritageTileTex('plain-cement'), roughness: 0.94, metalness: 0.01, envMapIntensity: 0.01
});
export const wornFabricTex = generateWeatheredFabricTextures(HD_TEX, maxAniso, false);
export const wornMattressTex = generateWeatheredFabricTextures(HD_TEX, maxAniso, true);
export const wornFabricMat = new THREE.MeshStandardMaterial({
  map: wornFabricTex.map, normalMap: wornFabricTex.normalMap,
  normalScale: new THREE.Vector2(0.95, 0.95), color: 0x8f8578, roughness: 0.97, envMapIntensity: 0.01
});
export const wornMattressMat = new THREE.MeshStandardMaterial({
  map: wornMattressTex.map, normalMap: wornMattressTex.normalMap,
  normalScale: new THREE.Vector2(0.90, 0.90), color: 0x9c9484, roughness: 0.98, envMapIntensity: 0.01
});

export function registerWalkBox(worldX, worldZ, rotY, halfX, halfZ, keyTag = null, carSolid = false, carOnly = false, minY = -999, maxY = 999) {
  const box = {
    cx: worldX, cz: worldZ,
    hx: halfX, hz: halfZ,
    cos: Math.cos(rotY), sin: Math.sin(rotY),
    minY, maxY,
    enabled: true, keyTag, carSolid: !!carSolid, carOnly: !!carOnly,
    sectorTag: RT.activeSectorBuildTag
  };
  walkBoxes.push(box);
  return box;
}

export function resolveWalkBoxes(nx, nz, rad = 0.40, carOnly = false, curY: number | null = null) {
  let rx = nx, rz = nz;
  for (let i = 0; i < walkBoxes.length; i++) {
    const b = walkBoxes[i];
    if (!b.enabled) continue;
    if (carOnly && !b.carSolid) continue;
    if (!carOnly && b.carOnly) continue;
    if (curY !== null && b.minY !== undefined && b.maxY !== undefined) {
      if (curY + 1.45 <= b.minY || curY >= b.maxY) continue;
    }
    const dx = rx - b.cx, dz = rz - b.cz;
    const lx = dx * b.cos - dz * b.sin;
    const lz = dx * b.sin + dz * b.cos;
    const limX = b.hx + rad, limZ = b.hz + rad;
    if (Math.abs(lx) < limX && Math.abs(lz) < limZ) {
      const penX = limX - Math.abs(lx);
      const penZ = limZ - Math.abs(lz);
      let nlx = lx, nlz = lz;
      if (penX < penZ) nlx = lx >= 0 ? limX : -limX;
      else nlz = lz >= 0 ? limZ : -limZ;
      rx = b.cx + nlx * b.cos + nlz * b.sin;
      rz = b.cz - nlx * b.sin + nlz * b.cos;
    }
  }
  return [rx, rz];
}

export function registerCarOnlyBox(parentGroup, lx, lz, totalRotY, hx, hz, keyTag = 'car-solid-box') {
  parentGroup.updateMatrixWorld(true);
  const wp = new THREE.Vector3(lx, 0, lz).applyMatrix4(parentGroup.matrixWorld);
  return registerWalkBox(wp.x, wp.z, totalRotY, hx, hz, keyTag, true, true);
}

export function addWorldWallCollider(parentGroup, lx, lz, totalRotY, hx, hz, keyTag = 'solid-wall', minY = -999, maxY = 999, skipCircleObstacles = false) {
  parentGroup.updateMatrixWorld(true);
  const wp = new THREE.Vector3(lx, 0, lz).applyMatrix4(parentGroup.matrixWorld);
  registerWalkBox(wp.x, wp.z, totalRotY, hx, hz, keyTag, true, false, minY, maxY);
  // Skip ground-level 2D circle obstacles on elevated floor walls or thin pillars so upper walls don't block 1st floor & pillars stay passable
  if (skipCircleObstacles || minY > -100 || maxY < 100) return;
  // Also stamp dense overlapping circular obstacles along the wall axis as secondary bumper guard
  const alongX = hx >= hz;
  const span = alongX ? hx : hz;
  const steps = Math.max(1, Math.ceil((span * 2) / 1.35));
  const stepRadius = Math.max(0.75, Math.min(hx, hz) + 0.55);
  for (let i = 0; i <= steps; i++) {
    const off = steps === 0 ? 0 : -span + (2 * span * i) / steps;
    const p = new THREE.Vector3(
      lx + (alongX ? off : 0),
      0,
      lz + (alongX ? 0 : off)
    ).applyMatrix4(parentGroup.matrixWorld);
    addSolidObstacle(p.x, p.z, stepRadius);
  }
}

export function addDirtTrailToAnchor(parentGroup, anchor) {
  const dx = anchor.x - anchor.roadX, dz = anchor.z - anchor.roadZ;
  const dist = Math.hypot(dx, dz);
  const steps = Math.max(4, Math.floor(dist / 3.0));
  for (let i = 1; i < steps; i++) {
    const u = i / steps;
    const px = anchor.roadX + dx * u, pz = anchor.roadZ + dz * u;
    const py = computeWorldTerrainHeight(px, pz) + 0.04;
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(5.6 + (i % 2) * 1.1, 5.6 + ((i + 1) % 2) * 0.9), expDirtMat);
    patch.rotation.x = -Math.PI / 2;
    patch.rotation.z = (i * 0.9) % Math.PI;
    patch.position.set(px - anchor.x, py - (anchor.y - 0.18), pz - anchor.z);
    parentGroup.add(patch);
  }
}

export const SHACK_DAMAGE_LIST = [];
export function registerDamageableShack(group, wx, wz, rotY, hx, hz) {
  if (!group) return;
  SHACK_DAMAGE_LIST.push({
    group, wx, wz,
    cos: Math.cos(rotY), sin: Math.sin(rotY),
    hx, hz,
    damage: 0,
    cooldown: 0,
    shakeTimer: 0,
    leanX: 0, leanZ: 0, yawTwist: 0,
    origX: group.position.x, origY: group.position.y, origZ: group.position.z,
    origRx: group.rotation.x, origRy: group.rotation.y, origRz: group.rotation.z,
    sectorTag: RT.activeSectorBuildTag
  });
}

// Build an enterable rustic house (+Z front door) with varied wall, roof, stilt & lamp styles
export function buildVillageHouse(parentGroup, anchor, lx, lz, rotY, w, d, h, options = {}) {
  const house = new THREE.Group();
  const houseWx = anchor ? (anchor.x + lx * Math.cos(parentGroup.rotation.y) + lz * Math.sin(parentGroup.rotation.y)) : (parentGroup.position.x + lx);
  const houseWz = anchor ? (anchor.z - lx * Math.sin(parentGroup.rotation.y) + lz * Math.cos(parentGroup.rotation.y)) : (parentGroup.position.z + lz);
  const houseYOff = anchor ? Math.max(-0.5, computeWorldTerrainHeight(houseWx, houseWz) - (anchor.y - 0.16)) : 0;
  house.position.set(lx, houseYOff, lz);
  house.rotation.y = rotY;
  parentGroup.add(house);
  parentGroup.updateMatrixWorld(true);

  const stiltH = options.stiltH || 0;
  const wallMat = options.wallStyle === 'plank'
    ? expWallDarkPlankMat
    : (options.wallStyle === 'lime' ? expWallLimeMat : expWallMat);
  const roofMat = options.roofStyle === 'thatch'
    ? expRoofThatchMat
    : (options.roofStyle === 'slate' ? expRoofSlateMat : expRoofMat);
  const roofShape = options.roofShape || 'gable';

  // Soft dirt yard patch underneath house + overgrown wild grass around outer foundation (grounded to world terrain!)
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(w + 5.5, d + 6.5), expDirtMat);
  yard.rotation.x = -Math.PI / 2; yard.position.set(0, 0.02, 0.6); house.add(yard);
  const weedMat = grassTuftMat;
  const weedCount = 16;
  const weedIM = new THREE.InstancedMesh(grassTuftGeo, weedMat, weedCount);
  const wDummy = new THREE.Object3D();
  const wColor = new THREE.Color();
  const wpTmp = new THREE.Vector3();
  const houseBaseWorldY = anchor ? (anchor.y - 0.16 + houseYOff) : (parentGroup.position.y + houseYOff);
  const houseRotY = (parentGroup.rotation?.y || 0) + rotY;
  for (let wi = 0; wi < weedCount; wi++) {
    const sideIdx = wi % 4;
    const tPos = ((wi * 0.37) % 1) - 0.5;
    let gx = 0, gz = 0;
    if (sideIdx === 0) { gx = -w * 0.5 - 0.55 - (wi % 3) * 0.45; gz = tPos * (d + 1.2); }
    else if (sideIdx === 1) { gx = w * 0.5 + 0.55 + (wi % 3) * 0.45; gz = tPos * (d + 1.2); }
    else if (sideIdx === 2) { gx = tPos * (w + 1.0); gz = -d * 0.5 - 0.55 - (wi % 3) * 0.45; }
    else { gx = (wi % 2 === 0 ? -1 : 1) * (1.75 + (wi % 3) * 0.65); gz = d * 0.5 + 0.65 + (wi % 2) * 0.55; }
    wpTmp.set(gx, 0, gz).applyMatrix4(house.matrixWorld);
    const groundY = computeWorldTerrainHeight(wpTmp.x, wpTmp.z);
    const localGroundY = groundY - houseBaseWorldY;
    const sc = 0.72 + (wi % 4) * 0.16;
    const wRot = wi * 1.9;
    wDummy.position.set(gx, localGroundY - 0.03, gz);
    wDummy.rotation.set(0, wRot, 0);
    wDummy.scale.set(sc, sc * 0.92, sc);
    wDummy.updateMatrix();
    weedIM.setMatrixAt(wi, wDummy.matrix);
    const sh = 0.42 + (wi % 3) * 0.09;
    wColor.setRGB(sh * 0.68, sh, sh * 0.55);
    weedIM.setColorAt(wi, wColor);
    registerGlbStaticFoliage(null, wpTmp.x, groundY - 0.04, wpTmp.z, houseRotY + wRot, sc * 0.68, sc * 0.52, sc * 0.68, 'grass', 0.88);
  }
  weedIM.instanceMatrix.needsUpdate = true;
  if (weedIM.instanceColor) weedIM.instanceColor.needsUpdate = true;
  house.add(weedIM);
  if (!RT.activeSectorBuildTag) extraProcFolMeshes.push(weedIM);
  for (const [bx, bz, bs] of [[-w * 0.5 - 1.1, -d * 0.5 - 0.5, 0.65], [w * 0.5 + 1.0, d * 0.5 + 0.6, 0.58]]) {
    wpTmp.set(bx, 0, bz).applyMatrix4(house.matrixWorld);
    const shGroundY = computeWorldTerrainHeight(wpTmp.x, wpTmp.z);
    const shM = new THREE.Mesh(shrubGeo, weedMat);
    shM.position.set(bx, shGroundY - houseBaseWorldY + 0.22, bz);
    shM.scale.setScalar(bs);
    house.add(shM);
    registerGlbStaticFoliage(shM, wpTmp.x, shGroundY - 0.06, wpTmp.z, (bx + bz) * 1.3, bs * 1.65, bs * 1.55, bs * 1.65, 'bush', 0.90);
  }

  // Raised floor: plain aged cement tile for masonry/lime houses, timber plank for wood/bamboo huts
  const isMasonryHouse = options.wallStyle === 'stone' || options.wallStyle === 'lime';
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.18, d + 1.1), isMasonryHouse ? plainCementTileMat : expPlankMat);
  floor.position.set(0, stiltH + 0.09, 0.25); floor.receiveShadow = true; house.add(floor);
  const totalPostH = stiltH + h + 0.12;
  [[-w * 0.5, -d * 0.5], [w * 0.5, -d * 0.5], [-w * 0.5, d * 0.5], [w * 0.5, d * 0.5], [-w * 0.5, d * 0.5 + 0.72], [w * 0.5, d * 0.5 + 0.72]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, totalPostH, 0.16), expWoodMat);
    post.position.set(px, totalPostH * 0.5, pz);
    house.add(post);
  });

  if (stiltH > 0.15) {
    const steps = Math.max(2, Math.round(stiltH / 0.22));
    for (let st = 0; st < steps; st++) {
      const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.34), expPlankMat);
      stepMesh.position.set(0, ((st + 0.6) / steps) * stiltH, d * 0.5 + 0.92 + (steps - st - 1) * 0.30);
      house.add(stepMesh);
    }
  }

  const wt = 0.18;
  const doorW = 1.50;
  const sidePanelW = Math.max(0.6, (w - doorW) * 0.5);

  const wallMidY = stiltH + h * 0.5 + 0.08;
  const backW = new THREE.Mesh(new THREE.BoxGeometry(w, h, wt), wallMat);
  backW.position.set(0, wallMidY, -d * 0.5); house.add(backW);
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(wt, h, d), wallMat);
  leftW.position.set(-w * 0.5, wallMidY, 0); house.add(leftW);
  const rightW = new THREE.Mesh(new THREE.BoxGeometry(wt, h, d), wallMat);
  rightW.position.set(w * 0.5, wallMidY, 0); house.add(rightW);

  for (const s of [-1, 1]) {
    const fw = new THREE.Mesh(new THREE.BoxGeometry(sidePanelW, h, wt), wallMat);
    fw.position.set(s * (doorW * 0.5 + sidePanelW * 0.5), wallMidY, d * 0.5);
    house.add(fw);
    const win = new THREE.Mesh(new THREE.BoxGeometry(Math.min(0.85, sidePanelW * 0.62), 0.72, 0.24), expPlankMat);
    win.position.set(s * (doorW * 0.5 + sidePanelW * 0.5), stiltH + h * 0.58, d * 0.5);
    house.add(win);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.24, 0.62, wt + 0.04), expPlankMat);
  lintel.position.set(0, stiltH + h - 0.24, d * 0.5); house.add(lintel);

  // Varied Traditional Roof Shapes (joglo 2-tier, steep A-frame, or classic gable)
  if (roofShape === 'joglo') {
    const lowerR = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.86, 1.05, 4), roofMat);
    lowerR.position.set(0, stiltH + h + 0.45, 0.16);
    lowerR.rotation.y = Math.PI / 4;
    house.add(lowerR);
    const crownR = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.44, 1.45, 4), roofMat);
    crownR.position.set(0, stiltH + h + 1.38, 0.16);
    crownR.rotation.y = Math.PI / 4;
    house.add(crownR);
  } else {
    const rise = roofShape === 'steep' ? 1.65 : 1.05;
    const angle = Math.atan2(rise, w * 0.56);
    const rSlope = Math.hypot(w * 0.56, rise);
    for (const s of [-1, 1]) {
      const rf = new THREE.Mesh(new THREE.BoxGeometry(rSlope + 0.55, 0.14, d + 1.45), roofMat);
      rf.position.set(s * w * 0.28, stiltH + h + rise * 0.48, 0.18);
      rf.rotation.z = -s * angle;
      house.add(rf);
    }
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, d + 1.5), roofMat);
    ridge.position.set(0, stiltH + h + rise - 0.04, 0.18); house.add(ridge);
  }

  if (options.porchLamp) {
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd27d }));
    lampBulb.position.set(doorW * 0.5 + 0.35, stiltH + h - 0.35, d * 0.5 + 0.52);
    house.add(lampBulb);
    house.updateMatrixWorld(true);
    const lpPos = new THREE.Vector3(doorW * 0.5 + 0.35, stiltH + h - 0.45, d * 0.5 + 0.65).applyMatrix4(house.matrixWorld);
    registerWarmLight(lpPos.x, lpPos.y, lpPos.z, 0xff8c2a, 0.85, 14);
  }

  // Interior table/dipan & crates (gives hiding cover inside!)
  const dipan = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.50, 0.98), expPlankMat);
  dipan.position.set(-w * 0.24, stiltH + 0.34, -d * 0.24);
  house.add(dipan);
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 0.75), expPlankMat);
  crate.position.set(w * 0.26, stiltH + 0.42, -d * 0.25);
  house.add(crate);

  // Register wall OBBs in world space (leaving doorway open!)
  house.updateMatrixWorld(true);
  const totalRot = anchor.heading + rotY;
  const pushWallOBB = (wlx, wlz, hx, hz, tag = null, carSolid = true) => {
    const v = new THREE.Vector3(wlx, 0, wlz).applyMatrix4(house.matrixWorld);
    registerWalkBox(v.x, v.z, totalRot, hx, hz, tag, carSolid);
  };
  pushWallOBB(0, -d * 0.5, w * 0.5, wt * 0.5);
  pushWallOBB(-w * 0.5, 0, wt * 0.5, d * 0.5);
  pushWallOBB(w * 0.5, 0, wt * 0.5, d * 0.5);
  pushWallOBB(-(doorW * 0.5 + sidePanelW * 0.5), d * 0.5, sidePanelW * 0.5, wt * 0.5);
  pushWallOBB(+(doorW * 0.5 + sidePanelW * 0.5), d * 0.5, sidePanelW * 0.5, wt * 0.5);

  if (options.locked) {
    const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.08, h - 0.62, 0.14), expPlankMat);
    doorMesh.position.set(0, stiltH + (h - 0.62) * 0.5 + 0.12, d * 0.5);
    house.add(doorMesh);
    const lockMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.30, 0.22), new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.75, roughness: 0.3 }));
    lockMesh.position.set(0.42, stiltH + 1.15, d * 0.5 + 0.10);
    house.add(lockMesh);
    const doorPos = new THREE.Vector3(0, stiltH + 1.1, d * 0.5 + 0.9).applyMatrix4(house.matrixWorld);
    const doorMid = new THREE.Vector3(0, 0, d * 0.5).applyMatrix4(house.matrixWorld);
    registerWalkBox(doorMid.x, doorMid.z, totalRot, doorW * 0.5, 0.18, 'locked-house-door');
    villageDoorObj = {
      doorMesh, lockMesh,
      x: doorPos.x, z: doorPos.z,
      unlocked: false
    };
  }

  if (options.hidingSpot) {
    const hp = new THREE.Vector3(w * 0.14, 0, -d * 0.15).applyMatrix4(house.matrixWorld);
    HIDING_SPOTS.push({ x: hp.x, z: hp.z, r: 2.0, label: options.hideLabel || 'Dalam Rumah Kayu', sectorTag: RT.activeSectorBuildTag });
    if (!options.locked && !RT.activeSectorBuildTag) {
      const lp = new THREE.Vector3(0.0, stiltH + 0.18, 0.45).applyMatrix4(house.matrixWorld);
      randomLootSpots.push({ x: lp.x, y: lp.y, z: lp.z, zoneId: anchor.id, zoneName: anchor.name });
    }
  }
  if (!options.locked && (options.wallStyle === 'plank' || options.wallStyle === 'bamboo' || !options.wallStyle)) {
    const centerWp = new THREE.Vector3(0, 0, 0).applyMatrix4(house.matrixWorld);
    registerDamageableShack(house, centerWp.x, centerWp.z, totalRot, w * 0.54, d * 0.54);
  }
  return house;
}

// Realistic leafy bush using existing alpha-cutout branch spray geometry (no soccer balls!)
export function addHidingBush(parentGroup, lx, lz, label = 'Semak Lebat') {
  parentGroup.updateMatrixWorld(true);
  const wp = new THREE.Vector3(lx, 0, lz).applyMatrix4(parentGroup.matrixWorld);
  const rot = (lx * 1.7 + lz) % (Math.PI * 2);
  HIDING_SPOTS.push({ x: wp.x, z: wp.z, r: 1.9, label });

  if (RT.activeSectorBuildTag && RT.useGlbTrees && glbTreeReady && glbSharedAssets.bushLeafNear.length > 0) {
    const h = Math.abs(Math.imul(Math.floor(wp.x * 59) ^ Math.floor(wp.z * 107), 2654435761)) >>> 0;
    const vIdx = h % glbSharedAssets.bushLeafNear.length;
    const bGrp = new THREE.Group();
    bGrp.scale.set(2.35, 2.15, 2.35);
    bGrp.position.set(lx, -0.14, lz);
    bGrp.rotation.y = rot;
    bGrp.add(new THREE.Mesh(glbSharedAssets.bushLeafNear[vIdx], glbSharedAssets.oakLeafMat));
    if (glbSharedAssets.bushStemNear[vIdx] && glbSharedAssets.oakBarkMat) {
      bGrp.add(new THREE.Mesh(glbSharedAssets.bushStemNear[vIdx], glbSharedAssets.oakBarkMat));
    }
    parentGroup.add(bGrp);
    return;
  }

  const bush = new THREE.Mesh(shrubGeo, treeCrownLeafMat);
  bush.scale.set(1.25, 1.12, 1.25);
  bush.position.set(lx, -0.1, lz);
  bush.rotation.y = rot;
  parentGroup.add(bush);
  registerGlbStaticFoliage(bush, wp.x, wp.y - 0.12, wp.z, rot, 2.35, 2.15, 2.35, 'bush', 0.94);
}

export function addNoiseTrap(parentGroup, lx, lz, isWater = false) {
  const m = isWater
    ? new THREE.Mesh(new THREE.CircleGeometry(1.25, 12), expPuddleMat)
    : new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.06, 1.15), expPlankMat);
  if (isWater) m.rotation.x = -Math.PI / 2;
  m.position.set(lx, isWater ? 0.04 : 0.05, lz);
  parentGroup.add(m);
  parentGroup.updateMatrixWorld(true);
  const wp = new THREE.Vector3(lx, 0, lz).applyMatrix4(parentGroup.matrixWorld);
  NOISE_TRAPS.push({ x: wp.x, z: wp.z, r: 1.25, isWater, cooldown: 0 });
}

export function addVillageFenceLine(parentGroup, x1, z1, x2, z2) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const ang = Math.atan2(x2 - x1, z2 - z1);
  const fGrp = new THREE.Group();
  fGrp.position.set((x1 + x2) * 0.5, 0, (z1 + z2) * 0.5);
  fGrp.rotation.y = ang;
  const rail1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, len), expPlankMat);
  rail1.position.y = 0.72; fGrp.add(rail1);
  const rail2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, len), expPlankMat);
  rail2.position.y = 0.36; fGrp.add(rail2);
  const posts = Math.max(2, Math.floor(len / 2.6) + 1);
  for (let i = 0; i < posts; i++) {
    const pz = -len * 0.5 + (i / (posts - 1)) * len;
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.96, 0.12), expWoodMat);
    p.position.set(0, 0.48, pz); fGrp.add(p);
  }
  parentGroup.add(fGrp);
  parentGroup.updateMatrixWorld(true);
  const wp = new THREE.Vector3((x1 + x2) * 0.5, 0, (z1 + z2) * 0.5).applyMatrix4(parentGroup.matrixWorld);
  const parentRot = parentGroup.rotation?.y || 0;
  registerWalkBox(wp.x, wp.z, parentRot + ang, 0.24, len * 0.5 + 0.14, 'village-fence', true, false, wp.y - 0.8, wp.y + 0.98);
}

export const expPt = (grp, lx, ly, lz) => {
  grp.updateMatrixWorld(true);
  const v = new THREE.Vector3(lx, ly, lz).applyMatrix4(grp.matrixWorld);
  return { x: v.x, y: v.y, z: v.z };
};
export const randomLootSpots = [];
export const ZONE_SHORT_NAMES = {
  pondok: 'Pondok',
  village: 'Kampung Tua',
  villageSouth: 'D. Selatan',
  villageMid: 'K. Tengah',
  villageNorth: 'D. Utara',
  pier: 'Dermaga',
  rakaCar: 'Pinus'
};

// --- ZONA 1: PONDOK PEMBALAK HUTAN (t = 0.088) ---
export const pondokCandidates = [];
{
  const a = EXPLORE_ANCHORS.pondok;
  const g = new THREE.Group();
  g.position.set(a.x, a.y - 0.18, a.z);
  g.rotation.y = a.heading;
  worldGroup.add(g);
  addDirtTrailToAnchor(g, a);

  const clearing = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), expDirtMat);
  clearing.rotation.x = -Math.PI / 2; clearing.position.y = 0.02; clearing.receiveShadow = true; g.add(clearing);

  buildVillageHouse(g, a, 0, -3.2, 0, 5.2, 4.6, 2.65, { hidingSpot: true, hideLabel: 'Dalam Pondok Pembalak' });

  // Old stone well & hollow log stump outside
  const wellRim = new THREE.Mesh(new THREE.CylinderGeometry(0.90, 0.98, 0.82, 12, 1, true), expStoneWellMat);
  wellRim.position.set(-5.8, 0.41, 2.4); g.add(wellRim);
  const wellDark = new THREE.Mesh(new THREE.CircleGeometry(0.84, 12), new THREE.MeshBasicMaterial({ color: 0x050709 }));
  wellDark.rotation.x = -Math.PI / 2; wellDark.position.set(-5.8, 0.56, 2.4); g.add(wellDark);
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.88, 1.15, 10), expWoodMat);
  stump.position.set(5.8, 0.57, 2.1); g.add(stump);

  g.updateMatrixWorld(true);
  const pBulbPos = new THREE.Vector3(0, 2.15, -0.5).applyMatrix4(g.matrixWorld);
  registerWarmLight(pBulbPos.x, pBulbPos.y, pBulbPos.z, 0xff9933, 0.95, 16);

  addHidingBush(g, -6.8, -4.8, 'Semak Belakang Pondok');
  addHidingBush(g, 7.0, -2.0, 'Semak Rimbun Pondok');
  addNoiseTrap(g, -1.2, 3.4, false);
  addNoiseTrap(g, 2.8, 5.2, true);

  pondokCandidates.push(expPt(g, 0.3, 0.18, -2.5));
  pondokCandidates.push(expPt(g, -3.4, 0.04, 2.5));
  pondokCandidates.push(expPt(g, 5.8, 1.16, 2.1));

  exploreZones.push({ id: 'pondok', name: a.name, group: g, x: a.x, y: a.y, z: a.z, radius: 32, patPts: [expPt(g, -7, 0, 5), expPt(g, 7, 0, 4), expPt(g, 0, 0, 8), expPt(g, -6, 0, -6)] });
}

// --- ZONA 2: PERKAMPUNGAN TUA TERBENGKALAI (LUAS ~72m x 64m, t = 0.345) ---
export const villageKeyCandidates = [];
export const villageItem1Candidates = [];
export const villageItem2Candidates = [];
export let villageLockedSpot = null;
{
  const a = EXPLORE_ANCHORS.village;
  const g = new THREE.Group();
  g.position.set(a.x, a.y - 0.18, a.z);
  g.rotation.y = a.heading;
  worldGroup.add(g);
  addDirtTrailToAnchor(g, a);

  // Feathered muddy village lanes & main square (grass peeks naturally between houses!)
  for (let rx = -24; rx <= 24; rx += 8) {
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), expDirtMat);
    lane.rotation.x = -Math.PI / 2; lane.rotation.z = (rx * 0.4) % Math.PI;
    lane.position.set(rx, 0.02, 0); lane.receiveShadow = true; g.add(lane);
  }
  for (const rz of [-10, 10]) {
    for (const rx of [-12, 4]) {
      const sq = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), expDirtMat);
      sq.rotation.x = -Math.PI / 2; sq.position.set(rx, 0.02, rz); g.add(sq);
    }
  }

  // Gerbang Kampung Tua facing road (-X)
  for (const gz of [-2.8, 2.8]) {
    const gp = new THREE.Mesh(new THREE.BoxGeometry(0.36, 3.2, 0.36), expWoodMat);
    gp.position.set(-28.0, 1.6, gz); g.add(gp);
  }
  const gCross = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 6.6), expPlankMat);
  gCross.position.set(-28.0, 3.15, 0); g.add(gCross);
  const gRoof = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.18, 7.2), expRoofMat);
  gRoof.position.set(-28.0, 3.45, 0); g.add(gRoof);

  // 6 Traditional Village Houses + 1 Locked Rumah Tetua with varied architecture across 72x64m!
  buildVillageHouse(g, a, -17.5, -13.5, 0.06, 5.4, 4.8, 2.75, { hidingSpot: true, hideLabel: 'Dalam Rumah Barat Laut', wallStyle: 'bamboo', roofStyle: 'tile' });
  buildVillageHouse(g, a, -17.0, 13.8, Math.PI - 0.08, 5.2, 4.6, 2.65, { hidingSpot: true, hideLabel: 'Dalam Rumah Barat Daya', wallStyle: 'plank', roofStyle: 'thatch', stiltH: 0.45 });
  buildVillageHouse(g, a, -2.0, -15.5, -0.05, 5.8, 5.0, 2.85, { hidingSpot: true, hideLabel: 'Dalam Rumah Utara', wallStyle: 'lime', roofStyle: 'slate', roofShape: 'steep' });
  buildVillageHouse(g, a, -1.5, 15.2, Math.PI + 0.07, 5.0, 4.5, 2.6, { hidingSpot: true, hideLabel: 'Dalam Rumah Selatan', wallStyle: 'bamboo', roofStyle: 'thatch' });
  buildVillageHouse(g, a, 12.5, -14.2, -0.22, 6.4, 5.4, 3.0, { hidingSpot: true, hideLabel: 'Dalam Balai Tua Kampung', wallStyle: 'lime', roofStyle: 'tile', roofShape: 'joglo' });
  buildVillageHouse(g, a, 12.0, 14.5, Math.PI + 0.18, 4.8, 4.4, 2.60, { hidingSpot: true, hideLabel: 'Dalam Gudang Kayu Tua', wallStyle: 'plank', roofStyle: 'slate', stiltH: 0.55 });
  // Locked Rumah Tetua at the far east courtyard
  buildVillageHouse(g, a, 24.0, 0.5, -Math.PI * 0.50, 6.6, 5.6, 3.05, { locked: true, hidingSpot: true, hideLabel: 'Dalam Rumah Tetua', wallStyle: 'lime', roofStyle: 'slate', roofShape: 'joglo', stiltH: 0.40 });

  // Pos Ronda near entrance square
  const rondaFloor = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.36, 3.4), expPlankMat);
  rondaFloor.position.set(-9.5, 0.18, 3.8); g.add(rondaFloor);
  [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.4, 0.16), expWoodMat);
    post.position.set(-9.5 + px, 1.35, 3.8 + pz); g.add(post);
  });
  const rondaRoof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.15, 4), expRoofMat);
  rondaRoof.position.set(-9.5, 2.95, 3.8); rondaRoof.rotation.y = Math.PI / 4; g.add(rondaRoof);
  g.updateMatrixWorld(true);
  const rLightPos = new THREE.Vector3(-9.5, 2.2, 3.8).applyMatrix4(g.matrixWorld);
  registerWarmLight(rLightPos.x, rLightPos.y, rLightPos.z, 0xff8c2a, 1.0, 18);

  // Stone Sumur Tua with wooden awning in village center
  const sumur = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.90, 12, 1, true), expStoneWellMat);
  sumur.position.set(4.5, 0.45, -1.8); g.add(sumur);
  const sumurHole = new THREE.Mesh(new THREE.CircleGeometry(0.98, 12), new THREE.MeshBasicMaterial({ color: 0x050709 }));
  sumurHole.rotation.x = -Math.PI / 2; sumurHole.position.set(4.5, 0.68, -1.8); g.add(sumurHole);
  for (const sx of [-1.0, 1.0]) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 0.12), expWoodMat);
    sp.position.set(4.5 + sx, 1.05, -1.8); g.add(sp);
  }
  const sumurRoof = new THREE.Mesh(new THREE.ConeGeometry(1.85, 0.85, 4), expRoofMat);
  sumurRoof.position.set(4.5, 2.42, -1.8); sumurRoof.rotation.y = Math.PI / 4; g.add(sumurRoof);

  // Abandoned wooden cart (Gerobak Rusak) on village street
  const cartBed = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.35, 1.15), expPlankMat);
  cartBed.position.set(14.5, 0.52, -4.5); cartBed.rotation.set(0.08, 0.42, -0.14); g.add(cartBed);
  for (const wz of [-0.66, 0.66]) {
    const cw = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.10, 14), expWoodMat);
    cw.rotation.x = Math.PI / 2; cw.position.set(14.5, 0.46, -4.5 + wz); g.add(cw);
  }

  // Perimeter wooden fences linking the entrance & yards
  addVillageFenceLine(g, -28.0, -14.0, -28.0, -3.2);
  addVillageFenceLine(g, -28.0, 3.2, -28.0, 14.0);
  addVillageFenceLine(g, -27.5, -14.5, -21.0, -14.5);
  addVillageFenceLine(g, -27.5, 14.5, -21.0, 14.5);
  addVillageFenceLine(g, -13.5, -14.8, -5.8, -14.8);
  addVillageFenceLine(g, 2.2, -14.8, 8.6, -14.8);

  // Realistic leafy hiding bushes & noise traps
  const rp = expPt(g, -9.5, 0, 3.8);
  HIDING_SPOTS.push({ x: rp.x, z: rp.z, r: 2.1, label: 'Sudut Pos Ronda' });
  addHidingBush(g, -22.5, -6.5, 'Semak Dekat Gerbang Kampung');
  addHidingBush(g, -9.0, -7.2, 'Semak Halaman Utara');
  addHidingBush(g, 7.2, 6.2, 'Semak Tengah Kampung');
  addHidingBush(g, 18.2, -6.2, 'Semak Dekat Rumah Tetua');
  addHidingBush(g, 4.0, 11.0, 'Semak Halaman Selatan');

  addNoiseTrap(g, -20.5, 0.6, true);
  addNoiseTrap(g, -11.5, -2.5, false);
  addNoiseTrap(g, -2.5, 3.2, true);
  addNoiseTrap(g, 8.5, -3.2, false);
  addNoiseTrap(g, 16.5, 2.4, true);
  addNoiseTrap(g, 2.5, -8.8, false);

  villageKeyCandidates.push(expPt(g, -9.5, 0.36, 3.8));
  villageKeyCandidates.push(expPt(g, 2.5, 0.04, -1.8));
  villageKeyCandidates.push(expPt(g, -17.5, 0.18, -12.3));
  villageKeyCandidates.push(expPt(g, 12.0, 0.73, 15.2));

  villageItem1Candidates.push(expPt(g, -17.0, 0.63, 14.5));
  villageItem1Candidates.push(expPt(g, -1.6, 0.18, -14.8));
  villageItem1Candidates.push(expPt(g, -1.5, 0.18, 15.6));
  villageItem1Candidates.push(expPt(g, -8.9, 0.36, 4.1));

  villageItem2Candidates.push(expPt(g, 12.5, 0.18, -13.5));
  villageItem2Candidates.push(expPt(g, 14.5, 0.71, -4.5));
  villageItem2Candidates.push(expPt(g, 2.3, 0.04, -2.2));
  villageItem2Candidates.push(expPt(g, 12.0, 0.73, 14.0));

  villageLockedSpot = expPt(g, 23.6, 0.58, 0.5);

  exploreZones.push({
    id: 'village', name: a.name, group: g, x: a.x, y: a.y, z: a.z, radius: 52,
    patPts: [
      expPt(g, -21, 0, 0), expPt(g, -9, 0, -4), expPt(g, 2, 0, 3),
      expPt(g, 12, 0, -5), expPt(g, 16, 0, 6), expPt(g, -4, 0, 9), expPt(g, 6, 0, -9)
    ]
  });
}

// --- ZONA 3: DERMAGA TUA DANAU KABUT (Set 15m off the road with a dedicated dirt footpath, walkable steps, and a fleet of realistic wooden boats!) ---
export const pierCandidates = [];
export let pierDeckRef = null;
export const mooredBoats = [];
{
  const a = EXPLORE_ANCHORS.pier;
  const pf = roadFrames[Math.floor(a.t * ROAD_SAMPLES)];
  const g = new THREE.Group();
  const startX = a.x;
  const startZ = a.z;
  const pierAngle = Math.atan2((LAKE_CENTER_X - 5) - startX, (LAKE_CENTER_Z - 45) - startZ);
  const startTerrainY = computeWorldTerrainHeight(startX, startZ);
  const pierDeckY = startTerrainY + 0.08;
  const lowDockRelY = (LAKE_WATER_Y + 0.56) - pierDeckY;
  g.position.set(startX, pierDeckY, startZ);
  g.rotation.y = pierAngle;
  worldGroup.add(g);

  // Dedicated curved dirt footpath (jalan setapak) connecting road shoulder to Pier Gate
  const trailG = new THREE.Group();
  trailG.position.set(startX, pierDeckY, startZ);
  worldGroup.add(trailG);
  const edgeX = a.roadX + a.rx * (pf.halfW + 0.8);
  const edgeZ = a.roadZ + a.rz * (pf.halfW + 0.8);
  const trailLen = Math.hypot(startX - edgeX, startZ - edgeZ);
  const trailHeading = Math.atan2(startX - edgeX, startZ - edgeZ);
  const trailSegs = Math.max(6, Math.ceil(trailLen / 2.3));
  for (let ti = 0; ti <= trailSegs; ti++) {
    const u = ti / trailSegs;
    const px = edgeX + (startX - edgeX) * u;
    const pz = edgeZ + (startZ - edgeZ) * u;
    const py = computeWorldTerrainHeight(px, pz) + 0.05;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.95, 0.08, 10), expDirtMat);
    pad.position.set(px - startX, py - pierDeckY, pz - startZ);
    pad.rotation.y = (ti * 0.8) % Math.PI;
    pad.receiveShadow = true;
    trailG.add(pad);
    if (ti === 0 || ti === trailSegs - 1) {
      for (const s of [-1.85, 1.85]) {
        const bx = px - Math.cos(trailHeading) * s;
        const bz = pz + Math.sin(trailHeading) * s;
        const bPosY = computeWorldTerrainHeight(bx, bz);
        const pPost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.25, 8), expWoodMat);
        pPost.position.set(bx - startX, (bPosY - pierDeckY) + 0.62, bz - startZ);
        trailG.add(pPost);
      }
    }
  }
  const trailPostX = edgeX + (startX - edgeX) * 0.25 - Math.cos(trailHeading) * 2.1;
  const trailPostZ = edgeZ + (startZ - edgeZ) * 0.25 + Math.sin(trailHeading) * 2.1;
  const trailPostY = computeWorldTerrainHeight(trailPostX, trailPostZ);
  const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 2.2, 8), expWoodMat);
  lampPost.position.set(trailPostX - startX, (trailPostY - pierDeckY) + 1.1, trailPostZ - startZ);
  trailG.add(lampPost);
  const lampGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfde68a }));
  lampGlobe.position.set(trailPostX - startX, (trailPostY - pierDeckY) + 2.25, trailPostZ - startZ);
  trailG.add(lampGlobe);
  registerWarmLight(trailPostX, trailPostY + 2.2, trailPostZ, 0xfdba74, 0.85, 18);

  // 1. Entry Ramp + Shore Boardwalk (z = -2..14m) + Archway Sign
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 2.4), expPlankMat);
  ramp.position.set(0, -0.06, -1.1); ramp.rotation.x = 0.04; ramp.receiveShadow = true; g.add(ramp);
  const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 14.2), expPlankMat);
  upperDeck.position.set(0, -0.05, 7.0); upperDeck.receiveShadow = true; g.add(upperDeck);

  for (const px of [-1.62, 1.62]) {
    const gPost = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.05, 8), expWoodMat);
    gPost.position.set(px, 1.5, 0.4); g.add(gPost);
  }
  const pSignCan = document.createElement('canvas'); pSignCan.width = 512; pSignCan.height = 112;
  const pCtx = pSignCan.getContext('2d');
  pCtx.fillStyle = '#0c2d3e'; pCtx.fillRect(0, 0, 512, 112);
  pCtx.strokeStyle = '#38bdf8'; pCtx.lineWidth = 6; pCtx.strokeRect(6, 6, 500, 100);
  pCtx.fillStyle = '#fef08a'; pCtx.font = 'bold 34px sans-serif'; pCtx.textAlign = 'center';
  pCtx.fillText('⚓ DERMAGA DANAU KABUT', 256, 56);
  pCtx.fillStyle = '#bae6fd'; pCtx.font = 'bold 18px sans-serif';
  pCtx.fillText('JALUR PEJALAN KAKI KE UJUNG DANAU', 256, 90);
  const pSignTex = new THREE.CanvasTexture(pSignCan); pSignTex.encoding = THREE.sRGBEncoding;
  const pSign = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.72, 0.12), new THREE.MeshBasicMaterial({ map: pSignTex }));
  pSign.position.set(0, 2.85, 0.4); g.add(pSign);
  const entLantern = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
  entLantern.position.set(-1.62, 2.95, 0.4); g.add(entLantern);

  // 2. Stepped Descent down Lakeside Bank (z = 14..21m)
  const stepCount = 7;
  for (let st = 0; st < stepCount; st++) {
    const t = (st + 1) / (stepCount + 1);
    const stepY = lowDockRelY * t;
    const stepZ = 14.0 + st * 1.0;
    const tread = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.20, 1.08), expPlankMat);
    tread.position.set(0, stepY - 0.05, stepZ + 0.5); tread.receiveShadow = true; g.add(tread);
  }

  // 3. Low Water Dock extending cleanly over open Danau Kabut water (z = 21..44m)
  const lowDeck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 23.0), expPlankMat);
  lowDeck.position.set(0, lowDockRelY - 0.05, 32.4); lowDeck.receiveShadow = true; g.add(lowDeck);
  const endPlatform = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.24, 6.4), expPlankMat);
  endPlatform.position.set(0, lowDockRelY - 0.04, 46.2); endPlatform.receiveShadow = true; g.add(endPlatform);

  // Sturdy Timber Pilings driven solidly down into shore & lakebed
  for (let pz = 2; pz <= 48; pz += 4.2) {
    const topY = pz < 14 ? 0.55 : (pz < 21 ? (lowDockRelY * ((pz - 14) / 7)) + 0.55 : lowDockRelY + 0.65);
    const colX = pz > 42 ? 2.45 : 1.66;
    for (const px of [-colX, colX]) {
      const hPil = topY + 5.6;
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, hPil, 8), expWoodMat);
      pil.position.set(px, topY - hPil * 0.5, pz); g.add(pil);
    }
  }
  // Open Side Guardrails (rails sit on sides only so center boardwalk is 100% open)
  for (const px of [-1.66, 1.66]) {
    const rUp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 13.6), expWoodMat);
    rUp.position.set(px, 0.45, 7.2); g.add(rUp);
    const rLow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 21.6), expWoodMat);
    rLow.position.set(px, lowDockRelY + 0.45, 32.2); g.add(rLow);
  }

  // Open-Sided Wooden Gazebo Shelter at Dock End
  for (const sx of [-2.1, 2.1]) for (const sz of [43.6, 48.8]) {
    const gp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.75, 8), expWoodMat);
    gp.position.set(sx, lowDockRelY + 1.38, sz); g.add(gp);
  }
  const gazRoof = new THREE.Mesh(new THREE.ConeGeometry(3.6, 1.38, 4), expRoofMat);
  gazRoof.position.set(0, lowDockRelY + 3.35, 46.2); gazRoof.rotation.y = Math.PI / 4; g.add(gazRoof);
  const dockCrate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.85), expWallDarkPlankMat);
  dockCrate.position.set(1.45, lowDockRelY + 0.36, 46.8); g.add(dockCrate);

  // Realistic Watertight Wooden Boat / Sampan Builder (solid outer+inner shell, raised floor & thwarts above waterline!)
  const createRealisticWoodenBoat = (hullScale = 1.0, boatTint = 0x45372c) => {
    const boatGrp = new THREE.Group();
    const boatHullMat = new THREE.MeshStandardMaterial({
      map: plankTex.map, normalMap: plankTex.normalMap,
      normalScale: new THREE.Vector2(1.3, 1.3),
      color: boatTint, roughness: 0.92, envMapIntensity: 0.05
    });
    const hullInnerMat = new THREE.MeshStandardMaterial({
      map: plankTex.map, normalMap: plankTex.normalMap,
      normalScale: new THREE.Vector2(1.2, 1.2),
      color: 0x31271f, roughness: 0.95, envMapIntensity: 0.04
    });
    const hullTrimMat = new THREE.MeshStandardMaterial({
      map: oakBarkTex.map, color: 0x241d17, roughness: 0.96, envMapIntensity: 0.04
    });

    const stations = 13;
    const rings = 9;
    const boatLen = 4.5 * hullScale;
    const boatBeam = 0.86 * hullScale;
    const hullDepth = 0.62 * hullScale;

    const buildHullLayer = (scaleW, offsetY, flipWinding) => {
      const posArr = [], uvArr = [], idxArr = [];
      for (let i = 0; i < stations; i++) {
        const u = i / (stations - 1);
        const zPos = (u - 0.5) * boatLen * (flipWinding ? 0.97 : 1.0);
        const taper = Math.pow(Math.sin(u * Math.PI), 0.58);
        const wHalf = Math.max(0.03, boatBeam * taper * scaleW);
        const sheerLift = Math.pow(Math.abs(u - 0.5) * 2.0, 2.2) * 0.24 * hullScale;
        const keelDip = (1 - Math.pow(Math.abs(u - 0.5) * 2.0, 2.4)) * 0.04 * hullScale;

        for (let j = 0; j < rings; j++) {
          const v = j / (rings - 1);
          const s = v * 2.0 - 1.0;
          const absS = Math.abs(s);
          const flare = Math.sin(absS * Math.PI * 0.5);
          const px = Math.sign(s) * wHalf * (0.28 + 0.72 * flare);
          const py = offsetY - keelDip + Math.pow(absS, 1.75) * hullDepth + sheerLift * (0.35 + 0.65 * absS);
          posArr.push(px, py, zPos);
          uvArr.push(u * 2.2, v);
        }
      }
      for (let i = 0; i < stations - 1; i++) {
        for (let j = 0; j < rings - 1; j++) {
          const a = i * rings + j;
          const b = a + rings;
          const c = a + 1;
          const d = b + 1;
          if (flipWinding) idxArr.push(a, b, c, b, d, c);
          else idxArr.push(a, c, b, b, c, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
      geo.setIndex(idxArr);
      geo.computeVertexNormals();
      return geo;
    };

    // Double-walled opaque hull (outer skin facing outward, inner skin facing inward — zero see-through faces!)
    boatGrp.add(new THREE.Mesh(buildHullLayer(1.0, 0, false), boatHullMat));
    boatGrp.add(new THREE.Mesh(buildHullLayer(0.93, 0.045 * hullScale, true), hullInnerMat));

    // Tapered solid bilge floor deck raised ABOVE lake surface so water never bleeds inside the hull
    const floorDeck = new THREE.Mesh(new THREE.CylinderGeometry(boatBeam * 0.62, boatBeam * 0.62, boatLen * 0.64, 10, 1, false), hullInnerMat);
    floorDeck.rotation.x = Math.PI / 2;
    floorDeck.scale.set(1.0, 1.0, 0.14);
    floorDeck.position.set(0, 0.14 * hullScale, 0);
    boatGrp.add(floorDeck);

    const floorBoard = new THREE.Mesh(new THREE.BoxGeometry(0.58 * hullScale, 0.05 * hullScale, boatLen * 0.60), expPlankMat);
    floorBoard.position.set(0, 0.21 * hullScale, 0);
    boatGrp.add(floorBoard);

    for (const rz of [-1.25, -0.55, 0.15, 0.85, 1.45]) {
      const zS = rz * hullScale;
      const uEst = Math.max(0.08, Math.min(0.92, zS / boatLen + 0.5));
      const tEst = Math.pow(Math.sin(uEst * Math.PI), 0.58);
      const rw = Math.max(0.32, boatBeam * 1.56 * tEst);
      const rib = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.055 * hullScale, 0.075 * hullScale), hullTrimMat);
      rib.position.set(0, 0.20 * hullScale, zS);
      boatGrp.add(rib);
    }

    for (const side of [-1, 1]) {
      const railCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.04, 0.72 * hullScale, -boatLen * 0.49),
        new THREE.Vector3(side * boatBeam * 0.86, 0.61 * hullScale, -boatLen * 0.24),
        new THREE.Vector3(side * boatBeam * 0.96, 0.58 * hullScale, 0),
        new THREE.Vector3(side * boatBeam * 0.86, 0.61 * hullScale, boatLen * 0.24),
        new THREE.Vector3(side * 0.04, 0.72 * hullScale, boatLen * 0.49)
      ]);
      const gunwale = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 14, 0.052 * hullScale, 6, false), hullTrimMat);
      boatGrp.add(gunwale);
    }
    for (const bz of [-1.15, 0.0, 1.15]) {
      const zB = bz * hullScale;
      const wSeat = bz === 0 ? boatBeam * 1.72 : boatBeam * 1.38;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(wSeat, 0.06 * hullScale, 0.30 * hullScale), expPlankMat);
      seat.position.set(0, 0.46 * hullScale, zB);
      boatGrp.add(seat);
    }

    for (const side of [-1, 1]) {
      const oarGrp = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * hullScale, 0.029 * hullScale, 2.35 * hullScale, 7), expPlankMat);
      shaft.rotation.x = Math.PI / 2;
      oarGrp.add(shaft);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16 * hullScale, 0.028 * hullScale, 0.68 * hullScale), hullTrimMat);
      blade.position.set(0, 0, 1.32 * hullScale);
      oarGrp.add(blade);
      oarGrp.position.set(side * 0.30 * hullScale, 0.51 * hullScale, -0.15 * hullScale);
      oarGrp.rotation.y = side * 0.06;
      boatGrp.add(oarGrp);
    }

    for (const pSign of [-1, 1]) {
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.10 * hullScale, 0.36 * hullScale, 0.16 * hullScale), hullTrimMat);
      stem.position.set(0, 0.78 * hullScale, pSign * boatLen * 0.475);
      stem.rotation.x = -pSign * 0.32;
      boatGrp.add(stem);
    }

    return boatGrp;
  };

  // Fleet of 5 moored realistic wooden boats lined neatly along both sides of the dock (floating with bottom raised above clipping plane!)
  const boatLineup = [
    { x: -3.25, z: 24.5, yaw: 0.08, sc: 0.96, tint: 0x42352b },
    { x: -3.40, z: 30.2, yaw: -0.06, sc: 1.04, tint: 0x4c3d31 },
    { x: -3.30, z: 36.2, yaw: 0.11, sc: 0.98, tint: 0x3b2f26 },
    { x: 3.32, z: 27.2, yaw: -0.09, sc: 1.00, tint: 0x47392e },
    { x: 3.38, z: 33.4, yaw: 0.05, sc: 1.06, tint: 0x524134 }
  ];
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x5c4f3d, roughness: 0.95 });
  g.updateMatrixWorld(true);
  boatLineup.forEach((cfg, idx) => {
    const boat = createRealisticWoodenBoat(cfg.sc, cfg.tint);
    // Position hull base slightly below water while internal bilge deck (y=+0.14..0.21) stays cleanly ABOVE LAKE_WATER_Y!
    const waterRelY = LAKE_WATER_Y - pierDeckY - 0.06;
    boat.position.set(cfg.x, waterRelY, cfg.z);
    boat.rotation.y = cfg.yaw;
    boat.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.025;
    g.add(boat);
    mooredBoats.push({ mesh: boat, baseY: waterRelY, phase: idx * 1.3 });

    const dockSideX = cfg.x < 0 ? -1.78 : 1.78;
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.65, 8), expWoodMat);
    bollard.position.set(dockSideX, lowDockRelY + 0.30, cfg.z - 1.5);
    g.add(bollard);
    const ropePts = [
      new THREE.Vector3(dockSideX, lowDockRelY + 0.42, cfg.z - 1.5),
      new THREE.Vector3((dockSideX + cfg.x) * 0.5, lowDockRelY - 0.12, cfg.z - 0.8),
      new THREE.Vector3(cfg.x, waterRelY + 0.62 * cfg.sc, cfg.z - 1.75 * cfg.sc)
    ];
    const ropeGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ropePts), 8, 0.024, 5, false);
    g.add(new THREE.Mesh(ropeGeo, ropeMat));

    // Register solid collision for boats so vehicles can't clip through them
    for (const bz of [-1.2, 0, 1.2]) {
      const bWorld = new THREE.Vector3(cfg.x, 0, cfg.z + bz).applyMatrix4(g.matrixWorld);
      addSolidObstacle(bWorld.x, bWorld.z, 0.85 * cfg.sc);
    }
  });

  const entLightPos = new THREE.Vector3(-1.4, 2.6, 0.8).applyMatrix4(g.matrixWorld);
  const dLightPos = new THREE.Vector3(0, lowDockRelY + 2.3, 46.2).applyMatrix4(g.matrixWorld);
  registerWarmLight(entLightPos.x, entLightPos.y, entLightPos.z, 0x38bdf8, 0.95, 22);
  registerWarmLight(dLightPos.x, dLightPos.y, dLightPos.z, 0xfdba74, 1.05, 18);

  const pushPierWall = (lx, lz, hx, hz, carOnly = false) => {
    const wp = new THREE.Vector3(lx, 0, lz).applyMatrix4(g.matrixWorld);
    registerWalkBox(wp.x, wp.z, pierAngle, hx, hz, null, true, carOnly);
  };
  pushPierWall(-1.82, 21.0, 0.14, 21.0, false);
  pushPierWall(1.82, 21.0, 0.14, 21.0, false);
  pushPierWall(-2.78, 46.2, 0.16, 3.2, false);
  pushPierWall(2.78, 46.2, 0.16, 3.2, false);
  pushPierWall(0, 49.5, 2.8, 0.18, false);
  pushPierWall(0, 0.25, 1.9, 0.35, true); // Keep vehicles off pedestrian boardwalk while player walks freely!

  // Add solid circle colliders for pier gate posts, rails & gazebo pilings so the car cannot drive through pier walls!
  for (let pz = 0.4; pz <= 42.0; pz += 2.2) {
    for (const px of [-1.82, 1.82]) {
      const wp = new THREE.Vector3(px, 0, pz).applyMatrix4(g.matrixWorld);
      addSolidObstacle(wp.x, wp.z, 0.40);
    }
  }
  for (let pz = 43.2; pz <= 49.4; pz += 2.0) {
    for (const px of [-2.72, 2.72]) {
      const wp = new THREE.Vector3(px, 0, pz).applyMatrix4(g.matrixWorld);
      addSolidObstacle(wp.x, wp.z, 0.42);
    }
  }
  for (const px of [-2.0, -0.7, 0.7, 2.0]) {
    const wp = new THREE.Vector3(px, 0, 49.5).applyMatrix4(g.matrixWorld);
    addSolidObstacle(wp.x, wp.z, 0.45);
  }

  pierDeckRef = { x: startX, z: startZ, y: pierDeckY, lowY: LAKE_WATER_Y + 0.56, cosR: Math.cos(pierAngle), sinR: Math.sin(pierAngle) };

  const dHide = expPt(g, 1.25, lowDockRelY, 46.6);
  HIDING_SPOTS.push({ x: dHide.x, z: dHide.z, r: 2.1, label: 'Balik Peti Gazebo Dermaga' });
  addNoiseTrap(g, 0.2, 8.5, false);
  addNoiseTrap(g, -0.2, 31.5, false);

  pierCandidates.push(expPt(g, -0.6, lowDockRelY + 0.09, 46.8));
  pierCandidates.push(expPt(g, 0.3, lowDockRelY + 0.09, 44.2));
  pierCandidates.push(expPt(g, -0.2, lowDockRelY + 0.09, 35.5));

  exploreZones.push({ id: 'pier', name: a.name, group: g, x: dHide.x, y: LAKE_WATER_Y + 0.56, z: dHide.z, radius: 46, patPts: [expPt(g, 0, 0, 4.0), expPt(g, 0, lowDockRelY, 26), expPt(g, -0.2, lowDockRelY, 44)] });
}

// --- ZONA 4: MOBIL RAKA TERBENGKALAI DI HUTAN PINUS (t = 0.905) ---
export let rakaItemSpot = null;
{
  const a = EXPLORE_ANCHORS.rakaCar;
  const g = new THREE.Group();
  g.position.set(a.x, a.y - 0.18, a.z);
  g.rotation.y = a.heading + 0.35;
  worldGroup.add(g);
  addDirtTrailToAnchor(g, a);

  const clear = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), expDirtMat);
  clear.rotation.x = -Math.PI / 2; clear.position.y = 0.02; g.add(clear);

  const rWheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.24, 14);
  rWheelGeo.rotateZ(Math.PI / 2);
  const rTireMat = new THREE.MeshStandardMaterial({ color: 0x16181a, roughness: 0.92 });
  const rRimGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.26, 10);
  rRimGeo.rotateZ(Math.PI / 2);
  const rRimMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.8 });
  const rGlassMat = new THREE.MeshStandardMaterial({ color: 0x0f2538, roughness: 0.08, metalness: 0.85, emissive: 0x071522, emissiveIntensity: 0.35, envMapIntensity: 0.6 });
  const rCarBody = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.62, 4.22), new THREE.MeshStandardMaterial({ color: 0x3b4856, roughness: 0.55, metalness: 0.45 }));
  rCarBody.position.set(0, 0.56, 0); rCarBody.rotation.z = 0.06; g.add(rCarBody);
  const rGlassCab = new THREE.Mesh(new THREE.BoxGeometry(1.60, 0.50, 2.02), rGlassMat);
  rGlassCab.position.set(0, 1.08, -0.15); rGlassCab.rotation.z = 0.06; g.add(rGlassCab);
  const rRoof = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.09, 1.88), new THREE.MeshStandardMaterial({ color: 0x3b4856, roughness: 0.55, metalness: 0.45 }));
  rRoof.position.set(-0.02, 1.36, -0.15); rRoof.rotation.z = 0.06; g.add(rRoof);
  const rWind = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.58, 0.07), rGlassMat);
  rWind.position.set(-0.01, 1.06, -1.24); rWind.rotation.x = -0.66; rWind.rotation.z = 0.06; g.add(rWind);
  const rRearG = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.54, 0.07), rGlassMat);
  rRearG.position.set(-0.01, 1.06, 0.94); rRearG.rotation.x = 0.60; rRearG.rotation.z = 0.06; g.add(rRearG);
  [[-0.90, -1.32], [0.90, -1.32], [-0.90, 1.32], [0.90, 1.32]].forEach(([wx, wz]) => {
    const wMesh = new THREE.Mesh(rWheelGeo, rTireMat);
    wMesh.position.set(wx, 0.35, wz); g.add(wMesh);
    const rmMesh = new THREE.Mesh(rRimGeo, rRimMat);
    rmMesh.position.set(wx, 0.35, wz); g.add(rmMesh);
  });
  // Open driver door swung out
  const rDoor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 1.15), new THREE.MeshStandardMaterial({ color: 0x3b4856, roughness: 0.55 }));
  rDoor.position.set(-1.35, 0.68, 0.25); rDoor.rotation.y = 0.85; g.add(rDoor);

  // Blinking amber hazard markers + eerie glow
  const hazMatA = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const hazMatB = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  rakaHazardMats = [hazMatA, hazMatB];
  for (const sx of [-0.72, 0.72]) {
    const fHaz = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.10), hazMatA);
    fHaz.position.set(sx, 0.62, -2.12); g.add(fHaz);
    const bHaz = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.10), hazMatB);
    bHaz.position.set(sx, 0.66, 2.12); g.add(bHaz);
  }
  g.updateMatrixWorld(true);
  const hazPos = new THREE.Vector3(-1.5, 1.2, 0).applyMatrix4(g.matrixWorld);
  const hazLightSrc = registerWarmLight(hazPos.x, hazPos.y, hazPos.z, 0xf59e0b, 1.2, 16);
  rakaHazardMats.push(hazLightSrc);

  addHidingBush(g, 4.8, -3.6, 'Semak Pinus Belakang Mobil Raka');
  addHidingBush(g, -5.2, 3.8, 'Semak Pinus Tepi Jalan');
  addNoiseTrap(g, -2.4, -2.8, false);

  const cp = expPt(g, 0, 0, 0);
  registerWalkBox(cp.x, cp.z, a.heading + 0.35, 1.05, 2.2);
  rakaItemSpot = expPt(g, -2.45, 0.04, 0.15);

  exploreZones.push({ id: 'rakaCar', name: a.name, group: g, x: a.x, y: a.y, z: a.z, radius: 28, patPts: [expPt(g, -6, 0, -5), expPt(g, 6, 0, 4), expPt(g, -5, 0, 6)] });
}

// --- 3 ADDITIONAL CENTRAL INHABITED VILLAGES ALONG CENTER BRANCH ROADS ---
export const villageCampFires = [];
export function addCampfireProp(parentGroup, lx, lz) {
  const cf = new THREE.Group();
  cf.position.set(lx, 0, lz);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), expStoneWellMat);
    st.position.set(Math.cos(ang) * 0.52, 0.10, Math.sin(ang) * 0.52);
    cf.add(st);
  }
  for (let i = 0; i < 3; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.85, 7), expWoodMat);
    log.position.y = 0.14; log.rotation.z = Math.PI / 2; log.rotation.y = (i * Math.PI) / 3;
    cf.add(log);
  }
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff8c1a, transparent: true, opacity: 0.92 });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.62, 7), flameMat);
  flame.position.y = 0.38; cf.add(flame);
  parentGroup.add(cf);
  parentGroup.updateMatrixWorld(true);
  const firePos = new THREE.Vector3(0, 0.95, 0).applyMatrix4(cf.matrixWorld);
  const fireLightSrc = registerWarmLight(firePos.x, firePos.y, firePos.z, 0xff7b1c, 1.35, 22);
  villageCampFires.push({ flame, light: fireLightSrc, phase: lx * 0.3 + lz * 0.7 });
  return cf;
}

// 3D Raka Character inside Warung porch (revealed during True Ending Dawn Cutscene!)
export let rakaEndNpc = null;
{
  const rg = new THREE.Group();
  rg.position.set(0.15, 0.08, 2.35);
  rg.rotation.y = -Math.PI / 2;
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.78 });
  const jeansMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.90 });
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.78, 10), jeansMat);
  legs.position.y = 0.39; rg.add(legs);
  const rChest = new THREE.Group(); rChest.position.y = 1.05;
  rChest.add(new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.17, 0.56, 10), jacketMat));
  const rSh = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), jacketMat);
  rSh.scale.set(1.2, 0.5, 0.75); rSh.position.y = 0.22; rChest.add(rSh);
  rg.add(rChest);
  const rNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.13, 8), new THREE.MeshStandardMaterial({ color: 0x8d6245, roughness: 0.82 }));
  rNeck.position.y = 1.37; rg.add(rNeck);
  const rHead = new THREE.Group(); rHead.position.set(0, 1.53, 0.02);
  const rFace = new THREE.Mesh(new THREE.SphereGeometry(0.148, 14, 12), new THREE.MeshStandardMaterial({ map: createMbahFaceTexture(), roughness: 0.78 }));
  rFace.scale.set(0.92, 1.06, 0.94); rFace.rotation.y = -Math.PI / 2; rHead.add(rFace);
  const rHair = new THREE.Mesh(new THREE.SphereGeometry(0.153, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.54), new THREE.MeshStandardMaterial({ color: 0x171412, roughness: 0.92 }));
  rHair.position.set(0, 0.02, -0.02); rHair.rotation.x = -0.18; rHead.add(rHair);
  rg.add(rHead);
  rg.visible = false;
  warungGroup.add(rg);
  rakaEndNpc = { group: rg, head: rHead, chest: rChest };
}

export const colonialHouses = [];
export const colonialDoors = [];
export const colonialProps = [];

export function makeColonialTileTex() {
  // Classic Indo-Dutch octagonal aged cream terrazzo tile with black diamond cabochons & muted terracotta border
  const sz = 512, c = document.createElement('canvas'); c.width = sz; c.height = sz;
  const ctx = c.getContext('2d');
  const n = 8, step = sz / n;
  // Base grout & aged cream octagonal field
  ctx.fillStyle = '#312e28';
  ctx.fillRect(0, 0, sz, sz);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const idx = y * n + x;
      const isBorder = x === 0 || x === n - 1 || y === 0 || y === n - 1;
      const isTerracotta = (x === 1 || x === n - 2) && (y >= 1 && y <= n - 2) || (y === 1 || y === n - 2) && (x >= 1 && x <= n - 2);
      const chipped = hash2D(idx, 11) < 0.08;
      let fill = '#a4987e';
      if (isBorder) fill = '#343839';
      else if (isTerracotta) fill = '#6d3928';
      else if (chipped) fill = '#7d725c';
      else fill = (idx % 3 === 0) ? '#9e9278' : '#aba086';

      const px = x * step, py = y * step;
      const chamfer = isBorder || isTerracotta ? 2 : 10;
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(px + chamfer, py + 1.5);
      ctx.lineTo(px + step - chamfer, py + 1.5);
      ctx.lineTo(px + step - 1.5, py + chamfer);
      ctx.lineTo(px + step - 1.5, py + step - chamfer);
      ctx.lineTo(px + step - chamfer, py + step - 1.5);
      ctx.lineTo(px + chamfer, py + step - 1.5);
      ctx.lineTo(px + 1.5, py + step - chamfer);
      ctx.lineTo(px + 1.5, py + chamfer);
      ctx.closePath();
      ctx.fill();

      // Fine terrazzo stone speckles
      for (let sp = 0; sp < 10; sp++) {
        const sx = px + 6 + hash2D(idx * 17 + sp, 3) * (step - 12);
        const sy = py + 6 + hash2D(idx * 23 + sp, 7) * (step - 12);
        ctx.fillStyle = sp % 2 === 0 ? 'rgba(30,28,24,0.22)' : 'rgba(225,216,195,0.16)';
        ctx.fillRect(sx, sy, 2.2, 2.2);
      }

      if (hash2D(idx, 23) < 0.25) {
        ctx.strokeStyle = 'rgba(20,18,14,0.42)'; ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(px + hash2D(idx, 3) * step, py + 2);
        ctx.lineTo(px + hash2D(idx, 5) * step, py + step * 0.6);
        ctx.stroke();
      }
    }
  }
  // Classic dark charcoal-green corner diamond inserts between inner octagonal cream tiles
  ctx.fillStyle = '#1b211e';
  for (let y = 2; y <= n - 2; y++) {
    for (let x = 2; x <= n - 2; x++) {
      const cx = x * step, cy = y * step, d = 9.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy - d);
      ctx.lineTo(cx + d, cy);
      ctx.lineTo(cx, cy + d);
      ctx.lineTo(cx - d, cy);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Soft aged dirt wash (radial gradients, no hard dots)
  for (let i = 0; i < 24; i++) {
    const gx = (i * 73) % sz, gy = (i * 137) % sz, rad = 18 + (i % 18);
    const rg = ctx.createRadialGradient(gx, gy, 1, gx, gy, rad);
    rg.addColorStop(0, i % 2 === 0 ? 'rgba(18,16,13,0.16)' : 'rgba(56,48,36,0.12)');
    rg.addColorStop(1, 'rgba(18,16,13,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(gx, gy, rad, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(5, 5); tex.anisotropy = maxAniso;
  return tex;
}

function makeHeritageTileTex(variant: 'mandor-slate-border' | 'mandor-slate-tile' | 'star-greek-key' | 'ochre-carpet' | 'plain-cement') {
  const sz = variant === 'mandor-slate-border' || variant === 'ochre-carpet' ? 1024 : 512;
  const c = document.createElement('canvas'); c.width = sz; c.height = sz;
  const ctx = c.getContext('2d')!;
  const addSoftDirt = (count: number, maxAlpha = 0.16, includeDust = false) => {
    const scale = sz / 512;
    for (let i = 0; i < count; i++) {
      const gx = (i * 89 + 23) % sz, gy = (i * 151 + 41) % sz;
      const rad = scale * (includeDust ? (38 + (i % 5) * 26) : (22 + (i % 24)));
      const rg = ctx.createRadialGradient(gx, gy, 0, gx, gy, rad);
      const isAshDust = includeDust && (i % 3 !== 0);
      if (isAshDust) {
        rg.addColorStop(0, `rgba(92,86,74,${maxAlpha * 0.85})`);
        rg.addColorStop(0.45, `rgba(78,72,62,${maxAlpha * 0.42})`);
        rg.addColorStop(1, 'rgba(78,72,62,0)');
      } else {
        rg.addColorStop(0, `rgba(18,16,13,${maxAlpha})`);
        rg.addColorStop(0.5, `rgba(24,21,17,${maxAlpha * 0.45})`);
        rg.addColorStop(1, 'rgba(18,16,13,0)');
      }
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(gx, gy, rad, 0, Math.PI * 2); ctx.fill();
    }
    if (includeDust) {
      // Soft feathered perimeter damp/grime vignette from room walls + faint blurry floor dust clouds
      const edgeW = sz * 0.14;
      for (const [x0, y0, x1, y1] of [[0, 0, edgeW, 0], [sz, 0, sz - edgeW, 0], [0, 0, 0, edgeW], [0, sz, 0, sz - edgeW]]) {
        const lg = ctx.createLinearGradient(x0, y0, x1, y1);
        lg.addColorStop(0, 'rgba(16,15,12,0.38)');
        lg.addColorStop(0.5, 'rgba(28,26,21,0.16)');
        lg.addColorStop(1, 'rgba(28,26,21,0)');
        ctx.fillStyle = lg;
        ctx.fillRect(0, 0, sz, sz);
      }
      for (let d = 0; d < 16; d++) {
        const dx = ((d * 193 + 57) % (sz - 80)) + 40;
        const dy = ((d * 271 + 83) % (sz - 80)) + 40;
        const rx = sz * (0.09 + (d % 4) * 0.045);
        const rg = ctx.createRadialGradient(dx, dy, 0, dx, dy, rx);
        rg.addColorStop(0, 'rgba(96,90,78,0.18)');
        rg.addColorStop(0.55, 'rgba(74,69,59,0.08)');
        rg.addColorStop(1, 'rgba(74,69,59,0)');
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(dx, dy, rx, 0, Math.PI * 2); ctx.fill();
      }
    }
  };

  if (variant === 'mandor-slate-border' || variant === 'mandor-slate-tile') {
    const cols = variant === 'mandor-slate-border' ? 24 : 10;
    const step = sz / cols;
    ctx.fillStyle = '#444748'; ctx.fillRect(0, 0, sz, sz);
    for (let y = 0; y < cols; y++) {
      for (let x = 0; x < cols; x++) {
        const v = ((x * 13 + y * 29) % 5) - 2;
        const moss = ((x * 7 + y * 11) % 7) - 3;
        ctx.fillStyle = `rgb(${50 + v * 3 + moss}, ${53 + v * 3 + moss}, ${55 + v * 3})`;
        ctx.fillRect(x * step + 1.5, y * step + 1.5, step - 3, step - 3);
      }
    }
    if (variant === 'mandor-slate-border') {
      const m = step * 1.55, bw = 28;
      ctx.fillStyle = '#736d5e';
      ctx.fillRect(m, m, sz - m * 2, bw);
      ctx.fillRect(m, sz - m - bw, sz - m * 2, bw);
      ctx.fillRect(m, m, bw, sz - m * 2);
      ctx.fillRect(sz - m - bw, m, bw, sz - m * 2);
      ctx.strokeStyle = '#2d3032'; ctx.lineWidth = 2.5;
      ctx.strokeRect(m + 2, m + 2, sz - m * 2 - 4, sz - m * 2 - 4);
      ctx.strokeRect(m + bw - 2, m + bw - 2, sz - (m + bw) * 2 + 4, sz - (m + bw) * 2 + 4);
      // Fine Javanese filigree scroll motif along per-room border band
      ctx.fillStyle = '#292c2e';
      const drawFlourish = (fx: number, fy: number) => {
        ctx.beginPath(); ctx.arc(fx, fy, 4.8, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(fx - 7.5, fy, 2.8, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(fx + 7.5, fy, 2.8, 0, Math.PI * 2); ctx.fill();
      };
      for (let t = m + 20; t < sz - m - 16; t += 24) {
        drawFlourish(t, m + bw * 0.5);
        drawFlourish(t, sz - m - bw * 0.5);
        drawFlourish(m + bw * 0.5, t);
        drawFlourish(sz - m - bw * 0.5, t);
      }
    }
    addSoftDirt(52, 0.24, true);
  } else if (variant === 'star-greek-key') {
    const n = 6, step = sz / n;
    ctx.fillStyle = '#474036'; ctx.fillRect(0, 0, sz, sz);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const px = x * step + 1.5, py = y * step + 1.5, tw = step - 3;
        const v = ((x * 17 + y * 23) % 5) - 2;
        ctx.fillStyle = `rgb(${116 + v * 4}, ${106 + v * 4}, ${88 + v * 3})`;
        ctx.fillRect(px, py, tw, tw);
        if (x === 0 || x === n - 1) {
          ctx.fillStyle = '#6c2f2a'; ctx.fillRect(px + tw * 0.18, py + 2, tw * 0.24, tw - 4);
          ctx.fillStyle = '#2c2f33'; ctx.fillRect(px + tw * 0.58, py + 2, tw * 0.24, tw - 4);
          ctx.fillStyle = '#6c2f2a'; ctx.fillRect(px + tw * 0.18, py + tw * 0.42, tw * 0.64, tw * 0.16);
        } else if (x === 2 || x === 3) {
          const cx = px + tw * 0.5, cy = py + tw * 0.5, rOut = tw * 0.38, rIn = tw * 0.13;
          for (let p = 0; p < 8; p++) {
            const ang = (p * Math.PI) / 4;
            ctx.fillStyle = p % 2 === 0 ? '#692d29' : '#292d31';
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(ang - 0.24) * rIn * 1.4, cy + Math.sin(ang - 0.24) * rIn * 1.4);
            ctx.lineTo(cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut);
            ctx.lineTo(cx + Math.cos(ang + 0.24) * rIn * 1.4, cy + Math.sin(ang + 0.24) * rIn * 1.4);
            ctx.closePath(); ctx.fill();
          }
        }
      }
    }
    addSoftDirt(24, 0.15);
  } else if (variant === 'ochre-carpet') {
    const cols = 22, step = sz / cols;
    ctx.fillStyle = '#4e4226'; ctx.fillRect(0, 0, sz, sz);
    for (let y = 0; y < cols; y++) {
      for (let x = 0; x < cols; x++) {
        const px = x * step + 1.5, py = y * step + 1.5, tw = step - 3;
        const inRug = x >= 6 && x <= 15 && y >= 5 && y <= 16;
        const isBorder = inRug && (x === 6 || x === 15 || y === 5 || y === 16);
        const v = ((x * 11 + y * 19) % 5) - 2;
        if (!inRug) {
          ctx.fillStyle = `rgb(${116 + v * 3}, ${97 + v * 3}, ${52 + v * 2})`;
          ctx.fillRect(px, py, tw, tw);
        } else if (isBorder) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#2b323b' : '#6c4932';
          ctx.fillRect(px, py, tw, tw);
          ctx.fillStyle = '#7e6a42'; ctx.fillRect(px + tw * 0.28, py + tw * 0.28, tw * 0.44, tw * 0.44);
        } else {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#2b333e' : '#6d4e39';
          ctx.fillRect(px, py, tw, tw);
          ctx.fillStyle = '#7e6945';
          const cx = px + tw * 0.5, cy = py + tw * 0.5, d = tw * 0.26;
          ctx.beginPath(); ctx.moveTo(cx, cy - d); ctx.lineTo(cx + d, cy); ctx.lineTo(cx, cy + d); ctx.lineTo(cx - d, cy); ctx.closePath(); ctx.fill();
        }
      }
    }
    addSoftDirt(32, 0.16);
  } else {
    const n = 10, step = sz / n;
    ctx.fillStyle = '#363935'; ctx.fillRect(0, 0, sz, sz);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const v = ((x * 19 + y * 31) % 7) - 3;
        ctx.fillStyle = `rgb(${75 + v * 2}, ${79 + v * 2}, ${74 + v * 2})`;
        ctx.fillRect(x * step + 1.5, y * step + 1.5, step - 3, step - 3);
      }
    }
    addSoftDirt(32, 0.20);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  if (variant === 'mandor-slate-border' || variant === 'ochre-carpet') {
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  } else {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const rep = variant === 'star-greek-key' ? 4.5 : 3.5;
    tex.repeat.set(rep, rep);
  }
  tex.anisotropy = maxAniso;
  return tex;
}

export function makeColonialStuccoTex(interior = false) {
  const sz = 512;
  const c = document.createElement('canvas'); c.width = sz; c.height = sz;
  const ctx = c.getContext('2d');
  // Aged damp dull-white plaster base (non-glare horror patina)
  ctx.fillStyle = interior ? '#7b766b' : '#999488';
  ctx.fillRect(0, 0, sz, sz);

  // Subtle thin blurred grime smudges & soft damp patches (no oversized circular blobs)
  for (let i = 0; i < 56; i++) {
    const px = hash2D(i * 11, 3) * sz;
    const py = hash2D(i * 17, 7) * sz;
    const rad = 16 + hash2D(i * 19, 2) * 32;
    const grd = ctx.createRadialGradient(px, py, 1, px, py, rad);
    const alpha = interior ? 0.11 : 0.08;
    const col = i % 4 === 0 ? `rgba(28, 36, 22, ${alpha})` : i % 3 === 0 ? `rgba(34, 30, 24, ${alpha})` : `rgba(68, 62, 52, ${alpha * 0.85})`;
    grd.addColorStop(0, col);
    grd.addColorStop(1, 'rgba(50, 46, 38, 0)');
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
  }

  // Heavy top-eave & bottom-skirt water-stain gradients
  const topGrd = ctx.createLinearGradient(0, 0, 0, sz * 0.28);
  topGrd.addColorStop(0, interior ? 'rgba(18,16,13,0.48)' : 'rgba(26,24,20,0.36)');
  topGrd.addColorStop(1, 'rgba(26,24,20,0)');
  ctx.fillStyle = topGrd; ctx.fillRect(0, 0, sz, sz * 0.28);

  const botGrd = ctx.createLinearGradient(0, sz * 0.66, 0, sz);
  botGrd.addColorStop(0, 'rgba(24,22,18,0)');
  botGrd.addColorStop(1, interior ? 'rgba(16,18,14,0.56)' : 'rgba(24,24,19,0.44)');
  ctx.fillStyle = botGrd; ctx.fillRect(0, sz * 0.66, sz, sz * 0.34);

  // Vertical rain-seepage & grime drip streaks
  for (let s = 0; s < 14; s++) {
    const sx = 24 + hash2D(s * 29, 5) * (sz - 48);
    const len = 70 + hash2D(s * 31, 4) * 140;
    const grd = ctx.createLinearGradient(sx, 0, sx, len);
    grd.addColorStop(0, 'rgba(22,20,16,0.28)');
    grd.addColorStop(1, 'rgba(22,20,16,0)');
    ctx.fillStyle = grd; ctx.fillRect(sx - 6, 0, 12, len);
  }

  // Fine weathered plaster cracks
  for (let cIdx = 0; cIdx < 7; cIdx++) {
    let cx = 36 + hash2D(cIdx * 41, 2) * (sz - 72);
    let cy = 36 + hash2D(cIdx * 43, 8) * (sz - 72);
    ctx.strokeStyle = 'rgba(24,22,18,0.48)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(cx, cy);
    for (let st = 0; st < 5; st++) {
      cx += (hash2D(cIdx * 10 + st, 3) - 0.45) * 28;
      cy += (hash2D(cIdx * 10 + st, 9) - 0.20) * 32;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(c);
  map.encoding = THREE.sRGBEncoding; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = maxAniso;
  return { map };
}

export function makeColonialRoofTileTex() {
  const sz = 512, c = document.createElement('canvas'); c.width = sz; c.height = sz;
  const ctx = c.getContext('2d');
  const hBuf = new Float32Array(sz * sz);
  const rows = 14, cols = 12, rw = sz / cols, rh = sz / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const idx = r * cols + col;
      const v = hash2D(idx, 19);
      const dark = v < 0.22;
      const rr = Math.round(dark ? 62 + v * 45 : 108 + v * 36);
      const gg = Math.round(dark ? 36 + v * 25 : 54 + v * 20);
      const bb = Math.round(dark ? 28 + v * 18 : 40 + v * 15);
      ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
      ctx.fillRect(col * rw, r * rh, rw + 1, rh + 1);
      ctx.fillStyle = 'rgba(18,12,9,0.48)';
      ctx.fillRect(col * rw, (r + 1) * rh - 5, rw + 1, 5);
      ctx.fillRect((col + 1) * rw - 3, r * rh, 3, rh + 1);
      for (let yy = Math.floor(r * rh); yy < Math.min(sz, Math.ceil((r + 1) * rh)); yy++) {
        for (let xx = Math.floor(col * rw); xx < Math.min(sz, Math.ceil((col + 1) * rw)); xx++) {
          const u = (xx - col * rw) / rw, vv = (yy - r * rh) / rh;
          hBuf[yy * sz + xx] = 0.35 + Math.sin(u * Math.PI) * 0.42 + (1 - vv) * 0.22;
        }
      }
    }
  }
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(16,22,13,0.34)' : 'rgba(14,11,9,0.28)';
    ctx.beginPath(); ctx.arc((i * 89) % sz, (i * 131) % sz, 10 + (i % 18), 0, Math.PI * 2); ctx.fill();
  }
  const map = new THREE.CanvasTexture(c);
  map.encoding = THREE.sRGBEncoding; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(4, 4); map.anisotropy = maxAniso;
  const normalMap = createNormalFromHeight(hBuf, sz, sz, 3.0);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping; normalMap.repeat.set(4, 4); normalMap.anisotropy = maxAniso;
  return { map, normalMap };
}

export function makeColonialDoorTex() {
  const sz = 256, c = document.createElement('canvas'); c.width = sz; c.height = sz;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3b271a'; ctx.fillRect(0, 0, sz, sz);
  for (let y = 0; y < sz; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(20,12,7,0.28)' : 'rgba(72,48,32,0.18)';
    ctx.fillRect(0, y, sz, 2);
  }
  // 4 inset Victorian colonial door panels + molded trim
  ctx.strokeStyle = '#1b110b'; ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, sz - 16, sz - 16);
  for (const [px, py, pw, ph] of [[24, 24, 92, 92], [140, 24, 92, 92], [24, 140, 92, 92], [140, 140, 92, 92]]) {
    ctx.fillStyle = '#2d1c12'; ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = '#573b27'; ctx.lineWidth = 4; ctx.strokeRect(px, py, pw, ph);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding; tex.anisotropy = maxAniso;
  return tex;
}

const colStuccoExtTex = makeColonialStuccoTex(false);
const colStuccoIntTex = makeColonialStuccoTex(true);
const colRoofTex = makeColonialRoofTileTex();
export const colonialTileMat = new THREE.MeshStandardMaterial({ map: makeColonialTileTex(), roughness: 0.88, metalness: 0.03, envMapIntensity: 0.02 });
export const mandorBorderTileMat = new THREE.MeshStandardMaterial({ map: makeHeritageTileTex('mandor-slate-border'), roughness: 0.90, metalness: 0.02, envMapIntensity: 0.01 });
export const mandorSlateTileMat = new THREE.MeshStandardMaterial({ map: makeHeritageTileTex('mandor-slate-tile'), roughness: 0.90, metalness: 0.02, envMapIntensity: 0.01 });
export const starTileMat = new THREE.MeshStandardMaterial({ map: makeHeritageTileTex('star-greek-key'), roughness: 0.90, metalness: 0.02, envMapIntensity: 0.01 });
export const ochreCarpetTileMat = new THREE.MeshStandardMaterial({ map: makeHeritageTileTex('ochre-carpet'), roughness: 0.90, metalness: 0.02, envMapIntensity: 0.01 });
export const colonialRoofMat = new THREE.MeshStandardMaterial({ map: colRoofTex.map, normalMap: colRoofTex.normalMap, normalScale: new THREE.Vector2(0.45, 0.45), roughness: 0.92, metalness: 0.03, envMapIntensity: 0.02 });
export const colonialPlasterMat = new THREE.MeshStandardMaterial({ map: colStuccoExtTex.map, roughness: 0.95, envMapIntensity: 0.02 });
export const colonialIntMat = new THREE.MeshStandardMaterial({ map: colStuccoIntTex.map, roughness: 0.96, envMapIntensity: 0.02 });
export const colonialTrimMat = new THREE.MeshStandardMaterial({ map: colStuccoExtTex.map, color: 0x8c877c, roughness: 0.95, envMapIntensity: 0.01 });
export const colonialDoorMat = new THREE.MeshStandardMaterial({ map: makeColonialDoorTex(), roughness: 0.88, metalness: 0.06, envMapIntensity: 0.02 });
export const colonialShutterMat = new THREE.MeshStandardMaterial({
  map: plankTex.map, normalMap: plankTex.normalMap, normalScale: new THREE.Vector2(1.0, 1.0),
  color: 0x3b2c20, roughness: 0.94, envMapIntensity: 0.01
});
export const colonialGlassDarkMat = new THREE.MeshStandardMaterial({ color: 0x0b1014, roughness: 0.78, metalness: 0.10, envMapIntensity: 0.01 });
export const colonialHandleMat = new THREE.MeshStandardMaterial({ color: 0x8a6d36, metalness: 0.30, roughness: 0.65, envMapIntensity: 0.02 });
const colDoorHandleGeo = new THREE.SphereGeometry(0.055, 8, 8);
const colChairSeatGeo = new THREE.BoxGeometry(0.50, 0.06, 0.50);
const colChairBackGeo = new THREE.BoxGeometry(0.50, 0.44, 0.06);
const colChairLegGeo = new THREE.BoxGeometry(0.05, 0.44, 0.05);
const colCrateGeo = new THREE.BoxGeometry(0.54, 0.46, 0.54);
const colPailGeo = new THREE.CylinderGeometry(0.20, 0.20, 0.48, 12);
const colBushGeo = new THREE.DodecahedronGeometry(0.68, 0);

// Weathered, damp & grime-stained Cardboard Carton + Wooden Slatted Crate textures
const makeCardboardTex = () => {
  const sz = 256, c = document.createElement('canvas'); c.width = sz; c.height = sz;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3f3021'; ctx.fillRect(0, 0, sz, sz);
  for (let y = 0; y < sz; y += 4) {
    ctx.fillStyle = (y % 8 === 0) ? 'rgba(0,0,0,0.18)' : 'rgba(210,185,150,0.04)';
    ctx.fillRect(0, y, sz, 2);
  }
  // Thin subtle damp stains & edge dirt
  for (let i = 0; i < 20; i++) {
    const px = hash2D(i * 13, 4) * sz, py = hash2D(i * 17, 9) * sz;
    const rad = 12 + hash2D(i * 7, 2) * 16;
    const g = ctx.createRadialGradient(px, py, 1, px, py, rad);
    g.addColorStop(0, 'rgba(20, 15, 10, 0.16)');
    g.addColorStop(1, 'rgba(20, 15, 10, 0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#1e160e'; ctx.fillRect(0, 42, sz, 3);
  ctx.fillStyle = '#5a4630'; ctx.fillRect(108, 0, 40, sz);
  ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(108, 0, 2, sz);
  ctx.fillStyle = '#8b8272'; ctx.fillRect(26, 150, 74, 46);
  ctx.fillStyle = '#1e293b'; ctx.fillRect(34, 158, 52, 4); ctx.fillRect(34, 168, 38, 4);
  for (let b = 0; b < 9; b++) ctx.fillRect(34 + b * 6, 178, (b % 2 === 0 ? 3 : 2), 12);
  ctx.strokeStyle = 'rgba(120,24,24,0.62)'; ctx.lineWidth = 3; ctx.strokeRect(162, 160, 70, 32);
  ctx.fillStyle = 'rgba(120,24,24,0.72)'; ctx.font = 'bold 13px monospace'; ctx.fillText('FRAGILE', 169, 181);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
};
const makeWoodCrateTex = () => {
  const sz = 256, c = document.createElement('canvas'); c.width = sz; c.height = sz;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#251c14'; ctx.fillRect(0, 0, sz, sz);
  for (let p = 0; p < 5; p++) {
    const y = p * 51;
    ctx.fillStyle = p % 2 === 0 ? '#2f2419' : '#261d14';
    ctx.fillRect(0, y + 2, sz, 47);
    ctx.fillStyle = '#140f0a'; ctx.fillRect(0, y, sz, 3);
  }
  ctx.strokeStyle = '#382b1e'; ctx.lineWidth = 22; ctx.strokeRect(11, 11, sz - 22, sz - 22);
  ctx.beginPath(); ctx.moveTo(16, 16); ctx.lineTo(sz - 16, sz - 16); ctx.stroke();
  for (let i = 0; i < 22; i++) {
    const px = hash2D(i * 19, 5) * sz, py = hash2D(i * 23, 8) * sz;
    const rad = 12 + (i % 10);
    const g = ctx.createRadialGradient(px, py, 1, px, py, rad);
    g.addColorStop(0, i % 3 === 0 ? 'rgba(18,24,14,0.16)' : 'rgba(12,10,8,0.18)');
    g.addColorStop(1, 'rgba(12,10,8,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#151210';
  for (const [nx, ny] of [[14, 14], [sz - 14, 14], [14, sz - 14], [sz - 14, sz - 14]]) {
    ctx.beginPath(); ctx.arc(nx, ny, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(155,147,128,0.34)'; ctx.font = 'bold 18px monospace'; ctx.fillText('GUDANG 1928', 68, 134);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
};
export const cardboardBoxMat = new THREE.MeshStandardMaterial({ map: makeCardboardTex(), color: 0x8f887d, roughness: 0.96, envMapIntensity: 0.02 });
export const woodCrateMat = new THREE.MeshStandardMaterial({ map: makeWoodCrateTex(), color: 0x867e72, roughness: 0.96, envMapIntensity: 0.02 });

export const glbSharedItemAssets: {
  keyTemplate: any;
  lanternHeroTemplate: any;
  lanternMiniTemplate: any;
  crowbarTemplate: any;
  onCrowbarReady: ((tpl: any) => void) | null;
  crowbarSwapHolders: any[];
  chainsawTemplate: any;
  onChainsawReady: ((tpl: any) => void) | null;
  oilDrumTemplate: any;
  metalBarrelTemplate: any;
  gasDrumHolders: Array<{ holder: any; kind: 'oil' | 'metal' }>;
  sectorDrumHolders: any[];
  cardboardTemplates: any[];
  cardboardSwapHolders: Array<{ holder: any; seed: number }>;
  protectedGeos: any[];
  protectedMats: any[];
} = {
  keyTemplate: null,
  lanternHeroTemplate: null,
  lanternMiniTemplate: null,
  crowbarTemplate: null,
  onCrowbarReady: null,
  crowbarSwapHolders: [],
  chainsawTemplate: null,
  onChainsawReady: null,
  oilDrumTemplate: null,
  metalBarrelTemplate: null,
  gasDrumHolders: [],
  sectorDrumHolders: [],
  cardboardTemplates: [],
  cardboardSwapHolders: [],
  protectedGeos: [],
  protectedMats: []
};

export function createGlbBarrelMesh(kind: 'oil' | 'metal' | 'auto' = 'auto', targetH = 0.92) {
  const useOil = kind === 'oil' || (kind === 'auto' && Math.random() < 0.5);
  const tpl = useOil
    ? (glbSharedItemAssets.oilDrumTemplate || glbSharedItemAssets.metalBarrelTemplate)
    : (glbSharedItemAssets.metalBarrelTemplate || glbSharedItemAssets.oilDrumTemplate);
  const scaleFactor = targetH / 0.93;
  if (tpl) {
    const c = tpl.clone(true);
    if (Math.abs(scaleFactor - 1) > 0.02) c.scale.setScalar(scaleFactor);
    return c;
  }
  const holder = new THREE.Group();
  const fb = new THREE.Mesh(
    new THREE.CylinderGeometry(0.30 * scaleFactor, 0.30 * scaleFactor, targetH, 12),
    tinRustMat
  );
  fb.position.y = targetH * 0.5;
  holder.add(fb);
  glbSharedItemAssets.sectorDrumHolders.push({ holder, kind: useOil ? 'oil' : 'metal', targetH });
  return holder;
}

export function createGlbCrowbarMesh() {
  if (glbSharedItemAssets.crowbarTemplate) {
    return glbSharedItemAssets.crowbarTemplate.clone(true);
  }
  const holder = new THREE.Group();
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.78, 8), new THREE.MeshStandardMaterial({ color: 0x4b1d1c, roughness: 0.72, metalness: 0.45 }));
  bar.rotation.z = Math.PI / 2;
  holder.add(bar);
  glbSharedItemAssets.crowbarSwapHolders.push(holder);
  return holder;
}

export function createCardboardBoxMesh(seed = 0) {
  const tplList = glbSharedItemAssets.cardboardTemplates;
  if (tplList.length > 0) {
    const idx = Math.abs(Math.floor(seed)) % tplList.length;
    return tplList[idx].clone(true);
  }
  const holder = new THREE.Group();
  const fb = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.38, 0.40), cardboardBoxMat);
  fb.position.y = 0.19;
  holder.add(fb);
  glbSharedItemAssets.cardboardSwapHolders.push({ holder, seed });
  return holder;
}

function addDetailedCabinet(parent, x, yBase, z, w, h, d, ry, bodyMat, trimMat, handleMat, doors = 2, isShelf = false) {
  const cg = new THREE.Group();
  cg.position.set(x, yBase, z); cg.rotation.y = ry;
  for (const fx of [-w * 0.42, w * 0.42]) for (const fz of [-d * 0.40, d * 0.40]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.09), trimMat);
    leg.position.set(fx, 0.06, fz); cg.add(leg);
  }
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.18, d), bodyMat);
  body.position.y = 0.12 + (h - 0.18) * 0.5; cg.add(body);
  const crown = new THREE.Mesh(new THREE.BoxGeometry(w + 0.10, 0.10, d + 0.10), trimMat);
  crown.position.y = h - 0.03; cg.add(crown);
  if (isShelf) {
    for (let s = 1; s <= 3; s++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, 0.05, d + 0.04), trimMat);
      plank.position.set(0, 0.25 + s * ((h - 0.45) / 4), 0.02); cg.add(plank);
    }
  } else {
    const dw = (w - 0.14) / doors - 0.04;
    for (let di = 0; di < doors; di++) {
      const dx = -w * 0.5 + 0.09 + dw * 0.5 + di * (dw + 0.04);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(dw, h * 0.56, 0.04), trimMat);
      panel.position.set(dx, h * 0.58, d * 0.5 + 0.015); cg.add(panel);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), handleMat);
      knob.position.set(dx + (di === 0 && doors === 2 ? dw * 0.34 : -dw * 0.34), h * 0.56, d * 0.5 + 0.05);
      cg.add(knob);
    }
    const drawer = new THREE.Mesh(new THREE.BoxGeometry(w - 0.16, h * 0.16, 0.04), trimMat);
    drawer.position.set(0, 0.28, d * 0.5 + 0.015); cg.add(drawer);
    for (const kx of [-w * 0.22, w * 0.22]) {
      const pull = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.03, 0.03), handleMat);
      pull.position.set(kx, 0.28, d * 0.5 + 0.045); cg.add(pull);
    }
  }
  cg.add(createContactShadowMesh(w + 0.24, d + 0.24, 0.56, 0.012));
  enableHierarchyShadows(cg, RT.isMobileDevice);
  parent.add(cg);
  return cg;
}

// Crisp Procedural PBR Textures for Tin/Metal, Corrugated Roofing, Striped Tarp, Tombstone Granite & Tea Bushes
export const makeCorrugatedTinTex = (rusty = true) => {
  const sz = 256, c = document.createElement('canvas'); c.width = sz; c.height = sz;
  const ctx = c.getContext('2d');
  for (let y = 0; y < sz; y++) {
    const wave = 0.5 + 0.5 * Math.sin((y / sz) * Math.PI * 26);
    const rust = fbm2D(y * 0.08, 2.3, 3);
    const r = rusty ? Math.round(62 + wave * 36 + rust * 44) : Math.round(64 + wave * 42);
    const g = rusty ? Math.round(52 + wave * 30 + rust * 14) : Math.round(70 + wave * 44);
    const b = rusty ? Math.round(48 + wave * 26) : Math.round(76 + wave * 46);
    ctx.fillStyle = `rgb(${Math.min(180, r)},${Math.min(180, g)},${Math.min(180, b)})`;
    ctx.fillRect(0, y, sz, 1);
  }
  for (let s = 0; s < 18; s++) {
    const sx = (s * 43) % sz, sy = (s * 71) % sz, rad = 14 + (s % 14);
    const rg = ctx.createRadialGradient(sx, sy, 1, sx, sy, rad);
    rg.addColorStop(0, rusty ? 'rgba(42,24,14,0.16)' : 'rgba(24,26,28,0.12)');
    rg.addColorStop(1, 'rgba(24,26,28,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(sx, sy, rad, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = maxAniso;
  return tex;
};
export const makeStripedTarpTex = (cA, cB) => {
  const sz = 128, c = document.createElement('canvas'); c.width = sz; c.height = sz;
  const ctx = c.getContext('2d');
  const stripes = 8;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? cA : cB;
    ctx.fillRect((i * sz) / stripes, 0, sz / stripes + 1, sz);
  }
  // Richer soft blurred grime washes & bottom damp hem (blurred edges, no hard dots)
  const hem = ctx.createLinearGradient(0, sz * 0.58, 0, sz);
  hem.addColorStop(0, 'rgba(18,16,12,0)');
  hem.addColorStop(1, 'rgba(16,14,10,0.38)');
  ctx.fillStyle = hem; ctx.fillRect(0, sz * 0.58, sz, sz * 0.42);
  for (let d = 0; d < 22; d++) {
    const sx = (d * 37) % sz, sy = (d * 59) % sz, rad = 16 + (d % 16);
    const rg = ctx.createRadialGradient(sx, sy, 2, sx, sy, rad);
    rg.addColorStop(0, d % 3 === 0 ? 'rgba(20,22,14,0.28)' : 'rgba(16,14,12,0.26)');
    rg.addColorStop(1, 'rgba(16,14,12,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(sx, sy, rad, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = maxAniso;
  return tex;
};
export const tinRustMat = new THREE.MeshStandardMaterial({ map: makeCorrugatedTinTex(true), color: 0x564f48, roughness: 0.92, metalness: 0.16, envMapIntensity: 0.01, side: THREE.DoubleSide });
export const tinGalvMat = new THREE.MeshStandardMaterial({ map: makeCorrugatedTinTex(false), color: 0x4c5156, roughness: 0.88, metalness: 0.20, envMapIntensity: 0.01, side: THREE.DoubleSide });
export const tarpBlueMat = new THREE.MeshStandardMaterial({ map: makeStripedTarpTex('#20334d', '#7d8186'), roughness: 0.90, side: THREE.DoubleSide });
export const tarpRedMat = new THREE.MeshStandardMaterial({ map: makeStripedTarpTex('#5d2323', '#7f7860'), roughness: 0.90, side: THREE.DoubleSide });
export const graveyardStoneMat = new THREE.MeshStandardMaterial({
  map: mossyBrickTex.map, normalMap: mossyBrickTex.normalMap,
  normalScale: new THREE.Vector2(1.4, 1.4), color: 0x62675f, roughness: 0.96
});
export const ironRustMat = new THREE.MeshStandardMaterial({ color: 0x2d211b, roughness: 0.90, metalness: 0.22, envMapIntensity: 0.01 });
export const industrialConcreteMat = new THREE.MeshStandardMaterial({
  map: asphaltTex.map, normalMap: asphaltTex.normalMap, color: 0x575a5c, roughness: 0.94, envMapIntensity: 0.01
});
export const teaHedgeMat = new THREE.MeshStandardMaterial({
  map: meadowTex.map, normalMap: meadowTex.normalMap, color: 0x2c6e30, roughness: 0.90, envMapIntensity: 0.01
});

export const townWallCremaMat = new THREE.MeshStandardMaterial({
  map: mossyBrickTex.map, normalMap: mossyBrickTex.normalMap, color: 0x626055, roughness: 0.94, envMapIntensity: 0.05
});
export const townWallTealMat = new THREE.MeshStandardMaterial({
  map: mossyBrickTex.map, normalMap: mossyBrickTex.normalMap, color: 0x263f39, roughness: 0.94, envMapIntensity: 0.05
});

// Enterable Large Multi-Room Dutch Colonial (Indische) Mansion (~22m x 18m) matching photo:
// Clipped-apex voorgevel gable + 3 pediment vents + terracotta luifel + bowed white serambi + 5 solid rooms & doors!
export function buildColonialHouse(parentGroup, wx, wz, rotY, opts = {}) {
  const totalRotY = opts.totalRotY !== undefined ? opts.totalRotY : rotY;
  const tag = RT.activeSectorBuildTag;
  const cosR = Math.cos(totalRotY), sinR = Math.sin(totalRotY);
  let wy = opts.yOffset || 0;
  if (!opts.local) {
    let maxTY = computeWorldTerrainHeight(wx, wz);
    for (const [cx, cz] of [[-10.4, -8.4], [10.4, -8.4], [-10.4, 8.6], [10.4, 8.6], [0, 8.6]]) {
      const tx = wx + cx * cosR + cz * sinR;
      const tz = wz - cx * sinR + cz * cosR;
      maxTY = Math.max(maxTY, computeWorldTerrainHeight(tx, tz));
    }
    wy = maxTY + 0.04;
  }
  const plinthH = 0.68;
  const wallH = 4.25;

  const g = new THREE.Group();
  g.position.set(wx, wy, wz);
  g.rotation.y = rotY;
  parentGroup.add(g);

  const addColWall = (lx, lz, bw, bd, bh, yBase, mat = colonialPlasterMat, solid = true, wTag = 'colonial-wall', wallYaw = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
    m.position.set(lx, yBase + bh * 0.5, lz);
    if (wallYaw !== 0) m.rotation.y = wallYaw;
    m.receiveShadow = true;
    g.add(m);
    if (solid) addWorldWallCollider(g, lx, lz, totalRotY + wallYaw, bw * 0.5, bd * 0.5, wTag, -999, 999, true);
  };

  // Framed colonial window using reusable Kupu/Krepyak/Kaca-Patri/Lengkung modules (ZERO Z-fighting!)
  const addShutteredWindow = (lx, lz, winW, winH, rotYaw = 0, shutters = true, panes = 3) => {
    const seed = Math.abs(Math.round((wx + lx) * 17 + (wz + lz) * 31));
    const kind = !shutters && winW < 0.8 ? 'kaca-patri' : (winW >= 2.2 ? 'lengkung' : (seed % 2 === 0 ? 'krepyak' : 'kaca-patri'));
    const tone = pickColonialTone(seed);
    const panelH = Math.max(1.15, winH * 0.76);
    const bovenH = Math.max(0.38, winH * 0.24);
    const tilt = (shutters && seed % 4 === 0) ? 0.14 : 0;
    const wGrp = createColonialWindowAssembly(THREE, kind, {
      tone,
      width: winW,
      panelH,
      bovenH,
      wallThick: 0.42,
      tiltAngle: tilt
    });
    wGrp.position.set(lx, plinthH + 1.0 + panelH * 0.5, lz);
    wGrp.rotation.y = rotYaw;
    g.add(wGrp);
  };

  const addInteractiveDoor = (lx, lz, doorRotY, doorW, doorH, label, openAngle = 1.55, isExt = false) => {
    const hdrMat = isExt ? colonialPlasterMat : colonialIntMat;
    const wDepth = isExt ? 0.44 : 0.34;
    const seed = Math.abs(Math.round((wx + lx) * 23 + (wz + lz) * 19));
    const kind = isExt ? 'kupu-kupu' : (seed % 2 === 0 ? 'kaca-patri' : 'krepyak');
    const tone = isExt ? 'teak' : pickColonialTone(seed);
    const bovenH = 0.44;
    const leafH = Math.max(2.05, doorH - 0.10);
    const built = createColonialDoorAssembly(THREE, kind, {
      tone,
      width: doorW,
      leafH,
      bovenH,
      wallThick: wDepth,
      isDouble: doorW >= 1.32 || isExt,
      totalWallH: wallH,
      headerMat: hdrMat
    });
    built.group.position.set(lx, plinthH, lz);
    built.group.rotation.y = doorRotY;
    const thr = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.22, 0.05, wDepth + 0.06), expStoneWellMat);
    thr.position.set(0, 0.025, 0);
    built.group.add(thr);
    g.add(built.group);

    g.updateMatrixWorld(true);
    const wp = new THREE.Vector3(lx, plinthH, lz).applyMatrix4(g.matrixWorld);
    registerWalkBox(wp.x, wp.z, totalRotY + doorRotY, doorW * 0.5, 0.26, 'colonial-door-wb', true, false, -999, 999);
    const wb = walkBoxes[walkBoxes.length - 1];
    colonialDoors.push({
      wx: wp.x, wz: wp.z, pivot: built.pivot, pivot2: built.pivot2, walkBox: wb,
      isOpen: false, angle: 0, targetAngle: 0, openAngle, label, sectorTag: tag
    });
  };

  const spawnHouseProp = (lx, lz, kind, yaw = 0) => {
    const pGrp = new THREE.Group();
    pGrp.position.set(lx, plinthH, lz);
    pGrp.rotation.y = yaw;
    const piv = new THREE.Group();
    let halfR = 0.45, canRoll = false;
    if (kind === 'chair') {
      const seat = new THREE.Mesh(colChairSeatGeo, expPlankMat);
      seat.position.y = 0.44; piv.add(seat);
      const back = new THREE.Mesh(colChairBackGeo, expPlankMat);
      back.position.set(0, 0.68, -0.22); piv.add(back);
      for (const sx of [-0.20, 0.20]) for (const sz of [-0.20, 0.20]) {
        const leg = new THREE.Mesh(colChairLegGeo, expWoodMat);
        leg.position.set(sx, 0.22, sz); piv.add(leg);
      }
      halfR = 0.34;
    } else if (kind === 'crate') {
      const isCardboard = Math.abs(Math.round(lx * 3 + lz * 5)) % 2 === 0;
      if (isCardboard) {
        const cbSeed = Math.abs(Math.round(lx * 13 + lz * 17));
        const cb = createCardboardBoxMesh(cbSeed);
        piv.add(cb);
        halfR = 0.36;
      } else {
        const box = new THREE.Mesh(colCrateGeo, woodCrateMat);
        box.position.y = 0.23; piv.add(box);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.035, 0.57), expWoodMat);
        cap.position.y = 0.46; piv.add(cap);
        halfR = 0.36;
      }
    } else {
      const pail = new THREE.Mesh(colPailGeo, tinRustMat);
      pail.position.y = 0.24; piv.add(pail);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.018, 6, 12), colonialHandleMat);
      rim.rotation.x = Math.PI / 2; rim.position.y = 0.47; piv.add(rim);
      halfR = 0.30; canRoll = true;
    }
    pGrp.add(piv);
    enableHierarchyShadows(piv, isMobileDevice);
    const csW = kind === 'crate' ? 0.68 : (kind === 'chair' ? 0.62 : 0.58);
    pGrp.add(createContactShadowMesh(csW, csW, 0.68, 0.014));
    g.add(pGrp);
    g.updateMatrixWorld(true);
    const wp = new THREE.Vector3(lx, plinthH, lz).applyMatrix4(g.matrixWorld);
    colonialProps.push({
      wx: wp.x, wz: wp.z, startWx: wp.x, startWz: wp.z, lx, lz,
      baseY: plinthH, worldY: wp.y, halfR, rotY: yaw, cosR, sinR,
      vx: 0, vz: 0, vRot: 0, tipAngle: 0, tipTarget: 0, tipSpeed: 0, tipDir: 1,
      rollAngle: 0, canRoll, clattered: false, mesh: pGrp, sectorTag: tag
    });
  };

  // --- A. DEEP SLOPE-PROOF FOUNDATION, LOW GARDEN RETAINING WALL, VISIBLE ENTRANCE STAIRS & SOLID FRONT PLINTH ---
  const frontYardX = wx + 0.85 * cosR + 11.4 * sinR;
  const frontYardZ = wz - 0.85 * sinR + 11.4 * cosR;
  const frontGroundLocalY = opts.local ? -0.1 : Math.min(0.0, computeWorldTerrainHeight(frontYardX, frontYardZ) - wy);
  const curbH = Math.max(0.85, (frontGroundLocalY + 0.56) - (frontGroundLocalY - 1.6));
  const curbBaseY = frontGroundLocalY - 1.6;
  addColWall(-6.1, 11.8, 10.6, 0.56, curbH, curbBaseY, expStoneWellMat, true, 'colonial-garden-curb-l');
  addColWall(7.0, 11.8, 8.8, 0.56, curbH, curbBaseY, expStoneWellMat, true, 'colonial-garden-curb-r');
  g.updateMatrixWorld(true);
  const colBushWp = new THREE.Vector3();
  const useDynGlbCol = !!RT.activeSectorBuildTag;
  if (useDynGlbCol) {
    const cSpots: any[] = [];
    for (const gx of [-9.4, -5.8, -2.5, 4.0, 7.4, 10.1]) {
      cSpots.push({ x: gx, y: frontGroundLocalY - 0.04, z: 10.75, rotY: gx * 0.8, sx: 1.55, sy: 1.15, sz: 1.35, tint: 0.78 });
    }
    for (let wi = 0; wi < 36; wi++) {
      const edge = wi % 4;
      const t = ((wi * 0.29) % 1) - 0.5;
      let lx = 0, lz = 0;
      if (edge === 0) { lx = -11.4 - (wi % 3) * 0.65; lz = t * 17.0; }
      else if (edge === 1) { lx = 11.4 + (wi % 3) * 0.65; lz = t * 17.0; }
      else if (edge === 2) { lx = t * 21.0; lz = -9.4 - (wi % 3) * 0.65; }
      else { lx = (wi % 2 === 0 ? -1 : 1) * (3.2 + (wi % 5) * 1.4); lz = 9.4 + (wi % 3) * 0.55; }
      const wyLocal = edge === 3 ? frontGroundLocalY : -0.05;
      const sc = 0.85 + (wi % 4) * 0.18;
      cSpots.push({ x: lx, y: wyLocal - 0.04, z: lz, rotY: wi * 2.1, sx: sc * 0.72, sy: sc * 0.56, sz: sc * 0.72, tint: 0.76 });
    }
    sectorApi.spawnBushInstances(g, cSpots, { lowDetail: true });
  } else {
    for (const gx of [-9.4, -5.8, -2.5, 4.0, 7.4, 10.1]) {
      const bush = new THREE.Mesh(colBushGeo, grassTuftMat);
      bush.position.set(gx, frontGroundLocalY + 0.25, 10.75); bush.scale.set(1.25, 0.72, 0.95); g.add(bush);
      colBushWp.set(gx, frontGroundLocalY - 0.02, 10.75).applyMatrix4(g.matrixWorld);
      registerGlbStaticFoliage(bush, colBushWp.x, colBushWp.y, colBushWp.z, totalRotY + gx * 0.8, 1.55, 1.15, 1.35, 'bush', 0.88);
    }
    // Wild overgrown grass clumps hugging the colonial mansion stone perimeter
    const colWeeds = new THREE.InstancedMesh(grassTuftGeo, grassTuftMat, 36);
    const cwDummy = new THREE.Object3D();
    const cwCol = new THREE.Color();
    for (let wi = 0; wi < 36; wi++) {
      const edge = wi % 4;
      const t = ((wi * 0.29) % 1) - 0.5;
      let lx = 0, lz = 0;
      if (edge === 0) { lx = -11.4 - (wi % 3) * 0.65; lz = t * 17.0; }
      else if (edge === 1) { lx = 11.4 + (wi % 3) * 0.65; lz = t * 17.0; }
      else if (edge === 2) { lx = t * 21.0; lz = -9.4 - (wi % 3) * 0.65; }
      else { lx = (wi % 2 === 0 ? -1 : 1) * (3.2 + (wi % 5) * 1.4); lz = 9.4 + (wi % 3) * 0.55; }
      const wyLocal = edge === 3 ? frontGroundLocalY : -0.05;
      const sc = 0.85 + (wi % 4) * 0.18;
      cwDummy.position.set(lx, wyLocal, lz);
      cwDummy.rotation.set(0, wi * 2.1, 0);
      cwDummy.scale.set(sc, sc * 0.95, sc);
      cwDummy.updateMatrix();
      colWeeds.setMatrixAt(wi, cwDummy.matrix);
      const sh = 0.44 + (wi % 3) * 0.08;
      cwCol.setRGB(sh * 0.68, sh, sh * 0.56);
      colWeeds.setColorAt(wi, cwCol);
      colBushWp.set(lx, wyLocal - 0.04, lz).applyMatrix4(g.matrixWorld);
      registerGlbStaticFoliage(null, colBushWp.x, colBushWp.y, colBushWp.z, totalRotY + wi * 2.1, sc * 0.72, sc * 0.56, sc * 0.72, 'grass', 0.88);
    }
    colWeeds.instanceMatrix.needsUpdate = true;
    if (colWeeds.instanceColor) colWeeds.instanceColor.needsUpdate = true;
    g.add(colWeeds);
    if (!RT.activeSectorBuildTag) extraProcFolMeshes.push(colWeeds);
  }

  // Distinct high-contrast tiered entrance staircase reaching all the way down to terrain + white cheek walls
  const stairBotY = Math.min(-0.18, frontGroundLocalY - 0.12);
  const numSteps = Math.max(6, Math.ceil((plinthH - stairBotY) / 0.16));
  const stepZStart = 11.35, stepZEnd = 8.65, stepDepthSpan = stepZStart - stepZEnd;
  for (let s = 0; s < numSteps; s++) {
    const t0 = s / numSteps, t1 = (s + 1) / numSteps;
    const stepTop = stairBotY + (plinthH - stairBotY) * t1;
    const stepH = Math.max(0.22, stepTop - stairBotY + 0.35);
    const szCenter = stepZStart - ((t0 + t1) * 0.5) * stepDepthSpan;
    const szDepth = (stepDepthSpan / numSteps) + 0.16;
    const riser = new THREE.Mesh(new THREE.BoxGeometry(2.35, stepH, szDepth), colonialTrimMat);
    riser.position.set(0.85, stepTop - stepH * 0.5, szCenter); riser.receiveShadow = true; g.add(riser);
    const tread = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.055, szDepth + 0.03), colonialTileMat);
    tread.position.set(0.85, stepTop + 0.025, szCenter); tread.receiveShadow = true; g.add(tread);
  }
  addColWall(-0.38, 10.0, 0.24, 2.8, plinthH - stairBotY + 0.35, stairBotY, colonialTrimMat, true, 'colonial-stair-cheek-l');
  addColWall(2.08, 10.0, 0.24, 2.8, plinthH - stairBotY + 0.35, stairBotY, colonialTrimMat, true, 'colonial-stair-cheek-r');
  // Small matching step landing under Pintu Samping Ruang Tamu (lx = -1.20)
  for (let ss = 0; ss < Math.max(4, numSteps - 1); ss++) {
    const t1 = (ss + 1) / Math.max(4, numSteps - 1);
    const sTop = stairBotY + (plinthH - stairBotY) * t1;
    const sH = Math.max(0.22, sTop - stairBotY + 0.30);
    const szC = 10.55 - ((ss + 0.5) / Math.max(4, numSteps - 1)) * 1.90;
    const sR = new THREE.Mesh(new THREE.BoxGeometry(1.42, sH, 0.52), colonialTrimMat);
    sR.position.set(-1.20, sTop - sH * 0.5, szC); g.add(sR);
    const sT = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.05, 0.55), colonialTileMat);
    sT.position.set(-1.20, sTop + 0.02, szC); g.add(sT);
  }

  // Deep plinth skirt + solid ground-level front plinth colliders left & right of stairs/doors so nothing walks through plinth
  const skirtH = plinthH + 2.6;
  const baseLeft = new THREE.Mesh(new THREE.BoxGeometry(10.7, skirtH, 17.6), colonialPlinthMat);
  baseLeft.position.set(-5.6, plinthH - skirtH * 0.5, 0.0); baseLeft.receiveShadow = true; g.add(baseLeft);
  const baseRight = new THREE.Mesh(new THREE.BoxGeometry(11.3, skirtH, 17.5), colonialPlinthMat);
  baseRight.position.set(5.15, plinthH - skirtH * 0.5, -0.05); baseRight.receiveShadow = true; g.add(baseRight);
  addWorldWallCollider(g, -6.40, 8.65, totalRotY, 4.45, 0.32, 'colonial-plinth-front-l', -999, 999, true);
  addWorldWallCollider(g, 6.45, 8.65, totalRotY, 4.35, 0.32, 'colonial-plinth-front-r', -999, 999, true);

  const floorLeft = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 17.4), colonialTileMat);
  floorLeft.rotation.x = -Math.PI / 2; floorLeft.position.set(-5.6, plinthH + 0.015, 0.0);
  floorLeft.receiveShadow = true; g.add(floorLeft);
  const floorRight = new THREE.Mesh(new THREE.PlaneGeometry(11.2, 17.3), starTileMat);
  floorRight.rotation.x = -Math.PI / 2; floorRight.position.set(5.15, plinthH + 0.015, -0.05);
  floorRight.receiveShadow = true; g.add(floorRight);

  // --- B. LEFT VOORGEVEL WING (SHUTTERED BAY WINDOW, SLIT WINDOWS, SIDE DOOR & TERRACOTTA LUIFEL) ---
  addColWall(-5.6, 8.6, 10.6, 0.44, 1.0, plinthH, colonialPlasterMat, false);
  addColWall(-5.6, 8.6, 10.6, 0.44, 1.40, plinthH + 2.85, colonialPlasterMat, false);
  addColWall(-9.6, 8.6, 2.4, 0.44, 1.85, plinthH + 1.0, colonialPlasterMat, false);
  addColWall(-4.4, 8.6, 0.85, 0.44, 1.85, plinthH + 1.0, colonialPlasterMat, false);
  addColWall(-3.05, 8.6, 0.60, 0.44, 1.85, plinthH + 1.0, colonialPlasterMat, false);
  addColWall(-2.0, 8.6, 0.25, 0.44, 1.85, plinthH + 1.0, colonialPlasterMat, false);
  addColWall(-0.36, 8.6, 0.36, 0.44, wallH, plinthH, colonialPlasterMat, true, 'colonial-front-l-corner');
  // Continuous solid collider across windows up to recessed side door
  addWorldWallCollider(g, -6.35, 8.6, totalRotY, 4.48, 0.24, 'colonial-front-left-win', -999, 999, true);

  addShutteredWindow(-6.6, 8.6, 3.55, 1.82, 0, true, 3);
  addShutteredWindow(-3.68, 8.6, 0.62, 1.82, 0, false, 1);
  addShutteredWindow(-2.42, 8.6, 0.62, 1.82, 0, false, 1);
  addInteractiveDoor(-1.20, 8.6, 0, 1.36, 2.55, 'Pintu Samping Ruang Tamu', 1.55, true);

  // Prominent Terracotta Front Window Canopy (Luifel) with sloped side hips matching photo
  const frontAwning = new THREE.Mesh(new THREE.BoxGeometry(11.1, 0.20, 2.15), colonialRoofMat);
  frontAwning.position.set(-5.55, plinthH + 3.20, 9.52); frontAwning.rotation.x = 0.44; frontAwning.castShadow = true; g.add(frontAwning);
  const awnFascia = new THREE.Mesh(new THREE.BoxGeometry(11.15, 0.14, 0.12), colonialTrimMat);
  awnFascia.position.set(-5.55, plinthH + 2.72, 10.48); g.add(awnFascia);

  // Left Outer Wall (x = -10.6) with 2 framed shuttered windows + continuous solid collider
  addColWall(-10.6, 0.0, 0.44, 17.6, 1.0, plinthH, colonialPlasterMat, false);
  addColWall(-10.6, 0.0, 0.44, 17.6, 1.40, plinthH + 2.85, colonialPlasterMat, false);
  addColWall(-10.6, 7.2, 0.44, 3.2, 1.85, plinthH + 1.0, colonialPlasterMat, false);
  addColWall(-10.6, 0.2, 0.44, 5.8, 1.85, plinthH + 1.0, colonialPlasterMat, false);
  addColWall(-10.6, -6.9, 0.44, 3.8, 1.85, plinthH + 1.0, colonialPlasterMat, false);
  addShutteredWindow(-10.6, 4.35, 2.4, 1.82, -Math.PI / 2, true, 2);
  addShutteredWindow(-10.6, -3.85, 2.3, 1.82, -Math.PI / 2, true, 2);
  addWorldWallCollider(g, -10.6, 0.0, totalRotY, 0.24, 8.85, 'colonial-ext-left', -999, 999, true);

  // Right Outer Wall (x = +10.6, z = -8.8..+4.2) with projecting bay window & side luifel matching photo right wing!
  addColWall(10.6, -2.3, 0.44, 13.0, 1.0, plinthH, colonialPlasterMat, false);
  addColWall(10.6, -2.3, 0.44, 13.0, 1.40, plinthH + 2.85, colonialPlasterMat, false);
  addColWall(10.6, 3.4, 0.44, 1.6, 1.85, plinthH + 1.0, colonialPlasterMat, false);
  addColWall(10.6, -2.15, 0.44, 3.2, 1.85, plinthH + 1.0, colonialPlasterMat, false);
  addColWall(10.6, -7.4, 0.44, 2.8, 1.85, plinthH + 1.0, colonialPlasterMat, false);
  addShutteredWindow(10.6, 1.0, 3.1, 1.82, Math.PI / 2, true, 3);
  addShutteredWindow(10.6, -4.85, 2.1, 1.82, Math.PI / 2, true, 2);
  addWorldWallCollider(g, 10.6, -2.3, totalRotY, 0.24, 6.55, 'colonial-ext-right', -999, 999, true);
  const rightBayRoof = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.18, 4.3), colonialRoofMat);
  rightBayRoof.position.set(11.18, plinthH + 3.15, 1.0); rightBayRoof.rotation.z = -0.45; rightBayRoof.castShadow = true; g.add(rightBayRoof);

  // Rear Outer Wall (z = -8.6) with Kitchen rear door [E] + bedroom windows
  addColWall(-2.2, -8.6, 17.2, 0.44, 1.0, plinthH, colonialPlasterMat, false);
  addColWall(-2.2, -8.6, 17.2, 0.44, 1.40, plinthH + 2.85, colonialPlasterMat, false);
  addColWall(-9.35, -8.6, 2.9, 0.44, 1.85, plinthH + 1.0, colonialPlasterMat, false);
  addColWall(-2.85, -8.6, 4.8, 0.44, 1.85, plinthH + 1.0, colonialPlasterMat, false);
  addColWall(4.25, -8.6, 4.4, 0.44, 1.85, plinthH + 1.0, colonialPlasterMat, false);
  addWorldWallCollider(g, -2.2, -8.6, totalRotY, 8.65, 0.24, 'colonial-ext-back-l', -999, 999, true);
  addShutteredWindow(-6.55, -8.6, 2.6, 1.82, Math.PI, true, 2);
  addShutteredWindow(0.80, -8.6, 2.4, 1.82, Math.PI, true, 2);
  addInteractiveDoor(7.30, -8.6, 0, 1.70, 2.50, 'Pintu Belakang Dapur', -1.55, true);
  addColWall(9.45, -8.6, 2.7, 0.44, wallH, plinthH, colonialPlasterMat, true, 'colonial-ext-back-r');

  // --- C. BOWED WHITE SERAMBI VERANDA & MAIN ENTRANCE WALL (z = +4.0 .. +8.6) ---
  addColWall(1.95, 4.0, 4.7, 0.44, 1.0, plinthH, colonialPlasterMat, false);
  addColWall(1.95, 4.0, 4.7, 0.44, 1.40, plinthH + 2.85, colonialPlasterMat, false);
  addColWall(0.15, 4.0, 1.1, 0.44, 1.85, plinthH + 1.0, colonialPlasterMat, false);
  addColWall(3.55, 4.0, 1.5, 0.44, 1.85, plinthH + 1.0, colonialPlasterMat, false);
  addShutteredWindow(1.75, 4.0, 2.1, 1.82, 0, true, 2);
  addWorldWallCollider(g, 1.95, 4.0, totalRotY, 2.38, 0.24, 'colonial-veranda-wall-l', -999, 999, true);

  addInteractiveDoor(5.20, 4.0, 0, 1.80, 2.65, 'Pintu Utama Rumah', 1.58, true);

  addColWall(8.45, 4.0, 4.7, 0.44, 1.0, plinthH, colonialPlasterMat, false);
  addColWall(8.45, 4.0, 4.7, 0.44, 1.40, plinthH + 2.85, colonialPlasterMat, false);
  addColWall(6.72, 4.0, 1.25, 0.44, 1.85, plinthH + 1.0, colonialPlasterMat, false);
  addColWall(10.12, 4.0, 1.35, 0.44, 1.85, plinthH + 1.0, colonialPlasterMat, false);
  addShutteredWindow(8.40, 4.0, 2.1, 1.82, 0, true, 2);
  addWorldWallCollider(g, 8.45, 4.0, totalRotY, 2.38, 0.24, 'colonial-veranda-wall-r', -999, 999, true);

  // Bowed chamfered white veranda parapet + columns + architrave beam matching photo!
  addColWall(5.15, 8.6, 6.3, 0.34, 0.88, plinthH, colonialTrimMat, true, 'colonial-veranda-rail-f');
  addColWall(9.40, 7.5, 3.15, 0.34, 0.88, plinthH, colonialTrimMat, true, 'colonial-veranda-rail-ch', Math.PI / 4);
  addColWall(10.5, 5.2, 0.34, 2.5, 0.88, plinthH, colonialTrimMat, true, 'colonial-veranda-rail-r');
  for (const [px, pz] of [[2.1, 8.6], [5.2, 8.6], [8.3, 8.6], [10.5, 6.4]]) {
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.94, 0.46), colonialTrimMat);
    ped.position.set(px, plinthH + 0.47, pz); g.add(ped);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 2.75, 8), colonialTrimMat);
    col.position.set(px, plinthH + 0.94 + 1.38, pz); g.add(col);
    addWorldWallCollider(g, px, pz, totalRotY, 0.26, 0.26, 'colonial-veranda-col', -999, 999, true);
  }
  const beamF = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.38, 0.38), colonialTrimMat);
  beamF.position.set(4.0, plinthH + 3.78, 8.6); g.add(beamF);
  const beamCh = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.38, 0.38), colonialTrimMat);
  beamCh.position.set(9.40, plinthH + 3.78, 7.5); beamCh.rotation.y = Math.PI / 4; g.add(beamCh);
  const verandaSoffit = new THREE.Mesh(new THREE.BoxGeometry(11.1, 0.22, 4.9), colonialTrimMat);
  verandaSoffit.position.set(5.1, plinthH + 3.92, 6.35); g.add(verandaSoffit);
  const verandaRoof = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.20, 5.2), colonialRoofMat);
  verandaRoof.position.set(5.15, plinthH + 4.35, 6.38); verandaRoof.rotation.x = 0.22; verandaRoof.castShadow = true; g.add(verandaRoof);

  // --- D. STEEP CLIPPED-APEX GABLE (JERKINHEAD) + 3 PEDIMENT VENTS + RAFTER BRACKETS + MAIN LIMASAN ROOF ---
  const gHalfW = 5.3, gPeakH = 4.6, gClipW = 1.45, gClipH = 3.65;
  const gSh = new THREE.Shape();
  gSh.moveTo(-gHalfW, 0); gSh.lineTo(gHalfW, 0);
  gSh.lineTo(gClipW, gClipH); gSh.lineTo(-gClipW, gClipH); gSh.closePath();
  const gGeo = new THREE.ExtrudeGeometry(gSh, { depth: 0.42, bevelEnabled: false });
  gGeo.translate(0, 0, -0.21);
  const frontGable = new THREE.Mesh(gGeo, colonialPlasterMat);
  frontGable.position.set(-5.6, plinthH + wallH, 8.58); g.add(frontGable);

  // Raised white pediment plaque + 3 framed dark attic vents matching photo!
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.96, 0.20), colonialTrimMat);
  plaque.position.set(-5.6, plinthH + wallH + 1.55, 8.76); g.add(plaque);
  for (const vx of [-1.02, 0, 1.02]) {
    const vFrm = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.26), colonialTrimMat);
    vFrm.position.set(-5.6 + vx, plinthH + wallH + 1.55, 8.80); g.add(vFrm);
    const vPane = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.29), colonialShutterMat);
    vPane.position.set(-5.6 + vx, plinthH + wallH + 1.55, 8.81); g.add(vPane);
  }
  const lSlopeL = Math.hypot(gHalfW + 0.75, gPeakH + 0.25);
  const lSlopeA = Math.atan2(gPeakH, gHalfW);
  for (const s of [-1, 1]) {
    const rp = new THREE.Mesh(new THREE.BoxGeometry(lSlopeL, 0.22, 18.4), colonialRoofMat);
    rp.position.set(-5.6 + s * (gHalfW * 0.5 + 0.14), plinthH + wallH + gPeakH * 0.5, 0.0);
    rp.rotation.z = -s * lSlopeA; rp.castShadow = true; g.add(rp);
    const brg = new THREE.Mesh(new THREE.BoxGeometry(lSlopeL * 0.92, 0.24, 0.18), colonialTrimMat);
    brg.position.set(-5.6 + s * (gHalfW * 0.5 + 0.08), plinthH + wallH + gPeakH * 0.47, 9.10);
    brg.rotation.z = -s * lSlopeA; g.add(brg);
    for (let bi = 1; bi <= 4; bi++) {
      const t = bi / 5;
      const brk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.58), colonialShutterMat);
      brk.position.set(-5.6 + s * gHalfW * t, plinthH + wallH + gPeakH * (1 - t) - 0.16, 8.95);
      g.add(brk);
    }
  }
  // Clipped jerkinhead front hip cap
  const jerkHip = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.5, 4), colonialRoofMat);
  jerkHip.position.set(-5.6, plinthH + wallH + gClipH + 0.45, 8.15);
  jerkHip.rotation.y = Math.PI / 4; jerkHip.scale.set(1.25, 1.0, 0.95); g.add(jerkHip);

  // Monumental Main Limasan / Hipped Clay Roof rising over center & right wing
  const mainHipRoof = new THREE.Mesh(new THREE.ConeGeometry(12.2, 6.2, 4), colonialRoofMat);
  mainHipRoof.position.set(2.4, plinthH + wallH + 3.0, -1.6);
  mainHipRoof.rotation.y = Math.PI / 4; mainHipRoof.scale.set(1.12, 1.0, 0.98); mainHipRoof.castShadow = true; g.add(mainHipRoof);

  const intCeilingL = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.18, 17.4), expWallDarkPlankMat);
  intCeilingL.position.set(-5.6, plinthH + wallH - 0.04, 0.0); g.add(intCeilingL);
  const intCeilingR = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.18, 13.0), expWallDarkPlankMat);
  intCeilingR.position.set(5.2, plinthH + wallH - 0.04, -2.3); g.add(intCeilingR);

  // --- E. 5 SPACIOUS INTERCONNECTED ROOMS (RUANG TAMU, RUANG TENGAH, KAMAR 1, KAMAR 2, DAPUR) ---
  // Center front divider between Ruang Tamu & Veranda (x = -0.4, z = +3.8..+8.7) + wide Archway into Ruang Tengah
  addColWall(-0.4, 6.25, 0.34, 4.9, wallH, plinthH, colonialIntMat, true, 'colonial-int-div1');
  addColWall(-0.4, 2.4, 0.36, 2.8, 1.18, plinthH + 3.05, colonialIntMat, false); // Wide 2.8m archway header
  addColWall(-0.4, -0.4, 0.34, 2.8, wallH, plinthH, colonialIntMat, true, 'colonial-int-div2');

  // Kamar Tidur Utama (Kamar 1: x = -10.6..-2.6, z = -8.6..+0.2) + interactive door [E]
  addColWall(-8.5, 0.2, 4.2, 0.34, wallH, plinthH, colonialIntMat, true, 'colonial-kamar1-w1');
  addInteractiveDoor(-5.55, 0.2, 0, 1.65, 2.50, 'Pintu Kamar Utama', -1.55, false);
  addColWall(-2.55, 0.2, 4.3, 0.34, wallH, plinthH, colonialIntMat, true, 'colonial-kamar1-w2');
  addColWall(-2.6, -4.2, 0.34, 8.8, wallH, plinthH, colonialIntMat, true, 'colonial-kamar1-spine');

  // Kamar Tidur Kedua (Kamar 2: x = -2.6..+4.0, z = -8.6..-1.6) + interactive door [E]
  addColWall(-1.35, -1.6, 2.5, 0.34, wallH, plinthH, colonialIntMat, true, 'colonial-kamar2-w1');
  addInteractiveDoor(0.75, -1.6, 0, 1.65, 2.50, 'Pintu Kamar Kedua', -1.55, false);
  addColWall(2.80, -1.6, 2.4, 0.34, wallH, plinthH, colonialIntMat, true, 'colonial-kamar2-w2');
  addColWall(4.0, -5.1, 0.34, 7.2, wallH, plinthH, colonialIntMat, true, 'colonial-kamar2-dapur-spine');

  // Dapur Tua (x = +4.0..+10.6, z = -8.6..-1.6) + interactive door [E]
  addColWall(5.25, -1.6, 2.5, 0.34, wallH, plinthH, colonialIntMat, true, 'colonial-dapur-w1');
  addInteractiveDoor(7.35, -1.6, 0, 1.65, 2.50, 'Pintu Dapur', -1.55, false);
  addColWall(9.45, -1.6, 2.5, 0.34, wallH, plinthH, colonialIntMat, true, 'colonial-dapur-w2');

  // --- FURNITURE IN EACH ROOM (SOLID COLLIDERS) ---
  // 1. Ruang Tamu (-10.4..-0.6, +0.4..+8.4)
  // Detailed Colonial Interior Furniture (armrest sofas, pedestal table, pendulum clock, paneled cabinets, beds!)
  const fabricDarkMat = wornFabricMat;
  const cushionPaleMat = wornMattressMat;
  {
    const sofaG = new THREE.Group(); sofaG.position.set(-8.6, plinthH, 5.2); sofaG.rotation.y = Math.PI / 2;
    const sBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.34, 1.02), expWoodMat); sBase.position.y = 0.26; sofaG.add(sBase);
    const sCush = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.18, 0.86), fabricDarkMat); sCush.position.set(0, 0.50, 0.06); sofaG.add(sCush);
    const sBack = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.62, 0.22), fabricDarkMat); sBack.position.set(0, 0.68, -0.38); sofaG.add(sBack);
    for (const ax of [-1.28, 1.28]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, 1.00), expWoodMat); arm.position.set(ax, 0.54, 0); sofaG.add(arm);
    }
    sofaG.add(createContactShadowMesh(3.05, 1.24, 0.58, 0.012));
    g.add(sofaG);
  }
  addWorldWallCollider(g, -8.6, 5.2, totalRotY, 0.55, 1.44, 'colonial-sofa', -999, 999, true);
  {
    const tblG = new THREE.Group(); tblG.position.set(-6.5, plinthH, 5.2);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.07, 16), expWallDarkPlankMat); top.position.y = 0.62; tblG.add(top);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.58, 10), expWoodMat); stem.position.y = 0.31; tblG.add(stem);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.07, 0.16), expWoodMat); base.position.y = 0.04; tblG.add(base);
    const base2 = base.clone(); base2.rotation.y = Math.PI / 2; tblG.add(base2);
    tblG.add(createContactShadowMesh(1.65, 1.65, 0.56, 0.012));
    g.add(tblG);
  }
  addWorldWallCollider(g, -6.5, 5.2, totalRotY, 0.88, 0.88, 'colonial-tea-table', -999, 999, true);
  {
    const clkG = new THREE.Group(); clkG.position.set(-1.3, plinthH, 0.9);
    const cBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.65, 0.56), expWoodMat); cBase.position.y = 0.325; clkG.add(cBase);
    const cTrunk = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.45, 0.44), expWallDarkPlankMat); cTrunk.position.y = 1.37; clkG.add(cTrunk);
    const cHead = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.56, 0.52), expWoodMat); cHead.position.y = 2.36; clkG.add(cHead);
    const cFace = new THREE.Mesh(new THREE.CircleGeometry(0.20, 16), cushionPaleMat); cFace.position.set(0, 2.36, 0.27); clkG.add(cFace);
    const pend = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 10), colonialHandleMat); pend.rotation.x = Math.PI / 2; pend.position.set(0, 1.15, 0.23); clkG.add(pend);
    clkG.add(createContactShadowMesh(0.95, 0.78, 0.56, 0.012));
    g.add(clkG);
  }
  addWorldWallCollider(g, -1.3, 0.9, totalRotY, 0.42, 0.34, 'colonial-clock', -999, 999, true);

  // 2. Ruang Tengah / Ruang Makan & Kerja (-0.2..+10.4, -1.4..+3.8)
  {
    const dinG = new THREE.Group(); dinG.position.set(4.8, plinthH, 1.4);
    const dTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.09, 1.25), expWallDarkPlankMat); dTop.position.y = 0.78; dinG.add(dTop);
    const apron = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.12, 1.02), expWoodMat); apron.position.y = 0.68; dinG.add(apron);
    for (const lx of [-1.38, 1.38]) for (const lz of [-0.46, 0.46]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.74, 0.11), expWoodMat); leg.position.set(lx, 0.37, lz); dinG.add(leg);
    }
    dinG.add(createContactShadowMesh(3.45, 1.45, 0.56, 0.012));
    g.add(dinG);
  }
  addWorldWallCollider(g, 4.8, 1.4, totalRotY, 1.65, 0.65, 'colonial-dining-table', -999, 999, true);
  addDetailedCabinet(g, 9.85, plinthH, 2.3, 2.45, 2.35, 0.70, -Math.PI / 2, expWoodMat, expWallDarkPlankMat, colonialHandleMat, 2, false);
  addWorldWallCollider(g, 9.85, 2.3, totalRotY, 0.42, 1.28, 'colonial-buffet', -999, 999, true);
  {
    const dskG = new THREE.Group(); dskG.position.set(2.2, plinthH, 1.6);
    const dTop = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 0.92), expWallDarkPlankMat); dTop.position.y = 0.78; dskG.add(dTop);
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.84), expWoodMat); ped.position.set(0.65, 0.36, 0); dskG.add(ped);
    for (const lz of [-0.36, 0.36]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.74, 0.09), expWoodMat); leg.position.set(-0.88, 0.37, lz); dskG.add(leg);
    }
    dskG.add(createContactShadowMesh(2.25, 1.15, 0.56, 0.012));
    g.add(dskG);
  }
  addWorldWallCollider(g, 2.2, 1.6, totalRotY, 1.04, 0.48, 'colonial-desk', -999, 999, true);

  // 3. Kamar Tidur Utama (-10.4..-2.8, -8.4..+0.0)
  {
    const bedG = new THREE.Group(); bedG.position.set(-8.6, plinthH, -6.2);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.28, 2.45), expWoodMat); frame.position.y = 0.24; bedG.add(frame);
    const mattr = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.22, 2.28), cushionPaleMat); mattr.position.y = 0.48; bedG.add(mattr);
    const hb = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.05, 0.12), expWallDarkPlankMat); hb.position.set(0, 0.56, -1.16); bedG.add(hb);
    const fb = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.58, 0.10), expWallDarkPlankMat); fb.position.set(0, 0.34, 1.18); bedG.add(fb);
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 0.40), expWallMat); pil.position.set(-0.42, 0.64, -0.82); bedG.add(pil);
    const pil2 = pil.clone(); pil2.position.x = 0.42; bedG.add(pil2);
    bedG.add(createContactShadowMesh(2.15, 2.75, 0.62, 0.012));
    g.add(bedG);
  }
  addWorldWallCollider(g, -8.6, -6.2, totalRotY, 0.95, 1.25, 'colonial-bed-main', -999, 999, true);
  addDetailedCabinet(g, -4.0, plinthH, -7.6, 1.85, 2.35, 0.76, 0.06, colonialDoorMat, expWallDarkPlankMat, colonialHandleMat, 2, false);
  addWorldWallCollider(g, -4.0, -7.6, totalRotY, 0.95, 0.45, 'colonial-wardrobe-1', -999, 999, true);

  // 4. Kamar Tidur Kedua (-2.4..+3.8, -8.4..-1.8)
  {
    const bed2G = new THREE.Group(); bed2G.position.set(-1.1, plinthH, -6.6);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.24, 2.25), expWoodMat); fr.position.y = 0.22; bed2G.add(fr);
    const mt = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.20, 2.10), cushionPaleMat); mt.position.y = 0.42; bed2G.add(mt);
    const hb = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.92, 0.10), expWallDarkPlankMat); hb.position.set(0, 0.48, -1.08); bed2G.add(hb);
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.38), expWallMat); pil.position.set(0, 0.56, -0.78); bed2G.add(pil);
    bed2G.add(createContactShadowMesh(1.75, 2.50, 0.62, 0.012));
    g.add(bed2G);
  }
  addWorldWallCollider(g, -1.1, -6.6, totalRotY, 0.76, 1.15, 'colonial-bed-2', -999, 999, true);
  addDetailedCabinet(g, 2.5, plinthH, -7.8, 2.10, 2.25, 0.64, 0, expWoodMat, expWallDarkPlankMat, colonialHandleMat, 2, true);
  addWorldWallCollider(g, 2.5, -7.8, totalRotY, 1.08, 0.38, 'colonial-shelf-2', -999, 999, true);

  // 5. Dapur Tua (+4.2..+10.4, -8.4..-1.8): brick stove tungku, sink counter & paneled pantry cupboard
  const stoveCounter = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.88, 3.6), expStoneWellMat);
  stoveCounter.position.set(9.7, plinthH + 0.44, -4.6); g.add(stoveCounter);
  for (const bz of [-5.2, -6.0]) {
    const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.06, 12), tinRustMat);
    burner.position.set(9.65, plinthH + 0.90, bz); g.add(burner);
  }
  addWorldWallCollider(g, 9.7, -4.6, totalRotY, 0.62, 1.85, 'colonial-kitchen-counter', -999, 999, true);
  const sinkBasin = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.16, 0.95), tinRustMat);
  sinkBasin.position.set(9.65, plinthH + 0.88, -3.5); g.add(sinkBasin);
  const stoveHood = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.05, 1.55), tinRustMat);
  stoveHood.position.set(9.7, plinthH + 2.85, -5.6); g.add(stoveHood);
  addDetailedCabinet(g, 4.7, plinthH, -6.5, 1.65, 2.15, 0.74, Math.PI / 2, expWoodMat, expWallDarkPlankMat, colonialHandleMat, 2, false);
  addWorldWallCollider(g, 4.7, -6.5, totalRotY, 0.42, 0.86, 'colonial-pantry', -999, 999, true);

  // Interactive pushable/tippable abandoned props across veranda + all 5 rooms
  [
    [7.2, 6.2, 'chair', 0.4], [3.5, 5.4, 'crate', 0.2],
    [-6.6, 6.9, 'chair', 0.6], [-4.4, 3.0, 'crate', 0.2], [-8.8, 1.8, 'can', 0.0],
    [4.2, 2.4, 'chair', 0.1], [5.8, 2.4, 'chair', 3.1], [4.9, 0.3, 'chair', 1.8], [8.3, 0.2, 'crate', 0.5],
    [-6.4, -3.2, 'chair', 0.9], [-4.4, -5.1, 'crate', 0.5], [-9.2, -1.6, 'can', 0.4],
    [1.6, -4.5, 'chair', 1.2], [0.2, -4.8, 'crate', 0.6], [-1.5, -3.5, 'can', 0.2],
    [6.6, -4.5, 'crate', 0.3], [7.8, -6.0, 'can', 1.1], [6.4, -6.6, 'can', 2.0]
  ].forEach(([px, pz, k, yaw]) => spawnHouseProp(px, pz, k, yaw));

  if (opts.signLabel) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const sc = c.getContext('2d');
    sc.fillStyle = '#181410'; sc.fillRect(0, 0, 512, 128);
    sc.strokeStyle = '#b4975a'; sc.lineWidth = 8; sc.strokeRect(6, 6, 500, 116);
    sc.fillStyle = '#e7dec8'; sc.font = 'bold 34px Georgia, serif'; sc.textAlign = 'center';
    sc.fillText(opts.signLabel, 256, 76);
    const st = new THREE.CanvasTexture(c); st.encoding = THREE.sRGBEncoding;
    const sb = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.64, 0.10), new THREE.MeshBasicMaterial({ map: st }));
    sb.position.set(3.65, plinthH + 2.55, 8.75); g.add(sb);
  }

  registerCarOnlyBox(g, 0.0, 0.0, totalRotY, 11.2, 9.2, 'colonial-car-hull');

  if (opts.lit !== false) {
    g.updateMatrixWorld(true);
    const lp = new THREE.Vector3(5.2, plinthH + 3.2, 6.6).applyMatrix4(g.matrixWorld);
    registerWarmLight(lp.x, lp.y, lp.z, 0xfdba74, 0.48, 11);
  }

  g.updateMatrixWorld(true);
  const worldOrig = new THREE.Vector3(0, 0, 0).applyMatrix4(g.matrixWorld);
  const hideSpot = new THREE.Vector3(-6.2, plinthH, 3.2).applyMatrix4(g.matrixWorld);
  HIDING_SPOTS.push({ x: hideSpot.x, z: hideSpot.z, r: 2.8, label: opts.hideLabel || 'Dalam Villa Kolonial', sectorTag: tag });
  colonialHouses.push({
    wx: worldOrig.x, wz: worldOrig.z, cosR, sinR, halfW: 10.9, minZ: -8.9, maxZ: 9.0,
    floorY: worldOrig.y + plinthH, sectorTag: tag
  });
  enableHierarchyShadows(g, RT.isMobileDevice);
  return g;
}

export function buildCenterSettlement(anchor, housesSpec, options = {}) {
  const g = new THREE.Group();
  g.position.set(anchor.x, anchor.y - 0.18, anchor.z);
  g.rotation.y = anchor.heading;
  worldGroup.add(g);
  addDirtTrailToAnchor(g, anchor);

  // Feathered village lanes
  for (let rx = -18; rx <= 18; rx += 9) {
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(13, 13), expDirtMat);
    lane.rotation.x = -Math.PI / 2; lane.rotation.z = (rx * 0.3) % Math.PI;
    lane.position.set(rx, 0.02, 0); g.add(lane);
  }
  for (const rz of [-8, 8]) {
    const sq = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), expDirtMat);
    sq.rotation.x = -Math.PI / 2; sq.position.set(0, 0.02, rz); g.add(sq);
  }

  housesSpec.forEach((hs) => {
    if (hs.isColonial) {
      buildColonialHouse(g, hs.lx, hs.lz, hs.rotY, {
        local: true,
        totalRotY: anchor.heading + hs.rotY,
        w: hs.w || 10.6,
        d: hs.d || 8.4,
        h: hs.h || 3.8,
        signLabel: hs.signLabel || null,
        hideLabel: hs.hideLabel || `Dalam Loji ${anchor.name}`,
        lit: hs.lit !== false
      });
    } else {
      buildVillageHouse(g, anchor, hs.lx, hs.lz, hs.rotY, hs.w, hs.d, hs.h, hs);
    }
  });

  // Village square well or campfire & benches
  if (options.hasWell) {
    const sumur = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.85, 12, 1, true), expStoneWellMat);
    sumur.position.set(-4.5, 0.42, 0.5); g.add(sumur);
    const sumurHole = new THREE.Mesh(new THREE.CircleGeometry(0.88, 12), new THREE.MeshBasicMaterial({ color: 0x050709 }));
    sumurHole.rotation.x = -Math.PI / 2; sumurHole.position.set(-4.5, 0.65, 0.5); g.add(sumurHole);
  }
  if (options.campfireAt) {
    addCampfireProp(g, options.campfireAt[0], options.campfireAt[1]);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.36, 0.52), expPlankMat);
    bench.position.set(options.campfireAt[0], 0.18, options.campfireAt[1] + 2.0);
    g.add(bench);
  }

  addVillageFenceLine(g, -20.5, -13.0, -20.5, -2.5);
  addVillageFenceLine(g, -20.5, 2.5, -20.5, 13.0);
  addHidingBush(g, -13.5, -5.0, `Semak ${anchor.name}`);
  addHidingBush(g, 9.5, 6.2, `Semak Belakang ${anchor.name}`);
  softenGroupMaterials(g);

  exploreZones.push({
    id: anchor.id,
    name: anchor.name,
    peaceful: true,
    group: g,
    x: anchor.x,
    y: anchor.y,
    z: anchor.z,
    radius: anchor.clearRad + 8,
    patPts: [expPt(g, -22, 0, -10), expPt(g, -22, 0, 10), expPt(g, 19, 0, -9), expPt(g, 19, 0, 9)]
  });
  if (options.hasWell) {
    const kp = expPt(g, -2.5, 0.04, 0.5);
    villageKeyCandidates.push({ ...kp, zoneId: anchor.id, zoneName: anchor.name });
  }
  if (options.campfireAt) {
    const kp2 = expPt(g, options.campfireAt[0], 0.36, options.campfireAt[1] + 2.0);
    villageKeyCandidates.push({ ...kp2, zoneId: anchor.id, zoneName: anchor.name });
  }
  return g;
}

export const vSouthGroup = buildCenterSettlement(EXPLORE_ANCHORS.villageSouth, [
  { lx: -10.5, lz: -10.5, rotY: 0.12, w: 5.0, d: 4.5, h: 2.65, hidingSpot: true, hideLabel: 'Dalam Rumah Kayu Selatan', wallStyle: 'plank', roofStyle: 'thatch', porchLamp: true },
  { lx: -10.0, lz: 11.2, rotY: Math.PI - 0.10, w: 5.6, d: 4.8, h: 2.8, hidingSpot: true, hideLabel: 'Dalam Rumah Panggung Dusun', wallStyle: 'bamboo', roofStyle: 'tile', stiltH: 0.55 },
  { lx: 5.5, lz: -11.5, rotY: -0.15, w: 6.2, d: 5.2, h: 2.95, hidingSpot: true, hideLabel: 'Dalam Balai Dusun Selatan', wallStyle: 'lime', roofStyle: 'slate', roofShape: 'joglo', porchLamp: true },
  { lx: 6.5, lz: 11.0, rotY: Math.PI + 0.18, w: 4.8, d: 4.4, h: 2.55, hidingSpot: true, hideLabel: 'Dalam Gudang Kayu Dusun', wallStyle: 'plank', roofStyle: 'slate', roofShape: 'steep' },
  { isColonial: true, lx: 25.0, lz: 0.2, rotY: -Math.PI * 0.5, w: 22.0, d: 18.6, h: 4.25, signLabel: 'LOJI PERKEBUNAN 1924', hideLabel: 'Dalam Loji Kolonial Selatan' }
], { campfireAt: [-2.0, 1.5] });

export const vMidGroup = buildCenterSettlement(EXPLORE_ANCHORS.villageMid, [
  { lx: -12.0, lz: -11.8, rotY: 0.08, w: 6.4, d: 5.4, h: 3.0, hidingSpot: true, hideLabel: 'Dalam Pendopo Kampung Tengah', wallStyle: 'lime', roofStyle: 'tile', roofShape: 'joglo', porchLamp: true },
  { lx: -11.5, lz: 12.0, rotY: Math.PI - 0.06, w: 5.2, d: 4.8, h: 2.7, hidingSpot: true, hideLabel: 'Dalam Rumah Panggung Tengah', wallStyle: 'plank', roofStyle: 'thatch', stiltH: 0.65 },
  { lx: 2.0, lz: -12.5, rotY: -0.10, w: 5.4, d: 4.6, h: 2.8, hidingSpot: true, hideLabel: 'Dalam Rumah Bambu Tengah', wallStyle: 'bamboo', roofStyle: 'slate', roofShape: 'steep' },
  { lx: 2.5, lz: 12.2, rotY: Math.PI + 0.08, w: 5.0, d: 4.5, h: 2.65, hidingSpot: true, hideLabel: 'Dalam Rumah Anyaman Tengah', wallStyle: 'bamboo', roofStyle: 'thatch' },
  { isColonial: true, lx: 25.5, lz: -1.5, rotY: -Math.PI * 0.5, w: 22.0, d: 18.6, h: 4.25, signLabel: 'KANTOR DISTRIK 1931', hideLabel: 'Dalam Gedung Distrik Kolonial' }
], { hasWell: true, campfireAt: [3.2, -1.8] });

export const vNorthGroup = buildCenterSettlement(EXPLORE_ANCHORS.villageNorth, [
  { lx: -11.0, lz: -11.0, rotY: 0.14, w: 5.8, d: 5.0, h: 2.85, hidingSpot: true, hideLabel: 'Dalam Rumah Nenek Warti', wallStyle: 'lime', roofStyle: 'slate', roofShape: 'joglo', stiltH: 0.45, porchLamp: true },
  { lx: -10.5, lz: 11.4, rotY: Math.PI - 0.12, w: 5.2, d: 4.6, h: 2.7, hidingSpot: true, hideLabel: 'Dalam Pondok Getah Utara', wallStyle: 'plank', roofStyle: 'thatch', stiltH: 0.55 },
  { lx: 4.5, lz: -11.6, rotY: -0.08, w: 5.2, d: 4.8, h: 2.75, hidingSpot: true, hideLabel: 'Dalam Rumah Utara Dusun', wallStyle: 'bamboo', roofStyle: 'tile', roofShape: 'steep' },
  { lx: 5.2, lz: 11.2, rotY: Math.PI + 0.10, w: 5.6, d: 5.0, h: 2.8, hidingSpot: true, hideLabel: 'Dalam Rumah Selatan Dusun', wallStyle: 'lime', roofStyle: 'thatch' },
  { isColonial: true, lx: 25.0, lz: 0.0, rotY: -Math.PI * 0.5, w: 22.0, d: 18.6, h: 4.25, signLabel: 'VILLA KEHUTANAN 1929', hideLabel: 'Dalam Villa Kolonial Utara' }
], { hasWell: true, campfireAt: [-2.2, 2.0] });

// --- INTERACTIVE VILLAGERS & LONE FOREST WANDERERS (NPCS) ---
export const NPCS = [];
export const npcCampGroups = [];
export const npcLanternHolders: any[] = [];
export const sharedNpcFaceTex = createMbahFaceTexture();
export const sharedNpcSkinMat = new THREE.MeshStandardMaterial({ color: 0x8d6245, roughness: 0.82 });
export const sharedNpcFaceMat = new THREE.MeshStandardMaterial({ map: sharedNpcFaceTex, roughness: 0.78 });
export const sharedNpcHairMat = new THREE.MeshStandardMaterial({ color: 0x26211f, roughness: 0.94 });

export function createVillagerNPC(cfg) {
  const parentGrp = cfg.parentGroup || worldGroup;
  const g = new THREE.Group();
  if (cfg.parentGroup) {
    g.position.set(cfg.lx, cfg.ly ?? 0, cfg.lz);
  } else {
    const gy = computeWorldTerrainHeight(cfg.wx, cfg.wz);
    g.position.set(cfg.wx, gy - 0.08, cfg.wz);
  }
  g.rotation.y = cfg.rotY || 0;

  const shirtMat = new THREE.MeshStandardMaterial({ color: cfg.shirtHex, roughness: 0.88 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: cfg.pantsHex || 0x1e242b, roughness: 0.92 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: cfg.scarfHex || 0x7c2d12, roughness: 0.88 });

  const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.19, cfg.skirt ? 0.25 : 0.20, 0.78, 10), pantsMat);
  lower.position.y = 0.39; g.add(lower);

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

  if (cfg.hasLantern) {
    const lanHolder = new THREE.Group();
    lanHolder.position.set(0.22, -0.22, 0.28);
    if (glbSharedItemAssets.lanternMiniTemplate) {
      lanHolder.add(glbSharedItemAssets.lanternMiniTemplate.clone(true));
    } else {
      const lanBody = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
      lanHolder.add(lanBody);
      npcLanternHolders.push(lanHolder);
    }
    chest.add(lanHolder);
  }
  g.add(chest);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.078, 0.13, 8), sharedNpcSkinMat);
  neck.position.y = 1.37; g.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 1.53, 0.02);
  const faceMesh = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), sharedNpcFaceMat);
  faceMesh.scale.set(0.92, 1.07, 0.95);
  faceMesh.rotation.y = -Math.PI / 2;
  head.add(faceMesh);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.06, 6), sharedNpcSkinMat);
  nose.rotation.x = Math.PI / 2; nose.position.set(0, -0.015, 0.15); head.add(nose);

  if (cfg.hatStyle === 'peci') {
    const peci = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.145, 0.13, 12), new THREE.MeshStandardMaterial({ color: 0x111315, roughness: 0.9 }));
    peci.position.set(0, 0.12, -0.01); peci.rotation.x = -0.15; head.add(peci);
  } else if (cfg.hatStyle === 'rimba') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.03, 12), scarfMat);
    brim.position.set(0, 0.11, 0); head.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.145, 0.12, 10), scarfMat);
    crown.position.set(0, 0.17, 0); head.add(crown);
  } else if (cfg.hatStyle === 'konde') {
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.153, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), sharedNpcHairMat);
    hairCap.position.set(0, 0.02, -0.02); hairCap.rotation.x = -0.2; head.add(hairCap);
    const konde = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), sharedNpcHairMat);
    konde.position.set(0, -0.02, -0.16); head.add(konde);
  } else if (cfg.hatStyle === 'cap') {
    const capMat = new THREE.MeshStandardMaterial({ color: cfg.capHex || 0xb91c1c, roughness: 0.85 });
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), capMat);
    crown.position.set(0, 0.03, -0.01); head.add(crown);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.025, 0.15), capMat);
    visor.position.set(0, 0.055, 0.15); visor.rotation.x = 0.15; head.add(visor);
  } else {
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.154, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.54), sharedNpcHairMat);
    hairCap.position.set(0, 0.02, -0.02); hairCap.rotation.x = -0.18; head.add(hairCap);
  }
  g.add(head);

  parentGrp.add(g);
  parentGrp.updateMatrixWorld(true);
  const wp = new THREE.Vector3();
  head.getWorldPosition(wp);
  const q = new THREE.Quaternion();
  g.getWorldQuaternion(q);
  const eul = new THREE.Euler().setFromQuaternion(q, 'YXZ');

  const npcWalkBox = registerWalkBox(wp.x, wp.z, 0, 0.42, 0.42);
  if (cfg.hasLantern) registerWarmLight(wp.x, wp.y - 0.55, wp.z, 0xff9c38, 0.75, 11);
  const npcObj = {
    id: cfg.id,
    name: cfg.name,
    role: cfg.role,
    x: wp.x,
    y: wp.y,
    z: wp.z,
    yawBase: eul.y,
    chestMesh: chest,
    headGroup: head,
    group: g,
    walkBox: npcWalkBox,
    loreLines: cfg.loreLines,
    loreIdx: 0,
    greeting: cfg.greeting,
    tipText: cfg.tipText,
    canWarm: !!cfg.canWarm,
    isGasKeeper: !!cfg.isGasKeeper,
    isFuelVendor: !!cfg.isFuelVendor,
    stationName: cfg.stationName || '',
    warmed: false,
    sectorTag: cfg.sectorTag !== undefined ? cfg.sectorTag : RT.activeSectorBuildTag
  };
  NPCS.push(npcObj);
  return npcObj;
}

export function addLoneForestCamp(campAnchorOrPos, rotY, npcCfg) {
  const cg = new THREE.Group();
  const gy = computeWorldTerrainHeight(campAnchorOrPos.x, campAnchorOrPos.z);
  cg.position.set(campAnchorOrPos.x, gy - 0.14, campAnchorOrPos.z);
  cg.rotation.y = rotY;
  worldGroup.add(cg);

  const dirt = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 8.5), expDirtMat);
  dirt.rotation.x = -Math.PI / 2; dirt.position.y = 0.03; cg.add(dirt);
  addCampfireProp(cg, 0.4, 0.4);
  const logBench = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.34, 0.48), expWoodMat);
  logBench.position.set(0.4, 0.17, 2.1); cg.add(logBench);
  const tarpPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.2, 6), expWoodMat);
  tarpPostL.position.set(-1.6, 1.1, -1.5); cg.add(tarpPostL);
  const tarpPostR = tarpPostL.clone();
  tarpPostR.position.set(1.6, 1.1, -1.5); cg.add(tarpPostR);
  const tarpRoof = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 2.4), expRoofThatchMat);
  tarpRoof.position.set(0, 2.05, -0.7); tarpRoof.rotation.x = 0.24; cg.add(tarpRoof);

  addSolidObstacle(campAnchorOrPos.x, campAnchorOrPos.z, 1.6);
  createVillagerNPC({ ...npcCfg, parentGroup: cg, lx: -1.1, lz: 0.7, rotY: 0.45 });
  npcCampGroups.push({ group: cg, x: campAnchorOrPos.x, z: campAnchorOrPos.z });
}

// 3 Villagers inside the 3 new central villages
createVillagerNPC({
  id: 'kangBima',
  name: 'Kang Bima',
  role: 'Penjaga Malam Dusun Selatan',
  parentGroup: vSouthGroup,
  lx: -3.8, lz: 2.8, rotY: -0.75,
  shirtHex: 0x365314, scarfHex: 0xc2410c, hatStyle: 'none', hasLantern: true, canWarm: true,
  greeting: '"Akhirnya ada kendaraan lewat jalan tengah... Hati-hati, kabut malam ini turun sampai lembah!"',
  loreLines: [
    '"Jalan pintas ini memang lebih cepat menuju danau, tapi jarang ada yang berani lewat sendirian setelah magrib."',
    '"Tadi malam mobil putih temanmu melesat ke utara sambil membunyikan klakson panjang, seperti dikejar sesuatu."',
    '"Warga sini menyalakan api unggun supaya kabut dan bayangan kain kafan tidak berani mendekati dusun."'
  ],
  tipText: '"Tekan [Tab] untuk membuka peta rute dan klik jalur biru-hijau mana saja kalau mau memotong jalan atau kembali ke jalur utama!"'
});

createVillagerNPC({
  id: 'pakDarma',
  name: 'Pak Darma',
  role: 'Penjaga Kampung Tengah Kabut',
  parentGroup: vMidGroup,
  lx: 0.4, lz: -3.4, rotY: -0.35,
  shirtHex: 0x3b4d3e, scarfHex: 0x92400e, hatStyle: 'peci', hasLantern: true, canWarm: true,
  greeting: '"Masih untung kamu mampir ke Kampung Tengah. Banyak rumah panggung kosong di sini sejak warga mengungsi ke kota."',
  loreLines: [
    '"Perkampungan Tua di lembah timur sana jauh lebih tua dari dusun kami—di sana ada Rumah Tetua yang selalu digembok."',
    '"Kunci Rumah Tetua biasanya jatuh di dekat Pos Ronda atau sekitar sumur batu tua di kampung timur."',
    '"Kata sesepuh, sosok bermata merah itu buta kalau kamu jongkok diam di balik rumah panggung atau semak dengan senter mati."'
  ],
  tipText: '"Semua rumah di kampung ini bisa kamu masuki kalau butuh tempat bersembunyi, atau sekadar mengobrol melepas tegang."'
});

createVillagerNPC({
  id: 'nenekWarti',
  name: 'Nenek Warti',
  role: 'Sesepuh Dusun Simpang Utara',
  parentGroup: vNorthGroup,
  lx: -6.8, lz: -6.5, rotY: 0.55,
  shirtHex: 0x334155, pantsHex: 0x261d17, skirt: true, scarfHex: 0x7c2d12, hatStyle: 'konde', hasLantern: true,
  greeting: '"Pelankan napasmu, Nak... Dusun Simpang Utara masih aman selama lentera rumah panggung tetap menyala."',
  loreLines: [
    '"Lingkaran Kabut di jalur selatan muncul setiap ada orang hilang sebelum fajar menyingsing."',
    '"Nenek pernah melihat bayangan bermata merah berdiri kaku di tepi Dermaga Danau, menatap air yang tenang."',
    '"Kalau barang bukti temanmu belum lengkap, jangan terburu-buru menyerah—dengarkan desisan radio mobilmu saat kabut menebal."'
  ],
  tipText: '"Pastikan bahan bakar mobilmu cukup. Mbah Sari di Warung jalur selatan punya cadangan bensin dan kopi panas kapan saja."'
});

// 2 Lone People in the Middle of the Forest (Simpang Tengah & Tepi Danau Utara)
addLoneForestCamp(LONE_CAMPS[0], 0.40, {
  id: 'mangUjang',
  name: 'Mang Ujang',
  role: 'Penebang Kayu (Sendirian di Hutan)',
  shirtHex: 0x713f12, scarfHex: 0x1e293b, hatStyle: 'rimba', hasLantern: true, canWarm: true,
  greeting: '"Hei! Jangan kaget... As roda gerobakku patah di Simpang Tengah Hutan ini, jadi aku bermalam sendirian dekat api unggun."',
  loreLines: [
    '"Sendirian di simpang tengah hutan jam segini bikin telinga peka... Barusan aku dengar suara lompatan berat dari arah selatan."',
    '"Kemarin malam temanmu Raka sempat berteriak dari dalam mobilnya menuju tanjakan Pegunungan Pinus sebelum mesinnya mati."',
    '"Hutan ini penuh jalan cabang! Ikuti plang hijau di persimpangan supaya tidak berputar-putar terus."'
  ],
  tipText: '"Sebaiknya matikan senter (L) lalu merunduk (C) kalau mendengar radio atau langkah berat di belakangmu."'
});

addLoneForestCamp(LONE_CAMPS[1], -0.65, {
  id: 'pakHendra',
  name: 'Pak Hendra',
  role: 'Pengembara Tepi Danau',
  shirtHex: 0xa16207, scarfHex: 0x1e3a8a, hatStyle: 'rimba', hasLantern: true, canWarm: true,
  greeting: '"Ssst... Kamu juga menyusuri jalan pintas ke danau? Hati-hati, air danau malam ini berkabut tebal."',
  loreLines: [
    '"Dari tepi sini aku melihat cahaya biru redup berkelip di ujung jembatan kayu Dermaga Danau."',
    '"Jangan injak papan lapuk di dermaga saat berlari—kalau bunyi krieek keras, sosok itu langsung melompat mengejarmu!"',
    '"Setelah dari dermaga, sisir kelokan tebing barat lalu naik ke Pegunungan Pinus, di sanalah mobil Raka terakhir berhenti."'
  ],
  tipText: '"Kalau kamu sudah mengumpulkan 5 atau 6 bukti Raka, kembalilah ke Warung Mbah Sari atau lewati Gerbang Awal untuk menyudahi lingkaran kabut!"'
});

// --- 6 WEATHERED RURAL SPBU (POM BENSIN) WITH ATTENDANTS & SLOPE-PROOF FOUNDATIONS ---
export const gasStationGroups = [];
{
  const makeSpbuPbrTex = (mode: 'concrete' | 'stucco' | 'red' | 'yellow' | 'steel') => {
    const sz = 256, c = document.createElement('canvas'), b = document.createElement('canvas');
    c.width = sz; c.height = sz; b.width = sz; b.height = sz;
    const ctx = c.getContext('2d'), btx = b.getContext('2d');
    if (ctx && btx) {
      if (mode === 'concrete') {
        ctx.fillStyle = '#3f4346'; ctx.fillRect(0, 0, sz, sz);
        btx.fillStyle = '#808080'; btx.fillRect(0, 0, sz, sz);
        // Mineral grit + aggregate speckles
        for (let i = 0; i < 2400; i++) {
          const px = hash2D(i * 11, 3) * sz, py = hash2D(i * 17, 7) * sz;
          const v = 42 + Math.floor(hash2D(i * 23, 5) * 34);
          ctx.fillStyle = `rgb(${v},${v + 1},${v})`;
          ctx.fillRect(px, py, 2, 2);
          btx.fillStyle = v > 58 ? '#9c9c9c' : '#646464';
          btx.fillRect(px, py, 2, 2);
        }
        // Expansion slab seams
        ctx.fillStyle = 'rgba(12,13,14,0.72)';
        btx.fillStyle = '#181818';
        for (const p of [0, 128]) {
          ctx.fillRect(p, 0, 3, sz); ctx.fillRect(0, p, sz, 3);
          btx.fillRect(p, 0, 3, sz); btx.fillRect(0, p, sz, 3);
        }
        // Dark motor oil puddles & greasy tire grime
        for (let i = 0; i < 16; i++) {
          const px = hash2D(i * 31, 2) * sz, py = hash2D(i * 41, 9) * sz;
          const rad = 14 + hash2D(i * 13, 6) * 24;
          const gr = ctx.createRadialGradient(px, py, 2, px, py, rad);
          gr.addColorStop(0, i % 3 === 0 ? 'rgba(8,9,10,0.62)' : 'rgba(20,26,16,0.34)');
          gr.addColorStop(1, 'rgba(8,9,10,0)');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
        }
        // Cracks
        ctx.strokeStyle = 'rgba(14,15,16,0.65)'; ctx.lineWidth = 1.5;
        btx.strokeStyle = '#222'; btx.lineWidth = 2;
        for (let cr = 0; cr < 5; cr++) {
          let cx = 24 + cr * 48, cy = (cr * 57) % 180;
          ctx.beginPath(); ctx.moveTo(cx, cy);
          btx.beginPath(); btx.moveTo(cx, cy);
          for (let s = 0; s < 5; s++) {
            cx += (hash2D(cr * 19 + s, 1) - 0.5) * 32;
            cy += 12 + hash2D(cr * 29 + s, 4) * 22;
            ctx.lineTo(cx, cy); btx.lineTo(cx, cy);
          }
          ctx.stroke(); btx.stroke();
        }
      } else if (mode === 'yellow') {
        ctx.fillStyle = '#745614'; ctx.fillRect(0, 0, sz, sz);
        btx.fillStyle = '#808080'; btx.fillRect(0, 0, sz, sz);
        ctx.fillStyle = '#181816';
        for (let s = -sz; s < sz * 2; s += 44) {
          ctx.beginPath();
          ctx.moveTo(s, 0); ctx.lineTo(s + 20, 0); ctx.lineTo(s - 44, sz); ctx.lineTo(s - 64, sz);
          ctx.closePath(); ctx.fill();
        }
        for (let i = 0; i < 420; i++) {
          const px = hash2D(i * 17, 4) * sz, py = hash2D(i * 29, 8) * sz;
          ctx.fillStyle = 'rgba(18,16,12,0.34)';
          ctx.fillRect(px, py, 3 + (i % 6), 2);
        }
      } else {
        const base = mode === 'red' ? '#631d1a' : (mode === 'steel' ? '#3b4248' : '#676b64');
        ctx.fillStyle = base; ctx.fillRect(0, 0, sz, sz);
        btx.fillStyle = '#808080'; btx.fillRect(0, 0, sz, sz);
        for (let i = 0; i < 900; i++) {
          const px = hash2D(i * 13, 2) * sz, py = hash2D(i * 23, 6) * sz;
          const dark = i % 3 !== 0;
          ctx.fillStyle = dark ? 'rgba(14,14,12,0.22)' : 'rgba(155,155,145,0.09)';
          ctx.fillRect(px, py, 2 + (i % 4), 2 + (i % 5));
          btx.fillStyle = dark ? '#6c6c6c' : '#949494';
          btx.fillRect(px, py, 2, 2);
        }
        // Vertical rain & rust streaks + damp grime at bottom
        for (let st = 0; st < 26; st++) {
          const sx = hash2D(st * 19, 3) * sz;
          const len = 36 + hash2D(st * 37, 7) * 140;
          const sg = ctx.createLinearGradient(0, 0, 0, len);
          sg.addColorStop(0, mode === 'red' || mode === 'steel' ? 'rgba(58,24,12,0.48)' : 'rgba(20,22,18,0.42)');
          sg.addColorStop(1, 'rgba(20,20,18,0)');
          ctx.fillStyle = sg; ctx.fillRect(sx, 0, 2 + (st % 4), len);
        }
        const damp = ctx.createLinearGradient(0, sz * 0.62, 0, sz);
        damp.addColorStop(0, 'rgba(16,20,14,0)');
        damp.addColorStop(1, 'rgba(16,20,14,0.56)');
        ctx.fillStyle = damp; ctx.fillRect(0, sz * 0.62, sz, sz * 0.38);
      }
    }
    const map = new THREE.CanvasTexture(c);
    map.encoding = THREE.sRGBEncoding;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    const bumpMap = new THREE.CanvasTexture(b);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    if (mode === 'concrete') {
      map.repeat.set(3, 4); bumpMap.repeat.set(3, 4);
    }
    return { map, bumpMap };
  };

  const spbuConcTex = makeSpbuPbrTex('concrete');
  const spbuRedTex = makeSpbuPbrTex('red');
  const spbuWhiteTex = makeSpbuPbrTex('stucco');
  const spbuSteelTex = makeSpbuPbrTex('steel');
  const spbuYellowTex = makeSpbuPbrTex('yellow');

  const concreteMat = new THREE.MeshStandardMaterial({ map: spbuConcTex.map, bumpMap: spbuConcTex.bumpMap, bumpScale: 0.032, roughness: 0.94, metalness: 0.04, envMapIntensity: 0.02 });
  const spbuRedMat = new THREE.MeshStandardMaterial({ map: spbuRedTex.map, bumpMap: spbuRedTex.bumpMap, bumpScale: 0.022, roughness: 0.88, metalness: 0.10, envMapIntensity: 0.03 });
  const spbuWhiteMat = new THREE.MeshStandardMaterial({ map: spbuWhiteTex.map, bumpMap: spbuWhiteTex.bumpMap, bumpScale: 0.024, roughness: 0.92, metalness: 0.04, envMapIntensity: 0.02 });
  const spbuSteelMat = new THREE.MeshStandardMaterial({ map: spbuSteelTex.map, bumpMap: spbuSteelTex.bumpMap, bumpScale: 0.02, roughness: 0.72, metalness: 0.42, envMapIntensity: 0.06 });
  const spbuYellowMat = new THREE.MeshStandardMaterial({ map: spbuYellowTex.map, bumpMap: spbuYellowTex.bumpMap, bumpScale: 0.018, roughness: 0.88, envMapIntensity: 0.02 });
  const hoseMat = new THREE.MeshStandardMaterial({ color: 0x101214, roughness: 0.94, envMapIntensity: 0.02 });

  const ledCanvas = document.createElement('canvas');
  ledCanvas.width = 256; ledCanvas.height = 128;
  const lCtx = ledCanvas.getContext('2d');
  lCtx.fillStyle = '#070a0d'; lCtx.fillRect(0, 0, 256, 128);
  lCtx.strokeStyle = '#27303b'; lCtx.lineWidth = 4; lCtx.strokeRect(4, 4, 248, 120);
  lCtx.fillStyle = '#15803d'; lCtx.font = 'bold 28px monospace'; lCtx.fillText('RP  10.000', 22, 48);
  lCtx.fillStyle = '#b45309'; lCtx.font = 'bold 24px monospace'; lCtx.fillText('1.00 LITER', 22, 86);
  lCtx.fillStyle = '#64748b'; lCtx.font = 'bold 16px sans-serif'; lCtx.fillText('PERTALITE • SOLAR', 22, 114);
  const ledTex = new THREE.CanvasTexture(ledCanvas);
  ledTex.encoding = THREE.sRGBEncoding;
  const ledMat = new THREE.MeshBasicMaterial({ map: ledTex });

  function buildGasStation(anchor, bannerTitle, keeperCfg) {
    const g = new THREE.Group();
    const baseY = anchor.y - 0.16;
    const gRotY = Math.atan2(anchor.roadX - anchor.x, anchor.roadZ - anchor.z) + Math.PI / 2;
    g.position.set(anchor.x, baseY, anchor.z);
    g.rotation.y = gRotY;
    worldGroup.add(g);

    // Sample terrain heights at all 8 perimeter footprint points so slab plinth NEVER floats on slopes!
    const cosG = Math.cos(gRotY), sinG = Math.sin(gRotY);
    let minRelY = 0;
    for (const [sx, sz] of [
      [-5.9, -7.5], [5.9, -7.5], [-5.9, 7.5], [5.9, 7.5],
      [-5.9, 0], [5.9, 0], [0, -7.5], [0, 7.5]
    ]) {
      const wx = anchor.x + sx * cosG + sz * sinG;
      const wz = anchor.z - sx * sinG + sz * cosG;
      const sy = sampleVisualTerrainSurfaceY(wx, wz) - baseY;
      if (sy < minRelY) minRelY = sy;
    }
    const foundBottom = minRelY - 1.8;
    const foundH = Math.max(1.8, 0.10 - foundBottom);
    const foundationPlinth = new THREE.Mesh(new THREE.BoxGeometry(11.72, foundH, 14.92), colonialPlinthMat);
    foundationPlinth.position.set(0, foundBottom + foundH * 0.5, 0);
    foundationPlinth.receiveShadow = true;
    g.add(foundationPlinth);

    // Wide weathered oil-stained concrete slab + scuffed hazard curbs
    const apron = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.18, 15.0), concreteMat);
    apron.position.set(0, 0.08, 0); apron.receiveShadow = true; g.add(apron);
    for (const sz of [-7.35, 7.35]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.22, 0.28), spbuYellowMat);
      curb.position.set(0, 0.12, sz); g.add(curb);
    }
    // Concrete road-entry ramp skirt on -X so driveway meets roadside terrain without floating drop
    const rampLen = 2.6;
    const rampFrontH = sampleVisualTerrainSurfaceY(anchor.x - 8.2 * cosG, anchor.z + 8.2 * sinG) - baseY;
    const rampDrop = 0.15 - Math.min(0.10, rampFrontH);
    const entryRamp = new THREE.Mesh(new THREE.BoxGeometry(rampLen, 0.18, 14.4), concreteMat);
    entryRamp.position.set(-5.9 - rampLen * 0.45, 0.08 - rampDrop * 0.45, 0);
    entryRamp.rotation.z = Math.atan2(rampDrop, rampLen);
    g.add(entryRamp);

    // Raised pump island (flush on apron)
    const island = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.26, 7.8), spbuWhiteMat);
    island.position.set(-1.35, 0.24, 0); g.add(island);

    // 2 Tarnished Steel Canopy Columns + Overhead SPBU Canopy Roof + Grimy Recessed Light Fixtures
    for (const pz of [-3.1, 3.1]) {
      const colPlate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.48), spbuSteelMat);
      colPlate.position.set(-1.35, 0.39, pz); g.add(colPlate);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.20, 3.85, 12), spbuSteelMat);
      col.position.set(-1.35, 2.30, pz); col.castShadow = true; g.add(col);
      // Scuffed hazard bollards anchored into concrete
      const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.11, 0.85, 8), spbuYellowMat);
      bol.position.set(-2.35, 0.56, pz * 1.15); g.add(bol);
    }
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.52, 10.4), spbuRedMat);
    canopy.position.set(-1.35, 4.35, 0); canopy.castShadow = true; g.add(canopy);
    const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(6.32, 0.16, 10.52), spbuWhiteMat);
    canopyTrim.position.set(-1.35, 4.08, 0); g.add(canopyTrim);

    // Recessed metal lamp housing + warm weathered sodium/tungsten fluorescent tubes
    const tubeFrame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 7.8), hoseMat);
    tubeFrame.position.set(-1.35, 3.99, 0); g.add(tubeFrame);
    const lightTube = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 7.2), new THREE.MeshBasicMaterial({ color: 0xe6c88a }));
    lightTube.position.set(-1.35, 3.95, 0); g.add(lightTube);

    // Aged, weathered & grime-stained signboard (no bright neon plastic glare!)
    const banCanvas = document.createElement('canvas');
    banCanvas.width = 512; banCanvas.height = 112;
    const bCtx = banCanvas.getContext('2d');
    bCtx.fillStyle = '#581715'; bCtx.fillRect(0, 0, 512, 112);
    bCtx.fillStyle = '#8b9188'; bCtx.fillRect(0, 82, 512, 30);
    for (let st = 0; st < 28; st++) {
      bCtx.fillStyle = st % 2 === 0 ? 'rgba(18,16,12,0.34)' : 'rgba(62,28,12,0.28)';
      bCtx.fillRect((st * 37) % 504, 0, 4 + (st % 5), 42 + (st % 64));
    }
    bCtx.fillStyle = '#d8be7c'; bCtx.font = 'bold 34px sans-serif'; bCtx.textAlign = 'center';
    bCtx.fillText(bannerTitle, 256, 52);
    bCtx.fillStyle = '#181c20'; bCtx.font = 'bold 18px sans-serif';
    bCtx.fillText('BBM 24 JAM • PERTALITE • SOLAR • ISI BOTOL & TANGKI', 256, 103);
    const banTex = new THREE.CanvasTexture(banCanvas);
    banTex.encoding = THREE.sRGBEncoding;
    const banFace = new THREE.Mesh(
      new THREE.PlaneGeometry(9.2, 0.92),
      new THREE.MeshStandardMaterial({ map: banTex, roughness: 0.90, emissive: 0x26150c, emissiveIntensity: 0.22, envMapIntensity: 0.02, side: THREE.DoubleSide })
    );
    banFace.position.set(-4.52, 4.35, 0); banFace.rotation.y = -Math.PI / 2; g.add(banFace);

    // 2 Grimy Fuel Dispensers + Rubber Hoses + Steel Base Plinths
    for (const pz of [-1.45, 1.45]) {
      const pumpBase = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.65, 0.95), spbuRedMat);
      pumpBase.position.set(-1.35, 1.18, pz); g.add(pumpBase);
      const pumpTop = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.54, 0.98), spbuWhiteMat);
      pumpTop.position.set(-1.35, 1.52, pz); g.add(pumpTop);
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.36), ledMat);
      screen.position.set(-1.75, 1.52, pz); screen.rotation.y = -Math.PI / 2; g.add(screen);
      const hoseCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.35, 1.65, pz + 0.52),
        new THREE.Vector3(-1.55, 1.15, pz + 0.72),
        new THREE.Vector3(-1.52, 0.72, pz + 0.58),
        new THREE.Vector3(-1.38, 1.12, pz + 0.48)
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 10, 0.032, 6, false), hoseMat));
    }

    // Weathered Attendant Kiosk Booth + Counter + Steel Window Grilles
    const booth = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.75, 3.6), spbuWhiteMat);
    booth.position.set(3.2, 1.52, -1.8); booth.castShadow = true; g.add(booth);
    const boothRoof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.24, 4.2), spbuRedMat);
    boothRoof.position.set(3.2, 2.98, -1.8); g.add(boothRoof);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.92, 2.8), spbuSteelMat);
    counter.position.set(1.45, 0.62, -1.8); g.add(counter);
    const glassWin = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.15), new THREE.MeshStandardMaterial({ color: 0x161d22, roughness: 0.35, metalness: 0.35, emissive: 0x3b2610, emissiveIntensity: 0.22 }));
    glassWin.position.set(1.58, 1.85, -1.8); glassWin.rotation.y = -Math.PI / 2; g.add(glassWin);
    for (let gi = -1.0; gi <= 1.0; gi += 0.5) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.15, 6), spbuSteelMat);
      bar.position.set(1.55, 1.85, -1.8 + gi); g.add(bar);
    }

    const fallbackDrumMat = new THREE.MeshStandardMaterial({ color: 0x3b3f44, roughness: 0.72, metalness: 0.35 });
    const drumSpecs: Array<[number, number, 'oil' | 'metal', number]> = [
      [3.2, 1.6, 'oil', 0.4],
      [3.9, 2.4, 'metal', 1.7],
      [2.4, 2.5, 'oil', 2.8]
    ];
    drumSpecs.forEach(([dx, dz, kind, yaw]) => {
      const holder = new THREE.Group();
      holder.position.set(dx, 0.17, dz);
      holder.rotation.y = yaw;
      const tpl = kind === 'oil' ? glbSharedItemAssets.oilDrumTemplate : glbSharedItemAssets.metalBarrelTemplate;
      if (tpl) {
        holder.add(tpl.clone(true));
      } else {
        const fb = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.92, 12), fallbackDrumMat);
        fb.position.y = 0.46;
        holder.add(fb);
        glbSharedItemAssets.gasDrumHolders.push({ holder, kind });
      }
      g.add(holder);
    });
    g.updateMatrixWorld(true);
    const drumsWPos = new THREE.Vector3(3.15, 0, 2.15).applyMatrix4(g.matrixWorld);
    addSolidObstacle(drumsWPos.x, drumsWPos.z, 1.15);

    // Subtle warm canopy lighting + dim booth lantern spill (moody night SPBU atmosphere!)
    const canopyLightPos = new THREE.Vector3(-1.35, 3.6, 0).applyMatrix4(g.matrixWorld);
    registerWarmLight(canopyLightPos.x, canopyLightPos.y, canopyLightPos.z, 0xf3c378, 0.94, 26);

    // Overgrown weeds hugging outer edges of concrete slab
    const weedSpots = [
      [-5.6, -7.7], [0.5, -7.7], [5.5, -7.7],
      [-5.5, 7.7], [1.2, 7.7], [5.6, 7.7],
      [6.1, -3.5], [6.1, 3.2]
    ];
    weedSpots.forEach(([wxL, wzL], wi) => {
      const wxW = anchor.x + wxL * cosG + wzL * sinG;
      const wzW = anchor.z - wxL * sinG + wzL * cosG;
      const wyW = sampleVisualTerrainSurfaceY(wxW, wzW) - baseY;
      const wm = new THREE.Mesh(grassTuftGeo, grassTuftMat);
      const sc = 0.85 + (wi % 3) * 0.25;
      wm.position.set(wxL, wyW + 0.16 * sc, wzL);
      wm.scale.set(sc, sc * 0.85, sc);
      wm.rotation.y = wi * 1.4;
      g.add(wm);
    });

    // Register solid obstacle & walkBoxes so neither car nor player walks inside pumps/booth
    const pumpWPos = new THREE.Vector3(-1.35, 0, 0).applyMatrix4(g.matrixWorld);
    const boothWPos = new THREE.Vector3(3.2, 0, -1.8).applyMatrix4(g.matrixWorld);
    addSolidObstacle(pumpWPos.x, pumpWPos.z, 1.9);
    addSolidObstacle(boothWPos.x, boothWPos.z, 2.4);
    registerWalkBox(pumpWPos.x, pumpWPos.z, g.rotation.y, 1.0, 3.8);
    registerWalkBox(boothWPos.x, boothWPos.z, g.rotation.y, 1.7, 1.9);

    // Below-slab retaining wall colliders so player/vehicles cannot walk through the foundation plinth
    const plinthMinY = baseY + foundBottom - 1.0;
    const plinthMaxY = baseY + 0.05;
    for (const [plx, plz, phx, phz] of [
      [0.75, 0, 5.15, 7.50],    // Solid core under slab behind ramp arrival threshold
      [0.15, -7.26, 5.75, 0.24], // Left retaining wall along -Z
      [0.15, 7.26, 5.75, 0.24]   // Right retaining wall along +Z
    ]) {
      const pw = new THREE.Vector3(plx, 0, plz).applyMatrix4(g.matrixWorld);
      registerWalkBox(pw.x, pw.z, g.rotation.y, phx, phz, 'spbu-plinth', true, false, plinthMinY, plinthMaxY);
    }

    // Spawn Station Keeper NPC standing cleanly on the 0.17m apron outside counter
    createVillagerNPC({
      ...keeperCfg,
      parentGroup: g,
      lx: 0.85,
      ly: 0.17,
      lz: -1.6,
      rotY: -Math.PI / 2,
      isGasKeeper: true,
      stationName: anchor.name
    });

    gasStationGroups.push({
      group: g, x: anchor.x, z: anchor.z, name: anchor.name,
      baseY, floorY: baseY + 0.17, cosG, sinG, halfX: 5.95, halfZ: 7.55,
      rampLen, rampDrop
    });
    exploreZones.push({
      id: anchor.id,
      name: anchor.name,
      peaceful: true,
      isGasStation: true,
      group: g,
      x: anchor.x,
      y: anchor.y,
      z: anchor.z,
      radius: 20,
      patPts: []
    });
  }

  buildGasStation(GAS_STATIONS[0], 'POM MINI SIMPANG TENGAH', {
    id: 'bangAnton',
    name: 'Bang Anton',
    role: 'Penjaga Pom Simpang Tengah',
    shirtHex: 0xb91c1c, scarfHex: 0xe2e8f0, hatStyle: 'cap', capHex: 0xb91c1c, hasLantern: true,
    greeting: '"Selamat malam! Pom Mini Simpang Tengah masih buka 24 jam. Tangki menipis atau bawa botol kosong?"',
    loreLines: [
      '"Kerja shift malam di tengah hutan gini sering lihat bayangan putih melintas cepat di seberang jalan."',
      '"Kalau bensinmu habis di jalan, bawa botol ke sini atau ke SPBU Pinus—jangan lupa waspada pocong di pinggir hutan!"',
      '"Banyak pengemudi kehabisan bensin gara-gara mutar terus tanpa lewat jalan cabang tengah."'
    ],
    tipText: '"Ingat ya: tekan [Tab] untuk lihat lokasi Pom Bensin (ikon ⛽) kalau jarum bensinmu mulai turun!"'
  });

  buildGasStation(GAS_STATIONS[1], 'SPBU HUTAN PEGUNUNGAN PINUS', {
    id: 'pakWawan',
    name: 'Pak Wawan',
    role: 'Petugas SPBU Pinus',
    shirtHex: 0x1d4ed8, scarfHex: 0xdc2626, hatStyle: 'cap', capHex: 0x1e40af, hasLantern: true,
    greeting: '"Halo Mas! Kebetulan saya masih jaga di SPBU Pegunungan Pinus. Mau isi penuh atau isi botol darurat?"',
    loreLines: [
      '"Semalam mobil putih temanmu lewat ngebut ke atas tanjakan pinus—tak lama terdengar suara rem mendadak."',
      '"Katanya di pinus sebelah utara ada sosok pocong bermata merah menyala yang mengejar siapa saja yang jalan kaki!"',
      '"Kalau terpaksa lari dikejar pocong waktu jalan kaki, terus saja lari menjauh—lama-lama dia hilang tertinggal di kabut."'
    ],
    tipText: '"Selalu sedia bensin penuh sebelum melewati kelokan jurang tebing barat agar tidak mogok di tempat gelap."'
  });
  buildGasStation(GAS_STATIONS[2], 'SPBU LEMBAH TIMUR', {
    id: 'masYoga',
    name: 'Mas Yoga',
    role: 'Petugas SPBU Lembah Timur',
    shirtHex: 0x0f766e, scarfHex: 0xf59e0b, hatStyle: 'cap', capHex: 0x115e59, hasLantern: true,
    greeting: '"Selamat datang di SPBU Lembah Timur, Mas! Sebelum tembus ke simpang danau atau balik arah, mau isi bensin dulu?"',
    loreLines: [
      '"Jalur lembah timur ini sering berkabut tebal kalau sudah lewat magrib, banyak pemotor nyasar gara-gara pohon tumbang di dekat situ."',
      '"Kemarin saya lihat mobil sedan putih berputar-putar di persimpangan timur laut seolah sedang mencari jalan memotong ke kampung tengah."',
      '"Kalau mesin terasa berat di tanjakan berbatu, periksa indikator bahan bakar dan sempatkan isi penuh di sini."'
    ],
    tipText: '"Area SPBU punya lampu kanopi terang—tempat aman untuk beristirahat sejenak kalau kabut hutan mulai memekat."'
  });
  buildGasStation(GAS_STATIONS[3], 'POM MINI TEPI DANAU BARAT', {
    id: 'kangDedi',
    name: 'Kang Dedi',
    role: 'Penjaga Pom Danau Barat',
    shirtHex: 0xb45309, scarfHex: 0x1e293b, hatStyle: 'cap', capHex: 0x92400e, hasLantern: true,
    greeting: '"Malam, Mas! Saya jaga di Pom Mini Tepi Danau Barat sampai tengah malam. Tangki masih aman atau sekalian isi penuh?"',
    loreLines: [
      '"Persis di depan sana jalur mulai masuk tikungan tebing jurang yang rawan longsor kalau hujan deras."',
      '"Air danau sebelah barat sering memantulkan cahaya aneh waktu kabut turun—warga sini jarang berani jalan kaki sendirian di tepiannya."',
      '"Kalaupun bensin hampir habis di jalan, tekan saja tombol isi darurat dari botol cadangan kalau sempat beli di petugas."'
    ],
    tipText: '"Pastikan bahan bakar cukup dan lampu jauh menyala sebelum memasuki jalur tebing jurang sebelah barat."'
  });
  buildGasStation(GAS_STATIONS[4], 'SPBU PASAR DESA SELATAN', {
    id: 'mangUcup',
    name: 'Mang Ucup',
    role: 'Petugas SPBU Pasar Selatan',
    shirtHex: 0x0e7490, scarfHex: 0xfde047, hatStyle: 'cap', capHex: 0x155e75, hasLantern: true,
    greeting: '"Halo Mas! Ini jalur baru ke Pasar Malam & Kebun Teh Selatan. Mau isi bensin penuh sebelum lanjut?"',
    loreLines: [
      '"Kalau lapar atau capek lihat kabut, di depan sana ada Pasar Desa Alas Kabut yang lampunya masih terang."',
      '"Lewat bukit teh ke utara nanti tembus terowongan batu yang panjang—nyalakan lampu jauh sebelum masuk terowongan!"',
      '"Dekat pasar juga sudah dibangun Mushola Al-Ikhlas buat berlindung kalau diganggu sosok penunggu jalan."'
    ],
    tipText: '"Isi penuh di sini sebelum memutari lingkar luar timur lewat terowongan batu!"'
  });
  buildGasStation(GAS_STATIONS[5], 'POM MINI LINTAS BARAT', {
    id: 'pakTono',
    name: 'Pak Tono',
    role: 'Penjaga Pom Lintas Barat',
    shirtHex: 0x4338ca, scarfHex: 0x38bdf8, hatStyle: 'cap', capHex: 0x312e81, hasLantern: true,
    greeting: '"Malam, Mas! Pom Mini Lintas Barat siap bantu isi bensin atau botol darurat."',
    loreLines: [
      '"Di sebelah barat sana ada Pabrik Pengolahan Kayu Tua yang sudah lama tutup, mesin gergajinya kadang bunyi sendiri."',
      '"Kalau masuk ke area pabrik atau kuburan utara, selalu awasi sekitar dan jangan ragu lari ke mushola terdekat."',
      '"Jalan raya lingkar luar ini lebar, enak buat tancap gas tapi tetap waspada kabut mendadak."'
    ],
    tipText: '"Cek peta [Tab] — semua jalur lingkar luar sekarang terhubung langsung ke jalan utama."'
  });
}

// 4 Roadside Sacred Sanctuary Musholas (Enter to instantly banish all chasing/nearby ghosts!)
export const musholaZones = [];
{
  const mTex = generateMusholaTextureSet(256, maxAniso);
  const musholaWallMat = new THREE.MeshStandardMaterial({
    map: mTex.wallMap, normalMap: mTex.wallNormal,
    normalScale: new THREE.Vector2(1.15, 1.15), roughness: 0.78
  });
  const musholaRoofMat = new THREE.MeshStandardMaterial({
    map: mTex.roofMap, normalMap: mTex.roofNormal,
    normalScale: new THREE.Vector2(1.35, 1.35), roughness: 0.72
  });
  const musholaGlassMat = new THREE.MeshStandardMaterial({
    map: mTex.glassMap, emissiveMap: mTex.glassEmissive,
    emissive: new THREE.Color(0xffc966), emissiveIntensity: 0.85,
    roughness: 0.25, metalness: 0.15
  });
  const musholaTileMat = new THREE.MeshStandardMaterial({
    map: mTex.tileMap, roughness: 0.62, metalness: 0.05
  });
  const musholaCarpetMat = new THREE.MeshStandardMaterial({
    map: mTex.carpetMap, roughness: 0.94
  });
  const musholaStoneMat = new THREE.MeshStandardMaterial({
    map: mossyBrickTex.map, normalMap: mossyBrickTex.normalMap,
    normalScale: new THREE.Vector2(1.25, 1.25), color: 0x7a8078, roughness: 0.92
  });
  const musholaTeakMat = new THREE.MeshStandardMaterial({
    map: plankTex.map, normalMap: plankTex.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1), color: 0x6b4426, roughness: 0.68
  });
  const musholaGoldMat = new THREE.MeshStandardMaterial({
    color: 0xeab308, metalness: 0.84, roughness: 0.24
  });
  const musholaWhiteRimMat = new THREE.MeshStandardMaterial({
    color: 0xf4efe4, roughness: 0.72
  });
  const musholaLampBulbMat = new THREE.MeshBasicMaterial({ color: 0xfff0b8 });
  const drumSkinMat = new THREE.MeshStandardMaterial({ color: 0xe7d9be, roughness: 0.85 });

  function buildMushola(anchor) {
    const g = new THREE.Group();
    g.position.set(anchor.x, anchor.y - 0.16, anchor.z);
    const rotY = Math.atan2(anchor.roadX - anchor.x, anchor.roadZ - anchor.z);
    g.rotation.y = rotY;
    worldGroup.add(g);

    addDirtTrailToAnchor(g, anchor);

    // Soft dirt/gravel courtyard apron around mushola
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 14.5), expDirtMat);
    yard.rotation.x = -Math.PI / 2; yard.position.set(0, 0.03, 0.4); yard.receiveShadow = true; g.add(yard);

    // Raised stone-clad plinth & patterned ceramic serambi floor (+Z is entrance facing road)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.24, 7.2), musholaStoneMat);
    plinth.position.set(0, 0.12, 0.55); plinth.receiveShadow = true; g.add(plinth);
    const porchFloor = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.06, 2.35), musholaTileMat);
    porchFloor.position.set(0, 0.26, 2.90); porchFloor.receiveShadow = true; g.add(porchFloor);

    // Wide gentle stone-tile entrance steps (center opening)
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.12, 0.65), musholaTileMat);
    step1.position.set(0, 0.07, 4.35); g.add(step1);

    // Main prayer hall floor covered in emerald patterned sajadah carpet (y = 0.28)
    const hallFloor = new THREE.Mesh(new THREE.BoxGeometry(4.95, 0.06, 4.75), musholaCarpetMat);
    hallFloor.position.set(0, 0.26, -0.58); hallFloor.receiveShadow = true; g.add(hallFloor);

    // Prayer hall walls (w = 5.1, d = 4.9, h = 2.85, open 1.95m doorway at +Z)
    const w = 5.1, d = 4.9, h = 2.85, wt = 0.20, doorW = 1.96;
    const wallY = 0.24 + h * 0.5;
    const sideW = (w - doorW) * 0.5;

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, wt), musholaWallMat);
    backWall.position.set(0, wallY, -0.58 - d * 0.5); backWall.castShadow = true; backWall.receiveShadow = true; g.add(backWall);

    // Protruding Mihrab alcove on back wall (-Z) for authentic mosque silhouette
    const mihrabBox = new THREE.Mesh(new THREE.BoxGeometry(2.05, h * 0.92, 0.78), musholaWallMat);
    mihrabBox.position.set(0, 0.24 + h * 0.46, -0.58 - d * 0.5 - 0.36); mihrabBox.castShadow = true; g.add(mihrabBox);
    const mihrabCrown = new THREE.Mesh(new THREE.ConeGeometry(1.38, 0.72, 4), musholaRoofMat);
    mihrabCrown.position.set(0, 0.24 + h * 0.92 + 0.36, -0.58 - d * 0.5 - 0.36); mihrabCrown.rotation.y = Math.PI / 4; g.add(mihrabCrown);
    // Decorative arched Mihrab niche panel inside back wall facing worshippers
    const mihrabArch = new THREE.Mesh(new THREE.BoxGeometry(1.36, 2.08, 0.08), musholaGlassMat);
    mihrabArch.position.set(0, 1.32, -0.58 - d * 0.5 + 0.12); g.add(mihrabArch);
    // Small wooden Qur'an shelf & rehal table near mihrab
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.42), musholaTeakMat);
    shelf.position.set(1.52, 0.62, -2.55); g.add(shelf);

    for (const s of [-1, 1]) {
      // Left & right main walls
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(wt, h, d), musholaWallMat);
      sideWall.position.set(s * w * 0.5, wallY, -0.58); sideWall.castShadow = true; sideWall.receiveShadow = true; g.add(sideWall);

      // Twin carved Islamic lattice & glowing stained-glass windows on both side walls!
      for (const wzOff of [-1.25, 0.75]) {
        const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.28, 1.15), musholaTeakMat);
        winFrame.position.set(s * w * 0.5, 1.68, -0.58 + wzOff); g.add(winFrame);
        const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.30, 1.12, 0.98), musholaGlassMat);
        winGlass.position.set(s * w * 0.5, 1.68, -0.58 + wzOff); g.add(winGlass);
      }

      // Front flanking walls & glowing front stained-glass windows
      const fw = new THREE.Mesh(new THREE.BoxGeometry(sideW, h, wt), musholaWallMat);
      fw.position.set(s * (doorW * 0.5 + sideW * 0.5), wallY, -0.58 + d * 0.5); fw.castShadow = true; g.add(fw);
      const fWin = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.16, 0.28), musholaGlassMat);
      fWin.position.set(s * (doorW * 0.5 + sideW * 0.5), 1.68, -0.58 + d * 0.5); g.add(fWin);

      // Low serambi balustrade parapet on left/right of entrance steps
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.68, 0.14), musholaWallMat);
      rail.position.set(s * 2.15, 0.60, 4.02); g.add(rail);
      const railCap = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.08, 0.20), musholaTeakMat);
      railCap.position.set(s * 2.15, 0.96, 4.02); g.add(railCap);
    }

    // Open arched entrance doorway frame & carved lintel
    const doorHead = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.34, 0.68, 0.28), musholaTeakMat);
    doorHead.position.set(0, 0.24 + h - 0.32, -0.58 + d * 0.5); g.add(doorHead);
    const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.16, 0.44, 0.30), musholaGlassMat);
    doorGlass.position.set(0, 0.24 + h - 0.32, -0.58 + d * 0.5); g.add(doorGlass);
    for (const s of [-1, 1]) {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.16, h, 0.28), musholaTeakMat);
      jamb.position.set(s * (doorW * 0.5 + 0.06), wallY, -0.58 + d * 0.5); g.add(jamb);
    }

    // Serambi Carved Teakwood Soko Guru Pillars & Roof Overhang
    [[-2.95, 4.02], [2.95, 4.02], [-2.95, 1.88], [2.95, 1.88]].forEach(([px, pz]) => {
      const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.32), musholaStoneMat);
      colBase.position.set(px, 0.39, pz); g.add(colBase);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.68, 8), musholaTeakMat);
      col.position.set(px, 1.80, pz); col.castShadow = true; g.add(col);
    });
    const porchEave = new THREE.Mesh(new THREE.BoxGeometry(6.55, 0.18, 2.65), musholaRoofMat);
    porchEave.position.set(0, 3.12, 2.95); porchEave.rotation.x = 0.12; g.add(porchEave);
    const fasciaTrim = new THREE.Mesh(new THREE.BoxGeometry(6.62, 0.14, 0.12), musholaWhiteRimMat);
    fasciaTrim.position.set(0, 2.96, 4.24); g.add(fasciaTrim);

    // Two-tier Javanese Limasan Roof + Golden Onion Dome + Crescent Spire
    const rCenterZ = -0.35;
    const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(4.55, 1.45, 4), musholaRoofMat);
    lowerRoof.position.set(0, 3.68, rCenterZ); lowerRoof.rotation.y = Math.PI / 4; lowerRoof.castShadow = true; g.add(lowerRoof);
    const midNeck = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.48, 3.15), musholaGlassMat);
    midNeck.position.set(0, 4.46, rCenterZ); g.add(midNeck);
    const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(2.65, 1.05, 4), musholaRoofMat);
    upperRoof.position.set(0, 5.15, rCenterZ); upperRoof.rotation.y = Math.PI / 4; upperRoof.castShadow = true; g.add(upperRoof);

    // Octagonal drum + Golden Onion Dome & Finial
    const domeDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.05, 0.56, 8), musholaWhiteRimMat);
    domeDrum.position.set(0, 5.82, rCenterZ); g.add(domeDrum);
    const domeBulb = new THREE.Mesh(new THREE.SphereGeometry(0.96, 16, 12), musholaGoldMat);
    domeBulb.position.set(0, 6.45, rCenterZ); domeBulb.scale.set(1.0, 1.18, 1.0); g.add(domeBulb);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.06, 0.72, 6), musholaGoldMat);
    spire.position.set(0, 7.62, rCenterZ); g.add(spire);
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 6, 14, Math.PI * 1.45), musholaGoldMat);
    crescent.position.set(0, 8.02, rCenterZ); crescent.rotation.z = Math.PI * 0.25; g.add(crescent);

    // Traditional Wooden Bedug on Left Serambi & Wudhu Fountain Trough on Right Side
    const bedugRack = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.92, 0.16), musholaTeakMat);
    bedugRack.position.set(-2.05, 0.72, 3.05); g.add(bedugRack);
    const bedugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.96, 12), musholaTeakMat);
    bedugBody.rotation.z = Math.PI / 2; bedugBody.position.set(-2.05, 0.96, 3.05); g.add(bedugBody);
    const bedugHead = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.99, 12), drumSkinMat);
    bedugHead.rotation.z = Math.PI / 2; bedugHead.position.set(-2.05, 0.96, 3.05); g.add(bedugHead);

    const wudhuWall = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.65, 1.65), musholaStoneMat);
    wudhuWall.position.set(3.45, 0.33, 0.85); g.add(wudhuWall);
    const wudhuWater = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.35), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.15, metalness: 0.45 }));
    wudhuWater.rotation.x = -Math.PI / 2; wudhuWater.position.set(3.45, 0.67, 0.85); g.add(wudhuWater);

    // Warm Porch Lantern + Glowing Interior Chandelier
    const porchLamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), musholaLampBulbMat);
    porchLamp.position.set(0, 2.86, 3.55); g.add(porchLamp);
    const innerChandelier = new THREE.Mesh(new THREE.SphereGeometry(0.20, 10, 8), musholaLampBulbMat);
    innerChandelier.position.set(0, 2.75, -0.58); g.add(innerChandelier);
    const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 6), musholaGoldMat);
    lampCord.position.set(0, 3.02, -0.58); g.add(lampCord);

    // Engraved Wood Nameplate Sign above Porch Entrance
    const signCan = document.createElement('canvas');
    signCan.width = 512; signCan.height = 112;
    const sCtx = signCan.getContext('2d');
    sCtx.fillStyle = '#064e3b'; sCtx.fillRect(0, 0, 512, 112);
    sCtx.strokeStyle = '#eab308'; sCtx.lineWidth = 5; sCtx.strokeRect(6, 6, 500, 100);
    sCtx.fillStyle = '#fef08a'; sCtx.font = 'bold 31px sans-serif'; sCtx.textAlign = 'center';
    sCtx.fillText(`🕌 ${anchor.name.toUpperCase()}`, 256, 52);
    sCtx.fillStyle = '#a7f3d0'; sCtx.font = 'bold 17px sans-serif';
    sCtx.fillText('TEMPAT SUCI • AMAN DARI GANGGUAN HANTU', 256, 88);
    const signTex = new THREE.CanvasTexture(signCan); signTex.encoding = THREE.sRGBEncoding;
    const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.70), new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }));
    signBoard.position.set(0, 3.16, 4.30); g.add(signBoard);

    g.updateMatrixWorld(true);
    const porchLightPos = new THREE.Vector3(0, 2.65, 3.4).applyMatrix4(g.matrixWorld);
    const innerLightPos = new THREE.Vector3(0, 2.55, -0.58).applyMatrix4(g.matrixWorld);
    registerWarmLight(porchLightPos.x, porchLightPos.y, porchLightPos.z, 0xffd27d, 1.35, 24);
    registerWarmLight(innerLightPos.x, innerLightPos.y, innerLightPos.z, 0xffe59c, 1.45, 20);

    // Car solid wall perimeter obstacles (leaves the front steps, serambi entrance, doorway & interior open to walk in!)
    const pushSolidPoint = (lx, lz, rad) => {
      const wp = new THREE.Vector3(lx, 0, lz).applyMatrix4(g.matrixWorld);
      addSolidObstacle(wp.x, wp.z, rad);
    };
    pushSolidPoint(0, -3.35, 0.95);     // back mihrab exterior
    pushSolidPoint(-2.55, -2.55, 0.72); // back-left corner
    pushSolidPoint(2.55, -2.55, 0.72);  // back-right corner
    pushSolidPoint(-2.55, -0.58, 0.72); // left outer wall
    pushSolidPoint(2.55, -0.58, 0.72);  // right outer wall
    pushSolidPoint(-2.25, 1.87, 0.65);  // front-left wall (clear of 1.96m center doorway)
    pushSolidPoint(2.25, 1.87, 0.65);   // front-right wall
    pushSolidPoint(-2.95, 4.02, 0.55);  // front-left serambi pillar
    pushSolidPoint(2.95, 4.02, 0.55);   // front-right serambi pillar
    pushSolidPoint(3.45, 0.85, 0.75);   // wudhu basin
    const pushWallOBB = (lx, lz, hx, hz) => {
      const wp = new THREE.Vector3(lx, 0, lz).applyMatrix4(g.matrixWorld);
      registerWalkBox(wp.x, wp.z, rotY, hx, hz);
    };
    pushWallOBB(0, -0.58 - d * 0.5, w * 0.5, wt * 0.55); // back wall
    pushWallOBB(-w * 0.5, -0.58, wt * 0.55, d * 0.5);     // left wall
    pushWallOBB(w * 0.5, -0.58, wt * 0.55, d * 0.5);      // right wall
    pushWallOBB(-(doorW * 0.5 + sideW * 0.5), -0.58 + d * 0.5, sideW * 0.5, wt * 0.55); // front-left wall
    pushWallOBB(+(doorW * 0.5 + sideW * 0.5), -0.58 + d * 0.5, sideW * 0.5, wt * 0.55); // front-right wall
    pushWallOBB(-2.15, 4.02, 0.90, 0.16); // left serambi rail
    pushWallOBB(+2.15, 4.02, 0.90, 0.16); // right serambi rail
    pushWallOBB(3.45, 0.85, 0.62, 0.88);  // wudhu basin

    musholaZones.push({
      id: anchor.id,
      name: anchor.name,
      x: anchor.x,
      z: anchor.z,
      cosR: Math.cos(rotY),
      sinR: Math.sin(rotY)
    });
    exploreZones.push({
      id: anchor.id,
      name: anchor.name,
      peaceful: true,
      isMushola: true,
      group: g,
      x: anchor.x,
      y: anchor.y,
      z: anchor.z,
      radius: 18,
      patPts: []
    });
  }

  MUSHOLA_LIST.forEach((ms) => buildMushola(ms));
}

// =========================================================================
// 5F. EXPANDED OUTER HIGHWAYS LANDMARKS (MODULAR PER SECTOR IN js/sectors/)
// =========================================================================

  export const createZoneBase = (anchor, yardSize = 28, targetGroup = worldGroup) => {
    const g = new THREE.Group();
    g.position.set(anchor.x, anchor.y - 0.16, anchor.z);
    const rotY = Math.atan2(anchor.roadX - anchor.x, anchor.roadZ - anchor.z);
    g.rotation.y = rotY;
    targetGroup.add(g);
    addDirtTrailToAnchor(g, anchor);
    const yd = new THREE.Mesh(new THREE.PlaneGeometry(yardSize, yardSize), expDirtMat);
    yd.rotation.x = -Math.PI / 2; yd.position.y = 0.03; yd.receiveShadow = true; g.add(yd);
    return { g, rotY };
  };

  export const buildTownHouse = (parentGroup, wx, wz, rotY, opts = {}) => {
    const wy = computeWorldTerrainHeight(wx, wz) - 0.12;
    const w = opts.w || 7.6;
    const d = opts.d || 6.6;
    const floors = opts.floors || 1;
    const h = floors === 2 ? 5.9 : 3.35;
    const wallMat = opts.teal ? townWallTealMat : townWallCremaMat;

    const g = new THREE.Group();
    g.position.set(wx, wy, wz);
    g.rotation.y = rotY;
    parentGroup.add(g);

    const pad = new THREE.Mesh(new THREE.BoxGeometry(w + 2.2, 0.18, d + 2.6), industrialConcreteMat);
    pad.position.set(0, 0.09, 0.3); pad.receiveShadow = true; g.add(pad);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    body.position.set(0, h * 0.5 + 0.18, 0); body.castShadow = true; body.receiveShadow = true; g.add(body);

    const winLitMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
    const winDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.2 });
    for (let fl = 0; fl < floors; fl++) {
      const wyPos = 1.65 + fl * 2.75;
      for (const sx of [-w * 0.28, w * 0.28]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.92, 0.12), fl === 0 ? winLitMat : winDarkMat);
        win.position.set(sx, wyPos, d * 0.5 + 0.02); g.add(win);
      }
    }
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 0.12), expWallDarkPlankMat);
    door.position.set(0, 1.28, d * 0.5 + 0.02); g.add(door);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.14, 1.75), tinGalvMat);
    canopy.position.set(0, 2.85, d * 0.5 + 0.85); canopy.rotation.x = 0.14; g.add(canopy);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 2.1, 4), expRoofMat);
    roof.position.set(0, h + 1.2, 0); roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);

    if (opts.signLabel) {
      const c = document.createElement('canvas'); c.width = 512; c.height = 128;
      const sc = c.getContext('2d');
      sc.fillStyle = '#0f172a'; sc.fillRect(0, 0, 512, 128);
      sc.strokeStyle = '#38bdf8'; sc.lineWidth = 8; sc.strokeRect(6, 6, 500, 116);
      sc.fillStyle = '#f8fafc'; sc.font = 'bold 40px sans-serif'; sc.textAlign = 'center';
      sc.fillText(opts.signLabel, 256, 78);
      const st = new THREE.CanvasTexture(c); st.encoding = THREE.sRGBEncoding;
      const sb = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.82, 0.10), new THREE.MeshBasicMaterial({ map: st }));
      sb.position.set(0, 3.25, d * 0.5 + 0.9); g.add(sb);
    }

    addWorldWallCollider(g, 0, 0, rotY, w * 0.52, d * 0.52, 'town-building');
    if (opts.hidingSpot) {
      g.updateMatrixWorld(true);
      const hp = new THREE.Vector3(0, 0, d * 0.5 + 1.15).applyMatrix4(g.matrixWorld);
      HIDING_SPOTS.push({ x: hp.x, z: hp.z, r: 2.1, label: opts.hideLabel || 'Teras Ruko Teduh', sectorTag: RT.activeSectorBuildTag });
    }
    return g;
  };

  export const buildStreetLampRow = (parentGroup, frames, uStart, uEnd, step = 12, sideSign = 0) => {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.4 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const sides = sideSign === 0 ? [-1, 1] : [sideSign];
    const iStart = Math.max(0, Math.floor(uStart * (frames.length - 1)));
    const iEnd = Math.min(frames.length - 1, Math.floor(uEnd * (frames.length - 1)));
    for (let i = iStart; i <= iEnd; i += step) {
      const f = frames[i];
      for (const s of sides) {
        const px = f.x + f.rx * (f.halfW + 1.45) * s;
        const pz = f.z + f.rz * (f.halfW + 1.45) * s;
        const py = computeWorldTerrainHeight(px, pz);
        const lg = new THREE.Group();
        lg.position.set(px, py, pz);
        lg.rotation.y = f.heading + (s > 0 ? Math.PI / 2 : -Math.PI / 2);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 5.2, 7), poleMat);
        post.position.y = 2.6; lg.add(post);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 1.45), poleMat);
        arm.position.set(0, 5.05, 0.65); lg.add(arm);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.48), bulbMat);
        head.position.set(0, 4.95, 1.28); lg.add(head);
        parentGroup.add(lg);
        addSolidObstacle(px, pz, 0.35);
        if ((i / step) % 3 === 0) registerWarmLight(px, py + 4.6, pz, 0xfde68a, 1.15, 26);
      }
    }
  };

  // =========================================================================
  // DYNAMIC MODULAR SECTOR LOADER + MONUMENTAL BORDER GAPURAS (SEPARATE FILES)
  // =========================================================================
  window.__SECTOR_BUILDERS = window.__SECTOR_BUILDERS || {};
  export const loadedSectorScripts = {};
  export const SECTOR_META = {
    pasar: { key: 'pasar', branchId: 3, file: 'src/sectors/sector-pasar-teh.ts', code: 'STAGE 1 • PASAR MALAM', title: 'Pasar Malam & Kampung Pemetik Teh', sub: 'Alun-alun pasar terbengkalai, kampung pekerja & rumah mandor', accent: 0xfb7185, accentCss: '#fb7185' },
    kebun_teh: { key: 'kebun_teh', branchId: 9, file: 'src/sectors/sector-kebun-teh.ts', code: 'STAGE 2 • KEBUN TEH', title: 'Perkebunan Teh & Gudang Pengeringan', sub: 'Portal perkebunan, kebun teh berteras & gudang tua gelap', accent: 0x34d399, accentCss: '#34d399' },
    gardu: { key: 'gardu', branchId: 4, file: 'src/sectors/sector-gardu.ts', code: 'SEKTOR GARDU TIMUR', title: 'Terowongan & Gardu Induk Timur', sub: 'Terowongan batu panjang & kompleks trafo tegangan tinggi', accent: 0x60a5fa, accentCss: '#60a5fa' },
    kuburan: { key: 'kuburan', branchId: 5, file: 'src/sectors/sector-kuburan.ts', code: 'SEKTOR RAWA & MAKAM', title: 'Rawa, Dusun Kosong & Kuburan Keramat', sub: 'Kios Pak Mamat (bensin & arah), bangunan kosong & makam keramat', accent: 0x2dd4bf, accentCss: '#2dd4bf' },
    pabrik: { key: 'pabrik', branchId: 6, file: 'src/sectors/sector-pabrik.ts', code: 'SEKTOR INDUSTRI BARAT', title: 'Kawasan Industri Pabrik Kayu', sub: 'Deretan hanggar sawmill, cerobong bata & kontainer tua', accent: 0xf97316, accentCss: '#f97316' },
    menara: { key: 'menara', branchId: 7, file: 'src/sectors/sector-menara.ts', code: 'SEKTOR KOTA SELATAN', title: 'Kota Lereng & Menara Pandang Selatan', sub: 'Kawasan pertokoan, perumahan kolonial & menara suar bukit', accent: 0xa3e635, accentCss: '#a3e635' },
    sekolah: { key: 'sekolah', branchId: 8, file: 'src/sectors/sector-sekolah.ts', code: 'SEKTOR SEKOLAH TUA', title: 'Kompleks Sekolah Kolonial (1938)', sub: 'Gerbang besi berkarat, lapangan upacara & gedung U terbengkalai', accent: 0xe879f9, accentCss: '#e879f9' }
  };

  export let activeOuterSectorKey = null;
  export let activeOuterSectorGroup = null;
  export let activeOuterSectorDispose = null;
  export const activeSectorInteractables = [];

  export function disposeGroupHierarchy(obj) {
    const sharedSet = new Set([
      tinRustMat, tinGalvMat, tarpBlueMat, tarpRedMat, graveyardStoneMat,
      ironRustMat, industrialConcreteMat, teaHedgeMat, townWallCremaMat, townWallTealMat,
      expDirtMat, expPlankMat, expWoodMat, expWallMat, expWallDarkPlankMat, expWallLimeMat,
      expRoofMat, expRoofThatchMat, expRoofSlateMat, expStoneWellMat, colonialPlinthMat, oakBarkMat, rockMat,
      grassTuftMat, pineCrownLeafMat, treeCrownLeafMat, teaCrownLeafMat,
      glbSharedAssets.oakLeafMat, glbSharedAssets.oakBarkMat,
      colonialTileMat, mandorBorderTileMat, mandorSlateTileMat, starTileMat, ochreCarpetTileMat, plainCementTileMat,
      colonialRoofMat, colonialPlasterMat, colonialIntMat, colonialTrimMat,
      colonialDoorMat, colonialShutterMat, colonialGlassDarkMat, colonialHandleMat,
      cardboardBoxMat, woodCrateMat, wornFabricMat, wornMattressMat, getSharedContactShadowMat(),
      ...glbSharedItemAssets.protectedMats
    ]);
    const sharedGeoSet = new Set([
      grassTuftGeo, shrubGeo, forkedTrunkGeo, broadleafCrownGeo,
      ...glbSharedAssets.bushLeafNear, ...glbSharedAssets.bushLeafFar, ...glbSharedAssets.bushStemNear, ...glbSharedAssets.bushStemFar,
      ...glbSharedAssets.teaLeafNear, ...glbSharedAssets.teaLeafFar, ...glbSharedAssets.teaStemNear, ...glbSharedAssets.teaStemFar,
      ...glbSharedAssets.treeTrunkNear, ...glbSharedAssets.treeLeafNear,
      ...glbSharedItemAssets.protectedGeos,
      colDoorHandleGeo, colChairSeatGeo, colChairBackGeo,
      colChairLegGeo, colCrateGeo, colPailGeo, colBushGeo,
      getSharedContactShadowGeo()
    ]);
    const sharedTexSet = new Set([getSharedContactShadowTexture()]);
    sharedSet.forEach((m) => {
      if (!m) return;
      for (const k of ['map', 'normalMap', 'bumpMap', 'roughnessMap', 'emissiveMap', 'alphaMap']) {
        if (m[k]) sharedTexSet.add(m[k]);
      }
    });
    const disposedMats = new Set();
    const disposedTexs = new Set();
    const disposeMatAndTex = (m) => {
      if (!m || sharedSet.has(m) || disposedMats.has(m)) return;
      disposedMats.add(m);
      for (const k of ['map', 'normalMap', 'bumpMap', 'roughnessMap', 'emissiveMap', 'alphaMap']) {
        const tex = m[k];
        if (tex && !sharedTexSet.has(tex) && !disposedTexs.has(tex) && typeof tex.dispose === 'function') {
          disposedTexs.add(tex);
          tex.dispose();
        }
      }
      if (typeof m.dispose === 'function') m.dispose();
    };
    obj.traverse((ch) => {
      if (ch.geometry && !sharedGeoSet.has(ch.geometry) && typeof ch.geometry.dispose === 'function') ch.geometry.dispose();
      if (ch.material) {
        if (Array.isArray(ch.material)) ch.material.forEach(disposeMatAndTex);
        else disposeMatAndTex(ch.material);
      }
    });
  }

  export function unloadActiveOuterSector() {
    if (!activeOuterSectorKey) return;
    const tag = activeOuterSectorKey;
    try { if (activeOuterSectorDispose) activeOuterSectorDispose(); } catch (_) {}
    if (activeOuterSectorGroup) {
      worldGroup.remove(activeOuterSectorGroup);
      disposeGroupHierarchy(activeOuterSectorGroup);
    }
    for (let i = activeFoliageSwappers.length - 1; i >= 0; i--) {
      if (!activeFoliageSwappers[i].group || !activeFoliageSwappers[i].group.parent) {
        activeFoliageSwappers.splice(i, 1);
      }
    }
    clearSolidObstaclesByTag(tag);
    clearWarmLightsByTag(tag);
    for (let i = walkBoxes.length - 1; i >= 0; i--) if (walkBoxes[i].sectorTag === tag) walkBoxes.splice(i, 1);
    for (let i = SHACK_DAMAGE_LIST.length - 1; i >= 0; i--) if (SHACK_DAMAGE_LIST[i].sectorTag === tag) SHACK_DAMAGE_LIST.splice(i, 1);
    for (let i = NPCS.length - 1; i >= 0; i--) if (NPCS[i].sectorTag === tag) NPCS.splice(i, 1);
    for (let i = HIDING_SPOTS.length - 1; i >= 0; i--) if (HIDING_SPOTS[i].sectorTag === tag) HIDING_SPOTS.splice(i, 1);
    for (let i = exploreZones.length - 1; i >= 0; i--) if (exploreZones[i].sectorTag === tag) exploreZones.splice(i, 1);
    for (let i = colonialHouses.length - 1; i >= 0; i--) if (colonialHouses[i].sectorTag === tag) colonialHouses.splice(i, 1);
    for (let i = colonialDoors.length - 1; i >= 0; i--) if (colonialDoors[i].sectorTag === tag) colonialDoors.splice(i, 1);
    for (let i = colonialProps.length - 1; i >= 0; i--) if (colonialProps[i].sectorTag === tag) colonialProps.splice(i, 1);
    RT.sectorProps.length = 0;
    RT.carriedProp = null;
    RT.activeZombieHook?.clear();
    activeSectorInteractables.length = 0;
    RT.activeSectorFloorFn = null;
    RT.activeSectorUpdateFn = null;
    RT.activeSectorWalkResolveFn = null;
    RT.indoorDarkness = 0;
    RT.colonialIndoorDarkness = 0;
    activeOuterSectorKey = null;
    RT.activeOuterSectorKey = null;
    activeOuterSectorGroup = null;
    activeOuterSectorDispose = null;
    document.getElementById('tunnel-chase-hud')?.classList.remove('show', 'collapse');
  }

  export const loadedSectorBuilders = Object.create(null);
  export const loadedSectorPromises = Object.create(null);

  export const sectorApi = {
    THREE, scene, worldGroup, BRANCH_ROADS, EXPLORE_ANCHORS, HIDING_SPOTS, NPCS,
    exploreZones, randomLootSpots, activeSectorInteractables,
    computeWorldTerrainHeight, sampleVisualTerrainSurfaceY, addDirtTrailToAnchor, buildVillageHouse, createVillagerNPC,
    addCampfireProp, addSolidObstacle, registerWalkBox, registerCarOnlyBox, registerDamageableShack, addWorldWallCollider, resolveWalkBoxes, registerWarmLight,
    registerColonialHouse: (opts: any) => {
      const cosR = Math.cos(opts.rotY || 0), sinR = Math.sin(opts.rotY || 0);
      colonialHouses.push({
        wx: opts.wx,
        wz: opts.wz,
        cosR,
        sinR,
        halfW: opts.halfW,
        minZ: opts.minZ,
        maxZ: opts.maxZ,
        floorY: opts.floorY,
        evalLocal: opts.evalLocal || null,
        sectorTag: RT.activeSectorBuildTag ?? RT.activeOuterSectorKey ?? null
      });
    },
    registerColonialDoor: (opts: any) => {
      colonialDoors.push({
        wx: opts.wx,
        wz: opts.wz,
        pivot: opts.pivot,
        pivot2: opts.pivot2 || null,
        walkBox: opts.walkBox,
        isOpen: false,
        angle: 0,
        targetAngle: 0,
        openAngle: opts.openAngle ?? 1.55,
        label: opts.label || 'Pintu',
        sectorTag: RT.activeSectorBuildTag ?? RT.activeOuterSectorKey ?? null
      });
    },
    spawnZombie: (x, z, heading = 0, opts = {}) => RT.activeZombieHook?.spawn(x, z, heading, opts),
    spawnChainedZombie: (x, z, heading = 0, opts = {}) => RT.activeZombieHook?.spawnChained(x, z, heading, opts),
    setIndoorHooks: (opts = {}) => {
      RT.activeSectorFloorFn = opts.evalFloorY || null;
      RT.activeSectorUpdateFn = opts.update || null;
      RT.activeSectorWalkResolveFn = opts.resolveProps || null;
    },
    setIndoorDarkness: (v) => { RT.indoorDarkness = Math.max(0, Math.min(1, v)); },
    triggerAmbush: (immediateChase = true) => {
      if (RT.story.mode !== 'horror') return;
      const curExp = exploreZones.find((ez) => !ez.peaceful && Math.hypot(RT.player.x - ez.x, RT.player.z - ez.z) < ez.radius + 18);
      if (RT.hooks.triggerPocongAmbush) {
        RT.hooks.triggerPocongAmbush(RT.player.x, RT.player.z, curExp, immediateChase);
      }
    },
    createZoneBase, buildTownHouse, buildColonialHouse, buildStreetLampRow, expPt,
    getStory: () => RT.story,
    sound: {
      playUnlock: () => RT.sound && RT.sound.playUnlock(),
      playNoiseTrap: (soft) => RT.sound && RT.sound.playNoiseTrap(soft),
      playCheckpointChime: () => RT.sound && RT.sound.playCheckpointChime()
    },
    showToast: (msg) => RT.hooks.showToast(msg),
    showSubtitle: (sp, txt, ch, dur) => RT.hooks.showSubtitle(sp, txt, ch, dur),
    updateStoryUI: () => RT.hooks.updateStoryUI(),
    openPadlockModal: (opts) => RT.hooks.openPadlockModal(opts),
    openDocumentModal: (opts) => RT.hooks.openDocumentModal(opts),
    triggerSompralViolation: (reason, sev) => RT.hooks.triggerSompralViolation(reason, sev),
    triggerAmbushAt: (ax, az, immediateChase = true) => {
      if (RT.story.mode !== 'horror') return;
      if (RT.hooks.triggerPocongAmbush) RT.hooks.triggerPocongAmbush(ax, az, null, immediateChase);
    },
    playerPos: () => ({ x: RT.player.x, y: RT.player.y, z: RT.player.z, yaw: RT.player.yaw, onFoot: !!RT.player.onFoot, flashlightOn: !!RT.player.flashlightOn }),
    getCarState: () => ({
      x: RT.car.x,
      y: RT.car.y,
      z: RT.car.z,
      heading: RT.car.heading,
      speed: RT.car.speed,
      onFoot: !!RT.player.onFoot
    }),
    setCarPhysicsTransform: (x: number, y: number, z: number, heading: number, speed = 0) => {
      RT.car.x = x;
      RT.car.y = y;
      RT.car.z = z;
      RT.car.heading = heading;
      RT.car.speed = speed;
      RT.car.knockVx = 0;
      RT.car.knockVz = 0;
      RT.car.curRoadFrame = null;
    },
    placeCarAtBranchU: (branchIdx: number, u: number) => {
      const br = BRANCH_ROADS[branchIdx];
      if (!br || !br.frames || br.frames.length === 0) return;
      const idx = Math.max(0, Math.min(br.frames.length - 1, Math.floor(u * (br.frames.length - 1))));
      const f = br.frames[idx];
      RT.car.x = f.x;
      RT.car.y = f.y;
      RT.car.z = f.z;
      RT.car.heading = f.heading;
      RT.car.speed = 0;
      RT.car.knockVx = 0;
      RT.car.knockVz = 0;
      RT.car.curRoadFrame = f;
    },
    nudgeCarSpeed: (delta: number, shake = 0.06) => {
      RT.car.speed += delta;
      RT.car.shakeIntensity = Math.max(RT.car.shakeIntensity || 0, shake);
    },
    setWindshieldCracked: (cracked: boolean) => {
      RT.hooks.setWindshieldCracked?.(cracked);
    },
    setCarElectricalDisabled: (disabled: boolean) => {
      if (RT.story) RT.story.stage4CarDisabled = !!disabled;
      if (disabled) {
        RT.car.speed = Math.min(RT.car.speed, 2.0);
        RT.cruiseEnabled = false;
      }
      RT.hooks.updateStoryUI?.();
    },
    forceExitCar: () => {
      if (!RT.player.onFoot) RT.hooks.exitCarToFoot?.();
    },
    forceEnterCar: () => {
      if (RT.player.onFoot) RT.hooks.enterCarFromFoot?.();
    },
    setTunnelChaseHud: (opts) => {
      const el = document.getElementById('tunnel-chase-hud');
      if (!el) return;
      if (!opts || !opts.visible) {
        el.classList.remove('show', 'collapse');
        return;
      }
      el.classList.add('show');
      el.classList.toggle('collapse', opts.phase === 'collapse');
      const ph = document.getElementById('tch-phase');
      const dt = document.getElementById('tch-dist');
      const lb = document.getElementById('tch-bar-lbl');
      const fl = document.getElementById('tch-fill');
      const tm = document.getElementById('tch-timer');
      if (ph) ph.textContent = opts.title || 'KEJAR MOBIL PENJAHAT';
      if (dt) dt.textContent = typeof opts.distLeft === 'number' ? `Sisa Terowongan: ${Math.max(0, Math.round(opts.distLeft))} m` : '';
      if (lb) lb.textContent = opts.phase === 'collapse' ? 'Kestabilan Runtuhan Terowongan' : 'Kondisi Mobil Penjahat';
      if (fl) fl.style.width = `${Math.max(0, Math.min(100, (opts.hpFrac ?? 1) * 100))}%`;
      if (tm) {
        if (typeof opts.timerSec === 'number') {
          tm.textContent = `⏱️ TEROWONGAN RUNTUH DALAM ${opts.timerSec.toFixed(1)}s — TANCAP GAS!`;
        } else {
          tm.textContent = '';
        }
      }
    },
    setCutsceneOverlay: (active: boolean) => {
      const c = document.getElementById('story-curtain');
      if (c) c.classList.toggle('active', !!active);
    },
    setDamageVignette: (intensity: number) => {
      const fl = document.getElementById('jumpscare-flash');
      if (!fl) return;
      if (intensity > 0.15) fl.classList.add('active');
      else fl.classList.remove('active');
    },
    clearActiveZombies: () => {
      RT.hooks.clearActiveZombies?.();
    },
    triggerShockStunAt: (x: number, z: number, radius = 3.2, stunSec = 2.4) => {
      return RT.hooks.triggerShockStunAt?.(x, z, radius, stunSec) ?? 0;
    },
    getSound: () => ({
      playGunshot: () => RT.sound?.playGunshot?.(),
      playEmptyClick: () => RT.sound?.playEmptyClick?.(),
      playElectricShock: () => RT.sound?.playElectricShock?.(),
      playWindshieldCrack: () => RT.sound?.playWindshieldCrack?.(),
      playTunnelExplosion: () => RT.sound?.playTunnelExplosion?.(),
      playCrash: (intensity = 0.6) => RT.sound?.playCrash?.(intensity),
      playHorrorSting: () => RT.sound?.playHorrorSting?.()
    }),
    mats: {
      tinRustMat, tinGalvMat, tarpBlueMat, tarpRedMat, graveyardStoneMat,
      ironRustMat, industrialConcreteMat, teaHedgeMat, townWallCremaMat, townWallTealMat,
      expDirtMat, expPlankMat, expWoodMat, expWallMat, expWallDarkPlankMat, expWallLimeMat,
      expRoofMat, expRoofThatchMat, expRoofSlateMat, expStoneWellMat, colonialPlinthMat, oakBarkMat, rockMat,
      grassTuftMat, pineCrownLeafMat, treeCrownLeafMat, teaCrownLeafMat,
      colonialTileMat, mandorBorderTileMat, mandorSlateTileMat, starTileMat, ochreCarpetTileMat, plainCementTileMat,
      colonialRoofMat, colonialPlasterMat, colonialIntMat, colonialTrimMat, colonialDoorMat, colonialShutterMat, colonialGlassDarkMat, colonialHandleMat,
      cardboardBoxMat, woodCrateMat, wornFabricMat, wornMattressMat
    },
    geos: { grassTuftGeo, shrubGeo, compactBushGeo, forkedTrunkGeo, broadleafCrownGeo },
    spawnBushInstances: (
      parent: any,
      spots: Array<{ x: number; y: number; z: number; rotY?: number; sx?: number; sy?: number; sz?: number; tint?: number }>,
      opts: { lowDetail?: boolean; variant?: 'bush' | 'tea'; contactShadow?: boolean; baseTint?: [number, number, number]; fallbackGeo?: any; fallbackMat?: any } = {}
    ) => {
      if (!spots || spots.length === 0) return;
      const baseTint = opts.baseTint || [0.64, 0.74, 0.52];
      const dummy = new THREE.Object3D();
      const col = new THREE.Color();
      const isTea = opts.variant === 'tea';
      const bushGroup = new THREE.Group();
      parent.add(bushGroup);

      const renderBushes = (wantGlb: boolean) => {
        while (bushGroup.children.length > 0) bushGroup.remove(bushGroup.children[0]);
        const nearLeafPool = isTea && glbSharedAssets.teaLeafNear.length > 0 ? glbSharedAssets.teaLeafNear : glbSharedAssets.bushLeafNear;
        const farLeafPool = isTea && glbSharedAssets.teaLeafFar.length > 0 ? glbSharedAssets.teaLeafFar : glbSharedAssets.bushLeafFar;
        const nearStemPool = isTea && glbSharedAssets.teaStemNear.length > 0 ? glbSharedAssets.teaStemNear : glbSharedAssets.bushStemNear;
        const farStemPool = isTea && glbSharedAssets.teaStemFar.length > 0 ? glbSharedAssets.teaStemFar : glbSharedAssets.bushStemFar;
        const useGlb = !!(wantGlb && glbTreeReady && nearLeafPool.length > 0 && glbSharedAssets.oakLeafMat);
        if (useGlb) {
          const geos = (opts.lowDetail && farLeafPool.length > 0) ? farLeafPool : nearLeafPool;
          const stemGeos = (opts.lowDetail && farStemPool.length > 0) ? farStemPool : nearStemPool;
          const buckets: any[][] = geos.map(() => []);
          for (let i = 0; i < spots.length; i++) {
            const sp = spots[i];
            const h = Math.abs(Math.imul(Math.floor(sp.x * 73) ^ Math.floor(sp.z * 139), 2654435761)) >>> 0;
            buckets[h % geos.length].push(sp);
          }
          const stemCol = new THREE.Color();
          for (let gIdx = 0; gIdx < geos.length; gIdx++) {
            const list = buckets[gIdx];
            if (list.length === 0) continue;
            const im = new THREE.InstancedMesh(geos[gIdx], glbSharedAssets.oakLeafMat, list.length);
            const sGeo = stemGeos[gIdx];
            const sim = (sGeo && glbSharedAssets.oakBarkMat) ? new THREE.InstancedMesh(sGeo, glbSharedAssets.oakBarkMat, list.length) : null;
            for (let i = 0; i < list.length; i++) {
              const sp = list[i];
              dummy.position.set(sp.x, sp.y, sp.z);
              dummy.rotation.set(0, sp.rotY || 0, 0);
              dummy.scale.set(sp.sx ?? 1, sp.sy ?? 1, sp.sz ?? 1);
              dummy.updateMatrix();
              im.setMatrixAt(i, dummy.matrix);
              const t = sp.tint ?? 1;
              col.setRGB(baseTint[0] * t, baseTint[1] * t, baseTint[2] * t);
              im.setColorAt(i, col);
              if (sim) {
                sim.setMatrixAt(i, dummy.matrix);
                stemCol.setRGB(0.68 * t, 0.65 * t, 0.62 * t);
                sim.setColorAt(i, stemCol);
              }
            }
            im.instanceMatrix.needsUpdate = true;
            if (im.instanceColor) im.instanceColor.needsUpdate = true;
            bushGroup.add(im);
            if (sim) {
              sim.instanceMatrix.needsUpdate = true;
              if (sim.instanceColor) sim.instanceColor.needsUpdate = true;
              bushGroup.add(sim);
            }
          }
          if (opts.contactShadow !== false && !isTea) {
            const csInst = new THREE.InstancedMesh(getSharedContactShadowGeo(), getSharedContactShadowMat(), spots.length);
            for (let i = 0; i < spots.length; i++) {
              const sp = spots[i];
              const w = Math.max(sp.sx ?? 1, sp.sz ?? 1) * 1.45;
              dummy.position.set(sp.x, sp.y + 0.04, sp.z);
              dummy.rotation.set(0, sp.rotY || 0, 0);
              dummy.scale.set(w, 1, w);
              dummy.updateMatrix();
              csInst.setMatrixAt(i, dummy.matrix);
            }
            csInst.instanceMatrix.needsUpdate = true;
            bushGroup.add(csInst);
          }
          return;
        }

        // Compact proportional procedural foliage for non-tea bushes in Low/Medium or while GLBs load
        const useCompact = opts.variant !== 'tea' && (!opts.fallbackGeo || opts.fallbackGeo === shrubGeo);
        const fbGeo = useCompact ? compactBushGeo : opts.fallbackGeo;
        const fbMat = opts.fallbackMat || treeCrownLeafMat;
        const im = new THREE.InstancedMesh(fbGeo, fbMat, spots.length);
        for (let i = 0; i < spots.length; i++) {
          const sp = spots[i];
          dummy.position.set(sp.x, sp.y, sp.z);
          dummy.rotation.set(0, sp.rotY || 0, 0);
          dummy.scale.set(sp.sx ?? 1, sp.sy ?? 1, sp.sz ?? 1);
          dummy.updateMatrix();
          im.setMatrixAt(i, dummy.matrix);
          const t = sp.tint ?? 1;
          col.setRGB(baseTint[0] * t, baseTint[1] * t, baseTint[2] * t);
          im.setColorAt(i, col);
        }
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        bushGroup.add(im);
      };

      const initGlb = !!(RT.useGlbTrees && glbTreeReady);
      renderBushes(initGlb);
      activeFoliageSwappers.push({ group: bushGroup, lastGlb: initGlb, apply: renderBushes });
    },
    spawnGlbTree: (parent: any, x: number, y: number, z: number, sc: number, rotY: number, opts: { barkHex?: number; leafHex?: number } = {}) => {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      grp.rotation.y = rotY;
      grp.scale.setScalar(sc);
      const useGlb = !!(RT.useGlbTrees && glbTreeReady && glbSharedAssets.treeTrunkNear.length > 0 && glbSharedAssets.oakBarkMat && glbSharedAssets.oakLeafMat);
      if (useGlb) {
        const h = Math.abs(Math.imul(Math.floor(x * 47) ^ Math.floor(z * 113), 2654435761)) >>> 0;
        const idx = h % glbSharedAssets.treeTrunkNear.length;
        const bMat = glbSharedAssets.oakBarkMat.clone();
        bMat.color.setHex(opts.barkHex ?? 0xffffff);
        const lMat = glbSharedAssets.oakLeafMat.clone();
        lMat.color.setHex(opts.leafHex ?? 0xffffff);
        grp.add(new THREE.Mesh(glbSharedAssets.treeTrunkNear[idx], bMat));
        if (glbSharedAssets.treeLeafNear[idx]) grp.add(new THREE.Mesh(glbSharedAssets.treeLeafNear[idx], lMat));
      } else {
        const bMat = oakBarkMat.clone();
        bMat.color.setHex(opts.barkHex ?? 0x3a2f26);
        const lMat = (treeCrownLeafMat || pineCrownLeafMat).clone();
        lMat.color.setHex(opts.leafHex ?? 0x162417);
        grp.add(new THREE.Mesh(forkedTrunkGeo, bMat));
        grp.add(new THREE.Mesh(broadleafCrownGeo, lMat));
      }
      parent.add(grp);
      return grp;
    },
    spawnTreeInstances: (
      parent: any,
      spots: Array<{ x: number; y: number; z: number; rotY?: number; sc?: number; tint?: number }>,
      opts: { baseLeafTint?: [number, number, number] } = {}
    ) => {
      if (!spots || spots.length === 0) return;
      const baseLeafTint = opts.baseLeafTint || [0.84, 0.96, 0.74];
      const dummy = new THREE.Object3D();
      const col = new THREE.Color();
      const treeGroup = new THREE.Group();
      parent.add(treeGroup);

      const renderTrees = (wantGlb: boolean) => {
        while (treeGroup.children.length > 0) treeGroup.remove(treeGroup.children[0]);
        const useGlb = !!(wantGlb && glbTreeReady && glbSharedAssets.treeTrunkNear.length > 0 && glbSharedAssets.oakBarkMat && glbSharedAssets.oakLeafMat);
        if (useGlb) {
          const trunkGeos = glbSharedAssets.treeTrunkNear;
          const leafGeos = glbSharedAssets.treeLeafNear;
          const buckets: any[][] = trunkGeos.map(() => []);
          for (let i = 0; i < spots.length; i++) {
            const sp = spots[i];
            const h = Math.abs(Math.imul(Math.floor(sp.x * 47) ^ Math.floor(sp.z * 113), 2654435761)) >>> 0;
            buckets[h % trunkGeos.length].push(sp);
          }
          for (let gIdx = 0; gIdx < trunkGeos.length; gIdx++) {
            const list = buckets[gIdx];
            if (list.length === 0) continue;
            const tIm = new THREE.InstancedMesh(trunkGeos[gIdx], glbSharedAssets.oakBarkMat, list.length);
            const lIm = leafGeos[gIdx] ? new THREE.InstancedMesh(leafGeos[gIdx], glbSharedAssets.oakLeafMat, list.length) : null;
            for (let i = 0; i < list.length; i++) {
              const sp = list[i];
              const sc = sp.sc ?? 1;
              dummy.position.set(sp.x, sp.y, sp.z);
              dummy.rotation.set(0, sp.rotY || 0, 0);
              dummy.scale.set(sc * 0.96, sc, sc * 0.96);
              dummy.updateMatrix();
              tIm.setMatrixAt(i, dummy.matrix);
              const t = sp.tint ?? 1;
              col.setRGB(0.95 * t, 0.93 * t, 0.90 * t);
              tIm.setColorAt(i, col);
              if (lIm) {
                lIm.setMatrixAt(i, dummy.matrix);
                col.setRGB(baseLeafTint[0] * t, baseLeafTint[1] * t, baseLeafTint[2] * t);
                lIm.setColorAt(i, col);
              }
            }
            tIm.instanceMatrix.needsUpdate = true;
            if (tIm.instanceColor) tIm.instanceColor.needsUpdate = true;
            treeGroup.add(tIm);
            if (lIm) {
              lIm.instanceMatrix.needsUpdate = true;
              if (lIm.instanceColor) lIm.instanceColor.needsUpdate = true;
              treeGroup.add(lIm);
            }
          }
          return;
        }
        const tIm = new THREE.InstancedMesh(forkedTrunkGeo, oakBarkMat, spots.length);
        const lIm = new THREE.InstancedMesh(broadleafCrownGeo, treeCrownLeafMat, spots.length);
        for (let i = 0; i < spots.length; i++) {
          const sp = spots[i];
          const sc = sp.sc ?? 1;
          dummy.position.set(sp.x, sp.y, sp.z);
          dummy.rotation.set(0, sp.rotY || 0, 0);
          dummy.scale.setScalar(sc);
          dummy.updateMatrix();
          tIm.setMatrixAt(i, dummy.matrix);
          lIm.setMatrixAt(i, dummy.matrix);
          const t = sp.tint ?? 1;
          col.setRGB(baseLeafTint[0] * t, baseLeafTint[1] * t, baseLeafTint[2] * t);
          lIm.setColorAt(i, col);
        }
        tIm.instanceMatrix.needsUpdate = true;
        lIm.instanceMatrix.needsUpdate = true;
        if (lIm.instanceColor) lIm.instanceColor.needsUpdate = true;
        treeGroup.add(tIm);
        treeGroup.add(lIm);
      };

      const initGlb = !!(RT.useGlbTrees && glbTreeReady);
      renderTrees(initGlb);
      activeFoliageSwappers.push({ group: treeGroup, lastGlb: initGlb, apply: renderTrees });
    },
    createGlbKey: () => {
      if (glbSharedItemAssets.keyTemplate) {
        return glbSharedItemAssets.keyTemplate.clone(true);
      }
      const k = createRealisticKeyModel();
      k.scale.setScalar(0.68);
      k.rotation.set(Math.PI / 2, 0, 0);
      k.position.y = 0.04;
      return k;
    },
    createGlbCrowbar: () => createGlbCrowbarMesh(),
    createGlbBarrel: (kind = 'auto', height = 0.92) => createGlbBarrelMesh(kind, height),
    createCardboardBox: (seed = 0) => createCardboardBoxMesh(seed),
    createItemAura: (opts) => createItemYellowAura(opts)
  };

  export function prefetchOuterSector(sectorKey) {
    if (!sectorKey || !SECTOR_META[sectorKey]) return Promise.resolve(null);
    if (loadedSectorBuilders[sectorKey]) return Promise.resolve(loadedSectorBuilders[sectorKey]);
    if (loadedSectorPromises[sectorKey]) return loadedSectorPromises[sectorKey];
    const loader = SECTOR_LOADERS[sectorKey];
    if (!loader) return Promise.resolve(null);
    loadedSectorPromises[sectorKey] = loader().then((mod) => {
      loadedSectorBuilders[sectorKey] = mod.buildSector;
      return mod.buildSector;
    });
    return loadedSectorPromises[sectorKey];
  }

  export function softenGroupMaterials(root: THREE.Object3D | null | undefined) {
    if (!root) return;
    const hsl = { h: 0, s: 0, l: 0 };
    root.traverse((obj: any) => {
      if (!obj || !obj.material) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (let i = 0; i < mats.length; i++) {
        const m = mats[i];
        if (!m || m.userData?.__moodSoftened || m.userData?.keepBright) continue;
        if (!m.isMeshStandardMaterial && !m.isMeshLambertMaterial && !m.isMeshPhongMaterial) continue;
        if (m.emissive && m.emissive.getHex() !== 0 && (m.emissiveIntensity ?? 1) > 0.12) continue;
        m.userData = m.userData || {};
        m.userData.__moodSoftened = true;
        if (typeof m.envMapIntensity === 'number') m.envMapIntensity = Math.min(m.envMapIntensity, 0.02);
        if (typeof m.roughness === 'number') m.roughness = Math.max(m.roughness, 0.82);
        if (typeof m.metalness === 'number') m.metalness = Math.min(m.metalness, 0.24);
        if (!m.map && m.color) {
          m.color.getHSL(hsl);
          const newS = hsl.s > 0.45 ? 0.45 + (hsl.s - 0.45) * 0.38 : hsl.s;
          const newL = hsl.l > 0.34 ? Math.min(0.50, 0.34 + (hsl.l - 0.34) * 0.38) : hsl.l;
          m.color.setHSL(hsl.h, newS, newL);
        }
      }
    });
  }

  export function loadOuterSector(sectorKey) {
    if (!sectorKey || !SECTOR_META[sectorKey]) {
      unloadActiveOuterSector();
      return Promise.resolve(null);
    }
    if (activeOuterSectorKey === sectorKey) return Promise.resolve(activeOuterSectorGroup);

    const mountNow = () => {
      unloadActiveOuterSector();
      const builder = loadedSectorBuilders[sectorKey];
      if (!builder) return null;
      const grp = new THREE.Group();
      worldGroup.add(grp);
      setActiveSectorBuildTag(sectorKey);
      const res = builder(sectorApi, grp);
      setActiveSectorBuildTag(null);
      softenGroupMaterials(grp);
      enableHierarchyShadows(grp, RT.isMobileDevice);
      activeOuterSectorKey = sectorKey;
      activeOuterSectorGroup = grp;
      activeOuterSectorDispose = res && res.dispose ? res.dispose : null;
      RT.activeOuterSectorKey = sectorKey;
      // Pre-compile WebGL shaders behind the gapura transition curtain to avoid first-frame hitch
      try { if (typeof renderer?.compile === 'function') renderer.compile(grp, camera); } catch (_) {}
      return grp;
    };

    if (loadedSectorBuilders[sectorKey]) return Promise.resolve(mountNow());
    return prefetchOuterSector(sectorKey).then(mountNow);
  }

  export function getSectorKeyForBranch(branchId) {
    const keys = Object.keys(SECTOR_META);
    for (let i = 0; i < keys.length; i++) {
      if (SECTOR_META[keys[i]].branchId === branchId) return keys[i];
    }
    return null;
  }

  // Build 10 Monumental Sector Border Gapura Gates at entry/exit of all 5 outer highways
  export const SECTOR_BORDER_GATES = [];
  Object.values(SECTOR_META).forEach((meta) => {
    const bf = BRANCH_ROADS[meta.branchId] ? BRANCH_ROADS[meta.branchId].frames : null;
    if (!bf || bf.length < 20) return;
    [0.10, 0.90].forEach((uGate, gi) => {
      const f = bf[Math.floor(uGate * (bf.length - 1))];
      const g = new THREE.Group();
      g.position.set(f.x, f.y, f.z);
      g.rotation.y = f.heading;
      worldGroup.add(g);

      const [sgLeftX, sgRightX] = resolveClearPortalOffsets(f.x, f.z, f.heading, f.halfW + 1.35, 1.15);
      const halfSpan = Math.max(-sgLeftX, sgRightX);
      for (const sx of [-halfSpan, halfSpan]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(1.15, 6.2, 1.15), graveyardStoneMat);
        pil.position.set(sx, 3.1, 0); pil.castShadow = true; g.add(pil);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.0, 4), expRoofMat);
        cap.position.set(sx, 6.65, 0); cap.rotation.y = Math.PI / 4; g.add(cap);
        const lmp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), new THREE.MeshBasicMaterial({ color: meta.accent }));
        lmp.position.set(sx, 4.9, 0.65); g.add(lmp);
        addWorldWallCollider(g, sx, 0, f.heading, 0.72, 0.72, 'sector-gapura-pillar');
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 1.6, 1.48, 0.86), graveyardStoneMat);
      beam.position.set(0, 5.75, 0); g.add(beam);

      const tex = createGapuraSignTexture(meta.title.toUpperCase(), `${meta.code} • BATAS WILAYAH`, meta.accentCss, false);
      for (const sz of [-0.46, 0.46]) {
        const sb = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 1.28), new THREE.MeshBasicMaterial({ map: tex }));
        sb.position.set(0, 5.75, sz);
        if (sz < 0) sb.rotation.y = Math.PI;
        g.add(sb);
      }
      registerWarmLight(f.x, f.y + 5.2, f.z, meta.accent, 1.35, 24);

      SECTOR_BORDER_GATES.push({
        id: `${meta.key}-${gi}`,
        sectorKey: meta.key,
        meta,
        branchId: meta.branchId,
        uGate,
        x: f.x, y: f.y, z: f.z,
        tx: f.tx, tz: f.tz,
        heading: f.heading,
        inwardSign: gi === 0 ? 1 : -1, // gi=0 (u=0.075): +tangent enters outer sector; gi=1 (u=0.925): -tangent enters outer sector
        triggerRadius: f.halfW + 3.2
      });
    });
  });

  // Rustic wooden X-barricades (Cheval-de-Frise + barbed wire) locking incomplete stages
  export const STAGE_BARRICADES = [];
  const barLogMat = new THREE.MeshStandardMaterial({ map: oakBarkTex.map, normalMap: oakBarkTex.normalMap, color: 0x6b533c, roughness: 0.92, metalness: 0.02 });
  const barTipMat = new THREE.MeshStandardMaterial({ color: 0xc4ad84, roughness: 0.86, metalness: 0.02 });
  const barWireMat = new THREE.MeshStandardMaterial({ color: 0x26292c, roughness: 0.52, metalness: 0.86 });
  const xLegPoleGeo = new THREE.CylinderGeometry(0.10, 0.115, 2.05, 7);
  const xLegTipGeo = new THREE.ConeGeometry(0.104, 0.28, 7);
  const wireCoilGeo = new THREE.TorusGeometry(0.56, 0.017, 5, 16);
  const wireBarbGeo = new THREE.OctahedronGeometry(0.044, 0);

  function addSharpenedPole(parent, len, x, y, z, rx, ry, rz) {
    const holder = new THREE.Group();
    holder.position.set(x, y, z);
    holder.rotation.set(rx, ry, rz);
    const body = new THREE.Mesh(len === 2.05 ? xLegPoleGeo : new THREE.CylinderGeometry(0.095, 0.105, len, 7), barLogMat);
    body.castShadow = true;
    holder.add(body);
    const tipTop = new THREE.Mesh(xLegTipGeo, barTipMat);
    tipTop.position.y = len * 0.5 + 0.14;
    holder.add(tipTop);
    const tipBot = new THREE.Mesh(xLegTipGeo, barTipMat);
    tipBot.position.y = -len * 0.5 - 0.14;
    tipBot.rotation.x = Math.PI;
    holder.add(tipBot);
    parent.add(holder);
  }

  function spawnStageBarricade(frame, reqStage, title, isMainZone = false) {
    const grp = new THREE.Group();
    grp.position.set(frame.x, frame.y, frame.z);
    grp.rotation.y = frame.heading;
    worldGroup.add(grp);

    const visHalfW = isMainZone ? (frame.halfW + 7.2) : (frame.halfW + 2.8);
    const segCount = isMainZone ? 4 : 3;
    const totalW = visHalfW * 2;
    const segW = totalW / segCount;

    for (let s = 0; s < segCount; s++) {
      const cx = -visHalfW + segW * (s + 0.5);
      const segGrp = new THREE.Group();
      const segYOff = isMainZone && (s === 0 || s === segCount - 1)
        ? Math.max(-0.4, Math.min(1.4, computeWorldTerrainHeight(frame.x + frame.rx * cx, frame.z + frame.rz * cx) - frame.y))
        : 0;
      segGrp.position.set(cx, segYOff, (s % 2 === 0 ? -0.18 : 0.18));
      segGrp.rotation.y = (s % 2 === 0 ? 0.04 : -0.04);
      grp.add(segGrp);

      // Horizontal central timber beam resting in X-crotch
      addSharpenedPole(segGrp, segW * 0.94, 0, 0.78, 0, 0, 0, Math.PI * 0.5);

      // Twin crossed wooden X-legs with sharpened pale wood tips
      for (const endSign of [-1, 1]) {
        const lx = endSign * segW * 0.36;
        addSharpenedPole(segGrp, 2.05, lx, 0.74, 0.08, 0.74, 0.08, 0);
        addSharpenedPole(segGrp, 2.05, lx, 0.74, -0.08, -0.74, -0.08, 0);
      }

      // Coiled barbed wire loops + iron barb spikes wrapped around spine & X-legs
      const coilCount = 7;
      for (let c = 0; c < coilCount; c++) {
        const u = (c + 0.5) / coilCount - 0.5;
        const coil = new THREE.Mesh(wireCoilGeo, barWireMat);
        coil.position.set(u * segW * 0.86, 0.80 + (c % 2 === 0 ? 0.05 : -0.04), (c % 3 - 1) * 0.06);
        coil.rotation.set(0.18 * Math.sin(c * 1.9), Math.PI * 0.5 + (c % 2 === 0 ? 0.24 : -0.22), 0.15 * Math.cos(c));
        segGrp.add(coil);

        for (let b = 0; b < 3; b++) {
          const ang = c * 1.4 + b * 2.1;
          const barb = new THREE.Mesh(wireBarbGeo, barWireMat);
          barb.position.set(coil.position.x + Math.sin(ang) * 0.06, coil.position.y + Math.sin(ang) * 0.56, coil.position.z + Math.cos(ang) * 0.56);
          segGrp.add(barb);
        }
      }
    }

    // Small weathered wooden placard hung in center of the barbed-wire barricade
    const signTex = createGapuraSignTexture(`🔒 STAGE ${reqStage}: ${title.toUpperCase()}`, `TERKUNCI — SELESAIKAN STAGE ${Math.max(1, reqStage - 1)} DULU`, '#fca5a5', false);
    for (const sz of [-0.66, 0.66]) {
      const sb = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.82), new THREE.MeshBasicMaterial({ map: signTex }));
      sb.position.set(0, 1.38, sz);
      if (sz < 0) sb.rotation.y = Math.PI;
      grp.add(sb);
    }

    STAGE_BARRICADES.push({
      reqStage,
      title,
      isMainZone,
      x: frame.x, y: frame.y, z: frame.z,
      tx: frame.tx, tz: frame.tz,
      rx: frame.rx, rz: frame.rz,
      halfW: isMainZone ? 16.5 : (frame.halfW + 4.8),
      halfD: isMainZone ? 2.6 : 1.9,
      group: grp
    });
  }

  // Place barricades cleanly inside every locked branch mouth (>=28m clear of main road!)
  const BARRICADE_BRANCH_STAGES = { 9: 2, 0: 3, 2: 3, 5: 3, 4: 4, 6: 5, 1: 6, 7: 6, 8: 7 };
  Object.entries(BARRICADE_BRANCH_STAGES).forEach(([bidStr, reqStage]) => {
    const br = BRANCH_ROADS[Number(bidStr)];
    if (!br || !br.frames || br.frames.length < 30) return;
    const bf = br.frames;
    const findClearEnd = (fromStart) => {
      const maxSteps = Math.floor(bf.length * 0.35);
      for (let step = 1; step < maxSteps; step++) {
        const idx = fromStart ? step : bf.length - 1 - step;
        const fr = bf[idx];
        let minMain = Infinity;
        for (let m = 0; m < ROAD_SAMPLES; m += 4) {
          const d = Math.hypot(fr.x - roadFrames[m].x, fr.z - roadFrames[m].z);
          if (d < minMain) minMain = d;
        }
        if (minMain >= 28.0) return fr;
      }
      return bf[fromStart ? 26 : bf.length - 27];
    };
    spawnStageBarricade(findClearEnd(true), reqStage, br.name, false);
    if (br.frames[0]?.isOuterHighway) {
      spawnStageBarricade(findClearEnd(false), reqStage, br.name, false);
    }
  });

  // Main circuit Zone boundary barricades so player stays inside unlocked corridor
  [
    { t: 0.236, reqStage: 2, title: 'Lembah Padang Rumput' },
    { t: 0.456, reqStage: 3, title: 'Danau & Jembatan Hutan' },
    { t: 0.646, reqStage: 5, title: 'Jurang Tebing Sempit' },
    { t: 0.828, reqStage: 6, title: 'Pegunungan Pinus' },
    { t: 0.996, reqStage: 6, title: 'Pegunungan Pinus (Arah Balik)' }
  ].forEach((zb) => {
    const fr = roadFrames[Math.floor(zb.t * ROAD_SAMPLES) % ROAD_SAMPLES];
    if (fr) spawnStageBarricade(fr, zb.reqStage, zb.title, true);
  });

  export function isStageBarricadeLocked(bar) {
    if (!bar) return false;
    if (RT.devTeleportEnabled || RT.story?.mode !== 'horror') return false;
    return bar.reqStage > (RT.story?.unlockedStage || 1);
  }

  export function updateStageBarricades() {
    for (let i = 0; i < STAGE_BARRICADES.length; i++) {
      const b = STAGE_BARRICADES[i];
      if (b.group) b.group.visible = isStageBarricadeLocked(b);
    }
  }

  window.__GAME_SECTOR_SYS = {
    SECTOR_META,
    SECTOR_BORDER_GATES,
    STAGE_BARRICADES,
    prefetchOuterSector,
    loadOuterSector,
    unloadActiveOuterSector,
    getSectorKeyForBranch,
    getActiveSectorKey: () => activeOuterSectorKey,
    activeSectorInteractables,
    sectorApi
  };
// Exact local ground-height sampling helpers so roadside boulders, logs & landslides never float on slopes
export function sampleGroundLocalY(grp, frame, lx, lz) {
  const wp = new THREE.Vector3(lx, 0, lz).applyMatrix4(grp.matrixWorld);
  const terY = computeWorldTerrainHeight(wp.x, wp.z);
  let roadY = frame.y + frame.ty * (-lz);
  let bestSq = Infinity;
  for (let d = -24; d <= 24; d++) {
    const rf = roadFrames[(frame.idx + d + ROAD_SAMPLES) % ROAD_SAMPLES];
    const ds = (wp.x - rf.x) * (wp.x - rf.x) + (wp.z - rf.z) * (wp.z - rf.z);
    if (ds < bestSq) { bestSq = ds; roadY = rf.y; }
  }
  const distFromCenter = Math.sqrt(bestSq);
  if (distFromCenter <= frame.halfW - 0.1) return roadY - frame.y;
  const blend = Math.min(1, (distFromCenter - (frame.halfW - 0.1)) / 2.4);
  return (roadY * (1 - blend) + terY * blend) - frame.y;
}
export function sampleMinGroundLocalY(grp, frame, lx, lz, rad) {
  let minY = sampleGroundLocalY(grp, frame, lx, lz);
  if (rad > 0.2) {
    minY = Math.min(
      minY,
      sampleGroundLocalY(grp, frame, lx - rad, lz),
      sampleGroundLocalY(grp, frame, lx + rad, lz),
      sampleGroundLocalY(grp, frame, lx, lz - rad),
      sampleGroundLocalY(grp, frame, lx, lz + rad)
    );
  }
  return minY;
}

// --- FALLEN TREE ROADBLOCK (t = 0.280) & CHAINSAW PICKUP AT PONDOK ---
export const fallenTreeObj = (() => {
  const tPos = 0.280;
  const f = roadFrames[Math.floor(tPos * ROAD_SAMPLES)];
  const ftGroup = new THREE.Group();
  ftGroup.position.set(f.x, f.y, f.z);
  ftGroup.rotation.y = f.heading;
  worldGroup.add(ftGroup);
  ftGroup.updateMatrixWorld(true);

  // Use real procedural PBR oak bark & normal map + alpha-cutout oak leaf spray texture
  const ftBarkMat = oakBarkMat.clone();
  ftBarkMat.color.setHex(0x6e5d4c);
  ftBarkMat.roughness = 0.96;
  const ftCutMat = new THREE.MeshStandardMaterial({
    map: oakBarkTex.map, normalMap: oakBarkTex.normalMap,
    color: 0x8f6b3e, roughness: 0.90
  });
  const ftLeafMat = tuneFoliageMaterial(new THREE.MeshStandardMaterial({
    map: oakLeafTex,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.84,
    color: 0x769858,
    vertexColors: true
  }));

  const scaleCylinderUVs = (geo, uMul, vMul) => {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * uMul, uv.getY(i) * vMul);
  };

  // Curved & tapered main fallen trunk lying across the road width
  const trunkLen = f.halfW * 2 + 5.2;
  const trunkGeo = new THREE.CylinderGeometry(0.26, 0.72, trunkLen, 16, 12);
  scaleCylinderUVs(trunkGeo, 2.0, 4.5);
  const tPosAttr = trunkGeo.attributes.position;
  for (let i = 0; i < tPosAttr.count; i++) {
    const vy = tPosAttr.getY(i);
    const normY = (vy + trunkLen * 0.5) / trunkLen;
    const flare = normY < 0.14 ? 1 + Math.pow(1 - normY / 0.14, 2) * 0.28 : 1;
    const bendZ = Math.sin(normY * Math.PI * 1.15) * 0.42;
    const bendX = Math.sin(normY * Math.PI * 0.85) * 0.18;
    const ridge = Math.sin(Math.atan2(tPosAttr.getZ(i), tPosAttr.getX(i)) * 5 + vy * 1.2) * 0.045;
    tPosAttr.setX(i, tPosAttr.getX(i) * (flare + ridge) + bendX);
    tPosAttr.setZ(i, tPosAttr.getZ(i) * (flare + ridge) + bendZ);
  }
  trunkGeo.computeVertexNormals();
  const trunk = new THREE.Mesh(trunkGeo, ftBarkMat);
  trunk.rotation.z = -Math.PI / 2;
  trunk.rotation.y = 0.12;
  trunk.position.set(0.2, 0.52, 0);
  ftGroup.add(trunk);

  // Splintered stump on the left roadside with flared roots & jagged break
  const stumpX = -f.halfW - 2.35, stumpZ = -0.35;
  const stumpGeo = new THREE.CylinderGeometry(0.64, 0.92, 1.45, 14, 4);
  scaleCylinderUVs(stumpGeo, 2.0, 1.2);
  const sPosAttr = stumpGeo.attributes.position;
  for (let i = 0; i < sPosAttr.count; i++) {
    const sy = sPosAttr.getY(i);
    if (sy < -0.1) {
      const ang = Math.atan2(sPosAttr.getZ(i), sPosAttr.getX(i));
      const rootBump = 1 + Math.max(0, Math.sin(ang * 4)) * 0.26 * (-sy / 0.72);
      sPosAttr.setX(i, sPosAttr.getX(i) * rootBump);
      sPosAttr.setZ(i, sPosAttr.getZ(i) * rootBump);
    }
  }
  stumpGeo.computeVertexNormals();
  const stumpGroundY = sampleMinGroundLocalY(ftGroup, f, stumpX, stumpZ, 0.7);
  const stump = new THREE.Mesh(stumpGeo, ftBarkMat);
  stump.position.set(stumpX, stumpGroundY + 0.55, stumpZ);
  ftGroup.add(stump);

  const stumpCut = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.62, 0.08, 12), ftCutMat);
  stumpCut.position.set(stumpX, stumpGroundY + 1.27, stumpZ);
  stumpCut.rotation.z = -0.14;
  ftGroup.add(stumpCut);

  for (let sp = 0; sp < 5; sp++) {
    const ang = (sp / 5) * Math.PI * 2 + 0.3;
    const splinter = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 5), ftCutMat);
    splinter.position.set(stumpX + Math.cos(ang) * 0.32, stumpGroundY + 1.35, stumpZ + Math.sin(ang) * 0.32);
    splinter.rotation.set((sp % 2 === 0 ? 0.18 : -0.15), ang, 0.22);
    ftGroup.add(splinter);
  }

  // Natural forked branches along the upper half of the fallen trunk
  const branchSpecs = [
    [1.2, 0.58, 0.25, -0.58, 0.45, 3.2, 0.18, 0.08],
    [2.4, 0.54, -0.18, 0.52, -0.38, 3.0, 0.16, 0.07],
    [-1.3, 0.62, 0.15, -0.78, 0.35, 2.2, 0.20, 0.09],
    [3.5, 0.48, 0.12, -0.45, -0.25, 2.6, 0.14, 0.06],
    [0.1, 0.60, -0.20, 0.68, 0.28, 2.3, 0.15, 0.07]
  ];
  for (const [bx, by, bz, rx, rz, blen, rBot, rTop] of branchSpecs) {
    const brGeo = new THREE.CylinderGeometry(rTop, rBot, blen, 8, 3);
    scaleCylinderUVs(brGeo, 1.0, 1.8);
    brGeo.translate(0, blen * 0.5, 0);
    const br = new THREE.Mesh(brGeo, ftBarkMat);
    br.position.set(bx, by, bz);
    br.rotation.set(rx, 0.2, rz);
    ftGroup.add(br);
  }

  // Lightweight airy cupped oak leaf sprays along the fallen branches (~56 tris total!)
  const leafBuf = { pos: [], norm: [], uv: [] };
  const lRand = mulberry32(9124);
  const sprayCenters = [
    [1.6, 1.25, 0.85, 1.3], [2.7, 1.15, -0.75, 1.4], [3.8, 1.05, 0.25, 1.5],
    [4.5, 0.95, -0.35, 1.2], [0.4, 1.20, -0.65, 1.1], [-1.1, 1.15, 0.70, 1.0]
  ];
  for (const [cx, cy, cz, spread] of sprayCenters) {
    for (let k = 0; k < 2; k++) {
      const sz = 1.9 + lRand() * 0.85;
      addCuppedLeafSpray(
        leafBuf,
        cx + (lRand() - 0.5) * spread,
        Math.max(0.75, cy + (lRand() - 0.5) * 0.7),
        cz + (lRand() - 0.5) * spread,
        sz, lRand, (lRand() - 0.5) * 1.4, 0.75, (lRand() - 0.5) * 1.4, 0.95, 0.16
      );
    }
  }
  const ftLeafGeo = buildVolumetricCrownGeo(leafBuf, 1.9, 1.0, 0.0, 3.8, 1.8, 0.35, 0.45, 0.86);
  ftGroup.add(new THREE.Mesh(ftLeafGeo, ftLeafMat));

  // Grounded natural storm-felled thicket (mossy boulders, fallen logs & dense shrubs) on both flanks
  const ftMossRockMat = rockMat.clone();
  ftMossRockMat.color.setHex(0x3f453b);
  ftMossRockMat.roughness = 0.95;
  const ftRand = mulberry32(2809);
  for (const side of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const lx = side * (f.halfW + 3.2 + k * 2.9 + (ftRand() - 0.5) * 0.9);
      const lz = (ftRand() - 0.5) * 3.4;
      const sx = 1.45 + ftRand() * 1.45;
      const sy = 1.35 + ftRand() * 1.25;
      const sz = 1.35 + ftRand() * 1.30;
      const gY = sampleMinGroundLocalY(ftGroup, f, lx, lz, Math.max(sx, sz) * 0.6);
      const bMesh = new THREE.Mesh(k % 2 === 0 ? boulderGeoA : boulderGeoB, ftMossRockMat);
      bMesh.scale.set(sx, sy, sz);
      // Embed flattened boulder bottom (-0.28 * sy) firmly below the lowest terrain sample
      bMesh.position.set(lx, gY - 0.08 * sy, lz);
      bMesh.rotation.set((ftRand() - 0.5) * 0.12, ftRand() * Math.PI * 2, (ftRand() - 0.5) * 0.12);
      ftGroup.add(bMesh);
    }
    // Slope-aligned fallen timber logs on the flanks
    for (let lg = 0; lg < 2; lg++) {
      const x1 = side * (f.halfW + 3.5 + lg * 6.5);
      const x2 = side * (f.halfW + 10.5 + lg * 6.5);
      const lz = (lg === 0 ? -0.9 : 1.1) + (ftRand() - 0.5) * 0.6;
      const y1 = sampleGroundLocalY(ftGroup, f, x1, lz);
      const y2 = sampleGroundLocalY(ftGroup, f, x2, lz);
      const dx = x2 - x1, dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      const logGeo = new THREE.CylinderGeometry(0.24, 0.36, len, 10, 2);
      scaleCylinderUVs(logGeo, 1.5, 2.8);
      const flankLog = new THREE.Mesh(logGeo, ftBarkMat);
      flankLog.position.set((x1 + x2) * 0.5, Math.min(y1, y2) + Math.abs(dy) * 0.5 + 0.18, lz);
      flankLog.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
      flankLog.rotation.y = side * 0.10;
      ftGroup.add(flankLog);
    }
    // Dense grounded scrub bushes blending the fallen barrier into the forest
    ftGroup.updateMatrixWorld(true);
    const ftWp = new THREE.Vector3();
    for (let sb = 0; sb < 7; sb++) {
      const lx = side * (f.halfW + 2.6 + sb * 2.5 + (ftRand() - 0.5) * 1.1);
      const lz = (ftRand() - 0.5) * 4.2;
      const gY = sampleGroundLocalY(ftGroup, f, lx, lz);
      const sh = new THREE.Mesh(shrubGeo, ftLeafMat);
      const ssc = 1.05 + ftRand() * 0.75;
      const shRot = ftRand() * Math.PI * 2;
      sh.scale.set(ssc, ssc * 0.9, ssc);
      sh.position.set(lx, gY - 0.18, lz);
      sh.rotation.y = shRot;
      ftGroup.add(sh);
      ftWp.set(lx, gY - 0.18, lz).applyMatrix4(ftGroup.matrixWorld);
      registerGlbStaticFoliage(sh, ftWp.x, ftWp.y, ftWp.z, f.heading + shRot, ssc * 2.1, ssc * 1.9, ssc * 2.1, 'bush', 0.92);
    }
  }

  // Register wide walkBox so player cannot walk around/through the trunk & flank rubble before clearing
  registerWalkBox(f.x, f.z, f.heading, 29.0, 1.5, 'fallen-tree-block');
  return { x: f.x, y: f.y, z: f.z, t: tPos, halfW: f.halfW, frame: f, group: ftGroup };
})();

// --- CLIFF LANDSLIDE ROADBLOCK (t = 0.720, Jurang Tebing Sempit) & SHOVEL/CROWBAR PICKUP ---
export const landslideObj = (() => {
  const tPos = 0.720;
  const f = roadFrames[Math.floor(tPos * ROAD_SAMPLES)];
  const lsGroup = new THREE.Group();
  lsGroup.position.set(f.x, f.y, f.z);
  lsGroup.rotation.y = f.heading;
  worldGroup.add(lsGroup);
  lsGroup.updateMatrixWorld(true);

  const lsDirtMat = new THREE.MeshStandardMaterial({
    map: dirtTex.map, normalMap: dirtTex.normalMap,
    normalScale: new THREE.Vector2(1.4, 1.4),
    color: 0x453626, roughness: 0.92
  });
  const lsRockMat = rockMat.clone();
  lsRockMat.color.setHex(0x3f3c35);
  lsRockMat.roughness = 0.88;
  const lsWoodMat = oakBarkMat.clone();
  lsWoodMat.color.setHex(0x4b3c2d);

  const lRand = mulberry32(7204);
  // Helper to bury a boulder/mound firmly into the exact sloped asphalt/cliff surface (zero floating!)
  const addGroundedDebris = (lx, lz, sx, sy, sz, geo, mat, sinkExtra = 0.08) => {
    const gY = sampleMinGroundLocalY(lsGroup, f, lx, lz, Math.max(sx, sz) * 0.55);
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(sx, sy, sz);
    m.position.set(lx, gY - sinkExtra * sy, lz);
    m.rotation.set((lRand() - 0.5) * 0.10, lRand() * Math.PI * 2, (lRand() - 0.5) * 0.10);
    lsGroup.add(m);
  };

  // Solid wet earth & gravel talus wedge tapering from the tall left cliff wall across to the right road edge
  addGroundedDebris(-f.halfW - 1.2, 0.0, 5.2, 4.6, 5.4, boulderGeoA, lsDirtMat, 0.14);
  addGroundedDebris(-f.halfW * 0.45, 0.25, 4.6, 3.2, 4.8, boulderGeoB, lsDirtMat, 0.14);
  addGroundedDebris(f.halfW * 0.18, -0.15, 3.9, 2.2, 4.2, boulderGeoA, lsDirtMat, 0.14);
  addGroundedDebris(f.halfW * 0.68, 0.10, 2.8, 1.4, 3.4, boulderGeoB, lsDirtMat, 0.16);

  // Heavy jagged cliff boulders piled high on the left wall and tumbling down toward the right guardrail
  const mainRocks = [
    [-f.halfW - 1.8, -0.8, 2.8, 3.8, 2.6],
    [-f.halfW - 0.9, 1.1, 2.4, 3.1, 2.3],
    [-f.halfW * 0.6, -0.4, 2.5, 2.8, 2.2],
    [-f.halfW * 0.3, 1.2, 2.0, 2.2, 1.9],
    [-0.2, 0.1, 2.3, 2.3, 2.1],
    [0.9, -1.1, 1.9, 1.9, 1.8],
    [1.7, 0.8, 1.8, 1.7, 1.7],
    [f.halfW - 1.1, -0.2, 1.7, 1.5, 1.6],
    [f.halfW - 0.6, 1.0, 1.3, 1.2, 1.3],
    [-f.halfW * 0.15, -1.9, 1.6, 1.5, 1.5]
  ];
  mainRocks.forEach(([lx, lz, sx, sy, sz], idx) => {
    addGroundedDebris(lx, lz, sx, sy, sz, idx % 2 === 0 ? boulderGeoA : boulderGeoB, idx % 4 === 0 ? lsDirtMat : lsRockMat, 0.12);
  });

  // Scattered smaller rubble stones & chunks around the front/back toe of the landslide on the asphalt
  for (let i = 0; i < 22; i++) {
    const lx = -f.halfW - 0.6 + lRand() * (f.halfW * 2 - 0.2);
    const lz = (lRand() < 0.5 ? -1 : 1) * (1.8 + lRand() * 2.8);
    const sc = 0.45 + lRand() * 0.85;
    addGroundedDebris(lx, lz, sc * 1.15, sc * 0.85, sc, i % 2 === 0 ? boulderGeoA : boulderGeoB, i % 3 === 0 ? lsDirtMat : lsRockMat, 0.14);
  }

  // Snapped muddy tree roots/branches jutting out of the rockslide
  for (const [bx, bz, rx, rz, len] of [
    [-f.halfW * 0.7, 0.4, 0.45, -0.55, 3.8],
    [-0.8, -0.6, -0.35, -0.72, 3.2],
    [0.8, 0.9, 0.55, -0.85, 2.6]
  ]) {
    const gY = sampleGroundLocalY(lsGroup, f, bx, bz);
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.22, len, 7), lsWoodMat);
    br.position.set(bx, gY + 0.95, bz);
    br.rotation.set(rx, lRand() * Math.PI, rz);
    lsGroup.add(br);
  }

  registerWalkBox(f.x, f.z, f.heading, 24.0, 2.4, 'landslide-block');
  return { x: f.x, y: f.y, z: f.z, t: tPos, halfW: f.halfW, frame: f, group: lsGroup };
})();

const _itemAuraAssets = (() => {
  const colCvs = document.createElement('canvas');
  colCvs.width = 64; colCvs.height = 256;
  const colCtx = colCvs.getContext('2d');
  if (colCtx) {
    const grd = colCtx.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0.00, 'rgba(255, 240, 140, 0.0)');
    grd.addColorStop(0.28, 'rgba(255, 230, 110, 0.16)');
    grd.addColorStop(0.65, 'rgba(255, 220, 85, 0.56)');
    grd.addColorStop(0.92, 'rgba(255, 225, 95, 0.85)');
    grd.addColorStop(1.00, 'rgba(255, 230, 110, 0.0)');
    colCtx.fillStyle = grd;
    colCtx.fillRect(0, 0, 64, 256);
  }
  const colTex = new THREE.CanvasTexture(colCvs);
  colTex.encoding = THREE.sRGBEncoding;

  const ringCvs = document.createElement('canvas');
  ringCvs.width = 128; ringCvs.height = 128;
  const ringCtx = ringCvs.getContext('2d');
  if (ringCtx) {
    const rGrd = ringCtx.createRadialGradient(64, 64, 8, 64, 64, 62);
    rGrd.addColorStop(0.00, 'rgba(254, 240, 138, 0.22)');
    rGrd.addColorStop(0.58, 'rgba(250, 204, 21, 0.16)');
    rGrd.addColorStop(0.76, 'rgba(253, 224, 71, 0.78)');
    rGrd.addColorStop(0.88, 'rgba(250, 204, 21, 0.36)');
    rGrd.addColorStop(1.00, 'rgba(250, 204, 21, 0.0)');
    ringCtx.fillStyle = rGrd;
    ringCtx.fillRect(0, 0, 128, 128);
  }
  const ringTex = new THREE.CanvasTexture(ringCvs);
  ringTex.encoding = THREE.sRGBEncoding;

  return {
    unitDiscGeo: new THREE.PlaneGeometry(1, 1),
    unitCylGeo: new THREE.CylinderGeometry(1, 1, 1, 24, 1, true),
    ringMat: new THREE.MeshBasicMaterial({
      map: ringTex, color: 0xfde047, transparent: true, opacity: 0.62,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    }),
    outerColMat: new THREE.MeshBasicMaterial({
      map: colTex, color: 0xfacc15, transparent: true, opacity: 0.28,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    }),
    innerColMat: new THREE.MeshBasicMaterial({
      map: colTex, color: 0xfef08a, transparent: true, opacity: 0.16,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    })
  };
})();

export function createItemYellowAura(opts: { radius?: number; height?: number; intensity?: number } = {}) {
  const radius = opts.radius ?? 0.44;
  const height = opts.height ?? 1.42;
  const aura = new THREE.Group();
  aura.userData.isItemAura = true;

  const disc = new THREE.Mesh(_itemAuraAssets.unitDiscGeo, _itemAuraAssets.ringMat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.025;
  disc.scale.set(radius * 2.55, radius * 2.55, 1);
  aura.add(disc);

  const outerCyl = new THREE.Mesh(_itemAuraAssets.unitCylGeo, _itemAuraAssets.outerColMat);
  outerCyl.position.y = height * 0.5 + 0.02;
  outerCyl.scale.set(radius * 0.92, height, radius * 0.92);
  aura.add(outerCyl);

  const innerCyl = new THREE.Mesh(_itemAuraAssets.unitCylGeo, _itemAuraAssets.innerColMat);
  innerCyl.position.y = height * 0.40 + 0.02;
  innerCyl.scale.set(radius * 0.54, height * 0.80, radius * 0.54);
  aura.add(innerCyl);

  return aura;
}

export const shovelPickup = (() => {
  const gs = GAS_STATIONS[1]; // SPBU Pegunungan Pinus (aligned to station apron & clear of pumps/drums)
  const gsRotY = Math.atan2(gs.roadX - gs.x, gs.roadZ - gs.z) + Math.PI / 2;
  const cosH = Math.cos(gsRotY), sinH = Math.sin(gsRotY);
  const wx = gs.x + 0.9 * cosH + 3.8 * sinH;
  const wz = gs.z - 0.9 * sinH + 3.8 * cosH;
  const wy = gs.y + 0.01;
  const g = new THREE.Group();
  g.position.set(wx, wy, wz);
  worldGroup.add(g);

  const handleMat = new THREE.MeshStandardMaterial({ color: 0x6b3210, roughness: 0.86 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.42, metalness: 0.65 });
  const crowMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.52, metalness: 0.45 });

  const spinGroup = new THREE.Group();
  spinGroup.position.y = 0.52;
  spinGroup.scale.setScalar(0.76);
  g.add(spinGroup);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.98, 8), handleMat);
  shaft.rotation.z = 0.25; spinGroup.add(shaft);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.25, 0.026), metalMat);
  blade.position.set(0.12, -0.44, 0); blade.rotation.z = 0.25; spinGroup.add(blade);
  const crowbar = createGlbCrowbarMesh();
  crowbar.position.set(-0.16, -0.02, 0.06);
  crowbar.rotation.set(0.15, 0.2, -Math.PI * 0.5 - 0.22);
  spinGroup.add(crowbar);

  g.add(createItemYellowAura({ radius: 0.45, height: 1.48 }));
  return { x: wx, y: wy, z: wz, mesh: g, spinGroup, collected: false };
})();

export const chainsawPickup = (() => {
  const a = EXPLORE_ANCHORS.pondok;
  const g = new THREE.Group();
  const cosH = Math.cos(a.heading), sinH = Math.sin(a.heading);
  // Placed in clear courtyard spot well away from pondok stump (5.8, 2.1) & well (-5.8, 2.4)
  const wx = a.x + 3.4 * cosH + 3.1 * sinH;
  const wz = a.z - 3.4 * sinH + 3.1 * cosH;
  const wy = computeWorldTerrainHeight(wx, wz);
  g.position.set(wx, wy, wz);
  worldGroup.add(g);

  const spinGroup = new THREE.Group();
  spinGroup.position.y = 0.34;
  g.add(spinGroup);

  const csBody = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.20), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.55, metalness: 0.22 }));
  spinGroup.add(csBody);
  const csBlade = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.09, 0.026), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.42, metalness: 0.65 }));
  csBlade.position.set(0.42, -0.02, 0);
  spinGroup.add(csBlade);
  const csHandle = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 }));
  csHandle.position.set(-0.04, 0.14, 0);
  spinGroup.add(csHandle);
  g.add(createItemYellowAura({ radius: 0.58, height: 1.62 }));

  return { x: wx, y: wy, z: wz, mesh: g, spinGroup, collected: false };
})();

// --- 6 RANDOMIZED COLLECTIBLES + 1 VILLAGE HOUSE KEY ---
export const CLUES = [
  { id: 0, zoneId: 'pondok', title: 'Kaset Rekaman Raka', highRisk: false, candidates: pondokCandidates, text: 'Suara Raka di kaset berdesis: "...mobilku sempat mogok sebelum kampung tua di lembah..."', collected: false, mesh: null },
  { id: 1, zoneId: 'village', title: 'Liontin Kuningan Raka', highRisk: false, candidates: villageItem1Candidates, text: 'Liontin pemberian ibunya terjatuh di lantai kayu. Raka pasti sempat lari bersembunyi di kampung ini.', collected: false, mesh: null },
  { id: 2, zoneId: 'village', title: 'Foto Kampung Terlarang', highRisk: false, candidates: villageItem2Candidates, text: 'Di balik foto lama warga tertulis: "Jangan nyalakan senter saat dia melompat di halaman."', collected: false, mesh: null },
  { id: 3, zoneId: 'village', title: 'Buku Harian Raka', highRisk: true, candidates: [villageLockedSpot], text: 'Dia menulis soal sosok berbalut kafan menjaga jalan keluar kampung... Cepat keluar sebelum dia menghalangi!', collected: false, mesh: null },
  { id: 4, zoneId: 'pier', title: 'Lentera Tua Dermaga', highRisk: true, candidates: pierCandidates, text: 'Lentera di dermaga masih hangat... Kabut danau menebal—sesuatu melompat dari arah jembatan!', collected: false, mesh: null },
  { id: 5, zoneId: 'rakaCar', title: 'Kamera Rusak Raka', highRisk: true, candidates: [rakaItemSpot], text: 'Layar kamera retak menampakkan sosok bermata merah di belakangku! Cepat lari ke mobil dan pacu keluar!', collected: false, mesh: null }
];

export const clueSoftHaloTex = generateSoftParticleTexture(128);
export const clueRingMat = new THREE.MeshBasicMaterial({ map: clueSoftHaloTex, color: 0x7dd3fc, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
export const clueRiskRingMat = new THREE.MeshBasicMaterial({ map: clueSoftHaloTex, color: 0xfca5a5, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
export const clueBeamMat = new THREE.MeshBasicMaterial({ map: clueSoftHaloTex, color: 0x7dd3fc, transparent: true, opacity: 0.045, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
export const clueRiskBeamMat = new THREE.MeshBasicMaterial({ map: clueSoftHaloTex, color: 0xfca5a5, transparent: true, opacity: 0.052, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
export const keyRingMat = new THREE.MeshBasicMaterial({ map: clueSoftHaloTex, color: 0xfde68a, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

export function makeItemLabelTex(bgHex, borderHex, lines, cracked = false) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex; ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = borderHex; ctx.lineWidth = 8; ctx.strokeRect(6, 6, 244, 180);
  lines.forEach((ln) => {
    ctx.fillStyle = ln.color || '#111827';
    ctx.font = ln.font || 'bold 20px sans-serif';
    ctx.textAlign = ln.align || 'center';
    ctx.fillText(ln.text, ln.x || 128, ln.y || 96);
  });
  if (cracked) {
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.82)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(45, 22); ctx.lineTo(118, 92); ctx.lineTo(94, 168); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(118, 92); ctx.lineTo(205, 65); ctx.stroke();
    ctx.fillStyle = '#ff2222';
    ctx.beginPath(); ctx.arc(108, 78, 5, 0, Math.PI * 2); ctx.arc(146, 78, 5, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

export function createRealisticKeyModel() {
  const k = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd99b26, emissive: 0x5c290a, emissiveIntensity: 0.28, metalness: 0.88, roughness: 0.28 });
  const fobMat = new THREE.MeshStandardMaterial({ color: 0x3f2314, roughness: 0.88 });
  const bowOuter = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.032, 10, 22), brassMat);
  bowOuter.position.y = 0.23; k.add(bowOuter);
  const bowBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.04), brassMat);
  bowBar.position.y = 0.23; k.add(bowBar);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.05, 12), brassMat);
  collar.position.y = 0.065; k.add(collar);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.38, 10), brassMat);
  shaft.position.y = -0.11; k.add(shaft);
  for (const [ty, tw] of [[-0.20, 0.095], [-0.25, 0.12], [-0.295, 0.075]]) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.030, 0.028), brassMat);
    tooth.position.set(tw * 0.5 + 0.014, ty, 0); k.add(tooth);
  }
  const tagRing = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.010, 6, 14), brassMat);
  tagRing.position.set(-0.14, 0.31, 0); tagRing.rotation.y = 0.4; k.add(tagRing);
  const leatherFob = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.024), fobMat);
  leatherFob.position.set(-0.18, 0.22, 0.02); leatherFob.rotation.z = 0.32; k.add(leatherFob);
  k.rotation.z = 0.28;
  return k;
}

export function createRealisticClueModel(id) {
  const m = new THREE.Group();
  if (id === 0) {
    // 0: Kaset Rekaman Raka (retro cassette tape)
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.52, metalness: 0.2 });
    const lblMat = new THREE.MeshStandardMaterial({
      map: makeItemLabelTex('#fef3c7', '#d97706', [
        { text: 'REKAMAN RAKA', y: 64, font: 'bold 26px monospace', color: '#991b1b' },
        { text: '01:40 WIB • HATI2', y: 122, font: 'bold 20px sans-serif', color: '#1e293b' }
      ]), roughness: 0.75
    });
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.09), bodyMat);
    m.add(shell);
    const sticker = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.22), lblMat);
    sticker.position.set(0, 0.03, 0.047); m.add(sticker);
    const stickerBack = sticker.clone();
    stickerBack.position.z = -0.047; stickerBack.rotation.y = Math.PI; m.add(stickerBack);
    const spoolMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    for (const sx of [-0.13, 0.13]) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.105, 12), spoolMat);
      sp.rotation.x = Math.PI / 2; sp.position.set(sx, 0.02, 0); m.add(sp);
    }
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.115), bodyMat);
    grip.position.y = -0.15; m.add(grip);
    m.rotation.set(-0.22, 0.25, 0);
  } else if (id === 1) {
    // 1: Liontin Kuningan Raka (gold brass locket & chain)
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0x78350f, emissiveIntensity: 0.25, metalness: 0.90, roughness: 0.22 });
    const innerMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.6 });
    const locket = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 20), goldMat);
    locket.rotation.x = Math.PI / 2; locket.scale.set(0.88, 1.0, 1.15); m.add(locket);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), innerMat);
    gem.position.z = 0.032; m.add(gem);
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.015, 8, 24, Math.PI * 1.35), goldMat);
    chain.position.y = 0.24; chain.rotation.z = -Math.PI * 0.175; m.add(chain);
  } else if (id === 2) {
    // 2: Foto Kampung Terlarang (vintage Polaroid photo card)
    const photoTex = makeItemLabelTex('#e7e0d0', '#cbd5e1', [
      { text: 'KAMPUNG LAMA', y: 58, font: 'bold 20px monospace', color: '#334155' },
      { text: '[SEPIA 1998]', y: 98, font: '17px monospace', color: '#57534e' },
      { text: 'JANGAN NYALAKAN SENTER', y: 158, font: 'bold 15px sans-serif', color: '#991b1b' }
    ]);
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.54, 0.02), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 }));
    m.add(card);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.39, 0.36), new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.82 }));
    face.position.set(0, 0.04, 0.012); m.add(face);
    const faceBack = face.clone(); faceBack.position.z = -0.012; faceBack.rotation.y = Math.PI; m.add(faceBack);
    m.rotation.set(-0.28, 0.2, 0.12);
  } else if (id === 3) {
    // 3: Buku Harian Raka (leather journal with cream pages & brass clasps)
    const coverMat = new THREE.MeshStandardMaterial({ color: 0x5c1d18, roughness: 0.82 });
    const pagesMat = new THREE.MeshStandardMaterial({ color: 0xf5ebd6, roughness: 0.90 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.8, roughness: 0.3 });
    const topCover = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.032, 0.54), coverMat);
    topCover.position.y = 0.055; m.add(topCover);
    const botCover = topCover.clone(); botCover.position.y = -0.055; m.add(botCover);
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.55), coverMat);
    spine.position.x = -0.195; m.add(spine);
    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.085, 0.50), pagesMat);
    m.add(pages);
    const labelPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.20), new THREE.MeshStandardMaterial({
      map: makeItemLabelTex('#f5ebd6', '#92400e', [
        { text: 'CATATAN', y: 74, font: 'bold 30px serif', color: '#451a03' },
        { text: 'RAKA', y: 124, font: 'bold 30px serif', color: '#7f1d1d' }
      ]), roughness: 0.78
    }));
    labelPlate.rotation.x = -Math.PI / 2; labelPlate.position.set(0.01, 0.073, 0); m.add(labelPlate);
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.11, 0.09), brassMat);
    clasp.position.set(0.20, 0, 0); m.add(clasp);
    m.rotation.set(0.32, 0.35, 0);
  } else if (id === 4) {
    // 4: Lentera Tua Dermaga (antique oil storm lantern with glass globe & inner flame)
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x3f2e21, metalness: 0.55, roughness: 0.65 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.52, roughness: 0.15, metalness: 0.15 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.14, 14), ironMat);
    base.position.y = -0.16; m.add(base);
    const globe = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.115, 0.26, 14), glassMat);
    globe.position.y = 0.04; m.add(globe);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.12, 8), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
    flame.position.y = 0.03; m.add(flame);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.11, 14), ironMat);
    cap.position.y = 0.22; m.add(cap);
    for (const a of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 6), ironMat);
      rod.position.set(Math.cos(a) * 0.145, 0.03, Math.sin(a) * 0.145); m.add(rod);
    }
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 6, 16, Math.PI), ironMat);
    handle.position.y = 0.24; m.add(handle);
  } else {
    // 5: Kamera Rusak Raka (DSLR body + telephoto lens + cracked glowing screen)
    const camBodyMat = new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.65, metalness: 0.35 });
    const lensMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.72 });
    const glassLensMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.9, roughness: 0.08 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.32, 0.22), camBodyMat);
    m.add(body);
    const prism = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.18), camBodyMat);
    prism.position.set(0, 0.19, 0); m.add(prism);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.22, 16), lensMat);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(0.02, -0.01, 0.19); m.add(barrel);
    const frontGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.02, 16), glassLensMat);
    frontGlass.rotation.x = Math.PI / 2; frontGlass.position.set(0.02, -0.01, 0.295); m.add(frontGlass);
    const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.22), new THREE.MeshBasicMaterial({
      map: makeItemLabelTex('#1f0a0c', '#dc2626', [{ text: 'ERROR REC', y: 150, font: 'bold 20px monospace', color: '#fca5a5' }], true)
    }));
    lcd.position.set(-0.02, -0.01, -0.113); lcd.rotation.y = Math.PI; m.add(lcd);
    m.rotation.set(0.08, 0.45, 0);
  }
  return m;
}

export const villageKeyItem = { collected: false, x: 0, y: 0, z: 0, mesh: null, spinGroup: null };
{
  const kg = new THREE.Group();
  const spinGroup = createRealisticKeyModel();
  spinGroup.scale.setScalar(0.68);
  spinGroup.position.y = 0.36;
  kg.add(spinGroup);
  kg.add(createItemYellowAura({ radius: 0.40, height: 1.35 }));
  worldGroup.add(kg);
  villageKeyItem.mesh = kg;
  villageKeyItem.spinGroup = spinGroup;
}

CLUES.forEach((cl) => {
  const g = new THREE.Group();
  const spinGroup = createRealisticClueModel(cl.id);
  if (cl.id === 2) spinGroup.scale.setScalar(0.72);
  if (cl.id === 3) spinGroup.scale.setScalar(0.76);
  spinGroup.position.y = 0.36;
  g.add(spinGroup);
  g.add(createItemYellowAura({ radius: 0.44, height: 1.42 }));
  worldGroup.add(g);
  cl.mesh = g; cl.spinGroup = spinGroup;
});

// Asynchronous GLB loader & optimizer for items/key.glb and items/lantern.glb
(function loadAndOptimizeGlbItems() {
  const itemLoader = new GLTFLoader();

  const decimateItemGeo = (srcGeo, cellStep) => {
    const pos = srcGeo.attributes?.position;
    if (!pos) return srcGeo;
    const norm = srcGeo.attributes?.normal;
    const uv = srcGeo.attributes?.uv;
    const idx = srcGeo.index;
    const vCount = pos.count;
    const bMap = new Map();
    const remap = new Int32Array(vCount);
    const ax = [], ay = [], az = [], anx = [], any = [], anz = [], au = [], av = [], cnt = [];
    for (let i = 0; i < vCount; i++) {
      const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
      const key = `${Math.round(px / cellStep)}|${Math.round(py / cellStep)}|${Math.round(pz / cellStep)}`;
      let id = bMap.get(key);
      if (id === undefined) {
        id = cnt.length; bMap.set(key, id);
        ax.push(0); ay.push(0); az.push(0);
        anx.push(0); any.push(0); anz.push(0);
        au.push(0); av.push(0); cnt.push(0);
      }
      remap[i] = id;
      ax[id] += px; ay[id] += py; az[id] += pz;
      if (norm) { anx[id] += norm.getX(i); any[id] += norm.getY(i); anz[id] += norm.getZ(i); }
      if (uv) { au[id] += uv.getX(i); av[id] += uv.getY(i); }
      cnt[id]++;
    }
    const nv = cnt.length;
    const nPos = new Float32Array(nv * 3);
    const nNorm = new Float32Array(nv * 3);
    const nUv = new Float32Array(nv * 2);
    for (let i = 0; i < nv; i++) {
      const inv = 1 / cnt[i];
      nPos[i * 3] = ax[i] * inv; nPos[i * 3 + 1] = ay[i] * inv; nPos[i * 3 + 2] = az[i] * inv;
      const nl = Math.hypot(anx[i], any[i], anz[i]) || 1;
      nNorm[i * 3] = anx[i] / nl; nNorm[i * 3 + 1] = any[i] / nl; nNorm[i * 3 + 2] = anz[i] / nl;
      nUv[i * 2] = au[i] * inv; nUv[i * 2 + 1] = av[i] * inv;
    }
    const seen = new Set();
    const outIdx = [];
    const total = idx ? idx.count : vCount;
    for (let i = 0; i + 2 < total; i += 3) {
      const ia = idx ? idx.getX(i) : i;
      const ib = idx ? idx.getX(i + 1) : i + 1;
      const ic = idx ? idx.getX(i + 2) : i + 2;
      const a = remap[ia], b = remap[ib], c = remap[ic];
      if (a === b || b === c || a === c) continue;
      const m0 = Math.min(a, b, c), m2 = Math.max(a, b, c), m1 = a + b + c - m0 - m2;
      const tk = `${m0}_${m1}_${m2}`;
      if (seen.has(tk)) continue;
      seen.add(tk);
      outIdx.push(a, b, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(nPos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nNorm, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(nUv, 2));
    g.setIndex(outIdx);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  };

  // Load items/key.glb (proportional 0.36m size)
  itemLoader.load(
    getModelUrl('./assets/models/items/key.glb'),
    (gltf) => {
      gltf.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const maxDim = Math.max(0.01, size.x, size.y, size.z);
      const sc = 0.36 / maxDim;

      const tpl = new THREE.Group();
      gltf.scene.traverse((obj) => {
        if (!obj.isMesh || !obj.geometry) return;
        const g = obj.geometry.clone();
        g.applyMatrix4(obj.matrixWorld);
        g.translate(-center.x, -center.y, -center.z);
        g.scale(sc, sc, sc);
        g.computeBoundingBox(); g.computeBoundingSphere();
        glbSharedItemAssets.protectedGeos.push(g);

        const origM = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        const mat = origM ? origM.clone() : new THREE.MeshStandardMaterial({ color: 0xca8a04, metalness: 0.72, roughness: 0.34 });
        if (!mat.emissive || mat.emissive.getHex() === 0) mat.emissive = new THREE.Color(0x523008);
        mat.emissiveIntensity = 0.24;
        mat.envMapIntensity = 0.25;
        glbSharedItemAssets.protectedMats.push(mat);
        tpl.add(new THREE.Mesh(g, mat));
      });
      glbSharedItemAssets.keyTemplate = tpl;

      if (villageKeyItem.spinGroup) {
        while (villageKeyItem.spinGroup.children.length > 0) villageKeyItem.spinGroup.remove(villageKeyItem.spinGroup.children[0]);
        villageKeyItem.spinGroup.scale.setScalar(1);
        const heroKey = tpl.clone(true);
        heroKey.rotation.set(0.88, 0.25, 0.22); // Tilt upright cleanly so key silhouette shines while rotating
        villageKeyItem.spinGroup.add(heroKey);
      }
      RT.needsPausedRender = true;
    },
    undefined,
    (err) => console.warn('[key.glb] Gagal memuat:', err)
  );

  // Load items/lantern.glb (127.9k tris decimated cleanly to ~4.2k hero & ~1.6k NPC lanterns)
  itemLoader.load(
    getModelUrl('./assets/models/items/lantern.glb'),
    (gltf) => {
      gltf.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const rawH = Math.max(0.01, size.y);
      const heroScale = 0.42 / rawH;
      const miniScale = 0.24 / rawH;

      const buildLanternFromGltf = (cellSize, targetScale, withFlame) => {
        const grp = new THREE.Group();
        gltf.scene.traverse((obj) => {
          if (!obj.isMesh || !obj.geometry) return;
          const baseGeo = obj.geometry.clone();
          baseGeo.applyMatrix4(obj.matrixWorld);
          baseGeo.translate(-center.x, -center.y, -center.z);
          const decGeo = decimateItemGeo(baseGeo, cellSize);
          decGeo.scale(targetScale, targetScale, targetScale);
          decGeo.computeBoundingBox(); decGeo.computeBoundingSphere();
          glbSharedItemAssets.protectedGeos.push(decGeo);

          const origM = Array.isArray(obj.material) ? obj.material[0] : obj.material;
          const mat = origM ? origM.clone() : new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.48 });
          if (mat.transparent || (origM?.name || '').includes('007')) {
            mat.transparent = true;
            mat.opacity = 0.52;
            mat.emissive = new THREE.Color(0xfbbf24);
            mat.emissiveIntensity = 0.34;
          } else {
            mat.envMapIntensity = 0.22;
          }
          glbSharedItemAssets.protectedMats.push(mat);
          grp.add(new THREE.Mesh(decGeo, mat));
        });
        if (withFlame) {
          const flameMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
          glbSharedItemAssets.protectedMats.push(flameMat);
          const flame = new THREE.Mesh(
            new THREE.SphereGeometry(0.038 * (targetScale / heroScale), 8, 6),
            flameMat
          );
          glbSharedItemAssets.protectedGeos.push(flame.geometry);
          flame.position.y = -0.02 * (targetScale / heroScale);
          grp.add(flame);
        }
        return grp;
      };

      const heroLantern = buildLanternFromGltf(0.022, heroScale, true);
      const miniLantern = buildLanternFromGltf(0.036, miniScale, true);
      glbSharedItemAssets.lanternHeroTemplate = heroLantern;
      glbSharedItemAssets.lanternMiniTemplate = miniLantern;

      // Replace Clue #4 ("Lentera Tua Dermaga")
      const clueLantern = CLUES.find((c) => c.id === 4);
      if (clueLantern && clueLantern.spinGroup) {
        while (clueLantern.spinGroup.children.length > 0) clueLantern.spinGroup.remove(clueLantern.spinGroup.children[0]);
        clueLantern.spinGroup.scale.setScalar(1);
        clueLantern.spinGroup.add(heroLantern.clone(true));
      }
      // Replace villager & guard hand lanterns
      for (let i = 0; i < npcLanternHolders.length; i++) {
        const holder = npcLanternHolders[i];
        while (holder.children.length > 0) holder.remove(holder.children[0]);
        holder.add(miniLantern.clone(true));
      }
      RT.needsPausedRender = true;
    },
    undefined,
    (err) => console.warn('[lantern.glb] Gagal memuat:', err)
  );

  // Shared loader & normalizer for textured GLB pickups (chainsaw, camera, film-projector, pendant)
  const swapGroupWithGlb = (
    targetGroup: any,
    url: string,
    targetSize: number,
    opts: { rotX?: number; rotY?: number; rotZ?: number; emissiveHex?: number; emissiveIntensity?: number; onReady?: (holder: any) => void } = {}
  ) => {
    if (!targetGroup) return;
    itemLoader.load(
      url,
      (gltf) => {
        gltf.scene.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(gltf.scene);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(0.01, size.x, size.y, size.z);
        const sc = targetSize / maxDim;

        const holder = new THREE.Group();
        gltf.scene.traverse((obj) => {
          if (!obj.isMesh || !obj.geometry) return;
          const g = obj.geometry.clone();
          g.applyMatrix4(obj.matrixWorld);
          g.translate(-center.x, -center.y, -center.z);
          g.scale(sc, sc, sc);
          g.computeBoundingBox();
          g.computeBoundingSphere();
          glbSharedItemAssets.protectedGeos.push(g);

          const origM = Array.isArray(obj.material) ? obj.material[0] : obj.material;
          const mat = origM ? origM.clone() : new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.58 });
          if (mat.map) { mat.map.encoding = THREE.sRGBEncoding; mat.map.needsUpdate = true; }
          if (typeof mat.metalness === 'number' && mat.metalness > 0.55) mat.metalness = 0.55;
          mat.envMapIntensity = Math.min(0.25, mat.envMapIntensity ?? 0.25);
          if (mat.color) mat.color.multiplyScalar(0.82);
          if (!mat.emissive || mat.emissive.getHex() === 0) {
            mat.emissive = new THREE.Color(opts.emissiveHex ?? 0x262420);
          }
          mat.emissiveIntensity = Math.max(mat.emissiveIntensity || 0, opts.emissiveIntensity ?? 0.18);
          glbSharedItemAssets.protectedMats.push(mat);
          holder.add(new THREE.Mesh(g, mat));
        });
        holder.rotation.set(opts.rotX ?? 0, opts.rotY ?? 0, opts.rotZ ?? 0);
        targetGroup.scale.setScalar(1);
        while (targetGroup.children.length > 0) targetGroup.remove(targetGroup.children[0]);
        targetGroup.add(holder);
        opts.onReady?.(holder);
        RT.needsPausedRender = true;
      },
      undefined,
      (err) => console.warn(`[${url}] Gagal memuat:`, err)
    );
  };

  swapGroupWithGlb(chainsawPickup.spinGroup, getModelUrl('./assets/models/items/chainsaw.glb'), 1.06, {
    rotX: 0.14,
    rotY: 0.2,
    rotZ: 0.12,
    emissiveHex: 0x3b220d,
    emissiveIntensity: 0.20,
    onReady: (holder) => {
      const tpl = holder.clone(true);
      tpl.rotation.set(0, 0, 0);
      glbSharedItemAssets.chainsawTemplate = tpl;
      if (glbSharedItemAssets.onChainsawReady) glbSharedItemAssets.onChainsawReady(tpl);
    }
  });
  // Floor-standing tripod projector (proportional ~1.24m height, bottom-anchored so legs hover cleanly above floor!)
  {
    const clueProj = CLUES.find((c) => c.id === 0);
    if (clueProj && clueProj.spinGroup) {
      clueProj.spinGroup.userData.isTallStandingItem = true;
      itemLoader.load(
        getModelUrl('./assets/models/items/film-projector.glb'),
        (gltf) => {
          gltf.scene.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(gltf.scene);
          const size = box.getSize(new THREE.Vector3());
          const center = box.getCenter(new THREE.Vector3());
          const sc = 1.24 / Math.max(0.01, size.y);
          const holder = new THREE.Group();
          gltf.scene.traverse((obj) => {
            if (!obj.isMesh || !obj.geometry) return;
            const g = obj.geometry.clone();
            g.applyMatrix4(obj.matrixWorld);
            g.translate(-center.x, -box.min.y, -center.z);
            g.scale(sc, sc, sc);
            g.computeBoundingBox(); g.computeBoundingSphere();
            glbSharedItemAssets.protectedGeos.push(g);
            const origM = Array.isArray(obj.material) ? obj.material[0] : obj.material;
            const mat = origM ? origM.clone() : new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.58 });
            if (mat.map) { mat.map.encoding = THREE.sRGBEncoding; mat.map.needsUpdate = true; }
            if (typeof mat.metalness === 'number' && mat.metalness > 0.55) mat.metalness = 0.55;
            mat.envMapIntensity = Math.min(0.22, mat.envMapIntensity ?? 0.22);
            if (mat.color) mat.color.multiplyScalar(0.75);
            if (!mat.emissive || mat.emissive.getHex() === 0) mat.emissive = new THREE.Color(0x282824);
            mat.emissiveIntensity = Math.max(mat.emissiveIntensity || 0, 0.16);
            glbSharedItemAssets.protectedMats.push(mat);
            holder.add(new THREE.Mesh(g, mat));
          });
          while (clueProj.spinGroup.children.length > 0) clueProj.spinGroup.remove(clueProj.spinGroup.children[0]);
          clueProj.spinGroup.scale.setScalar(1);
          clueProj.spinGroup.position.y = 0.14;
          clueProj.spinGroup.add(holder);
          if (clueProj.mesh) {
            const oldAura = clueProj.mesh.children.find((ch) => ch.userData?.isItemAura);
            if (oldAura) clueProj.mesh.remove(oldAura);
            clueProj.mesh.add(createItemYellowAura({ radius: 0.56, height: 1.85 }));
          }
          RT.needsPausedRender = true;
        },
        undefined,
        (err) => console.warn('[film-projector.glb] Gagal memuat:', err)
      );
    }
  }
  swapGroupWithGlb(CLUES.find((c) => c.id === 1)?.spinGroup, getModelUrl('./assets/models/items/pendant.glb'), 0.34, {
    rotX: 0.12, rotY: 0, rotZ: 0, emissiveHex: 0x52360c, emissiveIntensity: 0.22
  });
  swapGroupWithGlb(CLUES.find((c) => c.id === 5)?.spinGroup, getModelUrl('./assets/models/items/camera.glb'), 0.38, {
    rotX: 0.16, rotY: 0.4, rotZ: 0, emissiveHex: 0x242830, emissiveIntensity: 0.18
  });

  // Load items/crowbar.glb (linggis pickup & POV weapon)
  itemLoader.load(
    getModelUrl('./assets/models/items/crowbar.glb'),
    (gltf) => {
      gltf.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const sc = 0.80 / Math.max(0.01, size.x, size.y, size.z);
      const tpl = new THREE.Group();
      gltf.scene.traverse((obj) => {
        if (!obj.isMesh || !obj.geometry) return;
        const g = obj.geometry.clone();
        g.applyMatrix4(obj.matrixWorld);
        g.translate(-center.x, -center.y, -center.z);
        g.scale(sc, sc, sc);
        g.computeBoundingBox(); g.computeBoundingSphere();
        glbSharedItemAssets.protectedGeos.push(g);
        const origM = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        const mat = origM ? origM.clone() : new THREE.MeshStandardMaterial({ color: 0x52525b, roughness: 0.62, metalness: 0.55 });
        if (mat.map) { mat.map.encoding = THREE.sRGBEncoding; mat.map.needsUpdate = true; }
        if (mat.color) mat.color.multiplyScalar(0.55);
        mat.roughness = Math.max(0.54, mat.roughness ?? 0.60);
        mat.metalness = Math.min(0.62, mat.metalness ?? 0.50);
        mat.envMapIntensity = 0.14;
        glbSharedItemAssets.protectedMats.push(mat);
        tpl.add(new THREE.Mesh(g, mat));
      });
      glbSharedItemAssets.crowbarTemplate = tpl;
      for (let i = 0; i < glbSharedItemAssets.crowbarSwapHolders.length; i++) {
        const holder = glbSharedItemAssets.crowbarSwapHolders[i];
        if (!holder) continue;
        while (holder.children.length > 0) holder.remove(holder.children[0]);
        holder.add(tpl.clone(true));
      }
      if (glbSharedItemAssets.onCrowbarReady) glbSharedItemAssets.onCrowbarReady(tpl);
      RT.needsPausedRender = true;
    },
    undefined,
    (err) => console.warn('[crowbar.glb] Gagal memuat:', err)
  );

  // Paint oily grime, rust streaks, soot, & mud onto clean GLB drum textures so ALL drums look heavily weathered
  const applyDrumGrimeOverlay = (srcTex: any) => {
    if (!srcTex || !srcTex.image) return srcTex;
    const img = srcTex.image;
    const sz = Math.min(512, Math.max(img.width || 256, img.height || 256));
    const cvs = document.createElement('canvas');
    cvs.width = sz; cvs.height = sz;
    const ctx = cvs.getContext('2d');
    if (!ctx) return srcTex;
    ctx.drawImage(img, 0, 0, sz, sz);
    // Oil stains, grease patches & rust grime
    for (let i = 0; i < 65; i++) {
      const px = hash2D(i * 19, 3) * sz;
      const py = hash2D(i * 29, 7) * sz;
      const rad = 10 + hash2D(i * 11, 5) * 34;
      const gr = ctx.createRadialGradient(px, py, 1, px, py, rad);
      gr.addColorStop(0, i % 3 === 0 ? 'rgba(18, 12, 8, 0.72)' : (i % 3 === 1 ? 'rgba(66, 30, 12, 0.56)' : 'rgba(12, 14, 12, 0.60)'));
      gr.addColorStop(1, 'rgba(12, 12, 10, 0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
    }
    // Vertical oil/rust runoff streaks down drum sides
    for (let st = 0; st < 42; st++) {
      const sx = hash2D(st * 37, 2) * sz;
      const sy = hash2D(st * 13, 8) * sz * 0.55;
      const len = 36 + hash2D(st * 43, 6) * (sz * 0.45);
      const sg = ctx.createLinearGradient(0, sy, 0, sy + len);
      sg.addColorStop(0, st % 2 === 0 ? 'rgba(10, 10, 8, 0.72)' : 'rgba(72, 32, 12, 0.55)');
      sg.addColorStop(1, 'rgba(10, 10, 8, 0)');
      ctx.fillStyle = sg;
      ctx.fillRect(sx, sy, 2 + (st % 5), len);
    }
    const nt = new THREE.CanvasTexture(cvs);
    nt.encoding = THREE.sRGBEncoding;
    nt.wrapS = srcTex.wrapS; nt.wrapT = srcTex.wrapT;
    nt.flipY = srcTex.flipY;
    nt.needsUpdate = true;
    return nt;
  };

  // Load oil-drum.glb & metal-barrel.glb for all gas stations + dirty sector barrels
  const loadDrumTemplate = (url: string, targetH: number) =>
    new Promise((resDrum) => {
      itemLoader.load(
        url,
        (gltf) => {
          gltf.scene.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(gltf.scene);
          const size = box.getSize(new THREE.Vector3());
          const center = box.getCenter(new THREE.Vector3());
          const sc = targetH / Math.max(0.05, size.y);
          const tpl = new THREE.Group();
          gltf.scene.traverse((obj) => {
            if (!obj.isMesh || !obj.geometry) return;
            const g = obj.geometry.clone();
            g.applyMatrix4(obj.matrixWorld);
            g.translate(-center.x, -box.min.y, -center.z);
            g.scale(sc, sc, sc);
            g.computeBoundingBox(); g.computeBoundingSphere();
            glbSharedItemAssets.protectedGeos.push(g);
            const origM = Array.isArray(obj.material) ? obj.material[0] : obj.material;
            const mat = origM ? origM.clone() : new THREE.MeshStandardMaterial({ color: 0x2c2e30, roughness: 0.90, metalness: 0.16 });
            if (mat.map) {
              mat.map = applyDrumGrimeOverlay(mat.map);
              mat.map.needsUpdate = true;
            }
            if (mat.color) mat.color.multiplyScalar(0.24);
            mat.roughness = Math.max(0.88, mat.roughness ?? 0.90);
            mat.metalness = Math.min(0.18, mat.metalness ?? 0.14);
            mat.envMapIntensity = 0.02;
            glbSharedItemAssets.protectedMats.push(mat);
            tpl.add(new THREE.Mesh(g, mat));
          });
          resDrum(tpl);
        },
        undefined,
        (err) => {
          console.warn(`[${url}] Gagal memuat:`, err);
          resDrum(null);
        }
      );
    });

  Promise.all([
    loadDrumTemplate(getModelUrl('./assets/models/items/oil-drum.glb'), 0.94),
    loadDrumTemplate(getModelUrl('./assets/models/items/metal-barrel.glb'), 0.92)
  ]).then(([oilTpl, metalTpl]) => {
    glbSharedItemAssets.oilDrumTemplate = oilTpl;
    glbSharedItemAssets.metalBarrelTemplate = metalTpl;
    for (let i = 0; i < glbSharedItemAssets.gasDrumHolders.length; i++) {
      const entry = glbSharedItemAssets.gasDrumHolders[i];
      const tpl = entry.kind === 'oil' ? (oilTpl || metalTpl) : (metalTpl || oilTpl);
      if (!entry.holder || !tpl) continue;
      while (entry.holder.children.length > 0) entry.holder.remove(entry.holder.children[0]);
      entry.holder.add((tpl as any).clone(true));
    }
    glbSharedItemAssets.gasDrumHolders.length = 0;
    for (let i = 0; i < glbSharedItemAssets.sectorDrumHolders.length; i++) {
      const entry = glbSharedItemAssets.sectorDrumHolders[i];
      const tpl = entry.kind === 'oil' ? (oilTpl || metalTpl) : (metalTpl || oilTpl);
      if (!entry.holder || !tpl) continue;
      while (entry.holder.children.length > 0) entry.holder.remove(entry.holder.children[0]);
      const inst = (tpl as any).clone(true);
      const sf = entry.targetH / 0.93;
      if (Math.abs(sf - 1) > 0.02) inst.scale.setScalar(sf);
      entry.holder.add(inst);
    }
    glbSharedItemAssets.sectorDrumHolders.length = 0;
    RT.needsPausedRender = true;
  });

  // Consistently use full 1:1 cardboard-box-1.glb (0.62m) & true dark linear albedo for night atmosphere
  const cardboardSpecs = [
    [getModelUrl('./assets/models/items/cardboard-box-1.glb'), 0.62]
  ] as const;

  Promise.all(
    cardboardSpecs.map(([url, targetW]) => new Promise((resBox) => {
      itemLoader.load(
        url,
        (gltf) => {
          gltf.scene.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(gltf.scene);
          const sz = box.getSize(new THREE.Vector3());
          const ctr = box.getCenter(new THREE.Vector3());
          const maxHoriz = Math.max(0.05, sz.x, sz.z);
          const sc = targetW / maxHoriz;

          const tpl = new THREE.Group();
          gltf.scene.traverse((obj) => {
            if (!obj.isMesh || !obj.geometry) return;
            const g = obj.geometry.clone();
            g.applyMatrix4(obj.matrixWorld);
            g.translate(-ctr.x, -box.min.y, -ctr.z);
            g.scale(sc, sc, sc);
            g.computeBoundingBox();
            g.computeBoundingSphere();
            glbSharedItemAssets.protectedGeos.push(g);

            const origM = Array.isArray(obj.material) ? obj.material[0] : obj.material;
            const mat = origM ? origM.clone() : new THREE.MeshStandardMaterial({ color: 0x261d14, roughness: 0.98 });
            const mName = (mat.name || '').toLowerCase();
            if (mat.map) { mat.map.encoding = THREE.sRGBEncoding; mat.map.needsUpdate = true; }
            if (mat.color) {
              if (mName.includes('print_ink')) mat.color.multiplyScalar(0.28);
              else mat.color.setRGB(0.13, 0.115, 0.10);
            }
            if (mat.emissive) mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
            mat.metalness = 0.0;
            mat.roughness = 0.98;
            mat.envMapIntensity = 0.015;
            glbSharedItemAssets.protectedMats.push(mat);
            tpl.add(new THREE.Mesh(g, mat));
          });
          resBox(tpl);
        },
        undefined,
        () => resBox(null)
      );
    }))
  ).then((boxes) => {
    const valid = boxes.filter(Boolean) as any[];
    if (valid.length === 0) return;
    glbSharedItemAssets.cardboardTemplates = valid;
    for (let i = 0; i < glbSharedItemAssets.cardboardSwapHolders.length; i++) {
      const entry = glbSharedItemAssets.cardboardSwapHolders[i];
      if (!entry?.holder) continue;
      while (entry.holder.children.length > 0) entry.holder.remove(entry.holder.children[0]);
      const tpl = valid[Math.abs(Math.floor(entry.seed)) % valid.length];
      entry.holder.add(tpl.clone(true));
    }
    RT.needsPausedRender = true;
  });
})();

export function randomizeHorrorLoot() {
  // Tag outdoor fallback candidates with their zone
  const keyPool = villageKeyCandidates.map((k) => ({ zoneId: 'village', zoneName: EXPLORE_ANCHORS.village.name, ...k }));
  const kSpot = keyPool[Math.floor(Math.random() * keyPool.length)];
  villageKeyItem.collected = false;
  villageKeyItem.x = kSpot.x; villageKeyItem.y = kSpot.y; villageKeyItem.z = kSpot.z;
  villageKeyItem.zoneId = kSpot.zoneId;
  villageKeyItem.zoneName = kSpot.zoneName;
  villageKeyItem.mesh.position.set(kSpot.x, kSpot.y, kSpot.z);
  villageKeyItem.mesh.visible = true;

  if (villageDoorObj) {
    villageDoorObj.unlocked = false;
    villageDoorObj.doorMesh.visible = true;
    villageDoorObj.lockMesh.visible = true;
    walkBoxes.forEach((wb) => { if (wb.keyTag === 'locked-house-door') wb.enabled = true; });
  }

  // Build unified cross-map loot pool across all 7 villages & landmarks
  const fullPool = [...randomLootSpots];
  pondokCandidates.forEach((p) => fullPool.push({ ...p, zoneId: 'pondok', zoneName: EXPLORE_ANCHORS.pondok.name }));
  pierCandidates.forEach((p) => fullPool.push({ ...p, zoneId: 'pier', zoneName: EXPLORE_ANCHORS.pier.name }));
  if (rakaItemSpot) fullPool.push({ ...rakaItemSpot, zoneId: 'rakaCar', zoneName: EXPLORE_ANCHORS.rakaCar.name });

  // Fisher-Yates shuffle
  for (let i = fullPool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = fullPool[i]; fullPool[i] = fullPool[j]; fullPool[j] = tmp;
  }

  const usedZones = new Set();
  const usedPositions = [];
  const isFarFromPicked = (cand) => usedPositions.every((u) => Math.hypot(cand.x - u.x, cand.z - u.z) > 6.5);

  CLUES.forEach((cl) => {
    cl.collected = false;
    if (cl.id === 3 && villageLockedSpot) {
      // Buku Harian Raka stays locked behind Rumah Tetua door
      cl.zoneId = 'village';
      cl.zoneName = EXPLORE_ANCHORS.village.name;
      cl.x = villageLockedSpot.x; cl.y = villageLockedSpot.y; cl.z = villageLockedSpot.z;
    } else {
      // Pick a spot preferably in a zone not yet carrying another clue
      let pick = fullPool.find((c) => !usedZones.has(c.zoneId) && isFarFromPicked(c));
      if (!pick) pick = fullPool.find((c) => isFarFromPicked(c)) || fullPool[0];
      usedZones.add(pick.zoneId);
      usedPositions.push(pick);
      cl.zoneId = pick.zoneId;
      cl.zoneName = pick.zoneName;
      cl.x = pick.x; cl.y = pick.y; cl.z = pick.z;
    }
    cl.mesh.position.set(cl.x, cl.y, cl.z);
    cl.mesh.visible = true;
  });
}

// =========================================================================
// 5D. POCONG FACTORY (KAIN KAFAN LUSUH & MATA MERAH): ROADSIDE + HUNTER AI
// =========================================================================
export const GHOSTS = [];
export const shroudTex = generateShroudTextures(256, maxAniso);
export const pocongBaseMat = new THREE.MeshStandardMaterial({
  map: shroudTex.map,
  normalMap: shroudTex.normalMap,
  normalScale: new THREE.Vector2(1.2, 1.2),
  color: 0xd6cfc2,
  roughness: 0.96,
  metalness: 0.02,
  transparent: true,
  opacity: 0.98
});
export const pocongRagMatBase = new THREE.MeshStandardMaterial({
  map: shroudTex.map,
  normalMap: shroudTex.normalMap,
  color: 0x8f8678,
  roughness: 0.98,
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.92
});
export const pocongTieMatBase = new THREE.MeshStandardMaterial({ color: 0x2c251d, roughness: 0.96, transparent: true, opacity: 0.98 });

export function generatePocongFaceTexture(variant = 0) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const v = ((variant % 4) + 4) % 4;
  const bgColors = ['#1d1414', '#747b74', '#8b8372', '#4f463d'];
  ctx.fillStyle = bgColors[v];
  ctx.fillRect(0, 0, 256, 256);

  // Hollow shading around cheeks & sunken eyes
  const g = ctx.createRadialGradient(128, 124, 16, 128, 128, 114);
  g.addColorStop(0, v === 0 ? '#2b1e1e' : (v === 1 ? '#8c948b' : (v === 2 ? '#a89f8e' : '#655a4e')));
  g.addColorStop(0.65, bgColors[v]);
  g.addColorStop(1, '#090707');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Dirt stains, cracks, or claw gashes depending on variant
  if (v === 0) {
    // Variant 0: Gosong arang & tetesan darah di bawah mata
    ctx.fillStyle = 'rgba(130, 8, 12, 0.78)';
    for (const ex of [96, 160]) {
      ctx.fillRect(ex - 5, 116, 10, 48);
      ctx.beginPath(); ctx.arc(ex, 164, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(10, 5, 5, 0.75)'; ctx.lineWidth = 3;
    for (let k = 0; k < 6; k++) {
      ctx.beginPath(); ctx.moveTo(70 + k * 22, 60); ctx.lineTo(82 + k * 18, 140); ctx.stroke();
    }
  } else if (v === 1) {
    // Variant 1: Wajah pucat retak & seringai sobek lebar
    ctx.strokeStyle = '#1b0708'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(74, 164); ctx.quadraticCurveTo(128, 198, 182, 162); ctx.stroke();
    ctx.strokeStyle = '#0f1210'; ctx.lineWidth = 2.5;
    for (let sx = 82; sx <= 174; sx += 15) {
      ctx.beginPath(); ctx.moveTo(sx, 158); ctx.lineTo(sx + 3, 184); ctx.stroke();
    }
  } else if (v === 2) {
    // Variant 2: Tengkorak berlumur tanah & gigi menyeringai
    ctx.fillStyle = '#110d0b';
    ctx.beginPath(); ctx.moveTo(120, 142); ctx.lineTo(128, 126); ctx.lineTo(136, 142); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1c1714'; ctx.fillRect(92, 162, 72, 26);
    ctx.fillStyle = '#d6ceb8';
    for (let tx = 96; tx <= 156; tx += 11) {
      ctx.fillRect(tx, 163, 7, 10);
      ctx.fillRect(tx, 176, 7, 10);
    }
  } else {
    // Variant 3: Cakaran merah diagonal & mulut menganga hitam
    ctx.strokeStyle = 'rgba(155, 16, 20, 0.85)'; ctx.lineWidth = 4;
    for (let cLine = 0; cLine < 3; cLine++) {
      ctx.beginPath(); ctx.moveTo(84 + cLine * 14, 72); ctx.lineTo(148 + cLine * 14, 178); ctx.stroke();
    }
    ctx.fillStyle = '#090405';
    ctx.beginPath(); ctx.ellipse(128, 176, 20, 26, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Deep sunken blackened eye hollows & twisted brows
  for (const ex of [96, 160]) {
    ctx.fillStyle = '#080506';
    ctx.beginPath(); ctx.ellipse(ex, 110, v === 2 ? 19 : 16, v === 3 ? 18 : 13, (ex < 128 ? -0.15 : 0.15), 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}
export const pocongFaceTexPool = [0, 1, 2, 3].map((v) => generatePocongFaceTexture(v));
export const pocongEyeColors = [0xff1e1e, 0xff5a00, 0xfca5a5, 0xe11d48];

export const redGlowCanvas = document.createElement('canvas');
redGlowCanvas.width = 64; redGlowCanvas.height = 64;
export const rgCtx = redGlowCanvas.getContext('2d');
export const rgGrad = rgCtx.createRadialGradient(32, 32, 2, 32, 32, 31);
rgGrad.addColorStop(0, 'rgba(255, 65, 65, 0.95)');
rgGrad.addColorStop(0.35, 'rgba(220, 20, 20, 0.55)');
rgGrad.addColorStop(1, 'rgba(140, 0, 0, 0)');
rgCtx.fillStyle = rgGrad;
rgCtx.fillRect(0, 0, 64, 64);
export const redGlowTex = new THREE.CanvasTexture(redGlowCanvas);
redGlowTex.encoding = THREE.sRGBEncoding;

export const pocongPts = [
  [0.03, 0.00], [0.16, 0.05], [0.18, 0.14], [0.10, 0.23],
  [0.21, 0.42], [0.25, 0.68], [0.17, 0.90], [0.29, 1.15],
  [0.31, 1.38], [0.14, 1.54], [0.23, 1.66], [0.24, 1.84],
  [0.18, 1.96], [0.085, 2.04], [0.17, 2.16], [0.20, 2.26], [0.03, 2.30]
].map(([r, y]) => new THREE.Vector2(r, y));
export const pocongBodyGeo = new THREE.LatheGeometry(pocongPts, 18);
{
  const posAttr = pocongBodyGeo.attributes.position;
  for (let vi = 0; vi < posAttr.count; vi++) {
    const vx = posAttr.getX(vi), vy = posAttr.getY(vi), vz = posAttr.getZ(vi);
    const angle = Math.atan2(vz, vx);
    const crinkle = 1 + Math.sin(angle * 5 + vy * 7.2) * 0.045 + Math.cos(vy * 13.0) * 0.025;
    const tuftTiltX = vy > 2.04 ? (vy - 2.04) * 0.24 : 0;
    const tuftTiltZ = vy > 2.04 ? (vy - 2.04) * 0.16 : 0;
    posAttr.setXYZ(vi, vx * crinkle + tuftTiltX, vy, vz * crinkle + tuftTiltZ);
  }
  pocongBodyGeo.computeVertexNormals();
}

export const pocongTieGeos = [
  { y: 0.23, r: 0.112, tilt: 0.08 },
  { y: 0.90, r: 0.182, tilt: -0.06 },
  { y: 1.54, r: 0.152, tilt: 0.05 },
  { y: 2.04, r: 0.095, tilt: -0.09 }
].map((t) => ({ ...t, geo: new THREE.TorusGeometry(t.r, 0.024, 6, 16) }));

export const pocongRagGeo = new THREE.PlaneGeometry(0.16, 0.48, 2, 4);
{
  const rp = pocongRagGeo.attributes.position;
  for (let ri = 0; ri < rp.count; ri++) {
    const ry = rp.getY(ri), rx = rp.getX(ri);
    const tNorm = Math.max(0, 0.24 - ry) / 0.48;
    rp.setX(ri, rx * (1 - tNorm * 0.45));
    rp.setZ(ri, Math.sin(tNorm * Math.PI * 1.4) * 0.05);
  }
  pocongRagGeo.computeVertexNormals();
}
export const pocongFaceGeo = new THREE.SphereGeometry(0.155, 10, 8);
export const pocongEyeGeo = new THREE.SphereGeometry(0.024, 8, 8);
export const pocongHaloGeo = new THREE.PlaneGeometry(0.17, 0.17);
export const pocongMouthGeo = new THREE.BoxGeometry(0.072, 0.024, 0.028);

export function createPocongEntity(variantIdx = 0) {
  const g = new THREE.Group();
  const v = ((variantIdx % 4) + 4) % 4;
  const bodyMat = pocongBaseMat.clone();
  const ragMat = pocongRagMatBase.clone();
  const tieMat = pocongTieMatBase.clone();
  const faceMat = new THREE.MeshStandardMaterial({
    map: pocongFaceTexPool[v],
    roughness: 0.95,
    transparent: true,
    opacity: 0.98
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: pocongEyeColors[v], transparent: true, opacity: 1.0 });
  const haloMat = new THREE.MeshBasicMaterial({
    map: redGlowTex, transparent: true, opacity: 0.92,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  });

  const body = new THREE.Mesh(pocongBodyGeo, bodyMat);
  body.castShadow = !RT.isMobileDevice;
  g.add(body);

  pocongTieGeos.forEach((t) => {
    const tie = new THREE.Mesh(t.geo, tieMat);
    tie.position.y = t.y;
    tie.rotation.x = Math.PI / 2 + t.tilt;
    tie.rotation.y = variantIdx * 0.7;
    g.add(tie);
  });

  const ragSpecs = [
    { x: -0.22, y: 0.76, z: 0.08, ry: -0.45, rz: -0.14 },
    { x: 0.23, y: 0.80, z: -0.05, ry: 0.55, rz: 0.16 },
    { x: -0.16, y: 0.38, z: -0.14, ry: -2.4, rz: -0.12 },
    { x: 0.17, y: 0.42, z: 0.13, ry: 0.25, rz: 0.15 }
  ];
  ragSpecs.forEach((rs) => {
    const rag = new THREE.Mesh(pocongRagGeo, ragMat);
    rag.position.set(rs.x, rs.y, rs.z);
    rag.rotation.set(0.08, rs.ry, rs.rz);
    g.add(rag);
  });

  const face = new THREE.Mesh(pocongFaceGeo, faceMat);
  face.scale.set(0.92, 1.15, 0.72);
  face.position.set(0, 1.79, 0.13);
  face.rotation.y = -Math.PI / 2;
  g.add(face);

  const mouth = new THREE.Mesh(pocongMouthGeo, new THREE.MeshBasicMaterial({ color: 0x0b0405, transparent: true, opacity: 0.96 }));
  mouth.position.set(0, 1.69, 0.232);
  mouth.scale.set(v === 1 ? 1.45 : 1.0, v === 3 ? 1.85 : 1.0, 1.0);
  g.add(mouth);

  for (const es of [-1, 1]) {
    const ex = es * 0.056;
    const eye = new THREE.Mesh(pocongEyeGeo, eyeMat);
    eye.position.set(ex, 1.815, 0.236);
    g.add(eye);
    const halo = new THREE.Mesh(pocongHaloGeo, haloMat);
    halo.position.set(ex, 1.815, 0.252);
    g.add(halo);
  }

  worldGroup.add(g);
  return { mesh: g, bodyMat, ragMat, tieMat, faceMat, eyeMat, haloMat, mouth, x: 0, y: 0, z: 0, triggered: false, fade: 1.0 };
}

export function setPocongVariant(ent, vIdx) {
  const v = ((vIdx % 4) + 4) % 4;
  ent.faceMat.map = pocongFaceTexPool[v];
  ent.faceMat.needsUpdate = true;
  ent.eyeMat.color.setHex(pocongEyeColors[v]);
  if (ent.mouth) ent.mouth.scale.set(v === 1 ? 1.45 : 1.0, v === 3 ? 1.85 : 1.0, 1.0);
}

export const GHOST_BASE_TS = [0.06, 0.24, 0.44, 0.64, 0.77, 0.93];
GHOST_BASE_TS.forEach((bt, idx) => {
  const gh = createPocongEntity(idx);
  gh.baseT = bt;
  GHOSTS.push(gh);
});

export function randomizeRoadGhosts() {
  GHOSTS.forEach((gh, idx) => {
    const jitterT = (gh.baseT + (Math.random() - 0.5) * 0.05 + 1) % 1;
    const f = roadFrames[Math.floor(jitterT * ROAD_SAMPLES) % ROAD_SAMPLES];
    const side = Math.random() < 0.5 ? -1 : 1;
    const dist = f.zone === 3 ? (f.halfW - 0.55) * -1 : side * (f.halfW + 1.0 + Math.random() * 2.5);
    gh.x = f.x + f.rx * dist;
    gh.y = f.y;
    gh.z = f.z + f.rz * dist;
    gh.triggered = false;
    gh.fade = 1.0;
    gh.mesh.position.set(gh.x, gh.y, gh.z);
    gh.mesh.visible = true;
  });
}

// Active Patrol / Chase Pocong for On-Foot Forest & Village Encounters
export const hunterPocong = {
  ...createPocongEntity(9),
  active: false,
  state: 'idle', // 'patrol' | 'chase' | 'search'
  zoneId: null,
  roadStalk: false,
  targetX: 0,
  targetZ: 0,
  searchTimer: 0,
  alertTimer: 0,
  stepPhase: 0,
  spawnDelay: 0
};
hunterPocong.mesh.visible = false;

// AI Traffic Cars
export const trafficCars = [];
// Sculpted Realistic 3D Traffic Cars (Lower beltline body + exposed glossy automotive glass cabin + roof cap + A/B/C pillars)
const _carPartsCache = (() => {
  const buildSculptedProfileGeo = (pts, width, bevelSize = 0.05) => {
    const sh = new THREE.Shape();
    sh.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: width - bevelSize * 2,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize,
      bevelThickness: bevelSize
    });
    geo.translate(0, 0, -(width - bevelSize * 2) * 0.5);
    geo.rotateY(Math.PI / 2); // +X profile becomes -Z (front nose at -Z)
    geo.computeVertexNormals();
    return geo;
  };

  // Lower body sculpted ONLY up to beltline (y = 0.88) so the entire upper greenhouse glass sits cleanly exposed!
  const sedanBodyGeo = buildSculptedProfileGeo([
    [-2.08, 0.30], [-2.14, 0.52], [-2.06, 0.86], [-1.32, 0.90],
    [1.06, 0.90], [2.04, 0.82], [2.16, 0.52], [2.10, 0.28]
  ], 1.84, 0.055);
  const sedanRoofGeo = buildSculptedProfileGeo([
    [-0.98, 1.33], [0.46, 1.35], [0.42, 1.41], [-0.94, 1.39]
  ], 1.54, 0.03);
  const sedanGlassGeo = buildSculptedProfileGeo([
    [-1.28, 0.86], [-0.94, 1.35], [0.42, 1.37], [1.02, 0.86]
  ], 1.60, 0.025);

  // SUV / MPV lower body up to beltline + long wagon roof cap + full panoramic greenhouse glass
  const suvBodyGeo = buildSculptedProfileGeo([
    [-2.04, 0.34], [-2.12, 0.60], [-2.04, 1.00], [1.08, 0.98],
    [2.04, 0.88], [2.15, 0.58], [2.08, 0.32]
  ], 1.88, 0.055);
  const suvRoofGeo = buildSculptedProfileGeo([
    [-1.80, 1.49], [0.46, 1.51], [0.42, 1.58], [-1.74, 1.56]
  ], 1.58, 0.03);
  const suvGlassGeo = buildSculptedProfileGeo([
    [-1.96, 0.94], [-1.74, 1.51], [0.42, 1.53], [1.04, 0.94]
  ], 1.64, 0.025);

  const tireGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.25, 18);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.27, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.28, 0.045, 0.38);

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f1113, roughness: 0.94, metalness: 0.04, envMapIntensity: 0.04 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.48, metalness: 0.45, envMapIntensity: 0.14 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0c1722, roughness: 0.18, metalness: 0.35,
    emissive: 0x050e17, emissiveIntensity: 0.14, envMapIntensity: 0.16
  });
  const trimBlackMat = new THREE.MeshStandardMaterial({ color: 0x13161a, roughness: 0.84, metalness: 0.12, envMapIntensity: 0.08 });
  const grilleChromeMat = new THREE.MeshStandardMaterial({ color: 0x525b66, roughness: 0.44, metalness: 0.48, envMapIntensity: 0.16 });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
  const amberMat = new THREE.MeshBasicMaterial({ color: 0xb45309 });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xb91c1c });
  const plateMat = new THREE.MeshBasicMaterial({ color: 0x0f141a });

  return {
    sedanBodyGeo, sedanRoofGeo, sedanGlassGeo,
    suvBodyGeo, suvRoofGeo, suvGlassGeo,
    tireGeo, rimGeo, spokeGeo,
    tireMat, rimMat, glassMat, trimBlackMat, grilleChromeMat,
    headMat, amberMat, tailMat, plateMat
  };
})();

let _trafficSpawnIdx = 0;
export function createTrafficCar(bodyColorHex) {
  const isSuv = (_trafficSpawnIdx++ % 2) === 1;
  const g = new THREE.Group();
  const bodyColor = new THREE.Color(bodyColorHex);
  const hsl = { h: 0, s: 0, l: 0 };
  bodyColor.getHSL(hsl);
  bodyColor.setHSL(hsl.h, hsl.s * 0.60, Math.min(0.22, hsl.l * 0.38));
  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor, metalness: 0.32, roughness: 0.52, envMapIntensity: 0.14
  });

  // Lower body shell + clearly exposed dark-blue reflective window greenhouse + roof cap
  const shell = new THREE.Mesh(isSuv ? _carPartsCache.suvBodyGeo : _carPartsCache.sedanBodyGeo, bodyMat);
  shell.castShadow = true;
  g.add(shell);

  const glass = new THREE.Mesh(isSuv ? _carPartsCache.suvGlassGeo : _carPartsCache.sedanGlassGeo, _carPartsCache.glassMat);
  g.add(glass);

  const roof = new THREE.Mesh(isSuv ? _carPartsCache.suvRoofGeo : _carPartsCache.sedanRoofGeo, bodyMat);
  roof.castShadow = true;
  g.add(roof);

  // Sculpted painted A/B/C side pillars framing front windshield, rear window & side door glass cleanly!
  const pillarSideX = isSuv ? 0.79 : 0.77;
  const pillarTopY = isSuv ? 1.24 : 1.14;
  const pillarH = isSuv ? 0.56 : 0.48;
  for (const sx of [-1, 1]) {
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, pillarH, 0.11), _carPartsCache.trimBlackMat);
    bPillar.position.set(sx * pillarSideX, pillarTopY, 0.12);
    g.add(bPillar);
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.09, pillarH * 1.18, 0.09), bodyMat);
    aPillar.position.set(sx * pillarSideX, pillarTopY - 0.02, -0.72);
    aPillar.rotation.x = -0.68;
    g.add(aPillar);
    const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.09, pillarH * 1.14, 0.12), bodyMat);
    cPillar.position.set(sx * pillarSideX, pillarTopY - 0.02, isSuv ? 1.82 : 1.10);
    cPillar.rotation.x = isSuv ? 0.35 : 0.62;
    g.add(cPillar);
  }

  // Dark matte front/rear lower bumpers + side skirts
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.22, 0.20), _carPartsCache.trimBlackMat);
  frontBumper.position.set(0, 0.34, -2.14); g.add(frontBumper);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.22, 0.20), _carPartsCache.trimBlackMat);
  rearBumper.position.set(0, 0.35, 2.11); g.add(rearBumper);
  for (const sx of [-0.90, 0.90]) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 2.18), _carPartsCache.trimBlackMat);
    skirt.position.set(sx, 0.29, 0); g.add(skirt);
  }

  // Front dark radiator grille + chrome slat + side wing mirrors
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.20, 0.08), _carPartsCache.trimBlackMat);
  grille.position.set(0, 0.56, -2.18); g.add(grille);
  const chromeBar = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.045, 0.095), _carPartsCache.grilleChromeMat);
  chromeBar.position.set(0, 0.60, -2.185); g.add(chromeBar);

  for (const sx of [-1, 1]) {
    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.08), bodyMat);
    mirrorArm.position.set(sx * 0.95, 0.96, -0.78); g.add(mirrorArm);
    const mirrorCap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.13), bodyMat);
    mirrorCap.position.set(sx * 1.03, 0.98, -0.75); g.add(mirrorCap);

    // Multi-element headlights & amber indicators (front)
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.13, 0.08), _carPartsCache.headMat);
    hl.position.set(sx * 0.66, 0.60, -2.16); g.add(hl);
    const hlInd = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.11, 0.09), _carPartsCache.amberMat);
    hlInd.position.set(sx * 0.87, 0.60, -2.13); g.add(hlInd);

    // Rear wraparound brake/tail lights
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.14, 0.08), _carPartsCache.tailMat);
    tl.position.set(sx * 0.65, isSuv ? 0.78 : 0.68, 2.13); g.add(tl);
    const tlInd = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 0.08), _carPartsCache.amberMat);
    tlInd.position.set(sx * 0.87, isSuv ? 0.78 : 0.68, 2.10); g.add(tlInd);
  }

  // Front & rear dark license plates
  for (const pz of [-2.19, 2.14]) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.13, 0.03), _carPartsCache.plateMat);
    plate.position.set(0, 0.41, pz); g.add(plate);
  }

  // 4 sculpted tires + metallic 5-spoke rims on wheel hubs
  const wheelY = 0.36;
  const wheels = [];
  for (const wx of [-0.88, 0.88]) {
    for (const wz of [-1.36, 1.32]) {
      const wGrp = new THREE.Group();
      wGrp.position.set(wx, wheelY, wz);
      wGrp.add(new THREE.Mesh(_carPartsCache.tireGeo, _carPartsCache.tireMat));
      wGrp.add(new THREE.Mesh(_carPartsCache.rimGeo, _carPartsCache.rimMat));
      for (let sp = 0; sp < 3; sp++) {
        const spoke = new THREE.Mesh(_carPartsCache.spokeGeo, _carPartsCache.rimMat);
        spoke.rotation.x = (sp * Math.PI) / 3;
        wGrp.add(spoke);
      }
      g.add(wGrp);
      wheels.push(wGrp);
    }
  }
  g.userData.wheels = wheels;

  scene.add(g);
  return g;
}
[
  { color: 0xb91c1c, t: 0.12, speed: 12.5 },
  { color: 0x1d4ed8, t: 0.34, speed: 14.0 },
  { color: 0x0f766e, t: 0.53, speed: 13.0 },
  { color: 0xd97706, t: 0.77, speed: 10.5 },
  { color: 0x7c3aed, t: 0.90, speed: 12.0 }
].forEach((cfg) => {
  const f = roadFrames[Math.floor(cfg.t * ROAD_SAMPLES) % ROAD_SAMPLES];
  const laneOff = Math.min(1.85, f.halfW * 0.42);
  trafficCars.push({
    mesh: createTrafficCar(cfg.color),
    t: cfg.t,
    baseSpeedMps: cfg.speed,
    speed: cfg.speed,
    x: f.x + f.rx * laneOff,
    z: f.z + f.rz * laneOff,
    heading: f.heading + Math.PI,
    offLat: 0,
    offLatVel: 0,
    stunTimer: 0,
    pitchKick: 0,
    yawKick: 0,
    hitCooldown: 0
  });
});
[
  { color: 0x0ea5e9, branchIdx: 3, u: 0.35, dir: 1, speed: 13.5 },
  { color: 0xe11d48, branchIdx: 4, u: 0.65, dir: -1, speed: 15.0 },
  { color: 0x10b981, branchIdx: 5, u: 0.48, dir: 1, speed: 11.5 },
  { color: 0xf59e0b, branchIdx: 6, u: 0.52, dir: -1, speed: 13.0 }
].forEach((cfg) => {
  const br = BRANCH_ROADS[cfg.branchIdx];
  if (!br || br.frames.length < 4) return;
  const f = br.frames[Math.floor(cfg.u * (br.frames.length - 1))];
  const laneOff = Math.min(1.85, f.halfW * 0.42) * cfg.dir;
  trafficCars.push({
    mesh: createTrafficCar(cfg.color),
    t: f.t,
    branchIdx: cfg.branchIdx,
    branchU: cfg.u,
    branchDir: cfg.dir,
    baseSpeedMps: cfg.speed,
    speed: cfg.speed,
    x: f.x + f.rx * laneOff,
    z: f.z + f.rz * laneOff,
    heading: f.heading + (cfg.dir < 0 ? Math.PI : 0),
    offLat: 0, offLatVel: 0, stunTimer: 0, pitchKick: 0, yawKick: 0, hitCooldown: 0
  });
});

// Hook & loader for GLB player car (vehicles/electric-car.glb) & randomized non-electric AI traffic cars
export const glbVehicleSystem: {
  playerTemplate: any;
  trafficTemplates: any[];
  onPlayerBodyReady: ((tpl: any) => void) | null;
} = {
  playerTemplate: null,
  trafficTemplates: [],
  onPlayerBodyReady: null
};

(function loadGlbVehicles() {
  const loader = new GLTFLoader();
  const buildVehicleTemplate = (url: string, targetLen: number) => new Promise((resolve) => {
    loader.load(
      url,
      (gltf) => {
        const root = gltf.scene;
        root.updateMatrixWorld(true);
        const rawBox = new THREE.Box3().setFromObject(root);
        const rawSize = rawBox.getSize(new THREE.Vector3());
        const rawCenter = rawBox.getCenter(new THREE.Vector3());
        const sc = targetLen / Math.max(0.5, rawSize.z);

        const vehicleGrp = new THREE.Group();
        const inner = new THREE.Group();
        // GLB vehicles face +Z; rotate PI around Y so they face -Z (game forward!)
        inner.rotation.y = Math.PI;
        inner.scale.setScalar(sc);
        inner.position.set(-rawCenter.x * sc, -rawBox.min.y * sc, -rawCenter.z * sc);
        inner.add(root);
        vehicleGrp.add(inner);

        const wheels: any[] = [];
        const tmpHsl = { h: 0, s: 0, l: 0 };
        root.traverse((obj: any) => {
          const nm = (obj.name || '').toLowerCase();
          if (nm.includes('wheel_')) wheels.push(obj);
          if (!obj.isMesh) return;
          obj.castShadow = !RT.isMobileDevice;
          obj.receiveShadow = true;
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m: any) => {
            if (!m) return;
            const mName = (m.name || '').toLowerCase();
            if (m.map) { m.map.encoding = THREE.sRGBEncoding; m.map.needsUpdate = true; }
            if (nm.includes('window') || mName.includes('window') || mName.includes('glass') || m.transparent) {
              m.transparent = true;
              m.color?.setHex(0x0b1622);
              m.opacity = 0.78;
              m.roughness = 0.20;
              m.metalness = 0.32;
              m.envMapIntensity = 0.14;
            } else if (mName.includes('tire')) {
              m.color?.setHex(0x111316);
              m.roughness = Math.max(0.92, m.roughness ?? 0.92);
              m.metalness = 0.04;
              m.envMapIntensity = 0.04;
            } else if (mName.includes('hubcap') || mName.includes('rim')) {
              if (m.color) {
                m.color.getHSL(tmpHsl);
                m.color.setHSL(tmpHsl.h, tmpHsl.s * 0.45, Math.min(0.24, tmpHsl.l * 0.28));
              }
              m.roughness = Math.max(0.48, m.roughness ?? 0.48);
              m.metalness = Math.min(0.42, m.metalness ?? 0.42);
              m.envMapIntensity = 0.12;
            } else {
              // Darken & desaturate car paint, trim, and textured PBR body to blend into foggy night forest
              if (m.color) {
                if (m.map) {
                  m.color.multiplyScalar(0.38);
                } else {
                  m.color.getHSL(tmpHsl);
                  m.color.setHSL(tmpHsl.h, tmpHsl.s * 0.58, Math.min(0.24, tmpHsl.l * 0.36));
                }
              }
              if (m.emissive && m.emissive.getHex() !== 0) {
                m.emissive.multiplyScalar(0.35);
                m.emissiveIntensity = Math.min(0.25, m.emissiveIntensity ?? 0.25);
              }
              m.roughness = Math.max(0.50, m.roughness ?? 0.50);
              m.metalness = Math.min(0.34, m.metalness ?? 0.24);
              m.envMapIntensity = 0.13;
            }
          });
        });

        vehicleGrp.userData.wheels = wheels;
        vehicleGrp.userData.wheelSpinSign = 1; // +rotation.x inside PI-rotated inner rolls forward along -Z
        vehicleGrp.userData.halfLen = (rawSize.z * sc) * 0.5;
        vehicleGrp.userData.halfWidth = (rawSize.x * sc) * 0.5;
        resolve(vehicleGrp);
      },
      undefined,
      (err) => {
        console.warn(`[${url}] Gagal memuat kendaraan GLB:`, err);
        resolve(null);
      }
    );
  });

  // 1. Player car: electric-car.glb
  buildVehicleTemplate(getModelUrl('./assets/models/vehicles/electric-car.glb'), 4.46).then((tpl: any) => {
    if (!tpl) return;
    glbVehicleSystem.playerTemplate = tpl;
    if (glbVehicleSystem.onPlayerBodyReady) glbVehicleSystem.onPlayerBodyReady(tpl);
  });

  // 2. Traffic vehicles: random from non-electric models
  const trafficUrls = [
    [getModelUrl('./assets/models/vehicles/1950s-pickup-truck.glb'), 4.95],
    [getModelUrl('./assets/models/vehicles/1960s-microbus.glb'), 4.55],
    [getModelUrl('./assets/models/vehicles/1970s-hatchback.glb'), 4.15],
    [getModelUrl('./assets/models/vehicles/compact-car.glb'), 3.95]
  ] as const;

  Promise.all(trafficUrls.map(([u, len]) => buildVehicleTemplate(u, len))).then((loaded) => {
    const valid = loaded.filter(Boolean) as any[];
    if (valid.length === 0) return;
    glbVehicleSystem.trafficTemplates = valid;

    for (let i = 0; i < trafficCars.length; i++) {
      const tc = trafficCars[i];
      const pick = valid[Math.floor(Math.random() * valid.length)];
      const oldMesh = tc.mesh;
      const newMesh = pick.clone(true);

      // Rebind cloned wheels so each car spins its own wheels independently
      const clonedWheels: any[] = [];
      newMesh.traverse((obj: any) => {
        if ((obj.name || '').toLowerCase().includes('wheel_')) clonedWheels.push(obj);
      });
      newMesh.userData.wheels = clonedWheels;
      newMesh.userData.wheelSpinSign = 1;

      // Subtle night headlights + taillights + soft contact shadow
      const hw = (pick.userData.halfWidth || 0.90) * 0.68;
      const flZ = -(pick.userData.halfLen || 2.15) - 0.01;
      const rlZ = +(pick.userData.halfLen || 2.15) + 0.01;
      for (const sx of [-hw, hw]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.10, 0.04), _carPartsCache.headMat);
        hl.position.set(sx, 0.58, flZ); newMesh.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.04), _carPartsCache.tailMat);
        tl.position.set(sx, 0.64, rlZ); newMesh.add(tl);
      }
      newMesh.add(createContactShadowMesh((pick.userData.halfWidth || 0.95) * 2.45, (pick.userData.halfLen || 2.2) * 2.15, 0.85, 0.025));

      newMesh.position.copy(oldMesh.position);
      newMesh.rotation.copy(oldMesh.rotation);
      newMesh.visible = oldMesh.visible;
      scene.remove(oldMesh);
      scene.add(newMesh);
      tc.mesh = newMesh;
    }
    RT.needsPausedRender = true;
  });
})();

// Dust motes & Volumetric Forest Sunbeams (crepuscular rays through canopy)
export const DUST_COUNT = RT.isMobileDevice ? 120 : 260;
export const dustGeo = new THREE.BufferGeometry();
export const dustPos = new Float32Array(DUST_COUNT * 3), dustSeeds = new Float32Array(DUST_COUNT * 3);
for (let i = 0; i < DUST_COUNT; i++) {
  dustSeeds[i * 3] = (Math.random() - 0.5) * 32;
  dustSeeds[i * 3 + 1] = 0.6 + Math.random() * 8.5;
  dustSeeds[i * 3 + 2] = (Math.random() - 0.5) * 36;
}
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
export const dustMat = new THREE.PointsMaterial({ map: generateSoftParticleTexture(), size: 0.25, transparent: true, opacity: 0.40, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xffe8b0 });
export const dustPoints = new THREE.Points(dustGeo, dustMat);
dustPoints.frustumCulled = false;
scene.add(dustPoints);

// Smooth Gaussian Radial Ripple & Bow-Wave Textures + Splash Droplet Spray FX
function generateSmoothRippleTex() {
  const sz = 128, c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(sz * 0.5, sz * 0.5, sz * 0.14, sz * 0.5, sz * 0.5, sz * 0.50);
  g.addColorStop(0.00, 'rgba(186, 230, 253, 0.0)');
  g.addColorStop(0.55, 'rgba(186, 230, 253, 0.14)');
  g.addColorStop(0.76, 'rgba(224, 242, 254, 0.88)');
  g.addColorStop(0.88, 'rgba(186, 230, 253, 0.35)');
  g.addColorStop(1.00, 'rgba(186, 230, 253, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  return t;
}

const smoothRippleTex = generateSmoothRippleTex();
export const waterWakeGroup = new THREE.Group();
waterWakeGroup.visible = false;
scene.add(waterWakeGroup);
export const waterWakeRings = [];
const wakePlaneGeo = new THREE.PlaneGeometry(2.8, 2.8);
for (let i = 0; i < 4; i++) {
  const ringMat = new THREE.MeshBasicMaterial({
    map: smoothRippleTex,
    color: i % 2 === 0 ? 0xe0f2fe : 0xbae6fd,
    transparent: true, opacity: 0.55,
    depthWrite: false, side: THREE.DoubleSide
  });
  const ringMesh = new THREE.Mesh(wakePlaneGeo, ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = i * 0.002;
  waterWakeGroup.add(ringMesh);
  waterWakeRings.push({ mesh: ringMesh, mat: ringMat, phase: i / 4 });
}
const wakeBowMat = new THREE.MeshBasicMaterial({
  map: smoothRippleTex, color: 0xf0f9ff, transparent: true, opacity: 0.48, depthWrite: false, side: THREE.DoubleSide
});
export const waterWakeBow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), wakeBowMat);
waterWakeBow.rotation.x = -Math.PI / 2;
waterWakeGroup.add(waterWakeBow);

export const SPLASH_COUNT = RT.isMobileDevice ? 64 : 128;
export const splashGeo = new THREE.BufferGeometry();
export const splashPos = new Float32Array(SPLASH_COUNT * 3);
export const splashVel = new Float32Array(SPLASH_COUNT * 3);
export const splashLife = new Float32Array(SPLASH_COUNT);
for (let i = 0; i < SPLASH_COUNT; i++) splashPos[i * 3 + 1] = -999;
splashGeo.setAttribute('position', new THREE.BufferAttribute(splashPos, 3));
export const splashMat = new THREE.PointsMaterial({
  map: generateSoftParticleTexture(), size: 0.85, transparent: true, opacity: 0.92,
  depthWrite: false, color: 0xe0f2fe
});
export const waterSplashPoints = new THREE.Points(splashGeo, splashMat);
waterSplashPoints.frustumCulled = false;
waterSplashPoints.visible = false;
scene.add(waterSplashPoints);

// Low swirling ground fog wisps visible in headlights & moonlight
export const MIST_COUNT = RT.isMobileDevice ? 28 : 48;
export const fogMistGeo = new THREE.BufferGeometry();
export const fogMistPos = new Float32Array(MIST_COUNT * 3), fogMistSeeds = new Float32Array(MIST_COUNT * 3);
for (let i = 0; i < MIST_COUNT; i++) {
  fogMistSeeds[i * 3] = (Math.random() - 0.5) * 90;
  fogMistSeeds[i * 3 + 1] = 0.25 + Math.random() * 2.1;
  fogMistSeeds[i * 3 + 2] = (Math.random() - 0.5) * 90;
}
fogMistGeo.setAttribute('position', new THREE.BufferAttribute(fogMistPos, 3));
export const fogMistMat = new THREE.PointsMaterial({ map: generateSoftParticleTexture(), size: 24, sizeAttenuation: true, transparent: true, opacity: 0.11, depthWrite: false, fog: false, color: 0x94a3b8 });
export const fogMistPoints = new THREE.Points(fogMistGeo, fogMistMat);
fogMistPoints.frustumCulled = false;
scene.add(fogMistPoints);

export const sunRayUniforms = {
  uColor: { value: new THREE.Color(0xfff0d4) },
  uOpacity: { value: 0.14 },
  uTime: { value: 0 }
};
export const sunRayMat = new THREE.ShaderMaterial({
  uniforms: sunRayUniforms,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vWorldPos;
    varying vec3 vNormalW;
    void main() {
      vUv = uv;
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      vNormalW = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform vec3 uColor;
    uniform float uOpacity;
    uniform float uTime;
    varying vec2 vUv;
    varying vec3 vWorldPos;
    varying vec3 vNormalW;
    void main() {
      float horiz = pow(sin(clamp(vUv.x, 0.0, 1.0) * 3.14159265), 1.85);
      float vert = smoothstep(0.0, 0.30, vUv.y) * smoothstep(1.0, 0.65, vUv.y);
      float streaks = 0.62 + 0.38 * sin(vUv.x * 16.0 + vWorldPos.x * 0.22 + uTime * 0.45)
                                 * sin(vUv.x * 9.0 - vWorldPos.z * 0.18 + uTime * 0.25);
      vec3 viewDir = normalize(cameraPosition - vWorldPos);
      float facing = abs(dot(normalize(vNormalW), viewDir));
      float angleFade = smoothstep(0.08, 0.50, facing);
      float alpha = horiz * vert * streaks * angleFade * uOpacity;
      if (alpha < 0.002) discard;
      gl_FragColor = vec4(uColor, alpha);
    }
  `
});

export const sunRayGroup = new THREE.Group();
scene.add(sunRayGroup);
export const sunShafts = [];
export const SUN_RAY_COUNT = RT.isMobileDevice ? 8 : 26;
export const RAY_SPAN = 128;
export const RAY_HALF = RAY_SPAN * 0.5;
export const rayPlaneGeo = new THREE.PlaneGeometry(1, 1);
export const rayRand = mulberry32(9901);
for (let i = 0; i < SUN_RAY_COUNT; i++) {
  const holder = new THREE.Group();
  const p1 = new THREE.Mesh(rayPlaneGeo, sunRayMat);
  const p2 = new THREE.Mesh(rayPlaneGeo, sunRayMat);
  p2.rotation.y = Math.PI * 0.5;
  holder.add(p1);
  holder.add(p2);
  const w = 5.2 + rayRand() * 5.0;
  const len = 34 + rayRand() * 14;
  holder.scale.set(w, len, w);
  sunRayGroup.add(holder);
  sunShafts.push({
    mesh: holder,
    bx: rayRand() * RAY_SPAN,
    bz: rayRand() * RAY_SPAN,
    len
  });
}
export const _sunDirNorm = new THREE.Vector3();
export const _sunRayQuat = new THREE.Quaternion();
enableHierarchyShadows(worldGroup, RT.isMobileDevice);

