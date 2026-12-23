// @ts-nocheck
import * as THREE from 'three';
import { showFatalError, isMobileDevice, mulberry32, hash2D, smoothNoise2D, fbm2D, createNormalFromHeight, createTextureFromArray, generateSmoothAsphaltTextures, generateSmoothMeadowTextures, generateSmoothBarkTextures, generateBirchBarkTextures, generateRockTextures, generateMossyBrickTextures, generateShroudTextures, generateDirtGroundTextures, generateFeatheredAlphaTex, generateBambooWeaveTextures, generateWoodPlankTextures, generateRoofTileTextures, generateMusholaTextureSet, generateSwampWaterTexture, generateLeafSprayTexture, tuneFoliageMaterial, generateGrassTuftTexture, generateWaterNormalMap, generateDashboardLeatherTexture, generateSoftParticleTexture, createContactShadowMesh } from './textures';
import { CIRCUIT_WAYPOINTS, routeCurve, ROUTE_LENGTH_M, ROAD_SAMPLES, roadFrames, LAKE_CENTER_X, LAKE_CENTER_Z, LAKE_WATER_Y, ZONES, CHECKPOINTS, getZoneAtT, smoothstep01, wrapAngle, GRID_MIN, GRID_MAX, GRID_CELL, GRID_DIM, roadGrid, naturalRollingH, HUB_CEN_X, HUB_CEN_Z, HUB_CEN_Y, HUB_NORTH_X, HUB_NORTH_Z, HUB_NORTH_Y, SWAMP_CENTER_X, SWAMP_CENTER_Z, SWAMP_WATER_Y, branchPoint, mainPtAtT, BRANCH_SPECS, BRANCH_ROADS, allBranchFrames, queryNearestRoad, WARUNG_FRAME, WARUNG_POS, isNearWarungArea, makeExploreAnchor, makeBranchAnchor, EXPLORE_ANCHORS, EXPLORE_ANCHOR_LIST, campHendraAnchor, LONE_CAMPS, GAS_STATIONS, MUSHOLA_LIST, distToSegmentXZ, isNearExploreZone, computeWorldTerrainHeight, SoundEngine, canvas, renderer, maxAniso, HD_TEX, HD_LEAF, scene, camera, skyUniforms, skyMat, skyDome, hemiLight, sunLight, dCam, warmLightSources, pooledWarmLights, setActiveSectorBuildTag, registerWarmLight, clearWarmLightsByTag, pmremGenerator, updateEnvironmentMap, TIME_PRESETS } from './world-data-audio';
import { asphaltTex, roadMat, branchRoadMat, meadowTex, terrainMat, oakBarkTex, oakBarkMat, pineBarkTex, pineBarkMat, birchBarkTex, birchBarkMat, rockTex, rockMat, cliffWallMat, oakLeafTex, oakLeafMat, treeCrownLeafMat, pineLeafTex, pineLeafMat, pineCrownLeafMat, grassTuftTex, grassTuftMat, woodFenceMat, railSteelMat, waterNormal1, worldGroup, bridgeGroup, swampGroup, tunnelGroup, CLIFF_LAT, CLIFF_H, evalCliffSurface, appendGeometry, createForkedTrunkGeo, _shellZ, _shellOut, _shellQuat, addCuppedLeafSpray, buildVolumetricCrownGeo, createBroadleafCrownGeo, createPineCrownGeo, createBirchTrunkGeo, createBirchCrownGeo, createUmbrellaTrunkGeo, createUmbrellaCrownGeo, createShrubGeo, createBoulderGeo, createGrassTuftGeo, forkedTrunkGeo, broadleafCrownGeo, pineTrunkGeo, pineCrownGeo, birchTrunkGeo, birchCrownGeo, umbrellaTrunkGeo, umbrellaCrownGeo, shrubGeo, boulderGeoA, boulderGeoB, grassTuftGeo, fencePostGeo, fenceRailGeo, guardBeamGeo, NUM_SECTORS, NUM_BRANCH_SECTORS, TOTAL_SECTORS, sectors, sectorBuckets, sectorCenters, sectorBounds, updateSectorVisibility, solidObstacles, OBS_CELL, OBS_MIN, OBS_MAX, OBS_DIM, obsGrid, addSolidObstacle, clearSolidObstaclesByTag, resolveCircleObstacles, spawnInstanced, propRand, isInsideLake, isInsideSwamp, isInTunnelClearance, tryAddTree, addMixedTree, addShrub, addGroundedGrass, addRockCluster, isOuterBuiltCorridor, mossyBrickTex, gapuraStoneMat, gapuraTrimMat, gapuraMossMat, gapuraVineMat, gapuraLanternMat, gpPlinthGeo, gpPedestalGeo, gpColGeo, gpCollarGeo, gpCorbelTopGeo, gpTier1Geo, gpTier2Geo, gpFinialGeo, gpBracketGeo, gpKalaGeo, gpLanternHousingGeo, gpLanternCoreGeo, gpMossPadGeo, gpVinePlaneGeo, addGapuraRootTube, timberGapuraMat, dockLanternMat, GAPURA_CONFIGS, createGapuraSignTexture, addGapuraSignPlaque, checkpointArches, createMbahFaceTexture, createLurikClothTexture, mbahChestMesh, mbahHeadGroup, warungGroup, exploreZones, HIDING_SPOTS, NOISE_TRAPS, walkBoxes, colonialHouses, colonialDoors, colonialProps, villageDoorObj, rakaHazardMats, dirtTex, featherAlphaTex, bambooTex, plankTex, roofTileTex, expWoodMat, expRoofMat, expRoofSlateMat, expRoofThatchMat, expDirtMat, expWallMat, expWallLimeMat, expPlankMat, expWallDarkPlankMat, expStoneWellMat, expPuddleMat, registerWalkBox, resolveWalkBoxes, addWorldWallCollider, addDirtTrailToAnchor, buildVillageHouse, addHidingBush, addNoiseTrap, addVillageFenceLine, expPt, randomLootSpots, ZONE_SHORT_NAMES, pondokCandidates, villageKeyCandidates, villageItem1Candidates, villageItem2Candidates, villageLockedSpot, pierCandidates, pierDeckRef, rakaItemSpot, villageCampFires, addCampfireProp, rakaEndNpc, buildCenterSettlement, vSouthGroup, vMidGroup, vNorthGroup, NPCS, npcCampGroups, sharedNpcFaceTex, sharedNpcSkinMat, sharedNpcFaceMat, sharedNpcHairMat, createVillagerNPC, addLoneForestCamp, gasStationGroups, musholaZones, makeCorrugatedTinTex, makeStripedTarpTex, tinRustMat, tinGalvMat, tarpBlueMat, tarpRedMat, graveyardStoneMat, ironRustMat, industrialConcreteMat, teaHedgeMat, townWallCremaMat, townWallTealMat, createZoneBase, buildTownHouse, buildStreetLampRow, loadedSectorScripts, SECTOR_META, activeOuterSectorKey, activeOuterSectorGroup, activeOuterSectorDispose, activeSectorInteractables, disposeGroupHierarchy, unloadActiveOuterSector, sectorApi, loadOuterSector, getSectorKeyForBranch, SECTOR_BORDER_GATES, sampleGroundLocalY, sampleMinGroundLocalY, sampleVisualTerrainSurfaceY, fallenTreeObj, landslideObj, shovelPickup, chainsawPickup, CLUES, clueRingMat, clueRiskRingMat, clueBeamMat, clueRiskBeamMat, keyRingMat, makeItemLabelTex, createRealisticKeyModel, createRealisticClueModel, villageKeyItem, randomizeHorrorLoot, GHOSTS, shroudTex, pocongBaseMat, pocongRagMatBase, pocongTieMatBase, generatePocongFaceTexture, pocongFaceTexPool, pocongEyeColors, redGlowCanvas, rgCtx, rgGrad, redGlowTex, pocongPts, pocongBodyGeo, pocongTieGeos, pocongRagGeo, pocongFaceGeo, pocongEyeGeo, pocongHaloGeo, pocongMouthGeo, createPocongEntity, setPocongVariant, GHOST_BASE_TS, randomizeRoadGhosts, hunterPocong, trafficCars, createTrafficCar, DUST_COUNT, dustGeo, dustPos, dustSeeds, dustMat, dustPoints, MIST_COUNT, fogMistGeo, fogMistPos, fogMistSeeds, fogMistMat, fogMistPoints, sunRayUniforms, sunRayMat, sunRayGroup, sunShafts, SUN_RAY_COUNT, RAY_SPAN, RAY_HALF, rayPlaneGeo, rayRand, _sunDirNorm, _sunRayQuat, glbVehicleSystem, glbSharedItemAssets, updateStageBarricades } from './world-geometry';
import { RT, requestAppFullscreen, isValidQualityMode, normalizeActiveQualityMode, saveQualityMode, QualityMode } from './runtime';
import { setUseGlbTrees } from './world-geometry';
import {
  clearCombatZombies,
  collectDroppedPickup,
  dropCarriedProp,
  findNearbyThrowableProp,
  getNearbyDroppedPickup,
  getPropDisplayName,
  pickupEnvironmentProp
} from './combat-zombies';
import { toggleEntitiesModal } from './entity-viewer';

// Forward hooks to physics-loop module (registered before loop starts)
const syncModeModalUI = (...a) => RT.hooks.syncModeModalUI(...a);
const startOrResumeGame = (...a) => RT.hooks.startOrResumeGame(...a);
const placeCarAtFrame = (...a) => RT.hooks.placeCarAtFrame(...a);
const teleportToRoadFrame = (...a) => RT.hooks.teleportToRoadFrame(...a);
const teleportToRouteT = (...a) => RT.hooks.teleportToRouteT(...a);
const formatTime = (...a) => RT.hooks.formatTime(...a);
const updateDynamicAtmosphere = (...a) => RT.hooks.updateDynamicAtmosphere(...a);
const showToast = (...a) => RT.hooks.showToast(...a);

// =========================================================================
// 6. SLEEK FIRST-PERSON CAR COCKPIT (LOW-PROFILE, CLEAR VIEW!)
// =========================================================================
export const carGroup = new THREE.Group(); scene.add(carGroup);
export const chassisTiltGroup = new THREE.Group(); carGroup.add(chassisTiltGroup);

export const leatherTex = generateDashboardLeatherTexture(256);
export const dashMat = new THREE.MeshStandardMaterial({ map: leatherTex.map, normalMap: leatherTex.normalMap, roughness: 0.78, metalness: 0.06 });
export const trimDarkMat = new THREE.MeshStandardMaterial({ color: 0x101214, roughness: 0.50, metalness: 0.24 });
export const brushedMetalMat = new THREE.MeshStandardMaterial({ color: 0x5c666e, roughness: 0.28, metalness: 0.85 });
export const hoodPaintMat = new THREE.MeshPhysicalMaterial({ color: 0x0f161b, roughness: 0.42, metalness: 0.26, clearcoat: 0.28, clearcoatRoughness: 0.28, envMapIntensity: 0.16 });

export const hoodGeo = new THREE.BoxGeometry(1.76, 0.22, 1.48, 22, 2, 14);
{
  const p = hoodGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
    const u = vx / 0.88, v = (vz + 0.74) / 1.48;
    if (vy > 0) {
      const slopeY = -0.095 * (1 - v) + Math.sin(v * Math.PI * 0.5) * 0.015;
      const crownY = (1 - u * u) * 0.026;
      const crease = Math.exp(-Math.pow((Math.abs(u) - 0.34) / 0.12, 2)) * 0.014 * (1 - Math.abs(v - 0.5));
      const fenderRoll = Math.pow(Math.abs(u), 3) * -0.022;
      p.setY(i, 0.105 + slopeY + crownY + crease + fenderRoll);
    } else {
      p.setY(i, -0.11);
    }
    // Subtle aerodynamic front taper
    const noseTaper = 1 - (1 - v) * 0.045;
    p.setX(i, vx * noseTaper);
  }
  hoodGeo.computeVertexNormals();
}
export const hoodMesh = new THREE.Mesh(hoodGeo, hoodPaintMat);
hoodMesh.position.set(0, 0.72, -1.52);
hoodMesh.castShadow = true; hoodMesh.receiveShadow = true;
chassisTiltGroup.add(hoodMesh);

// Full realistic 3D Car Exterior Body (shown when walking on foot, hidden in cockpit POV!)
export const exteriorBodyGroup = new THREE.Group();
exteriorBodyGroup.visible = false;
chassisTiltGroup.add(exteriorBodyGroup);
export const extHeadMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1 });
{
  const buildCarProfile = (pts, width, bevelSize = 0.05) => {
    const sh = new THREE.Shape();
    sh.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: width - bevelSize * 2,
      bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize, bevelThickness: bevelSize
    });
    geo.translate(0, 0, -(width - bevelSize * 2) * 0.5);
    geo.rotateY(Math.PI / 2); // +X profile becomes -Z (front nose at -Z)
    geo.computeVertexNormals();
    return geo;
  };

  const extGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0c1b29, roughness: 0.18, metalness: 0.38,
    emissive: 0x06121d, emissiveIntensity: 0.18, envMapIntensity: 0.18
  });
  const extTireMat = new THREE.MeshStandardMaterial({ color: 0x0f1113, roughness: 0.95, envMapIntensity: 0.03 });
  const extRimMat = new THREE.MeshStandardMaterial({ color: 0x5c6470, metalness: 0.45, roughness: 0.42, envMapIntensity: 0.16 });
  const extTailMat = new THREE.MeshBasicMaterial({ color: 0x991b1b });
  const extAmberMat = new THREE.MeshBasicMaterial({ color: 0xb45309 });
  const extBumperMat = new THREE.MeshStandardMaterial({ color: 0x111417, roughness: 0.78 });
  const extChromeMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.48, roughness: 0.38, envMapIntensity: 0.16 });

  // Sculpted lower body (up to window beltline y = 0.88) + separate roof cap so ALL glass windows stay cleanly exposed!
  const lowerBodyGeo = buildCarProfile([
    [-2.08, 0.30], [-2.14, 0.52], [-2.06, 0.86], [-1.32, 0.90],
    [1.06, 0.90], [2.04, 0.82], [2.16, 0.52], [2.10, 0.28]
  ], 1.84, 0.055);
  const roofGeo = buildCarProfile([
    [-0.98, 1.33], [0.46, 1.35], [0.42, 1.41], [-0.94, 1.39]
  ], 1.54, 0.03);
  const glassGeo = buildCarProfile([
    [-1.28, 0.86], [-0.94, 1.35], [0.42, 1.37], [1.02, 0.86]
  ], 1.60, 0.025);

  const bodyMain = new THREE.Mesh(lowerBodyGeo, hoodPaintMat);
  bodyMain.castShadow = true; bodyMain.receiveShadow = true;
  exteriorBodyGroup.add(bodyMain);

  const glassHouse = new THREE.Mesh(glassGeo, extGlassMat);
  exteriorBodyGroup.add(glassHouse);

  const roofTop = new THREE.Mesh(roofGeo, hoodPaintMat);
  roofTop.castShadow = true;
  exteriorBodyGroup.add(roofTop);

  // Slim painted A/B/C pillars framing distinct side windows, front windshield & rear window
  for (const sx of [-1, 1]) {
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.11), extBumperMat);
    bPillar.position.set(sx * 0.77, 1.14, 0.12); exteriorBodyGroup.add(bPillar);
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.56, 0.09), hoodPaintMat);
    aPillar.position.set(sx * 0.77, 1.12, -0.72); aPillar.rotation.x = -0.68; exteriorBodyGroup.add(aPillar);
    const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.54, 0.12), hoodPaintMat);
    cPillar.position.set(sx * 0.77, 1.12, 1.10); cPillar.rotation.x = 0.62; exteriorBodyGroup.add(cPillar);
  }

  // Front & rear bumpers, radiator grille + chrome slat
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.22, 0.20), extBumperMat);
  frontBumper.position.set(0, 0.34, -2.14); exteriorBodyGroup.add(frontBumper);
  const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.20, 0.08), extBumperMat);
  frontGrille.position.set(0, 0.56, -2.18); exteriorBodyGroup.add(frontGrille);
  const chromeBar = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.045, 0.095), extChromeMat);
  chromeBar.position.set(0, 0.60, -2.185); exteriorBodyGroup.add(chromeBar);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.22, 0.20), extBumperMat);
  rearBumper.position.set(0, 0.35, 2.11); exteriorBodyGroup.add(rearBumper);

  // 4 Wheels (Rubber tire + metallic 5-spoke alloy rim)
  const tireGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.24, 18);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.26, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.27, 0.045, 0.37);
  [[-0.88, -1.32], [0.88, -1.32], [-0.88, 1.32], [0.88, 1.32]].forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(tireGeo, extTireMat);
    tire.position.set(wx, 0.335, wz); tire.castShadow = true; exteriorBodyGroup.add(tire);
    const rim = new THREE.Mesh(rimGeo, extRimMat);
    rim.position.set(wx, 0.335, wz); exteriorBodyGroup.add(rim);
    for (let sp = 0; sp < 3; sp++) {
      const spoke = new THREE.Mesh(spokeGeo, extRimMat);
      spoke.position.set(wx, 0.335, wz); spoke.rotation.x = (sp * Math.PI) / 3; exteriorBodyGroup.add(spoke);
    }
    const wShadow = createContactShadowMesh(0.72, 1.15, 0.88, 0.025);
    wShadow.position.set(wx, 0.025, wz);
    wShadow.userData.keepGroundShadow = true;
    exteriorBodyGroup.add(wShadow);
  });

  // Headlights, Indicators, Taillights, Wing Mirrors & License Plates
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.13, 0.08), extHeadMat);
    hl.position.set(sx * 0.66, 0.60, -2.16); exteriorBodyGroup.add(hl);
    const hlInd = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.11, 0.09), extAmberMat);
    hlInd.position.set(sx * 0.87, 0.60, -2.13); exteriorBodyGroup.add(hlInd);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.14, 0.08), extTailMat);
    tl.position.set(sx * 0.65, 0.68, 2.13); exteriorBodyGroup.add(tl);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.13), hoodPaintMat);
    mirror.position.set(sx * 1.02, 0.98, -0.75); exteriorBodyGroup.add(mirror);
  }
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.04), new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }));
  plate.position.set(0, 0.42, 2.14); exteriorBodyGroup.add(plate);
  // Crisp dark undercarriage shadow polygon + soft ambient silhouette under chassis so car never looks pasted on lit grass
  const shCvs = document.createElement('canvas');
  shCvs.width = 128; shCvs.height = 256;
  const shCtx = shCvs.getContext('2d');
  if (shCtx) {
    shCtx.filter = 'blur(12px)';
    shCtx.fillStyle = 'rgba(2, 3, 5, 0.92)';
    shCtx.fillRect(24, 30, 80, 196);
    shCtx.filter = 'none';
    const grd = shCtx.createRadialGradient(64, 128, 22, 64, 128, 120);
    grd.addColorStop(0, 'rgba(2, 4, 6, 0.55)');
    grd.addColorStop(0.65, 'rgba(2, 4, 6, 0.28)');
    grd.addColorStop(1, 'rgba(2, 4, 6, 0)');
    shCtx.fillStyle = grd;
    shCtx.fillRect(0, 0, 128, 256);
  }
  const underTex = new THREE.CanvasTexture(shCvs);
  underTex.encoding = THREE.sRGBEncoding;
  const underMat = new THREE.MeshBasicMaterial({
    map: underTex, transparent: true, opacity: 0.92,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
  });
  const underGeo = new THREE.PlaneGeometry(2.38, 4.78);
  underGeo.rotateX(-Math.PI / 2);
  const underMesh = new THREE.Mesh(underGeo, underMat);
  underMesh.position.y = 0.032;
  underMesh.renderOrder = 2;
  underMesh.userData.keepGroundShadow = true;
  exteriorBodyGroup.add(underMesh);
}
const applyPlayerElectricCar = (tpl) => {
  if (!tpl) return;
  for (let i = exteriorBodyGroup.children.length - 1; i >= 0; i--) {
    const ch = exteriorBodyGroup.children[i];
    if (!ch.userData?.keepGroundShadow) exteriorBodyGroup.remove(ch);
  }
  exteriorBodyGroup.add(tpl.clone(true));
  RT.needsPausedRender = true;
};
if (glbVehicleSystem.playerTemplate) applyPlayerElectricCar(glbVehicleSystem.playerTemplate);
else glbVehicleSystem.onPlayerBodyReady = applyPlayerElectricCar;

export const cockpitGroup = new THREE.Group();
chassisTiltGroup.add(cockpitGroup);
export const DRIVER_X = 0.34;

// Low sleek dashboard + sealed windshield cowl (never clips into hood)
export const dashBody = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.16, 0.44), dashMat);
dashBody.position.set(0, 0.72, -0.51);
cockpitGroup.add(dashBody);

export const cowlPanel = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.07, 0.14), trimDarkMat);
cowlPanel.position.set(0, 0.785, -0.755);
cockpitGroup.add(cowlPanel);

export const dashBolster = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.76, 16), dashMat);
dashBolster.rotation.z = Math.PI / 2; dashBolster.position.set(0, 0.78, -0.31);
cockpitGroup.add(dashBolster);

export const dashAccent = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.012, 0.02), brushedMetalMat);
dashAccent.position.set(0, 0.74, -0.285);
cockpitGroup.add(dashAccent);

// Compact recessed gauge cluster (positioned cleanly below windshield line)
export const gaugeCanvas = document.createElement('canvas');
gaugeCanvas.width = 512; gaugeCanvas.height = 256;
export const gCtx = gaugeCanvas.getContext('2d');
export const gaugeTex = new THREE.CanvasTexture(gaugeCanvas);
gaugeTex.encoding = THREE.sRGBEncoding;

export const clusterFrame = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.15, 0.06), trimDarkMat);
clusterFrame.position.set(DRIVER_X, 0.84, -0.43);
clusterFrame.rotation.x = -0.14;
cockpitGroup.add(clusterFrame);

export const gaugeScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.13), new THREE.MeshBasicMaterial({ map: gaugeTex }));
gaugeScreen.position.set(DRIVER_X, 0.84, -0.398);
gaugeScreen.rotation.x = -0.14;
cockpitGroup.add(gaugeScreen);

export function drawDashboardGauges(kmh, rpm, gearLabel, lightsMode, blinkLeft, blinkRight, cruiseOn) {
  gCtx.fillStyle = '#060908'; gCtx.fillRect(0, 0, 512, 256);
  const drawDial = (cx, cy, r, frac, unit, valText, color) => {
    const startA = Math.PI * 0.78, endA = Math.PI * 2.22;
    gCtx.strokeStyle = '#182220'; gCtx.lineWidth = 13;
    gCtx.beginPath(); gCtx.arc(cx, cy, r, startA, endA); gCtx.stroke();
    const activeEnd = startA + (endA - startA) * Math.max(0, Math.min(1, frac));
    gCtx.strokeStyle = color; gCtx.lineWidth = 13;
    gCtx.beginPath(); gCtx.arc(cx, cy, r, startA, activeEnd); gCtx.stroke();
    gCtx.strokeStyle = '#ef4444'; gCtx.lineWidth = 3.5;
    gCtx.beginPath(); gCtx.moveTo(cx, cy);
    gCtx.lineTo(cx + Math.cos(activeEnd) * (r - 10), cy + Math.sin(activeEnd) * (r - 10)); gCtx.stroke();
    gCtx.fillStyle = '#f8fafc'; gCtx.font = 'bold 34px monospace'; gCtx.textAlign = 'center';
    gCtx.fillText(valText, cx, cy + 14);
    gCtx.fillStyle = '#94a3b8'; gCtx.font = '13px sans-serif'; gCtx.fillText(unit, cx, cy + 35);
  };
  drawDial(132, 134, 82, rpm / 7000, 'x1000 RPM', (rpm / 1000).toFixed(1), rpm > 5600 ? '#f87171' : '#38bdf8');
  drawDial(380, 134, 82, kmh / 180, 'KM/J', String(Math.round(kmh)), '#4ade80');
  gCtx.fillStyle = '#0d1412'; gCtx.fillRect(222, 68, 68, 122);
  gCtx.strokeStyle = '#273530'; gCtx.lineWidth = 2; gCtx.strokeRect(222, 68, 68, 122);
  gCtx.fillStyle = blinkLeft ? '#4ade80' : '#1e293b'; gCtx.font = 'bold 20px sans-serif'; gCtx.fillText('◀', 238, 92);
  gCtx.fillStyle = blinkRight ? '#4ade80' : '#1e293b'; gCtx.fillText('▶', 274, 92);
  gCtx.fillStyle = '#4ade80'; gCtx.font = 'bold 40px sans-serif'; gCtx.fillText(gearLabel, 256, 138);
  gCtx.fillStyle = cruiseOn ? '#38bdf8' : lightsMode === 2 ? '#60a5fa' : lightsMode === 1 ? '#4ade80' : '#475569';
  gCtx.font = 'bold 12px sans-serif';
  gCtx.fillText(cruiseOn ? 'CRUISE' : lightsMode === 2 ? 'HI-BEAM' : lightsMode === 1 ? 'LAMPU' : 'MATI', 256, 174);
  gaugeTex.needsUpdate = true;
}

// Center GPS screen
export const navCanvas = document.createElement('canvas');
navCanvas.width = 256; navCanvas.height = 160;
export const navCtx = navCanvas.getContext('2d');
export const navTex = new THREE.CanvasTexture(navCanvas);
navTex.encoding = THREE.sRGBEncoding;

export const navBezel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.03), trimDarkMat);
navBezel.position.set(-0.08, 0.84, -0.37); navBezel.rotation.y = 0.16;
cockpitGroup.add(navBezel);
export const navScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.13), new THREE.MeshBasicMaterial({ map: navTex }));
navScreen.position.set(-0.077, 0.84, -0.354); navScreen.rotation.y = 0.16;
cockpitGroup.add(navScreen);

export function drawCockpitNavScreen(carX, carZ, carHeading, zoneName) {
  navCtx.fillStyle = '#07110d'; navCtx.fillRect(0, 0, 256, 160);
  navCtx.save(); navCtx.translate(128, 95); navCtx.rotate(carHeading);
  const scale = 0.34;
  navCtx.lineCap = 'round';
  BRANCH_ROADS.forEach((br) => {
    navCtx.strokeStyle = '#2dd4bf'; navCtx.lineWidth = 4.2;
    navCtx.beginPath();
    for (let i = 0; i < br.frames.length; i += 10) {
      const f = br.frames[i];
      const px = (f.x - carX) * scale, py = (f.z - carZ) * scale;
      if (i === 0) navCtx.moveTo(px, py); else navCtx.lineTo(px, py);
    }
    const lf = br.frames[br.frames.length - 1];
    navCtx.lineTo((lf.x - carX) * scale, (lf.z - carZ) * scale);
    navCtx.stroke();
  });
  navCtx.strokeStyle = '#38bdf8'; navCtx.lineWidth = 6;
  navCtx.beginPath();
  for (let i = 0; i < ROAD_SAMPLES; i += 18) {
    const f = roadFrames[i];
    const px = (f.x - carX) * scale, py = (f.z - carZ) * scale;
    if (i === 0) navCtx.moveTo(px, py); else navCtx.lineTo(px, py);
  }
  navCtx.closePath(); navCtx.stroke(); navCtx.restore();
  navCtx.fillStyle = '#4ade80';
  navCtx.beginPath(); navCtx.moveTo(128, 86); navCtx.lineTo(121, 102); navCtx.lineTo(135, 102); navCtx.closePath(); navCtx.fill();
  navCtx.fillStyle = 'rgba(7,17,13,0.85)'; navCtx.fillRect(0, 0, 256, 26);
  navCtx.fillStyle = '#a7f3d0'; navCtx.font = 'bold 12px sans-serif'; navCtx.fillText(zoneName.toUpperCase(), 10, 17);
  navTex.needsUpdate = true;
}

// Steering wheel
export const steeringWheelGroup = new THREE.Group();
steeringWheelGroup.position.set(DRIVER_X, 0.80, -0.25);
steeringWheelGroup.rotation.x = -0.34;
cockpitGroup.add(steeringWheelGroup);
steeringWheelGroup.add(new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.015, 14, 40), dashMat));
export const topMarker = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.0158, 10, 12, 0.22), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.65 }));
topMarker.rotation.z = Math.PI / 2 - 0.11; steeringWheelGroup.add(topMarker);
export const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.036, 18), trimDarkMat);
hub.rotation.x = Math.PI / 2; steeringWheelGroup.add(hub);
export const hubEmblem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.039, 16), brushedMetalMat);
hubEmblem.rotation.x = Math.PI / 2; steeringWheelGroup.add(hubEmblem);
export const spokeLeft = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.016), brushedMetalMat);
spokeLeft.position.set(-0.085, -0.01, 0); steeringWheelGroup.add(spokeLeft);
export const spokeRight = spokeLeft.clone(); spokeRight.position.set(0.085, -0.01, 0); steeringWheelGroup.add(spokeRight);
export const spokeBottom = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.11, 0.016), brushedMetalMat);
spokeBottom.position.set(0, -0.085, 0); steeringWheelGroup.add(spokeBottom);

export function createAlignedPillar(startVec, endVec) {
  const len = startVec.distanceTo(endVec);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.056, len, 0.068), trimDarkMat);
  mesh.position.copy(startVec).add(endVec).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), endVec.clone().sub(startVec).normalize());
  return mesh;
}
cockpitGroup.add(createAlignedPillar(new THREE.Vector3(-0.85, 0.78, -0.72), new THREE.Vector3(-0.78, 1.47, -0.18)));
cockpitGroup.add(createAlignedPillar(new THREE.Vector3(0.85, 0.78, -0.72), new THREE.Vector3(0.78, 1.47, -0.18)));

export const roofHeader = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.08, 0.24), trimDarkMat);
roofHeader.position.set(0, 1.48, -0.16); cockpitGroup.add(roofHeader);
export const rearMirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.025), trimDarkMat);
rearMirror.position.set(0, 1.38, -0.26); rearMirror.rotation.y = -0.08; cockpitGroup.add(rearMirror);

export function createSideMirror(sideSign) {
  const g = new THREE.Group();
  const housing = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), hoodPaintMat);
  housing.scale.set(1.25, 0.72, 0.82); g.add(housing);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.055, 16), new THREE.MeshStandardMaterial({ color: 0x1a262c, metalness: 0.95, roughness: 0.06 }));
  glass.scale.set(1.35, 0.78, 1); glass.position.set(0, 0, 0.06); g.add(glass);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.026, 0.045), trimDarkMat);
  arm.position.set(-sideSign * 0.08, -0.02, -0.01); arm.rotation.z = sideSign * 0.25; g.add(arm);
  g.position.set(sideSign * 0.98, 0.90, -0.44); g.rotation.y = -sideSign * 0.18;
  return g;
}
cockpitGroup.add(createSideMirror(-1));
cockpitGroup.add(createSideMirror(1));

export const WINDSHIELD_TILT = 0.69;
export const windshield = new THREE.Mesh(
  new THREE.PlaneGeometry(1.58, 0.84),
  new THREE.MeshPhysicalMaterial({ color: 0xdff5ff, transparent: true, opacity: 0.05, roughness: 0.04, metalness: 0.1, reflectivity: 0.9, depthWrite: false })
);
windshield.position.set(0, 1.15, -0.45); windshield.rotation.x = WINDSHIELD_TILT;
cockpitGroup.add(windshield);

export const windshieldCrackMesh = (() => {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 256);
    const ox = 278, oy = 126;
    ctx.strokeStyle = 'rgba(226, 242, 255, 0.86)';
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2 + Math.sin(i * 2.1) * 0.14;
      const len = 48 + ((i * 37) % 138);
      ctx.lineWidth = i % 3 === 0 ? 2.2 : 1.1;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      let cx = ox, cy = oy;
      for (let s = 1; s <= 4; s++) {
        const f = s / 4;
        const j = Math.sin(i * 4.3 + s * 2.7) * 9;
        cx = ox + Math.cos(ang) * len * f - Math.sin(ang) * j;
        cy = oy + Math.sin(ang) * len * f + Math.cos(ang) * j;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(205, 234, 255, 0.65)';
    for (const r of [18, 36, 64, 96]) {
      ctx.lineWidth = r < 40 ? 1.8 : 1.0;
      ctx.beginPath();
      ctx.ellipse(ox, oy, r * 1.18, r * 0.82, 0.08, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(240, 249, 255, 0.72)';
    ctx.beginPath(); ctx.arc(ox, oy, 7, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1.54, 0.80),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92, depthWrite: false })
  );
  m.position.set(0, 1.152, -0.445);
  m.rotation.x = WINDSHIELD_TILT;
  m.visible = false;
  return m;
})();
cockpitGroup.add(windshieldCrackMesh);

export function setWindshieldCracked(cracked: boolean) {
  if (RT.story) RT.story.stage4WindshieldCracked = !!cracked;
  windshieldCrackMesh.visible = !!cracked;
}

export const wiperMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.6 });
export const wiperPivotL = new THREE.Group(); wiperPivotL.position.set(-0.42, 0.82, -0.68); wiperPivotL.rotation.x = WINDSHIELD_TILT;
export const wiperBladeL = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.014, 0.014), wiperMat); wiperBladeL.position.set(0.27, 0, 0);
wiperPivotL.add(wiperBladeL); cockpitGroup.add(wiperPivotL);
export const wiperPivotR = new THREE.Group(); wiperPivotR.position.set(0.16, 0.82, -0.68); wiperPivotR.rotation.x = WINDSHIELD_TILT;
export const wiperBladeR = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.014, 0.014), wiperMat); wiperBladeR.position.set(0.27, 0, 0);
wiperPivotR.add(wiperBladeR); cockpitGroup.add(wiperPivotR);

export const headLightL = new THREE.SpotLight(0xffe2b5, 0, 72, Math.PI / 4.9, 0.72, 1.42);
headLightL.position.set(-0.62, 0.62, -2.05); headLightL.target.position.set(-0.35, 0.25, -28);
chassisTiltGroup.add(headLightL); chassisTiltGroup.add(headLightL.target);
export const headLightR = new THREE.SpotLight(0xffe2b5, 0, 72, Math.PI / 4.9, 0.72, 1.42);
headLightR.position.set(0.62, 0.62, -2.05); headLightR.target.position.set(0.35, 0.25, -28);
chassisTiltGroup.add(headLightR); chassisTiltGroup.add(headLightR.target);

// Balanced DreadOut-style flashlight beam: strong clear corridor reach without harsh glare
export const flashlightSpot = new THREE.SpotLight(0xe0e8f2, 0, 34, Math.PI / 4.4, 0.84, 1.15);
export const flashlightBounce = new THREE.PointLight(0x7c90a4, 0, 16, 1.20);
export const flashlightTarget = new THREE.Object3D();
scene.add(flashlightSpot);
scene.add(flashlightBounce);
scene.add(flashlightTarget);
flashlightSpot.target = flashlightTarget;
flashlightSpot.shadow.mapSize.set(512, 512);
flashlightSpot.shadow.camera.near = 0.25;
flashlightSpot.shadow.camera.far = 34;
flashlightSpot.shadow.camera.fov = 52;
flashlightSpot.shadow.bias = -0.0007;
flashlightSpot.shadow.normalBias = 0.025;

export const QUALITY_LABELS: Record<QualityMode, string> = {
  low: 'Low (Prosedural Ringan)',
  medium: 'Medium (Prosedural + Kabut)',
  high: 'High (GLB Ringan)',
  ultra: 'Ultra High (GLB Penuh)'
};

export function applyQualityMode(qMode: any, isUserChoice = false) {
  const mode: QualityMode = normalizeActiveQualityMode(isValidQualityMode(qMode) ? qMode : 'low');
  RT.qualityMode = mode;
  if (isUserChoice) {
    RT.manualQualityChosen = true;
    saveQualityMode(mode);
  }
  const isLow = mode === 'low';
  const isMed = mode === 'medium';
  const isHigh = mode === 'high';
  const isUltra = mode === 'ultra';
  setUseGlbTrees(isHigh || isUltra);

  const dprCap = RT.isMobileDevice
    ? (isLow ? 0.90 : (isUltra ? 1.15 : 1.0))
    : (isLow ? 0.85 : (isUltra ? 1.25 : 1.0));
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const shadowsOn = !RT.isMobileDevice && (isHigh || isUltra);
  renderer.shadowMap.enabled = shadowsOn;
  renderer.shadowMap.autoUpdate = shadowsOn;
  sunLight.castShadow = shadowsOn && sunLight.intensity >= 0.45;
  flashlightSpot.castShadow = false;
  if (RT.currentEnvRT) scene.environment = RT.currentEnvRT.texture;
  if (typeof dustPoints !== 'undefined' && dustPoints) dustPoints.visible = !isLow;
  if (typeof fogMistPoints !== 'undefined' && fogMistPoints) fogMistPoints.visible = !isLow;
  if (typeof sunRayGroup !== 'undefined' && sunRayGroup && (isLow || isMed)) sunRayGroup.visible = false;
  if (typeof skyDome !== 'undefined' && skyDome) skyDome.scale.setScalar(isLow ? 0.72 : (isMed ? 0.85 : 1.0));
  camera.far = isLow ? 460 : (isMed ? 540 : (isHigh ? 620 : 640));
  camera.updateProjectionMatrix();
  RT.lastActiveSector = -1; // Force sector culling radius refresh
  if (typeof RT.needsPausedRender !== 'undefined') RT.needsPausedRender = true;
}

