# Plan 004: Rename Project to 3mfgen

## Summary

Rename the project from "STL Generator" to "3MF Gen" (or "3mfgen") to accurately reflect that 3MF is now the primary export format. The CLI command will change from `stlgen` to `3mfgen`.

## Goals

1. **Accurate Naming** - Reflect that 3MF is the primary export format
2. **Consistent Branding** - Update all references across code, docs, and user-facing strings
3. **Updated Data Directory** - Change `.stlgenerator/` to `.3mfgen/`
4. **Preserve Functionality** - No functional changes, purely renaming

## Non-Goals

- Adding new features
- Changing export format priorities
- Breaking changes to spec.json schema
- Migration tooling for existing `.stlgenerator/` directories
