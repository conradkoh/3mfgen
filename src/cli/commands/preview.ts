import type { ModelRepository, PreviewService } from '../../domain/interfaces';
import * as fmt from '../output/formatter';

export interface PreviewOptions {
  modelId: string;
  port?: number;
}

export async function previewCommand(
  repository: ModelRepository,
  previewService: PreviewService,
  options: PreviewOptions
): Promise<void> {
  const { modelId, port = 0 } = options; // port 0 = random available port

  // Check if model exists
  const model = await repository.findById(modelId);
  if (!model) {
    fmt.error(`Model "${modelId}" not found.`);
    process.exit(1);
  }

  // Check if GLB exists
  const glbPath = `${repository.getModelPath(modelId)}/model.glb`;
  const glbFile = Bun.file(glbPath);
  if (!(await glbFile.exists())) {
    fmt.warning(`Model geometry not generated yet.`);
    fmt.info(`Run: 3mfgen generate ${modelId}`);
    process.exit(1);
  }

  try {
    // Start preview server
    await previewService.start(port);
    await previewService.loadModel(modelId);

    const url = previewService.getUrl();
    fmt.success(`Preview server started`);
    fmt.info(`URL: ${fmt.highlight(url)}`);
    fmt.info(`Model: ${modelId}`);
    fmt.dim('Press Ctrl+C to stop');

    // Open browser
    const open = await import('child_process');
    const platform = process.platform;
    const command =
      platform === 'darwin' ? 'open' : platform === 'win32' ? 'start' : 'xdg-open';

    open.exec(`${command} ${url}`);

    // Keep the process alive
    await new Promise(() => {});
  } catch (err) {
    fmt.error(`Failed to start preview: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}
