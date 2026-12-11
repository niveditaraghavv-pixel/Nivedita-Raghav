import React from 'react';

interface LogoProps {
  className?: string;
}

export const RetenSightLogo: React.FC<LogoProps> = ({ className = 'w-8 h-8' }) => {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="retensightFrameGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1A1740" />
          <stop offset="100%" stopColor="#0E122B" />
        </linearGradient>
        <linearGradient id="retensightPrismStroke" x1="18" y1="6" x2="18" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EDE9FE" />
          <stop offset="100%" stopColor="#C4B5FD" />
        </linearGradient>
      </defs>
      {/* Twilight Indigo Base Frame */}
      <rect
        x="1.5"
        y="1.5"
        width="33"
        height="33"
        rx="11"
        fill="url(#retensightFrameGrad)"
        stroke="rgba(196, 181, 253, 0.52)"
        strokeWidth="1.25"
      />
      {/* Delicate Whimsical Lavender Orbital Arc */}
      <path
        d="M7.5 23.5C10.8 27.6 14.3 29.2 18 29.2C21.7 29.2 25.2 27.6 28.5 23.5"
        stroke="#C4B5FD"
        strokeOpacity="0.45"
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeDasharray="2 2.5"
      />
      {/* Optical Prism / Lens Contour */}
      <path
        d="M18 6.8L29.2 25.2H6.8L18 6.8Z"
        stroke="url(#retensightPrismStroke)"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      {/* Inner Lavender Crescent Aperture */}
      <path
        d="M12.2 20.4C13.8 17.8 15.8 16.5 18 16.5C20.2 16.5 22.2 17.8 23.8 20.4"
        stroke="#A78BFA"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeOpacity="0.8"
      />
      {/* Ascending Lavender & Sea-Cyan Signal Bars */}
      <rect x="13.2" y="20" width="2.2" height="3.8" rx="1.1" fill="#67E8F9" />
      <rect x="16.9" y="17.1" width="2.2" height="6.7" rx="1.1" fill="#C4B5FD" />
      <rect x="20.6" y="14.4" width="2.2" height="9.4" rx="1.1" fill="#A78BFA" />
      {/* Four-Point Celestial Star Sparkle at Apex */}
      <path
        d="M18 8.9L18.55 10.65L20.3 11.2L18.55 11.75L18 13.5L17.45 11.75L15.7 11.2L17.45 10.65L18 8.9Z"
        fill="#DDD6FE"
      />
    </svg>
  );
};
