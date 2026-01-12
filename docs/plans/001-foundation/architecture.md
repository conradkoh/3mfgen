# Plan 001: Foundation - Architecture

## Changes Overview

This is the foundational plan that establishes the entire architecture. All components described here are new.

## New Components

### Domain Layer

#### Entities (`src/domain/entities/`)

| File | Purpose |
|------|---------|
| `model.ts` | Model entity - the aggregate root representing a model project |
| `volume.ts` | Volume types - primitives (basic + design), booleans, and type guards |
| `transform.ts` | Transform type for spatial transformations |
| `parameters.ts` | Parameter definitions, expressions, and resolution |
| `spec.ts` | ModelSpec type and validation utilities |

#### Use Cases (`src/domain/usecases/`)

| File | Purpose |
|------|---------|
| `create-model.ts` | Creates a new model project with default spec |
| `list-models.ts` | Lists all existing model projects |
| `generate-model.ts` | Generates geometry from spec using GeometryService |
| `preview-model.ts` | Starts preview server for a model |
| `export-model.ts` | Exports model to 3MF, STL, or GLB format |

#### Interfaces (`src/domain/interfaces/`)

| File | Purpose |
|------|---------|
| `model-repository.ts` | Repository interface for model persistence |
| `geometry-service.ts` | Service interface for geometry generation |
| `preview-service.ts` | Service interface for preview server |

#### Strategies (`src/domain/strategies/scaling/`)

| File | Purpose |
|------|---------|
| `scaling-strategy.ts` | Base interface for scaling strategies |
| `uniform-scaling.ts` | Scales equally on all axes |
| `non-uniform-scaling.ts` | Scales independently per axis |
| `fit-to-bounds-scaling.ts` | Scales to fit a target bounding box |
| `aspect-ratio-scaling.ts` | Scales while maintaining aspect ratio |

### Infrastructure Layer

#### Repository (`src/infrastructure/repository/`)

| File | Purpose |
|------|---------|
| `file-model-repository.ts` | File system implementation of ModelRepository |

#### Services (`src/infrastructure/services/`)

| File | Purpose |
|------|---------|
| `manifold-geometry-service.ts` | Manifold 3D implementation of GeometryService |
| `bun-preview-service.ts` | Bun.serve() implementation of PreviewService |

#### Web (`src/infrastructure/web/`)

| File | Purpose |
|------|---------|
| `preview-server.ts` | HTTP server setup with WebSocket support |
| `index.html` | HTML shell for Three.js viewer |
| `preview-client.tsx` | Three.js viewer React root component |
| `viewer/scene.ts` | Three.js scene, camera, renderer setup |
| `viewer/controls.ts` | Orbit controls configuration |
| `viewer/measurements.ts` | Measurement tool implementation |
| `viewer/cross-section.ts` | MRI-like cross-section tool using clipping planes |
| `components/Toolbar.tsx` | Toolbar with tool buttons |
| `components/MeasurementPanel.tsx` | Panel displaying measurements |
| `components/CrossSectionSlider.tsx` | Slider for cross-section position |

### CLI Layer

#### Commands (`src/cli/commands/`)

| File | Purpose |
|------|---------|
| `init.ts` | `stlgen init <name>` command handler |
| `list.ts` | `stlgen list` command handler |
| `generate.ts` | `stlgen generate <id>` command handler |
| `preview.ts` | `stlgen preview <id>` command handler |
| `export.ts` | `stlgen export <id>` command handler |

#### Output (`src/cli/output/`)

| File | Purpose |
|------|---------|
| `formatter.ts` | Console output formatting (success, error, tables) |

#### Entry Point

| File | Purpose |
|------|---------|
| `src/cli/index.ts` | CLI entry point with argument parsing |

## New Contracts

### Volume Types (Detailed)

