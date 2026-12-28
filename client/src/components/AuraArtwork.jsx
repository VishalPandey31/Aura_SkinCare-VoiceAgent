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
        fill="rgba(232,184,115,0.18)"
      />
      <path
        d="M32 42C22 36 16 26 18 16C25 20 30 28 32 42Z"
        stroke="url(#aura-gold)"
        strokeWidth="2.2"
        fill="rgba(232,184,115,0.12)"
      />
      <path
        d="M32 42C42 36 48 26 46 16C39 20 34 28 32 42Z"
        stroke="url(#aura-gold)"
        strokeWidth="2.2"
        fill="rgba(232,184,115,0.12)"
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

export function BeautyTechIllustration({ className = 'w-full h-36' }) {
  return (
    <svg viewBox="0 0 220 140" fill="none" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="beauty-glow" cx="35%" cy="65%" r="60%">
          <stop offset="0%" stopColor="#e8b873" stopOpacity="0.28" />
          <stop offset="65%" stopColor="#9333ea" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#160c1d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="gold-line" x1="0" y1="0" x2="200" y2="140" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde6b2" stopOpacity="0.7" />
          <stop offset="50%" stopColor="#e8b873" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#c084fc" stopOpacity="0.3" />
        </linearGradient>
      </defs>
      <rect width="220" height="140" fill="url(#beauty-glow)" />
      {/* Graceful continuous fine-line woman profile & flowing hair */}
      <path
        d="M68 134C74 118 82 112 86 98C90 86 84 78 90 66C95 56 105 52 103 40C101 29 90 24 78 26C64 28 52 40 50 56C47 78 58 96 42 122"
        stroke="url(#gold-line)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M90 66C96 68 100 66 102 62M103 52C107 52 109 55 106 58"
        stroke="url(#gold-line)"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      {/* Delicate floral bloom near hair */}
      <path
        d="M52 40C44 34 44 22 52 18C60 22 60 34 52 40ZM52 40C42 40 34 33 34 25C42 25 48 31 52 40ZM52 40C62 40 70 33 70 25C62 25 56 31 52 40Z"
        stroke="#f2c98a"
        strokeOpacity="0.6"
        strokeWidth="1.2"
        fill="rgba(242,201,138,0.08)"
      />
      {/* Subtle swirling silk curves */}
      <path
        d="M12 118C38 108 58 124 88 128"
        stroke="#e8b873"
        strokeOpacity="0.25"
        strokeWidth="1.2"
      />
      <circle cx="155" cy="34" r="1.5" fill="#fde6b2" fillOpacity="0.7" />
      <circle cx="182" cy="48" r="1" fill="#fde6b2" fillOpacity="0.5" />
    </svg>
  );
}

export function PeachHeaderPalaceArt() {
  return (
    <svg
      viewBox="0 0 900 180"
      fill="none"
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="palace-mist" x1="0" y1="0" x2="0" y2="180" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d9a594" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#f6e3d8" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Soft misty sandstone palace silhouette in background */}
      <path
        d="M460 180V125H495V96L510 78L525 96V125H560V98C560 72 588 60 600 42C612 60 640 72 640 98V125H678V86L695 66L712 86V125H750V94C750 68 775 58 786 42C797 58 822 68 822 94V125H862V95L880 76L900 95V180H460Z"
        fill="url(#palace-mist)"
      />
      {/* Delicate botanical cherry/lotus branch right corner */}
      <path
        d="M900 12C855 34 815 58 775 72M840 38C825 56 815 74 800 84"
        stroke="#9b5c58"
        strokeOpacity="0.25"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="842" cy="36" r="8" fill="#eba4a9" fillOpacity="0.45" />
      <circle cx="816" cy="54" r="6" fill="#f3b8bc" fillOpacity="0.5" />
      <circle cx="798" cy="82" r="7" fill="#eba4a9" fillOpacity="0.4" />
      <circle cx="775" cy="70" r="5" fill="#f3b8bc" fillOpacity="0.45" />
    </svg>
  );
}

export function LotusBlossomAccent({ className = 'w-14 h-12' }) {
  return (
    <svg viewBox="0 0 80 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="pink-lotus" x1="40" y1="8" x2="40" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fbcfe8" />
          <stop offset="55%" stopColor="#ec4899" />
          <stop offset="100%" stopColor="#831843" />
        </linearGradient>
      </defs>
      <path d="M40 10C32 22 32 38 40 50C48 38 48 22 40 10Z" fill="url(#pink-lotus)" fillOpacity="0.9" />
      <path d="M40 50C26 42 20 28 23 18C32 24 37 35 40 50Z" fill="url(#pink-lotus)" fillOpacity="0.75" />
      <path d="M40 50C54 42 60 28 57 18C48 24 43 35 40 50Z" fill="url(#pink-lotus)" fillOpacity="0.75" />
      <path d="M40 52C22 50 12 41 11 30C22 32 32 40 40 52Z" fill="url(#pink-lotus)" fillOpacity="0.6" />
      <path d="M40 52C58 50 68 41 69 30C58 32 48 40 40 52Z" fill="url(#pink-lotus)" fillOpacity="0.6" />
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
          <stop offset="0%" stopColor="#a855f7" stopOpacity="0.35" />
          <stop offset="65%" stopColor="#3b1647" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#160c1d" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="600" height="420" fill="url(#arch-glow)" />
      <path
        d="M110 420V195C110 140 165 100 225 82C265 70 285 45 300 28C315 45 335 70 375 82C435 100 490 140 490 195V420"
        stroke="#e8b873"
        strokeOpacity="0.3"
        strokeWidth="1.6"
      />
      <line x1="155" y1="0" x2="155" y2="95" stroke="#e8b873" strokeOpacity="0.4" strokeWidth="1.2" />
      <rect x="145" y="95" width="20" height="28" rx="6" fill="#f2c98a" fillOpacity="0.25" stroke="#f2c98a" strokeOpacity="0.6" />
      <line x1="445" y1="0" x2="445" y2="95" stroke="#e8b873" strokeOpacity="0.4" strokeWidth="1.2" />
      <rect x="435" y="95" width="20" height="28" rx="6" fill="#f2c98a" fillOpacity="0.25" stroke="#f2c98a" strokeOpacity="0.6" />
    </svg>
  );
}
