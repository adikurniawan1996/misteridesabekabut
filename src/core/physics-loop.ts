// @ts-nocheck
import * as THREE from 'three';
import { showFatalError } from './textures';
import { CIRCUIT_WAYPOINTS, routeCurve, ROUTE_LENGTH_M, ROAD_SAMPLES, roadFrames, LAKE_CENTER_X, LAKE_CENTER_Z, LAKE_WATER_Y, ZONES, CHECKPOINTS, getZoneAtT, smoothstep01, wrapAngle, GRID_MIN, GRID_MAX, GRID_CELL, GRID_DIM, roadGrid, naturalRollingH, HUB_CEN_X, HUB_CEN_Z, HUB_CEN_Y, HUB_NORTH_X, HUB_NORTH_Z, HUB_NORTH_Y, SWAMP_CENTER_X, SWAMP_CENTER_Z, SWAMP_WATER_Y, branchPoint, mainPtAtT, BRANCH_SPECS, BRANCH_ROADS, allBranchFrames, queryNearestRoad, WARUNG_FRAME, WARUNG_POS, isNearWarungArea, makeExploreAnchor, makeBranchAnchor, EXPLORE_ANCHORS, EXPLORE_ANCHOR_LIST, campHendraAnchor, LONE_CAMPS, GAS_STATIONS, MUSHOLA_LIST, distToSegmentXZ, isNearExploreZone, computeWorldTerrainHeight, SoundEngine, canvas, renderer, maxAniso, HD_TEX, HD_LEAF, scene, camera, skyUniforms, skyMat, skyDome, hemiLight, sunLight, dCam, warmLightSources, pooledWarmLights, setActiveSectorBuildTag, registerWarmLight, clearWarmLightsByTag, pmremGenerator, updateEnvironmentMap, TIME_PRESETS } from './world-data-audio';
import { asphaltTex, roadMat, meadowTex, terrainMat, oakBarkTex, oakBarkMat, pineBarkTex, pineBarkMat, birchBarkTex, birchBarkMat, rockTex, rockMat, cliffWallMat, oakLeafTex, oakLeafMat, treeCrownLeafMat, pineLeafTex, pineLeafMat, pineCrownLeafMat, grassTuftTex, grassTuftMat, woodFenceMat, railSteelMat, waterNormal1, worldGroup, bridgeGroup, swampGroup, tunnelGroup, CLIFF_LAT, CLIFF_H, evalCliffSurface, appendGeometry, createForkedTrunkGeo, _shellZ, _shellOut, _shellQuat, addCuppedLeafSpray, buildVolumetricCrownGeo, createBroadleafCrownGeo, createPineCrownGeo, createBirchTrunkGeo, createBirchCrownGeo, createUmbrellaTrunkGeo, createUmbrellaCrownGeo, createShrubGeo, createBoulderGeo, createGrassTuftGeo, forkedTrunkGeo, broadleafCrownGeo, pineTrunkGeo, pineCrownGeo, birchTrunkGeo, birchCrownGeo, umbrellaTrunkGeo, umbrellaCrownGeo, shrubGeo, boulderGeoA, boulderGeoB, grassTuftGeo, fencePostGeo, fenceRailGeo, guardBeamGeo, NUM_SECTORS, NUM_BRANCH_SECTORS, TOTAL_SECTORS, sectors, sectorBuckets, sectorCenters, sectorBounds, updateSectorVisibility, setUseGlbTrees, glbTreeReady, solidObstacles, OBS_CELL, OBS_MIN, OBS_MAX, OBS_DIM, obsGrid, addSolidObstacle, clearSolidObstaclesByTag, resolveCircleObstacles, spawnInstanced, propRand, isInsideLake, isInsideSwamp, isInTunnelClearance, tryAddTree, addMixedTree, addShrub, addGroundedGrass, addRockCluster, isOuterBuiltCorridor, mossyBrickTex, gapuraStoneMat, gapuraTrimMat, gapuraMossMat, gapuraVineMat, gapuraLanternMat, gpPlinthGeo, gpPedestalGeo, gpColGeo, gpCollarGeo, gpCorbelTopGeo, gpTier1Geo, gpTier2Geo, gpFinialGeo, gpBracketGeo, gpKalaGeo, gpLanternHousingGeo, gpLanternCoreGeo, gpMossPadGeo, gpVinePlaneGeo, addGapuraRootTube, timberGapuraMat, dockLanternMat, GAPURA_CONFIGS, createGapuraSignTexture, addGapuraSignPlaque, checkpointArches, createMbahFaceTexture, createLurikClothTexture, mbahChestMesh, mbahHeadGroup, warungGroup, exploreZones, HIDING_SPOTS, NOISE_TRAPS, walkBoxes, villageDoorObj, colonialHouses, colonialDoors, colonialProps, rakaHazardMats, dirtTex, featherAlphaTex, bambooTex, plankTex, roofTileTex, expWoodMat, expRoofMat, expRoofSlateMat, expRoofThatchMat, expDirtMat, expWallMat, expWallLimeMat, expPlankMat, expWallDarkPlankMat, expStoneWellMat, expPuddleMat, registerWalkBox, resolveWalkBoxes, addWorldWallCollider, addDirtTrailToAnchor, buildVillageHouse, addHidingBush, addNoiseTrap, addVillageFenceLine, expPt, randomLootSpots, ZONE_SHORT_NAMES, pondokCandidates, villageKeyCandidates, villageItem1Candidates, villageItem2Candidates, villageLockedSpot, pierCandidates, pierDeckRef, mooredBoats, rakaItemSpot, villageCampFires, addCampfireProp, rakaEndNpc, buildCenterSettlement, vSouthGroup, vMidGroup, vNorthGroup, NPCS, npcCampGroups, sharedNpcFaceTex, sharedNpcSkinMat, sharedNpcFaceMat, sharedNpcHairMat, createVillagerNPC, addLoneForestCamp, gasStationGroups, musholaZones, makeCorrugatedTinTex, makeStripedTarpTex, tinRustMat, tinGalvMat, tarpBlueMat, tarpRedMat, graveyardStoneMat, ironRustMat, industrialConcreteMat, teaHedgeMat, townWallCremaMat, townWallTealMat, createZoneBase, buildTownHouse, buildStreetLampRow, loadedSectorScripts, SECTOR_META, activeOuterSectorKey, activeOuterSectorGroup, activeOuterSectorDispose, activeSectorInteractables, disposeGroupHierarchy, unloadActiveOuterSector, sectorApi, loadOuterSector, getSectorKeyForBranch, SECTOR_BORDER_GATES, sampleGroundLocalY, sampleMinGroundLocalY, sampleVisualTerrainSurfaceY, fallenTreeObj, landslideObj, shovelPickup, chainsawPickup, CLUES, clueRingMat, clueRiskRingMat, clueBeamMat, clueRiskBeamMat, keyRingMat, makeItemLabelTex, createRealisticKeyModel, createRealisticClueModel, villageKeyItem, randomizeHorrorLoot, GHOSTS, shroudTex, pocongBaseMat, pocongRagMatBase, pocongTieMatBase, generatePocongFaceTexture, pocongFaceTexPool, pocongEyeColors, redGlowCanvas, rgCtx, rgGrad, redGlowTex, pocongPts, pocongBodyGeo, pocongTieGeos, pocongRagGeo, pocongFaceGeo, pocongEyeGeo, pocongHaloGeo, pocongMouthGeo, createPocongEntity, setPocongVariant, GHOST_BASE_TS, randomizeRoadGhosts, hunterPocong, trafficCars, createTrafficCar, DUST_COUNT, dustGeo, dustPos, dustSeeds, dustMat, dustPoints, waterWakeGroup, waterWakeRings, waterWakeBow, SPLASH_COUNT, splashGeo, splashPos, splashVel, splashLife, waterSplashPoints, MIST_COUNT, fogMistGeo, fogMistPos, fogMistSeeds, fogMistMat, fogMistPoints, sunRayUniforms, sunRayMat, sunRayGroup, sunShafts, SUN_RAY_COUNT, RAY_SPAN, RAY_HALF, rayPlaneGeo, rayRand, _sunDirNorm, _sunRayQuat } from './world-geometry';
import { carGroup, chassisTiltGroup, leatherTex, dashMat, trimDarkMat, brushedMetalMat, hoodPaintMat, hoodGeo, hoodMesh, exteriorBodyGroup, extHeadMat, cockpitGroup, DRIVER_X, dashBody, cowlPanel, dashBolster, dashAccent, gaugeCanvas, gCtx, gaugeTex, clusterFrame, gaugeScreen, drawDashboardGauges, navCanvas, navCtx, navTex, navBezel, navScreen, drawCockpitNavScreen, steeringWheelGroup, topMarker, hub, hubEmblem, spokeLeft, spokeRight, spokeBottom, createAlignedPillar, roofHeader, rearMirror, createSideMirror, WINDSHIELD_TILT, windshield, setWindshieldCracked, wiperMat, wiperPivotL, wiperBladeL, wiperPivotR, wiperBladeR, headLightL, headLightR, HEADLIGHT_INTENSITIES, HEADLIGHT_DISTANCES, flashlightSpot, flashlightBounce, flashlightTarget, povFlashlightGroup, povFistGroup, povCrowbarGroup, povChainsawGroup, povPistolGroup, povPistolFlash, povShotgunGroup, povShotgunFlash, setFistClench, povCarriedGroup, syncPovCarriedMesh, applyQualityMode, QUALITY_LABELS, applyHeadlights, RAIN_COUNT, rainGeo, rainPos, rainSeeds, rainAlphaAttr, rainUniforms, rainMat, rainLines, updateSunRayMood, setRain, applyTimePreset, miniCanvas, miniCtx, fullCanvas, fullCtx, mapModal, WORLD_CX, WORLD_CZ, WORLD_W, WORLD_H, FULL_MAP_PAD, selectedBiomeId, hoveredBiomeId, mapZoom, mapPanX, mapPanZ, isDraggingMap, mapDragMoved, mapDragStartX, mapDragStartY, getMapViewport, worldToMap, isTInZone, drawMapLabel, findClosestRoadFrameAny, mapHoverFrame, getMapHoverFrameFromEvent, drawRouteMap, drawMiniMap, drawFullMap, syncBiomeTabHighlightUI, setDevTeleportEnabled, zoneListEl, modeModal, docModal, inventoryModal, closeDocumentModal, toggleInventoryModal, triggerSompralViolation, queueStoryBeats, startHorrorPrologue, WARUNG_LORE, HORROR_MONOLOGUES, heldBottleGroup, bShell, bNeck, bCap, bottleLiquidMesh, _mbahWorldPos, showSubtitle, hideSubtitle, getWarungMainChoices, showWarungMenuLine, startWarungDialogue, closeWarungDialogue, getDynamicClueHintText, describeDirectionFromNpc, showNpcWayfindingMenu, getNpcDialogChoices, startNpcDialogue, syncTouchLayoutForFoot, triggerPocongAmbush, deactivateHunterPocong, exitCarToFoot, enterCarFromFoot, getAvailableAction, executeAction, updateStoryUI, openEndingModal, finishEndingCutscene, triggerEnding, resetHorrorCampaign, setGhostOpacity, setStoryMode, requestLandscapeFullscreen, checkOrientationHint, updatePauseState, toggleFullMap, toggleModeModal, closeEntitiesViewer, closeSaveModal, closeAboutModal } from './cockpit-map-ui';
import { RT, ENABLE_GLB_HIGH_PRESETS, probeWebGLPerf, resolveInitialQualityMode, isValidQualityMode, QualityMode } from './runtime';
import { STAGE_BARRICADES, isStageBarricadeLocked, updateStageBarricades, SHACK_DAMAGE_LIST } from './world-geometry';
import { clearCombatZombies, damageZombiesInRadius, getMeleeCameraKick, getMeleeSwingProgress, getMeleeSwingState, getPistolShotState, getShotgunShotState, getZombieDangerLevel, resolveNpcWalkCollision, resolveZombieCarCollision, resolveZombieWalkCollision, spawnChainedZombie, spawnZombie, stepChaseWithObstacleAvoidance, stunZombiesInRadius, triggerFootPrimaryAttack, updateCombatZombies } from './combat-zombies';
// =========================================================================
// 8. INPUT HANDLING & PHYSICS LOOP (DESKTOP + MOBILE TOUCH / GYRO)
// =========================================================================
RT.keys = Object.create(null);
RT.controlMode = RT.isMobileDevice ? 'touch-btn' : 'keyboard'; RT.camMode = 0; RT.gameStarted = false; RT.isPaused = true;
RT.cruiseEnabled = false;
RT.cruiseTargetSpeed = 18;
export let blinkerMode = 0;
export let blinkerTimer = 0;
export let blinkerOnPhase = false;

RT.mouseState = { normX: 0, leftDown: false, rightDown: false, draggingLook: false, lastX: 0, lastY: 0, downX: 0, downY: 0, downTime: 0, lookYaw: 0, lookPitch: 0 };
RT.touchState = { left: false, right: false, gas: false, brake: false, drift: false, sprint: false, wheelVal: 0, wheelActive: false, analogX: 0, analogY: 0, analogTargetX: 0, analogTargetY: 0, analogActive: false, analogPointerId: null, gyroSteer: 0, gyroEnabled: false, lookPointerId: null };
RT.sound = new SoundEngine();
RT.activeZombieHook = { spawn: spawnZombie, spawnChained: spawnChainedZombie, damageInRadius: damageZombiesInRadius, clear: clearCombatZombies };

export function showToast(msg) {
  const el = document.getElementById('toast');
  const txt = RT.isMobileDevice
    ? String(msg).replace(/\btekan\s+\[E\]/gi, 'tap tombol Aksi').replace(/\[Klik Kiri\]/gi, 'tombol Serang').replace(/\s*\[(?:E|Tab|Spasi)\]/gi, '')
    : msg;
  el.textContent = txt; el.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.remove('show'), 2200);
}

export function syncModeModalUI() {
  document.querySelectorAll('#mode-story-tiles .mode-tile').forEach((el) => {
    el.classList.toggle('active', el.dataset.story === RT.story.mode);
  });
  document.querySelectorAll('#mode-drive-tiles .mode-tile').forEach((el) => {
    el.classList.toggle('active', el.dataset.ctrl === RT.controlMode);
  });
  document.querySelectorAll('#mode-time-tiles .mode-tile').forEach((el) => {
    el.classList.toggle('active', Number(el.dataset.time) === RT.timeIdx);
  });
  document.getElementById('tile-rain').classList.toggle('active', RT.rainEnabled);
  document.getElementById('tile-rain-val').textContent = RT.rainEnabled ? (RT.rainHeavy ? 'Deras' : 'Ringan') : 'Mati';
  document.getElementById('tile-lights').classList.toggle('active', RT.lightsMode > 0);
  document.getElementById('tile-lights-val').textContent = ['Mati', 'Dekat', 'Jauh'][RT.lightsMode];
  document.getElementById('tile-cam').classList.toggle('active', RT.camMode === 1);
  document.getElementById('tile-cam-val').textContent = RT.camMode === 0 ? 'Kokpit POV' : 'Kap Mesin';
  document.getElementById('tile-cruise').classList.toggle('active', RT.cruiseEnabled);
  document.getElementById('tile-cruise-val').textContent = RT.cruiseEnabled ? `${Math.round(RT.cruiseTargetSpeed * 3.6)} km/j` : 'Mati';
  document.getElementById('tile-audio').classList.toggle('active', RT.sound.enabled);
  document.getElementById('tile-audio-val').textContent = RT.sound.enabled ? 'Aktif' : 'Mati';
  document.querySelectorAll('#mode-quality-tiles .mode-tile').forEach((el) => {
    el.classList.toggle('active', (el as HTMLElement).dataset.quality === RT.qualityMode);
  });
  document.querySelectorAll('#overlay-quality-pills .q-pill').forEach((el) => {
    el.classList.toggle('active', (el as HTMLElement).dataset.quality === RT.qualityMode);
  });
  const qNote = document.getElementById('overlay-quality-note');
  if (qNote) {
    const label = QUALITY_LABELS[RT.qualityMode] || RT.qualityMode;
    qNote.textContent = RT.manualQualityChosen ? `Dipilih: ${label}` : `Otomatis: ${label}`;
  }
  const sensSlider = document.getElementById('rng-look-sens') as HTMLInputElement | null;
  const sensLbl = document.getElementById('lbl-look-sens');
  const curSens = Number(RT.lookSensitivity || 1.0);
  if (sensSlider) sensSlider.value = curSens.toFixed(1);
  if (sensLbl) sensLbl.textContent = `${curSens.toFixed(1)}x`;
}

export async function enableGyroIfNeeded() {
  if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
    try {
      const res = await DeviceOrientationEvent.requestPermission();
      if (res !== 'granted') {
        showToast('Izin sensor miring ditolak — kembali ke Tombol Sentuh');
        setControlMode('touch-btn');
        return;
      }
    } catch (_) {}
  }
  RT.touchState.gyroEnabled = true;
}

export function setControlMode(mode) {
  RT.controlMode = mode;
  const isMouse = mode === 'mouse';
  const isTouchMode = mode === 'touch-analog' || mode === 'touch-btn' || mode === 'touch-wheel' || mode === 'gyro';
  const labels = {
    'touch-analog': 'Mode: Analog HP',
    'touch-btn': 'Mode: Tombol Sentuh',
    'touch-wheel': 'Mode: Setir Geser',
    'gyro': 'Mode: Gyro HP',
    'keyboard': 'Mode: Keyboard + Look',
    'mouse': 'Mode: Stir Mouse'
  };
  document.getElementById('lbl-control-mode').textContent = labels[mode] || 'Mode';
  document.getElementById('btn-control-mode').classList.toggle('active', isMouse || isTouchMode);
  document.getElementById('mouse-steer-bar').classList.toggle('visible', isMouse);
  document.getElementById('hud-controls-hint').style.display = (isMouse || isTouchMode || RT.isMobileDevice) ? 'none' : 'block';

  document.getElementById('touch-controls').classList.toggle('active', isTouchMode);
  syncTouchLayoutForFoot();

  ['opt-touch-analog', 'opt-touch-btn', 'opt-touch-wheel', 'opt-keyboard', 'opt-mouse'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('selected', el.dataset.mode === mode);
  });
  RT.touchState.left = false; RT.touchState.right = false; RT.touchState.gas = false;
  RT.touchState.brake = false; RT.touchState.drift = false; RT.touchState.wheelVal = 0; RT.touchState.wheelActive = false;
  RT.touchState.analogX = 0; RT.touchState.analogY = 0; RT.touchState.analogTargetX = 0; RT.touchState.analogTargetY = 0; RT.touchState.analogActive = false; RT.touchState.analogPointerId = null;
  const knob = document.getElementById('touch-wheel-knob');
  if (knob) knob.style.left = '50%';
  const aKnob = document.getElementById('touch-analog-knob');
  if (aKnob) { aKnob.style.left = '50%'; aKnob.style.top = '50%'; }
  RT.mouseState.lookYaw = 0; RT.mouseState.lookPitch = 0;
  if (mode === 'gyro') {
    ensureGyroOrientationListener();
    enableGyroIfNeeded();
  }
  syncModeModalUI();
}

RT.needsPausedRender = true;
let _startingWithIntro = false;
export async function startOrResumeGame() {
  if (_startingWithIntro) return;
  document.getElementById('overlay').classList.add('hidden');
  mapModal.classList.remove('open');
  modeModal.classList.remove('open');

  if (!RT.gameStarted && !RT.introPlayed && RT.story?.mode === 'horror' && RT.hooks.playIntroCinematic) {
    _startingWithIntro = true;
    try {
      await RT.hooks.playIntroCinematic();
    } finally {
      _startingWithIntro = false;
    }
  }

  RT.gameStarted = true;
  RT.introPlayed = true;
  updatePauseState();
  RT.needsPausedRender = true;
  RT.lastTime = performance.now();
  document.getElementById('btn-start').textContent = 'Lanjutkan Permainan';
  RT.sound.init();
  requestLandscapeFullscreen();
  checkOrientationHint();
  if (RT.story.mode === 'horror' && !RT.story.prologuePlayed) startHorrorPrologue();
}

export function openMenu() {
  RT.mouseState.leftDown = false; RT.mouseState.rightDown = false;
  mapModal.classList.remove('open');
  modeModal.classList.remove('open');
  document.getElementById('overlay').classList.remove('hidden');
  updatePauseState();
  checkOrientationHint();
}

window.addEventListener('keydown', (e) => {
  const introEl = document.getElementById('intro-cinematic');
  if (introEl && introEl.classList.contains('intro-active')) return;
  const code = e.code; RT.keys[code] = true;
  if (code === 'F8') {
    e.preventDefault();
    if (!ENABLE_GLB_HIGH_PRESETS) {
      showToast('🌳 Grafik High/Ultra (GLB pohon) sementara dinonaktifkan — memakai vegetasi prosedural');
      return;
    }
    const next = !RT.useGlbTrees;
    setUseGlbTrees(next);
    if (next && !glbTreeReady) {
      showToast('⏳ Memuat pohon GLB...');
    } else {
      showToast(next ? '🌲 Pohon GLB (tree.glb) AKTIF — tekan F8 untuk bandingkan' : '🌳 Pohon Prosedural Awal AKTIF — tekan F8 untuk GLB');
    }
    return;
  }
  if (code === 'F9' || ((e.ctrlKey || e.metaKey) && e.shiftKey && code === 'KeyD')) {
    e.preventDefault();
    setDevTeleportEnabled(!RT.devTeleportEnabled);
    showToast(RT.devTeleportEnabled ? '🛠️ Mode Developer Aktif: Teleport peta dibuka' : '🔒 Mode Developer Mati: Teleport peta dikunci');
    return;
  }
  if (RT.endingCutscene.active && (code === 'KeyE' || code === 'Space' || code === 'Escape')) {
    e.preventDefault(); finishEndingCutscene(); return;
  }
  if (code === 'Tab') { e.preventDefault(); if (RT.gameStarted) toggleFullMap(); return; }
  if (code === 'KeyI') {
    if (RT.gameStarted && !RT.player.inDialogue) {
      e.preventDefault();
      if (docModal && docModal.classList.contains('open')) closeDocumentModal();
      toggleInventoryModal();
    }
    return;
  }
  if (RT.player.onFoot && RT.player.knockdown && (RT.player.knockdownTimer || 0) > 0.35 && (code === 'Space' || code === 'KeyE')) {
    e.preventDefault();
    standUpFromKnockdown();
    return;
  }
  if ((code === 'KeyE' || code === 'Space') && docModal && docModal.classList.contains('open')) {
    e.preventDefault();
    closeDocumentModal();
    return;
  }
  if (code === 'Escape') {
    const saveEl = document.getElementById('save-modal');
    if (saveEl && saveEl.classList.contains('open')) { closeSaveModal(); return; }
    const aboutEl = document.getElementById('about-modal');
    if (aboutEl && aboutEl.classList.contains('open')) { closeAboutModal(); return; }
    const entEl = document.getElementById('entities-modal');
    if (entEl && entEl.classList.contains('open')) { closeEntitiesViewer(); return; }
    if (docModal && docModal.classList.contains('open')) { closeDocumentModal(); return; }
    if (inventoryModal && inventoryModal.classList.contains('open')) { toggleInventoryModal(false); return; }
    if (RT.player.inDialogue) { closeWarungDialogue(); return; }
    const puzEl = document.getElementById('puzzle-modal');
    if (puzEl && puzEl.classList.contains('open')) { RT.hooks.closePadlockModal(); return; }
    if (modeModal.classList.contains('open')) { toggleModeModal(false); return; }
    if (mapModal.classList.contains('open')) { toggleFullMap(false); return; }
    if (!RT.gameStarted) return;
    if (RT.isPaused) startOrResumeGame(); else openMenu();
    return;
  }
  const overlayEl = document.getElementById('overlay');
  const overlayVisible = Boolean(overlayEl && !overlayEl.classList.contains('hidden'));
  const subModalOpen = Boolean(
    mapModal.classList.contains('open')
    || modeModal.classList.contains('open')
    || document.getElementById('entities-modal')?.classList.contains('open')
    || document.getElementById('save-modal')?.classList.contains('open')
    || document.getElementById('about-modal')?.classList.contains('open')
  );
  if (overlayVisible && !subModalOpen) {
    const items = Array.from(document.querySelectorAll('#main-menu-list .menu-item')) as HTMLElement[];
    if (items.length > 0 && (code === 'ArrowUp' || code === 'ArrowDown' || code === 'KeyW' || code === 'KeyS')) {
      e.preventDefault();
      let idx = items.findIndex((el) => el.classList.contains('active'));
      if (idx < 0) idx = 0;
      const step = (code === 'ArrowDown' || code === 'KeyS') ? 1 : -1;
      const nextIdx = (idx + step + items.length) % items.length;
      items.forEach((el, i) => el.classList.toggle('active', i === nextIdx));
      items[nextIdx]?.focus({ preventScroll: true });
      return;
    }
    if (code === 'Enter') {
      e.preventDefault();
      const activeBtn = (document.querySelector('#main-menu-list .menu-item.active') as HTMLElement | null) || items[0];
      activeBtn?.click();
      return;
    }
  }
  if (RT.isPaused && !overlayVisible && !subModalOpen && (code === 'Enter' || code === 'Space')) {
    e.preventDefault(); startOrResumeGame(); return;
  }
  if (RT.player.inDialogue && RT.activeDialogueChoices) {
    if (code === 'Digit1' && RT.activeDialogueChoices[0]) { e.preventDefault(); RT.activeDialogueChoices[0].onSelect(); return; }
    if (code === 'Digit2' && RT.activeDialogueChoices[1]) { e.preventDefault(); RT.activeDialogueChoices[1].onSelect(); return; }
    if (code === 'Digit3' && RT.activeDialogueChoices[2]) { e.preventDefault(); RT.activeDialogueChoices[2].onSelect(); return; }
    if (code === 'Digit4' && RT.activeDialogueChoices[3]) { e.preventDefault(); RT.activeDialogueChoices[3].onSelect(); return; }
  }
  if (RT.player.onFoot && !RT.player.inDialogue && !RT.player.knockdown && !RT.isPaused) {
    if (code === 'Digit1') {
      RT.story.activeGear = 'fist';
      updateStoryUI();
      showToast('✊ Tangan Kosong aktif');
      return;
    }
    if (code === 'Digit2') {
      if (RT.story.hasCrowbar) {
        RT.story.activeGear = 'crowbar';
        updateStoryUI();
        showToast('🧰 Linggis Besi aktif');
      } else {
        showToast('Belum punya Linggis Besi (Kampung Teh - Stage 1)');
      }
      return;
    }
    if (code === 'Digit3') {
      if (RT.story.hasChainsaw) {
        RT.story.activeGear = 'chainsaw';
        updateStoryUI();
        showToast('🪚 Gergaji Mesin aktif — siap tebas monster mutan!');
      } else {
        showToast('Belum punya Gergaji Mesin (Pondok / Mang Ujang)');
      }
      return;
    }
    if (code === 'Digit4') {
      if (RT.story.hasPistol) {
        RT.story.activeGear = 'pistol';
        updateStoryUI();
        showToast(`🔫 Pistol aktif (${RT.story.pistolAmmo ?? 0} peluru) — Klik Kiri untuk menembak!`);
      } else {
        showToast('Belum punya Pistol (didapat di Terowongan Stage 4)');
      }
      return;
    }
    if (code === 'Digit5') {
      if (RT.story.hasShotgun) {
        RT.story.activeGear = 'shotgun';
        updateStoryUI();
        showToast(`💥 Shotgun aktif (${RT.story.shotgunAmmo ?? 0} shell) — Semburan jarak dekat!`);
      } else {
        showToast('Belum punya Shotgun (didapat di Gudang Senjata Pabrik Stage 5)');
      }
      return;
    }
  }
  if (code === 'Space') e.preventDefault();
  if (code === 'KeyM') {
    setControlMode(RT.controlMode === 'keyboard' ? 'mouse' : 'keyboard');
    showToast(RT.controlMode === 'mouse' ? 'Mode Stir Mouse Aktif' : 'Mode Keyboard + Mouse Look Aktif');
  } else if (code === 'KeyL') {
    if (RT.player.onFoot) {
      RT.player.flashlightOn = !RT.player.flashlightOn;
      syncTouchLayoutForFoot();
      showToast(RT.player.flashlightOn ? 'Senter Saku: Nyala' : 'Senter Saku: Mati (Lebih Aman)');
    } else {
      RT.lightsMode = (RT.lightsMode + 1) % 3; applyLightsAndToast();
    }
  } else if (code === 'KeyT') {
    if (!RT.devTeleportEnabled) return;
    RT.devManualTimeOverride = true;
    applyTimePreset(RT.timeIdx + 1); showToast('Waktu (Dev): ' + TIME_PRESETS[RT.timeIdx].name);
  } else if (code === 'KeyH') {
    cycleRainMode();
  } else if (code === 'KeyC') {
    if (RT.player.onFoot) {
      RT.player.crouching = !RT.player.crouching;
      syncTouchLayoutForFoot();
    } else {
      RT.camMode = (RT.camMode + 1) % 2; cockpitGroup.visible = RT.camMode === 0;
      document.getElementById('btn-cam').innerHTML = (RT.camMode === 0 ? 'Kokpit' : 'Kap Mesin') + ' <span class="kbd">C</span>';
      showToast(RT.camMode === 0 ? 'Kamera Kokpit POV' : 'Kamera Kap Mesin');
    }
  } else if (code === 'KeyV') {
    RT.sound.setEnabled(!RT.sound.enabled);
    document.getElementById('btn-audio').classList.toggle('active', RT.sound.enabled);
    document.getElementById('btn-audio').innerHTML = (RT.sound.enabled ? 'Suara: On' : 'Suara: Off') + ' <span class="kbd">V</span>';
  } else if (code === 'KeyG') {
    if (!RT.player.onFoot) {
      RT.cruiseEnabled = !RT.cruiseEnabled; if (RT.cruiseEnabled) RT.cruiseTargetSpeed = Math.max(12, RT.car.speed);
      document.getElementById('btn-cruise').classList.toggle('active', RT.cruiseEnabled);
      showToast(RT.cruiseEnabled ? `Cruise Control: ${Math.round(RT.cruiseTargetSpeed * 3.6)} km/j` : 'Cruise Control Mati');
    }
  } else if (code === 'KeyQ') {
    if (!RT.player.onFoot) { blinkerMode = blinkerMode === -1 ? 0 : -1; blinkerTimer = 0; blinkerOnPhase = true; }
    else if (RT.story.bandages > 0 && RT.story.hp < 100) {
      RT.story.bandages -= 1;
      RT.story.hp = Math.min(100, (RT.story.hp || 100) + 35);
      RT.sound.playUnlock();
      showToast(`🩹 Perban dipakai (+35 HP • sisa ${RT.story.bandages})`);
      updateStoryUI();
    }
  } else if (code === 'KeyE') {
    const act = getAvailableAction();
    if (act) { e.preventDefault(); executeAction(act); }
    else if (!RT.player.onFoot) { blinkerMode = blinkerMode === 1 ? 0 : 1; blinkerTimer = 0; blinkerOnPhase = true; }
  }
  else if (code === 'KeyF') {
    if (!RT.player.onFoot) {
      RT.sound.init();
      RT.sound.playHorn();
      if (RT.story.mode === 'horror' && !RT.story.stage1HasPortalKey && Math.hypot(RT.car.x - EXPLORE_ANCHORS.pasarMalam.x, RT.car.z - EXPLORE_ANCHORS.pasarMalam.z) < 52) {
        triggerSompralViolation('Membunyikan klakson keras di area Pasar Malam yang mati listrik!', 1);
      }
    }
  }
  else if (code === 'KeyR') {
    if (RT.player.onFoot) return;
    const nowMs = performance.now();
    if (nowMs - lastResetTapAt < 1200) {
      lastResetTapAt = 0;
      resetCarToRoad();
    } else {
      lastResetTapAt = nowMs;
      showToast('Tekan R 2x untuk meluruskan mobil ke jalan terdekat');
    }
  }
});

