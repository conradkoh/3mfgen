import type { ModelRepository } from '../../domain/interfaces';
import * as fmt from '../output/formatter';

export async function listCommand(repository: ModelRepository): Promise<void> {
  const models = await repository.findAll();

  if (models.length === 0) {
    fmt.info('No models found. Create one with: stlgen init <name>');
    return;
  }

  fmt.heading('Models');
  console.log('');

  const rows = models.map((model) => {
    const updated = model.updatedAt.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    return [model.id, model.name, updated];
  });

  fmt.table(['ID', 'Name', 'Last Updated'], rows, [20, 30, 25]);
}