export const HEADLIGHT_INTENSITIES = [0, 1.9, 3.1];
export const HEADLIGHT_DISTANCES = [1, 72, 125];
export const HEADLIGHT_ANGLES = [Math.PI / 5, Math.PI / 4.9, Math.PI / 4.2];

RT.lightsMode = 0;
export function applyHeadlights() {
  headLightL.intensity = HEADLIGHT_INTENSITIES[RT.lightsMode]; headLightR.intensity = HEADLIGHT_INTENSITIES[RT.lightsMode];
  headLightL.distance = HEADLIGHT_DISTANCES[RT.lightsMode]; headLightR.distance = HEADLIGHT_DISTANCES[RT.lightsMode];
  headLightL.angle = HEADLIGHT_ANGLES[RT.lightsMode]; headLightR.angle = HEADLIGHT_ANGLES[RT.lightsMode];
  headLightL.target.position.z = RT.lightsMode === 2 ? -42 : -26;
  headLightR.target.position.z = RT.lightsMode === 2 ? -42 : -26;
  const lblL = document.getElementById('lbl-lights');
  if (lblL) lblL.textContent = ['Mati', 'Dekat', 'Jauh'][RT.lightsMode];
  document.getElementById('btn-lights').classList.toggle('active', RT.lightsMode > 0);
  if (typeof extHeadMat !== 'undefined') extHeadMat.color.setHex(RT.lightsMode === 2 ? 0xffffff : (RT.lightsMode === 1 ? 0xffe8b0 : 0x3b4248));
}

// Rain (fine translucent tapered streaks, fog-blended & faded near camera lens so it never obstructs view)
export const RAIN_COUNT = RT.isMobileDevice ? 480 : 1050;
export const rainGeo = new THREE.BufferGeometry();
export const rainPos = new Float32Array(RAIN_COUNT * 6);
export const rainSeeds = new Float32Array(RAIN_COUNT * 4);
export const rainAlphaAttr = new Float32Array(RAIN_COUNT * 2);
for (let i = 0; i < RAIN_COUNT; i++) {
  let rx = (Math.random() - 0.5) * 34;
  let rz = (Math.random() - 0.5) * 34 - 5;
  if (Math.hypot(rx, rz) < 2.8) { rx += rx >= 0 ? 3.2 : -3.2; }
  const ry = (Math.random() - 0.25) * 16;
  const len = 0.36 + Math.random() * 0.24;
  rainSeeds[i * 4] = rx;
  rainSeeds[i * 4 + 1] = ry;
  rainSeeds[i * 4 + 2] = rz;
  rainSeeds[i * 4 + 3] = len;
  const base = i * 6;
  rainPos[base] = rx; rainPos[base + 1] = ry; rainPos[base + 2] = rz;
  rainPos[base + 3] = rx + 0.03; rainPos[base + 4] = ry + len; rainPos[base + 5] = rz - 0.11;
  rainAlphaAttr[i * 2] = 1.0;
  rainAlphaAttr[i * 2 + 1] = 0.18;
}
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
rainGeo.setAttribute('aFade', new THREE.BufferAttribute(rainAlphaAttr, 1));
export const rainUniforms = {
  uColor: { value: new THREE.Color(0xc6dcf0) },
  uOpacity: { value: 0.34 }
};
export const rainMat = new THREE.ShaderMaterial({
  uniforms: rainUniforms,
  transparent: true,
  depthWrite: false,
  vertexShader: `
    attribute float aFade;
    varying float vFade;
    varying float vCamDist;
    void main() {
      vFade = aFade;
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vCamDist = length(wp.xyz - cameraPosition);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform vec3 uColor;
    uniform float uOpacity;
    varying float vFade;
    varying float vCamDist;
    void main() {
      float nearFade = smoothstep(1.6, 4.2, vCamDist);
      float farFade = exp(-max(0.0, vCamDist - 7.5) * 0.042);
      float alpha = vFade * nearFade * farFade * uOpacity;
      if (alpha < 0.01) discard;
      gl_FragColor = vec4(uColor, alpha);
    }
  `
});
export const rainLines = new THREE.LineSegments(rainGeo, rainMat);
rainLines.frustumCulled = false;
rainLines.visible = false; scene.add(rainLines);

RT.rainEnabled = false;
RT.rainHeavy = false;
export function updateSunRayMood() {
  const p = TIME_PRESETS[RT.timeIdx];
  const baseOp = [0.15, 0.10, 0.17, 0.025, 0.035][RT.timeIdx] ?? 0.04;
  sunRayUniforms.uColor.value.setHex(p.sunColor);
  sunRayUniforms.uOpacity.value = RT.rainEnabled ? baseOp * 0.25 : baseOp;
}

export function setRain(enabled, heavy = false) {
  RT.rainEnabled = enabled;
  RT.rainHeavy = !!(enabled && heavy);
  rainLines.visible = enabled;
  roadMat.roughness = enabled ? (RT.rainHeavy ? 0.44 : 0.54) : 0.88;
  roadMat.metalness = enabled ? (RT.rainHeavy ? 0.10 : 0.06) : 0.0;
  if (typeof branchRoadMat !== 'undefined') { branchRoadMat.roughness = enabled ? 0.52 : 0.88; branchRoadMat.metalness = enabled ? 0.06 : 0.0; }
  terrainMat.color.setHex(enabled ? 0xadb2a7 : 0xffffff);
  rockMat.color.setHex(enabled ? 0x6c685f : 0x7e7a70);
  cliffWallMat.color.setHex(enabled ? 0x646057 : 0x767166);
  oakBarkMat.color.setHex(enabled ? 0xdedbd6 : 0xffffff);
  if (typeof expRoofMat !== 'undefined') expRoofMat.roughness = enabled ? 0.62 : 0.93;
  const btnRain = document.getElementById('btn-rain');
  if (btnRain) {
    btnRain.classList.toggle('active', enabled);
    btnRain.innerHTML = (enabled ? (RT.rainHeavy ? 'Hujan Deras' : 'Hujan Ringan') : 'Hujan') + ' <span class="kbd">H</span>';
  }
  if (!enabled) { wiperPivotL.rotation.z = 0.04; wiperPivotR.rotation.z = 0.04; }
  updateSunRayMood();
  if (typeof RT.needsPausedRender !== 'undefined') RT.needsPausedRender = true;
}

export function applyTimePreset(idx) {
  RT.timeIdx = ((idx % TIME_PRESETS.length) + TIME_PRESETS.length) % TIME_PRESETS.length;
  const p = TIME_PRESETS[RT.timeIdx];
  skyUniforms.topColor.value.setHex(p.top);
  skyUniforms.horizonColor.value.setHex(p.horizon);
  skyUniforms.sunDir.value.copy(p.sunDir).normalize();
  skyUniforms.sunColor.value.setHex(p.sunColor);
  scene.fog.color.setHex(p.fog); scene.fog.density = p.fogDensity;
  sunLight.color.setHex(p.sunColor); sunLight.intensity = p.sunIntensity;
  hemiLight.color.setHex(p.hemiSky); hemiLight.groundColor.setHex(p.hemiGround); hemiLight.intensity = p.hemiIntensity;
  renderer.toneMappingExposure = p.exposure;
  dustMat.color.setHex(RT.timeIdx === 3 ? 0xa3e635 : RT.timeIdx === 4 ? 0x7dd3fc : p.sunColor);
  dustMat.opacity = (RT.timeIdx === 3 || RT.timeIdx === 4) ? 0.55 : 0.40;
  updateSunRayMood();
  RT.lightsMode = p.autoLights; applyHeadlights(); updateEnvironmentMap();
  const lblT = document.getElementById('lbl-time');
  if (lblT) lblT.textContent = p.name;
  if (typeof RT.needsPausedRender !== 'undefined') RT.needsPausedRender = true;
}

// =========================================================================
// 7. INTERACTIVE ROUTE MAP (MINIMAP + FULL CLICKABLE MAP)
// =========================================================================
export const miniCanvas = document.getElementById('minimap-canvas'), miniCtx = miniCanvas.getContext('2d');
export const fullCanvas = document.getElementById('fullmap-canvas'), fullCtx = fullCanvas.getContext('2d');
export const mapModal = document.getElementById('map-modal');

export const WORLD_CX = 0, WORLD_CZ = 0, WORLD_W = 2420, WORLD_H = 2360, FULL_MAP_PAD = 24;
export const DEFAULT_FULL_MAP_ZOOM = 1.24;
export let selectedBiomeId = null;
export let hoveredBiomeId = null;
export let mapZoom = DEFAULT_FULL_MAP_ZOOM, mapPanX = 0, mapPanZ = 0, isDraggingMap = false, mapDragMoved = false, mapDragStartX = 0, mapDragStartY = 0;

export function updateMapZoomBadge() {
  const el = document.getElementById('map-zoom-badge');
  if (el) el.textContent = `${mapZoom.toFixed(1).replace('.', ',')}×`;
}

export function getMapViewport(w, h, pad = 22, useZoom = false) {
  const uw = w - pad * 2, uh = h - pad * 2;
  const zMul = useZoom ? mapZoom : 1.0;
  const cx = useZoom ? WORLD_CX + mapPanX : WORLD_CX;
  const cz = useZoom ? WORLD_CZ + mapPanZ : WORLD_CZ;
  const scale = Math.min(uw / WORLD_W, uh / WORLD_H) * zMul;
  return {
    scale,
    ox: w * 0.5 - cx * scale,
    oy: h * 0.5 - cz * scale
  };
}

export function worldToMap(wx, wz, w, h, pad = 22, useZoom = false) {
  const vp = getMapViewport(w, h, pad, useZoom);
  return { x: vp.ox + wx * vp.scale, y: vp.oy + wz * vp.scale, scale: vp.scale };
}

export function isTInZone(t, zn) {
  if (!zn) return true;
  const wt = ((t % 1) + 1) % 1;
  return wt >= zn.tStart && wt < zn.tEnd;
}

export function drawMapLabel(ctx, text, px, py, w, h, color, font, offsetX = 10, offsetY = 4, placedBoxes = null, forceDraw = false) {
  ctx.save();
  ctx.font = font;
  const metrics = ctx.measureText(text);
  const tw = metrics.width;
  const fontSizeMatch = /(\d+(?:\.\d+)?)px/.exec(font);
  const lh = (fontSizeMatch ? parseFloat(fontSizeMatch[1]) : 11) * 1.28;
  const padX = 5, padY = 2.5;

  const candidates = placedBoxes ? [
    [offsetX, offsetY],
    [offsetX, -lh * 0.85],
    [-tw - Math.abs(offsetX) - 4, offsetY],
    [-tw * 0.5, lh + 10],
    [-tw * 0.5, -lh - 8]
  ] : [[offsetX, offsetY]];

  let chosen = null;
  for (let ci = 0; ci < candidates.length; ci++) {
    const ox = candidates[ci][0], oy = candidates[ci][1];
    let tx = px + ox;
    if (ox > 0 && tx + tw > w - 12) tx = px - Math.abs(ox) - tw;
    tx = Math.max(10, Math.min(w - tw - 10, tx));
    const ty = Math.max(18, Math.min(h - 10, py + oy));
    const box = { x1: tx - padX, y1: ty - lh * 0.82 - padY, x2: tx + tw + padX, y2: ty + padY + 3 };
    if (!placedBoxes) {
      chosen = { tx, ty, box };
      break;
    }
    const overlaps = placedBoxes.some((b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2));
    if (!overlaps) {
      chosen = { tx, ty, box };
      break;
    }
  }

  if (!chosen) {
    if (!forceDraw) { ctx.restore(); return false; }
    const tx = Math.max(10, Math.min(w - tw - 10, px + offsetX + tw > w - 12 ? px - offsetX - tw : px + offsetX));
    const ty = Math.max(18, Math.min(h - 10, py + offsetY));
    chosen = { tx, ty, box: { x1: tx - padX, y1: ty - lh * 0.82 - padY, x2: tx + tw + padX, y2: ty + padY + 3 } };
  }

  if (placedBoxes) placedBoxes.push(chosen.box);
  const bx = chosen.box.x1, by = chosen.box.y1, bw = chosen.box.x2 - chosen.box.x1, bh = chosen.box.y2 - chosen.box.y1;
  ctx.fillStyle = 'rgba(4, 12, 9, 0.78)';
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, 4) : ctx.rect(bx, by, bw, bh);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(2, 8, 6, 0.96)';
  ctx.lineWidth = 3.2;
  ctx.strokeText(text, chosen.tx, chosen.ty);
  ctx.fillStyle = color;
  ctx.fillText(text, chosen.tx, chosen.ty);
  ctx.restore();
  return true;
}

export function findClosestRoadFrameAny(wx, wz) {
  let best = roadFrames[0], bestSq = Infinity;
  for (let i = 0; i < ROAD_SAMPLES; i += 2) {
    const f = roadFrames[i];
    const dsq = (wx - f.x) * (wx - f.x) + (wz - f.z) * (wz - f.z);
    if (dsq < bestSq) { bestSq = dsq; best = f; }
  }
  for (let i = 0; i < allBranchFrames.length; i += 2) {
    const f = allBranchFrames[i];
    const dsq = (wx - f.x) * (wx - f.x) + (wz - f.z) * (wz - f.z);
    if (dsq < bestSq) { bestSq = dsq; best = f; }
  }
  return best;
}

export let mapHoverFrame = null;
export function getMapHoverFrameFromEvent(canvasEl, pad, e) {
  const rect = canvasEl.getBoundingClientRect();
  const cx = ((e.clientX - rect.left) / rect.width) * canvasEl.width;
  const cy = ((e.clientY - rect.top) / rect.height) * canvasEl.height;
  const vp = getMapViewport(canvasEl.width, canvasEl.height, pad, canvasEl === fullCanvas);
  const wx = (cx - vp.ox) / vp.scale;
  const wz = (cy - vp.oy) / vp.scale;
  return findClosestRoadFrameAny(wx, wz);
}

