import { join } from 'path';
import type { ModelRepository, GeometryService } from '../../domain/interfaces';
import { validateSpec } from '../../domain/entities';
import * as fmt from '../output/formatter';

export interface ExportOptions {
  modelId: string;
  format: '3mf' | 'stl' | 'glb';
  output?: string;
}

export async function exportCommand(
  repository: ModelRepository,
  geometryService: GeometryService,
  options: ExportOptions
): Promise<void> {
  const { modelId, format, output } = options;

  // Check if model exists
  const model = await repository.findById(modelId);
  if (!model) {
    fmt.error(`Model "${modelId}" not found.`);
    process.exit(1);
  }

  // Validate the spec
  try {
    validateSpec(model.spec);
  } catch (err) {
    fmt.error(`Invalid spec: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }

  const startTime = Date.now();

  try {
    // Generate geometry
    fmt.info('Generating geometry...');
    const geometry = await geometryService.generateFromSpec(model.spec);

    // Export to specified format
    let data: Uint8Array;
    let extension: string;

    switch (format) {
      case '3mf':
        fmt.info('Exporting to 3MF...');
        data = await geometryService.exportTo3MF(geometry, model.spec.metadata);
        extension = '3mf';
        break;
      case 'stl':
        fmt.info('Exporting to STL...');
        data = await geometryService.exportToSTL(geometry);
        extension = 'stl';
        break;
      case 'glb':
        fmt.info('Exporting to GLB...');
        data = await geometryService.exportToGLB(geometry);
        extension = 'glb';
        break;
      default:
        fmt.error(`Unknown format: ${format}`);
        process.exit(1);
    }

    // Determine output path
    const outputPath =
      output || join(repository.getModelPath(modelId), `model.${extension}`);

    // Write file
    await Bun.write(outputPath, data);

    const duration = Date.now() - startTime;
    const sizeKB = (data.length / 1024).toFixed(1);

    fmt.success(`Exported: ${fmt.highlight(outputPath)}`);
    fmt.dim(`  Format: ${format.toUpperCase()}`);
    fmt.dim(`  Size: ${sizeKB} KB`);
    fmt.dim(`  Time: ${duration}ms`);
  } catch (err) {
    fmt.error(`Export failed: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}
