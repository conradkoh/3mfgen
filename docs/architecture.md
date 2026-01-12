# Architecture

## System Design

STL Generator follows **Clean Architecture** principles with a clear separation between:

1. **CLI Layer** - Command parsing, user interaction, output formatting
2. **Domain Layer** - Core entities (Model, Volume, Transform), use cases, repository interfaces
3. **Infrastructure Layer** - File system operations, Manifold 3D integration, Three.js preview server

```
┌─────────────────────────────────────────────────────────────┐
│                    CLI / Presentation                       │
│        (Commands, Args Parsing, Output Formatting)          │
├─────────────────────────────────────────────────────────────┤
│                        Domain                               │
│    (Model, Volume, Transform, Parameter entities)           │
│    (Use Cases: Generate, Preview, Export)                   │
│    (Repository & Service Interfaces)                        │
│    (Scaling Strategies)                                     │
│              ⚠️ NO EXTERNAL DEPENDENCIES                    │
├─────────────────────────────────────────────────────────────┤
│                    Infrastructure                           │
│  ┌─────────────────┐ ┌─────────────────┐ ┌───────────────┐  │
│  │  File System    │ │  Manifold 3D    │ │ Preview Server│  │
│  │  (Model Store)  │ │  (Geometry)     │ │ (Three.js)    │  │
│  └─────────────────┘ └─────────────────┘ └───────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## Design Patterns

| Pattern | Usage |
|---------|-------|
| **Repository Pattern** | Abstract model persistence (file system storage) |
| **Service Pattern** | Abstract geometry generation (Manifold 3D) and preview server (Three.js) |
| **Strategy Pattern** | Interchangeable scaling strategies (uniform, non-uniform, fit-to-bounds, etc.) |
| **Command Pattern** | CLI commands as discrete, testable units |
| **Dependency Injection** | Use cases receive infrastructure implementations via constructor |
| **Builder Pattern** | Construct complex geometry from JSON specifications |
| **Visitor Pattern** | Traverse volume trees for parameter resolution and geometry generation |

## Folder Structure

```
stlgenerator/
├── src/
│   ├── domain/
│   │   ├── entities/
│   │   │   ├── model.ts           # Model aggregate root
│   │   │   ├── volume.ts          # Volume primitives & booleans
│   │   │   ├── transform.ts       # Position, rotation, scale
│   │   │   ├── parameters.ts      # Parametric variables and expressions
│   │   │   └── spec.ts            # ModelSpec and validation
│   │   ├── usecases/
│   │   │   ├── create-model.ts    # Create new model project
│   │   │   ├── generate-model.ts  # Generate geometry from spec
│   │   │   ├── preview-model.ts   # Start preview server
│   │   │   └── export-model.ts    # Export to 3MF/STL
│   │   ├── interfaces/
│   │   │   ├── model-repository.ts
│   │   │   ├── geometry-service.ts
│   │   │   └── preview-service.ts
│   │   └── strategies/
│   │       └── scaling/
│   │           ├── scaling-strategy.ts      # Strategy interface
│   │           ├── uniform-scaling.ts       # Scale equally on all axes
│   │           ├── non-uniform-scaling.ts   # Scale independently per axis
│   │           ├── fit-to-bounds-scaling.ts # Scale to fit bounding box
│   │           └── aspect-ratio-scaling.ts  # Maintain aspect ratio
│   ├── infrastructure/
│   │   ├── repository/
│   │   │   └── file-model-repository.ts
│   │   ├── services/
│   │   │   ├── manifold-geometry-service.ts
│   │   │   └── bun-preview-service.ts
│   │   └── web/
│   │       ├── preview-server.ts
│   │       ├── index.html
│   │       ├── preview-client.tsx
│   │       ├── viewer/
│   │       │   ├── scene.ts           # Three.js scene setup
│   │       │   ├── controls.ts        # Orbit controls
│   │       │   ├── measurements.ts    # Measurement tools
│   │       │   └── cross-section.ts   # MRI-like cross-section tool
│   │       └── components/
│   │           ├── Toolbar.tsx
│   │           ├── MeasurementPanel.tsx
│   │           └── CrossSectionSlider.tsx
│   └── cli/
│       ├── index.ts               # CLI entry point
│       ├── commands/
│       │   ├── init.ts            # Initialize model project
│       │   ├── list.ts            # List models
│       │   ├── generate.ts        # Generate geometry
│       │   ├── preview.ts         # Start preview server
│       │   └── export.ts          # Export to 3MF/STL
│       └── output/
│           └── formatter.ts       # Output formatting utilities
├── .stlgenerator/                  # Project data directory
│   └── models/
│       └── <model-id>/
│           ├── spec.json          # Model specification
│           ├── model.glb          # Generated geometry (GLB format)
│           ├── model.3mf          # Exported 3MF (primary)
│           └── model.stl          # Exported STL (compatibility)
├── docs/
├── package.json
└── tsconfig.json
```

## Key Technologies

| Technology | Purpose | Justification |
|------------|---------|---------------|
| **Bun** | Runtime & tooling | Fast TypeScript execution, built-in bundler, native testing |
| **Manifold 3D** | Geometry kernel | Robust boolean operations, mesh generation, STL export |
| **Three.js** | 3D visualization | Industry standard WebGL library, clipping planes for cross-sections |
| **three-3mf-exporter** | 3MF export | Community package for Three.js 3MF export, tested with slicers |
| **TypeScript** | Type safety | Strong typing for complex geometry operations |

## Contracts

### Core Entities

```typescript
// Model - The root entity for a 3D model project
interface Model {
  id: string;
  name: string;
  description?: string;
  spec: ModelSpec;
  createdAt: Date;
  updatedAt: Date;
}

