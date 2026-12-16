import React from 'react';
import { Lock, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { SiteSettings } from '../types';
import { buildWhatsAppUrl } from '../utils/format';
import { BrandMark } from './BrandMark';
import type { PageView } from './Navbar';
import { ThemeSwatches, type SitePalette } from './ThemeSwitcher';

interface FooterProps {
  settings: SiteSettings;
  onNavigate: (page: PageView, categorySlug?: string) => void;
  palette: SitePalette;
  onPaletteChange: (palette: SitePalette) => void;
}

export const Footer: React.FC<FooterProps> = ({
  settings,
  onNavigate,
  palette,
  onPaletteChange,
}) => {
  return (
    <footer className="bg-[#061022] text-slate-300 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-2 space-y-4">
          <BrandMark logoUrl={settings.logoUrl} size="md" variant="light" />
          <p className="font-display text-xl text-[#DFBD76]">« {settings.slogan} »</p>
          <p className="text-sm text-slate-400 max-w-md leading-relaxed">
            {settings.welcomeText}
          </p>
          <div className="pt-2 max-w-sm space-y-2">
            <p className="text-xs font-semibold text-white">Couleur du site</p>
            <ThemeSwatches palette={palette} onChange={onPaletteChange} />
          </div>
        </div>

        <div className="space-y-3 text-sm">
          <p className="font-semibold text-white">Navigation</p>
          <ul className="space-y-2">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('accueil')}
                className="hover:text-[#DFBD76] transition-colors cursor-pointer"
              >
                Accueil
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('catalogue')}
                className="hover:text-[#DFBD76] transition-colors cursor-pointer"
              >
                Catalogue produits
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('galerie')}
                className="hover:text-[#DFBD76] transition-colors cursor-pointer"
              >
                Galerie photographique
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('apropos')}
                className="hover:text-[#DFBD76] transition-colors cursor-pointer"
              >
                À propos de CODIAL SARL
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="hover:text-[#DFBD76] transition-colors cursor-pointer"
              >
                Contact &amp; Devis
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-3 text-sm">
          <p className="font-semibold text-white">Showroom &amp; Commandes</p>
          <div className="space-y-2.5 text-slate-300">
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#DFBD76] mt-0.5 shrink-0" />
              <span>{settings.location}</span>
            </p>
            <p className="flex items-center gap-2 font-mono">
              <Phone className="w-4 h-4 text-[#DFBD76] shrink-0" />
              <a href={`tel:${settings.phone1.replace(/\s+/g, '')}`} className="hover:text-white">
                {settings.phone1}
              </a>
            </p>
            <p className="flex items-center gap-2 font-mono">
              <Phone className="w-4 h-4 text-[#DFBD76] shrink-0" />
              <a href={`tel:${settings.phone2.replace(/\s+/g, '')}`} className="hover:text-white">
                {settings.phone2}
              </a>
            </p>
            <a
              href={buildWhatsAppUrl(settings.whatsapp1, `Bonjour ${settings.companyName}`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-emerald-400 hover:text-emerald-300 font-medium"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Commander sur WhatsApp</span>
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} {settings.companyName} · {settings.location}. Tous droits
            réservés.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="inline-flex items-center gap-1.5 text-slate-400 hover:text-[#DFBD76] transition-colors cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Administration</span>
          </button>
        </div>
      </div>
    </footer>
  );
};
