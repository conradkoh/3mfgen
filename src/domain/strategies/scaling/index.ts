import type { ScalingStrategyType } from '../../entities';
import type { ScalingStrategy } from './scaling-strategy';
import { UniformScalingStrategy } from './uniform-scaling';
import { NonUniformScalingStrategy } from './non-uniform-scaling';
import { FitToBoundsScalingStrategy } from './fit-to-bounds-scaling';
import { AspectRatioScalingStrategy } from './aspect-ratio-scaling';

// Re-export types and utilities
export type { ScalingContext, ScalingStrategy } from './scaling-strategy';
export { normalizeScale } from './scaling-strategy';

// Re-export strategy implementations
export { UniformScalingStrategy } from './uniform-scaling';
export { NonUniformScalingStrategy } from './non-uniform-scaling';
export { FitToBoundsScalingStrategy } from './fit-to-bounds-scaling';
export { AspectRatioScalingStrategy } from './aspect-ratio-scaling';

/**
 * Registry of all scaling strategies
 */
const strategyRegistry: Record<ScalingStrategyType, ScalingStrategy> = {
  uniform: new UniformScalingStrategy(),
  'non-uniform': new NonUniformScalingStrategy(),
  'fit-to-bounds': new FitToBoundsScalingStrategy(),
  'aspect-ratio': new AspectRatioScalingStrategy(),
};

/**
 * Get a scaling strategy by type
 * @param type the strategy type
 * @returns the strategy instance
 */
export function getScalingStrategy(type: ScalingStrategyType): ScalingStrategy {
  return strategyRegistry[type];
}

/**
 * Get the default scaling strategy (uniform)
 */
export function getDefaultScalingStrategy(): ScalingStrategy {
  return strategyRegistry.uniform;
}
