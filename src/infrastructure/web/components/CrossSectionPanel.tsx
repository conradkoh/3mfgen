import React from 'react';

type Axis = 'x' | 'y' | 'z';

interface CrossSectionPanelProps {
  visible: boolean;
  axis: Axis;
  position: number;
  onAxisChange: (axis: Axis) => void;
  onPositionChange: (position: number) => void;
}

export function CrossSectionPanel({
  visible,
  axis,
  position,
  onAxisChange,
  onPositionChange,
}: CrossSectionPanelProps) {
  return (
    <div className={`cross-section-panel ${visible ? 'visible' : ''}`}>
      <div className="panel-title">Cross Section</div>
      
      <div className="axis-buttons">
        {(['x', 'y', 'z'] as Axis[]).map((a) => (
          <button
            key={a}
            className={`axis-btn ${axis === a ? 'active' : ''}`}
            onClick={() => onAxisChange(a)}
          >
            {a.toUpperCase()}
          </button>
        ))}
      </div>
      
      <div className="slider-container">
        <div className="slider-label">
          <span>Position</span>
          <span className="slider-value">{position}%</span>
        </div>
        <input
          type="range"
          className="position-slider"
          min={0}
          max={100}
          value={position}
          onChange={(e) => onPositionChange(parseInt((e.target as HTMLInputElement).value, 10))}
        />
      </div>
    </div>
  );
}
