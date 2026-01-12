import { watch } from 'fs';
import type { ModelRepository, GeometryService, PreviewService } from '../../domain/interfaces';
import { validateSpec } from '../../domain/entities';
import * as fmt from '../output/formatter';

export interface GenerateOptions {
  modelId: string;
  watch?: boolean;
  preview?: boolean;
}

export async function generateCommand(
  repository: ModelRepository,
  geometryService: GeometryService,
  options: GenerateOptions,
  previewService?: PreviewService
): Promise<void> {
  const { modelId, watch: watchMode, preview: previewMode } = options;

  // Check if model exists
  const model = await repository.findById(modelId);
  if (!model) {
    fmt.error(`Model "${modelId}" not found.`);
    process.exit(1);
  }

  // Generate once
  await generateModel(repository, geometryService, modelId, previewService);

  // Preview mode implies watch mode
  const shouldWatch = watchMode || previewMode;

  // Start preview server if requested
  if (previewMode && previewService) {
    try {
      await previewService.start(0); // Random available port
      await previewService.loadModel(modelId);

      const url = previewService.getUrl();
      fmt.success(`Preview server started`);
      fmt.info(`URL: ${fmt.highlight(url)}`);

      // Open browser
      const open = await import('child_process');
      const platform = process.platform;
      const command =
        platform === 'darwin' ? 'open' : platform === 'win32' ? 'start' : 'xdg-open';

      open.exec(`${command} ${url}`);
    } catch (err) {
      fmt.error(`Failed to start preview: ${err instanceof Error ? err.message : String(err)}`);
      process.exit(1);
    }
  }

  // Watch mode
  if (shouldWatch) {
    const specPath = repository.getSpecPath(modelId);
    fmt.info(`Watching for changes: ${specPath}`);
    fmt.dim('Press Ctrl+C to stop');

    watch(specPath, async (eventType) => {
      if (eventType === 'change') {
        console.log('');
        fmt.info('Spec changed, regenerating...');
        await generateModel(repository, geometryService, modelId, previewService);
      }
    });

    // Keep the process alive
    await new Promise(() => {});
  }
}

async function generateModel(
  repository: ModelRepository,
  geometryService: GeometryService,
  modelId: string,
  previewService?: PreviewService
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

    // Notify preview clients if preview service is running
    if (previewService) {
      previewService.notifyModelUpdated(modelId);
    }
  } catch (err) {
    fmt.error(`Generation failed: ${err instanceof Error ? err.message : String(err)}`);
  }
}