export function applyLightsAndToast() {
  applyHeadlights();
  showToast('Lampu Depan: ' + ['Mati', 'Dekat', 'Jauh'][RT.lightsMode]);
}

window.addEventListener('keyup', (e) => { RT.keys[e.code] = false; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('mousedown', (e) => {
  if (RT.isPaused) return;
  RT.sound.init();
  RT.mouseState.downX = e.clientX;
  RT.mouseState.downY = e.clientY;
  RT.mouseState.downTime = performance.now();
  if (!RT.player.onFoot) {
    if (e.button === 0) RT.mouseState.leftDown = true;
    if (e.button === 2) RT.mouseState.rightDown = true;
  }
  if (RT.controlMode === 'keyboard' || RT.player.onFoot) { RT.mouseState.draggingLook = true; RT.mouseState.lastX = e.clientX; RT.mouseState.lastY = e.clientY; }
});
window.addEventListener('mouseup', (e) => {
  if (e.button === 0 && !RT.isPaused && RT.player.onFoot && !RT.player.inDialogue && !RT.player.knockdown) {
    const dragDist = Math.hypot(e.clientX - (RT.mouseState.downX ?? e.clientX), e.clientY - (RT.mouseState.downY ?? e.clientY));
    if (dragDist < 12) triggerFootPrimaryAttack();
  }
  if (e.button === 0) RT.mouseState.leftDown = false;
  if (e.button === 2) RT.mouseState.rightDown = false;
  RT.mouseState.draggingLook = false;
});
window.addEventListener('mousemove', (e) => {
  RT.mouseState.normX = (e.clientX / window.innerWidth) * 2 - 1;
  if (!RT.isPaused && RT.mouseState.draggingLook) {
    const rawDx = e.clientX - RT.mouseState.lastX, rawDy = e.clientY - RT.mouseState.lastY;
    RT.mouseState.lastX = e.clientX; RT.mouseState.lastY = e.clientY;
    const dx = Math.max(-110, Math.min(110, rawDx));
    const dy = Math.max(-90, Math.min(90, rawDy));
    const sens = RT.lookSensitivity || 1.0;
    if (RT.player.onFoot && !RT.player.inDialogue) {
      RT.player.yaw -= dx * 0.0052 * sens;
      RT.player.pitch = Math.max(-0.65, Math.min(0.65, RT.player.pitch - dy * 0.0042 * sens));
    } else if (RT.controlMode === 'keyboard') {
      RT.mouseState.lookYaw = Math.max(-1.05, Math.min(1.05, RT.mouseState.lookYaw - dx * 0.0045 * sens));
      RT.mouseState.lookPitch = Math.max(-0.35, Math.min(0.45, RT.mouseState.lookPitch - dy * 0.0035 * sens));
    }
  }
});

document.getElementById('opt-touch-analog')?.addEventListener('click', () => setControlMode('touch-analog'));
document.getElementById('opt-touch-btn')?.addEventListener('click', () => setControlMode('touch-btn'));
document.getElementById('opt-touch-wheel')?.addEventListener('click', () => setControlMode('touch-wheel'));
document.getElementById('opt-keyboard')?.addEventListener('click', () => setControlMode('keyboard'));
document.getElementById('opt-mouse')?.addEventListener('click', () => setControlMode('mouse'));
document.querySelectorAll('#main-menu-list .menu-item').forEach((btn) => {
  const activate = () => {
    document.querySelectorAll('#main-menu-list .menu-item').forEach((el) => el.classList.remove('active'));
    btn.classList.add('active');
  };
  btn.addEventListener('pointerenter', activate);
  btn.addEventListener('focus', activate);
});
document.getElementById('rng-look-sens')?.addEventListener('input', (e) => {
  const raw = Number((e.target as HTMLInputElement).value);
  const clamped = Math.max(0.4, Math.min(2.4, Number.isFinite(raw) ? raw : 1.0));
  RT.lookSensitivity = clamped;
  const lbl = document.getElementById('lbl-look-sens');
  if (lbl) lbl.textContent = `${clamped.toFixed(1)}x`;
  try { window.localStorage?.setItem('fd_look_sens', clamped.toFixed(2)); } catch (_) {}
});
export const startBtnEl = document.getElementById('btn-start');
export let lastStartTap = 0;
export const handleStartTap = (e) => {
  const now = performance.now();
  if (now - lastStartTap < 350) return;
  lastStartTap = now;
  if (e && e.cancelable) e.preventDefault();
  startOrResumeGame();
};
startBtnEl.addEventListener('click', handleStartTap);
startBtnEl.addEventListener('touchend', handleStartTap, { passive: false });
document.getElementById('btn-menu').addEventListener('click', openMenu);
document.getElementById('btn-map').addEventListener('click', () => toggleFullMap(true));
document.getElementById('btn-mode-menu').addEventListener('click', () => toggleModeModal(true));
document.getElementById('btn-overlay-options')?.addEventListener('click', () => {
  document.getElementById('overlay')?.classList.add('hidden');
  toggleModeModal(true, true);
});
document.getElementById('btn-close-mode').addEventListener('click', () => toggleModeModal(false));
document.getElementById('minimap-header').addEventListener('click', (e) => { e.stopPropagation(); toggleFullMap(true); });
document.getElementById('btn-close-map').addEventListener('click', () => toggleFullMap(false));
document.getElementById('btn-control-mode').addEventListener('click', () => {
  const order = ['keyboard', 'mouse', 'touch-btn', 'touch-wheel'];
  const next = order[(order.indexOf(RT.controlMode) + 1) % order.length];
  setControlMode(next);
});
document.getElementById('btn-time').addEventListener('click', () => {
  if (!RT.devTeleportEnabled) return;
  RT.devManualTimeOverride = true;
  applyTimePreset(RT.timeIdx + 1);
  syncModeModalUI();
});
document.getElementById('btn-cruise').addEventListener('click', () => {
  RT.cruiseEnabled = !RT.cruiseEnabled; if (RT.cruiseEnabled) RT.cruiseTargetSpeed = Math.max(12, RT.car.speed);
  document.getElementById('btn-cruise').classList.toggle('active', RT.cruiseEnabled);
  syncModeModalUI();
});
document.getElementById('btn-lights').addEventListener('click', () => {
  if (RT.player.onFoot) {
    RT.player.flashlightOn = !RT.player.flashlightOn;
    syncTouchLayoutForFoot();
    showToast(RT.player.flashlightOn ? 'Senter Saku: Nyala' : 'Senter Saku: Mati (Lebih Aman)');
  } else {
    RT.lightsMode = (RT.lightsMode + 1) % 3; applyHeadlights(); syncModeModalUI();
  }
});
function cycleRainMode() {
  if (!RT.rainEnabled) {
    RT.story.weatherMode = 'rain';
    RT.story.weatherTimer = 45;
    setRain(true, false);
    showToast('🌧️ Hujan Ringan & Wiper Aktif');
  } else if (!RT.rainHeavy) {
    RT.story.weatherMode = 'storm';
    RT.story.weatherTimer = 35;
    setRain(true, true);
    showToast('⛈️ Hujan Deras & Petir!');
  } else {
    RT.story.weatherMode = 'fog';
    RT.story.weatherTimer = 150;
    setRain(false, false);
    showToast('🌫️ Hujan Reda — Kabut Malam');
  }
  syncModeModalUI();
}
document.getElementById('btn-rain').addEventListener('click', cycleRainMode);
document.getElementById('btn-cam').addEventListener('click', () => {
  RT.camMode = (RT.camMode + 1) % 2; cockpitGroup.visible = RT.camMode === 0;
  document.getElementById('btn-cam').innerHTML = (RT.camMode === 0 ? 'Kokpit' : 'Kap Mesin') + ' <span class="kbd">C</span>';
  syncModeModalUI();
});
document.getElementById('btn-audio').addEventListener('click', () => {
  RT.sound.init(); RT.sound.setEnabled(!RT.sound.enabled);
  document.getElementById('btn-audio').classList.toggle('active', RT.sound.enabled);
  document.getElementById('btn-audio').innerHTML = (RT.sound.enabled ? 'Suara: On' : 'Suara: Off') + ' <span class="kbd">V</span>';
  syncModeModalUI();
});
export function toggleMissionModal(forceState?: boolean) {
  const mm = document.getElementById('mission-modal');
  if (!mm) return;
  const open = typeof forceState === 'boolean' ? forceState : !mm.classList.contains('open');
  if (open) {
    mapModal.classList.remove('open');
    modeModal.classList.remove('open');
  }
  mm.classList.toggle('open', open);
  updatePauseState();
}
document.getElementById('btn-toggle-mission').addEventListener('click', () => toggleMissionModal());
document.getElementById('btn-mission-menu')?.addEventListener('click', () => toggleMissionModal());
document.getElementById('btn-close-mission')?.addEventListener('click', () => toggleMissionModal(false));

// Mode Modal Tile Actions
document.querySelectorAll('#mode-story-tiles .mode-tile').forEach((el) => {
  el.addEventListener('click', () => {
    setStoryMode(el.dataset.story);
    showToast(RT.story.mode === 'horror' ? 'Mode Cerita Horor Aktif!' : 'Mode Santai / Jelajah Bebas');
  });
});
document.querySelectorAll('#mode-drive-tiles .mode-tile').forEach((el) => {
  el.addEventListener('click', () => {
    setControlMode(el.dataset.ctrl);
    showToast('Kemudi: ' + el.querySelector('strong').textContent);
  });
});
document.querySelectorAll('#mode-time-tiles .mode-tile').forEach((el) => {
  el.addEventListener('click', () => {
    if (!RT.devTeleportEnabled) return;
    RT.devManualTimeOverride = true;
    applyTimePreset(Number(el.dataset.time));
    syncModeModalUI();
    showToast('Waktu (Dev): ' + TIME_PRESETS[RT.timeIdx].name);
  });
});
document.getElementById('tile-rain').addEventListener('click', cycleRainMode);
document.getElementById('tile-lights').addEventListener('click', () => { RT.lightsMode = (RT.lightsMode + 1) % 3; applyLightsAndToast(); syncModeModalUI(); });
document.getElementById('tile-cam').addEventListener('click', () => {
  RT.camMode = (RT.camMode + 1) % 2; cockpitGroup.visible = RT.camMode === 0;
  document.getElementById('btn-cam').innerHTML = (RT.camMode === 0 ? 'Kokpit' : 'Kap Mesin') + ' <span class="kbd">C</span>';
  syncModeModalUI();
});
document.getElementById('tile-cruise').addEventListener('click', () => {
  RT.cruiseEnabled = !RT.cruiseEnabled; if (RT.cruiseEnabled) RT.cruiseTargetSpeed = Math.max(12, RT.car.speed);
  document.getElementById('btn-cruise').classList.toggle('active', RT.cruiseEnabled);
  syncModeModalUI();
});
document.getElementById('tile-audio').addEventListener('click', () => {
  RT.sound.init(); RT.sound.setEnabled(!RT.sound.enabled);
  document.getElementById('btn-audio').classList.toggle('active', RT.sound.enabled);
  document.getElementById('btn-audio').innerHTML = (RT.sound.enabled ? 'Suara: On' : 'Suara: Off') + ' <span class="kbd">V</span>';
  syncModeModalUI();
});
const selectQualityPreset = (qMode: QualityMode) => {
  applyQualityMode(qMode, true);
  syncModeModalUI();
  showToast(`⚡ Kualitas Grafik: ${QUALITY_LABELS[qMode] || qMode}`);
};
document.querySelectorAll('#mode-quality-tiles .mode-tile').forEach((el) => {
  el.addEventListener('click', () => {
    const q = (el as HTMLElement).dataset.quality;
    if (isValidQualityMode(q)) selectQualityPreset(q);
  });
});
document.querySelectorAll('#overlay-quality-pills .q-pill').forEach((el) => {
  el.addEventListener('click', () => {
    const q = (el as HTMLElement).dataset.quality;
    if (isValidQualityMode(q)) selectQualityPreset(q);
  });
});
document.getElementById('btn-end-replay').addEventListener('click', () => { resetHorrorCampaign(); });
document.getElementById('btn-end-free').addEventListener('click', () => {
  document.getElementById('ending-modal').classList.remove('open');
  setStoryMode('free');
  updatePauseState();
  RT.lastTime = performance.now();
});
document.getElementById('tile-landscape').addEventListener('click', () => { requestLandscapeFullscreen(); toggleModeModal(false); });
document.getElementById('tile-horn').addEventListener('click', () => { RT.sound.init(); RT.sound.playHorn(); });
document.getElementById('tile-reset').addEventListener('click', () => { resetCarToRoad(); toggleModeModal(false); });
const interactPromptEl = document.getElementById('interact-prompt');
if (interactPromptEl) {
  let lastIpTapAt = 0;
  const runInteractPrompt = (e) => {
    const now = performance.now();
    if (now - lastIpTapAt < 220) return;
    lastIpTapAt = now;
    if (e && e.cancelable) e.preventDefault();
    if (e) e.stopPropagation();
    RT.sound.init();
    const act = getAvailableAction();
    if (act) executeAction(act);
  };
  interactPromptEl.addEventListener('pointerdown', runInteractPrompt);
  interactPromptEl.addEventListener('click', runInteractPrompt);
}
export const touchActE = document.getElementById('touch-action-e');
if (touchActE) {
  touchActE.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    const act = getAvailableAction();
    if (act) executeAction(act);
  });
}
document.getElementById('btn-try-landscape').addEventListener('click', async () => { await requestLandscapeFullscreen(); checkOrientationHint(); });
document.getElementById('btn-dismiss-rotate').addEventListener('click', () => { RT.rotateHintDismissed = true; checkOrientationHint(); });

// Multi-touch pointer bindings for Touch Pedals & Steering Buttons
export function bindHoldButton(id, key) {
  const btn = document.getElementById(id);
  if (!btn) return;
  const onDown = (e) => {
    e.preventDefault(); e.stopPropagation();
    RT.sound.init();
    RT.touchState[key] = true;
    btn.classList.add('pressed');
  };
  const onUp = (e) => {
    e.preventDefault();
    RT.touchState[key] = false;
    btn.classList.remove('pressed');
  };
  btn.addEventListener('pointerdown', onDown);
  btn.addEventListener('pointerup', onUp);
  btn.addEventListener('pointercancel', onUp);
  btn.addEventListener('pointerleave', onUp);
}
bindHoldButton('touch-left', 'left');
bindHoldButton('touch-right', 'right');
bindHoldButton('touch-gas', 'gas');
bindHoldButton('touch-brake', 'brake');
bindHoldButton('touch-sprint', 'sprint');
export const touchFlashBtn = document.getElementById('touch-flashlight');
if (touchFlashBtn) {
  touchFlashBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation(); RT.sound.init();
    if (RT.player.onFoot) { RT.player.flashlightOn = !RT.player.flashlightOn; syncTouchLayoutForFoot(); }
  });
}
export const touchCrouchBtn = document.getElementById('touch-crouch');
if (touchCrouchBtn) {
  touchCrouchBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation(); RT.sound.init();
    if (RT.player.onFoot) { RT.player.crouching = !RT.player.crouching; syncTouchLayoutForFoot(); }
  });
}

export const touchAttackBtn = document.getElementById('touch-attack');
if (touchAttackBtn) {
  touchAttackBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation(); RT.sound.init();
    if (RT.player.onFoot) triggerFootPrimaryAttack();
  });
}

export const touchWeaponBtn = document.getElementById('touch-weapon');
if (touchWeaponBtn) {
  touchWeaponBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation(); RT.sound.init();
    if (!RT.player.onFoot || !RT.story) return;
    const avail = ['fist'];
    if (RT.story.hasCrowbar) avail.push('crowbar');
    if (RT.story.hasChainsaw) avail.push('chainsaw');
    if (RT.story.hasPistol) avail.push('pistol');
    if (RT.story.hasShotgun) avail.push('shotgun');
    const curIdx = Math.max(0, avail.indexOf(RT.story.activeGear));
    const nextGear = avail[(curIdx + 1) % avail.length];
    RT.story.activeGear = nextGear;
    const labels = {
      fist: '✊ Tangan Kosong',
      crowbar: '🧰 Linggis Besi',
      chainsaw: '🪚 Gergaji Mesin',
      pistol: `🔫 Pistol (${RT.story.pistolAmmo ?? 0})`,
      shotgun: `💥 Shotgun (${RT.story.shotgunAmmo ?? 0})`
    };
    showToast(`Senjata: ${labels[nextGear] || nextGear}`);
    updateStoryUI();
    syncTouchLayoutForFoot();
  });
}

export const analogPad = document.getElementById('touch-analog-pad');
export const analogKnob = document.getElementById('touch-analog-knob');
if (analogPad) {
  let cachedPadCenter = null;
  const measurePad = () => {
    const rect = analogPad.getBoundingClientRect();
    cachedPadCenter = {
      cx: rect.left + rect.width * 0.5,
      cy: rect.top + rect.height * 0.5,
      maxR: Math.max(24, rect.width * 0.36)
    };
  };
  const updateAnalogFromPointer = (e) => {
    if (!cachedPadCenter) measurePad();
    const { cx, cy, maxR } = cachedPadCenter;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR && dist > 1e-4) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    const rNorm = Math.min(1, dist / maxR);
    const dead = 0.08;
    const t = rNorm <= dead ? 0 : (rNorm - dead) / (1 - dead);
    const curve = t * (0.72 + 0.28 * t);
    const invD = dist > 1e-4 ? 1 / dist : 0;
    const targetX = dist > 1e-4 ? (dx * invD) * curve : 0;
    const targetY = dist > 1e-4 ? (dy * invD) * curve : 0;
    RT.touchState.analogTargetX = targetX;
    RT.touchState.analogTargetY = targetY;
    RT.touchState.analogX += (targetX - RT.touchState.analogX) * 0.55;
    RT.touchState.analogY += (targetY - RT.touchState.analogY) * 0.55;
    if (analogKnob) {
      analogKnob.style.left = `${50 + (dx / maxR) * 36}%`;
      analogKnob.style.top = `${50 + (dy / maxR) * 36}%`;
    }
  };
  analogPad.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation(); RT.sound.init();
    if (RT.touchState.analogActive && RT.touchState.analogPointerId !== null && RT.touchState.analogPointerId !== e.pointerId) return;
    RT.touchState.analogActive = true;
    RT.touchState.analogPointerId = e.pointerId;
    measurePad();
    try { analogPad.setPointerCapture(e.pointerId); } catch (_) {}
    updateAnalogFromPointer(e);
  });
  const onAnalogMove = (e) => {
    if (RT.touchState.analogActive && RT.touchState.analogPointerId === e.pointerId) updateAnalogFromPointer(e);
  };
  const releaseAnalog = (e) => {
    if (!RT.touchState.analogActive) return;
    if (RT.touchState.analogPointerId !== null && e.pointerId !== undefined && e.pointerId !== RT.touchState.analogPointerId) return;
    RT.touchState.analogActive = false;
    RT.touchState.analogPointerId = null;
    cachedPadCenter = null;
    RT.touchState.analogTargetX = 0;
    RT.touchState.analogTargetY = 0;
    RT.touchState.analogX = 0;
    RT.touchState.analogY = 0;
    if (analogKnob) { analogKnob.style.left = '50%'; analogKnob.style.top = '50%'; }
  };
  window.addEventListener('pointermove', onAnalogMove, { passive: true });
  window.addEventListener('pointerup', releaseAnalog);
  window.addEventListener('pointercancel', releaseAnalog);
  analogPad.addEventListener('pointerup', releaseAnalog);
  analogPad.addEventListener('pointercancel', releaseAnalog);
}

export const wheelPad = document.getElementById('touch-wheel-pad');
export const wheelKnob = document.getElementById('touch-wheel-knob');
if (wheelPad) {
  const updateWheelFromPointer = (e) => {
    const rect = wheelPad.getBoundingClientRect();
    const norm = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    RT.touchState.wheelVal = Math.max(-1, Math.min(1, norm * 1.15));
    wheelKnob.style.left = `${50 + RT.touchState.wheelVal * 40}%`;
  };
  wheelPad.addEventListener('pointerdown', (e) => {
    e.preventDefault(); RT.sound.init();
    RT.touchState.wheelActive = true;
    wheelPad.setPointerCapture(e.pointerId);
    updateWheelFromPointer(e);
  });
  wheelPad.addEventListener('pointermove', (e) => { if (RT.touchState.wheelActive) updateWheelFromPointer(e); });
  const releaseWheel = () => { RT.touchState.wheelActive = false; RT.touchState.wheelVal = 0; wheelKnob.style.left = '50%'; };
  wheelPad.addEventListener('pointerup', releaseWheel);
  wheelPad.addEventListener('pointercancel', releaseWheel);
}

// Touch drag on windshield canvas to look left/right on phones
canvas.addEventListener('pointerdown', (e) => {
  if (RT.isPaused || e.pointerType !== 'touch' || e.pointerId === RT.touchState.analogPointerId) return;
  RT.sound.init();
  RT.touchState.lookPointerId = e.pointerId;
  RT.mouseState.draggingLook = true;
  RT.mouseState.lastX = e.clientX; RT.mouseState.lastY = e.clientY;
});
canvas.addEventListener('pointermove', (e) => {
  if (RT.isPaused || e.pointerType !== 'touch' || RT.touchState.lookPointerId !== e.pointerId) return;
  const dx = e.clientX - RT.mouseState.lastX, dy = e.clientY - RT.mouseState.lastY;
  RT.mouseState.lastX = e.clientX; RT.mouseState.lastY = e.clientY;
  const touchSens = RT.lookSensitivity || 1.0;
  if (RT.player.onFoot && !RT.player.inDialogue) {
    RT.player.yaw -= dx * 0.0062 * touchSens;
    RT.player.pitch = Math.max(-0.65, Math.min(0.65, RT.player.pitch - dy * 0.0048 * touchSens));
  } else {
    RT.mouseState.lookYaw = Math.max(-1.05, Math.min(1.05, RT.mouseState.lookYaw - dx * 0.0055 * touchSens));
    RT.mouseState.lookPitch = Math.max(-0.35, Math.min(0.45, RT.mouseState.lookPitch - dy * 0.0040 * touchSens));
  }
});
export const endTouchLook = (e) => {
  if (e.pointerType === 'touch' && RT.touchState.lookPointerId === e.pointerId) {
    RT.touchState.lookPointerId = null; RT.mouseState.draggingLook = false;
  }
};
canvas.addEventListener('pointerup', endTouchLook);
canvas.addEventListener('pointercancel', endTouchLook);

let _gyroListenerAdded = false;
function ensureGyroOrientationListener() {
  if (_gyroListenerAdded) return;
  _gyroListenerAdded = true;
  window.addEventListener('deviceorientation', (e) => {
    if (RT.controlMode !== 'gyro' || e.beta === null || e.gamma === null) return;
    const angle = (typeof screen !== 'undefined' && screen.orientation && typeof screen.orientation.angle === 'number')
      ? screen.orientation.angle : 0;
    let tilt = e.gamma;
    if (angle === 90) tilt = e.beta;
    else if (angle === -90 || angle === 270) tilt = -e.beta;
    else if (angle === 180) tilt = -e.gamma;
    const dead = 4.0;
    if (Math.abs(tilt) < dead) RT.touchState.gyroSteer = 0;
    else RT.touchState.gyroSteer = Math.sign(tilt) * Math.min(1, (Math.abs(tilt) - dead) / 28);
  });
}

RT.car = {
  frameIdx: 24, curRoadFrame: roadFrames[24], x: 0, y: 0, z: 0, heading: 0, speed: 0, steer: 0, pitch: 0, roll: 0,
  knockVx: 0, knockVz: 0, pitchKick: 0, shakeIntensity: 0,
  rpm: 850, gear: 'N', distMeters: 0, offRoad: false, inWater: false, vibPhase: 0,
  lap: 1, lapSeconds: 0, bestLapSeconds: null, lastZoneId: 0, lastZoneKey: ZONES[0].name, passedHalf: false,
  lastCheckpointId: 0, lastCheckpointFrameIdx: CHECKPOINTS[0].frameIdx, lastCheckpointLabel: CHECKPOINTS[0].label
};

export function placeCarAtRoadFrame(f) {
  if (RT.player.onFoot) enterCarFromFoot();
  const laneOff = Math.min(1.65, f.halfW * 0.42);
  RT.car.curRoadFrame = f;
  RT.car.frameIdx = f.isBranch ? f.mainIdx : f.idx;
  RT.car.x = f.x - f.rx * laneOff; RT.car.y = f.y + 0.04; RT.car.z = f.z - f.rz * laneOff;
  RT.car.heading = f.heading; RT.car.speed = 0; RT.car.steer = 0; RT.car.pitch = 0; RT.car.roll = 0;
  RT.car.knockVx = 0; RT.car.knockVz = 0; RT.car.pitchKick = 0; RT.car.shakeIntensity = 0; RT.car.inWater = false; RT.car.deepWaterTimer = 0;
  RT.car.lastZoneId = f.zone;
  RT.car.lastZoneKey = f.isBranch ? f.branchName : ZONES[f.zone].name;
}
export function placeCarAtFrame(idx) {
  const f = roadFrames[((idx % ROAD_SAMPLES) + ROAD_SAMPLES) % ROAD_SAMPLES];
  placeCarAtRoadFrame(f);
}
export function syncCheckpointForFrame(fIdx) {
  let bestCp = CHECKPOINTS[0];
  for (let i = 0; i < CHECKPOINTS.length; i++) {
    if (CHECKPOINTS[i].frameIdx <= fIdx) bestCp = CHECKPOINTS[i];
  }
  RT.car.lastCheckpointId = bestCp.id;
  RT.car.lastCheckpointFrameIdx = fIdx;
  RT.car.lastCheckpointLabel = bestCp.label;
}
export let lastResetTapAt = 0;
export function resetCarToRoad() {
  const near = findNearestRoadAt(RT.car.x, RT.car.z, RT.car.heading);
  const f = (near && near.frame) ? near.frame : roadFrames[RT.car.lastCheckpointFrameIdx];
  placeCarAtRoadFrame(f);
  showToast('Mobil diluruskan kembali ke badan jalan terdekat');
}
export function triggerFailRespawn(reason, useRedBiteFlash = false) {
  RT.sound.playCrash(0.9);
  const flashEl = document.getElementById(useRedBiteFlash ? 'jumpscare-flash' : 'fail-flash');
  if (flashEl) {
    flashEl.classList.add('active');
    setTimeout(() => flashEl.classList.remove('active'), useRedBiteFlash ? 340 : 360);
  }
  placeCarAtFrame(RT.car.lastCheckpointFrameIdx);
  showToast(`${reason} Kembali ke Checkpoint: ${RT.car.lastCheckpointLabel}`);
}
export function teleportToRoadFrame(f, label) {
  placeCarAtRoadFrame(f);
  syncCheckpointForFrame(f.isBranch ? f.mainIdx : f.idx);
  if (window.__GAME_SECTOR_SYS) {
    if (typeof RT.gapuraCutscene !== 'undefined') RT.gapuraCutscene.cooldown = 3.5;
    if (f.isBranch) {
      const secKey = window.__GAME_SECTOR_SYS.getSectorKeyForBranch(f.branchId);
      if (secKey) {
        window.__GAME_SECTOR_SYS.loadOuterSector(secKey).then(() => {
          if (typeof updateStoryUI === 'function') updateStoryUI();
        });
      }
    } else {
      window.__GAME_SECTOR_SYS.unloadActiveOuterSector();
      if (typeof updateStoryUI === 'function') updateStoryUI();
    }
  }
  RT.needsPausedRender = true;
  stepPhysics(0);
  showToast(`Pindah ke: ${label}`);
}
export function teleportToRouteT(t, label) {
  const idx = Math.floor((((t % 1) + 1) % 1) * ROAD_SAMPLES);
  teleportToRoadFrame(roadFrames[idx], label);
}

