import type { NumberOrExpr, Expression } from './expression';

// ===================
// BASE TYPES
// ===================

/**
 * Base interface for all volumes
 * All volumes can have optional id and name for AI/user reference
 */
export interface VolumeBase {
  /** Unique identifier for AI/user reference */
  id?: string;
  /** Human-readable name */
  name?: string;
}

// ===================
// BASIC PRIMITIVE DIMENSIONS
// ===================

export interface BoxDimensions {
  width: NumberOrExpr;
  height: NumberOrExpr;
  depth: NumberOrExpr;
}

export interface SphereDimensions {
  radius: NumberOrExpr;
}

export interface CylinderDimensions {
  radius: NumberOrExpr;
  height: NumberOrExpr;
}

export interface ConeDimensions {
  radiusBottom: NumberOrExpr;
  radiusTop: NumberOrExpr;
  height: NumberOrExpr;
}

export interface TorusDimensions {
  majorRadius: NumberOrExpr;
  minorRadius: NumberOrExpr;
}

// ===================
// DESIGN PRIMITIVE DIMENSIONS
// ===================

export interface RoundedBoxDimensions {
  width: NumberOrExpr;
  height: NumberOrExpr;
  depth: NumberOrExpr;
  /** Corner radius */
  radius: NumberOrExpr;
  /** Smoothness of corners (default: 8) */
  segments?: number;
}

export interface ChamferedBoxDimensions {
  width: NumberOrExpr;
  height: NumberOrExpr;
  depth: NumberOrExpr;
  /** Chamfer distance from edge */
  chamfer: NumberOrExpr;
}

export interface CapsuleDimensions {
  radius: NumberOrExpr;
  /** Total length including caps */
  length: NumberOrExpr;
}

export interface StadiumDimensions {
  /** Total width */
  width: NumberOrExpr;
  /** Extrusion height */
  height: NumberOrExpr;
  /** End cap radius */
  radius: NumberOrExpr;
}

export interface HexagonalPrismDimensions {
  /** Circumradius (center to vertex) */
  radius: NumberOrExpr;
  height: NumberOrExpr;
  /** Flat side up vs. vertex up (default: true) */
  flatTop?: boolean;
}

export interface TriangularPrismDimensions {
  /** Side length */
  side: NumberOrExpr;
  height: NumberOrExpr;
}

export interface WedgeDimensions {
  /** x-axis */
  width: NumberOrExpr;
  /** y-axis (vertical face) */
  height: NumberOrExpr;
  /** z-axis (slope direction) */
  depth: NumberOrExpr;
}

export interface PipeDimensions {
  outerRadius: NumberOrExpr;
  /** Must be < outerRadius */
  innerRadius: NumberOrExpr;
  height: NumberOrExpr;
}

export interface TubeDimensions {
  /** Bend radius */
  majorRadius: NumberOrExpr;
  /** Tube radius */
  minorRadius: NumberOrExpr;
  /** Arc angle in degrees (360 = full torus) */
  arc: NumberOrExpr;
}

// ===================
// PRIMITIVE SHAPE TYPES
// ===================

export type BasicPrimitiveShape = 'box' | 'sphere' | 'cylinder' | 'cone' | 'torus';

export type DesignPrimitiveShape =
  | 'rounded-box'
  | 'chamfered-box'
  | 'capsule'
  | 'stadium'
  | 'hexagonal-prism'
  | 'triangular-prism'
  | 'wedge'
  | 'pipe'
  | 'tube';

export type PrimitiveShape = BasicPrimitiveShape | DesignPrimitiveShape;

// ===================
// PRIMITIVE VOLUMES (typed by shape)
// ===================

export interface BoxVolume extends VolumeBase {
  type: 'primitive';
  shape: 'box';
  dimensions: BoxDimensions;
}

export interface SphereVolume extends VolumeBase {
  type: 'primitive';
  shape: 'sphere';
  dimensions: SphereDimensions;
}

export interface CylinderVolume extends VolumeBase {
  type: 'primitive';
  shape: 'cylinder';
  dimensions: CylinderDimensions;
}

