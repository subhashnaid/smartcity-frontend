import React, { useId } from 'react';

interface DrainagePipeVisualizationProps {
  level: number;
  criticalThreshold?: number;
  status?: string;
  id?: string;
  className?: string;
  drainHeight?: number;
  sensorStatus?: 'online' | 'disconnected' | 'unknown' | string;
}

export const DrainagePipeVisualization: React.FC<DrainagePipeVisualizationProps> = ({
  level,
  criticalThreshold = 80,
  status,
  id: propId,
  className = '',
  drainHeight = 50,
  sensorStatus = 'online',
}) => {
  const reactId = useId().replace(/:/g, '');
  const uniqueId = propId || reactId;
  const isOnline = sensorStatus === 'online';

  // Clamped fill percentage between 0 and 100
  const clampedLevel = Math.min(100, Math.max(0, level));

  const isCritical = clampedLevel >= criticalThreshold || status === 'critical';
  const isWarning = !isCritical && (clampedLevel >= 65 || status === 'high');

  // Engineering Dimensions in 220 x 230 coordinate system:
  // Floor (0cm datum): y = 190
  // Top 100% capacity crown: y = 76
  // Active fluid range: 114px
  const INVERT_Y = 190;
  const TOP_CROWN_Y = 76;
  const ACTIVE_HEIGHT = INVERT_Y - TOP_CROWN_Y; // 114px

  // Dynamic water surface Y elevation
  const waterY = Math.max(TOP_CROWN_Y, INVERT_Y - (clampedLevel / 100) * ACTIVE_HEIGHT);

  // Depth ruler values
  const maxLabel = Math.round(drainHeight);
  const midLabel = Math.round(drainHeight / 2);

  // Theme colors
  let waterGradStops = {
    top: '#38BDF8',
    mid: '#08B7C2',
    deep: '#0284C7',
    bottom: '#0369A1',
    waveBack: '#08B7C2',
    waveFront: '#38BDF8',
    waveCrest: '#FFFFFF',
    bubbleStroke: '#38BDF8',
    sonarColor: '#00FF66',
  };

  if (isCritical) {
    waterGradStops = {
      top: '#FCA5A5',
      mid: '#F87171',
      deep: '#FB7185',
      bottom: '#E11D48',
      waveBack: '#F87171',
      waveFront: '#FCA5A5',
      waveCrest: '#FEF2F2',
      bubbleStroke: '#F87171',
      sonarColor: '#FB7185',
    };
  } else if (isWarning) {
    waterGradStops = {
      top: '#F59E0B',
      mid: '#D97706',
      deep: '#92400E',
      bottom: '#451a03',
      waveBack: '#D97706',
      waveFront: '#F59E0B',
      waveCrest: '#FEF3C7',
      bubbleStroke: '#F59E0B',
      sonarColor: '#F59E0B',
    };
  }

  const clipId = `basin-clip-${uniqueId}`;
  const gradId = `basin-water-grad-${uniqueId}`;
  const wallGradId = `basin-wall-grad-${uniqueId}`;
  const grateGradId = `basin-grate-grad-${uniqueId}`;
  const filterId = `basin-sonar-glow-${uniqueId}`;
  const ambientId = `basin-ambient-glow-${uniqueId}`;
  const rimGlowId = `basin-rim-glow-${uniqueId}`;

  return (
    <div className={`relative w-full aspect-[220/230] select-none drop-shadow-[0_4px_12px_rgba(0,229,255,0.25)] ${className}`}>
      {/* Inline styles for fluid waves & ultrasonic sonar radar pulses */}
      <style>{`
        @keyframes basinSonarPulse_${uniqueId} {
          0% { opacity: 0.35; transform: scaleY(0.72) scaleX(0.85); stroke-width: 2.2px; }
          50% { opacity: 1; stroke-width: 3.4px; }
          100% { opacity: 0.35; transform: scaleY(1.16) scaleX(1.12); stroke-width: 2.2px; }
        }
        @keyframes basinBeaconGlow_${uniqueId} {
          0%, 100% { opacity: 0.85; filter: drop-shadow(0 0 3px ${waterGradStops.sonarColor}); }
          50% { opacity: 1; filter: drop-shadow(0 0 8px ${waterGradStops.sonarColor}); }
        }
        @keyframes basinWaveMove1_${uniqueId} {
          0% { transform: translateX(0); }
          100% { transform: translateX(-120px); }
        }
        @keyframes basinWaveMove2_${uniqueId} {
          0% { transform: translateX(-120px); }
          100% { transform: translateX(0); }
        }
        @keyframes basinBubbleFloat1_${uniqueId} {
          0% { transform: translateY(4px) translateX(0); opacity: 0.5; }
          50% { transform: translateY(-4px) translateX(2px); opacity: 0.95; }
          100% { transform: translateY(4px) translateX(0); opacity: 0.5; }
        }
        @keyframes basinBubbleFloat2_${uniqueId} {
          0% { transform: translateY(-3px) translateX(0); opacity: 0.9; }
          50% { transform: translateY(3px) translateX(-2px); opacity: 0.4; }
          100% { transform: translateY(-3px) translateX(0); opacity: 0.9; }
        }
      `}</style>

      {/* SVG Canvas: Transparent Highlighting Enterprise Catch Basin Sump Structure */}
      <svg
        className="w-full h-full pointer-events-none"
        viewBox="0 0 220 230"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          {/* Ambient Radiant Back-Glow Halo */}
          <radialGradient id={ambientId} cx="50%" cy="52%" r="50%">
            <stop offset="0%" stopColor="#08B7C2" stopOpacity="0.28" />
            <stop offset="45%" stopColor="#0E7390" stopOpacity="0.14" />
            <stop offset="75%" stopColor="#2DD4BF" stopOpacity="0.04" />
            <stop offset="100%" stopColor="#08B7C2" stopOpacity="0" />
          </radialGradient>

          {/* Luminous Silver/Cyan Basin Wall Rim */}
          <linearGradient id={wallGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00E5FF" stopOpacity="0.95" />
            <stop offset="25%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.95" />
            <stop offset="85%" stopColor="#00E5FF" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#0E7390" stopOpacity="0.90" />
          </linearGradient>

          {/* Polished Metallic Street Grate Frame Gradient */}
          <linearGradient id={grateGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="25%" stopColor="#CBD5E1" />
            <stop offset="65%" stopColor="#64748B" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>

          {/* Transparent Glassmorphic Chamber Interior (NO OPAQUE BLACK!) */}
          <linearGradient id="basinTranslucentInterior" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#08B7C2" stopOpacity="0.18" />
            <stop offset="50%" stopColor="#0E7390" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#08B7C2" stopOpacity="0.22" />
          </linearGradient>

          {/* Luminous Aqua Liquid Gradient */}
          <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={waterGradStops.top} stopOpacity={0.96} />
            <stop offset="25%" stopColor={waterGradStops.mid} stopOpacity={0.94} />
            <stop offset="70%" stopColor={waterGradStops.deep} stopOpacity={0.96} />
            <stop offset="100%" stopColor={waterGradStops.bottom} stopOpacity={0.98} />
          </linearGradient>

          {/* Highlighting Rim Glow Filter */}
          <filter id={rimGlowId} x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#00E5FF" floodOpacity="0.55" />
          </filter>

          {/* High-visibility Neon Sonar Drop-Shadow Filter */}
          <filter id={filterId} x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor={waterGradStops.sonarColor} floodOpacity="1" />
            <feDropShadow dx="0" dy="0" stdDeviation="1" floodColor="#FFFFFF" floodOpacity="0.9" />
          </filter>

          {/* Catch Basin Inner Cavity ClipPath */}
          <clipPath id={clipId}>
            <path d="
              M 52 52
              L 52 172
              A 18 18 0 0 0 70 190
              L 142 190
              A 18 18 0 0 0 160 172
              L 160 152
              L 194 152
              L 194 182
              L 160 182
              L 160 52
              Z
            " />
          </clipPath>
        </defs>

        {/* ── 0. RADIANT AMBIENT BACK-GLOW (Highlights the whole icon immensely!) ── */}
        <ellipse cx="108" cy="120" rx="92" ry="86" fill={`url(#${ambientId})`} />

        {/* ── 1. RULER DEPTH SCALE (Left Side: 50, 25, 0 cm - Crisp, Highlighting) ── */}
        <g fontFamily="monospace" fontSize="11" fontWeight="800" textAnchor="end">
          {/* Top Capacity Mark */}
          <text
            x="36"
            y="80"
            fill={clampedLevel >= 90 ? '#F87171' : '#38BDF8'}
            style={{ filter: 'drop-shadow(0 0 3px rgba(56,189,248,0.5))' }}
          >
            {maxLabel}
          </text>
          <line
            x1="39"
            y1="76"
            x2="49"
            y2="76"
            stroke={clampedLevel >= 90 ? '#F87171' : '#38BDF8'}
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Mid Depth Mark */}
          <text x="36" y="137" fill="#CBD5E1">
            {midLabel}
          </text>
          <line x1="41" y1="133" x2="49" y2="133" stroke="#94A3B8" strokeWidth="1.8" strokeLinecap="round" />

          {/* Sump Floor Invert Mark */}
          <text
            x="36"
            y="194"
            fill="#10B981"
            style={{ filter: 'drop-shadow(0 0 3px rgba(16,185,129,0.5))' }}
          >
            0
          </text>
          <line x1="39" y1="190" x2="49" y2="190" stroke="#10B981" strokeWidth="2" strokeLinecap="round" />
        </g>

        {/* ── 2. TRANSPARENT GLASSMORPHIC CHAMBER WALLS & OUTLET PIPE ── */}
        {/* Right Outlet Connector Pipe leading to storm sewer */}
        <rect
          x="156"
          y="148"
          width="42"
          height="38"
          rx="2"
          fill="rgba(8,183,194,0.18)"
          stroke={`url(#${wallGradId})`}
          strokeWidth="2.8"
        />
        {/* Outlet Pipe Flange Collar Rim with Metallic Highlighting */}
        <rect
          x="194"
          y="143"
          width="9"
          height="48"
          rx="2"
          fill={`url(#${grateGradId})`}
          stroke="#00E5FF"
          strokeWidth="2"
          style={{ filter: 'drop-shadow(0 0 4px rgba(0,229,255,0.5))' }}
        />

        {/* Main Catch Basin Sump Outer Shell (Transparent Glassmorphic Body with Luminous Rim) */}
        <path
          d="
            M 46 52
            L 46 174
            A 24 24 0 0 0 70 196
            L 142 196
            A 24 24 0 0 0 166 174
            L 166 52
            Z
          "
          fill="url(#basinTranslucentInterior)"
          stroke={`url(#${wallGradId})`}
          strokeWidth="3.2"
          filter={`url(#${rimGlowId})`}
        />

        {/* Enterprise Diagonal Hatching (matching user reference image, luminous semi-transparent) */}
        <g clipPath={`url(#${clipId})`} opacity="0.22" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round">
          <line x1="20" y1="50" x2="180" y2="210" />
          <line x1="40" y1="50" x2="200" y2="210" />
          <line x1="60" y1="50" x2="220" y2="210" />
          <line x1="80" y1="50" x2="240" y2="210" />
          <line x1="100" y1="50" x2="260" y2="210" />
          <line x1="120" y1="50" x2="280" y2="210" />
          <line x1="0" y1="50" x2="160" y2="210" />
          <line x1="-20" y1="50" x2="140" y2="210" />
        </g>

        {/* Left Glass Specular Reflection Highlight Strip */}
        <path
          d="M 52 55 L 52 170 A 16 16 0 0 0 68 188 L 74 188 A 16 16 0 0 1 58 172 L 58 55 Z"
          fill="#FFFFFF"
          opacity="0.35"
        />

        {/* ── 3. HIGH-VISIBILITY ULTRASONIC SONAR RADAR (Pulsing from Top only when Online) ── */}
        {isOnline && (
          <g clipPath={`url(#${clipId})`}>
            {/* Central vertical sonar beam ray */}
            <line
              x1="106"
              y1="72"
              x2="106"
              y2={Math.min(188, waterY - 2)}
              stroke={waterGradStops.sonarColor}
              strokeWidth="2.2"
              strokeDasharray="3.5 2.5"
              opacity="0.95"
              filter={`url(#${filterId})`}
            />

            {/* Radiating Sonar Wave Arcs */}
            <g
              style={{
                transformOrigin: '106px 68px',
                animation: `basinSonarPulse_${uniqueId} 1.5s ease-in-out infinite`,
              }}
            >
              {/* Arc 1: Top Arc */}
              {(clampedLevel < 88 || clampedLevel === 0) && (
                <path
                  d="M 94 85 A 15 15 0 0 0 118 85"
                  fill="none"
                  stroke={waterGradStops.sonarColor}
                  strokeLinecap="round"
                  filter={`url(#${filterId})`}
                />
              )}

              {/* Arc 2: Mid Arc */}
              {(clampedLevel < 74 || clampedLevel === 0) && (
                <path
                  d="M 85 101 A 26 26 0 0 0 127 101"
                  fill="none"
                  stroke={waterGradStops.sonarColor}
                  strokeLinecap="round"
                  filter={`url(#${filterId})`}
                />
              )}

              {/* Arc 3: Low Arc */}
              {(clampedLevel < 60 || clampedLevel === 0) && (
                <path
                  d="M 76 117 A 38 38 0 0 0 136 117"
                  fill="none"
                  stroke={waterGradStops.sonarColor}
                  strokeLinecap="round"
                  filter={`url(#${filterId})`}
                />
              )}

              {/* Arc 4: Deep Arc */}
              {(clampedLevel < 45 || clampedLevel === 0) && (
                <path
                  d="M 68 135 A 50 50 0 0 0 144 135"
                  fill="none"
                  stroke={waterGradStops.sonarColor}
                  strokeLinecap="round"
                  filter={`url(#${filterId})`}
                />
              )}

              {/* Arc 5: Floor Arc */}
              {(clampedLevel < 25 || clampedLevel === 0) && (
                <path
                  d="M 60 156 A 65 65 0 0 0 152 156"
                  fill="none"
                  stroke={waterGradStops.sonarColor}
                  strokeLinecap="round"
                  filter={`url(#${filterId})`}
                />
              )}
            </g>
          </g>
        )}

        {/* ── 4. LUMINOUS WATER BODY WITH ROLLING WAVES & BUBBLES ── */}
        {clampedLevel > 0 && (
          <g clipPath={`url(#${clipId})`}>
            {/* Water Volume Body Rectangle */}
            <rect
              x="48"
              y={waterY}
              width="150"
              height={Math.max(8, 195 - waterY)}
              fill={`url(#${gradId})`}
            />

            {/* Layer 1: Back Wave (Deep Cyan Rolling Wave) */}
            <g style={{ animation: `basinWaveMove2_${uniqueId} 3.5s linear infinite` }}>
              <path
                d={`
                  M -120 ${waterY}
                  Q -90 ${waterY + 4}, -60 ${waterY}
                  T 0 ${waterY}
                  T 60 ${waterY}
                  T 120 ${waterY}
                  T 180 ${waterY}
                  T 240 ${waterY}
                  L 240 ${waterY + 15} L -120 ${waterY + 15} Z
                `}
                fill={waterGradStops.waveBack}
                opacity="0.7"
              />
            </g>

            {/* Layer 2: Front Wave (Bright Surface Wave with White Frothy Crest) */}
            <g style={{ animation: `basinWaveMove1_${uniqueId} 2.4s linear infinite` }}>
              <path
                d={`
                  M -120 ${waterY}
                  Q -90 ${waterY - 5}, -60 ${waterY}
                  T 0 ${waterY}
                  T 60 ${waterY}
                  T 120 ${waterY}
                  T 180 ${waterY}
                  T 240 ${waterY}
                  L 240 ${waterY + 18} L -120 ${waterY + 18} Z
                `}
                fill={waterGradStops.waveFront}
                opacity="0.92"
              />

              {/* Shimmering Crisp White Wave Crest */}
              <path
                d={`
                  M -120 ${waterY}
                  Q -90 ${waterY - 5}, -60 ${waterY}
                  T 0 ${waterY}
                  T 60 ${waterY}
                  T 120 ${waterY}
                  T 180 ${waterY}
                  T 240 ${waterY}
                `}
                fill="none"
                stroke={waterGradStops.waveCrest}
                strokeWidth="2.8"
                strokeLinecap="round"
                opacity="0.98"
                style={{ filter: `drop-shadow(0 0 3px ${waterGradStops.waveCrest})` }}
              />
            </g>

            {/* Floating Water Bubbles with Specular Highlights */}
            <g style={{ animation: `basinBubbleFloat1_${uniqueId} 2.2s ease-in-out infinite` }}>
              <circle cx="75" cy={Math.min(180, waterY + 24)} r="4.8" fill="rgba(255,255,255,0.85)" stroke={waterGradStops.bubbleStroke} strokeWidth="0.8" />
              <circle cx="73.5" cy={Math.min(178.5, waterY + 22.5)} r="1.4" fill="#FFFFFF" />

              <circle cx="120" cy={Math.min(175, waterY + 18)} r="5.8" fill="rgba(255,255,255,0.9)" stroke={waterGradStops.bubbleStroke} strokeWidth="1" />
              <circle cx="118" cy={Math.min(173, waterY + 16)} r="1.6" fill="#FFFFFF" />

              <circle cx="145" cy={Math.min(182, waterY + 30)} r="4.2" fill="rgba(255,255,255,0.78)" stroke={waterGradStops.bubbleStroke} strokeWidth="0.8" />
              <circle cx="143.8" cy={Math.min(180.8, waterY + 28.8)} r="1.1" fill="#FFFFFF" />
            </g>

            <g style={{ animation: `basinBubbleFloat2_${uniqueId} 2.8s ease-in-out infinite` }}>
              <circle cx="95" cy={Math.min(185, waterY + 45)} r="4.5" fill="rgba(255,255,255,0.8)" stroke={waterGradStops.bubbleStroke} strokeWidth="0.8" />
              <circle cx="93.6" cy={Math.min(183.6, waterY + 43.6)} r="1.2" fill="#FFFFFF" />

              <circle cx="132" cy={Math.min(183, waterY + 40)} r="5" fill="rgba(255,255,255,0.85)" stroke={waterGradStops.bubbleStroke} strokeWidth="0.9" />
              <circle cx="130.5" cy={Math.min(181.5, waterY + 38.5)} r="1.4" fill="#FFFFFF" />
            </g>
          </g>
        )}

        {/* ── 5. TOP STREET DRAINAGE GRATE (Metallic Aluminum/Steel Highlighting) ── */}
        {/* Frame Base Collar with Metallic Cyan Rim */}
        <rect
          x="24"
          y="38"
          width="164"
          height="14"
          rx="2"
          fill={`url(#${grateGradId})`}
          stroke="#00E5FF"
          strokeWidth="2.2"
          style={{ filter: 'drop-shadow(0 2px 5px rgba(0,229,255,0.4))' }}
        />

        {/* Beveled Top Plate with Polished Silver Top Edge */}
        <polygon points="36,18 176,18 186,38 26,38" fill={`url(#${grateGradId})`} stroke="#38BDF8" strokeWidth="1.8" />

        {/* Translucent Grate Slot Well (NO OPAQUE BLACK!) */}
        <polygon points="56,22 156,22 163,35 49,35" fill="rgba(2,6,23,0.45)" stroke="#475569" strokeWidth="1" />

        {/* Slanted Steel Grate Bars (//////) with Polished Silver Highlights */}
        <g stroke="#E2E8F0" strokeWidth="3" strokeLinecap="round" opacity="0.92">
          <line x1="60" y1="34" x2="68" y2="23" />
          <line x1="70" y1="34" x2="78" y2="23" />
          <line x1="80" y1="34" x2="88" y2="23" />
          <line x1="90" y1="34" x2="98" y2="23" />
          <line x1="100" y1="34" x2="108" y2="23" />
          <line x1="110" y1="34" x2="118" y2="23" />
          <line x1="120" y1="34" x2="128" y2="23" />
          <line x1="130" y1="34" x2="138" y2="23" />
          <line x1="140" y1="34" x2="148" y2="23" />
          <line x1="150" y1="34" x2="158" y2="23" />
        </g>

        {/* Top Metallic Bevel Edge Mirror Specular Highlight */}
        <line x1="38" y1="19" x2="174" y2="19" stroke="#FFFFFF" strokeWidth="1.8" opacity="0.9" style={{ filter: 'drop-shadow(0 0 2px #FFFFFF)' }} />

        {/* ── 6. IOT ULTRASONIC SENSOR PUCK (Directly beneath grate) ── */}
        {/* Mounting Bracket */}
        <rect x="94" y="50" width="24" height="4" rx="1" fill="#64748B" stroke="#334155" strokeWidth="0.8" />
        {/* Sensor Housing Puck with white/silver finish & rounded corners */}
        <rect
          x="91"
          y="54"
          width="30"
          height="15"
          rx="5"
          fill="#FFFFFF"
          stroke="#38BDF8"
          strokeWidth="1.6"
          style={{ filter: 'drop-shadow(0 0 3px rgba(56,189,248,0.5))' }}
        />
        {/* Status LED / Sonar Emitter Lens - Green pulse when online, dark unlit gray when disconnected */}
        <circle
          cx="106"
          cy="61.5"
          r="3.2"
          fill={isOnline ? waterGradStops.sonarColor : '#64748B'}
          filter={isOnline ? `url(#${filterId})` : undefined}
          style={isOnline ? { animation: `basinBeaconGlow_${uniqueId} 1.4s ease-in-out infinite` } : { opacity: 0.6 }}
        />
        <circle cx="106" cy="61.5" r="1.2" fill={isOnline ? '#FFFFFF' : '#94A3B8'} />

      </svg>
    </div>
  );
};

export default DrainagePipeVisualization;
