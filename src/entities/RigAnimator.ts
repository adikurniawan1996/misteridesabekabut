import type { HumanoidRig, PocongRig } from './HumanoidRig';

export type AnimationPreset =
  | 'walkHeavy'
  | 'walkZombieLimp'
  | 'walkNormal'
  | 'crawl'
  | 'stalk'
  | 'hop';

export type AnimatableRig = HumanoidRig | PocongRig;

function resetHumanoidJoints(rig: HumanoidRig) {
  // Never overwrite rig.root position/rotation because world AI & viewer placement own rig.root
  rig.hips.position.set(0, rig.baseHipY, 0);
  rig.hips.rotation.set(0, 0, 0);

  rig.spine.position.y = rig.baseSpineY;
  rig.spine.rotation.set(rig.baseHunchAngle, 0, 0);
  rig.neck.rotation.set(rig.baseNeckAngle, 0, 0);
  rig.head.rotation.set(0, 0, 0);

  rig.leftShoulder.position.y = rig.baseShoulderY;
  rig.leftShoulder.rotation.set(0, 0, 0);
  rig.leftElbow.rotation.set(-0.22, 0, 0);
  rig.leftWrist.rotation.set(0, 0, 0);

  rig.rightShoulder.position.y = rig.baseShoulderY;
  rig.rightShoulder.rotation.set(0, 0, 0);
  rig.rightElbow.rotation.set(-0.22, 0, 0);
  rig.rightWrist.rotation.set(0, 0, 0);

  rig.leftHip.rotation.set(0, 0, 0);
  rig.leftKnee.rotation.set(0.05, 0, 0);
  rig.leftAnkle.rotation.set(0, 0, 0);

  rig.rightHip.rotation.set(0, 0, 0);
  rig.rightKnee.rotation.set(0.05, 0, 0);
  rig.rightAnkle.rotation.set(0, 0, 0);
}

const TAU = Math.PI * 2;
const smooth = (x: number) => x * x * (3 - 2 * x);
/** Gerak acak yang halus (-1..1). */
const wander = (t: number, seed: number) =>
  Math.sin(t * 0.73 + seed) * 0.55 + Math.sin(t * 1.91 + seed * 2.3) * 0.3 + Math.sin(t * 3.17 + seed * 4.1) * 0.15;
/** Sentakan singkat yang sesekali muncul. */
const spasm = (t: number, seed: number) => Math.pow(Math.max(0, wander(t * 0.9, seed)), 9) * Math.sin(t * 31) * 3;

/**
 * Satu kaki: fase menapak (kaki bergeser lurus ke belakang) lalu fase ayun yang lebih cepat.
 * Nilai pinggul negatif = kaki di depan.
 */
function leg(phase: number, stance: number, reach: number, lift: number) {
  const p = ((phase % 1) + 1) % 1;
  if (p < stance) {
    const k = p / stance;
    return { hip: -reach + 2 * reach * k, knee: 0.08 + Math.sin(Math.min(1, k * 4) * Math.PI) * 0.16, air: 0 };
  }
  const k = (p - stance) / (1 - stance);
  const air = Math.sin(k * Math.PI);
  return { hip: reach - 2 * reach * smooth(k), knee: 0.08 + air * lift, air };
}

/** Atur tinggi pinggul dan telapak agar kaki yang menapak tepat di lantai (tidak menembus). */
function plantFeet(rig: HumanoidRig, airL: number, airR: number): void {
  const thigh = -rig.leftKnee.position.y;
  const calf = -rig.leftAnkle.position.y;
  const rest = rig.baseHipY - thigh - calf;
  const tilt = rig.hips.rotation.z;
  const pitch = rig.hips.rotation.x;
  let height = 0;
  for (const [hip, knee, ankle, air] of [
    [rig.leftHip, rig.leftKnee, rig.leftAnkle, airL],
    [rig.rightHip, rig.rightKnee, rig.rightAnkle, airR]
  ] as const) {
    const a = hip.rotation.x + pitch;
    const b = a + knee.rotation.x;
    const reach = (thigh * Math.cos(a) + calf * Math.cos(b)) * Math.cos(hip.rotation.z + tilt);
    height = Math.max(height, reach + rest - hip.position.x * Math.sin(tilt));
    ankle.rotation.x = -b + air * 0.35; // telapak rata saat menapak, ujung jari terkulai saat terangkat
  }
  rig.hips.position.y = height;
}

