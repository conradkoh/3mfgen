# Plan 003: React Preview UI

## Summary

Refactor the preview viewer from inline JavaScript to a proper React application. This enables:

1. **Better State Management** - React's reactivity system for UI state (cross-section, wireframe, etc.)
2. **Fixed Cross-Section Tool** - Properly reactive clipping plane that responds to state changes
3. **Improved Lighting & Rendering** - Better edge visibility with edge highlighting and improved lighting setup
4. **Component-Based Architecture** - Reusable UI components for toolbar, panels, and controls

## Goals

1. **Fix Cross-Section Bug** - The clipping plane doesn't update properly when toggling or adjusting the slider
2. **Improve Edge Visibility** - Add edge highlighting so cube faces are distinguishable
3. **Better Lighting** - Multi-point lighting setup for better depth perception
4. **React Components** - Modular components for Toolbar, CrossSectionPanel, and InfoPanel
5. **Proper State Flow** - React state drives Three.js scene updates via effects

## Non-Goals

- Adding new 3D features (measurements, annotations)
- Changing the server architecture
- Supporting multiple models simultaneously
- Adding undo/redo functionality