export function drawRouteMap(ctx, w, h, pad, showLabels = false) {
  const vp = getMapViewport(w, h, pad, showLabels);
  const sc = showLabels ? Math.max(1, Math.min(w, h) / 680) : 1;
  const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.0055);
  const activeZoneId = showLabels ? (hoveredBiomeId !== null ? hoveredBiomeId : selectedBiomeId) : null;
  const activeZone = activeZoneId !== null ? ZONES[activeZoneId] : null;
  const toPt = (wx, wz) => ({ x: vp.ox + wx * vp.scale, y: vp.oy + wz * vp.scale });
  const placedBoxes = showLabels ? [] : null;
  const isOnFootMap = typeof RT.player !== 'undefined' && RT.player.onFoot;

  // Reserve space for player location badge + active biome banner first so no route label ever collides with them!
  if (showLabels) {
    const pwx = isOnFootMap ? RT.player.x : RT.car.x;
    const pwz = isOnFootMap ? RT.player.z : RT.car.z;
    const ppPre = toPt(pwx, pwz);
    const pTxt = isOnFootMap ? '📍 POSISI KAMU (JALAN)' : '📍 POSISI KAMU';
    ctx.save();
    ctx.font = `bold ${Math.round(11 * sc)}px sans-serif`;
    const ptw = ctx.measureText(pTxt).width + 20 * sc;
    const pth = 24 * sc;
    const plx = Math.max(12, Math.min(w - ptw - 12, ppPre.x + 18 * sc > w - ptw - 12 ? ppPre.x - ptw - 18 * sc : ppPre.x + 18 * sc));
    const ply = Math.max(12, Math.min(h - pth - 12, ppPre.y - pth - 10 * sc));
    placedBoxes.push({ x1: plx - 4, y1: ply - 4, x2: plx + ptw + 4, y2: ply + pth + 4 });
    placedBoxes.push({ x1: ppPre.x - 18 * sc, y1: ppPre.y - 18 * sc, x2: ppPre.x + 18 * sc, y2: ppPre.y + 18 * sc });
    if (activeZone) placedBoxes.push({ x1: 12, y1: 12, x2: Math.min(w - 14, 480 * sc), y2: 44 * sc });
    ctx.restore();
  }

  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.045)'; ctx.lineWidth = 1;
  const gridStepX = (w - pad * 2) / 5;
  const gridStepY = (h - pad * 2) / 4;
  for (let gx = pad; gx <= w - pad + 1; gx += gridStepX) {
    ctx.beginPath(); ctx.moveTo(gx, pad); ctx.lineTo(gx, h - pad); ctx.stroke();
  }
  for (let gy = pad; gy <= h - pad + 1; gy += gridStepY) {
    ctx.beginPath(); ctx.moveTo(pad, gy); ctx.lineTo(w - pad, gy); ctx.stroke();
  }

  const STAGE_BY_BRANCH = { 3: 1, 9: 2, 5: 3, 0: 3, 2: 3, 4: 4, 6: 5, 7: 6, 1: 6, 8: 7 };
  const STAGE_BY_ZONE = { 0: 1, 1: 2, 2: 3, 3: 5, 4: 6 };
  const STAGE_BY_SECTOR = { pasar: 1, kebun_teh: 2, kuburan: 3, gardu: 4, pabrik: 5, menara: 6, sekolah: 7 };
  const isStageLocked = (reqStage) => (
    typeof RT.story !== 'undefined' && RT.story.mode === 'horror' && !RT.devTeleportEnabled && reqStage > (RT.story.unlockedStage || 1)
  );
  const isBranchLocked = (branchId) => {
    const req = STAGE_BY_BRANCH[branchId];
    return req ? isStageLocked(req) : false;
  };
  const isZoneLocked = (zoneId) => {
    const req = STAGE_BY_ZONE[zoneId];
    return req ? isStageLocked(req) : false;
  };
  const isTOnLockedZone = (t) => isZoneLocked(getZoneAtT(t).id);
  const isPointLocked = (wx, wz) => {
    const nf = findClosestRoadFrameAny(wx, wz);
    return !!(nf && (nf.isBranch ? isBranchLocked(nf.branchId) : isZoneLocked(nf.zone)));
  };

  const lk = toPt(LAKE_CENTER_X, LAKE_CENTER_Z);
  const lkR = 130 * vp.scale;
  const lockedLake = isZoneLocked(2);
  const lockedSwamp = isBranchLocked(5);
  ctx.save();
  if (activeZone && activeZone.id !== 2) ctx.globalAlpha = 0.45;
  ctx.fillStyle = lockedLake ? 'rgba(100, 116, 139, 0.14)' : 'rgba(56, 189, 248, 0.24)';
  ctx.beginPath(); ctx.ellipse(lk.x, lk.y, lkR * 1.25, lkR, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = lockedLake ? 'rgba(100, 116, 139, 0.34)' : 'rgba(56, 189, 248, 0.52)'; ctx.lineWidth = 1.6 * sc; ctx.stroke();
  const swp = toPt(SWAMP_CENTER_X, SWAMP_CENTER_Z);
  const swR = 160 * vp.scale;
  ctx.fillStyle = lockedSwamp ? 'rgba(100, 116, 139, 0.12)' : 'rgba(16, 185, 129, 0.16)';
  ctx.beginPath(); ctx.ellipse(swp.x, swp.y, swR * 1.45, swR, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = lockedSwamp ? 'rgba(100, 116, 139, 0.30)' : 'rgba(45, 212, 191, 0.35)'; ctx.lineWidth = 1.3 * sc; ctx.stroke();
  if (showLabels) drawMapLabel(ctx, lockedSwamp ? '🔒 Rawa Berkabut' : '🌿 Rawa Berkabut', swp.x, swp.y, w, h, lockedSwamp ? '#64748b' : '#99f6e4', `bold ${Math.round(9.5 * sc)}px sans-serif`, 0, 0, placedBoxes, false);
  ctx.restore();

  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // Draw center branching roads & outer 5 highways cleanly using each corridor's signature color (or muted grey if locked)
  ctx.save();
  if (activeZone) ctx.globalAlpha = 0.22;
  const brStep = showLabels ? 4 : 10;
  const rdStep = showLabels ? 4 : 14;
  BRANCH_ROADS.forEach((br, brIdx) => {
    const bId = br.id !== undefined ? br.id : brIdx;
    const lockedBr = isBranchLocked(bId);
    ctx.save();
    if (lockedBr) {
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.38)';
      ctx.setLineDash([6 * sc, 5 * sc]);
    } else {
      ctx.strokeStyle = br.color || 'rgba(45, 212, 191, 0.72)';
      ctx.setLineDash([]);
    }
    ctx.lineWidth = showLabels ? (br.frames[0]?.isOuterHighway ? (lockedBr ? 3.8 : 4.8) * sc : 3.8 * sc) : (lockedBr ? 1.7 : 2.2);
    ctx.beginPath();
    for (let i = 0; i < br.frames.length; i += brStep) {
      const f = br.frames[i], pt = toPt(f.x, f.z);
      if (i === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y);
    }
    const lf = br.frames[br.frames.length - 1], lpt = toPt(lf.x, lf.z);
    ctx.lineTo(lpt.x, lpt.y);
    ctx.stroke();
    ctx.restore();
  });

  // Highlight Terowongan Batu on Tunnel Highway (BRANCH_ROADS[4], u = 0.36..0.54)
  if (BRANCH_ROADS[4]) {
    const tf = BRANCH_ROADS[4].frames[Math.floor(BRANCH_ROADS[4].frames.length * 0.45)];
    if (tf) {
      const tp = toPt(tf.x, tf.z);
      const lockTun = isBranchLocked(4);
      ctx.fillStyle = lockTun ? '#475569' : '#94a3b8';
      ctx.beginPath(); ctx.arc(tp.x, tp.y, showLabels ? 6 * sc : 3, 0, Math.PI * 2); ctx.fill();
      if (showLabels && mapZoom >= 1.45) drawMapLabel(ctx, lockTun ? '🔒 Terowongan Batu' : '🚇 Terowongan Batu', tp.x, tp.y, w, h, lockTun ? '#64748b' : '#e2e8f0', `bold ${Math.round(9.5 * sc)}px sans-serif`, 10 * sc, 4 * sc, placedBoxes, false);
    }
  }

  const hubLocked = isBranchLocked(0);
  [
    { x: HUB_CEN_X, z: HUB_CEN_Z, lbl: hubLocked ? '🔒 Simpang Tengah' : 'Simpang Tengah' },
    { x: HUB_NORTH_X, z: HUB_NORTH_Z, lbl: hubLocked ? '🔒 Simpang Utara' : 'Simpang Utara' }
  ].forEach((hb) => {
    const hp = toPt(hb.x, hb.z);
    ctx.fillStyle = hubLocked ? '#334155' : '#0f172a'; ctx.beginPath(); ctx.arc(hp.x, hp.y, showLabels ? 5.2 * sc : 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = hubLocked ? '#64748b' : '#2dd4bf'; ctx.lineWidth = 1.4 * sc; ctx.stroke();
    if (showLabels && mapZoom >= 1.45) drawMapLabel(ctx, hb.lbl, hp.x, hp.y, w, h, hubLocked ? '#64748b' : '#99f6e4', `bold ${Math.round(9.5 * sc)}px sans-serif`, 8 * sc, 3 * sc, placedBoxes, false);
  });
  ctx.restore();

  const strokeZonePath = (zn) => {
    ctx.beginPath();
    const iStart = Math.floor(zn.tStart * ROAD_SAMPLES);
    const iEnd = Math.min(ROAD_SAMPLES, Math.ceil(zn.tEnd * ROAD_SAMPLES) + 2);
    for (let i = iStart; i <= iEnd; i += rdStep) {
      const f = roadFrames[i % ROAD_SAMPLES], pt = toPt(f.x, f.z);
      if (i === iStart) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y);
    }
    const fe = roadFrames[iEnd % ROAD_SAMPLES], pte = toPt(fe.x, fe.z);
    ctx.lineTo(pte.x, pte.y);
    ctx.stroke();
  };

  for (let z = 0; z < ZONES.length; z++) {
    const zn = ZONES[z];
    const isHl = activeZone && activeZone.id === zn.id;
    const lockedZn = isZoneLocked(zn.id);
    ctx.save();
    if (activeZone && !isHl) ctx.globalAlpha = 0.22;
    if (lockedZn) {
      ctx.strokeStyle = isHl ? 'rgba(148, 163, 184, 0.72)' : 'rgba(100, 116, 139, 0.38)';
      ctx.setLineDash([7 * sc, 5 * sc]);
      ctx.lineWidth = showLabels ? (isHl ? 6.5 * sc : 4.2 * sc) : 2.2;
    } else {
      ctx.strokeStyle = zn.color;
      ctx.setLineDash([]);
      ctx.lineWidth = showLabels ? (isHl ? 9 * sc : 5.8 * sc) : 3.4;
    }
    strokeZonePath(zn);
    ctx.restore();
  }

  if (activeZone && showLabels) {
    const activeLocked = isZoneLocked(activeZone.id);
    const hlColor = activeLocked ? '#94a3b8' : activeZone.color;
    ctx.save();
    ctx.globalAlpha = 0.26 + pulse * 0.16;
    ctx.strokeStyle = hlColor;
    ctx.lineWidth = 28 * sc;
    strokeZonePath(activeZone);
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = activeLocked ? '#cbd5e1' : '#ffffff';
    ctx.setLineDash([10 * sc, 8 * sc]);
    ctx.lineWidth = 2.6 * sc;
    strokeZonePath(activeZone);
    ctx.setLineDash([]);

    // Zone boundary start & end beacon dots + zone name badge near midpoint
    const iS = Math.floor(activeZone.tStart * ROAD_SAMPLES) % ROAD_SAMPLES;
    const iE = Math.floor(activeZone.tEnd * ROAD_SAMPLES) % ROAD_SAMPLES;
    const iMid = Math.floor(((activeZone.tStart + activeZone.tEnd) * 0.5) * ROAD_SAMPLES) % ROAD_SAMPLES;
    [iS, iE].forEach((idx) => {
      const bf = roadFrames[idx], bp = toPt(bf.x, bf.z);
      ctx.fillStyle = '#04120c';
      ctx.beginPath(); ctx.arc(bp.x, bp.y, 7.5 * sc, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = hlColor; ctx.lineWidth = 3 * sc; ctx.stroke();
    });
    const mf = roadFrames[iMid], mp = toPt(mf.x, mf.z);
    const hlTxt = activeLocked ? `🔒 ${activeZone.name} (Stage ${STAGE_BY_ZONE[activeZone.id]})` : `✨ ${activeZone.name}`;
    drawMapLabel(ctx, hlTxt, mp.x, mp.y, w, h, activeLocked ? '#cbd5e1' : '#ffffff', `bold ${Math.round(12 * sc)}px sans-serif`, 14 * sc, -14 * sc, placedBoxes, true);
    ctx.restore();
  }

  CHECKPOINTS.forEach((cp, idx) => {
    const f = roadFrames[cp.frameIdx], pt = toPt(f.x, f.z);
    const cpInHl = !activeZone || isTInZone(cp.t, activeZone);
    const lockedCp = isTOnLockedZone(cp.t);
    ctx.save();
    if (!cpInHl || lockedCp) ctx.globalAlpha = lockedCp ? 0.45 : 0.34;
    ctx.fillStyle = lockedCp ? '#334155' : '#0f172a'; ctx.beginPath(); ctx.arc(pt.x, pt.y, showLabels ? 6.8 * sc : 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = lockedCp ? '#64748b' : (cpInHl && activeZone ? activeZone.color : '#f8fafc');
    ctx.lineWidth = showLabels ? 1.8 * sc : 1.2; ctx.stroke();
    if (showLabels && (!lockedCp || mapZoom >= 1.2)) {
      const lblOffsetY = cp.id === 1 ? -10 * sc : 4 * sc;
      drawMapLabel(ctx, lockedCp ? `🔒 ${idx + 1}. ${cp.label}` : `${idx + 1}. ${cp.label}`, pt.x, pt.y, w, h, lockedCp ? '#64748b' : '#f8fafc', `bold ${Math.round(9.8 * sc)}px sans-serif`, 10 * sc, lblOffsetY, placedBoxes, false);
    }
    ctx.restore();
  });

  // Warung Mbah Sari marker & uncollected mystery clues on map
  const wp = toPt(WARUNG_POS.x, WARUNG_POS.z);
  const wHalf = showLabels ? 5.8 * sc : 3.4;
  ctx.save();
  if (activeZone && activeZone.id !== 0) ctx.globalAlpha = 0.34;
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(wp.x - wHalf, wp.y - wHalf, wHalf * 2, wHalf * 2);
  ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 1.5 * sc;
  ctx.strokeRect(wp.x - wHalf, wp.y - wHalf, wHalf * 2, wHalf * 2);
  if (showLabels) drawMapLabel(ctx, '☕ Warung Mbah Sari', wp.x, wp.y, w, h, '#fde68a', `bold ${Math.round(10.5 * sc)}px sans-serif`, 10 * sc, 15 * sc, placedBoxes, true);
  ctx.restore();

  if (typeof RT.story !== 'undefined' && RT.story.mode === 'horror') {
    const primaryAnchors = new Set(['pier', 'sekolahTua', 'kuburanKeramat', 'pabrikKayu', 'menaraPandang', 'pasarMalam', 'teaEstate', 'garduTimur', 'village']);
    EXPLORE_ANCHOR_LIST.forEach((a) => {
      const ap = toPt(a.x, a.z);
      const inHl = !activeZone || (typeof a.t === 'number' && isTInZone(a.t, activeZone));
      const isVillageCenter = a.id === 'villageSouth' || a.id === 'villageMid' || a.id === 'villageNorth';
      const iconMap = {
        pasarMalam: '🛒 ', teaEstate: '🌿 ', garduTimur: '⚡ ',
        kiosBensinEceran: '⛽ ', bangunanKosongMakam: '🏚️ ',
        kuburanKeramat: '🪦 ', pabrikKayu: '🏭 ', menaraPandang: '🗼 ',
        sekolahTua: '🏫 ',
        pier: '⚓ '
      };
      const prefix = isVillageCenter ? '🏘️ ' : (iconMap[a.id] || '');
      const lockedA = typeof a.branchId === 'number' ? isBranchLocked(a.branchId) : isTOnLockedZone(a.t);
      ctx.save();
      if (!inHl || lockedA) ctx.globalAlpha = lockedA ? 0.38 : 0.32;
      const isDangerPin = a.id === 'kuburanKeramat' || a.id === 'bangunanKosongMakam' || a.id === 'pabrikKayu';
      ctx.strokeStyle = lockedA
        ? 'rgba(100, 116, 139, 0.55)'
        : (isDangerPin ? 'rgba(248, 113, 113, 0.78)' : (a.id === 'kiosBensinEceran' ? 'rgba(52, 211, 153, 0.85)' : (isVillageCenter ? 'rgba(134, 239, 172, 0.78)' : 'rgba(251, 191, 36, 0.68)')));
      ctx.lineWidth = 1.5 * sc;
      ctx.beginPath(); ctx.arc(ap.x, ap.y, showLabels ? (isVillageCenter ? 7.5 : 8.5) * sc : (isVillageCenter ? 3.5 : 4.2), 0, Math.PI * 2); ctx.stroke();
      const showAnchorText = showLabels && (primaryAnchors.has(a.id) || mapZoom >= 1.55);
      if (showAnchorText) {
        const shortLabel = a.id === 'teaEstate' ? 'Kebun Teh Berteras' : (a.id === 'garduTimur' ? 'Terowongan & Gardu Timur' : a.name);
        drawMapLabel(ctx, lockedA ? `🔒 ${shortLabel}` : `${prefix}${shortLabel}`, ap.x, ap.y, w, h, lockedA ? '#64748b' : (isVillageCenter ? '#86efac' : '#fde68a'), `bold ${Math.round(9.4 * sc)}px sans-serif`, 10 * sc, -4 * sc, placedBoxes, false);
      }
      ctx.restore();
    });
    LONE_CAMPS.forEach((lc) => {
      const lp = toPt(lc.x, lc.z);
      const lockedCamp = isBranchLocked(0);
      const inHl = !activeZone || (typeof lc.t === 'number' && isTInZone(lc.t, activeZone));
      ctx.save();
      if (!inHl || lockedCamp) ctx.globalAlpha = lockedCamp ? 0.35 : 0.32;
      ctx.fillStyle = lockedCamp ? '#475569' : '#c084fc';
      ctx.beginPath(); ctx.arc(lp.x, lp.y, showLabels ? 4.4 * sc : 2.4, 0, Math.PI * 2); ctx.fill();
      if (showLabels && mapZoom >= 1.95) drawMapLabel(ctx, lockedCamp ? `🔒 ${lc.name}` : `🔥 ${lc.name}`, lp.x, lp.y, w, h, lockedCamp ? '#64748b' : '#e9d5ff', `bold ${Math.round(9 * sc)}px sans-serif`, 8 * sc, 3 * sc, placedBoxes, false);
      ctx.restore();
    });
    GAS_STATIONS.forEach((gs) => {
      const gp = toPt(gs.x, gs.z);
      const lockedGs = isPointLocked(gs.x, gs.z);
      const inHl = !activeZone || (typeof gs.t === 'number' && isTInZone(gs.t, activeZone));
      const gHalf = showLabels ? 5.8 * sc : 3.4;
      ctx.save();
      if (!inHl || lockedGs) ctx.globalAlpha = lockedGs ? 0.38 : 0.35;
      ctx.fillStyle = lockedGs ? '#475569' : '#22c55e';
      ctx.fillRect(gp.x - gHalf, gp.y - gHalf, gHalf * 2, gHalf * 2);
      ctx.strokeStyle = lockedGs ? '#64748b' : '#fef08a'; ctx.lineWidth = 1.6 * sc;
      ctx.strokeRect(gp.x - gHalf, gp.y - gHalf, gHalf * 2, gHalf * 2);
      if (showLabels && mapZoom >= 1.50) drawMapLabel(ctx, lockedGs ? `🔒 ${gs.name}` : `⛽ ${gs.name}`, gp.x, gp.y, w, h, lockedGs ? '#64748b' : '#86efac', `bold ${Math.round(9.5 * sc)}px sans-serif`, 10 * sc, 11 * sc, placedBoxes, false);
      ctx.restore();
    });
    MUSHOLA_LIST.forEach((ms) => {
      const mp = toPt(ms.x, ms.z);
      const lockedMs = isPointLocked(ms.x, ms.z);
      const inHl = !activeZone || (typeof ms.t === 'number' && isTInZone(ms.t, activeZone));
      const r = showLabels ? 7.0 * sc : 3.8;
      ctx.save();
      if (!inHl || lockedMs) ctx.globalAlpha = lockedMs ? 0.38 : 0.35;
      ctx.fillStyle = lockedMs ? '#475569' : '#0d9488';
      ctx.beginPath();
      ctx.moveTo(mp.x, mp.y - r);
      ctx.lineTo(mp.x + r, mp.y);
      ctx.lineTo(mp.x, mp.y + r);
      ctx.lineTo(mp.x - r, mp.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = lockedMs ? '#64748b' : '#fde047'; ctx.lineWidth = 1.6 * sc; ctx.stroke();
      if (showLabels && mapZoom >= 1.75) drawMapLabel(ctx, lockedMs ? `🔒 ${ms.name}` : `🕌 ${ms.name}`, mp.x, mp.y, w, h, lockedMs ? '#64748b' : '#5eead4', `bold ${Math.round(9.5 * sc)}px sans-serif`, 10 * sc, -5 * sc, placedBoxes, false);
      ctx.restore();
    });
    if (window.__GAME_SECTOR_SYS && Array.isArray(window.__GAME_SECTOR_SYS.SECTOR_BORDER_GATES)) {
      const seenGateKeys = new Set();
      window.__GAME_SECTOR_SYS.SECTOR_BORDER_GATES.forEach((gate) => {
        const gp = toPt(gate.x, gate.z);
        const r = showLabels ? 6.2 * sc : 3.4;
        const lockedGate = isStageLocked(STAGE_BY_SECTOR[gate.sectorKey] || 1);
        ctx.save();
        if (lockedGate) ctx.globalAlpha = 0.45;
        ctx.fillStyle = lockedGate ? '#475569' : (gate.meta.accentCss || '#f59e0b');
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.4 * sc;
        ctx.fillRect(gp.x - r, gp.y - r * 0.72, r * 2, r * 1.44);
        ctx.strokeRect(gp.x - r, gp.y - r * 0.72, r * 2, r * 1.44);
        if (showLabels && mapZoom >= 2.15 && !seenGateKeys.has(gate.sectorKey)) {
          seenGateKeys.add(gate.sectorKey);
          drawMapLabel(ctx, lockedGate ? `🔒 ${gate.meta.code}: ${gate.meta.title}` : `⛩️ ${gate.meta.code}: ${gate.meta.title}`, gp.x, gp.y, w, h, lockedGate ? '#64748b' : (gate.meta.accentCss || '#fde68a'), `bold ${Math.round(9.2 * sc)}px sans-serif`, 10 * sc, -8 * sc, placedBoxes, false);
        }
        ctx.restore();
      });
    }
    if (!RT.story.treeCleared && typeof fallenTreeObj !== 'undefined') {
      const ftp = toPt(fallenTreeObj.x, fallenTreeObj.z);
      const lockedFt = isZoneLocked(1);
      ctx.save();
      if (lockedFt) ctx.globalAlpha = 0.42;
      ctx.fillStyle = lockedFt ? '#475569' : '#f97316';
      ctx.beginPath(); ctx.arc(ftp.x, ftp.y, showLabels ? 6 * sc : 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = lockedFt ? '#64748b' : '#fef3c7'; ctx.lineWidth = 1.5 * sc; ctx.stroke();
      if (showLabels && !lockedFt) drawMapLabel(ctx, '🚧 Pohon Tumbang', ftp.x, ftp.y, w, h, '#fed7aa', `bold ${Math.round(10 * sc)}px sans-serif`, 10 * sc, 4 * sc, placedBoxes, true);
      ctx.restore();
    }
    if (!RT.story.landslideCleared && typeof landslideObj !== 'undefined') {
      const lsp = toPt(landslideObj.x, landslideObj.z);
      const lockedLs = isZoneLocked(3);
      ctx.save();
      if (lockedLs) ctx.globalAlpha = 0.42;
      ctx.fillStyle = lockedLs ? '#475569' : '#ef4444';
      ctx.beginPath(); ctx.arc(lsp.x, lsp.y, showLabels ? 6 * sc : 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = lockedLs ? '#64748b' : '#fef3c7'; ctx.lineWidth = 1.5 * sc; ctx.stroke();
      if (showLabels && !lockedLs) drawMapLabel(ctx, '🚧 Longsor Tebing', lsp.x, lsp.y, w, h, '#fecaca', `bold ${Math.round(10 * sc)}px sans-serif`, 10 * sc, 4 * sc, placedBoxes, true);
      ctx.restore();
    }
    if (!villageKeyItem.collected && !isZoneLocked(villageKeyItem.zoneId)) {
      const kp = toPt(villageKeyItem.x, villageKeyItem.z);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(kp.x, kp.y, showLabels ? 4.5 * sc : 2.5, 0, Math.PI * 2); ctx.fill();
    }
    CLUES.forEach((cl) => {
      if (cl.collected || isZoneLocked(cl.zoneId)) return;
      const qp = toPt(cl.x, cl.z);
      ctx.fillStyle = cl.highRisk ? '#f87171' : '#38bdf8';
      ctx.beginPath(); ctx.arc(qp.x, qp.y, showLabels ? 5.2 * sc : 3, 0, Math.PI * 2); ctx.fill();
    });
  }

  ctx.fillStyle = '#f87171';
  trafficCars.forEach((tc) => {
    const pt = toPt(tc.mesh.position.x, tc.mesh.position.z);
    ctx.beginPath(); ctx.arc(pt.x, pt.y, showLabels ? 4.2 * sc : 2.4, 0, Math.PI * 2); ctx.fill();
  });

  // Parked car marker if player is currently walking on foot
  const isOnFoot = typeof RT.player !== 'undefined' && RT.player.onFoot;
  if (isOnFoot) {
    const carPt = toPt(RT.car.x, RT.car.z);
    ctx.save(); ctx.translate(carPt.x, carPt.y); ctx.rotate(-RT.car.heading);
    ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.8 * sc;
    const cs = showLabels ? 7 * sc : 4;
    ctx.fillRect(-cs * 0.65, -cs, cs * 1.3, cs * 2);
    ctx.strokeRect(-cs * 0.65, -cs, cs * 1.3, cs * 2);
    ctx.restore();
    if (showLabels) drawMapLabel(ctx, '🚗 Mobil Parkir', carPt.x, carPt.y, w, h, '#cbd5e1', `bold ${Math.round(9.5 * sc)}px sans-serif`, 10 * sc, 13 * sc);
  }

  // High-visibility pulsing player marker (current position) drawn on top of everything
  const activeX = isOnFoot ? RT.player.x : RT.car.x;
  const activeZ = isOnFoot ? RT.player.z : RT.car.z;
  const activeHeading = isOnFoot ? RT.player.yaw : RT.car.heading;
  const pp = toPt(activeX, activeZ);

  const waveT = (performance.now() * 0.0014) % 1;
  const ringBase = showLabels ? 11 * sc : 6;
  const ringExpand = showLabels ? 26 * sc : 11;
  ctx.save();
  ctx.strokeStyle = `rgba(34, 211, 238, ${(1 - waveT) * 0.85})`;
  ctx.lineWidth = showLabels ? 2.8 * sc : 2;
  ctx.beginPath(); ctx.arc(pp.x, pp.y, ringBase + waveT * ringExpand, 0, Math.PI * 2); ctx.stroke();

  ctx.fillStyle = 'rgba(34, 211, 238, 0.24)';
  ctx.beginPath(); ctx.arc(pp.x, pp.y, showLabels ? 18 * sc : 9.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = showLabels ? 2.2 * sc : 1.5;
  ctx.beginPath(); ctx.arc(pp.x, pp.y, showLabels ? 14 * sc : 7.5, 0, Math.PI * 2); ctx.stroke();

  ctx.translate(pp.x, pp.y); ctx.rotate(-activeHeading);
  ctx.fillStyle = '#fde047';
  ctx.strokeStyle = '#042f2e';
  ctx.lineWidth = showLabels ? 2.6 * sc : 1.8;
  const s = showLabels ? 12.5 * sc : 7.2;
  ctx.beginPath(); ctx.moveTo(0, -s * 1.35); ctx.lineTo(-s * 0.9, s); ctx.lineTo(0, s * 0.42); ctx.lineTo(s * 0.9, s); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, s * 0.05, s * 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Next active mission target marker (blinking red circle on full map & minimap)
  const nextTarget = getNextMissionMapTarget();
  if (nextTarget) {
    const mtp = toPt(nextTarget.x, nextTarget.z);
    const nowMs = performance.now();
    const blinkPhase = (nowMs * 0.0024) % 1;
    const pulseAlpha = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(nowMs * 0.0075));
    ctx.save();
    // Outer expanding blinking red ring
    ctx.strokeStyle = `rgba(239, 68, 68, ${(1 - blinkPhase) * 0.92})`;
    ctx.lineWidth = showLabels ? 2.8 * sc : 1.9;
    ctx.beginPath();
    ctx.arc(mtp.x, mtp.y, (showLabels ? 11 * sc : 6) + blinkPhase * (showLabels ? 22 * sc : 10), 0, Math.PI * 2);
    ctx.stroke();
    // Blinking red circle core
    ctx.fillStyle = `rgba(239, 68, 68, ${0.14 + 0.16 * pulseAlpha})`;
    ctx.beginPath();
    ctx.arc(mtp.x, mtp.y, showLabels ? 13.5 * sc : 7.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(248, 113, 113, ${pulseAlpha})`;
    ctx.lineWidth = showLabels ? 2.8 * sc : 2.1;
    ctx.beginPath();
    ctx.arc(mtp.x, mtp.y, showLabels ? 13.5 * sc : 7.0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(mtp.x, mtp.y, showLabels ? 4.2 * sc : 2.6, 0, Math.PI * 2);
    ctx.fill();
    if (showLabels) {
      drawMapLabel(ctx, `⭕ Misi Berikutnya: ${nextTarget.label}`, mtp.x, mtp.y, w, h, '#fca5a5', `bold ${Math.round(10.5 * sc)}px sans-serif`, 16 * sc, -6 * sc, placedBoxes, true);
    }
    ctx.restore();
  }

  if (showLabels) {
    const tagText = isOnFoot ? '📍 POSISI KAMU (JALAN)' : '📍 POSISI KAMU';
    ctx.save();
    ctx.font = `bold ${Math.round(11 * sc)}px sans-serif`;
    const tw = ctx.measureText(tagText).width + 16 * sc;
    const th = 22 * sc;
    const lx = Math.max(12, Math.min(w - tw - 12, pp.x + 18 * sc > w - tw - 12 ? pp.x - tw - 18 * sc : pp.x + 18 * sc));
    const ly = Math.max(12, Math.min(h - th - 12, pp.y - th - 10 * sc));
    ctx.fillStyle = 'rgba(2, 44, 34, 0.94)';
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2 * sc;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(lx, ly, tw, th, 7 * sc) : ctx.rect(lx, ly, tw, th);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.fillText(tagText, lx + 8 * sc, ly + 15 * sc);
    ctx.restore();
  }

  if (activeZone && showLabels) {
    const banTxt = `SOROTAN BIOMA: ${activeZone.name} — ${activeZone.desc}`;
    ctx.save();
    ctx.font = `bold ${Math.round(11.5 * sc)}px sans-serif`;
    const bw = Math.min(w - 28, ctx.measureText(banTxt).width + 32 * sc);
    const bh = 28 * sc;
    ctx.fillStyle = 'rgba(6, 15, 11, 0.92)';
    ctx.strokeStyle = activeZone.color;
    ctx.lineWidth = 2 * sc;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(14, 14, bw, bh, 8 * sc) : ctx.rect(14, 14, bw, bh);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = activeZone.color;
    ctx.fillRect(22 * sc, 21 * sc, 6 * sc, 14 * sc);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(banTxt, 34 * sc, 32 * sc);
    ctx.restore();
  }

  if (RT.devTeleportEnabled && showLabels && mapHoverFrame) {
    const hp = toPt(mapHoverFrame.x, mapHoverFrame.z);
    ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2.5 * sc;
    ctx.beginPath(); ctx.arc(hp.x, hp.y, 10 * sc, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(74, 222, 128, 0.92)';
    ctx.beginPath(); ctx.arc(hp.x, hp.y, 4 * sc, 0, Math.PI * 2); ctx.fill();
    const hoverLbl = mapHoverFrame.isBranch ? mapHoverFrame.branchName : getZoneAtT(mapHoverFrame.t).name;
    drawMapLabel(ctx, `Pindah: ${hoverLbl}`, hp.x, hp.y, w, h, '#bbf7d0', `bold ${Math.round(11 * sc)}px sans-serif`, 13 * sc, -8 * sc);
  }
}

export function getNextMissionMapTarget() {
  if (!RT.story || RT.story.mode !== 'horror' || RT.story.finished) return null;
  if (RT.player.carryingFullBottle) return { x: RT.car.x, z: RT.car.z, label: 'Kembali ke Mobil (Isi Bensin)' };
  if (RT.player.carryingEmptyBottle || RT.story.fuel <= 0.5) {
    let bestPt = { x: WARUNG_POS.x, z: WARUNG_POS.z, label: 'Cari Bensin di Warung / SPBU' };
    let bestD = Math.hypot(RT.player.x - WARUNG_POS.x, RT.player.z - WARUNG_POS.z);
    for (let i = 0; i < GAS_STATIONS.length; i++) {
      const gs = GAS_STATIONS[i];
      const d = Math.hypot(RT.player.x - gs.x, RT.player.z - gs.z);
      if (d < bestD) { bestD = d; bestPt = { x: gs.x, z: gs.z, label: gs.name || 'Pom Bensin Terdekat' }; }
    }
    return bestPt;
  }
  const STAGE_KEY_BY_NUM = ['', 'pasar', 'kebun_teh', 'kuburan', 'gardu', 'pabrik', 'menara', 'sekolah'];
  const stageNumNow = Math.max(1, Math.min(7, RT.story.unlockedStage || 1));
  const key = STAGE_KEY_BY_NUM[stageNumNow] || 'pasar';
  if (key === 'pasar') {
    if (!RT.story.visitedWarung) return { x: WARUNG_POS.x, z: WARUNG_POS.z, label: 'Mampir Warung Mbah Sari' };
    if (!RT.story.stage1KangAsepMet || !RT.story.stage1HasPanelKeys) return { x: EXPLORE_ANCHORS.pasarMalam.x, z: EXPLORE_ANCHORS.pasarMalam.z, label: 'Temui Kang Asep & Minta Kunci Panel' };
    if (!RT.story.stage1MarketPowerOn) return { x: EXPLORE_ANCHORS.pasarMalam.x, z: EXPLORE_ANCHORS.pasarMalam.z - 12, label: 'Nyalakan 3 Tuas Listrik Pasar' };
    if (!RT.story.stage1ReceiptRead) return { x: EXPLORE_ANCHORS.pasarMalam.x + 14, z: EXPLORE_ANCHORS.pasarMalam.z - 4, label: 'Baca Nota Teh (Los Gudang Pasar)' };
    if (!RT.story.hasCrowbar) {
      const bf = BRANCH_ROADS[3]?.frames || [];
      const fr = bf[Math.floor(bf.length * 0.62)] || EXPLORE_ANCHORS.pasarMalam;
      return { x: fr.x + (fr.rx || 0) * 12, z: fr.z + (fr.rz || 0) * 12, label: 'Ambil Linggis (Kampung Teh)' };
    }
    const bf = BRANCH_ROADS[3]?.frames || [];
    const fr = bf[Math.floor(bf.length * 0.70)] || EXPLORE_ANCHORS.pasarMalam;
    return {
      x: fr.x + (fr.rx || 0) * 44.8,
      z: fr.z + (fr.rz || 0) * 44.8,
      label: RT.story.stage1CalendarRead ? 'Buka Brankas Rumah Mandor' : 'Cek Kalender Merah Rumah Mandor'
    };
  }
  if (key === 'kebun_teh') {
    if (!RT.story.stage1PortalOpened) {
      const bf = BRANCH_ROADS[9]?.frames || [];
      const fr = bf[Math.floor(bf.length * 0.22)] || EXPLORE_ANCHORS.teaEstate;
      return { x: fr.x, z: fr.z, label: 'Buka Portal Besi Kebun Teh' };
    }
    if (!RT.story.stage2HasValveWheel) {
      const bf = BRANCH_ROADS[9]?.frames || [];
      const fr = bf[Math.floor(bf.length * 0.44)] || EXPLORE_ANCHORS.teaEstate;
      return { x: fr.x, z: fr.z, label: 'Cari Katup Roda di Gubuk Panen' };
    }
    return {
      x: EXPLORE_ANCHORS.teaEstate.x,
      z: EXPLORE_ANCHORS.teaEstate.z,
      label: !RT.story.stage2BoilerDepressurized
        ? 'Matikan Ketel Uap di Gudang Teh'
        : (RT.story.stage1WarehouseOfficePrized ? 'Ambil Surat Jalan (Kantor Gudang)' : 'Congkel Kantor Gudang Teh')
    };
  }
  if (key === 'kuburan') {
    if (!RT.story.treeCleared) {
      if (!RT.story.hasChainsaw) return { x: EXPLORE_ANCHORS.pondok.x, z: EXPLORE_ANCHORS.pondok.z, label: 'Ambil Gergaji Mesin (Pondok)' };
      const tf = roadFrames[Math.floor(ROAD_SAMPLES * 0.456)];
      return { x: tf.x, z: tf.z, label: 'Singkirkan Pohon Tumbang' };
    }
    if (!RT.story.stage3HasPendopoKey) {
      return { x: EXPLORE_ANCHORS.bangunanKosongMakam.x, z: EXPLORE_ANCHORS.bangunanKosongMakam.z, label: 'Rebut Kunci Pendopo di Dusun Kosong' };
    }
    if (!RT.story.stage3PendopoRead) {
      return { x: EXPLORE_ANCHORS.kuburanKeramat.x - 19, z: EXPLORE_ANCHORS.kuburanKeramat.z + 9, label: 'Buka Buku Daftar Nisan (Pendopo Makam)' };
    }
    if ((RT.story.stage3GravesMask || 0) < 7) {
      return { x: EXPLORE_ANCHORS.kuburanKeramat.x, z: EXPLORE_ANCHORS.kuburanKeramat.z, label: 'Periksa 3 Nisan Kain Merah [1942, 1968, 1984]' };
    }
    if (!RT.story.stage3HasCungkupSeal) {
      return { x: EXPLORE_ANCHORS.kuburanKeramat.x, z: EXPLORE_ANCHORS.kuburanKeramat.z - 13, label: 'Kalahkan Jagal Tanah & Ambil Segel Besi' };
    }
    return { x: EXPLORE_ANCHORS.kuburanKeramat.x, z: EXPLORE_ANCHORS.kuburanKeramat.z - 18, label: 'Buka Cungkup Makam Agung -> Kunci Stage 4' };
  }
  if (key === 'gardu') {
    if (!RT.story.stage4ChaseWon) return { x: EXPLORE_ANCHORS.garduTimur.x - 160, z: EXPLORE_ANCHORS.garduTimur.z + 180, label: 'Masuki Terowongan & Kejar Mobil Penjahat' };
    if (!RT.story.stage4VillainDefeated || !RT.story.hasPistol) return { x: EXPLORE_ANCHORS.garduTimur.x - 85, z: EXPLORE_ANCHORS.garduTimur.z + 90, label: 'Kalahkan Penjahat & Ambil Walkie/Pistol' };
    if (!RT.story.stage4TunnelEscaped) return { x: EXPLORE_ANCHORS.garduTimur.x, z: EXPLORE_ANCHORS.garduTimur.z, label: 'Naik Mobil & Kabur Keluar Terowongan!' };
    return { x: EXPLORE_ANCHORS.garduTimur.x, z: EXPLORE_ANCHORS.garduTimur.z, label: 'Kalahkan Mutan Korslet & Pulihkan Sakelar Gardu' };
  }
  if (key === 'pabrik') {
    if (!RT.story.landslideCleared) {
      if (!RT.story.hasShovel) {
        const gs = GAS_STATIONS[1] || GAS_STATIONS[0];
        return { x: gs.x, z: gs.z, label: 'Ambil Sekop di SPBU Pinus' };
      }
      const lf = roadFrames[Math.floor(ROAD_SAMPLES * 0.646)];
      return { x: lf.x, z: lf.z, label: 'Bersihkan Longsor Tebing Jurang' };
    }
    if (!RT.story.stage5ArmsKey) {
      return { x: EXPLORE_ANCHORS.pabrikKayu.x, z: EXPLORE_ANCHORS.pabrikKayu.z, label: 'Periksa Loji Administratur -> Kunci Gudang' };
    }
    if (!RT.story.hasShotgun) {
      return { x: EXPLORE_ANCHORS.pabrikKayu.x, z: EXPLORE_ANCHORS.pabrikKayu.z, label: 'Ambil Shotgun [5] & Kartu Mandor (Depot Kontainer)' };
    }
    if (!RT.story.stage5SawPowerOn) {
      return { x: EXPLORE_ANCHORS.pabrikKayu.x - 12, z: EXPLORE_ANCHORS.pabrikKayu.z - 5, label: 'Nyalakan Ketel Uap Boiler Sayap Barat' };
    }
    if (!RT.story.stage5MandorCodeTaken) {
      return { x: EXPLORE_ANCHORS.pabrikKayu.x, z: EXPLORE_ANCHORS.pabrikKayu.z, label: 'Kalahkan Mandor Gergaji & Ambil Kode Override' };
    }
    return { x: EXPLORE_ANCHORS.pabrikKayu.x + 3, z: EXPLORE_ANCHORS.pabrikKayu.z - 9, label: 'Buka Loker Arsip Lantai 2 -> Kunci Stage 6' };
  }
  if (key === 'menara') {
    const mFrames = BRANCH_ROADS[7]?.frames;
    if (mFrames && mFrames.length > 0) {
      if (!RT.story.stage6PosRead) {
        const pf = mFrames[Math.floor(0.74 * (mFrames.length - 1))];
        return { x: pf.x - pf.rx * (pf.halfW + 13.5), z: pf.z - pf.rz * (pf.halfW + 13.5), label: 'Kantor Pos Kolonial (Telegram 1938)' };
      }
      if (!RT.story.hasTowerFuse) {
        const vf = mFrames[Math.floor(0.28 * (mFrames.length - 1))];
        return { x: vf.x - vf.rx * (vf.halfW + 13.5), z: vf.z - vf.rz * (vf.halfW + 13.5), label: 'Villa Hindia Timur (Sekring 220V)' };
      }
    }
    if (!RT.story.stage6PumpStarted) {
      return { x: EXPLORE_ANCHORS.menaraPandang.x, z: EXPLORE_ANCHORS.menaraPandang.z, label: 'Panel SUAR 220V — Menara Air Lantai 1' };
    }
    if (!RT.story.stage6ValveKeyTaken) {
      return { x: EXPLORE_ANCHORS.menaraPandang.x, z: EXPLORE_ANCHORS.menaraPandang.z, label: 'Kalahkan Jagal Menara -> Kunci Katup' };
    }
    return { x: EXPLORE_ANCHORS.menaraPandang.x, z: EXPLORE_ANCHORS.menaraPandang.z, label: 'Katup Reservoir Lantai 4 (+15m) -> Stage 7' };
  }
  if (key === 'sekolah') {
    const s = RT.story;
    if (!s.hasSchoolKey) {
      return { x: EXPLORE_ANCHORS.sekolahTua.x, z: EXPLORE_ANCHORS.sekolahTua.z, label: 'Sekolah 1938 — Kunci Ruang Piket (Bekal: Indische Woonhuis)' };
    }
    if (!s.schoolArchiveRead) {
      return { x: EXPLORE_ANCHORS.sekolahTua.x, z: EXPLORE_ANCHORS.sekolahTua.z, label: 'Arsip Tata Usaha Sekolah (Sayap Tengah)' };
    }
    const unlockedWare = Boolean((s.stage7LabSealTaken && s.stage7LibraryKeyTaken) || s.stage7CellKeyTaken || s.stage7ChaserDefeated);
    if (!unlockedWare) {
      if (!s.stage7LabSealTaken) {
        return { x: EXPLORE_ANCHORS.sekolahTua.x - 16, z: EXPLORE_ANCHORS.sekolahTua.z - 8, label: 'Lari ke Lab IPA (Sayap Kiri) / Habisi Penunggu' };
      }
      return { x: EXPLORE_ANCHORS.sekolahTua.x - 6, z: EXPLORE_ANCHORS.sekolahTua.z + 2, label: 'Naik Tangga ke Perpustakaan Lantai 2 (+4.25m)' };
    }
    if (!s.stage7RakaRescued) {
      return { x: EXPLORE_ANCHORS.sekolahTua.x - 11, z: EXPLORE_ANCHORS.sekolahTua.z - 22, label: 'Gudang Belakang — Bebaskan Raka Pratama!' };
    }
    return { x: EXPLORE_ANCHORS.sekolahTua.x, z: EXPLORE_ANCHORS.sekolahTua.z - 28, label: 'Gerbang Belakang Sekolah — Kabur Bersama Raka!' };
  }
  return { x: EXPLORE_ANCHORS.sekolahTua.x, z: EXPLORE_ANCHORS.sekolahTua.z, label: 'Sekolah Tua 1938 (Arsip TU)' };
}

export function drawMiniMap() {
  if (!miniCanvas || miniCanvas.offsetParent === null) return;
  drawRouteMap(miniCtx, miniCanvas.width, miniCanvas.height, 16, false);
}
export function drawFullMap() {
  syncBiomeTabHighlightUI();
  drawRouteMap(fullCtx, fullCanvas.width, fullCanvas.height, FULL_MAP_PAD, true);
}

RT.devTeleportEnabled = false;
RT.devManualTimeOverride = false;
const MAP_ZONE_REQ_STAGE = { 0: 1, 1: 2, 2: 3, 3: 5, 4: 6 };
export function syncBiomeTabHighlightUI() {
  const activeZoneId = hoveredBiomeId !== null ? hoveredBiomeId : selectedBiomeId;
  const horrorLockActive = typeof RT.story !== 'undefined' && RT.story.mode === 'horror' && !RT.devTeleportEnabled;
  const curUnlocked = (typeof RT.story !== 'undefined' && RT.story.unlockedStage) || 1;
  for (let z = 0; z < ZONES.length; z++) {
    const btn = document.getElementById(`zone-btn-${z}`);
    if (!btn) continue;
    btn.classList.toggle('highlighted', z === activeZoneId);
    const reqStage = MAP_ZONE_REQ_STAGE[z] || 1;
    const locked = horrorLockActive && reqStage > curUnlocked;
    btn.classList.toggle('locked', locked);
    const lockTag = btn.querySelector('.tag-lock');
    if (lockTag) lockTag.textContent = `🔒 Stage ${reqStage}`;
  }
}

let devInspectStageNum: number | null = null;
const DEV_STAGE_KEY_BY_NUM = ['', 'pasar', 'kebun_teh', 'kuburan', 'gardu', 'pabrik', 'menara', 'sekolah'];
const DEV_STAGE_BRANCH_BY_NUM: Record<number, number> = { 1: 3, 2: 9, 3: 5, 4: 4, 5: 6, 6: 7, 7: 8 };
const DEV_STAGE_TITLES: Record<number, string> = {
  1: 'Stage 1: Pasar Malam',
  2: 'Stage 2: Kebun Teh',
  3: 'Stage 3: Kuburan Keramat',
  4: 'Stage 4: Gardu Timur',
  5: 'Stage 5: Pabrik Kayu',
  6: 'Stage 6: Menara Pandang',
  7: 'Stage 7: Sekolah 1938'
};

function syncAfterDevStoryMutation(reloadActiveSector = false) {
  updateStageBarricades();
  syncBiomeTabHighlightUI();
  updateStoryUI();
  if (mapModal && mapModal.classList.contains('open')) drawFullMap();
  if (reloadActiveSector && window.__GAME_SECTOR_SYS) {
    const curSec = window.__GAME_SECTOR_SYS.getActiveSectorKey();
    if (curSec) {
      window.__GAME_SECTOR_SYS.unloadActiveOuterSector();
      window.__GAME_SECTOR_SYS.loadOuterSector(curSec).then(() => {
        updateStageBarricades();
        updateStoryUI();
        RT.needsPausedRender = true;
      });
    }
  }
  RT.needsPausedRender = true;
}

export function devCompleteStepByKey(stageKey: string, stepIdx: number, reloadIfInside = true) {
  if (!RT.devTeleportEnabled || !RT.story) return;
  const s = RT.story;
  if (stageKey === 'pasar') {
    if (stepIdx === 0) s.visitedWarung = true;
    else if (stepIdx === 1) { s.visitedWarung = true; s.stage1KangAsepMet = true; s.stage1HasPanelKeys = true; }
    else if (stepIdx === 2) { s.stage1KangAsepMet = true; s.stage1HasPanelKeys = true; s.stage1PowerMask = 7; s.stage1MarketPowerOn = true; }
    else if (stepIdx === 3) { s.stage1MarketPowerOn = true; s.stage1ReceiptRead = true; }
    else if (stepIdx === 4) { s.hasCrowbar = true; }
    else if (stepIdx === 5) { s.stage1CalendarRead = true; }
    else if (stepIdx >= 6) {
      s.stage1SafeUnlocked = true; s.stage1FrontDoorLocked = false; s.stage1HasPortalKey = true;
      s.unlockedStage = Math.max(s.unlockedStage || 1, 2);
      s.currentStage = Math.max(s.currentStage || 1, 2);
    }
  } else if (stageKey === 'kebun_teh') {
    if (stepIdx === 0) { s.stage1HasPortalKey = true; s.stage1PortalOpened = true; }
    else if (stepIdx === 1) { s.stage1PortalOpened = true; s.stage2WeighNoteRead = true; }
    else if (stepIdx === 2) { s.stage1PortalOpened = true; s.stage2HasValveWheel = true; }
    else if (stepIdx === 3) { s.stage2HasValveWheel = true; s.stage2BoilerValvesMask = 3; s.stage2BoilerDepressurized = true; }
    else if (stepIdx === 4) { s.stage2BoilerDepressurized = true; s.hasCrowbar = true; s.stage1WarehouseOfficePrized = true; }
    else if (stepIdx >= 5) {
      s.stage1WarehouseOfficePrized = true; s.teaWarehouseChecked = true;
      s.unlockedStage = Math.max(s.unlockedStage || 1, 3);
      s.currentStage = Math.max(s.currentStage || 1, 3);
    }
  } else if (stageKey === 'kuburan') {
    if (stepIdx === 0) {
      s.hasChainsaw = true; s.treeCleared = true;
      if (typeof fallenTreeObj !== 'undefined') fallenTreeObj.group.visible = false;
      if (typeof chainsawPickup !== 'undefined') { chainsawPickup.collected = true; chainsawPickup.mesh.visible = false; }
      walkBoxes.forEach((wb) => { if (wb.keyTag === 'fallen-tree-block') wb.enabled = false; });
    } else if (stepIdx === 1) {
      s.treeCleared = true; s.stage3RakaTraceFound = true; s.stage3HasPendopoKey = true;
    } else if (stepIdx === 2) {
      s.treeCleared = true; s.stage3HasPendopoKey = true; s.stage3PendopoRead = true;
    } else if (stepIdx === 3) {
      s.treeCleared = true; s.stage3HasPendopoKey = true; s.stage3PendopoRead = true; s.stage3GravesMask = 7;
    } else if (stepIdx === 4) {
      s.stage3PendopoRead = true; s.stage3GravesMask = 7; s.stage3BruteSpawned = true; s.stage3HasCungkupSeal = true;
    } else {
      s.treeCleared = true; s.stage3RakaTraceFound = true; s.stage3HasPendopoKey = true;
      s.stage3PendopoRead = true; s.stage3GravesMask = 7; s.stage3BruteSpawned = true; s.stage3HasCungkupSeal = true;
      s.cemeterySearched = true;
      s.unlockedStage = Math.max(s.unlockedStage || 1, 4);
      s.currentStage = Math.max(s.currentStage || 1, 4);
    }
  } else if (stageKey === 'gardu') {
    if (stepIdx === 0) {
      s.stage4IntroDone = true; s.stage4ChaseWon = true;
    } else if (stepIdx === 1) {
      s.stage4IntroDone = true; s.stage4ChaseWon = true; s.stage4VillainDefeated = true;
      s.stage4HasWalkie = true; s.hasPistol = true; s.pistolAmmo = Math.max(s.pistolAmmo || 0, 9);
    } else if (stepIdx === 2) {
      s.stage4IntroDone = true; s.stage4ChaseWon = true; s.stage4VillainDefeated = true;
      s.stage4HasWalkie = true; s.hasPistol = true; s.pistolAmmo = Math.max(s.pistolAmmo || 0, 9);
      s.stage4TunnelEscaped = true;
    } else {
      s.stage4IntroDone = true; s.stage4ChaseWon = true; s.stage4VillainDefeated = true;
      s.stage4HasWalkie = true; s.hasPistol = true; s.pistolAmmo = Math.max(s.pistolAmmo || 0, 9);
      s.stage4TunnelEscaped = true; s.stage4CarDisabled = false; s.substationFixed = true;
      s.unlockedStage = Math.max(s.unlockedStage || 1, 5);
      s.currentStage = Math.max(s.currentStage || 1, 5);
    }
  } else if (stageKey === 'pabrik') {
    if (stepIdx === 0) {
      s.hasShovel = true; s.landslideCleared = true;
      if (typeof landslideObj !== 'undefined') landslideObj.group.visible = false;
      if (typeof shovelPickup !== 'undefined') { shovelPickup.collected = true; shovelPickup.mesh.visible = false; }
      walkBoxes.forEach((wb) => { if (wb.keyTag === 'landslide-block') wb.enabled = false; });
    } else if (stepIdx === 1) {
      s.landslideCleared = true; s.stage5RakaTraceFound = true; s.stage5ArmsKey = true;
    } else if (stepIdx === 2) {
      s.stage5ArmsKey = true; s.hasShotgun = true; s.shotgunAmmo = Math.max(s.shotgunAmmo || 0, 6); s.hasFactoryCard = true;
    } else if (stepIdx === 3) {
      s.hasShotgun = true; s.shotgunAmmo = Math.max(s.shotgunAmmo || 0, 6); s.hasFactoryCard = true; s.stage5SawPowerOn = true;
    } else if (stepIdx === 4) {
      s.stage5SawPowerOn = true; s.stage5MandorDefeated = true; s.stage5MandorCodeTaken = true;
    } else {
      s.hasShovel = true; s.landslideCleared = true; s.stage5RakaTraceFound = true; s.stage5ArmsKey = true;
      s.hasShotgun = true; s.shotgunAmmo = Math.max(s.shotgunAmmo || 0, 6); s.hasFactoryCard = true;
      s.stage5SawPowerOn = true; s.stage5MandorDefeated = true; s.stage5MandorCodeTaken = true;
      s.factoryArchiveOpened = true;
      s.unlockedStage = Math.max(s.unlockedStage || 1, 6);
      s.currentStage = Math.max(s.currentStage || 1, 6);
    }
  } else if (stageKey === 'menara') {
    if (stepIdx === 0) s.stage6PosRead = true;
    else if (stepIdx === 1) { s.stage6PosRead = true; s.hasTowerFuse = true; }
    else if (stepIdx === 2) { s.stage6PosRead = true; s.hasTowerFuse = true; s.stage6PumpStarted = true; }
    else if (stepIdx === 3) { s.stage6PosRead = true; s.hasTowerFuse = true; s.stage6PumpStarted = true; s.stage6ValveKeyTaken = true; }
    else {
      s.stage6PosRead = true; s.hasTowerFuse = true; s.stage6PumpStarted = true; s.stage6ValveKeyTaken = true;
      s.towerBeaconLit = true; s.hasSchoolKey = true;
      s.unlockedStage = Math.max(s.unlockedStage || 1, 7);
      s.currentStage = Math.max(s.currentStage || 1, 7);
    }
  } else if (stageKey === 'sekolah') {
    if (stepIdx === 0) s.hasSchoolKey = true;
    else if (stepIdx === 1) { s.hasSchoolKey = true; s.schoolArchiveRead = true; }
    else if (stepIdx === 2) {
      s.hasSchoolKey = true; s.schoolArchiveRead = true;
      s.stage7LabSealTaken = true; s.stage7LibraryKeyTaken = true;
    } else if (stepIdx === 3) {
      s.hasSchoolKey = true; s.schoolArchiveRead = true;
      s.stage7LabSealTaken = true; s.stage7LibraryKeyTaken = true;
      s.stage7CellKeyTaken = true; s.stage7ChaserDefeated = true; s.stage7RakaRescued = true;
    } else {
      s.hasSchoolKey = true; s.schoolArchiveRead = true;
      s.stage7LabSealTaken = true; s.stage7LibraryKeyTaken = true;
      s.stage7CellKeyTaken = true; s.stage7ChaserDefeated = true; s.stage7RakaRescued = true;
      document.getElementById('mission-modal')?.classList.remove('open');
      triggerEnding();
      return;
    }
  }
  const activeKeyNow = window.__GAME_SECTOR_SYS ? window.__GAME_SECTOR_SYS.getActiveSectorKey() : null;
  syncAfterDevStoryMutation(reloadIfInside && activeKeyNow === stageKey);
}

export function devCompleteStage(stageNum: number, reloadIfInside = true) {
  if (!RT.devTeleportEnabled || !RT.story) return;
  const s = RT.story;
  if (stageNum === 1) {
    s.visitedWarung = true; s.stage1KangAsepMet = true; s.stage1HasPanelKeys = true;
    s.stage1PowerMask = 7; s.stage1MarketPowerOn = true; s.stage1ReceiptRead = true;
    s.hasCrowbar = true; s.stage1CalendarRead = true; s.stage1SafeUnlocked = true;
    s.stage1FrontDoorLocked = false; s.stage1HasPortalKey = true;
    s.unlockedStage = Math.max(s.unlockedStage || 1, 2);
  } else if (stageNum === 2) {
    s.stage1HasPortalKey = true; s.stage1PortalOpened = true; s.stage2WeighNoteRead = true;
    s.stage2HasValveWheel = true; s.stage2BoilerValvesMask = 3; s.stage2BoilerDepressurized = true;
    s.hasCrowbar = true; s.stage1WarehouseOfficePrized = true; s.teaWarehouseChecked = true;
    s.unlockedStage = Math.max(s.unlockedStage || 1, 3);
  } else if (stageNum === 3) {
    s.hasChainsaw = true; s.treeCleared = true;
    if (typeof fallenTreeObj !== 'undefined') fallenTreeObj.group.visible = false;
    if (typeof chainsawPickup !== 'undefined') { chainsawPickup.collected = true; chainsawPickup.mesh.visible = false; }
    walkBoxes.forEach((wb) => { if (wb.keyTag === 'fallen-tree-block') wb.enabled = false; });
    s.stage3RakaTraceFound = true; s.stage3HasPendopoKey = true; s.stage3PendopoRead = true;
    s.stage3GravesMask = 7; s.stage3BruteSpawned = true; s.stage3HasCungkupSeal = true;
    s.cemeterySearched = true;
    s.unlockedStage = Math.max(s.unlockedStage || 1, 4);
  } else if (stageNum === 4) {
    s.stage4IntroDone = true; s.stage4ChaseWon = true; s.stage4VillainDefeated = true;
    s.stage4HasWalkie = true; s.hasPistol = true; s.pistolAmmo = Math.max(s.pistolAmmo || 0, 9);
    s.stage4TunnelEscaped = true; s.stage4CarDisabled = false; s.substationFixed = true;
    s.unlockedStage = Math.max(s.unlockedStage || 1, 5);
  } else if (stageNum === 5) {
    s.hasShovel = true; s.landslideCleared = true;
    if (typeof landslideObj !== 'undefined') landslideObj.group.visible = false;
    if (typeof shovelPickup !== 'undefined') { shovelPickup.collected = true; shovelPickup.mesh.visible = false; }
    walkBoxes.forEach((wb) => { if (wb.keyTag === 'landslide-block') wb.enabled = false; });
    s.stage5RakaTraceFound = true; s.stage5ArmsKey = true;
    s.hasShotgun = true; s.shotgunAmmo = Math.max(s.shotgunAmmo || 0, 6);
    s.hasFactoryCard = true; s.stage5SawPowerOn = true;
    s.stage5MandorDefeated = true; s.stage5MandorCodeTaken = true;
    s.factoryArchiveOpened = true;
    s.unlockedStage = Math.max(s.unlockedStage || 1, 6);
  } else if (stageNum === 6) {
    s.stage6PosRead = true; s.hasTowerFuse = true; s.stage6PumpStarted = true;
    s.stage6ValveKeyTaken = true; s.towerBeaconLit = true; s.hasSchoolKey = true;
    s.unlockedStage = Math.max(s.unlockedStage || 1, 7);
  } else if (stageNum === 7) {
    s.stage7WoonhuisSuppliesTaken = true;
    s.hasSchoolKey = true; s.schoolArchiveRead = true;
    s.stage7LabSealTaken = true; s.stage7LibraryKeyTaken = true;
    s.stage7CellKeyTaken = true; s.stage7ChaserDefeated = true;
    s.stage7RakaRescued = true;
    s.unlockedStage = 7;
  }
  const activeKeyNow = window.__GAME_SECTOR_SYS ? window.__GAME_SECTOR_SYS.getActiveSectorKey() : null;
  syncAfterDevStoryMutation(reloadIfInside && activeKeyNow === DEV_STAGE_KEY_BY_NUM[stageNum]);
}

export function devSelectOrUnlockStage(targetStage: number, shouldTeleport = true) {
  if (!RT.devTeleportEnabled || !RT.story) return;
  const clamped = Math.max(1, Math.min(7, targetStage));
  for (let i = 1; i < clamped; i++) devCompleteStage(i, false);
  RT.story.unlockedStage = Math.max(RT.story.unlockedStage || 1, clamped);
  RT.story.currentStage = clamped;
  devInspectStageNum = clamped;
  syncAfterDevStoryMutation(false);
  RT.sound?.playUnlock?.();

  if (shouldTeleport) {
    if (RT.player.onFoot) enterCarFromFoot();
    document.getElementById('mission-modal')?.classList.remove('open');
    toggleModeModal(false);
    toggleFullMap(false);
    const bid = DEV_STAGE_BRANCH_BY_NUM[clamped];
    const br = BRANCH_ROADS[bid];
    if (br && br.frames && br.frames.length > 0) {
      const f = br.frames[Math.floor(0.14 * (br.frames.length - 1))];
      teleportToRoadFrame(f, DEV_STAGE_TITLES[clamped] || `Stage ${clamped}`);
    }
    showToast(`🛠️ Stage ${clamped} dibuka & teleport ke pintu masuk!`);
  } else {
    showToast(`🔓 Stage 1–${clamped} dibuka! Silakan lanjut atau selesaikan misi.`);
  }
}

export function devUnlockAllStages() {
  if (!RT.devTeleportEnabled || !RT.story) return;
  for (let i = 1; i <= 7; i++) devCompleteStage(i, false);
  RT.story.unlockedStage = 7;
  RT.story.currentStage = 7;
  devInspectStageNum = 7;
  syncAfterDevStoryMutation(true);
  RT.sound?.playCheckpointChime?.();
  showToast('🔓 Mode Dev: Semua Stage (1–7), Misi & Peralatan dibuka!');
}

export function setDevTeleportEnabled(enabled) {
  RT.devTeleportEnabled = !!enabled;
  document.body.classList.toggle('dev-mode-on', RT.devTeleportEnabled);
  if (!RT.devTeleportEnabled) {
    mapHoverFrame = null;
    RT.devManualTimeOverride = false;
    devInspectStageNum = null;
  }
  const btnTimeEl = document.getElementById('btn-time');
  if (btnTimeEl) btnTimeEl.style.display = RT.devTeleportEnabled ? '' : 'none';
  const devTimeEl = document.getElementById('dev-time-controls');
  if (devTimeEl) devTimeEl.style.display = RT.devTeleportEnabled ? 'block' : 'none';
  const modeBadgeEl = document.getElementById('mode-modal-badge');
  if (modeBadgeEl) modeBadgeEl.textContent = RT.devTeleportEnabled ? 'Pengaturan & Mode (Dev)' : 'Pengaturan Permainan';
  const modeTitleEl = document.getElementById('mode-modal-title');
  if (modeTitleEl) modeTitleEl.textContent = RT.devTeleportEnabled ? 'Grafik, Kemudi, Waktu & Fitur Dev' : 'Grafik, Kontrol, Sensitivitas & Audio';
  fullCanvas.style.cursor = RT.devTeleportEnabled ? 'crosshair' : 'default';
  miniCanvas.style.cursor = RT.devTeleportEnabled ? 'crosshair' : 'pointer';
  const tipEl = document.getElementById('minimap-tip');
  if (tipEl) tipEl.textContent = RT.devTeleportEnabled ? '🛠️ Mode Dev: Klik rute untuk pindah' : 'Klik peta / Tab untuk perbesar';
  const mHint = document.getElementById('map-dev-hint');
  if (mHint) {
    mHint.textContent = RT.devTeleportEnabled
      ? '🛠️ Mode Developer aktif: klik tab bioma untuk menyorot di peta, tombol Teleport untuk pindah, atau klik langsung di rute.'
      : 'Klik tab bioma di bawah untuk menyorot posisinya di peta (klik lagi untuk matikan sorotan). Panah cyan-emas = Posisi Kamu.';
    mHint.style.color = RT.devTeleportEnabled ? '#fde68a' : '#a3b5aa';
  }
  updateStoryUI();
  if (mapModal.classList.contains('open')) drawFullMap();
}

export const zoneListEl = document.getElementById('zone-list');
ZONES.forEach((zn) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'zone-btn'; btn.id = `zone-btn-${zn.id}`;
  btn.style.setProperty('--zone-color', zn.color);
  btn.innerHTML = `<div class="zone-btn-head"><strong style="color:${zn.color}">${zn.name}</strong><div class="zone-pill-row"><span class="zone-mini-tag tag-lock">🔒 Terkunci</span><span class="zone-mini-tag tag-pos">Lokasi</span><span class="zone-mini-tag tag-hl">Disorot</span></div></div><span class="zone-desc">${zn.desc}</span><span class="zone-tp-btn">⚡ Pindah ke Bioma</span>`;
  const tpBtn = btn.querySelector('.zone-tp-btn');
  if (tpBtn) {
    tpBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (!RT.devTeleportEnabled) return;
      teleportToRouteT(zn.spawnT, zn.name);
      toggleFullMap(false);
    });
  }
  btn.addEventListener('click', () => {
    selectedBiomeId = selectedBiomeId === zn.id ? null : zn.id;
    syncBiomeTabHighlightUI();
    if (mapModal.classList.contains('open')) drawFullMap();
  });
  btn.addEventListener('mouseenter', () => {
    hoveredBiomeId = zn.id;
    syncBiomeTabHighlightUI();
    if (mapModal.classList.contains('open')) drawFullMap();
  });
  btn.addEventListener('mouseleave', () => {
    hoveredBiomeId = null;
    syncBiomeTabHighlightUI();
    if (mapModal.classList.contains('open')) drawFullMap();
  });
  zoneListEl.appendChild(btn);
});

fullCanvas.style.cursor = 'grab';
fullCanvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const rect = fullCanvas.getBoundingClientRect();
  const cx = ((e.clientX - rect.left) / (rect.width || fullCanvas.width)) * fullCanvas.width;
  const cy = ((e.clientY - rect.top) / (rect.height || fullCanvas.height)) * fullCanvas.height;
  const vpOld = getMapViewport(fullCanvas.width, fullCanvas.height, FULL_MAP_PAD, true);
  const wx = (cx - vpOld.ox) / vpOld.scale;
  const wz = (cy - vpOld.oy) / vpOld.scale;
  const factor = e.deltaY < 0 ? 1.20 : 1 / 1.20;
  mapZoom = Math.max(0.85, Math.min(5.5, mapZoom * factor));
  const vpNew = getMapViewport(fullCanvas.width, fullCanvas.height, FULL_MAP_PAD, true);
  const newWxCenter = wx - (cx - fullCanvas.width * 0.5) / vpNew.scale;
  const newWzCenter = wz - (cy - fullCanvas.height * 0.5) / vpNew.scale;
  mapPanX = Math.max(-1200, Math.min(1200, newWxCenter - WORLD_CX));
  mapPanZ = Math.max(-1200, Math.min(1200, newWzCenter - WORLD_CZ));
  updateMapZoomBadge();
  if (mapModal.classList.contains('open')) drawFullMap();
}, { passive: false });
fullCanvas.addEventListener('dblclick', (e) => {
  const rect = fullCanvas.getBoundingClientRect();
  const cx = ((e.clientX - rect.left) / (rect.width || fullCanvas.width)) * fullCanvas.width;
  const cy = ((e.clientY - rect.top) / (rect.height || fullCanvas.height)) * fullCanvas.height;
  const vpOld = getMapViewport(fullCanvas.width, fullCanvas.height, FULL_MAP_PAD, true);
  mapPanX = Math.max(-1200, Math.min(1200, (cx - vpOld.ox) / vpOld.scale - WORLD_CX));
  mapPanZ = Math.max(-1200, Math.min(1200, (cy - vpOld.oy) / vpOld.scale - WORLD_CZ));
  mapZoom = Math.min(5.5, Math.max(2.0, mapZoom * 1.45));
  updateMapZoomBadge();
  if (mapModal.classList.contains('open')) drawFullMap();
});
fullCanvas.addEventListener('mousedown', (e) => {
  isDraggingMap = true; mapDragMoved = false;
  mapDragStartX = e.clientX; mapDragStartY = e.clientY;
  fullCanvas.style.cursor = 'grabbing';
});
window.addEventListener('mousemove', (e) => {
  if (!isDraggingMap) return;
  const dx = e.clientX - mapDragStartX, dy = e.clientY - mapDragStartY;
  if (Math.hypot(dx, dy) > 4) mapDragMoved = true;
  mapDragStartX = e.clientX; mapDragStartY = e.clientY;
  const rect = fullCanvas.getBoundingClientRect();
  const vp = getMapViewport(fullCanvas.width, fullCanvas.height, FULL_MAP_PAD, true);
  const pxToCanvas = fullCanvas.width / (rect.width || fullCanvas.width);
  mapPanX = Math.max(-1200, Math.min(1200, mapPanX - (dx * pxToCanvas) / vp.scale));
  mapPanZ = Math.max(-1200, Math.min(1200, mapPanZ - (dy * pxToCanvas) / vp.scale));
  if (mapModal.classList.contains('open')) drawFullMap();
});
window.addEventListener('mouseup', () => {
  if (isDraggingMap) {
    isDraggingMap = false;
    fullCanvas.style.cursor = RT.devTeleportEnabled ? 'crosshair' : 'grab';
  }
});

// Touch Pan (1 finger) & Pinch-to-Zoom (2 fingers) + Double-Tap Zoom on Mobile Map
let mapTouchMode = 'none';
let mapTouchLastX = 0;
let mapTouchLastY = 0;
let mapPinchLastDist = 0;
let mapPinchLastMidX = 0;
let mapPinchLastMidY = 0;
let mapLastTapAt = 0;
let mapTouchMoved = false;

fullCanvas.addEventListener('touchstart', (e) => {
  if (!e.touches || e.touches.length === 0) return;
  e.preventDefault();
  mapTouchMoved = false;
  if (e.touches.length === 1) {
    mapTouchMode = 'pan';
    mapTouchLastX = e.touches[0].clientX;
    mapTouchLastY = e.touches[0].clientY;
  } else {
    mapTouchMode = 'pinch';
    const t0 = e.touches[0], t1 = e.touches[1];
    mapPinchLastDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY) || 1;
    mapPinchLastMidX = (t0.clientX + t1.clientX) * 0.5;
    mapPinchLastMidY = (t0.clientY + t1.clientY) * 0.5;
  }
}, { passive: false });

fullCanvas.addEventListener('touchmove', (e) => {
  if (!e.touches || e.touches.length === 0) return;
  e.preventDefault();
  const rect = fullCanvas.getBoundingClientRect();
  const pxToCanvas = fullCanvas.width / (rect.width || fullCanvas.width);
  if (e.touches.length === 1 && mapTouchMode === 'pan') {
    const dx = e.touches[0].clientX - mapTouchLastX;
    const dy = e.touches[0].clientY - mapTouchLastY;
    if (Math.hypot(dx, dy) > 4) mapTouchMoved = true;
    mapTouchLastX = e.touches[0].clientX;
    mapTouchLastY = e.touches[0].clientY;
    const vp = getMapViewport(fullCanvas.width, fullCanvas.height, FULL_MAP_PAD, true);
    mapPanX = Math.max(-1200, Math.min(1200, mapPanX - (dx * pxToCanvas) / vp.scale));
    mapPanZ = Math.max(-1200, Math.min(1200, mapPanZ - (dy * pxToCanvas) / vp.scale));
    if (mapModal.classList.contains('open')) drawFullMap();
  } else if (e.touches.length >= 2) {
    mapTouchMode = 'pinch';
    mapTouchMoved = true;
    const t0 = e.touches[0], t1 = e.touches[1];
    const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY) || 1;
    const midX = (t0.clientX + t1.clientX) * 0.5;
    const midY = (t0.clientY + t1.clientY) * 0.5;
    const cx = ((midX - rect.left) / (rect.width || fullCanvas.width)) * fullCanvas.width;
    const cy = ((midY - rect.top) / (rect.height || fullCanvas.height)) * fullCanvas.height;
    const vpOld = getMapViewport(fullCanvas.width, fullCanvas.height, FULL_MAP_PAD, true);
    const wx = (cx - vpOld.ox) / vpOld.scale;
    const wz = (cy - vpOld.oy) / vpOld.scale;
    if (mapPinchLastDist > 0) {
      const factor = dist / mapPinchLastDist;
      mapZoom = Math.max(0.85, Math.min(5.5, mapZoom * factor));
    }
    const vpNew = getMapViewport(fullCanvas.width, fullCanvas.height, FULL_MAP_PAD, true);
    const panDx = midX - mapPinchLastMidX;
    const panDy = midY - mapPinchLastMidY;
    const newWxCenter = wx - (cx - fullCanvas.width * 0.5) / vpNew.scale - (panDx * pxToCanvas) / vpNew.scale;
    const newWzCenter = wz - (cy - fullCanvas.height * 0.5) / vpNew.scale - (panDy * pxToCanvas) / vpNew.scale;
    mapPanX = Math.max(-1200, Math.min(1200, newWxCenter - WORLD_CX));
    mapPanZ = Math.max(-1200, Math.min(1200, newWzCenter - WORLD_CZ));
    mapPinchLastDist = dist;
    mapPinchLastMidX = midX;
    mapPinchLastMidY = midY;
    updateMapZoomBadge();
    if (mapModal.classList.contains('open')) drawFullMap();
  }
}, { passive: false });

fullCanvas.addEventListener('touchend', (e) => {
  if (e.touches && e.touches.length === 1) {
    mapTouchMode = 'pan';
    mapTouchLastX = e.touches[0].clientX;
    mapTouchLastY = e.touches[0].clientY;
    return;
  }
  if (!e.touches || e.touches.length === 0) {
    if (!mapTouchMoved && e.changedTouches && e.changedTouches.length === 1) {
      const now = performance.now();
      if (now - mapLastTapAt < 290) {
        const t = e.changedTouches[0];
        const rect = fullCanvas.getBoundingClientRect();
        const cx = ((t.clientX - rect.left) / (rect.width || fullCanvas.width)) * fullCanvas.width;
        const cy = ((t.clientY - rect.top) / (rect.height || fullCanvas.height)) * fullCanvas.height;
        const vpOld = getMapViewport(fullCanvas.width, fullCanvas.height, FULL_MAP_PAD, true);
        mapPanX = Math.max(-1200, Math.min(1200, (cx - vpOld.ox) / vpOld.scale - WORLD_CX));
        mapPanZ = Math.max(-1200, Math.min(1200, (cy - vpOld.oy) / vpOld.scale - WORLD_CZ));
        mapZoom = mapZoom > 3.2 ? DEFAULT_FULL_MAP_ZOOM : Math.min(5.5, Math.max(2.0, mapZoom * 1.65));
        updateMapZoomBadge();
        if (mapModal.classList.contains('open')) drawFullMap();
        mapLastTapAt = 0;
      } else {
        mapLastTapAt = now;
      }
    }
    mapTouchMode = 'none';
    mapPinchLastDist = 0;
  }
}, { passive: false });
document.getElementById('btn-map-zoom-in').addEventListener('click', () => {
  mapZoom = Math.min(5.5, mapZoom * 1.28); updateMapZoomBadge(); if (mapModal.classList.contains('open')) drawFullMap();
});
document.getElementById('btn-map-zoom-out').addEventListener('click', () => {
  mapZoom = Math.max(0.85, mapZoom / 1.28); updateMapZoomBadge(); if (mapModal.classList.contains('open')) drawFullMap();
});
document.getElementById('btn-map-zoom-reset').addEventListener('click', () => {
  mapZoom = DEFAULT_FULL_MAP_ZOOM; mapPanX = 0; mapPanZ = 0; updateMapZoomBadge(); if (mapModal.classList.contains('open')) drawFullMap();
});
fullCanvas.addEventListener('mousemove', (e) => {
  if (!RT.devTeleportEnabled || isDraggingMap) return;
  mapHoverFrame = getMapHoverFrameFromEvent(fullCanvas, FULL_MAP_PAD, e);
  if (mapModal.classList.contains('open')) drawFullMap();
});
fullCanvas.addEventListener('mouseleave', () => {
  mapHoverFrame = null;
  if (mapModal.classList.contains('open')) drawFullMap();
});
fullCanvas.addEventListener('click', (e) => {
  if (mapDragMoved || !RT.devTeleportEnabled) return;
  const target = getMapHoverFrameFromEvent(fullCanvas, FULL_MAP_PAD, e);
  if (target) {
    teleportToRoadFrame(target, target.isBranch ? target.branchName : getZoneAtT(target.t).name);
    toggleFullMap(false);
  }
});

miniCanvas.addEventListener('click', (e) => {
  e.stopPropagation();
  if (!RT.devTeleportEnabled) {
    if (RT.gameStarted) toggleFullMap(true);
    return;
  }
  const target = getMapHoverFrameFromEvent(miniCanvas, 16, e);
  if (target) {
    if (!RT.gameStarted) startOrResumeGame();
    teleportToRoadFrame(target, target.isBranch ? target.branchName : getZoneAtT(target.t).name);
  }
});

export const modeModal = document.getElementById('mode-modal');
RT.rotateHintDismissed = false;

RT.story = {
  mode: 'horror',
  fuel: 100,
  sanity: 100,
  visitedWarung: false,
  metElder: false,
  treeInspected: false,
  hasChainsaw: false,
  treeCleared: false,
  landslideInspected: false,
  hasShovel: false,
  landslideCleared: false,
  clockMinutes: 20 * 60 + 45,
  weatherMode: 'fog',
  weatherTimer: 120,
  lastEnvPhase: -1,
  cluesFound: 0,
  loreIdx: 0,
  ghostEncounters: 0,
  caughtCount: 0,
  totalSeconds: 0,
  finished: false,
  prologuePlayed: false,
  lowFuelWarned: false,
  emptyFuelWarned: false,
  flickerTimer: 0,
  heartbeatTimer: 0,
  nearWarung: false,
  nearExploreId: null,
  hasTowerFuse: false,
  towerBeaconLit: false,
  hasFactoryCard: false,
  factoryArchiveOpened: false,
  teaWarehouseChecked: false,
  cemeterySearched: false,
  substationFixed: false,
  hasSchoolKey: false,
  schoolArchiveRead: false,
  currentStage: 1,
  unlockedStage: 1,
  hp: 100,
  bandages: 0,
  hasCrowbar: false,
  hasCameraRaka: false,
  activeGear: 'flashlight',
  stage1KangAsepMet: false,
  stage1HasPanelKeys: false,
  stage1MandorCode: '1827',
  stage1ReceiptRead: false,
  stage1CalendarRead: false,
  stage1SafeUnlocked: false,
  stage1HasPortalKey: false,
  stage1PortalOpened: false,
  stage1WarehouseOfficePrized: false,
  stage2WeighNoteRead: false,
  stage2HasValveWheel: false,
  stage2BoilerValvesMask: 0,
  stage2BoilerDepressurized: false,
  stage2RakaTraceFound: false,
  stage3RakaTraceFound: false,
  stage3MedkitTaken: false,
  stage3HasPendopoKey: false,
  stage3PendopoRead: false,
  stage3GravesMask: 0,
  stage3BruteSpawned: false,
  stage3HasCungkupSeal: false,
  hasPistol: false,
  pistolAmmo: 0,
  hasShotgun: false,
  shotgunAmmo: 0,
  stage4IntroDone: false,
  stage4ChaseWon: false,
  stage4VillainDefeated: false,
  stage4HasWalkie: false,
  stage4TunnelEscaped: false,
  stage4WindshieldCracked: false,
  stage4CarDisabled: false,
  stage5RakaTraceFound: false,
  stage5ArmsKey: false,
  stage5SawPowerOn: false,
  stage5MandorDefeated: false,
  stage5MandorCodeTaken: false,
  stage6PosRead: false,
  stage6PumpStarted: false,
  stage6ValveKeyTaken: false,
  stage7WoonhuisSuppliesTaken: false,
  stage7LabSealTaken: false,
  stage7LibraryKeyTaken: false,
  stage7CellKeyTaken: false,
  stage7ChaserDefeated: false,
  stage7RakaRescued: false,
  sompralCount: 0,
  stage1PowerMask: 0,
  stage1MarketPowerOn: false,
  stage1MandorPhotoFound: false,
  stage1FrontDoorLocked: false,
  stage1CarTwistShown: false,
  collectedDocs: []
};

export const puzzleModal = document.getElementById('puzzle-modal');
export const docModal = document.getElementById('doc-modal');
export const inventoryModal = document.getElementById('inventory-modal');
let _activeDocOnClose = null;
let _activeInvTab = 'items';

function escapeDocHtml(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function saveDocToInventory(doc) {
  if (!doc || !doc.id || !RT.story) return;
  if (!Array.isArray(RT.story.collectedDocs)) RT.story.collectedDocs = [];
  const entry = {
    id: doc.id,
    title: doc.title,
    source: doc.source || 'Temuan Lapangan',
    style: doc.style === 'handwritten' ? 'handwritten' : 'printed',
    header: doc.header || doc.title,
    subHeader: doc.subHeader || '',
    lines: Array.isArray(doc.lines) ? doc.lines.slice() : [],
    stamp: doc.stamp || '',
    footerNote: doc.footerNote || ''
  };
  const idx = RT.story.collectedDocs.findIndex((d) => d.id === entry.id);
  if (idx >= 0) RT.story.collectedDocs[idx] = entry;
  else RT.story.collectedDocs.push(entry);
}

export function closeDocumentModal() {
  if (docModal) docModal.classList.remove('open');
  if (RT.docInspect) RT.docInspect.active = false;
  const cb = _activeDocOnClose;
  _activeDocOnClose = null;
  updatePauseState();
  checkOrientationHint();
  RT.needsPausedRender = true;
  if (cb) cb();
}

export function openDocumentModal(opts) {
  if (!opts) return;
  saveDocToInventory(opts);
  if (!docModal) {
    if (opts.onAfterClose) opts.onAfterClose();
    return;
  }
  const sheetEl = document.getElementById('doc-sheet');
  const pillEl = document.getElementById('doc-type-pill');
  const hdrEl = document.getElementById('doc-header');
  const subEl = document.getElementById('doc-subheader');
  const bodyEl = document.getElementById('doc-body');
  const stampEl = document.getElementById('doc-stamp');
  const footEl = document.getElementById('doc-footer-note');
  const isHand = opts.style === 'handwritten';
  if (sheetEl) sheetEl.className = `doc-sheet ${isHand ? 'handwritten' : 'printed'}`;
  if (pillEl) pillEl.textContent = isHand ? '✍️ CATATAN TULISAN TANGAN' : '🖨️ DOKUMEN CETAK / PRINT';
  if (hdrEl) hdrEl.textContent = opts.header || opts.title || 'DOKUMEN';
  if (subEl) {
    subEl.textContent = opts.subHeader || '';
    subEl.style.display = opts.subHeader ? 'block' : 'none';
  }
  if (bodyEl) {
    const html = (opts.lines || []).map((ln) =>
      escapeDocHtml(ln).replace(/\[\[([^\]]+)\]\]/g, '<span class="doc-hl-digit">$1</span>')
    ).join('\n');
    bodyEl.innerHTML = html;
  }
  if (stampEl) {
    stampEl.textContent = opts.stamp || '';
    stampEl.style.display = opts.stamp ? 'block' : 'none';
  }
  if (footEl) {
    footEl.textContent = opts.footerNote || '';
    footEl.style.display = opts.footerNote ? 'block' : 'none';
  }
  _activeDocOnClose = typeof opts.onAfterClose === 'function' ? opts.onAfterClose : null;
  if (RT.docInspect) {
    RT.docInspect.active = true;
    RT.docInspect.targetX = typeof opts.targetX === 'number' ? opts.targetX : null;
    RT.docInspect.targetY = typeof opts.targetY === 'number' ? opts.targetY : null;
    RT.docInspect.targetZ = typeof opts.targetZ === 'number' ? opts.targetZ : null;
  }
  if (inventoryModal) inventoryModal.classList.remove('open');
  docModal.classList.add('open');
  updatePauseState();
  checkOrientationHint();
  RT.needsPausedRender = true;
  updateStoryUI();
}

export function renderInventoryContent() {
  const wrap = document.getElementById('inv-content');
  const tItems = document.getElementById('inv-tab-items');
  const tDocs = document.getElementById('inv-tab-docs');
  if (tItems) tItems.classList.toggle('active', _activeInvTab === 'items');
  if (tDocs) tDocs.classList.toggle('active', _activeInvTab === 'docs');
  if (!wrap || !RT.story) return;

  if (_activeInvTab === 'docs') {
    const docs = Array.isArray(RT.story.collectedDocs) ? RT.story.collectedDocs : [];
    if (docs.length === 0) {
      wrap.innerHTML = '<div class="inv-card" style="grid-column:1/-1;text-align:center;"><div class="inv-card-title">Belum ada berkas atau nota</div><div class="inv-card-desc">Baca nota, kalender, surat jalan, atau buku catatan di lokasi misi agar tersimpan di sini.</div></div>';
      return;
    }
    wrap.innerHTML = '';
    docs.forEach((d) => {
      const card = document.createElement('div');
      card.className = 'inv-card';
      const typeTag = d.style === 'handwritten' ? '✍️ Tulisan Tangan' : '🖨️ Cetakan / Print';
      card.innerHTML = `<div class="inv-card-title">${escapeDocHtml(d.title)}</div><div class="inv-card-meta">${typeTag} • ${escapeDocHtml(d.source)}</div><div class="inv-card-desc">${escapeDocHtml((d.lines || [])[0] || '').replace(/\[\[|\]\]/g, '')}</div>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'inv-card-btn';
      btn.textContent = '📖 Baca Kertas';
      btn.addEventListener('click', () => openDocumentModal(d));
      card.appendChild(btn);
      wrap.appendChild(card);
    });
    return;
  }

  const items = [];
  items.push({ title: '🔦 Senter Saku', meta: 'Perlengkapan Utama', desc: 'Sumber cahaya utama saat menyusuri bangunan gelap. Tekan [L] untuk menyalakan/mematikan.' });
  if (RT.story.bandages > 0) {
    items.push({
      title: `🩹 Perban P3K (×${RT.story.bandages})`,
      meta: 'Medis',
      desc: 'Memulihkan +35 HP ketahanan fisik saat terluka.',
      actionLabel: (RT.story.hp ?? 100) < 100 ? '🩹 Pakai (+35 HP)' : null,
      onAction: () => {
        if (RT.story.bandages <= 0 || (RT.story.hp ?? 100) >= 100) return;
        RT.story.bandages -= 1;
        RT.story.hp = Math.min(100, (RT.story.hp ?? 100) + 35);
        RT.sound.playUnlock();
        showToast(`🩹 Perban dipakai! HP pulih menjadi ${Math.round(RT.story.hp)}%`);
        updateStoryUI();
        renderInventoryContent();
      }
    });
  }
  if (RT.story.stage1HasPanelKeys) items.push({ title: '🔑 Kunci Rumah Panel Pasar', meta: 'Kunci • Pasar Malam', desc: 'Membuka pintu gembok Rumah Indische, Kios Pak Wira, dan Ruang Genset Bianglala.' });
  if (RT.story.hasCrowbar) items.push({ title: '🧰 Linggis Besi', meta: 'Alat • Stage 1–2', desc: 'Untuk mencongkel pintu kayu berpaku rapat di Gudang Kebun Teh.' });
  if (RT.story.stage1HasPortalKey) items.push({ title: '🔑 Kunci Portal Kebun Teh', meta: RT.story.stage1PortalOpened ? 'Terpakai ✓' : 'Kunci Sektor', desc: 'Membuka gembok rantai portal besi Perkebunan Teh Atas (Stage 2).' });
  if (RT.story.stage2HasValveWheel) items.push({ title: '⚙️ Katup Roda Besi Boiler', meta: RT.story.stage2BoilerDepressurized ? 'Terpasang ✓' : 'Alat • Stage 2', desc: 'Dipasang pada Mesin Ketel Uap Gudang Teh untuk memutus semburan uap panas.' });
  if (RT.story.stage2RakaTraceFound) items.push({ title: '⌚ Jam Tangan Retak Raka', meta: 'Jejak Raka • Stage 2', desc: 'Tali kulitnya putus di lantai Gudang Pengeringan Teh — bukti Raka sempat dibawa ke sini.' });
  if (RT.story.hasChainsaw) items.push({ title: '🪚 Gergaji Mesin', meta: RT.story.treeCleared ? 'Senjata Berat [3]' : 'Alat Berat [3]', desc: 'Memotong batang pohon tumbang Lembah Timur & ditebaskan ke mutan (tekan [3] saat jalan kaki).' });
  if (RT.story.stage3RakaTraceFound) items.push({ title: '🪪 Dompet & Foto Raka', meta: 'Jejak Raka • Stage 3', desc: 'Tercecer di teras Rumah Batu Dusun Kosong — berisi sobekan catatan menuju Pendopo Juru Kunci.' });
  if (RT.story.stage3HasPendopoKey) items.push({ title: '🔑 Kunci Pendopo Juru Kunci', meta: RT.story.stage3PendopoRead ? 'Terpakai ✓' : 'Kunci • Kuburan', desc: 'Membuka kotak Buku Daftar Nisan di Pendopo Juru Kunci Kompleks Makam Keramat.' });
  if (RT.story.stage3HasCungkupSeal) items.push({ title: '🗝️ Segel Besi Cungkup Makam', meta: RT.story.cemeterySearched ? 'Terpakai ✓' : 'Segel • Kuburan', desc: 'Direbut dari Jagal Tanah Asimetris untuk membuka kotak besi di bawah Cungkup Makam Agung.' });
  if (RT.story.cemeterySearched) items.push({ title: '🔑 Kunci Gerbang Gardu Timur', meta: RT.story.substationFixed ? 'Terpakai ✓' : 'Kunci Sektor 4', desc: 'Didapat dari Cungkup Agung untuk mengakses Terowongan & Gardu Listrik Timur (Stage 4).' });
  if (RT.story.hasPistol) items.push({ title: `🔫 Pistol [4] (${RT.story.pistolAmmo ?? 0} Peluru)`, meta: 'Senjata Api • Stage 4', desc: 'Direbut dari Penjahat Terowongan. Efektif menembak Mutan Korslet dari jarak aman saat mode Overcharge.' });
  if (RT.story.stage4HasWalkie) items.push({ title: '📻 Walkie-Talkie Penjahat', meta: 'Jejak Raka • Stage 4', desc: 'Menangkap transmisi terakhir bahwa Raka dibawa ke Pabrik Kayu Tua 1928 (Stage 5).' });
  if (RT.story.hasShotgun) items.push({ title: `💥 Shotgun [5] (${RT.story.shotgunAmmo ?? 0} Shell)`, meta: 'Senjata Berat • Stage 5', desc: 'Ditemukan di Depot Gudang Senjata Pabrik. Semburan peluru jarak dekat berdaya hancur & knockback tinggi.' });
  if (RT.story.stage5RakaTraceFound) items.push({ title: '📸 Tas Kamera Sobek Raka', meta: 'Jejak Raka • Stage 5', desc: 'Terjatuh dekat rel lori depan Pabrik Tua 1928 bersama noda serbuk kayu berdarah.' });
  if (RT.story.stage5ArmsKey) items.push({ title: '🔑 Kunci Gudang Senjata Pabrik', meta: RT.story.hasShotgun ? 'Terpakai ✓' : 'Kunci • Loji 1928', desc: 'Membuka loker senjata di Depot Kontainer Utara Pabrik Kayu.' });
  if (RT.story.stage5MandorCodeTaken) items.push({ title: '🗝️ Kode Override Lantai 2 Mandor', meta: RT.story.factoryArchiveOpened ? 'Terpakai ✓' : 'Override • Stage 5', desc: 'Direbut dari Mandor Gergaji untuk membuka Ruang Kontrol & Arsip di Mezzanine (+4.5m).' });
  if (RT.story.hasShovel) items.push({ title: '⛏️ Sekop & Linggis Tebing', meta: RT.story.landslideCleared ? 'Terpakai ✓' : 'Alat Berat', desc: 'Membersihkan batu longsoran di Jurang Tebing Sempit.' });
  if (villageKeyItem.collected) items.push({ title: '🗝️ Kunci Rumah Tetua', meta: 'Kunci Kampung', desc: 'Membuka pintu rumah tergembok di Perkampungan Tua.' });
  if (RT.story.hasFactoryCard) items.push({ title: '🪪 Kartu Akses Mandor', meta: 'Kartu • Pabrik', desc: 'Membuka loker arsip besi di Hanggar Blok D Pabrik Kayu Tua.' });
  if (RT.story.hasTowerFuse) items.push({ title: '⚡ Sekring Suar 220V', meta: RT.story.stage6PumpStarted ? 'Terpakai ✓' : 'Komponen • Villa Hindia', desc: 'Mengaktifkan Panel Pompa Lantai 1 Menara Air Kolonial.' });
  if (RT.story.stage6ValveKeyTaken) items.push({ title: '🗝️ Kunci Katup Reservoir Lantai 4', meta: RT.story.towerBeaconLit ? 'Terpakai ✓' : 'Kunci • Menara Air', desc: 'Membuka roda katup pelepas tekanan di tangki baja Lantai 4 (+15m).' });
  if (RT.story.hasSchoolKey) items.push({ title: '🔑 Kunci Tata Usaha 1938', meta: RT.story.schoolArchiveRead ? 'Terpakai ✓' : 'Kunci • Sekolah', desc: 'Membuka lemari besi arsip Ruang Tata Usaha SMA Kolonial.' });
  if (RT.story.stage7LabSealTaken) items.push({ title: '🧪 Segel Lab IPA 1938', meta: RT.story.stage7RakaRescued ? 'Terpakai ✓' : 'Kunci • Stage 7', desc: 'Salah satu kunci gembok rantai Gudang Belakang tempat Raka disekap.' });
  if (RT.story.stage7LibraryKeyTaken) items.push({ title: '🗝️ Kunci Perpustakaan L2', meta: RT.story.stage7RakaRescued ? 'Terpakai ✓' : 'Kunci • Lantai 2', desc: 'Kunci ruang gudang di mezzanine Perpustakaan Lantai 2.' });
  if (RT.story.stage7CellKeyTaken) items.push({ title: '🗝️ Kunci Master Gudang Belakang', meta: RT.story.stage7RakaRescued ? 'Terpakai ✓' : 'Boss Drop • Stage 7', desc: 'Dirampas dari Penunggu Sekolah 1938 — langsung membuka Gudang Belakang!' });
  if (RT.player.carryingEmptyBottle) items.push({ title: '🧴 Botol Bensin Kosong', meta: 'Darurat', desc: 'Bawa ke SPBU atau Warung Mbah Sari untuk diisi bensin.' });
  if (RT.player.carryingFullBottle) items.push({ title: '⛽ Botol Bensin Penuh', meta: 'Darurat', desc: 'Kembalilah ke mobil lalu tekan [E] untuk mengisi bensin.' });
  CLUES.forEach((cl) => {
    if (cl.collected) {
      items.push({ title: `🔎 ${cl.title}`, meta: 'Barang Bukti Raka', desc: cl.text });
    }
  });

  wrap.innerHTML = '';
  items.forEach((it) => {
    const card = document.createElement('div');
    card.className = 'inv-card';
    card.innerHTML = `<div class="inv-card-title">${escapeDocHtml(it.title)}</div><div class="inv-card-meta">${escapeDocHtml(it.meta)}</div><div class="inv-card-desc">${escapeDocHtml(it.desc)}</div>`;
    if (it.actionLabel && it.onAction) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'inv-card-btn';
      btn.textContent = it.actionLabel;
      btn.addEventListener('click', it.onAction);
      card.appendChild(btn);
    }
    wrap.appendChild(card);
  });
}

export function toggleInventoryModal(forceState, tab) {
  if (!inventoryModal) return;
  const shouldOpen = typeof forceState === 'boolean' ? forceState : !inventoryModal.classList.contains('open');
  if (tab === 'items' || tab === 'docs') _activeInvTab = tab;
  if (shouldOpen) {
    mapModal.classList.remove('open');
    modeModal.classList.remove('open');
    renderInventoryContent();
  }
  inventoryModal.classList.toggle('open', shouldOpen);
  updatePauseState();
  checkOrientationHint();
}

document.getElementById('btn-doc-close')?.addEventListener('click', closeDocumentModal);
document.getElementById('btn-inventory')?.addEventListener('click', () => toggleInventoryModal());
document.getElementById('btn-inv-close')?.addEventListener('click', () => toggleInventoryModal(false));
document.getElementById('inv-tab-items')?.addEventListener('click', () => { _activeInvTab = 'items'; renderInventoryContent(); });
document.getElementById('inv-tab-docs')?.addEventListener('click', () => { _activeInvTab = 'docs'; renderInventoryContent(); });
let _activePadlockCfg = null;
let _padlockDigits = [0, 0, 0, 0];

function renderPadlockWheels() {
  const wrap = document.getElementById('padlock-wheels');
  if (!wrap) return;
  wrap.innerHTML = _padlockDigits.map((d, idx) => `
    <div class="padlock-col">
      <button type="button" class="padlock-btn" data-idx="${idx}" data-delta="1">▲</button>
      <div class="padlock-digit">${d}</div>
      <button type="button" class="padlock-btn" data-idx="${idx}" data-delta="-1">▼</button>
    </div>
  `).join('');
  wrap.querySelectorAll('.padlock-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = Number(btn.getAttribute('data-idx'));
      const delta = Number(btn.getAttribute('data-delta'));
      _padlockDigits[i] = (_padlockDigits[i] + delta + 10) % 10;
      RT.sound.init();
      RT.sound.playNoiseTrap(true);
      const errEl = document.getElementById('puzzle-error-msg');
      if (errEl) errEl.textContent = '';
      renderPadlockWheels();
    });
  });
}

