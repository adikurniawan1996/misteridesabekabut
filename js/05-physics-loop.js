'use strict';

// =========================================================================
// 8. INPUT HANDLING & PHYSICS LOOP (DESKTOP + MOBILE TOUCH / GYRO)
// =========================================================================
const keys = Object.create(null);
let controlMode = isMobileDevice ? 'touch-btn' : 'keyboard', camMode = 0, gameStarted = false, isPaused = true;
let cruiseEnabled = false, cruiseTargetSpeed = 18, blinkerMode = 0, blinkerTimer = 0, blinkerOnPhase = false;

const mouseState = { normX: 0, leftDown: false, rightDown: false, draggingLook: false, lastX: 0, lastY: 0, lookYaw: 0, lookPitch: 0 };
const touchState = { left: false, right: false, gas: false, brake: false, drift: false, sprint: false, wheelVal: 0, wheelActive: false, gyroSteer: 0, gyroEnabled: false, lookPointerId: null };
const sound = new SoundEngine();

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.remove('show'), 2200);
}

function syncModeModalUI() {
  document.querySelectorAll('#mode-story-tiles .mode-tile').forEach((el) => {
    el.classList.toggle('active', el.dataset.story === story.mode);
  });
  document.querySelectorAll('#mode-drive-tiles .mode-tile').forEach((el) => {
    el.classList.toggle('active', el.dataset.ctrl === controlMode);
  });
  document.querySelectorAll('#mode-time-tiles .mode-tile').forEach((el) => {
    el.classList.toggle('active', Number(el.dataset.time) === timeIdx);
  });
  document.getElementById('tile-rain').classList.toggle('active', rainEnabled);
  document.getElementById('tile-rain-val').textContent = rainEnabled ? 'Aktif' : 'Mati';
  document.getElementById('tile-lights').classList.toggle('active', lightsMode > 0);
  document.getElementById('tile-lights-val').textContent = ['Mati', 'Dekat', 'Jauh'][lightsMode];
  document.getElementById('tile-cam').classList.toggle('active', camMode === 1);
  document.getElementById('tile-cam-val').textContent = camMode === 0 ? 'Kokpit POV' : 'Kap Mesin';
  document.getElementById('tile-cruise').classList.toggle('active', cruiseEnabled);
  document.getElementById('tile-cruise-val').textContent = cruiseEnabled ? `${Math.round(cruiseTargetSpeed * 3.6)} km/j` : 'Mati';
  document.getElementById('tile-audio').classList.toggle('active', sound.enabled);
  document.getElementById('tile-audio-val').textContent = sound.enabled ? 'Aktif' : 'Mati';
  const tq = document.getElementById('tile-quality');
  if (tq) {
    tq.classList.toggle('active', qualityMode === 'low');
    document.getElementById('tile-quality-val').textContent = qualityMode === 'low' ? 'Ringan (FPS)' : 'Standar';
  }
}

async function enableGyroIfNeeded() {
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
  touchState.gyroEnabled = true;
}

function setControlMode(mode) {
  controlMode = mode;
  const isMouse = mode === 'mouse';
  const isTouchMode = mode === 'touch-btn' || mode === 'touch-wheel' || mode === 'gyro';
  const labels = {
    'touch-btn': 'Mode: Tombol Sentuh',
    'touch-wheel': 'Mode: Setir Geser',
    'gyro': 'Mode: Gyro HP',
    'keyboard': 'Mode: Keyboard + Look',
    'mouse': 'Mode: Stir Mouse'
  };
  document.getElementById('lbl-control-mode').textContent = labels[mode] || 'Mode';
  document.getElementById('btn-control-mode').classList.toggle('active', isMouse || isTouchMode);
  document.getElementById('mouse-steer-bar').classList.toggle('visible', isMouse);
  document.getElementById('hud-controls-hint').style.display = (isMouse || isTouchMode || isMobileDevice) ? 'none' : 'block';

  document.getElementById('touch-controls').classList.toggle('active', isTouchMode);
  syncTouchLayoutForFoot();

  ['opt-touch-btn', 'opt-touch-wheel', 'opt-keyboard', 'opt-mouse'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('selected', el.dataset.mode === mode);
  });
  touchState.left = false; touchState.right = false; touchState.gas = false;
  touchState.brake = false; touchState.drift = false; touchState.wheelVal = 0; touchState.wheelActive = false;
  const knob = document.getElementById('touch-wheel-knob');
  if (knob) knob.style.left = '50%';
  mouseState.lookYaw = 0; mouseState.lookPitch = 0;
  if (mode === 'gyro') enableGyroIfNeeded();
  syncModeModalUI();
}

let needsPausedRender = true;
function startOrResumeGame() {
  gameStarted = true;
  document.getElementById('overlay').classList.add('hidden');
  mapModal.classList.remove('open');
  modeModal.classList.remove('open');
  updatePauseState();
  needsPausedRender = true;
  lastTime = performance.now();
  document.getElementById('btn-start').textContent = 'Lanjutkan Perjalanan';
  sound.init();
  if (isMobileDevice) setTimeout(() => { requestLandscapeFullscreen(); }, 60);
  checkOrientationHint();
  if (story.mode === 'horror' && !story.prologuePlayed) startHorrorPrologue();
}

function openMenu() {
  mouseState.leftDown = false; mouseState.rightDown = false;
  mapModal.classList.remove('open');
  modeModal.classList.remove('open');
  document.getElementById('overlay').classList.remove('hidden');
  updatePauseState();
  checkOrientationHint();
}

window.addEventListener('keydown', (e) => {
  const code = e.code; keys[code] = true;
  if (code === 'F9' || ((e.ctrlKey || e.metaKey) && e.shiftKey && code === 'KeyD')) {
    e.preventDefault();
    setDevTeleportEnabled(!devTeleportEnabled);
    showToast(devTeleportEnabled ? '🛠️ Mode Developer Aktif: Teleport peta dibuka' : '🔒 Mode Developer Mati: Teleport peta dikunci');
    return;
  }
  if (endingCutscene.active && (code === 'KeyE' || code === 'Space' || code === 'Escape')) {
    e.preventDefault(); finishEndingCutscene(); return;
  }
  if (code === 'Tab') { e.preventDefault(); if (gameStarted) toggleFullMap(); return; }
  if (code === 'Escape') {
    if (player.inDialogue) { closeWarungDialogue(); return; }
    if (modeModal.classList.contains('open')) { toggleModeModal(false); return; }
    if (mapModal.classList.contains('open')) { toggleFullMap(false); return; }
    if (!gameStarted) return;
    if (isPaused) startOrResumeGame(); else openMenu();
    return;
  }
  if (isPaused && !mapModal.classList.contains('open') && !modeModal.classList.contains('open') && (code === 'Enter' || code === 'Space')) {
    e.preventDefault(); startOrResumeGame(); return;
  }
  if (player.inDialogue && activeDialogueChoices) {
    if (code === 'Digit1' && activeDialogueChoices[0]) { e.preventDefault(); activeDialogueChoices[0].onSelect(); return; }
    if (code === 'Digit2' && activeDialogueChoices[1]) { e.preventDefault(); activeDialogueChoices[1].onSelect(); return; }
    if (code === 'Digit3' && activeDialogueChoices[2]) { e.preventDefault(); activeDialogueChoices[2].onSelect(); return; }
    if (code === 'Digit4' && activeDialogueChoices[3]) { e.preventDefault(); activeDialogueChoices[3].onSelect(); return; }
  }
  if (code === 'Space') e.preventDefault();
  if (code === 'KeyM') {
    setControlMode(controlMode === 'keyboard' ? 'mouse' : 'keyboard');
    showToast(controlMode === 'mouse' ? 'Mode Stir Mouse Aktif' : 'Mode Keyboard + Mouse Look Aktif');
  } else if (code === 'KeyL') {
    if (player.onFoot) {
      player.flashlightOn = !player.flashlightOn;
      syncTouchLayoutForFoot();
      showToast(player.flashlightOn ? 'Senter Saku: Nyala' : 'Senter Saku: Mati (Lebih Aman)');
    } else {
      lightsMode = (lightsMode + 1) % 3; applyLightsAndToast();
    }
  } else if (code === 'KeyT') {
    if (!devTeleportEnabled) return;
    devManualTimeOverride = true;
    applyTimePreset(timeIdx + 1); showToast('Waktu (Dev): ' + TIME_PRESETS[timeIdx].name);
  } else if (code === 'KeyH') {
    setRain(!rainEnabled); showToast(rainEnabled ? 'Hujan & Wiper Aktif' : 'Cuaca Cerah');
  } else if (code === 'KeyC') {
    if (player.onFoot) {
      player.crouching = !player.crouching;
      syncTouchLayoutForFoot();
    } else {
      camMode = (camMode + 1) % 2; cockpitGroup.visible = camMode === 0;
      document.getElementById('btn-cam').innerHTML = (camMode === 0 ? 'Kokpit' : 'Kap Mesin') + ' <span class="kbd">C</span>';
      showToast(camMode === 0 ? 'Kamera Kokpit POV' : 'Kamera Kap Mesin');
    }
  } else if (code === 'KeyV') {
    sound.setEnabled(!sound.enabled);
    document.getElementById('btn-audio').classList.toggle('active', sound.enabled);
    document.getElementById('btn-audio').innerHTML = (sound.enabled ? 'Suara: On' : 'Suara: Off') + ' <span class="kbd">V</span>';
  } else if (code === 'KeyG') {
    if (!player.onFoot) {
      cruiseEnabled = !cruiseEnabled; if (cruiseEnabled) cruiseTargetSpeed = Math.max(12, car.speed);
      document.getElementById('btn-cruise').classList.toggle('active', cruiseEnabled);
      showToast(cruiseEnabled ? `Cruise Control: ${Math.round(cruiseTargetSpeed * 3.6)} km/j` : 'Cruise Control Mati');
    }
  } else if (code === 'KeyQ') { blinkerMode = blinkerMode === -1 ? 0 : -1; blinkerTimer = 0; blinkerOnPhase = true; }
  else if (code === 'KeyE') {
    const act = getAvailableAction();
    if (act) { e.preventDefault(); executeAction(act); }
    else if (!player.onFoot) { blinkerMode = blinkerMode === 1 ? 0 : 1; blinkerTimer = 0; blinkerOnPhase = true; }
  }
  else if (code === 'KeyF') {
    sound.init();
    sound.playHorn();
  }
  else if (code === 'KeyR') {
    if (player.onFoot) enterCarFromFoot();
    resetCarToRoad();
  }
});

function applyLightsAndToast() {
  applyHeadlights();
  showToast('Lampu Depan: ' + ['Mati', 'Dekat', 'Jauh'][lightsMode]);
}

window.addEventListener('keyup', (e) => { keys[e.code] = false; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('mousedown', (e) => {
  if (isPaused) return;
  sound.init();
  if (!player.onFoot) {
    if (e.button === 0) mouseState.leftDown = true;
    if (e.button === 2) mouseState.rightDown = true;
  }
  if (controlMode === 'keyboard' || player.onFoot) { mouseState.draggingLook = true; mouseState.lastX = e.clientX; mouseState.lastY = e.clientY; }
});
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) mouseState.leftDown = false;
  if (e.button === 2) mouseState.rightDown = false;
  mouseState.draggingLook = false;
});
window.addEventListener('mousemove', (e) => {
  mouseState.normX = (e.clientX / window.innerWidth) * 2 - 1;
  if (!isPaused && mouseState.draggingLook) {
    const dx = e.clientX - mouseState.lastX, dy = e.clientY - mouseState.lastY;
    mouseState.lastX = e.clientX; mouseState.lastY = e.clientY;
    if (player.onFoot && !player.inDialogue) {
      player.yaw -= dx * 0.0052;
      player.pitch = Math.max(-0.65, Math.min(0.65, player.pitch - dy * 0.0042));
    } else if (controlMode === 'keyboard') {
      mouseState.lookYaw = Math.max(-1.05, Math.min(1.05, mouseState.lookYaw - dx * 0.0045));
      mouseState.lookPitch = Math.max(-0.35, Math.min(0.45, mouseState.lookPitch - dy * 0.0035));
    }
  }
});

