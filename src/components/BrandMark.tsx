import React from 'react';

export const OFFICIAL_CODIAL_LOGO =
  '/assets/aistudio/file_000000007c088210a79c5937b52d5665_a321281c.png';

interface BrandMarkProps {
  logoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'dark' | 'light';
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  logoUrl,
  size = 'md',
  variant = 'dark',
}) => {
  const activeLogo = logoUrl && logoUrl.trim().length > 0 ? logoUrl : OFFICIAL_CODIAL_LOGO;
  const iconDim = size === 'sm' ? 'h-10 w-10' : size === 'lg' ? 'h-16 w-16' : 'h-11 w-11';
  const textSize =
    size === 'sm' ? 'text-base sm:text-lg' : size === 'lg' ? 'text-2xl' : 'text-lg';
  const textColor =
    variant === 'light' ? 'text-white' : 'text-[#0B1B36] dark:text-white';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <img
        src={activeLogo}
        alt="Logo officiel CODIAL SARL"
        referrerPolicy="no-referrer"
        className={`${iconDim} object-contain shrink-0 rounded-full bg-white p-0.5 ring-1 ring-[#C89D48]/50`}
      />
      <span className={`font-display font-bold tracking-wide ${textSize} ${textColor}`}>
        CODIAL SARL
      </span>
    </span>
  );
};

interface ArchitecturalProductFallbackProps {
  title: string;
  subtitle?: string;
  priceLabel?: string;
  compact?: boolean;
}

export const ArchitecturalProductFallback: React.FC<ArchitecturalProductFallbackProps> = ({
  title,
  subtitle,
  priceLabel,
  compact = false,
}) => {
  return (
    <div className="relative w-full h-full bg-gradient-to-br from-[#0B1B36] via-[#102549] to-[#071226] text-white flex flex-col justify-between p-5 overflow-hidden select-none">
      <svg
        className="absolute inset-0 w-full h-full opacity-15 pointer-events-none"
        viewBox="0 0 400 300"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <pattern id="codial-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#DFBD76" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="400" height="300" fill="url(#codial-grid)" />
        <rect x="48" y="36" width="304" height="228" stroke="#C89D48" strokeWidth="1" />
      </svg>

      <div className="relative flex items-center justify-between text-xs text-[#DFBD76] tracking-wide">
        <span className="inline-flex items-center gap-2">
          <img
            src={OFFICIAL_CODIAL_LOGO}
            alt=""
            className="w-6 h-6 rounded-full bg-white object-contain"
          />
          <span>CODIAL SARL</span>
        </span>
        <span>Sotuba · Bamako</span>
      </div>

      <div className="relative my-auto py-3 flex flex-col items-center text-center">
        <svg
          viewBox="0 0 88 56"
          fill="none"
          className={compact ? 'w-16 h-10 mb-2' : 'w-24 h-14 mb-3'}
          aria-hidden="true"
        >
          <rect x="8" y="14" width="14" height="22" rx="2" stroke="#DFBD76" strokeWidth="1.6" />
          <path d="M22 24H39C39 32 34 39 27 40H14" stroke="#FFFFFF" strokeWidth="1.6" />
          <path d="M16 40V48H31V40" stroke="#DFBD76" strokeWidth="1.5" />
          <path d="M52 22H78C78 29 72 34 65 34C58 34 52 29 52 22Z" stroke="#FFFFFF" strokeWidth="1.6" />
          <path d="M61 34V48H69V34" stroke="#DFBD76" strokeWidth="1.5" />
          <path d="M65 14V22" stroke="#C89D48" strokeWidth="1.6" />
        </svg>
        <p className={`font-display font-semibold text-white leading-tight ${compact ? 'text-lg' : 'text-2xl'}`}>
          {title}
        </p>
        {subtitle && (
          <p className="mt-1 text-xs text-slate-300 max-w-xs">{subtitle}</p>
        )}
      </div>

      <div className="relative flex items-center justify-between pt-3 border-t border-white/15 text-xs">
        <span className="text-slate-300">Visuel officiel à importer</span>
        {priceLabel && (
          <span className="font-mono font-semibold text-[#DFBD76] tabular-nums">
            {priceLabel}
          </span>
        )}
      </div>
    </div>
  );
};
