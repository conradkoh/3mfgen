import type { Vector3 } from '../../entities';
import { getBoundingBoxSize } from '../../entities';
import type { ScalingContext, ScalingStrategy } from './scaling-strategy';

/**
 * Fit-to-bounds scaling strategy
 * Scales the geometry to fit within a target bounding box while maintaining aspect ratio
 * If no target bounds are provided, uses the scale vector as target size
 */
export class FitToBoundsScalingStrategy implements ScalingStrategy {
  readonly type = 'fit-to-bounds' as const;

  apply(scale: Vector3, context: ScalingContext): Vector3 {
    const originalSize = getBoundingBoxSize(context.originalBounds);

    // Determine target size
    let targetSize: Vector3;
    if (context.targetBounds) {
      targetSize = getBoundingBoxSize(context.targetBounds);
    } else {
      // Use scale as absolute target size
      targetSize = scale;
    }

    // Calculate scale factors for each axis
    const scaleFactors: Vector3 = [
      originalSize[0] > 0 ? targetSize[0] / originalSize[0] : 1,
      originalSize[1] > 0 ? targetSize[1] / originalSize[1] : 1,
      originalSize[2] > 0 ? targetSize[2] / originalSize[2] : 1,
    ];

    // Use the smallest scale factor to maintain aspect ratio and fit within bounds
    const minScale = Math.min(...scaleFactors);
    return [minScale, minScale, minScale];
  }
}
