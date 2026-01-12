import { watch } from 'fs';
import type { ModelRepository, GeometryService } from '../../domain/interfaces';
import { validateSpec } from '../../domain/entities';
import * as fmt from '../output/formatter';

export interface GenerateOptions {
  modelId: string;
  watch?: boolean;
}

export async function generateCommand(
  repository: ModelRepository,
  geometryService: GeometryService,
  options: GenerateOptions
): Promise<void> {
  const { modelId, watch: watchMode } = options;

  // Check if model exists
  const model = await repository.findById(modelId);
  if (!model) {
    fmt.error(`Model "${modelId}" not found.`);
    process.exit(1);
  }

  // Generate once
  await generateModel(repository, geometryService, modelId);

  // Watch mode
  if (watchMode) {
    const specPath = repository.getSpecPath(modelId);
    fmt.info(`Watching for changes: ${specPath}`);
    fmt.dim('Press Ctrl+C to stop');

    watch(specPath, async (eventType) => {
      if (eventType === 'change') {
        console.log('');
        fmt.info('Spec changed, regenerating...');
        await generateModel(repository, geometryService, modelId);
      }
    });

    // Keep the process alive
    await new Promise(() => {});
  }
}

async function generateModel(
  repository: ModelRepository,
  geometryService: GeometryService,
  modelId: string
): Promise<void> {
  const startTime = Date.now();

  try {
    // Re-read the model (in case it changed)
    const model = await repository.findById(modelId);
    if (!model) {
      fmt.error(`Model "${modelId}" not found.`);
      return;
    }

    // Validate the spec
    try {
      validateSpec(model.spec);
    } catch (err) {
      fmt.error(`Invalid spec: ${err instanceof Error ? err.message : String(err)}`);
      return;
    }

    // Generate geometry
    fmt.info('Generating geometry...');
    const geometry = await geometryService.generateFromSpec(model.spec);

    // Export to GLB for preview
    const glbData = await geometryService.exportToGLB(geometry);
    const glbPath = `${repository.getModelPath(modelId)}/model.glb`;
    await Bun.write(glbPath, glbData);

    const duration = Date.now() - startTime;
    const triangles = geometry.indices.length / 3;
    const vertices = geometry.vertices.length / 3;

    fmt.success(`Generated model: ${fmt.highlight(modelId)}`);
    fmt.dim(`  Triangles: ${triangles.toLocaleString()}`);
    fmt.dim(`  Vertices: ${vertices.toLocaleString()}`);
    fmt.dim(`  Time: ${duration}ms`);
    fmt.dim(`  Output: ${glbPath}`);
  } catch (err) {
    fmt.error(`Generation failed: ${err instanceof Error ? err.message : String(err)}`);
  }
}
