import React, { useRef, useEffect } from 'react';
import type { Box3, Vector3 } from 'three';
import { useThreeScene, useModelLoader } from '../hooks';

interface ViewerProps {
  modelId: string | null;
  wireframe: boolean;
  showEdges: boolean;
  crossSection: {
    enabled: boolean;
    axis: 'x' | 'y' | 'z';
    position: number;
  };
  onModelLoaded: (bounds: Box3, size: Vector3) => void;
  onResetViewRef: React.MutableRefObject<(() => void) | null>;
}

export function Viewer({
  modelId,
  wireframe,
  showEdges,
  crossSection,
  onModelLoaded,
  onResetViewRef,
}: ViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const boundsRef = useRef<Box3 | null>(null);
  
  const { sceneRef, resetView } = useThreeScene(containerRef);
  const { loadModel, updateMaterial, updateEdges, updateClipPlane } = useModelLoader(sceneRef);

  // Expose resetView to parent
  useEffect(() => {
    onResetViewRef.current = () => resetView(boundsRef.current);
  }, [resetView, onResetViewRef]);

  // Load model when modelId changes
  useEffect(() => {
    if (!modelId) return;

    loadModel(modelId).then((info) => {
      if (info) {
        boundsRef.current = info.bounds;
        onModelLoaded(info.bounds, info.size);
        resetView(info.bounds);
      }
    }).catch(console.error);
  }, [modelId, loadModel, onModelLoaded, resetView]);

  // Update wireframe mode
  useEffect(() => {
    updateMaterial({ wireframe });
  }, [wireframe, updateMaterial]);

  // Update clipping
  useEffect(() => {
    updateMaterial({ clippingEnabled: crossSection.enabled });
  }, [crossSection.enabled, updateMaterial]);

  // Update clip plane position
  useEffect(() => {
    if (crossSection.enabled) {
      updateClipPlane(crossSection.axis, crossSection.position, boundsRef.current);
    }
  }, [crossSection.enabled, crossSection.axis, crossSection.position, updateClipPlane]);

  // Update edges
  useEffect(() => {
    updateEdges(showEdges, crossSection.enabled);
  }, [showEdges, crossSection.enabled, updateEdges]);

  // Re-update edges when clip plane changes (to update their clipping)
  useEffect(() => {
    if (showEdges && crossSection.enabled) {
      updateEdges(showEdges, crossSection.enabled);
    }
  }, [showEdges, crossSection.enabled, crossSection.axis, crossSection.position, updateEdges]);

  return (
    <div 
      ref={containerRef} 
      className="viewer-canvas"
    />
  );
}
