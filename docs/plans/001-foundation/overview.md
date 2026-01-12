# Plan 001: Foundation

## Summary

Establish the foundational architecture for the STL Generator CLI tool. This plan covers:

1. Project structure and core entities with named volumes
2. Model specification schema with parametric variables
3. Scaling strategies (Strategy Pattern)
4. Design flair primitives for aesthetically pleasing models
5. Basic CLI commands (`init`, `generate`, `preview`, `export`)
6. Manifold 3D integration for geometry generation
7. Three.js-based browser preview with measurement and cross-section tools
8. 3MF (primary) and STL export capabilities

## Goals

1. **Establish Clean Architecture** - Set up the folder structure and separation of concerns
2. **Define Model Specification Schema** - Create a JSON schema that supports:
   - Named volumes with `id` and `name` for AI/user reference
   - Parametric variables and expressions
   - Basic primitives (box, sphere, cylinder, cone, torus)
   - Design flair primitives (rounded-box, chamfered-box, capsule, etc.)
   - Boolean operations (union, difference, intersection)
   - Transformations with pluggable scaling strategies
3. **Implement Scaling Strategies** - Strategy pattern for:
   - Uniform scaling (equal on all axes)
   - Non-uniform scaling (independent per axis)
   - Fit-to-bounds scaling (scale to fit a target bounding box)
   - Aspect-ratio scaling (maintain proportions)
4. **Implement Core CLI Commands**:
   - `stlgen init <name>` - Create a new model project
   - `stlgen list` - List all model projects
   - `stlgen generate <model-id>` - Generate geometry from spec
   - `stlgen preview <model-id>` - Start browser preview
   - `stlgen export <model-id>` - Export to 3MF/STL
5. **Integrate Manifold 3D** - Use manifold-3d for CSG operations and mesh generation
6. **Build Preview Server** - Bun.serve() with Three.js frontend featuring:
   - Orbit controls for rotational viewing
   - Measurement tools (distance, dimensions)
   - MRI-like cross-section tool (axis slicing)
7. **Enable Multi-Format Export**:
   - 3MF as primary format (modern, metadata support)
   - STL for legacy compatibility

## Non-Goals

- Extrusions, lofts, sweeps (future plan)
- Version history or undo/redo
- Model formats beyond 3MF, STL, and GLB
- Authentication or multi-user features
- Cloud-based storage