/** Jalan terseret: kaki kiri kaku diseret, badan jatuh ke kanan, lengan & kepala terlambat mengikuti. */
function zombieLimp(rig: HumanoidRig, time: number, speed: number): void {
  const phase = (time * 4.0 * Math.max(0.45, speed)) / TAU;
  const good = leg(phase, 0.58, 0.46, 1.05);
  const bad = leg(phase + 0.56, 0.76, 0.24, 0.28);
  // beban: naik saat bertumpu di kaki sehat, ambruk saat pindah ke kaki sakit
  const lurch = Math.pow(Math.max(0, Math.sin(phase * TAU - 0.6)), 2);
  const lag = (d: number) => Math.sin((phase - d) * TAU);

  rig.hips.position.x = lag(0.12) * 0.035;
  rig.hips.rotation.set(0.03, lag(0.0) * 0.14, lag(0.14) * 0.07 + 0.03);

  rig.spine.rotation.set(
    rig.baseHunchAngle + 0.17 + lurch * 0.13 + wander(time, 1) * 0.035,
    -lag(0.1) * 0.17,
    0.07 - lag(0.24) * 0.11
  );

  const twitch = spasm(time, 2);
  rig.neck.rotation.set(rig.baseNeckAngle - 0.14 - lag(0.3) * 0.05, wander(time, 3) * 0.14, 0.10);
  rig.head.rotation.set(
    -0.08 + lurch * 0.18 + wander(time, 4) * 0.08,
    wander(time, 5) * 0.22 + twitch * 0.16,
    0.24 + lag(0.34) * 0.12 + twitch * 0.22
  );

  rig.leftHip.rotation.set(bad.hip + 0.06, 0.18, -0.07);
  rig.leftKnee.rotation.x = bad.knee + 0.08;
  rig.rightHip.rotation.set(good.hip - 0.04, -0.05, 0.03);
  rig.rightKnee.rotation.x = good.knee;
  plantFeet(rig, bad.air * 0.6, good.air);

  rig.leftShoulder.position.y = rig.baseShoulderY - 0.03 - lurch * 0.015;
  rig.rightShoulder.position.y = rig.baseShoulderY + 0.015;
  // lengan kiri lunglai seperti bandul, lengan kanan menggapai
  rig.leftShoulder.rotation.set(-0.16 + lag(0.3) * 0.30, 0, -0.13 - lurch * 0.08);
  rig.leftElbow.rotation.x = -0.20 - Math.max(0, -lag(0.44)) * 0.30;
  rig.leftWrist.rotation.set(lag(0.58) * 0.32, 0.2, 0.08);
  rig.rightShoulder.rotation.set(-0.92 + lag(0.22) * 0.17 + wander(time, 6) * 0.14, -0.14, 0.15);
  rig.rightElbow.rotation.x = -0.46 - lag(0.36) * 0.17;
  rig.rightWrist.rotation.set(0.42 + lag(0.5) * 0.24 + twitch * 0.3, 0, wander(time, 7) * 0.2);
}

/** Diam: napas tersengal, berat badan bergeser pelan, sesekali kejang. */
function zombieIdle(rig: HumanoidRig, time: number): void {
  const breath = Math.pow(Math.max(0, Math.sin(time * 1.7)), 2);
  const sway = wander(time * 0.8, 8);
  const twitch = spasm(time, 2);
  rig.hips.position.x = sway * 0.022;
  rig.hips.rotation.set(0.02, 0, sway * 0.035 + 0.025);
  rig.spine.rotation.set(rig.baseHunchAngle + 0.12 + breath * 0.045 + wander(time, 1) * 0.03, sway * 0.06, 0.06 - sway * 0.04);
  rig.neck.rotation.set(rig.baseNeckAngle - 0.08, wander(time * 0.6, 3) * 0.25, 0.10);
  rig.head.rotation.set(0.06 + wander(time, 4) * 0.09, wander(time * 0.7, 5) * 0.3 + twitch * 0.2, 0.24 + twitch * 0.25);
  rig.leftShoulder.position.y = rig.baseShoulderY - 0.028 + breath * 0.014;
  rig.rightShoulder.position.y = rig.baseShoulderY + 0.012 + breath * 0.014;
  rig.leftShoulder.rotation.set(-0.12 + wander(time, 9) * 0.07, 0, -0.13);
  rig.leftElbow.rotation.x = -0.18;
  rig.rightShoulder.rotation.set(-0.42 + wander(time, 10) * 0.12 + twitch * 0.1, -0.08, 0.14);
  rig.rightElbow.rotation.x = -0.68 + wander(time, 11) * 0.12;
  rig.rightWrist.rotation.set(0.35 + twitch * 0.35, 0, 0);
  rig.leftHip.rotation.set(0.04, 0.18, -0.07 - sway * 0.035);
  rig.leftKnee.rotation.x = 0.20;
  rig.rightHip.rotation.set(-0.06, 0, 0.03 - sway * 0.035);
  rig.rightKnee.rotation.x = 0.12;
  plantFeet(rig, 0, 0);
}

