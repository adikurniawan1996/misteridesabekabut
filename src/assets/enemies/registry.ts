import type { ZombieVariantId, ZombieVisualRig } from './zombie-types';
import { buildChainedZombieVisual } from './chained-zombie';

type ZombieRigBuilder = (scale?: number) => ZombieVisualRig;

export const ZOMBIE_VARIANTS: Record<string, ZombieRigBuilder> = {
  'chained-armless': buildChainedZombieVisual
};

/** Instantiates any registered zombie visual rig by variant id, falling back cleanly. */
export function createZombieRig(variant: ZombieVariantId = 'chained-armless', scale = 1.0): ZombieVisualRig {
  const builder = ZOMBIE_VARIANTS[variant] || ZOMBIE_VARIANTS['chained-armless'];
  return builder(scale);
}
