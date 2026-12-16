import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import type { Category, Product, StorefrontData } from './types';
import { Navbar, type PageView } from './components/Navbar';
import { HomeView } from './components/HomeView';
import { CatalogView } from './components/CatalogView';
import { GalleryView } from './components/GalleryView';
import { AboutView } from './components/AboutView';
import { ContactView } from './components/ContactView';
import { AdminView } from './components/AdminView';
import { ProductModal } from './components/ProductModal';
import { CartDrawer, type CartItem } from './components/CartDrawer';
import { Footer } from './components/Footer';
import {
  applyPaletteToDom,
  FloatingThemeSwitcher,
  type SitePalette,
} from './components/ThemeSwitcher';

const CART_STORAGE_KEY = 'codial_cart_v1';
const PALETTE_STORAGE_KEY = 'codial_theme_palette_v1';

export default function App() {
  const [storefront, setStorefront] = useState<StorefrontData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<PageView>('accueil');
  const [catalogCategorySlug, setCatalogCategorySlug] = useState<string>('all');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [promoDismissed, setPromoDismissed] = useState(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [palette, setPalette] = useState<SitePalette>(() => {
    try {
      const saved = localStorage.getItem(PALETTE_STORAGE_KEY) as SitePalette | null;
      if (
        saved === 'navy-gold' ||
        saved === 'dark-navy' ||
        saved === 'ivory-gold' ||
        saved === 'royal-cobalt'
      ) {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'navy-gold';
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    applyPaletteToDom(palette);
    try {
      localStorage.setItem(PALETTE_STORAGE_KEY, palette);
    } catch {
      // ignore storage errors
    }
  }, [palette]);

  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  const fetchStorefront = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront');
      if (!res.ok) throw new Error('Chargement impossible');
      const data = (await res.json()) as StorefrontData;
      setStorefront(data);
      setLoadError(null);
    } catch {
      setLoadError('Impossible de charger le catalogue CODIAL SARL.');
    }
  }, []);

  useEffect(() => {
    void fetchStorefront();
  }, [fetchStorefront]);

  useEffect(() => {
    const syncHash = () => {
      const hash = window.location.hash.replace('#', '') as PageView;
      const valid: PageView[] = ['accueil', 'catalogue', 'galerie', 'apropos', 'contact', 'admin'];
      if (valid.includes(hash)) {
        setCurrentPage(hash);
      }
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const handleNavigate = (page: PageView, categorySlug?: string) => {
    setCurrentPage(page);
    if (categorySlug) {
      setCatalogCategorySlug(categorySlug);
    } else if (page === 'catalogue') {
      setCatalogCategorySlug('all');
    }
    window.location.hash = page;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (product: Product, quantity = 1) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, product, quantity: i.quantity + quantity } : i
        );
      }
      return [...prev, { product, quantity }];
    });
    setCartOpen(true);
  };

  const handleUpdateCartQty = (productId: string, quantity: number) => {
    setCart((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, quantity } : i))
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  if (loadError) {
    return (
      <div
        style={{ backgroundColor: 'var(--codial-bg)', color: 'var(--codial-text)' }}
        className="min-h-screen flex items-center justify-center p-6"
      >
        <div className="max-w-md bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl p-8 text-center space-y-4">
          <p className="font-display text-2xl font-semibold">CODIAL SARL</p>
          <p className="text-sm text-slate-600 dark:text-slate-300">{loadError}</p>
          <button
            type="button"
            onClick={() => void fetchStorefront()}
            className="px-5 py-2.5 rounded-lg bg-[#0B1B36] dark:bg-[#C89D48] text-white dark:text-[#061022] text-sm font-semibold cursor-pointer"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  if (!storefront) {
    return (
      <div
        style={{ backgroundColor: 'var(--codial-bg)', color: 'var(--codial-text)' }}
        className="min-h-screen flex items-center justify-center"
      >
        <div className="text-center space-y-2">
          <p className="font-display text-3xl font-semibold">CODIAL SARL</p>
          <p className="text-xs text-slate-500 dark:text-slate-300">Chargement du showroom...</p>
        </div>
      </div>
    );
  }

  const categoryById: Record<string, Category> = {};
  for (const c of storefront.categories) {
    categoryById[c.id] = c;
  }

  const showPromoStrip =
    !promoDismissed &&
    storefront.settings.promoBannerActive === '1' &&
    storefront.settings.promoBannerText.trim().length > 0 &&
    currentPage !== 'admin';

  return (
    <div
      style={{ backgroundColor: 'var(--codial-bg)', color: 'var(--codial-text)' }}
      className="min-h-screen flex flex-col transition-colors"
    >
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {showPromoStrip && (
        <div className="bg-[#0B1B36] dark:bg-[#040B18] text-white border-b border-[#C89D48]/30 px-4 h-9 flex items-center justify-between text-xs">
          <div className="w-6 shrink-0" />
          <button
            type="button"
            onClick={() => handleNavigate('catalogue', 'sanitaires')}
            className="truncate text-center hover:text-[#DFBD76] transition-colors cursor-pointer"
          >
            {storefront.settings.promoBannerText}
          </button>
          <button
            type="button"
            aria-label="Fermer la bannière"
            onClick={() => setPromoDismissed(true)}
            className="w-6 h-6 inline-flex items-center justify-center text-slate-300 hover:text-white shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <Navbar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        logoUrl={storefront.settings.logoUrl}
        palette={palette}
        onPaletteChange={setPalette}
      />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            {currentPage === 'accueil' && (
              <HomeView
                settings={storefront.settings}
                categories={storefront.categories}
                products={storefront.products}
                posters={storefront.posters}
                onNavigate={handleNavigate}
                onSelectProduct={setSelectedProduct}
                onAddToCart={(p) => handleAddToCart(p, 1)}
              />
            )}

            {currentPage === 'catalogue' && (
              <CatalogView
                settings={storefront.settings}
                categories={storefront.categories}
                products={storefront.products}
                initialCategorySlug={catalogCategorySlug}
                onSelectProduct={setSelectedProduct}
                onAddToCart={(p) => handleAddToCart(p, 1)}
                onNavigate={handleNavigate}
              />
            )}

            {currentPage === 'galerie' && <GalleryView gallery={storefront.gallery} />}

            {currentPage === 'apropos' && (
              <AboutView settings={storefront.settings} onNavigate={handleNavigate} />
            )}

            {currentPage === 'contact' && <ContactView settings={storefront.settings} />}

            {currentPage === 'admin' && (
              <AdminView onStorefrontRefresh={fetchStorefront} />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer
        settings={storefront.settings}
        onNavigate={handleNavigate}
        palette={palette}
        onPaletteChange={setPalette}
      />

      <FloatingThemeSwitcher palette={palette} onChange={setPalette} />

      <ProductModal
        product={selectedProduct}
        category={selectedProduct ? categoryById[selectedProduct.categoryId] : undefined}
        settings={storefront.settings}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        open={cartOpen}
        items={cart}
        settings={storefront.settings}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCart([])}
      />
    </div>
  );
}
