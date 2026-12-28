import React from 'react';

export function AuraLotusLogo({ className = 'w-9 h-9' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="aura-gold" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde6b2" />
          <stop offset="55%" stopColor="#e8b873" />
          <stop offset="100%" stopColor="#b97b38" />
        </linearGradient>
      </defs>
      <path
        d="M32 10C26 20 26 32 32 42C38 32 38 20 32 10Z"
        stroke="url(#aura-gold)"
        strokeWidth="2.4"
        fill="rgba(232,184,115,0.16)"
      />
      <path
        d="M32 42C22 36 16 26 18 16C25 20 30 28 32 42Z"
        stroke="url(#aura-gold)"
        strokeWidth="2.2"
        fill="rgba(232,184,115,0.1)"
      />
      <path
        d="M32 42C42 36 48 26 46 16C39 20 34 28 32 42Z"
        stroke="url(#aura-gold)"
        strokeWidth="2.2"
        fill="rgba(232,184,115,0.1)"
      />
      <path
        d="M32 44C19 42 10 35 9 25C18 26 26 33 32 44Z"
        stroke="url(#aura-gold)"
        strokeWidth="2"
        fill="rgba(232,184,115,0.08)"
      />
      <path
        d="M32 44C45 42 54 35 55 25C46 26 38 33 32 44Z"
        stroke="url(#aura-gold)"
        strokeWidth="2"
        fill="rgba(232,184,115,0.08)"
      />
      <path d="M16 49C23 47 41 47 48 49" stroke="url(#aura-gold)" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function AriaBotAvatar({ className = 'w-24 h-24', speaking = false }) {
  return (
    <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="bot-head" x1="25" y1="20" x2="95" y2="95" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#d8d4f8" />
        </linearGradient>
        <linearGradient id="bot-visor" x1="34" y1="42" x2="86" y2="70" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1b1642" />
          <stop offset="100%" stopColor="#31246e" />
        </linearGradient>
      </defs>
      {/* Antenna */}
      <line x1="60" y1="15" x2="60" y2="26" stroke="#c4b5fd" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="60" cy="12" r="4.5" fill={speaking ? '#f2c98a' : '#a78bfa'} />
      {/* Headphones */}
      <rect x="20" y="46" width="10" height="26" rx="5" fill="#8b5cf6" />
      <rect x="90" y="46" width="10" height="26" rx="5" fill="#8b5cf6" />
      <path d="M27 48C27 28 93 28 93 48" stroke="#a78bfa" strokeWidth="4" strokeLinecap="round" fill="none" />
      {/* Head */}
      <rect x="28" y="28" width="64" height="52" rx="22" fill="url(#bot-head)" />
      {/* Visor */}
      <rect x="35" y="39" width="50" height="30" rx="13" fill="url(#bot-visor)" />
      {/* Happy Eyes */}
      <path d="M44 52C46 48 51 48 53 52" stroke="#93c5fd" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M67 52C69 48 74 48 76 52" stroke="#93c5fd" strokeWidth="3.2" strokeLinecap="round" />
      {/* Smile */}
      <path
        d={speaking ? 'M53 60C57 65 63 65 67 60' : 'M55 60C58 63 62 63 65 60'}
        stroke="#f2c98a"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Body */}
      <path d="M42 84C42 78 78 78 78 84L82 104C82 108 38 108 38 104L42 84Z" fill="url(#bot-head)" />
      <path d="M55 92L60 87L65 92L60 97Z" fill="#8b5cf6" />
    </svg>
  );
}

export function RoyalArchBackdrop() {
  return (
    <svg
      viewBox="0 0 600 420"
      fill="none"
      className="absolute inset-0 w-full h-full pointer-events-none opacity-35"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="arch-glow" cx="50%" cy="42%" r="55%">
          <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.38" />
          <stop offset="60%" stopColor="#311b6b" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#090714" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="600" height="420" fill="url(#arch-glow)" />
      {/* Mughal / Royal scalloped arch */}
      <path
        d="M110 420V195C110 140 165 100 225 82C265 70 285 45 300 28C315 45 335 70 375 82C435 100 490 140 490 195V420"
        stroke="#e8b873"
        strokeOpacity="0.28"
        strokeWidth="1.6"
      />
      {/* Hanging Lantern Left */}
      <line x1="155" y1="0" x2="155" y2="95" stroke="#e8b873" strokeOpacity="0.4" strokeWidth="1.2" />
      <rect x="145" y="95" width="20" height="28" rx="6" fill="#f2c98a" fillOpacity="0.25" stroke="#f2c98a" strokeOpacity="0.6" />
      {/* Hanging Lantern Right */}
      <line x1="445" y1="0" x2="445" y2="95" stroke="#e8b873" strokeOpacity="0.4" strokeWidth="1.2" />
      <rect x="435" y="95" width="20" height="28" rx="6" fill="#f2c98a" fillOpacity="0.25" stroke="#f2c98a" strokeOpacity="0.6" />
    </svg>
  );
}
