'use strict';

// =========================================================================
// 6. SLEEK FIRST-PERSON CAR COCKPIT (LOW-PROFILE, CLEAR VIEW!)
// =========================================================================
const carGroup = new THREE.Group(); scene.add(carGroup);
const chassisTiltGroup = new THREE.Group(); carGroup.add(chassisTiltGroup);

const leatherTex = generateDashboardLeatherTexture(256);
const dashMat = new THREE.MeshStandardMaterial({ map: leatherTex.map, normalMap: leatherTex.normalMap, roughness: 0.78, metalness: 0.06 });
const trimDarkMat = new THREE.MeshStandardMaterial({ color: 0x101214, roughness: 0.50, metalness: 0.24 });
const brushedMetalMat = new THREE.MeshStandardMaterial({ color: 0x5c666e, roughness: 0.28, metalness: 0.85 });
const hoodPaintMat = new THREE.MeshPhysicalMaterial({ color: 0x162228, roughness: 0.28, metalness: 0.38, clearcoat: 0.65, clearcoatRoughness: 0.14, envMapIntensity: 0.50 });

const hoodGeo = new THREE.BoxGeometry(1.76, 0.22, 1.48, 22, 2, 14);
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
const hoodMesh = new THREE.Mesh(hoodGeo, hoodPaintMat);
hoodMesh.position.set(0, 0.72, -1.52);
hoodMesh.castShadow = true; hoodMesh.receiveShadow = true;
chassisTiltGroup.add(hoodMesh);

// Full realistic 3D Car Exterior Body (shown when walking on foot, hidden in cockpit POV!)
const exteriorBodyGroup = new THREE.Group();
exteriorBodyGroup.visible = false;
chassisTiltGroup.add(exteriorBodyGroup);
const extHeadMat = new THREE.MeshBasicMaterial({ color: 0x3b4248 });
{
  const extGlassMat = new THREE.MeshPhysicalMaterial({ color: 0x0b1216, roughness: 0.08, metalness: 0.3, clearcoat: 0.9 });
  const extTireMat = new THREE.MeshStandardMaterial({ color: 0x16181a, roughness: 0.92 });
  const extRimMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
  const extTailMat = new THREE.MeshBasicMaterial({ color: 0xb91c1c });
  const extBumperMat = new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.7 });

  // Main lower body chassis + front & rear bumpers
  const bodyMain = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.56, 4.18), hoodPaintMat);
  bodyMain.position.set(0, 0.52, 0.08);
  bodyMain.castShadow = true; bodyMain.receiveShadow = true;
  exteriorBodyGroup.add(bodyMain);

  const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.36, 0.16), extBumperMat);
  frontGrille.position.set(0, 0.44, -2.06); exteriorBodyGroup.add(frontGrille);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.30, 0.18), extBumperMat);
  rearBumper.position.set(0, 0.40, 2.16); exteriorBodyGroup.add(rearBumper);

  // Cabin greenhouse, slanted windshield, rear window & roof
  const cabinCore = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.56, 2.02), extGlassMat);
  cabinCore.position.set(0, 1.08, 0.18); exteriorBodyGroup.add(cabinCore);
  const roofTop = new THREE.Mesh(new THREE.BoxGeometry(1.60, 0.08, 1.92), hoodPaintMat);
  roofTop.position.set(0, 1.38, 0.22); roofTop.castShadow = true; exteriorBodyGroup.add(roofTop);

  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.62, 0.08), extGlassMat);
  frontGlass.position.set(0, 1.06, -0.78); frontGlass.rotation.x = -0.68; exteriorBodyGroup.add(frontGlass);
  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.56, 0.08), extGlassMat);
  rearGlass.position.set(0, 1.06, 1.24); rearGlass.rotation.x = 0.62; exteriorBodyGroup.add(rearGlass);

  // 4 Wheels (Rubber tire + metallic alloy rim)
  const tireGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.24, 18);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.255, 12);
  rimGeo.rotateZ(Math.PI / 2);
  [[-0.88, -1.32], [0.88, -1.32], [-0.88, 1.32], [0.88, 1.32]].forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(tireGeo, extTireMat);
    tire.position.set(wx, 0.35, wz); tire.castShadow = true; exteriorBodyGroup.add(tire);
    const rim = new THREE.Mesh(rimGeo, extRimMat);
    rim.position.set(wx, 0.35, wz); exteriorBodyGroup.add(rim);
  });

  // Headlights, Taillights & License Plate
  for (const sx of [-0.66, 0.66]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.06), extHeadMat);
    hl.position.set(sx, 0.56, -2.08); exteriorBodyGroup.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.06), extTailMat);
    tl.position.set(sx, 0.60, 2.18); exteriorBodyGroup.add(tl);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.12), hoodPaintMat);
    mirror.position.set(sx * 1.48, 0.88, -0.45); exteriorBodyGroup.add(mirror);
  }
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.04), new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }));
  plate.position.set(0, 0.44, 2.25); exteriorBodyGroup.add(plate);
}

const cockpitGroup = new THREE.Group();
chassisTiltGroup.add(cockpitGroup);
const DRIVER_X = 0.34;

// Low sleek dashboard + sealed windshield cowl (never clips into hood)
const dashBody = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.16, 0.44), dashMat);
dashBody.position.set(0, 0.72, -0.51);
cockpitGroup.add(dashBody);

const cowlPanel = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.07, 0.14), trimDarkMat);
cowlPanel.position.set(0, 0.785, -0.755);
cockpitGroup.add(cowlPanel);

const dashBolster = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.76, 16), dashMat);
dashBolster.rotation.z = Math.PI / 2; dashBolster.position.set(0, 0.78, -0.31);
cockpitGroup.add(dashBolster);

const dashAccent = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.012, 0.02), brushedMetalMat);
dashAccent.position.set(0, 0.74, -0.285);
cockpitGroup.add(dashAccent);

// Compact recessed gauge cluster (positioned cleanly below windshield line)
const gaugeCanvas = document.createElement('canvas');
gaugeCanvas.width = 512; gaugeCanvas.height = 256;
const gCtx = gaugeCanvas.getContext('2d');
const gaugeTex = new THREE.CanvasTexture(gaugeCanvas);
gaugeTex.encoding = THREE.sRGBEncoding;

const clusterFrame = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.15, 0.06), trimDarkMat);
clusterFrame.position.set(DRIVER_X, 0.84, -0.43);
clusterFrame.rotation.x = -0.14;
cockpitGroup.add(clusterFrame);

const gaugeScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.13), new THREE.MeshBasicMaterial({ map: gaugeTex }));
gaugeScreen.position.set(DRIVER_X, 0.84, -0.398);
gaugeScreen.rotation.x = -0.14;
cockpitGroup.add(gaugeScreen);

function drawDashboardGauges(kmh, rpm, gearLabel, lightsMode, blinkLeft, blinkRight, cruiseOn) {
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
const navCanvas = document.createElement('canvas');
navCanvas.width = 256; navCanvas.height = 160;
const navCtx = navCanvas.getContext('2d');
const navTex = new THREE.CanvasTexture(navCanvas);
navTex.encoding = THREE.sRGBEncoding;

const navBezel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.03), trimDarkMat);
navBezel.position.set(-0.08, 0.84, -0.37); navBezel.rotation.y = 0.16;
cockpitGroup.add(navBezel);
const navScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.13), new THREE.MeshBasicMaterial({ map: navTex }));
navScreen.position.set(-0.077, 0.84, -0.354); navScreen.rotation.y = 0.16;
cockpitGroup.add(navScreen);

function drawCockpitNavScreen(carX, carZ, carHeading, zoneName) {
  navCtx.fillStyle = '#07110d'; navCtx.fillRect(0, 0, 256, 160);
  navCtx.save(); navCtx.translate(128, 95); navCtx.rotate(carHeading);
  const scale = 0.34;
  navCtx.lineCap = 'round';
  BRANCH_ROADS.forEach((br) => {
    navCtx.strokeStyle = '#2dd4bf'; navCtx.lineWidth = 4.2;
    navCtx.beginPath();
    for (let i = 0; i < br.frames.length; i += 6) {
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
  for (let i = 0; i < ROAD_SAMPLES; i += 10) {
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
const steeringWheelGroup = new THREE.Group();
steeringWheelGroup.position.set(DRIVER_X, 0.80, -0.25);
steeringWheelGroup.rotation.x = -0.34;
cockpitGroup.add(steeringWheelGroup);
steeringWheelGroup.add(new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.015, 14, 40), dashMat));
const topMarker = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.0158, 10, 12, 0.22), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.65 }));
topMarker.rotation.z = Math.PI / 2 - 0.11; steeringWheelGroup.add(topMarker);
const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.036, 18), trimDarkMat);
hub.rotation.x = Math.PI / 2; steeringWheelGroup.add(hub);
const hubEmblem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.039, 16), brushedMetalMat);
hubEmblem.rotation.x = Math.PI / 2; steeringWheelGroup.add(hubEmblem);
const spokeLeft = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.016), brushedMetalMat);
spokeLeft.position.set(-0.085, -0.01, 0); steeringWheelGroup.add(spokeLeft);
const spokeRight = spokeLeft.clone(); spokeRight.position.set(0.085, -0.01, 0); steeringWheelGroup.add(spokeRight);
const spokeBottom = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.11, 0.016), brushedMetalMat);
spokeBottom.position.set(0, -0.085, 0); steeringWheelGroup.add(spokeBottom);

function createAlignedPillar(startVec, endVec) {
  const len = startVec.distanceTo(endVec);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.056, len, 0.068), trimDarkMat);
  mesh.position.copy(startVec).add(endVec).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), endVec.clone().sub(startVec).normalize());
  return mesh;
}
cockpitGroup.add(createAlignedPillar(new THREE.Vector3(-0.85, 0.78, -0.72), new THREE.Vector3(-0.78, 1.47, -0.18)));
cockpitGroup.add(createAlignedPillar(new THREE.Vector3(0.85, 0.78, -0.72), new THREE.Vector3(0.78, 1.47, -0.18)));

const roofHeader = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.08, 0.24), trimDarkMat);
roofHeader.position.set(0, 1.48, -0.16); cockpitGroup.add(roofHeader);
const rearMirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.025), trimDarkMat);
rearMirror.position.set(0, 1.38, -0.26); rearMirror.rotation.y = -0.08; cockpitGroup.add(rearMirror);

function createSideMirror(sideSign) {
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

const WINDSHIELD_TILT = 0.69;
const windshield = new THREE.Mesh(
  new THREE.PlaneGeometry(1.58, 0.84),
  new THREE.MeshPhysicalMaterial({ color: 0xdff5ff, transparent: true, opacity: 0.05, roughness: 0.04, metalness: 0.1, reflectivity: 0.9, depthWrite: false })
);
windshield.position.set(0, 1.15, -0.45); windshield.rotation.x = WINDSHIELD_TILT;
cockpitGroup.add(windshield);

const wiperMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.6 });
const wiperPivotL = new THREE.Group(); wiperPivotL.position.set(-0.42, 0.82, -0.68); wiperPivotL.rotation.x = WINDSHIELD_TILT;
const wiperBladeL = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.014, 0.014), wiperMat); wiperBladeL.position.set(0.27, 0, 0);
wiperPivotL.add(wiperBladeL); cockpitGroup.add(wiperPivotL);
const wiperPivotR = new THREE.Group(); wiperPivotR.position.set(0.16, 0.82, -0.68); wiperPivotR.rotation.x = WINDSHIELD_TILT;
const wiperBladeR = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.014, 0.014), wiperMat); wiperBladeR.position.set(0.27, 0, 0);
wiperPivotR.add(wiperBladeR); cockpitGroup.add(wiperPivotR);

