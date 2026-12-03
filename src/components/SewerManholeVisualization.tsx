import React, { useId } from "react";

interface SewerManholeVisualizationProps {
  level: number;
  warningThreshold?: number;
  criticalThreshold?: number;
  riskClass?: "Normal" | "Warning" | "Critical" | string;
  manholeDepth?: number;
  sensorStatus?: string;
  id?: string;
  className?: string;
}

export const SewerManholeVisualization: React.FC<SewerManholeVisualizationProps> = ({
  level,
  warningThreshold = 70,
  criticalThreshold = 85,
  riskClass = "Normal",
  manholeDepth = 250,
  sensorStatus = "online",
  id: propId,
  className = "",
}) => {
  const reactId = useId().replace(/:/g, "");
  const uniqueId = propId || reactId;
  const isOnline = sensorStatus === "online";

  const clamped = Math.min(100, Math.max(0, level));

  const isCritical = riskClass === "Critical" || clamped >= criticalThreshold;
  const isWarning = !isCritical && (riskClass === "Warning" || clamped >= warningThreshold);

  const INVERT_Y = 192;
  const TOP_Y = 74;
  const ACTIVE_H = INVERT_Y - TOP_Y; // 118

  const waterY = Math.max(TOP_Y, INVERT_Y - (clamped / 100) * ACTIVE_H);
  const criticalY = Math.max(TOP_Y, INVERT_Y - (criticalThreshold / 100) * ACTIVE_H);

  let theme = {
    top: "#38BDF8",
    mid: "#08B7C2",
    deep: "#0284C7",
    bottom: "#0369A1",
    waveBack: "#08B7C2",
    waveFront: "#38BDF8",
    sonar: "#10B981",
  };

  if (isCritical) {
    theme = {
      top: "#FCA5A5",
      mid: "#F87171",
      deep: "#EF4444",
      bottom: "#B91C1C",
      waveBack: "#EF4444",
      waveFront: "#FCA5A5",
      sonar: "#FB7185",
    };
  } else if (isWarning) {
    theme = {
      top: "#FCD34D",
      mid: "#F59E0B",
      deep: "#D97706",
      bottom: "#92400E",
      waveBack: "#D97706",
      waveFront: "#FBBF24",
      sonar: "#F59E0B",
    };
  }

  const clipId = `mh-clip-${uniqueId}`;
  const gradId = `mh-grad-${uniqueId}`;
  const wallId = `mh-wall-${uniqueId}`;

  return (
    <div className={`relative w-full aspect-[220/230] select-none ${className}`}>
      <style>{`
        @keyframes mhSonar_${uniqueId} {
          0% { opacity: 0.35; transform: scaleY(0.75) scaleX(0.85); }
          50% { opacity: 1; transform: scaleY(1) scaleX(1); }
          100% { opacity: 0.35; transform: scaleY(0.75) scaleX(0.85); }
        }
        @keyframes mhWave_${uniqueId} {
          0% { transform: translateX(0); }
          100% { transform: translateX(-80px); }
        }
      `}</style>
      <svg viewBox="0 0 220 230" className="w-full h-full">
        <defs>
          <clipPath id={clipId}>
            <rect x="46" y={TOP_Y} width="128" height={ACTIVE_H} rx="6" />
          </clipPath>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.top} stopOpacity="0.92" />
            <stop offset="35%" stopColor={theme.mid} stopOpacity="0.95" />
            <stop offset="75%" stopColor={theme.deep} stopOpacity="0.98" />
            <stop offset="100%" stopColor={theme.bottom} />
          </linearGradient>
          <linearGradient id={wallId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="50%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
        </defs>

        {/* Road & Manhole Frame */}
        <rect x="26" y="28" width="168" height="12" rx="4" fill="#334155" stroke="#64748B" strokeWidth="1.5" />
        {/* Cast Iron Manhole Cover */}
        <rect x="42" y="22" width="136" height="9" rx="4" fill="#475569" stroke="#94A3B8" strokeWidth="1.5" />
        <line x1="75" y1="26" x2="145" y2="26" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="6 4" />

        {/* Concrete Manhole Chamber */}
        <rect x="42" y="40" width="136" height="158" rx="8" fill={`url(#${wallId})`} stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="1.5" />

        {/* Ultrasonic Sensor Head under Manhole Cover */}
        <rect x="94" y="40" width="32" height="10" rx="3" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.2" />
        <circle cx="110" cy="45" r="2.2" fill={isOnline ? theme.sonar : "#EF4444"} />

        {/* Radar Pulses */}
        {isOnline && (
          <g
            style={{
              transformOrigin: "110px 52px",
              animation: `mhSonar_${uniqueId} 2.2s ease-in-out infinite`,
            }}
          >
            <path d="M 98 55 Q 110 61 122 55" fill="none" stroke={theme.sonar} strokeWidth="2" strokeLinecap="round" />
            <path d="M 92 62 Q 110 70 128 62" fill="none" stroke={theme.sonar} strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
          </g>
        )}

        {/* Critical Threshold Line */}
        <line x1="46" y1={criticalY} x2="174" y2={criticalY} stroke="#EF4444" strokeWidth="1" strokeDasharray="4 3" opacity="0.75" />

        {/* Sewage Fluid Column */}
        <g clipPath={`url(#${clipId})`}>
          {clamped > 0 && (
            <>
              <rect
                x="46"
                y={waterY}
                width="128"
                height={INVERT_Y - waterY + 6}
                fill={`url(#${gradId})`}
              />
              <path
                d={`M 36 ${waterY} Q 56 ${waterY - 5} 76 ${waterY} T 116 ${waterY} T 156 ${waterY} T 196 ${waterY} T 236 ${waterY} V ${INVERT_Y + 8} H 36 Z`}
                fill={theme.waveFront}
                opacity="0.45"
                style={{ animation: `mhWave_${uniqueId} 2.6s linear infinite` }}
              />
            </>
          )}
        </g>

        {/* Benchwall Invert Base */}
        <rect x="42" y="192" width="136" height="8" rx="3" fill="#334155" />

        {/* Depth Labels */}
        <text x="184" y="79" fill="#94A3B8" fontSize="8.5" fontWeight="600">
          {Math.round(manholeDepth)}
        </text>
        <text x="184" y="194" fill="#94A3B8" fontSize="8.5" fontWeight="600">
          0cm
        </text>
      </svg>
    </div>
  );
};

export default SewerManholeVisualization;
