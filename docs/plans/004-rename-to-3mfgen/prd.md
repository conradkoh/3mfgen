# Plan 004: Rename to 3mfgen - PRD

## Glossary

| Term | Definition |
|------|------------|
| **3mfgen** | New CLI command name (replaces `stlgen`) |
| **3MF Gen** | New project display name (replaces "STL Generator") |
| **.3mfgen/** | New data directory (replaces `.stlgenerator/`) |

## User Stories

**US-032: Updated CLI command**
> As a user, I want to run `3mfgen` instead of `stlgen` so that the command name reflects the primary output format.

Acceptance Criteria:
- `3mfgen init <name>` creates a new model
- `3mfgen list` lists models
- `3mfgen generate <id> --preview` generates and previews
- `3mfgen export <id> --format 3mf` exports to 3MF
- All help text uses the new name

**US-033: Updated data directory**
> As a user, I want model data stored in `.3mfgen/models/` so that the directory name matches the tool name.

Acceptance Criteria:
- New models are created in `.3mfgen/models/<id>/`
- Preview server looks for models in `.3mfgen/models/`
- All file paths in output messages use `.3mfgen/`

**US-034: Updated browser preview title**
> As a user, I want the browser preview to show "3MF Gen - Model Preview" so that the branding is consistent.

Acceptance Criteria:
- Browser tab title shows "3MF Gen - Model Preview"
- Info panel references match new branding