const headLightL = new THREE.SpotLight(0xffe9c8, 0, 105, Math.PI / 4.4, 0.58, 1.32);
headLightL.position.set(-0.62, 0.62, -2.05); headLightL.target.position.set(-0.35, 0.25, -28);
chassisTiltGroup.add(headLightL); chassisTiltGroup.add(headLightL.target);
const headLightR = new THREE.SpotLight(0xffe9c8, 0, 105, Math.PI / 4.4, 0.58, 1.32);
headLightR.position.set(0.62, 0.62, -2.05); headLightR.target.position.set(0.35, 0.25, -28);
chassisTiltGroup.add(headLightR); chassisTiltGroup.add(headLightR.target);

// Pocket Flashlight used while walking on foot
const flashlightSpot = new THREE.SpotLight(0xfff4d6, 0, 44, Math.PI / 4.0, 0.5, 1.35);
const flashlightTarget = new THREE.Object3D();
scene.add(flashlightSpot);
scene.add(flashlightTarget);
flashlightSpot.target = flashlightTarget;

let qualityMode = isMobileDevice ? 'low' : 'high';
function applyQualityMode(qMode) {
  qualityMode = qMode;
  const isLow = qMode === 'low';
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isLow ? 1.0 : 1.35));
  renderer.shadowMap.enabled = !isLow;
  sunLight.castShadow = !isLow;
  camera.far = isLow ? 420 : 620;
  camera.updateProjectionMatrix();
  lastActiveSector = -1; // Force sector culling radius refresh
  if (typeof needsPausedRender !== 'undefined') needsPausedRender = true;
}

let lightsMode = 0;
function applyHeadlights() {
  const intensities = [0, 3.2, 5.4], distances = [1, 90, 160], angles = [Math.PI / 5, Math.PI / 4.5, Math.PI / 3.8];
  headLightL.intensity = intensities[lightsMode]; headLightR.intensity = intensities[lightsMode];
  headLightL.distance = distances[lightsMode]; headLightR.distance = distances[lightsMode];
  headLightL.angle = angles[lightsMode]; headLightR.angle = angles[lightsMode];
  headLightL.target.position.z = lightsMode === 2 ? -42 : -26;
  headLightR.target.position.z = lightsMode === 2 ? -42 : -26;
  document.getElementById('lbl-lights').textContent = ['Mati', 'Dekat', 'Jauh'][lightsMode];
  document.getElementById('btn-lights').classList.toggle('active', lightsMode > 0);
  if (typeof extHeadMat !== 'undefined') extHeadMat.color.setHex(lightsMode === 2 ? 0xffffff : (lightsMode === 1 ? 0xffe8b0 : 0x3b4248));
}