```typescript
// src/domain/entities/volume.ts

// Base interface for all volumes
interface VolumeBase {
  id?: string;    // Unique identifier for AI/user reference
  name?: string;  // Human-readable name
}

// Expression for parametric values
interface Expression {
  $expr: string;
}

type NumberOrExpr = number | Expression;

// ===================
// BASIC PRIMITIVES
// ===================

interface BoxDimensions {
  width: NumberOrExpr;
  height: NumberOrExpr;
  depth: NumberOrExpr;
}

interface SphereDimensions {
  radius: NumberOrExpr;
}

interface CylinderDimensions {
  radius: NumberOrExpr;
  height: NumberOrExpr;
}

interface ConeDimensions {
  radiusBottom: NumberOrExpr;
  radiusTop: NumberOrExpr;
  height: NumberOrExpr;
}

interface TorusDimensions {
  majorRadius: NumberOrExpr;
  minorRadius: NumberOrExpr;
}

// ===================
// DESIGN PRIMITIVES
// ===================

interface RoundedBoxDimensions {
  width: NumberOrExpr;
  height: NumberOrExpr;
  depth: NumberOrExpr;
  radius: NumberOrExpr;
  segments?: number;
}

interface ChamferedBoxDimensions {
  width: NumberOrExpr;
  height: NumberOrExpr;
  depth: NumberOrExpr;
  chamfer: NumberOrExpr;
}

interface CapsuleDimensions {
  radius: NumberOrExpr;
  length: NumberOrExpr;
}

interface StadiumDimensions {
  width: NumberOrExpr;
  height: NumberOrExpr;
  radius: NumberOrExpr;
}

interface HexagonalPrismDimensions {
  radius: NumberOrExpr;
  height: NumberOrExpr;
  flatTop?: boolean;
}

interface TriangularPrismDimensions {
  side: NumberOrExpr;
  height: NumberOrExpr;
}

interface WedgeDimensions {
  width: NumberOrExpr;
  height: NumberOrExpr;
  depth: NumberOrExpr;
}

interface PipeDimensions {
  outerRadius: NumberOrExpr;
  innerRadius: NumberOrExpr;
  height: NumberOrExpr;
}

interface TubeDimensions {
  majorRadius: NumberOrExpr;
  minorRadius: NumberOrExpr;
  arc: NumberOrExpr;
}

// ===================
// PRIMITIVE UNIONS
// ===================

type PrimitiveShape =
  | 'box' | 'sphere' | 'cylinder' | 'cone' | 'torus'
  | 'rounded-box' | 'chamfered-box' | 'capsule' | 'stadium'
  | 'hexagonal-prism' | 'triangular-prism' | 'wedge'
  | 'pipe' | 'tube';

type PrimitiveDimensions =
  | BoxDimensions | SphereDimensions | CylinderDimensions
  | ConeDimensions | TorusDimensions | RoundedBoxDimensions
  | ChamferedBoxDimensions | CapsuleDimensions | StadiumDimensions
  | HexagonalPrismDimensions | TriangularPrismDimensions
  | WedgeDimensions | PipeDimensions | TubeDimensions;

interface PrimitiveVolume extends VolumeBase {
  type: 'primitive';
  shape: PrimitiveShape;
  dimensions: PrimitiveDimensions;
}

// ===================
// BOOLEAN VOLUMES
// ===================

interface BooleanVolume extends VolumeBase {
  type: 'boolean';
  operation: 'union' | 'difference' | 'intersection';
  children: VolumeNode[];
}

// ===================
// TRANSFORMED VOLUMES
// ===================

type ScaleValue = NumberOrExpr | [NumberOrExpr, NumberOrExpr, NumberOrExpr];
type ScalingStrategyType = 'uniform' | 'non-uniform' | 'fit-to-bounds' | 'aspect-ratio';

interface TransformedVolume extends VolumeBase {
  type: 'transform';
  translate?: [NumberOrExpr, NumberOrExpr, NumberOrExpr];
  rotate?: [NumberOrExpr, NumberOrExpr, NumberOrExpr];
  scale?: ScaleValue;
  scalingStrategy?: ScalingStrategyType;
  child: VolumeNode;
}

type VolumeNode = PrimitiveVolume | BooleanVolume | TransformedVolume;
```

### Parameter Resolution

```typescript
// src/domain/entities/parameters.ts

type ParameterValue = number | Expression;

interface ParameterContext {
  parameters: Record<string, number>;  // Resolved parameter values
}

// Expression evaluator
function evaluateExpression(expr: Expression, ctx: ParameterContext): number;

// Resolve all expressions in a spec
function resolveSpec(spec: ModelSpec): ResolvedModelSpec;
```

### Scaling Strategy Interface

