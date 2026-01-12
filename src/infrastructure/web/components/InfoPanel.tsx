import React from 'react';
import type { Vector3 } from 'three';

interface InfoPanelProps {
  modelId: string | null;
  size: Vector3 | null;
  loading: boolean;
}

export function InfoPanel({ modelId, size, loading }: InfoPanelProps) {
  if (loading) {
    return (
      <div className="info-panel">
        Loading model...
      </div>
    );
  }

  if (!modelId) {
    return (
      <div className="info-panel">
        No model loaded. Run: <code>stlgen generate &lt;id&gt; --preview</code>
      </div>
    );
  }

  return (
    <div className="info-panel">
      <span className="model-name">{modelId}</span>
      {size && (
        <span className="model-size">
          {size.x.toFixed(1)} × {size.y.toFixed(1)} × {size.z.toFixed(1)} mm
        </span>
      )}
    </div>
  );
}
