import React from 'react';

interface LogoProps {
  collapsed?: boolean;
  size?: number;
}

// SVG logo: stylized "TK" monogram with tech grid motif
const Logo: React.FC<LogoProps> = ({ collapsed = false, size = 40 }) => {
  const s = size;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: collapsed ? 0 : 12 }}>
      <svg
        width={s}
        height={s}
        viewBox="0 0 40 40"
        style={{ display: 'block', flexShrink: 0 }}
      >
        <defs>
          <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3b8cff" />
            <stop offset="100%" stopColor="#7dd8ff" />
          </linearGradient>
          <linearGradient id="logoGrad2" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#3b8cff" />
            <stop offset="100%" stopColor="#5da8ff" />
          </linearGradient>
        </defs>
        {/* Background rounded square */}
        <rect x="0" y="0" width="40" height="40" rx="10" fill="url(#logoGrad)" />
        {/* Top-right accent corner */}
        <path d="M28 0 L40 0 L40 12 L36 12 L36 4 L28 4 Z" fill="url(#logoGrad2)" opacity="0.6" />
        {/* Tech node lines - left column */}
        <line x1="10" y1="14" x2="10" y2="24" stroke="white" strokeWidth="1.8" strokeLinecap="round" opacity="0.9" />
        <line x1="14" y1="11" x2="14" y2="27" stroke="white" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
        {/* Tech node lines - right column */}
        <line x1="26" y1="14" x2="26" y2="24" stroke="white" strokeWidth="1.8" strokeLinecap="round" opacity="0.9" />
        <line x1="30" y1="11" x2="30" y2="27" stroke="white" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
        {/* Center diamond */}
        <rect x="17" y="14" width="6" height="10" rx="1.5" fill="white" opacity="0.85" />
        {/* Top dot */}
        <circle cx="20" cy="10" r="2.5" fill="white" opacity="0.95" />
        {/* Bottom dots */}
        <circle cx="12" cy="29" r="2" fill="white" opacity="0.6" />
        <circle cx="28" cy="29" r="2" fill="white" opacity="0.6" />
      </svg>
      {!collapsed && (
        <span style={{
          color: '#fff',
          fontSize: 16,
          fontWeight: 700,
          letterSpacing: 1.5,
        }}>
          天开数智
        </span>
      )}
    </div>
  );
};

export default Logo;
