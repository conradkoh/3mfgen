import { createModel, DEFAULT_SPEC, isValidModelId, nameToModelId } from '../../domain/entities';
import type { ModelRepository } from '../../domain/interfaces';
import * as fmt from '../output/formatter';

export interface InitOptions {
  name: string;
  description?: string;
}

export async function initCommand(
  repository: ModelRepository,
  options: InitOptions
): Promise<void> {
  const { name, description } = options;

  // Convert name to valid model ID
  let modelId = nameToModelId(name);

  if (!isValidModelId(modelId)) {
    fmt.error(`Invalid model name: "${name}". Use only letters, numbers, and hyphens.`);
    process.exit(1);
  }

  // Check if model already exists
  if (await repository.exists(modelId)) {
    fmt.error(`Model "${modelId}" already exists.`);
    process.exit(1);
  }

  // Create the model
  const model = createModel(modelId, name, DEFAULT_SPEC, description);

  try {
    await repository.create(model);

    fmt.success(`Created model project: ${fmt.highlight(modelId)}`);
    fmt.info(`Location: ${repository.getModelPath(modelId)}`);
    fmt.info(`Spec file: ${repository.getSpecPath(modelId)}`);

    console.log('\nNext steps:');
    fmt.dim(`  1. Edit the spec.json file to define your model`);
    fmt.dim(`  2. Run: stlgen generate ${modelId}`);
    fmt.dim(`  3. Run: stlgen preview ${modelId}`);
  } catch (err) {
    fmt.error(`Failed to create model: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}