document.getElementById('opt-touch-btn').addEventListener('click', () => setControlMode('touch-btn'));
document.getElementById('opt-touch-wheel').addEventListener('click', () => setControlMode('touch-wheel'));
document.getElementById('opt-keyboard').addEventListener('click', () => setControlMode('keyboard'));
document.getElementById('opt-mouse').addEventListener('click', () => setControlMode('mouse'));
const startBtnEl = document.getElementById('btn-start');
let lastStartTap = 0;
const handleStartTap = (e) => {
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
document.getElementById('btn-close-mode').addEventListener('click', () => toggleModeModal(false));
document.getElementById('minimap-header').addEventListener('click', (e) => { e.stopPropagation(); toggleFullMap(true); });
document.getElementById('btn-close-map').addEventListener('click', () => toggleFullMap(false));
document.getElementById('btn-control-mode').addEventListener('click', () => {
  const order = ['keyboard', 'mouse', 'touch-btn', 'touch-wheel'];
  const next = order[(order.indexOf(controlMode) + 1) % order.length];
  setControlMode(next);
});
document.getElementById('btn-time').addEventListener('click', () => {
  if (!devTeleportEnabled) return;
  devManualTimeOverride = true;
  applyTimePreset(timeIdx + 1);
  syncModeModalUI();
});
document.getElementById('btn-cruise').addEventListener('click', () => {
  cruiseEnabled = !cruiseEnabled; if (cruiseEnabled) cruiseTargetSpeed = Math.max(12, car.speed);
  document.getElementById('btn-cruise').classList.toggle('active', cruiseEnabled);
  syncModeModalUI();
});
document.getElementById('btn-lights').addEventListener('click', () => { lightsMode = (lightsMode + 1) % 3; applyHeadlights(); syncModeModalUI(); });
document.getElementById('btn-rain').addEventListener('click', () => { setRain(!rainEnabled); syncModeModalUI(); });
document.getElementById('btn-cam').addEventListener('click', () => {
  camMode = (camMode + 1) % 2; cockpitGroup.visible = camMode === 0;
  document.getElementById('btn-cam').innerHTML = (camMode === 0 ? 'Kokpit' : 'Kap Mesin') + ' <span class="kbd">C</span>';
  syncModeModalUI();
});
document.getElementById('btn-audio').addEventListener('click', () => {
  sound.init(); sound.setEnabled(!sound.enabled);
  document.getElementById('btn-audio').classList.toggle('active', sound.enabled);
  document.getElementById('btn-audio').innerHTML = (sound.enabled ? 'Suara: On' : 'Suara: Off') + ' <span class="kbd">V</span>';
  syncModeModalUI();
});
document.getElementById('btn-toggle-mission').addEventListener('click', () => {
  const sh = document.getElementById('story-hud');
  const collapsed = sh.classList.toggle('collapsed');
  document.getElementById('btn-toggle-mission').textContent = collapsed ? 'Misi ▸' : 'Misi ▾';
});

// Mode Modal Tile Actions
document.querySelectorAll('#mode-story-tiles .mode-tile').forEach((el) => {
  el.addEventListener('click', () => {
    setStoryMode(el.dataset.story);
    showToast(story.mode === 'horror' ? 'Mode Cerita Horor Aktif!' : 'Mode Santai / Jelajah Bebas');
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
    if (!devTeleportEnabled) return;
    devManualTimeOverride = true;
    applyTimePreset(Number(el.dataset.time));
    syncModeModalUI();
    showToast('Waktu (Dev): ' + TIME_PRESETS[timeIdx].name);
  });
});
document.getElementById('tile-rain').addEventListener('click', () => { setRain(!rainEnabled); syncModeModalUI(); });
document.getElementById('tile-lights').addEventListener('click', () => { lightsMode = (lightsMode + 1) % 3; applyLightsAndToast(); syncModeModalUI(); });
document.getElementById('tile-cam').addEventListener('click', () => {
  camMode = (camMode + 1) % 2; cockpitGroup.visible = camMode === 0;
  document.getElementById('btn-cam').innerHTML = (camMode === 0 ? 'Kokpit' : 'Kap Mesin') + ' <span class="kbd">C</span>';
  syncModeModalUI();
});
document.getElementById('tile-cruise').addEventListener('click', () => {
  cruiseEnabled = !cruiseEnabled; if (cruiseEnabled) cruiseTargetSpeed = Math.max(12, car.speed);
  document.getElementById('btn-cruise').classList.toggle('active', cruiseEnabled);
  syncModeModalUI();
});
document.getElementById('tile-audio').addEventListener('click', () => {
  sound.init(); sound.setEnabled(!sound.enabled);
  document.getElementById('btn-audio').classList.toggle('active', sound.enabled);
  document.getElementById('btn-audio').innerHTML = (sound.enabled ? 'Suara: On' : 'Suara: Off') + ' <span class="kbd">V</span>';
  syncModeModalUI();
});
document.getElementById('tile-quality').addEventListener('click', () => {
  applyQualityMode(qualityMode === 'low' ? 'high' : 'low');
  syncModeModalUI();
  showToast(qualityMode === 'low' ? 'Grafik Ringan Aktif (FPS Tinggi)' : 'Grafik Standar Aktif');
});
document.getElementById('btn-end-replay').addEventListener('click', () => { resetHorrorCampaign(); });
document.getElementById('btn-end-free').addEventListener('click', () => {
  document.getElementById('ending-modal').classList.remove('open');
  setStoryMode('free');
  updatePauseState();
  lastTime = performance.now();
});
document.getElementById('tile-landscape').addEventListener('click', () => { requestLandscapeFullscreen(); toggleModeModal(false); });
document.getElementById('tile-horn').addEventListener('click', () => { sound.init(); sound.playHorn(); });
document.getElementById('tile-reset').addEventListener('click', () => { resetCarToRoad(); toggleModeModal(false); });
document.getElementById('interact-prompt').addEventListener('click', () => {
  const act = getAvailableAction();
  if (act) executeAction(act);
});
const touchActE = document.getElementById('touch-action-e');
if (touchActE) {
  touchActE.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    const act = getAvailableAction();
    if (act) executeAction(act);
  });
}
document.getElementById('btn-try-landscape').addEventListener('click', async () => { await requestLandscapeFullscreen(); checkOrientationHint(); });
document.getElementById('btn-dismiss-rotate').addEventListener('click', () => { rotateHintDismissed = true; checkOrientationHint(); });

// Multi-touch pointer bindings for Touch Pedals & Steering Buttons
function bindHoldButton(id, key) {
  const btn = document.getElementById(id);
  if (!btn) return;
  const onDown = (e) => {
    e.preventDefault(); e.stopPropagation();
    sound.init();
    touchState[key] = true;
    btn.classList.add('pressed');
  };
  const onUp = (e) => {
    e.preventDefault();
    touchState[key] = false;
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
bindHoldButton('touch-drift', 'drift');
bindHoldButton('touch-sprint', 'sprint');
const touchFlashBtn = document.getElementById('touch-flashlight');
if (touchFlashBtn) {
  touchFlashBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation(); sound.init();
    if (player.onFoot) { player.flashlightOn = !player.flashlightOn; syncTouchLayoutForFoot(); }
  });
}
const touchCrouchBtn = document.getElementById('touch-crouch');
if (touchCrouchBtn) {
  touchCrouchBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation(); sound.init();
    if (player.onFoot) { player.crouching = !player.crouching; syncTouchLayoutForFoot(); }
  });
}

const wheelPad = document.getElementById('touch-wheel-pad');
const wheelKnob = document.getElementById('touch-wheel-knob');
if (wheelPad) {
  const updateWheelFromPointer = (e) => {
    const rect = wheelPad.getBoundingClientRect();
    const norm = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    touchState.wheelVal = Math.max(-1, Math.min(1, norm * 1.15));
    wheelKnob.style.left = `${50 + touchState.wheelVal * 40}%`;
  };
  wheelPad.addEventListener('pointerdown', (e) => {
    e.preventDefault(); sound.init();
    touchState.wheelActive = true;
    wheelPad.setPointerCapture(e.pointerId);
    updateWheelFromPointer(e);
  });
  wheelPad.addEventListener('pointermove', (e) => { if (touchState.wheelActive) updateWheelFromPointer(e); });
  const releaseWheel = () => { touchState.wheelActive = false; touchState.wheelVal = 0; wheelKnob.style.left = '50%'; };
  wheelPad.addEventListener('pointerup', releaseWheel);
  wheelPad.addEventListener('pointercancel', releaseWheel);
}

// Touch drag on windshield canvas to look left/right on phones
canvas.addEventListener('pointerdown', (e) => {
  if (isPaused || e.pointerType !== 'touch') return;
  sound.init();
  touchState.lookPointerId = e.pointerId;
  mouseState.draggingLook = true;
  mouseState.lastX = e.clientX; mouseState.lastY = e.clientY;
});
canvas.addEventListener('pointermove', (e) => {
  if (isPaused || e.pointerType !== 'touch' || touchState.lookPointerId !== e.pointerId) return;
  const dx = e.clientX - mouseState.lastX, dy = e.clientY - mouseState.lastY;
  mouseState.lastX = e.clientX; mouseState.lastY = e.clientY;
  if (player.onFoot && !player.inDialogue) {
    player.yaw -= dx * 0.0062;
    player.pitch = Math.max(-0.65, Math.min(0.65, player.pitch - dy * 0.0048));
  } else {
    mouseState.lookYaw = Math.max(-1.05, Math.min(1.05, mouseState.lookYaw - dx * 0.0055));
    mouseState.lookPitch = Math.max(-0.35, Math.min(0.45, mouseState.lookPitch - dy * 0.0040));
  }
});
const endTouchLook = (e) => {
  if (e.pointerType === 'touch' && touchState.lookPointerId === e.pointerId) {
    touchState.lookPointerId = null; mouseState.draggingLook = false;
  }
};
canvas.addEventListener('pointerup', endTouchLook);
canvas.addEventListener('pointercancel', endTouchLook);

window.addEventListener('deviceorientation', (e) => {
  if (controlMode !== 'gyro' || e.beta === null || e.gamma === null) return;
  const angle = (screen.orientation && typeof screen.orientation.angle === 'number')
    ? screen.orientation.angle : (typeof window.orientation === 'number' ? window.orientation : 0);
  let tilt = e.gamma;
  if (angle === 90) tilt = e.beta;
  else if (angle === -90 || angle === 270) tilt = -e.beta;
  else if (angle === 180) tilt = -e.gamma;
  const dead = 4.0;
  if (Math.abs(tilt) < dead) touchState.gyroSteer = 0;
  else touchState.gyroSteer = Math.sign(tilt) * Math.min(1, (Math.abs(tilt) - dead) / 28);
});

const car = {
  frameIdx: 24, curRoadFrame: roadFrames[24], x: 0, y: 0, z: 0, heading: 0, speed: 0, steer: 0, pitch: 0, roll: 0,
  knockVx: 0, knockVz: 0, pitchKick: 0, shakeIntensity: 0,
  rpm: 850, gear: 'N', distMeters: 0, offRoad: false, inWater: false, vibPhase: 0,
  lap: 1, lapSeconds: 0, bestLapSeconds: null, lastZoneId: 0, lastZoneKey: ZONES[0].name, passedHalf: false,
  lastCheckpointId: 0, lastCheckpointFrameIdx: CHECKPOINTS[0].frameIdx, lastCheckpointLabel: CHECKPOINTS[0].label
};