```typescript
// src/domain/strategies/scaling/scaling-strategy.ts

interface BoundingBox {
  min: [number, number, number];
  max: [number, number, number];
}

interface ScalingContext {
  originalBounds: BoundingBox;
  targetBounds?: BoundingBox;
  preserveAxis?: 'x' | 'y' | 'z';
}

interface ScalingStrategy {
  readonly type: ScalingStrategyType;
  
  apply(
    scale: [number, number, number],
    context: ScalingContext
  ): [number, number, number];
}

// Implementations
class UniformScalingStrategy implements ScalingStrategy {
  readonly type = 'uniform';
  apply(scale, context): [number, number, number] {
    // Use the first component for all axes
    const s = scale[0];
    return [s, s, s];
  }
}

class NonUniformScalingStrategy implements ScalingStrategy {
  readonly type = 'non-uniform';
  apply(scale, context): [number, number, number] {
    // Use each component independently
    return scale;
  }
}

class FitToBoundsScalingStrategy implements ScalingStrategy {
  readonly type = 'fit-to-bounds';
  apply(scale, context): [number, number, number] {
    // Calculate scale to fit targetBounds while maintaining aspect ratio
    // ...
  }
}

class AspectRatioScalingStrategy implements ScalingStrategy {
  readonly type = 'aspect-ratio';
  apply(scale, context): [number, number, number] {
    // Scale uniformly based on the smallest scale factor
    const minScale = Math.min(...scale);
    return [minScale, minScale, minScale];
  }
}
```

### Model Spec Schema

```typescript
// src/domain/entities/spec.ts

interface ModelMetadata {
  author?: string;
  license?: string;
  tags?: string[];
  description?: string;
}

interface ModelSpec {
  version: '1.0';
  units: 'mm' | 'cm' | 'in';
  parameters?: Record<string, ParameterValue>;
  root: VolumeNode;
  metadata?: ModelMetadata;
}

// Default spec for new models
const DEFAULT_SPEC: ModelSpec = {
  version: '1.0',
  units: 'mm',
  parameters: {
    size: 20,
    cornerRadius: 3
  },
  root: {
    id: 'main-body',
    name: 'Main Body',
    type: 'primitive',
    shape: 'rounded-box',
    dimensions: {
      width: { $expr: '$size' },
      height: { $expr: '$size' },
      depth: { $expr: '$size' },
      radius: { $expr: '$cornerRadius' }
    }
  }
};
```

### Preview Types

```typescript
// src/infrastructure/web/viewer/types.ts

interface Measurement {
  id: string;
  type: 'distance' | 'dimension';
  points: [[number, number, number], [number, number, number]];
  value: number;
  unit: 'mm' | 'cm' | 'in';
}

interface CrossSectionState {
  enabled: boolean;
  axis: 'x' | 'y' | 'z';
  position: number;           // 0 to 1 (normalized)
  direction: 'positive' | 'negative';
}

// WebSocket messages (Server -> Client)
interface ModelUpdatedMessage {
  type: 'model-updated';
  modelId: string;
  timestamp: number;
}

// WebSocket messages (Client -> Server)
interface SubscribeMessage {
  type: 'subscribe';
  modelId: string;
}
```

### Geometry Service with Cross-Section

```typescript
// src/domain/interfaces/geometry-service.ts

interface SlicePlane {
  axis: 'x' | 'y' | 'z';
  position: number;
  direction: 'positive' | 'negative';
}

interface GeometryService {
  generateFromSpec(spec: ModelSpec): Promise<GeneratedGeometry>;
  exportToSTL(geometry: GeneratedGeometry): Promise<Uint8Array>;
  exportTo3MF(geometry: GeneratedGeometry, metadata?: ModelMetadata): Promise<Uint8Array>;
  exportToGLB(geometry: GeneratedGeometry): Promise<Uint8Array>;
  
  // For server-side cross-section if needed (client uses Three.js clipping planes)
  slice(geometry: GeneratedGeometry, plane: SlicePlane): Promise<GeneratedGeometry>;
}
```

### CLI Argument Types

```typescript
// src/cli/types.ts

interface CLIArgs {
  command: 'init' | 'list' | 'generate' | 'preview' | 'export' | 'help';
  args: string[];
  flags: {
    watch?: boolean;
    port?: number;
    format?: '3mf' | 'stl' | 'glb';
    output?: string;
    help?: boolean;
  };
}
```

## Dependency Setup

### package.json additions

```json
{
  "dependencies": {
    "manifold-3d": "^3.0.0",
    "three": "^0.170.0",
    "three-3mf-exporter": "^1.0.0"
  },
  "devDependencies": {
    "@types/three": "^0.170.0"
  },
  "bin": {
    "stlgen": "./src/cli/index.ts"
  },
  "scripts": {
    "stlgen": "bun run ./src/cli/index.ts"
  }
}
```

## File Storage Structure

```
.stlgenerator/
└── models/
    └── phone-stand/              # Model ID = "phone-stand"
        ├── spec.json             # Model specification (user edits this)
        ├── model.glb             # Generated GLB (for preview)
        ├── model.3mf             # Exported 3MF (primary)
        └── model.stl             # Exported STL (compatibility)
```