export function closePadlockModal() {
  if (puzzleModal) puzzleModal.classList.remove('open');
  _activePadlockCfg = null;
  updatePauseState();
  checkOrientationHint();
}

export function openPadlockModal(opts) {
  if (!puzzleModal) return;
  _activePadlockCfg = opts;
  _padlockDigits = [0, 0, 0, 0];
  const tEl = document.getElementById('puzzle-title');
  const sEl = document.getElementById('puzzle-sub');
  const hEl = document.getElementById('puzzle-hint-box');
  const eEl = document.getElementById('puzzle-error-msg');
  if (tEl) tEl.textContent = opts.title || 'Gembok Kombinasi 4 Digit';
  if (sEl) sEl.textContent = opts.subtitle || 'Putar angka gembok sesuai petunjuk.';
  if (hEl) {
    if (opts.hintText) {
      hEl.textContent = opts.hintText;
      hEl.style.display = 'block';
    } else {
      hEl.textContent = '';
      hEl.style.display = 'none';
    }
  }
  if (eEl) eEl.textContent = '';
  renderPadlockWheels();
  puzzleModal.classList.add('open');
  updatePauseState();
  checkOrientationHint();
}

const _puzSubmitBtn = document.getElementById('btn-puzzle-submit');
if (_puzSubmitBtn) {
  _puzSubmitBtn.addEventListener('click', () => {
    if (!_activePadlockCfg) return;
    const entered = _padlockDigits.join('');
    if (entered === String(_activePadlockCfg.code)) {
      const cb = _activePadlockCfg.onSuccess;
      RT.sound.init();
      RT.sound.playUnlock();
      closePadlockModal();
      if (cb) cb();
    } else {
      RT.sound.init();
      RT.sound.playNoiseTrap(false);
      const eEl = document.getElementById('puzzle-error-msg');
      if (eEl) eEl.textContent = 'Kombinasi salah — gembok masih terkunci rapat!';
    }
  });
}
const _puzCloseBtn = document.getElementById('btn-puzzle-close');
if (_puzCloseBtn) _puzCloseBtn.addEventListener('click', closePadlockModal);
RT.hooks.openPadlockModal = openPadlockModal;
RT.hooks.closePadlockModal = closePadlockModal;
window.story = RT.story;
RT.endingCutscene = { active: false, timer: 0, duration: 12.2, step: -1, isTrueEnd: false };
RT.storyQueue = [];
export function queueStoryBeats(beats) {
  RT.storyQueue = beats.slice();
  if (RT.storyQueue.length > 0 && !RT.player.inDialogue) {
    const first = RT.storyQueue.shift();
    showSubtitle(first.speaker, first.text, null, first.duration || 4.8);
  }
}
export function startHorrorPrologue() {
  if (RT.story.mode !== 'horror' || RT.story.prologuePlayed) return;
  RT.story.prologuePlayed = true;
  const sc = document.getElementById('story-curtain');
  if (sc) {
    document.getElementById('curtain-time').textContent = '20:45 WIB • Jalan Pohon Rindang, Jalur Selatan';
    document.getElementById('curtain-quote').textContent = '"Rekaman radio Raka terputus tepat di dekat gapura Pasar Malam..."';
    sc.classList.add('show');
    setTimeout(() => sc.classList.remove('show'), 2400);
  }
  RT.sound.playHorrorSting();
  RT.sound.setRadioStatic(0.45);
  setTimeout(() => RT.sound.setRadioStatic(0), 2200);
  queueStoryBeats([
    {
      speaker: 'Rekaman Radio (Raka)',
      text: '"...krrk—jangan lewati gapura kabut... mereka seret mobilku ke arah kebun teh! Jangan bunyikan klakson di depan pasar—krrrk..."',
      duration: 5.4
    },
    {
      speaker: 'Pengemudi',
      text: '"Sial, suaranya putus total! Itu suara Raka beberapa menit lalu sebelum ponselnya mati."',
      duration: 4.5
    },
    {
      speaker: 'Pengemudi',
      text: '"Kabut semakin pekat. Aku harus mampir ke Warung Mbah Sari di depan dulu—siapa tahu Mbah melihat ke arah mana mobil Raka dibawa."',
      duration: 5.4
    }
  ]);
}

