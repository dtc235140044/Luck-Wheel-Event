import React from 'react';

export const CornerGarland = React.memo(function CornerGarland({ flip = false }) {
  const idPrefix = flip ? 'cg-r' : 'cg-l';
  return (
    <svg
      viewBox="0 0 360 250"
      className={`pointer-events-none select-none ${flip ? '-scale-x-100' : ''}`}
      fill="none"
    >
      <defs>
        <linearGradient id={`${idPrefix}-bell`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff7c2" />
          <stop offset="40%" stopColor="#f4c44e" />
          <stop offset="78%" stopColor="#c28217" />
          <stop offset="100%" stopColor="#8a540b" />
        </linearGradient>
        <radialGradient id={`${idPrefix}-redBall`} cx="32%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#ff9e9e" />
          <stop offset="35%" stopColor="#dc2626" />
          <stop offset="80%" stopColor="#881116" />
          <stop offset="100%" stopColor="#450508" />
        </radialGradient>
        <radialGradient id={`${idPrefix}-goldBall`} cx="32%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#fff9d6" />
          <stop offset="42%" stopColor="#eab308" />
          <stop offset="85%" stopColor="#a16207" />
          <stop offset="100%" stopColor="#653b04" />
        </radialGradient>
        <radialGradient id={`${idPrefix}-bulbGlow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fffce0" stopOpacity="1" />
          <stop offset="45%" stopColor="#fcd34d" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${idPrefix}-ribbon`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="55%" stopColor="#b91c1c" />
          <stop offset="100%" stopColor="#6b0a10" />
        </linearGradient>
      </defs>

      {/* Draped warm fairy string lights curving under pine boughs */}
      <path
        d="M -6 108 Q 115 112 225 46 Q 285 16 346 -4"
        stroke="rgba(245, 208, 128, 0.55)"
        strokeWidth="1.4"
        fill="none"
      />
      {[
        { x: 18, y: 109, r: 9 },
        { x: 64, y: 107, r: 10 },
        { x: 114, y: 97, r: 9 },
        { x: 164, y: 78, r: 10 },
        { x: 212, y: 54, r: 9 },
        { x: 256, y: 31, r: 10 },
        { x: 302, y: 12, r: 9 },
      ].map((b, idx) => (
        <g key={idx}>
          <circle cx={b.x} cy={b.y} r={b.r} fill={`url(#${idPrefix}-bulbGlow)`} />
          <circle cx={b.x} cy={b.y} r="2.7" fill="#fffbeb" />
        </g>
      ))}

      {/* Deep layered pine boughs */}
      <path
        d="M-12 -10 C 82 6, 175 14, 305 -2 C 235 42, 165 62, 72 86 C 48 138, 30 185, -8 228 Z"
        fill="#083019"
      />
      <path
        d="M-8 -8 C 74 12, 164 20, 272 4 C 210 42, 142 64, 58 84 C 36 130, 16 172, -10 205 Z"
        fill="#0f4c28"
      />
      <path
        d="M-6 4 C 66 24, 148 34, 240 16 C 178 52, 118 72, 46 90 C 28 128, 14 162, -6 188 Z"
        fill="#166335"
      />
      <path
        d="M2 16 C 56 32, 118 42, 190 28 C 138 56, 86 72, 34 86 C 20 116, 10 140, -2 162 Z"
        fill="#1e7a42"
        opacity="0.72"
      />

      {/* Snow-dusted pine tips */}
      <path
        d="M112 24 Q128 16 148 22 Q132 30 112 24 Z"
        fill="#f8fafc"
        opacity="0.88"
      />
      <path
        d="M188 14 Q206 6 226 11 Q208 20 188 14 Z"
        fill="#f1f5f9"
        opacity="0.85"
      />
      <path
        d="M12 126 Q24 114 34 122 Q24 136 12 126 Z"
        fill="#f8fafc"
        opacity="0.82"
      />
      <path
        d="M2 168 Q12 156 22 164 Q12 178 2 168 Z"
        fill="#f8fafc"
        opacity="0.78"
      />

      {/* Glossy red & gold Christmas baubles */}
      <g>
        <circle cx="152" cy="40" r="14" fill={`url(#${idPrefix}-redBall)`} />
        <ellipse cx="147" cy="34" rx="4.2" ry="2.6" transform="rotate(-25 147 34)" fill="rgba(255,255,255,0.58)" />
        <rect x="149" y="23" width="6" height="4" rx="1" fill="#eab308" />
      </g>
      <g>
        <circle cx="96" cy="68" r="13" fill={`url(#${idPrefix}-goldBall)`} />
        <ellipse cx="91" cy="63" rx="3.8" ry="2.3" transform="rotate(-25 91 63)" fill="rgba(255,255,255,0.65)" />
      </g>
      <g>
        <circle cx="30" cy="112" r="12.5" fill={`url(#${idPrefix}-redBall)`} />
        <ellipse cx="26" cy="107" rx="3.5" ry="2.2" transform="rotate(-25 26 107)" fill="rgba(255,255,255,0.55)" />
      </g>
      <g>
        <circle cx="24" cy="158" r="9.5" fill={`url(#${idPrefix}-goldBall)`} />
        <ellipse cx="21" cy="154" rx="2.8" ry="1.8" transform="rotate(-25 21 154)" fill="rgba(255,255,255,0.6)" />
      </g>

      {/* Shiny metallic golden bell */}
      <g transform="translate(48, 42) rotate(-18)">
        <path
          d="M17 2 C 6 9, 3 32, 0 44 L 36 44 C 33 32, 30 9, 19 2 Z"
          fill={`url(#${idPrefix}-bell)`}
          stroke="#78350f"
          strokeWidth="1.2"
        />
        <path
          d="M14 9 C 10 18, 9 30, 8 39"
          stroke="#fffbeb"
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.55"
        />
        <ellipse cx="18" cy="44" rx="18" ry="5" fill="#92400e" />
        <circle cx="18" cy="48" r="5" fill="#fef08a" stroke="#92400e" strokeWidth="1" />
      </g>

      {/* Lush red satin ribbon bow */}
      <g>
        {/* Ribbon tails */}
        <path d="M52 44 L 34 84 L 46 78 L 56 88 L 62 48 Z" fill={`url(#${idPrefix}-ribbon)`} />
        <path d="M68 44 L 84 82 L 74 77 L 66 86 L 58 48 Z" fill={`url(#${idPrefix}-ribbon)`} />
        {/* Left & right bow loops */}
        <path
          d="M56 34 C 24 12, 8 38, 30 56 C 42 63, 55 50, 58 42 Z"
          fill={`url(#${idPrefix}-ribbon)`}
          stroke="#fca5a5"
          strokeWidth="0.9"
          strokeOpacity="0.45"
        />
        <path
          d="M64 34 C 98 10, 114 36, 92 54 C 80 62, 67 50, 62 42 Z"
          fill={`url(#${idPrefix}-ribbon)`}
          stroke="#fca5a5"
          strokeWidth="0.9"
          strokeOpacity="0.45"
        />
        {/* Satin knot */}
        <ellipse cx="60" cy="40" rx="10" ry="8.5" fill="#991b1b" stroke="#fcd34d" strokeWidth="1.2" />
      </g>
    </svg>
  );
});

export const TitleFlourish = React.memo(function TitleFlourish({ flip = false, className = '' }) {
  return (
    <svg
      viewBox="0 0 84 36"
      className={`pointer-events-none select-none ${flip ? '-scale-x-100' : ''} ${className}`}
      fill="none"
    >
      <path
        d="M82 18 C 66 18, 60 6, 44 10 C 32 13, 30 25, 18 25 C 10 25, 6 20, 9 15 C 11 11, 17 12, 17 16"
        stroke="#f3cf7a"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M74 18 C 60 22, 54 30, 40 27 C 33 25, 31 20, 35 17"
        stroke="#e5b452"
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path
        d="M58 12 C 53 6, 45 4, 38 7"
        stroke="#fde68a"
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity="0.75"
      />
      <circle cx="67" cy="18" r="2.1" fill="#fef08a" />
      <circle cx="24" cy="14" r="1.4" fill="#f5c95c" />
    </svg>
  );
});

export const StarburstDivider = React.memo(function StarburstDivider({ className = '' }) {
  return (
    <div className={`pointer-events-none flex items-center justify-center ${className}`}>
      <div className="h-px w-28 bg-gradient-to-r from-transparent via-amber-300/65 to-amber-200 sm:w-44" />
      <svg viewBox="0 0 40 40" className="mx-1 h-7 w-7 shrink-0" fill="none">
        <defs>
          <radialGradient id="starGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fffbeb" stopOpacity="1" />
            <stop offset="45%" stopColor="#fcd34d" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="20" cy="20" r="16" fill="url(#starGlow)" />
        <path
          d="M20 3 L22.2 17.8 L37 20 L22.2 22.2 L20 37 L17.8 22.2 L3 20 L17.8 17.8 Z"
          fill="#fffbeb"
        />
      </svg>
      <div className="h-px w-28 bg-gradient-to-l from-transparent via-amber-300/65 to-amber-200 sm:w-44" />
    </div>
  );
});

export const PanelCornerLeaf = React.memo(function PanelCornerLeaf({ className = '' }) {
  return (
    <svg viewBox="0 0 44 44" className={`pointer-events-none h-9 w-9 text-[#e8c36b] ${className}`} fill="none">
      <path
        d="M4 38 V10 C4 6.5 6.5 4 10 4 H38"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Stylized golden holly / filigree leaves */}
      <path
        d="M8 8 C 14 7, 20 10, 22 15 C 16 15, 11 12, 8 8 Z"
        fill="currentColor"
        opacity="0.88"
      />
      <path
        d="M8 8 C 7 14, 10 20, 15 22 C 15 16, 12 11, 8 8 Z"
        fill="currentColor"
        opacity="0.88"
      />
      <path
        d="M16 16 C 21 15, 27 17, 30 22 C 24 22, 19 20, 16 16 Z"
        fill="currentColor"
        opacity="0.62"
      />
      <circle cx="11" cy="11" r="2.2" fill="#fef08a" />
      <circle cx="26" cy="9" r="1.4" fill="#fde68a" opacity="0.8" />
      <circle cx="9" cy="26" r="1.4" fill="#fde68a" opacity="0.8" />
    </svg>
  );
});

export const PanelFlourishDivider = React.memo(function PanelFlourishDivider({ className = '' }) {
  return (
    <svg viewBox="0 0 220 22" className={`pointer-events-none mx-auto h-5 w-48 ${className}`} fill="none">
      <path
        d="M12 11 H78 C 88 11, 94 4, 102 6 C 107 7, 108 11, 110 11 C 112 11, 113 7, 118 6 C 126 4, 132 11, 142 11 H208"
        stroke="#e8c36b"
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path
        d="M90 13 C 96 18, 105 18, 110 13 C 115 18, 124 18, 130 13"
        stroke="#f3d689"
        strokeWidth="1.15"
        strokeLinecap="round"
        opacity="0.7"
      />
      <circle cx="110" cy="11" r="2.3" fill="#fef08a" />
    </svg>
  );
});

export const GoldSnowflake = React.memo(function GoldSnowflake({ className = '' }) {
  return (
    <svg viewBox="0 0 64 64" className={`pointer-events-none select-none ${className}`} fill="none">
      <g stroke="#f5d27a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <g key={deg} transform={`rotate(${deg} 32 32)`}>
            <line x1="32" y1="32" x2="32" y2="6" />
            <polyline points="26,14 32,20 38,14" />
            <polyline points="28,22 32,26 36,22" />
            <circle cx="32" cy="6" r="1.5" fill="#fef08a" stroke="none" />
          </g>
        ))}
        <circle cx="32" cy="32" r="3.2" fill="#fde68a" stroke="none" />
      </g>
    </svg>
  );
});