export const routeKmStr = (ROUTE_LENGTH_M / 1000).toFixed(1).replace('.', ',');
const mapRouteLenEl = document.getElementById('map-route-len');
if (mapRouteLenEl) mapRouteLenEl.textContent = `Peta Rute Sirkuit (~${routeKmStr} km)`;
const introBadgeEl = document.getElementById('intro-route-badge');
if (introBadgeEl) introBadgeEl.textContent = `First-Person POV • Sirkuit Alam ${routeKmStr} km`;
const introKmEl = document.getElementById('intro-route-km');
if (introKmEl) introKmEl.textContent = `${routeKmStr} km`;

export function findNearestRoadAt(wx, wz, carHeading) {
  const gx = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((wx - GRID_MIN) / GRID_CELL)));
  const gz = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((wz - GRID_MIN) / GRID_CELL)));
  const pfX = -Math.sin(carHeading), pfZ = -Math.cos(carHeading);
  let bestFrame = null, bestDistSq = Infinity;
  let alignedFrame = null, bestScore = Infinity;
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
        if (dsq < 48.0) {
          const align = Math.abs(pfX * f.tx + pfZ * f.tz);
          const score = dsq - align * 12.0;
          if (score < bestScore) { bestScore = score; alignedFrame = f; }
        }
      }
    }
  }
  if (!bestFrame) return { frame: roadFrames[RT.car.frameIdx], alignedFrame: roadFrames[RT.car.frameIdx], dist: 99 };
  return { frame: bestFrame, alignedFrame: alignedFrame || bestFrame, dist: Math.sqrt(bestDistSq) };
}

export function formatTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export const _atmColA = new THREE.Color(), _atmColB = new THREE.Color(), _atmVecA = new THREE.Vector3(), _mistTint = new THREE.Color(0xcbd5e1);
export const ATMOS_KEYS = [
  { m: 360,  top: 0x060c18, horizon: 0x101c2a, fog: 0x09121a, fogDensity: 0.0095, sunDir: new THREE.Vector3(-0.25, 0.45, -0.85), sunColor: 0x7392b0, sunIntensity: 0.30, hemiSky: 0x182a3e, hemiGround: 0x050908, hemiIntensity: 0.19, exposure: 0.96, presetIdx: 3 },
  { m: 1020, top: 0x060c18, horizon: 0x101c2a, fog: 0x09121a, fogDensity: 0.0098, sunDir: new THREE.Vector3(-0.25, 0.45, -0.85), sunColor: 0x7392b0, sunIntensity: 0.28, hemiSky: 0x16283a, hemiGround: 0x050908, hemiIntensity: 0.18, exposure: 0.96, presetIdx: 3 },
  { m: 1065, top: 0x050a14, horizon: 0x0e1925, fog: 0x081018, fogDensity: 0.0102, sunDir: new THREE.Vector3(-0.28, 0.40, -0.86), sunColor: 0x6c8ca8, sunIntensity: 0.26, hemiSky: 0x162638, hemiGround: 0x050807, hemiIntensity: 0.17, exposure: 0.95, presetIdx: 3 },
  { m: 1100, top: 0x050a14, horizon: 0x0e1925, fog: 0x081018, fogDensity: 0.0110, sunDir: new THREE.Vector3(-0.30, 0.36, -0.87), sunColor: 0x6886a0, sunIntensity: 0.25, hemiSky: 0x142434, hemiGround: 0x040706, hemiIntensity: 0.16, exposure: 0.95, presetIdx: 3 },
  { m: 1140, top: 0x04070b, horizon: 0x10181d, fog: 0x0a1318, fogDensity: 0.0128, sunDir: new THREE.Vector3(-0.32, 0.30, -0.88), sunColor: 0x628096, sunIntensity: 0.23, hemiSky: 0x122028, hemiGround: 0x040706, hemiIntensity: 0.15, exposure: 0.94, presetIdx: 4 },
  { m: 1210, top: 0x04070b, horizon: 0x10181d, fog: 0x0a1318, fogDensity: 0.0138, sunDir: new THREE.Vector3(-0.35, 0.25, -0.90), sunColor: 0x5c7a8e, sunIntensity: 0.22, hemiSky: 0x101d25, hemiGround: 0x040605, hemiIntensity: 0.15, exposure: 0.94, presetIdx: 4 }
];
export let lastEnvClockMin = -999;
export let treeWarnCooldown = 0;
export function updateDynamicAtmosphere(dt) {
  if (dt > 0 && !RT.endingCutscene.active) {
    RT.story.clockMinutes = (RT.story.clockMinutes + dt * 1.2) % 1440;
    // Keep world locked inside nocturnal horror window (20:00 -> 04:30)
    if (RT.story.mode === 'horror' && !RT.devManualTimeOverride && RT.story.clockMinutes >= 270 && RT.story.clockMinutes < 1200) {
      RT.story.clockMinutes = 1200;
    }
    RT.story.weatherTimer -= dt;
    if (RT.story.weatherTimer <= 0) {
      const isEveningOrNight = RT.story.clockMinutes >= 17 * 60 + 38 || RT.story.clockMinutes < 5 * 60;
      if (isEveningOrNight) {
        if (RT.story.weatherMode === 'fog') {
          RT.story.weatherMode = 'rain';
          RT.story.weatherTimer = 24 + Math.random() * 14;
        } else if (RT.story.weatherMode === 'rain' && Math.random() < 0.22) {
          RT.story.weatherMode = 'storm';
          RT.story.weatherTimer = 18 + Math.random() * 8;
        } else {
          RT.story.weatherMode = 'fog';
          RT.story.weatherTimer = 135 + Math.random() * 75;
        }
        setRain(RT.story.weatherMode !== 'fog', RT.story.weatherMode === 'storm');
        syncModeModalUI();
        if (RT.gameStarted && !RT.isPaused) {
          const msg = RT.story.weatherMode === 'storm'
            ? '⛈️ Hujan deras dan guntur singkat mengguyur hutan!'
            : (RT.story.weatherMode === 'rain' ? '🌧️ Gerimis tipis mulai turun membasahi hutan...' : '🌫️ Hujan reda, kabut malam kembali sunyi...');
          showToast(msg);
        }
      } else {
        RT.story.weatherTimer = 24;
      }
    }
  }

  if (RT.devManualTimeOverride || RT.endingCutscene.active) return;

  const m = RT.story.clockMinutes;
  let kA = ATMOS_KEYS[ATMOS_KEYS.length - 1], kB = ATMOS_KEYS[ATMOS_KEYS.length - 1], rawT = 0;
  if (m < ATMOS_KEYS[0].m) {
    if (m < 270) { kA = ATMOS_KEYS[5]; kB = ATMOS_KEYS[5]; rawT = 0; }
    else { kA = ATMOS_KEYS[5]; kB = ATMOS_KEYS[0]; rawT = (m - 270) / (ATMOS_KEYS[0].m - 270); }
  } else if (m >= ATMOS_KEYS[ATMOS_KEYS.length - 1].m) {
    kA = ATMOS_KEYS[ATMOS_KEYS.length - 1]; kB = kA; rawT = 0;
  } else {
    for (let i = 0; i < ATMOS_KEYS.length - 1; i++) {
      if (m >= ATMOS_KEYS[i].m && m < ATMOS_KEYS[i + 1].m) {
        kA = ATMOS_KEYS[i]; kB = ATMOS_KEYS[i + 1];
        rawT = (m - kA.m) / (kB.m - kA.m);
        break;
      }
    }
  }
  const alpha = rawT * rawT * (3 - 2 * rawT);
  RT.timeIdx = alpha > 0.5 ? kB.presetIdx : kA.presetIdx;

  _atmColA.setHex(kA.top); _atmColB.setHex(kB.top); skyUniforms.topColor.value.lerpColors(_atmColA, _atmColB, alpha);
  _atmColA.setHex(kA.horizon); _atmColB.setHex(kB.horizon); skyUniforms.horizonColor.value.lerpColors(_atmColA, _atmColB, alpha);
  _atmColA.setHex(kA.sunColor); _atmColB.setHex(kB.sunColor); skyUniforms.sunColor.value.lerpColors(_atmColA, _atmColB, alpha);
  _atmVecA.copy(kA.sunDir).lerp(kB.sunDir, alpha).normalize();
  skyUniforms.sunDir.value.copy(_atmVecA);

  _atmColA.setHex(kA.fog); _atmColB.setHex(kB.fog); scene.fog.color.lerpColors(_atmColA, _atmColB, alpha);
  let weatherFogBoost = 0;
  if (RT.story.mode === 'horror') {
    if (RT.story.weatherMode === 'fog' && !RT.rainEnabled) weatherFogBoost = 0.0048;
    else if (RT.rainEnabled) weatherFogBoost = 0.0018;
  }
  scene.fog.density = kA.fogDensity + (kB.fogDensity - kA.fogDensity) * alpha + weatherFogBoost;
  if (fogMistMat) {
    fogMistMat.color.copy(scene.fog.color).lerp(_mistTint, m < 1105 ? 0.28 : 0.16);
    fogMistMat.opacity = RT.story.mode !== 'horror' ? 0.04 : (RT.story.weatherMode === 'fog' && !RT.rainEnabled ? 0.14 : (RT.rainEnabled ? 0.11 : 0.08));
  }

  const inDark = RT.player.onFoot ? Math.max(RT.indoorDarkness || 0, RT.colonialIndoorDarkness || 0) : 0;
  sunLight.color.copy(skyUniforms.sunColor.value);
  sunLight.intensity = Math.max(0.08, (kA.sunIntensity + (kB.sunIntensity - kA.sunIntensity) * alpha) * Math.max(0.28, 1 - 0.68 * inDark));
  _atmColA.setHex(kA.hemiSky); _atmColB.setHex(kB.hemiSky); hemiLight.color.lerpColors(_atmColA, _atmColB, alpha);
  _atmColA.setHex(kA.hemiGround); _atmColB.setHex(kB.hemiGround); hemiLight.groundColor.lerpColors(_atmColA, _atmColB, alpha);
  const rawHemi = kA.hemiIntensity + (kB.hemiIntensity - kA.hemiIntensity) * alpha;
  // Balanced DreadOut silhouette lighting: smooth doorway transition & clear silhouettes of furniture/walls even with flashlight OFF
  if (inDark > 0.05) {
    _atmColA.setHex(0x6e8396); hemiLight.color.lerp(_atmColA, Math.min(1, inDark * 0.88));
    _atmColB.setHex(0x465462); hemiLight.groundColor.lerp(_atmColB, Math.min(1, inDark * 0.88));
    const eyeAdapt = RT.player.flashlightOn ? 0 : 0.08;
    hemiLight.intensity = Math.max(0.42 + eyeAdapt, rawHemi * (1 - 0.12 * inDark) + eyeAdapt);
    _atmColA.setHex(0x111a22);
    scene.fog.color.lerp(_atmColA, inDark * 0.72);
    scene.fog.density = scene.fog.density * (1 - inDark * 0.62) + 0.0042 * inDark;
  } else {
    if (rawHemi < 0.25) {
      _atmColA.setHex(0x36495a); hemiLight.color.lerp(_atmColA, 0.70);
      _atmColB.setHex(0x222e38); hemiLight.groundColor.lerp(_atmColB, 0.80);
    }
    hemiLight.intensity = Math.max(0.36, rawHemi);
  }
  const wantEnv = RT.currentEnvRT ? RT.currentEnvRT.texture : null;
  if (scene.environment !== wantEnv) scene.environment = wantEnv;
  // Keep parked car headlights consistent across doorway thresholds (no sudden blackout when stepping inside!)
  const carHeadInt = HEADLIGHT_INTENSITIES[RT.lightsMode] || 0;
  const carHeadDist = HEADLIGHT_DISTANCES[RT.lightsMode] || 1;
  const beamAtten = inDark > 0.1 ? Math.max(0.45, 1 - inDark * 0.55) : 1.0;
  headLightL.intensity = carHeadInt * beamAtten;
  headLightR.intensity = carHeadInt * beamAtten;
  headLightL.distance = carHeadDist;
  headLightR.distance = carHeadDist;
  // Single lightweight shadow pass: directional sun shadows only during bright daylight; contact shadows ground night objects
  const allowShadows = !RT.isMobileDevice && (RT.qualityMode === 'high' || RT.qualityMode === 'ultra');
  sunLight.castShadow = allowShadows && sunLight.intensity >= 0.45;
  flashlightSpot.castShadow = false;
  renderer.toneMappingExposure = Math.max(1.04, (kA.exposure + (kB.exposure - kA.exposure) * alpha)) * (1 - 0.02 * inDark);
  updateSunRayMood();

  const phase = m < 1065 ? 0 : (m < 1100 ? 1 : (m < 1140 ? 2 : 3));
  if (phase !== RT.story.lastEnvPhase) {
    RT.story.lastEnvPhase = phase;
    dustMat.color.setHex(phase >= 2 ? 0x7dd3fc : (phase === 1 ? 0xa3e635 : kB.sunColor));
    dustMat.opacity = phase >= 1 ? 0.50 : 0.36;
    if (phase === 1 && RT.lightsMode < 1) { RT.lightsMode = 1; applyHeadlights(); syncModeModalUI(); }
    else if (phase >= 2 && RT.lightsMode < 2) { RT.lightsMode = 2; applyHeadlights(); syncModeModalUI(); }
  }
  // Initial IBL happens at preset switch; avoid re-running PMREMGenerator.fromScene every 12s mid-drive (prevents WebGL GPU stalls)
  if (dt === 0 && lastEnvClockMin < -500) {
    lastEnvClockMin = m;
    updateEnvironmentMap();
  }
}

const initialGpuProbe = probeWebGLPerf(renderer.getContext());
const initialQuality = resolveInitialQualityMode(initialGpuProbe.isLowEndGpu);
RT.qualityMode = initialQuality;
if ((initialQuality === 'low' || initialQuality === 'medium') && !RT.perfDetect?.tier) {
  RT.perfDetect = {
    introAvgFps: RT.perfDetect?.introAvgFps || 0,
    sampledFrames: RT.perfDetect?.sampledFrames || 0,
    gpuRenderer: initialGpuProbe.gpuRenderer,
    isLowEndGpu: initialGpuProbe.isLowEndGpu,
    tier: 'low',
    source: RT.isMobileDevice ? 'mobile' : 'gpu-probe'
  };
}

randomizeHorrorLoot();
randomizeRoadGhosts();
placeCarAtFrame(Math.floor(0.02 * ROAD_SAMPLES));
applyTimePreset(2);
applyQualityMode(RT.qualityMode);
syncModeModalUI();
setStoryMode('horror');
if (typeof document !== 'undefined' && document.body?.classList) {
  document.body.classList.toggle('is-mobile', !!RT.isMobileDevice);
}
if (RT.isMobileDevice && typeof document !== 'undefined') {
  const btnMap = document.getElementById('btn-map');
  if (btnMap) btnMap.innerHTML = '🗺️ PETA';
  const btnInv = document.getElementById('btn-inventory');
  if (btnInv) btnInv.innerHTML = '🎒 TAS';
  const btnMenu = document.getElementById('btn-menu');
  if (btnMenu) btnMenu.innerHTML = '⚙️ MENU';
}
setControlMode(RT.isMobileDevice ? 'touch-analog' : 'keyboard');

export function computeGearAndRpm(speedAbs, isReverse, throttle) {
  if (isReverse) return { gear: 'R', rpm: Math.min(6200, 1100 + speedAbs * 220) };
  if (speedAbs < 0.6 && throttle < 0.05) return { gear: 'N', rpm: 850 };
  const thresholds = [0, 8.5, 16.5, 25.0, 33.5, 42.0];
  let g = 1; for (let i = 1; i < thresholds.length; i++) if (speedAbs >= thresholds[i]) g = i + 1;
  const low = thresholds[g - 1], high = thresholds[g] || 52;
  const ratio = Math.max(0, Math.min(1, (speedAbs - low) / (high - low)));
  return { gear: String(g), rpm: Math.min(6800, 1600 + ratio * 4600 + throttle * 450) };
}

export const hudSpeed = document.getElementById('hud-speed'), hudDist = document.getElementById('hud-dist');
export const hudZone = document.getElementById('hud-zone'), hudLap = document.getElementById('hud-lap');
export const hudStage = document.getElementById('hud-stage');
export const hudProgress = document.getElementById('hud-progress'), hudLapTime = document.getElementById('hud-laptime');
export const hudGear = document.getElementById('hud-gear'), hudRpm = document.getElementById('hud-rpm');
const hudIcoLights = document.getElementById('hud-ico-lights'), hudIcoWeather = document.getElementById('hud-ico-weather');
export const barGas = document.getElementById('bar-gas'), barBrake = document.getElementById('bar-brake');
export const steerKnob = document.getElementById('steer-knob');

export let stageBarWarnCooldown = 0;
export function resolveStageBarricades(px, pz, padR = 0.55) {
  let rx = px, rz = pz, hitBar = null;
  for (let i = 0; i < STAGE_BARRICADES.length; i++) {
    const b = STAGE_BARRICADES[i];
    if (!isStageBarricadeLocked(b)) continue;
    const dx = rx - b.x, dz = rz - b.z;
    const longD = dx * b.tx + dz * b.tz;
    const latD = dx * b.rx + dz * b.rz;
    const effD = b.halfD + padR;
    if (Math.abs(longD) < effD && Math.abs(latD) < b.halfW + padR) {
      const sign = longD >= 0 ? 1 : -1;
      const push = (effD - Math.abs(longD)) * sign;
      rx += b.tx * push;
      rz += b.tz * push;
      hitBar = b;
    }
  }
  return { x: rx, z: rz, hitBar };
}

export let uiTimer = 0;
export let uiPhase = 0;
export let _lastVigOp = '';
export let clockTime = 0;
RT.lastTime = performance.now();
export const _camOffset = new THREE.Vector3(), _upAxis = new THREE.Vector3(0, 1, 0);

export { resolveWalkBoxes };