export const WARUNG_LORE = [
  '"Listrik Pasar Malam di simpang depan sengaja diputus Mandor malam ini. Kang Asep masih bertahan di pos jaga yang lampunya menyala redup."',
  '"Ingat pantangan wilayah ini (*pamali*): jangan menginjak atau mengganggu sesajen dupa di alun-alun pasar, jangan membunyikan klakson di depan kios mati, dan jangan menyorot cermin rumah tua lama-lama."',
  '"Kalau lampu sentermu mendadak berkedip atau terdengar langkah mendekat, matikan senter (L), masuk pos aman atau rumah kosong, lalu jongkok (C) sampai kabut tenang kembali."'
];

export const HORROR_MONOLOGUES = [
  'Angin kabut berbau dupa menyengat... Rasanya ada sepasang mata mengawasi dari balik kegelapan.',
  'Kenapa senterku berkedip sendiri? Jangan-jangan aku baru saja melanggar pantangan tempat ini...',
  'Frekuensi radio mobil mendesis pelan, seolah menirukan suara ketukan di kaca pintu belakang!',
  'Sesuatu berdiri diam di batas jarak lampu jauh?! Tetap tenang, jangan sampai kemudi oleng...',
  'Jantungku berdegup keras. Setiap bangunan terbengkalai di jalur ini seperti menyembunyikan jejak Raka.',
  'Portal berikutnya sudah di depan mata—pastikan semua berkas dan kunci sudah tersimpan di tas!'
];

RT.player = {
  onFoot: false,
  inDialogue: false,
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  pitch: 0,
  bobPhase: 0,
  stepDist: 0,
  walkSpeed: 4.3,
  stamina: 100,
  crouching: false,
  flashlightOn: false,
  isHidden: false,
  inMushola: null,
  hideLabel: '',
  lingerTimer: 0,
  roadAmbushTimer: 0,
  carryingEmptyBottle: false,
  carryingFullBottle: false,
  caughtTimer: 0,
  knockdown: false,
  knockdownTimer: 0,
  knockbackVx: 0,
  knockbackVz: 0,
  knockRoll: 0,
  ghostGraceTimer: 0,
  ghostMoanTimer: 0,
  outdoorWalkTimer: 0,
  postRainCricketCooldown: 0,
  cricketEnv: 0,
  talkingTarget: null
};

// 3D First-Person Fuel Bottle attached to camera when walking out-of-fuel
scene.add(camera);
export const heldBottleGroup = new THREE.Group();
heldBottleGroup.position.set(0.30, -0.25, -0.46);
heldBottleGroup.rotation.set(-0.22, -0.15, 0.14);
export const bShell = new THREE.Mesh(
  new THREE.CylinderGeometry(0.052, 0.056, 0.17, 12),
  new THREE.MeshStandardMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.42, roughness: 0.18, metalness: 0.1 })
);
heldBottleGroup.add(bShell);
export const bNeck = new THREE.Mesh(
  new THREE.CylinderGeometry(0.020, 0.048, 0.045, 10),
  bShell.material
);
bNeck.position.y = 0.105; heldBottleGroup.add(bNeck);
export const bCap = new THREE.Mesh(
  new THREE.CylinderGeometry(0.022, 0.022, 0.024, 10),
  new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 })
);
bCap.position.y = 0.138; heldBottleGroup.add(bCap);
export const bottleLiquidMesh = new THREE.Mesh(
  new THREE.CylinderGeometry(0.046, 0.049, 0.12, 12),
  new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x16a34a, emissiveIntensity: 0.35, roughness: 0.25 })
);
bottleLiquidMesh.position.y = -0.018;
bottleLiquidMesh.visible = false;
heldBottleGroup.add(bottleLiquidMesh);
heldBottleGroup.visible = false;
camera.add(heldBottleGroup);

// Cohesive Slim Anatomical POV Hands & Forearms (Forearm + Sleeve Cuff + Slim Palm + 2-Joint Articulated Fingers)
const makePovSkinMat = () => {
  const sz = 128;
  const c = document.createElement('canvas'); c.width = sz; c.height = sz;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#a88162';
    ctx.fillRect(0, 0, sz, sz);
    for (let i = 0; i < 18; i++) {
      const gx = ((i * 53) % sz), gy = ((i * 79) % sz);
      const gr = ctx.createRadialGradient(gx, gy, 2, gx, gy, 28);
      gr.addColorStop(0, i % 2 === 0 ? 'rgba(84, 58, 40, 0.20)' : 'rgba(184, 145, 114, 0.14)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(gx, gy, 28, 0, Math.PI * 2); ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0.0, envMapIntensity: 0.02 });
};

const makePovSleeveMat = () => {
  const sz = 128;
  const c = document.createElement('canvas'); c.width = sz; c.height = sz;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#2e332f';
    ctx.fillRect(0, 0, sz, sz);
    ctx.fillStyle = 'rgba(18, 20, 18, 0.25)';
    for (let y = 0; y < sz; y += 6) ctx.fillRect(0, y, sz, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.94, metalness: 0.0, envMapIntensity: 0.015 });
};

const skinMat = makePovSkinMat();
const sleeveCuffMat = makePovSleeveMat();
const gripMat = new THREE.MeshStandardMaterial({ color: 0x1a1d20, roughness: 0.62, metalness: 0.26, envMapIntensity: 0.08 });
const switchMat = new THREE.MeshStandardMaterial({ color: 0x992a2a, roughness: 0.55, envMapIntensity: 0.06 });
const strapMat = new THREE.MeshStandardMaterial({ color: 0x121415, roughness: 0.88, envMapIntensity: 0.02 });

/** Helper constructing a slim 2-phalanx jointed finger (proximal + distal pivots) */
const buildJointedFinger = (
  radius: number,
  len1: number,
  len2: number,
  bend1: number,
  bend2: number,
  yaw = 0
) => {
  const root = new THREE.Group();
  root.rotation.y = yaw;

  const knk = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.12, 8, 6), skinMat);
  root.add(knk);

  const p1 = new THREE.Group();
  p1.rotation.x = bend1;
  root.add(p1);
  const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.94, radius, len1, 8), skinMat);
  seg1.position.y = -len1 * 0.5;
  p1.add(seg1);

  const midJ = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.95, 8, 6), skinMat);
  midJ.position.y = -len1;
  p1.add(midJ);

  const p2 = new THREE.Group();
  p2.position.y = -len1;
  p2.rotation.x = bend2;
  p1.add(p2);
  const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.82, radius * 0.92, len2, 8), skinMat);
  seg2.position.y = -len2 * 0.5;
  p2.add(seg2);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.82, 8, 6), skinMat);
  tip.position.y = -len2;
  p2.add(tip);

  return root;
};

/** Helper building tapered forearm + dark weathered sleeve cuff + wrist */
const buildForearmAndCuff = (isLeft: boolean) => {
  const armGrp = new THREE.Group();
  const sign = isLeft ? -1 : 1;
  // Forearm tapering cleanly toward wrist (radius 0.032 -> 0.048, length 0.35m)
  const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.046, 0.34, 14), skinMat);
  forearm.rotation.set(Math.PI * 0.44, sign * 0.14, -sign * 0.22);
  forearm.position.set(sign * 0.072, -0.095, 0.185);
  armGrp.add(forearm);

  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.045, 12), skinMat);
  wrist.scale.set(1.18, 1.0, 0.72);
  wrist.rotation.set(Math.PI * 0.44, sign * 0.10, -sign * 0.16);
  wrist.position.set(sign * 0.015, -0.014, 0.052);
  armGrp.add(wrist);

  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.054, 0.17, 14), sleeveCuffMat);
  cuff.rotation.set(Math.PI * 0.44, sign * 0.14, -sign * 0.22);
  cuff.position.set(sign * 0.118, -0.158, 0.305);
  armGrp.add(cuff);
  return armGrp;
};

export const povFlashlightGroup = new THREE.Group();
povFlashlightGroup.position.set(-0.20, -0.20, -0.37);
povFlashlightGroup.rotation.set(0.04, -0.24, 0.08);

// Left forearm + dark sleeve + slim contoured palm cradling flashlight barrel from lower-left
povFlashlightGroup.add(buildForearmAndCuff(true));
const lPalm = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 10), skinMat);
lPalm.scale.set(0.88, 0.34, 1.05);
lPalm.rotation.set(0.18, 0.10, -Math.PI * 0.42);
lPalm.position.set(-0.022, -0.012, 0.008);
povFlashlightGroup.add(lPalm);

// Ergonomic black flashlight body + flared lens head + red tactile switch + lanyard loop
const bodyGroup = new THREE.Group();
bodyGroup.position.set(0.0, 0.006, -0.015);
const gripCore = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.135, 14), gripMat);
gripCore.rotation.x = Math.PI / 2;
bodyGroup.add(gripCore);
const neckRim = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.021, 0.040, 16), gripMat);
neckRim.rotation.x = Math.PI / 2;
neckRim.position.set(0, 0.0, -0.082);
bodyGroup.add(neckRim);
const lensMesh = new THREE.Mesh(new THREE.CircleGeometry(0.024, 14), new THREE.MeshBasicMaterial({ color: 0xffe8c2 }));
lensMesh.rotation.y = Math.PI;
lensMesh.position.set(0, 0.0, -0.103);
bodyGroup.add(lensMesh);
const btnMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.006, 10), switchMat);
btnMesh.position.set(0.0, 0.020, -0.040);
bodyGroup.add(btnMesh);
const strapLoop = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0024, 6, 14, Math.PI * 1.3), strapMat);
strapLoop.rotation.set(0.35, -Math.PI * 0.5, 0);
strapLoop.position.set(-0.004, -0.020, 0.072);
bodyGroup.add(strapLoop);
povFlashlightGroup.add(bodyGroup);

// Slim 2-joint thumb resting naturally behind the red switch on top of flashlight
const lThumb = buildJointedFinger(0.0092, 0.032, 0.024, 1.35, 0.35, -0.32);
lThumb.position.set(-0.022, 0.022, 0.018);
lThumb.rotation.z = -0.35;
povFlashlightGroup.add(lThumb);

// 4 Slim 2-joint fingers wrapping smoothly around flashlight grip from underside & right flank
for (let fi = 0; fi < 4; fi++) {
  const fz = -0.042 + fi * 0.019;
  const fLenScale = fi === 1 ? 1.06 : (fi === 3 ? 0.86 : 1.0);
  const f = buildJointedFinger(0.0082 * fLenScale, 0.030 * fLenScale, 0.024 * fLenScale, 1.30, 1.25);
  f.position.set(0.006, -0.022, fz);
  f.rotation.set(0, 0, Math.PI * 0.54);
  povFlashlightGroup.add(f);
}

povFlashlightGroup.visible = false;
camera.add(povFlashlightGroup);

// POV Right Fist: Natural Angled Forearm + Slim Contoured Palm + Properly Curled 2-Joint Fingers & Anchored Thumb
export const povFistGroup = new THREE.Group();
povFistGroup.position.set(0.21, -0.19, -0.37);
povFistGroup.rotation.set(0.14, -0.22, 0.12);
{
  const handRoot = new THREE.Group();
  handRoot.add(buildForearmAndCuff(false));

  const fistCluster = new THREE.Group();
  fistCluster.rotation.set(0.08, -0.08, 0.56); // Natural relaxed fist tilt (thumb-side up-inward)
  handRoot.add(fistCluster);

  // Slim contoured palm (~8.2cm wide, 2.8cm thick, 9.2cm long) without sharp box corners
  const fPalm = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), skinMat);
  fPalm.scale.set(0.92, 0.32, 1.04);
  fPalm.position.set(0.0, 0.0, 0.0);
  fistCluster.add(fPalm);

  const knuckleBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.056, 6, 10), skinMat);
  knuckleBridge.rotation.z = Math.PI * 0.5;
  knuckleBridge.position.set(0.0, 0.004, -0.042);
  fistCluster.add(knuckleBridge);

  // 4 Slim 2-joint fingers extending forward from knuckles & curling cleanly inward under the palm
  const fingerLayout = [
    { x: -0.026, z: -0.042, s: 0.98 },
    { x: -0.009, z: -0.045, s: 1.04 },
    { x: 0.009, z: -0.044, s: 0.98 },
    { x: 0.026, z: -0.040, s: 0.86 }
  ];
  for (let fi = 0; fi < fingerLayout.length; fi++) {
    const fl = fingerLayout[fi];
    const jf = buildJointedFinger(0.0085 * fl.s, 0.032 * fl.s, 0.025 * fl.s, 1.22, -1.78);
    jf.position.set(fl.x, 0.005, fl.z);
    fistCluster.add(jf);
  }
  // 2-joint thumb anchored directly onto radial palm side & folding across the curled index/middle knuckles
  const rThumb = buildJointedFinger(0.0094, 0.030, 0.024, 1.05, -1.10, -0.58);
  rThumb.position.set(-0.036, 0.004, -0.012);
  rThumb.rotation.z = 0.72;
  fistCluster.add(rThumb);

  povFistGroup.add(handRoot);
}
povFistGroup.visible = false;
camera.add(povFistGroup);

export const povCrowbarGroup = new THREE.Group();
povCrowbarGroup.position.set(0.24, -0.19, -0.36);
povCrowbarGroup.rotation.set(0.24, -0.26, 0.16);
{
  povCrowbarGroup.add(buildForearmAndCuff(false));
  const rPalm = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.024, 0.088), skinMat);
  rPalm.rotation.set(0.1, 0, Math.PI * 0.42);
  rPalm.position.set(0.016, -0.008, 0.018);
  povCrowbarGroup.add(rPalm);
  for (let fi = 0; fi < 4; fi++) {
    const f = buildJointedFinger(0.0082, 0.028, 0.022, 1.25, 1.32);
    f.position.set(0.008, -0.018 + fi * 0.014, -0.002 - fi * 0.005);
    f.rotation.set(0, 0, -Math.PI * 0.52);
    povCrowbarGroup.add(f);
  }

  const cbIronMat = new THREE.MeshStandardMaterial({ color: 0x4b1d1c, roughness: 0.72, metalness: 0.35 });
  const cbSteelMat = new THREE.MeshStandardMaterial({ color: 0x525a64, roughness: 0.58, metalness: 0.52 });
  const cbShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.56, 6), cbIronMat);
  cbShaft.rotation.x = -0.32;
  cbShaft.position.set(0, 0.16, -0.10);
  cbShaft.userData.isFallbackCrowbar = true;
  povCrowbarGroup.add(cbShaft);
  const cbHook = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 6, 12, Math.PI * 0.85), cbSteelMat);
  cbHook.position.set(0, 0.40, -0.22);
  cbHook.rotation.set(0.25, Math.PI * 0.5, 0.4);
  cbHook.userData.isFallbackCrowbar = true;
  povCrowbarGroup.add(cbHook);
  const cbClaw = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.012, 0.07), cbSteelMat);
  cbClaw.position.set(0, 0.43, -0.26);
  cbClaw.rotation.x = 0.55;
  cbClaw.userData.isFallbackCrowbar = true;
  povCrowbarGroup.add(cbClaw);

  const applyPovCrowbarGlb = (tpl) => {
    if (!tpl) return;
    for (let i = povCrowbarGroup.children.length - 1; i >= 0; i--) {
      if (povCrowbarGroup.children[i].userData?.isFallbackCrowbar) {
        povCrowbarGroup.remove(povCrowbarGroup.children[i]);
      }
    }
    const tiltPivot = new THREE.Group();
    tiltPivot.position.set(0.010, 0.19, -0.09);
    tiltPivot.rotation.set(-0.36, 0.08, -0.06);
    const barMesh = tpl.clone(true);
    barMesh.scale.setScalar(0.84);
    barMesh.rotation.set(0, 0, -Math.PI * 0.5); // Gooseneck hook points forward-upward
    tiltPivot.add(barMesh);
    povCrowbarGroup.add(tiltPivot);
  };
  if (glbSharedItemAssets.crowbarTemplate) applyPovCrowbarGlb(glbSharedItemAssets.crowbarTemplate);
  else glbSharedItemAssets.onCrowbarReady = applyPovCrowbarGlb;
}
povCrowbarGroup.visible = false;
camera.add(povCrowbarGroup);

// POV Right Hand Holding Powered Chainsaw ("Gergaji Mesin")
export const povChainsawGroup = new THREE.Group();
povChainsawGroup.position.set(0.24, -0.22, -0.44);
povChainsawGroup.rotation.set(0.12, -0.18, 0.08);
{
  povChainsawGroup.add(buildForearmAndCuff(false));
  const rPalm = new THREE.Mesh(new THREE.BoxGeometry(0.080, 0.026, 0.090), skinMat);
  rPalm.rotation.set(0.12, 0, Math.PI * 0.36);
  rPalm.position.set(0.014, -0.014, 0.026);
  povChainsawGroup.add(rPalm);

  // Fallback procedural chainsaw until GLB finishes loading
  const sawBodyMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.52, metalness: 0.24 });
  const sawSteelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.42, metalness: 0.72 });
  const fbBody = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.14, 0.24), sawBodyMat);
  fbBody.position.set(0.0, 0.01, -0.04);
  fbBody.userData.isFallbackChainsaw = true;
  povChainsawGroup.add(fbBody);
  const fbBar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.075, 0.36), sawSteelMat);
  fbBar.position.set(0.0, 0.015, -0.32);
  fbBar.userData.isFallbackChainsaw = true;
  povChainsawGroup.add(fbBar);

  const applyPovChainsawGlb = (tpl) => {
    if (!tpl) return;
    for (let i = povChainsawGroup.children.length - 1; i >= 0; i--) {
      if (povChainsawGroup.children[i].userData?.isFallbackChainsaw) {
        povChainsawGroup.remove(povChainsawGroup.children[i]);
      }
    }
    const holder = new THREE.Group();
    holder.position.set(0.0, 0.02, -0.14);
    holder.rotation.set(0.04, Math.PI * 0.5, 0.02);
    const mesh = tpl.clone(true);
    mesh.scale.setScalar(0.54);
    holder.add(mesh);
    povChainsawGroup.add(holder);
  };
  if (glbSharedItemAssets.chainsawTemplate) applyPovChainsawGlb(glbSharedItemAssets.chainsawTemplate);
  else glbSharedItemAssets.onChainsawReady = applyPovChainsawGlb;
}
povChainsawGroup.visible = false;
camera.add(povChainsawGroup);

// POV Right Hand Holding Tactical Pistol [4] + Muzzle Flash
export const povPistolGroup = new THREE.Group();
povPistolGroup.position.set(0.22, -0.19, -0.40);
povPistolGroup.rotation.set(0.03, -0.06, 0.02);
export const povPistolFlash = new THREE.Group();
{
  povPistolGroup.add(buildForearmAndCuff(false));
  const rPalm = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.024, 0.086), skinMat);
  rPalm.rotation.set(0.16, 0, Math.PI * 0.44);
  rPalm.position.set(0.010, -0.018, 0.022);
  povPistolGroup.add(rPalm);

  const gunSteelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.34, metalness: 0.78 });
  const gunFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.62 });
  const gripWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c2d16, roughness: 0.80 });
  const sightMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });

  const slide = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.042, 0.21), gunSteelMat);
  slide.position.set(0, 0.028, -0.06);
  povPistolGroup.add(slide);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.024, 0.17), gunFrameMat);
  frame.position.set(0, 0.004, -0.042);
  povPistolGroup.add(frame);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.095, 0.044), gripWoodMat);
  grip.position.set(0, -0.042, 0.014);
  grip.rotation.x = 0.24;
  povPistolGroup.add(grip);
  const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.008, 0.010), sightMat);
  frontSight.position.set(0, 0.052, -0.155);
  povPistolGroup.add(frontSight);

  const flashMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
  const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.14, 6), flashMat);
  f1.rotation.x = -Math.PI * 0.5;
  const f2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.88 }));
  povPistolFlash.add(f1, f2);
  povPistolFlash.position.set(0, 0.030, -0.21);
  povPistolFlash.visible = false;
  povPistolGroup.add(povPistolFlash);
}
povPistolGroup.visible = false;
camera.add(povPistolGroup);

// POV Two-Handed Pump-Action Shotgun [5] + Muzzle Flash
export const povShotgunGroup = new THREE.Group();
povShotgunGroup.position.set(0.18, -0.21, -0.38);
povShotgunGroup.rotation.set(0.04, -0.05, 0.02);
export const povShotgunFlash = new THREE.Group();
{
  povShotgunGroup.add(buildForearmAndCuff(false));
  const rPalm = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.025, 0.088), skinMat);
  rPalm.rotation.set(0.14, 0, Math.PI * 0.42);
  rPalm.position.set(0.012, -0.018, 0.026);
  povShotgunGroup.add(rPalm);

  const sgMetalMat = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.36, metalness: 0.80 });
  const sgWoodMat = new THREE.MeshStandardMaterial({ color: 0x4b2814, roughness: 0.78 });
  const sgBeadMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.054, 0.22), sgMetalMat);
  receiver.position.set(0, 0.022, -0.04);
  povShotgunGroup.add(receiver);
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.072, 0.18), sgWoodMat);
  stock.position.set(0, -0.018, 0.12);
  stock.rotation.x = 0.24;
  povShotgunGroup.add(stock);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.015, 0.46, 10), sgMetalMat);
  barrel.rotation.x = Math.PI * 0.5;
  barrel.position.set(0, 0.038, -0.35);
  povShotgunGroup.add(barrel);
  const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.38, 10), sgMetalMat);
  magTube.rotation.x = Math.PI * 0.5;
  magTube.position.set(0, 0.012, -0.31);
  povShotgunGroup.add(magTube);
  const pumpGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.16, 10), sgWoodMat);
  pumpGrip.rotation.x = Math.PI * 0.5;
  pumpGrip.position.set(0, 0.010, -0.27);
  povShotgunGroup.add(pumpGrip);
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), sgBeadMat);
  bead.position.set(0, 0.054, -0.57);
  povShotgunGroup.add(bead);

  const flashMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.94, side: THREE.DoubleSide });
  const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 7), flashMat);
  f1.rotation.x = -Math.PI * 0.5;
  const f2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.90 }));
  povShotgunFlash.add(f1, f2);
  povShotgunFlash.position.set(0, 0.038, -0.64);
  povShotgunFlash.visible = false;
  povShotgunGroup.add(povShotgunFlash);
}
povShotgunGroup.visible = false;
camera.add(povShotgunGroup);

export const povCarriedGroup = new THREE.Group();
povCarriedGroup.position.set(0.21, -0.22, -0.48);
const _carryFallbackBarrel = new THREE.Mesh(
  new THREE.CylinderGeometry(0.10, 0.10, 0.24, 12),
  new THREE.MeshStandardMaterial({ color: 0x4b2f24, roughness: 0.86, metalness: 0.24 })
);
const _carryFallbackCrate = new THREE.Mesh(
  new THREE.BoxGeometry(0.22, 0.18, 0.20),
  new THREE.MeshStandardMaterial({ color: 0x5c4732, roughness: 0.90 })
);
const _carryFallbackChair = new THREE.Mesh(
  new THREE.BoxGeometry(0.18, 0.24, 0.18),
  new THREE.MeshStandardMaterial({ color: 0x4e3926, roughness: 0.90 })
);
const _carryVisualRoot = new THREE.Group();
povCarriedGroup.add(_carryVisualRoot);
povCarriedGroup.visible = false;
camera.add(povCarriedGroup);

let _lastSyncedCarryProp = null;
export function syncPovCarriedMesh(prop) {
  if (!prop) {
    povCarriedGroup.visible = false;
    _lastSyncedCarryProp = null;
    return;
  }
  povCarriedGroup.visible = true;
  if (_lastSyncedCarryProp === prop) return;
  _lastSyncedCarryProp = prop;
  while (_carryVisualRoot.children.length > 0) {
    _carryVisualRoot.remove(_carryVisualRoot.children[0]);
  }
  const srcVis = prop.mesh?.children?.[0];
  if (srcVis) {
    const cloned = srcVis.clone(true);
    cloned.rotation.set(0, 0, 0);
    cloned.position.set(0, 0, 0);
    const toRemove = [];
    cloned.traverse((ch) => {
      if (ch.userData?.isContactShadow || ch.userData?.isCobweb) toRemove.push(ch);
    });
    for (let i = 0; i < toRemove.length; i++) {
      toRemove[i].parent?.remove(toRemove[i]);
    }
    cloned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const sz = box.getSize(new THREE.Vector3());
    const ctr = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(0.12, sz.x, sz.y, sz.z);
    const sc = 0.21 / maxDim;
    const wrap = new THREE.Group();
    cloned.position.set(-ctr.x, -ctr.y, -ctr.z);
    wrap.add(cloned);
    wrap.scale.setScalar(sc);
    wrap.rotation.set(0.10, -0.35, 0.04);
    _carryVisualRoot.add(wrap);
  } else {
    const isB = prop.kind === 'barrel' || !!prop.canRoll;
    const isCh = prop.kind === 'chair';
    _carryVisualRoot.add(isB ? _carryFallbackBarrel : (isCh ? _carryFallbackChair : _carryFallbackCrate));
  }
}

// World position of Mbah Sari's head & counter spot for facing & interaction range
warungGroup.updateMatrixWorld(true);
export const _mbahWorldPos = new THREE.Vector3();
if (mbahHeadGroup) mbahHeadGroup.getWorldPosition(_mbahWorldPos);
else _mbahWorldPos.set(WARUNG_POS.x, WARUNG_POS.y + 1.4, WARUNG_POS.z);

RT.subtitleTimer = 0;
RT.activeDialogueChoices = null;

export function formatMobileUiText(str, isChoice = false) {
  if (!str || !RT.isMobileDevice) return str;
  let out = String(str);
  if (isChoice) out = out.replace(/^(?:[E1-9]\.\s*)/, '');
  out = out
    .replace(/\btekan\s+\[E\]/gi, 'tap tombol Aksi')
    .replace(/\[Klik Kiri\]/gi, 'tombol Serang')
    .replace(/\[Spasi\s*\/\s*E\]/gi, '')
    .replace(/\s*\[E\]/g, '')
    .replace(/\s*\[Tab\]/g, '')
    .replace(/\s*\(Spasi\)/gi, '');
  return out.trim();
}

export function showSubtitle(speaker, text, choices = null, duration = 4.6) {
  const box = document.getElementById('subtitle-box');
  const spkEl = document.getElementById('sub-speaker');
  const txtEl = document.getElementById('sub-text');
  const chEl = document.getElementById('sub-choices');
  spkEl.textContent = speaker;
  spkEl.classList.toggle('driver', speaker === 'Pengemudi');
  txtEl.textContent = formatMobileUiText(text, false);
  chEl.innerHTML = '';
  RT.activeDialogueChoices = choices;
  if (choices && choices.length > 0) {
    box.classList.add('interactive');
    RT.subtitleTimer = 0;
    choices.forEach((ch, idx) => {
      const btn = document.createElement('button');
      btn.className = 'sub-choice-btn' + (ch.isLeave ? ' leave' : '');
      btn.textContent = formatMobileUiText(ch.label, true);
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        RT.sound.init();
        ch.onSelect();
      });
      chEl.appendChild(btn);
    });
  } else {
    box.classList.remove('interactive');
    RT.subtitleTimer = duration;
  }
  box.classList.add('show');
}

export function hideSubtitle() {
  const box = document.getElementById('subtitle-box');
  box.classList.remove('show', 'interactive');
  document.getElementById('sub-choices').innerHTML = '';
  RT.activeDialogueChoices = null;
  RT.subtitleTimer = 0;
}

export function getWarungMainChoices() {
  return [
    {
      label: '1. ☕ Pesan Kopi Panas (+Fokus)',
      onSelect: () => {
        RT.story.sanity = Math.min(100, RT.story.sanity + 45);
        updateStoryUI();
        RT.sound.playCheckpointChime();
        showSubtitle('Mbah Sari', '"Ini kopi tubruk panasnya, diminum pelan-pelan biar pikiranmu tenang lagi di jalan berkabut." (+45% Fokus)', [
          { label: 'Pengemudi: "Makasih, Mbah... hangat sekali." (Lanjut ngobrol)', onSelect: () => showWarungMenuLine('"Ada lagi yang kamu perlukan sebelum berangkat?"') },
          { label: 'E. Kembali jalan kaki ke mobil', isLeave: true, onSelect: closeWarungDialogue }
        ]);
      }
    },
    {
      label: RT.player.carryingEmptyBottle ? '2. ⛽ Isi Botol Bensin Penuh' : '2. ⛽ Isi Bensin Penuh',
      onSelect: () => {
        if (RT.player.carryingEmptyBottle) {
          RT.player.carryingEmptyBottle = false;
          RT.player.carryingFullBottle = true;
          updateStoryUI();
          RT.sound.playCheckpointChime();
          showSubtitle('Mbah Sari', '"Ini botolnya Mbah isi penuh bensin! Hati-hati jalan kaki kembali ke mobilmu, malam ini sering ada yang menguntit di tepi jalan."', [
            { label: 'Pengemudi: "Terima kasih, Mbah! Aku balik ke mobil dulu."', isLeave: true, onSelect: closeWarungDialogue }
          ]);
          return;
        }
        RT.story.fuel = 100;
        RT.story.lowFuelWarned = false;
        RT.story.emptyFuelWarned = false;
        updateStoryUI();
        RT.sound.playCheckpointChime();
        showSubtitle('Mbah Sari', '"Sudah Mbah isikan penuh dari jeriken cadangan. Jangan sampai mogok di kelokan jurang ya." (Bensin 100%)', [
          { label: 'Pengemudi: "Siap Mbah, terima kasih banyak." (Lanjut ngobrol)', onSelect: () => showWarungMenuLine('"Tangki sudah aman. Mau tanya sesuatu lagi?"') },
          { label: 'E. Kembali jalan kaki ke mobil', isLeave: true, onSelect: closeWarungDialogue }
        ]);
      }
    },
    {
      label: '3. 🗣️ Tanya soal Kabut & Raka',
      onSelect: () => {
        const line = WARUNG_LORE[RT.story.loreIdx % WARUNG_LORE.length];
        RT.story.loreIdx++;
        showSubtitle('Mbah Sari', line, [
          { label: '🗣️ Tanya lagi...', onSelect: () => getWarungMainChoices()[2].onSelect() },
          { label: '↩️ Kembali ke pilihan warung', onSelect: () => showWarungMenuLine('"Hati-hati selalu saat menyusuri danau dan jurang."') },
          { label: 'E. Pamit ke mobil', isLeave: true, onSelect: closeWarungDialogue }
        ]);
      }
    },
    {
      label: 'E. 🚶 Pamit & Kembali ke Mobil',
      isLeave: true,
      onSelect: closeWarungDialogue
    }
  ];
}

export function showWarungMenuLine(line) {
  showSubtitle('Mbah Sari', line, getWarungMainChoices());
}

export function startWarungDialogue() {
  RT.storyQueue.length = 0;
  RT.story.visitedWarung = true;
  RT.player.inDialogue = true;
  RT.player.talkingTarget = { x: _mbahWorldPos.x, z: _mbahWorldPos.z };
  RT.touchState.left = false; RT.touchState.right = false; RT.touchState.gas = false; RT.touchState.brake = false; RT.touchState.sprint = false;
  RT.touchState.analogX = 0; RT.touchState.analogY = 0; RT.touchState.analogActive = false; RT.touchState.analogPointerId = null;
  updateStoryUI();
  if ((RT.story.unlockedStage || 1) >= 7 && RT.story.schoolArchiveRead && !RT.story.finished) {
    showSubtitle('Mbah Sari', '"Kamu sudah membawa semua berkas & kebenaran tentang Raka hingga Sekolah 1938... Mau beristirahat sekarang dan akhiri perjalanan?"', [
      { label: '1. 🌅 Selesaikan Perjalanan Sekarang', onSelect: () => { closeWarungDialogue(); triggerEnding(); } },
      { label: '2. ☕ Minum Kopi & Cek Pilihan Warung', onSelect: () => showWarungMenuLine('"Silakan, ambil napas dulu..."') },
      { label: 'E. 🚶 Pamit ke Mobil', isLeave: true, onSelect: closeWarungDialogue }
    ]);
  } else if (RT.story.visitedWarung && (RT.story.unlockedStage || 1) >= 2) {
    showWarungMenuLine(`"Stage ${RT.story.unlockedStage} sudah terbuka. Terus ikuti petunjuk misi aktif di HUD & lingkaran merah di peta, serta jaga selalu pantangan malam!"`);
  } else {
    showSubtitle('Pengemudi', '"Permisi Mbah... Tadi radio saya sempat menangkap pesan suara Raka terputus. Apa Mbah lihat mobilnya lewat?"', [
      {
        label: 'E / Lanjut percakapan...',
        onSelect: () => showWarungMenuLine((RT.story.unlockedStage || 1) === 1
          ? '"Iya Nak, mobil Raka sempat berhenti di simpang Pasar Malam Desa Berkabut tepat di depan! Listrik pasar padam total. Masuk ke sana, temui Kang Asep di pos yang lampunya masih redup, pulihkan panel listrik pasar, lalu telusuri Rumah Mandor. Ingat pamali: jangan ganggu sesajen atau membunyikan klakson sembarangan!"'
          : '"Tadi sore mobil Raka melaju melewati gerbang selanjutnya! Ikuti petunjuk misi aktif di HUD dan lingkaran merah berkedip di peta agar semua segel terbuka."')
      }
    ]);
  }
}

