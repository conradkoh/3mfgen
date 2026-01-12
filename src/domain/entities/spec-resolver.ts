import type { ModelSpec } from './spec';
import type { VolumeNode, PrimitiveVolume, BooleanVolume, TransformedVolume } from './volume';
import type { NumberOrExpr } from './expression';
import type { ParameterContext } from './parameters';
import {
  resolveParameters,
  resolveNumberOrExpr,
  resolveVector3,
} from './parameters';
import { isExpression } from './expression';
import { isPrimitiveVolume, isBooleanVolume, isTransformedVolume } from './volume';

// ===================
// RESOLVED TYPES
// ===================

/**
 * Resolved dimensions with all expressions evaluated to numbers
 */
export type ResolvedDimensions = Record<string, number | boolean>;

/**
 * Resolved primitive volume with all expressions evaluated
 */
export interface ResolvedPrimitiveVolume {
  type: 'primitive';
  id?: string;
  name?: string;
  shape: string;
  dimensions: ResolvedDimensions;
}

/**
 * Resolved boolean volume with all expressions evaluated
 */
export interface ResolvedBooleanVolume {
  type: 'boolean';
  id?: string;
  name?: string;
  operation: 'union' | 'difference' | 'intersection';
  children: ResolvedVolumeNode[];
}

/**
 * Resolved transformed volume with all expressions evaluated
 */
export interface ResolvedTransformedVolume {
  type: 'transform';
  id?: string;
  name?: string;
  translate?: [number, number, number];
  rotate?: [number, number, number];
  scale?: number | [number, number, number];
  scalingStrategy?: 'uniform' | 'non-uniform' | 'fit-to-bounds' | 'aspect-ratio';
  child: ResolvedVolumeNode;
}

/**
 * Union of all resolved volume types
 */
export type ResolvedVolumeNode =
  | ResolvedPrimitiveVolume
  | ResolvedBooleanVolume
  | ResolvedTransformedVolume;

/**
 * Resolved model spec with all expressions evaluated
 */
export interface ResolvedModelSpec {
  version: '1.0';
  units: 'mm' | 'cm' | 'in';
  parameters: Record<string, number>;
  root: ResolvedVolumeNode;
  metadata?: {
    author?: string;
    license?: string;
    tags?: string[];
    description?: string;
  };
}

// ===================
// RESOLVER FUNCTIONS
// ===================

/**
 * Resolve all dimensions in an object
 */
function resolveDimensions(
  dimensions: Record<string, NumberOrExpr | boolean | number | undefined>,
  ctx: ParameterContext
): ResolvedDimensions {
  const resolved: ResolvedDimensions = {};

  for (const [key, value] of Object.entries(dimensions)) {
    if (value === undefined) {
      continue;
    }
    if (typeof value === 'boolean') {
      resolved[key] = value;
    } else if (typeof value === 'number') {
      resolved[key] = value;
    } else if (isExpression(value)) {
      resolved[key] = resolveNumberOrExpr(value, ctx);
    }
  }

  return resolved;
}

/**
 * Resolve a primitive volume
 */
function resolvePrimitiveVolume(
  volume: PrimitiveVolume,
  ctx: ParameterContext
): ResolvedPrimitiveVolume {
  return {
    type: 'primitive',
    id: volume.id,
    name: volume.name,
    shape: volume.shape,
    dimensions: resolveDimensions(volume.dimensions as unknown as Record<string, NumberOrExpr | boolean | number | undefined>, ctx),
  };
}

/**
 * Resolve a boolean volume
 */
function resolveBooleanVolume(
  volume: BooleanVolume,
  ctx: ParameterContext
): ResolvedBooleanVolume {
  return {
    type: 'boolean',
    id: volume.id,
    name: volume.name,
    operation: volume.operation,
    children: volume.children.map((child) => resolveVolumeNode(child, ctx)),
  };
}

/**
 * Resolve a scale value (can be uniform or per-axis)
 */
function resolveScaleValue(
  scale: NumberOrExpr | [NumberOrExpr, NumberOrExpr, NumberOrExpr],
  ctx: ParameterContext
): number | [number, number, number] {
  if (Array.isArray(scale)) {
    return resolveVector3(scale, ctx);
  }
  return resolveNumberOrExpr(scale, ctx);
}

/**
 * Resolve a transformed volume
 */
function resolveTransformedVolume(
  volume: TransformedVolume,
  ctx: ParameterContext
): ResolvedTransformedVolume {
  const resolved: ResolvedTransformedVolume = {
    type: 'transform',
    id: volume.id,
    name: volume.name,
    child: resolveVolumeNode(volume.child, ctx),
  };

  if (volume.translate) {
    resolved.translate = resolveVector3(volume.translate, ctx);
  }

  if (volume.rotate) {
    resolved.rotate = resolveVector3(volume.rotate, ctx);
  }

  if (volume.scale !== undefined) {
    resolved.scale = resolveScaleValue(volume.scale, ctx);
  }

  if (volume.scalingStrategy) {
    resolved.scalingStrategy = volume.scalingStrategy;
  }

  return resolved;
}

/**
 * Resolve a volume node (dispatches to appropriate resolver)
 */
function resolveVolumeNode(node: VolumeNode, ctx: ParameterContext): ResolvedVolumeNode {
  if (isPrimitiveVolume(node)) {
    return resolvePrimitiveVolume(node, ctx);
  }
  if (isBooleanVolume(node)) {
    return resolveBooleanVolume(node, ctx);
  }
  if (isTransformedVolume(node)) {
    return resolveTransformedVolume(node, ctx);
  }
  throw new Error(`Unknown volume node type: ${(node as VolumeNode).type}`);
}

/**
 * Resolve a complete model spec
 * Evaluates all parameter expressions and resolves all volume expressions
 */
export function resolveSpec(spec: ModelSpec): ResolvedModelSpec {
  // First, resolve all parameters (handles dependencies between parameters)
  const resolvedParameters = resolveParameters(spec.parameters || {});

  // Create the parameter context
  const ctx: ParameterContext = { parameters: resolvedParameters };

  // Resolve the root volume tree
  const resolvedRoot = resolveVolumeNode(spec.root, ctx);

  return {
    version: spec.version,
    units: spec.units,
    parameters: resolvedParameters,
    root: resolvedRoot,
    metadata: spec.metadata,
  };
}
