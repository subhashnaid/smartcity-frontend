import React, { useId } from 'react';

export interface WaterTankVisualizationProps {
  level: number;
  criticalThreshold?: number;
  lowThreshold?: number;
  status?: string;
  id?: string;
  className?: string;
  capacity?: number;
  currentVolume?: number;
}

export const WaterTankVisualization: React.FC<WaterTankVisualizationProps> = ({
  level,
  criticalThreshold = 20,
  lowThreshold = 40,
  status = 'Online',
  id: propId,
  className = '',
}) => {
  const reactId = useId().replace(/:/g, '');
  const uniqueId = propId || reactId;

  // Clamped fill percentage between 0 and 100
  const clampedLevel = Math.min(100, Math.max(0, level));

  // Overhead Water Tank Coordinates in 975 x 1024 coordinate system:
  // Top datum (100% capacity): y = 246
  // Floor datum (0% capacity): y = 548
  // Active fluid range: 302px
  const TOP_Y = 246;
  const BOTTOM_Y = 548;
  const ACTIVE_H = BOTTOM_Y - TOP_Y; // 302px

  const waterY = clampedLevel === 0 ? BOTTOM_Y : Math.max(TOP_Y, BOTTOM_Y - (clampedLevel / 100) * ACTIVE_H);
  const fillH = Math.max(0, BOTTOM_Y - waterY);

  // Status and fill level color palette
  let waterGrad = {
    top: '#38BDF8',
    mid: '#08B7C2',
    bottom: '#0E7390',
    deep: '#0C4A6E',
    waveBack: '#0E7390',
    waveMid: '#0891B2',
    waveFront: '#08B7C2',
    waveCrest: '#FFFFFF',
    opMain: 0.78,
  };

  if (clampedLevel <= criticalThreshold) {
    waterGrad = {
      top: '#FCA5A5',
      mid: '#F87171',
      bottom: '#FB7185',
      deep: '#E11D48',
      waveBack: '#F87171',
      waveMid: '#FB7185',
      waveFront: '#FCA5A5',
      waveCrest: '#FEF2F2',
      opMain: 0.85,
    };
  } else if (clampedLevel <= lowThreshold) {
    waterGrad = {
      top: '#FDBA74',
      mid: '#F97316',
      bottom: '#EA580C',
      deep: '#9A3412',
      waveBack: '#C2410C',
      waveMid: '#EA580C',
      waveFront: '#F97316',
      waveCrest: '#FFFFFF',
      opMain: 0.85,
    };
  }

  // Scoped unique SVG element IDs
  const winClipId = `winClip_${uniqueId}`;
  const wGradId = `wGrad_${uniqueId}`;
  const emptyIntId = `emptyInt_${uniqueId}`;
  const backWallGradId = `backWallGrad_${uniqueId}`;
  const ceilingShadowGradId = `ceilShadow_${uniqueId}`;
  const floorBasinGradId = `floorBasin_${uniqueId}`;
  const glassGlareId = `glassGlare_${uniqueId}`;

  return (
    <div className={`relative w-full aspect-[975/1024] select-none flex items-center justify-center ${className}`}>
      <style>{`
        @keyframes tankWaveMoveBack_${uniqueId} {
          0% { transform: translateX(0); }
          100% { transform: translateX(-240px); }
        }
        @keyframes tankWaveMoveMid_${uniqueId} {
          0% { transform: translateX(-120px); }
          100% { transform: translateX(-360px); }
        }
        @keyframes tankWaveMoveFront_${uniqueId} {
          0% { transform: translateX(-240px); }
          100% { transform: translateX(0); }
        }
      `}</style>

      <svg
        viewBox="0 0 975 1024"
        className="w-full h-full overflow-visible drop-shadow-sm"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Inner Tank Window Rounded Rect Clip Path */}
          <clipPath id={winClipId}>
            <rect x="236" y="238" width="502" height="312" rx="22" />
          </clipPath>

          {/* Water Fluid Depth Gradient (Translucent Liquid) */}
          <linearGradient id={wGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={waterGrad.top} stopOpacity={waterGrad.opMain * 0.88} />
            <stop offset="25%" stopColor={waterGrad.mid} stopOpacity={waterGrad.opMain * 0.85} />
            <stop offset="65%" stopColor={waterGrad.bottom} stopOpacity={waterGrad.opMain * 0.92} />
            <stop offset="100%" stopColor={waterGrad.deep} stopOpacity={waterGrad.opMain * 0.95} />
          </linearGradient>

          {/* 3D Cylindrical Chamber Back Wall (Curved depth gradient) */}
          <linearGradient id={backWallGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0E7390" stopOpacity="0.55" />
            <stop offset="20%" stopColor="#08B7C2" stopOpacity="0.38" />
            <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.25" />
            <stop offset="80%" stopColor="#08B7C2" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#0E7390" stopOpacity="0.55" />
          </linearGradient>

          {/* Top Ceiling & Bottom Depth Shadow */}
          <linearGradient id={ceilingShadowGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#083344" stopOpacity="0.30" />
            <stop offset="16%" stopColor="#0E7390" stopOpacity="0.12" />
            <stop offset="50%" stopColor="#0E7390" stopOpacity="0.0" />
            <stop offset="84%" stopColor="#0E7390" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#083344" stopOpacity="0.45" />
          </linearGradient>

          {/* Curved Floor Basin Plate */}
          <linearGradient id={floorBasinGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#082b36" stopOpacity="0.80" />
            <stop offset="50%" stopColor="#0E7390" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#082b36" stopOpacity="0.80" />
          </linearGradient>

          {/* Specular Curved Glass Glare Reflections */}
          <linearGradient id={glassGlareId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.25" />
            <stop offset="12%" stopColor="#FFFFFF" stopOpacity="0.45" />
            <stop offset="25%" stopColor="#FFFFFF" stopOpacity="0.0" />
            <stop offset="75%" stopColor="#FFFFFF" stopOpacity="0.0" />
            <stop offset="88%" stopColor="#FFFFFF" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.15" />
          </linearGradient>
        </defs>

        {/* ── 1. 3D CYLINDRICAL INNER TANK CHAMBER (Frosted Translucent Glass Chamber) ── */}
        <g clipPath={`url(#${winClipId})`}>
          {/* Frosted Translucent Ambient Base Layer (adapts to light/dark backgrounds) */}
          <rect
            x="236"
            y="238"
            width="502"
            height="312"
            className="fill-[#E0F2FE]/75 dark:fill-[#082b36]/80"
          />

          {/* Cylindrical back wall curved shading */}
          <rect x="236" y="238" width="502" height="312" fill={`url(#${backWallGradId})`} />
          <rect x="236" y="238" width="502" height="312" fill={`url(#${ceilingShadowGradId})`} />

          {/* Curved floor basin plate */}
          <path
            d="M 236 525 Q 487 550, 738 525 L 738 550 L 236 550 Z"
            fill={`url(#${floorBasinGradId})`}
          />

          {/* 3D Perspective Curved Internal Structural Ribs */}
          <g>
            {/* Rib 1 (75% mark) */}
            <path d="M 238 316 Q 487 328, 736 316" stroke="#0E7390" strokeWidth="2.4" fill="none" opacity="0.45" />
            <path d="M 238 315 Q 487 327, 736 315" stroke="#FFFFFF" strokeWidth="1.4" fill="none" opacity="0.60" />

            {/* Rib 2 (50% mark) */}
            <path d="M 238 393 Q 487 406, 736 393" stroke="#0E7390" strokeWidth="2.4" fill="none" opacity="0.45" />
            <path d="M 238 392 Q 487 405, 736 392" stroke="#FFFFFF" strokeWidth="1.4" fill="none" opacity="0.60" />

            {/* Rib 3 (25% mark) */}
            <path d="M 238 471 Q 487 485, 736 471" stroke="#0E7390" strokeWidth="2.4" fill="none" opacity="0.45" />
            <path d="M 238 470 Q 487 484, 736 470" stroke="#FFFFFF" strokeWidth="1.4" fill="none" opacity="0.60" />
          </g>
        </g>

        {/* ── 2. DYNAMIC LIQUID WATER BODY WITH LAYERED ROLLING WAVES ── */}
        {clampedLevel > 0 && (
          <g clipPath={`url(#${winClipId})`}>
            {/* Solid Liquid Body */}
            <rect x="230" y={waterY} width="514" height={fillH + 20} fill={`url(#${wGradId})`} />

            {/* Wave Layer 1: Deep Back Wave */}
            <g style={{ animation: `tankWaveMoveBack_${uniqueId} 4s linear infinite` }}>
              <path
                d={`
                  M -240 ${waterY}
                  Q -180 ${waterY + 12}, -120 ${waterY}
                  T 0 ${waterY}
                  T 120 ${waterY}
                  T 240 ${waterY}
                  T 360 ${waterY}
                  T 480 ${waterY}
                  T 600 ${waterY}
                  T 720 ${waterY}
                  T 840 ${waterY}
                  T 960 ${waterY}
                  L 960 ${waterY + 45} L -240 ${waterY + 45} Z
                `}
                fill={waterGrad.waveBack}
                opacity="0.55"
              />
            </g>

            {/* Wave Layer 2: Mid Dynamic Fluid Wave */}
            <g style={{ animation: `tankWaveMoveMid_${uniqueId} 3.2s linear infinite` }}>
              <path
                d={`
                  M -240 ${waterY}
                  Q -180 ${waterY + 4}, -120 ${waterY - 6}
                  T 0 ${waterY}
                  T 120 ${waterY + 6}
                  T 240 ${waterY}
                  T 360 ${waterY - 6}
                  T 480 ${waterY}
                  T 600 ${waterY + 6}
                  T 720 ${waterY}
                  T 840 ${waterY - 6}
                  T 960 ${waterY}
                  L 960 ${waterY + 50} L -240 ${waterY + 50} Z
                `}
                fill={waterGrad.waveMid}
                opacity="0.65"
              />
            </g>

            {/* Wave Layer 3: Front Wave with Glossy Crest */}
            <g style={{ animation: `tankWaveMoveFront_${uniqueId} 2.4s linear infinite` }}>
              <path
                d={`
                  M -240 ${waterY}
                  Q -180 ${waterY - 10}, -120 ${waterY}
                  T 0 ${waterY}
                  T 120 ${waterY}
                  T 240 ${waterY}
                  T 360 ${waterY}
                  T 480 ${waterY}
                  T 600 ${waterY}
                  T 720 ${waterY}
                  T 840 ${waterY}
                  T 960 ${waterY}
                  L 960 ${waterY + 55} L -240 ${waterY + 55} Z
                `}
                fill={waterGrad.waveFront}
                opacity="0.78"
              />

              {/* Shimmering Crisp White Wave Crest Line */}
              <path
                d={`
                  M -240 ${waterY}
                  Q -180 ${waterY - 10}, -120 ${waterY}
                  T 0 ${waterY}
                  T 120 ${waterY}
                  T 240 ${waterY}
                  T 360 ${waterY}
                  T 480 ${waterY}
                  T 600 ${waterY}
                  T 720 ${waterY}
                  T 840 ${waterY}
                  T 960 ${waterY}
                `}
                fill="none"
                stroke={waterGrad.waveCrest}
                strokeWidth="4.5"
                strokeLinecap="round"
                opacity="0.95"
                style={{ filter: 'drop-shadow(0 0 4px #FFFFFF)' }}
              />
            </g>
          </g>
        )}

        {/* ── 3. CURVED GLASS SPECULAR HIGHLIGHT GLARE & FRAME BEZEL ── */}
        <g clipPath={`url(#${winClipId})`} opacity="0.60">
          <rect x="236" y="238" width="502" height="312" fill={`url(#${glassGlareId})`} />
        </g>

        {/* Transparent Acrylic Window Perimeter Bezel */}
        <rect
          x="236"
          y="238"
          width="502"
          height="312"
          rx="22"
          stroke="#0E7390"
          strokeWidth="2.5"
          fill="none"
          opacity="0.30"
        />
        <rect
          x="237.5"
          y="239.5"
          width="499"
          height="309"
          rx="21"
          stroke="#FFFFFF"
          strokeWidth="1.2"
          fill="none"
          opacity="0.45"
        />

        {/* ── 4. REALISTIC OVERHEAD TANK FRAME WITH STEEL STAND & PIPE OVERLAY ── */}
        <image
          href="/system-icons/water_tank_frame.png"
          x="0"
          y="0"
          width="975"
          height="1024"
        />
      </svg>
    </div>
  );
};

export default WaterTankVisualization;
