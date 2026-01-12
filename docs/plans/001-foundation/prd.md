# Plan 001: Foundation - PRD

## Glossary

| Term | Definition |
|------|------------|
| **Model** | A 3D model project containing a specification and generated outputs |
| **Model ID** | A unique identifier for a model (slug format, e.g., `phone-stand`) |
| **Spec** | The JSON specification file (`spec.json`) that defines the model's geometry |
| **Volume** | A 3D shape that contributes to the model (either adding or subtracting material) |
| **Volume ID** | A unique identifier for a volume within a spec, used for AI/user reference |
| **Primitive** | A basic geometric shape (box, sphere, cylinder, cone, torus) |
| **Design Primitive** | An advanced shape with aesthetic features (rounded-box, chamfered-box, capsule, etc.) |
| **Boolean Operation** | A CSG operation that combines volumes (union, difference, intersection) |
| **Union** | Boolean operation that combines two volumes into one |
| **Difference** | Boolean operation that subtracts one volume from another (negative volume) |
| **Intersection** | Boolean operation that keeps only the overlapping region of two volumes |
| **Transform** | A spatial transformation (translate, rotate, scale) applied to a volume |
| **Parameter** | A named variable in the spec that can be referenced in dimensions and transforms |
| **Expression** | A formula using parameters (e.g., `{ "$expr": "$width * 0.5" }`) |
| **Scaling Strategy** | A pluggable algorithm that determines how scaling is applied to geometry |
| **CSG** | Constructive Solid Geometry - technique for creating complex shapes from primitives |
| **GLB** | Binary glTF format used for efficient 3D model storage and web display |
| **3MF** | 3D Manufacturing Format - modern format for 3D printing with metadata support |
| **STL** | Stereolithography file format - legacy format for 3D printing |
| **Preview Server** | Local HTTP server that serves the Three.js-based 3D model viewer |
| **Cross-Section View** | MRI-like tool to slice the model along an axis and view internal structure |
| **Measurement Tool** | Interactive tool to measure distances and dimensions on the model |

## Design Flair Primitives

The following primitives provide design flair beyond basic shapes:

### Recommended for v1

| Primitive | Description | Use Case |
|-----------|-------------|----------|
| **rounded-box** | Box with rounded edges/corners | Enclosures, cases, ergonomic grips |
| **chamfered-box** | Box with 45° beveled edges | Industrial look, print-friendly edges |
| **capsule** | Cylinder with hemispherical caps | Handles, connectors, pills |
| **stadium** | 2D stadium (pill) extruded | Slots, rounded rectangular cutouts |
| **hexagonal-prism** | 6-sided prism | Nuts, bolts, honeycomb patterns |
| **triangular-prism** | 3-sided prism | Wedges, supports, decorative |
| **wedge** | Right-angle triangular prism | Ramps, supports, brackets |
| **pipe** | Hollow cylinder | Tubes, conduits, sleeves |
| **tube** | Torus section (arc) | Curved pipes, handles |
### Primitive Dimension Specifications

```typescript
// rounded-box: Box with configurable corner radius
interface RoundedBoxDimensions {
  width: number;
  height: number;
  depth: number;
  radius: number;        // Corner radius
  segments?: number;     // Smoothness of corners (default: 8)
}

// chamfered-box: Box with 45° beveled edges
interface ChamferedBoxDimensions {
  width: number;
  height: number;
  depth: number;
  chamfer: number;       // Chamfer distance from edge
}

// capsule: Cylinder with hemispherical ends
interface CapsuleDimensions {
  radius: number;
  length: number;        // Total length including caps
}

// stadium: Pill-shaped extrusion
interface StadiumDimensions {
  width: number;         // Total width
  height: number;        // Extrusion height
  radius: number;        // End cap radius (width = 2*radius + straight section)
}

// hexagonal-prism: Regular hexagon extruded
interface HexagonalPrismDimensions {
  radius: number;        // Circumradius (center to vertex)
  height: number;
  flatTop?: boolean;     // Flat side up vs. vertex up (default: true)
}

// triangular-prism: Equilateral triangle extruded
interface TriangularPrismDimensions {
  side: number;          // Side length
  height: number;
}

// wedge: Right-angle triangular prism
interface WedgeDimensions {
  width: number;         // x-axis
  height: number;        // y-axis (vertical face)
  depth: number;         // z-axis (slope direction)
}

// pipe: Hollow cylinder
interface PipeDimensions {
  outerRadius: number;
  innerRadius: number;   // Must be < outerRadius
  height: number;
}

// tube: Torus arc section
interface TubeDimensions {
  majorRadius: number;   // Bend radius
  minorRadius: number;   // Tube radius
  arc: number;           // Arc angle in degrees (360 = full torus)
}
```

