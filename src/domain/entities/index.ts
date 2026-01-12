// Expression types
export {
  type Expression,
  type NumberOrExpr,
  isExpression,
  isNumberOrExpr,
} from './expression';

// Volume types
export {
  type VolumeBase,
  type BoxDimensions,
  type SphereDimensions,
  type CylinderDimensions,
  type ConeDimensions,
  type TorusDimensions,
  type RoundedBoxDimensions,
  type ChamferedBoxDimensions,
  type CapsuleDimensions,
  type StadiumDimensions,
  type HexagonalPrismDimensions,
  type TriangularPrismDimensions,
  type WedgeDimensions,
  type PipeDimensions,
  type TubeDimensions,
  type BasicPrimitiveShape,
  type DesignPrimitiveShape,
  type PrimitiveShape,
  type BoxVolume,
  type SphereVolume,
  type CylinderVolume,
  type ConeVolume,
  type TorusVolume,
  type RoundedBoxVolume,
  type ChamferedBoxVolume,
  type CapsuleVolume,
  type StadiumVolume,
  type HexagonalPrismVolume,
  type TriangularPrismVolume,
  type WedgeVolume,
  type PipeVolume,
  type TubeVolume,
  type PrimitiveVolume,
  type BooleanOperation,
  type BooleanVolume,
  type ScaleValue,
  type ScalingStrategyType,
  type TransformedVolume,
  type VolumeNode,
  isPrimitiveVolume,
  isBooleanVolume,
  isTransformedVolume,
  isBasicPrimitive,
  isDesignPrimitive,
} from './volume';

// Transform types
export {
  type Vector3,
  type Vector3Expr,
  type EulerAngles,
  type EulerAnglesExpr,
  type ScaleVector,
  type ScaleVectorExpr,
  type ResolvedTransform,
  type BoundingBox,
  getBoundingBoxSize,
  getBoundingBoxCenter,
  createBoundingBox,
  expandBoundingBox,
  mergeBoundingBoxes,
} from './transform';

// Parameter types
export {
  type ParameterValue,
  type Parameters,
  type ParameterContext,
  ExpressionError,
  evaluateExpression,
  resolveNumberOrExpr,
  resolveVector3,
  resolveParameters,
  getParameterReferences,
} from './parameters';

// Spec types
export {
  type Unit,
  type ModelMetadata,
  type ModelSpec,
  DEFAULT_SPEC,
  UNIT_TO_MM,
  toMillimeters,
  fromMillimeters,
} from './spec';

// Model types
export {
  type Model,
  createModel,
  updateModelSpec,
  isValidModelId,
  nameToModelId,
} from './model';

// Spec resolver types
export {
  type ResolvedDimensions,
  type ResolvedPrimitiveVolume,
  type ResolvedBooleanVolume,
  type ResolvedTransformedVolume,
  type ResolvedVolumeNode,
  type ResolvedModelSpec,
  resolveSpec,
} from './spec-resolver';

// Validation
export { ValidationError, validateSpec } from './validation';