export interface ConeVolume extends VolumeBase {
  type: 'primitive';
  shape: 'cone';
  dimensions: ConeDimensions;
}

export interface TorusVolume extends VolumeBase {
  type: 'primitive';
  shape: 'torus';
  dimensions: TorusDimensions;
}

export interface RoundedBoxVolume extends VolumeBase {
  type: 'primitive';
  shape: 'rounded-box';
  dimensions: RoundedBoxDimensions;
}

export interface ChamferedBoxVolume extends VolumeBase {
  type: 'primitive';
  shape: 'chamfered-box';
  dimensions: ChamferedBoxDimensions;
}

export interface CapsuleVolume extends VolumeBase {
  type: 'primitive';
  shape: 'capsule';
  dimensions: CapsuleDimensions;
}

export interface StadiumVolume extends VolumeBase {
  type: 'primitive';
  shape: 'stadium';
  dimensions: StadiumDimensions;
}

export interface HexagonalPrismVolume extends VolumeBase {
  type: 'primitive';
  shape: 'hexagonal-prism';
  dimensions: HexagonalPrismDimensions;
}

export interface TriangularPrismVolume extends VolumeBase {
  type: 'primitive';
  shape: 'triangular-prism';
  dimensions: TriangularPrismDimensions;
}

export interface WedgeVolume extends VolumeBase {
  type: 'primitive';
  shape: 'wedge';
  dimensions: WedgeDimensions;
}

export interface PipeVolume extends VolumeBase {
  type: 'primitive';
  shape: 'pipe';
  dimensions: PipeDimensions;
}

export interface TubeVolume extends VolumeBase {
  type: 'primitive';
  shape: 'tube';
  dimensions: TubeDimensions;
}

export type PrimitiveVolume =
  | BoxVolume
  | SphereVolume
  | CylinderVolume
  | ConeVolume
  | TorusVolume
  | RoundedBoxVolume
  | ChamferedBoxVolume
  | CapsuleVolume
  | StadiumVolume
  | HexagonalPrismVolume
  | TriangularPrismVolume
  | WedgeVolume
  | PipeVolume
  | TubeVolume;

// ===================
// BOOLEAN VOLUMES
// ===================

export type BooleanOperation = 'union' | 'difference' | 'intersection';

export interface BooleanVolume extends VolumeBase {
  type: 'boolean';
  operation: BooleanOperation;
  children: VolumeNode[];
}

// ===================
// TRANSFORMED VOLUMES
// ===================

export type ScaleValue = NumberOrExpr | [NumberOrExpr, NumberOrExpr, NumberOrExpr];
export type ScalingStrategyType = 'uniform' | 'non-uniform' | 'fit-to-bounds' | 'aspect-ratio';

export interface TransformedVolume extends VolumeBase {
  type: 'transform';
  translate?: [NumberOrExpr, NumberOrExpr, NumberOrExpr];
  /** Euler angles in degrees */
  rotate?: [NumberOrExpr, NumberOrExpr, NumberOrExpr];
  scale?: ScaleValue;
  scalingStrategy?: ScalingStrategyType;
  child: VolumeNode;
}

// ===================
// VOLUME NODE UNION
// ===================

export type VolumeNode = PrimitiveVolume | BooleanVolume | TransformedVolume;

// ===================
// TYPE GUARDS
// ===================

export function isPrimitiveVolume(node: VolumeNode): node is PrimitiveVolume {
  return node.type === 'primitive';
}

export function isBooleanVolume(node: VolumeNode): node is BooleanVolume {
  return node.type === 'boolean';
}

export function isTransformedVolume(node: VolumeNode): node is TransformedVolume {
  return node.type === 'transform';
}

export function isBasicPrimitive(shape: PrimitiveShape): shape is BasicPrimitiveShape {
  return ['box', 'sphere', 'cylinder', 'cone', 'torus'].includes(shape);
}

export function isDesignPrimitive(shape: PrimitiveShape): shape is DesignPrimitiveShape {
  return [
    'rounded-box',
    'chamfered-box',
    'capsule',
    'stadium',
    'hexagonal-prism',
    'triangular-prism',
    'wedge',
    'pipe',
    'tube',
  ].includes(shape);
}
