# Plan 003: React Preview UI - PRD

## Glossary

| Term | Definition |
|------|------------|
| **Edge Lines** | Wireframe overlay showing mesh edges for better shape perception |
| **Clipping Plane** | A Three.js plane that cuts through geometry to show cross-sections |
| **Three.js Context** | React context providing access to scene, camera, and renderer |
| **Viewer State** | Centralized React state for all viewer settings (wireframe, cross-section, etc.) |

## User Stories

### Cross-Section Fix

**US-025: Working cross-section toggle**
> As a user, I want the cross-section to immediately show/hide when I click the button so that I can inspect internal geometry.

Acceptance Criteria:
- Clicking "Cross Section" button immediately clips the model
- Toggling off immediately restores the full model
- No need to reload the model for changes to take effect

**US-026: Responsive cross-section slider**
> As a user, I want the cross-section position to update in real-time as I drag the slider so that I can precisely locate features.

Acceptance Criteria:
- Slider movement immediately updates the clipping plane
- Smooth visual updates without flicker
- Position percentage displayed accurately

**US-027: Axis selection updates immediately**
> As a user, I want to switch between X, Y, Z axes and see the cross-section update instantly.

Acceptance Criteria:
- Clicking axis buttons immediately changes clipping direction
- Slider position is preserved when switching axes
- Visual feedback shows which axis is active

### Improved Rendering

**US-028: Visible edges on solid shapes**
> As a user, I want to see the edges of my model so that I can distinguish faces on simple shapes like cubes.

Acceptance Criteria:
- Edges are rendered as thin dark lines overlaid on the model
- Edge visibility can be toggled on/off
- Edges work correctly with cross-section (clipped edges shown)

**US-029: Better lighting for depth perception**
> As a user, I want lighting that shows the 3D form of my model clearly so that I can judge its shape.

Acceptance Criteria:
- Multiple light sources from different angles
- Subtle shadows or ambient occlusion effect
- No harsh overexposed areas
- All faces of a cube are distinguishable

### UI Components

**US-030: Toolbar with tool buttons**
> As a user, I want a clear toolbar showing available tools so that I can quickly access features.

Acceptance Criteria:
- Buttons for: Reset View, Wireframe, Edges, Cross Section
- Active state clearly indicated (highlighted button)
- Hover states for better feedback

**US-031: Collapsible cross-section panel**
> As a user, I want the cross-section controls to appear only when needed so that the UI stays clean.

Acceptance Criteria:
- Panel appears when cross-section is enabled
- Panel contains axis buttons and position slider
- Panel has smooth show/hide animation
