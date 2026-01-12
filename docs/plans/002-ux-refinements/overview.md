# Plan 002: UX Refinements

## Summary

This plan refines the CLI user experience with three improvements:

1. **Random Port by Default** - Use a randomly generated available port instead of hardcoded port 3000
2. **Simpler Default Spec** - Generate a simple box primitive by default for new models (easier starting point)
3. **Unified Generate + Preview** - Add `--preview` flag to `generate` command to combine generation and preview in watch mode

## Goals

1. **Avoid Port Conflicts** - Port 3000 is commonly used by other development tools; using a random available port prevents conflicts
2. **Lower Barrier to Entry** - A simple box is easier to understand than a parametric rounded-box for first-time users
3. **Streamlined Workflow** - Users can iterate on models with a single command (`stlgen generate <id> --preview`) instead of running two commands

## Non-Goals

- Changing the underlying preview server architecture
- Adding new primitives or features
- Modifying the spec schema
