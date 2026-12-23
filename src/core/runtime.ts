import type { SectorInteractable, SectorKey, StoryState } from '../types/sector';

export interface EngineHooks {
  stepPhysics: (dt: number) => void;
  updateStoryUI: () => void;
  applyTimePreset: (idx: number) => void;
  setRain: (enabled: boolean, heavy?: boolean) => void;
  applyHeadlights: () => void;
  syncModeModalUI: () => void;
  startOrResumeGame: () => void;
  placeCarAtFrame: (idx: number) => void;
  teleportToRoadFrame: (f: any, label: string) => void;
  teleportToRouteT: (t: number, label: string) => void;
  updateDynamicAtmosphere: (dt: number) => void;
  formatTime: (sec: number) => string;
  drawRouteMap: (ctx: CanvasRenderingContext2D, w: number, h: number, opts?: any) => void;
  getAvailableAction: () => any;
  executeAction: (act: any) => void;
  showToast: (msg: string) => void;
  showSubtitle: (speaker: string, text: string, choices?: any, duration?: number) => void;
  hideSubtitle: () => void;
  startWarungDialogue: () => void;
  startNpcDialogue: (npc: any) => void;
  closeWarungDialogue: () => void;
  startHorrorPrologue: () => void;
  triggerEnding: () => void;
  triggerFailRespawn: (reason: string) => void;
  triggerPocongAmbush: (x: number, z: number, zone?: any, highRisk?: boolean) => void;
  deactivateHunterPocong: () => void;
  randomizeHorrorLoot: () => void;
  randomizeRoadGhosts: () => void;
  setGhostOpacity: (gh: any, fadeVal: number) => void;
  openMenu: () => void;
  closeMapModal: () => void;
  toggleModeModal: (force?: boolean) => void;
  updatePauseState: () => void;
  requestLandscapeFullscreen: () => Promise<void>;
  checkOrientationHint: () => void;
  syncTouchLayoutForFoot: () => void;
  enterCarFromFoot: () => void;
  exitCarToFoot: () => void;
  stepWalkingPhysics: (dt: number) => void;
  finishEndingCutscene: () => void;
  resetHorrorCampaign: () => void;
  setStoryMode: (mode: string) => void;
  openPadlockModal: (opts: any) => void;
  closePadlockModal: () => void;
  openDocumentModal: (opts: any) => void;
  closeDocumentModal: () => void;
  triggerSompralViolation: (reason: string, severity?: number) => void;
  setWindshieldCracked: (cracked: boolean) => void;
  triggerShockStunAt: (x: number, z: number, radius?: number, stunSec?: number) => number;
  clearActiveZombies: () => void;
  playIntroCinematic?: () => Promise<void>;
}

const noop = (): any => undefined;

export interface PerfDetectInfo {
  introAvgFps: number;
  sampledFrames: number;
  gpuRenderer: string;
  isLowEndGpu: boolean;
  tier: 'high' | 'low' | null;
  source: string;
}

export function detectMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const uaMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua);
  const coarse = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && (
    window.matchMedia('(pointer: coarse)').matches ||
    window.matchMedia('(any-pointer: coarse)').matches
  );
  const finePointer = typeof window !== 'undefined' && typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: fine)').matches;
  const hasTouch = (navigator.maxTouchPoints || 0) > 0 || (typeof window !== 'undefined' && 'ontouchstart' in window);
  const narrowTouch = hasTouch && typeof window !== 'undefined' && window.innerWidth > 0 && window.innerWidth <= 960;
  const minScreen = typeof screen !== 'undefined' ? Math.min(screen.width || 1280, screen.height || 720) : 1280;
  const forceParam = typeof window !== 'undefined' && window.location?.search?.includes('mobile=1');
  if (forceParam || uaMobile || narrowTouch) return true;
  if (coarse && !finePointer) return true;
  return (navigator.maxTouchPoints || 0) > 1 && !finePointer && minScreen <= 980;
}

export function probeWebGLPerf(gl: any): { gpuRenderer: string; isLowEndGpu: boolean } {
  let gpuRenderer = '';
  try {
    if (gl && typeof gl.getExtension === 'function') {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      if (ext) gpuRenderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      if (!gpuRenderer && typeof gl.RENDERER !== 'undefined') gpuRenderer = String(gl.getParameter(gl.RENDERER) || '');
    }
  } catch (_) {}
  const lowGpuRegex = /swiftshader|llvmpipe|softpipe|software|microsoft basic render|mesa.*soft|gma |hd graphics 2000|hd graphics 3000|hd graphics 4000|hd graphics 4400|hd graphics 4600|uhd graphics 600|uhd graphics 605|celeron|pentium|mali-4|adreno 3|powervr/i;
  const lowCpu = typeof navigator !== 'undefined' && (navigator.hardwareConcurrency || 0) > 0 && (navigator.hardwareConcurrency || 4) <= 2;
  const isLowEndGpu = lowGpuRegex.test(gpuRenderer) || (lowCpu && !/rtx|gtx|radeon rx|arc |apple m/i.test(gpuRenderer));
  return { gpuRenderer, isLowEndGpu };
}

