# Plan 002: UX Refinements - Architecture

## Changes Overview

| Change | Type | Description |
|--------|------|-------------|
| Random port selection | Modified | Preview service uses port 0 to let OS assign available port |
| Simpler default spec | Modified | `DEFAULT_SPEC` changed from rounded-box to simple box |
| Generate with preview | Modified | Generate command gains `--preview` flag for integrated workflow |

## Modified Components

### Domain Layer

#### `src/domain/entities/spec.ts`

**Change**: Simplify `DEFAULT_SPEC` to use a basic box primitive without parameters.

```typescript
// Before: Complex parametric rounded-box
const DEFAULT_SPEC: ModelSpec = {
  version: '1.0',
  units: 'mm',
  parameters: { size: 20, cornerRadius: 3 },
  root: {
    type: 'primitive',
    shape: 'rounded-box',
    dimensions: { width: { $expr: '$size' }, ... }
  }
};

// After: Simple box with literal dimensions
const DEFAULT_SPEC: ModelSpec = {
  version: '1.0',
  units: 'mm',
  root: {
    id: 'main-body',
    name: 'Main Body',
    type: 'primitive',
    shape: 'box',
    dimensions: { width: 20, height: 20, depth: 20 }
  }
};
```

### Infrastructure Layer

#### `src/infrastructure/services/bun-preview-service.ts`

**Change**: Support port 0 to get a random available port.

```typescript
// PreviewService.start() now accepts port 0
async start(port: number): Promise<void> {
  // port 0 tells the OS to assign an available port
  this.server = Bun.serve({ port, ... });
  // Actual port is available via this.server.port
}
```

### CLI Layer

#### `src/cli/commands/generate.ts`

**Change**: Add `--preview` flag that starts preview server in watch mode.

```typescript
interface GenerateOptions {
  modelId: string;
  watch?: boolean;
  preview?: boolean;  // NEW: Start preview server with watch mode
}
```

When `--preview` is specified:
1. Generate geometry
2. Start preview server (random port)
3. Open browser
4. Enter watch mode (regenerate on spec changes)
5. Notify preview clients on regeneration

#### `src/cli/index.ts`

**Change**: Parse `--preview` flag for generate command.

## Modified Contracts

### CLI Command Types

```typescript
// Updated GenerateCommandInput
interface GenerateCommandInput {
  modelId: string;
  watch?: boolean;
  preview?: boolean;  // NEW
}

// Updated PreviewCommandInput (port now optional with default 0)
interface PreviewCommandInput {
  modelId: string;
  port?: number;  // Default: 0 (random available port)
}
```

## Data Flow (Generate with Preview)

```
┌──────────────────────────────────────────────────────────────┐
│                 stlgen generate <id> --preview               │
└──────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────┐
│  1. Generate geometry from spec.json                         │
│  2. Save model.glb                                           │
│  3. Start preview server (random port)                       │
│  4. Open browser                                             │
│  5. Watch spec.json for changes                              │
└──────────────────────────────────────────────────────────────┘
                              │
                              │ (on file change)
                              ▼
┌──────────────────────────────────────────────────────────────┐
│  6. Regenerate geometry                                      │
│  7. Notify preview clients via WebSocket                     │
│  8. Browser auto-reloads model                               │
└──────────────────────────────────────────────────────────────┘
```

## Implementation Sequence

1. Update `DEFAULT_SPEC` in `spec.ts` to simple box
2. Update `bun-preview-service.ts` to handle port 0
3. Update `generate.ts` command to support `--preview` flag
4. Update `cli/index.ts` to parse `--preview` flag
5. Update `preview.ts` to use port 0 as default
6. Test the full workflow
