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
      {/* Midnight Navy Base Frame */}
      <rect
        x="1.5"
        y="1.5"
        width="33"
        height="33"
        rx="9.5"
        fill="#0D152C"
        stroke="rgba(139, 92, 246, 0.42)"
        strokeWidth="1.25"
      />
      {/* Abstract Optical Prism / Lens Contour */}
      <path
        d="M18 6.5L29 25.5H7L18 6.5Z"
        stroke="#F8FAFC"
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeOpacity="0.9"
      />
      {/* Subtle Inner Aperture Arc */}
      <path
        d="M11.8 20.5C13.5 17.7 15.6 16.4 18 16.4C20.4 16.4 22.5 17.7 24.2 20.5"
        stroke="#8B5CF6"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
      {/* Data-Inspired Ascending Signal Bars Inside Prism */}
      <rect x="13.2" y="20.2" width="2.2" height="3.6" rx="1.1" fill="#22D3EE" />
      <rect x="16.9" y="17.2" width="2.2" height="6.6" rx="1.1" fill="#8B5CF6" />
      <rect x="20.6" y="14.5" width="2.2" height="9.3" rx="1.1" fill="#A78BFA" />
      {/* Focal Cyan Apex Node */}
      <circle cx="18" cy="11.2" r="1.45" fill="#22D3EE" />
    </svg>
  );
};