export function closeWarungDialogue() {
  RT.player.inDialogue = false;
  RT.player.talkingTarget = null;
  hideSubtitle();
}

export function getDynamicClueHintText() {
  const missingClues = CLUES.filter((cl) => !cl.collected);
  if (missingClues.length === 0) {
    return '"Semua 6 barang bukti Raka sudah lengkap di tanganmu! Cepat kembali ke Warung Mbah Sari atau Gerbang Awal sebelum subuh!"';
  }
  const next = missingClues[0];
  if (next.id === 3) {
    return villageKeyItem.collected
      ? '"Kamu sudah pegang kunci gemboknya! Langsung buka pintu Rumah Tetua di sisi timur Perkampungan Tua untuk ambil Buku Harian Raka."'
      : `"Rumah Tetua di Perkampungan Tua masih digembok. Warga terakhir melihat kunci berkarat itu tercecer di area ${villageKeyItem.zoneName || 'kampung'}!"`;
  }
  const zLabel = next.zoneName || 'hutan jalur tengah';
  return `"Kabar dari warga menyebut ada cahaya biru di sekitar ${zLabel} — sepertinya ${next.title} terjatuh di sana. Periksa setiap rumah atau dermaganya."`;
}

export function describeDirectionFromNpc(fromX, fromZ, toX, toZ) {
  const dx = toX - fromX, dz = toZ - fromZ;
  const distM = Math.round(Math.hypot(dx, dz));
  const distLabel = distM >= 1000 ? `${(distM / 1000).toFixed(1).replace('.', ',')} km` : `${distM} meter`;
  const deg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
  const dirs = ['Utara', 'Timur Laut', 'Timur', 'Tenggara', 'Selatan', 'Barat Daya', 'Barat', 'Barat Laut'];
  const cardinal = dirs[Math.round(deg / 45) % 8];
  return `${cardinal} (~${distLabel})`;
}

export function showNpcWayfindingMenu(npc) {
  const nearMushola = MUSHOLA_LIST.reduce((best, m) => {
    const d = Math.hypot(m.x - npc.x, m.z - npc.z);
    return !best || d < best.d ? { m, d } : best;
  }, null);
  const nearSpbu = GAS_STATIONS.reduce((best, g) => {
    const d = Math.hypot(g.x - npc.x, g.z - npc.z);
    return !best || d < best.d ? { g, d } : best;
  }, null);
  const dirKosong = describeDirectionFromNpc(npc.x, npc.z, EXPLORE_ANCHORS.bangunanKosongMakam.x, EXPLORE_ANCHORS.bangunanKosongMakam.z);
  const dirKuburan = describeDirectionFromNpc(npc.x, npc.z, EXPLORE_ANCHORS.kuburanKeramat.x, EXPLORE_ANCHORS.kuburanKeramat.z);
  const dirTengah = describeDirectionFromNpc(npc.x, npc.z, EXPLORE_ANCHORS.villageMid.x, EXPLORE_ANCHORS.villageMid.z);
  const dirWarung = describeDirectionFromNpc(npc.x, npc.z, WARUNG_POS.x, WARUNG_POS.z);
  const dirMushola = nearMushola ? describeDirectionFromNpc(npc.x, npc.z, nearMushola.m.x, nearMushola.m.z) : 'Utara';
  const dirSpbu = nearSpbu ? describeDirectionFromNpc(npc.x, npc.z, nearSpbu.g.x, nearSpbu.g.z) : 'Barat Daya';

  const makeAskChoices = () => [
    {
      label: '🏚️ Arah ke Bangunan Kosong & Kuburan Keramat',
      onSelect: () => showSubtitle(npc.name, `"Lurus saja ke barat menyusuri jalur rawa ini! Bangunan-bangunan kosong ada di ${dirKosong}, lalu tepat setelahnya Kompleks Kuburan Keramat di ${dirKuburan}. Parkir di luar gapura batu ya!"`, makeAskChoices())
    },
    {
      label: '👴 Arah ke Kampung Tengah (Tetua Pak Darma)',
      onSelect: () => showSubtitle(npc.name, `"Kampung Tengah posisinya di ${dirTengah}. Kamu bisa lanjut ke barat menuju Simpang Danau Barat lalu ambil jalur lintas tengah biru muda, atau putar balik lewat rawa timur ke Simpang Utara."`, makeAskChoices())
    },
    {
      label: '🕌 Arah ke Mushola / Tempat Aman Terdekat',
      onSelect: () => showSubtitle(npc.name, `"Mushola terdekat (${nearMushola ? nearMushola.m.name : 'Mushola'}) ada di arah ${dirMushola}. Kalau dikejar pocong di area makam atau bangunan kosong, langsung masuk ke dalam mushola—hantu takkan berani mendekat!"`, makeAskChoices())
    },
    {
      label: '🍵 Arah ke Warung Mbah Sari & SPBU Utama',
      onSelect: () => showSubtitle(npc.name, `"Warung Mbah Sari ada di ${dirWarung} dekat Gerbang Hutan Awal. Sedangkan SPBU besar terdekat (${nearSpbu ? nearSpbu.g.name : 'SPBU'}) ada di ${dirSpbu}. Tekan [Tab] kapan saja untuk melihat rute warna di peta."`, makeAskChoices())
    },
    { label: '↩️ Kembali ke menu utama', onSelect: () => showSubtitle(npc.name, '"Butuh bensin eceran lagi atau ada arah lain yang ingin ditanyakan?"', getNpcDialogChoices(npc)) },
    { label: 'E. 🚶 Terima kasih, lanjut perjalanan', isLeave: true, onSelect: closeWarungDialogue }
  ];

  showSubtitle(npc.name, '"Mau tanya arah ke mana, Nak? Kebetulan aku hafal setiap kelokan hutan utara dan simpang jalan berkabut ini."', makeAskChoices());
}

export function getNpcDialogChoices(npc) {
  const choices = [];
  if (npc.id === 'kangAsep' && !RT.story.stage1HasPanelKeys) {
    choices.push({
      label: '1. 🔑 Minta Kunci Pintu Rumah Panel Listrik Pasar',
      onSelect: () => {
        RT.story.stage1KangAsepMet = true;
        RT.story.stage1HasPanelKeys = true;
        updateStoryUI();
        RT.sound.playUnlock();
        showToast('🔑 Kunci 3 Rumah Panel Pasar disimpan ke Tas!');
        showSubtitle('Kang Asep', '"Ini segenggam kunci gembok untuk pintu Rumah Indische, Kios Pak Wira, dan Ruang Genset Bianglala! Semua pintu rumah panel memang kututup rapat biar tidak dimasuki sembarang orang. Baca urutan sakelarnya di Pos Retribusi depan!"', [
          { label: '↩️ Kembali ke obrolan', onSelect: () => showSubtitle(npc.name, '"Ada lagi yang mau ditanyakan sebelum menyalakan panel?"', getNpcDialogChoices(npc)) },
          { label: 'E. 🚶 Siap Kang, aku buka rumah panelnya!', isLeave: true, onSelect: closeWarungDialogue }
        ]);
      }
    });
  }
  if (npc.id === 'mangUjang' && !RT.story.treeCleared && !RT.story.hasChainsaw) {
    choices.push({
      label: '🪚 Pinjam Gergaji Mesin untuk Pohon Tumbang',
      onSelect: () => {
        RT.story.hasChainsaw = true;
        if (typeof chainsawPickup !== 'undefined') {
          chainsawPickup.collected = true;
          chainsawPickup.mesh.visible = false;
        }
        updateStoryUI();
        RT.sound.playCheckpointChime();
        showSubtitle('Mang Ujang', '"Nah, ini gergaji mesinku masih penuh bensinnya! Pakai saja untuk memotong pohon tumbang besar di jalan utama Lembah Timur. Hati-hati saat turun di jalan gelap!"', [
          { label: '↩️ Kembali ke obrolan', onSelect: () => showSubtitle(npc.name, '"Ada lagi yang mau ditanyakan?"', getNpcDialogChoices(npc)) },
          { label: 'E. 🚶 Terima kasih, aku ke pohon tumbang!', isLeave: true, onSelect: closeWarungDialogue }
        ]);
      }
    });
  }
  if (npc.id === 'pakHendra' && !RT.story.landslideCleared && !RT.story.hasShovel) {
    choices.push({
      label: '⛏️ Pinjam Sekop & Linggis untuk Longsor Tebing',
      onSelect: () => {
        RT.story.hasShovel = true;
        if (typeof shovelPickup !== 'undefined') {
          shovelPickup.collected = true;
          shovelPickup.mesh.visible = false;
        }
        updateStoryUI();
        RT.sound.playCheckpointChime();
        showSubtitle('Pak Hendra', '"Ini sekop baja dan linggisnya! Di Jurang Tebing Sempit memang sering longsor saat hujan. Bongkar saja bongkahan batu besarnya pakai linggis ini!"', [
          { label: '↩️ Kembali ke obrolan', onSelect: () => showSubtitle(npc.name, '"Ada lagi yang mau ditanyakan?"', getNpcDialogChoices(npc)) },
          { label: 'E. 🚶 Siap Pak, aku bersihkan longsornya!', isLeave: true, onSelect: closeWarungDialogue }
        ]);
      }
    });
  }
  if (npc.id === 'pakDarma') {
    choices.push({
      label: '📜 Tanya Asal Lingkaran Kabut & Alasan Mengumpulkan 6 Barang',
      onSelect: () => {
        RT.story.metElder = true;
        updateStoryUI();
        showSubtitle('Pak Darma (Tetua Kampung)', '"Dengar baik-baik, Nak: kabut yang turun dari sore ke malam ini adalah Lingkaran Kabut. Ia mengikat sukma orang yang tersesat lewat barang-barang pribadinya yang tercecer. Selama 6 barang Raka masih tertinggal di hutan, jalan keluar untuknya tidak akan pernah terbuka!"', [
          {
            label: 'Pengemudi: "Jadi semua barang itu jangkar kabutnya?!"',
            onSelect: () => showSubtitle('Pak Darma (Tetua Kampung)', '"Benar. Kumpulkan ke-6 barang Raka untuk memutus ikatan kabutnya. Hati-hati juga, di jalan utama Lembah Timur ada pohon tumbang besar—pinjam gergaji mesin ke Mang Ujang di Simpang Tengah atau cari di Pondok Pembalak!"', getNpcDialogChoices(npc))
          },
          { label: 'E. 🚶 Mengerti Pak, aku segera bergerak!', isLeave: true, onSelect: closeWarungDialogue }
        ]);
      }
    });
  }
  if (npc.isGasKeeper) {
    choices.push({
      label: RT.player.carryingEmptyBottle ? '1. ⛽ Isi Botol Bensin Penuh' : (npc.isFuelVendor ? '1. ⛽ Beli Bensin Eceran (Isi Penuh 100%)' : '1. ⛽ Isi Tangki Mobil Penuh (100%)'),
      onSelect: () => {
        if (RT.player.carryingEmptyBottle) {
          RT.player.carryingEmptyBottle = false;
          RT.player.carryingFullBottle = true;
          updateStoryUI();
          RT.sound.playCheckpointChime();
          showSubtitle(npc.name, '"Ini bensinnya sudah penuh di botolmu. Jalan cepat tapi tetap waspada ya—kadang ada pocong mengikuti orang jalan kaki di hutan!"', [
            { label: 'E. 🚶 Terima kasih, balik ke mobil!', isLeave: true, onSelect: closeWarungDialogue }
          ]);
        } else {
          RT.story.fuel = 100;
          RT.story.lowFuelWarned = false;
          RT.story.emptyFuelWarned = false;
          updateStoryUI();
          RT.sound.playCheckpointChime();
          showSubtitle(npc.name, npc.isFuelVendor
            ? '"Bensin eceran botolan sudah dituang penuh ke tangkimu (100%)! Jangan lupa tanya arah kalau ragu sebelum lewat dusun kosong dan Kuburan Keramat di depan."'
            : `"Sudah diisi penuh 100% di ${npc.stationName || 'pom bensin'}. Hati-hati melintasi jalan berkabut malam ini!"`, getNpcDialogChoices(npc));
        }
      }
    });
  }
  if (npc.isFuelVendor) {
    choices.push({
      label: '2. 🧭 Tanya Arah Jalan ke Lokasi Sekitar',
      onSelect: () => showNpcWayfindingMenu(npc)
    });
  }
  const idxOffset = (npc.isGasKeeper ? 1 : 0) + (npc.isFuelVendor ? 1 : 0) + (npc.id === 'kangAsep' && !RT.story.stage1HasPanelKeys ? 1 : 0);
  choices.push(
    {
      label: `${idxOffset + 1}. 🗣️ Tanya cerita tempat & kabut`,
      onSelect: () => {
        const line = npc.loreLines[npc.loreIdx % npc.loreLines.length];
        npc.loreIdx++;
        showSubtitle(npc.name, line, [
          { label: '🗣️ Tanya cerita lainnya...', onSelect: () => {
            const nxtLine = npc.loreLines[npc.loreIdx % npc.loreLines.length];
            npc.loreIdx++;
            showSubtitle(npc.name, nxtLine, getNpcDialogChoices(npc));
          } },
          { label: '↩️ Kembali ke obrolan', onSelect: () => showSubtitle(npc.name, '"Ada lagi yang ingin kamu tanyakan?"', getNpcDialogChoices(npc)) },
          { label: 'E. 🚶 Pamit melanjutkan jalan', isLeave: true, onSelect: closeWarungDialogue }
        ]);
      }
    },
    {
      label: `${idxOffset + 2}. 🔎 Minta petunjuk bukti Raka`,
      onSelect: () => {
        showSubtitle(npc.name, getDynamicClueHintText(), [
          { label: '↩️ Kembali ke obrolan', onSelect: () => showSubtitle(npc.name, '"Ada lagi yang mau kamu tanyakan sebelum kabut makin pekat?"', getNpcDialogChoices(npc)) },
          { label: 'E. 🚶 Terima kasih & lanjut jalan', isLeave: true, onSelect: closeWarungDialogue }
        ]);
      }
    },
    {
      label: npc.canWarm && !npc.warmed ? `${idxOffset + 3}. 🔥 Hangatkan diri di api unggun (+Fokus)` : (npc.isFuelVendor ? `${idxOffset + 3}. 💡 Minta saran keselamatan malam` : `${idxOffset + 3}. 🧭 Tanya Arah Jalan`),
      onSelect: () => {
        if (npc.canWarm && !npc.warmed) {
          npc.warmed = true;
          RT.story.sanity = Math.min(100, RT.story.sanity + 22);
          updateStoryUI();
          RT.sound.playCheckpointChime();
          showSubtitle(npc.name, `"Duduklah sebentar dekat api unggun, biar tenang lagi pikiranmu." (+22% Fokus) — ${npc.tipText}`, getNpcDialogChoices(npc));
        } else if (!npc.isFuelVendor) {
          showNpcWayfindingMenu(npc);
        } else {
          showSubtitle(npc.name, npc.tipText, getNpcDialogChoices(npc));
        }
      }
    },
    {
      label: 'E. 🚶 Pamit & Lanjutkan Perjalanan',
      isLeave: true,
      onSelect: closeWarungDialogue
    }
  );
  return choices;
}

export function startNpcDialogue(npc) {
  RT.storyQueue.length = 0;
  RT.player.inDialogue = true;
  RT.player.talkingTarget = { x: npc.x, z: npc.z };
  RT.touchState.left = false; RT.touchState.right = false; RT.touchState.gas = false; RT.touchState.brake = false; RT.touchState.sprint = false;
  RT.touchState.analogX = 0; RT.touchState.analogY = 0; RT.touchState.analogActive = false; RT.touchState.analogPointerId = null;
  if (npc.id === 'pakDarma' && !RT.story.metElder) {
    RT.story.metElder = true;
    updateStoryUI();
    RT.sound.playCheckpointChime();
    showSubtitle(`${npc.name} (Tetua Kampung Tengah)`, '"Akhirnya kamu datang juga. Kamu pasti mencari Raka, kan? Dengar—kabut yang makin gelap malam ini mengikat langkahnya lewat 6 barang miliknya yang tercecer. Kumpulkan semua barang itu untuk memutus ikatan Lingkaran Kabut! Oh ya, jalan utama Lembah Timur juga tertutup pohon tumbang—pinjam gergaji ke Mang Ujang di Simpang Tengah!"', getNpcDialogChoices(npc));
    return;
  }
  if (npc.id === 'kangAsep' && !RT.story.stage1KangAsepMet) {
    RT.story.stage1KangAsepMet = true;
    updateStoryUI();
    RT.sound.playCheckpointChime();
  }
  showSubtitle(`${npc.name} (${npc.role})`, npc.greeting, getNpcDialogChoices(npc));
}

const DRIVING_HINT_HTML = '<span class="kbd">W</span><span class="kbd">A</span><span class="kbd">S</span><span class="kbd">D</span> Mengemudi &nbsp;•&nbsp; <span class="kbd">E</span> Turun / Interaksi &nbsp;•&nbsp; <span class="kbd">Spasi</span> Drift &nbsp;•&nbsp; <span class="kbd">Q</span> Sein &nbsp;•&nbsp; <span class="kbd">F</span> Klakson &nbsp;•&nbsp; <span class="kbd">Tab</span> Peta &nbsp;•&nbsp; Seret Mouse: Tengok';
const WALKING_HINT_HTML = '<span class="kbd">W</span><span class="kbd">A</span><span class="kbd">S</span><span class="kbd">D</span> Jalan &nbsp;•&nbsp; <span class="kbd">Shift</span> Lari &nbsp;•&nbsp; <span class="kbd">C</span> Jongkok &nbsp;•&nbsp; <span class="kbd">L</span> Senter &nbsp;•&nbsp; <span class="kbd">E</span> Interaksi / Angkat Benda &nbsp;•&nbsp; <span class="kbd">Klik Kiri</span> Pukul / Lempar &nbsp;•&nbsp; <span class="kbd">Tab</span> Peta';

export function syncTouchLayoutForFoot() {
  const onFoot = !!RT.player.onFoot;
  const carCluster = document.getElementById('hud-car-cluster');
  if (carCluster) carCluster.style.display = onFoot ? 'none' : '';
  ['btn-cruise', 'btn-cam', 'btn-control-mode', 'tile-horn'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.display = onFoot ? 'none' : '';
  });
  const btnLights = document.getElementById('btn-lights');
  if (btnLights) {
    if (onFoot) {
      btnLights.innerHTML = `🔦 Senter: ${RT.player.flashlightOn ? 'Nyala' : 'Mati'} <span class="kbd">L</span>`;
      btnLights.classList.toggle('active', RT.player.flashlightOn);
    } else {
      btnLights.innerHTML = `Lampu: <span id="lbl-lights">${['Mati', 'Dekat', 'Jauh'][RT.lightsMode]}</span> <span class="kbd">L</span>`;
      btnLights.classList.toggle('active', RT.lightsMode > 0);
    }
  }
  const hintEl = document.getElementById('hud-controls-hint');
  if (hintEl) hintEl.innerHTML = onFoot ? WALKING_HINT_HTML : DRIVING_HINT_HTML;

  const isTouchMode = RT.controlMode === 'touch-analog' || RT.controlMode === 'touch-btn' || RT.controlMode === 'touch-wheel' || RT.controlMode === 'gyro';
  if (!isTouchMode) return;
  const rTouchEl = document.getElementById('touch-right-cluster');
  if (rTouchEl) {
    rTouchEl.classList.toggle('on-foot-arc', !!(RT.isMobileDevice && RT.player.onFoot));
    rTouchEl.classList.toggle('on-drive-arc', !!(RT.isMobileDevice && !RT.player.onFoot));
  }
  const isAnalog = RT.controlMode === 'touch-analog';
  const analogPadEl = document.getElementById('touch-analog-pad');
  if (analogPadEl) analogPadEl.classList.toggle('active', isAnalog);
  document.getElementById('touch-steer-pad').style.display = (!isAnalog && (RT.player.onFoot || RT.controlMode === 'touch-btn')) ? 'flex' : 'none';
  document.getElementById('touch-wheel-pad').classList.toggle('active', !RT.player.onFoot && RT.controlMode === 'touch-wheel');
  document.getElementById('touch-gyro-badge').style.display = (!RT.player.onFoot && RT.controlMode === 'gyro') ? 'flex' : 'none';
  const gasBtn = document.getElementById('touch-gas');
  const brkBtn = document.getElementById('touch-brake');
  if (gasBtn) gasBtn.style.display = (RT.player.onFoot && isAnalog) ? 'none' : 'flex';
  if (brkBtn) brkBtn.style.display = (RT.player.onFoot && isAnalog) ? 'none' : 'flex';
  ['touch-attack', 'touch-flashlight', 'touch-crouch', 'touch-sprint'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('show', RT.player.onFoot);
  });
  const weapBtn = document.getElementById('touch-weapon');
  if (weapBtn) {
    const hasAlt = !!(RT.story?.hasCrowbar || RT.story?.hasChainsaw || RT.story?.hasPistol || RT.story?.hasShotgun);
    weapBtn.classList.toggle('show', !!(RT.player.onFoot && hasAlt));
  }
  const atkIco = document.getElementById('ico-touch-attack');
  const atkLbl = document.getElementById('lbl-touch-attack');
  const gNow = RT.story?.activeGear;
  if (atkIco && atkLbl) {
    if (RT.carriedProp) {
      atkIco.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="M3.3 7l8.7 5 8.7-5"/><path d="M12 22V12"/></svg>';
      atkLbl.textContent = 'LEMPAR';
    } else if (gNow === 'shotgun' && RT.story?.hasShotgun) {
      atkIco.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/></svg>';
      atkLbl.textContent = `SHOTGUN (${RT.story?.shotgunAmmo ?? 0})`;
    } else if (gNow === 'pistol' && RT.story?.hasPistol) {
      atkIco.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/></svg>';
      atkLbl.textContent = `TEMBAK (${RT.story?.pistolAmmo ?? 0})`;
    } else if (RT.story?.hasCrowbar || RT.story?.hasChainsaw) {
      atkIco.innerHTML = '<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/></svg>';
      atkLbl.textContent = 'PUKUL';
    } else {
      atkIco.innerHTML = '<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/></svg>';
      atkLbl.textContent = 'SERANG';
    }
  }
  const flBtn = document.getElementById('touch-flashlight');
  if (flBtn) flBtn.classList.toggle('on', RT.player.flashlightOn);
  const crBtn = document.getElementById('touch-crouch');
  if (crBtn) crBtn.classList.toggle('on', RT.player.crouching);
  const gLbl = document.getElementById('lbl-touch-gas');
  const bLbl = document.getElementById('lbl-touch-brake');
  if (gLbl) gLbl.textContent = RT.player.onFoot ? 'MAJU' : 'GAS';
  if (bLbl) bLbl.textContent = RT.player.onFoot ? 'MUNDUR' : 'REM';
}

export function triggerPocongAmbush(centerX, centerZ, zoneObj, immediateChase = true, isRoadStalk = false) {
  if (RT.story.mode !== 'horror') return;
  setPocongVariant(hunterPocong, Math.floor(Math.random() * 4));
  let spawnPt = null;
  if (zoneObj && zoneObj.patPts && zoneObj.patPts.length > 0) {
    // Pick a patrol point at least 14m away from the player for natural ambush!
    const farPts = zoneObj.patPts.filter((pt) => Math.hypot(pt.x - centerX, pt.z - centerZ) > 13.5);
    const pool = farPts.length > 0 ? farPts : zoneObj.patPts;
    spawnPt = pool[Math.floor(Math.random() * pool.length)];
  } else {
    const ang = Math.random() * Math.PI * 2;
    const r = isRoadStalk ? (21 + Math.random() * 5) : (18 + Math.random() * 10);
    spawnPt = { x: centerX + Math.cos(ang) * r, z: centerZ + Math.sin(ang) * r };
  }
  hunterPocong.x = spawnPt.x;
  hunterPocong.z = spawnPt.z;
  hunterPocong.y = sampleVisualTerrainSurfaceY(spawnPt.x, spawnPt.z, RT.player.y);
  hunterPocong.active = true;
  hunterPocong.zoneId = zoneObj ? zoneObj.id : null;
  hunterPocong.roadStalk = !!isRoadStalk;
  hunterPocong.state = immediateChase ? 'chase' : 'patrol';
  hunterPocong.targetX = centerX;
  hunterPocong.targetZ = centerZ;
  hunterPocong.searchTimer = 0;
  hunterPocong.alertTimer = immediateChase ? 0.80 : 0;
  hunterPocong.mesh.position.set(hunterPocong.x, hunterPocong.y, hunterPocong.z);
  setGhostOpacity(hunterPocong, 1.0);
  hunterPocong.mesh.visible = true;
  if (immediateChase) {
    RT.sound.playHorrorSting();
    RT.story.flickerTimer = 1.25;
  }
}

export function deactivateHunterPocong() {
  hunterPocong.active = false;
  hunterPocong.roadStalk = false;
  hunterPocong.state = 'idle';
  hunterPocong.alertTimer = 0;
  hunterPocong.mesh.visible = false;
}

export function exitCarToFoot() {
  if (RT.player.onFoot) return;
  RT.car.speed = 0;
  RT.car.knockVx = 0;
  RT.car.knockVz = 0;
  RT.cruiseEnabled = false;
  document.getElementById('btn-cruise').classList.remove('active');
  RT.player.onFoot = true;
  RT.player.inDialogue = false;
  RT.player.crouching = false;
  RT.player.isHidden = false;
  RT.player.lingerTimer = 0;
  RT.player.roadAmbushTimer = 0;
  if (RT.story.mode === 'horror' && RT.story.fuel <= 0.2 && !RT.player.carryingFullBottle) {
    RT.player.carryingEmptyBottle = true;
  }
  RT.player.flashlightOn = RT.timeIdx >= 3; // Auto switch on pocket flashlight in night/fog
  cockpitGroup.visible = false;
  exteriorBodyGroup.visible = true;
  const cosH = Math.cos(RT.car.heading), sinH = Math.sin(RT.car.heading);
  const exitCandidates = [
    [RT.car.x - cosH * 1.85, RT.car.z + sinH * 1.85], // Driver left
    [RT.car.x + cosH * 1.85, RT.car.z - sinH * 1.85], // Passenger right
    [RT.car.x + sinH * 2.75, RT.car.z + cosH * 2.75], // Behind car
    [RT.car.x - sinH * 2.75, RT.car.z - cosH * 2.75]  // Front of car
  ];
  let bestEx = exitCandidates[0][0], bestEz = exitCandidates[0][1];
  for (let ei = 0; ei < exitCandidates.length; ei++) {
    const [cx, cz] = exitCandidates[ei];
    const gY = computeWorldTerrainHeight(cx, cz);
    const [wx, wz] = resolveWalkBoxes(cx, cz, 0.45, false, gY);
    const obs = resolveCircleObstacles(wx, wz, 0.45);
    if (Math.hypot(obs.x - cx, obs.z - cz) < 0.08) {
      bestEx = obs.x; bestEz = obs.z; break;
    }
    if (ei === 0) { bestEx = obs.x; bestEz = obs.z; }
  }
  RT.player.x = bestEx;
  RT.player.z = bestEz;
  const rawExitY = sampleVisualTerrainSurfaceY(RT.player.x, RT.player.z);
  const lakeDExit = Math.hypot((RT.player.x - LAKE_CENTER_X) / 1.25, RT.player.z - LAKE_CENTER_Z);
  const swampDExit = Math.hypot((RT.player.x - SWAMP_CENTER_X) / 1.45, RT.player.z - SWAMP_CENTER_Z);
  const exitWaterSurf = lakeDExit < 134 && rawExitY < LAKE_WATER_Y + 0.1
    ? LAKE_WATER_Y
    : (swampDExit < 162 && rawExitY < SWAMP_WATER_Y + 0.1 ? SWAMP_WATER_Y : null);
  RT.player.y = exitWaterSurf !== null ? Math.max(rawExitY, exitWaterSurf - 0.88) : rawExitY;
  RT.player.inWater = exitWaterSurf !== null;
  if (RT.story.nearWarung) {
    RT.player.yaw = Math.atan2(RT.player.x - _mbahWorldPos.x, RT.player.z - _mbahWorldPos.z);
  } else {
    RT.player.yaw = RT.car.heading;
  }
  RT.player.pitch = -0.02;
  RT.player.vx = 0;
  RT.player.vz = 0;
  RT.player.camYaw = RT.player.yaw;
  RT.player.camPitch = RT.player.pitch;
  RT.player.bobPhase = 0;
  syncTouchLayoutForFoot();
  if (RT.player.carryingEmptyBottle) {
    showSubtitle('Pengemudi', '"Botol kosong sudah kubawa. Aku harus jalan menyusuri hutan mencari Pom Bensin terdekat (ikon ⛽ di peta)!"', null, 5.2);
  } else if (RT.story.nearWarung) {
    showSubtitle('Pengemudi', '"Ada Warung Mbah Sari... Coba jalan ke konter dan ngobrol dulu."', null, 3.8);
  } else {
    const nearZ = exploreZones.find((ez) => Math.hypot(RT.car.x - ez.x, RT.car.z - ez.z) < ez.radius + 22);
    if (nearZ) {
      showSubtitle('Pengemudi', `"Jalan kaki masuk ke ${nearZ.name}... Nyalakan/matikan senter (L) dan hati-hati."`, null, 4.2);
    }
  }
}

export function enterCarFromFoot() {
  if (!RT.player.onFoot) return;
  closeWarungDialogue();
  const refilledFromBottle = RT.player.carryingFullBottle;
  if (refilledFromBottle) {
    RT.story.fuel = Math.max(RT.story.fuel, 45);
    RT.story.lowFuelWarned = false;
    RT.story.emptyFuelWarned = false;
  }
  RT.player.onFoot = false;
  RT.player.crouching = false;
  RT.player.flashlightOn = false;
  RT.player.isHidden = false;
  RT.player.carryingEmptyBottle = false;
  RT.player.carryingFullBottle = false;
  RT.player.caughtTimer = 0;
  RT.player.knockdown = false;
  RT.player.knockdownTimer = 0;
  RT.player.knockbackVx = 0;
  RT.player.knockbackVz = 0;
  RT.player.knockRoll = 0;
  RT.player.ghostGraceTimer = 0;
  RT.player.outdoorWalkTimer = 0;
  RT.player.cricketEnv = 0;
  heldBottleGroup.visible = false;
  if (RT.carriedProp) dropCarriedProp();
  syncPovCarriedMesh(null);
  document.getElementById('jumpscare-flash')?.classList.remove('active');
  document.getElementById('knockdown-overlay')?.classList.remove('open');
  flashlightSpot.intensity = 0;
  flashlightBounce.intensity = 0;
  povFlashlightGroup.visible = false;
  povCrowbarGroup.visible = false;
  povChainsawGroup.visible = false;
  povPistolGroup.visible = false;
  povShotgunGroup.visible = false;
  povFistGroup.visible = false;
  deactivateHunterPocong();
  RT.sound?.setGhostWhisper?.(0);
  exteriorBodyGroup.visible = false;
  cockpitGroup.visible = RT.camMode === 0;
  RT.mouseState.lookYaw = 0;
  RT.mouseState.lookPitch = 0;
  syncTouchLayoutForFoot();
  if (refilledFromBottle) {
    RT.sound.playCheckpointChime();
    showSubtitle('Pengemudi', '"Bensin dari botol berhasil dituang! Mesinnya menyala lagi—sebaiknya langsung isi penuh saat lewat Pom Bensin atau Warung."', null, 5.0);
  } else if (RT.story.mode === 'horror' && RT.story.stage1SafeUnlocked && !RT.story.stage1CarTwistShown) {
    RT.story.stage1CarTwistShown = true;
    RT.sound.playHorrorSting();
    RT.sound.setRadioStatic(0.40);
    setTimeout(() => RT.sound.setRadioStatic(0), 2000);
    showToast('✋ Bekas telapak tangan berkabut muncul sebentar di kaca depan!');
    showSubtitle('Pengemudi', '"Hah?! Ada bekas telapak tangan basah di kaca depan... Dan radio berdesis dari arah Gapura Kebun Teh Atas! Aku harus ke Stage 2 sekarang!"', null, 5.8);
  }
}

export function triggerSompralViolation(reason, severity = 1) {
  if (!RT.story || RT.story.mode !== 'horror') return;
  RT.story.sompralCount = (RT.story.sompralCount || 0) + severity;
  RT.story.sanity = Math.max(8, (RT.story.sanity ?? 100) - 10 * severity);
  RT.story.flickerTimer = Math.max(RT.story.flickerTimer || 0, 3.6);
  const ff = document.getElementById('fail-flash');
  if (ff) {
    ff.classList.add('active');
    setTimeout(() => ff.classList.remove('active'), 320);
  }
  RT.sound.playHorrorSting();
  RT.sound.setRadioStatic(0.38);
  setTimeout(() => RT.sound.setRadioStatic(0), 1600);
  showToast(`⚠️ Pantangan Dilanggar (Sompral ${RT.story.sompralCount}): ${reason}`);
  showSubtitle('Pantangan Desa (Pamali)', `"${reason} Udara mendadak dingin—senter berkedip dan sesuatu mulai mencarimu di balik kabut!"`, null, 4.8);
  if (RT.story.sompralCount >= 2 && !hunterPocong.active) {
    const px = RT.player.onFoot ? RT.player.x : RT.car.x;
    const pz = RT.player.onFoot ? RT.player.z : RT.car.z;
    triggerPocongAmbush(px, pz, null, RT.story.sompralCount >= 3, !RT.player.onFoot);
  }
  updateStoryUI();
}

