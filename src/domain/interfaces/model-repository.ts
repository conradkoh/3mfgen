import type { Model } from '../entities';

/**
 * Repository interface for model persistence
 * Abstracts the storage mechanism (file system, database, etc.)
 */
export interface ModelRepository {
  /**
   * Create a new model
   * @throws if a model with the same ID already exists
   */
  create(model: Model): Promise<void>;

  /**
   * Find a model by its ID
   * @returns the model or null if not found
   */
  findById(id: string): Promise<Model | null>;

  /**
   * Find all models
   * @returns array of all models, sorted by updatedAt descending
   */
  findAll(): Promise<Model[]>;

  /**
   * Update an existing model
   * @throws if the model doesn't exist
   */
  update(model: Model): Promise<void>;

  /**
   * Delete a model by its ID
   * @throws if the model doesn't exist
   */
  delete(id: string): Promise<void>;

  /**
   * Check if a model exists
   */
  exists(id: string): Promise<boolean>;

  /**
   * Get the file system path for a model's directory
   * Useful for accessing generated files (GLB, STL, 3MF)
   */
  getModelPath(id: string): string;

  /**
   * Get the path to the spec.json file for a model
   */
  getSpecPath(id: string): string;
}
