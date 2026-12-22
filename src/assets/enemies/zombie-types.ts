import type * as THREE from 'three';

export type WeaponDamageType = 'thrown' | 'blunt' | 'sharp' | 'firearm' | 'fist';

export type ZombieVariantId =
  | 'chained-armless'
  | 'chainsaw'
  | 'crawler'
  | 'watcher'
  | 'brute'
  | 'human-villain'
  | 'mutant-korslet'
  | string;

export interface ZombieDropPickupOpts {
  id?: string;
  kind: 'panel-keys' | 'chainsaw' | 'shovel' | 'fuel-can' | 'pendopo-key' | 'cungkup-seal' | 'walkie-pistol';
  label: string;
}

export interface ZombieSpawnOptions {
  variant?: ZombieVariantId;
  hp?: number;
  speedMult?: number;
  aggroRange?: number;
  scale?: number;
  dropPickup?: ZombieDropPickupOpts;
  patrolPoints?: Array<{ x: number; z: number }>;
}

/** Shared articulated 3D rig contract implemented by all zombie asset variants. */
export interface ZombieVisualRig {
  variant: ZombieVariantId;
  group: THREE.Group;
  torsoPivot: THREE.Group;
  headPivot: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  kneeL?: THREE.Group;
  kneeR?: THREE.Group;
  groundShadow?: THREE.Mesh;
  groundShadowMat?: THREE.MeshBasicMaterial;
  chainTail: THREE.Group | null;
  armL?: THREE.Group | null;
  armR?: THREE.Group | null;
  onCustomUpdate?: (dt: number, time: number, isWalking: boolean) => void;
  woundLayer: THREE.Group;
  torsoHalfW: number;
  torsoHalfD: number;
  headThresholdY: number;
  totalHeight: number;
}