export function getAvailableAction() {
  if (RT.isPaused || RT.player.caughtTimer > 0 || RT.player.knockdown) return null;
  if (RT.player.onFoot) {
    if (RT.player.inDialogue) {
      if (RT.activeDialogueChoices && RT.activeDialogueChoices.length === 1) {
        return { type: 'dialogue-next', label: 'Lanjutkan Percakapan' };
      }
      return { type: 'dialogue-close', label: 'Tutup Obrolan' };
    }
    // Chainsaw pickup at Pondok Pembalak
    if (RT.story.mode === 'horror' && !RT.story.hasChainsaw && !RT.story.treeCleared && typeof chainsawPickup !== 'undefined' && !chainsawPickup.collected && Math.hypot(RT.player.x - chainsawPickup.x, RT.player.z - chainsawPickup.z) < 2.8) {
      return { type: 'take-chainsaw', label: 'Ambil Gergaji Mesin' };
    }
    // Shovel & crowbar pickup at SPBU Pinus
    if (RT.story.mode === 'horror' && !RT.story.hasShovel && !RT.story.landslideCleared && typeof shovelPickup !== 'undefined' && !shovelPickup.collected && Math.hypot(RT.player.x - shovelPickup.x, RT.player.z - shovelPickup.z) < 2.8) {
      return { type: 'take-shovel', label: 'Ambil Sekop & Linggis' };
    }
    // Fallen tree roadblock interaction
    if (!RT.story.treeCleared && typeof fallenTreeObj !== 'undefined') {
      const ftf = fallenTreeObj.frame;
      const dx = RT.player.x - fallenTreeObj.x, dz = RT.player.z - fallenTreeObj.z;
      const lDist = Math.abs(dx * ftf.tx + dz * ftf.tz);
      const rDist = Math.abs(dx * ftf.rx + dz * ftf.rz);
      if (lDist < 5.2 && rDist < 26.0) {
        return { type: RT.story.hasChainsaw ? 'clear-tree' : 'inspect-tree', label: RT.story.hasChainsaw ? '🪚 Potong & Singkirkan Pohon Tumbang' : 'Periksa Pohon Tumbang' };
      }
    }
    // Landslide roadblock interaction
    if (!RT.story.landslideCleared && typeof landslideObj !== 'undefined') {
      const lsf = landslideObj.frame;
      const dx = RT.player.x - landslideObj.x, dz = RT.player.z - landslideObj.z;
      const lDist = Math.abs(dx * lsf.tx + dz * lsf.tz);
      const rDist = Math.abs(dx * lsf.rx + dz * lsf.rz);
      if (lDist < 5.8 && rDist < 22.0) {
        return { type: RT.story.hasShovel ? 'clear-landslide' : 'inspect-landslide', label: RT.story.hasShovel ? '⛏️ Bersihkan Longsoran Tebing' : 'Periksa Longsoran Tebing' };
      }
    }
    // Dropped key / item from a defeated NPC
    const npcDropItem = getNearbyDroppedPickup(RT.player.x, RT.player.z, RT.player.y, 2.7);
    if (npcDropItem) {
      return { type: 'pickup-npc-drop', dropItem: npcDropItem, label: npcDropItem.label };
    }
    // Key pickup
    if (RT.story.mode === 'horror' && !villageKeyItem.collected && Math.hypot(RT.player.x - villageKeyItem.x, RT.player.z - villageKeyItem.z) < 2.6) {
      return { type: 'take-key', label: 'Ambil Kunci Rumah Tetua' };
    }
    // Locked door interaction
    if (villageDoorObj && !villageDoorObj.unlocked && Math.hypot(RT.player.x - villageDoorObj.x, RT.player.z - villageDoorObj.z) < 2.7) {
      return { type: 'unlock-door', label: villageKeyItem.collected ? 'Buka Gembok Rumah Tetua' : 'Terkunci (Butuh Kunci di Kampung)' };
    }
    // Colonial House interactive doors ([E] Buka / Tutup Pintu)
    if (typeof colonialDoors !== 'undefined' && colonialDoors.length > 0) {
      for (let i = 0; i < colonialDoors.length; i++) {
        const cd = colonialDoors[i];
        if (Math.hypot(RT.player.x - cd.wx, RT.player.z - cd.wz) < 2.65) {
          return {
            type: 'colonial-door',
            door: cd,
            label: cd.isOpen ? `🚪 Tutup ${cd.label || 'Pintu Rumah'}` : `🚪 Buka ${cd.label || 'Pintu Rumah'}`
          };
        }
      }
    }
    // Clue pickup
    if (RT.story.mode === 'horror') {
      for (let i = 0; i < CLUES.length; i++) {
        const cl = CLUES[i];
        if (!cl.collected && Math.hypot(RT.player.x - cl.x, RT.player.z - cl.z) < 2.7) {
          return { type: 'take-clue', clue: cl, label: `Ambil ${cl.title}` };
        }
      }
    }
    // Dynamic outer sector interactables
    if (window.__GAME_SECTOR_SYS && Array.isArray(window.__GAME_SECTOR_SYS.activeSectorInteractables)) {
      const secList = window.__GAME_SECTOR_SYS.activeSectorInteractables;
      for (let i = 0; i < secList.length; i++) {
        const it = secList[i];
        if (it.canInteract && it.canInteract() && Math.hypot(RT.player.x - it.x, RT.player.z - it.z) < (it.radius || 3.5)) {
          return { type: 'sector-interact', sectorItem: it, label: typeof it.label === 'function' ? it.label() : it.label };
        }
      }
    }
    let nearNpc = null, nearNpcDist = 4.5;
    for (let i = 0; i < NPCS.length; i++) {
      const n = NPCS[i];
      if (n.hitState && n.hitState !== 'idle') continue;
      const nd = Math.hypot(RT.player.x - n.x, RT.player.z - n.z);
      if (nd < nearNpcDist) { nearNpcDist = nd; nearNpc = n; }
    }
    const distMbah = Math.hypot(RT.player.x - _mbahWorldPos.x, RT.player.z - _mbahWorldPos.z);
    const distCar = Math.hypot(RT.player.x - RT.car.x, RT.player.z - RT.car.z);
    if (distMbah < 4.8 && !RT.mbahDown) return { type: 'talk-mbah', label: 'Ngobrol dengan Mbah Sari' };
    if (nearNpc) return { type: 'talk-npc', npc: nearNpc, label: `Ngobrol dengan ${nearNpc.name}` };
    if (distCar < 4.4) {
      if (RT.player.carryingFullBottle) return { type: 'enter-car', label: 'Tuang Botol Bensin & Masuk Mobil' };
      if (RT.story.mode === 'horror' && RT.story.fuel <= 0.2) return { type: 'enter-car', label: 'Masuk Mobil (Bensin Kosong)' };
      return { type: 'enter-car', label: 'Masuk ke Mobil (Zona Aman)' };
    }
    if (RT.carriedProp) {
      return { type: 'drop-prop', label: `📦 Taruh ${getPropDisplayName(RT.carriedProp)} (Klik Kiri: Lempar)` };
    }
    const nearProp = findNearbyThrowableProp(RT.player.x, RT.player.z, RT.player.y, 2.35);
    if (nearProp) {
      return { type: 'pickup-prop', prop: nearProp, label: `📦 Angkat ${getPropDisplayName(nearProp)} (Lempar Klik Kiri)` };
    }
    return null;
  }
  const speedAbs = Math.abs(RT.car.speed);
  if (RT.story.mode === 'horror' && RT.story.fuel <= 0.2 && speedAbs < 5.0) return { type: 'exit-car', label: 'Turun Bawa Botol Cari Pom Bensin' };
  if (RT.story.nearWarung && speedAbs < 6.5) return { type: 'exit-car', label: 'Turun & Jalan ke Warung' };
  const nearExp = exploreZones.find((ez) => Math.hypot(RT.car.x - ez.x, RT.car.z - ez.z) < ez.radius + 20);
  if (nearExp && speedAbs < 7.0) return { type: 'exit-car', label: `Turun Masuk ${nearExp.name}` };
  if (window.__GAME_SECTOR_SYS && Array.isArray(window.__GAME_SECTOR_SYS.activeSectorInteractables) && speedAbs < 6.5) {
    const nearSecIt = window.__GAME_SECTOR_SYS.activeSectorInteractables.find((it) => it.canInteract && it.canInteract() && Math.hypot(RT.car.x - it.x, RT.car.z - it.z) < (it.radius || 3.5) + 12.0);
    if (nearSecIt) return { type: 'exit-car', label: 'Turun Jalankan Misi Sektor' };
  }
  const nearLoneNpc = NPCS.find((n) => Math.hypot(RT.car.x - n.x, RT.car.z - n.z) < 20);
  if (nearLoneNpc && speedAbs < 6.5) return { type: 'exit-car', label: `Turun & Temui ${nearLoneNpc.name}` };
  if (!RT.story.treeCleared && typeof fallenTreeObj !== 'undefined' && Math.hypot(RT.car.x - fallenTreeObj.x, RT.car.z - fallenTreeObj.z) < 15 && speedAbs < 6.5) {
    return { type: 'exit-car', label: RT.story.hasChainsaw ? 'Turun Potong Pohon Tumbang' : 'Turun Periksa Pohon Tumbang' };
  }
  if (!RT.story.landslideCleared && typeof landslideObj !== 'undefined' && Math.hypot(RT.car.x - landslideObj.x, RT.car.z - landslideObj.z) < 15 && speedAbs < 6.5) {
    return { type: 'exit-car', label: RT.story.hasShovel ? 'Turun Bersihkan Longsoran' : 'Turun Periksa Longsor Tebing' };
  }
  if (speedAbs < 1.2) return { type: 'exit-car', label: 'Turun dari Mobil' };
  return null;
}

export function executeAction(act) {
  if (!act) return;
  RT.sound.init();
  if (act.type === 'exit-car') exitCarToFoot();
  else if (act.type === 'enter-car') enterCarFromFoot();
  else if (act.type === 'talk-mbah') startWarungDialogue();
  else if (act.type === 'talk-npc' && act.npc) startNpcDialogue(act.npc);
  else if (act.type === 'pickup-npc-drop' && act.dropItem) collectDroppedPickup(act.dropItem);
  else if (act.type === 'take-chainsaw') {
    RT.story.hasChainsaw = true;
    if (typeof chainsawPickup !== 'undefined') {
      chainsawPickup.collected = true;
      chainsawPickup.mesh.visible = false;
    }
    RT.sound.playUnlock();
    showToast('🪚 Gergaji Mesin diambil! Tekan [3] saat jalan kaki untuk dipakai bertarung!');
    showSubtitle('Pengemudi', '"Gergaji mesin! Kuat untuk memotong pohon tumbang Lembah Timur—dan bisa diayunkan menebas monster mutan lewat tombol [3]!"', null, 5.2);
    updateStoryUI();
  } else if (act.type === 'inspect-tree') {
    RT.story.treeInspected = true;
    RT.sound.playNoiseTrap(false);
    showSubtitle('Pengemudi', '"Batang pohon tumbang ini terlalu besar untuk didorong! Aku butuh Gergaji Mesin—coba pinjam ke Mang Ujang di Simpang Tengah atau cari di Pondok Pembalak."', null, 5.6);
    updateStoryUI();
  } else if (act.type === 'clear-tree') {
    RT.story.treeCleared = true;
    if (typeof fallenTreeObj !== 'undefined') fallenTreeObj.group.visible = false;
    walkBoxes.forEach((wb) => { if (wb.keyTag === 'fallen-tree-block') wb.enabled = false; });
    RT.sound.playCheckpointChime();
    showSubtitle('Pengemudi', '"Brrmmm—KRAK! Batang pohon tumbang berhasil dipotong dan disingkirkan. Jalan utama kembali terbuka!"', null, 5.2);
    updateStoryUI();
  } else if (act.type === 'take-shovel') {
    RT.story.hasShovel = true;
    if (typeof shovelPickup !== 'undefined') {
      shovelPickup.collected = true;
      shovelPickup.mesh.visible = false;
    }
    RT.sound.playUnlock();
    showSubtitle('Pengemudi', '"Sekop baja dan linggis! Ini bisa dipakai untuk membongkar batu longsoran di Jurang Tebing Sempit."', null, 4.8);
    updateStoryUI();
  } else if (act.type === 'inspect-landslide') {
    RT.story.landslideInspected = true;
    RT.sound.playNoiseTrap(false);
    showSubtitle('Pengemudi', '"Tebing longsor menutup seluruh badan jalan jurang! Aku butuh Sekop & Linggis—coba pinjam ke Pak Hendra di Pos Tepi Danau atau cari di SPBU Pegunungan Pinus."', null, 5.8);
    updateStoryUI();
  } else if (act.type === 'clear-landslide') {
    RT.story.landslideCleared = true;
    if (typeof landslideObj !== 'undefined') landslideObj.group.visible = false;
    walkBoxes.forEach((wb) => { if (wb.keyTag === 'landslide-block') wb.enabled = false; });
    RT.sound.playCheckpointChime();
    showSubtitle('Pengemudi', '"KRAK—! Batu besar dan tanah longsoran berhasil disingkirkan ke sisi tebing. Jalan jurang kembali bisa dilewati!"', null, 5.2);
    updateStoryUI();
  } else if (act.type === 'colonial-door' && act.door) {
    const cd = act.door;
    if (cd.isOpen && cd.walkBox) {
      // Prevent closing door directly onto player body so player never clips through
      const b = cd.walkBox;
      const dx = RT.player.x - b.cx, dz = RT.player.z - b.cz;
      const lx = dx * b.cos - dz * b.sin, lz = dx * b.sin + dz * b.cos;
      if (Math.abs(lx) < b.hx + 0.42 && Math.abs(lz) < b.hz + 0.46) {
        const pushZ = lz >= 0 ? (b.hz + 0.50) : -(b.hz + 0.50);
        RT.player.x = b.cx + lx * b.cos + pushZ * b.sin;
        RT.player.z = b.cz - lx * b.sin + pushZ * b.cos;
      }
    }
    cd.isOpen = !cd.isOpen;
    cd.targetAngle = cd.isOpen ? (cd.openAngle || 1.62) : 0;
    if (cd.walkBox) cd.walkBox.enabled = !cd.isOpen;
    RT.sound.playUnlock();
    showToast(cd.isOpen ? `🚪 ${cd.label || 'Pintu'} dibuka` : `🚪 ${cd.label || 'Pintu'} ditutup`);
  } else if (act.type === 'take-key') {
    villageKeyItem.collected = true;
    villageKeyItem.mesh.visible = false;
    RT.sound.playUnlock();
    showSubtitle('Pengemudi', '"Kunci berkarat... Pasti ini kunci gembok Rumah Tetua di ujung kampung!"', null, 4.5);
    updateStoryUI();
  } else if (act.type === 'unlock-door') {
    if (villageKeyItem.collected) {
      villageDoorObj.unlocked = true;
      villageDoorObj.doorMesh.visible = false;
      villageDoorObj.lockMesh.visible = false;
      walkBoxes.forEach((wb) => { if (wb.keyTag === 'locked-house-door') wb.enabled = false; });
      RT.sound.playUnlock();
      showSubtitle('Pengemudi', '"Pintunya terbuka... Baunya pengap, apa barang Raka ada di dalam?"', null, 4.2);
    } else {
      RT.sound.playNoiseTrap(false);
      showSubtitle('Pengemudi', '"Digembok rapat... Kuncinya pasti tercecer di sekitar Pos Ronda atau rumah lain di kampung."', null, 4.2);
    }
  } else if (act.type === 'take-clue' && act.clue && !act.clue.collected) {
    const cl = act.clue;
    cl.collected = true;
    if (cl.mesh) cl.mesh.visible = false;
    RT.story.cluesFound += 1;
    RT.sound.playCollectClue();
    if (cl.id === 2 || cl.id === 3) {
      saveDocToInventory({
        id: `clue-doc-${cl.id}`,
        title: cl.title,
        source: 'Barang Bukti Raka',
        style: 'handwritten',
        header: cl.id === 3 ? 'BUKU HARIAN RAKA' : 'BALIK FOTO LAMA',
        subHeader: 'Tulisan Tangan Raka',
        lines: [cl.text],
        stamp: 'BUKTI',
        footerNote: 'Tersimpan di Tas Barang Temuan.'
      });
    }
    showSubtitle('Pengemudi', `"(${RT.story.cluesFound}/6) ${cl.title}: ${cl.text}"`, null, 6.2);
    if (cl.highRisk) {
      const zObj = exploreZones.find((ez) => ez.id === cl.zoneId);
      triggerPocongAmbush(RT.player.x, RT.player.z, zObj, true);
    }
    updateStoryUI();
  } else if (act.type === 'sector-interact' && act.sectorItem) {
    act.sectorItem.onInteract();
  } else if (act.type === 'pickup-prop' && act.prop) {
    pickupEnvironmentProp(act.prop);
  } else if (act.type === 'drop-prop') {
    dropCarriedProp();
  } else if (act.type === 'dialogue-next' && RT.activeDialogueChoices && RT.activeDialogueChoices[0]) {
    RT.activeDialogueChoices[0].onSelect();
  } else if (act.type === 'dialogue-close') closeWarungDialogue();
}

export function updateStoryUI() {
  const sh = document.getElementById('story-hud');
  const hv = document.getElementById('horror-vignette');
  const fh = document.getElementById('foot-hud-row');
  const isHorror = RT.story.mode === 'horror';
  sh.style.display = isHorror ? 'flex' : 'none';
  if (!isHorror) {
    hv.style.opacity = '0';
    return;
  }
  const barHp = document.getElementById('bar-hp');
  if (barHp) barHp.style.width = `${Math.max(0, Math.min(100, RT.story.hp ?? 100))}%`;
  const barFuel = document.getElementById('bar-fuel');
  if (barFuel) barFuel.style.width = `${Math.max(0, Math.min(100, RT.story.fuel))}%`;
  const barStTop = document.getElementById('bar-stamina-top');
  if (barStTop) barStTop.style.width = `${Math.max(0, Math.min(100, RT.player.stamina ?? 100))}%`;
  const barSanity = document.getElementById('bar-sanity');
  if (barSanity) barSanity.style.width = `${Math.max(0, Math.min(100, RT.story.sanity))}%`;
  const cluesBadge = document.getElementById('story-clues-badge');
  if (cluesBadge) cluesBadge.textContent = `S${RT.story.unlockedStage || 1}`;
  if (sh) sh.classList.toggle('is-on-foot', !!RT.player.onFoot);

  if (fh) {
    fh.classList.toggle('show', RT.player.onFoot);
    if (RT.player.onFoot) {
      const barSt = document.getElementById('bar-stamina');
      if (barSt) barSt.style.width = `${Math.max(0, Math.min(100, RT.player.stamina))}%`;
      const sb = document.getElementById('stealth-badge');
      const chased = hunterPocong.active && hunterPocong.state === 'chase';
      if (sb) {
        sb.className = 'stealth-pill ' + ((RT.player.isHidden || RT.player.inMushola) ? 'hidden-state' : (chased ? 'spotted-state' : ''));
        sb.textContent = RT.player.inMushola ? '🕌 Aman (Mushola)' : (RT.player.isHidden ? 'Tersembunyi' : (chased ? 'DIKEJAR!' : (RT.player.crouching ? 'Mengendap' : 'Terlihat')));
      }
      const gib = document.getElementById('gear-inv-badge');
      if (gib) {
        const parts = [];
        if (RT.isMobileDevice) {
          const keysCnt = (villageKeyItem.collected ? 1 : 0) + (RT.story.stage1HasPortalKey ? 1 : 0) + (RT.story.hasSchoolKey ? 1 : 0);
          if (keysCnt > 0 || RT.story.stage1HasPanelKeys) parts.push(`🔑 x${Math.max(1, keysCnt)}`);
          parts.push(`🔦 ${RT.player.flashlightOn ? 'On' : 'Off'}`);
          const docCnt = Array.isArray(RT.story.collectedDocs) ? RT.story.collectedDocs.length : 0;
          const totalClues = Math.max(1, RT.story.cluesFound || 0);
          parts.push(`🎒 ${docCnt}/${Math.max(docCnt, totalClues)}`);
        } else {
          if (RT.story.hasCrowbar) parts.push(RT.story.activeGear === 'crowbar' ? '[2]🧰Linggis*' : '[2]🧰Linggis');
          if (RT.story.hasChainsaw) parts.push(RT.story.activeGear === 'chainsaw' ? '[3]🪚Gergaji*' : '[3]🪚Gergaji');
          if (RT.story.hasPistol) parts.push(RT.story.activeGear === 'pistol' ? `[4]🔫Pistol(${RT.story.pistolAmmo ?? 0})*` : `[4]🔫Pistol(${RT.story.pistolAmmo ?? 0})`);
          if (RT.story.hasShotgun) parts.push(RT.story.activeGear === 'shotgun' ? `[5]💥Shotgun(${RT.story.shotgunAmmo ?? 0})*` : `[5]💥Shotgun(${RT.story.shotgunAmmo ?? 0})`);
          if (RT.story.bandages > 0) parts.push(`🩹${RT.story.bandages}`);
          if (RT.story.stage1HasPortalKey && !RT.story.stage1PortalOpened) parts.push('🔑Portal');
          const docCnt = Array.isArray(RT.story.collectedDocs) ? RT.story.collectedDocs.length : 0;
          if (docCnt > 0) parts.push(`📄${docCnt}`);
        }
        gib.textContent = parts.join('   ');
      }
      const fgb = document.getElementById('foot-gear-badge');
      if (fgb) {
        const wTag = RT.story.activeGear === 'shotgun' && RT.story.hasShotgun
          ? `💥Shotgun(${RT.story.shotgunAmmo ?? 0})`
          : (RT.story.activeGear === 'pistol' && RT.story.hasPistol
            ? `🔫Pistol(${RT.story.pistolAmmo ?? 0})`
            : (RT.story.activeGear === 'chainsaw' && RT.story.hasChainsaw
              ? '🪚Gergaji'
              : (RT.story.activeGear === 'fist' ? '✊Tangan' : (RT.story.hasCrowbar ? '🧰Linggis' : '✊Tangan'))));
        fgb.textContent = RT.isMobileDevice
          ? `${wTag}${RT.story.hasShovel && !RT.story.landslideCleared ? ' ⛏️' : ''}${RT.player.carryingFullBottle ? ' ⛽Botol' : (RT.player.carryingEmptyBottle ? ' 🧴Botol' : '')}`.trim()
          : `🔦${RT.player.flashlightOn ? 'On' : 'Off'} • ${wTag}${villageKeyItem.collected ? ' 🔑' : ''}${RT.story.hasShovel && !RT.story.landslideCleared ? ' ⛏️' : ''}${RT.player.carryingFullBottle ? ' ⛽Botol' : (RT.player.carryingEmptyBottle ? ' 🧴Botol' : '')}`;
      }
      if (RT.isMobileDevice) syncTouchLayoutForFoot();
    }
  }

  const secSys = window.__GAME_SECTOR_SYS;
  const activeSecKey = secSys ? secSys.getActiveSectorKey() : null;
  const sectorMissions = {
    menara: {
      done: RT.story.towerBeaconLit,
      label: 'Stage 6 — Kota Selatan & Menara Air',
      tag: RT.story.towerBeaconLit ? 'Menyala ✓' : (RT.story.stage6ValveKeyTaken ? 'Katup L4' : (RT.story.stage6PumpStarted ? 'Jagal Menara' : (RT.story.hasTowerFuse ? 'Pompa L1' : (RT.story.stage6PosRead ? 'Villa 28%' : 'Kantor Pos')))),
      objHint: RT.story.towerBeaconLit
        ? '🏁 Stage 6 Selesai! Kembali ke mobil & pacu ke Sekolah Kolonial 1938 (Stage 7)!'
        : (!RT.story.stage6PosRead
          ? '✉️ Periksa Kantor Pos Kolonial (u ~ 74%) & baca Telegram Rahasia 1938 (waspadai The Watcher)!'
          : (!RT.story.hasTowerFuse
            ? '⚡ Masuk ke Villa Hindia Timur (u ~ 28%) & ambil Sekring Suar 220V!'
            : (!RT.story.stage6PumpStarted
              ? '🗼 Masuk Ruang Pompa Lantai 1 Menara Air Kolonial & nyalakan Panel SUAR 220V!'
              : (!RT.story.stage6ValveKeyTaken
                ? '👹 Kalahkan Jagal Penjaga Menara & rebut Kunci Katup Reservoir Lantai 4!'
                : '🔴 Naik tangga spiral ke Lantai 4 (+15m) & putar Katup Tangki Baja untuk menyalakan Suar!'))))
    },
    pabrik: {
      done: RT.story.factoryArchiveOpened,
      label: 'Stage 5 — Pabrik Kayu Tua 1928',
      tag: RT.story.factoryArchiveOpened ? 'Tuntas ✓' : (RT.story.stage5MandorCodeTaken ? 'Arsip L2' : (RT.story.stage5SawPowerOn ? 'Mandor Gergaji' : (RT.story.hasShotgun ? 'Boiler Barat' : (RT.story.stage5ArmsKey ? 'Depot Senjata' : (RT.story.landslideCleared ? 'Loji 1928' : 'Longsor'))))),
      objHint: RT.story.factoryArchiveOpened
        ? '🏁 Stage 5 Selesai! Terobos rel lori ke mobil & tancap gas ke Kota Menara Selatan (Stage 6)!'
        : (!RT.story.landslideCleared
          ? '⛏️ Ambil Sekop di SPBU Pinus/Pak Hendra & bersihkan longsoran Jurang Tebing!'
          : (!RT.story.stage5ArmsKey
            ? '🏚️ Temui Pak Ridwan, lalu periksa Loji Administratur 1928 (cari Kunci Gudang Senjata)!'
            : (!RT.story.hasShotgun || !RT.story.hasFactoryCard
              ? '💥 Buka Loker Senjata di Depot Kontainer Utara (Shotgun [5] + Kartu Mandor)!'
              : (!RT.story.stage5SawPowerOn
                ? '⚙️ Masuk Pabrik 1928 Sayap Barat & nyalakan Ketel Uap Boiler!'
                : (!RT.story.stage5MandorCodeTaken
                  ? '🪚 Kalahkan Mandor Gergaji (gunakan Shotgun [5] / pancing ke bilah gergaji berputar!) & ambil Kode Override!'
                  : '🔐 Naik tangga ke Lantai 2 Mezzanine (+4.5m) & buka Loker Arsip Ruang Kontrol Mandor!')))))
    },
    pasar: {
      done: RT.story.stage1HasPortalKey,
      label: 'Stage 1 — Pasar Malam & Kampung Teh',
      tag: RT.story.stage1HasPortalKey ? 'Tuntas ✓' : (RT.story.hasCrowbar ? 'Brankas' : ((RT.story.stage1KangAsepMet && RT.story.stage1HasPanelKeys) ? 'Kampung' : 'Pasar')),
      objHint: RT.story.stage1HasPortalKey
        ? '🏁 Stage 1 Selesai! Kendarai mobil menuju Gapura Stage 2 (Perkebunan Teh Berteras)!'
        : (RT.story.stage1KangAsepMet && RT.story.stage1HasPanelKeys
          ? (!RT.story.stage1MarketPowerOn
            ? '⚡ Buka & nyalakan 3 Tuas Listrik di rumah panel Pasar Malam untuk membuka Los Gudang!'
            : (RT.story.hasCrowbar
              ? (RT.story.stage1CalendarRead && RT.story.stage1ReceiptRead
                ? '🔐 Gabungkan [Tanggal Kalender] + [Nomor Seri Faktur] di Brankas Rumah Mandor!'
                : (!RT.story.stage1ReceiptRead
                  ? '🧾 Masuk Los Gudang Pasar yang sudah terbuka & baca Nota Pengiriman Teh!'
                  : '📅 Masuk Rumah Mandor Kampung Teh, periksa Kalender & waspadai Loteng!'))
              : '🧰 Ambil Linggis Besi di Gudang Perkakas Kampung Pemetik Teh!'))
          : '🛒 Temui Kang Asep di pos redup Pasar Malam & minta kunci rumah panel!')
    },
    kebun_teh: {
      done: RT.story.teaWarehouseChecked,
      label: 'Stage 2 — Perkebunan Teh & Gudang',
      tag: RT.story.teaWarehouseChecked ? 'Tuntas ✓' : (RT.story.stage2BoilerDepressurized ? 'Kantor' : (RT.story.stage2HasValveWheel ? 'Gudang Teh' : (RT.story.stage1PortalOpened ? 'Lereng Teh' : 'Portal'))),
      objHint: RT.story.teaWarehouseChecked
        ? '🏁 Stage 2 Selesai! Pacu mobil melewati Gapura Keluar menuju Stage 3 (Rawa & Kuburan)!'
        : (RT.story.stage1PortalOpened
          ? (RT.story.stage2HasValveWheel
            ? (RT.story.stage2BoilerDepressurized
              ? (RT.story.stage1WarehouseOfficePrized
                ? '📄 Ambil Surat Jalan & Kunci Sektor 3 di Kantor Kepala Gudang!'
                : '🧰 Uap sudah padam! Congkel pintu Kantor Kepala Gudang dengan Linggis [E]!')
              : `⚙️ Di Gudang Teh: Tutup 2 katup pipa (${((RT.story.stage2BoilerValvesMask || 0) & 1) + (((RT.story.stage2BoilerValvesMask || 0) >> 1) & 1)}/2) & matikan Mesin Ketel Uap!`)
            : '🛠️ Periksa Pos Timbangan lalu ambil Katup Roda Besi di Gubuk Panen Lereng Kebun Teh!')
          : '🚧 Buka Palang Portal Besi Perkebunan Teh pakai Kunci Mandor [E]!')
    },
    kuburan: {
      done: RT.story.cemeterySearched,
      label: 'Stage 3 — Dusun Kosong & Kuburan Keramat',
      tag: RT.story.cemeterySearched ? 'Tuntas ✓' : (RT.story.stage3HasCungkupSeal ? 'Cungkup' : ((RT.story.stage3GravesMask || 0) >= 7 ? 'Jagal Tanah' : (RT.story.stage3PendopoRead ? '3 Nisan' : (RT.story.stage3HasPendopoKey ? 'Pendopo' : 'Dusun Kosong')))),
      objHint: RT.story.cemeterySearched
        ? '🏁 Stage 3 Selesai! Terobos gapura ke mobil & pacu menuju Gardu Timur (Stage 4)!'
        : (!RT.story.treeCleared
          ? '🪚 Tebas pohon tumbang Lembah Timur pakai Gergaji Mesin, lalu masuk Stage 3!'
          : (!RT.story.stage3HasPendopoKey
            ? '🧟 Rebut Kunci Pendopo dari penjaga terinfeksi di Dusun Kosong (cek rumah batu juga)!'
            : (!RT.story.stage3PendopoRead
              ? '📖 Matikan senter [L] hindari The Watcher, baca Buku Nisan di Pendopo Juru Kunci!'
              : ((RT.story.stage3GravesMask || 0) < 7
                ? `🪦 Periksa 3 Nisan Kain Merah [1942, 1968, 1984] (${((RT.story.stage3GravesMask || 0) & 1) + (((RT.story.stage3GravesMask || 0) >> 1) & 1) + (((RT.story.stage3GravesMask || 0) >> 2) & 1)}/3)!`
                : (!RT.story.stage3HasCungkupSeal
                  ? '👹 Kalahkan Jagal Tanah di depan Cungkup (lempar peti + Linggis/Gergaji [3]) & ambil Segel Besi!'
                  : '🗝️ Buka kotak Cungkup Makam Agung untuk mengambil Kunci Gardu Timur (Stage 4)!')))))
    },
    gardu: {
      done: RT.story.substationFixed,
      label: 'Stage 4 — Terowongan Maut & Gardu Timur',
      tag: RT.story.substationFixed ? 'Tuntas ✓' : (RT.story.stage4TunnelEscaped ? 'Gardu Timur' : (RT.story.stage4VillainDefeated ? 'Kabur Runtuhan' : (RT.story.stage4ChaseWon ? 'Duel Penjahat' : 'Terowongan'))),
      objHint: RT.story.substationFixed
        ? '🏁 Stage 4 Selesai! Kemudi mobil ke Pabrik Kayu Tua 1928 (Stage 5)!'
        : (!RT.story.stage4ChaseWon
          ? '🚗 Kejar & tabrak hancur Mobil Penjahat di dalam Terowongan (manfaatkan lorong pintas)!'
          : (!RT.story.stage4VillainDefeated || !RT.story.hasPistol
            ? '🔧 Turun [E], kalahkan Penjahat Terowongan & ambil Walkie-Talkie + Pistol [4]!'
            : (!RT.story.stage4TunnelEscaped
              ? '🪨 Terowongan runtuh! Cepat kembali ke mobil & tancap gas keluar terowongan!'
              : '⚡ Pancing Mutan Korslet ke genangan berlistrik, tembak Pistol [4], lalu tarik Sakelar Gardu bersama Pak Dani!')))
    },
    sekolah: {
      done: RT.story.finished,
      label: 'Stage 7 (Final) — Kejaran Sekolah 1938 & Penyelamatan Raka',
      tag: RT.story.finished ? 'Tamat ✓' : (RT.story.stage7RakaRescued ? 'Kabur! ✓' : (RT.story.schoolArchiveRead ? 'DIKEJAR!' : 'Sekolah 1938')),
      objHint: RT.story.stage7RakaRescued
        ? '🌅 Raka selamat! Lari keluar lewat Pintu Gerbang Belakang di utara sekolah!'
        : (((RT.story.stage7LabSealTaken && RT.story.stage7LibraryKeyTaken) || RT.story.stage7CellKeyTaken || RT.story.stage7ChaserDefeated)
          ? '🔓 Kunci lengkap! Masuk Gudang Belakang & selamatkan Raka Pratama!'
          : (RT.story.schoolArchiveRead
            ? '🏃‍♂️ Lari antar-ruangan: ambil Segel Lab IPA + Kunci Perpustakaan L2 — ATAU tembak jatuh Penunggu Sekolah (520 HP)!'
            : (RT.story.hasSchoolKey
              ? '📚 Buka Lemari Arsip Ruang TU (cek bekal senjata di Indische Woonhuis seberang jalan)!'
              : '🔑 Ambil Kunci TU di Ruang Piket sayap timur (bekal amunisi ada di Indische Woonhuis seberang)!')))
    }
  };
  const STAGE_KEY_BY_NUM = ['', 'pasar', 'kebun_teh', 'kuburan', 'gardu', 'pabrik', 'menara', 'sekolah'];
  const stageNumNow = Math.max(1, Math.min(7, RT.story.unlockedStage || 1));
  const stageFocusKey = activeSecKey || STAGE_KEY_BY_NUM[stageNumNow] || 'pasar';
  const focusMission = sectorMissions[stageFocusKey] || sectorMissions.pasar;

  let obj = focusMission.objHint;
  if (RT.story.finished) obj = '🌅 Misteri Selesai! Bebas menjelajah seluruh desa';
  else if (RT.player.carryingFullBottle) obj = '⛽ Bawa Botol Penuh kembali ke Mobil!';
  else if (RT.player.carryingEmptyBottle) obj = '🧴 Jalan kaki bawa botol ke Pom Bensin (⛽) / Warung!';
  else if (RT.story.fuel <= 0.5) obj = '⛽ Bensin habis! Turun [E] bawa botol cari Pom Bensin!';
  else if (stageFocusKey === 'pasar' && !RT.story.visitedWarung) {
    obj = '☕ Mampir Warung Mbah Sari dulu, lalu masuk Gapura Pasar Malam!';
  }
  const cleanObj = formatMobileUiText(obj, false);
  document.getElementById('story-obj-text').textContent = RT.isMobileDevice ? `📌 MISI: ${cleanObj}` : cleanObj;

  const buildStageSteps = (key) => {
    if (key === 'pasar') {
      return [
        { done: RT.story.visitedWarung, active: !RT.story.visitedWarung, label: 'Mampir Warung Mbah Sari', tag: 'Hutan Awal' },
        { done: RT.story.stage1KangAsepMet && RT.story.stage1HasPanelKeys, active: RT.story.visitedWarung && !(RT.story.stage1KangAsepMet && RT.story.stage1HasPanelKeys), label: 'Temui Kang Asep & Minta Kunci Panel', tag: 'Pasar Malam' },
        { done: RT.story.stage1MarketPowerOn, active: RT.story.stage1KangAsepMet && RT.story.stage1HasPanelKeys && !RT.story.stage1MarketPowerOn, label: 'Pulihkan 3 Tuas Listrik Pasar', tag: 'Los & Bianglala' },
        { done: RT.story.stage1ReceiptRead, active: RT.story.stage1MarketPowerOn && !RT.story.stage1ReceiptRead, label: 'Baca Nota Seri Teh (Los Gudang)', tag: 'Los Gudang' },
        { done: RT.story.hasCrowbar, active: RT.story.stage1KangAsepMet && !RT.story.hasCrowbar, label: 'Ambil Linggis Besi', tag: 'Kampung Teh' },
        { done: RT.story.stage1CalendarRead, active: RT.story.stage1KangAsepMet && !RT.story.stage1CalendarRead, label: 'Cek Kalender Merah Mandor', tag: 'Rumah Mandor' },
        { done: RT.story.stage1SafeUnlocked, active: RT.story.hasCrowbar && RT.story.stage1CalendarRead && RT.story.stage1ReceiptRead && !RT.story.stage1SafeUnlocked, label: 'Buka Brankas 4-Digit & Kabur', tag: 'Kunci Stage 2' }
      ];
    }
    if (key === 'kebun_teh') {
      const valveCnt = ((RT.story.stage2BoilerValvesMask || 0) & 1) + (((RT.story.stage2BoilerValvesMask || 0) >> 1) & 1);
      return [
        { done: RT.story.stage1PortalOpened, active: !RT.story.stage1PortalOpened, label: 'Buka Portal Besi Kebun Teh', tag: 'Kunci Mandor' },
        { done: RT.story.stage2WeighNoteRead, active: RT.story.stage1PortalOpened && !RT.story.stage2WeighNoteRead, label: 'Cek Pos Timbangan & Penjaga', tag: 'Pos Portal' },
        { done: RT.story.stage2HasValveWheel, active: RT.story.stage1PortalOpened && !RT.story.stage2HasValveWheel, label: 'Ambil Katup Roda di Gubuk Panen', tag: 'Lereng Teh' },
        { done: RT.story.stage2BoilerDepressurized, active: RT.story.stage2HasValveWheel && !RT.story.stage2BoilerDepressurized, label: `Tutup 2 Katup Uap (${valveCnt}/2) & Ketel`, tag: 'Gudang Teh' },
        { done: RT.story.stage1WarehouseOfficePrized, active: RT.story.stage2BoilerDepressurized && !RT.story.stage1WarehouseOfficePrized, label: 'Congkel Kantor Gudang (Linggis)', tag: 'Kantor' },
        { done: RT.story.teaWarehouseChecked, active: RT.story.stage1WarehouseOfficePrized && !RT.story.teaWarehouseChecked, label: 'Ambil Surat Jalan -> Buka Stage 3', tag: 'Stage 3' }
      ];
    }
    if (key === 'kuburan') {
      const grvCnt = ((RT.story.stage3GravesMask || 0) & 1) + (((RT.story.stage3GravesMask || 0) >> 1) & 1) + (((RT.story.stage3GravesMask || 0) >> 2) & 1);
      return [
        { done: RT.story.treeCleared, active: !RT.story.treeCleared, label: 'Tebas Pohon Tumbang Lembah Timur', tag: 'Lembah Timur' },
        { done: RT.story.stage3HasPendopoKey, active: RT.story.treeCleared && !RT.story.stage3HasPendopoKey, label: 'Rebut Kunci Pendopo di Dusun Kosong', tag: 'Dusun Kosong' },
        { done: RT.story.stage3PendopoRead, active: RT.story.stage3HasPendopoKey && !RT.story.stage3PendopoRead, label: 'Baca Buku Nisan di Pendopo Juru Kunci', tag: 'Pendopo Makam' },
        { done: (RT.story.stage3GravesMask || 0) >= 7, active: RT.story.stage3PendopoRead && (RT.story.stage3GravesMask || 0) < 7, label: `Periksa 3 Nisan Kain Merah (${grvCnt}/3)`, tag: 'Kuburan Keramat' },
        { done: RT.story.stage3HasCungkupSeal, active: (RT.story.stage3GravesMask || 0) >= 7 && !RT.story.stage3HasCungkupSeal, label: 'Kalahkan Jagal Tanah & Ambil Segel', tag: 'Mini-Boss' },
        { done: RT.story.cemeterySearched, active: RT.story.stage3HasCungkupSeal && !RT.story.cemeterySearched, label: 'Buka Cungkup Agung -> Kunci Stage 4', tag: 'Stage 4' }
      ];
    }
    if (key === 'gardu') {
      return [
        { done: RT.story.stage4ChaseWon, active: !RT.story.stage4ChaseWon, label: 'Kejar & Lumpuhkan Mobil Penjahat', tag: 'Terowongan' },
        { done: RT.story.stage4VillainDefeated && RT.story.hasPistol, active: RT.story.stage4ChaseWon && !(RT.story.stage4VillainDefeated && RT.story.hasPistol), label: 'Kalahkan Penjahat -> Walkie & Pistol [4]', tag: 'Duel Terowongan' },
        { done: RT.story.stage4TunnelEscaped, active: RT.story.hasPistol && !RT.story.stage4TunnelEscaped, label: 'Kabur dari Terowongan Runtuh', tag: 'Batu Jatuh' },
        { done: RT.story.substationFixed, active: RT.story.stage4TunnelEscaped && !RT.story.substationFixed, label: 'Lumpuhkan Mutan Korslet & Sakelar Gardu', tag: 'Kunci Stage 5' }
      ];
    }
    if (key === 'pabrik') {
      return [
        { done: RT.story.landslideCleared, active: !RT.story.landslideCleared, label: 'Bersihkan Longsor Tebing Jurang', tag: 'Jurang Tebing' },
        { done: RT.story.stage5ArmsKey, active: RT.story.landslideCleared && !RT.story.stage5ArmsKey, label: 'Cari Kunci Senjata di Loji 1928', tag: 'Loji Barat' },
        { done: RT.story.hasShotgun && RT.story.hasFactoryCard, active: RT.story.stage5ArmsKey && !(RT.story.hasShotgun && RT.story.hasFactoryCard), label: 'Ambil Shotgun [5] & Kartu Mandor', tag: 'Depot Kontainer' },
        { done: RT.story.stage5SawPowerOn, active: RT.story.hasShotgun && RT.story.hasFactoryCard && !RT.story.stage5SawPowerOn, label: 'Nyalakan Ketel Uap Sayap Barat', tag: 'Boiler Hall' },
        { done: RT.story.stage5MandorCodeTaken, active: RT.story.stage5SawPowerOn && !RT.story.stage5MandorCodeTaken, label: 'Kalahkan Mandor Gergaji -> Kode Override', tag: 'Boss Pabrik' },
        { done: RT.story.factoryArchiveOpened, active: RT.story.stage5MandorCodeTaken && !RT.story.factoryArchiveOpened, label: 'Buka Arsip Ruang Kontrol L2 -> Stage 6', tag: 'Mezzanine +4.5m' }
      ];
    }
    if (key === 'menara') {
      return [
        { done: RT.story.stage6PosRead, active: !RT.story.stage6PosRead, label: 'Baca Telegram 1938 di Kantor Pos', tag: 'Kota u ~ 74%' },
        { done: RT.story.hasTowerFuse, active: RT.story.stage6PosRead && !RT.story.hasTowerFuse, label: 'Ambil Sekring 220V di Villa Hindia', tag: 'Kota u ~ 28%' },
        { done: RT.story.stage6PumpStarted, active: RT.story.hasTowerFuse && !RT.story.stage6PumpStarted, label: 'Nyalakan Panel Pompa Lantai 1', tag: 'Menara L1' },
        { done: RT.story.stage6ValveKeyTaken, active: RT.story.stage6PumpStarted && !RT.story.stage6ValveKeyTaken, label: 'Kalahkan Jagal Menara -> Kunci Katup', tag: 'Mini-Boss' },
        { done: RT.story.towerBeaconLit, active: RT.story.stage6ValveKeyTaken && !RT.story.towerBeaconLit, label: 'Putar Katup Tangki L4 -> Stage 7', tag: 'Menara +15m' }
      ];
    }
    return [
      { done: RT.story.hasSchoolKey, active: !RT.story.hasSchoolKey, label: 'Ambil Kunci TU (Ruang Piket) + Bekal Woonhuis', tag: 'Sekolah L1' },
      { done: RT.story.schoolArchiveRead, active: RT.story.hasSchoolKey && !RT.story.schoolArchiveRead, label: 'Buka Arsip Ruang TU (Penunggu Bangkit!)', tag: 'Trigger Chase' },
      {
        done: Boolean((RT.story.stage7LabSealTaken && RT.story.stage7LibraryKeyTaken) || RT.story.stage7CellKeyTaken || RT.story.stage7ChaserDefeated),
        active: RT.story.schoolArchiveRead && !((RT.story.stage7LabSealTaken && RT.story.stage7LibraryKeyTaken) || RT.story.stage7CellKeyTaken || RT.story.stage7ChaserDefeated),
        label: 'Ambil Segel Lab IPA + Kunci Perpus L2 (atau Bunuh Boss)',
        tag: 'Kejaran Ruangan'
      },
      {
        done: RT.story.stage7RakaRescued,
        active: Boolean((RT.story.stage7LabSealTaken && RT.story.stage7LibraryKeyTaken) || RT.story.stage7CellKeyTaken || RT.story.stage7ChaserDefeated) && !RT.story.stage7RakaRescued,
        label: 'Bebaskan Raka Pratama di Gudang Belakang',
        tag: 'Gudang Utara'
      },
      { done: RT.story.finished, active: RT.story.stage7RakaRescued && !RT.story.finished, label: 'Kabur Lewat Gerbang Belakang Bersama Raka', tag: 'Tamat' }
    ];
  };

  const mlEl = document.getElementById('mission-list');
  const listStageNum = (RT.devTeleportEnabled && devInspectStageNum) ? devInspectStageNum : stageNumNow;
  const listStageKey = (RT.devTeleportEnabled && devInspectStageNum) ? (DEV_STAGE_KEY_BY_NUM[devInspectStageNum] || stageFocusKey) : stageFocusKey;

  document.querySelectorAll('#dev-stage-buttons .dev-stage-btn').forEach((btn) => {
    const sNum = Number((btn as HTMLElement).dataset.stage || 0);
    btn.classList.toggle('active', sNum === listStageNum);
    btn.classList.toggle('unlocked', sNum <= (RT.story.unlockedStage || 1));
  });

  if (mlEl) {
    const steps = buildStageSteps(listStageKey);
    const devFlag = RT.devTeleportEnabled ? 1 : 0;
    const sig = `${devFlag}|${listStageKey}|` + steps.map((s) => `${s.done ? 1 : 0}${s.active ? 1 : 0}:${s.label}`).join('|');
    if (mlEl.dataset.sig !== sig) {
      mlEl.dataset.sig = sig;
      mlEl.innerHTML = steps.map((s, idx) => {
        const cls = s.done ? 'done' : (s.active ? 'active' : '');
        const icon = s.done ? '✅' : (s.active ? '➤' : '⬜');
        const devBtn = (RT.devTeleportEnabled && !s.done)
          ? `<button type="button" class="dev-step-btn" data-step-key="${listStageKey}" data-step-idx="${idx}" title="Selesaikan misi ini (Mode Dev)">✓</button>`
          : '';
        return `<div class="mission-item ${cls}"><span>${icon}</span><span>${formatMobileUiText(s.label, false)}</span><span class="mission-tag">${s.tag}</span>${devBtn}</div>`;
      }).join('');
    }
  }
}

