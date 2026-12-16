import React, { useMemo, useState } from 'react';
import { Camera, Maximize2, X } from 'lucide-react';
import type { GalleryItem } from '../types';

interface GalleryViewProps {
  gallery: GalleryItem[];
}

export const GalleryView: React.FC<GalleryViewProps> = ({ gallery }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [onlyRealPhotos, setOnlyRealPhotos] = useState<boolean>(false);
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const g of gallery) {
      if (g.category) set.add(g.category);
    }
    return Array.from(set);
  }, [gallery]);

  const filtered = useMemo(() => {
    return gallery.filter((g) => {
      if (onlyRealPhotos && !g.isRealPhoto) return false;
      if (selectedCategory !== 'all' && g.category !== selectedCategory) return false;
      return true;
    });
  }, [gallery, selectedCategory, onlyRealPhotos]);

  const realCount = gallery.filter((g) => g.isRealPhoto).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold text-[#A97E2E] dark:text-[#DFBD76] tracking-wide">
            Galerie CODIAL SARL
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#0B1B36] dark:text-white">
            Galerie Photographique
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Découvrez nos revêtements, sanitaires, portes et espaces de vie. Par souci de
            transparence, les visuels d’illustration d’ambiance sont clairement distingués des
            photographies réelles publiées par CODIAL SARL.
          </p>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-300 font-mono tabular-nums">
          {realCount} photo{realCount > 1 ? 's' : ''} réelle{realCount > 1 ? 's' : ''} ·{' '}
          {gallery.length} visuel{gallery.length > 1 ? 's' : ''} au total
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-200 dark:border-[#1E3A66]">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-[#0D1D3A] rounded-lg">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#0B1B36] dark:bg-[#C89D48] text-white dark:text-[#061022]'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#0B1B36] dark:hover:text-white'
            }`}
          >
            Toutes
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#0B1B36] dark:bg-[#C89D48] text-white dark:text-[#061022]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#0B1B36] dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setOnlyRealPhotos((v) => !v)}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
            onlyRealPhotos
              ? 'bg-[#0B1B36] dark:bg-[#C89D48] text-[#DFBD76] dark:text-[#061022] border-[#0B1B36] dark:border-[#C89D48]'
              : 'bg-white dark:bg-[#0D1D3A] text-[#0B1B36] dark:text-white border-slate-200 dark:border-[#1E3A66] hover:border-[#C89D48]'
          }`}
        >
          <Camera className="w-3.5 h-3.5" />
          <span>Photos réelles uniquement ({realCount})</span>
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl p-10 text-center space-y-2">
          <p className="font-display text-2xl text-[#0B1B36] dark:text-white">
            Aucune photographie dans ce filtre pour le moment
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            L’administrateur CODIAL SARL peut importer les photographies réelles publiées sur
            Facebook directement depuis l’espace d’administration.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <figure
              key={item.id}
              className="group bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl overflow-hidden shadow-xs hover:shadow-md transition-shadow"
            >
              <button
                type="button"
                onClick={() => setLightboxItem(item)}
                className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-[#061022] block cursor-pointer"
              >
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <span className="absolute bottom-3 right-3 inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#061022]/80 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                  <Maximize2 className="w-4 h-4" />
                </span>
              </button>
              <figcaption className="p-4 space-y-1">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      item.isRealPhoto
                        ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                        : 'text-slate-500 dark:text-slate-400'
                    }
                  >
                    {item.isRealPhoto ? 'Photo réelle CODIAL SARL' : 'Illustration d’ambiance'}
                  </span>
                </div>
                <h2 className="text-base font-semibold text-[#0B1B36] dark:text-white">
                  {item.title}
                </h2>
                {item.description && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.description}
                  </p>
                )}
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          onClick={() => setLightboxItem(null)}
          className="fixed inset-0 z-50 bg-[#061022]/90 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full bg-white dark:bg-[#0D1D3A] border border-transparent dark:border-[#1E3A66] rounded-2xl overflow-hidden shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              aria-label="Fermer l'image"
              className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-white/95 dark:bg-[#0B1B36] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] inline-flex items-center justify-center shadow-sm cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="bg-[#061022] max-h-[70vh] flex items-center justify-center">
              <img
                src={lightboxItem.imageUrl}
                alt={lightboxItem.title}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-auto object-contain"
              />
            </div>
            <div className="p-5">
              <p className="text-xs text-[#A97E2E] dark:text-[#DFBD76] font-medium">
                {lightboxItem.category} ·{' '}
                {lightboxItem.isRealPhoto ? 'Photo réelle CODIAL SARL' : 'Illustration d’ambiance'}
              </p>
              <h3 className="font-display text-2xl font-semibold text-[#0B1B36] dark:text-white mt-0.5">
                {lightboxItem.title}
              </h3>
              {lightboxItem.description && (
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                  {lightboxItem.description}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
