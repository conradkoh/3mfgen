# Plan 002: UX Refinements - PRD

## Glossary

| Term | Definition |
|------|------------|
| **Random Port** | A port number dynamically selected from available ports at runtime |
| **Watch Mode** | File monitoring that triggers regeneration when spec.json changes |
| **Preview Mode** | Combined watch + preview server that auto-reloads on changes |

## User Stories

### Random Port

**US-021: Start preview on random available port**
> As a user, I want the preview server to automatically find an available port so that I don't have to manually specify one or deal with port conflicts.

Acceptance Criteria:
- Running `stlgen preview <id>` starts on a random available port (not 3000)
- The selected port is displayed in the console output
- The `--port` flag still allows explicit port specification
- If a specified port is unavailable, show a clear error message

### Simpler Default Spec

**US-022: Initialize with simple box primitive**
> As a user, I want new models to start with a simple box so that I can easily understand the spec format before adding complexity.

Acceptance Criteria:
- Running `stlgen init <name>` creates a spec with a basic box (20x20x20mm)
- The box uses literal dimensions (not expressions) for clarity
- The box has `id` and `name` fields as examples
- No parameters section in the default spec (keep it simple)

### Unified Generate + Preview

**US-023: Generate with integrated preview**
> As a user, I want to generate my model and preview it with a single command so that I can iterate faster.

Acceptance Criteria:
- Running `stlgen generate <id> --preview` generates geometry, starts preview server, and watches for changes
- Preview auto-updates when spec.json changes (via WebSocket)
- Browser opens automatically to the preview URL
- Console shows regeneration status and preview URL
- Ctrl+C stops both the watcher and preview server

**US-024: Deprecate standalone preview command behavior**
> As a user, I expect `stlgen preview <id>` to still work but prefer using `stlgen generate <id> --preview` for the full workflow.

Acceptance Criteria:
- `stlgen preview <id>` continues to work (no breaking changes)
- `stlgen preview` requires pre-generated geometry (shows helpful error if missing)
- `stlgen generate --preview` handles the full workflow (generate + watch + preview)
