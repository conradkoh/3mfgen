import type { ModelSpec } from './spec';
import type { VolumeNode, PrimitiveShape } from './volume';
import { isExpression } from './expression';

/**
 * Validation error with path to the problematic node
 */
export class ValidationError extends Error {
  constructor(
    public readonly path: string,
    public readonly reason: string,
    public readonly volumeId?: string,
    public readonly volumeName?: string
  ) {
    const location = volumeId
      ? ` (volume "${volumeName || volumeId}")`
      : volumeName
        ? ` (volume "${volumeName}")`
        : '';
    super(`Validation error at ${path}${location}: ${reason}`);
    this.name = 'ValidationError';
  }
}

/**
 * All valid primitive shapes
 */
const VALID_PRIMITIVE_SHAPES: PrimitiveShape[] = [
  'box',
  'sphere',
  'cylinder',
  'cone',
  'torus',
  'rounded-box',
  'chamfered-box',
  'capsule',
  'stadium',
  'hexagonal-prism',
  'triangular-prism',
  'wedge',
  'pipe',
  'tube',
];

/**
 * Required dimensions for each primitive shape
 */
const REQUIRED_DIMENSIONS: Record<PrimitiveShape, string[]> = {
  box: ['width', 'height', 'depth'],
  sphere: ['radius'],
  cylinder: ['radius', 'height'],
  cone: ['radiusBottom', 'radiusTop', 'height'],
  torus: ['majorRadius', 'minorRadius'],
  'rounded-box': ['width', 'height', 'depth', 'radius'],
  'chamfered-box': ['width', 'height', 'depth', 'chamfer'],
  capsule: ['radius', 'length'],
  stadium: ['width', 'height', 'radius'],
  'hexagonal-prism': ['radius', 'height'],
  'triangular-prism': ['side', 'height'],
  wedge: ['width', 'height', 'depth'],
  pipe: ['outerRadius', 'innerRadius', 'height'],
  tube: ['majorRadius', 'minorRadius', 'arc'],
};

/**
 * Validate a NumberOrExpr value
 */
function validateNumberOrExpr(value: unknown, path: string): void {
  if (typeof value === 'number') {
    if (!isFinite(value)) {
      throw new ValidationError(path, 'Must be a finite number');
    }
    return;
  }

  if (isExpression(value)) {
    if (typeof value.$expr !== 'string' || value.$expr.trim() === '') {
      throw new ValidationError(path, 'Expression must be a non-empty string');
    }
    return;
  }

  throw new ValidationError(
    path,
    `Expected a number or expression, got ${typeof value}`
  );
}

/**
 * Validate primitive volume dimensions
 */
function validatePrimitiveDimensions(
  shape: PrimitiveShape,
  dimensions: Record<string, unknown>,
  path: string
): void {
  const required = REQUIRED_DIMENSIONS[shape];
  if (!required) {
    throw new ValidationError(
      path,
      `Unknown primitive shape "${shape}". Valid shapes: ${VALID_PRIMITIVE_SHAPES.join(', ')}`
    );
  }

  for (const key of required) {
    if (!(key in dimensions)) {
      throw new ValidationError(
        `${path}.${key}`,
        `Missing required dimension "${key}" for shape "${shape}"`
      );
    }
    validateNumberOrExpr(dimensions[key], `${path}.${key}`);
  }

  // Validate optional dimensions
  for (const [key, value] of Object.entries(dimensions)) {
    if (!required.includes(key) && key !== 'segments' && key !== 'flatTop') {
      // Unknown dimension, but we'll allow it with a warning in the future
    }
    if (key === 'segments' && typeof value !== 'number') {
      throw new ValidationError(`${path}.${key}`, 'segments must be a number');
    }
    if (key === 'flatTop' && typeof value !== 'boolean') {
      throw new ValidationError(`${path}.${key}`, 'flatTop must be a boolean');
    }
  }
}

/**
 * Validate a volume node recursively
 */
