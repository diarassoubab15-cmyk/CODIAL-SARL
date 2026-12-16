import React, { useState } from 'react';
import { Check, Palette, X } from 'lucide-react';

export type SitePalette = 'navy-gold' | 'dark-navy' | 'ivory-gold' | 'royal-cobalt';

export const PALETTE_OPTIONS: Array<{
  id: SitePalette;
  label: string;
  description: string;
  swatches: [string, string, string];
  isDark: boolean;
}> = [
  {
    id: 'navy-gold',
    label: 'Marine & Or',
    description: 'Thème officiel clair',
    swatches: ['#F8F8FA', '#0B1B36', '#C89D48'],
    isDark: false,
  },
  {
    id: 'dark-navy',
    label: 'Nuit Marine',
    description: 'Mode sombre élégant',
    swatches: ['#061022', '#0D1D3A', '#DFBD76'],
    isDark: true,
  },
  {
    id: 'ivory-gold',
    label: 'Ivoire & Or',
    description: 'Pierre chaude & dorée',
    swatches: ['#FAF7F0', '#1F2937', '#B8862D'],
    isDark: false,
  },
  {
    id: 'royal-cobalt',
    label: 'Bleu Royal',
    description: 'Bleu architectural',
    swatches: ['#F4F7FC', '#143678', '#C89D48'],
    isDark: false,
  },
];

export function applyPaletteToDom(palette: SitePalette): void {
  const root = document.documentElement;
  if (palette === 'dark-navy') {
    root.classList.add('dark');
    root.removeAttribute('data-palette');
  } else {
    root.classList.remove('dark');
    if (palette === 'navy-gold') {
      root.removeAttribute('data-palette');
    } else {
      root.setAttribute('data-palette', palette);
    }
  }
}

interface ThemeSwatchesProps {
  palette: SitePalette;
  onChange: (palette: SitePalette) => void;
}

export const ThemeSwatches: React.FC<ThemeSwatchesProps> = ({ palette, onChange }) => {
  return (
    <div className="grid grid-cols-2 gap-2">
      {PALETTE_OPTIONS.map((opt) => {
        const active = palette === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
              active
                ? 'border-[#C89D48] bg-[#F7EFDC]/60 dark:bg-[#13294E] text-[#0B1B36] dark:text-white'
                : 'border-slate-200 dark:border-[#1E3A66] bg-white dark:bg-[#0D1D3A] text-slate-700 dark:text-slate-200 hover:border-[#C89D48]'
            }`}
          >
            <span className="inline-flex -space-x-1 shrink-0">
              {opt.swatches.map((hex, i) => (
                <span
                  key={i}
                  style={{ backgroundColor: hex }}
                  className="w-4 h-4 rounded-full ring-1 ring-black/15"
                />
              ))}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold truncate">{opt.label}</span>
            </span>
            {active && <Check className="w-3.5 h-3.5 text-[#A97E2E] dark:text-[#DFBD76] shrink-0" />}
          </button>
        );
      })}
    </div>
  );
};

interface FloatingThemeSwitcherProps {
  palette: SitePalette;
  onChange: (palette: SitePalette) => void;
}

export const FloatingThemeSwitcher: React.FC<FloatingThemeSwitcherProps> = ({
  palette,
  onChange,
}) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="fixed bottom-4 right-4 z-30">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Changer la couleur du site"
          aria-expanded={open}
          className="h-11 px-4 rounded-full bg-[#0B1B36] dark:bg-[#C89D48] text-white dark:text-[#061022] shadow-lg border border-[#C89D48]/50 inline-flex items-center gap-2 text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer"
        >
          <Palette className="w-4 h-4 text-[#DFBD76] dark:text-[#061022]" />
          <span>Couleur du site</span>
        </button>
      </div>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Choisir la couleur du site"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 bg-[#061022]/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm bg-white dark:bg-[#0D1D3A] text-[#0B1B36] dark:text-white rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-[#1E3A66] p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-[#C89D48]" />
                <h3 className="font-display text-xl font-semibold">
                  Apparence &amp; Couleur
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer"
                className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-[#13294E] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300">
              Choisissez la palette de couleurs de votre choix sur ce téléphone ou ordinateur.
            </p>

            <ThemeSwatches
              palette={palette}
              onChange={(next) => {
                onChange(next);
                setOpen(false);
              }}
            />
          </div>
        </div>
      )}
    </>
  );
};
