#!/usr/bin/env bun
import { FileModelRepository } from '../infrastructure/repository';
import { ManifoldGeometryService, BunPreviewService } from '../infrastructure/services';
import {
  initCommand,
  listCommand,
  generateCommand,
  previewCommand,
  exportCommand,
} from './commands';
import { printUsage, error } from './output/formatter';

// Get workspace path (current directory)
const workspacePath = process.cwd();

// Initialize services
const repository = new FileModelRepository(workspacePath);
const geometryService = new ManifoldGeometryService();
const previewService = new BunPreviewService(workspacePath);

// Ensure base directory exists
await repository.ensureBasePath();

// Parse arguments
const args = process.argv.slice(2);
const command = args[0];

// Parse flags
function parseFlags(args: string[]): Record<string, string | boolean> {
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg?.startsWith('--')) {
      const key = arg.slice(2);
      const nextArg = args[i + 1];
      if (nextArg && !nextArg.startsWith('--')) {
        flags[key] = nextArg;
        i++;
      } else {
        flags[key] = true;
      }
    }
  }
  return flags;
}

const flags = parseFlags(args);

// Execute command
async function main() {
  switch (command) {
    case 'init': {
      const name = args[1];
      if (!name) {
        error('Missing model name. Usage: stlgen init <name>');
        process.exit(1);
      }
      await initCommand(repository, {
        name,
        description: flags.description as string | undefined,
      });
      break;
    }

    case 'list':
      await listCommand(repository);
      break;

    case 'generate': {
      const modelId = args[1];
      if (!modelId) {
        error('Missing model ID. Usage: stlgen generate <model-id>');
        process.exit(1);
      }
      await generateCommand(
        repository,
        geometryService,
        {
          modelId,
          watch: flags.watch === true,
          preview: flags.preview === true,
        },
        previewService
      );
      break;
    }

    case 'preview': {
      const modelId = args[1];
      if (!modelId) {
        error('Missing model ID. Usage: stlgen preview <model-id>');
        process.exit(1);
      }
      await previewCommand(repository, previewService, {
        modelId,
        port: flags.port ? parseInt(flags.port as string) : undefined,
      });
      break;
    }

    case 'export': {
      const modelId = args[1];
      if (!modelId) {
        error('Missing model ID. Usage: stlgen export <model-id>');
        process.exit(1);
      }
      const format = (flags.format as string) || '3mf';
      if (!['3mf', 'stl', 'glb'].includes(format)) {
        error(`Invalid format: ${format}. Valid formats: 3mf, stl, glb`);
        process.exit(1);
      }
      await exportCommand(repository, geometryService, {
        modelId,
        format: format as '3mf' | 'stl' | 'glb',
        output: flags.output as string | undefined,
      });
      break;
    }

    case 'help':
    case '--help':
    case '-h':
    case undefined:
      printUsage();
      break;

    default:
      error(`Unknown command: ${command}`);
      printUsage();
      process.exit(1);
  }
}

main().catch((err) => {
  error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
