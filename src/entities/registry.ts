import type { ZombieVariantId, ZombieVisualRig } from './zombie-types';
import { buildChainedZombieVisual } from './chained-zombie';
import { buildColonialChainsawZombieRig } from './ChainsawZombie';
import {
  buildBruteZombieVisual,
  buildCrawlerZombieVisual,
  buildWatcherZombieVisual
} from './zombie-mutants';
import {
  buildHumanVillainVisual,
  buildMutantKorsletVisual
} from './zombie-stage4';

type ZombieRigBuilder = (scale?: number) => ZombieVisualRig;

export const ZOMBIE_VARIANTS: Record<string, ZombieRigBuilder> = {
  'chained-armless': buildChainedZombieVisual,
  'chainsaw': buildColonialChainsawZombieRig,
  'crawler': buildCrawlerZombieVisual,
  'watcher': buildWatcherZombieVisual,
  'brute': buildBruteZombieVisual,
  'human-villain': buildHumanVillainVisual,
  'mutant-korslet': buildMutantKorsletVisual
};

/** Instantiates any registered zombie visual rig by variant id, falling back cleanly. */
export function createZombieRig(variant: ZombieVariantId = 'chained-armless', scale = 1.0): ZombieVisualRig {
  const builder = ZOMBIE_VARIANTS[variant] || ZOMBIE_VARIANTS['chained-armless'];
  return builder(scale);
}