function placeCarAtRoadFrame(f) {
  if (player.onFoot) enterCarFromFoot();
  const laneOff = Math.min(1.65, f.halfW * 0.42);
  car.curRoadFrame = f;
  car.frameIdx = f.isBranch ? f.mainIdx : f.idx;
  car.x = f.x - f.rx * laneOff; car.y = f.y + 0.04; car.z = f.z - f.rz * laneOff;
  car.heading = f.heading; car.speed = 0; car.steer = 0; car.pitch = 0; car.roll = 0;
  car.knockVx = 0; car.knockVz = 0; car.pitchKick = 0; car.shakeIntensity = 0; car.inWater = false;
  car.lastZoneId = f.zone;
  car.lastZoneKey = f.isBranch ? f.branchName : ZONES[f.zone].name;
}
function placeCarAtFrame(idx) {
  const f = roadFrames[((idx % ROAD_SAMPLES) + ROAD_SAMPLES) % ROAD_SAMPLES];
  placeCarAtRoadFrame(f);
}
function syncCheckpointForFrame(fIdx) {
  let bestCp = CHECKPOINTS[0];
  for (let i = 0; i < CHECKPOINTS.length; i++) {
    if (CHECKPOINTS[i].frameIdx <= fIdx) bestCp = CHECKPOINTS[i];
  }
  car.lastCheckpointId = bestCp.id;
  car.lastCheckpointFrameIdx = fIdx;
  car.lastCheckpointLabel = bestCp.label;
}
function resetCarToRoad() {
  placeCarAtFrame(car.lastCheckpointFrameIdx);
  showToast(`Kembali ke Checkpoint: ${car.lastCheckpointLabel}`);
}
function triggerFailRespawn(reason) {
  sound.playCrash(0.9);
  const flash = document.getElementById('fail-flash');
  flash.classList.add('active');
  setTimeout(() => flash.classList.remove('active'), 360);
  placeCarAtFrame(car.lastCheckpointFrameIdx);
  showToast(`${reason} Kembali ke Checkpoint: ${car.lastCheckpointLabel}`);
}
function teleportToRoadFrame(f, label) {
  placeCarAtRoadFrame(f);
  syncCheckpointForFrame(f.isBranch ? f.mainIdx : f.idx);
  if (window.__GAME_SECTOR_SYS) {
    if (typeof gapuraCutscene !== 'undefined') gapuraCutscene.cooldown = 3.5;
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
  needsPausedRender = true;
  stepPhysics(0);
  showToast(`Pindah ke: ${label}`);
}
function teleportToRouteT(t, label) {
  const idx = Math.floor((((t % 1) + 1) % 1) * ROAD_SAMPLES);
  teleportToRoadFrame(roadFrames[idx], label);
}

const routeKmStr = (ROUTE_LENGTH_M / 1000).toFixed(1).replace('.', ',');
document.getElementById('map-route-len').textContent = `Peta Rute Sirkuit (~${routeKmStr} km)`;
document.getElementById('intro-route-badge').textContent = `First-Person POV • Sirkuit Alam ${routeKmStr} km`;
document.getElementById('intro-route-km').textContent = `${routeKmStr} km`;

function findNearestRoadAt(wx, wz, carHeading) {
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
  if (!bestFrame) return { frame: roadFrames[car.frameIdx], alignedFrame: roadFrames[car.frameIdx], dist: 99 };
  return { frame: bestFrame, alignedFrame: alignedFrame || bestFrame, dist: Math.sqrt(bestDistSq) };
}

function formatTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

const _atmColA = new THREE.Color(), _atmColB = new THREE.Color(), _atmVecA = new THREE.Vector3(), _mistTint = new THREE.Color(0xcbd5e1);
const ATMOS_KEYS = [
  { m: 360,  top: 0x4573a8, horizon: 0xc8d8e0, fog: 0xbacbd6, fogDensity: 0.0040, sunDir: new THREE.Vector3(0.76, 0.30, -0.57), sunColor: 0xfff0d4, sunIntensity: 2.1,  hemiSky: 0xd0e4f2, hemiGround: 0x26361d, hemiIntensity: 0.60, exposure: 0.96, presetIdx: 0 },
  { m: 1020, top: 0x3b6391, horizon: 0x9eb2bf, fog: 0x92a3af, fogDensity: 0.0068, sunDir: new THREE.Vector3(0.15, 0.34, -0.92), sunColor: 0xffe4c2, sunIntensity: 1.55, hemiSky: 0xb8cddb, hemiGround: 0x202b1b, hemiIntensity: 0.54, exposure: 0.94, presetIdx: 1 },
  { m: 1065, top: 0x263859, horizon: 0x7c7a88, fog: 0x626c7a, fogDensity: 0.0086, sunDir: new THREE.Vector3(-0.55, 0.18, -0.81), sunColor: 0xffb67e, sunIntensity: 0.92, hemiSky: 0x8ea0b5, hemiGround: 0x161c17, hemiIntensity: 0.42, exposure: 0.94, presetIdx: 2 },
  { m: 1100, top: 0x101c30, horizon: 0x2a3648, fog: 0x202b38, fogDensity: 0.0108, sunDir: new THREE.Vector3(-0.42, 0.28, -0.86), sunColor: 0xaab4c8, sunIntensity: 0.46, hemiSky: 0x455873, hemiGround: 0x0c1110, hemiIntensity: 0.33, exposure: 0.98, presetIdx: 3 },
  { m: 1140, top: 0x050a14, horizon: 0x101d2b, fog: 0x0b141e, fogDensity: 0.0128, sunDir: new THREE.Vector3(-0.28, 0.42, -0.86), sunColor: 0x8cb2e8, sunIntensity: 0.32, hemiSky: 0x22354f, hemiGround: 0x070b08, hemiIntensity: 0.27, exposure: 1.03, presetIdx: 3 },
  { m: 1210, top: 0x03060a, horizon: 0x0e181d, fog: 0x0a1217, fogDensity: 0.0155, sunDir: new THREE.Vector3(-0.35, 0.25, -0.90), sunColor: 0x7aa3b8, sunIntensity: 0.24, hemiSky: 0x182830, hemiGround: 0x060a08, hemiIntensity: 0.22, exposure: 1.02, presetIdx: 4 }
];
let lastEnvClockMin = -999;
let treeWarnCooldown = 0;
function updateDynamicAtmosphere(dt) {
  if (dt > 0 && !endingCutscene.active) {
    story.clockMinutes = (story.clockMinutes + dt * 1.5) % 1440;
    story.weatherTimer -= dt;
    if (story.weatherTimer <= 0) {
      const isEveningOrNight = story.clockMinutes >= 17 * 60 + 38 || story.clockMinutes < 5 * 60;
      if (isEveningOrNight) {
        story.weatherMode = story.weatherMode === 'rain' ? 'fog' : 'rain';
        story.weatherTimer = story.weatherMode === 'rain' ? (32 + Math.random() * 18) : (34 + Math.random() * 20);
        setRain(story.weatherMode === 'rain');
        syncModeModalUI();
        if (gameStarted && !isPaused) {
          showToast(story.weatherMode === 'rain' ? '🌧️ Hujan mulai turun membasahi hutan...' : '🌫️ Hujan reda, kabut malam semakin pekat...');
        }
      } else {
        story.weatherTimer = 12;
      }
    }
  }

  if (devManualTimeOverride || endingCutscene.active) return;

  const m = story.clockMinutes;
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
  timeIdx = alpha > 0.5 ? kB.presetIdx : kA.presetIdx;

  _atmColA.setHex(kA.top); _atmColB.setHex(kB.top); skyUniforms.topColor.value.lerpColors(_atmColA, _atmColB, alpha);
  _atmColA.setHex(kA.horizon); _atmColB.setHex(kB.horizon); skyUniforms.horizonColor.value.lerpColors(_atmColA, _atmColB, alpha);
  _atmColA.setHex(kA.sunColor); _atmColB.setHex(kB.sunColor); skyUniforms.sunColor.value.lerpColors(_atmColA, _atmColB, alpha);
  _atmVecA.copy(kA.sunDir).lerp(kB.sunDir, alpha).normalize();
  skyUniforms.sunDir.value.copy(_atmVecA);

  _atmColA.setHex(kA.fog); _atmColB.setHex(kB.fog); scene.fog.color.lerpColors(_atmColA, _atmColB, alpha);
  let weatherFogBoost = 0;
  if (story.mode === 'horror') {
    if (story.weatherMode === 'fog' && !rainEnabled) weatherFogBoost = 0.0048;
    else if (rainEnabled) weatherFogBoost = 0.0018;
  }
  scene.fog.density = kA.fogDensity + (kB.fogDensity - kA.fogDensity) * alpha + weatherFogBoost;
  if (fogMistMat) {
    fogMistMat.color.copy(scene.fog.color).lerp(_mistTint, m < 1105 ? 0.28 : 0.16);
    fogMistMat.opacity = story.mode !== 'horror' ? 0.04 : (story.weatherMode === 'fog' && !rainEnabled ? 0.14 : (rainEnabled ? 0.11 : 0.08));
  }

  sunLight.color.copy(skyUniforms.sunColor.value);
  sunLight.intensity = kA.sunIntensity + (kB.sunIntensity - kA.sunIntensity) * alpha;
  _atmColA.setHex(kA.hemiSky); _atmColB.setHex(kB.hemiSky); hemiLight.color.lerpColors(_atmColA, _atmColB, alpha);
  _atmColA.setHex(kA.hemiGround); _atmColB.setHex(kB.hemiGround); hemiLight.groundColor.lerpColors(_atmColA, _atmColB, alpha);
  hemiLight.intensity = kA.hemiIntensity + (kB.hemiIntensity - kA.hemiIntensity) * alpha;
  renderer.toneMappingExposure = kA.exposure + (kB.exposure - kA.exposure) * alpha;
  updateSunRayMood();

  const phase = m < 1065 ? 0 : (m < 1100 ? 1 : (m < 1140 ? 2 : 3));
  if (phase !== story.lastEnvPhase) {
    story.lastEnvPhase = phase;
    dustMat.color.setHex(phase >= 2 ? 0x7dd3fc : (phase === 1 ? 0xa3e635 : kB.sunColor));
    dustMat.opacity = phase >= 1 ? 0.50 : 0.36;
    if (phase === 1 && lightsMode < 1) { lightsMode = 1; applyHeadlights(); syncModeModalUI(); }
    else if (phase >= 2 && lightsMode < 2) { lightsMode = 2; applyHeadlights(); syncModeModalUI(); }
  }
  const isDuskTransition = m >= 1020 && m <= 1220;
  if ((isDuskTransition && Math.abs(m - lastEnvClockMin) >= 18) || Math.abs(m - lastEnvClockMin) >= 45 || dt === 0) {
    lastEnvClockMin = m;
    updateEnvironmentMap();
  }
}

randomizeHorrorLoot();
randomizeRoadGhosts();
placeCarAtFrame(Math.floor(0.02 * ROAD_SAMPLES));
applyTimePreset(2);
applyQualityMode(qualityMode);
setStoryMode('horror');
setControlMode(isMobileDevice ? 'touch-btn' : 'keyboard');

function computeGearAndRpm(speedAbs, isReverse, throttle) {
  if (isReverse) return { gear: 'R', rpm: Math.min(6200, 1100 + speedAbs * 220) };
  if (speedAbs < 0.6 && throttle < 0.05) return { gear: 'N', rpm: 850 };
  const thresholds = [0, 8.5, 16.5, 25.0, 33.5, 42.0];
  let g = 1; for (let i = 1; i < thresholds.length; i++) if (speedAbs >= thresholds[i]) g = i + 1;
  const low = thresholds[g - 1], high = thresholds[g] || 52;
  const ratio = Math.max(0, Math.min(1, (speedAbs - low) / (high - low)));
  return { gear: String(g), rpm: Math.min(6800, 1600 + ratio * 4600 + throttle * 450) };
}

const hudSpeed = document.getElementById('hud-speed'), hudDist = document.getElementById('hud-dist');
const hudZone = document.getElementById('hud-zone'), hudLap = document.getElementById('hud-lap');
const hudProgress = document.getElementById('hud-progress'), hudLapTime = document.getElementById('hud-laptime');
const hudGear = document.getElementById('hud-gear'), hudRpm = document.getElementById('hud-rpm');
const barGas = document.getElementById('bar-gas'), barBrake = document.getElementById('bar-brake');
const steerKnob = document.getElementById('steer-knob');

let uiTimer = 0, clockTime = 0, lastTime = performance.now();
const _camOffset = new THREE.Vector3(), _upAxis = new THREE.Vector3(0, 1, 0);

function resolveWalkBoxes(nx, nz, rad = 0.40, carOnly = false) {
  let rx = nx, rz = nz;
  for (let i = 0; i < walkBoxes.length; i++) {
    const b = walkBoxes[i];
    if (!b.enabled) continue;
    if (carOnly && !b.carSolid) continue;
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

function stepWalkingPhysics(dt) {
  if (player.caughtTimer > 0) {
    const groundY = computeWorldTerrainHeight(player.x, player.z);
    player.y += (groundY - player.y) * Math.min(1, dt * 15);
    camera.rotation.order = 'YXZ';
    camera.rotation.set(0.06, player.yaw + Math.sin(clockTime * 36) * 0.035, Math.sin(clockTime * 44) * 0.055);
    camera.position.set(
      player.x + Math.sin(clockTime * 52) * 0.025,
      player.y + 1.62 + Math.cos(clockTime * 46) * 0.025,
      player.z + Math.cos(clockTime * 49) * 0.025
    );
    flashlightSpot.intensity = 2.6;
    flashlightSpot.position.copy(camera.position);
    flashlightTarget.position.set(
      camera.position.x - Math.sin(player.yaw) * 6,
      camera.position.y + 0.3,
      camera.position.z - Math.cos(player.yaw) * 6
    );
    return;
  }
  if (player.inDialogue) {
    const tgt = player.talkingTarget || _mbahWorldPos;
    const targetYaw = Math.atan2(player.x - tgt.x, player.z - tgt.z);
    const dYaw = wrapAngle(targetYaw - player.yaw);
    player.yaw += dYaw * Math.min(1, dt * 7);
    player.pitch += (-0.04 - player.pitch) * Math.min(1, dt * 7);
    player.isHidden = false;
  } else {
    const fwd = (keys.KeyW || keys.ArrowUp || touchState.gas ? 1 : 0) - (keys.KeyS || keys.ArrowDown || touchState.brake ? 1 : 0);
    const strafe = (keys.KeyD || keys.ArrowRight || touchState.right ? 1 : 0) - (keys.KeyA || keys.ArrowLeft || touchState.left ? 1 : 0);
    const isMoving = fwd !== 0 || strafe !== 0;
    const wantSprint = !!(keys.ShiftLeft || keys.ShiftRight || touchState.sprint);
    const sprinting = wantSprint && isMoving && !player.crouching && player.stamina > 3;

    if (sprinting && dt > 0) player.stamina = Math.max(0, player.stamina - dt * 26);
    else if (dt > 0) player.stamina = Math.min(100, player.stamina + dt * (isMoving ? 10 : 18));

    const moveSpd = player.crouching ? 2.45 : (sprinting ? 7.1 : player.walkSpeed);

    if (isMoving) {
      const sinY = Math.sin(player.yaw), cosY = Math.cos(player.yaw);
      let vx = (-sinY * fwd) + (cosY * strafe);
      let vz = (-cosY * fwd) + (-sinY * strafe);
      const mag = Math.hypot(vx, vz) || 1;
      const stepLen = moveSpd * dt;
      vx = (vx / mag) * stepLen;
      vz = (vz / mag) * stepLen;
      let nx = player.x + vx, nz = player.z + vz;

      // Push out from parked car
      const dc = Math.hypot(nx - car.x, nz - car.z);
      if (dc < 1.65 && dc > 0.01) {
        nx = car.x + ((nx - car.x) / dc) * 1.65;
        nz = car.z + ((nz - car.z) / dc) * 1.65;
      }
      // Push out from solid obstacles (trees, warung counter, cliff & forest boulders, gapura) via spatial grid
      for (let pass = 0; pass < 2; pass++) {
        const res = resolveCircleObstacles(nx, nz, 0.44);
        nx = res.x; nz = res.z;
      }
      // Push out from house/car OBB walls while leaving doors open
      [nx, nz] = resolveWalkBoxes(nx, nz, 0.38);

      // Allow unrestricted walking distance when carrying fuel bottle / out of fuel so any gas station is reachable!
      const walkingForFuel = story.mode === 'horror' && (story.fuel <= 0.5 || player.carryingEmptyBottle || player.carryingFullBottle);
      if (!walkingForFuel) {
        const maxWalkDist = 98;
        const dcAfter = Math.hypot(nx - car.x, nz - car.z);
        if (dcAfter > maxWalkDist) {
          nx = car.x + ((nx - car.x) / dcAfter) * maxWalkDist;
          nz = car.z + ((nz - car.z) / dcAfter) * maxWalkDist;
        }
      }
      // Prevent falling off pier or bridge into deep lake/swamp water
      if (typeof pierDeckRef !== 'undefined' && pierDeckRef) {
        const pdx = nx - pierDeckRef.x, pdz = nz - pierDeckRef.z;
        const plz = pdx * pierDeckRef.sinR + pdz * pierDeckRef.cosR;
        const plx = pdx * pierDeckRef.cosR - pdz * pierDeckRef.sinR;
        const onPier = Math.abs(plx) < 1.9 && plz > -1.5 && plz < 22.4;
        if (!onPier && Math.hypot((nx - LAKE_CENTER_X) / 1.25, nz - LAKE_CENTER_Z) < 120) {
          nx = player.x; nz = player.z;
        }
      }
      if (isInsideSwamp(nx, nz)) {
        const nSw = queryNearestRoad(nx, nz);
        if (!nSw.frame || nSw.dist > nSw.frame.halfW + 0.2) { nx = player.x; nz = player.z; }
      }

      player.x = nx;
      player.z = nz;
      player.bobPhase += dt * (sprinting ? 14.5 : (player.crouching ? 6.5 : 9.5));
      player.stepDist += stepLen;
      if (player.stepDist >= (sprinting ? 1.55 : 1.75)) {
        player.stepDist = 0;
        if (!player.crouching) sound.playFootstep(sprinting);
      }

      // Check Noise Traps (planks / puddles) — safe if crouching quietly!
      for (let i = 0; i < NOISE_TRAPS.length; i++) {
        const nt = NOISE_TRAPS[i];
        if (nt.cooldown > 0) nt.cooldown = Math.max(0, nt.cooldown - dt);
        if (!player.crouching && nt.cooldown <= 0 && Math.hypot(player.x - nt.x, player.z - nt.z) < nt.r) {
          nt.cooldown = 3.5;
          sound.playNoiseTrap(nt.isWater);
          if (story.mode === 'horror') {
            if (hunterPocong.active) {
              if (hunterPocong.state !== 'chase') hunterPocong.alertTimer = 0.55;
              hunterPocong.state = 'chase';
              hunterPocong.targetX = player.x; hunterPocong.targetZ = player.z;
            } else {
              const zObj = exploreZones.find((ez) => Math.hypot(player.x - ez.x, player.z - ez.z) < ez.radius + 14);
              if (zObj) triggerPocongAmbush(player.x, player.z, zObj, false);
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
      if (Math.hypot(player.x - hs.x, player.z - hs.z) < hs.r) { foundSpot = hs; break; }
    }
    player.isHidden = !!(foundSpot && player.crouching && !player.flashlightOn);
    player.hideLabel = foundSpot ? foundSpot.label : '';
  }

  let groundY = computeWorldTerrainHeight(player.x, player.z);
  if (typeof pierDeckRef !== 'undefined' && pierDeckRef) {
    const pdx = player.x - pierDeckRef.x, pdz = player.z - pierDeckRef.z;
    const plz = pdx * pierDeckRef.sinR + pdz * pierDeckRef.cosR;
    const plx = pdx * pierDeckRef.cosR - pdz * pierDeckRef.sinR;
    if (Math.abs(plx) < 2.1 && plz > -1.5 && plz < 22.4) {
      groundY = Math.max(groundY, pierDeckRef.y + 0.06);
    }
  }
  player.y += (groundY - player.y) * Math.min(1, dt * 15);
  const eyeH = player.crouching ? 1.04 : 1.64;
  const bob = Math.sin(player.bobPhase) * (player.inDialogue ? 0 : (player.crouching ? 0.014 : 0.032));
  camera.rotation.order = 'YXZ';
  camera.rotation.set(player.pitch, player.yaw, 0);
  camera.position.set(player.x, player.y + eyeH + bob, player.z);

  // Update pocket flashlight beam
  if (player.flashlightOn) {
    const flk = story.flickerTimer > 0 ? (Math.sin(clockTime * 52) > 0.15 ? 0.2 : 1.0) : 1.0;
    flashlightSpot.intensity = 3.6 * flk;
    flashlightSpot.position.copy(camera.position);
    const cp = Math.cos(player.pitch);
    flashlightTarget.position.set(
      camera.position.x - Math.sin(player.yaw) * cp * 12,
      camera.position.y + Math.sin(player.pitch) * 12,
      camera.position.z - Math.cos(player.yaw) * cp * 12
    );
  } else {
    flashlightSpot.intensity = 0;
  }

  if (Math.abs(camera.fov - 62) > 0.05) {
    camera.fov += (62 - camera.fov) * Math.min(1, dt * 6);
    camera.updateProjectionMatrix();
  }

  // First-person held fuel bottle visibility & walking bob
  const showBottle = !player.inDialogue && player.caughtTimer <= 0 && (player.carryingEmptyBottle || player.carryingFullBottle);
  heldBottleGroup.visible = showBottle;
  if (showBottle) {
    bottleLiquidMesh.visible = player.carryingFullBottle;
    heldBottleGroup.position.set(0.30, -0.25 + bob * 0.65, -0.46);
    heldBottleGroup.rotation.z = 0.14 + Math.cos(player.bobPhase * 0.5) * 0.03;
  }
}

function updateHunterPocong(dt) {
  if (player.caughtTimer > 0) {
    player.caughtTimer -= dt;
    if (player.caughtTimer > 0) {
      const cp = Math.cos(0.06);
      const hx = camera.position.x - Math.sin(player.yaw) * cp * 0.72;
      const hz = camera.position.z - Math.cos(player.yaw) * cp * 0.72;
      const hy = camera.position.y - 1.815 + Math.sin(clockTime * 48) * 0.025;
      hunterPocong.mesh.visible = true;
      hunterPocong.mesh.position.set(hx, hy, hz);
      hunterPocong.mesh.lookAt(camera.position.x, camera.position.y - 1.815, camera.position.z);
      hunterPocong.haloMat.opacity = 1.0;
      story.flickerTimer = 0.35;
      return;
    }
    player.caughtTimer = 0;
    document.getElementById('jumpscare-flash').classList.remove('active');
    deactivateHunterPocong();
    const cosH = Math.cos(car.heading), sinH = Math.sin(car.heading);
    player.x = car.x - cosH * 2.0; player.z = car.z + sinH * 2.0;
    player.crouching = false; player.isHidden = false; player.pitch = 0;
    showSubtitle('Pengemudi', '"Hah... hah...! Wajahnya barusan tepat di depan mataku! Untung aku sempat kabur ke mobil!"', null, 5.2);
    return;
  }

  if (story.mode !== 'horror' || !player.onFoot || player.inDialogue) {
    if (!player.onFoot && hunterPocong.active) deactivateHunterPocong();
    if (!player.onFoot) player.inMushola = null;
    return;
  }

  // Check if player stepped onto a Mushola sanctuary (+Z veranda or prayer hall interior)
  let enteredMushola = null;
  for (let i = 0; i < musholaZones.length; i++) {
    const mz = musholaZones[i];
    const dx = player.x - mz.x, dz = player.z - mz.z;
    const lx = dx * mz.cosR - dz * mz.sinR;
    const lz = dx * mz.sinR + dz * mz.cosR;
    if (Math.abs(lx) < 3.05 && lz > -2.85 && lz < 3.85) {
      enteredMushola = mz;
      break;
    }
  }
  const prevMushola = player.inMushola;
  player.inMushola = enteredMushola;
  if (enteredMushola) {
    let banishedAny = hunterPocong.active;
    if (hunterPocong.active) deactivateHunterPocong();
    for (let i = 0; i < GHOSTS.length; i++) {
      const gh = GHOSTS[i];
      if (!gh.triggered && Math.hypot(player.x - gh.x, player.z - gh.z) < 95) {
        gh.triggered = true;
        banishedAny = true;
      }
    }
    player.lingerTimer = 0;
    player.roadAmbushTimer = 0;
    story.sanity = Math.min(100, story.sanity + dt * 16);
    if (enteredMushola !== prevMushola) {
      story.flickerTimer = 0;
      applyHeadlights();
      sound.setRadioStatic(0);
      sound.playSanctuaryChime();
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

  const curExp = exploreZones.find((ez) => !ez.peaceful && Math.hypot(player.x - ez.x, player.z - ez.z) < ez.radius + 14);
  const inSafeArea = story.nearWarung || !!player.inMushola || !!exploreZones.find((ez) => ez.peaceful && Math.hypot(player.x - ez.x, player.z - ez.z) < ez.radius + 10);
  story.nearExploreId = curExp ? curExp.id : null;

  if (!hunterPocong.active) {
    if (curExp) {
      player.lingerTimer += dt;
      if (player.lingerTimer > 11.5) {
        player.lingerTimer = 0;
        triggerPocongAmbush(player.x, player.z, curExp, false);
        showSubtitle('Pengemudi', '"Bulu kudukku meremang... Ada suara lompatan di sekitar sini!"', null, 4.2);
      }
    } else if (!inSafeArea && (story.fuel <= 0.5 || player.carryingEmptyBottle || player.carryingFullBottle)) {
      // Random forest/road chase when walking out of fuel looking for gas station!
      player.roadAmbushTimer += dt;
      if (player.roadAmbushTimer > 11.5) {
        player.roadAmbushTimer = -14.0;
        triggerPocongAmbush(player.x, player.z, null, true, true);
        showSubtitle('Pengemudi', '"Ada suara lompatan dari balik kabut di belakang!! Lari menjauh [Shift] sampai dia hilang!"', null, 4.8);
      }
    }
    return;
  }

  const hp = hunterPocong;
  const distToP = Math.hypot(player.x - hp.x, player.z - hp.z);
  const detectRange = player.isHidden ? 0 : (player.flashlightOn ? 23.0 : (player.crouching ? 7.0 : 14.5));

  if (hp.state === 'patrol') {
    if (distToP < detectRange) {
      hp.state = 'chase';
      hp.alertTimer = 0.75;
      hp.targetX = player.x; hp.targetZ = player.z;
      sound.playHorrorSting();
      showSubtitle('Pengemudi', '"Dia melihatku!! Cepat menghindar atau lari menjauh!"', null, 4.0);
    } else {
      // Move toward patrol target smoothly while respecting house walls
      const pd = Math.hypot(hp.targetX - hp.x, hp.targetZ - hp.z);
      if (pd < 1.2) {
        const zObj = exploreZones.find((ez) => ez.id === hp.zoneId) || curExp;
        if (zObj && zObj.patPts.length > 0) {
          const nxt = zObj.patPts[Math.floor(Math.random() * zObj.patPts.length)];
          hp.targetX = nxt.x; hp.targetZ = nxt.z;
        }
      } else {
        const nx = hp.x + ((hp.targetX - hp.x) / pd) * 2.15 * dt;
        const nz = hp.z + ((hp.targetZ - hp.z) / pd) * 2.15 * dt;
        [hp.x, hp.z] = resolveWalkBoxes(nx, nz, 0.34);
      }
    }
  } else if (hp.state === 'chase') {
    if (distToP > 42.0) {
      // Player ran far enough away — Pocong gives up and vanishes into the fog!
      deactivateHunterPocong();
      showSubtitle('Pengemudi', '"Hah... hah...! Jarakku sudah cukup jauh, pocong itu akhirnya menghilang di balik kabut!"', null, 4.5);
      return;
    }
    if (player.isHidden && distToP > 2.4) {
      hp.state = 'search';
      hp.searchTimer = 4.2;
      hp.alertTimer = 0;
      showSubtitle('Pengemudi', '"Ssst... Jangan bergerak, matikan senter..."', null, 3.2);
    } else if (hp.alertTimer > 0) {
      hp.alertTimer = Math.max(0, hp.alertTimer - dt);
      hp.targetX = player.x; hp.targetZ = player.z;
    } else {
      hp.targetX = player.x; hp.targetZ = player.z;
      const d = distToP || 1;
      const chaseSpeed = hp.roadStalk ? 3.85 : 4.15;
      const stepNx = hp.x + ((hp.targetX - hp.x) / d) * chaseSpeed * dt;
      const stepNz = hp.z + ((hp.targetZ - hp.z) / d) * chaseSpeed * dt;
      const [rx, rz] = resolveWalkBoxes(stepNx, stepNz, 0.34);
      // Slide around building corners if directly blocked
      if (Math.hypot(rx - hp.x, rz - hp.z) < chaseSpeed * dt * 0.25 && distToP > 1.8) {
        const perpX = -(hp.targetZ - hp.z) / d, perpZ = (hp.targetX - hp.x) / d;
        const s1 = resolveWalkBoxes(hp.x + perpX * chaseSpeed * dt, hp.z + perpZ * chaseSpeed * dt, 0.34);
        const s2 = resolveWalkBoxes(hp.x - perpX * chaseSpeed * dt, hp.z - perpZ * chaseSpeed * dt, 0.34);
        const d1 = Math.hypot(player.x - s1[0], player.z - s1[1]);
        const d2 = Math.hypot(player.x - s2[0], player.z - s2[1]);
        if (d1 < d2) { hp.x = s1[0]; hp.z = s1[1]; } else { hp.x = s2[0]; hp.z = s2[1]; }
      } else {
        hp.x = rx; hp.z = rz;
      }
      if (distToP < 1.18 && !player.isHidden) {
        // Face-to-face jumpscare right in front of the camera before waking beside the car!
        story.caughtCount += 1;
        story.sanity = Math.max(10, story.sanity - 28);
        sound.playCaughtScare();
        document.getElementById('jumpscare-flash').classList.add('active');
        player.caughtTimer = 1.35;
        showSubtitle('Pengemudi', '"TIDAKKKK—!!"', null, 1.5);
        return;
      }
    }
  } else if (hp.state === 'search') {
    hp.searchTimer -= dt;
    if (!player.isHidden && distToP < detectRange) {
      hp.state = 'chase';
      hp.alertTimer = 0.65;
      sound.playHorrorSting();
    } else if (hp.searchTimer <= 0) {
      hp.state = 'patrol';
      const zObj = exploreZones.find((ez) => ez.id === hp.zoneId) || curExp;
      if (zObj && zObj.patPts.length > 0) {
        const farPts = zObj.patPts.filter((pt) => Math.hypot(pt.x - player.x, pt.z - player.z) > 10);
        const pt = (farPts.length > 0 ? farPts : zObj.patPts)[0];
        hp.targetX = pt.x; hp.targetZ = pt.z;
      }
      if (player.isHidden) showSubtitle('Pengemudi', '"Dia mulai menjauh... Sekarang cari jalan ke luar."', null, 3.6);
    }
  }

  // Eerie hopping animation & facing target
  hp.y = computeWorldTerrainHeight(hp.x, hp.z);
  const hopRate = hp.state === 'chase' ? 6.2 : 3.4;
  const hopAmp = hp.state === 'chase' ? 0.34 : 0.20;
  const hopVal = Math.pow(Math.max(0, Math.sin(clockTime * hopRate)), 3) * hopAmp;
  hp.mesh.position.set(hp.x, hp.y + hopVal, hp.z);
  hp.mesh.lookAt(hp.targetX, hp.mesh.position.y, hp.targetZ);
  hp.mesh.rotateZ(Math.sin(clockTime * 3.0) * 0.06);
  // Red eyes burn brighter in chase mode
  hp.haloMat.opacity = hp.state === 'chase' ? 1.0 : 0.82;
  if (hp.state === 'chase') {
    story.sanity = Math.max(10, story.sanity - dt * 3.6);
    story.flickerTimer = Math.max(story.flickerTimer, 0.2);
  }
}

function updateTrafficCars(dt) {
  const pfX = -Math.sin(car.heading), pfZ = -Math.cos(car.heading);
  for (let i = 0; i < trafficCars.length; i++) {
    const tc = trafficCars[i];
    if (tc.hitCooldown > 0) tc.hitCooldown = Math.max(0, tc.hitCooldown - dt);

    // Stop cleanly ahead of active roadblocks (fallen tree or cliff landslide)
    let blockedAhead = false;
    let minBlockDist = Infinity;
    if (!story.treeCleared && typeof fallenTreeObj !== 'undefined') {
      const dT = ((tc.t - fallenTreeObj.t + 1) % 1) * ROUTE_LENGTH_M;
      if (dT > 1.0 && dT < 26.0) { blockedAhead = true; minBlockDist = Math.min(minBlockDist, dT); }
    }
    if (!story.landslideCleared && typeof landslideObj !== 'undefined') {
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

    let tf;
    if (typeof tc.branchIdx === 'number' && BRANCH_ROADS[tc.branchIdx]) {
      const br = BRANCH_ROADS[tc.branchIdx];
      tc.branchU += tc.branchDir * ((tc.speed * dt) / (br.length || 1200));
      if (tc.branchU >= 0.98) { tc.branchU = 0.98; tc.branchDir = -1; }
      else if (tc.branchU <= 0.02) { tc.branchU = 0.02; tc.branchDir = 1; }
      tf = br.frames[Math.min(br.frames.length - 1, Math.max(0, Math.floor(tc.branchU * (br.frames.length - 1))))];
      const tcLane = Math.min(1.85, tf.halfW * 0.42) * tc.branchDir;
      const maxOff = 3.0;
      tc.offLat = Math.max(-maxOff, Math.min(maxOff, tc.offLat));
      tc.x = tf.x + tf.rx * (tcLane + tc.offLat);
      tc.z = tf.z + tf.rz * (tcLane + tc.offLat);
      tc.heading = tf.heading + (tc.branchDir < 0 ? Math.PI : 0);
    } else {
      tc.t = (tc.t - (tc.speed * dt) / ROUTE_LENGTH_M + 1) % 1;
    }
    tc.offLat += tc.offLatVel * dt;
    tc.offLatVel *= Math.exp(-dt * 5.5);
    if (tc.stunTimer <= 0) tc.offLat += (0 - tc.offLat) * Math.min(1, dt * 1.6);
    tc.offLat = Math.max(-3.0, Math.min(3.0, tc.offLat));
    tc.pitchKick *= Math.exp(-dt * 7.0);
    tc.yawKick *= Math.exp(-dt * 4.5);

    if (!tf) tf = roadFrames[Math.floor(tc.t * ROAD_SAMPLES) % ROAD_SAMPLES];
    const tcLane = Math.min(1.85, tf.halfW * 0.42) * (tc.branchDir || 1);
    const maxOff = tf.cliffBlend > 0.2 ? Math.max(0.6, tf.halfW - Math.abs(tcLane) - 0.85) : 3.0;
    tc.offLat = Math.max(-maxOff, Math.min(maxOff, tc.offLat));
    tc.x = tf.x + tf.rx * (tcLane + tc.offLat);
    tc.z = tf.z + tf.rz * (tcLane + tc.offLat);
    if (typeof tc.branchIdx !== 'number') tc.heading = tf.heading + Math.PI;
    const tfX = -Math.sin(tc.heading), tfZ = -Math.cos(tc.heading);

    // If player is on foot, gently veer around the parked car if close
    if (player.onFoot) {
      const dCar = Math.hypot(car.x - tc.x, car.z - tc.z);
      if (dCar < 15.0) {
        const carLat = (car.x - tf.x) * tf.rx + (car.z - tf.z) * tf.rz;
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
      const px = car.x + pfX * pOff, pz = car.z + pfZ * pOff;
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
      if (!player.onFoot) {
        car.x += bestNx * bestOverlap * 0.52;
        car.z += bestNz * bestOverlap * 0.52;
      }

      const pushTFwd = (-bestNx * tfX) + (-bestNz * tfZ);
      const pushTLat = (-bestNx * tf.rx) + (-bestNz * tf.rz);
      tc.t = (tc.t - (pushTFwd * bestOverlap * (player.onFoot ? 1.0 : 0.48)) / ROUTE_LENGTH_M + 1) % 1;
      tc.offLat = Math.max(-3.0, Math.min(3.0, tc.offLat + pushTLat * bestOverlap * (player.onFoot ? 1.0 : 0.48)));
      const tf2 = roadFrames[Math.floor(tc.t * ROAD_SAMPLES) % ROAD_SAMPLES];
      const tf2Lane = Math.min(1.85, tf2.halfW * 0.42);
      tc.x = tf2.x + tf2.rx * (tf2Lane + tc.offLat);
      tc.z = tf2.z + tf2.rz * (tf2Lane + tc.offLat);

      const pvx = player.onFoot ? 0 : (pfX * car.speed + car.knockVx);
      const pvz = player.onFoot ? 0 : (pfZ * car.speed + car.knockVz);
      const tvx = tfX * tc.speed + tf.rx * tc.offLatVel, tvz = tfZ * tc.speed + tf.rz * tc.offLatVel;
      const relVel = (pvx - tvx) * bestNx + (pvz - tvz) * bestNz;

      if (relVel < 0) {
        const restitution = 0.62;
        const impulse = -(1 + restitution) * relVel * 0.52;
        const impactMag = Math.min(1.5, Math.abs(relVel) / 14);

        if (!player.onFoot) {
          car.knockVx += bestNx * impulse * 1.15;
          car.knockVz += bestNz * impulse * 1.15;
          car.speed += (bestNx * pfX + bestNz * pfZ) * impulse * 1.05;
          const lever = (bestPx - car.x) * bestNz - (bestPz - car.z) * bestNx;
          car.heading += Math.max(-0.26, Math.min(0.26, lever * impulse * 0.014));
          car.pitchKick += (bestNx * pfX + bestNz * pfZ) * impactMag * 0.12;
          car.shakeIntensity = Math.max(car.shakeIntensity, impactMag * 0.09);
        }

        tc.speed += (-bestNx * tfX - bestNz * tfZ) * impulse * 1.15;
        tc.offLatVel += (-bestNx * tf.rx - bestNz * tf.rz) * impulse * 1.1;
        tc.stunTimer = Math.max(tc.stunTimer, 1.35);
        tc.pitchKick = -impactMag * 0.16;
        const tLever = (bestTx - tc.x) * (-bestNz) - (bestTz - tc.z) * (-bestNx);
        tc.yawKick += Math.max(-0.35, Math.min(0.35, tLever * impactMag * 0.25));

        if (tc.hitCooldown <= 0 && impactMag > 0.12) {
          tc.hitCooldown = 0.28;
          sound.playCrash(impactMag);
          if (impactMag > 0.35) sound.playHorn();
        }
      }
    }

    tc.mesh.position.set(tc.x, tf.y + 0.02, tc.z);
    tc.mesh.rotation.set(tc.pitchKick, tc.heading + tc.yawKick, 0);
  }
}

const gapuraCutscene = {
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

function startGapuraCutscene(gate, entering) {
  gapuraCutscene.phase = 'cinematic-in';
  gapuraCutscene.timer = 0;
  gapuraCutscene.gate = gate;
  gapuraCutscene.entering = entering;
  const dirSign = gate.inwardSign * (entering ? 1 : -1);
  gapuraCutscene.moveDirX = gate.tx * dirSign;
  gapuraCutscene.moveDirZ = gate.tz * dirSign;
  gapuraCutscene.targetHeading = Math.atan2(-gapuraCutscene.moveDirX, -gapuraCutscene.moveDirZ);
  gapuraCutscene.loadDone = false;

  cockpitGroup.visible = false;
  exteriorBodyGroup.visible = true;
  car.speed = Math.max(car.speed, 11.5);
  sound.playCheckpointChime();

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

function stepGapuraCutscene(dt) {
  const g = gapuraCutscene;
  const gate = g.gate;
  const sto = document.getElementById('sector-transition-overlay');
  g.timer += dt;

  if (g.phase === 'cinematic-in') {
    const glideSpeed = 13.0;
    car.x += g.moveDirX * glideSpeed * dt;
    car.z += g.moveDirZ * glideSpeed * dt;
    const dH = wrapAngle(g.targetHeading - car.heading);
    car.heading += dH * Math.min(1, dt * 6.5);
    car.y = computeWorldTerrainHeight(car.x, car.z) + 0.05;

    carGroup.position.set(car.x, car.y, car.z);
    carGroup.rotation.set(0, car.heading, 0);
    chassisTiltGroup.position.y = 0;
    chassisTiltGroup.rotation.set(0, 0, 0);

    // Side-3/4 cinematic camera watching the car pass under the Gapura arch
    const pNorm = Math.min(1, g.timer / 1.15);
    const sideX = -g.moveDirZ, sideZ = g.moveDirX;
    const camX = gate.x + sideX * (8.6 - pNorm * 1.4) + g.moveDirX * (9.2 - pNorm * 2.5);
    const camZ = gate.z + sideZ * (8.6 - pNorm * 1.4) + g.moveDirZ * (9.2 - pNorm * 2.5);
    const camY = gate.y + 3.1 + pNorm * 0.6;
    camera.position.set(camX, camY, camZ);
    camera.lookAt(car.x * 0.55 + gate.x * 0.45, car.y + 1.35, car.z * 0.55 + gate.z * 0.45);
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
      car.x = gate.x + g.moveDirX * 11.5;
      car.z = gate.z + g.moveDirZ * 11.5;
      car.y = computeWorldTerrainHeight(car.x, car.z) + 0.05;
      car.heading = g.targetHeading;
      car.speed = 9.5;
      car.knockVx = 0; car.knockVz = 0;
      const nr = findNearestRoadAt(car.x, car.z, car.heading);
      car.curRoadFrame = nr.alignedFrame;
      car.frameIdx = nr.alignedFrame.isBranch ? nr.alignedFrame.mainIdx : nr.alignedFrame.idx;

      exteriorBodyGroup.visible = false;
      cockpitGroup.visible = camMode === 0;
      carGroup.position.set(car.x, car.y, car.z);
      carGroup.rotation.set(0, car.heading, 0);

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
    if (camMode === 0) {
      camera.rotation.set(-0.045, car.heading, 0);
      _camOffset.set(DRIVER_X, 1.15, -0.04);
    } else {
      camera.rotation.set(-0.04, car.heading, 0);
      _camOffset.set(0, 1.04, -1.25);
    }
    _camOffset.applyAxisAngle(_upAxis, car.heading);
    camera.position.set(car.x + _camOffset.x, car.y + _camOffset.y, car.z + _camOffset.z);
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

function stepPhysics(dt) {
  if (gapuraCutscene.cooldown > 0 && dt > 0) {
    gapuraCutscene.cooldown = Math.max(0, gapuraCutscene.cooldown - dt);
  }
  if (gapuraCutscene.phase !== 'idle') {
    stepGapuraCutscene(dt);
    return;
  }
  if (endingCutscene.active) {
    endingCutscene.timer += dt;
    const pNorm = Math.min(1, endingCutscene.timer / endingCutscene.duration);
    scene.fog.density = 0.0034 - pNorm * 0.0020;

    carGroup.position.set(car.x, car.y, car.z); carGroup.rotation.set(0, car.heading, 0);
    chassisTiltGroup.position.y = 0; chassisTiltGroup.rotation.set(0, 0, 0);

    const lookTargetX = WARUNG_POS.x * 0.65 + car.x * 0.35;
    const lookTargetZ = WARUNG_POS.z * 0.65 + car.z * 0.35;
    const orbitAng = car.heading + 0.55 - pNorm * 1.15;
    const camDist = 11.5 - pNorm * 2.8;
    const camY = WARUNG_POS.y + 2.6 + pNorm * 2.4;
    camera.position.set(lookTargetX - Math.sin(orbitAng) * camDist, camY, lookTargetZ - Math.cos(orbitAng) * camDist);
    camera.lookAt(lookTargetX, WARUNG_POS.y + 1.55 + pNorm * 0.7, lookTargetZ);

    const p = TIME_PRESETS[2];
    sunLight.position.set(car.x + p.sunDir.x * 82, car.y + Math.max(18, p.sunDir.y * 82), car.z + p.sunDir.z * 82);
    sunLight.target.position.set(WARUNG_POS.x, WARUNG_POS.y, WARUNG_POS.z);
    sunLight.target.updateMatrixWorld();
    skyDome.position.copy(camera.position);

    if (rakaEndNpc && rakaEndNpc.group.visible) {
      rakaEndNpc.chest.scale.y = 1 + Math.sin(clockTime * 2.4) * 0.025;
      rakaEndNpc.head.rotation.y = Math.sin(clockTime * 1.2) * 0.14;
    }
    if (mbahChestMesh) mbahChestMesh.scale.y = 1 + Math.sin(clockTime * 2.1) * 0.025;

    const targetStep = endingCutscene.timer > 8.0 ? 2 : (endingCutscene.timer > 3.9 ? 1 : 0);
    if (targetStep !== endingCutscene.step) {
      endingCutscene.step = targetStep;
      if (endingCutscene.isTrueEnd) {
        if (targetStep === 0) showSubtitle('Narator', 'Kabut gelap perlahan tersibak saat matahari pagi menembus pepohonan di depan Warung Mbah Sari...', null, 4.2);
        else if (targetStep === 1) showSubtitle('Raka', '"Kamu beneran nyusulin aku sampai ke tengah hutan ini?! Warga dusun sempat menolongku, tapi lingkaran kabut baru terbuka setelah seluruh bukti dan Buku Tetua kembali!"', null, 4.4);
        else showSubtitle('Pengemudi', '"Syukurlah kamu masih selamat, Raka. Lain kali jangan pernah nekat ambil jalan pintas selatan sendirian tengah malam lagi!"', null, 4.5);
      } else {
        if (targetStep === 0) showSubtitle('Narator', 'Fajar menyingsing di ufuk timur. Mobilmu berhenti selamat di depan Warung Mbah Sari saat kabut mulai menipis...', null, 4.2);
        else if (targetStep === 1) showSubtitle('Mbah Sari', '"Kamu berhasil keluar hidup-hidup dari lingkaran kabut, Nak. Bukti Raka ini langsung Mbah serahkan ke tim pencari desa pagi ini..."', null, 4.4);
        else showSubtitle('Pengemudi', '"Terima kasih, Mbah... Semoga mobil Raka di pegunungan pinus segera ditemukan sebelum kabut kembali turun."', null, 4.5);
      }
    }
    if (endingCutscene.timer >= endingCutscene.duration) {
      finishEndingCutscene();
    }
    return;
  }

  let throttleInput = 0, brakeInput = 0, handbrake = false, accel = 0, speedAbs = Math.abs(car.speed);
  let nf = car.curRoadFrame || roadFrames[car.frameIdx];

  if (player.onFoot) {
    car.speed = 0;
    speedAbs = 0;
    stepWalkingPhysics(dt);
    story.nearWarung = Math.hypot(player.x - WARUNG_POS.x, player.z - WARUNG_POS.z) < 16.5;
  } else {
    throttleInput = (keys.KeyW || keys.ArrowUp || touchState.gas) ? 1 : 0;
    brakeInput = (keys.KeyS || keys.ArrowDown || touchState.brake) ? 1 : 0;
    let steerTarget = 0;
    if (keys.KeyA || keys.ArrowLeft || touchState.left) steerTarget -= 1;
    if (keys.KeyD || keys.ArrowRight || touchState.right) steerTarget += 1;
    handbrake = !!(keys.Space || touchState.drift);

    if (controlMode === 'mouse') {
      if (mouseState.leftDown) throttleInput = 1;
      if (mouseState.rightDown) brakeInput = 1;
      if (steerTarget === 0) {
        const raw = mouseState.normX, dz = 0.06;
        if (Math.abs(raw) > dz) steerTarget = Math.sign(raw) * Math.min(1, (Math.abs(raw) - dz) / 0.72);
      }
    } else if (controlMode === 'touch-wheel' && steerTarget === 0) {
      steerTarget = touchState.wheelVal;
    } else if (controlMode === 'gyro' && steerTarget === 0) {
      steerTarget = touchState.gyroSteer;
    }

    if (brakeInput > 0 || handbrake) {
      if (cruiseEnabled) { cruiseEnabled = false; document.getElementById('btn-cruise').classList.remove('active'); }
    } else if (cruiseEnabled && throttleInput === 0) {
      if (car.speed < cruiseTargetSpeed) throttleInput = Math.min(0.65, (cruiseTargetSpeed - car.speed) * 0.25);
    }

    car.steer += (steerTarget - car.steer) * Math.min(1, dt * 4.8);
    if (controlMode === 'mouse') steerKnob.style.left = `${50 + car.steer * 44}%`;

    const nearRoad0 = findNearestRoadAt(car.x, car.z, car.heading);
    const frame = nearRoad0.alignedFrame;
    car.curRoadFrame = frame;
    car.frameIdx = frame.isBranch ? frame.mainIdx : frame.idx;
    const perpDist = (car.x - frame.x) * frame.rx + (car.z - frame.z) * frame.rz;
    car.offRoad = !nearRoad0.frame.isBridge && nearRoad0.dist > nearRoad0.frame.halfW;

    if (story.mode === 'horror' && dt > 0 && Math.abs(car.speed) > 1.2 && story.fuel > 0) {
      story.fuel = Math.max(0, story.fuel - dt * (0.36 + throttleInput * 0.34));
      if (story.fuel <= 22 && story.fuel > 0 && !story.lowFuelWarned) {
        story.lowFuelWarned = true;
        sound.playHorrorSting();
        if (!player.inDialogue) showSubtitle('Pengemudi', '"Waduh, jarum bensinnya sudah di garis merah! Sebentar lagi mogok—harus cepat cari Pom Bensin atau Warung terdekat!"', null, 5.5);
      }
    }
    const noFuelStalled = (story.mode === 'horror' && story.fuel <= 0);
    const MAX_SPEED = 46.0, MAX_REV = -12.0;
    if (noFuelStalled) {
      throttleInput = 0;
      if (!story.emptyFuelWarned) {
        story.emptyFuelWarned = true;
        sound.playCrash(0.28);
        showSubtitle('Pengemudi', '"Sial, bensinnya benar-benar habis dan mesin mati total! Aku harus turun [E] bawa botol mencari Pom Bensin terdekat!"', null, 6.2);
      }
    }
    if (throttleInput > 0) {
      if (car.speed < -0.5) accel = 28;
      else accel = 16.5 * (1 - Math.pow(Math.max(0, car.speed) / MAX_SPEED, 1.6) * 0.72) * throttleInput;
    }
    if (brakeInput > 0) {
      if (car.speed > 0.6) accel -= 26.0 * brakeInput;
      else accel -= 9.5 * brakeInput;
    }
    if (handbrake) accel -= Math.sign(car.speed) * 18.0;

    accel -= frame.ty * 6.5 * Math.cos(car.heading - frame.heading);
    const dragCoeff = car.inWater ? 0.14 : (car.offRoad ? 0.055 : 0.012);
    const rolling = (car.inWater ? 6.8 : (car.offRoad ? 4.2 : 0.85)) + (noFuelStalled ? 2.4 : 0);
    const drag = car.speed * Math.abs(car.speed) * dragCoeff + Math.sign(car.speed) * rolling;
    if (throttleInput === 0 && brakeInput === 0 && Math.abs(car.speed) < 0.25) car.speed = 0;
    else car.speed += (accel - drag) * dt;
    const capSpeed = car.inWater ? 12.5 : MAX_SPEED;
    car.speed = Math.max(MAX_REV, Math.min(capSpeed, car.speed));

    speedAbs = Math.abs(car.speed);
    const speedSteerFactor = 1 / (1 + speedAbs * 0.032);
    const driftBoost = handbrake ? 1.45 : 1.0;
    const dirSign = car.speed >= -0.05 ? 1 : -1;
    const turnRate = -car.steer * 1.85 * speedSteerFactor * driftBoost * Math.min(1, speedAbs / 3.5) * dirSign;
    car.heading += turnRate * dt;

    car.x += (-Math.sin(car.heading) * car.speed + car.knockVx) * dt;
    car.z += (-Math.cos(car.heading) * car.speed + car.knockVz) * dt;
    const knockDecay = Math.exp(-dt * 5.2);
    car.knockVx *= knockDecay;
    car.knockVz *= knockDecay;
    car.pitchKick *= Math.exp(-dt * 7.5);
    car.shakeIntensity *= Math.exp(-dt * 8.0);
    car.distMeters += Math.abs(car.speed) * dt;
    if (dt > 0) car.lapSeconds += dt;

  const nearRoad1 = findNearestRoadAt(car.x, car.z, car.heading);
  nf = nearRoad1.alignedFrame;
  car.curRoadFrame = nf;
  car.frameIdx = nf.isBranch ? nf.mainIdx : nf.idx;
  car.offRoad = !nearRoad1.frame.isBridge && nearRoad1.dist > nearRoad1.frame.halfW;
  const pfX2 = -Math.sin(car.heading), pfZ2 = -Math.cos(car.heading);
  const prX2 = Math.cos(car.heading), prZ2 = -Math.sin(car.heading);
  const cornerOffsets = [
    [-0.92, 2.28], [0, 2.34], [0.92, 2.28], [-0.92, -1.05], [0.92, -1.05]
  ];
  let minCarPerp = Infinity, maxCarPerp = -Infinity;
  for (let c = 0; c < cornerOffsets.length; c++) {
    const lat = cornerOffsets[c][0], fwd = cornerOffsets[c][1];
    const px = car.x + prX2 * lat + pfX2 * fwd;
    const pz = car.z + prZ2 * lat + pfZ2 * fwd;
    const pPerp = (px - nf.x) * nf.rx + (pz - nf.z) * nf.rz;
    if (pPerp < minCarPerp) minCarPerp = pPerp;
    if (pPerp > maxCarPerp) maxCarPerp = pPerp;
  }
  let newPerp = (car.x - nf.x) * nf.rx + (car.z - nf.z) * nf.rz;

  if (nf.isBridge) {
    if (minCarPerp < -4.55) {
      const pen = -4.55 - minCarPerp;
      car.x += nf.rx * pen; car.z += nf.rz * pen;
      car.speed *= 0.72; car.heading = car.heading * 0.68 + nf.heading * 0.32;
    } else if (maxCarPerp > 4.55) {
      const pen = maxCarPerp - 4.55;
      car.x -= nf.rx * pen; car.z -= nf.rz * pen;
      car.speed *= 0.72; car.heading = car.heading * 0.68 + nf.heading * 0.32;
    }
  } else if (nf.isBranch && nf.branchId === 4 && nf.u >= 0.35 && nf.u <= 0.55) {
    // Keep cars smoothly inside the 10.6m mountain stone tunnel without clipping walls
    if (minCarPerp < -4.65) {
      const pen = -4.65 - minCarPerp;
      car.x += nf.rx * pen; car.z += nf.rz * pen;
      car.speed *= 0.75; car.heading = car.heading * 0.70 + nf.heading * 0.30;
    } else if (maxCarPerp > 4.65) {
      const pen = maxCarPerp - 4.65;
      car.x -= nf.rx * pen; car.z -= nf.rz * pen;
      car.speed *= 0.75; car.heading = car.heading * 0.70 + nf.heading * 0.30;
    }
  } else if (nf.cliffBlend > 0.02) {
    // 5-point bounding check against inner rock wall curb so hood/windshield NEVER clip into the cliff!
    const wallEdge = -(nf.halfW + 0.12);
    if (minCarPerp < wallEdge) {
      const pen = wallEdge - minCarPerp;
      car.x += nf.rx * pen;
      car.z += nf.rz * pen;
      const vIntoWall = (pfX2 * car.speed + car.knockVx) * nf.rx + (pfZ2 * car.speed + car.knockVz) * nf.rz;
      if (vIntoWall < 0) {
        car.knockVx -= nf.rx * vIntoWall * 1.18;
        car.knockVz -= nf.rz * vIntoWall * 1.18;
        if (Math.abs(vIntoWall) > 5.5 && dt > 0) {
          sound.playCrash(Math.min(0.9, Math.abs(vIntoWall) / 14));
          car.shakeIntensity = Math.max(car.shakeIntensity, Math.min(0.11, Math.abs(vIntoWall) / 80));
        }
      }
      car.speed *= 0.74;
      let dH = wrapAngle(nf.heading - car.heading);
      if (Math.abs(dH) > Math.PI * 0.5) {
        dH = wrapAngle((nf.heading + Math.PI) - car.heading);
      }
      car.heading += dH * 0.30;
      car.shakeIntensity = Math.max(car.shakeIntensity, 0.035);
    } else if (newPerp > 32.0) {
      car.x = nf.x + nf.rx * 32.0; car.z = nf.z + nf.rz * 32.0;
    }
  } else if (Math.abs(newPerp) > 26.0) {
    const clamped = Math.sign(newPerp) * 26.0;
    car.x = nf.x + nf.rx * clamped; car.z = nf.z + nf.rz * clamped;
    car.speed *= 0.72; car.heading = car.heading * 0.65 + nf.heading * 0.35;
  }

  // Full-corridor roadblock collisions (blocks main road AND left/right forest shoulders until cleared)
  const resolveRoadblock = (obj, halfW, halfD, warnMsg) => {
    const f = obj.frame;
    const fdx = car.x - obj.x, fdz = car.z - obj.z;
    const longDist = fdx * f.tx + fdz * f.tz;
    const latDist = fdx * f.rx + fdz * f.rz;
    if (Math.abs(longDist) < halfD && Math.abs(latDist) < halfW) {
      const pushSign = longDist >= 0 ? 1 : -1;
      const pushAmt = (halfD - Math.abs(longDist)) * pushSign;
      car.x += f.tx * pushAmt;
      car.z += f.tz * pushAmt;
      if (Math.abs(car.speed) > 3.5 && dt > 0) {
        sound.playCrash(Math.min(0.7, Math.abs(car.speed) / 18));
        car.shakeIntensity = Math.max(car.shakeIntensity, 0.05);
      }
      car.speed = -car.speed * 0.22;
      car.knockVx = 0; car.knockVz = 0;
      if (treeWarnCooldown <= 0) {
        treeWarnCooldown = 3.5;
        showToast(warnMsg);
      }
    }
  };
  if (!story.treeCleared && typeof fallenTreeObj !== 'undefined') {
    resolveRoadblock(fallenTreeObj, 30.0, 3.6, '🚧 Jalan & sisi hutan tertutup Pohon Tumbang! Turun (E) untuk memeriksa.');
  }
  if (!story.landslideCleared && typeof landslideObj !== 'undefined') {
    resolveRoadblock(landslideObj, 26.0, 4.4, '🚧 Tebing longsor menutup jalan jurang! Turun (E) untuk memeriksa.');
  }
  if (treeWarnCooldown > 0) treeWarnCooldown = Math.max(0, treeWarnCooldown - dt);

  // Check solid obstacles (trees, boulders, rocks) + car-solid OBB walls (cemetery walls, gapura, houses)
  const bodyPts = [
    [-0.85, 0.92],
    [0.45, 0.94],
    [1.85, 0.92]
  ];
  let hitObs = false;
  for (let pass = 0; pass < 2; pass++) {
    for (let bp = 0; bp < bodyPts.length; bp++) {
      const fwd = bodyPts[bp][0], bodyR = bodyPts[bp][1];
      let bx = car.x + pfX2 * fwd, bz = car.z + pfZ2 * fwd;
      const res = resolveCircleObstacles(bx, bz, bodyR);
      if (res.hit) {
        car.x += (res.x - bx);
        car.z += (res.z - bz);
        bx = res.x; bz = res.z;
        hitObs = true;
      }
      const [wx, wz] = resolveWalkBoxes(bx, bz, bodyR, true);
      if (wx !== bx || wz !== bz) {
        car.x += (wx - bx);
        car.z += (wz - bz);
        hitObs = true;
      }
    }
  }
  if (hitObs) {
    if (Math.abs(car.speed) > 6.5 && dt > 0) {
      sound.playCrash(Math.min(0.85, Math.abs(car.speed) / 18));
      car.shakeIntensity = Math.max(car.shakeIntensity, 0.055);
    }
    car.speed *= 0.45;
  }
  newPerp = (car.x - nf.x) * nf.rx + (car.z - nf.z) * nf.rz;

  if (!nf.isBranch) {
    for (let i = 0; i < CHECKPOINTS.length; i++) {
      const cp = CHECKPOINTS[i];
      let diff = Math.abs(nf.idx - cp.frameIdx);
      if (diff > ROAD_SAMPLES * 0.5) diff = ROAD_SAMPLES - diff;
      if (diff <= 8 && Math.abs(newPerp) <= nf.halfW + 3.5 && cp.id !== car.lastCheckpointId) {
        car.lastCheckpointId = cp.id;
        car.lastCheckpointFrameIdx = cp.frameIdx;
        car.lastCheckpointLabel = cp.label;
        sound.playCheckpointChime();
        showToast(`Checkpoint ${cp.id + 1}: ${cp.label}!`);
      }
    }
    if (nf.t > 0.45 && nf.t < 0.55) car.passedHalf = true;
    if (car.passedHalf && nf.t < 0.03) {
      car.passedHalf = false;
      if (car.bestLapSeconds === null || car.lapSeconds < car.bestLapSeconds) {
        car.bestLapSeconds = car.lapSeconds;
        document.getElementById('map-lap-best').textContent = formatTime(car.bestLapSeconds);
      }
      showToast(`Lap ${car.lap} Selesai (${formatTime(car.lapSeconds)})!`);
      sound.playCheckpointChime(); car.lap += 1; car.lapSeconds = 0;
      randomizeRoadGhosts();
      if (story.mode === 'horror' && story.cluesFound >= 5 && !story.finished) {
        triggerEnding();
      }
    }
  }

  const zoneKeyNow = nf.isBranch ? nf.branchName : ZONES[nf.zone].name;
  if (zoneKeyNow !== car.lastZoneKey) {
    car.lastZoneKey = zoneKeyNow;
    car.lastZoneId = nf.zone;
    sound.playCheckpointChime();
    showToast(`Memasuki: ${zoneKeyNow}`);
  }

  // Trigger Sector Border Gapura Cutscene + Dynamic Sector Load/Unload
  if (!player.onFoot && !endingCutscene.active && gapuraCutscene.cooldown <= 0 && dt > 0 && Math.abs(car.speed) > 0.8 && window.__GAME_SECTOR_SYS) {
    const sys = window.__GAME_SECTOR_SYS;
    const activeSec = sys.getActiveSectorKey();
    const velSign = Math.sign(car.speed);
    const mvX = pfX2 * velSign, mvZ = pfZ2 * velSign;
    for (let gi = 0; gi < sys.SECTOR_BORDER_GATES.length; gi++) {
      const gate = sys.SECTOR_BORDER_GATES[gi];
      if (Math.hypot(car.x - gate.x, car.z - gate.z) < (gate.triggerRadius || 6.8)) {
        const dotIn = (mvX * gate.tx + mvZ * gate.tz) * gate.inwardSign;
        if (dotIn > 0.15 && activeSec !== gate.sectorKey) {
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

    story.nearWarung = Math.hypot(car.x - WARUNG_POS.x, car.z - WARUNG_POS.z) < 15.5;
  }

  // Always keep AI traffic moving even when player is stopped or walking on foot!
  updateTrafficCars(dt);

  // Context interaction prompt ([E]) & timed subtitle / prologue queue countdown
  if (subtitleTimer > 0 && dt > 0 && !activeDialogueChoices) {
    subtitleTimer = Math.max(0, subtitleTimer - dt);
    if (subtitleTimer === 0) {
      if (storyQueue.length > 0 && !player.inDialogue) {
        const nxt = storyQueue.shift();
        showSubtitle(nxt.speaker, nxt.text, null, nxt.duration || 4.8);
      } else {
        hideSubtitle();
      }
    }
  }
  const curAction = getAvailableAction();
  const ipEl = document.getElementById('interact-prompt');
  const teEl = document.getElementById('touch-action-e');
  if (curAction && !player.inDialogue) {
    document.getElementById('interact-label').textContent = curAction.label;
    ipEl.classList.add('show');
    if (teEl) {
      teEl.classList.add('show');
      document.getElementById('lbl-touch-e').textContent = curAction.type === 'enter-car' ? 'MASUK' : ((curAction.type === 'talk-mbah' || curAction.type === 'talk-npc') ? 'BICARA' : 'TURUN');
    }
  } else {
    ipEl.classList.remove('show');
    if (teEl) teEl.classList.remove('show');
  }

  // Mbah Sari, Villagers & Campfire subtle life & head tracking
  if (mbahChestMesh) mbahChestMesh.scale.y = 1 + Math.sin(clockTime * 2.1) * 0.025;
  if (mbahHeadGroup && story.nearWarung) {
    const px = player.onFoot ? player.x : car.x;
    const pz = player.onFoot ? player.z : car.z;
    const dx = px - _mbahWorldPos.x, dz = pz - _mbahWorldPos.z;
    const worldLookYaw = Math.atan2(dx, dz);
    const targetLocalYaw = Math.max(-0.75, Math.min(0.75, worldLookYaw - (WARUNG_POS.heading - Math.PI / 2)));
    mbahHeadGroup.rotation.y += (targetLocalYaw - mbahHeadGroup.rotation.y) * Math.min(1, dt * 4);
  }
  {
    const px = player.onFoot ? player.x : car.x;
    const pz = player.onFoot ? player.z : car.z;
    for (let i = 0; i < NPCS.length; i++) {
      const n = NPCS[i];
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

  if (story.mode === 'horror' && dt > 0) {
    if (!story.finished) story.totalSeconds += dt;
    // Smoothly rotate & float realistic 3D collectible models and key
    if (!villageKeyItem.collected && villageKeyItem.spinGroup) {
      villageKeyItem.spinGroup.position.y = 0.44 + Math.sin(clockTime * 3.0) * 0.08;
      villageKeyItem.spinGroup.rotation.y = clockTime * 1.35;
    }
    for (let i = 0; i < CLUES.length; i++) {
      const cl = CLUES[i];
      if (!cl.collected && cl.spinGroup) {
        cl.spinGroup.position.y = 0.46 + Math.sin(clockTime * 2.6 + i) * 0.08;
        cl.spinGroup.rotation.y = clockTime * 0.95 + i * 0.6;
      }
    }

    updateHunterPocong(dt);

    // Roadside random Pocongs + Radio Static Detector
    let nearestRoadGhostDist = Infinity;
    for (let i = 0; i < GHOSTS.length; i++) {
      const gh = GHOSTS[i];
      const px = player.onFoot ? player.x : car.x;
      const pz = player.onFoot ? player.z : car.z;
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
      if (gd < 18 && !gh.triggered && !player.onFoot && !player.inMushola) {
        gh.triggered = true;
        sound.playHorrorSting();
        story.flickerTimer = 1.15;
        story.sanity = Math.max(12, story.sanity - 14);
        car.shakeIntensity = Math.max(car.shakeIntensity, 0.045);
        const mono = HORROR_MONOLOGUES[story.ghostEncounters % HORROR_MONOLOGUES.length];
        story.ghostEncounters += 1;
        if (!player.inDialogue) showSubtitle('Pengemudi', `"${mono}"`, null, 5.2);
      }
      if (gh.triggered && gh.fade > 0) {
        gh.fade = Math.max(0, gh.fade - dt * (player.inMushola ? 2.4 : 1.25));
        setGhostOpacity(gh, gh.fade);
        gh.mesh.position.y = gh.y - (1 - gh.fade) * 0.45;
        if (gh.fade <= 0.02) gh.mesh.visible = false;
      }
    }
    const staticIntensity = player.inMushola ? 0 : (!player.onFoot && nearestRoadGhostDist < 52 ? Math.max(0, 1 - (nearestRoadGhostDist - 16) / 36) : (hunterPocong.active && hunterPocong.state === 'chase' ? 0.65 : 0));
    sound.setRadioStatic(staticIntensity);

    if (story.flickerTimer > 0) {
      story.flickerTimer = Math.max(0, story.flickerTimer - dt);
      const flk = Math.sin(clockTime * 48) * Math.cos(clockTime * 31) > 0.1 ? 0.15 : 1.0;
      const baseI = [0, 3.8, 7.5][lightsMode];
      headLightL.intensity = baseI * flk;
      headLightR.intensity = baseI * flk;
      if (story.flickerTimer === 0) applyHeadlights();
    }
    const sanityThreshold = hunterPocong.active && hunterPocong.state === 'chase' ? 105 : 58;
    if (story.sanity < sanityThreshold) {
      story.heartbeatTimer -= dt;
      const pulse = 0.25 + (1 - Math.min(1, story.sanity / 62)) * 0.55 + Math.sin(clockTime * 6.0) * 0.14;
      document.getElementById('horror-vignette').style.opacity = String(Math.max(0, Math.min(0.88, pulse)));
      if (story.heartbeatTimer <= 0) {
        story.heartbeatTimer = (hunterPocong.active && hunterPocong.state === 'chase') ? 0.65 : 1.15;
        sound.playHeartbeat();
      }
    } else {
      document.getElementById('horror-vignette').style.opacity = '0';
    }
    if (story.cluesFound >= 5 && !story.finished && (story.nearWarung || (nf.t < 0.04 && car.passedHalf))) {
      triggerEnding();
    }
    updateStoryUI();
  } else {
    sound.setRadioStatic(0);
    document.getElementById('horror-vignette').style.opacity = '0';
  }

  if (!player.onFoot) {
    const terrainAtCar = computeWorldTerrainHeight(car.x, car.z);
    const targetY = car.offRoad ? terrainAtCar + 0.14 : nf.y + 0.04;
    car.y += (targetY - car.y) * Math.min(1, dt * 16);

    // Shallow water fording vs Deep Lake drowning respawn!
    const lakeDistNow = Math.hypot((car.x - LAKE_CENTER_X) / 1.25, car.z - LAKE_CENTER_Z);
    const swampDistNow = Math.hypot((car.x - SWAMP_CENTER_X) / 1.45, car.z - SWAMP_CENTER_Z);
    const inLakeZone = !nf.isBridge && lakeDistNow < 142 && car.y < LAKE_WATER_Y + 0.30;
    const inSwampZone = !nf.isBridge && swampDistNow < 162 && car.y < SWAMP_WATER_Y + 0.30;
    const waterDepth = inLakeZone ? (LAKE_WATER_Y - terrainAtCar) : (inSwampZone ? (SWAMP_WATER_Y - terrainAtCar) : 0);
    const prevInWater = !!car.inWater;
    car.inWater = (inLakeZone || inSwampZone) && waterDepth > 0.08;
    if (car.inWater && !prevInWater && waterDepth < 1.55) {
      showToast('🌊 Melintasi air dangkal — hati-hati jangan ke tengah danau dalam!');
    }

    if (dt > 0) {
      if (!nf.isBranch && car.offRoad && !inLakeZone && !inSwampZone && car.y < nf.y - 4.8) {
        triggerFailRespawn('Terjatuh ke jurang!');
        nf = roadFrames[car.frameIdx];
      } else if (inLakeZone && waterDepth >= 1.55 && car.y < LAKE_WATER_Y - 0.85) {
        car.inWater = false;
        triggerFailRespawn('Tenggelam ke dasar danau yang dalam!');
        nf = roadFrames[car.frameIdx];
      }
    }
    const targetPitch = (accel * 0.0022) + nf.ty * 0.9 + car.pitchKick, targetRoll = car.steer * Math.min(1, speedAbs / 18) * 0.05;
    car.pitch += (targetPitch - car.pitch) * Math.min(1, dt * 8);
    car.roll += (targetRoll - car.roll) * Math.min(1, dt * 9);
    car.vibPhase += dt * (12 + speedAbs * 2.4);
    const vibY = Math.sin(car.vibPhase) * ((car.offRoad ? 0.022 : 0.002) * Math.min(1, speedAbs / 12));
    const shakeX = (Math.random() - 0.5) * car.shakeIntensity;
    const shakeY = (Math.random() - 0.5) * car.shakeIntensity;

    carGroup.position.set(car.x, car.y, car.z); carGroup.rotation.set(0, car.heading, 0);
    chassisTiltGroup.position.y = vibY; chassisTiltGroup.rotation.set(car.pitch, 0, car.roll);
    steeringWheelGroup.rotation.z = -car.steer * 2.35;

    if (!mouseState.draggingLook) {
      mouseState.lookYaw += (0 - mouseState.lookYaw) * Math.min(1, dt * 3.5);
      mouseState.lookPitch += (0 - mouseState.lookPitch) * Math.min(1, dt * 3.5);
    }

    camera.rotation.order = 'YXZ';
    if (camMode === 0) {
      const autoLookTurn = -car.steer * 0.14 * Math.min(1, speedAbs / 20);
      camera.rotation.set(car.pitch * 0.4 + mouseState.lookPitch - 0.045, car.heading + autoLookTurn + mouseState.lookYaw, car.roll * 0.45);
      _camOffset.set(DRIVER_X + shakeX, 1.15 + vibY * 0.5 + shakeY, -0.04);
    } else {
      camera.rotation.set(car.pitch * 0.5 - 0.04, car.heading + mouseState.lookYaw, car.roll * 0.3);
      _camOffset.set(shakeX, 1.04 + shakeY, -1.25);
    }
    _camOffset.applyAxisAngle(_upAxis, car.heading);
    camera.position.set(car.x + _camOffset.x, car.y + _camOffset.y, car.z + _camOffset.z);

    const targetFov = 60 + Math.min(13, speedAbs * 0.28);
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix();
    }
  }

  const p = TIME_PRESETS[timeIdx];
  sunLight.position.set(car.x + p.sunDir.x * 82, car.y + Math.max(16, p.sunDir.y * 82), car.z + p.sunDir.z * 82);
  sunLight.target.position.set(car.x + nf.tx * 20, car.y, car.z + nf.tz * 20);
  sunLight.target.updateMatrixWorld();
  skyDome.position.copy(camera.position);

  waterNormal1.offset.x = clockTime * 0.018;
  waterNormal1.offset.y = clockTime * 0.012;

  // Sector & Distance Culling + Dynamic 3 Pooled PointLights (zero shader recompiles!)
  const cullDist = qualityMode === 'low' ? 190 : 285;
  const viewX = player.onFoot ? player.x : car.x;
  const viewZ = player.onFoot ? player.z : car.z;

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
  lastActiveSector = curSector;
  updateSectorVisibility(viewX, viewZ, curSector);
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

  const viewY = player.onFoot ? player.y : car.y;
  const dp = dustGeo.attributes.position;
  for (let i = 0; i < DUST_COUNT; i++) {
    dp.array[i * 3] = viewX + dustSeeds[i * 3] + Math.sin(clockTime * 0.7 + i) * 0.4;
    dp.array[i * 3 + 1] = viewY + dustSeeds[i * 3 + 1] + Math.cos(clockTime * 0.9 + i) * 0.25;
    dp.array[i * 3 + 2] = viewZ + dustSeeds[i * 3 + 2];
  }
  dp.needsUpdate = true;

  const mp = fogMistGeo.attributes.position;
  for (let i = 0; i < MIST_COUNT; i++) {
    const mx = (((fogMistSeeds[i * 3] + clockTime * 1.4 - viewX) % 90) + 90) % 90 - 45;
    const mz = (((fogMistSeeds[i * 3 + 2] + clockTime * 0.9 - viewZ) % 90) + 90) % 90 - 45;
    mp.array[i * 3] = viewX + mx;
    mp.array[i * 3 + 1] = viewY + fogMistSeeds[i * 3 + 1] + Math.sin(clockTime * 0.45 + i) * 0.45;
    mp.array[i * 3 + 2] = viewZ + mz;
  }
  mp.needsUpdate = true;

  // Update slanted forest sunbeams anchored around the car in world coordinates
  sunRayUniforms.uTime.value = clockTime;
  _sunDirNorm.copy(p.sunDir).normalize();
  _sunRayQuat.setFromUnitVectors(_upAxis, _sunDirNorm);
  const showRays = sunRayUniforms.uOpacity.value > 0.005;
  sunRayGroup.visible = showRays;
  if (showRays) {
    for (let i = 0; i < SUN_RAY_COUNT; i++) {
      const sh = sunShafts[i];
      const dx = (((sh.bx - car.x) % RAY_SPAN) + RAY_SPAN) % RAY_SPAN - RAY_HALF;
      const dz = (((sh.bz - car.z) % RAY_SPAN) + RAY_SPAN) % RAY_SPAN - RAY_HALF;
      if (dx * dx + dz * dz < 36) { sh.mesh.visible = false; continue; }
      const wx = car.x + dx, wz = car.z + dz;
      const gy = computeWorldTerrainHeight(wx, wz);
      sh.mesh.visible = true;
      sh.mesh.position.set(
        wx + _sunDirNorm.x * sh.len * 0.42,
        gy + _sunDirNorm.y * sh.len * 0.42,
        wz + _sunDirNorm.z * sh.len * 0.42
      );
      sh.mesh.quaternion.copy(_sunRayQuat);
    }
  }

  if (rainEnabled) {
    rainLines.position.set(viewX, camera.position.y - 1.2, viewZ);
    rainLines.rotation.y = player.onFoot ? player.yaw : car.heading;
    rainUniforms.uOpacity.value = player.inMushola ? 0.15 : 0.28;
    const rp = rainGeo.attributes.position;
    const speedDrift = player.onFoot ? 1.4 : car.speed * 0.55;
    const streakSlantZ = 0.09 + Math.min(0.24, Math.abs(speedDrift) * 0.012);
    for (let i = 0; i < RAIN_COUNT; i++) {
      let rx = rainSeeds[i * 4], ry = rainSeeds[i * 4 + 1], rz = rainSeeds[i * 4 + 2];
      const len = rainSeeds[i * 4 + 3];
      ry -= dt * 34;
      rz += dt * (4.2 + speedDrift);
      rx += dt * 1.1;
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
    if (!player.onFoot) {
      const sweep = 0.04 + (Math.sin(clockTime * 5.2) * 0.5 + 0.5) * 1.15;
      wiperPivotL.rotation.z = sweep; wiperPivotR.rotation.z = sweep;
    }
  }

  if (blinkerMode !== 0) {
    blinkerTimer += dt;
    if (blinkerTimer > 0.38) { blinkerTimer = 0; blinkerOnPhase = !blinkerOnPhase; sound.playBlinkerTick(blinkerOnPhase); }
  } else blinkerOnPhase = false;

  const kmh = speedAbs * 3.6;
  const gInfo = computeGearAndRpm(speedAbs, car.speed < -0.3, throttleInput);
  car.gear = gInfo.gear; car.rpm += (gInfo.rpm - car.rpm) * Math.min(1, dt * 6.5);

  const curZone = ZONES[nf.zone];
  const activeZoneTitle = nf.isBranch ? nf.branchName : curZone.name;
  const activeZoneColor = nf.isBranch ? '#2dd4bf' : curZone.color;
  hudSpeed.textContent = Math.round(kmh);
  hudDist.textContent = (car.distMeters / 1000).toFixed(2);
  hudZone.textContent = activeZoneTitle; hudZone.style.color = activeZoneColor;
  hudLap.textContent = String(car.lap); hudProgress.textContent = `${Math.round(nf.t * 100)}%`;
  hudLapTime.textContent = formatTime(car.lapSeconds);
  hudGear.textContent = car.gear; hudRpm.textContent = Math.round(car.rpm);
  barGas.style.height = `${throttleInput * 100}%`;
  barBrake.style.height = `${Math.max(brakeInput, handbrake ? 1 : 0) * 100}%`;

  uiTimer += dt;
  if (uiTimer > 0.09 || dt === 0) {
    uiTimer = 0;
    drawDashboardGauges(kmh, car.rpm, car.gear, lightsMode, blinkerMode === -1 && blinkerOnPhase, blinkerMode === 1 && blinkerOnPhase, cruiseEnabled);
    drawCockpitNavScreen(car.x, car.z, car.heading, activeZoneTitle);
    drawMiniMap();
    if (mapModal.classList.contains('open')) drawFullMap();
    for (let z = 0; z < ZONES.length; z++) document.getElementById(`zone-btn-${z}`).classList.toggle('current', z === curZone.id);
    document.getElementById('map-lap-cur').textContent = formatTime(car.lapSeconds);
    const clkEl = document.getElementById('hud-clock');
    if (clkEl) {
      const totM = Math.floor(story.clockMinutes) % 1440;
      const hh = String(Math.floor(totM / 60)).padStart(2, '0');
      const mm = String(totM % 60).padStart(2, '0');
      let wIcon = '🌙', wLbl = 'Malam';
      if (totM >= 1020 && totM < 1065) { wIcon = '🕔'; wLbl = 'Sore'; }
      else if (totM >= 1065 && totM < 1105) { wIcon = '🌇'; wLbl = 'Senja'; }
      else if (rainEnabled) { wIcon = '🌧️'; wLbl = 'Hujan'; }
      else if (story.weatherMode === 'fog') { wIcon = '🌫️'; wLbl = 'Kabut'; }
      clkEl.textContent = `${wIcon} ${hh}:${mm} • ${wLbl}`;
    }
  }

  updateDynamicAtmosphere(dt);

  const slip = Math.abs(car.steer) * (handbrake ? 1.0 : Math.min(0.6, speedAbs / 40));
  const engineOff = story.mode === 'horror' && story.fuel <= 0.2;
  sound.update(car.rpm, speedAbs, throttleInput, car.offRoad, slip, player.onFoot, engineOff, rainEnabled);
}

let lastFullMapAnimAt = 0;
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (isPaused) {
    if (needsPausedRender) {
      needsPausedRender = false;
      try { stepPhysics(0); renderer.render(scene, camera); } catch (_) {}
    }
    if (mapModal.classList.contains('open') && now - lastFullMapAnimAt > 33) {
      lastFullMapAnimAt = now;
      drawFullMap();
    }
    return;
  }
  clockTime += dt;
  try {
    stepPhysics(dt);
    renderer.render(scene, camera);
  } catch (err) {
    showFatalError('Render error di browser HP: ' + (err && err.message ? err.message : err));
  }
}

function onViewportResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, qualityMode === 'low' ? 1.0 : 1.35));
  renderer.setSize(window.innerWidth, window.innerHeight);
  needsPausedRender = true;
  checkOrientationHint();
}
window.addEventListener('resize', onViewportResize);
window.addEventListener('orientationchange', () => setTimeout(onViewportResize, 180));

canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  showToast('Konteks grafis 3D sempat jeda—memulihkan tampilan...');
}, false);
canvas.addEventListener('webglcontextrestored', () => {
  needsPausedRender = true;
}, false);

// Pre-compile all WebGL shaders once on startup so sectors & villages never freeze mid-drive
try {
  for (let s = 0; s < TOTAL_SECTORS; s++) sectors[s].visible = true;
  renderer.compile(scene, camera);
  for (let s = 0; s < TOTAL_SECTORS; s++) sectors[s].visible = false;
  lastActiveSector = -1;
} catch (_) {}

drawDashboardGauges(0, 850, 'N', lightsMode, false, false, false);
drawCockpitNavScreen(car.x, car.z, car.heading, ZONES[0].name);
drawMiniMap();
requestAnimationFrame(animate);