### spec.json Example (Parametric with Named Volumes)

```json
{
  "version": "1.0",
  "units": "mm",
  "parameters": {
    "baseWidth": 80,
    "baseHeight": 60,
    "baseDepth": 40,
    "cornerRadius": 5,
    "slotWidth": 70,
    "slotDepth": 8,
    "slotAngle": 15
  },
  "metadata": {
    "author": "User",
    "description": "A phone stand with angled slot"
  },
  "root": {
    "id": "phone-stand",
    "name": "Phone Stand",
    "type": "boolean",
    "operation": "difference",
    "children": [
      {
        "id": "base",
        "name": "Base Body",
        "type": "primitive",
        "shape": "rounded-box",
        "dimensions": {
          "width": { "$expr": "$baseWidth" },
          "height": { "$expr": "$baseHeight" },
          "depth": { "$expr": "$baseDepth" },
          "radius": { "$expr": "$cornerRadius" }
        }
      },
      {
        "id": "phone-slot",
        "name": "Phone Slot",
        "type": "transform",
        "translate": [0, { "$expr": "$baseHeight * 0.3" }, 10],
        "rotate": [{ "$expr": "$slotAngle" }, 0, 0],
        "child": {
          "type": "primitive",
          "shape": "rounded-box",
          "dimensions": {
            "width": { "$expr": "$slotWidth" },
            "height": { "$expr": "$slotDepth" },
            "depth": { "$expr": "$baseDepth" },
            "radius": 2
          }
        }
      }
    ]
  }
}
```

## Implementation Sequence

### Phase 1: Core Domain
1. Define all entity types with proper TypeScript types
2. Implement parameter resolution and expression evaluation
3. Define repository and service interfaces
4. Implement spec validation
5. Implement scaling strategies

### Phase 2: Infrastructure - Repository
1. Implement FileModelRepository
2. Create `.stlgenerator/models/` directory structure

### Phase 3: Infrastructure - Geometry Service
1. Integrate manifold-3d
2. Implement basic primitive generation (box, sphere, cylinder, cone, torus)
3. Implement design primitive generation (rounded-box, chamfered-box, etc.)
4. Implement boolean operations
5. Implement transforms with scaling strategies
6. Implement 3MF export (primary)
7. Implement STL export (compatibility)
8. Implement GLB export (preview)

### Phase 4: Infrastructure - Preview Server
1. Set up Bun.serve() with routes
2. Create Three.js scene setup with orbit controls
3. Implement measurement tool
4. Implement MRI-like cross-section tool using clipping planes
5. Implement WebSocket for live reload
6. Build React UI components (Toolbar, MeasurementPanel, CrossSectionSlider)

### Phase 5: CLI Commands
1. Implement argument parsing
2. Implement `init` command
3. Implement `list` command
4. Implement `generate` command with `--watch`
5. Implement `preview` command
6. Implement `export` command with format selection

### Phase 6: Integration & Polish
1. End-to-end testing
2. Error handling improvements
3. Documentation

## Cross-Section Implementation Notes

The MRI-like cross-section tool will use **Three.js clipping planes**:

```typescript
// viewer/cross-section.ts
import * as THREE from 'three';

class CrossSectionController {
  private clipPlane: THREE.Plane;
  private helper: THREE.PlaneHelper;
  
  constructor(private scene: THREE.Scene, private renderer: THREE.WebGLRenderer) {
    this.clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
    renderer.localClippingEnabled = true;
  }
  
  setAxis(axis: 'x' | 'y' | 'z') {
    const normals = {
      x: new THREE.Vector3(-1, 0, 0),
      y: new THREE.Vector3(0, -1, 0),
      z: new THREE.Vector3(0, 0, -1)
    };
    this.clipPlane.normal.copy(normals[axis]);
  }
  
  setPosition(normalized: number, bounds: THREE.Box3) {
    // Map 0-1 to the model's bounding box along the selected axis
    const axis = this.getAxisIndex();
    const min = bounds.min.getComponent(axis);
    const max = bounds.max.getComponent(axis);
    const position = min + (max - min) * normalized;
    this.clipPlane.constant = position;
  }
  
  setDirection(direction: 'positive' | 'negative') {
    if (direction === 'negative') {
      this.clipPlane.negate();
    }
  }
  
  apply(mesh: THREE.Mesh) {
    mesh.material.clippingPlanes = [this.clipPlane];
  }
}
```

This approach:
- Uses GPU-accelerated clipping (fast, smooth)
- Works in real-time as the slider moves
- Shows a clean cross-section surface
- Can be toggled on/off instantly
