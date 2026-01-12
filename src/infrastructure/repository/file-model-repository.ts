import { join } from 'path';
import type { Model, ModelSpec } from '../../domain/entities';
import { createModel } from '../../domain/entities';
import type { ModelRepository } from '../../domain/interfaces';

/**
 * File system implementation of ModelRepository
 * Stores models in .stlgenerator/models/<model-id>/ directories
 */
export class FileModelRepository implements ModelRepository {
  private readonly basePath: string;

  constructor(workspacePath: string) {
    this.basePath = join(workspacePath, '.stlgenerator', 'models');
  }

  async create(model: Model): Promise<void> {
    const modelPath = this.getModelPath(model.id);

    // Check if model already exists
    if (await this.exists(model.id)) {
      throw new Error(`Model "${model.id}" already exists`);
    }

    // Create the model directory
    const { mkdir } = await import('fs/promises');
    await mkdir(modelPath, { recursive: true });

    // Write the spec.json file
    const specPath = this.getSpecPath(model.id);
    await Bun.write(specPath, JSON.stringify(model.spec, null, 2));

    // Write model metadata
    const metadataPath = join(modelPath, 'metadata.json');
    await Bun.write(
      metadataPath,
      JSON.stringify(
        {
          id: model.id,
          name: model.name,
          description: model.description,
          createdAt: model.createdAt.toISOString(),
          updatedAt: model.updatedAt.toISOString(),
        },
        null,
        2
      )
    );
  }

  async findById(id: string): Promise<Model | null> {
    if (!(await this.exists(id))) {
      return null;
    }

    const modelPath = this.getModelPath(id);
    const specPath = this.getSpecPath(id);
    const metadataPath = join(modelPath, 'metadata.json');

    try {
      // Read spec.json
      const specFile = Bun.file(specPath);
      const spec: ModelSpec = await specFile.json();

      // Read metadata.json
      const metadataFile = Bun.file(metadataPath);
      let metadata: {
        id: string;
        name: string;
        description?: string;
        createdAt: string;
        updatedAt: string;
      };

      if (await metadataFile.exists()) {
        metadata = await metadataFile.json();
      } else {
        // Fallback for models without metadata file
        const stats = await specFile.stat();
        metadata = {
          id,
          name: id,
          createdAt: stats?.mtime?.toISOString() ?? new Date().toISOString(),
          updatedAt: stats?.mtime?.toISOString() ?? new Date().toISOString(),
        };
      }

      return {
        id: metadata.id,
        name: metadata.name,
        description: metadata.description,
        spec,
        createdAt: new Date(metadata.createdAt),
        updatedAt: new Date(metadata.updatedAt),
      };
    } catch (error) {
      console.error(`Error reading model "${id}":`, error);
      return null;
    }
  }

  async findAll(): Promise<Model[]> {
    const models: Model[] = [];

    // Read all directories in the models folder
    const { readdir, stat } = await import('fs/promises');

    // Check if the base path exists
    try {
      await stat(this.basePath);
    } catch {
      return models;
    }

    let entries: string[];
    try {
      entries = await readdir(this.basePath);
    } catch {
      return models;
    }

    for (const entry of entries) {
      const model = await this.findById(entry);
      if (model) {
        models.push(model);
      }
    }

    // Sort by updatedAt descending
    models.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

    return models;
  }

  async update(model: Model): Promise<void> {
    if (!(await this.exists(model.id))) {
      throw new Error(`Model "${model.id}" does not exist`);
    }

    const modelPath = this.getModelPath(model.id);

    // Write the spec.json file
    const specPath = this.getSpecPath(model.id);
    await Bun.write(specPath, JSON.stringify(model.spec, null, 2));

    // Write model metadata
    const metadataPath = join(modelPath, 'metadata.json');
    await Bun.write(
      metadataPath,
      JSON.stringify(
        {
          id: model.id,
          name: model.name,
          description: model.description,
          createdAt: model.createdAt.toISOString(),
          updatedAt: model.updatedAt.toISOString(),
        },
        null,
        2
      )
    );
  }

  async delete(id: string): Promise<void> {
    if (!(await this.exists(id))) {
      throw new Error(`Model "${id}" does not exist`);
    }

    const modelPath = this.getModelPath(id);

    // Remove the entire model directory
    const { rm } = await import('fs/promises');
    await rm(modelPath, { recursive: true, force: true });
  }

  async exists(id: string): Promise<boolean> {
    const specPath = this.getSpecPath(id);
    const file = Bun.file(specPath);
    return await file.exists();
  }

  getModelPath(id: string): string {
    return join(this.basePath, id);
  }

  getSpecPath(id: string): string {
    return join(this.getModelPath(id), 'spec.json');
  }

  /**
   * Get the path to a generated file (GLB, STL, 3MF)
   */
  getGeneratedFilePath(id: string, format: 'glb' | 'stl' | '3mf'): string {
    return join(this.getModelPath(id), `model.${format}`);
  }

  /**
   * Ensure the base models directory exists
   */
  async ensureBasePath(): Promise<void> {
    const { mkdir } = await import('fs/promises');
    await mkdir(this.basePath, { recursive: true });
  }
}
