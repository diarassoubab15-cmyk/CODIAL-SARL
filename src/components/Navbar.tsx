import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { ThemeSwatches, type SitePalette } from './ThemeSwitcher';

export type PageView =
  | 'accueil'
  | 'catalogue'
  | 'galerie'
  | 'apropos'
  | 'contact'
  | 'admin';

interface NavbarProps {
  currentPage: PageView;
  onNavigate: (page: PageView, categorySlug?: string) => void;
  cartCount: number;
  onOpenCart: () => void;
  logoUrl?: string;
  palette: SitePalette;
  onPaletteChange: (palette: SitePalette) => void;
}

const NAV_ITEMS: Array<{ id: PageView; label: string }> = [
  { id: 'accueil', label: 'Accueil' },
  { id: 'catalogue', label: 'Catalogue' },
  { id: 'galerie', label: 'Galerie' },
  { id: 'apropos', label: 'À propos' },
  { id: 'contact', label: 'Contact' },
];

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  cartCount,
  onOpenCart,
  logoUrl,
  palette,
  onPaletteChange,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page: PageView) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0B1B36]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-[#1E3A66]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark with official CODIAL SARL logo */}
        <a
          href="#accueil"
          onClick={(e) => {
            e.preventDefault();
            handleNav('accueil');
          }}
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C89D48] rounded-sm whitespace-nowrap shrink-0"
        >
          <BrandMark logoUrl={logoUrl} size="sm" variant="dark" />
        </a>

        {/* Zone 2: 5 concise single-line text navigation links */}
        <nav
          aria-label="Navigation principale"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          {NAV_ITEMS.map((item) => {
            const active = currentPage === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.id);
                }}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'text-[#0B1B36] dark:text-[#DFBD76] font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#0B1B36] dark:hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#C89D48]" />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            style={{ backgroundColor: 'var(--codial-primary)' }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white dark:text-[#061022] hover:opacity-90 rounded-lg transition-opacity cursor-pointer whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C89D48]"
          >
            <ShoppingBag className="w-4 h-4 text-[#DFBD76] dark:text-[#061022]" />
            <span>Panier</span>
            <span className="font-mono tabular-nums text-[#DFBD76] dark:text-[#061022]">
              ({cartCount})
            </span>
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 text-[#0B1B36] dark:text-white hover:bg-slate-100 dark:hover:bg-[#13294E] rounded-lg cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer with Navigation + Couleur du site selector */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-[#1E3A66] bg-white dark:bg-[#0B1B36] px-4 py-4 space-y-2 max-h-[80vh] overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-3 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0B1B36] dark:bg-[#C89D48] text-white dark:text-[#061022]'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#13294E]'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          <div className="pt-3 mt-2 border-t border-slate-100 dark:border-[#1E3A66] space-y-2">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-300 px-1">
              Couleur du site
            </p>
            <ThemeSwatches
              palette={palette}
              onChange={(p) => {
                onPaletteChange(p);
                setMobileOpen(false);
              }}
            />
          </div>

          <button
            type="button"
            onClick={() => handleNav('admin')}
            className={`w-full text-left px-3 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer border-t border-slate-100 dark:border-[#1E3A66] mt-2 pt-3 ${
              currentPage === 'admin'
                ? 'bg-[#0B1B36] dark:bg-[#C89D48] text-white dark:text-[#061022]'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#13294E]'
            }`}
          >
            Espace Administrateur
          </button>
        </div>
      )}
    </header>
  );
};
