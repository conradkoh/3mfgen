import type { Parameters } from './parameters';
import type { VolumeNode } from './volume';

/**
 * Supported unit types for model dimensions
 */
export type Unit = 'mm' | 'cm' | 'in';

/**
 * Model metadata for export and documentation
 */
export interface ModelMetadata {
  author?: string;
  license?: string;
  tags?: string[];
  description?: string;
}

/**
 * Model specification - the JSON schema that defines a 3D model
 */
export interface ModelSpec {
  /** Schema version */
  version: '1.0';
  /** Unit of measurement */
  units: Unit;
  /** Parametric variables */
  parameters?: Parameters;
  /** Root volume node (CSG tree) */
  root: VolumeNode;
  /** Optional metadata */
  metadata?: ModelMetadata;
}

/**
 * Default spec for new models - a simple box
 * Using literal dimensions for clarity (no parameters)
 */
export const DEFAULT_SPEC: ModelSpec = {
  version: '1.0',
  units: 'mm',
  root: {
    id: 'main-body',
    name: 'Main Body',
    type: 'primitive',
    shape: 'box',
    dimensions: {
      width: 20,
      height: 20,
      depth: 20,
    },
  },
};

/**
 * Unit conversion factors to millimeters
 */
export const UNIT_TO_MM: Record<Unit, number> = {
  mm: 1,
  cm: 10,
  in: 25.4,
};

/**
 * Convert a value from the spec's units to millimeters
 */
export function toMillimeters(value: number, unit: Unit): number {
  return value * UNIT_TO_MM[unit];
}

/**
 * Convert a value from millimeters to the spec's units
 */
export function fromMillimeters(value: number, unit: Unit): number {
  return value / UNIT_TO_MM[unit];
}