// Developer Stage & Mission UI Bindings
document.getElementById('mission-list')?.addEventListener('click', (e) => {
  const target = e.target as HTMLElement | null;
  const btn = target?.closest('.dev-step-btn') as HTMLElement | null;
  if (!btn || !RT.devTeleportEnabled) return;
  const sKey = btn.dataset.stepKey || 'pasar';
  const sIdx = Number(btn.dataset.stepIdx || 0);
  devCompleteStepByKey(sKey, sIdx, true);
  RT.sound?.playUnlock?.();
  showToast('✅ Misi ditandai selesai (Mode Dev)');
});

document.querySelectorAll('#dev-stage-buttons .dev-stage-btn').forEach((el) => {
  el.addEventListener('click', () => {
    if (!RT.devTeleportEnabled) return;
    const stg = Number((el as HTMLElement).dataset.stage || 1);
    const tpChk = document.getElementById('dev-stage-tp-chk') as HTMLInputElement | null;
    devSelectOrUnlockStage(stg, !!(tpChk && tpChk.checked));
  });
});

const handleDevNextStepClick = () => {
  if (!RT.devTeleportEnabled) return;
  const activeSecKey = window.__GAME_SECTOR_SYS ? window.__GAME_SECTOR_SYS.getActiveSectorKey() : null;
  const stageNumNow = Math.max(1, Math.min(7, RT.story.unlockedStage || 1));
  const curNum = devInspectStageNum || stageNumNow;
  const curKey = devInspectStageNum ? (DEV_STAGE_KEY_BY_NUM[curNum] || 'pasar') : (activeSecKey || DEV_STAGE_KEY_BY_NUM[stageNumNow] || 'pasar');
  const rows = document.querySelectorAll('#mission-list .dev-step-btn');
  if (rows.length > 0) {
    const first = rows[0] as HTMLElement;
    devCompleteStepByKey(first.dataset.stepKey || curKey, Number(first.dataset.stepIdx || 0), true);
    RT.sound?.playUnlock?.();
    showToast('✅ Misi berikutnya diselesaikan (Mode Dev)');
  } else {
    devCompleteStage(curNum, true);
    showToast(`🏁 Stage ${curNum} selesai!`);
  }
};

document.getElementById('dev-btn-complete-next')?.addEventListener('click', handleDevNextStepClick);
document.getElementById('dev-btn-complete-stage')?.addEventListener('click', () => {
  if (!RT.devTeleportEnabled) return;
  const stageNumNow = Math.max(1, Math.min(7, RT.story.unlockedStage || 1));
  const curNum = devInspectStageNum || stageNumNow;
  devCompleteStage(curNum, true);
  if (curNum < 7) {
    RT.story.currentStage = curNum + 1;
    devInspectStageNum = curNum + 1;
  }
  syncAfterDevStoryMutation(false);
  RT.sound?.playCheckpointChime?.();
  showToast(`🏁 Stage ${curNum} ditamatkan! Stage ${Math.min(7, curNum + 1)} terbuka!`);
});
document.getElementById('dev-btn-unlock-all')?.addEventListener('click', () => devUnlockAllStages());

document.getElementById('tile-dev-open-missions')?.addEventListener('click', () => {
  toggleModeModal(false);
  document.getElementById('mission-modal')?.classList.add('open');
  updateStoryUI();
  updatePauseState();
});
document.getElementById('tile-dev-next-step')?.addEventListener('click', () => {
  updateStoryUI();
  handleDevNextStepClick();
});
document.getElementById('tile-dev-finish-stage')?.addEventListener('click', () => {
  if (!RT.devTeleportEnabled) return;
  const curNum = devInspectStageNum || Math.max(1, Math.min(7, RT.story.unlockedStage || 1));
  devCompleteStage(curNum, true);
  if (curNum < 7) {
    RT.story.currentStage = curNum + 1;
    devInspectStageNum = curNum + 1;
  }
  syncAfterDevStoryMutation(false);
  RT.sound?.playCheckpointChime?.();
  showToast(`🏁 Stage ${curNum} ditamatkan!`);
});
document.getElementById('tile-dev-unlock-all')?.addEventListener('click', () => devUnlockAllStages());
document.querySelectorAll('#mode-dev-stage-tiles .mode-tile[data-dev-stage]').forEach((el) => {
  el.addEventListener('click', () => {
    if (!RT.devTeleportEnabled) return;
    const stg = Number((el as HTMLElement).dataset.devStage || 1);
    devSelectOrUnlockStage(stg, true);
  });
});

export function openEndingModal() {
  const em = document.getElementById('ending-modal');
  if (!em || em.classList.contains('open')) return;
  const isTrueEnd = RT.story.cluesFound >= 6 && RT.story.caughtCount === 0;
  document.getElementById('ending-badge').textContent = isTrueEnd ? '✨ TRUE ENDING • TANPA TERTANGKAP' : '🌅 NORMAL ENDING • SELAMAT KELUAR';
  document.getElementById('ending-title').textContent = isTrueEnd ? 'Misteri Terpecahkan Sempurna!' : 'Berhasil Keluar dari Lingkaran Kabut!';
  document.getElementById('ending-desc').textContent = isTrueEnd
    ? 'Mbah Sari terdiam saat kamu menyerahkan keenam barang bukti Raka tanpa satu kali pun tertangkap. Kabut pun tersibak oleh cahaya fajar—ternyata Raka diselamatkan warga sebelum sempat menghilang ke jurang, dan pesan terakhirmu menuntun tim pencari ke titik mobilnya!'
    : 'Begitu fajar menyingsing di ufuk timur, kabut tebal perlahan menghilang. Dengan bukti yang berhasil kamu bawa kembali, jejak Raka di jalur selatan akhirnya terungkap dan lingkaran kabut terhenti.';
  document.getElementById('end-time').textContent = formatTime(RT.story.totalSeconds);
  document.getElementById('end-clues').textContent = `${RT.story.cluesFound}/6`;
  document.getElementById('end-caught').textContent = `${RT.story.caughtCount}x`;
  document.getElementById('end-status').textContent = `${Math.round(RT.story.sanity)}% / ${Math.round(RT.story.fuel)}%`;
  em.classList.add('open');
  RT.sound.setRadioStatic(0);
  updatePauseState();
}

export function finishEndingCutscene() {
  if (!RT.endingCutscene.active) return;
  RT.endingCutscene.active = false;
  document.getElementById('ending-skip-hint').classList.remove('show');
  hideSubtitle();
  cockpitGroup.visible = RT.camMode === 0;
  exteriorBodyGroup.visible = false;
  openEndingModal();
}

export function triggerEnding() {
  if (RT.story.finished) return;
  RT.story.finished = true;
  RT.storyQueue.length = 0;
  if (RT.player.onFoot) enterCarFromFoot();
  closeWarungDialogue();
  deactivateHunterPocong();
  RT.sound?.setGhostWhisper?.(0);
  RT.car.speed = 0; RT.car.knockVx = 0; RT.car.knockVz = 0;
  // Park car smoothly just outside Warung Mbah Sari facing morning light
  placeCarAtFrame(Math.floor(0.141 * ROAD_SAMPLES));
  cockpitGroup.visible = false;
  exteriorBodyGroup.visible = true;
  warungGroup.visible = true;
  const endSec = Math.min(NUM_SECTORS - 1, Math.floor((RT.car.frameIdx / ROAD_SAMPLES) * NUM_SECTORS));
  updateSectorVisibility(RT.car.x, RT.car.z, endSec, 340);
  applyTimePreset(2); // Golden dawn sky!
  RT.sound.setRadioStatic(0);
  RT.sound.playCheckpointChime();

  const isTrueEnd = RT.story.cluesFound >= 6 && RT.story.caughtCount === 0;
  RT.endingCutscene.active = true;
  RT.endingCutscene.timer = 0;
  RT.endingCutscene.step = -1;
  RT.endingCutscene.isTrueEnd = isTrueEnd;
  if (rakaEndNpc) rakaEndNpc.group.visible = isTrueEnd;
  document.getElementById('ending-skip-hint').classList.add('show');
  RT.needsPausedRender = true;
}

document.getElementById('ending-skip-hint').addEventListener('click', (e) => {
  e.stopPropagation();
  finishEndingCutscene();
});

export function resetHorrorCampaign() {
  document.getElementById('ending-modal').classList.remove('open');
  document.getElementById('ending-skip-hint').classList.remove('show');
  RT.endingCutscene.active = false;
  if (rakaEndNpc) rakaEndNpc.group.visible = false;
  RT.story.fuel = 100; RT.story.sanity = 100; RT.story.cluesFound = 0;
  RT.story.visitedWarung = false; RT.story.metElder = false;
  RT.story.treeInspected = false; RT.story.hasChainsaw = false; RT.story.treeCleared = false;
  RT.story.landslideInspected = false; RT.story.hasShovel = false; RT.story.landslideCleared = false;
  RT.story.hasTowerFuse = false; RT.story.towerBeaconLit = false;
  RT.story.hasFactoryCard = false; RT.story.factoryArchiveOpened = false;
  RT.story.teaWarehouseChecked = false; RT.story.cemeterySearched = false; RT.story.substationFixed = false;
  RT.story.hasSchoolKey = false; RT.story.schoolArchiveRead = false;
  RT.story.currentStage = 1; RT.story.unlockedStage = 1;
  devInspectStageNum = null;
  RT.story.hp = 100; RT.story.bandages = 0; RT.story.hasCrowbar = false; RT.story.hasCameraRaka = false; RT.story.activeGear = 'flashlight';
  RT.story.stage1KangAsepMet = false;
  RT.story.stage1HasPanelKeys = false;
  const _dHead = 11 + Math.floor(Math.random() * 18); // Calendar day 11..28
  const _dTail = 10 + Math.floor(Math.random() * 89); // Invoice serial 10..98
  RT.story.stage1MandorCode = `${_dHead}${_dTail}`;
  RT.story.stage1ReceiptRead = false; RT.story.stage1CalendarRead = false;
  RT.story.stage1SafeUnlocked = false; RT.story.stage1HasPortalKey = false;
  RT.story.stage1PortalOpened = false; RT.story.stage1WarehouseOfficePrized = false;
  RT.story.stage2WeighNoteRead = false; RT.story.stage2HasValveWheel = false;
  RT.story.stage2BoilerValvesMask = 0; RT.story.stage2BoilerDepressurized = false;
  RT.story.stage2RakaTraceFound = false;
  RT.story.stage3RakaTraceFound = false; RT.story.stage3MedkitTaken = false;
  RT.story.stage3HasPendopoKey = false; RT.story.stage3PendopoRead = false;
  RT.story.stage3GravesMask = 0; RT.story.stage3BruteSpawned = false;
  RT.story.stage3HasCungkupSeal = false;
  RT.story.hasPistol = false; RT.story.pistolAmmo = 0;
  RT.story.hasShotgun = false; RT.story.shotgunAmmo = 0;
  RT.story.stage4IntroDone = false; RT.story.stage4ChaseWon = false;
  RT.story.stage4VillainDefeated = false; RT.story.stage4HasWalkie = false;
  RT.story.stage4TunnelEscaped = false; RT.story.stage4WindshieldCracked = false;
  RT.story.stage4CarDisabled = false;
  RT.story.stage5RakaTraceFound = false; RT.story.stage5ArmsKey = false;
  RT.story.stage5SawPowerOn = false; RT.story.stage5MandorDefeated = false;
  RT.story.stage5MandorCodeTaken = false;
  RT.story.stage6PosRead = false; RT.story.stage6PumpStarted = false;
  RT.story.stage6ValveKeyTaken = false;
  RT.story.stage7WoonhuisSuppliesTaken = false; RT.story.stage7LabSealTaken = false;
  RT.story.stage7LibraryKeyTaken = false; RT.story.stage7CellKeyTaken = false;
  RT.story.stage7ChaserDefeated = false; RT.story.stage7RakaRescued = false;
  setWindshieldCracked(false);
  document.getElementById('tunnel-chase-hud')?.classList.remove('show', 'collapse');
  RT.story.sompralCount = 0; RT.story.stage1PowerMask = 0; RT.story.stage1MarketPowerOn = false;
  RT.story.stage1MandorPhotoFound = false; RT.story.stage1FrontDoorLocked = false; RT.story.stage1CarTwistShown = false;
  RT.story.collectedDocs = [];
  closePadlockModal();
  closeDocumentModal();
  toggleInventoryModal(false);
  clearCombatZombies();
  syncPovCarriedMesh(null);
  if (window.__GAME_SECTOR_SYS) window.__GAME_SECTOR_SYS.unloadActiveOuterSector();
  RT.story.clockMinutes = 20 * 60 + 45; RT.story.weatherMode = 'fog'; RT.story.weatherTimer = 120; RT.story.lastEnvPhase = -1;
  RT.devManualTimeOverride = false;
  if (typeof fallenTreeObj !== 'undefined') fallenTreeObj.group.visible = true;
  walkBoxes.forEach((wb) => { if (wb.keyTag === 'fallen-tree-block' || wb.keyTag === 'landslide-block') wb.enabled = true; });
  if (typeof chainsawPickup !== 'undefined') { chainsawPickup.collected = false; chainsawPickup.mesh.visible = true; }
  if (typeof landslideObj !== 'undefined') landslideObj.group.visible = true;
  if (typeof shovelPickup !== 'undefined') { shovelPickup.collected = false; shovelPickup.mesh.visible = true; }
  RT.story.finished = false; RT.story.prologuePlayed = false; RT.introPlayed = false;
  RT.story.lowFuelWarned = false; RT.story.emptyFuelWarned = false;
  RT.player.carryingEmptyBottle = false; RT.player.carryingFullBottle = false;
  RT.player.outdoorWalkTimer = 0; RT.player.postRainCricketCooldown = 0; RT.player.cricketEnv = 0;
  RT.player.roadAmbushTimer = 0; heldBottleGroup.visible = false;
  RT.story.caughtCount = 0; RT.story.ghostEncounters = 0; RT.story.totalSeconds = 0;
  RT.story.flickerTimer = 0; RT.story.heartbeatTimer = 0;
  NPCS.forEach((n) => { n.warmed = false; n.loreIdx = 0; });
  randomizeHorrorLoot();
  randomizeRoadGhosts();
  deactivateHunterPocong();
  RT.sound?.setGhostWhisper?.(0);
  placeCarAtFrame(Math.floor(0.02 * ROAD_SAMPLES));
  setRain(false);
  applyTimePreset(3);
  setStoryMode('horror');
  updatePauseState();
  RT.lastTime = performance.now();
  startHorrorPrologue();
}

export function setGhostOpacity(gh, fadeVal) {
  gh.bodyMat.opacity = 0.98 * fadeVal;
  gh.ragMat.opacity = 0.92 * fadeVal;
  gh.tieMat.opacity = 0.98 * fadeVal;
  gh.faceMat.opacity = 0.98 * fadeVal;
  const eyeFade = Math.min(1, fadeVal * 1.35);
  gh.eyeMat.opacity = eyeFade;
  gh.haloMat.opacity = 0.92 * eyeFade;
}

export function setStoryMode(mode) {
  RT.story.mode = mode;
  const isHorror = mode === 'horror';
  CLUES.forEach((cl) => { if (cl.mesh) cl.mesh.visible = isHorror && !cl.collected; });
  if (villageKeyItem && villageKeyItem.mesh) villageKeyItem.mesh.visible = isHorror && !villageKeyItem.collected;
  if (!isHorror) {
    deactivateHunterPocong();
  RT.sound?.setGhostWhisper?.(0);
    RT.sound.setRadioStatic(0);
  }
  GHOSTS.forEach((gh) => {
    if (isHorror && gh.fade <= 0.02) {
      gh.triggered = false;
      gh.fade = 1.0;
      gh.mesh.position.y = gh.y;
      setGhostOpacity(gh, 1.0);
    }
    gh.mesh.visible = isHorror;
  });
  if (isHorror && !RT.devManualTimeOverride && RT.story.clockMinutes >= 17 * 60 && RT.story.clockMinutes < 18 * 60) {
    // Start horror campaign smoothly from late afternoon (Sore)
    updateDynamicAtmosphere(0);
  }
  updateStoryUI();
  syncModeModalUI();
}

export async function requestLandscapeFullscreen() {
  await requestAppFullscreen(true);
}

export function checkOrientationHint() {
  const rh = document.getElementById('rotate-hint');
  if (!rh) return;
  const isPortraitMobile = RT.isMobileDevice && window.innerHeight > window.innerWidth;
  const endModal = document.getElementById('ending-modal');
  const entModal = document.getElementById('entities-modal');
  const modalOpen = mapModal.classList.contains('open') || modeModal.classList.contains('open') || (entModal && entModal.classList.contains('open')) || (puzzleModal && puzzleModal.classList.contains('open')) || (docModal && docModal.classList.contains('open')) || (inventoryModal && inventoryModal.classList.contains('open')) || (endModal && endModal.classList.contains('open')) || !document.getElementById('overlay').classList.contains('hidden');
  rh.classList.toggle('show', RT.gameStarted && isPortraitMobile && !RT.rotateHintDismissed && !modalOpen);
}

export function updatePauseState() {
  const endModal = document.getElementById('ending-modal');
  const missionModal = document.getElementById('mission-modal');
  const entModal = document.getElementById('entities-modal');
  const introEl = document.getElementById('intro-cinematic');
  RT.isPaused = mapModal.classList.contains('open') || modeModal.classList.contains('open') || (entModal && entModal.classList.contains('open')) || (missionModal && missionModal.classList.contains('open')) || (puzzleModal && puzzleModal.classList.contains('open')) || (docModal && docModal.classList.contains('open')) || (inventoryModal && inventoryModal.classList.contains('open')) || (endModal && endModal.classList.contains('open')) || Boolean(introEl && introEl.classList.contains('intro-active')) || !document.getElementById('overlay').classList.contains('hidden');
}

export function toggleFullMap(forceState) {
  const shouldOpen = typeof forceState === 'boolean' ? forceState : !mapModal.classList.contains('open');
  if (shouldOpen) modeModal.classList.remove('open');
  mapModal.classList.toggle('open', shouldOpen);
  updatePauseState();
  if (shouldOpen) {
    syncBiomeTabHighlightUI();
    updateMapZoomBadge();
    drawFullMap();
  }
  checkOrientationHint();
}

let _modeOpenedFromOverlay = false;
export function toggleModeModal(forceState, fromOverlay = false) {
  const shouldOpen = typeof forceState === 'boolean' ? forceState : !modeModal.classList.contains('open');
  if (shouldOpen) {
    if (fromOverlay) _modeOpenedFromOverlay = true;
    mapModal.classList.remove('open');
    document.getElementById('save-modal')?.classList.remove('open');
    document.getElementById('about-modal')?.classList.remove('open');
  }
  modeModal.classList.toggle('open', shouldOpen);
  if (!shouldOpen && (_modeOpenedFromOverlay || !RT.gameStarted)) {
    document.getElementById('overlay')?.classList.remove('hidden');
    _modeOpenedFromOverlay = false;
  }
  updatePauseState();
  if (shouldOpen) syncModeModalUI();
  checkOrientationHint();
}

const SAVE_SLOT_PREFIX = 'fd_save_slot_';
interface SaveSlotSnapshot {
  version: number;
  savedAt: string;
  stageNum: number;
  zoneLabel: string;
  story: Record<string, any>;
  car: { x: number; y: number; z: number; heading: number };
  player: { x: number; y: number; z: number; yaw: number; onFoot: boolean };
  timeIdx: number;
}

function readSaveSlot(slotNum: number): SaveSlotSnapshot | null {
  try {
    const raw = window.localStorage?.getItem(`${SAVE_SLOT_PREFIX}${slotNum}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.story ? parsed : null;
  } catch (_) {
    return null;
  }
}

function writeSaveSlot(slotNum: number) {
  if (!RT.story) return;
  const zNow = typeof getZoneAtT === 'function' && RT.car?.curRoadFrame
    ? getZoneAtT(RT.car.curRoadFrame.t ?? 0)?.name
    : undefined;
  const payload: SaveSlotSnapshot = {
    version: 1,
    savedAt: new Date().toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }),
    stageNum: Math.max(1, Math.min(7, RT.story.unlockedStage || 1)),
    zoneLabel: zNow || (RT.activeOuterSectorKey ? `Sektor ${RT.activeOuterSectorKey}` : 'Jalur Selatan'),
    story: JSON.parse(JSON.stringify(RT.story)),
    car: { x: RT.car.x, y: RT.car.y, z: RT.car.z, heading: RT.car.heading },
    player: { x: RT.player.x, y: RT.player.y, z: RT.player.z, yaw: RT.player.yaw, onFoot: !!RT.player.onFoot },
    timeIdx: RT.timeIdx ?? 3
  };
  try {
    window.localStorage?.setItem(`${SAVE_SLOT_PREFIX}${slotNum}`, JSON.stringify(payload));
    RT.hooks.showToast(`💾 Progres disimpan ke Slot ${slotNum}!`);
  } catch (_) {
    RT.hooks.showToast('⚠️ Gagal menyimpan ke penyimpanan browser.');
  }
  renderSaveSlotsList();
}

function applySaveSlotAndPlay(slotNum: number) {
  const snap = readSaveSlot(slotNum);
  if (!snap || !RT.story) return;
  document.getElementById('save-modal')?.classList.remove('open');
  _saveOpenedFromOverlay = false;

  if (window.__GAME_SECTOR_SYS) window.__GAME_SECTOR_SYS.unloadActiveOuterSector();
  clearCombatZombies();
  syncPovCarriedMesh(null);

  Object.assign(RT.story, snap.story);
  RT.story.finished = false;
  if (snap.car) {
    RT.car.x = snap.car.x; RT.car.y = snap.car.y; RT.car.z = snap.car.z;
    RT.car.heading = snap.car.heading; RT.car.speed = 0; RT.car.knockVx = 0; RT.car.knockVz = 0;
  }
  if (snap.player) {
    RT.player.x = snap.player.x; RT.player.y = snap.player.y; RT.player.z = snap.player.z;
    RT.player.yaw = snap.player.yaw;
    if (snap.player.onFoot && !RT.player.onFoot) exitCarToFoot();
    else if (!snap.player.onFoot && RT.player.onFoot) enterCarFromFoot();
  }
  applyTimePreset(typeof snap.timeIdx === 'number' ? snap.timeIdx : 3);
  setRain(RT.story.weatherMode === 'rain' || RT.story.weatherMode === 'storm', RT.story.weatherMode === 'storm');
  const nearCar = findClosestRoadFrameAny(RT.car.x, RT.car.z);
  const sec = nearCar?.frame ? Math.min(NUM_SECTORS - 1, Math.floor((nearCar.frame.t ?? 0) * NUM_SECTORS)) : 0;
  updateSectorVisibility(RT.car.x, RT.car.z, sec, 340);
  updateStoryUI();
  RT.introPlayed = true;
  RT.hooks.startOrResumeGame?.();
  RT.hooks.showToast(`📂 Slot ${slotNum} dimuat (Stage ${snap.stageNum})!`);
}

function renderSaveSlotsList() {
  const wrap = document.getElementById('save-slots-list');
  const hintEl = document.getElementById('save-modal-hint');
  if (!wrap) return;
  if (hintEl) {
    hintEl.textContent = RT.gameStarted
      ? 'Simpan progres permainan saat ini ke slot atau muat kembali perjalanan yang pernah disimpan.'
      : 'Pilih slot tersimpan untuk langsung melanjutkan permainan, atau mulai permainan baru untuk menyimpan progres.';
  }
  wrap.innerHTML = '';
  for (let slot = 1; slot <= 3; slot++) {
    const data = readSaveSlot(slot);
    const row = document.createElement('div');
    row.className = `save-slot-row${data ? '' : ' empty'}`;
    const meta = document.createElement('div');
    meta.className = 'save-slot-meta';
    if (data) {
      const s = data.story || {};
      meta.innerHTML = `<strong>Slot ${slot} — Stage ${data.stageNum} (${escapeDocHtml(data.zoneLabel)})</strong><span>❤️ ${Math.round(s.hp ?? 100)}% &bull; ⛽ ${Math.round(s.fuel ?? 100)}% &bull; 🔎 Bukti ${s.cluesFound ?? 0}/6 &bull; ${escapeDocHtml(data.savedAt)}</span>`;
    } else {
      meta.innerHTML = `<strong>Slot ${slot} — Kosong</strong><span>Belum ada data perjalanan yang tersimpan di slot ini.</span>`;
    }
    const actions = document.createElement('div');
    actions.className = 'save-slot-actions';
    if (data) {
      const loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.className = 'save-act-btn';
      loadBtn.textContent = 'Muat Data';
      loadBtn.addEventListener('click', () => applySaveSlotAndPlay(slot));
      actions.appendChild(loadBtn);
    }
    if (RT.gameStarted) {
      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'save-act-btn secondary';
      saveBtn.textContent = data ? 'Timpa Slot' : 'Simpan Di Sini';
      saveBtn.addEventListener('click', () => writeSaveSlot(slot));
      actions.appendChild(saveBtn);
    }
    if (data) {
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'save-act-btn secondary danger';
      delBtn.textContent = 'Hapus';
      delBtn.addEventListener('click', () => {
        try { window.localStorage?.removeItem(`${SAVE_SLOT_PREFIX}${slot}`); } catch (_) {}
        renderSaveSlotsList();
      });
      actions.appendChild(delBtn);
    }
    row.append(meta, actions);
    wrap.appendChild(row);
  }
}

let _saveOpenedFromOverlay = false;
export function openSaveModal(fromOverlay = false) {
  _saveOpenedFromOverlay = fromOverlay;
  if (fromOverlay) document.getElementById('overlay')?.classList.add('hidden');
  mapModal.classList.remove('open');
  modeModal.classList.remove('open');
  document.getElementById('about-modal')?.classList.remove('open');
  renderSaveSlotsList();
  document.getElementById('save-modal')?.classList.add('open');
  updatePauseState();
}
export function closeSaveModal() {
  document.getElementById('save-modal')?.classList.remove('open');
  if (_saveOpenedFromOverlay || !RT.gameStarted) {
    document.getElementById('overlay')?.classList.remove('hidden');
  }
  _saveOpenedFromOverlay = false;
  updatePauseState();
}

let _aboutOpenedFromOverlay = false;
export function openAboutModal(fromOverlay = false) {
  _aboutOpenedFromOverlay = fromOverlay;
  if (fromOverlay) document.getElementById('overlay')?.classList.add('hidden');
  mapModal.classList.remove('open');
  modeModal.classList.remove('open');
  document.getElementById('save-modal')?.classList.remove('open');
  document.getElementById('about-modal')?.classList.add('open');
  updatePauseState();
}
export function closeAboutModal() {
  document.getElementById('about-modal')?.classList.remove('open');
  if (_aboutOpenedFromOverlay || !RT.gameStarted) {
    document.getElementById('overlay')?.classList.remove('hidden');
  }
  _aboutOpenedFromOverlay = false;
  updatePauseState();
}

document.getElementById('btn-overlay-saves')?.addEventListener('click', () => openSaveModal(true));
document.getElementById('btn-close-saves')?.addEventListener('click', closeSaveModal);
document.getElementById('btn-overlay-about')?.addEventListener('click', () => openAboutModal(true));
document.getElementById('btn-close-about')?.addEventListener('click', closeAboutModal);

let _entitiesOpenedFromOverlay = false;
export function openEntitiesViewer(fromOverlay = false) {
  _entitiesOpenedFromOverlay = fromOverlay;
  if (fromOverlay) document.getElementById('overlay')?.classList.add('hidden');
  toggleEntitiesModal(true, updatePauseState);
  checkOrientationHint();
}
export function closeEntitiesViewer() {
  toggleEntitiesModal(false, updatePauseState);
  if (_entitiesOpenedFromOverlay && !RT.gameStarted) {
    document.getElementById('overlay')?.classList.remove('hidden');
  }
  _entitiesOpenedFromOverlay = false;
  updatePauseState();
  checkOrientationHint();
}
document.getElementById('btn-close-entities')?.addEventListener('click', closeEntitiesViewer);
document.getElementById('btn-overlay-entities')?.addEventListener('click', () => openEntitiesViewer(true));
document.getElementById('tile-open-entities')?.addEventListener('click', () => openEntitiesViewer(false));



RT.hooks.updateStoryUI = updateStoryUI;
RT.hooks.showSubtitle = showSubtitle;
RT.hooks.hideSubtitle = hideSubtitle;
RT.hooks.startWarungDialogue = startWarungDialogue;
RT.hooks.startNpcDialogue = startNpcDialogue;
RT.hooks.closeWarungDialogue = closeWarungDialogue;
RT.hooks.startHorrorPrologue = startHorrorPrologue;
RT.hooks.triggerEnding = triggerEnding;
RT.hooks.triggerPocongAmbush = triggerPocongAmbush;
RT.hooks.deactivateHunterPocong = deactivateHunterPocong;
RT.hooks.setGhostOpacity = setGhostOpacity;
RT.hooks.toggleModeModal = toggleModeModal;
RT.hooks.updatePauseState = updatePauseState;
RT.hooks.requestLandscapeFullscreen = requestLandscapeFullscreen;
RT.hooks.checkOrientationHint = checkOrientationHint;
RT.hooks.syncTouchLayoutForFoot = syncTouchLayoutForFoot;
RT.hooks.enterCarFromFoot = enterCarFromFoot;
RT.hooks.exitCarToFoot = exitCarToFoot;
RT.hooks.finishEndingCutscene = finishEndingCutscene;
RT.hooks.resetHorrorCampaign = resetHorrorCampaign;
RT.hooks.setStoryMode = setStoryMode;
RT.hooks.getAvailableAction = getAvailableAction;
RT.hooks.executeAction = executeAction;
RT.hooks.openDocumentModal = openDocumentModal;
RT.hooks.closeDocumentModal = closeDocumentModal;
RT.hooks.triggerSompralViolation = triggerSompralViolation;
RT.hooks.drawRouteMap = drawRouteMap;
RT.hooks.setRain = setRain;
RT.hooks.applyTimePreset = applyTimePreset;
RT.hooks.applyHeadlights = applyHeadlights;
RT.hooks.setWindshieldCracked = setWindshieldCracked;
