/**
 * Console output formatting utilities
 */

const COLORS = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

export function success(message: string): void {
  console.log(`${COLORS.green}✓${COLORS.reset} ${message}`);
}

export function error(message: string): void {
  console.error(`${COLORS.red}✗${COLORS.reset} ${message}`);
}

export function warning(message: string): void {
  console.log(`${COLORS.yellow}⚠${COLORS.reset} ${message}`);
}

export function info(message: string): void {
  console.log(`${COLORS.blue}ℹ${COLORS.reset} ${message}`);
}

export function heading(message: string): void {
  console.log(`\n${COLORS.bright}${message}${COLORS.reset}`);
}

export function dim(message: string): void {
  console.log(`${COLORS.dim}${message}${COLORS.reset}`);
}

export function highlight(message: string): string {
  return `${COLORS.cyan}${message}${COLORS.reset}`;
}

export function table(
  headers: string[],
  rows: string[][],
  columnWidths?: number[]
): void {
  const widths =
    columnWidths ||
    headers.map((h, i) => {
      const maxRow = Math.max(...rows.map((r) => (r[i] || '').length));
      return Math.max(h.length, maxRow);
    });

  // Header
  const headerRow = headers
    .map((h, i) => h.padEnd(widths[i] || 0))
    .join('  ');
  console.log(`${COLORS.bright}${headerRow}${COLORS.reset}`);

  // Separator
  const separator = widths.map((w) => '─'.repeat(w)).join('──');
  console.log(`${COLORS.dim}${separator}${COLORS.reset}`);

  // Rows
  for (const row of rows) {
    const rowStr = row
      .map((cell, i) => (cell || '').padEnd(widths[i] || 0))
      .join('  ');
    console.log(rowStr);
  }
}

export function printUsage(): void {
  heading('STL Generator - Model Studio');
  console.log('A CLI tool for AI-assisted 3D model creation\n');

  console.log(`${COLORS.bright}Usage:${COLORS.reset}`);
  console.log('  stlgen <command> [options]\n');

  console.log(`${COLORS.bright}Commands:${COLORS.reset}`);
  table(
    ['Command', 'Description'],
    [
      ['init <name>', 'Create a new model project'],
      ['list', 'List all model projects'],
      ['generate <id>', 'Generate geometry from spec'],
      ['preview <id>', 'Start browser preview (standalone)'],
      ['export <id>', 'Export model to 3MF/STL'],
      ['help', 'Show this help message'],
    ],
    [20, 40]
  );

  console.log(`\n${COLORS.bright}Generate Options:${COLORS.reset}`);
  dim('  --watch      Watch for spec changes and regenerate');
  dim('  --preview    Start preview server with live reload');

  console.log(`\n${COLORS.bright}Examples:${COLORS.reset}`);
  dim('  stlgen init phone-stand');
  dim('  stlgen generate phone-stand --preview    # Recommended workflow');
  dim('  stlgen generate phone-stand --watch');
  dim('  stlgen preview phone-stand');
  dim('  stlgen export phone-stand --format 3mf');
}
