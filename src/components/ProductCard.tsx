import React from 'react';
import { CheckCircle2, Clock, MessageCircle, ShoppingBag, Truck } from 'lucide-react';
import type { Category, Product } from '../types';
import {
  buildProductWhatsAppMessage,
  buildWhatsAppUrl,
  formatFcfa,
  getAvailabilityLabel,
} from '../utils/format';
import { ArchitecturalProductFallback } from './BrandMark';

interface ProductCardProps {
  product: Product;
  category?: Category;
  whatsappNumber: string;
  onSelect: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  category,
  whatsappNumber,
  onSelect,
  onAddToCart,
}) => {
  const hasRealImage = product.images.length > 0;
  const priceLabel = formatFcfa(product.priceFcfa);
  const waHref = buildWhatsAppUrl(whatsappNumber, buildProductWhatsAppMessage(product, 1));

  return (
    <article className="card-3d-wrap h-full">
      <div className="card-3d-surface h-full flex flex-col bg-white dark:bg-[#0D1D3A] border border-slate-200/90 dark:border-[#1E3A66] rounded-xl overflow-hidden shadow-xs hover:shadow-md">
        <button
          type="button"
          onClick={() => onSelect(product)}
          className="relative aspect-[4/3] w-full overflow-hidden bg-[#0B1B36] text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C89D48]"
        >
          {hasRealImage ? (
            <img
              src={product.images[0]}
              alt={product.name}
              referrerPolicy="no-referrer"
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
            />
          ) : (
            <ArchitecturalProductFallback
              title={product.name}
              subtitle={product.subcategory || category?.name}
              priceLabel={priceLabel}
              compact
            />
          )}
        </button>

        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div>
            {/* Unboxed inline metadata per Zero-Pill Discipline */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span>{category?.name ?? 'Catalogue'}</span>
              {product.subcategory && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{product.subcategory}</span>
                </>
              )}
              {product.dimensions && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{product.dimensions}</span>
                </>
              )}
            </div>

            <h3 className="mt-1.5 text-base font-semibold text-[#0B1B36] dark:text-white leading-snug">
              <button
                type="button"
                onClick={() => onSelect(product)}
                className="text-left hover:text-[#A97E2E] dark:hover:text-[#DFBD76] transition-colors cursor-pointer"
              >
                {product.name}
              </button>
            </h3>

            {product.description && (
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                {product.description}
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-[#1E3A66] space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-mono text-base font-semibold text-[#0B1B36] dark:text-[#DFBD76] tabular-nums">
                {priceLabel}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                {product.availability === 'disponible' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <Clock className="w-3.5 h-3.5 text-[#A97E2E] dark:text-[#DFBD76] shrink-0" />
                )}
                <span>{getAvailabilityLabel(product.availability)}</span>
              </span>
            </div>

            {product.freeDeliveryBamako && (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A97E2E] dark:text-[#DFBD76]">
                <Truck className="w-3.5 h-3.5 shrink-0" />
                <span>Livraison gratuite à Bamako</span>
              </p>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onAddToCart(product)}
                disabled={product.availability === 'rupture'}
                style={{ backgroundColor: 'var(--codial-primary)' }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-white dark:text-[#061022] text-xs font-semibold hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed transition-opacity cursor-pointer whitespace-nowrap"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#DFBD76] dark:text-[#061022]" />
                <span>Commander</span>
              </button>
              <button
                type="button"
                onClick={() => onSelect(product)}
                className="px-3 py-2.5 rounded-lg border border-slate-200 dark:border-[#1E3A66] text-[#0B1B36] dark:text-white text-xs font-semibold hover:bg-slate-50 dark:hover:bg-[#13294E] transition-colors cursor-pointer whitespace-nowrap"
              >
                Détails
              </button>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Commander ${product.name} sur WhatsApp`}
                title="Commander sur WhatsApp"
                className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-emerald-200 dark:border-emerald-700/60 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 transition-colors shrink-0"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
