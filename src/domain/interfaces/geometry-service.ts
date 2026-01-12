import type { ModelSpec, ModelMetadata, BoundingBox } from '../entities';

/**
 * Generated geometry data ready for rendering or export
 */
export interface GeneratedGeometry {
  /** Vertex positions (x, y, z triplets) */
  vertices: Float32Array;
  /** Triangle indices */
  indices: Uint32Array;
  /** Vertex normals (x, y, z triplets) */
  normals: Float32Array;
  /** Axis-aligned bounding box */
  bounds: BoundingBox;
}

/**
 * Plane definition for cross-section slicing
 */
export interface SlicePlane {
  /** Axis perpendicular to the slice plane */
  axis: 'x' | 'y' | 'z';
  /** Position along the axis */
  position: number;
  /** Which side of the plane to keep */
  direction: 'positive' | 'negative';
}

/**
 * Service interface for geometry generation
 * Abstracts the geometry kernel (Manifold 3D, OpenCASCADE, etc.)
 */
export interface GeometryService {
  /**
   * Generate geometry from a model specification
   * Resolves all parameters and expressions before generation
   */
  generateFromSpec(spec: ModelSpec): Promise<GeneratedGeometry>;

  /**
   * Export geometry to STL format (binary)
   * @returns binary STL data
   */
  exportToSTL(geometry: GeneratedGeometry): Promise<Uint8Array>;

  /**
   * Export geometry to 3MF format
   * @param metadata optional metadata to include in the 3MF file
   * @returns binary 3MF data (ZIP archive)
   */
  exportTo3MF(geometry: GeneratedGeometry, metadata?: ModelMetadata): Promise<Uint8Array>;

  /**
   * Export geometry to GLB format (binary glTF)
   * @returns binary GLB data
   */
  exportToGLB(geometry: GeneratedGeometry): Promise<Uint8Array>;

  /**
   * Slice geometry with a plane (for cross-section visualization)
   * @returns geometry with one side removed
   */
  slice(geometry: GeneratedGeometry, plane: SlicePlane): Promise<GeneratedGeometry>;
}