## User Stories

### Project Initialization

**US-001: Create a new model project**
> As a user, I want to create a new model project with a name so that I have a dedicated space for my 3D model files.

Acceptance Criteria:
- Running `stlgen init phone-stand` creates `.stlgenerator/models/phone-stand/`
- A `spec.json` file is created with a default template (simple rounded-box primitive)
- The command outputs the path to the created project and next steps

**US-002: List existing model projects**
> As a user, I want to list all my model projects so that I can see what I've created.

Acceptance Criteria:
- Running `stlgen list` shows all models in `.stlgenerator/models/`
- Output includes model ID, name, and last modified date

---

### Model Specification

**US-003: Define a model using JSON specification**
> As a user, I want to define my 3D model using a JSON file so that it's easy to read, edit, and version control.

Acceptance Criteria:
- The `spec.json` schema supports basic primitives: box, sphere, cylinder, cone, torus
- The `spec.json` schema supports design primitives: rounded-box, chamfered-box, capsule, stadium, hexagonal-prism, triangular-prism, wedge, pipe, tube, helix
- Each primitive has appropriate dimension parameters
- The schema is validated when generating

**US-004: Name volumes for reference**
> As a user, I want to assign IDs and names to volumes so that I can easily reference them when iterating with AI.

Acceptance Criteria:
- Any volume can have an optional `id` field (unique within the spec)
- Any volume can have an optional `name` field (human-readable)
- Error messages reference volumes by their ID/name when available

**US-005: Combine volumes using boolean operations**
> As a user, I want to combine multiple volumes using union, difference, and intersection so that I can create complex shapes.

Acceptance Criteria:
- `union` combines multiple children into one volume
- `difference` subtracts children[1..n] from children[0]
- `intersection` keeps only the overlapping region

**US-006: Position and orient volumes**
> As a user, I want to translate, rotate, and scale volumes so that I can position them correctly in my model.

Acceptance Criteria:
- `translate` accepts [x, y, z] offset (can use expressions)
- `rotate` accepts [x, y, z] Euler angles in degrees (can use expressions)
- `scale` accepts uniform scalar or [x, y, z] factors (can use expressions)
- `scalingStrategy` selects the scaling algorithm

---

### Parametric Models

**US-007: Define parameters for reusable models**
> As a user, I want to define named parameters so that I can easily adjust my model's dimensions.

Acceptance Criteria:
- `parameters` section at the root of spec defines named values
- Parameters can be numbers or expressions
- Parameters are referenced using `$paramName` syntax in expressions

**US-008: Use expressions in dimensions**
> As a user, I want to use mathematical expressions in dimensions so that I can create parametric relationships.

Acceptance Criteria:
- Expressions are defined as `{ "$expr": "formula" }`
- Expressions support basic math: `+`, `-`, `*`, `/`, `()`
- Expressions can reference parameters: `$width`, `$height`
- Expressions are evaluated at generation time

---

### Scaling Strategies

**US-009: Apply different scaling strategies**
> As a user, I want to choose how scaling is applied so that I can control the geometric result.

Acceptance Criteria:
- `uniform` scales equally on all axes (default)
- `non-uniform` scales independently per axis
- `fit-to-bounds` scales to fit a target bounding box
- `aspect-ratio` scales while maintaining proportions
- Strategy can be specified per transform node

