import type { Vector3 } from '../../entities';
import type { ScalingContext, ScalingStrategy } from './scaling-strategy';

/**
 * Aspect ratio scaling strategy
 * Scales uniformly using the smallest requested scale factor
 * This ensures the geometry maintains its proportions
 */
export class AspectRatioScalingStrategy implements ScalingStrategy {
  readonly type = 'aspect-ratio' as const;

  apply(scale: Vector3, context: ScalingContext): Vector3 {
    let effectiveScale: number;

    if (context.preserveAxis) {
      // If an axis is specified to preserve, use that axis's scale factor
      switch (context.preserveAxis) {
        case 'x':
          effectiveScale = scale[0];
          break;
        case 'y':
          effectiveScale = scale[1];
          break;
        case 'z':
          effectiveScale = scale[2];
          break;
      }
    } else {
      // Use the smallest scale factor to maintain proportions
      effectiveScale = Math.min(...scale);
    }

    return [effectiveScale, effectiveScale, effectiveScale];
  }
}