function validateVolumeNode(
  node: unknown,
  path: string,
  seenIds: Set<string>
): void {
  if (!node || typeof node !== 'object') {
    throw new ValidationError(path, 'Expected an object');
  }

  const volume = node as Record<string, unknown>;
  const volumeId = volume.id as string | undefined;
  const volumeName = volume.name as string | undefined;

  // Check for duplicate IDs
  if (volumeId) {
    if (seenIds.has(volumeId)) {
      throw new ValidationError(path, `Duplicate volume ID "${volumeId}"`, volumeId, volumeName);
    }
    seenIds.add(volumeId);
  }

  if (!('type' in volume)) {
    throw new ValidationError(path, 'Missing "type" field', volumeId, volumeName);
  }

  switch (volume.type) {
    case 'primitive': {
      if (!('shape' in volume)) {
        throw new ValidationError(path, 'Missing "shape" field', volumeId, volumeName);
      }
      if (!VALID_PRIMITIVE_SHAPES.includes(volume.shape as PrimitiveShape)) {
        throw new ValidationError(
          `${path}.shape`,
          `Invalid shape "${volume.shape}". Valid shapes: ${VALID_PRIMITIVE_SHAPES.join(', ')}`,
          volumeId,
          volumeName
        );
      }
      if (!('dimensions' in volume) || typeof volume.dimensions !== 'object') {
        throw new ValidationError(path, 'Missing "dimensions" field', volumeId, volumeName);
      }
      validatePrimitiveDimensions(
        volume.shape as PrimitiveShape,
        volume.dimensions as Record<string, unknown>,
        `${path}.dimensions`
      );
      break;
    }

    case 'boolean': {
      if (!('operation' in volume)) {
        throw new ValidationError(path, 'Missing "operation" field', volumeId, volumeName);
      }
      if (!['union', 'difference', 'intersection'].includes(volume.operation as string)) {
        throw new ValidationError(
          `${path}.operation`,
          `Invalid operation "${volume.operation}". Valid operations: union, difference, intersection`,
          volumeId,
          volumeName
        );
      }
      if (!('children' in volume) || !Array.isArray(volume.children)) {
        throw new ValidationError(path, 'Missing "children" array', volumeId, volumeName);
      }
      if (volume.children.length < 2) {
        throw new ValidationError(
          `${path}.children`,
          'Boolean operation requires at least 2 children',
          volumeId,
          volumeName
        );
      }
      for (let i = 0; i < volume.children.length; i++) {
        validateVolumeNode(volume.children[i], `${path}.children[${i}]`, seenIds);
      }
      break;
    }

    case 'transform': {
      if (!('child' in volume)) {
        throw new ValidationError(path, 'Missing "child" field', volumeId, volumeName);
      }

      // Validate optional transform fields
      if ('translate' in volume) {
        if (!Array.isArray(volume.translate) || volume.translate.length !== 3) {
          throw new ValidationError(
            `${path}.translate`,
            'translate must be an array of 3 values',
            volumeId,
            volumeName
          );
        }
        for (let i = 0; i < 3; i++) {
          validateNumberOrExpr(volume.translate[i], `${path}.translate[${i}]`);
        }
      }

      if ('rotate' in volume) {
        if (!Array.isArray(volume.rotate) || volume.rotate.length !== 3) {
          throw new ValidationError(
            `${path}.rotate`,
            'rotate must be an array of 3 values (degrees)',
            volumeId,
            volumeName
          );
        }
        for (let i = 0; i < 3; i++) {
          validateNumberOrExpr(volume.rotate[i], `${path}.rotate[${i}]`);
        }
      }

      if ('scale' in volume) {
        const scale = volume.scale;
        if (Array.isArray(scale)) {
          if (scale.length !== 3) {
            throw new ValidationError(
              `${path}.scale`,
              'scale array must have 3 values',
              volumeId,
              volumeName
            );
          }
          for (let i = 0; i < 3; i++) {
            validateNumberOrExpr(scale[i], `${path}.scale[${i}]`);
          }
        } else {
          validateNumberOrExpr(scale, `${path}.scale`);
        }
      }

      if ('scalingStrategy' in volume) {
        const validStrategies = ['uniform', 'non-uniform', 'fit-to-bounds', 'aspect-ratio'];
        if (!validStrategies.includes(volume.scalingStrategy as string)) {
          throw new ValidationError(
            `${path}.scalingStrategy`,
            `Invalid scaling strategy "${volume.scalingStrategy}". Valid strategies: ${validStrategies.join(', ')}`,
            volumeId,
            volumeName
          );
        }
      }

      validateVolumeNode(volume.child, `${path}.child`, seenIds);
      break;
    }

    default:
      throw new ValidationError(
        `${path}.type`,
        `Invalid type "${volume.type}". Valid types: primitive, boolean, transform`,
        volumeId,
        volumeName
      );
  }
}

/**
 * Validate parameters section
 */
function validateParameters(
  params: unknown,
  path: string
): void {
  if (params === undefined) {
    return;
  }

  if (typeof params !== 'object' || params === null) {
    throw new ValidationError(path, 'parameters must be an object');
  }

  for (const [key, value] of Object.entries(params)) {
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key)) {
      throw new ValidationError(
        `${path}.${key}`,
        'Parameter names must start with a letter or underscore and contain only alphanumeric characters'
      );
    }
    validateNumberOrExpr(value, `${path}.${key}`);
  }
}

/**
 * Validate a complete model spec
 * @throws ValidationError if the spec is invalid
 */
export function validateSpec(spec: unknown): asserts spec is ModelSpec {
  if (!spec || typeof spec !== 'object') {
    throw new ValidationError('spec', 'Expected an object');
  }

  const s = spec as Record<string, unknown>;

  // Validate version
  if (s.version !== '1.0') {
    throw new ValidationError(
      'spec.version',
      `Invalid version "${s.version}". Supported versions: 1.0`
    );
  }

  // Validate units
  if (!['mm', 'cm', 'in'].includes(s.units as string)) {
    throw new ValidationError(
      'spec.units',
      `Invalid units "${s.units}". Valid units: mm, cm, in`
    );
  }

  // Validate parameters
  validateParameters(s.parameters, 'spec.parameters');

  // Validate root
  if (!('root' in s)) {
    throw new ValidationError('spec', 'Missing "root" field');
  }

  const seenIds = new Set<string>();
  validateVolumeNode(s.root, 'spec.root', seenIds);
}
