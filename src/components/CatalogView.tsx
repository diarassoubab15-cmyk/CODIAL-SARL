import React, { useMemo, useState } from 'react';
import { MessageCircle, Search, SlidersHorizontal } from 'lucide-react';
import type { Category, Product, SiteSettings } from '../types';
import { buildWhatsAppUrl } from '../utils/format';
import { ProductCard } from './ProductCard';
import type { PageView } from './Navbar';

interface CatalogViewProps {
  settings: SiteSettings;
  categories: Category[];
  products: Product[];
  initialCategorySlug?: string;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onNavigate: (page: PageView) => void;
}

const TILE_DIMENSIONS = [
  '30 × 30 cm',
  '40 × 40 cm',
  '60 × 60 cm',
  '60 × 120 cm',
  '30 × 45 cm',
  '20 × 30 cm',
  '30 × 60 cm',
];

const TILE_FINISHES = ['Carreaux de sol', 'Carreaux muraux', 'Brillant', 'Mat'];

const SANITARY_SUBCATEGORIES = [
  'WC',
  'Lavabos',
  'Packs sanitaires',
  'Douches',
  'Robinets',
  'Accessoires de salle de bain',
];

export const CatalogView: React.FC<CatalogViewProps> = ({
  settings,
  categories,
  products,
  initialCategorySlug = 'all',
  onSelectProduct,
  onAddToCart,
  onNavigate,
}) => {
  const [selectedSlug, setSelectedSlug] = useState<string>(initialCategorySlug || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDimension, setSelectedDimension] = useState<string>('');
  const [selectedSubFilter, setSelectedSubFilter] = useState<string>('');

  const categoryBySlug: Record<string, Category> = {};
  const categoryById: Record<string, Category> = {};
  for (const c of categories) {
    categoryBySlug[c.slug] = c;
    categoryById[c.id] = c;
  }

  const activeCategory = selectedSlug !== 'all' ? categoryBySlug[selectedSlug] : undefined;

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (activeCategory && p.categoryId !== activeCategory.id) return false;
      if (selectedDimension) {
        const normDim = selectedDimension.replace(/\s+/g, '').toLowerCase();
        const prodDim = (p.dimensions + ' ' + p.name + ' ' + p.description)
          .replace(/\s+/g, '')
          .toLowerCase();
        if (!prodDim.includes(normDim)) return false;
      }
      if (selectedSubFilter) {
        const hay = `${p.subcategory} ${p.finish} ${p.name} ${p.description}`.toLowerCase();
        if (!hay.includes(selectedSubFilter.toLowerCase())) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${p.name} ${p.description} ${p.dimensions} ${p.finish} ${p.colorPattern} ${p.subcategory}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, activeCategory, selectedDimension, selectedSubFilter, searchQuery]);

  const isTiles = activeCategory?.slug === 'carreaux-faiences';
  const isSanitary = activeCategory?.slug === 'sanitaires';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#A97E2E] dark:text-[#DFBD76] tracking-wide">
          Catalogue CODIAL SARL
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#0B1B36] dark:text-white">
          {activeCategory ? activeCategory.name : 'Tous nos produits & matériaux'}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl">
          {activeCategory
            ? activeCategory.description
            : 'Consultez nos fiches produits, tarifs en FCFA et disponibilités à Sotuba, Bamako. Seuls les tarifs confirmés sont affichés.'}
        </p>
      </div>

      {/* Category Filter Tabs + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-[#1E3A66]">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-[#0D1D3A] rounded-lg">
          <button
            type="button"
            onClick={() => {
              setSelectedSlug('all');
              setSelectedDimension('');
              setSelectedSubFilter('');
            }}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              selectedSlug === 'all'
                ? 'bg-[#0B1B36] dark:bg-[#C89D48] text-white dark:text-[#061022]'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#0B1B36] dark:hover:text-white'
            }`}
          >
            Tous les univers
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedSlug(cat.slug);
                setSelectedDimension('');
                setSelectedSubFilter('');
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                selectedSlug === cat.slug
                  ? 'bg-[#0B1B36] dark:bg-[#C89D48] text-white dark:text-[#061022]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#0B1B36] dark:hover:text-white'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un modèle, dimension..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white dark:bg-[#0D1D3A] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg focus:outline-none focus:border-[#C89D48]"
          />
        </div>
      </div>

      {/* Category-specific Interactive Spec Filters (Tiles dimensions & Sanitary types) */}
      {(isTiles || selectedSlug === 'all') && (
        <div className="bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0B1B36] dark:text-white">
            <SlidersHorizontal className="w-4 h-4 text-[#A97E2E] dark:text-[#DFBD76]" />
            <span>Carreaux &amp; Faïences — Dimensions &amp; finitions de référence</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {TILE_DIMENSIONS.map((dim) => {
              const active = selectedDimension === dim;
              return (
                <button
                  key={dim}
                  type="button"
                  onClick={() => setSelectedDimension(active ? '' : dim)}
                  className={`px-3 py-1.5 rounded-md border text-xs font-mono transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#0B1B36] dark:bg-[#C89D48] text-[#DFBD76] dark:text-[#061022] border-[#0B1B36] dark:border-[#C89D48]'
                      : 'bg-slate-50 dark:bg-[#13294E] text-[#0B1B36] dark:text-slate-100 border-slate-200 dark:border-[#1E3A66] hover:border-[#C89D48]'
                  }`}
                >
                  {dim}
                </button>
              );
            })}
            {TILE_FINISHES.map((fin) => {
              const active = selectedSubFilter === fin;
              return (
                <button
                  key={fin}
                  type="button"
                  onClick={() => setSelectedSubFilter(active ? '' : fin)}
                  className={`px-3 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#C89D48] text-[#061022] border-[#C89D48]'
                      : 'bg-white dark:bg-[#0D1D3A] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#1E3A66] hover:border-[#C89D48]'
                  }`}
                >
                  {fin}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {isSanitary && (
        <div className="bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl p-5 sm:p-6 space-y-3">
          <p className="text-xs font-semibold text-[#0B1B36] dark:text-white">
            Équipements Sanitaires — Choisir une famille
          </p>
          <div className="flex flex-wrap gap-2">
            {SANITARY_SUBCATEGORIES.map((sub) => {
              const active = selectedSubFilter === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSelectedSubFilter(active ? '' : sub)}
                  className={`px-3 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#0B1B36] dark:bg-[#C89D48] text-white dark:text-[#061022] border-[#0B1B36]'
                      : 'bg-slate-50 dark:bg-[#13294E] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#1E3A66] hover:border-[#C89D48]'
                  }`}
                >
                  {sub}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Results Grid or Honest Showroom Inquiry Fallback */}
      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              category={categoryById[product.categoryId]}
              whatsappNumber={settings.whatsapp1}
              onSelect={onSelectProduct}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-2xl p-8 sm:p-12 text-center space-y-4">
          <h2 className="font-display text-3xl font-semibold text-[#0B1B36] dark:text-white">
            {selectedDimension
              ? `Modèles en ${selectedDimension} — Disponibilité & tarif en showroom`
              : activeCategory
                ? `${activeCategory.name} — Modèles sur confirmation`
                : 'Aucun article correspondant à votre filtre'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed">
            CODIAL SARL ne publie aucun tarif ni stock fictif. Pour connaître les modèles actuels,
            couleurs, dimensions et prix en FCFA disponibles à Sotuba (Bamako), contactez-nous
            directement sur WhatsApp ou demandez un devis.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <a
              href={buildWhatsAppUrl(
                settings.whatsapp1,
                `Bonjour CODIAL SARL, je souhaite connaître les modèles et tarifs disponibles pour : ${
                  [activeCategory?.name, selectedDimension, selectedSubFilter, searchQuery]
                    .filter(Boolean)
                    .join(' — ') || 'votre catalogue'
                }.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Demander les modèles sur WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-5 py-3 rounded-lg bg-[#0B1B36] dark:bg-[#C89D48] text-white dark:text-[#061022] text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
            >
              Demander un devis
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