---

### Geometry Generation

**US-010: Generate geometry from specification**
> As a user, I want to generate 3D geometry from my spec.json so that I can preview and export my model.

Acceptance Criteria:
- Running `stlgen generate phone-stand` reads the spec and generates geometry
- Parameters and expressions are resolved before generation
- Generated GLB file is saved to `.stlgenerator/models/phone-stand/model.glb`
- Command reports success/failure with details

**US-011: Watch for specification changes**
> As a user, I want to automatically regenerate geometry when I edit spec.json so that I can iterate quickly.

Acceptance Criteria:
- Running `stlgen generate phone-stand --watch` monitors spec.json for changes
- Geometry is regenerated automatically on file save
- Console outputs regeneration status

---

### Preview

**US-012: Preview model in browser**
> As a user, I want to preview my model in a 3D viewer in my browser so that I can visually inspect it.

Acceptance Criteria:
- Running `stlgen preview phone-stand` starts a local web server
- Browser opens automatically to `http://localhost:3000` (or specified port)
- Three.js viewer displays the model with orbit controls
- Viewer has a grid floor and ambient lighting

**US-013: Rotate and orbit the model**
> As a user, I want to rotate and orbit around the model so that I can view it from all angles.

Acceptance Criteria:
- Mouse drag rotates the view (orbit controls)
- Scroll wheel zooms in/out
- Right-click drag pans the view
- Double-click resets to default view

**US-014: Measure distances on the model**
> As a user, I want to measure distances between points so that I can verify dimensions.

Acceptance Criteria:
- Measurement tool activated via toolbar button
- Click two points to measure distance
- Measurement displays in current units (mm/cm/in)
- Multiple measurements can be visible at once
- Clear button removes all measurements

**US-015: View cross-sections (MRI-like slicing)**
> As a user, I want to slice the model along an axis so that I can inspect its internal structure.

Acceptance Criteria:
- Cross-section tool activated via toolbar button
- Select axis (X, Y, or Z) and direction
- Slider controls the slice position along the axis
- As I move the slider, the model is clipped to show the cross-section
- Cross-section surface is highlighted for visibility
- Can toggle cross-section on/off

**US-016: Hot-reload preview on regeneration**
> As a user, I want the preview to automatically update when the model is regenerated so that I can see changes instantly.

Acceptance Criteria:
- When combined with `--watch`, preview updates automatically
- No manual browser refresh required
- WebSocket connection enables live updates

---

### Export

**US-017: Export model to 3MF (primary format)**
> As a user, I want to export my model to 3MF format so that I can use it with modern 3D printers and slicers.

Acceptance Criteria:
- Running `stlgen export phone-stand --format 3mf` creates a 3MF file
- Default output is `.stlgenerator/models/phone-stand/model.3mf`
- `--output` flag allows custom output path
- 3MF includes model metadata (name, units) when available
- 3MF is the default format if `--format` is omitted

**US-018: Export model to STL (compatibility)**
> As a user, I want to export my model to STL format so that I can use it with legacy 3D printers and software.

Acceptance Criteria:
- Running `stlgen export phone-stand --format stl` creates an STL file
- Default output is `.stlgenerator/models/phone-stand/model.stl`
- Binary STL format is used (more compact)

**US-019: Export model to GLB**
> As a user, I want to export my model to GLB format so that I can use it in other 3D applications.

Acceptance Criteria:
- Running `stlgen export phone-stand --format glb` creates a GLB file
- Default output is `.stlgenerator/models/phone-stand/model.glb`

---

### Error Handling

**US-020: Validate specification schema**
> As a user, I want clear error messages when my spec.json is invalid so that I can fix issues quickly.

Acceptance Criteria:
- Invalid JSON syntax produces a clear error with line/column
- Missing required fields are identified by name
- Invalid enum values show the allowed options
- Nested errors show the path to the problematic node
- Volume ID/name is included in error messages when available
- Expression evaluation errors show the expression and available parameters