// ModelSpec - The JSON specification that defines the geometry
interface ModelSpec {
  version: string;
  units: 'mm' | 'cm' | 'in';
  parameters?: Record<string, ParameterValue>;
  root: VolumeNode;
  metadata?: ModelMetadata;
}

// ParameterValue - Variables for parametric models
type ParameterValue = number | string | Expression;

interface Expression {
  $expr: string;  // e.g., "$width * 0.5" or "$baseHeight + 10"
}

// VolumeNode - A node in the CSG tree (all volumes can have optional id/name)
type VolumeNode = PrimitiveVolume | BooleanVolume | TransformedVolume;

interface VolumeBase {
  id?: string;    // Unique identifier for AI/user reference
  name?: string;  // Human-readable name
}

// PrimitiveVolume - Basic and design shapes
interface PrimitiveVolume extends VolumeBase {
  type: 'primitive';
  shape: PrimitiveShape;
  dimensions: Record<string, number | Expression>;
}

type PrimitiveShape = 
  // Basic shapes
  | 'box' | 'sphere' | 'cylinder' | 'cone' | 'torus'
  // Design flair shapes
  | 'rounded-box' | 'chamfered-box' | 'capsule' | 'stadium'
  | 'hexagonal-prism' | 'triangular-prism' | 'wedge'
  | 'pipe' | 'tube';

// BooleanVolume - CSG operations
interface BooleanVolume extends VolumeBase {
  type: 'boolean';
  operation: 'union' | 'difference' | 'intersection';
  children: VolumeNode[];
}

// TransformedVolume - Positioned/rotated/scaled volume
interface TransformedVolume extends VolumeBase {
  type: 'transform';
  translate?: [NumberOrExpr, NumberOrExpr, NumberOrExpr];
  rotate?: [NumberOrExpr, NumberOrExpr, NumberOrExpr];
  scale?: ScaleValue;
  scalingStrategy?: ScalingStrategyType;
  child: VolumeNode;
}

