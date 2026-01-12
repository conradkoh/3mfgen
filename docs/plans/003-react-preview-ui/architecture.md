# Plan 003: React Preview UI - Architecture

## Changes Overview

| Change | Type | Description |
|--------|------|-------------|
| React app structure | New | Component-based UI with proper state management |
| Three.js integration | Modified | Scene managed via React refs and effects |
| Edge rendering | New | EdgesGeometry overlay for visible edges |
| Improved lighting | Modified | Three-point lighting with hemisphere light |
| Cross-section fix | Modified | Reactive clipping plane controlled by React state |

## New Components

### React Components (`src/infrastructure/web/components/`)

```
src/infrastructure/web/
├── App.tsx                 # Root component with state
├── components/
│   ├── Viewer.tsx          # Three.js canvas wrapper
│   ├── Toolbar.tsx         # Tool buttons
│   ├── CrossSectionPanel.tsx # Axis + slider controls
│   └── InfoPanel.tsx       # Model info display
├── hooks/
│   ├── useThreeScene.ts    # Scene, camera, renderer setup
│   ├── useModelLoader.ts   # GLB loading with cleanup
│   └── useWebSocket.ts     # Live reload connection
└── styles/
    └── preview.css         # Component styles
```

### Component Hierarchy

```
<App>
  ├── <Toolbar>
  │   ├── Reset View button
  │   ├── Wireframe toggle
  │   ├── Edges toggle
  │   └── Cross Section toggle
  ├── <CrossSectionPanel> (conditional)
  │   ├── Axis buttons (X, Y, Z)
  │   └── Position slider
  ├── <Viewer>
  │   └── Three.js canvas (ref)
  └── <InfoPanel>
      └── Model size info
```

## Modified Components

### `src/infrastructure/services/bun-preview-service.ts`

**Change**: Serve React app instead of inline HTML/JS.

The service will serve:
- `/` → `index.html` (React app shell)
- `/app.js` → Bundled React app
- `/styles.css` → Styles
- `/models/*.glb` → Model files
- `/ws` → WebSocket endpoint

## New Contracts

### Viewer State

```typescript
interface ViewerState {
  // Model
  modelId: string | null;
  modelBounds: BoundingBox | null;
  
  // Display modes
  wireframe: boolean;
  showEdges: boolean;
  
  // Cross-section
  crossSection: {
    enabled: boolean;
    axis: 'x' | 'y' | 'z';
    position: number; // 0-100 percentage
  };
}

interface ViewerActions {
  setWireframe: (enabled: boolean) => void;
  setShowEdges: (enabled: boolean) => void;
  setCrossSection: (settings: Partial<ViewerState['crossSection']>) => void;
  resetView: () => void;
}
```

### Three.js Scene Setup

```typescript
interface SceneSetup {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  clipPlane: THREE.Plane;
}

// Lighting configuration
interface LightingSetup {
  ambient: THREE.AmbientLight;
  hemisphere: THREE.HemisphereLight;
  keyLight: THREE.DirectionalLight;
  fillLight: THREE.DirectionalLight;
  backLight: THREE.DirectionalLight;
}
```

### Edge Rendering

```typescript
// Edge geometry is created from mesh geometry
function createEdges(mesh: THREE.Mesh): THREE.LineSegments {
  const edges = new THREE.EdgesGeometry(mesh.geometry, 15); // 15° threshold
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color: 0x000000, linewidth: 1 })
  );
  return line;
}
```

## Implementation Details

### Cross-Section Fix

The bug occurs because:
1. `clippingPlanes` is set on material creation, not updated reactively
2. The clipping plane constant uses bounds before model centering

**Fix**: Use React effect to update material whenever cross-section state changes.

```typescript
// In Viewer component
useEffect(() => {
  if (!modelRef.current) return;
  
  // Update clipping plane position
  const { axis, position, enabled } = crossSection;
  updateClipPlane(clipPlane, axis, position, modelBounds);
  
  // Update all mesh materials
  modelRef.current.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.material.clippingPlanes = enabled ? [clipPlane] : [];
      child.material.needsUpdate = true;
    }
  });
}, [crossSection.enabled, crossSection.axis, crossSection.position]);
```

### Improved Lighting Setup

```typescript
function setupLighting(scene: THREE.Scene): LightingSetup {
  // Soft ambient fill
  const ambient = new THREE.AmbientLight(0xffffff, 0.4);
  
  // Sky/ground gradient
  const hemisphere = new THREE.HemisphereLight(0xffffff, 0x444444, 0.4);
  
  // Key light (main)
  const keyLight = new THREE.DirectionalLight(0xffffff, 0.8);
  keyLight.position.set(50, 100, 50);
  
  // Fill light (soften shadows)
  const fillLight = new THREE.DirectionalLight(0xffffff, 0.3);
  fillLight.position.set(-50, 50, -50);
  
  // Back light (edge definition)
  const backLight = new THREE.DirectionalLight(0xffffff, 0.2);
  backLight.position.set(0, -50, -100);
  
  scene.add(ambient, hemisphere, keyLight, fillLight, backLight);
  
  return { ambient, hemisphere, keyLight, fillLight, backLight };
}
```

### Edge Rendering

```typescript
function addEdgesToModel(model: THREE.Group, showEdges: boolean) {
  model.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      // Remove existing edges
      const existingEdges = child.children.find(c => c.name === 'edges');
      if (existingEdges) child.remove(existingEdges);
      
      if (showEdges) {
        const edges = new THREE.EdgesGeometry(child.geometry, 15);
        const edgeLines = new THREE.LineSegments(
          edges,
          new THREE.LineBasicMaterial({ 
            color: 0x000000,
            transparent: true,
            opacity: 0.5
          })
        );
        edgeLines.name = 'edges';
        child.add(edgeLines);
      }
    }
  });
}
```

## Implementation Sequence

1. **Create React app structure**
   - Set up components folder
   - Create App.tsx with state management
   - Create component shells (Toolbar, Viewer, etc.)

2. **Implement Three.js hook**
   - useThreeScene hook for scene setup
   - Improved lighting configuration
   - Clipping plane initialization

3. **Implement Viewer component**
   - Canvas mounting
   - Model loading
   - Effect-based state synchronization

4. **Implement UI components**
   - Toolbar with toggle buttons
   - CrossSectionPanel with axis/slider
   - InfoPanel with model info

5. **Integrate with server**
   - Update bun-preview-service to serve React app
   - Bundle React app with Bun

6. **Test and polish**
   - Verify cross-section works
   - Verify edge rendering
   - Test live reload
