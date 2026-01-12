import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { Box3, Vector3 } from 'three';
import { Toolbar, CrossSectionPanel, InfoPanel, Viewer } from './components';
import { useWebSocket } from './hooks';

type Axis = 'x' | 'y' | 'z';

interface CrossSectionState {
  enabled: boolean;
  axis: Axis;
  position: number;
}

export function App() {
  // Model state
  const [modelId, setModelId] = useState<string | null>(null);
  const [modelSize, setModelSize] = useState<Vector3 | null>(null);
  const [loading, setLoading] = useState(true);

  // Display state
  const [wireframe, setWireframe] = useState(false);
  const [showEdges, setShowEdges] = useState(true); // Edges on by default
  const [crossSection, setCrossSection] = useState<CrossSectionState>({
    enabled: false,
    axis: 'x',
    position: 50,
  });

  // Ref for reset view function
  const resetViewRef = useRef<(() => void) | null>(null);

  // Fetch initial model
  useEffect(() => {
    fetch('/api/model')
      .then((res) => res.json())
      .then((data: { modelId?: string }) => {
        if (data.modelId) {
          setModelId(data.modelId);
        }
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, []);

  // WebSocket for live reload
  const handleModelUpdate = useCallback((id: string) => {
    // Force reload by clearing and setting
    setModelId(null);
    setTimeout(() => setModelId(id), 50);
  }, []);

  const handleModelLoaded = useCallback((id: string) => {
    setModelId(id);
  }, []);

  useWebSocket({
    onModelUpdate: handleModelUpdate,
    onModelLoaded: handleModelLoaded,
  });

  // Callbacks
  const handleModelLoadComplete = useCallback((_bounds: Box3, size: Vector3) => {
    setModelSize(size);
    setLoading(false);
  }, []);

  const handleResetView = useCallback(() => {
    resetViewRef.current?.();
  }, []);

  const handleToggleWireframe = useCallback(() => {
    setWireframe((prev) => !prev);
  }, []);

  const handleToggleEdges = useCallback(() => {
    setShowEdges((prev) => !prev);
  }, []);

  const handleToggleCrossSection = useCallback(() => {
    setCrossSection((prev) => ({ ...prev, enabled: !prev.enabled }));
  }, []);

  const handleAxisChange = useCallback((axis: Axis) => {
    setCrossSection((prev) => ({ ...prev, axis }));
  }, []);

  const handlePositionChange = useCallback((position: number) => {
    setCrossSection((prev) => ({ ...prev, position }));
  }, []);

  return (
    <div className="viewer-container">
      <Toolbar
        wireframe={wireframe}
        showEdges={showEdges}
        crossSectionEnabled={crossSection.enabled}
        onToggleWireframe={handleToggleWireframe}
        onToggleEdges={handleToggleEdges}
        onToggleCrossSection={handleToggleCrossSection}
        onResetView={handleResetView}
      />

      <CrossSectionPanel
        visible={crossSection.enabled}
        axis={crossSection.axis}
        position={crossSection.position}
        onAxisChange={handleAxisChange}
        onPositionChange={handlePositionChange}
      />

      <Viewer
        modelId={modelId}
        wireframe={wireframe}
        showEdges={showEdges}
        crossSection={crossSection}
        onModelLoaded={handleModelLoadComplete}
        onResetViewRef={resetViewRef}
      />

      <InfoPanel
        modelId={modelId}
        size={modelSize}
        loading={loading}
      />

      <div className="hints-panel">
        <kbd>LMB</kbd> Rotate
        <kbd>RMB</kbd> Pan
        <kbd>Scroll</kbd> Zoom
      </div>
    </div>
  );
}
