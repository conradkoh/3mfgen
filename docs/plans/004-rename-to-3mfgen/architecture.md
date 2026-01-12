# Plan 004: Rename to 3mfgen - Architecture

## Changes Overview

| Change | Type | Files Affected |
|--------|------|----------------|
| Package name | Modified | `package.json` |
| CLI command | Modified | `package.json`, `src/cli/index.ts` |
| Data directory | Modified | `src/infrastructure/repository/file-model-repository.ts`, `src/infrastructure/services/bun-preview-service.ts` |
| User-facing strings | Modified | Multiple CLI and web files |
| Documentation | Modified | All docs files |

## Modified Components

### `package.json`

```json
{
  "name": "3mfgen",
  "bin": {
    "3mfgen": "./src/cli/index.ts"
  },
  "scripts": {
    "3mfgen": "bun run ./src/cli/index.ts"
  }
}
```

### Data Directory Constant

**Before**: `.stlgenerator/models/`
**After**: `.3mfgen/models/`

Location: `src/infrastructure/repository/file-model-repository.ts`

### CLI Output Strings

All occurrences of:
- `stlgen` → `3mfgen`
- `STL Generator` → `3MF Gen`
- `.stlgenerator` → `.3mfgen`

Files:
- `src/cli/output/formatter.ts` (help text)
- `src/cli/commands/init.ts` (success messages)
- `src/cli/commands/preview.ts` (messages)
- `src/cli/commands/list.ts` (messages)
- `src/cli/index.ts` (help text)

### Web Preview

**Before**: `<title>STL Generator - Model Preview</title>`
**After**: `<title>3MF Gen - Model Preview</title>`

Files:
- `src/infrastructure/services/bun-preview-service.ts`
- `src/infrastructure/web/index.html`

### Documentation

All files in `docs/` need string replacements:
- `docs/overview.md`
- `docs/architecture.md`
- `docs/plans/001-foundation/*`
- `docs/plans/002-ux-refinements/*`
- `docs/plans/003-react-preview-ui/*`

## Implementation Checklist

1. [ ] Update `package.json` (name, bin, scripts)
2. [ ] Update `src/infrastructure/repository/file-model-repository.ts`
3. [ ] Update `src/infrastructure/services/bun-preview-service.ts`
4. [ ] Update `src/cli/index.ts`
5. [ ] Update `src/cli/output/formatter.ts`
6. [ ] Update `src/cli/commands/init.ts`
7. [ ] Update `src/cli/commands/preview.ts`
8. [ ] Update `src/cli/commands/list.ts`
9. [ ] Update `src/infrastructure/web/index.html`
10. [ ] Update `src/infrastructure/web/components/InfoPanel.tsx`
11. [ ] Update `README.md`
12. [ ] Update all docs files
13. [ ] Update `.gitignore` (`.stlgenerator` → `.3mfgen`)