export type QualityMode = 'low' | 'medium' | 'high' | 'ultra';
export const ENABLE_GLB_HIGH_PRESETS = false;
const QUALITY_STORAGE_KEY = 'fdb_quality_v1';

export function isValidQualityMode(val: unknown): val is QualityMode {
  return val === 'low' || val === 'medium' || val === 'high' || val === 'ultra';
}

export function normalizeActiveQualityMode(val: unknown): QualityMode {
  const mode: QualityMode = isValidQualityMode(val) ? val : 'low';
  if (!ENABLE_GLB_HIGH_PRESETS && (mode === 'high' || mode === 'ultra')) {
    return 'medium';
  }
  return mode;
}

export function readSavedQualityMode(): QualityMode | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(QUALITY_STORAGE_KEY);
    return isValidQualityMode(raw) ? normalizeActiveQualityMode(raw) : null;
  } catch (_) {
    return null;
  }
}

export function saveQualityMode(mode: QualityMode): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(QUALITY_STORAGE_KEY, normalizeActiveQualityMode(mode));
    }
  } catch (_) {}
}

export function resolveInitialQualityMode(isLowEndGpu = false): QualityMode {
  const saved = readSavedQualityMode();
  if (saved) return saved;
  if (RT.isMobileDevice) return 'low';
  if (RT.perfDetect?.tier === 'low' || isLowEndGpu) return 'low';
  return ENABLE_GLB_HIGH_PRESETS
    ? ((RT.perfDetect?.introAvgFps > 0 && RT.perfDetect.introAvgFps < 46) ? 'medium' : 'ultra')
    : 'medium';
}

export function getModelUrl(path: string, forceLow?: boolean): string {
  const isTreePath = path.startsWith('./assets/models/trees/');
  const isLanternPath = path === './assets/models/items/lantern.glb';
  let useLow = false;
  if (typeof forceLow === 'boolean') {
    useLow = forceLow;
  } else if (isTreePath) {
    // Low/Medium use procedural trees; High uses models-low/trees/; Ultra High uses full models/trees/
    useLow = RT.qualityMode !== 'ultra';
  } else if (isLanternPath) {
    useLow = !!(RT.isMobileDevice || RT.qualityMode === 'low' || RT.qualityMode === 'medium' || RT.perfDetect?.tier === 'low');
  }
  if (!useLow) return path;
  // Only trees (topology-preserving branch/quad reduction) and untextured lantern.glb use models-low/
  // so UV-mapped vehicles and props stay 100% undistorted.
  if (isTreePath || isLanternPath) {
    return path.replace('./assets/models/', './assets/models-low/');
  }
  return path;
}

export async function requestAppFullscreen(lockMobileLandscape = true): Promise<void> {
  if (typeof document === 'undefined') return;
  try {
    const docEl: any = document.documentElement;
    if (docEl && !document.fullscreenElement && !(document as any).webkitFullscreenElement) {
      if (typeof docEl.requestFullscreen === 'function') {
        await docEl.requestFullscreen({ navigationUI: 'hide' } as any).catch(() => docEl.requestFullscreen());
      } else if (typeof docEl.webkitRequestFullscreen === 'function') {
        docEl.webkitRequestFullscreen();
      }
    }
  } catch (_) {}
  if (lockMobileLandscape && RT.isMobileDevice && typeof screen !== 'undefined') {
    try {
      const ori: any = (screen as any).orientation;
      if (ori && typeof ori.lock === 'function') await ori.lock('landscape');
    } catch (_) {}
  }
}

