import React from 'react';

/**
 * Global SVG defs for premium glossy glass-style 3D icons.
 * Provides linear gradients and specular drop-shadow filters
 * tuned for enterprise dark and light themes using the signature
 * aqua-teal palette (#08B7C2).
 */
export const GlassIconDefs: React.FC = () => (
  <svg
    aria-hidden="true"
    className="absolute pointer-events-none w-0 h-0 overflow-hidden"
    style={{ position: 'absolute', width: 0, height: 0 }}
  >
    <defs>
      {/* ── Dark Theme Glass Stroke: Ice-cyan highlight -> Turquoise -> Aqua-teal (#08B7C2) -> Deep teal shadow ── */}
      <linearGradient id="glassAquaStrokeDark" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#E6FFFA" stopOpacity="1" />
        <stop offset="25%" stopColor="#2DD4BF" stopOpacity="1" />
        <stop offset="70%" stopColor="#08B7C2" stopOpacity="1" />
        <stop offset="100%" stopColor="#0E7390" stopOpacity="0.95" />
      </linearGradient>

      {/* ── Light Theme Glass Stroke: Luminous cyan highlight -> Aqua-teal (#08B7C2) -> Deep ocean anchor ── */}
      <linearGradient id="glassAquaStrokeLight" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#00D2DF" stopOpacity="1" />
        <stop offset="35%" stopColor="#08B7C2" stopOpacity="1" />
        <stop offset="100%" stopColor="#0C627B" stopOpacity="1" />
      </linearGradient>

      {/* ── Dark Theme Glass 3D Specular & Depth Filter ── */}
      <filter id="glass3dFilterDark" x="-40%" y="-40%" width="180%" height="180%">
        {/* Crisp Top Specular Highlight */}
        <feDropShadow dx="0" dy="-0.7" stdDeviation="0.3" floodColor="#FFFFFF" floodOpacity="0.9" />
        {/* Soft Cyan Rim Lighting */}
        <feDropShadow dx="0" dy="0" stdDeviation="1.2" floodColor="#00E5FF" floodOpacity="0.5" />
        {/* Subtle Depth Shadow */}
        <feDropShadow dx="0" dy="2" stdDeviation="1.8" floodColor="#000000" floodOpacity="0.6" />
      </filter>

      {/* ── Light Theme Glass 3D Specular & Depth Filter ── */}
      <filter id="glass3dFilterLight" x="-40%" y="-40%" width="180%" height="180%">
        {/* Crisp White Top Highlight */}
        <feDropShadow dx="0" dy="-0.6" stdDeviation="0.3" floodColor="#FFFFFF" floodOpacity="0.9" />
        {/* Soft Aqua Rim Glow */}
        <feDropShadow dx="0" dy="0" stdDeviation="1.2" floodColor="#08B7C2" floodOpacity="0.35" />
        {/* Subtle Depth Shadow */}
        <feDropShadow dx="0" dy="1.8" stdDeviation="1.5" floodColor="#083344" floodOpacity="0.25" />
      </filter>
    </defs>
  </svg>
);

export default GlassIconDefs;

