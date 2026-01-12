import type { Vector3 } from '../../entities';
import type { ScalingContext, ScalingStrategy } from './scaling-strategy';

/**
 * Uniform scaling strategy
 * Scales equally on all axes using the first scale component
 */
export class UniformScalingStrategy implements ScalingStrategy {
  readonly type = 'uniform' as const;

  apply(scale: Vector3, _context: ScalingContext): Vector3 {
    // Use the first component for all axes
    const s = scale[0];
    return [s, s, s];
  }
}
