import React from 'react';

/**
 * Realistic urban stormwater drainage icon component.
 * Represents an urban stormwater drain with a street drainage grate
 * and flowing stormwater runoff channels.
 */
export const DrainageIcon: React.FC<React.SVGProps<SVGSVGElement>> = ({
  strokeWidth = 2,
  ...props
}) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    {/* Street stormwater drainage grate frame and vertical drainage slots */}
    <rect x="3" y="3" width="18" height="7" rx="1.5" />
    <line x1="7.5" y1="3" x2="7.5" y2="10" />
    <line x1="12" y1="3" x2="12" y2="10" />
    <line x1="16.5" y1="3" x2="16.5" y2="10" />
    {/* Flowing stormwater runoff underneath the grate */}
    <path d="M4 15c1.8-.8 3.6-.8 5.5 0s3.7.8 5.5 0 2.3-.8 3.5 0" />
    <path d="M4 19.5c1.8-.8 3.6-.8 5.5 0s3.7.8 5.5 0 2.3-.8 3.5 0" />
  </svg>
);

export default DrainageIcon;