// Rain (fine translucent tapered streaks, fog-blended & faded near camera lens so it never obstructs view)
const RAIN_COUNT = isMobileDevice ? 480 : 1050;
const rainGeo = new THREE.BufferGeometry();
const rainPos = new Float32Array(RAIN_COUNT * 6);
const rainSeeds = new Float32Array(RAIN_COUNT * 4);
const rainAlphaAttr = new Float32Array(RAIN_COUNT * 2);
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
  rainAlphaAttr[i * 2] = 0.92;
  rainAlphaAttr[i * 2 + 1] = 0.06;
}
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
rainGeo.setAttribute('aFade', new THREE.BufferAttribute(rainAlphaAttr, 1));
const rainUniforms = {
  uColor: { value: new THREE.Color(0x9fb8d0) },
  uOpacity: { value: 0.28 }
};
const rainMat = new THREE.ShaderMaterial({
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
      float nearFade = smoothstep(2.5, 6.2, vCamDist);
      float farFade = exp(-max(0.0, vCamDist - 6.0) * 0.055);
      float alpha = vFade * nearFade * farFade * uOpacity;
      if (alpha < 0.01) discard;
      gl_FragColor = vec4(uColor, alpha);
    }
  `
});
const rainLines = new THREE.LineSegments(rainGeo, rainMat);
rainLines.frustumCulled = false;
rainLines.visible = false; scene.add(rainLines);

let rainEnabled = false;
function updateSunRayMood() {
  const p = TIME_PRESETS[timeIdx];
  const baseOp = [0.15, 0.10, 0.17, 0.025, 0.035][timeIdx] ?? 0.04;
  sunRayUniforms.uColor.value.setHex(p.sunColor);
  sunRayUniforms.uOpacity.value = rainEnabled ? baseOp * 0.25 : baseOp;
}

function setRain(enabled) {
  rainEnabled = enabled; rainLines.visible = enabled;
  roadMat.roughness = enabled ? 0.14 : 0.54; roadMat.metalness = enabled ? 0.30 : 0.06;
  if (typeof branchRoadMat !== 'undefined') { branchRoadMat.roughness = enabled ? 0.18 : 0.58; branchRoadMat.metalness = enabled ? 0.25 : 0.05; }
  terrainMat.roughness = enabled ? 0.72 : 0.94;
  rockMat.roughness = enabled ? 0.60 : 0.94;
  cliffWallMat.roughness = enabled ? 0.64 : 0.95;
  oakBarkMat.roughness = enabled ? 0.76 : 0.93;
  if (typeof expRoofMat !== 'undefined') expRoofMat.roughness = enabled ? 0.62 : 0.93;
  document.getElementById('btn-rain').classList.toggle('active', enabled);
  if (!enabled) { wiperPivotL.rotation.z = 0.04; wiperPivotR.rotation.z = 0.04; }
  updateSunRayMood();
  if (typeof needsPausedRender !== 'undefined') needsPausedRender = true;
}

function applyTimePreset(idx) {
  timeIdx = ((idx % TIME_PRESETS.length) + TIME_PRESETS.length) % TIME_PRESETS.length;
  const p = TIME_PRESETS[timeIdx];
  skyUniforms.topColor.value.setHex(p.top);
  skyUniforms.horizonColor.value.setHex(p.horizon);
  skyUniforms.sunDir.value.copy(p.sunDir).normalize();
  skyUniforms.sunColor.value.setHex(p.sunColor);
  scene.fog.color.setHex(p.fog); scene.fog.density = p.fogDensity;
  sunLight.color.setHex(p.sunColor); sunLight.intensity = p.sunIntensity;
  hemiLight.color.setHex(p.hemiSky); hemiLight.groundColor.setHex(p.hemiGround); hemiLight.intensity = p.hemiIntensity;
  renderer.toneMappingExposure = p.exposure;
  dustMat.color.setHex(timeIdx === 3 ? 0xa3e635 : timeIdx === 4 ? 0x7dd3fc : p.sunColor);
  dustMat.opacity = (timeIdx === 3 || timeIdx === 4) ? 0.55 : 0.40;
  updateSunRayMood();
  lightsMode = p.autoLights; applyHeadlights(); updateEnvironmentMap();
  document.getElementById('lbl-time').textContent = p.name;
  if (typeof needsPausedRender !== 'undefined') needsPausedRender = true;
}

// =========================================================================
// 7. INTERACTIVE ROUTE MAP (MINIMAP + FULL CLICKABLE MAP)
// =========================================================================
const miniCanvas = document.getElementById('minimap-canvas'), miniCtx = miniCanvas.getContext('2d');
const fullCanvas = document.getElementById('fullmap-canvas'), fullCtx = fullCanvas.getContext('2d');
const mapModal = document.getElementById('map-modal');

const WORLD_CX = 0, WORLD_CZ = -20, WORLD_W = 2480, WORLD_H = 2420, FULL_MAP_PAD = 34;
let selectedBiomeId = null;
let hoveredBiomeId = null;
let mapZoom = 1.0, mapPanX = 0, mapPanZ = 0, isDraggingMap = false, mapDragMoved = false, mapDragStartX = 0, mapDragStartY = 0;

function getMapViewport(w, h, pad = 22, useZoom = false) {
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

function worldToMap(wx, wz, w, h, pad = 22, useZoom = false) {
  const vp = getMapViewport(w, h, pad, useZoom);
  return { x: vp.ox + wx * vp.scale, y: vp.oy + wz * vp.scale, scale: vp.scale };
}

function isTInZone(t, zn) {
  if (!zn) return true;
  const wt = ((t % 1) + 1) % 1;
  return wt >= zn.tStart && wt < zn.tEnd;
}

function drawMapLabel(ctx, text, px, py, w, h, color, font, offsetX = 10, offsetY = 4) {
  ctx.save();
  ctx.font = font;
  const metrics = ctx.measureText(text);
  const tw = metrics.width;
  const flipLeft = px + offsetX + tw > w - 14;
  let tx = flipLeft ? px - offsetX - tw : px + offsetX;
  tx = Math.max(12, Math.min(w - tw - 12, tx));
  const ty = Math.max(18, Math.min(h - 12, py + offsetY));
  ctx.textAlign = 'left';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(4, 10, 7, 0.94)';
  ctx.lineWidth = 4;
  ctx.strokeText(text, tx, ty);
  ctx.fillStyle = color;
  ctx.fillText(text, tx, ty);
  ctx.restore();
}

function findClosestRoadFrameAny(wx, wz) {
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

let mapHoverFrame = null;
function getMapHoverFrameFromEvent(canvasEl, pad, e) {
  const rect = canvasEl.getBoundingClientRect();
  const cx = ((e.clientX - rect.left) / rect.width) * canvasEl.width;
  const cy = ((e.clientY - rect.top) / rect.height) * canvasEl.height;
  const vp = getMapViewport(canvasEl.width, canvasEl.height, pad, canvasEl === fullCanvas);
  const wx = (cx - vp.ox) / vp.scale;
  const wz = (cy - vp.oy) / vp.scale;
  return findClosestRoadFrameAny(wx, wz);
}

function drawRouteMap(ctx, w, h, pad, showLabels = false) {
  const vp = getMapViewport(w, h, pad, showLabels);
  const sc = showLabels ? Math.max(1, Math.min(w, h) / 680) : 1;
  const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.0055);
  const activeZoneId = showLabels ? (hoveredBiomeId !== null ? hoveredBiomeId : selectedBiomeId) : null;
  const activeZone = activeZoneId !== null ? ZONES[activeZoneId] : null;
  const toPt = (wx, wz) => ({ x: vp.ox + wx * vp.scale, y: vp.oy + wz * vp.scale });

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

  const lk = toPt(LAKE_CENTER_X, LAKE_CENTER_Z);
  const lkR = 130 * vp.scale;
  ctx.save();
  if (activeZone && activeZone.id !== 2) ctx.globalAlpha = 0.45;
  ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
  ctx.beginPath(); ctx.ellipse(lk.x, lk.y, lkR * 1.25, lkR, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.52)'; ctx.lineWidth = 1.6 * sc; ctx.stroke();
  const swp = toPt(SWAMP_CENTER_X, SWAMP_CENTER_Z);
  const swR = 160 * vp.scale;
  ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
  ctx.beginPath(); ctx.ellipse(swp.x, swp.y, swR * 1.45, swR, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(45, 212, 191, 0.35)'; ctx.lineWidth = 1.3 * sc; ctx.stroke();
  if (showLabels) drawMapLabel(ctx, '🌿 Rawa Berkabut', swp.x, swp.y, w, h, '#99f6e4', `bold ${Math.round(9.5 * sc)}px sans-serif`, 0, 0);
  ctx.restore();

  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // Draw center branching roads & outer 5 highways cleanly using each corridor's signature color
  ctx.save();
  if (activeZone) ctx.globalAlpha = 0.22;
  BRANCH_ROADS.forEach((br) => {
    ctx.strokeStyle = br.color || 'rgba(45, 212, 191, 0.72)';
    ctx.lineWidth = showLabels ? (br.frames[0]?.isOuterHighway ? 4.8 * sc : 3.8 * sc) : 2.2;
    ctx.beginPath();
    for (let i = 0; i < br.frames.length; i += 4) {
      const f = br.frames[i], pt = toPt(f.x, f.z);
      if (i === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y);
    }
    const lf = br.frames[br.frames.length - 1], lpt = toPt(lf.x, lf.z);
    ctx.lineTo(lpt.x, lpt.y);
    ctx.stroke();
  });

  // Highlight Terowongan Batu on Tunnel Highway (BRANCH_ROADS[4], u = 0.36..0.54)
  if (BRANCH_ROADS[4]) {
    const tf = BRANCH_ROADS[4].frames[Math.floor(BRANCH_ROADS[4].frames.length * 0.45)];
    if (tf) {
      const tp = toPt(tf.x, tf.z);
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath(); ctx.arc(tp.x, tp.y, showLabels ? 6 * sc : 3, 0, Math.PI * 2); ctx.fill();
      if (showLabels) drawMapLabel(ctx, '🚇 Terowongan Batu', tp.x, tp.y, w, h, '#e2e8f0', `bold ${Math.round(9.5 * sc)}px sans-serif`, 10 * sc, 4 * sc);
    }
  }

  [
    { x: HUB_CEN_X, z: HUB_CEN_Z, lbl: 'Simpang Tengah' },
    { x: HUB_NORTH_X, z: HUB_NORTH_Z, lbl: 'Simpang Utara' }
  ].forEach((hb) => {
    const hp = toPt(hb.x, hb.z);
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(hp.x, hp.y, showLabels ? 5.2 * sc : 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2dd4bf'; ctx.lineWidth = 1.4 * sc; ctx.stroke();
    if (showLabels) drawMapLabel(ctx, hb.lbl, hp.x, hp.y, w, h, '#99f6e4', `bold ${Math.round(9.5 * sc)}px sans-serif`, 8 * sc, 3 * sc);
  });
  ctx.restore();

  const strokeZonePath = (zn) => {
    ctx.beginPath();
    const iStart = Math.floor(zn.tStart * ROAD_SAMPLES);
    const iEnd = Math.min(ROAD_SAMPLES, Math.ceil(zn.tEnd * ROAD_SAMPLES) + 2);
    for (let i = iStart; i <= iEnd; i += 4) {
      const f = roadFrames[i % ROAD_SAMPLES], pt = toPt(f.x, f.z);
      if (i === iStart) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
  };

  for (let z = 0; z < ZONES.length; z++) {
    const zn = ZONES[z];
    const isHl = activeZone && activeZone.id === zn.id;
    ctx.save();
    if (activeZone && !isHl) ctx.globalAlpha = 0.22;
    ctx.strokeStyle = zn.color;
    ctx.lineWidth = showLabels ? (isHl ? 9 * sc : 5.8 * sc) : 3.4;
    strokeZonePath(zn);
    ctx.restore();
  }

  if (activeZone && showLabels) {
    ctx.save();
    ctx.globalAlpha = 0.26 + pulse * 0.16;
    ctx.strokeStyle = activeZone.color;
    ctx.lineWidth = 28 * sc;
    strokeZonePath(activeZone);
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = '#ffffff';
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
      ctx.strokeStyle = activeZone.color; ctx.lineWidth = 3 * sc; ctx.stroke();
    });
    const mf = roadFrames[iMid], mp = toPt(mf.x, mf.z);
    drawMapLabel(ctx, `✨ ${activeZone.name}`, mp.x, mp.y, w, h, '#ffffff', `bold ${Math.round(12 * sc)}px sans-serif`, 14 * sc, -14 * sc);
    ctx.restore();
  }

  CHECKPOINTS.forEach((cp, idx) => {
    const f = roadFrames[cp.frameIdx], pt = toPt(f.x, f.z);
    const cpInHl = !activeZone || isTInZone(cp.t, activeZone);
    ctx.save();
    if (!cpInHl) ctx.globalAlpha = 0.34;
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(pt.x, pt.y, showLabels ? 7.2 * sc : 3.8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = cpInHl && activeZone ? activeZone.color : '#f8fafc';
    ctx.lineWidth = showLabels ? 2 * sc : 1.2; ctx.stroke();
    if (showLabels) {
      const lblOffsetY = cp.id === 1 ? -10 * sc : 4 * sc;
      drawMapLabel(ctx, `${idx + 1}. ${cp.label}`, pt.x, pt.y, w, h, '#f8fafc', `bold ${Math.round(10.5 * sc)}px sans-serif`, 10 * sc, lblOffsetY);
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
  if (showLabels) drawMapLabel(ctx, '☕ Warung Mbah Sari', wp.x, wp.y, w, h, '#fde68a', `bold ${Math.round(10.5 * sc)}px sans-serif`, 10 * sc, 15 * sc);
  ctx.restore();

  if (typeof story !== 'undefined' && story.mode === 'horror') {
    EXPLORE_ANCHOR_LIST.forEach((a) => {
      const ap = toPt(a.x, a.z);
      const inHl = !activeZone || (typeof a.t === 'number' && isTInZone(a.t, activeZone));
      const isVillageCenter = a.id === 'villageSouth' || a.id === 'villageMid' || a.id === 'villageNorth';
      const iconMap = {
        pasarMalam: '🛒 ', teaEstate: '🌿 ', garduTimur: '⚡ ',
        kiosBensinEceran: '⛽ ', bangunanKosongMakam: '🏚️ ',
        kuburanKeramat: '🪦 ', pabrikKayu: '🏭 ', menaraPandang: '🗼 ',
        pier: '⚓ '
      };
      const prefix = isVillageCenter ? '🏘️ ' : (iconMap[a.id] || '');
      ctx.save();
      if (!inHl) ctx.globalAlpha = 0.32;
      const isDangerPin = a.id === 'kuburanKeramat' || a.id === 'bangunanKosongMakam' || a.id === 'pabrikKayu';
      ctx.strokeStyle = isDangerPin ? 'rgba(248, 113, 113, 0.78)' : (a.id === 'kiosBensinEceran' ? 'rgba(52, 211, 153, 0.85)' : (isVillageCenter ? 'rgba(134, 239, 172, 0.78)' : 'rgba(251, 191, 36, 0.68)'));
      ctx.lineWidth = 1.5 * sc;
      ctx.beginPath(); ctx.arc(ap.x, ap.y, showLabels ? (isVillageCenter ? 7.5 : 8.5) * sc : (isVillageCenter ? 3.5 : 4.2), 0, Math.PI * 2); ctx.stroke();
      if (showLabels) {
        drawMapLabel(ctx, `${prefix}${a.name}`, ap.x, ap.y, w, h, isVillageCenter ? '#86efac' : '#fde68a', `bold ${Math.round(9.2 * sc)}px sans-serif`, 10 * sc, -4 * sc);
      }
      ctx.restore();
    });
    LONE_CAMPS.forEach((lc) => {
      const lp = toPt(lc.x, lc.z);
      const inHl = !activeZone || (typeof lc.t === 'number' && isTInZone(lc.t, activeZone));
      ctx.save();
      if (!inHl) ctx.globalAlpha = 0.32;
      ctx.fillStyle = '#c084fc';
      ctx.beginPath(); ctx.arc(lp.x, lp.y, showLabels ? 4.4 * sc : 2.4, 0, Math.PI * 2); ctx.fill();
      if (showLabels) drawMapLabel(ctx, `🔥 ${lc.name}`, lp.x, lp.y, w, h, '#e9d5ff', `bold ${Math.round(9 * sc)}px sans-serif`, 8 * sc, 3 * sc);
      ctx.restore();
    });
    GAS_STATIONS.forEach((gs) => {
      const gp = toPt(gs.x, gs.z);
      const inHl = !activeZone || (typeof gs.t === 'number' && isTInZone(gs.t, activeZone));
      const gHalf = showLabels ? 5.8 * sc : 3.4;
      ctx.save();
      if (!inHl) ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(gp.x - gHalf, gp.y - gHalf, gHalf * 2, gHalf * 2);
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.6 * sc;
      ctx.strokeRect(gp.x - gHalf, gp.y - gHalf, gHalf * 2, gHalf * 2);
      if (showLabels) drawMapLabel(ctx, `⛽ ${gs.name}`, gp.x, gp.y, w, h, '#86efac', `bold ${Math.round(10 * sc)}px sans-serif`, 10 * sc, 11 * sc);
      ctx.restore();
    });
    MUSHOLA_LIST.forEach((ms) => {
      const mp = toPt(ms.x, ms.z);
      const inHl = !activeZone || (typeof ms.t === 'number' && isTInZone(ms.t, activeZone));
      const r = showLabels ? 7.0 * sc : 3.8;
      ctx.save();
      if (!inHl) ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#0d9488';
      ctx.beginPath();
      ctx.moveTo(mp.x, mp.y - r);
      ctx.lineTo(mp.x + r, mp.y);
      ctx.lineTo(mp.x, mp.y + r);
      ctx.lineTo(mp.x - r, mp.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.6 * sc; ctx.stroke();
      if (showLabels) drawMapLabel(ctx, `🕌 ${ms.name}`, mp.x, mp.y, w, h, '#5eead4', `bold ${Math.round(10 * sc)}px sans-serif`, 10 * sc, -5 * sc);
      ctx.restore();
    });
    if (window.__GAME_SECTOR_SYS && Array.isArray(window.__GAME_SECTOR_SYS.SECTOR_BORDER_GATES)) {
      const seenGateKeys = new Set();
      window.__GAME_SECTOR_SYS.SECTOR_BORDER_GATES.forEach((gate) => {
        const gp = toPt(gate.x, gate.z);
        const r = showLabels ? 6.2 * sc : 3.4;
        ctx.save();
        ctx.fillStyle = gate.meta.accentCss || '#f59e0b';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.4 * sc;
        ctx.fillRect(gp.x - r, gp.y - r * 0.72, r * 2, r * 1.44);
        ctx.strokeRect(gp.x - r, gp.y - r * 0.72, r * 2, r * 1.44);
        if (showLabels && !seenGateKeys.has(gate.sectorKey)) {
          seenGateKeys.add(gate.sectorKey);
          drawMapLabel(ctx, `⛩️ ${gate.meta.code}: ${gate.meta.title}`, gp.x, gp.y, w, h, gate.meta.accentCss || '#fde68a', `bold ${Math.round(9.4 * sc)}px sans-serif`, 10 * sc, -8 * sc);
        }
        ctx.restore();
      });
    }
    if (!story.treeCleared && typeof fallenTreeObj !== 'undefined') {
      const ftp = toPt(fallenTreeObj.x, fallenTreeObj.z);
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.arc(ftp.x, ftp.y, showLabels ? 6 * sc : 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 1.5 * sc; ctx.stroke();
      if (showLabels) drawMapLabel(ctx, '🚧 Pohon Tumbang', ftp.x, ftp.y, w, h, '#fed7aa', `bold ${Math.round(10 * sc)}px sans-serif`, 10 * sc, 4 * sc);
    }
    if (!story.landslideCleared && typeof landslideObj !== 'undefined') {
      const lsp = toPt(landslideObj.x, landslideObj.z);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(lsp.x, lsp.y, showLabels ? 6 * sc : 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 1.5 * sc; ctx.stroke();
      if (showLabels) drawMapLabel(ctx, '🚧 Longsor Tebing', lsp.x, lsp.y, w, h, '#fecaca', `bold ${Math.round(10 * sc)}px sans-serif`, 10 * sc, 4 * sc);
    }
    if (!villageKeyItem.collected) {
      const kp = toPt(villageKeyItem.x, villageKeyItem.z);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(kp.x, kp.y, showLabels ? 4.5 * sc : 2.5, 0, Math.PI * 2); ctx.fill();
    }
    CLUES.forEach((cl) => {
      if (cl.collected) return;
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
  const isOnFoot = typeof player !== 'undefined' && player.onFoot;
  if (isOnFoot) {
    const carPt = toPt(car.x, car.z);
    ctx.save(); ctx.translate(carPt.x, carPt.y); ctx.rotate(-car.heading);
    ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.8 * sc;
    const cs = showLabels ? 7 * sc : 4;
    ctx.fillRect(-cs * 0.65, -cs, cs * 1.3, cs * 2);
    ctx.strokeRect(-cs * 0.65, -cs, cs * 1.3, cs * 2);
    ctx.restore();
    if (showLabels) drawMapLabel(ctx, '🚗 Mobil Parkir', carPt.x, carPt.y, w, h, '#cbd5e1', `bold ${Math.round(9.5 * sc)}px sans-serif`, 10 * sc, 13 * sc);
  }

  // High-visibility pulsing player marker (current position) drawn on top of everything
  const activeX = isOnFoot ? player.x : car.x;
  const activeZ = isOnFoot ? player.z : car.z;
  const activeHeading = isOnFoot ? player.yaw : car.heading;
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

  if (devTeleportEnabled && showLabels && mapHoverFrame) {
    const hp = toPt(mapHoverFrame.x, mapHoverFrame.z);
    ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2.5 * sc;
    ctx.beginPath(); ctx.arc(hp.x, hp.y, 10 * sc, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(74, 222, 128, 0.92)';
    ctx.beginPath(); ctx.arc(hp.x, hp.y, 4 * sc, 0, Math.PI * 2); ctx.fill();
    const hoverLbl = mapHoverFrame.isBranch ? mapHoverFrame.branchName : getZoneAtT(mapHoverFrame.t).name;
    drawMapLabel(ctx, `Pindah: ${hoverLbl}`, hp.x, hp.y, w, h, '#bbf7d0', `bold ${Math.round(11 * sc)}px sans-serif`, 13 * sc, -8 * sc);
  }
}

function drawMiniMap() { drawRouteMap(miniCtx, miniCanvas.width, miniCanvas.height, 16, false); }
function drawFullMap() { drawRouteMap(fullCtx, fullCanvas.width, fullCanvas.height, FULL_MAP_PAD, true); }

let devTeleportEnabled = false;
let devManualTimeOverride = false;
function syncBiomeTabHighlightUI() {
  const activeZoneId = hoveredBiomeId !== null ? hoveredBiomeId : selectedBiomeId;
  for (let z = 0; z < ZONES.length; z++) {
    const btn = document.getElementById(`zone-btn-${z}`);
    if (btn) btn.classList.toggle('highlighted', z === activeZoneId);
  }
}

function setDevTeleportEnabled(enabled) {
  devTeleportEnabled = !!enabled;
  document.body.classList.toggle('dev-mode-on', devTeleportEnabled);
  if (!devTeleportEnabled) {
    mapHoverFrame = null;
    devManualTimeOverride = false;
  }
  const btnTimeEl = document.getElementById('btn-time');
  if (btnTimeEl) btnTimeEl.style.display = devTeleportEnabled ? '' : 'none';
  const devTimeEl = document.getElementById('dev-time-controls');
  if (devTimeEl) devTimeEl.style.display = devTeleportEnabled ? 'block' : 'none';
  fullCanvas.style.cursor = devTeleportEnabled ? 'crosshair' : 'default';
  miniCanvas.style.cursor = devTeleportEnabled ? 'crosshair' : 'pointer';
  const tipEl = document.getElementById('minimap-tip');
  if (tipEl) tipEl.textContent = devTeleportEnabled ? '🛠️ Mode Dev: Klik rute untuk pindah' : 'Klik peta / Tab untuk perbesar';
  const mHint = document.getElementById('map-dev-hint');
  if (mHint) {
    mHint.textContent = devTeleportEnabled
      ? '🛠️ Mode Developer aktif: klik tab bioma untuk menyorot di peta, tombol Teleport untuk pindah, atau klik langsung di rute.'
      : 'Klik tab bioma di bawah untuk menyorot posisinya di peta (klik lagi untuk matikan sorotan). Panah cyan-emas = Posisi Kamu.';
    mHint.style.color = devTeleportEnabled ? '#fde68a' : '#a3b5aa';
  }
  if (mapModal.classList.contains('open')) drawFullMap();
}

const zoneListEl = document.getElementById('zone-list');
ZONES.forEach((zn) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'zone-btn'; btn.id = `zone-btn-${zn.id}`;
  btn.style.setProperty('--zone-color', zn.color);
  btn.innerHTML = `<div class="zone-btn-head"><strong style="color:${zn.color}">${zn.name}</strong><div class="zone-pill-row"><span class="zone-mini-tag tag-pos">Lokasi</span><span class="zone-mini-tag tag-hl">Disorot</span></div></div><span class="zone-desc">${zn.desc}</span><span class="zone-tp-btn">⚡ Pindah ke Bioma</span>`;
  const tpBtn = btn.querySelector('.zone-tp-btn');
  if (tpBtn) {
    tpBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (!devTeleportEnabled) return;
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
  const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
  mapZoom = Math.max(0.85, Math.min(4.2, mapZoom * factor));
  if (mapModal.classList.contains('open')) drawFullMap();
}, { passive: false });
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
    fullCanvas.style.cursor = devTeleportEnabled ? 'crosshair' : 'grab';
  }
});
document.getElementById('btn-map-zoom-in').addEventListener('click', () => {
  mapZoom = Math.min(4.2, mapZoom * 1.25); if (mapModal.classList.contains('open')) drawFullMap();
});
document.getElementById('btn-map-zoom-out').addEventListener('click', () => {
  mapZoom = Math.max(0.85, mapZoom / 1.25); if (mapModal.classList.contains('open')) drawFullMap();
});
document.getElementById('btn-map-zoom-reset').addEventListener('click', () => {
  mapZoom = 1.0; mapPanX = 0; mapPanZ = 0; if (mapModal.classList.contains('open')) drawFullMap();
});
fullCanvas.addEventListener('mousemove', (e) => {
  if (!devTeleportEnabled || isDraggingMap) return;
  mapHoverFrame = getMapHoverFrameFromEvent(fullCanvas, FULL_MAP_PAD, e);
  if (mapModal.classList.contains('open')) drawFullMap();
});
fullCanvas.addEventListener('mouseleave', () => {
  mapHoverFrame = null;
  if (mapModal.classList.contains('open')) drawFullMap();
});
fullCanvas.addEventListener('click', (e) => {
  if (mapDragMoved || !devTeleportEnabled) return;
  const target = getMapHoverFrameFromEvent(fullCanvas, FULL_MAP_PAD, e);
  if (target) {
    teleportToRoadFrame(target, target.isBranch ? target.branchName : getZoneAtT(target.t).name);
    toggleFullMap(false);
  }
});

miniCanvas.addEventListener('click', (e) => {
  e.stopPropagation();
  if (!devTeleportEnabled) {
    if (gameStarted) toggleFullMap(true);
    return;
  }
  const target = getMapHoverFrameFromEvent(miniCanvas, 16, e);
  if (target) {
    if (!gameStarted) startOrResumeGame();
    teleportToRoadFrame(target, target.isBranch ? target.branchName : getZoneAtT(target.t).name);
  }
});

const modeModal = document.getElementById('mode-modal');
let rotateHintDismissed = false;

const story = {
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
  clockMinutes: 17 * 60 + 25,
  weatherMode: 'clear',
  weatherTimer: 8,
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
  substationFixed: false
};
window.story = story;
const endingCutscene = { active: false, timer: 0, duration: 12.2, step: -1, isTrueEnd: false };
let storyQueue = [];
function queueStoryBeats(beats) {
  storyQueue = beats.slice();
  if (storyQueue.length > 0 && !player.inDialogue) {
    const first = storyQueue.shift();
    showSubtitle(first.speaker, first.text, null, first.duration || 4.8);
  }
}
function startHorrorPrologue() {
  if (story.mode !== 'horror' || story.prologuePlayed) return;
  story.prologuePlayed = true;
  const sc = document.getElementById('story-curtain');
  if (sc) {
    document.getElementById('curtain-time').textContent = '17:15 WIB • Hutan Alas Kabut, Jalur Selatan';
    document.getElementById('curtain-quote').textContent = '"Kabut sore mulai turun lebih cepat dari biasanya..."';
    sc.classList.add('show');
    setTimeout(() => sc.classList.remove('show'), 2200);
  }
  sound.playHorrorSting();
  queueStoryBeats([
    {
      speaker: 'Narator',
      text: 'Pukul 17.15 WIB — Menjelang senja di Jalur Selatan, sinyal ponsel putus total dan kabut dingin mulai turun menyelimuti hutan.',
      duration: 4.8
    },
    {
      speaker: 'Pengemudi',
      text: '"Pesan suara terakhir Raka terputus di tengah jalan: katanya kabut mendadak gelap dan ada yang mengetuk kaca mobilnya..."',
      duration: 5.4
    },
    {
      speaker: 'Pengemudi',
      text: '"Sebelum malam benar-benar gelap dan hujan turun, aku harus mampir ke Warung Mbah Sari di depan untuk mencari tahu ke mana Raka pergi."',
      duration: 5.6
    }
  ]);
}

const WARUNG_LORE = [
  '"Di Hutan Rindang ada Pondok Pembalak lama, di Lembah ada Perkampungan Tua yang ditinggal warga, lalu Dermaga Danau dan tanjakan Hutan Pinus tempat terakhir mobil Raka."',
  '"Rumah Tetua di pojok Perkampungan Tua biasanya digembok. Cari kuncinya di sekitar Pos Ronda atau sumur sebelum masuk—tapi hati-hati, penjaganya sensitif terhadap cahaya senter dan langkah lari!"',
  '"Saat mendengar langkahmu berderik atau detak jantung memburu, matikan senter (L), masuk semak atau dalam rumah kosong lalu jongkok (C) sampai dia menjauh!"'
];

const HORROR_MONOLOGUES = [
  'Apa itu tadi di pinggir jalan?! Kayak ada bayangan putih terikat di balik pohon...',
  'Bukan orang... kain kafannya kotor berlumur tanah, dan matanya merah menatap ke sini!',
  'Radio mobil sampai mendesis sendiri... Pasti ada sosok itu di sekitar sini!',
  'Muncul lagi di kelokan berkabut?! Tenangkan dirimu, jangan sampai setirnya oleng...',
  'Jantungku berdebar kencang... Rasanya dia terus mengawasi dari balik gelapnya hutan.',
  'Sedikit lagi sampai... Jangan menoleh ke spion, fokus ke jalan dan keluar dari hutan ini!'
];

const player = {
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
  talkingTarget: null
};

// 3D First-Person Fuel Bottle attached to camera when walking out-of-fuel
scene.add(camera);
const heldBottleGroup = new THREE.Group();
heldBottleGroup.position.set(0.30, -0.25, -0.46);
heldBottleGroup.rotation.set(-0.22, -0.15, 0.14);
const bShell = new THREE.Mesh(
  new THREE.CylinderGeometry(0.052, 0.056, 0.17, 12),
  new THREE.MeshStandardMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.42, roughness: 0.18, metalness: 0.1 })
);
heldBottleGroup.add(bShell);
const bNeck = new THREE.Mesh(
  new THREE.CylinderGeometry(0.020, 0.048, 0.045, 10),
  bShell.material
);
bNeck.position.y = 0.105; heldBottleGroup.add(bNeck);
const bCap = new THREE.Mesh(
  new THREE.CylinderGeometry(0.022, 0.022, 0.024, 10),
  new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 })
);
bCap.position.y = 0.138; heldBottleGroup.add(bCap);
const bottleLiquidMesh = new THREE.Mesh(
  new THREE.CylinderGeometry(0.046, 0.049, 0.12, 12),
  new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x16a34a, emissiveIntensity: 0.35, roughness: 0.25 })
);
bottleLiquidMesh.position.y = -0.018;
bottleLiquidMesh.visible = false;
heldBottleGroup.add(bottleLiquidMesh);
heldBottleGroup.visible = false;
camera.add(heldBottleGroup);

// World position of Mbah Sari's head & counter spot for facing & interaction range
warungGroup.updateMatrixWorld(true);
const _mbahWorldPos = new THREE.Vector3();
if (mbahHeadGroup) mbahHeadGroup.getWorldPosition(_mbahWorldPos);
else _mbahWorldPos.set(WARUNG_POS.x, WARUNG_POS.y + 1.4, WARUNG_POS.z);

let subtitleTimer = 0;
let activeDialogueChoices = null;

function showSubtitle(speaker, text, choices = null, duration = 4.6) {
  const box = document.getElementById('subtitle-box');
  const spkEl = document.getElementById('sub-speaker');
  const txtEl = document.getElementById('sub-text');
  const chEl = document.getElementById('sub-choices');
  spkEl.textContent = speaker;
  spkEl.classList.toggle('driver', speaker === 'Pengemudi');
  txtEl.textContent = text;
  chEl.innerHTML = '';
  activeDialogueChoices = choices;
  if (choices && choices.length > 0) {
    box.classList.add('interactive');
    subtitleTimer = 0;
    choices.forEach((ch, idx) => {
      const btn = document.createElement('button');
      btn.className = 'sub-choice-btn' + (ch.isLeave ? ' leave' : '');
      btn.textContent = ch.label;
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        sound.init();
        ch.onSelect();
      });
      chEl.appendChild(btn);
    });
  } else {
    box.classList.remove('interactive');
    subtitleTimer = duration;
  }
  box.classList.add('show');
}

function hideSubtitle() {
  const box = document.getElementById('subtitle-box');
  box.classList.remove('show', 'interactive');
  document.getElementById('sub-choices').innerHTML = '';
  activeDialogueChoices = null;
  subtitleTimer = 0;
}

function getWarungMainChoices() {
  return [
    {
      label: '1. ☕ Pesan Kopi Panas (+Fokus)',
      onSelect: () => {
        story.sanity = Math.min(100, story.sanity + 45);
        updateStoryUI();
        sound.playCheckpointChime();
        showSubtitle('Mbah Sari', '"Ini kopi tubruk panasnya, diminum pelan-pelan biar pikiranmu tenang lagi di jalan berkabut." (+45% Fokus)', [
          { label: 'Pengemudi: "Makasih, Mbah... hangat sekali." (Lanjut ngobrol)', onSelect: () => showWarungMenuLine('"Ada lagi yang kamu perlukan sebelum berangkat?"') },
          { label: 'E. Kembali jalan kaki ke mobil', isLeave: true, onSelect: closeWarungDialogue }
        ]);
      }
    },
    {
      label: player.carryingEmptyBottle ? '2. ⛽ Isi Botol Bensin Penuh' : '2. ⛽ Isi Bensin Penuh',
      onSelect: () => {
        if (player.carryingEmptyBottle) {
          player.carryingEmptyBottle = false;
          player.carryingFullBottle = true;
          updateStoryUI();
          sound.playCheckpointChime();
          showSubtitle('Mbah Sari', '"Ini botolnya Mbah isi penuh bensin! Hati-hati jalan kaki kembali ke mobilmu, malam ini sering ada yang menguntit di tepi jalan."', [
            { label: 'Pengemudi: "Terima kasih, Mbah! Aku balik ke mobil dulu."', isLeave: true, onSelect: closeWarungDialogue }
          ]);
          return;
        }
        story.fuel = 100;
        story.lowFuelWarned = false;
        story.emptyFuelWarned = false;
        updateStoryUI();
        sound.playCheckpointChime();
        showSubtitle('Mbah Sari', '"Sudah Mbah isikan penuh dari jeriken cadangan. Jangan sampai mogok di kelokan jurang ya." (Bensin 100%)', [
          { label: 'Pengemudi: "Siap Mbah, terima kasih banyak." (Lanjut ngobrol)', onSelect: () => showWarungMenuLine('"Tangki sudah aman. Mau tanya sesuatu lagi?"') },
          { label: 'E. Kembali jalan kaki ke mobil', isLeave: true, onSelect: closeWarungDialogue }
        ]);
      }
    },
    {
      label: '3. 🗣️ Tanya soal Kabut & Raka',
      onSelect: () => {
        const line = WARUNG_LORE[story.loreIdx % WARUNG_LORE.length];
        story.loreIdx++;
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

function showWarungMenuLine(line) {
  showSubtitle('Mbah Sari', line, getWarungMainChoices());
}

function startWarungDialogue() {
  storyQueue.length = 0;
  story.visitedWarung = true;
  player.inDialogue = true;
  player.talkingTarget = { x: _mbahWorldPos.x, z: _mbahWorldPos.z };
  touchState.left = false; touchState.right = false; touchState.gas = false; touchState.brake = false; touchState.sprint = false;
  updateStoryUI();
  if (story.cluesFound >= 5 && !story.finished) {
    showSubtitle('Mbah Sari', `"Kamu sudah membawa ${story.cluesFound} dari 6 bukti Raka... Waktunya keluar menuju fajar! Mau istirahat sebentar atau selesaikan perjalanan sekarang?"`, [
      { label: '1. 🌅 Selesaikan Misi Sekarang', onSelect: () => { closeWarungDialogue(); triggerEnding(); } },
      { label: '2. ☕ Minum Kopi & Cek Pilihan Warung', onSelect: () => showWarungMenuLine('"Silakan, ambil napas dulu..."') },
      { label: 'E. 🚶 Pamit ke Mobil', isLeave: true, onSelect: closeWarungDialogue }
    ]);
  } else if (story.cluesFound > 0) {
    showWarungMenuLine(`"Kamu sudah ketemu ${story.cluesFound} dari 6 barang Raka! Terus periksa Pondok, Perkampungan Tua, Dermaga, dan Pinus—jangan lupa temui Pak Darma di Kampung Tengah kalau belum."`);
  } else {
    showSubtitle('Pengemudi', '"Permisi Mbah... Langit sudah mulai gelap. Apa Mbah lihat mobil teman saya Raka lewat sini?"', [
      {
        label: 'E / Lanjut percakapan...',
        onSelect: () => showWarungMenuLine('"Tadi sore mobil Raka melaju ke arah jalan cabang tengah! Temui dulu Pak Darma (Tetua Kampung Tengah Kabut) di jalur tengah—beliau yang paham kenapa kabut ini mengurung orang hilang dan benda apa yang harus kamu kumpulkan."')
      }
    ]);
  }
}

function closeWarungDialogue() {
  player.inDialogue = false;
  player.talkingTarget = null;
  hideSubtitle();
}

function getDynamicClueHintText() {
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

function describeDirectionFromNpc(fromX, fromZ, toX, toZ) {
  const dx = toX - fromX, dz = toZ - fromZ;
  const distM = Math.round(Math.hypot(dx, dz));
  const distLabel = distM >= 1000 ? `${(distM / 1000).toFixed(1).replace('.', ',')} km` : `${distM} meter`;
  const deg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
  const dirs = ['Utara', 'Timur Laut', 'Timur', 'Tenggara', 'Selatan', 'Barat Daya', 'Barat', 'Barat Laut'];
  const cardinal = dirs[Math.round(deg / 45) % 8];
  return `${cardinal} (~${distLabel})`;
}

function showNpcWayfindingMenu(npc) {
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

function getNpcDialogChoices(npc) {
  const choices = [];
  if (npc.id === 'mangUjang' && !story.treeCleared && !story.hasChainsaw) {
    choices.push({
      label: '🪚 Pinjam Gergaji Mesin untuk Pohon Tumbang',
      onSelect: () => {
        story.hasChainsaw = true;
        if (typeof chainsawPickup !== 'undefined') {
          chainsawPickup.collected = true;
          chainsawPickup.mesh.visible = false;
        }
        updateStoryUI();
        sound.playCheckpointChime();
        showSubtitle('Mang Ujang', '"Nah, ini gergaji mesinku masih penuh bensinnya! Pakai saja untuk memotong pohon tumbang besar di jalan utama Lembah Timur. Hati-hati saat turun di jalan gelap!"', [
          { label: '↩️ Kembali ke obrolan', onSelect: () => showSubtitle(npc.name, '"Ada lagi yang mau ditanyakan?"', getNpcDialogChoices(npc)) },
          { label: 'E. 🚶 Terima kasih, aku ke pohon tumbang!', isLeave: true, onSelect: closeWarungDialogue }
        ]);
      }
    });
  }
  if (npc.id === 'pakHendra' && !story.landslideCleared && !story.hasShovel) {
    choices.push({
      label: '⛏️ Pinjam Sekop & Linggis untuk Longsor Tebing',
      onSelect: () => {
        story.hasShovel = true;
        if (typeof shovelPickup !== 'undefined') {
          shovelPickup.collected = true;
          shovelPickup.mesh.visible = false;
        }
        updateStoryUI();
        sound.playCheckpointChime();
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
        story.metElder = true;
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
      label: player.carryingEmptyBottle ? '1. ⛽ Isi Botol Bensin Penuh' : (npc.isFuelVendor ? '1. ⛽ Beli Bensin Eceran (Isi Penuh 100%)' : '1. ⛽ Isi Tangki Mobil Penuh (100%)'),
      onSelect: () => {
        if (player.carryingEmptyBottle) {
          player.carryingEmptyBottle = false;
          player.carryingFullBottle = true;
          updateStoryUI();
          sound.playCheckpointChime();
          showSubtitle(npc.name, '"Ini bensinnya sudah penuh di botolmu. Jalan cepat tapi tetap waspada ya—kadang ada pocong mengikuti orang jalan kaki di hutan!"', [
            { label: 'E. 🚶 Terima kasih, balik ke mobil!', isLeave: true, onSelect: closeWarungDialogue }
          ]);
        } else {
          story.fuel = 100;
          story.lowFuelWarned = false;
          story.emptyFuelWarned = false;
          updateStoryUI();
          sound.playCheckpointChime();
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
  const idxOffset = (npc.isGasKeeper ? 1 : 0) + (npc.isFuelVendor ? 1 : 0);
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
          story.sanity = Math.min(100, story.sanity + 22);
          updateStoryUI();
          sound.playCheckpointChime();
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

function startNpcDialogue(npc) {
  storyQueue.length = 0;
  player.inDialogue = true;
  player.talkingTarget = { x: npc.x, z: npc.z };
  touchState.left = false; touchState.right = false; touchState.gas = false; touchState.brake = false; touchState.sprint = false;
  if (npc.id === 'pakDarma' && !story.metElder) {
    story.metElder = true;
    updateStoryUI();
    sound.playCheckpointChime();
    showSubtitle(`${npc.name} (Tetua Kampung Tengah)`, '"Akhirnya kamu datang juga. Kamu pasti mencari Raka, kan? Dengar—kabut yang makin gelap malam ini mengikat langkahnya lewat 6 barang miliknya yang tercecer. Kumpulkan semua barang itu untuk memutus ikatan Lingkaran Kabut! Oh ya, jalan utama Lembah Timur juga tertutup pohon tumbang—pinjam gergaji ke Mang Ujang di Simpang Tengah!"', getNpcDialogChoices(npc));
    return;
  }
  showSubtitle(`${npc.name} (${npc.role})`, npc.greeting, getNpcDialogChoices(npc));
}

function syncTouchLayoutForFoot() {
  const isTouchMode = controlMode === 'touch-btn' || controlMode === 'touch-wheel' || controlMode === 'gyro';
  if (!isTouchMode) return;
  document.getElementById('touch-steer-pad').style.display = (player.onFoot || controlMode === 'touch-btn') ? 'flex' : 'none';
  document.getElementById('touch-wheel-pad').classList.toggle('active', !player.onFoot && controlMode === 'touch-wheel');
  document.getElementById('touch-gyro-badge').style.display = (!player.onFoot && controlMode === 'gyro') ? 'flex' : 'none';
  const driftBtn = document.getElementById('touch-drift');
  if (driftBtn) driftBtn.style.display = player.onFoot ? 'none' : 'inline-flex';
  ['touch-flashlight', 'touch-crouch', 'touch-sprint'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('show', player.onFoot);
  });
  const flBtn = document.getElementById('touch-flashlight');
  if (flBtn) flBtn.classList.toggle('on', player.flashlightOn);
  const crBtn = document.getElementById('touch-crouch');
  if (crBtn) crBtn.classList.toggle('on', player.crouching);
  const gLbl = document.getElementById('lbl-touch-gas');
  const bLbl = document.getElementById('lbl-touch-brake');
  if (gLbl) gLbl.textContent = player.onFoot ? 'MAJU' : 'GAS';
  if (bLbl) bLbl.textContent = player.onFoot ? 'MUNDUR' : 'REM';
}

function triggerPocongAmbush(centerX, centerZ, zoneObj, immediateChase = true, isRoadStalk = false) {
  if (story.mode !== 'horror') return;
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
  hunterPocong.y = computeWorldTerrainHeight(spawnPt.x, spawnPt.z);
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
    sound.playHorrorSting();
    story.flickerTimer = 1.25;
  }
}

function deactivateHunterPocong() {
  hunterPocong.active = false;
  hunterPocong.roadStalk = false;
  hunterPocong.state = 'idle';
  hunterPocong.alertTimer = 0;
  hunterPocong.mesh.visible = false;
}

function exitCarToFoot() {
  if (player.onFoot) return;
  car.speed = 0;
  car.knockVx = 0;
  car.knockVz = 0;
  cruiseEnabled = false;
  document.getElementById('btn-cruise').classList.remove('active');
  player.onFoot = true;
  player.inDialogue = false;
  player.crouching = false;
  player.isHidden = false;
  player.lingerTimer = 0;
  player.roadAmbushTimer = 0;
  if (story.mode === 'horror' && story.fuel <= 0.2 && !player.carryingFullBottle) {
    player.carryingEmptyBottle = true;
  }
  player.flashlightOn = timeIdx >= 3; // Auto switch on pocket flashlight in night/fog
  cockpitGroup.visible = false;
  exteriorBodyGroup.visible = true;
  const cosH = Math.cos(car.heading), sinH = Math.sin(car.heading);
  player.x = car.x - cosH * 1.75;
  player.z = car.z + sinH * 1.75;
  player.y = computeWorldTerrainHeight(player.x, player.z);
  if (story.nearWarung) {
    player.yaw = Math.atan2(player.x - _mbahWorldPos.x, player.z - _mbahWorldPos.z);
  } else {
    player.yaw = car.heading;
  }
  player.pitch = -0.02;
  player.bobPhase = 0;
  syncTouchLayoutForFoot();
  if (player.carryingEmptyBottle) {
    showSubtitle('Pengemudi', '"Botol kosong sudah kubawa. Aku harus jalan menyusuri hutan mencari Pom Bensin terdekat (ikon ⛽ di peta)!"', null, 5.2);
  } else if (story.nearWarung) {
    showSubtitle('Pengemudi', '"Ada Warung Mbah Sari... Coba jalan ke konter dan ngobrol dulu."', null, 3.8);
  } else {
    const nearZ = exploreZones.find((ez) => Math.hypot(car.x - ez.x, car.z - ez.z) < ez.radius + 22);
    if (nearZ) {
      showSubtitle('Pengemudi', `"Jalan kaki masuk ke ${nearZ.name}... Nyalakan/matikan senter (L) dan hati-hati."`, null, 4.2);
    }
  }
}

function enterCarFromFoot() {
  if (!player.onFoot) return;
  closeWarungDialogue();
  const refilledFromBottle = player.carryingFullBottle;
  if (refilledFromBottle) {
    story.fuel = Math.max(story.fuel, 45);
    story.lowFuelWarned = false;
    story.emptyFuelWarned = false;
  }
  player.onFoot = false;
  player.crouching = false;
  player.flashlightOn = false;
  player.isHidden = false;
  player.carryingEmptyBottle = false;
  player.carryingFullBottle = false;
  player.caughtTimer = 0;
  heldBottleGroup.visible = false;
  document.getElementById('jumpscare-flash').classList.remove('active');
  flashlightSpot.intensity = 0;
  deactivateHunterPocong();
  exteriorBodyGroup.visible = false;
  cockpitGroup.visible = camMode === 0;
  mouseState.lookYaw = 0;
  mouseState.lookPitch = 0;
  syncTouchLayoutForFoot();
  if (refilledFromBottle) {
    sound.playCheckpointChime();
    showSubtitle('Pengemudi', '"Bensin dari botol berhasil dituang! Mesinnya menyala lagi—sebaiknya langsung isi penuh saat lewat Pom Bensin atau Warung."', null, 5.0);
  }
}

function getAvailableAction() {
  if (isPaused || player.caughtTimer > 0) return null;
  if (player.onFoot) {
    if (player.inDialogue) {
      if (activeDialogueChoices && activeDialogueChoices.length === 1) {
        return { type: 'dialogue-next', label: 'Lanjutkan Percakapan' };
      }
      return { type: 'dialogue-close', label: 'Tutup Obrolan' };
    }
    // Chainsaw pickup at Pondok Pembalak
    if (story.mode === 'horror' && !story.hasChainsaw && !story.treeCleared && typeof chainsawPickup !== 'undefined' && !chainsawPickup.collected && Math.hypot(player.x - chainsawPickup.x, player.z - chainsawPickup.z) < 2.8) {
      return { type: 'take-chainsaw', label: 'Ambil Gergaji Mesin' };
    }
    // Shovel & crowbar pickup at SPBU Pinus
    if (story.mode === 'horror' && !story.hasShovel && !story.landslideCleared && typeof shovelPickup !== 'undefined' && !shovelPickup.collected && Math.hypot(player.x - shovelPickup.x, player.z - shovelPickup.z) < 2.8) {
      return { type: 'take-shovel', label: 'Ambil Sekop & Linggis' };
    }
    // Fallen tree roadblock interaction
    if (!story.treeCleared && typeof fallenTreeObj !== 'undefined') {
      const ftf = fallenTreeObj.frame;
      const dx = player.x - fallenTreeObj.x, dz = player.z - fallenTreeObj.z;
      const lDist = Math.abs(dx * ftf.tx + dz * ftf.tz);
      const rDist = Math.abs(dx * ftf.rx + dz * ftf.rz);
      if (lDist < 5.2 && rDist < 26.0) {
        return { type: story.hasChainsaw ? 'clear-tree' : 'inspect-tree', label: story.hasChainsaw ? '🪚 Potong & Singkirkan Pohon Tumbang' : 'Periksa Pohon Tumbang' };
      }
    }
    // Landslide roadblock interaction
    if (!story.landslideCleared && typeof landslideObj !== 'undefined') {
      const lsf = landslideObj.frame;
      const dx = player.x - landslideObj.x, dz = player.z - landslideObj.z;
      const lDist = Math.abs(dx * lsf.tx + dz * lsf.tz);
      const rDist = Math.abs(dx * lsf.rx + dz * lsf.rz);
      if (lDist < 5.8 && rDist < 22.0) {
        return { type: story.hasShovel ? 'clear-landslide' : 'inspect-landslide', label: story.hasShovel ? '⛏️ Bersihkan Longsoran Tebing' : 'Periksa Longsoran Tebing' };
      }
    }
    // Key pickup
    if (story.mode === 'horror' && !villageKeyItem.collected && Math.hypot(player.x - villageKeyItem.x, player.z - villageKeyItem.z) < 2.6) {
      return { type: 'take-key', label: 'Ambil Kunci Rumah Tetua' };
    }
    // Locked door interaction
    if (villageDoorObj && !villageDoorObj.unlocked && Math.hypot(player.x - villageDoorObj.x, player.z - villageDoorObj.z) < 2.7) {
      return { type: 'unlock-door', label: villageKeyItem.collected ? 'Buka Gembok Rumah Tetua' : 'Terkunci (Butuh Kunci di Kampung)' };
    }
    // Clue pickup
    if (story.mode === 'horror') {
      for (let i = 0; i < CLUES.length; i++) {
        const cl = CLUES[i];
        if (!cl.collected && Math.hypot(player.x - cl.x, player.z - cl.z) < 2.7) {
          return { type: 'take-clue', clue: cl, label: `Ambil ${cl.title}` };
        }
      }
    }
    // Dynamic outer sector interactables
    if (window.__GAME_SECTOR_SYS && Array.isArray(window.__GAME_SECTOR_SYS.activeSectorInteractables)) {
      const secList = window.__GAME_SECTOR_SYS.activeSectorInteractables;
      for (let i = 0; i < secList.length; i++) {
        const it = secList[i];
        if (it.canInteract && it.canInteract() && Math.hypot(player.x - it.x, player.z - it.z) < (it.radius || 3.5)) {
          return { type: 'sector-interact', sectorItem: it, label: typeof it.label === 'function' ? it.label() : it.label };
        }
      }
    }
    let nearNpc = null, nearNpcDist = 4.5;
    for (let i = 0; i < NPCS.length; i++) {
      const n = NPCS[i];
      const nd = Math.hypot(player.x - n.x, player.z - n.z);
      if (nd < nearNpcDist) { nearNpcDist = nd; nearNpc = n; }
    }
    const distMbah = Math.hypot(player.x - _mbahWorldPos.x, player.z - _mbahWorldPos.z);
    const distCar = Math.hypot(player.x - car.x, player.z - car.z);
    if (distMbah < 4.8) return { type: 'talk-mbah', label: 'Ngobrol dengan Mbah Sari' };
    if (nearNpc) return { type: 'talk-npc', npc: nearNpc, label: `Ngobrol dengan ${nearNpc.name}` };
    if (distCar < 4.4) {
      if (player.carryingFullBottle) return { type: 'enter-car', label: 'Tuang Botol Bensin & Masuk Mobil' };
      if (story.mode === 'horror' && story.fuel <= 0.2) return { type: 'enter-car', label: 'Masuk Mobil (Bensin Kosong)' };
      return { type: 'enter-car', label: 'Masuk ke Mobil (Zona Aman)' };
    }
    return null;
  }
  const speedAbs = Math.abs(car.speed);
  if (story.mode === 'horror' && story.fuel <= 0.2 && speedAbs < 5.0) return { type: 'exit-car', label: 'Turun Bawa Botol Cari Pom Bensin' };
  if (story.nearWarung && speedAbs < 6.5) return { type: 'exit-car', label: 'Turun & Jalan ke Warung' };
  const nearExp = exploreZones.find((ez) => Math.hypot(car.x - ez.x, car.z - ez.z) < ez.radius + 20);
  if (nearExp && speedAbs < 7.0) return { type: 'exit-car', label: `Turun Masuk ${nearExp.name}` };
  if (window.__GAME_SECTOR_SYS && Array.isArray(window.__GAME_SECTOR_SYS.activeSectorInteractables) && speedAbs < 6.5) {
    const nearSecIt = window.__GAME_SECTOR_SYS.activeSectorInteractables.find((it) => it.canInteract && it.canInteract() && Math.hypot(car.x - it.x, car.z - it.z) < (it.radius || 3.5) + 12.0);
    if (nearSecIt) return { type: 'exit-car', label: 'Turun Jalankan Misi Sektor' };
  }
  const nearLoneNpc = NPCS.find((n) => Math.hypot(car.x - n.x, car.z - n.z) < 20);
  if (nearLoneNpc && speedAbs < 6.5) return { type: 'exit-car', label: `Turun & Temui ${nearLoneNpc.name}` };
  if (!story.treeCleared && typeof fallenTreeObj !== 'undefined' && Math.hypot(car.x - fallenTreeObj.x, car.z - fallenTreeObj.z) < 15 && speedAbs < 6.5) {
    return { type: 'exit-car', label: story.hasChainsaw ? 'Turun Potong Pohon Tumbang' : 'Turun Periksa Pohon Tumbang' };
  }
  if (!story.landslideCleared && typeof landslideObj !== 'undefined' && Math.hypot(car.x - landslideObj.x, car.z - landslideObj.z) < 15 && speedAbs < 6.5) {
    return { type: 'exit-car', label: story.hasShovel ? 'Turun Bersihkan Longsoran' : 'Turun Periksa Longsor Tebing' };
  }
  if (speedAbs < 1.2) return { type: 'exit-car', label: 'Turun dari Mobil' };
  return null;
}

function executeAction(act) {
  if (!act) return;
  sound.init();
  if (act.type === 'exit-car') exitCarToFoot();
  else if (act.type === 'enter-car') enterCarFromFoot();
  else if (act.type === 'talk-mbah') startWarungDialogue();
  else if (act.type === 'talk-npc' && act.npc) startNpcDialogue(act.npc);
  else if (act.type === 'take-chainsaw') {
    story.hasChainsaw = true;
    if (typeof chainsawPickup !== 'undefined') {
      chainsawPickup.collected = true;
      chainsawPickup.mesh.visible = false;
    }
    sound.playUnlock();
    showSubtitle('Pengemudi', '"Gergaji mesin! Ini cukup kuat untuk memotong pohon tumbang yang menutup jalan Lembah Timur."', null, 4.8);
    updateStoryUI();
  } else if (act.type === 'inspect-tree') {
    story.treeInspected = true;
    sound.playNoiseTrap(false);
    showSubtitle('Pengemudi', '"Batang pohon tumbang ini terlalu besar untuk didorong! Aku butuh Gergaji Mesin—coba pinjam ke Mang Ujang di Simpang Tengah atau cari di Pondok Pembalak."', null, 5.6);
    updateStoryUI();
  } else if (act.type === 'clear-tree') {
    story.treeCleared = true;
    if (typeof fallenTreeObj !== 'undefined') fallenTreeObj.group.visible = false;
    walkBoxes.forEach((wb) => { if (wb.keyTag === 'fallen-tree-block') wb.enabled = false; });
    sound.playCheckpointChime();
    showSubtitle('Pengemudi', '"Brrmmm—KRAK! Batang pohon tumbang berhasil dipotong dan disingkirkan. Jalan utama kembali terbuka!"', null, 5.2);
    updateStoryUI();
  } else if (act.type === 'take-shovel') {
    story.hasShovel = true;
    if (typeof shovelPickup !== 'undefined') {
      shovelPickup.collected = true;
      shovelPickup.mesh.visible = false;
    }
    sound.playUnlock();
    showSubtitle('Pengemudi', '"Sekop baja dan linggis! Ini bisa dipakai untuk membongkar batu longsoran di Jurang Tebing Sempit."', null, 4.8);
    updateStoryUI();
  } else if (act.type === 'inspect-landslide') {
    story.landslideInspected = true;
    sound.playNoiseTrap(false);
    showSubtitle('Pengemudi', '"Tebing longsor menutup seluruh badan jalan jurang! Aku butuh Sekop & Linggis—coba pinjam ke Pak Hendra di Pos Tepi Danau atau cari di SPBU Pegunungan Pinus."', null, 5.8);
    updateStoryUI();
  } else if (act.type === 'clear-landslide') {
    story.landslideCleared = true;
    if (typeof landslideObj !== 'undefined') landslideObj.group.visible = false;
    walkBoxes.forEach((wb) => { if (wb.keyTag === 'landslide-block') wb.enabled = false; });
    sound.playCheckpointChime();
    showSubtitle('Pengemudi', '"KRAK—! Batu besar dan tanah longsoran berhasil disingkirkan ke sisi tebing. Jalan jurang kembali bisa dilewati!"', null, 5.2);
    updateStoryUI();
  } else if (act.type === 'take-key') {
    villageKeyItem.collected = true;
    villageKeyItem.mesh.visible = false;
    sound.playUnlock();
    showSubtitle('Pengemudi', '"Kunci berkarat... Pasti ini kunci gembok Rumah Tetua di ujung kampung!"', null, 4.5);
    updateStoryUI();
  } else if (act.type === 'unlock-door') {
    if (villageKeyItem.collected) {
      villageDoorObj.unlocked = true;
      villageDoorObj.doorMesh.visible = false;
      villageDoorObj.lockMesh.visible = false;
      walkBoxes.forEach((wb) => { if (wb.keyTag === 'locked-house-door') wb.enabled = false; });
      sound.playUnlock();
      showSubtitle('Pengemudi', '"Pintunya terbuka... Baunya pengap, apa barang Raka ada di dalam?"', null, 4.2);
    } else {
      sound.playNoiseTrap(false);
      showSubtitle('Pengemudi', '"Digembok rapat... Kuncinya pasti tercecer di sekitar Pos Ronda atau rumah lain di kampung."', null, 4.2);
    }
  } else if (act.type === 'take-clue' && act.clue && !act.clue.collected) {
    const cl = act.clue;
    cl.collected = true;
    if (cl.mesh) cl.mesh.visible = false;
    story.cluesFound += 1;
    sound.playCollectClue();
    showSubtitle('Pengemudi', `"(${story.cluesFound}/6) ${cl.title}: ${cl.text}"`, null, 6.2);
    if (cl.highRisk) {
      const zObj = exploreZones.find((ez) => ez.id === cl.zoneId);
      triggerPocongAmbush(player.x, player.z, zObj, true);
    }
    updateStoryUI();
  } else if (act.type === 'sector-interact' && act.sectorItem) {
    act.sectorItem.onInteract();
  } else if (act.type === 'dialogue-next' && activeDialogueChoices && activeDialogueChoices[0]) {
    activeDialogueChoices[0].onSelect();
  } else if (act.type === 'dialogue-close') closeWarungDialogue();
}

function updateStoryUI() {
  const sh = document.getElementById('story-hud');
  const hv = document.getElementById('horror-vignette');
  const fh = document.getElementById('foot-hud-row');
  const isHorror = story.mode === 'horror';
  sh.style.display = isHorror ? 'flex' : 'none';
  if (!isHorror) {
    hv.style.opacity = '0';
    return;
  }
  document.getElementById('bar-fuel').style.width = `${Math.max(0, Math.min(100, story.fuel))}%`;
  document.getElementById('bar-sanity').style.width = `${Math.max(0, Math.min(100, story.sanity))}%`;
  document.getElementById('story-clues-badge').textContent = `${story.cluesFound}/6`;

  if (fh) {
    fh.classList.toggle('show', player.onFoot);
    if (player.onFoot) {
      document.getElementById('bar-stamina').style.width = `${Math.max(0, Math.min(100, player.stamina))}%`;
      const sb = document.getElementById('stealth-badge');
      const chased = hunterPocong.active && hunterPocong.state === 'chase';
      sb.className = 'stealth-pill ' + ((player.isHidden || player.inMushola) ? 'hidden-state' : (chased ? 'spotted-state' : ''));
      sb.textContent = player.inMushola ? '🕌 Aman (Mushola)' : (player.isHidden ? 'Tersembunyi' : (chased ? 'DIKEJAR!' : (player.crouching ? 'Mengendap' : 'Terlihat')));
      document.getElementById('foot-gear-badge').textContent = `🔦${player.flashlightOn ? 'On' : 'Off'}${villageKeyItem.collected ? ' 🔑' : ''}${story.hasChainsaw && !story.treeCleared ? ' 🪚' : ''}${story.hasShovel && !story.landslideCleared ? ' ⛏️' : ''}${player.carryingFullBottle ? ' ⛽Botol' : (player.carryingEmptyBottle ? ' 🧴Botol' : '')}`;
    }
  }

  const secSys = window.__GAME_SECTOR_SYS;
  const activeSecKey = secSys ? secSys.getActiveSectorKey() : null;
  const sectorMissions = {
    menara: {
      done: story.towerBeaconLit,
      label: 'Misi Kota Selatan: Nyalakan Suar Menara',
      tag: story.towerBeaconLit ? 'Menyala ✓' : (story.hasTowerFuse ? 'Sekring ✓' : 'Kota Selatan'),
      objHint: story.hasTowerFuse ? '🗼 Pasang Sekring di Panel Kaki Menara Pandang Selatan!' : '⚡ Cari Sekring Menara di pertokoan kota (u ~ 24%)!'
    },
    pabrik: {
      done: story.factoryArchiveOpened,
      label: 'Misi Pabrik Barat: Buka Loker Arsip D',
      tag: story.factoryArchiveOpened ? 'Selesai ✓' : (story.hasFactoryCard ? 'Kartu ✓' : 'Pabrik Kayu'),
      objHint: story.hasFactoryCard ? '🔐 Buka Loker Arsip Mandor di Hanggar Blok D!' : '🪪 Cari Kartu Mandor di Depot Kontainer Blok E (u ~ 75%)!'
    },
    pasar: {
      done: story.teaWarehouseChecked,
      label: 'Misi Pasar & Teh: Catatan Gudang Teh',
      tag: story.teaWarehouseChecked ? 'Selesai ✓' : 'Kebun Teh',
      objHint: '🌿 Temui Kang Asep & periksa Gudang Pengeringan Kebun Teh!'
    },
    kuburan: {
      done: story.cemeterySearched,
      label: 'Misi Makam Agung: Prasasti Cungkup',
      tag: story.cemeterySearched ? 'Selesai ✓' : 'Kuburan Agung',
      objHint: '🪦 Mampir Kios Pak Mamat & periksa Cungkup Makam Kuburan Keramat!'
    },
    gardu: {
      done: story.substationFixed,
      label: 'Misi Gardu Timur: Sakelar Trafo',
      tag: story.substationFixed ? 'Pulih ✓' : 'Gardu Timur',
      objHint: '⚡ Aktifkan Sakelar Trafo Darurat di Gardu Induk Timur!'
    }
  };
  const activeSecMission = activeSecKey ? sectorMissions[activeSecKey] : null;

  let obj = '☕ Mampir Warung Mbah Sari (titik kuning)';
  if (story.finished) obj = '🌅 Misteri Selesai! Bebas menjelajah hutan';
  else if (player.carryingFullBottle) obj = '⛽ Bawa Botol Penuh kembali ke Mobil!';
  else if (player.carryingEmptyBottle) obj = '🧴 Jalan kaki bawa botol ke Pom Bensin (⛽) / Warung!';
  else if (story.fuel <= 0.5) obj = '⛽ Bensin habis! Turun [E] bawa botol cari Pom Bensin!';
  else if (story.cluesFound >= 5) obj = `🏁 ${story.cluesFound}/6 barang Raka terkumpul — Kembali ke Warung / Gerbang Awal!`;
  else if (activeSecMission && !activeSecMission.done) obj = activeSecMission.objHint;
  else if (story.visitedWarung && !story.metElder) obj = '📜 Temui Pak Darma (Tetua Kampung Tengah) lewat jalur tengah';
  else if (story.treeInspected && !story.treeCleared) {
    obj = story.hasChainsaw ? '🪚 Kembali ke Pohon Tumbang (Lembah Timur) untuk memotongnya!' : '🪚 Pinjam Gergaji Mesin ke Mang Ujang / Pondok Pembalak!';
  } else if (story.landslideInspected && !story.landslideCleared) {
    obj = story.hasShovel ? '⛏️ Kembali ke Longsor Tebing (Jurang) untuk membersihkannya!' : '⛏️ Cari Sekop & Linggis di Pak Hendra (Danau) / SPBU Pinus!';
  } else if (story.metElder || story.visitedWarung) {
    const nextCl = CLUES.find((c) => !c.collected);
    if (nextCl && nextCl.id === 3 && !villageKeyItem.collected) {
      obj = `🔑 Cari Kunci Rumah Tetua di ${villageKeyItem.zoneName || 'Kampung'}`;
    } else if (nextCl) {
      obj = `🔎 Cari ${nextCl.title} di ${nextCl.zoneName || 'Peta'}`;
    }
  }
  document.getElementById('story-obj-text').textContent = obj;

  const mlEl = document.getElementById('mission-list');
  if (mlEl) {
    const keyDone = !!villageKeyItem.collected;
    const tagOf = (zoneId) => ZONE_SHORT_NAMES[zoneId] || 'Hutan';
    const firstUncollected = CLUES.find((c) => !c.collected);
    const steps = [
      ...(activeSecMission ? [{
        done: activeSecMission.done,
        active: !activeSecMission.done,
        label: activeSecMission.label,
        tag: activeSecMission.tag
      }] : []),
      {
        done: story.visitedWarung,
        active: !story.visitedWarung,
        label: 'Mampir Warung Mbah Sari',
        tag: 'Hutan Awal'
      },
      {
        done: story.metElder,
        active: story.visitedWarung && !story.metElder,
        label: 'Temui Tetua (Pak Darma)',
        tag: 'Kampung Tengah'
      },
      {
        done: story.treeCleared,
        active: !story.treeCleared && (story.treeInspected || story.hasChainsaw),
        label: 'Singkirkan Pohon Tumbang',
        tag: story.treeCleared ? 'Terbuka ✓' : (story.hasChainsaw ? 'Gergaji ✓' : 'Lembah Timur')
      },
      {
        done: story.landslideCleared,
        active: !story.landslideCleared && (story.landslideInspected || story.hasShovel),
        label: 'Bersihkan Longsor Tebing',
        tag: story.landslideCleared ? 'Terbuka ✓' : (story.hasShovel ? 'Sekop ✓' : 'Jurang Tebing')
      },
      ...CLUES.map((cl) => ({
        done: cl.collected,
        active: story.metElder && firstUncollected === cl,
        label: cl.id === 3
          ? (keyDone ? 'Buku Tetua (Pintu Rumah)' : `Kunci (${tagOf(villageKeyItem.zoneId)}) & Buku`)
          : cl.title,
        tag: cl.id === 3 ? (keyDone ? 'Kunci ✓' : 'Kampung Tua') : tagOf(cl.zoneId)
      })),
      {
        done: story.finished,
        active: story.cluesFound >= 5 && !story.finished,
        label: 'Pulang ke Warung / Gerbang',
        tag: `${story.cluesFound}/6`
      }
    ];
    const sig = steps.map((s) => `${s.done ? 1 : 0}${s.active ? 1 : 0}:${s.label}`).join('|');
    if (mlEl.dataset.sig !== sig) {
      mlEl.dataset.sig = sig;
      mlEl.innerHTML = steps.map((s) => {
        const cls = s.done ? 'done' : (s.active ? 'active' : '');
        const icon = s.done ? '✅' : (s.active ? '➤' : '⬜');
        return `<div class="mission-item ${cls}"><span>${icon}</span><span>${s.label}</span><span class="mission-tag">${s.tag}</span></div>`;
      }).join('');
    }
  }
}

function openEndingModal() {
  const em = document.getElementById('ending-modal');
  if (!em || em.classList.contains('open')) return;
  const isTrueEnd = story.cluesFound >= 6 && story.caughtCount === 0;
  document.getElementById('ending-badge').textContent = isTrueEnd ? '✨ TRUE ENDING • TANPA TERTANGKAP' : '🌅 NORMAL ENDING • SELAMAT KELUAR';
  document.getElementById('ending-title').textContent = isTrueEnd ? 'Misteri Terpecahkan Sempurna!' : 'Berhasil Keluar dari Lingkaran Kabut!';
  document.getElementById('ending-desc').textContent = isTrueEnd
    ? 'Mbah Sari terdiam saat kamu menyerahkan keenam barang bukti Raka tanpa satu kali pun tertangkap. Kabut pun tersibak oleh cahaya fajar—ternyata Raka diselamatkan warga sebelum sempat menghilang ke jurang, dan pesan terakhirmu menuntun tim pencari ke titik mobilnya!'
    : 'Begitu fajar menyingsing di ufuk timur, kabut tebal perlahan menghilang. Dengan bukti yang berhasil kamu bawa kembali, jejak Raka di jalur selatan akhirnya terungkap dan lingkaran kabut terhenti.';
  document.getElementById('end-time').textContent = formatTime(story.totalSeconds);
  document.getElementById('end-clues').textContent = `${story.cluesFound}/6`;
  document.getElementById('end-caught').textContent = `${story.caughtCount}x`;
  document.getElementById('end-status').textContent = `${Math.round(story.sanity)}% / ${Math.round(story.fuel)}%`;
  em.classList.add('open');
  sound.setRadioStatic(0);
  updatePauseState();
}

function finishEndingCutscene() {
  if (!endingCutscene.active) return;
  endingCutscene.active = false;
  document.getElementById('ending-skip-hint').classList.remove('show');
  hideSubtitle();
  cockpitGroup.visible = camMode === 0;
  exteriorBodyGroup.visible = false;
  openEndingModal();
}

function triggerEnding() {
  if (story.finished) return;
  story.finished = true;
  storyQueue.length = 0;
  if (player.onFoot) enterCarFromFoot();
  closeWarungDialogue();
  deactivateHunterPocong();
  car.speed = 0; car.knockVx = 0; car.knockVz = 0;
  // Park car smoothly just outside Warung Mbah Sari facing morning light
  placeCarAtFrame(Math.floor(0.141 * ROAD_SAMPLES));
  cockpitGroup.visible = false;
  exteriorBodyGroup.visible = true;
  warungGroup.visible = true;
  const endSec = Math.min(NUM_SECTORS - 1, Math.floor((car.frameIdx / ROAD_SAMPLES) * NUM_SECTORS));
  updateSectorVisibility(car.x, car.z, endSec, 340);
  applyTimePreset(2); // Golden dawn sky!
  sound.setRadioStatic(0);
  sound.playCheckpointChime();

  const isTrueEnd = story.cluesFound >= 6 && story.caughtCount === 0;
  endingCutscene.active = true;
  endingCutscene.timer = 0;
  endingCutscene.step = -1;
  endingCutscene.isTrueEnd = isTrueEnd;
  if (rakaEndNpc) rakaEndNpc.group.visible = isTrueEnd;
  document.getElementById('ending-skip-hint').classList.add('show');
  needsPausedRender = true;
}

document.getElementById('ending-skip-hint').addEventListener('click', (e) => {
  e.stopPropagation();
  finishEndingCutscene();
});

function resetHorrorCampaign() {
  document.getElementById('ending-modal').classList.remove('open');
  document.getElementById('ending-skip-hint').classList.remove('show');
  endingCutscene.active = false;
  if (rakaEndNpc) rakaEndNpc.group.visible = false;
  story.fuel = 100; story.sanity = 100; story.cluesFound = 0;
  story.visitedWarung = false; story.metElder = false;
  story.treeInspected = false; story.hasChainsaw = false; story.treeCleared = false;
  story.landslideInspected = false; story.hasShovel = false; story.landslideCleared = false;
  story.hasTowerFuse = false; story.towerBeaconLit = false;
  story.hasFactoryCard = false; story.factoryArchiveOpened = false;
  story.teaWarehouseChecked = false; story.cemeterySearched = false; story.substationFixed = false;
  if (window.__GAME_SECTOR_SYS) window.__GAME_SECTOR_SYS.unloadActiveOuterSector();
  story.clockMinutes = 17 * 60 + 25; story.weatherMode = 'clear'; story.weatherTimer = 8; story.lastEnvPhase = -1;
  devManualTimeOverride = false;
  if (typeof fallenTreeObj !== 'undefined') fallenTreeObj.group.visible = true;
  walkBoxes.forEach((wb) => { if (wb.keyTag === 'fallen-tree-block' || wb.keyTag === 'landslide-block') wb.enabled = true; });
  if (typeof chainsawPickup !== 'undefined') { chainsawPickup.collected = false; chainsawPickup.mesh.visible = true; }
  if (typeof landslideObj !== 'undefined') landslideObj.group.visible = true;
  if (typeof shovelPickup !== 'undefined') { shovelPickup.collected = false; shovelPickup.mesh.visible = true; }
  story.finished = false; story.prologuePlayed = false;
  story.lowFuelWarned = false; story.emptyFuelWarned = false;
  player.carryingEmptyBottle = false; player.carryingFullBottle = false;
  player.roadAmbushTimer = 0; heldBottleGroup.visible = false;
  story.caughtCount = 0; story.ghostEncounters = 0; story.totalSeconds = 0;
  story.flickerTimer = 0; story.heartbeatTimer = 0;
  NPCS.forEach((n) => { n.warmed = false; n.loreIdx = 0; });
  randomizeHorrorLoot();
  randomizeRoadGhosts();
  deactivateHunterPocong();
  placeCarAtFrame(Math.floor(0.02 * ROAD_SAMPLES));
  setRain(false);
  applyTimePreset(2);
  setStoryMode('horror');
  updatePauseState();
  lastTime = performance.now();
  startHorrorPrologue();
}

function setGhostOpacity(gh, fadeVal) {
  gh.bodyMat.opacity = 0.98 * fadeVal;
  gh.ragMat.opacity = 0.92 * fadeVal;
  gh.tieMat.opacity = 0.98 * fadeVal;
  gh.faceMat.opacity = 0.98 * fadeVal;
  const eyeFade = Math.min(1, fadeVal * 1.35);
  gh.eyeMat.opacity = eyeFade;
  gh.haloMat.opacity = 0.92 * eyeFade;
}

function setStoryMode(mode) {
  story.mode = mode;
  const isHorror = mode === 'horror';
  CLUES.forEach((cl) => { if (cl.mesh) cl.mesh.visible = isHorror && !cl.collected; });
  if (villageKeyItem && villageKeyItem.mesh) villageKeyItem.mesh.visible = isHorror && !villageKeyItem.collected;
  if (!isHorror) {
    deactivateHunterPocong();
    sound.setRadioStatic(0);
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
  if (isHorror && !devManualTimeOverride && story.clockMinutes >= 17 * 60 && story.clockMinutes < 18 * 60) {
    // Start horror campaign smoothly from late afternoon (Sore)
    updateDynamicAtmosphere(0);
  }
  updateStoryUI();
  syncModeModalUI();
}

async function requestLandscapeFullscreen() {
  try {
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) await el.requestFullscreen();
    else if (!document.webkitFullscreenElement && el.webkitRequestFullscreen) el.webkitRequestFullscreen();
  } catch (_) {}
  try {
    if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape');
  } catch (_) {}
}

function checkOrientationHint() {
  const rh = document.getElementById('rotate-hint');
  if (!rh) return;
  const isPortraitMobile = isMobileDevice && window.innerHeight > window.innerWidth;
  const endModal = document.getElementById('ending-modal');
  const modalOpen = mapModal.classList.contains('open') || modeModal.classList.contains('open') || (endModal && endModal.classList.contains('open')) || !document.getElementById('overlay').classList.contains('hidden');
  rh.classList.toggle('show', gameStarted && isPortraitMobile && !rotateHintDismissed && !modalOpen);
}

function updatePauseState() {
  const endModal = document.getElementById('ending-modal');
  isPaused = mapModal.classList.contains('open') || modeModal.classList.contains('open') || (endModal && endModal.classList.contains('open')) || !document.getElementById('overlay').classList.contains('hidden');
}

function toggleFullMap(forceState) {
  const shouldOpen = typeof forceState === 'boolean' ? forceState : !mapModal.classList.contains('open');
  if (shouldOpen) modeModal.classList.remove('open');
  mapModal.classList.toggle('open', shouldOpen);
  updatePauseState();
  if (shouldOpen) {
    syncBiomeTabHighlightUI();
    drawFullMap();
  }
  checkOrientationHint();
}

function toggleModeModal(forceState) {
  const shouldOpen = typeof forceState === 'boolean' ? forceState : !modeModal.classList.contains('open');
  if (shouldOpen) mapModal.classList.remove('open');
  modeModal.classList.toggle('open', shouldOpen);
  updatePauseState();
  if (shouldOpen) syncModeModalUI();
  checkOrientationHint();
}