export function stepWalkingPhysics(dt) {
  if (RT.player.caughtTimer > 0) {
    const groundY = computeWorldTerrainHeight(RT.player.x, RT.player.z);
    RT.player.y += (groundY - RT.player.y) * Math.min(1, dt * 15);
    camera.rotation.order = 'YXZ';
    camera.rotation.set(0.06, RT.player.yaw + Math.sin(clockTime * 36) * 0.035, Math.sin(clockTime * 44) * 0.055);
    camera.position.set(
      RT.player.x + Math.sin(clockTime * 52) * 0.025,
      RT.player.y + 1.62 + Math.cos(clockTime * 46) * 0.025,
      RT.player.z + Math.cos(clockTime * 49) * 0.025
    );
    flashlightSpot.intensity = 2.6;
    flashlightSpot.position.copy(camera.position);
    flashlightTarget.position.set(
      camera.position.x - Math.sin(RT.player.yaw) * 6,
      camera.position.y + 0.3,
      camera.position.z - Math.cos(RT.player.yaw) * 6
    );
    return;
  }
  if (RT.player.ghostGraceTimer > 0 && dt > 0) RT.player.ghostGraceTimer = Math.max(0, RT.player.ghostGraceTimer - dt);
  if (RT.player.knockdown && dt > 0) {
    RT.player.knockdownTimer = (RT.player.knockdownTimer || 0) + dt;
    if (RT.player.knockdownTimer > 0.35) {
      document.getElementById('knockdown-overlay')?.classList.add('open');
    }
    const kvx = RT.player.knockbackVx || 0, kvz = RT.player.knockbackVz || 0;
    const kSpd = Math.hypot(kvx, kvz);
    if (kSpd > 0.04) {
      let knx = RT.player.x + kvx * dt;
      let knz = RT.player.z + kvz * dt;
      for (let pass = 0; pass < 2; pass++) {
        const kr = resolveCircleObstacles(knx, knz, 0.44);
        knx = kr.x; knz = kr.z;
        [knx, knz] = resolveWalkBoxes(knx, knz, 0.42, false, RT.player.y);
      }
      RT.player.x = knx;
      RT.player.z = knz;
      const kdamp = Math.exp(-dt * 5.2);
      RT.player.knockbackVx = kvx * kdamp;
      RT.player.knockbackVz = kvz * kdamp;
    }
  } else if (RT.player.knockRoll) {
    RT.player.knockRoll *= dt > 0 ? Math.exp(-dt * 10) : 0;
    if (Math.abs(RT.player.knockRoll) < 0.005) RT.player.knockRoll = 0;
  }

  let isMoving = false;
  if (RT.player.inDialogue) {
    const tgt = RT.player.talkingTarget || _mbahWorldPos;
    const targetYaw = Math.atan2(RT.player.x - tgt.x, RT.player.z - tgt.z);
    const dYaw = wrapAngle(targetYaw - RT.player.yaw);
    RT.player.yaw += dYaw * Math.min(1, dt * 7);
    RT.player.pitch += (-0.04 - RT.player.pitch) * Math.min(1, dt * 7);
    RT.player.isHidden = false;
  } else if (!RT.player.knockdown) {
    const keyFwd = (RT.keys.KeyW || RT.keys.ArrowUp || RT.touchState.gas ? 1 : 0) - (RT.keys.KeyS || RT.keys.ArrowDown || RT.touchState.brake ? 1 : 0);
    const keyStrafe = (RT.keys.KeyD || RT.keys.ArrowRight || RT.touchState.right ? 1 : 0) - (RT.keys.KeyA || RT.keys.ArrowLeft || RT.touchState.left ? 1 : 0);
    if (RT.touchState.analogActive && dt > 0) {
      const aSmooth = Math.min(1, dt * 16);
      RT.touchState.analogX += ((RT.touchState.analogTargetX || 0) - RT.touchState.analogX) * aSmooth;
      RT.touchState.analogY += ((RT.touchState.analogTargetY || 0) - RT.touchState.analogY) * aSmooth;
    }
    const ax = RT.touchState.analogX || 0;
    const ay = RT.touchState.analogY || 0;
    const fwd = Math.max(-1, Math.min(1, keyFwd - ay));
    const strafe = Math.max(-1, Math.min(1, keyStrafe + ax));
    isMoving = Math.abs(fwd) > 0.05 || Math.abs(strafe) > 0.05;
    const analogMag = Math.hypot(ax, ay);
    const wantSprint = !!(RT.keys.ShiftLeft || RT.keys.ShiftRight || RT.touchState.sprint || analogMag > 0.68);
    const sprinting = wantSprint && isMoving && !RT.player.crouching && RT.player.stamina > 3;

    if (sprinting && dt > 0) RT.player.stamina = Math.max(0, RT.player.stamina - dt * 26);
    else if (dt > 0) RT.player.stamina = Math.min(100, RT.player.stamina + dt * (isMoving ? 10 : 18));

    const baseSpd = RT.player.crouching ? 2.45 : (sprinting ? 7.1 : RT.player.walkSpeed);
    const moveSpd = RT.player.inWater ? baseSpd * 0.62 : baseSpd;

    const sinY = Math.sin(RT.player.yaw), cosY = Math.cos(RT.player.yaw);
    let tvx = 0, tvz = 0;
    if (isMoving) {
      let dx = (-sinY * fwd) + (cosY * strafe);
      let dz = (-cosY * fwd) + (-sinY * strafe);
      const mag = Math.hypot(dx, dz) || 1;
      tvx = (dx / mag) * moveSpd;
      tvz = (dz / mag) * moveSpd;
    }
    const damp = 1 - Math.exp(-Math.min(0.05, Math.max(0.001, dt)) * (isMoving ? 18.0 : 14.0));
    RT.player.vx = (RT.player.vx || 0) + (tvx - (RT.player.vx || 0)) * damp;
    RT.player.vz = (RT.player.vz || 0) + (tvz - (RT.player.vz || 0)) * damp;
    const curSpd = Math.hypot(RT.player.vx, RT.player.vz);

    if (curSpd > 0.04 && dt > 0) {
      const stepLen = curSpd * dt;
      const vx = RT.player.vx * dt;
      const vz = RT.player.vz * dt;
      const subSteps = Math.min(3, Math.max(1, Math.ceil(stepLen / 0.28)));
      let curX = RT.player.x, curZ = RT.player.z;
      const sx = vx / subSteps, sz = vz / subSteps;
      for (let ss = 0; ss < subSteps; ss++) {
        let sxN = curX + sx, szN = curZ + sz;
        const dc = Math.hypot(sxN - RT.car.x, szN - RT.car.z);
        if (dc < 1.65 && dc > 0.01) {
          sxN = RT.car.x + ((sxN - RT.car.x) / dc) * 1.65;
          szN = RT.car.z + ((szN - RT.car.z) / dc) * 1.65;
        }
        const playerInTunnelNow = !!(RT.tunnelSys && RT.tunnelSys.evaluatePoint(sxN, szN, RT.player.y, 0.44)?.inTunnel);
        for (let pass = 0; pass < 2; pass++) {
          if (!playerInTunnelNow) {
            const res = resolveCircleObstacles(sxN, szN, 0.44);
            sxN = res.x; szN = res.z;
          } else {
            const tWalk = RT.tunnelSys.evaluatePoint(sxN, szN, RT.player.y, 0.44);
            if (tWalk?.hitWall) { sxN += tWalk.pushX; szN += tWalk.pushZ; }
          }
          [sxN, szN] = resolveWalkBoxes(sxN, szN, 0.42, false, RT.player.y);
          [sxN, szN] = resolveZombieWalkCollision(sxN, szN, 0.42);
          [sxN, szN] = resolveNpcWalkCollision(sxN, szN, RT.player.y, 0.40);
          if (RT.activeSectorWalkResolveFn) {
            [sxN, szN] = RT.activeSectorWalkResolveFn(sxN, szN, RT.player.y, 0.42);
          }
          const barWalkRes = resolveStageBarricades(sxN, szN, 0.55);
          sxN = barWalkRes.x; szN = barWalkRes.z;
          if (barWalkRes.hitBar && stageBarWarnCooldown <= 0) {
            stageBarWarnCooldown = 2.6;
            RT.sound.playNoiseTrap(false);
            showToast(`🔒 Stage ${barWalkRes.hitBar.reqStage} (${barWalkRes.hitBar.title}) masih terkunci!`);
          }
          if (typeof colonialProps !== 'undefined' && colonialProps.length > 0) {
            for (let cpi = 0; cpi < colonialProps.length; cpi++) {
              const cp = colonialProps[cpi];
              if (cp.pickedUp) continue;
              if (Math.abs(sxN - cp.wx) > 1.8 || Math.abs(szN - cp.wz) > 1.8) continue;
              if (Math.abs(RT.player.y - (cp.worldY ?? RT.player.y)) > 1.6) continue;
              const dx = sxN - cp.wx, dz = szN - cp.wz;
              const minD = cp.halfR + 0.42;
              const d = Math.hypot(dx, dz);
              if (d < minD && d > 1e-4) {
                const pNx = dx / d, pNz = dz / d, pen = minD - d;
                cp.vx -= pNx * 2.15; cp.vz -= pNz * 2.15; cp.vRot += (pNx - pNz) * 1.45;
                let nextCx = cp.wx - pNx * pen * 0.35;
                let nextCz = cp.wz - pNz * pen * 0.35;
                [nextCx, nextCz] = resolveWalkBoxes(nextCx, nextCz, cp.halfR, false, cp.worldY ?? null);
                cp.wx = nextCx; cp.wz = nextCz;
                if (cp.tipTarget === 0) { cp.tipTarget = cp.canRoll ? Math.PI * 0.5 : 1.45; cp.tipDir = pNx >= 0 ? -1 : 1; }
                if (!cp.clattered) { cp.clattered = true; RT.sound.playNoiseTrap(false); }
                const nDx = sxN - cp.wx, nDz = szN - cp.wz;
                const nD = Math.hypot(nDx, nDz);
                if (nD < minD && nD > 1e-4) {
                  sxN = cp.wx + (nDx / nD) * minD;
                  szN = cp.wz + (nDz / nD) * minD;
                }
              }
            }
          }
        }
        curX = sxN; curZ = szN;
      }
      let nx = curX, nz = curZ;

      const walkingForFuel = RT.story.mode === 'horror' && (RT.story.fuel <= 0.5 || RT.player.carryingEmptyBottle || RT.player.carryingFullBottle);
      if (!walkingForFuel) {
        const maxWalkDist = 98;
        const dcAfter = Math.hypot(nx - RT.car.x, nz - RT.car.z);
        if (dcAfter > maxWalkDist) {
          nx = RT.car.x + ((nx - RT.car.x) / dcAfter) * maxWalkDist;
          nz = RT.car.z + ((nz - RT.car.z) / dcAfter) * maxWalkDist;
        }
      }
      let nextOnPier = false;
      if (typeof pierDeckRef !== 'undefined' && pierDeckRef) {
        const pdx = nx - pierDeckRef.x, pdz = nz - pierDeckRef.z;
        const plz = pdx * pierDeckRef.sinR + pdz * pierDeckRef.cosR;
        const plx = pdx * pierDeckRef.cosR - pdz * pierDeckRef.sinR;
        nextOnPier = Math.abs(plx) < (plz > 40 ? 2.68 : 1.78) && plz > -3.2 && plz < 49.6;
      }
      if (!nextOnPier) {
        const nLakeD = Math.hypot((nx - LAKE_CENTER_X) / 1.25, nz - LAKE_CENTER_Z);
        if (nLakeD < 56) {
          nx = RT.player.x; nz = RT.player.z;
        }
      }
      if (isInsideSwamp(nx, nz)) {
        const nSwD = Math.hypot((nx - SWAMP_CENTER_X) / 1.45, nz - SWAMP_CENTER_Z);
        const nSw = queryNearestRoad(nx, nz);
        if (nSwD < 48 && (!nSw.frame || nSw.dist > nSw.frame.halfW + 0.2)) { nx = RT.player.x; nz = RT.player.z; }
      }

      RT.player.x = nx;
      RT.player.z = nz;
      const spdNorm = Math.min(1.2, curSpd / Math.max(0.5, moveSpd));
      RT.player.bobPhase += dt * (sprinting ? 14.5 : (RT.player.crouching ? 6.5 : 9.5)) * spdNorm;
      RT.player.stepDist += stepLen;
      if (RT.player.stepDist >= (sprinting ? 1.55 : 1.75)) {
        RT.player.stepDist = 0;
        if (RT.player.inWater) RT.sound.playNoiseTrap(true);
        else if (!RT.player.crouching) RT.sound.playFootstep(sprinting);
      }

      // Check Noise Traps (planks / puddles) — safe if crouching quietly!
      for (let i = 0; i < NOISE_TRAPS.length; i++) {
        const nt = NOISE_TRAPS[i];
        if (nt.cooldown > 0) nt.cooldown = Math.max(0, nt.cooldown - dt);
        if (!RT.player.crouching && nt.cooldown <= 0 && Math.hypot(RT.player.x - nt.x, RT.player.z - nt.z) < nt.r) {
          nt.cooldown = 3.5;
          RT.sound.playNoiseTrap(nt.isWater);
          if (RT.story.mode === 'horror') {
            if (hunterPocong.active) {
              if (hunterPocong.state !== 'chase') hunterPocong.alertTimer = 0.55;
              hunterPocong.state = 'chase';
              hunterPocong.targetX = RT.player.x; hunterPocong.targetZ = RT.player.z;
            }
            showSubtitle('Pengemudi', nt.isWater ? '"Sial, keinjak genangan air berisik...!"' : '"Krieek—! Papan lapuknya bunyi keras sekali!"', null, 3.0);
          }
        }
      }
    }

    // Check Stealth Hiding Spots
    let foundSpot = null;
    for (let i = 0; i < HIDING_SPOTS.length; i++) {
      const hs = HIDING_SPOTS[i];
      if (Math.hypot(RT.player.x - hs.x, RT.player.z - hs.z) < hs.r) { foundSpot = hs; break; }
    }
    RT.player.isHidden = !!(foundSpot && RT.player.crouching && !RT.player.flashlightOn);
    RT.player.hideLabel = foundSpot ? foundSpot.label : '';
  }

  let groundY = sampleVisualTerrainSurfaceY(RT.player.x, RT.player.z, RT.player.y);
  let targetColDark = 0;
  if (typeof colonialHouses !== 'undefined' && colonialHouses.length > 0) {
    for (let ci = 0; ci < colonialHouses.length; ci++) {
      const ch = colonialHouses[ci];
      const dx = RT.player.x - ch.wx, dz = RT.player.z - ch.wz;
      const clx = dx * ch.cosR - dz * ch.sinR;
      const clz = dx * ch.sinR + dz * ch.cosR;
      if (ch.evalLocal) {
        const res = ch.evalLocal(clx, clz, RT.player.y);
        if (res && res.floorY !== null && res.floorY !== undefined) groundY = Math.max(groundY, res.floorY);
        if (res && res.indoorDark) targetColDark = Math.max(targetColDark, res.indoorDark);
      } else if (Math.abs(clx) <= ch.halfW && clz >= ch.minZ && clz <= ch.maxZ) {
        groundY = Math.max(groundY, ch.floorY);
        const inRooms = clx >= -10.75 && clx <= 10.75 && clz >= -8.7 && (clx < -0.35 ? clz <= 8.7 : clz <= 4.1);
        if (inRooms) targetColDark = 0.94;
      } else if (clx >= -1.92 && clx <= 2.15 && clz >= 8.65 && clz <= 11.6) {
        const stairSpan = clx < -0.38 ? 2.0 : 2.8;
        const stairZStart = clx < -0.38 ? 10.7 : 11.5;
        const stairT = Math.max(0, Math.min(1, (stairZStart - clz) / stairSpan));
        groundY = Math.max(groundY, groundY + (ch.floorY - groundY) * stairT);
      }
    }
  }
  RT.colonialIndoorDarkness = (RT.colonialIndoorDarkness || 0) + (targetColDark - (RT.colonialIndoorDarkness || 0)) * Math.min(1, (dt || 0.016) * 5.0);
  if (RT.activeSectorFloorFn) {
    const sy = RT.activeSectorFloorFn(RT.player.x, RT.player.z, RT.player.y);
    if (sy !== null && sy !== undefined && Number.isFinite(sy)) groundY = Math.max(groundY, sy);
  }
  if (RT.tunnelSys) {
    const tGround = RT.tunnelSys.evaluatePoint(RT.player.x, RT.player.z, RT.player.y, 0.4);
    if (tGround?.inTunnel) groundY = tGround.floorY;
  }
  let playerOnPierNow = false;
  if (typeof pierDeckRef !== 'undefined' && pierDeckRef) {
    const pdx = RT.player.x - pierDeckRef.x, pdz = RT.player.z - pierDeckRef.z;
    const plz = pdx * pierDeckRef.sinR + pdz * pierDeckRef.cosR;
    const plx = pdx * pierDeckRef.cosR - pdz * pierDeckRef.sinR;
    if (Math.abs(plx) < (plz > 40 ? 2.8 : 2.1) && plz > -3.0 && plz < 49.8) {
      playerOnPierNow = true;
      let deckH = pierDeckRef.y + 0.06;
      if (plz >= 21.0) deckH = (pierDeckRef.lowY ?? pierDeckRef.y) + 0.06;
      else if (plz > 14.0) {
        const t = (plz - 14.0) / 7.0;
        deckH = (pierDeckRef.y + 0.06) * (1 - t) + ((pierDeckRef.lowY ?? pierDeckRef.y) + 0.06) * t;
      }
      groundY = Math.max(groundY, deckH);
    }
  }
  const pLakeD = Math.hypot((RT.player.x - LAKE_CENTER_X) / 1.25, RT.player.z - LAKE_CENTER_Z);
  const pSwampD = Math.hypot((RT.player.x - SWAMP_CENTER_X) / 1.45, RT.player.z - SWAMP_CENTER_Z);
  if (!RT.player._lastRdQ || Math.hypot(RT.player.x - RT.player._lastRdQ.x, RT.player.z - RT.player._lastRdQ.z) > 0.75) {
    RT.player._lastRdQ = { x: RT.player.x, z: RT.player.z, res: queryNearestRoad(RT.player.x, RT.player.z) };
  }
  const pNearRd = RT.player._lastRdQ.res;
  const pOnElevatedBridge = pNearRd.frame && (pNearRd.frame.isBridge || pNearRd.frame.isSwampBridge) && pNearRd.dist < pNearRd.frame.halfW + 0.6 && RT.player.y > pNearRd.frame.y - 1.0;
  const pInLakeWater = !playerOnPierNow && !pOnElevatedBridge && pLakeD < 134 && groundY < LAKE_WATER_Y + 0.06;
  const pInSwampWater = !playerOnPierNow && !pOnElevatedBridge && pSwampD < 162 && groundY < SWAMP_WATER_Y + 0.06;
  RT.player.inWater = pInLakeWater || pInSwampWater;
  RT.player.waterSurfY = pInLakeWater ? LAKE_WATER_Y : (pInSwampWater ? SWAMP_WATER_Y : 0);
  RT.player.isWadingMoving = RT.player.inWater && isMoving;
  if (RT.player.inWater) {
    groundY = Math.max(groundY, RT.player.waterSurfY - 0.88);
  }
  const ySmooth = 1 - Math.exp(-Math.min(0.05, Math.max(0.001, dt)) * 16);
  RT.player.y += (groundY - RT.player.y) * ySmooth;

  // Unified locked camera + flashlight + rain look angle for zero jitter/desync when panning around!
  const lookSmooth = dt > 0 ? (1 - Math.exp(-Math.min(0.05, dt) * 44)) : 1;
  if (RT.player.camYaw === undefined) { RT.player.camYaw = RT.player.yaw; RT.player.camPitch = RT.player.pitch; }
  RT.player.camYaw += wrapAngle(RT.player.yaw - RT.player.camYaw) * lookSmooth;
  RT.player.camPitch += (RT.player.pitch - RT.player.camPitch) * lookSmooth;

  const baseEyeH = RT.player.crouching ? 1.04 : 1.64;
  const eyeH = RT.player.knockdown
    ? (0.36 + (baseEyeH - 0.36) * Math.exp(-(RT.player.knockdownTimer || 0) * 9.0))
    : baseEyeH;
  const bobScale = RT.player.knockdown ? 0 : Math.min(1, Math.hypot(RT.player.vx || 0, RT.player.vz || 0) / 3.8);
  const bob = Math.sin(RT.player.bobPhase) * (RT.player.inDialogue || RT.player.knockdown ? 0 : (RT.player.crouching ? 0.012 : 0.028) * bobScale);
  const mKick = getMeleeCameraKick();
  camera.rotation.order = 'YXZ';
  camera.rotation.set(RT.player.camPitch + mKick.pitch, RT.player.camYaw + mKick.yaw, (RT.player.knockRoll || 0) + mKick.roll);
  camera.position.set(RT.player.x, RT.player.y + eyeH + bob, RT.player.z);

  // Update pocket flashlight beam (hand-offset avoids retro-specular glare!) + soft indirect silhouette bounce
  if (RT.player.flashlightOn) {
    const flk = RT.story.flickerTimer > 0 ? (Math.sin(clockTime * 52) > 0.15 ? 0.2 : 1.0) : 1.0;
    const isInd = Math.max(RT.indoorDarkness || 0, RT.colonialIndoorDarkness || 0) > 0.25;
    flashlightSpot.intensity = (isInd ? 4.65 : 4.25) * flk;
    const cp = Math.cos(RT.player.camPitch);
    const fx = -Math.sin(RT.player.camYaw), fz = -Math.cos(RT.player.camYaw);
    const rx = Math.cos(RT.player.camYaw), rz = -Math.sin(RT.player.camYaw);
    flashlightSpot.position.set(
      camera.position.x - rx * 0.21 + fx * 0.10,
      camera.position.y - 0.18,
      camera.position.z - rz * 0.21 + fz * 0.10
    );
    flashlightBounce.position.set(
      camera.position.x + fx * 0.65,
      camera.position.y - 0.05,
      camera.position.z + fz * 0.65
    );
    flashlightBounce.intensity = (isInd ? 0.72 : 0.34) * flk;
    flashlightTarget.position.set(
      camera.position.x + fx * cp * 12,
      camera.position.y + Math.sin(RT.player.camPitch) * 12,
      camera.position.z + fz * cp * 12
    );
    flashlightTarget.updateMatrixWorld();
    povFlashlightGroup.visible = true;
    povFlashlightGroup.position.set(
      -0.19 - Math.cos(RT.player.bobPhase * 0.5) * 0.008,
      -0.20 + Math.abs(Math.sin(RT.player.bobPhase)) * 0.009,
      -0.37
    );
    povFlashlightGroup.rotation.set(0.04 + bob * 0.6, -0.28, 0.10);
  } else {
    flashlightSpot.intensity = 0;
    flashlightBounce.intensity = 0;
    povFlashlightGroup.visible = false;
  }

  // Right hand: carried prop OR forged Crowbar OR Unarmed Fist with realistic 4-phase swing/punch animation
  const showCarry = !RT.player.inDialogue && RT.player.caughtTimer <= 0 && !!RT.carriedProp;
  syncPovCarriedMesh(showCarry ? RT.carriedProp : null);
  const swState = getMeleeSwingState();
  const pistolState = getPistolShotState();
  const shotgunState = getShotgunShotState();
  const sw = swState.progress;
  const hitRecoil = swState.hitImpulse > 0 ? Math.sin(swState.hitImpulse * Math.PI) * 0.045 : 0;
  const bobSwayX = Math.cos(RT.player.bobPhase * 0.5) * 0.008;

  if (showCarry) {
    povCarriedGroup.position.set(0.18, -0.24 + bob * 0.55, -0.52);
    povCrowbarGroup.visible = false;
    povChainsawGroup.visible = false;
    povPistolGroup.visible = false;
    povPistolFlash.visible = false;
    povShotgunGroup.visible = false;
    povShotgunFlash.visible = false;
    povFistGroup.visible = false;
  } else if (!RT.player.inDialogue && RT.player.caughtTimer <= 0 && shotgunState.equipped && !RT.player.carryingEmptyBottle && !RT.player.carryingFullBottle) {
    povCrowbarGroup.visible = false;
    povChainsawGroup.visible = false;
    povPistolGroup.visible = false;
    povPistolFlash.visible = false;
    povFistGroup.visible = false;
    povShotgunGroup.visible = true;
    const rec = shotgunState.recoil;
    povShotgunGroup.position.set(
      0.18 + bobSwayX,
      -0.21 + bob * 0.55 + rec * 0.042,
      -0.38 + rec * 0.11
    );
    povShotgunGroup.rotation.set(
      0.04 + rec * 0.42,
      -0.05,
      0.02 + rec * 0.06
    );
    povShotgunFlash.visible = shotgunState.muzzleFlash;
    if (shotgunState.muzzleFlash) {
      povShotgunFlash.rotation.z = performance.now() * 0.30;
      povShotgunFlash.scale.setScalar(0.95 + Math.random() * 0.55);
    }
  } else if (!RT.player.inDialogue && RT.player.caughtTimer <= 0 && pistolState.equipped && !RT.player.carryingEmptyBottle && !RT.player.carryingFullBottle) {
    povCrowbarGroup.visible = false;
    povChainsawGroup.visible = false;
    povShotgunGroup.visible = false;
    povShotgunFlash.visible = false;
    povFistGroup.visible = false;
    povPistolGroup.visible = true;
    const rec = pistolState.recoil;
    povPistolGroup.position.set(
      0.22 + bobSwayX,
      -0.19 + bob * 0.55 + rec * 0.025,
      -0.40 + rec * 0.065
    );
    povPistolGroup.rotation.set(
      0.03 + rec * 0.34,
      -0.06,
      0.02
    );
    povPistolFlash.visible = pistolState.muzzleFlash;
    if (pistolState.muzzleFlash) {
      povPistolFlash.rotation.z = performance.now() * 0.25;
      povPistolFlash.scale.setScalar(0.85 + Math.random() * 0.45);
    }
  } else if (!RT.player.inDialogue && RT.player.caughtTimer <= 0 && swState.isChainsaw && !RT.player.carryingEmptyBottle && !RT.player.carryingFullBottle) {
    povCrowbarGroup.visible = false;
    povPistolGroup.visible = false;
    povPistolFlash.visible = false;
    povShotgunGroup.visible = false;
    povShotgunFlash.visible = false;
    povFistGroup.visible = false;
    povChainsawGroup.visible = true;
    const tBuzz = performance.now() * 0.055;
    let sx = 0.24 + bobSwayX + Math.sin(tBuzz) * (sw > 0 ? 0.008 : 0.0022);
    let sy = -0.22 + bob * 0.55 + Math.cos(tBuzz * 1.15) * (sw > 0 ? 0.007 : 0.002);
    let sz = -0.44;
    let srx = 0.12, sry = -0.18, srz = 0.08;
    if (sw > 0) {
      const dirSign = swState.combo % 2 === 0 ? 1 : -1;
      if (sw < 0.24) {
        const k = Math.sin((sw / 0.24) * Math.PI * 0.5);
        sx += k * 0.08; sy += k * 0.04; sz += k * 0.08;
        srx += k * 0.24; sry -= k * 0.22; srz -= k * 0.35;
      } else if (sw < 0.56) {
        const u = (sw - 0.24) / 0.32;
        const e = 1 - Math.pow(1 - u, 2.2);
        sx += 0.08 - 0.34 * e + hitRecoil * 0.9;
        sy += 0.04 - 0.02 * Math.sin(u * Math.PI);
        sz += 0.08 - 0.26 * Math.sin(u * Math.PI * 0.9) + hitRecoil * 1.5;
        srx += 0.24 - 0.58 * e;
        sry += -0.22 + 0.64 * e * dirSign;
        srz += -0.35 + 0.68 * e * dirSign;
      } else {
        const u = (sw - 0.56) / 0.44;
        const f = 1 - (u * u * (3 - 2 * u));
        sx += -0.26 * f + hitRecoil * 0.5;
        sz += -0.12 * f + hitRecoil;
        srx += -0.34 * f;
        sry += 0.42 * dirSign * f;
        srz += 0.33 * dirSign * f;
      }
    }
    povChainsawGroup.position.set(sx, sy, sz);
    povChainsawGroup.rotation.set(srx, sry, srz);
  } else if (!RT.player.inDialogue && RT.player.caughtTimer <= 0 && swState.isCrowbar && !RT.player.carryingEmptyBottle && !RT.player.carryingFullBottle) {
    povFistGroup.visible = false;
    povChainsawGroup.visible = false;
    povPistolGroup.visible = false;
    povPistolFlash.visible = false;
    povShotgunGroup.visible = false;
    povShotgunFlash.visible = false;
    povCrowbarGroup.visible = true;
    let px = 0.24 + bobSwayX, py = -0.19 + bob * 0.65, pz = -0.36;
    let rx = 0.24, ry = -0.26, rz = 0.16;
    if (sw > 0) {
      const dirSign = swState.combo % 2 === 0 ? 1 : -1;
      if (sw < 0.22) {
        // Phase 1: Wind-up cocks crowbar upward & back to right shoulder
        const k = Math.sin((sw / 0.22) * Math.PI * 0.5);
        px += k * (0.08 * dirSign);
        py += k * 0.12;
        pz += k * 0.06;
        rx += k * 0.56;
        ry -= k * 0.42 * dirSign;
        rz -= k * 0.68 * dirSign;
      } else if (sw < 0.50) {
        // Phase 2: Fast power diagonal slash right across center crosshair
        const u = (sw - 0.22) / 0.28;
        const e = 1 - Math.pow(1 - u, 2.4);
        const startX = 0.08 * dirSign, endX = -0.36 * dirSign;
        px += startX + (endX - startX) * e + hitRecoil * 0.8;
        py += 0.12 - 0.14 * e - Math.sin(u * Math.PI) * 0.04;
        pz += 0.06 - 0.26 * Math.sin(u * Math.PI * 0.85) + hitRecoil * 1.4;
        rx += 0.56 - 1.98 * e + hitRecoil * 3.5;
        ry += (-0.42 + 1.18 * e) * dirSign;
        rz += (-0.68 + 1.62 * e) * dirSign;
      } else {
        // Phase 3: Heavy impact follow-through & smooth recovery
        const u = (sw - 0.50) / 0.50;
        const s = u * u * (3 - 2 * u);
        const f = 1 - s;
        px += -0.36 * dirSign * f + hitRecoil * 0.5;
        py += -0.02 * f;
        pz += -0.11 * f + hitRecoil;
        rx += -1.42 * f;
        ry += 0.76 * dirSign * f;
        rz += 0.94 * dirSign * f;
      }
    }
    povCrowbarGroup.position.set(px, py, pz);
    povCrowbarGroup.rotation.set(rx, ry, rz);
  } else if (!RT.player.inDialogue && RT.player.caughtTimer <= 0 && !RT.player.carryingEmptyBottle && !RT.player.carryingFullBottle) {
    povCrowbarGroup.visible = false;
    povChainsawGroup.visible = false;
    povPistolGroup.visible = false;
    povPistolFlash.visible = false;
    // Hide empty right hand while walking normally; clench tightly and punch fast when sw > 0
    if (sw > 0) {
      povFistGroup.visible = true;
      // Tightly clench into fist immediately on windup & keep clenched across strike!
      const clenchAmt = sw < 0.14
        ? (0.55 + 0.45 * (sw / 0.14))
        : (sw < 0.74 ? 1.0 : Math.max(0, 1.0 - (sw - 0.74) / 0.26));
      setFistClench(clenchAmt);
      let fx = 0.21 + bobSwayX, fy = -0.18 + bob * 0.65, fz = -0.37;
      let frx = 0.16, fry = -0.22, frz = 0.14;
      const isHook = swState.combo % 2 === 1;
      if (sw < 0.14) {
        // Phase 1: Quick pull back & raise from guard
        const u = sw / 0.14;
        const k = Math.sin(u * Math.PI * 0.5);
        fx += k * (isHook ? 0.11 : 0.05);
        fy -= (1 - k) * 0.20 + k * 0.02;
        fz += k * 0.06;
        frx -= k * 0.26;
        fry -= k * (isHook ? 0.50 : 0.16);
        frz -= k * (isHook ? 0.48 : 0.20);
      } else if (sw < 0.38) {
        // Phase 2: Fast explosive jab/cross or hook into crosshair
        const u = (sw - 0.14) / 0.24;
        const snap = 1 - Math.pow(1 - u, 3.0);
        if (isHook) {
          fx += 0.11 - 0.43 * snap + hitRecoil * 0.7;
          fy += -0.02 + 0.16 * snap;
          fz += 0.06 - 0.31 * Math.sin(u * Math.PI * 0.8) + hitRecoil;
          frx += -0.26 + 0.32 * snap;
          fry += -0.50 + 1.50 * snap;
          frz += -0.48 + 1.36 * snap;
        } else {
          fx += 0.05 - 0.24 * snap + hitRecoil * 0.5;
          fy += -0.02 + 0.17 * snap;
          fz += 0.06 - 0.34 * snap + hitRecoil * 1.3;
          frx += -0.26 + 0.14 * snap;
          fry += -0.16 + 0.34 * snap;
          frz += -0.20 + 1.02 * snap;
        }
      } else {
        // Phase 3: Crisp return & lower out of view
        const u = (sw - 0.38) / 0.62;
        const s = u * u * (3 - 2 * u);
        const f = 1 - s;
        fx += (isHook ? -0.32 : -0.19) * f + hitRecoil * 0.4;
        fy += (isHook ? 0.14 : 0.15) * f - s * 0.24;
        fz += (isHook ? -0.12 : -0.28) * f + hitRecoil;
        frx += (isHook ? 0.06 : -0.12) * f;
        fry += (isHook ? 1.00 : 0.18) * f;
        frz += (isHook ? 0.88 : 0.82) * f;
      }
      povFistGroup.position.set(fx, fy, fz);
      povFistGroup.rotation.set(frx, fry, frz);
    } else {
      setFistClench(0);
      povFistGroup.visible = false;
    }
  } else {
    povCrowbarGroup.visible = false;
    povChainsawGroup.visible = false;
    povPistolGroup.visible = false;
    povPistolFlash.visible = false;
    povShotgunGroup.visible = false;
    povShotgunFlash.visible = false;
    povFistGroup.visible = false;
  }

  if (Math.abs(camera.fov - 62) > 0.05) {
    camera.fov += (62 - camera.fov) * Math.min(1, dt * 6);
    camera.updateProjectionMatrix();
  }

  // First-person held fuel bottle visibility & walking bob
  const showBottle = !RT.player.inDialogue && RT.player.caughtTimer <= 0 && (RT.player.carryingEmptyBottle || RT.player.carryingFullBottle);
  heldBottleGroup.visible = showBottle;
  if (showBottle) {
    bottleLiquidMesh.visible = RT.player.carryingFullBottle;
    heldBottleGroup.position.set(0.30, -0.25 + bob * 0.65, -0.46);
    heldBottleGroup.rotation.z = 0.14 + Math.cos(RT.player.bobPhase * 0.5) * 0.03;
  }
}

export function standUpFromKnockdown() {
  if (!RT.player.knockdown) return;
  RT.player.knockdown = false;
  RT.player.knockdownTimer = 0;
  RT.player.knockbackVx = 0;
  RT.player.knockbackVz = 0;
  RT.player.ghostGraceTimer = 3.2;
  RT.player.stamina = Math.min(100, (RT.player.stamina || 0) + 30);
  RT.player.pitch = Math.max(-0.08, RT.player.pitch || 0);
  document.getElementById('knockdown-overlay')?.classList.remove('open');
  document.getElementById('jumpscare-flash')?.classList.remove('active');
  showToast('🏃 Bangkit! Cepat lihat arah hantu & lari [Shift]!');
  updateStoryUI();
}
document.getElementById('btn-get-up')?.addEventListener('click', standUpFromKnockdown);

