import React from 'react';
import { ArrowRight, Building2, Check, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { SiteSettings } from '../types';
import { buildWhatsAppUrl } from '../utils/format';
import { BrandMark } from './BrandMark';
import type { PageView } from './Navbar';

interface AboutViewProps {
  settings: SiteSettings;
  onNavigate: (page: PageView, categorySlug?: string) => void;
}

export const AboutView: React.FC<AboutViewProps> = ({ settings, onNavigate }) => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 space-y-5">
          <p className="text-xs font-semibold text-[#A97E2E] dark:text-[#DFBD76] tracking-wide">
            À propos de l’entreprise
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#0B1B36] dark:text-white leading-tight">
            {settings.companyName} — « {settings.slogan} »
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Implantée à <strong>{settings.location}</strong>, <strong>{settings.companyName}</strong>{' '}
            accompagne les particuliers, architectes, entrepreneurs et maîtres d’ouvrage dans la
            fourniture de matériaux de finition pour la construction et la rénovation au Mali.
          </p>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            {settings.welcomeText}
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('catalogue')}
              style={{ backgroundColor: 'var(--codial-primary)' }}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-white dark:text-[#061022] text-sm font-semibold hover:opacity-90 cursor-pointer"
            >
              <span>Découvrir le catalogue</span>
              <ArrowRight className="w-4 h-4 text-[#DFBD76] dark:text-[#061022]" />
            </button>
            <a
              href={buildWhatsAppUrl(
                settings.whatsapp1,
                `Bonjour ${settings.companyName}, je souhaite en savoir plus sur votre showroom à Sotuba.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Contacter sur WhatsApp</span>
            </a>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#0B1B36] text-white rounded-2xl p-8 space-y-6 border border-[#C89D48]/30">
          <BrandMark logoUrl={settings.logoUrl} size="lg" variant="light" />
          <dl className="space-y-4 pt-4 border-t border-white/15 text-sm">
            <div>
              <dt className="text-xs text-[#DFBD76]">Raison sociale</dt>
              <dd className="font-semibold text-white mt-0.5">{settings.companyName}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#DFBD76]">Localisation</dt>
              <dd className="text-slate-200 mt-0.5 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#DFBD76] shrink-0" />
                <span>{settings.location}</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#DFBD76]">Domaines d’activité</dt>
              <dd className="text-slate-200 mt-0.5 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#DFBD76] shrink-0" />
                <span>Carreaux, faïences, sanitaires et portes</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#DFBD76]">Téléphones directs</dt>
              <dd className="font-mono text-white mt-0.5 flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#DFBD76] shrink-0" />
                <span>
                  {settings.phone1} · {settings.phone2}
                </span>
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Nos spécialités */}
      <div className="bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-2xl p-7 sm:p-10 space-y-6">
        <h2 className="font-display text-3xl font-semibold text-[#0B1B36] dark:text-white">
          Nos cœurs d’activité à Bamako
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <h3 className="text-base font-semibold text-[#0B1B36] dark:text-white flex items-center gap-2">
              <Check className="w-4 h-4 text-[#A97E2E] dark:text-[#DFBD76]" />
              <span>Carreaux &amp; Faïences</span>
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Carreaux de sol et muraux, finitions brillantes et mates, proposés dans des formats
              variés (30×30, 40×40, 60×60, 60×120, 30×45, 20×30 et 30×60 cm).
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-base font-semibold text-[#0B1B36] dark:text-white flex items-center gap-2">
              <Check className="w-4 h-4 text-[#A97E2E] dark:text-[#DFBD76]" />
              <span>Sanitaires</span>
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              WC, lavabos, packs sanitaires complets (dont le Pack WC + Lavabo à 70 000 FCFA avec
              livraison gratuite à Bamako), douches, robinets et accessoires.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-base font-semibold text-[#0B1B36] dark:text-white flex items-center gap-2">
              <Check className="w-4 h-4 text-[#A97E2E] dark:text-[#DFBD76]" />
              <span>Portes &amp; Équipements</span>
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Sélection de portes pour intérieurs et entrées résidentielles ou professionnelles,
              complétée par d’autres matériaux selon vos besoins de chantier.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
