import React from 'react';

export const CornerGarland = React.memo(function CornerGarland({ flip = false }) {
  return (
    <svg
      viewBox="0 0 280 180"
      className={`pointer-events-none select-none ${flip ? '-scale-x-100' : ''}`}
      fill="none"
    >
      {/* Pine needles */}
      <path
        d="M-10 -10 C 60 15, 130 20, 230 10 C 175 45, 110 75, 15 130 C 5 85, -5 45, -10 -10 Z"
        fill="#0d4a26"
      />
      <path
        d="M0 0 C 80 12, 165 25, 260 5 C 200 50, 125 65, 40 95 Z"
        fill="#156333"
      />
      <path
        d="M-5 20 C 50 40, 105 55, 175 40 C 120 80, 75 110, 10 150 Z"
        fill="#1a783d"
      />
      {/* Red ribbon bow */}
      <path d="M55 30 C 20 10, 5 35, 30 52 C 42 58, 55 45, 58 38 Z" fill="#c81e2b" />
      <path d="M62 32 C 95 10, 115 35, 88 52 C 75 58, 63 45, 60 38 Z" fill="#dc2626" />
      <circle cx="59" cy="36" r="10" fill="#991b1b" stroke="#f59e0b" strokeWidth="1.5" />
      {/* Golden Bells */}
      <g transform="translate(36, 48) rotate(-14)">
        <path
          d="M14 2 C 4 8, 2 28, 0 38 L 30 38 C 28 28, 26 8, 16 2 Z"
          fill="url(#bellGold)"
          stroke="#92400e"
          strokeWidth="1.2"
        />
        <ellipse cx="15" cy="38" rx="15" ry="4" fill="#b45309" />
        <circle cx="15" cy="41" r="4" fill="#fef08a" />
      </g>
      <g transform="translate(62, 52) rotate(14)">
        <path
          d="M14 2 C 4 8, 2 28, 0 38 L 30 38 C 28 28, 26 8, 16 2 Z"
          fill="url(#bellGold)"
          stroke="#92400e"
          strokeWidth="1.2"
        />
        <ellipse cx="15" cy="38" rx="15" ry="4" fill="#b45309" />
        <circle cx="15" cy="41" r="4" fill="#fef08a" />
      </g>
      {/* Hanging Ornaments */}
      <line x1="28" y1="80" x2="28" y2="112" stroke="#fbbf24" strokeWidth="1.5" />
      <circle cx="28" cy="126" r="16" fill="url(#redBall)" />
      <circle cx="23" cy="120" r="4" fill="rgba(255,255,255,0.55)" />

      <line x1="145" y1="35" x2="145" y2="55" stroke="#fbbf24" strokeWidth="1.5" />
      <circle cx="145" cy="68" r="14" fill="url(#greenBall)" />
      <circle cx="140" cy="63" r="3.5" fill="rgba(255,255,255,0.5)" />

      {/* Warm fairy dots */}
      <circle cx="95" cy="25" r="4" fill="#fde047" />
      <circle cx="180" cy="28" r="3.5" fill="#fef08a" />
      <circle cx="115" cy="52" r="3" fill="#fb923c" />

      <defs>
        <linearGradient id="bellGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#a16207" />
        </linearGradient>
        <radialGradient id="redBall" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#ff6b6b" />
          <stop offset="55%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </radialGradient>
        <radialGradient id="greenBall" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="55%" stopColor="#16a34a" />
          <stop offset="100%" stopColor="#14532d" />
        </radialGradient>
      </defs>
    </svg>
  );
});

export const GiftBox = React.memo(function GiftBox({ color = 'red', className = 'w-14 h-14' }) {
  const palette =
    color === 'green'
      ? { box: '#15803d', lid: '#16a34a', ribbon: '#facc15' }
      : { box: '#b91c1c', lid: '#dc2626', ribbon: '#fde047' };
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none">
      <rect x="8" y="24" width="48" height="34" rx="4" fill={palette.box} />
      <rect x="4" y="16" width="56" height="11" rx="3" fill={palette.lid} />
      <rect x="27" y="16" width="10" height="42" fill={palette.ribbon} />
      <rect x="8" y="36" width="48" height="8" fill={palette.ribbon} opacity="0.9" />
      <path
        d="M32 16 C 24 4, 12 8, 18 16 Z M32 16 C 40 4, 52 8, 46 16 Z"
        fill={palette.ribbon}
      />
    </svg>
  );
});

export const CandyCane = React.memo(function CandyCane({ className = 'w-12 h-20', flip = false }) {
  return (
    <svg
      viewBox="0 0 48 80"
      className={`${className} ${flip ? '-scale-x-100' : ''}`}
      fill="none"
    >
      <path
        d="M14 26 C 14 10, 34 10, 34 26 L 34 70"
        stroke="#ffffff"
        strokeWidth="11"
        strokeLinecap="round"
      />
      <path
        d="M14 26 C 14 10, 34 10, 34 26 L 34 70"
        stroke="#dc2626"
        strokeWidth="11"
        strokeLinecap="round"
        strokeDasharray="7 9"
      />
    </svg>
  );
});