export function updateHunterPocong(dt) {
  if (RT.player.caughtTimer > 0) {
    RT.player.caughtTimer -= dt;
    if (RT.player.caughtTimer > 0) {
      if ((RT.story.hp ?? 100) <= 0 && hunterPocong.active) {
        const cp = Math.cos(0.06);
        const hx = camera.position.x - Math.sin(RT.player.yaw) * cp * 0.72;
        const hz = camera.position.z - Math.cos(RT.player.yaw) * cp * 0.72;
        const hy = camera.position.y - 1.815 + Math.sin(clockTime * 48) * 0.025;
        hunterPocong.mesh.visible = true;
        hunterPocong.mesh.position.set(hx, hy, hz);
        hunterPocong.mesh.lookAt(camera.position.x, camera.position.y - 1.815, camera.position.z);
      }
      hunterPocong.haloMat.opacity = 1.0;
      RT.story.flickerTimer = 0.35;
      return;
    }
    RT.player.caughtTimer = 0;
    document.getElementById('jumpscare-flash')?.classList.remove('active');
    if ((RT.story.hp ?? 100) <= 0) {
      RT.story.hp = 55;
      RT.player.knockdown = false;
      document.getElementById('knockdown-overlay')?.classList.remove('open');
      deactivateHunterPocong();
      const cosH = Math.cos(RT.car.heading), sinH = Math.sin(RT.car.heading);
      RT.player.x = RT.car.x - cosH * 2.0; RT.player.z = RT.car.z + sinH * 2.0;
      RT.player.crouching = false; RT.player.isHidden = false; RT.player.pitch = 0; RT.player.knockRoll = 0;
      showSubtitle('Pengemudi', '"Uhuk... Tenagaku sempat habis, untung masih sempat menyeret diri ke mobil..."', null, 5.2);
      updateStoryUI();
    }
    return;
  }

  if (RT.story.mode !== 'horror' || !RT.player.onFoot || RT.player.inDialogue) {
    if (!RT.player.onFoot && hunterPocong.active) deactivateHunterPocong();
    if (!RT.player.onFoot) RT.player.inMushola = null;
    return;
  }

  // Check if player stepped onto a Mushola sanctuary (+Z veranda or prayer hall interior)
  let enteredMushola = null;
  for (let i = 0; i < musholaZones.length; i++) {
    const mz = musholaZones[i];
    const dx = RT.player.x - mz.x, dz = RT.player.z - mz.z;
    const lx = dx * mz.cosR - dz * mz.sinR;
    const lz = dx * mz.sinR + dz * mz.cosR;
    if (Math.abs(lx) < 3.05 && lz > -2.85 && lz < 3.85) {
      enteredMushola = mz;
      break;
    }
  }
  const prevMushola = RT.player.inMushola;
  RT.player.inMushola = enteredMushola;
  if (enteredMushola) {
    let banishedAny = hunterPocong.active;
    if (hunterPocong.active) deactivateHunterPocong();
    for (let i = 0; i < GHOSTS.length; i++) {
      const gh = GHOSTS[i];
      if (!gh.triggered && Math.hypot(RT.player.x - gh.x, RT.player.z - gh.z) < 95) {
        gh.triggered = true;
        banishedAny = true;
      }
    }
    RT.player.lingerTimer = 0;
    RT.player.roadAmbushTimer = 0;
    RT.story.sanity = Math.min(100, RT.story.sanity + dt * 16);
    if (enteredMushola !== prevMushola) {
      RT.story.flickerTimer = 0;
      applyHeadlights();
      RT.sound.setRadioStatic(0);
      RT.sound.playSanctuaryChime();
      showToast(`🕌 Masuk ${enteredMushola.name} — Hantu Hilang!`);
      showSubtitle(
        'Pengemudi',
        banishedAny
          ? `"Alhamdulillah... Begitu masuk ke ${enteredMushola.name}, sosok pocong itu langsung lenyap menghilang!"`
          : `"${enteredMushola.name}... Suasana di dalamnya hangat dan tenang. Hantu tidak berani mendekat ke sini."`,
        null,
        5.0
      );
    }
    return;
  }

  const curExp = exploreZones.find((ez) => !ez.peaceful && Math.hypot(RT.player.x - ez.x, RT.player.z - ez.z) < ez.radius + 14);
  const inSafeArea = RT.story.nearWarung || !!RT.player.inMushola || !!exploreZones.find((ez) => ez.peaceful && Math.hypot(RT.player.x - ez.x, RT.player.z - ez.z) < ez.radius + 10);
  RT.story.nearExploreId = curExp ? curExp.id : null;

  if (!hunterPocong.active) {
    if (!inSafeArea && (RT.story.fuel <= 0.5 || RT.player.carryingEmptyBottle || RT.player.carryingFullBottle)) {
      // Pursuit spawns on foot only when stranded out of fuel (or triggered by picking up high-risk/cursed items!)
      RT.player.roadAmbushTimer += dt;
      if (RT.player.roadAmbushTimer > 11.5) {
        RT.player.roadAmbushTimer = -14.0;
        triggerPocongAmbush(RT.player.x, RT.player.z, null, true, true);
        showSubtitle('Pengemudi', '"Ada suara lompatan dari balik kabut di belakang!! Lari menjauh [Shift] sampai dia hilang!"', null, 4.8);
      }
    }
    return;
  }

  const hp = hunterPocong;
  // Integrate hit knockback & stagger while keeping ghost actively chasing the player
  if (hp.staggerTimer > 0 || Math.hypot(hp.knockVx || 0, hp.knockVz || 0) > 0.08) {
    if (hp.staggerTimer > 0) hp.staggerTimer = Math.max(0, hp.staggerTimer - dt);
    if (Math.hypot(hp.knockVx || 0, hp.knockVz || 0) > 0.05) {
      const kx = hp.x + (hp.knockVx || 0) * dt;
      const kz = hp.z + (hp.knockVz || 0) * dt;
      const kc = resolveCircleObstacles(kx, kz, 0.36);
      [hp.x, hp.z] = resolveWalkBoxes(kc.x, kc.z, 0.36, false, hp.y || RT.player.y);
      const drag = Math.exp(-dt * 7.5);
      hp.knockVx = (hp.knockVx || 0) * drag;
      hp.knockVz = (hp.knockVz || 0) * drag;
    }
    const groundH = sampleVisualTerrainSurfaceY(hp.x, hp.z, hp.y || RT.player.y);
    const secH = RT.activeSectorFloorFn ? RT.activeSectorFloorFn(hp.x, hp.z, hp.y || RT.player.y) : null;
    hp.y = secH !== null && secH !== undefined && Number.isFinite(secH) ? Math.max(groundH, secH) : groundH;
    hp.mesh.position.set(hp.x, hp.y, hp.z);
    hp.mesh.lookAt(RT.player.x, hp.mesh.position.y, RT.player.z);
    hp.mesh.rotateX(-0.18);
    return;
  }

  const distToP = Math.hypot(RT.player.x - hp.x, RT.player.z - hp.z);
  const detectRange = RT.player.isHidden ? 0 : (RT.player.flashlightOn ? 23.0 : (RT.player.crouching ? 7.0 : 14.5));

  if (hp.state === 'patrol') {
    if (distToP < detectRange) {
      hp.state = 'chase';
      hp.alertTimer = 0.75;
      hp.targetX = RT.player.x; hp.targetZ = RT.player.z;
      RT.sound.playHorrorSting();
      showSubtitle('Pengemudi', '"Dia melihatku!! Cepat menghindar atau lari menjauh!"', null, 4.0);
    } else {
      // Move toward patrol target smoothly while steering around walls/obstacles
      const pd = Math.hypot(hp.targetX - hp.x, hp.targetZ - hp.z);
      if (pd < 1.2) {
        const zObj = exploreZones.find((ez) => ez.id === hp.zoneId) || curExp;
        if (zObj && zObj.patPts.length > 0) {
          const nxt = zObj.patPts[Math.floor(Math.random() * zObj.patPts.length)];
          hp.targetX = nxt.x; hp.targetZ = nxt.z;
        }
      } else {
        const st = stepChaseWithObstacleAvoidance(hp.x, hp.z, hp.y || RT.player.y, hp.targetX, hp.targetZ, 2.15, dt, 0.36, hp, false);
        hp.x = st.x; hp.z = st.z;
      }
    }
  } else if (hp.state === 'chase') {
    if (distToP > 42.0) {
      // Player ran far enough away — Pocong gives up and vanishes into the fog!
      deactivateHunterPocong();
      showSubtitle('Pengemudi', '"Hah... hah...! Jarakku sudah cukup jauh, pocong itu akhirnya menghilang di balik kabut!"', null, 4.5);
      return;
    }
    if (RT.player.isHidden && distToP > 2.4) {
      hp.state = 'search';
      hp.searchTimer = 4.2;
      hp.alertTimer = 0;
      showSubtitle('Pengemudi', '"Ssst... Jangan bergerak, matikan senter..."', null, 3.2);
    } else if (hp.alertTimer > 0) {
      hp.alertTimer = Math.max(0, hp.alertTimer - dt);
      hp.targetX = RT.player.x; hp.targetZ = RT.player.z;
    } else {
      hp.targetX = RT.player.x; hp.targetZ = RT.player.z;
      const chaseSpeed = hp.roadStalk ? 3.85 : 4.15;
      const st = stepChaseWithObstacleAvoidance(hp.x, hp.z, hp.y || RT.player.y, hp.targetX, hp.targetZ, chaseSpeed, dt, 0.36, hp, false);
      hp.x = st.x; hp.z = st.z;
      if (distToP < 1.18 && !RT.player.isHidden && !RT.player.knockdown && (RT.player.ghostGraceTimer || 0) <= 0) {
        // Knock player backward onto the floor instead of instant car respawn — let player look around & hit Bangkit Lagi!
        RT.story.caughtCount += 1;
        RT.story.hp = Math.max(0, (RT.story.hp ?? 100) - 28);
        RT.story.sanity = Math.max(10, RT.story.sanity - 22);
        RT.sound.playCaughtScare();
        document.getElementById('jumpscare-flash')?.classList.add('active');
        const awayX = RT.player.x - hp.x, awayZ = RT.player.z - hp.z;
        const aLen = Math.hypot(awayX, awayZ) || 1;
        const kx = awayX / aLen, kz = awayZ / aLen;
        if (RT.story.hp <= 0) {
          RT.player.caughtTimer = 1.35;
          showSubtitle('Pengemudi', '"TIDAKKKK—!!"', null, 1.5);
        } else {
          RT.player.knockdown = true;
          RT.player.knockdownTimer = 0;
          RT.player.knockbackVx = kx * 5.6;
          RT.player.knockbackVz = kz * 5.6;
          RT.player.knockRoll = (Math.random() < 0.5 ? 1 : -1) * 0.36;
          RT.player.pitch = -0.14;
          RT.player.ghostGraceTimer = 6.5;
          RT.player.caughtTimer = 0.42;
          // Step ghost back slightly & pause into search loom so player spots it from the floor
          const [bx, bz] = resolveWalkBoxes(hp.x - kx * 2.8, hp.z - kz * 2.8, 0.34);
          hp.x = bx; hp.z = bz;
          hp.state = 'search';
          hp.searchTimer = 2.8;
          showSubtitle('Pengemudi', '"AARGHH—! Aku terpental jatuh! Lihat ke mana sosoknya dan cepat bangkit lari!"', null, 4.2);
          updateStoryUI();
        }
        return;
      }
    }
  } else if (hp.state === 'search') {
    hp.searchTimer -= dt;
    if (!RT.player.isHidden && distToP < detectRange) {
      hp.state = 'chase';
      hp.alertTimer = 0.65;
      RT.sound.playHorrorSting();
    } else if (hp.searchTimer <= 0) {
      hp.state = 'patrol';
      const zObj = exploreZones.find((ez) => ez.id === hp.zoneId) || curExp;
      if (zObj && zObj.patPts.length > 0) {
        const farPts = zObj.patPts.filter((pt) => Math.hypot(pt.x - RT.player.x, pt.z - RT.player.z) > 10);
        const pt = (farPts.length > 0 ? farPts : zObj.patPts)[0];
        hp.targetX = pt.x; hp.targetZ = pt.z;
      }
      if (RT.player.isHidden) showSubtitle('Pengemudi', '"Dia mulai menjauh... Sekarang cari jalan ke luar."', null, 3.6);
    }
  }

  // Eerie hopping animation & facing target on exact visible road/bridge/terrain surface
  const groundH = sampleVisualTerrainSurfaceY(hp.x, hp.z, hp.y || RT.player.y);
  const secH = RT.activeSectorFloorFn ? RT.activeSectorFloorFn(hp.x, hp.z, hp.y || RT.player.y) : null;
  hp.y = secH !== null && secH !== undefined && Number.isFinite(secH) ? Math.max(groundH, secH) : groundH;
  const hopRate = hp.state === 'chase' ? 6.2 : 3.4;
  const hopAmp = hp.state === 'chase' ? 0.34 : 0.20;
  const hopVal = Math.pow(Math.max(0, Math.sin(clockTime * hopRate)), 3) * hopAmp;
  hp.mesh.position.set(hp.x, hp.y + hopVal, hp.z);
  hp.mesh.lookAt(hp.targetX, hp.mesh.position.y, hp.targetZ);
  hp.mesh.rotateZ(Math.sin(clockTime * 3.0) * 0.06);
  // Red eyes burn brighter in chase mode
  hp.haloMat.opacity = hp.state === 'chase' ? 1.0 : 0.82;
  if (hp.state === 'chase') {
    RT.story.sanity = Math.max(10, RT.story.sanity - dt * 3.6);
    RT.story.flickerTimer = Math.max(RT.story.flickerTimer, 0.2);
  }
}

export function updateTrafficCars(dt) {
  const pfX = -Math.sin(RT.car.heading), pfZ = -Math.cos(RT.car.heading);
  const viewX = RT.player.onFoot ? RT.player.x : RT.car.x;
  const viewZ = RT.player.onFoot ? RT.player.z : RT.car.z;

  const sampleSmoothRoad = (frames, exactIdx, isClosed) => {
    const n = frames.length;
    const clamped = isClosed ? (((exactIdx % n) + n) % n) : Math.max(0, Math.min(n - 1, exactIdx));
    const i0 = Math.floor(clamped) % n;
    const i1 = isClosed ? (i0 + 1) % n : Math.min(n - 1, i0 + 1);
    const frac = clamped - Math.floor(clamped);
    const a = frames[i0], b = frames[i1];
    const dHeading = wrapAngle(b.heading - a.heading);
    return {
      x: a.x + (b.x - a.x) * frac,
      y: a.y + (b.y - a.y) * frac,
      z: a.z + (b.z - a.z) * frac,
      rx: a.rx + (b.rx - a.rx) * frac,
      rz: a.rz + (b.rz - a.rz) * frac,
      ty: a.ty + (b.ty - a.ty) * frac,
      halfW: a.halfW + (b.halfW - a.halfW) * frac,
      cliffBlend: (a.cliffBlend || 0) + ((b.cliffBlend || 0) - (a.cliffBlend || 0)) * frac,
      heading: a.heading + dHeading * frac
    };
  };

  for (let i = 0; i < trafficCars.length; i++) {
    const tc = trafficCars[i];
    if (tc.hitCooldown > 0) tc.hitCooldown = Math.max(0, tc.hitCooldown - dt);

    // Stop cleanly ahead of active roadblocks (fallen tree or cliff landslide)
    let blockedAhead = false;
    let minBlockDist = Infinity;
    if (!RT.story.treeCleared && typeof fallenTreeObj !== 'undefined') {
      const dT = ((tc.t - fallenTreeObj.t + 1) % 1) * ROUTE_LENGTH_M;
      if (dT > 1.0 && dT < 26.0) { blockedAhead = true; minBlockDist = Math.min(minBlockDist, dT); }
    }
    if (!RT.story.landslideCleared && typeof landslideObj !== 'undefined') {
      const dL = ((tc.t - landslideObj.t + 1) % 1) * ROUTE_LENGTH_M;
      if (dL > 1.0 && dL < 26.0) { blockedAhead = true; minBlockDist = Math.min(minBlockDist, dL); }
    }

    if (tc.stunTimer > 0) {
      tc.stunTimer = Math.max(0, tc.stunTimer - dt);
      tc.speed *= Math.exp(-dt * 2.2);
    } else if (blockedAhead) {
      tc.speed += (0 - tc.speed) * Math.min(1, dt * 4.8);
      if (minBlockDist < 9.5) tc.speed = Math.min(tc.speed, 0);
    } else {
      tc.speed += (tc.baseSpeedMps - tc.speed) * Math.min(1, dt * 1.8);
    }

    tc.offLat += tc.offLatVel * dt;
    tc.offLatVel *= Math.exp(-dt * 5.5);
    if (tc.stunTimer <= 0) tc.offLat += (0 - tc.offLat) * Math.min(1, dt * 1.6);
    tc.offLat = Math.max(-3.0, Math.min(3.0, tc.offLat));
    tc.pitchKick *= Math.exp(-dt * 7.0);
    tc.yawKick *= Math.exp(-dt * 4.5);

    let tf;
    if (typeof tc.branchIdx === 'number' && BRANCH_ROADS[tc.branchIdx]) {
      const br = BRANCH_ROADS[tc.branchIdx];
      tc.branchU += tc.branchDir * ((tc.speed * dt) / (br.length || 1200));
      if (tc.branchU >= 0.98) { tc.branchU = 0.98; tc.branchDir = -1; }
      else if (tc.branchU <= 0.02) { tc.branchU = 0.02; tc.branchDir = 1; }
      tf = sampleSmoothRoad(br.frames, tc.branchU * (br.frames.length - 1), false);
      tc.heading = tf.heading + (tc.branchDir < 0 ? Math.PI : 0);
    } else {
      tc.t = (tc.t - (tc.speed * dt) / ROUTE_LENGTH_M + 1) % 1;
      tf = sampleSmoothRoad(roadFrames, tc.t * ROAD_SAMPLES, true);
      tc.heading = tf.heading + Math.PI;
    }

    const tcLane = Math.min(1.85, tf.halfW * 0.42) * (tc.branchDir || 1);
    const maxOff = tf.cliffBlend > 0.2 ? Math.max(0.6, tf.halfW - Math.abs(tcLane) - 0.85) : 3.0;
    tc.offLat = Math.max(-maxOff, Math.min(maxOff, tc.offLat));
    tc.x = tf.x + tf.rx * (tcLane + tc.offLat);
    tc.z = tf.z + tf.rz * (tcLane + tc.offLat);
    const tfX = -Math.sin(tc.heading), tfZ = -Math.cos(tc.heading);

    // If player is on foot, gently veer around the parked car if close
    if (RT.player.onFoot) {
      const dCar = Math.hypot(RT.car.x - tc.x, RT.car.z - tc.z);
      if (dCar < 15.0) {
        const carLat = (RT.car.x - tf.x) * tf.rx + (RT.car.z - tf.z) * tf.rz;
        const targetAvoid = carLat >= 0 ? -Math.min(2.2, maxOff) : Math.min(2.2, maxOff);
        tc.offLat += (targetAvoid - tc.offLat) * Math.min(1, dt * 3.0);
        tc.x = tf.x + tf.rx * (tcLane + tc.offLat);
        tc.z = tf.z + tf.rz * (tcLane + tc.offLat);
      }
    }

    // 2-circle capsule check per car (front/rear bumper)
    const R = 0.96, minSum = R * 2;
    let bestOverlap = 0, bestNx = 0, bestNz = 0, bestPx = 0, bestPz = 0, bestTx = 0, bestTz = 0;
    for (const pOff of [-1.1, 1.1]) {
      const px = RT.car.x + pfX * pOff, pz = RT.car.z + pfZ * pOff;
      for (const tOff of [-1.1, 1.1]) {
        const tx = tc.x + tfX * tOff, tz = tc.z + tfZ * tOff;
        const dx = px - tx, dz = pz - tz;
        const dSq = dx * dx + dz * dz;
        if (dSq < minSum * minSum) {
          const d = Math.sqrt(dSq) || 0.001;
          const ov = minSum - d;
          if (ov > bestOverlap) {
            bestOverlap = ov;
            bestNx = dx / d; bestNz = dz / d;
            bestPx = px; bestPz = pz;
            bestTx = tx; bestTz = tz;
          }
        }
      }
    }

    if (bestOverlap > 0) {
      if (!RT.player.onFoot) {
        RT.car.x += bestNx * bestOverlap * 0.52;
        RT.car.z += bestNz * bestOverlap * 0.52;
      }

      const pushTFwd = (-bestNx * tfX) + (-bestNz * tfZ);
      const pushTLat = (-bestNx * tf.rx) + (-bestNz * tf.rz);
      tc.t = (tc.t - (pushTFwd * bestOverlap * (RT.player.onFoot ? 1.0 : 0.48)) / ROUTE_LENGTH_M + 1) % 1;
      tc.offLat = Math.max(-3.0, Math.min(3.0, tc.offLat + pushTLat * bestOverlap * (RT.player.onFoot ? 1.0 : 0.48)));
      tf = (typeof tc.branchIdx === 'number' && BRANCH_ROADS[tc.branchIdx])
        ? sampleSmoothRoad(BRANCH_ROADS[tc.branchIdx].frames, tc.branchU * (BRANCH_ROADS[tc.branchIdx].frames.length - 1), false)
        : sampleSmoothRoad(roadFrames, tc.t * ROAD_SAMPLES, true);
      const tf2Lane = Math.min(1.85, tf.halfW * 0.42) * (tc.branchDir || 1);
      tc.x = tf.x + tf.rx * (tf2Lane + tc.offLat);
      tc.z = tf.z + tf.rz * (tf2Lane + tc.offLat);

      const pvx = RT.player.onFoot ? 0 : (pfX * RT.car.speed + RT.car.knockVx);
      const pvz = RT.player.onFoot ? 0 : (pfZ * RT.car.speed + RT.car.knockVz);
      const tvx = tfX * tc.speed + tf.rx * tc.offLatVel, tvz = tfZ * tc.speed + tf.rz * tc.offLatVel;
      const relVel = (pvx - tvx) * bestNx + (pvz - tvz) * bestNz;

      if (relVel < 0) {
        const restitution = 0.62;
        const impulse = -(1 + restitution) * relVel * 0.52;
        const impactMag = Math.min(1.5, Math.abs(relVel) / 14);

        if (!RT.player.onFoot) {
          RT.car.knockVx += bestNx * impulse * 1.15;
          RT.car.knockVz += bestNz * impulse * 1.15;
          RT.car.speed += (bestNx * pfX + bestNz * pfZ) * impulse * 1.05;
          const lever = (bestPx - RT.car.x) * bestNz - (bestPz - RT.car.z) * bestNx;
          RT.car.heading += Math.max(-0.26, Math.min(0.26, lever * impulse * 0.014));
          RT.car.pitchKick += (bestNx * pfX + bestNz * pfZ) * impactMag * 0.12;
          RT.car.shakeIntensity = Math.max(RT.car.shakeIntensity, impactMag * 0.09);
        }

        tc.speed += (-bestNx * tfX - bestNz * tfZ) * impulse * 1.15;
        tc.offLatVel += (-bestNx * tf.rx - bestNz * tf.rz) * impulse * 1.1;
        tc.stunTimer = Math.max(tc.stunTimer, 1.35);
        tc.pitchKick = -impactMag * 0.16;
        const tLever = (bestTx - tc.x) * (-bestNz) - (bestTz - tc.z) * (-bestNx);
        tc.yawKick += Math.max(-0.35, Math.min(0.35, tLever * impactMag * 0.25));

        if (tc.hitCooldown <= 0 && impactMag > 0.12) {
          tc.hitCooldown = 0.28;
          RT.sound.playCrash(impactMag);
          if (impactMag > 0.35) RT.sound.playHorn();
        }
      }
    }

    const dCamDistSq = (tc.x - viewX) * (tc.x - viewX) + (tc.z - viewZ) * (tc.z - viewZ);
    tc.mesh.visible = dCamDistSq <= 220 * 220;
    if (!tc.mesh.visible) continue;

    const slopeDir = typeof tc.branchIdx === 'number' ? (tc.branchDir < 0 ? -tf.ty : tf.ty) : -tf.ty;
    tc.mesh.position.set(tc.x, tf.y + 0.025, tc.z);
    tc.mesh.rotation.order = 'YXZ';
    tc.mesh.rotation.set(tc.pitchKick + slopeDir * 0.85, tc.heading + tc.yawKick, 0);
    if (tc.mesh.userData && tc.mesh.userData.wheels) {
      const wheelRotDelta = ((tc.speed * dt) / 0.35) * (tc.mesh.userData.wheelSpinSign ?? -1);
      const wl = tc.mesh.userData.wheels;
      for (let w = 0; w < wl.length; w++) wl[w].rotation.x += wheelRotDelta;
    }
  }
}

RT.gapuraCutscene = {
  phase: 'idle', // 'idle' | 'cinematic-in' | 'loading' | 'fade-in'
  timer: 0,
  cooldown: 0,
  gate: null,
  entering: true,
  moveDirX: 0,
  moveDirZ: -1,
  targetHeading: 0,
  loadDone: false
};

export function startGapuraCutscene(gate, entering) {
  RT.gapuraCutscene.phase = 'cinematic-in';
  RT.gapuraCutscene.timer = 0;
  RT.gapuraCutscene.gate = gate;
  RT.gapuraCutscene.entering = entering;
  const dirSign = gate.inwardSign * (entering ? 1 : -1);
  RT.gapuraCutscene.moveDirX = gate.tx * dirSign;
  RT.gapuraCutscene.moveDirZ = gate.tz * dirSign;
  RT.gapuraCutscene.targetHeading = Math.atan2(-RT.gapuraCutscene.moveDirX, -RT.gapuraCutscene.moveDirZ);
  RT.gapuraCutscene.loadDone = false;

  cockpitGroup.visible = false;
  exteriorBodyGroup.visible = true;
  RT.car.speed = Math.max(RT.car.speed, 11.5);
  RT.sound.playCheckpointChime();
  if (entering && gate?.sectorKey && window.__GAME_SECTOR_SYS?.prefetchOuterSector) {
    window.__GAME_SECTOR_SYS.prefetchOuterSector(gate.sectorKey);
  }

  const sto = document.getElementById('sector-transition-overlay');
  if (sto) {
    const codeEl = document.getElementById('sto-code');
    const titleEl = document.getElementById('sto-title');
    const subEl = document.getElementById('sto-subtitle');
    if (entering) {
      if (codeEl) codeEl.textContent = gate.meta.code || 'SEKTOR BARU';
      if (titleEl) titleEl.textContent = gate.meta.title || 'Memasuki Wilayah Baru';
      if (subEl) subEl.textContent = `${gate.meta.sub || 'Memuat area & misi sektor...'} — file: ${gate.meta.file}`;
    } else {
      if (codeEl) codeEl.textContent = 'SIRKUIT UTAMA';
      if (titleEl) titleEl.textContent = 'Kembali ke Lingkaran Hutan';
      if (subEl) subEl.textContent = `Melepas sektor ${gate.meta.title} & kembali ke jalur utama...`;
    }
    sto.style.opacity = '0';
    sto.classList.remove('show-card');
  }
}

export function stepGapuraCutscene(dt) {
  const g = RT.gapuraCutscene;
  const gate = g.gate;
  const sto = document.getElementById('sector-transition-overlay');
  g.timer += dt;

  if (g.phase === 'cinematic-in') {
    const glideSpeed = 13.0;
    RT.car.x += g.moveDirX * glideSpeed * dt;
    RT.car.z += g.moveDirZ * glideSpeed * dt;
    const dH = wrapAngle(g.targetHeading - RT.car.heading);
    RT.car.heading += dH * Math.min(1, dt * 6.5);
    RT.car.y = computeWorldTerrainHeight(RT.car.x, RT.car.z) + 0.05;

    carGroup.position.set(RT.car.x, RT.car.y, RT.car.z);
    carGroup.rotation.set(0, RT.car.heading, 0);
    chassisTiltGroup.position.y = 0;
    chassisTiltGroup.rotation.set(0, 0, 0);

    // Side-3/4 cinematic camera watching the car pass under the Gapura arch
    const pNorm = Math.min(1, g.timer / 1.15);
    const sideX = -g.moveDirZ, sideZ = g.moveDirX;
    const camX = gate.x + sideX * (8.6 - pNorm * 1.4) + g.moveDirX * (9.2 - pNorm * 2.5);
    const camZ = gate.z + sideZ * (8.6 - pNorm * 1.4) + g.moveDirZ * (9.2 - pNorm * 2.5);
    const camY = gate.y + 3.1 + pNorm * 0.6;
    camera.position.set(camX, camY, camZ);
    camera.lookAt(RT.car.x * 0.55 + gate.x * 0.45, RT.car.y + 1.35, RT.car.z * 0.55 + gate.z * 0.45);
    skyDome.position.copy(camera.position);

    if (sto) {
      if (g.timer > 0.62) {
        const fade = Math.min(1, (g.timer - 0.62) / 0.48);
        sto.style.opacity = String(fade);
      }
      if (g.timer > 0.85) sto.classList.add('show-card');
    }

    if (g.timer >= 1.15) {
      g.phase = 'loading';
      g.timer = 0;
      if (sto) {
        sto.style.opacity = '1';
        sto.classList.add('show-card');
      }
      // Place car cleanly past the Gapura inside the target corridor & switch back to cockpit
      RT.car.x = gate.x + g.moveDirX * 11.5;
      RT.car.z = gate.z + g.moveDirZ * 11.5;
      RT.car.y = computeWorldTerrainHeight(RT.car.x, RT.car.z) + 0.05;
      RT.car.heading = g.targetHeading;
      RT.car.speed = 9.5;
      RT.car.knockVx = 0; RT.car.knockVz = 0;
      const nr = findNearestRoadAt(RT.car.x, RT.car.z, RT.car.heading);
      RT.car.curRoadFrame = nr.alignedFrame;
      RT.car.frameIdx = nr.alignedFrame.isBranch ? nr.alignedFrame.mainIdx : nr.alignedFrame.idx;

      exteriorBodyGroup.visible = false;
      cockpitGroup.visible = RT.camMode === 0;
      carGroup.position.set(RT.car.x, RT.car.y, RT.car.z);
      carGroup.rotation.set(0, RT.car.heading, 0);

      const sys = window.__GAME_SECTOR_SYS;
      if (sys) {
        const op = g.entering ? sys.loadOuterSector(gate.sectorKey) : Promise.resolve(sys.unloadActiveOuterSector());
        Promise.resolve(op).finally(() => {
          g.loadDone = true;
        });
      } else {
        g.loadDone = true;
      }
    }
    return;
  }

  if (g.phase === 'loading') {
    skyDome.position.copy(camera.position);
    if (g.loadDone && g.timer >= 0.72) {
      g.phase = 'fade-in';
      g.timer = 0;
      if (sto) sto.classList.remove('show-card');
      if (typeof updateStoryUI === 'function') updateStoryUI();
    }
    return;
  }

  if (g.phase === 'fade-in') {
    camera.rotation.order = 'YXZ';
    if (RT.camMode === 0) {
      camera.rotation.set(-0.045, RT.car.heading, 0);
      _camOffset.set(DRIVER_X, 1.15, -0.04);
    } else {
      camera.rotation.set(-0.04, RT.car.heading, 0);
      _camOffset.set(0, 1.04, -1.25);
    }
    _camOffset.applyAxisAngle(_upAxis, RT.car.heading);
    camera.position.set(RT.car.x + _camOffset.x, RT.car.y + _camOffset.y, RT.car.z + _camOffset.z);
    skyDome.position.copy(camera.position);

    const fadeOut = Math.max(0, 1 - g.timer / 0.55);
    if (sto) sto.style.opacity = String(fadeOut);
    if (g.timer >= 0.55) {
      if (sto) sto.style.opacity = '0';
      g.phase = 'idle';
      g.cooldown = 3.5;
      showToast(g.entering ? `⛩️ Memasuki ${gate.meta.title}` : '⛩️ Kembali ke Sirkuit Hutan Utama');
    }
  }
}

