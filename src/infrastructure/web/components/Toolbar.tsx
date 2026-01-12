import React from 'react';

interface ToolbarProps {
  wireframe: boolean;
  showEdges: boolean;
  crossSectionEnabled: boolean;
  onToggleWireframe: () => void;
  onToggleEdges: () => void;
  onToggleCrossSection: () => void;
  onResetView: () => void;
}

export function Toolbar({
  wireframe,
  showEdges,
  crossSectionEnabled,
  onToggleWireframe,
  onToggleEdges,
  onToggleCrossSection,
  onResetView,
}: ToolbarProps) {
  return (
    <div className="toolbar">
      <button 
        className="toolbar-btn" 
        onClick={onResetView}
        title="Reset camera view"
      >
        Reset View
      </button>
      
      <button
        className={`toolbar-btn ${wireframe ? 'active' : ''}`}
        onClick={onToggleWireframe}
        title="Toggle wireframe mode"
      >
        Wireframe
      </button>
      
      <button
        className={`toolbar-btn ${showEdges ? 'active' : ''}`}
        onClick={onToggleEdges}
        title="Toggle edge lines"
      >
        Edges
      </button>
      
      <button
        className={`toolbar-btn ${crossSectionEnabled ? 'active' : ''}`}
        onClick={onToggleCrossSection}
        title="Toggle cross-section view"
      >
        Cross Section
      </button>
    </div>
  );
}
