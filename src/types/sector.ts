import type * as THREE from 'three';
import type { TunnelLabyrinthSystem } from '../builders/ColonialTunnel2';

export type SectorKey = 'pasar' | 'kebun_teh' | 'gardu' | 'kuburan' | 'pabrik' | 'menara' | 'sekolah';

export interface SectorMeta {
  key: SectorKey;
  branchId: number;
  file: string;
  code: string;
  title: string;
  sub: string;
  accent: number;
  accentCss: string;
}

export interface RoadFrame {
  x: number;
  y: number;
  z: number;
  tx: number;
  ty: number;
  tz: number;
  rx: number;
  rz: number;
  heading: number;
  halfW: number;
  t: number;
  u: number;
  idx: number;
  zone: number;
  isBridge: boolean;
  isBranch: boolean;
  branchId: number;
  branchName: string;
  mainIdx: number;
  cliffBlend: number;
}

export interface ExploreAnchor {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  heading: number;
  t?: number;
  isBranch?: boolean;
  branchId?: number;
  branchName?: string;
}

export interface SectorBorderGate {
  id: string;
  sectorKey: SectorKey;
  meta: SectorMeta;
  branchId: number;
  uGate: number;
  x: number;
  y: number;
  z: number;
  tx: number;
  tz: number;
  heading: number;
  inwardSign: number;
  triggerRadius: number;
}

export interface SectorInteractable {
  id: string;
  label: string | (() => string);
  x: number;
  z: number;
  radius?: number;
  canInteract: () => boolean;
  onInteract: () => void;
}

export interface InventoryDoc {
  id: string;
  title: string;
  source: string;
  style: 'printed' | 'handwritten';
  header: string;
  subHeader?: string;
  lines: string[];
  stamp?: string;
  footerNote?: string;
}

export interface DocumentModalOpts extends InventoryDoc {
  targetX?: number;
  targetY?: number;
  targetZ?: number;
  onAfterClose?: () => void;
}

export interface StoryState {
  mode: string;
  fuel: number;
  sanity: number;
  visitedWarung: boolean;
  metElder: boolean;
  treeInspected: boolean;
  hasChainsaw: boolean;
  treeCleared: boolean;
  landslideInspected: boolean;
  hasShovel: boolean;
  landslideCleared: boolean;
  clockMinutes: number;
  weatherMode: string;
  weatherTimer: number;
  lastEnvPhase: number;
  cluesFound: number;
  loreIdx: number;
  ghostEncounters: number;
  caughtCount: number;
  totalSeconds: number;
  finished: boolean;
  prologuePlayed: boolean;
  lowFuelWarned: boolean;
  emptyFuelWarned: boolean;
  flickerTimer: number;
  heartbeatTimer: number;
  nearWarung: boolean;
  nearExploreId: string | null;
  hasTowerFuse: boolean;
  towerBeaconLit: boolean;
  hasFactoryCard: boolean;
  factoryArchiveOpened: boolean;
  teaWarehouseChecked: boolean;
  cemeterySearched: boolean;
  substationFixed: boolean;
  hasSchoolKey: boolean;
  schoolArchiveRead: boolean;
  currentStage: number;
  unlockedStage: number;
  hp: number;
  bandages: number;
  hasCrowbar: boolean;
  hasCameraRaka: boolean;
  activeGear: string;
  stage1KangAsepMet: boolean;
  stage1HasPanelKeys: boolean;
  stage1MandorCode: string;
  stage1ReceiptRead: boolean;
  stage1CalendarRead: boolean;
  stage1SafeUnlocked: boolean;
  stage1HasPortalKey: boolean;
  stage1PortalOpened: boolean;
  stage1WarehouseOfficePrized: boolean;
  stage2WeighNoteRead: boolean;
  stage2HasValveWheel: boolean;
  stage2BoilerValvesMask: number;
  stage2BoilerDepressurized: boolean;
  stage2RakaTraceFound: boolean;
  stage3RakaTraceFound: boolean;
  stage3MedkitTaken: boolean;
  stage3HasPendopoKey: boolean;
  stage3PendopoRead: boolean;
  stage3GravesMask: number;
  stage3BruteSpawned: boolean;
  stage3HasCungkupSeal: boolean;
  hasPistol: boolean;
  pistolAmmo: number;
  hasShotgun: boolean;
  shotgunAmmo: number;
  stage4IntroDone: boolean;
  stage4ChaseWon: boolean;
  stage4VillainDefeated: boolean;
  stage4HasWalkie: boolean;
  stage4TunnelEscaped: boolean;
  stage4WindshieldCracked: boolean;
  stage4CarDisabled: boolean;
  stage5RakaTraceFound: boolean;
  stage5ArmsKey: boolean;
  stage5SawPowerOn: boolean;
  stage5MandorDefeated: boolean;
  stage5MandorCodeTaken: boolean;
  stage6PosRead: boolean;
  stage6PumpStarted: boolean;
  stage6ValveKeyTaken: boolean;
  stage7WoonhuisSuppliesTaken: boolean;
  stage7LabSealTaken: boolean;
  stage7LibraryKeyTaken: boolean;
  stage7CellKeyTaken: boolean;
  stage7ChaserDefeated: boolean;
  stage7RakaRescued: boolean;
  sompralCount: number;
  stage1PowerMask: number;
  stage1MarketPowerOn: boolean;
  stage1MandorPhotoFound: boolean;
  stage1FrontDoorLocked: boolean;
  stage1CarTwistShown: boolean;
  collectedDocs: InventoryDoc[];
}