export function stepPhysics(dt) {
  if (RT.gapuraCutscene.cooldown > 0 && dt > 0) {
    RT.gapuraCutscene.cooldown = Math.max(0, RT.gapuraCutscene.cooldown - dt);
  }
  if (RT.gapuraCutscene.phase !== 'idle') {
    stepGapuraCutscene(dt);
    return;
  }
  if (RT.endingCutscene.active) {
    RT.endingCutscene.timer += dt;
    const pNorm = Math.min(1, RT.endingCutscene.timer / RT.endingCutscene.duration);
    scene.fog.density = 0.0034 - pNorm * 0.0020;

    carGroup.position.set(RT.car.x, RT.car.y, RT.car.z); carGroup.rotation.set(0, RT.car.heading, 0);
    chassisTiltGroup.position.y = 0; chassisTiltGroup.rotation.set(0, 0, 0);

    const lookTargetX = WARUNG_POS.x * 0.65 + RT.car.x * 0.35;
    const lookTargetZ = WARUNG_POS.z * 0.65 + RT.car.z * 0.35;
    const orbitAng = RT.car.heading + 0.55 - pNorm * 1.15;
    const camDist = 11.5 - pNorm * 2.8;
    const camY = WARUNG_POS.y + 2.6 + pNorm * 2.4;
    camera.position.set(lookTargetX - Math.sin(orbitAng) * camDist, camY, lookTargetZ - Math.cos(orbitAng) * camDist);
    camera.lookAt(lookTargetX, WARUNG_POS.y + 1.55 + pNorm * 0.7, lookTargetZ);

    const p = TIME_PRESETS[2];
    sunLight.position.set(RT.car.x + p.sunDir.x * 82, RT.car.y + Math.max(18, p.sunDir.y * 82), RT.car.z + p.sunDir.z * 82);
    sunLight.target.position.set(WARUNG_POS.x, WARUNG_POS.y, WARUNG_POS.z);
    sunLight.target.updateMatrixWorld();
    skyDome.position.copy(camera.position);

    if (rakaEndNpc && rakaEndNpc.group.visible) {
      rakaEndNpc.chest.scale.y = 1 + Math.sin(clockTime * 2.4) * 0.025;
      rakaEndNpc.head.rotation.y = Math.sin(clockTime * 1.2) * 0.14;
    }
    if (mbahChestMesh) mbahChestMesh.scale.y = 1 + Math.sin(clockTime * 2.1) * 0.025;

    const targetStep = RT.endingCutscene.timer > 8.0 ? 2 : (RT.endingCutscene.timer > 3.9 ? 1 : 0);
    if (targetStep !== RT.endingCutscene.step) {
      RT.endingCutscene.step = targetStep;
      if (RT.endingCutscene.isTrueEnd) {
        if (targetStep === 0) showSubtitle('Narator', 'Kabut gelap perlahan tersibak saat matahari pagi menembus pepohonan di depan Warung Mbah Sari...', null, 4.2);
        else if (targetStep === 1) showSubtitle('Raka', '"Kamu beneran nyusulin aku sampai ke tengah hutan ini?! Warga dusun sempat menolongku, tapi lingkaran kabut baru terbuka setelah seluruh bukti dan Buku Tetua kembali!"', null, 4.4);
        else showSubtitle('Pengemudi', '"Syukurlah kamu masih selamat, Raka. Lain kali jangan pernah nekat ambil jalan pintas selatan sendirian tengah malam lagi!"', null, 4.5);
      } else {
        if (targetStep === 0) showSubtitle('Narator', 'Fajar menyingsing di ufuk timur. Mobilmu berhenti selamat di depan Warung Mbah Sari saat kabut mulai menipis...', null, 4.2);
        else if (targetStep === 1) showSubtitle('Mbah Sari', '"Kamu berhasil keluar hidup-hidup dari lingkaran kabut, Nak. Bukti Raka ini langsung Mbah serahkan ke tim pencari desa pagi ini..."', null, 4.4);
        else showSubtitle('Pengemudi', '"Terima kasih, Mbah... Semoga mobil Raka di pegunungan pinus segera ditemukan sebelum kabut kembali turun."', null, 4.5);
      }
    }
    if (RT.endingCutscene.timer >= RT.endingCutscene.duration) {
      finishEndingCutscene();
    }
    return;
  }

  let throttleInput = 0, brakeInput = 0, handbrake = false, accel = 0, speedAbs = Math.abs(RT.car.speed), roadDistCar = 0;
  let nf = RT.car.curRoadFrame || roadFrames[RT.car.frameIdx];

  if (RT.player.onFoot) {
    RT.car.speed = 0;
    speedAbs = 0;
    stepWalkingPhysics(dt);
    RT.story.nearWarung = Math.hypot(RT.player.x - WARUNG_POS.x, RT.player.z - WARUNG_POS.z) < 16.5;
  } else {
    throttleInput = (RT.keys.KeyW || RT.keys.ArrowUp || RT.touchState.gas) ? 1 : 0;
    brakeInput = (RT.keys.KeyS || RT.keys.ArrowDown || RT.touchState.brake) ? 1 : 0;
    let steerTarget = 0;
    if (RT.keys.KeyA || RT.keys.ArrowLeft || RT.touchState.left) steerTarget -= 1;
    if (RT.keys.KeyD || RT.keys.ArrowRight || RT.touchState.right) steerTarget += 1;
    handbrake = !!(RT.keys.Space || RT.touchState.drift);

    if (RT.controlMode === 'mouse') {
      if (RT.mouseState.leftDown) throttleInput = 1;
      if (RT.mouseState.rightDown) brakeInput = 1;
      if (steerTarget === 0) {
        const raw = RT.mouseState.normX, dz = 0.06;
        if (Math.abs(raw) > dz) steerTarget = Math.sign(raw) * Math.min(1, (Math.abs(raw) - dz) / 0.72);
      }
    } else if (RT.controlMode === 'touch-analog') {
      if (RT.touchState.analogActive && dt > 0) {
        const aSmooth = Math.min(1, dt * 16);
        RT.touchState.analogX += ((RT.touchState.analogTargetX || 0) - RT.touchState.analogX) * aSmooth;
        RT.touchState.analogY += ((RT.touchState.analogTargetY || 0) - RT.touchState.analogY) * aSmooth;
      }
      if (steerTarget === 0) steerTarget = Math.max(-1, Math.min(1, RT.touchState.analogX || 0));
      const ay = RT.touchState.analogY || 0;
      if (throttleInput === 0 && ay < -0.35) throttleInput = Math.min(1, (-ay - 0.35) / 0.58);
      if (brakeInput === 0 && ay > 0.38) brakeInput = Math.min(1, (ay - 0.38) / 0.55);
    } else if (RT.controlMode === 'touch-wheel' && steerTarget === 0) {
      steerTarget = RT.touchState.wheelVal;
    } else if (RT.controlMode === 'gyro' && steerTarget === 0) {
      steerTarget = RT.touchState.gyroSteer;
    }

    if (brakeInput > 0 || handbrake) {
      if (RT.cruiseEnabled) { RT.cruiseEnabled = false; document.getElementById('btn-cruise').classList.remove('active'); }
    } else if (RT.cruiseEnabled && throttleInput === 0) {
      if (RT.car.speed < RT.cruiseTargetSpeed) throttleInput = Math.min(0.65, (RT.cruiseTargetSpeed - RT.car.speed) * 0.25);
    }

    const steerLerpRate = (RT.controlMode && RT.controlMode.startsWith('touch')) ? 7.5 : 4.8;
    RT.car.steer += (steerTarget - RT.car.steer) * Math.min(1, dt * steerLerpRate);
    if (RT.controlMode === 'mouse') steerKnob.style.left = `${50 + RT.car.steer * 44}%`;

    const nearRoad0 = findNearestRoadAt(RT.car.x, RT.car.z, RT.car.heading);
    const frame = nearRoad0.alignedFrame;
    RT.car.curRoadFrame = frame;
    RT.car.frameIdx = frame.isBranch ? frame.mainIdx : frame.idx;
    const perpDist = (RT.car.x - frame.x) * frame.rx + (RT.car.z - frame.z) * frame.rz;
    RT.car.offRoad = !nearRoad0.frame.isBridge && nearRoad0.dist > nearRoad0.frame.halfW;

    if (RT.story.mode === 'horror' && dt > 0 && Math.abs(RT.car.speed) > 1.2 && RT.story.fuel > 0) {
      RT.story.fuel = Math.max(0, RT.story.fuel - dt * (0.36 + throttleInput * 0.34));
      if (RT.story.fuel <= 22 && RT.story.fuel > 0 && !RT.story.lowFuelWarned) {
        RT.story.lowFuelWarned = true;
        RT.sound.playHorrorSting();
        if (!RT.player.inDialogue) showSubtitle('Pengemudi', '"Waduh, jarum bensinnya sudah di garis merah! Sebentar lagi mogok—harus cepat cari Pom Bensin atau Warung terdekat!"', null, 5.5);
      }
    }
    const noFuelStalled = (RT.story.mode === 'horror' && RT.story.fuel <= 0);
    const electricStalled = (RT.story.mode === 'horror' && !!RT.story.stage4CarDisabled);
    const MAX_SPEED = 46.0, MAX_REV = -12.0;
    if (electricStalled) {
      throttleInput = 0;
      brakeInput = 0;
      handbrake = true;
      RT.car.speed *= 0.72;
      if (Math.abs(RT.car.speed) < 0.08) RT.car.speed = 0;
      RT.car.shakeIntensity = Math.max(RT.car.shakeIntensity || 0, 0.012);
    } else if (noFuelStalled) {
      throttleInput = 0;
      if (!RT.story.emptyFuelWarned) {
        RT.story.emptyFuelWarned = true;
        RT.sound.playCrash(0.28);
        showSubtitle('Pengemudi', '"Sial, bensinnya benar-benar habis dan mesin mati total! Aku harus turun [E] bawa botol mencari Pom Bensin terdekat!"', null, 6.2);
      }
    }
    if (throttleInput > 0) {
      if (RT.car.speed < -0.5) accel = 28;
      else accel = 16.5 * (1 - Math.pow(Math.max(0, RT.car.speed) / MAX_SPEED, 1.6) * 0.72) * throttleInput;
    }
    if (brakeInput > 0) {
      if (RT.car.speed > 0.6) accel -= 26.0 * brakeInput;
      else accel -= 9.5 * brakeInput;
    }
    if (handbrake) accel -= Math.sign(RT.car.speed) * 18.0;

    accel -= frame.ty * 6.5 * Math.cos(RT.car.heading - frame.heading);
    const dragCoeff = RT.car.inWater ? 0.14 : (RT.car.offRoad ? 0.055 : 0.012);
    const rolling = (RT.car.inWater ? 6.8 : (RT.car.offRoad ? 4.2 : 0.85)) + (noFuelStalled || electricStalled ? 2.8 : 0);
    const drag = RT.car.speed * Math.abs(RT.car.speed) * dragCoeff + Math.sign(RT.car.speed) * rolling;
    if (throttleInput === 0 && brakeInput === 0 && Math.abs(RT.car.speed) < 0.25) RT.car.speed = 0;
    else RT.car.speed += (accel - drag) * dt;
    const capSpeed = RT.car.inWater ? 12.5 : MAX_SPEED;
    RT.car.speed = Math.max(MAX_REV, Math.min(capSpeed, RT.car.speed));

    speedAbs = Math.abs(RT.car.speed);
    const speedSteerFactor = 1 / (1 + speedAbs * 0.032);
    const driftBoost = handbrake ? 1.45 : 1.0;
    const dirSign = RT.car.speed >= -0.05 ? 1 : -1;
    const turnRate = -RT.car.steer * 1.85 * speedSteerFactor * driftBoost * Math.min(1, speedAbs / 3.5) * dirSign;
    RT.car.heading += turnRate * dt;

    RT.car.x += (-Math.sin(RT.car.heading) * RT.car.speed + RT.car.knockVx) * dt;
    RT.car.z += (-Math.cos(RT.car.heading) * RT.car.speed + RT.car.knockVz) * dt;
    const knockDecay = Math.exp(-dt * 5.2);
    RT.car.knockVx *= knockDecay;
    RT.car.knockVz *= knockDecay;
    RT.car.pitchKick *= Math.exp(-dt * 7.5);
    RT.car.shakeIntensity *= Math.exp(-dt * 8.0);
    RT.car.distMeters += Math.abs(RT.car.speed) * dt;
    if (dt > 0) RT.car.lapSeconds += dt;

  const nearRoad1 = findNearestRoadAt(RT.car.x, RT.car.z, RT.car.heading);
  nf = nearRoad1.alignedFrame;
  RT.car.curRoadFrame = nf;
  RT.car.frameIdx = nf.isBranch ? nf.mainIdx : nf.idx;
  const prevOffRoad = !!RT.car.offRoad;
  roadDistCar = nearRoad1.dist;
  RT.car.offRoad = !nearRoad1.frame.isBridge && roadDistCar > nearRoad1.frame.halfW;
  if (RT.car.offRoad !== prevOffRoad && Math.abs(RT.car.speed) > 2.8 && dt > 0) {
    RT.car.pitchKick += RT.car.offRoad ? 0.028 : -0.022;
    RT.car.shakeIntensity = Math.max(RT.car.shakeIntensity, 0.032);
  }
  const pfX2 = -Math.sin(RT.car.heading), pfZ2 = -Math.cos(RT.car.heading);
  const prX2 = Math.cos(RT.car.heading), prZ2 = -Math.sin(RT.car.heading);
  const cornerOffsets = [
    [-0.92, 2.28], [0, 2.34], [0.92, 2.28], [-0.92, -1.05], [0.92, -1.05]
  ];
  let minCarPerp = Infinity, maxCarPerp = -Infinity;
  for (let c = 0; c < cornerOffsets.length; c++) {
    const lat = cornerOffsets[c][0], fwd = cornerOffsets[c][1];
    const px = RT.car.x + prX2 * lat + pfX2 * fwd;
    const pz = RT.car.z + prZ2 * lat + pfZ2 * fwd;
    const pPerp = (px - nf.x) * nf.rx + (pz - nf.z) * nf.rz;
    if (pPerp < minCarPerp) minCarPerp = pPerp;
    if (pPerp > maxCarPerp) maxCarPerp = pPerp;
  }
  let newPerp = (RT.car.x - nf.x) * nf.rx + (RT.car.z - nf.z) * nf.rz;

  const onBridgeCorridor = nf.isBridge || (
    (roadFrames[(nf.idx + 2) % ROAD_SAMPLES]?.isBridge && !nf.isBranch) ||
    (roadFrames[(nf.idx - 2 + ROAD_SAMPLES) % ROAD_SAMPLES]?.isBridge && !nf.isBranch)
  );
  const maxCourtyardPerp = (nf.isBranch && nf.branchId === 8 && nf.u >= 0.34 && nf.u <= 0.66) ? 68.0
    : ((nf.isBranch && nf.branchId === 6 && nf.u >= 0.48 && nf.u <= 0.68) ? 54.0
    : ((nf.isBranch && nf.branchId === 3 && ((nf.u >= 0.30 && nf.u <= 0.54) || (nf.u >= 0.56 && nf.u <= 0.86))) ? 64.0 : 26.0));
  const tunCarPre = RT.tunnelSys ? RT.tunnelSys.evaluatePoint(RT.car.x, RT.car.z, RT.car.y, 1.05) : null;
  if (tunCarPre?.inTunnel) {
    RT.car.offRoad = false;
    if (tunCarPre.hitWall) {
      RT.car.x += tunCarPre.pushX;
      RT.car.z += tunCarPre.pushZ;
      if (Math.abs(RT.car.speed) > 4.5 && dt > 0) {
        RT.sound.playCrash(Math.min(0.75, Math.abs(RT.car.speed) / 16));
        RT.car.shakeIntensity = Math.max(RT.car.shakeIntensity, 0.04);
      }
      RT.car.speed *= 0.82;
    }
  } else if (onBridgeCorridor && newPerp > -7.5 && newPerp < 7.5 && RT.car.y > nf.y - 1.8) {
    const bridgeLim = 4.38;
    if (minCarPerp < -bridgeLim) {
      const pen = -bridgeLim - minCarPerp;
      RT.car.x += nf.rx * pen; RT.car.z += nf.rz * pen;
      RT.car.knockVx = 0; RT.car.knockVz = 0;
      RT.car.speed *= 0.68;
      let dH = wrapAngle(nf.heading - RT.car.heading);
      if (Math.abs(dH) > Math.PI * 0.5) dH = wrapAngle((nf.heading + Math.PI) - RT.car.heading);
      RT.car.heading = wrapAngle(RT.car.heading + dH * 0.36);
      RT.car.shakeIntensity = Math.max(RT.car.shakeIntensity, 0.032);
    } else if (maxCarPerp > bridgeLim) {
      const pen = maxCarPerp - bridgeLim;
      RT.car.x -= nf.rx * pen; RT.car.z -= nf.rz * pen;
      RT.car.knockVx = 0; RT.car.knockVz = 0;
      RT.car.speed *= 0.68;
      let dH = wrapAngle(nf.heading - RT.car.heading);
      if (Math.abs(dH) > Math.PI * 0.5) dH = wrapAngle((nf.heading + Math.PI) - RT.car.heading);
      RT.car.heading = wrapAngle(RT.car.heading + dH * 0.36);
      RT.car.shakeIntensity = Math.max(RT.car.shakeIntensity, 0.032);
    }
  } else if (nf.cliffBlend > 0.02) {
    // 5-point bounding check against inner rock wall curb so hood/windshield NEVER clip into the cliff!
    const wallEdge = -(nf.halfW + 0.12);
    if (minCarPerp < wallEdge) {
      const pen = wallEdge - minCarPerp;
      RT.car.x += nf.rx * pen;
      RT.car.z += nf.rz * pen;
      const vIntoWall = (pfX2 * RT.car.speed + RT.car.knockVx) * nf.rx + (pfZ2 * RT.car.speed + RT.car.knockVz) * nf.rz;
      if (vIntoWall < 0) {
        RT.car.knockVx -= nf.rx * vIntoWall * 1.18;
        RT.car.knockVz -= nf.rz * vIntoWall * 1.18;
        if (Math.abs(vIntoWall) > 5.5 && dt > 0) {
          RT.sound.playCrash(Math.min(0.9, Math.abs(vIntoWall) / 14));
          RT.car.shakeIntensity = Math.max(RT.car.shakeIntensity, Math.min(0.11, Math.abs(vIntoWall) / 80));
        }
      }
      RT.car.speed *= 0.74;
      let dH = wrapAngle(nf.heading - RT.car.heading);
      if (Math.abs(dH) > Math.PI * 0.5) {
        dH = wrapAngle((nf.heading + Math.PI) - RT.car.heading);
      }
      RT.car.heading += dH * 0.30;
      RT.car.shakeIntensity = Math.max(RT.car.shakeIntensity, 0.035);
    } else if (newPerp > 32.0) {
      RT.car.x = nf.x + nf.rx * 32.0; RT.car.z = nf.z + nf.rz * 32.0;
    }
  } else if (Math.abs(newPerp) > maxCourtyardPerp) {
    const clamped = Math.sign(newPerp) * maxCourtyardPerp;
    RT.car.x = nf.x + nf.rx * clamped; RT.car.z = nf.z + nf.rz * clamped;
    RT.car.speed *= 0.72; RT.car.heading = RT.car.heading * 0.65 + nf.heading * 0.35;
  }

  // Full-corridor roadblock collisions (blocks main road AND left/right forest shoulders until cleared)
  const resolveRoadblock = (obj, halfW, halfD, warnMsg) => {
    const f = obj.frame;
    const fdx = RT.car.x - obj.x, fdz = RT.car.z - obj.z;
    const longDist = fdx * f.tx + fdz * f.tz;
    const latDist = fdx * f.rx + fdz * f.rz;
    if (Math.abs(longDist) < halfD && Math.abs(latDist) < halfW) {
      const pushSign = longDist >= 0 ? 1 : -1;
      const pushAmt = (halfD - Math.abs(longDist)) * pushSign;
      RT.car.x += f.tx * pushAmt;
      RT.car.z += f.tz * pushAmt;
      if (Math.abs(RT.car.speed) > 3.5 && dt > 0) {
        RT.sound.playCrash(Math.min(0.7, Math.abs(RT.car.speed) / 18));
        RT.car.shakeIntensity = Math.max(RT.car.shakeIntensity, 0.05);
      }
      RT.car.speed = -RT.car.speed * 0.22;
      RT.car.knockVx = 0; RT.car.knockVz = 0;
      if (treeWarnCooldown <= 0) {
        treeWarnCooldown = 3.5;
        showToast(warnMsg);
      }
    }
  };
  if (!RT.story.treeCleared && typeof fallenTreeObj !== 'undefined') {
    resolveRoadblock(fallenTreeObj, 30.0, 3.6, '🚧 Jalan & sisi hutan tertutup Pohon Tumbang! Turun (E) untuk memeriksa.');
  }
  if (!RT.story.landslideCleared && typeof landslideObj !== 'undefined') {
    resolveRoadblock(landslideObj, 26.0, 4.4, '🚧 Tebing longsor menutup jalan jurang! Turun (E) untuk memeriksa.');
  }
  updateStageBarricades();
  if (stageBarWarnCooldown > 0) stageBarWarnCooldown = Math.max(0, stageBarWarnCooldown - dt);
  const carBarRes = resolveStageBarricades(RT.car.x, RT.car.z, 1.45);
  if (carBarRes.hitBar) {
    RT.car.x = carBarRes.x;
    RT.car.z = carBarRes.z;
    if (Math.abs(RT.car.speed) > 3.0 && dt > 0) {
      RT.sound.playCrash(Math.min(0.7, Math.abs(RT.car.speed) / 18));
      RT.car.shakeIntensity = Math.max(RT.car.shakeIntensity, 0.05);
    }
    RT.car.speed = -RT.car.speed * 0.25;
    RT.car.knockVx = 0; RT.car.knockVz = 0;
    if (stageBarWarnCooldown <= 0) {
      stageBarWarnCooldown = 2.8;
      const bHit = carBarRes.hitBar;
      showToast(`🔒 Stage ${bHit.reqStage} (${bHit.title}) masih terkunci!`);
      showSubtitle('Jalur Tersegel', `"Akses ke ${bHit.title} masih diblokir palang & kabut. Selesaikan misi Stage ${RT.story.unlockedStage || 1} terlebih dahulu!"`, null, 4.5);
    }
  }
  if (treeWarnCooldown > 0) treeWarnCooldown = Math.max(0, treeWarnCooldown - dt);

  // Check solid obstacles (trees, boulders, rocks) + car-solid OBB walls (cemetery walls, gapura, houses, school)
  const bodyPts = [
    [-1.05, 0.94],
    [0.05, 0.96],
    [1.15, 0.96],
    [2.15, 0.94]
  ];
  let hitObs = false;
  let hitWallBox = false;
  const inDeepTunnelCar = !!tunCarPre?.inTunnel;
  for (let pass = 0; pass < 4; pass++) {
    for (let bp = 0; bp < bodyPts.length; bp++) {
      const fwd = bodyPts[bp][0], bodyR = bodyPts[bp][1];
      let bx = RT.car.x + pfX2 * fwd, bz = RT.car.z + pfZ2 * fwd;
      if (!inDeepTunnelCar) {
        const res = resolveCircleObstacles(bx, bz, bodyR);
        if (res.hit) {
          RT.car.x += (res.x - bx);
          RT.car.z += (res.z - bz);
          bx = res.x; bz = res.z;
          hitObs = true;
        }
      }
      const [wx, wz] = resolveWalkBoxes(bx, bz, bodyR, true, RT.car.y);
      if (wx !== bx || wz !== bz) {
        RT.car.x += (wx - bx);
        RT.car.z += (wz - bz);
        hitObs = true;
        hitWallBox = true;
      }
    }
  }
  if (hitObs) {
    if (Math.abs(RT.car.speed) > 1.8 && dt > 0) {
      for (let si = 0; si < SHACK_DAMAGE_LIST.length; si++) {
        const sh = SHACK_DAMAGE_LIST[si];
        if (sh.cooldown > 0) continue;
        let hitShack = false, hitLx = 0, hitLz = 0;
        for (let bp = 0; bp < bodyPts.length; bp++) {
          const bpx = RT.car.x + pfX2 * bodyPts[bp][0], bpz = RT.car.z + pfZ2 * bodyPts[bp][0];
          const sdx = bpx - sh.wx, sdz = bpz - sh.wz;
          const slx = sdx * sh.cos - sdz * sh.sin;
          const slz = sdx * sh.sin + sdz * sh.cos;
          if (Math.abs(slx) < sh.hx + bodyPts[bp][1] + 0.45 && Math.abs(slz) < sh.hz + bodyPts[bp][1] + 0.45) {
            hitShack = true; hitLx = slx; hitLz = slz; break;
          }
        }
        if (hitShack) {
          sh.cooldown = 0.55;
          const prevDmg = sh.damage;
          sh.damage = Math.min(1.0, sh.damage + 0.16 + Math.min(0.14, Math.abs(RT.car.speed) * 0.009));
          const pushSignX = Math.abs(hitLx) >= Math.abs(hitLz) ? -Math.sign(hitLx || 1) : -Math.sign(hitLx || 1) * 0.35;
          const pushSignZ = Math.abs(hitLz) >= Math.abs(hitLx) ? -Math.sign(hitLz || 1) : -Math.sign(hitLz || 1) * 0.35;
          sh.leanX = sh.leanX * 0.4 + pushSignZ * 0.6;
          sh.leanZ = sh.leanZ * 0.4 - pushSignX * 0.6;
          sh.yawTwist += ((hitLx >= 0 ? -1 : 1) * 0.024);
          sh.shakeTimer = 0.72;
          RT.sound.playNoiseTrap(false);
          if (prevDmg === 0) showToast('🏚️ Gubuk kayu berderit dan mulai miring reot!');
          else if (prevDmg < 0.75 && sh.damage >= 0.75) showToast('🏚️ Struktur kayu gubuk semakin reyot parah!');
        }
      }
    }
    if (Math.abs(RT.car.speed) > 5.0 && dt > 0) {
      RT.sound.playCrash(Math.min(0.85, Math.abs(RT.car.speed) / 16));
      RT.car.shakeIntensity = Math.max(RT.car.shakeIntensity, 0.055);
    }
    RT.car.speed = (hitWallBox && Math.abs(RT.car.speed) > 5.5) ? -RT.car.speed * 0.20 : RT.car.speed * 0.22;
  }
  const zCarCol = resolveZombieCarCollision(RT.car.x, RT.car.z, RT.car.heading, RT.car.speed);
  if (zCarCol.hit) {
    RT.car.shakeIntensity = Math.max(RT.car.shakeIntensity, zCarCol.rammed ? 0.08 : 0.045);
    RT.car.speed *= zCarCol.rammed ? 0.68 : 0.30;
  }
  newPerp = (RT.car.x - nf.x) * nf.rx + (RT.car.z - nf.z) * nf.rz;

  if (!nf.isBranch) {
    for (let i = 0; i < CHECKPOINTS.length; i++) {
      const cp = CHECKPOINTS[i];
      let diff = Math.abs(nf.idx - cp.frameIdx);
      if (diff > ROAD_SAMPLES * 0.5) diff = ROAD_SAMPLES - diff;
      if (diff <= 8 && Math.abs(newPerp) <= nf.halfW + 3.5 && cp.id !== RT.car.lastCheckpointId) {
        RT.car.lastCheckpointId = cp.id;
        RT.car.lastCheckpointFrameIdx = cp.frameIdx;
        RT.car.lastCheckpointLabel = cp.label;
        RT.sound.playCheckpointChime();
        showToast(`Checkpoint ${cp.id + 1}: ${cp.label}!`);
      }
    }
    if (nf.t > 0.45 && nf.t < 0.55) RT.car.passedHalf = true;
    if (RT.car.passedHalf && nf.t < 0.03) {
      RT.car.passedHalf = false;
      randomizeRoadGhosts();
      if (RT.story.mode === 'horror' && RT.story.cluesFound >= 5 && !RT.story.finished) {
        triggerEnding();
      }
    }
  }

  const zoneKeyNow = nf.isBranch ? nf.branchName : ZONES[nf.zone].name;
  if (zoneKeyNow !== RT.car.lastZoneKey) {
    RT.car.lastZoneKey = zoneKeyNow;
    RT.car.lastZoneId = nf.zone;
    RT.sound.playCheckpointChime();
    showToast(`Memasuki: ${zoneKeyNow}`);
  }

  // Trigger Sector Border Gapura Cutscene + Dynamic Sector Load/Unload
  if (!RT.player.onFoot && !RT.endingCutscene.active && RT.gapuraCutscene.cooldown <= 0 && dt > 0 && Math.abs(RT.car.speed) > 0.8 && window.__GAME_SECTOR_SYS) {
    const sys = window.__GAME_SECTOR_SYS;
    const activeSec = sys.getActiveSectorKey();
    const velSign = Math.sign(RT.car.speed);
    const mvX = pfX2 * velSign, mvZ = pfZ2 * velSign;
    for (let gi = 0; gi < sys.SECTOR_BORDER_GATES.length; gi++) {
      const gate = sys.SECTOR_BORDER_GATES[gi];
      if (Math.hypot(RT.car.x - gate.x, RT.car.z - gate.z) < (gate.triggerRadius || 6.8)) {
        const dotIn = (mvX * gate.tx + mvZ * gate.tz) * gate.inwardSign;
        if (dotIn > 0.15 && activeSec !== gate.sectorKey) {
          const STAGE_ORDER = { pasar: 1, kebun_teh: 2, kuburan: 3, gardu: 4, pabrik: 5, menara: 6, sekolah: 7 };
          const reqStage = STAGE_ORDER[gate.sectorKey] || 1;
          if (!RT.devTeleportEnabled && RT.story.mode === 'horror' && reqStage > (RT.story.unlockedStage || 1)) {
            RT.gapuraCutscene.cooldown = 2.6;
            RT.car.speed = -4.5 * Math.sign(RT.car.speed || 1);
            RT.sound.playNoiseTrap(false);
            showToast(`🔒 Stage ${reqStage} (${gate.meta.title}) masih terkunci!`);
            showSubtitle('Jalur Tersegel', `"Akses menuju ${gate.meta.title} masih diblokir kabut & rantai. Tuntaskan misi Stage ${RT.story.unlockedStage || 1} terlebih dahulu!"`, null, 4.8);
            return;
          }
          startGapuraCutscene(gate, true);
          return;
        }
        if (dotIn < -0.15 && activeSec === gate.sectorKey) {
          startGapuraCutscene(gate, false);
          return;
        }
      }
    }
  }

    RT.story.nearWarung = Math.hypot(RT.car.x - WARUNG_POS.x, RT.car.z - WARUNG_POS.z) < 15.5;
  }

  // Always keep AI traffic moving even when player is stopped or walking on foot!
  updateTrafficCars(dt);

  // Context interaction prompt ([E]) & timed subtitle / prologue queue countdown
  if (RT.subtitleTimer > 0 && dt > 0 && !RT.activeDialogueChoices) {
    RT.subtitleTimer = Math.max(0, RT.subtitleTimer - dt);
    if (RT.subtitleTimer === 0) {
      if (RT.storyQueue.length > 0 && !RT.player.inDialogue) {
        const nxt = RT.storyQueue.shift();
        showSubtitle(nxt.speaker, nxt.text, null, nxt.duration || 4.8);
      } else {
        hideSubtitle();
      }
    }
  }
  const curAction = getAvailableAction();
  const ipEl = document.getElementById('interact-prompt');
  const teEl = document.getElementById('touch-action-e');
  const ilEl = document.getElementById('interact-label');
  const lteEl = document.getElementById('lbl-touch-e');
  const subBoxEl = document.getElementById('subtitle-box');
  const subActiveMobile = RT.isMobileDevice && !!(subBoxEl && subBoxEl.classList.contains('show'));
  if (curAction && !RT.player.inDialogue) {
    if (ilEl) ilEl.textContent = curAction.label;
    if (ipEl) ipEl.classList.toggle('show', !subActiveMobile);
    if (teEl) {
      teEl.classList.toggle('show', !RT.isMobileDevice || subActiveMobile);
      if (lteEl) lteEl.textContent = curAction.type === 'enter-car' ? 'MASUK' : ((curAction.type === 'talk-mbah' || curAction.type === 'talk-npc') ? 'BICARA' : (curAction.type === 'colonial-door' ? 'PINTU' : 'AKSI'));
    }
  } else {
    if (ipEl) ipEl.classList.remove('show');
    if (teEl) teEl.classList.remove('show');
  }

  // Mbah Sari, Villagers & Campfire subtle life & head tracking (paused while knocked down)
  if (mbahChestMesh && !RT.mbahDown) mbahChestMesh.scale.y = 1 + Math.sin(clockTime * 2.1) * 0.025;
  if (mbahHeadGroup && RT.story.nearWarung && !RT.mbahDown) {
    const px = RT.player.onFoot ? RT.player.x : RT.car.x;
    const pz = RT.player.onFoot ? RT.player.z : RT.car.z;
    const dx = px - _mbahWorldPos.x, dz = pz - _mbahWorldPos.z;
    const worldLookYaw = Math.atan2(dx, dz);
    const targetLocalYaw = Math.max(-0.75, Math.min(0.75, worldLookYaw - (WARUNG_POS.heading - Math.PI / 2)));
    mbahHeadGroup.rotation.y += (targetLocalYaw - mbahHeadGroup.rotation.y) * Math.min(1, dt * 4);
  }
  {
    const px = RT.player.onFoot ? RT.player.x : RT.car.x;
    const pz = RT.player.onFoot ? RT.player.z : RT.car.z;
    for (let i = 0; i < NPCS.length; i++) {
      const n = NPCS[i];
      if (n.hitState && n.hitState !== 'idle') continue;
      n.chestMesh.scale.y = 1 + Math.sin(clockTime * 2.2 + i * 1.1) * 0.025;
      const nd = Math.hypot(px - n.x, pz - n.z);
      if (nd < 16) {
        const worldLookYaw = Math.atan2(px - n.x, pz - n.z);
        const rel = wrapAngle(worldLookYaw - n.yawBase);
        const clampYaw = Math.max(-0.85, Math.min(0.85, rel));
        n.headGroup.rotation.y += (clampYaw - n.headGroup.rotation.y) * Math.min(1, dt * 4.5);
      }
    }
    for (let i = 0; i < villageCampFires.length; i++) {
      const cf = villageCampFires[i];
      const w = 0.88 + Math.sin(clockTime * 11.0 + cf.phase) * 0.14 + Math.cos(clockTime * 17.5 + cf.phase) * 0.08;
      cf.flame.scale.set(1, w, 1);
      cf.light.intensity = 1.15 * w;
    }
  }

  // Blinking hazard lights on abandoned Raka car
  if (rakaHazardMats.length >= 3) {
    const blink = Math.sin(clockTime * 6.5) > 0.15;
    rakaHazardMats[0].color.setHex(blink ? 0xf59e0b : 0x3f2a08);
    rakaHazardMats[1].color.setHex(blink ? 0xef4444 : 0x3b0b0b);
    rakaHazardMats[2].intensity = blink ? 1.25 : 0.05;
  }

  if (dt > 0) {
    updateCombatZombies(dt, clockTime);
  }

  if (RT.story.mode === 'horror' && dt > 0) {
    if (!RT.story.finished) RT.story.totalSeconds += dt;
    // Smoothly rotate & float realistic 3D collectible models and key inside yellow aura
    if (!chainsawPickup.collected && chainsawPickup.spinGroup) {
      chainsawPickup.spinGroup.position.y = 0.40 + Math.sin(clockTime * 2.4) * 0.045;
      chainsawPickup.spinGroup.rotation.y = clockTime * 0.85;
    }
    if (!villageKeyItem.collected && villageKeyItem.spinGroup) {
      villageKeyItem.spinGroup.position.y = 0.36 + Math.sin(clockTime * 3.0) * 0.05;
      villageKeyItem.spinGroup.rotation.y = clockTime * 1.35;
    }
    for (let i = 0; i < CLUES.length; i++) {
      const cl = CLUES[i];
      if (!cl.collected && cl.spinGroup) {
        const baseHoverY = cl.spinGroup.userData?.isTallStandingItem ? 0.14 : 0.36;
        cl.spinGroup.position.y = baseHoverY + Math.sin(clockTime * 2.6 + i) * 0.045;
        cl.spinGroup.rotation.y = clockTime * 0.95 + i * 0.6;
      }
    }

    updateHunterPocong(dt);
    const zombieDanger = getZombieDangerLevel();

    // Roadside random Pocongs + Radio Static Detector
    let nearestRoadGhostDist = Infinity;
    for (let i = 0; i < GHOSTS.length; i++) {
      const gh = GHOSTS[i];
      const px = RT.player.onFoot ? RT.player.x : RT.car.x;
      const pz = RT.player.onFoot ? RT.player.z : RT.car.z;
      const gd = Math.hypot(px - gh.x, pz - gh.z);
      if (!gh.triggered && gd < nearestRoadGhostDist) nearestRoadGhostDist = gd;
      if (gd < 58) {
        gh.mesh.lookAt(px, gh.mesh.position.y, pz);
        gh.mesh.rotateZ(Math.sin(clockTime * 2.2 + i * 1.3) * 0.055);
      }
      if (!gh.triggered && gd < 52) {
        const hopWave = Math.max(0, Math.sin(clockTime * 3.6 + i * 1.7));
        gh.mesh.position.y = gh.y + Math.pow(hopWave, 4) * 0.24;
      }
      if (gd < 18 && !gh.triggered && !RT.player.onFoot && !RT.player.inMushola) {
        gh.triggered = true;
        RT.sound.playHorrorSting();
        RT.story.flickerTimer = 1.15;
        RT.story.sanity = Math.max(12, RT.story.sanity - 14);
        RT.car.shakeIntensity = Math.max(RT.car.shakeIntensity, 0.045);
        const mono = HORROR_MONOLOGUES[RT.story.ghostEncounters % HORROR_MONOLOGUES.length];
        RT.story.ghostEncounters += 1;
        if (!RT.player.inDialogue) showSubtitle('Pengemudi', `"${mono}"`, null, 5.2);
      }
      if (gh.triggered && gh.fade > 0) {
        gh.fade = Math.max(0, gh.fade - dt * (RT.player.inMushola ? 2.4 : 1.25));
        setGhostOpacity(gh, gh.fade);
        gh.mesh.position.y = gh.y - (1 - gh.fade) * 0.45;
        if (gh.fade <= 0.02) gh.mesh.visible = false;
      }
    }
    const hunterDist = hunterPocong.active ? Math.hypot(RT.player.x - hunterPocong.x, RT.player.z - hunterPocong.z) : Infinity;
    const nearestAnyGhostDist = Math.min(nearestRoadGhostDist, hunterDist);
    const ghostProx = !RT.player.inMushola && nearestAnyGhostDist < 36
      ? Math.max(zombieDanger, Math.max(0, Math.min(1, 1 - (nearestAnyGhostDist - 2.5) / 33.5)))
      : zombieDanger;

    RT.sound.setGhostWhisper?.(ghostProx);

    const staticIntensity = RT.player.inMushola ? 0 : (!RT.player.onFoot && nearestRoadGhostDist < 52 ? Math.max(0, 1 - (nearestRoadGhostDist - 16) / 36) : (hunterPocong.active && hunterPocong.state === 'chase' ? 0.65 : 0));
    RT.sound.setRadioStatic(staticIntensity);

    if (RT.story.flickerTimer > 0) {
      RT.story.flickerTimer = Math.max(0, RT.story.flickerTimer - dt);
      const flk = Math.sin(clockTime * 48) * Math.cos(clockTime * 31) > 0.1 ? 0.15 : 1.0;
      const baseI = HEADLIGHT_INTENSITIES[RT.lightsMode] || 0;
      headLightL.intensity = baseI * flk;
      headLightR.intensity = baseI * flk;
      if (RT.story.flickerTimer === 0) applyHeadlights();
    }
    const sanityThreshold = (hunterPocong.active && hunterPocong.state === 'chase') || zombieDanger > 0.35 ? 105 : 58;
    const vigFromGhost = ghostProx > 0 ? (0.12 + ghostProx * 0.66 + Math.sin(clockTime * 5.0) * (0.06 * ghostProx)) : 0;
    const vigFromSanity = RT.story.sanity < sanityThreshold ? (0.20 + (1 - Math.min(1, RT.story.sanity / 62)) * 0.46 + Math.sin(clockTime * 6.0) * 0.12) : 0;
    const vigTarget = RT.player.knockdown ? Math.max(0.68, vigFromGhost) : Math.max(vigFromGhost, vigFromSanity);
    if (vigTarget > 0.02) {
      const nextOp = String(Math.max(0, Math.min(0.88, vigTarget)).toFixed(2));
      if (_lastVigOp !== nextOp) {
        _lastVigOp = nextOp;
        const hvEl = document.getElementById('horror-vignette');
        if (hvEl) hvEl.style.opacity = nextOp;
      }
      if (RT.story.sanity < sanityThreshold || ghostProx > 0.42 || RT.player.knockdown) {
        RT.story.heartbeatTimer -= dt;
        if (RT.story.heartbeatTimer <= 0) {
          RT.story.heartbeatTimer = (hunterPocong.active && hunterPocong.state === 'chase') || ghostProx > 0.65 ? 0.62 : 1.15;
          RT.sound.playHeartbeat();
        }
      }
    } else if (_lastVigOp !== '0') {
      _lastVigOp = '0';
      const hvEl = document.getElementById('horror-vignette');
      if (hvEl) hvEl.style.opacity = '0';
    }
    if (RT.story.cluesFound >= 5 && !RT.story.finished && (RT.story.nearWarung || (nf.t < 0.04 && RT.car.passedHalf))) {
      triggerEnding();
    }
  } else {
    RT.sound.setRadioStatic(0);
    RT.sound.setGhostWhisper?.(0);
    if (_lastVigOp !== '0') {
      _lastVigOp = '0';
      const hvEl = document.getElementById('horror-vignette');
      if (hvEl) hvEl.style.opacity = '0';
    }
  }

  if (typeof mooredBoats !== 'undefined' && Array.isArray(mooredBoats)) {
    for (let bi = 0; bi < mooredBoats.length; bi++) {
      const mb = mooredBoats[bi];
      mb.mesh.position.y = mb.baseY + Math.sin(clockTime * 1.45 + mb.phase) * 0.035;
      mb.mesh.rotation.x = Math.sin(clockTime * 1.15 + mb.phase * 0.7) * 0.022;
      mb.mesh.rotation.z = Math.cos(clockTime * 1.35 + mb.phase) * 0.028;
    }
  }

  if (!RT.player.onFoot) {
    // Sample visual road, shoulder ribbon (inY +0.015..outY -0.42) & terrain height identically under all 4 wheels
    const sampleCarGroundY = (wx: number, wz: number) => {
      const hTerr = sampleVisualTerrainSurfaceY(wx, wz, RT.car.y);
      const nq = queryNearestRoad(wx, wz);
      if (nq?.frame && !nq.frame.isBridge && !nq.frame.isSwampBridge) {
        const qf = nq.frame;
        const d = nq.dist;
        if (d <= qf.halfW) return qf.y + 0.04;
        if (d < qf.halfW + 6.4) {
          const latSign = (wx - qf.x) * qf.rx + (wz - qf.z) * qf.rz;
          if (latSign < 0 && qf.cliffBlend > 0.05) return hTerr;
          const tRib = Math.max(0, Math.min(1, (d - (qf.halfW - 0.12)) / 6.52));
          const ribY = (qf.y + 0.015) * (1 - tRib) + (qf.y - 0.42) * tRib;
          return Math.max(hTerr, ribY);
        }
      }
      return hTerr;
    };

    const pfXCar = -Math.sin(RT.car.heading), pfZCar = -Math.cos(RT.car.heading);
    const prXCar = Math.cos(RT.car.heading), prZCar = -Math.sin(RT.car.heading);
    const terrainCenter = sampleCarGroundY(RT.car.x, RT.car.z);
    let terrainAtCar = terrainCenter;
    let slopePitch = 0;
    let slopeRoll = 0;
    if (RT.car.offRoad) {
      const wFL = sampleCarGroundY(RT.car.x - prXCar * 0.88 + pfXCar * 1.32, RT.car.z - prZCar * 0.88 + pfZCar * 1.32);
      const wFR = sampleCarGroundY(RT.car.x + prXCar * 0.88 + pfXCar * 1.32, RT.car.z + prZCar * 0.88 + pfZCar * 1.32);
      const wRL = sampleCarGroundY(RT.car.x - prXCar * 0.88 - pfXCar * 1.32, RT.car.z - prZCar * 0.88 - pfZCar * 1.32);
      const wRR = sampleCarGroundY(RT.car.x + prXCar * 0.88 - pfXCar * 1.32, RT.car.z + prZCar * 0.88 - pfZCar * 1.32);
      const avg4 = (wFL + wFR + wRL + wRR) * 0.25;
      terrainAtCar = Math.max(avg4, terrainCenter - 0.08);
      const frontAvg = (wFL + wFR) * 0.5;
      const rearAvg = (wRL + wRR) * 0.5;
      const leftAvg = (wFL + wRL) * 0.5;
      const rightAvg = (wFR + wRR) * 0.5;
      slopePitch = Math.max(-0.42, Math.min(0.42, Math.atan2(frontAvg - rearAvg, 2.64)));
      slopeRoll = Math.max(-0.42, Math.min(0.42, Math.atan2(rightAvg - leftAvg, 1.76)));
    }
    const rawTerrCenter = computeWorldTerrainHeight(RT.car.x, RT.car.z);

    // Shallow water fording (car visibly wades & drives into water first!) vs Deep Water delayed red-flash respawn
    const lakeDistNow = Math.hypot((RT.car.x - LAKE_CENTER_X) / 1.25, RT.car.z - LAKE_CENTER_Z);
    const swampDistNow = Math.hypot((RT.car.x - SWAMP_CENTER_X) / 1.45, RT.car.z - SWAMP_CENTER_Z);
    const ridingBridgeDeck = nf.isBridge && roadDistCar < 5.1 && RT.car.y >= nf.y - 1.2;
    const nearLakeWater = !ridingBridgeDeck && lakeDistNow < 134 && rawTerrCenter < LAKE_WATER_Y + 0.35;
    const nearSwampWater = !ridingBridgeDeck && !nf.isSwampBridge && swampDistNow < 162 && rawTerrCenter < SWAMP_WATER_Y + 0.35;
    const waterSurface = nearLakeWater ? LAKE_WATER_Y : SWAMP_WATER_Y;
    const waterDepth = nearLakeWater ? Math.max(0, LAKE_WATER_Y - rawTerrCenter) : (nearSwampWater ? Math.max(0, SWAMP_WATER_Y - rawTerrCenter) : 0);
    const prevInWater = !!RT.car.inWater;
    RT.car.inWater = (nearLakeWater || nearSwampWater) && waterDepth > 0.05;

    const inDeepCenter = RT.car.inWater && ((nearLakeWater && lakeDistNow < 76) || (nearSwampWater && swampDistNow < 70));
    if (inDeepCenter && dt > 0) {
      if ((RT.car.deepWaterTimer || 0) === 0) {
        showToast('🌊 Air semakin dalam! Segera berbalik atau mobil akan tenggelam!');
      }
      RT.car.deepWaterTimer = (RT.car.deepWaterTimer || 0) + dt;
    } else {
      RT.car.deepWaterTimer = Math.max(0, (RT.car.deepWaterTimer || 0) - dt * 1.8);
    }

    const deepSinkProgress = Math.min(1, (RT.car.deepWaterTimer || 0) / 3.0);
    const wadeSink = RT.car.inWater ? Math.min(0.46, waterDepth * 0.22) + deepSinkProgress * 0.80 : 0;
    const tunFloorEval = RT.tunnelSys ? RT.tunnelSys.evaluatePoint(RT.car.x, RT.car.z, RT.car.y, 0.95) : null;
    if (tunFloorEval?.inTunnel) RT.car.offRoad = false;
    const waterFloorY = tunFloorEval?.inTunnel
      ? tunFloorEval.floorY + 0.04
      : (RT.car.inWater ? Math.max(rawTerrCenter + 0.06, waterSurface - wadeSink) : (RT.car.offRoad ? terrainAtCar : nf.y + 0.03));
    if (tunFloorEval?.inTunnel) {
      RT.car.y = waterFloorY;
    } else {
      RT.car.y += (waterFloorY - RT.car.y) * Math.min(1, dt * 14);
    }

    if (RT.car.inWater && !prevInWater && !inDeepCenter) {
      showToast('🌊 Mobil masuk air dangkal — tetap bisa melaju, jangan terlalu ke tengah!');
    }

    if (dt > 0) {
      const overLakeOrSwamp = nearLakeWater || nearSwampWater || lakeDistNow < 134 || swampDistNow < 162;
      const inSafeExploreZone = isNearExploreZone(RT.car.x, RT.car.z) || (nf.isBranch && nf.branchId === 3);
      if (!tunFloorEval?.inTunnel && !nf.isBranch && !inSafeExploreZone && RT.car.offRoad && !overLakeOrSwamp && ((nf.cliffBlend > 0.15 && RT.car.y < nf.y - 4.8) || RT.car.y < nf.y - 10.5)) {
        triggerFailRespawn('Terjatuh ke jurang!', false);
        nf = roadFrames[RT.car.frameIdx];
      } else if (RT.car.inWater && RT.car.deepWaterTimer >= 3.0) {
        RT.car.inWater = false;
        RT.car.deepWaterTimer = 0;
        triggerFailRespawn('Mobil tenggelam ke perairan dalam!', true);
        nf = roadFrames[RT.car.frameIdx];
      }
    }
    const isBumpyVerge = RT.car.offRoad && !RT.car.inWater;
    const bumpWave = isBumpyVerge
      ? (Math.sin(RT.car.x * 1.45 + RT.car.z * 0.95) * 0.55 + Math.cos(RT.car.z * 2.15 - RT.car.x * 0.85) * 0.45) * Math.min(1, speedAbs / 6.5)
      : 0;
    const baseSlopePitch = RT.car.offRoad ? slopePitch : (tunFloorEval?.inTunnel ? tunFloorEval.frame.ty * 0.85 : nf.ty * 0.9);
    const targetPitch = (accel * 0.0022) + baseSlopePitch + RT.car.pitchKick + bumpWave * 0.022;
    const targetRoll = (RT.car.offRoad ? slopeRoll : 0) + RT.car.steer * Math.min(1, speedAbs / 18) * 0.05 + (isBumpyVerge ? Math.sin(RT.car.vibPhase * 0.65) * 0.024 * Math.min(1, speedAbs / 8) : 0);
    RT.car.pitch += (targetPitch - RT.car.pitch) * Math.min(1, dt * 8);
    RT.car.roll += (targetRoll - RT.car.roll) * Math.min(1, dt * 9);
    RT.car.vibPhase += dt * (12 + speedAbs * (isBumpyVerge ? 3.2 : 2.4));
    const vibY = Math.sin(RT.car.vibPhase) * ((isBumpyVerge ? 0.046 : 0.002) * Math.min(1, speedAbs / 10)) + bumpWave * 0.032;
    if (isBumpyVerge && speedAbs > 4.5 && dt > 0) {
      RT.car.heading += Math.sin(RT.car.vibPhase * 0.35) * 0.025 * dt;
    }
    const shakeX = (Math.random() - 0.5) * RT.car.shakeIntensity;
    const shakeY = (Math.random() - 0.5) * RT.car.shakeIntensity;

    carGroup.position.set(RT.car.x, RT.car.y, RT.car.z); carGroup.rotation.set(0, RT.car.heading, 0);
    chassisTiltGroup.position.y = vibY; chassisTiltGroup.rotation.set(RT.car.pitch, 0, RT.car.roll);
    steeringWheelGroup.rotation.z = -RT.car.steer * 2.35;

    if (!RT.mouseState.draggingLook) {
      RT.mouseState.lookYaw += (0 - RT.mouseState.lookYaw) * Math.min(1, dt * 3.5);
      RT.mouseState.lookPitch += (0 - RT.mouseState.lookPitch) * Math.min(1, dt * 3.5);
    }

    camera.rotation.order = 'YXZ';
    if (RT.camMode === 0) {
      const autoLookTurn = -RT.car.steer * 0.14 * Math.min(1, speedAbs / 20);
      camera.rotation.set(RT.car.pitch * 0.88 + RT.mouseState.lookPitch - 0.055, RT.car.heading + autoLookTurn + RT.mouseState.lookYaw, RT.car.roll * 0.45);
      _camOffset.set(DRIVER_X + shakeX, 1.24 + vibY * 0.5 + shakeY, -0.04);
    } else {
      camera.rotation.set(RT.car.pitch * 0.5 - 0.04, RT.car.heading + RT.mouseState.lookYaw, RT.car.roll * 0.3);
      _camOffset.set(shakeX, 1.04 + shakeY, -1.25);
    }
    _camOffset.applyAxisAngle(_upAxis, RT.car.heading);
    camera.position.set(RT.car.x + _camOffset.x, RT.car.y + _camOffset.y, RT.car.z + _camOffset.z);

    const targetFov = 60 + Math.min(13, speedAbs * 0.28);
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix();
    }
  }

  const focusObj = RT.player.onFoot ? RT.player : RT.car;
  const sunDir = skyUniforms.sunDir.value;
  const snapX = Math.round(focusObj.x * 0.5) * 2;
  const snapZ = Math.round(focusObj.z * 0.5) * 2;
  sunLight.position.set(snapX + sunDir.x * 82, focusObj.y + Math.max(24, sunDir.y * 82), snapZ + sunDir.z * 82);
  sunLight.target.position.set(snapX, focusObj.y, snapZ);
  sunLight.target.updateMatrixWorld();
  skyDome.position.copy(camera.position);

  waterNormal1.offset.x = clockTime * 0.018;
  waterNormal1.offset.y = clockTime * 0.012;

  // Smooth Water Ripples / Wake Waves & Visible Splash Droplet Spray around wading car or wading player
  const footWading = RT.player.onFoot && RT.player.inWater;
  const carWading = RT.car.inWater && (!RT.player.onFoot || Math.hypot(RT.car.x - RT.player.x, RT.car.z - RT.player.z) < 40);
  if (carWading || footWading) {
    const srcX = footWading ? RT.player.x : RT.car.x;
    const srcZ = footWading ? RT.player.z : RT.car.z;
    const srcHead = footWading ? RT.player.yaw : RT.car.heading;
    const srcMove = footWading ? (RT.player.isWadingMoving ? 4.4 : 0.4) : Math.abs(RT.car.speed);
    const lD = Math.hypot((srcX - LAKE_CENTER_X) / 1.25, srcZ - LAKE_CENTER_Z);
    const surfY = lD < 138 ? LAKE_WATER_Y : SWAMP_WATER_Y;

    waterWakeGroup.visible = true;
    waterWakeGroup.position.set(srcX, surfY + 0.04, srcZ);
    waterWakeGroup.rotation.y = srcHead;
    const baseRad = footWading ? 0.50 : 1.55;
    const spanRad = footWading ? 1.25 : (2.6 + Math.min(2.4, srcMove * 0.22));
    for (let r = 0; r < waterWakeRings.length; r++) {
      const wr = waterWakeRings[r];
      const tRaw = (wr.phase + clockTime * (0.34 + srcMove * 0.042)) % 1;
      const tEase = 1 - Math.pow(1 - tRaw, 1.8); // Smoothly decelerating wave expansion
      const scR = baseRad + tEase * spanRad;
      wr.mesh.scale.set(footWading ? scR : scR * 0.86, scR * (footWading ? 1.0 : 1.38), 1);
      // Smooth sine bell envelope so waves fade in AND fade out gently without hard pops
      wr.mat.opacity = Math.sin(tRaw * Math.PI) * (srcMove > 0.8 ? 0.62 : 0.34);
    }
    waterWakeBow.visible = !footWading && srcMove > 1.0;
    if (waterWakeBow.visible) {
      const bScale = 1.35 + Math.sin(clockTime * 6.0) * 0.10;
      waterWakeBow.scale.set(bScale * 0.95, bScale * 1.15, 1);
      waterWakeBow.position.set(0, 0.015, -1.55);
      waterWakeBow.material.opacity = Math.min(0.60, 0.22 + srcMove * 0.05);
    }

    waterSplashPoints.visible = true;
    const activeRate = srcMove > 0.6 ? Math.min(1, 0.36 + srcMove * 0.085) : 0.0;
    const pSin = Math.sin(srcHead), pCos = Math.cos(srcHead);
    for (let i = 0; i < SPLASH_COUNT; i++) {
      const idx = i * 3;
      splashLife[i] -= dt;
      if (splashLife[i] <= 0) {
        if (Math.random() < activeRate) {
          splashLife[i] = 0.42 + Math.random() * 0.45;
          const sideSign = i % 2 === 0 ? -1 : 1;
          // Emit clearly outside car fenders & beside front bumper/headlights so splash is highly visible from POV cockpit!
          const sideX = footWading
            ? (Math.random() - 0.5) * 0.85
            : sideSign * (1.02 + Math.random() * 0.48);
          const fwdZ = footWading
            ? -0.35 + (Math.random() - 0.5) * 0.8
            : (i % 3 === 0 ? 1.35 : -(1.35 + Math.random() * 1.05));
          splashPos[idx] = srcX + sideX * pCos + fwdZ * pSin;
          splashPos[idx + 1] = surfY + 0.18;
          splashPos[idx + 2] = srcZ - sideX * pSin + fwdZ * pCos;
          const latSpread = footWading ? (Math.random() - 0.5) * 1.8 : sideSign * (1.6 + Math.random() * 1.8 + srcMove * 0.20);
          const fwdThrow = -pSin * Math.min(3.5, srcMove * 0.25);
          const fwdThrowZ = -pCos * Math.min(3.5, srcMove * 0.25);
          splashVel[idx] = latSpread * pCos + fwdThrow + (Math.random() - 0.5) * 0.9;
          splashVel[idx + 1] = (footWading ? 1.65 : 2.55) + Math.random() * (footWading ? 1.2 : Math.min(3.2, 1.0 + srcMove * 0.26));
          splashVel[idx + 2] = -latSpread * pSin + fwdThrowZ + (Math.random() - 0.5) * 0.9;
        } else {
          splashPos[idx + 1] = -999;
        }
      } else {
        splashPos[idx] += splashVel[idx] * dt;
        splashPos[idx + 1] += splashVel[idx + 1] * dt;
        splashPos[idx + 2] += splashVel[idx + 2] * dt;
        splashVel[idx + 1] -= 9.5 * dt;
        if (splashPos[idx + 1] < surfY - 0.05) {
          splashLife[i] = 0;
          splashPos[idx + 1] = -999;
        }
      }
    }
    splashGeo.attributes.position.needsUpdate = true;
  } else {
    waterWakeGroup.visible = false;
    waterSplashPoints.visible = false;
  }

  // Sector & Distance Culling + Dynamic 3 Pooled PointLights (zero shader recompiles!)
  const qMode = RT.qualityMode;
  const isLowQ = qMode === 'low';
  const isMedQ = qMode === 'medium';
  const cullDist = isLowQ ? 155 : (isMedQ ? 215 : (qMode === 'high' ? 260 : 310));
  const viewX = RT.player.onFoot ? RT.player.x : RT.car.x;
  const viewZ = RT.player.onFoot ? RT.player.z : RT.car.z;

  let b0 = null, d0 = 4225, b1 = null, d1 = 4225, b2 = null, d2 = 4225;
  for (let i = 0; i < warmLightSources.length; i++) {
    const ls = warmLightSources[i];
    const dsq = (viewX - ls.x) * (viewX - ls.x) + (viewZ - ls.z) * (viewZ - ls.z);
    if (dsq < d0) { b2 = b1; d2 = d1; b1 = b0; d1 = d0; b0 = ls; d0 = dsq; }
    else if (dsq < d1) { b2 = b1; d2 = d1; b1 = ls; d1 = dsq; }
    else if (dsq < d2) { b2 = ls; d2 = dsq; }
  }
  const nearLights = [b0, b1, b2];
  for (let pi = 0; pi < 3; pi++) {
    const pl = pooledWarmLights[pi], src = nearLights[pi];
    if (src) {
      pl.position.set(src.x, src.y, src.z);
      pl.color.setHex(src.color);
      pl.distance = src.distance;
      pl.intensity = src.intensity;
    } else {
      pl.intensity = 0;
    }
  }

  const mainRefIdx = nf.isBranch ? nf.mainIdx : nf.idx;
  const curSector = Math.min(NUM_SECTORS - 1, Math.floor((mainRefIdx / ROAD_SAMPLES) * NUM_SECTORS));
  RT.lastActiveSector = curSector;
  updateSectorVisibility(viewX, viewZ, curSector);
  if (RT.tunnelSys) {
    RT.tunnelSys.updateCulling(camera.position.x, camera.position.y, camera.position.z, RT.isMobileDevice, RT.qualityMode);
  }
  for (let i = 0; i < checkpointArches.length; i++) {
    const ca = checkpointArches[i];
    ca.group.visible = Math.hypot(viewX - ca.x, viewZ - ca.z) < cullDist;
  }
  for (let i = 0; i < exploreZones.length; i++) {
    const ez = exploreZones[i];
    ez.group.visible = Math.hypot(viewX - ez.x, viewZ - ez.z) < cullDist + 165;
  }
  for (let i = 0; i < npcCampGroups.length; i++) {
    const cg = npcCampGroups[i];
    cg.group.visible = Math.hypot(viewX - cg.x, viewZ - cg.z) < cullDist + 95;
  }
  warungGroup.visible = Math.hypot(viewX - WARUNG_POS.x, viewZ - WARUNG_POS.z) < cullDist + 80;
  bridgeGroup.visible = Math.hypot(viewX - LAKE_CENTER_X, viewZ - LAKE_CENTER_Z) < cullDist + 115;
  swampGroup.visible = Math.hypot(viewX - SWAMP_CENTER_X, viewZ - SWAMP_CENTER_Z) < cullDist + 235;

  // Traffic positions & collisions already resolved above

  const viewY = RT.player.onFoot ? RT.player.y : RT.car.y;
  dustPoints.visible = !isLowQ;
  if (!isLowQ) {
    const activeDust = isMedQ ? Math.floor(DUST_COUNT * 0.55) : (qMode === 'high' ? Math.floor(DUST_COUNT * 0.80) : DUST_COUNT);
    dustGeo.setDrawRange(0, activeDust);
    const dp = dustGeo.attributes.position;
    for (let i = 0; i < activeDust; i++) {
      dp.array[i * 3] = viewX + dustSeeds[i * 3] + Math.sin(clockTime * 0.7 + i) * 0.4;
      dp.array[i * 3 + 1] = viewY + dustSeeds[i * 3 + 1] + Math.cos(clockTime * 0.9 + i) * 0.25;
      dp.array[i * 3 + 2] = viewZ + dustSeeds[i * 3 + 2];
    }
    dp.needsUpdate = true;
  }

  const indoorHideEnv = RT.player.onFoot && Math.max(RT.indoorDarkness || 0, RT.colonialIndoorDarkness || 0) > 0.35;
  fogMistPoints.visible = !indoorHideEnv && !isLowQ;
  if (fogMistPoints.visible) {
    const mp = fogMistGeo.attributes.position;
    for (let i = 0; i < MIST_COUNT; i++) {
      const mx = (((fogMistSeeds[i * 3] + clockTime * 1.4 - viewX) % 90) + 90) % 90 - 45;
      const mz = (((fogMistSeeds[i * 3 + 2] + clockTime * 0.9 - viewZ) % 90) + 90) % 90 - 45;
      mp.array[i * 3] = viewX + mx;
      mp.array[i * 3 + 1] = viewY + fogMistSeeds[i * 3 + 1] + Math.sin(clockTime * 0.45 + i) * 0.45;
      mp.array[i * 3 + 2] = viewZ + mz;
    }
    mp.needsUpdate = true;
  }

  // Update slanted forest sunbeams anchored around the car in world coordinates
  sunRayUniforms.uTime.value = clockTime;
  _sunDirNorm.copy(skyUniforms.sunDir.value).normalize();
  _sunRayQuat.setFromUnitVectors(_upAxis, _sunDirNorm);
  const showRays = (qMode === 'high' || qMode === 'ultra') && sunRayUniforms.uOpacity.value > 0.005;
  sunRayGroup.visible = showRays;
  if (showRays) {
    for (let i = 0; i < SUN_RAY_COUNT; i++) {
      const sh = sunShafts[i];
      const dx = (((sh.bx - RT.car.x) % RAY_SPAN) + RAY_SPAN) % RAY_SPAN - RAY_HALF;
      const dz = (((sh.bz - RT.car.z) % RAY_SPAN) + RAY_SPAN) % RAY_SPAN - RAY_HALF;
      if (dx * dx + dz * dz < 36) { sh.mesh.visible = false; continue; }
      const wx = RT.car.x + dx, wz = RT.car.z + dz;
      if (sh.lastGy === undefined || Math.abs(wx - sh.lastWx) > 1.5 || Math.abs(wz - sh.lastWz) > 1.5) {
        sh.lastWx = wx; sh.lastWz = wz;
        sh.lastGy = computeWorldTerrainHeight(wx, wz);
      }
      const gy = sh.lastGy;
      sh.mesh.visible = true;
      sh.mesh.position.set(
        wx + _sunDirNorm.x * sh.len * 0.42,
        gy + _sunDirNorm.y * sh.len * 0.42,
        wz + _sunDirNorm.z * sh.len * 0.42
      );
      sh.mesh.quaternion.copy(_sunRayQuat);
    }
  }

  rainLines.visible = RT.rainEnabled && !indoorHideEnv;
  if (RT.rainEnabled && !indoorHideEnv) {
    rainLines.position.set(viewX, camera.position.y - 1.2, viewZ);
    rainLines.rotation.y = RT.player.onFoot ? (RT.player.camYaw ?? RT.player.yaw) : RT.car.heading;
    rainUniforms.uOpacity.value = RT.player.inMushola ? 0.16 : (RT.rainHeavy ? 0.46 : 0.34);
    const baseRainDrops = RT.rainHeavy ? RAIN_COUNT : Math.floor(RAIN_COUNT * 0.78);
    const rainScale = isLowQ ? 0.55 : (isMedQ ? 0.80 : 1.0);
    const activeRainDrops = Math.floor(baseRainDrops * rainScale);
    rainGeo.setDrawRange(0, activeRainDrops * 2);
    const rp = rainGeo.attributes.position;
    const speedDrift = RT.player.onFoot ? 1.4 : RT.car.speed * 0.55;
    const fallRate = RT.rainHeavy ? 42 : 29;
    const streakSlantZ = (RT.rainHeavy ? 0.13 : 0.09) + Math.min(0.26, Math.abs(speedDrift) * 0.012);
    for (let i = 0; i < activeRainDrops; i++) {
      let rx = rainSeeds[i * 4], ry = rainSeeds[i * 4 + 1], rz = rainSeeds[i * 4 + 2];
      const len = rainSeeds[i * 4 + 3] * (RT.rainHeavy ? 1.38 : 1.05);
      ry -= dt * fallRate;
      rz += dt * (4.2 + speedDrift);
      rx += dt * (RT.rainHeavy ? 1.8 : 0.9);
      if (ry < -4.5) ry += 16;
      if (rz > 12) rz -= 34;
      if (rz < -22) rz += 34;
      if (rx > 17) rx -= 34;
      rainSeeds[i * 4] = rx; rainSeeds[i * 4 + 1] = ry; rainSeeds[i * 4 + 2] = rz;
      const base = i * 6;
      rp.array[base] = rx; rp.array[base + 1] = ry; rp.array[base + 2] = rz;
      rp.array[base + 3] = rx + 0.03; rp.array[base + 4] = ry + len; rp.array[base + 5] = rz - streakSlantZ;
    }
    rp.needsUpdate = true;
    if (!RT.player.onFoot) {
      const wiperSpd = RT.rainHeavy ? 7.2 : 4.4;
      const sweep = 0.04 + (Math.sin(clockTime * wiperSpd) * 0.5 + 0.5) * 1.15;
      wiperPivotL.rotation.z = sweep; wiperPivotR.rotation.z = sweep;
    }
  }

  if (blinkerMode !== 0) {
    blinkerTimer += dt;
    if (blinkerTimer > 0.38) { blinkerTimer = 0; blinkerOnPhase = !blinkerOnPhase; RT.sound.playBlinkerTick(blinkerOnPhase); }
  } else blinkerOnPhase = false;

  const kmh = speedAbs * 3.6;
  const gInfo = computeGearAndRpm(speedAbs, RT.car.speed < -0.3, throttleInput);
  RT.car.gear = gInfo.gear; RT.car.rpm += (gInfo.rpm - RT.car.rpm) * Math.min(1, dt * 6.5);

  const curZone = ZONES[nf.zone];
  const activeZoneTitle = nf.isBranch ? nf.branchName : curZone.name;
  const activeZoneColor = nf.isBranch ? '#2dd4bf' : curZone.color;
  hudSpeed.textContent = Math.round(kmh);
  hudDist.textContent = (RT.car.distMeters / 1000).toFixed(2);
  hudZone.textContent = activeZoneTitle; hudZone.style.color = activeZoneColor;
  if (hudStage) hudStage.textContent = `Stage ${RT.story.unlockedStage || 1}`;
  if (hudLap) hudLap.textContent = String(RT.car.lap);
  if (hudProgress) hudProgress.textContent = `${Math.round(nf.t * 100)}%`;
  if (hudLapTime) hudLapTime.textContent = formatTime(RT.car.lapSeconds);
  hudGear.textContent = RT.car.gear; hudRpm.textContent = Math.round(RT.car.rpm);
  if (hudIcoLights) hudIcoLights.classList.toggle('on', (RT.lightsMode || 0) > 0);
  if (hudIcoWeather) hudIcoWeather.classList.toggle('on', !!RT.rainEnabled || RT.story?.weatherMode === 'fog');
  barGas.style.height = `${throttleInput * 100}%`;
  barBrake.style.height = `${Math.max(brakeInput, handbrake ? 1 : 0) * 100}%`;

  uiTimer += dt;
  const uiStepInterval = isLowQ ? 0.22 : (isMedQ ? 0.14 : 0.075);
  if (uiTimer > uiStepInterval || dt === 0) {
    uiTimer = 0;
    uiPhase = (uiPhase + 1) % 3;
    if ((uiPhase === 0 || dt === 0) && !RT.player.onFoot) {
      drawDashboardGauges(kmh, RT.car.rpm, RT.car.gear, RT.lightsMode, blinkerMode === -1 && blinkerOnPhase, blinkerMode === 1 && blinkerOnPhase, RT.cruiseEnabled);
    }
    if ((uiPhase === 1 || dt === 0) && !RT.player.onFoot && RT.camMode === 0) {
      drawCockpitNavScreen(RT.car.x, RT.car.z, RT.car.heading, activeZoneTitle);
    }
    if (uiPhase === 2 || dt === 0) {
      if (miniCanvas && miniCanvas.offsetParent !== null) drawMiniMap();
      if (RT.story.mode === 'horror') updateStoryUI();
      for (let z = 0; z < ZONES.length; z++) document.getElementById(`zone-btn-${z}`).classList.toggle('current', z === curZone.id);
      const mStageEl = document.getElementById('map-stage-cur');
      if (mStageEl) mStageEl.textContent = `Stage ${RT.story.unlockedStage || 1}`;
      const mExpEl = document.getElementById('map-explore-time');
      if (mExpEl) mExpEl.textContent = formatTime(RT.car.lapSeconds);
      const mLapCur = document.getElementById('map-lap-cur');
      if (mLapCur) mLapCur.textContent = formatTime(RT.car.lapSeconds);
      const rTouchEl = document.getElementById('touch-right-cluster');
  if (rTouchEl) {
    rTouchEl.classList.toggle('on-foot-arc', !!(RT.isMobileDevice && RT.player.onFoot));
    rTouchEl.classList.toggle('on-drive-arc', !!(RT.isMobileDevice && !RT.player.onFoot));
  }
  const clkEl = document.getElementById('hud-clock');
      if (clkEl) {
        const totM = Math.floor(RT.story.clockMinutes) % 1440;
        const hh = String(Math.floor(totM / 60)).padStart(2, '0');
        const mm = String(totM % 60).padStart(2, '0');
        let wIcon = '🌙', wLbl = 'Malam';
        if (totM >= 1020 && totM < 1065) { wIcon = '🕔'; wLbl = 'Sore'; }
        else if (totM >= 1065 && totM < 1105) { wIcon = '🌇'; wLbl = 'Senja'; }
        else if (RT.rainEnabled && RT.rainHeavy) { wIcon = '⛈️'; wLbl = 'Hujan Deras'; }
        else if (RT.rainEnabled) { wIcon = '🌧️'; wLbl = 'Hujan Ringan'; }
        else if (RT.story.weatherMode === 'fog') { wIcon = '🌫️'; wLbl = 'Kabut'; }
        clkEl.textContent = document.body.classList.contains('is-mobile')
          ? `${wIcon} ${hh}:${mm} • ${wLbl}`
          : `${hh}:${mm} • ${wLbl}`;
      }
    }
    if (mapModal.classList.contains('open')) drawFullMap();
  }

  // Animate colonial house doors & rolling/sliding interior props cleanly
  if (typeof colonialDoors !== 'undefined') {
    for (let i = 0; i < colonialDoors.length; i++) {
      const cd = colonialDoors[i];
      const diff = (cd.targetAngle || 0) - cd.angle;
      if (Math.abs(diff) > 0.005) {
        cd.angle += diff * Math.min(1, dt * 7.5);
        cd.pivot.rotation.y = cd.angle;
        if (cd.pivot2) cd.pivot2.rotation.y = -cd.angle;
      }
    }
  }
  if (typeof colonialProps !== 'undefined' && dt > 0) {
    for (let i = 0; i < colonialProps.length; i++) {
      const p = colonialProps[i];
      if (p.pickedUp) continue;
      const moving = Math.abs(p.vx) > 0.005 || Math.abs(p.vz) > 0.005;
      const tipping = Math.abs(p.tipTarget - p.tipAngle) > 0.005 || Math.abs(p.tipSpeed) > 0.005;
      if (!moving && !tipping) continue;
      if (moving) {
        p.wx += p.vx * dt; p.wz += p.vz * dt; p.rotY += p.vRot * dt;
        const spd = Math.hypot(p.vx, p.vz);
        if (p.canRoll && p.tipAngle > 0.45) p.rollAngle += spd * dt * 2.2;
        const drag = Math.exp(-dt * (p.canRoll ? 3.2 : 6.0));
        p.vx *= drag; p.vz *= drag; p.vRot *= drag;
        const cObs = resolveCircleObstacles(p.wx, p.wz, p.halfR);
        let [rwX, rwZ] = resolveWalkBoxes(cObs.x, cObs.z, p.halfR, false, p.worldY ?? null);
        for (let oi = 0; oi < colonialProps.length; oi++) {
          if (oi === i) continue;
          const op = colonialProps[oi];
          if (op.pickedUp || Math.abs((p.worldY ?? p.baseY) - (op.worldY ?? op.baseY)) > 1.4) continue;
          const odx = rwX - op.wx, odz = rwZ - op.wz;
          const oMin = p.halfR + op.halfR;
          const od = Math.hypot(odx, odz);
          if (od < oMin && od > 1e-4) {
            rwX = op.wx + (odx / od) * oMin;
            rwZ = op.wz + (odz / od) * oMin;
          }
        }
        if (Math.hypot(rwX - p.wx, rwZ - p.wz) > 0.004) {
          p.wx = rwX; p.wz = rwZ;
          p.vx *= -0.35; p.vz *= -0.35;
        }
      }
      if (tipping) {
        p.tipSpeed += (p.tipTarget - p.tipAngle) * 28.0 * dt;
        p.tipSpeed *= Math.exp(-dt * 7.5);
        p.tipAngle += p.tipSpeed * dt;
      }
      const piv = p.mesh.children[0];
      if (piv) {
        if (p.canRoll) {
          piv.rotation.z = p.tipAngle * p.tipDir;
          piv.rotation.y = p.rollAngle;
          piv.position.y = Math.min(0.28, (p.tipAngle / (Math.PI * 0.5)) * 0.28);
        } else {
          piv.rotation.x = p.tipAngle * p.tipDir;
          piv.position.y = Math.min(0.18, Math.abs(p.tipAngle) * 0.14);
        }
      }
      const dwx = p.wx - p.startWx, dwz = p.wz - p.startWz;
      p.mesh.position.set(p.lx + dwx * p.cosR - dwz * p.sinR, p.baseY, p.lz + dwx * p.sinR + dwz * p.cosR);
      p.mesh.rotation.y = p.rotY;
    }
  }

  if (typeof SHACK_DAMAGE_LIST !== 'undefined' && SHACK_DAMAGE_LIST.length > 0 && dt > 0) {
    for (let i = 0; i < SHACK_DAMAGE_LIST.length; i++) {
      const sh = SHACK_DAMAGE_LIST[i];
      if (sh.cooldown > 0) sh.cooldown = Math.max(0, sh.cooldown - dt);
      if (sh.shakeTimer > 0) sh.shakeTimer = Math.max(0, sh.shakeTimer - dt);
      if (sh.damage <= 0 && sh.shakeTimer <= 0) continue;
      const wob = sh.shakeTimer > 0 ? Math.sin(clockTime * 34) * (sh.shakeTimer / 0.72) * 0.045 : 0;
      const targetRx = sh.origRx + sh.leanX * sh.damage * 0.24 + wob;
      const targetRz = sh.origRz + sh.leanZ * sh.damage * 0.24 + wob * 0.7;
      const targetRy = sh.origRy + sh.yawTwist;
      const targetY = sh.origY - sh.damage * 0.24;
      const kLerp = Math.min(1, dt * 10);
      sh.group.rotation.x += (targetRx - sh.group.rotation.x) * kLerp;
      sh.group.rotation.z += (targetRz - sh.group.rotation.z) * kLerp;
      sh.group.rotation.y += (targetRy - sh.group.rotation.y) * kLerp;
      sh.group.position.y += (targetY - sh.group.position.y) * kLerp;
    }
  }

  if (RT.activeSectorUpdateFn) RT.activeSectorUpdateFn(dt);
  updateDynamicAtmosphere(dt);

  const slip = Math.abs(RT.car.steer) * (handbrake ? 1.0 : Math.min(0.6, speedAbs / 40));
  const engineOff = RT.story.mode === 'horror' && (RT.story.fuel <= 0.2 || !!RT.story.stage4CarDisabled);
  const inAnyIndoorZone = RT.player.onFoot && (Math.max(RT.indoorDarkness || 0, RT.colonialIndoorDarkness || 0) > 0.14 || !!RT.player.inMushola);
  if (RT.rainEnabled) {
    RT.player.postRainCricketCooldown = 30.0;
  } else if (dt > 0 && (RT.player.postRainCricketCooldown || 0) > 0) {
    RT.player.postRainCricketCooldown = Math.max(0, RT.player.postRainCricketCooldown - dt);
  }
  if (!RT.player.onFoot) {
    RT.player.outdoorWalkTimer = 0;
    RT.player.cricketEnv = 0;
  } else if (dt > 0 && !inAnyIndoorZone && !RT.player.inDialogue) {
    RT.player.outdoorWalkTimer = Math.min(30, (RT.player.outdoorWalkTimer || 0) + dt);
  }
  const canCricketsPlay = RT.player.onFoot
    && !inAnyIndoorZone
    && !RT.rainEnabled
    && (RT.player.postRainCricketCooldown || 0) <= 0
    && (RT.player.outdoorWalkTimer || 0) > 10.0;
  if (!RT.player.onFoot || inAnyIndoorZone || RT.rainEnabled || (RT.player.postRainCricketCooldown || 0) > 0) {
    RT.player.cricketEnv = 0;
  } else if (canCricketsPlay && dt > 0) {
    const walkCap = Math.min(1, ((RT.player.outdoorWalkTimer || 0) - 10.0) / 6.0);
    RT.player.cricketEnv = Math.min(walkCap, (RT.player.cricketEnv || 0) + dt / 6.0);
  }
  const envRaw = RT.player.cricketEnv || 0;
  const cricketLevel = envRaw * envRaw * (3 - 2 * envRaw);
  RT.sound.update(RT.car.rpm, speedAbs, throttleInput, RT.car.offRoad, slip, RT.player.onFoot, engineOff, RT.rainEnabled, !!RT.rainHeavy, !!inAnyIndoorZone, cricketLevel);
}

