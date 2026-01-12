# STL Generator - Model Studio

## Summary

STL Generator is a CLI-based 3D model studio that enables users to create, iterate, and export 3D models through AI-assisted workflows. Users describe models using high-level JSON specifications (volumes, negative volumes, positional encodings, dimensions, parametric variables), and the tool generates CAD geometry, provides browser-based 3D previews with inspection tools, and exports to 3MF (primary) and STL formats for 3D printing.

The tool leverages **Manifold 3D** for solid geometry operations and **Three.js** for browser-based visualization.

## Goals

1. **AI-Assisted Model Iteration** - Enable users to work with an AI agent to iteratively refine 3D model specifications stored as JSON files
2. **Declarative Model Definition** - Define models using a high-level JSON schema that describes volumes, boolean operations, transformations, and parametric variables
3. **Design Flair Primitives** - Provide expressive primitives (chamfers, fillets, patterns) for aesthetically pleasing designs
4. **Parametric Models** - Support variables and scaling strategies for flexible, reusable designs
5. **Browser-Based Preview** - Provide real-time 3D visualization with measurement tools, orbit controls, and cross-section inspection (MRI-like slicing)
6. **3MF/STL Export** - Generate 3MF (primary) and STL files suitable for 3D printing
7. **Project-Based Organization** - Store all model data in `.stlgenerator/models/<model-id>/` for easy version control and AI context

## Non-Goals

- GUI-based model editing (this is a CLI-first tool)
- Direct CAD file import/editing (e.g., STEP, IGES)
- Slicing or print preparation (use external slicers)
- Cloud storage or collaboration features
- Real-time collaborative editing

## Features

| Feature | Status | Description |
|---------|--------|-------------|
| Model Definition Schema | ✅ Done | JSON schema for defining 3D models with named volumes |
| Parametric Variables | ✅ Done | Variables and expressions for flexible designs |
| Scaling Strategies | ✅ Done | Strategy pattern for different scaling behaviors |
| Design Primitives | ✅ Done | 14 primitives (5 basic + 9 design shapes) |
| Model Generation | ✅ Done | Generate geometry from JSON specs using Manifold 3D |
| Browser Preview | ✅ Done | Three.js-based 3D preview with orbit controls |
| Cross-Section View | ✅ Done | MRI-like axis slicing for internal inspection (React-based) |
| Edge Rendering | ✅ Done | Visible edge lines for better shape perception |
| 3MF Export | ✅ Done | Primary export format for modern 3D printing |
| STL Export | ✅ Done | Legacy export format for compatibility |
| Project Management | ✅ Done | Create, list, and manage model projects |
| Live Reload | ✅ Done | `--preview` flag for integrated watch + preview workflow |

## CLI Commands

| Command | Description |
|---------|-------------|
| `stlgen init <name>` | Create a new model project (starts with simple 20mm box) |
| `stlgen list` | List all model projects |
| `stlgen generate <id> --preview` | Generate, preview, and watch for changes (recommended) |
| `stlgen generate <id> --watch` | Generate and watch for changes (no preview) |
| `stlgen preview <id>` | Start standalone preview server |
| `stlgen export <id> --format 3mf\|stl\|glb` | Export model |