type NumberOrExpr = number | Expression;
type ScaleValue = NumberOrExpr | [NumberOrExpr, NumberOrExpr, NumberOrExpr];
type ScalingStrategyType = 'uniform' | 'non-uniform' | 'fit-to-bounds' | 'aspect-ratio';
```

### Scaling Strategy Interface

```typescript
// Strategy pattern for scaling behaviors
interface ScalingStrategy {
  type: ScalingStrategyType;
  apply(
    geometry: GeneratedGeometry,
    scale: ScaleValue,
    context: ScalingContext
  ): GeneratedGeometry;
}

interface ScalingContext {
  originalBounds: BoundingBox;
  targetBounds?: BoundingBox;
  preserveAxis?: 'x' | 'y' | 'z';
}

interface BoundingBox {
  min: [number, number, number];
  max: [number, number, number];
}
```

### Repository Interfaces

```typescript
// ModelRepository - Persistence abstraction
interface ModelRepository {
  create(model: Model): Promise<void>;
  findById(id: string): Promise<Model | null>;
  findAll(): Promise<Model[]>;
  update(model: Model): Promise<void>;
  delete(id: string): Promise<void>;
  getModelPath(id: string): string;
}
```

### Service Interfaces

```typescript
// GeometryService - Geometry generation abstraction
interface GeometryService {
  generateFromSpec(spec: ModelSpec): Promise<GeneratedGeometry>;
  exportToSTL(geometry: GeneratedGeometry): Promise<Uint8Array>;
  exportTo3MF(geometry: GeneratedGeometry, metadata?: ModelMetadata): Promise<Uint8Array>;
  exportToGLB(geometry: GeneratedGeometry): Promise<Uint8Array>;
  slice(geometry: GeneratedGeometry, plane: SlicePlane): Promise<GeneratedGeometry>;
}

interface GeneratedGeometry {
  vertices: Float32Array;
  indices: Uint32Array;
  normals: Float32Array;
  bounds: BoundingBox;
}

interface SlicePlane {
  axis: 'x' | 'y' | 'z';
  position: number;
  direction: 'positive' | 'negative';  // Which side to keep
}

// PreviewService - Preview server abstraction
interface PreviewService {
  start(port: number): Promise<void>;
  stop(): Promise<void>;
  loadModel(modelId: string): Promise<void>;
  getUrl(): string;
}
```

### Preview Types

```typescript
// Measurement types
interface Measurement {
  id: string;
  type: 'distance' | 'angle' | 'dimension';
  points: [number, number, number][];
  value: number;
  unit: string;
}

// Cross-section control
interface CrossSectionState {
  enabled: boolean;
  axis: 'x' | 'y' | 'z';
  position: number;          // 0 to 1 (normalized along axis)
  direction: 'positive' | 'negative';
}

// WebSocket messages
interface CrossSectionUpdateMessage {
  type: 'cross-section-update';
  state: CrossSectionState;
}
```

### CLI Command Types

```typescript
// Command input types
interface InitCommandInput {
  name: string;
  description?: string;
}

interface GenerateCommandInput {
  modelId: string;
  watch?: boolean;
}

interface PreviewCommandInput {
  modelId: string;
  port?: number;
}

interface ExportCommandInput {
  modelId: string;
  format: '3mf' | 'stl' | 'glb';
  output?: string;
}
```

## Data Flow

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  User edits  │────▶│   CLI reads  │────▶│  Use Case    │
│  spec.json   │     │   spec.json  │     │  resolves    │
│              │     │              │     │  parameters  │
└──────────────┘     └──────────────┘     └──────────────┘
                                                 │
                                                 ▼
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  Browser     │◀────│  Preview     │◀────│  Geometry    │
│  displays    │     │  Server      │     │  Service     │
│  model       │     │  serves GLB  │     │  generates   │
└──────────────┘     └──────────────┘     └──────────────┘
       │                                         │
       ▼                                         ▼
┌──────────────┐                          ┌──────────────┐
│  Cross-      │                          │  Export to   │
│  section /   │                          │  3MF / STL   │
│  Measure     │                          └──────────────┘
└──────────────┘
```
