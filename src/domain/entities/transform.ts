import type { NumberOrExpr } from './expression';
import type { ScalingStrategyType } from './volume';

/**
 * 3D vector type for translations
 */
export type Vector3 = [number, number, number];

/**
 * 3D vector that can contain expressions
 */
export type Vector3Expr = [NumberOrExpr, NumberOrExpr, NumberOrExpr];

/**
 * Euler angles in degrees (x, y, z rotation)
 */
export type EulerAngles = [number, number, number];

/**
 * Euler angles that can contain expressions
 */
export type EulerAnglesExpr = [NumberOrExpr, NumberOrExpr, NumberOrExpr];

/**
 * Scale can be uniform (single number) or non-uniform (per-axis)
 */
export type ScaleVector = number | [number, number, number];

/**
 * Scale that can contain expressions
 */
export type ScaleVectorExpr = NumberOrExpr | [NumberOrExpr, NumberOrExpr, NumberOrExpr];

/**
 * Resolved transform with all expressions evaluated
 */
export interface ResolvedTransform {
  translate?: Vector3;
  rotate?: EulerAngles;
  scale?: ScaleVector;
  scalingStrategy?: ScalingStrategyType;
}

/**
 * Bounding box for geometry
 */
export interface BoundingBox {
  min: Vector3;
  max: Vector3;
}

/**
 * Get the size of a bounding box
 */
export function getBoundingBoxSize(box: BoundingBox): Vector3 {
  return [
    box.max[0] - box.min[0],
    box.max[1] - box.min[1],
    box.max[2] - box.min[2],
  ];
}

/**
 * Get the center of a bounding box
 */
export function getBoundingBoxCenter(box: BoundingBox): Vector3 {
  return [
    (box.min[0] + box.max[0]) / 2,
    (box.min[1] + box.max[1]) / 2,
    (box.min[2] + box.max[2]) / 2,
  ];
}

/**
 * Create a bounding box from min/max points
 */
export function createBoundingBox(min: Vector3, max: Vector3): BoundingBox {
  return { min, max };
}

/**
 * Expand a bounding box to include a point
 */
export function expandBoundingBox(box: BoundingBox, point: Vector3): BoundingBox {
  return {
    min: [
      Math.min(box.min[0], point[0]),
      Math.min(box.min[1], point[1]),
      Math.min(box.min[2], point[2]),
    ],
    max: [
      Math.max(box.max[0], point[0]),
      Math.max(box.max[1], point[1]),
      Math.max(box.max[2], point[2]),
    ],
  };
}

/**
 * Merge two bounding boxes
 */
export function mergeBoundingBoxes(a: BoundingBox, b: BoundingBox): BoundingBox {
  return {
    min: [
      Math.min(a.min[0], b.min[0]),
      Math.min(a.min[1], b.min[1]),
      Math.min(a.min[2], b.min[2]),
    ],
    max: [
      Math.max(a.max[0], b.max[0]),
      Math.max(a.max[1], b.max[1]),
      Math.max(a.max[2], b.max[2]),
    ],
  };
}
