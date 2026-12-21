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
}

const noop = (): any => undefined;

export const RT: {
  isMobileDevice: boolean;
  timeIdx: number;
  activeSectorBuildTag: string | null;
  currentEnvRT: any;
  lastActiveSector: any;
  qualityMode: string;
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
  controlMode: string;
  camMode: number;
  gameStarted: boolean;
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
  activeZombieHook?: {
    spawn: (x: number, z: number, heading?: number, opts?: any) => any;
    spawnChained: (x: number, z: number, heading?: number, opts?: any) => any;
    clear: () => void;
  };
} = {
  isMobileDevice: false,
  timeIdx: 0,
  activeSectorBuildTag: null,
  currentEnvRT: null,
  lastActiveSector: null,
  qualityMode: 'high',
  lightsMode: 0,
  rainEnabled: false,
  rainHeavy: false,
  devManualTimeOverride: false,
  devTeleportEnabled: false,
  useGlbTrees: true,
  subtitleTimer: 0,
  activeDialogueChoices: null,
  storyQueue: [],
  rotateHintDismissed: false,
  controlMode: 'keyboard',
  camMode: 0,
  gameStarted: false,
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
    triggerSompralViolation: noop
  }
};
