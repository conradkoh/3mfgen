import type { ModelSpec } from './spec';

/**
 * Model entity - the aggregate root for a 3D model project
 */
export interface Model {
  /** Unique identifier (slug format, e.g., "phone-stand") */
  id: string;
  /** Human-readable name */
  name: string;
  /** Optional description */
  description?: string;
  /** The model specification */
  spec: ModelSpec;
  /** Creation timestamp */
  createdAt: Date;
  /** Last update timestamp */
  updatedAt: Date;
}

/**
 * Create a new model with the given properties
 */
export function createModel(
  id: string,
  name: string,
  spec: ModelSpec,
  description?: string
): Model {
  const now = new Date();
  return {
    id,
    name,
    description,
    spec,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Create an updated model with a new spec
 */
export function updateModelSpec(model: Model, spec: ModelSpec): Model {
  return {
    ...model,
    spec,
    updatedAt: new Date(),
  };
}

/**
 * Validate a model ID (slug format)
 */
export function isValidModelId(id: string): boolean {
  // Allow lowercase letters, numbers, and hyphens
  // Must start with a letter, cannot end with a hyphen
  return /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(id);
}

/**
 * Convert a name to a valid model ID
 */
export function nameToModelId(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-+/g, '-');
}