let lowFpsAccum = 0;
let autoLowQualityApplied = false;
export let lastFullMapAnimAt = 0;
export function animate(now) {
  requestAnimationFrame(animate);
  const rawFrameMs = now - RT.lastTime;
  const dt = Math.min(0.05, rawFrameMs / 1000);
  RT.lastTime = now;
  if (RT.isPaused) {
    if (RT.docInspect && RT.docInspect.active && docModal && docModal.classList.contains('open')) {
      const zoomK = Math.min(1, Math.max(0.01, dt || 0.016) * 11);
      if (RT.docInspect.targetX !== null && RT.docInspect.targetZ !== null) {
        const dx = RT.docInspect.targetX - camera.position.x;
        const dy = (RT.docInspect.targetY ?? camera.position.y) - camera.position.y;
        const dz = RT.docInspect.targetZ - camera.position.z;
        const hDist = Math.hypot(dx, dz) || 0.01;
        const wantYaw = Math.atan2(-dx, -dz);
        const wantPitch = Math.max(-0.9, Math.min(0.6, Math.atan2(dy, hDist)));
        RT.player.camYaw = (RT.player.camYaw ?? RT.player.yaw) + wrapAngle(wantYaw - (RT.player.camYaw ?? RT.player.yaw)) * zoomK;
        RT.player.camPitch = (RT.player.camPitch ?? RT.player.pitch) + (wantPitch - (RT.player.camPitch ?? RT.player.pitch)) * zoomK;
        camera.rotation.order = 'YXZ';
        camera.rotation.set(RT.player.camPitch, RT.player.camYaw, 0);
      }
      if (Math.abs(camera.fov - 34) > 0.1) {
        camera.fov += (34 - camera.fov) * zoomK;
        camera.updateProjectionMatrix();
      }
      renderer.render(scene, camera);
      return;
    }
    if (RT.needsPausedRender) {
      RT.needsPausedRender = false;
      try { stepPhysics(0); renderer.render(scene, camera); } catch (_) {}
    }
    if (mapModal.classList.contains('open') && now - lastFullMapAnimAt > 33) {
      lastFullMapAnimAt = now;
      drawFullMap();
    }
    return;
  }
  clockTime += dt;
  if (!RT.manualQualityChosen && !autoLowQualityApplied && RT.qualityMode !== 'low' && rawFrameMs > 34 && rawFrameMs < 250) {
    lowFpsAccum += dt;
    if (lowFpsAccum >= 1.8) {
      lowFpsAccum = 0;
      const nextDown: QualityMode = RT.qualityMode === 'ultra' ? 'high' : (RT.qualityMode === 'high' ? 'medium' : 'low');
      if (nextDown === 'low') autoLowQualityApplied = true;
      applyQualityMode(nextDown, false);
      syncModeModalUI();
      showToast(`⚡ FPS rendah terdeteksi — turun otomatis ke ${QUALITY_LABELS[nextDown]}`);
    }
  } else {
    lowFpsAccum = Math.max(0, lowFpsAccum - dt * 1.5);
  }
  try {
    stepPhysics(dt);
    renderer.render(scene, camera);
  } catch (err) {
    showFatalError('Render error di browser HP: ' + (err && err.message ? err.message : err));
  }
}