export const GiftBox = React.memo(function GiftBox({ color = 'red', className = 'w-14 h-14' }) {
  const palettes = {
    green: {
      boxTop: '#16a34a',
      boxBot: '#0f5132',
      lidTop: '#22c55e',
      lidBot: '#15803d',
      ribbonLight: '#fef08a',
      ribbonDark: '#ca8a04',
    },
    gold: {
      boxTop: '#eab308',
      boxBot: '#92400e',
      lidTop: '#fde047',
      lidBot: '#ca8a04',
      ribbonLight: '#fef9c3',
      ribbonDark: '#b45309',
    },
    red: {
      boxTop: '#dc2626',
      boxBot: '#7f1d1d',
      lidTop: '#ef4444',
      lidBot: '#991b1b',
      ribbonLight: '#fef08a',
      ribbonDark: '#ca8a04',
    },
  };
  const p = palettes[color] || palettes.red;
  const gid = `gb-${color}`;

  return (
    <svg viewBox="0 0 72 76" className={className} fill="none">
      <defs>
        <linearGradient id={`${gid}-body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={p.boxTop} />
          <stop offset="100%" stopColor={p.boxBot} />
        </linearGradient>
        <linearGradient id={`${gid}-lid`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.lidTop} />
          <stop offset="100%" stopColor={p.lidBot} />
        </linearGradient>
        <linearGradient id={`${gid}-rib`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={p.ribbonLight} />
          <stop offset="100%" stopColor={p.ribbonDark} />
        </linearGradient>
      </defs>

      {/* Subtle shadow */}
      <ellipse cx="36" cy="70" rx="28" ry="4.5" fill="rgba(0,0,0,0.45)" />

      {/* Box body */}
      <rect x="10" y="28" width="52" height="40" rx="4" fill={`url(#${gid}-body)`} />
      <rect x="10" y="28" width="26" height="40" rx="4" fill="rgba(255,255,255,0.08)" />

      {/* Lid */}
      <rect x="6" y="20" width="60" height="12" rx="3.5" fill={`url(#${gid}-lid)`} />
      <rect x="6" y="29" width="60" height="3" fill="rgba(0,0,0,0.22)" />

      {/* Vertical & horizontal golden satin ribbon */}
      <rect x="31" y="20" width="10" height="48" fill={`url(#${gid}-rib)`} />
      <rect x="10" y="43" width="52" height="8" fill={`url(#${gid}-rib)`} opacity="0.92" />

      {/* Lush satin bow loops */}
      <path
        d="M36 20 C 26 4, 10 8, 17 20 C 22 24, 31 22, 36 20 Z"
        fill={`url(#${gid}-rib)`}
      />
      <path
        d="M36 20 C 46 4, 62 8, 55 20 C 50 24, 41 22, 36 20 Z"
        fill={`url(#${gid}-rib)`}
      />
      <circle cx="36" cy="19" r="4.2" fill="#fef9c3" stroke={p.ribbonDark} strokeWidth="1" />
    </svg>
  );
});

export const GiftCluster = React.memo(function GiftCluster({ side = 'left' }) {
  if (side === 'right') {
    return (
      <div className="pointer-events-none fixed bottom-0 right-0 z-20 hidden items-end sm:flex">
        {/* Pine sprig behind right gifts */}
        <svg viewBox="0 0 120 90" className="absolute -bottom-1 right-0 h-24 w-32 opacity-90" fill="none">
          <path d="M120 90 C 90 60, 72 32, 118 4 C 102 36, 98 62, 120 90 Z" fill="#14532d" />
          <path d="M116 90 C 78 72, 48 52, 82 20 C 84 48, 92 70, 116 90 Z" fill="#166534" />
        </svg>
        <div className="relative flex items-end pr-2 pb-1">
          <GiftBox color="red" className="-mr-3 h-16 w-16 -rotate-3 drop-shadow-[0_10px_18px_rgba(0,0,0,0.75)] md:h-20 md:w-20" />
          <GiftBox color="green" className="h-20 w-20 rotate-2 drop-shadow-[0_12px_20px_rgba(0,0,0,0.8)] md:h-24 md:w-24" />
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed bottom-0 left-0 z-20 hidden items-end sm:flex">
      {/* Pine sprig behind left gifts */}
      <svg viewBox="0 0 120 90" className="absolute -bottom-1 left-0 h-24 w-32 opacity-90" fill="none">
        <path d="M0 90 C 30 60, 48 32, 2 4 C 18 36, 22 62, 0 90 Z" fill="#14532d" />
        <path d="M4 90 C 42 72, 72 52, 38 20 C 36 48, 28 70, 4 90 Z" fill="#166534" />
      </svg>
      <div className="relative flex items-end pl-2 pb-1">
        <GiftBox color="red" className="h-20 w-20 -rotate-3 drop-shadow-[0_12px_20px_rgba(0,0,0,0.8)] md:h-24 md:w-24" />
        <GiftBox color="gold" className="-ml-3 h-14 w-14 rotate-3 drop-shadow-[0_10px_18px_rgba(0,0,0,0.75)] md:h-16 md:w-16" />
      </div>
    </div>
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