/**
 * Reusable organic joint-based animator for all humanoid monsters, antagonists,
 * crawlers, and pocong ghosts.
 */
export function animateEntity(
  rig: AnimatableRig,
  time: number,
  speed: number,
  preset: AnimationPreset
): void {
  const isMoving = speed > 0.01;

  if (preset === 'hop' || rig.kind === 'pocong') {
    const pRig = rig as PocongRig;
    if (isMoving) {
      const t = time * (2.6 * Math.max(0.5, speed));
      const jumpArc = Math.abs(Math.sin(t));
      pRig.root.position.y = Math.pow(jumpArc, 1.35) * 0.28;
      pRig.root.rotation.z = Math.sin(t) * 0.045;
      pRig.spine.rotation.x = pRig.baseHunchAngle + 0.08 + Math.cos(t * 2) * 0.06;
      pRig.head.rotation.x = -0.05 + Math.sin(t * 2) * 0.05;
      pRig.head.rotation.z = Math.sin(t * 1.5) * 0.04;
    } else {
      pRig.root.position.y = 0;
      pRig.root.rotation.set(0, 0, Math.sin(time * 1.4) * 0.018);
      pRig.spine.rotation.x = pRig.baseHunchAngle + Math.sin(time * 1.8) * 0.018;
      pRig.head.rotation.set(Math.sin(time * 1.2) * 0.03, 0, Math.cos(time * 0.9) * 0.03);
    }
    return;
  }

  const hRig = rig as HumanoidRig;
  resetHumanoidJoints(hRig);

  // 1. CRAWL (Swamp Crawler): low horizontal torso, arms & legs push floor alternately
  if (preset === 'crawl') {
    const t = isMoving ? time * (4.4 * Math.max(0.5, speed)) : time * 1.5;
    const amp = isMoving ? 1.0 : 0.12;

    // Low crawling posture flush above ground with tightly folded knees (zero clipping below y = 0)
    hRig.hips.position.set(0, 0.27 + Math.abs(Math.sin(t)) * 0.015 * amp, -0.05);
    hRig.hips.rotation.x = 1.36; // low horizontal forward pitch
    hRig.hips.rotation.y = Math.sin(t) * 0.08 * amp;

    hRig.spine.rotation.x = 0.04 + Math.sin(t * 2) * 0.03 * amp;
    hRig.spine.rotation.z = -Math.sin(t) * 0.12 * amp;

    // Broken crooked neck peering forward while hugging floor
    hRig.neck.rotation.set(-0.80, Math.sin(t * 1.3) * 0.12 * amp, 0.16);
    hRig.head.rotation.set(-0.20, Math.cos(t * 0.9) * 0.16, 1.02 + Math.sin(t * 2.1) * 0.14 * amp);

    // Alternating reaching arms skimming floor without dipping below y = 0
    const armPhaseL = Math.sin(t);
    const armPhaseR = Math.sin(t + Math.PI);
    hRig.leftShoulder.rotation.set(-2.58 + armPhaseL * 0.24 * amp, 0, 0.14);
    hRig.leftElbow.rotation.set(0.24 - Math.max(0, armPhaseL) * 0.22 * amp, 0, 0);
    hRig.leftWrist.rotation.set(0.45, 0, 0);

    hRig.rightShoulder.rotation.set(-2.58 + armPhaseR * 0.24 * amp, 0, -0.14);
    hRig.rightElbow.rotation.set(0.24 - Math.max(0, armPhaseR) * 0.22 * amp, 0, 0);
    hRig.rightWrist.rotation.set(0.45, 0, 0);

    // Tightly tucked thighs & folded knees kept above y = 0
    hRig.leftHip.rotation.set(-2.68 + Math.sin(t + Math.PI) * 0.16 * amp, 0.08, -0.10);
    hRig.leftKnee.rotation.x = 2.32 + Math.max(0, Math.sin(t + Math.PI + 0.4)) * 0.30 * amp;
    hRig.leftAnkle.rotation.x = 0.45;

    hRig.rightHip.rotation.set(-2.72 + Math.sin(t) * 0.16 * amp, -0.08, 0.10);
    hRig.rightKnee.rotation.x = 2.36 + Math.max(0, Math.sin(t + 0.4)) * 0.30 * amp;
    hRig.rightAnkle.rotation.x = 0.45;
    return;
  }

  // Idle poses for upright presets (natural hunch/asymmetry + subtle breathing via Math.sin(time * 2))
  if (!isMoving) {
    const breath = Math.sin(time * 2);
    hRig.hips.position.y = hRig.baseHipY - 0.010;
    hRig.spine.position.y = hRig.baseSpineY + breath * 0.008;
    hRig.spine.rotation.x = hRig.baseHunchAngle + breath * 0.022;
    hRig.leftShoulder.position.y = hRig.baseShoulderY + breath * 0.012;
    hRig.rightShoulder.position.y = hRig.baseShoulderY + breath * 0.012;
    hRig.neck.rotation.x = hRig.baseNeckAngle - breath * 0.015;

    if (hRig.twoHandedToolGrip) {
      // Mandor Gergaji: spine hunched x=0.20, raised shrug shoulders, elbows bent holding chainsaw
      hRig.spine.rotation.x = 0.20 + breath * 0.018;
      hRig.leftShoulder.position.y = hRig.baseShoulderY + 0.016 + breath * 0.012;
      hRig.rightShoulder.position.y = hRig.baseShoulderY + 0.016 + breath * 0.012;

      hRig.leftShoulder.rotation.set(-0.68, 0.36, 0.14);
      hRig.leftElbow.rotation.set(-0.98, 0.12, 0);
      hRig.leftWrist.rotation.set(0.18, 0, 0.12);

      hRig.rightShoulder.rotation.set(-0.76, -0.22, -0.10);
      hRig.rightElbow.rotation.set(-0.94, -0.16, 0);
      hRig.rightWrist.rotation.set(0.16, 0, -0.10);
    } else if (preset === 'stalk') {
      // The Watcher: high hunched shoulders, forward neck, asymmetrical dangling arms splayed clear of torso
      hRig.spine.rotation.x = hRig.baseHunchAngle + 0.08 + breath * 0.018;
      hRig.neck.rotation.x = hRig.baseNeckAngle + 0.22;
      hRig.leftShoulder.position.y = hRig.baseShoulderY + 0.028 + breath * 0.010;
      hRig.rightShoulder.position.y = hRig.baseShoulderY + 0.020 + breath * 0.010;
      hRig.leftShoulder.rotation.set(-0.34, 0.06, -0.16);
      hRig.leftElbow.rotation.set(-0.52, 0, 0);
      hRig.rightShoulder.rotation.set(-0.14, -0.06, 0.16);
      hRig.rightElbow.rotation.set(-0.84, 0, 0);
      hRig.head.rotation.set(-0.08, Math.sin(time * 1.2) * 0.25, Math.sin(time * 5.8) * 0.04);
    } else if (preset === 'walkZombieLimp') {
      zombieIdle(hRig, time);
    } else if (preset === 'walkHeavy') {
      hRig.leftShoulder.position.y = hRig.baseShoulderY + 0.012 + breath * 0.012;
      hRig.rightShoulder.position.y = hRig.baseShoulderY - 0.008 + breath * 0.012;
      hRig.leftShoulder.rotation.set(-0.16, 0, -0.16);
      hRig.leftElbow.rotation.set(-0.44, 0, 0);
      hRig.rightShoulder.rotation.set(-0.38, 0, 0.18);
      hRig.rightElbow.rotation.set(-0.58, 0, 0);
    } else {
      // Penjahat Terowongan: natural slight forward slouch & relaxed outward arm clearance
      hRig.spine.rotation.x = hRig.baseHunchAngle + 0.03 + breath * 0.02;
      hRig.leftShoulder.rotation.set(-0.08, 0, -0.14);
      hRig.leftElbow.rotation.set(-0.38 - breath * 0.03, 0, 0);
      hRig.rightShoulder.rotation.set(-0.34, 0, 0.14);
      hRig.rightElbow.rotation.set(-0.60 - breath * 0.03, 0, 0);
    }
    return;
  }

  // 2. WALK HEAVY (Mandor Gergaji & Grave Brute)
  if (preset === 'walkHeavy') {
    const t = time * (3.1 * Math.max(0.45, speed));
    const sw = Math.sin(t);

    // Deep heavy hip bobbing & rolling weight shift
    hRig.hips.position.y = hRig.baseHipY - 0.025 - Math.abs(Math.sin(t)) * 0.065;
    hRig.hips.rotation.z = sw * 0.065;
    hRig.hips.rotation.y = -sw * 0.06;

    hRig.spine.rotation.x = (hRig.twoHandedToolGrip ? 0.20 : hRig.baseHunchAngle + 0.12) + Math.cos(t * 2) * 0.045;
    hRig.spine.rotation.z = -sw * 0.075;
    hRig.spine.rotation.y = sw * 0.11;

    hRig.neck.rotation.x = hRig.baseNeckAngle + 0.08;
    hRig.head.rotation.set(0.06 + Math.sin(t * 2) * 0.04, -sw * 0.07, 0.06);

    // Heavy opposite thigh swing + strict backward knee bend
    hRig.leftHip.rotation.x = -sw * 0.44;
    hRig.leftKnee.rotation.x = 0.10 + Math.max(0, Math.sin(t + 0.55)) * 0.9;
    hRig.leftAnkle.rotation.x = -hRig.leftKnee.rotation.x * 0.35;

    hRig.rightHip.rotation.x = -Math.sin(t + Math.PI) * 0.44;
    hRig.rightKnee.rotation.x = 0.10 + Math.max(0, Math.sin(t + Math.PI + 0.55)) * 0.9;
    hRig.rightAnkle.rotation.x = -hRig.rightKnee.rotation.x * 0.35;

    if (hRig.twoHandedToolGrip) {
      // Slightly raised heavy shoulders & constant bent elbows holding 1.10m chainsaw with motor tremble
      const jitter = Math.sin(time * 52) * 0.015;
      hRig.leftShoulder.position.y = hRig.baseShoulderY + 0.016;
      hRig.rightShoulder.position.y = hRig.baseShoulderY + 0.016;

      hRig.leftShoulder.rotation.set(-0.68 + sw * 0.05, 0.36, 0.14);
      hRig.leftElbow.rotation.set(-0.98 + jitter, 0.12, 0);
      hRig.leftWrist.rotation.set(0.18, 0, 0.12);

      hRig.rightShoulder.rotation.set(-0.76 - sw * 0.05, -0.22, -0.10);
      hRig.rightElbow.rotation.set(-0.94 - jitter, -0.16, 0);
      hRig.rightWrist.rotation.set(0.16, 0, -0.10);
    } else {
      // Grave Brute: heavy asymmetrical club/spade arm swing splayed clear of wide hips
      hRig.leftShoulder.position.y = hRig.baseShoulderY + 0.012;
      hRig.rightShoulder.position.y = hRig.baseShoulderY - 0.010;
      hRig.leftShoulder.rotation.set(-0.22 - sw * 0.28, 0, -0.16);
      hRig.leftElbow.rotation.set(-0.48 - Math.max(0, sw) * 0.26, 0, 0);

      hRig.rightShoulder.rotation.set(-0.48 + sw * 0.34, 0, 0.18);
      hRig.rightElbow.rotation.set(-0.58 - Math.max(0, -sw) * 0.22, 0, 0);
    }
    return;
  }

  // 3. WALK ZOMBIE LIMP (Zombie Dirantai & Mutan Korslet)
  if (preset === 'walkZombieLimp') {
    zombieLimp(hRig, time, speed);
    return;
  }

  // 4. STALK (The Watcher): high hunched shoulders, forward neck, asymmetrical dangling arms, twitching head
  if (preset === 'stalk') {
    const t = time * (3.5 * Math.max(0.45, speed));
    const sw = Math.sin(t);
    const twitch = Math.pow(Math.max(0, Math.sin(time * 2.9)), 10) * Math.sin(time * 34);

    hRig.hips.position.y = hRig.baseHipY - 0.015 - Math.abs(Math.sin(t)) * 0.025;
    hRig.hips.rotation.y = sw * 0.05;

    hRig.spine.rotation.x = hRig.baseHunchAngle + 0.12 + Math.sin(t * 2) * 0.03;
    hRig.spine.rotation.z = sw * 0.03;

    // High hunched shoulders leaning neck forward
    hRig.leftShoulder.position.y = hRig.baseShoulderY + 0.028;
    hRig.rightShoulder.position.y = hRig.baseShoulderY + 0.020;

    hRig.neck.rotation.set(hRig.baseNeckAngle + 0.22, Math.sin(time * 1.4) * 0.24, Math.cos(time * 1.9) * 0.08);
    hRig.head.rotation.set(-0.14, Math.sin(time * 2.1) * 0.22 + twitch * 0.24, twitch * 0.36);

    // Stiff stalking strides with backward knee flexion
    hRig.leftHip.rotation.x = -sw * 0.42;
    hRig.leftKnee.rotation.x = 0.08 + Math.max(0, Math.sin(t + 0.5)) * 0.9;
    hRig.leftAnkle.rotation.x = -hRig.leftKnee.rotation.x * 0.32;

    hRig.rightHip.rotation.x = -Math.sin(t + Math.PI) * 0.42;
    hRig.rightKnee.rotation.x = 0.08 + Math.max(0, Math.sin(t + Math.PI + 0.5)) * 0.9;
    hRig.rightAnkle.rotation.x = -hRig.rightKnee.rotation.x * 0.32;

    // Asymmetrical dangling skeletal arms splayed clear of hips
    hRig.leftShoulder.rotation.set(-0.34 + sw * 0.16, 0.06, -0.16);
    hRig.leftElbow.rotation.set(-0.56 + Math.sin(t) * 0.08, 0, 0);
    hRig.rightShoulder.rotation.set(-0.16 - sw * 0.20, -0.06, 0.16);
    hRig.rightElbow.rotation.set(-0.88 - Math.sin(t) * 0.10, 0, 0);
    return;
  }

  // 5. WALK NORMAL (Penjahat Terowongan): natural human stride
  const t = time * (5.2 * Math.max(0.45, speed));
  const sw = Math.sin(t);

  hRig.hips.position.y = hRig.baseHipY - 0.015 - Math.abs(Math.sin(t)) * 0.036;
  hRig.hips.rotation.y = -sw * 0.08;
  hRig.hips.rotation.z = sw * 0.035;

  hRig.spine.rotation.x = hRig.baseHunchAngle + 0.04;
  hRig.spine.rotation.y = sw * 0.10;
  hRig.head.rotation.y = -sw * 0.06;

  // Natural human leg swing & backward knee bend
  hRig.leftHip.rotation.x = -sw * 0.54;
  hRig.leftKnee.rotation.x = 0.06 + Math.max(0, Math.sin(t + 0.58)) * 0.9;
  hRig.leftAnkle.rotation.x = -hRig.leftKnee.rotation.x * 0.35;

  hRig.rightHip.rotation.x = -Math.sin(t + Math.PI) * 0.54;
  hRig.rightKnee.rotation.x = 0.06 + Math.max(0, Math.sin(t + Math.PI + 0.58)) * 0.9;
  hRig.rightAnkle.rotation.x = -hRig.rightKnee.rotation.x * 0.35;

  // Opposite arm swing splayed outward (-0.14 / +0.14) so hands never clip waist/thighs
  hRig.leftShoulder.rotation.set(sw * 0.46, 0, -0.14);
  hRig.leftElbow.rotation.set(-0.42 - Math.max(0, -sw) * 0.38, 0, 0);

  hRig.rightShoulder.rotation.set(-0.42 - sw * 0.34, 0, 0.14);
  hRig.rightElbow.rotation.set(-0.74 - Math.max(0, sw) * 0.22, 0, 0);
}