export interface SectorApi {
  THREE: typeof THREE;
  BRANCH_ROADS: Array<{ id: number; frames: RoadFrame[]; name?: string }>;
  EXPLORE_ANCHORS: Record<string, ExploreAnchor>;
  HIDING_SPOTS: Array<Record<string, any>>;
  exploreZones: Array<Record<string, any>>;
  randomLootSpots: Array<Record<string, any>>;
  computeWorldTerrainHeight: (x: number, z: number) => number;
  sampleVisualTerrainSurfaceY?: (x: number, z: number) => number;
  addSolidObstacle: (x: number, z: number, radius: number, sectorTag?: string | null) => void;
  registerWalkBox: (cx: number, cz: number, rotY: number, hx: number, hz: number, keyTag?: string | null, carSolid?: boolean, carOnly?: boolean, minY?: number, maxY?: number) => any;
  registerCarOnlyBox: (parent: THREE.Object3D, lx: number, lz: number, totalRotY: number, hx: number, hz: number, keyTag?: string) => any;
  registerDamageableShack?: (group: THREE.Object3D, wx: number, wz: number, rotY: number, hx: number, hz: number) => void;
  registerColonialHouse?: (opts: {
    wx: number;
    wz: number;
    rotY: number;
    halfW: number;
    minZ: number;
    maxZ: number;
    floorY: number;
    evalLocal?: (clx: number, clz: number, curY: number) => { floorY?: number | null; indoorDark?: number };
  }) => void;
  registerColonialDoor?: (opts: {
    wx: number;
    wz: number;
    pivot: THREE.Object3D;
    pivot2?: THREE.Object3D;
    walkBox: any;
    openAngle?: number;
    label: string;
  }) => void;
  spawnZombie?: (x: number, z: number, heading?: number, opts?: Record<string, any>) => any;
  spawnChainedZombie?: (x: number, z: number, heading?: number, opts?: Record<string, any>) => any;
  damageZombiesInRadius?: (x: number, y: number, z: number, radius?: number, dmg?: number, dirX?: number, dirZ?: number) => number;
  addWorldWallCollider: (parent: THREE.Object3D, lx: number, lz: number, rotY: number, hx: number, hz: number, keyTag?: string | null, minY?: number, maxY?: number, skipCircleObstacles?: boolean) => void;
  resolveWalkBoxes: (nx: number, nz: number, rad?: number, carOnly?: boolean, curY?: number | null) => [number, number];
  setIndoorHooks: (opts: {
    evalFloorY?: (x: number, z: number, curY: number) => number | null;
    update?: (dt: number) => void;
    resolveProps?: (nx: number, nz: number, curY: number, rad: number) => [number, number];
  }) => void;
  setIndoorDarkness: (v: number) => void;
  triggerAmbush: (immediateChase?: boolean) => void;
  registerWarmLight: (x: number, y: number, z: number, colorHex: number, intensity: number, dist: number, sectorTag?: string | null) => void;
  buildStreetLampRow: (parentGroup: THREE.Group, frames: RoadFrame[], uStart: number, uEnd: number, stepFrames: number, sideOffset?: number) => void;
  buildTownHouse: (parentGroup: THREE.Group, x: number, z: number, rotY: number, opts?: Record<string, any>) => THREE.Group;
  buildColonialHouse: (parentGroup: THREE.Group, x: number, z: number, rotY: number, opts?: Record<string, any>) => THREE.Group;
  buildVillageHouse: (parentGroup: THREE.Group, anchor: ExploreAnchor, lx: number, lz: number, rotY: number, w: number, d: number, h: number, opts?: Record<string, any>) => THREE.Group;
  createZoneBase: (anchor: ExploreAnchor, clearRadius: number, parentGroup?: THREE.Group) => { g: THREE.Group; rotY: number };
  addCampfireProp: (parent: THREE.Group, lx: number, lz: number) => void;
  createVillagerNPC: (opts: Record<string, any>) => Record<string, any>;
  activeSectorInteractables: SectorInteractable[];
  expPt: (g: THREE.Object3D, lx: number, ly: number, lz: number) => THREE.Vector3;
  mats: Record<string, any>;
  geos?: Record<string, any>;
  spawnBushInstances: (
    parent: THREE.Object3D,
    spots: Array<{ x: number; y: number; z: number; rotY?: number; sx?: number; sy?: number; sz?: number; tint?: number }>,
    opts?: { lowDetail?: boolean; variant?: 'bush' | 'tea'; contactShadow?: boolean; baseTint?: [number, number, number]; fallbackGeo?: any; fallbackMat?: any }
  ) => void;
  spawnGlbTree: (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    sc: number,
    rotY: number,
    opts?: { barkHex?: number; leafHex?: number }
  ) => THREE.Group;
  spawnTreeInstances: (
    parent: THREE.Object3D,
    spots: Array<{ x: number; y: number; z: number; rotY?: number; sc?: number; tint?: number }>,
    opts?: { baseLeafTint?: [number, number, number] }
  ) => void;
  createGlbKey: () => THREE.Group;
  createGlbCrowbar?: () => THREE.Group;
  createGlbBarrel?: (kind?: 'oil' | 'metal' | 'auto', height?: number) => THREE.Group;
  createCardboardBox?: (seed?: number) => THREE.Group;
  createItemAura: (opts?: { radius?: number; height?: number; intensity?: number }) => THREE.Group;
  getTunnelSystem?: () => TunnelLabyrinthSystem | null;
  getStory: () => StoryState;
  sound: {
    playUnlock: () => void;
    playNoiseTrap: (soft?: boolean) => void;
    playCheckpointChime: () => void;
  };
  showToast: (msg: string) => void;
  showSubtitle: (speaker: string, text: string, choices?: any, duration?: number) => void;
  updateStoryUI: () => void;
  openPadlockModal?: (opts: {
    title: string;
    subtitle: string;
    code: string;
    hintText?: string;
    onSuccess: () => void;
  }) => void;
  openDocumentModal?: (opts: DocumentModalOpts) => void;
  triggerSompralViolation?: (reason: string, severity?: number) => void;
  triggerAmbushAt?: (x: number, z: number, immediateChase?: boolean) => void;
  playerPos?: () => { x: number; y: number; z: number; yaw: number; onFoot?: boolean; flashlightOn?: boolean };
  getCarState?: () => { x: number; y: number; z: number; heading: number; speed: number; onFoot: boolean };
  setCarPhysicsTransform?: (x: number, y: number, z: number, heading: number, speed?: number) => void;
  placeCarAtBranchU?: (branchIdx: number, u: number) => void;
  nudgeCarSpeed?: (delta: number, shake?: number) => void;
  setWindshieldCracked?: (cracked: boolean) => void;
  setCarElectricalDisabled?: (disabled: boolean) => void;
  forceExitCar?: () => void;
  forceEnterCar?: () => void;
  setTunnelChaseHud?: (opts: { visible: boolean; title?: string; phase?: string; hpFrac?: number; distLeft?: number; timerSec?: number } | null) => void;
  setCutsceneOverlay?: (active: boolean) => void;
  setDamageVignette?: (intensity: number) => void;
  clearActiveZombies?: () => void;
  triggerShockStunAt?: (x: number, z: number, radius?: number, stunSec?: number) => number;
  triggerEnding?: () => void;
  getSound?: () => {
    playGunshot: () => void;
    playEmptyClick: () => void;
    playElectricShock: () => void;
    playWindshieldCrack: () => void;
    playTunnelExplosion: () => void;
    playCrash: (intensity?: number) => void;
    playHorrorSting: () => void;
  };
}

export type SectorBuilder = (api: SectorApi, sectorGrp: THREE.Group) => void;
