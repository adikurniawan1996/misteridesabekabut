import type * as THREE from 'three';
import type { HumanoidRig } from './HumanoidRig';
import type { AnimationPreset } from './RigAnimator';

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
  kind:
    | 'panel-keys'
    | 'chainsaw'
    | 'shovel'
    | 'fuel-can'
    | 'pendopo-key'
    | 'cungkup-seal'
    | 'walkie-pistol'
    | 'mandor-override-key'
    | 'tower-boss-key'
    | 'school-boss-key';
  label: string;
}

export interface ZombieNavNode {
  x: number;
  y: number;
  z: number;
  neighbors: number[];
}

export interface ZombieSpawnOptions {
  variant?: ZombieVariantId;
  hp?: number;
  speedMult?: number;
  aggroRange?: number;
  scale?: number;
  dropPickup?: ZombieDropPickupOpts;
  patrolPoints?: Array<{ x: number; z: number }>;
  navGraph?: ZombieNavNode[];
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
  humanoidRig?: HumanoidRig;
  animPreset?: AnimationPreset;
  woundLayer: THREE.Group;
  torsoHalfW: number;
  torsoHalfD: number;
  headThresholdY: number;
  totalHeight: number;
}
