import type { BoundingBox, ScalingStrategyType, Vector3 } from '../../entities';

/**
 * Context for scaling operations
 */
export interface ScalingContext {
  /** Original bounding box of the geometry */
  originalBounds: BoundingBox;
  /** Target bounding box (for fit-to-bounds strategy) */
  targetBounds?: BoundingBox;
  /** Axis to preserve during scaling */
  preserveAxis?: 'x' | 'y' | 'z';
}

/**
 * Strategy interface for scaling behaviors
 * Implements the Strategy pattern for interchangeable scaling algorithms
 */
export interface ScalingStrategy {
  /** The type identifier for this strategy */
  readonly type: ScalingStrategyType;

  /**
   * Apply the scaling strategy
   * @param scale the requested scale factors [x, y, z]
   * @param context additional context for the scaling operation
   * @returns the adjusted scale factors to apply
   */
  apply(scale: Vector3, context: ScalingContext): Vector3;
}

/**
 * Normalize a scale value to a Vector3
 * Handles both uniform (single number) and non-uniform ([x, y, z]) scale values
 */
export function normalizeScale(scale: number | Vector3): Vector3 {
  if (typeof scale === 'number') {
    return [scale, scale, scale];
  }
  return scale;
}