export function onViewportResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  const dprCap = RT.qualityMode === 'low' ? 0.75 : 1.0;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
  renderer.setSize(window.innerWidth, window.innerHeight);
  RT.needsPausedRender = true;
  checkOrientationHint();
}
window.addEventListener('resize', onViewportResize);
window.addEventListener('orientationchange', () => setTimeout(onViewportResize, 180));

canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  showToast('Konteks grafis 3D sempat jeda—memulihkan tampilan...');
}, false);
canvas.addEventListener('webglcontextrestored', () => {
  RT.needsPausedRender = true;
}, false);

export function initPhysicsAndLoop() {
RT.hooks.syncModeModalUI = syncModeModalUI;
RT.hooks.startOrResumeGame = startOrResumeGame;
RT.hooks.placeCarAtFrame = placeCarAtFrame;
RT.hooks.teleportToRoadFrame = teleportToRoadFrame;
RT.hooks.teleportToRouteT = teleportToRouteT;
RT.hooks.formatTime = formatTime;
RT.hooks.updateDynamicAtmosphere = updateDynamicAtmosphere;
RT.hooks.showToast = showToast;
RT.hooks.stepPhysics = stepPhysics;
RT.hooks.triggerShockStunAt = stunZombiesInRadius;
RT.hooks.clearActiveZombies = clearCombatZombies;
// Defer multi-sector shader precompile asynchronously so #overlay opens immediately after intro
let precompileIdx = 0;
try {
  const activeSector = 0;
  if (sectors[activeSector]) sectors[activeSector].visible = true;
  renderer.compile(scene, camera);
  RT.lastActiveSector = activeSector;
} catch (_) {}

const scheduleWarmSector = () => {
  if (!RT.isPaused || precompileIdx >= TOTAL_SECTORS) return;
  const s = precompileIdx++;
  try {
    if (sectors[s] && !sectors[s].visible) {
      sectors[s].visible = true;
      renderer.compile(scene, camera);
      sectors[s].visible = false;
    }
  } catch (_) {}
  if (RT.isPaused && precompileIdx < TOTAL_SECTORS) setTimeout(scheduleWarmSector, 24);
};
setTimeout(scheduleWarmSector, 120);

drawDashboardGauges(0, 850, 'N', RT.lightsMode, false, false, false);
drawCockpitNavScreen(RT.car.x, RT.car.z, RT.car.heading, ZONES[0].name);
drawMiniMap();
requestAnimationFrame(animate);

}
