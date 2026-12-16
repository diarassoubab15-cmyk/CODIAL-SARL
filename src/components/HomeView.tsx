import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Compass,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import type { Category, Poster, Product, SiteSettings } from '../types';
import { buildWhatsAppUrl } from '../utils/format';
import { ArchitecturalProductFallback } from './BrandMark';
import { ProductCard } from './ProductCard';
import { ShowroomMap } from './ShowroomMap';
import type { PageView } from './Navbar';

interface HomeViewProps {
  settings: SiteSettings;
  categories: Category[];
  products: Product[];
  posters: Poster[];
  onNavigate: (page: PageView, categorySlug?: string) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  settings,
  categories,
  products,
  posters,
  onNavigate,
  onSelectProduct,
  onAddToCart,
}) => {
  const categoryMap: Record<string, Category> = {};
  for (const c of categories) {
    categoryMap[c.id] = c;
  }

  const featuredOffers = products.filter((p) => p.isFeaturedOffer);
  const popularProducts = products.filter((p) => p.isPopular);
  const displayProducts =
    featuredOffers.length > 0 || popularProducts.length > 0
      ? Array.from(new Set([...featuredOffers, ...popularProducts]))
      : products.slice(0, 6);

  const generalWaHref = buildWhatsAppUrl(
    settings.whatsapp1,
    `Bonjour ${settings.companyName}, je souhaite découvrir vos produits disponibles à Sotuba, Bamako et passer commande.`
  );

  return (
    <div className="space-y-20 pb-20">
      {/* 1. Hero Architectural Banner */}
      <section className="relative bg-[#061022] text-white overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={settings.heroImageUrl}
            alt="Intérieur moderne carrelé — CODIAL SARL"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#061022]/92 via-[#0B1B36]/75 to-[#061022]/35" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-32">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl space-y-6"
          >
            <p className="text-xs sm:text-sm font-medium text-[#DFBD76] tracking-wide">
              {settings.companyName} · {settings.location}
            </p>

            <h1
              className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-white leading-[1.08]"
              style={{ textWrap: 'balance' }}
            >
              « {settings.slogan} »
            </h1>

            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
              {settings.welcomeText}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('catalogue')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#C89D48] text-[#061022] text-sm font-semibold hover:bg-[#DFBD76] transition-colors cursor-pointer"
              >
                <span>Découvrir nos produits</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href={generalWaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-white/10 backdrop-blur-xs border border-white/25 text-white text-sm font-semibold hover:bg-white/20 transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#DFBD76]" />
                <span>Commander sur WhatsApp</span>
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Catégories principales */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold text-[#A97E2E] dark:text-[#DFBD76] tracking-wide">
              Univers CODIAL SARL
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B1B36] dark:text-white mt-1">
              Catégories principales
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('catalogue')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B1B36] dark:text-[#DFBD76] hover:text-[#A97E2E] transition-colors cursor-pointer"
          >
            <span>Explorer tout le catalogue</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((cat, idx) => (
            <motion.button
              key={cat.id}
              type="button"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: idx * 0.05 }}
              onClick={() => onNavigate('catalogue', cat.slug)}
              className="card-3d-wrap text-left cursor-pointer group focus:outline-none"
            >
              <div className="card-3d-surface h-full bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl overflow-hidden flex flex-col shadow-xs group-hover:shadow-md">
                <div className="relative aspect-[4/3] w-full bg-[#0B1B36] overflow-hidden">
                  {cat.imageUrl ? (
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  ) : (
                    <ArchitecturalProductFallback
                      title={cat.name}
                      subtitle={cat.subtitle}
                      compact
                    />
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs text-[#A97E2E] dark:text-[#DFBD76] font-medium">
                      {cat.subtitle}
                    </p>
                    <h3 className="font-display text-2xl font-semibold text-[#0B1B36] dark:text-white mt-1">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 line-clamp-3 leading-relaxed">
                      {cat.description}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#1E3A66] flex items-center justify-between text-xs font-semibold text-[#0B1B36] dark:text-[#DFBD76] group-hover:text-[#A97E2E]">
                    <span>Voir la catégorie</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      {/* 3. Nos meilleures offres & Produits populaires */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#A97E2E] dark:text-[#DFBD76] tracking-wide">
              Sélection Officielle
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B1B36] dark:text-white mt-1">
              Nos meilleures offres &amp; produits populaires
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('catalogue')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B1B36] dark:text-[#DFBD76] hover:text-[#A97E2E] transition-colors cursor-pointer"
          >
            <span>Voir toutes les fiches produits</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Official Promotional Posters (Affiches publicitaires) */}
        {posters.length > 0 && (
          <div className="grid grid-cols-1 gap-6">
            {posters.map((poster) => {
              const linked = poster.linkedProductId
                ? products.find((p) => p.id === poster.linkedProductId)
                : undefined;
              return (
                <div
                  key={poster.id}
                  className="rounded-2xl overflow-hidden bg-[#0B1B36] text-white border border-[#C89D48]/35 grid grid-cols-1 lg:grid-cols-12 items-stretch"
                >
                  <div className="lg:col-span-5 min-h-[240px]">
                    {poster.imageUrl ? (
                      <img
                        src={poster.imageUrl}
                        alt={poster.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ArchitecturalProductFallback
                        title={poster.title}
                        subtitle={poster.subtitle}
                        priceLabel={poster.priceLabel}
                      />
                    )}
                  </div>
                  <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center gap-4">
                    {poster.badgeText && (
                      <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#DFBD76]">
                        <Truck className="w-4 h-4" />
                        <span>{poster.badgeText}</span>
                      </p>
                    )}
                    <h3 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                      {poster.title}
                    </h3>
                    {poster.subtitle && (
                      <p className="text-sm sm:text-base text-slate-300">{poster.subtitle}</p>
                    )}
                    {poster.priceLabel && (
                      <p className="font-mono text-2xl sm:text-3xl font-bold text-[#DFBD76] tabular-nums">
                        {poster.priceLabel}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      {linked && (
                        <>
                          <button
                            type="button"
                            onClick={() => onAddToCart(linked)}
                            className="px-5 py-3 rounded-lg bg-[#C89D48] text-[#061022] text-sm font-semibold hover:bg-[#DFBD76] transition-colors cursor-pointer"
                          >
                            Ajouter au panier
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectProduct(linked)}
                            className="px-5 py-3 rounded-lg border border-white/25 text-white text-sm font-semibold hover:bg-white/10 transition-colors cursor-pointer"
                          >
                            Voir la fiche complète
                          </button>
                        </>
                      )}
                      <a
                        href={buildWhatsAppUrl(
                          settings.whatsapp1,
                          `Bonjour CODIAL SARL, je souhaite commander l'offre : ${poster.title} (${poster.priceLabel}).`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Commander sur WhatsApp</span>
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Featured / Popular Product Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              category={categoryMap[product.categoryId]}
              whatsappNumber={settings.whatsapp1}
              onSelect={onSelectProduct}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      </section>

      {/* 4. Pourquoi choisir CODIAL SARL ? */}
      <section className="bg-[#0B1B36] dark:border-y dark:border-[#1E3A66] text-white py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold text-[#DFBD76] tracking-wide">
              Engagements
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white mt-1">
              Pourquoi choisir CODIAL SARL ?
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 rounded-xl bg-white/5 border border-white/10 space-y-3">
              <Sparkles className="w-5 h-5 text-[#DFBD76]" />
              <h3 className="text-base font-semibold text-white">Finitions &amp; choix variés</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Carreaux brillants et mats multi-formats, faïences, packs sanitaires et portes
                adaptés aux intérieurs modernes à Bamako.
              </p>
            </div>

            <div className="p-6 rounded-xl bg-white/5 border border-white/10 space-y-3">
              <ShieldCheck className="w-5 h-5 text-[#DFBD76]" />
              <h3 className="text-base font-semibold text-white">Transparence tarifaire</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Des offres claires en FCFA comme notre Pack Sanitaire WC + Lavabo à 70 000 FCFA,
                sans frais cachés ni estimations fictives.
              </p>
            </div>

            <div className="p-6 rounded-xl bg-white/5 border border-white/10 space-y-3">
              <Truck className="w-5 h-5 text-[#DFBD76]" />
              <h3 className="text-base font-semibold text-white">Livraison à Bamako</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                {settings.deliveryNote}
              </p>
            </div>

            <div className="p-6 rounded-xl bg-white/5 border border-white/10 space-y-3">
              <Compass className="w-5 h-5 text-[#DFBD76]" />
              <h3 className="text-base font-semibold text-white">Showroom à Sotuba</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Accueil direct à Sotuba, Bamako, Mali et réponse rapide par téléphone ou WhatsApp
                pour vos devis de chantier.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Contact & Carte de localisation */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl p-7 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <p className="text-xs font-semibold text-[#A97E2E] dark:text-[#DFBD76] tracking-wide">
                Nous rendre visite
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B1B36] dark:text-white">
                {settings.companyName} — {settings.location}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Besoin d’un renseignement sur nos carreaux, sanitaires ou portes ? Contactez notre
                équipe directement par appel, WhatsApp ou formulaire de devis.
              </p>

              <div className="space-y-3 pt-2 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#A97E2E] dark:text-[#DFBD76] mt-1 shrink-0" />
                  <span className="text-slate-700 dark:text-slate-200">{settings.addressDetail}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-[#A97E2E] dark:text-[#DFBD76] shrink-0" />
                  <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[#0B1B36] dark:text-white">
                    <a href={`tel:${settings.phone1.replace(/\s+/g, '')}`} className="hover:underline">
                      {settings.phone1}
                    </a>
                    <a href={`tel:${settings.phone2.replace(/\s+/g, '')}`} className="hover:underline">
                      {settings.phone2}
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                style={{ backgroundColor: 'var(--codial-primary)' }}
                className="px-5 py-3 rounded-lg text-white dark:text-[#061022] text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                Demander un devis
              </button>
              <a
                href={generalWaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-7">
            <ShowroomMap settings={settings} />
          </div>
        </div>
      </section>
    </div>
  );
};
