import type { Vector3 } from '../../entities';
import type { ScalingContext, ScalingStrategy } from './scaling-strategy';

/**
 * Non-uniform scaling strategy
 * Scales independently per axis, using each component as-is
 */
export class NonUniformScalingStrategy implements ScalingStrategy {
  readonly type = 'non-uniform' as const;

  apply(scale: Vector3, _context: ScalingContext): Vector3 {
    // Use each component independently
    return scale;
  }
}
