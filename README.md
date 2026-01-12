# 3MF Gen

AI-assisted 3D model generation CLI tool. Create, iterate, and export 3D models using JSON specifications.

## Install

```bash
bun install
```

## Usage

```bash
# Create a new model project
bun run 3mfgen init my-model

# Generate and preview with live reload (recommended)
bun run 3mfgen generate my-model --preview

# Export to 3MF (primary format)
bun run 3mfgen export my-model --format 3mf

# Export to STL (legacy)
bun run 3mfgen export my-model --format stl
```

## Commands

| Command | Description |
|---------|-------------|
| `3mfgen init <name>` | Create a new model project |
| `3mfgen list` | List all model projects |
| `3mfgen generate <id> --preview` | Generate + preview + watch |
| `3mfgen export <id> --format 3mf\|stl` | Export model |

## Project Structure

Models are stored in `.3mfgen/models/<model-id>/`:
- `spec.json` - Model specification
- `model.glb` - Generated geometry (for preview)
- `model.3mf` - Exported 3MF file
- `model.stl` - Exported STL file

## Tech Stack

- **Bun** - Runtime and bundler
- **Manifold 3D** - Solid geometry operations
- **Three.js** - Browser-based 3D preview
- **React** - Preview UI components
