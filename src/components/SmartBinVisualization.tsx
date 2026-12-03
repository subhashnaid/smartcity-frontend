import React, { useId } from 'react';

export interface SmartBinVisualizationProps {
  level: number;
  status?: string;
  fillColor?: string;
  id?: string;
  className?: string;
}

export const SmartBinVisualization: React.FC<SmartBinVisualizationProps> = ({
  level,
  fillColor: propColor,
  id: propId,
  className = '',
}) => {
  const reactId = useId().replace(/:/g, '');
  const uniqueId = propId || reactId;

  // Clamped fill percentage between 0 and 100
  const clampedLevel = Math.min(100, Math.max(0, level));

  // Full Silhouette Geometry for complete bin edge-to-edge fill:
  // Bin Top Under-Lid Rim (100% full capacity): y = 96
  // Bin Bottom Base Datum (0% empty capacity): y = 313
  // Active internal cavity height: 313 - 96 = 217px
  const TOP_Y = 96;
  const BOTTOM_Y = 313;
  const ACTIVE_H = BOTTOM_Y - TOP_Y; // 217px

  const fillH = clampedLevel === 0 ? 0 : (clampedLevel / 100) * ACTIVE_H;
  const fillY = BOTTOM_Y - fillH;

  // Rich Dark Green theme matching the wheelie bin
  const activeFillColor = propColor || '#166534';

  const fullBinClipId = `fullBinClip_${uniqueId}`;

  return (
    <div className={`relative w-full aspect-[212/356] max-h-[88px] select-none flex items-center justify-center ${className}`}>
      <svg
        viewBox="0 0 212 356"
        className="w-full h-full overflow-visible drop-shadow-[0_4px_10px_rgba(22,101,52,0.20)]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Full edge-to-edge silhouette polygon of the bin body */}
          <clipPath id={fullBinClipId}>
            <polygon points="10,96 10,313 176,313 176,265 176,235 177,180 180,164 180,129 183,96" />
          </clipPath>
        </defs>

        {/* ── 1. BASE CLEAN TRANSPARENT DUSTBIN (Pure clean dustbin with no smudges, no ground rings) ── */}
        <image
          href="/system-icons/smart_bin_transparent_base.png"
          x="0"
          y="0"
          width="212"
          height="356"
        />

        {/* ── 2. DYNAMIC FULL EDGE-TO-EDGE DARK GREEN FILL LEVEL (When level > 0) ── */}
        {clampedLevel > 0 && (
          <g clipPath={`url(#${fullBinClipId})`}>
            {/* Complete edge-to-edge translucent dark green fill volume */}
            <rect
              x="0"
              y={fillY}
              width="212"
              height={fillH + 15}
              fill={activeFillColor}
              opacity="0.75"
              style={{ mixBlendMode: 'multiply' }}
            />

            {/* Glowing Surface Crest Line extending cleanly across the full bin width */}
            <line
              x1="0"
              y1={fillY}
              x2="212"
              y2={fillY}
              stroke="#FFFFFF"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.9"
              style={{ filter: `drop-shadow(0 0 2px ${activeFillColor})` }}
            />
          </g>
        )}

        {/* ── 3. WHITE RECYCLE DESIGN OVERLAY (Always crisp & bright on front of filled bin) ── */}
        {clampedLevel > 0 && (
          <image
            href="/system-icons/smart_bin_recycle_logo.png"
            x="0"
            y="0"
            width="212"
            height="356"
            opacity="0.98"
          />
        )}
      </svg>
    </div>
  );
};

export default SmartBinVisualization;