export const RT: {
  isMobileDevice: boolean;
  perfDetect: PerfDetectInfo;
  hasEnteredFullscreen: boolean;
  timeIdx: number;
  activeSectorBuildTag: string | null;
  currentEnvRT: any;
  lastActiveSector: any;
  qualityMode: QualityMode;
  manualQualityChosen: boolean;
  lightsMode: number;
  rainEnabled: boolean;
  rainHeavy: boolean;
  devManualTimeOverride: boolean;
  devTeleportEnabled: boolean;
  useGlbTrees: boolean;
  subtitleTimer: number;
  activeDialogueChoices: any;
  storyQueue: any[];
  rotateHintDismissed: boolean;
  lookSensitivity: number;
  controlMode: string;
  camMode: number;
  gameStarted: boolean;
  introPlayed: boolean;
  isPaused: boolean;
  cruiseEnabled: boolean;
  cruiseTargetSpeed: number;
  needsPausedRender: boolean;
  lastTime: number;
  story: StoryState;
  player: any;
  car: any;
  keys: Record<string, boolean>;
  mouseState: any;
  touchState: any;
  sound: any;
  endingCutscene: any;
  gapuraCutscene: any;
  docInspect: {
    active: boolean;
    targetX: number | null;
    targetY: number | null;
    targetZ: number | null;
  };
  hooks: EngineHooks;
  activeSectorInteractables: SectorInteractable[];
  activeOuterSectorKey: SectorKey | null;
  indoorDarkness: number;
  colonialIndoorDarkness: number;
  activeSectorFloorFn: ((x: number, z: number, curY: number) => number | null) | null;
  activeSectorUpdateFn: ((dt: number) => void) | null;
  activeSectorWalkResolveFn: ((nx: number, nz: number, curY: number, rad: number) => [number, number]) | null;
  sectorProps: any[];
  carriedProp: any | null;
  mbahDown?: boolean;
  activeZombieHook?: {
    spawn: (x: number, z: number, heading?: number, opts?: any) => any;
    spawnChained: (x: number, z: number, heading?: number, opts?: any) => any;
    damageInRadius?: (x: number, y: number, z: number, radius?: number, dmg?: number, dirX?: number, dirZ?: number) => number;
    clear: () => void;
  };
} = {
  isMobileDevice: detectMobileDevice(),
  perfDetect: { introAvgFps: 0, sampledFrames: 0, gpuRenderer: '', isLowEndGpu: false, tier: null, source: '' },
  hasEnteredFullscreen: false,
  timeIdx: 0,
  activeSectorBuildTag: null,
  currentEnvRT: null,
  lastActiveSector: null,
  qualityMode: 'medium',
  manualQualityChosen: false,
  lightsMode: 0,
  rainEnabled: false,
  rainHeavy: false,
  devManualTimeOverride: false,
  devTeleportEnabled: false,
  useGlbTrees: false,
  subtitleTimer: 0,
  activeDialogueChoices: null,
  storyQueue: [],
  rotateHintDismissed: false,
  lookSensitivity: (() => {
    try {
      const raw = Number(window.localStorage?.getItem('fd_look_sens'));
      if (Number.isFinite(raw) && raw >= 0.4 && raw <= 2.4) return raw;
    } catch (_) {}
    return 1.0;
  })(),
  controlMode: 'keyboard',
  camMode: 0,
  gameStarted: false,
  introPlayed: false,
  isPaused: true,
  cruiseEnabled: false,
  cruiseTargetSpeed: 18,
  needsPausedRender: true,
  lastTime: 0,
  story: null as any,
  player: null,
  car: null,
  keys: Object.create(null),
  mouseState: null,
  touchState: null,
  sound: null,
  endingCutscene: null,
  gapuraCutscene: null,
  docInspect: { active: false, targetX: null, targetY: null, targetZ: null },
  activeSectorInteractables: [],
  activeOuterSectorKey: null,
  indoorDarkness: 0,
  colonialIndoorDarkness: 0,
  activeSectorFloorFn: null,
  activeSectorUpdateFn: null,
  activeSectorWalkResolveFn: null,
  sectorProps: [],
  carriedProp: null,
  hooks: {
    stepPhysics: noop,
    updateStoryUI: noop,
    applyTimePreset: noop,
    setRain: noop,
    applyHeadlights: noop,
    syncModeModalUI: noop,
    startOrResumeGame: noop,
    placeCarAtFrame: noop,
    teleportToRoadFrame: noop,
    teleportToRouteT: noop,
    updateDynamicAtmosphere: noop,
    formatTime: (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`,
    drawRouteMap: noop,
    getAvailableAction: noop,
    executeAction: noop,
    showToast: noop,
    showSubtitle: noop,
    hideSubtitle: noop,
    startWarungDialogue: noop,
    startNpcDialogue: noop,
    closeWarungDialogue: noop,
    startHorrorPrologue: noop,
    triggerEnding: noop,
    triggerFailRespawn: noop,
    triggerPocongAmbush: noop,
    deactivateHunterPocong: noop,
    randomizeHorrorLoot: noop,
    randomizeRoadGhosts: noop,
    setGhostOpacity: noop,
    openMenu: noop,
    closeMapModal: noop,
    toggleModeModal: noop,
    updatePauseState: noop,
    requestLandscapeFullscreen: async () => undefined,
    checkOrientationHint: noop,
    syncTouchLayoutForFoot: noop,
    enterCarFromFoot: noop,
    exitCarToFoot: noop,
    stepWalkingPhysics: noop,
    finishEndingCutscene: noop,
    resetHorrorCampaign: noop,
    setStoryMode: noop,
    openPadlockModal: noop,
    closePadlockModal: noop,
    openDocumentModal: noop,
    closeDocumentModal: noop,
    triggerSompralViolation: noop,
    setWindshieldCracked: noop,
    triggerShockStunAt: () => 0,
    clearActiveZombies: noop
  }
};
