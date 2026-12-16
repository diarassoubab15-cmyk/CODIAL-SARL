import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Check,
  FolderPlus,
  Image as ImageIcon,
  Lock,
  LogOut,
  MessageCircle,
  Package,
  Pencil,
  Phone,
  Plus,
  Settings,
  ShoppingCart,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AdminStats,
  AvailabilityStatus,
  Category,
  GalleryItem,
  Order,
  OrderStatus,
  Poster,
  Product,
  QuoteRequest,
  SiteSettings,
} from '../types';
import { buildWhatsAppUrl, formatFcfa, getAvailabilityLabel } from '../utils/format';
import { OFFICIAL_CODIAL_LOGO } from './BrandMark';

interface AdminViewProps {
  onStorefrontRefresh: () => Promise<void>;
}

type AdminTab = 'stats' | 'produits' | 'commandes' | 'devis' | 'catalogue_galerie' | 'parametres';

interface AdminDashboardPayload {
  settings: SiteSettings;
  categories: Category[];
  products: Product[];
  posters: Poster[];
  gallery: GalleryItem[];
  orders: Order[];
  quotes: QuoteRequest[];
  stats: AdminStats;
}

const TILE_DIM_PRESETS = [
  '30 × 30 cm',
  '40 × 40 cm',
  '60 × 60 cm',
  '60 × 120 cm',
  '30 × 45 cm',
  '20 × 30 cm',
  '30 × 60 cm',
];

async function fileToBase64Upload(
  file: File,
  token: string
): Promise<string> {
  const dataBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Lecture du fichier impossible'));
    reader.readAsDataURL(file);
  });

  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      filename: file.name,
      mimeType: file.type,
      dataBase64,
    }),
  });
  const payload = (await res.json()) as { url?: string; error?: string };
  if (!res.ok || !payload.url) {
    throw new Error(payload.error ?? 'Échec du téléversement.');
  }
  return payload.url;
}

export const AdminView: React.FC<AdminViewProps> = ({ onStorefrontRefresh }) => {
  const [token, setToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<{
    configuredViaEnv: boolean;
    hasClaimedPassword: boolean;
  } | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<AdminTab>('stats');
  const [dashboard, setDashboard] = useState<AdminDashboardPayload | null>(null);
  const [loadingDash, setLoadingDash] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Product Form State
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodCategoryId, setProdCategoryId] = useState('carreaux-faiences');
  const [prodSubcategory, setProdSubcategory] = useState('');
  const [prodDescription, setProdDescription] = useState('');
  const [prodDimensions, setProdDimensions] = useState('');
  const [prodFinish, setProdFinish] = useState('');
  const [prodColorPattern, setProdColorPattern] = useState('');
  const [prodPriceFcfa, setProdPriceFcfa] = useState('');
  const [prodStockQty, setProdStockQty] = useState('');
  const [prodAvailability, setProdAvailability] = useState<AvailabilityStatus>('disponible');
  const [prodFreeDelivery, setProdFreeDelivery] = useState(false);
  const [prodPopular, setProdPopular] = useState(false);
  const [prodOffer, setProdOffer] = useState(false);
  const [prodImages, setProdImages] = useState<string[]>([]);
  const [prodImageUrlInput, setProdImageUrlInput] = useState('');

  // Category Form State
  const [catName, setCatName] = useState('');
  const [catSubtitle, setCatSubtitle] = useState('');
  const [catDescription, setCatDescription] = useState('');

  // Poster Form State
  const [posterTitle, setPosterTitle] = useState('');
  const [posterSubtitle, setPosterSubtitle] = useState('');
  const [posterBadge, setPosterBadge] = useState('');
  const [posterPriceLabel, setPosterPriceLabel] = useState('');
  const [posterImageUrl, setPosterImageUrl] = useState('');
  const [posterLinkedProdId, setPosterLinkedProdId] = useState('');

  // Gallery Form State
  const [galTitle, setGalTitle] = useState('');
  const [galCategory, setGalCategory] = useState('Carreaux brillants & muraux');
  const [galDescription, setGalDescription] = useState('');
  const [galImageUrl, setGalImageUrl] = useState('');
  const [galIsRealPhoto, setGalIsRealPhoto] = useState(true);

  // Settings Form State
  const [settingsForm, setSettingsForm] = useState<SiteSettings | null>(null);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    void fetch('/api/admin/auth-status')
      .then((r) => r.json())
      .then((data) => setAuthStatus(data))
      .catch(() => setAuthStatus({ configuredViaEnv: false, hasClaimedPassword: true }));
  }, []);

  const loadDashboard = useCallback(async (authToken: string) => {
    setLoadingDash(true);
    try {
      const res = await fetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        setToken(null);
        return;
      }
      const data = (await res.json()) as AdminDashboardPayload;
      setDashboard(data);
      setSettingsForm(data.settings);
    } catch {
      showToast('err', 'Impossible de charger les données administrateur.');
    } finally {
      setLoadingDash(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      void loadDashboard(token);
    }
  }, [token, loadDashboard]);

  const handleAuthSubmit = async (e: React.FormEvent, mode: 'login' | 'claim') => {
    e.preventDefault();
    setAuthError(null);
    if (mode === 'claim' && passwordInput !== confirmPasswordInput) {
      setAuthError('Les mots de passe ne correspondent pas.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch(`/api/admin/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput, password: passwordInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error ?? 'Échec de l’authentification.');
      } else {
        setToken(data.token);
        setEmailInput('');
        setPasswordInput('');
        setConfirmPasswordInput('');
      }
    } catch {
      setAuthError('Erreur réseau lors de la connexion.');
    } finally {
      setAuthLoading(false);
    }
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setProdName('');
    setProdCategoryId(dashboard?.categories[0]?.id ?? 'carreaux-faiences');
    setProdSubcategory('');
    setProdDescription('');
    setProdDimensions('');
    setProdFinish('');
    setProdColorPattern('');
    setProdPriceFcfa('');
    setProdStockQty('');
    setProdAvailability('disponible');
    setProdFreeDelivery(false);
    setProdPopular(false);
    setProdOffer(false);
    setProdImages([]);
    setProdImageUrlInput('');
  };

  const startEditProduct = (p: Product) => {
    setEditingProductId(p.id);
    setProdName(p.name);
    setProdCategoryId(p.categoryId);
    setProdSubcategory(p.subcategory);
    setProdDescription(p.description);
    setProdDimensions(p.dimensions);
    setProdFinish(p.finish);
    setProdColorPattern(p.colorPattern);
    setProdPriceFcfa(p.priceFcfa !== null ? String(p.priceFcfa) : '');
    setProdStockQty(p.stockQty !== null ? String(p.stockQty) : '');
    setProdAvailability(p.availability);
    setProdFreeDelivery(p.freeDeliveryBamako);
    setProdPopular(p.isPopular);
    setProdOffer(p.isFeaturedOffer);
    setProdImages(p.images);
    setTab('produits');
  };

  const syncAll = async () => {
    if (!token) return;
    await loadDashboard(token);
    await onStorefrontRefresh();
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const payload = {
      name: prodName,
      categoryId: prodCategoryId,
      subcategory: prodSubcategory,
      description: prodDescription,
      dimensions: prodDimensions,
      finish: prodFinish,
      colorPattern: prodColorPattern,
      priceFcfa: prodPriceFcfa.trim() === '' ? null : Number(prodPriceFcfa),
      stockQty: prodStockQty.trim() === '' ? null : Number(prodStockQty),
      availability: prodAvailability,
      freeDeliveryBamako: prodFreeDelivery,
      isPopular: prodPopular,
      isFeaturedOffer: prodOffer,
      images: prodImages,
    };

    const url = editingProductId
      ? `/api/admin/products/${encodeURIComponent(editingProductId)}`
      : '/api/admin/products';
    const res = await fetch(url, {
      method: editingProductId ? 'PUT' : 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      showToast('err', data.error ?? 'Erreur lors de la sauvegarde.');
      return;
    }
    showToast('ok', editingProductId ? 'Produit mis à jour.' : 'Nouveau produit publié.');
    resetProductForm();
    await syncAll();
  };

  const handleDeleteProduct = async (id: string) => {
    if (!token) return;
    await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    showToast('ok', 'Produit supprimé.');
    await syncAll();
  };

  const handleUploadImageForProduct = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    try {
      const url = await fileToBase64Upload(file, token);
      setProdImages((prev) => [...prev, url]);
      showToast('ok', 'Photographie importée avec succès.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Erreur upload.');
    } finally {
      e.target.value = '';
    }
  };

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    if (!token) return;
    await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    showToast('ok', 'Statut de commande mis à jour.');
    await syncAll();
  };

  const handleQuoteStatus = async (quoteId: string, status: 'nouveau' | 'traite') => {
    if (!token) return;
    await fetch(`/api/admin/quotes/${encodeURIComponent(quoteId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    showToast('ok', 'Demande mise à jour.');
    await syncAll();
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: catName,
        subtitle: catSubtitle,
        description: catDescription,
      }),
    });
    if (res.ok) {
      setCatName('');
      setCatSubtitle('');
      setCatDescription('');
      showToast('ok', 'Catégorie créée.');
      await syncAll();
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!token) return;
    await fetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    showToast('ok', 'Catégorie supprimée.');
    await syncAll();
  };

  const handleAddPoster = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await fetch('/api/admin/posters', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: posterTitle,
        subtitle: posterSubtitle,
        badgeText: posterBadge,
        priceLabel: posterPriceLabel,
        imageUrl: posterImageUrl,
        linkedProductId: posterLinkedProdId || null,
        isActive: true,
      }),
    });
    if (res.ok) {
      setPosterTitle('');
      setPosterSubtitle('');
      setPosterBadge('');
      setPosterPriceLabel('');
      setPosterImageUrl('');
      setPosterLinkedProdId('');
      showToast('ok', 'Affiche publicitaire publiée.');
      await syncAll();
    }
  };

  const handleDeletePoster = async (id: string) => {
    if (!token) return;
    await fetch(`/api/admin/posters/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    showToast('ok', 'Affiche supprimée.');
    await syncAll();
  };

  const handleAddGalleryItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await fetch('/api/admin/gallery', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: galTitle,
        category: galCategory,
        description: galDescription,
        imageUrl: galImageUrl,
        isRealPhoto: galIsRealPhoto,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      showToast('err', data.error ?? 'Impossible d’ajouter la photo.');
      return;
    }
    setGalTitle('');
    setGalDescription('');
    setGalImageUrl('');
    showToast('ok', 'Photo ajoutée à la galerie.');
    await syncAll();
  };

  const handleDeleteGalleryItem = async (id: string) => {
    if (!token) return;
    await fetch(`/api/admin/gallery/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    showToast('ok', 'Élément supprimé de la galerie.');
    await syncAll();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !settingsForm) return;
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(settingsForm),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      showToast('err', data.error ?? 'Erreur lors de l’enregistrement.');
      return;
    }
    showToast('ok', 'Paramètres du site enregistrés.');
    await syncAll();
  };

  // Unauthenticated Auth Gate
  if (!token) {
    const needsInitialSetup =
      authStatus && !authStatus.configuredViaEnv && !authStatus.hasClaimedPassword;

    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-2xl p-8 shadow-sm space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#0B1B36] border border-[#1E3A66] text-[#DFBD76] flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="font-display text-3xl font-semibold text-[#0B1B36] dark:text-white">
              {needsInitialSetup ? 'Configuration Administrateur' : 'Espace Administrateur'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {needsInitialSetup
                ? 'Accès réservé à l’administrateur de CODIAL SARL.'
                : 'Connectez-vous pour gérer les produits, prix, photos, commandes et devis.'}
            </p>
          </div>

          {needsInitialSetup ? (
            <p className="text-sm text-slate-700 dark:text-slate-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg px-4 py-3">
              L’administration n’est pas encore activée. Le propriétaire du site doit définir{' '}
              <code className="font-mono">ADMIN_EMAIL</code> et{' '}
              <code className="font-mono">ADMIN_PASSWORD</code> dans les réglages de
              l’hébergement, puis redémarrer le site.
            </p>
          ) : (
          <form
            onSubmit={(e) => handleAuthSubmit(e, 'login')}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Email
              </label>
              <input
                type="email"
                required
                autoComplete="username"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg focus:outline-none focus:border-[#C89D48]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Mot de passe
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg focus:outline-none focus:border-[#C89D48]"
              />
            </div>

            {needsInitialSetup && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Confirmer le mot de passe
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg focus:outline-none focus:border-[#C89D48]"
                />
              </div>
            )}

            {authError && (
              <p className="text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg px-3 py-2">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              style={{ backgroundColor: 'var(--codial-primary)' }}
              className="w-full py-3 rounded-lg text-white dark:text-[#061022] text-sm font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {authLoading
                ? 'Validation...'
                : needsInitialSetup
                  ? 'Activer l’administration'
                  : 'Se connecter'}
            </button>
          </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-[#1E3A66]">
        <div>
          <p className="text-xs font-semibold text-[#A97E2E] dark:text-[#DFBD76]">
            Back-office sécurisé
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B1B36] dark:text-white">
            Administration CODIAL SARL
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setToken(null)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-[#1E3A66] text-xs font-semibold text-[#0B1B36] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#0D1D3A] cursor-pointer self-start"
        >
          <LogOut className="w-4 h-4" />
          <span>Déconnexion</span>
        </button>
      </div>

      {toast && (
        <div
          className={`px-4 py-3 rounded-lg border text-sm font-medium ${
            toast.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Admin Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-[#0D1D3A] border border-transparent dark:border-[#1E3A66] rounded-xl">
        {[
          { id: 'stats' as AdminTab, label: 'Statistiques', icon: BarChart3 },
          { id: 'produits' as AdminTab, label: 'Produits & Stocks', icon: Package },
          { id: 'commandes' as AdminTab, label: 'Commandes', icon: ShoppingCart },
          { id: 'devis' as AdminTab, label: 'Devis & Messages', icon: MessageCircle },
          { id: 'catalogue_galerie' as AdminTab, label: 'Catégories, Affiches & Galerie', icon: ImageIcon },
          { id: 'parametres' as AdminTab, label: 'Paramètres & Carte', icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#0B1B36] dark:bg-[#C89D48] text-white dark:text-[#061022]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#0B1B36] dark:hover:text-white'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-[#DFBD76] dark:text-[#061022]' : ''}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {loadingDash || !dashboard ? (
        <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
          Chargement des données...
        </div>
      ) : (
        <>
          {/* TAB 1: STATS */}
          {tab === 'stats' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {[
                  { label: 'Total commandes', value: dashboard.stats.totalOrders },
                  { label: 'Commandes en attente', value: dashboard.stats.pendingOrders },
                  { label: 'Commandes confirmées', value: dashboard.stats.confirmedOrders },
                  {
                    label: 'Produits disponibles',
                    value: `${dashboard.stats.availableProducts} / ${dashboard.stats.totalProducts}`,
                  },
                  { label: 'Devis & messages', value: dashboard.stats.totalQuotes },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl p-5 space-y-1"
                  >
                    <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</p>
                    <p className="font-mono text-2xl font-bold text-[#0B1B36] dark:text-white tabular-nums">
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl p-6 space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#0B1B36] dark:text-white">
                  Produits les plus consultés
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-slate-200 dark:border-[#1E3A66] text-xs text-slate-500 dark:text-slate-400">
                      <tr>
                        <th className="py-2.5 pr-4">Produit</th>
                        <th className="py-2.5 px-4">Catégorie</th>
                        <th className="py-2.5 pl-4 text-right">Consultations</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#1E3A66]">
                      {dashboard.stats.mostViewedProducts.map((p) => (
                        <tr key={p.id}>
                          <td className="py-3 pr-4 font-medium text-[#0B1B36] dark:text-white">
                            {p.name}
                          </td>
                          <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                            {p.categoryId}
                          </td>
                          <td className="py-3 pl-4 text-right font-mono tabular-nums font-semibold text-[#0B1B36] dark:text-[#DFBD76]">
                            {p.viewsCount}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PRODUITS */}
          {tab === 'produits' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form
                onSubmit={handleSaveProduct}
                className="lg:col-span-5 bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl p-6 space-y-4 h-fit"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-semibold text-[#0B1B36] dark:text-white">
                    {editingProductId ? 'Modifier le produit' : 'Ajouter un produit'}
                  </h2>
                  {editingProductId && (
                    <button
                      type="button"
                      onClick={resetProductForm}
                      className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-[#0B1B36] dark:hover:text-white cursor-pointer"
                    >
                      Annuler
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                    Nom du produit *
                  </label>
                  <input
                    type="text"
                    required
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="Ex : Carreau porcelaine poli 60×120"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                      Catégorie *
                    </label>
                    <select
                      value={prodCategoryId}
                      onChange={(e) => setProdCategoryId(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-[#1E3A66] rounded-lg bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white"
                    >
                      {dashboard.categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                      Sous-catégorie
                    </label>
                    <input
                      type="text"
                      value={prodSubcategory}
                      onChange={(e) => setProdSubcategory(e.target.value)}
                      placeholder="Ex : Carreau sol, WC..."
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                      Prix en FCFA (vide = sur demande)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={prodPriceFcfa}
                      onChange={(e) => setProdPriceFcfa(e.target.value)}
                      placeholder="Ex : 70000"
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                      Disponibilité
                    </label>
                    <select
                      value={prodAvailability}
                      onChange={(e) => setProdAvailability(e.target.value as AvailabilityStatus)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-[#1E3A66] rounded-lg bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white"
                    >
                      <option value="disponible">Disponible</option>
                      <option value="sur_commande">Sur commande</option>
                      <option value="sur_confirmation">À confirmer</option>
                      <option value="rupture">Indisponible</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                    Dimensions
                  </label>
                  <input
                    type="text"
                    value={prodDimensions}
                    onChange={(e) => setProdDimensions(e.target.value)}
                    placeholder="Ex : 60 × 60 cm"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg font-mono"
                  />
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {TILE_DIM_PRESETS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setProdDimensions(d)}
                        className="px-2 py-0.5 text-[11px] font-mono bg-slate-100 dark:bg-[#061022] text-[#0B1B36] dark:text-slate-200 border border-transparent dark:border-[#1E3A66] hover:bg-slate-200 dark:hover:bg-[#13294E] rounded cursor-pointer"
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                      Finition
                    </label>
                    <input
                      type="text"
                      value={prodFinish}
                      onChange={(e) => setProdFinish(e.target.value)}
                      placeholder="Brillant / Mat"
                      className="w-full px-2.5 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                      Couleur / Motif
                    </label>
                    <input
                      type="text"
                      value={prodColorPattern}
                      onChange={(e) => setProdColorPattern(e.target.value)}
                      placeholder="Blanc marbré"
                      className="w-full px-2.5 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                      Stock
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={prodStockQty}
                      onChange={(e) => setProdStockQty(e.target.value)}
                      placeholder="Qté"
                      className="w-full px-2.5 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={prodDescription}
                    onChange={(e) => setProdDescription(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg"
                  />
                </div>

                {/* Image Upload & URL */}
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#1E3A66]">
                  <label className="block text-xs font-semibold text-[#0B1B36] dark:text-white">
                    Photographies réelles du produit
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#061022] hover:bg-slate-200 dark:hover:bg-[#13294E] border border-transparent dark:border-[#1E3A66] text-xs font-semibold text-[#0B1B36] dark:text-slate-200 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Importer photo (JPEG/PNG)</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleUploadImageForProduct}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={prodImageUrlInput}
                      onChange={(e) => setProdImageUrlInput(e.target.value)}
                      placeholder="Ou coller l'URL d'une photo (https://...)"
                      className="flex-1 px-3 py-2 text-xs bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (prodImageUrlInput.trim()) {
                          setProdImages((prev) => [...prev, prodImageUrlInput.trim()]);
                          setProdImageUrlInput('');
                        }
                      }}
                      className="px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1E3A66] text-xs font-semibold text-[#0B1B36] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#13294E] cursor-pointer"
                    >
                      Ajouter
                    </button>
                  </div>
                  {prodImages.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {prodImages.map((img, i) => (
                        <div
                          key={`${img}-${i}`}
                          className="relative w-16 h-16 rounded-lg overflow-hidden border border-slate-200 dark:border-[#1E3A66]"
                        >
                          <img src={img} alt="" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setProdImages((prev) => prev.filter((_, idx) => idx !== i))}
                            className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/70 text-white text-[10px] flex items-center justify-center cursor-pointer"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-4 text-xs text-[#0B1B36] dark:text-slate-200 pt-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prodFreeDelivery}
                      onChange={(e) => setProdFreeDelivery(e.target.checked)}
                    />
                    <span>Livraison gratuite Bamako</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prodPopular}
                      onChange={(e) => setProdPopular(e.target.checked)}
                    />
                    <span>Produit populaire</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prodOffer}
                      onChange={(e) => setProdOffer(e.target.checked)}
                    />
                    <span>Meilleure offre</span>
                  </label>
                </div>

                <button
                  type="submit"
                  style={{ backgroundColor: 'var(--codial-primary)' }}
                  className="w-full py-2.5 rounded-lg text-white dark:text-[#061022] text-sm font-semibold hover:opacity-90 cursor-pointer"
                >
                  {editingProductId ? 'Enregistrer les modifications' : 'Publier le produit'}
                </button>
              </form>

              <div className="lg:col-span-7 space-y-3">
                <h2 className="font-display text-2xl font-semibold text-[#0B1B36] dark:text-white">
                  Catalogue ({dashboard.products.length})
                </h2>
                {dashboard.products.map((p) => (
                  <div
                    key={p.id}
                    className="bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-16 h-16 rounded-lg bg-slate-100 dark:bg-[#061022] border border-slate-200 dark:border-[#1E3A66] overflow-hidden shrink-0 flex items-center justify-center text-xs text-slate-400">
                        {p.images[0] ? (
                          <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                        ) : (
                          <span>Sans photo</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-[#0B1B36] dark:text-white truncate">
                          {p.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {p.categoryId} · {p.dimensions || 'Dimensions libres'}
                        </p>
                        <p className="font-mono text-xs font-semibold text-[#A97E2E] dark:text-[#DFBD76] mt-1 tabular-nums">
                          {formatFcfa(p.priceFcfa)} · {getAvailabilityLabel(p.availability)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditProduct(p)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#1E3A66] text-xs font-semibold text-[#0B1B36] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#13294E] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Modifier</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id)}
                        className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                        aria-label={`Supprimer ${p.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: COMMANDES */}
          {tab === 'commandes' && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#0B1B36] dark:text-white">
                Commandes clients ({dashboard.orders.length})
              </h2>
              {dashboard.orders.length === 0 ? (
                <div className="bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                  Aucune commande enregistrée pour le moment. Les commandes passées depuis le site
                  apparaîtront ici en temps réel.
                </div>
              ) : (
                dashboard.orders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-[#1E3A66]">
                      <div>
                        <p className="font-mono text-xs font-semibold text-[#A97E2E] dark:text-[#DFBD76]">
                          {order.orderNumber} · {new Date(order.createdAt).toLocaleString('fr-FR')}
                        </p>
                        <p className="text-base font-semibold text-[#0B1B36] dark:text-white">
                          {order.customerName} —{' '}
                          <span className="font-mono">{order.customerPhone}</span>
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          Livraison : {order.deliveryDistrict} · {order.deliveryAddress}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={order.status}
                          onChange={(e) =>
                            handleOrderStatus(order.id, e.target.value as OrderStatus)
                          }
                          className="px-3 py-1.5 text-xs font-semibold border border-slate-200 dark:border-[#1E3A66] rounded-lg bg-slate-50 dark:bg-[#061022] text-[#0B1B36] dark:text-white"
                        >
                          <option value="en_attente">En attente</option>
                          <option value="confirmee">Confirmée</option>
                          <option value="livree">Livrée</option>
                          <option value="annulee">Annulée</option>
                        </select>
                        <a
                          href={buildWhatsAppUrl(
                            order.customerPhone,
                            `Bonjour ${order.customerName}, CODIAL SARL vous contacte au sujet de votre commande ${order.orderNumber}.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    </div>

                    <div className="space-y-1 text-sm">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex justify-between text-slate-700 dark:text-slate-300">
                          <span>
                            {item.productName} × {item.quantity}
                          </span>
                          <span className="font-mono tabular-nums">
                            {item.unitPriceFcfa !== null
                              ? formatFcfa(item.unitPriceFcfa * item.quantity)
                              : 'Sur devis'}
                          </span>
                        </div>
                      ))}
                      <div className="flex justify-between pt-2 border-t border-slate-100 dark:border-[#1E3A66] font-semibold text-[#0B1B36] dark:text-white">
                        <span>Total</span>
                        <span className="font-mono tabular-nums dark:text-[#DFBD76]">
                          {formatFcfa(order.totalFcfa)}
                        </span>
                      </div>
                    </div>
                    {order.notes && (
                      <p className="text-xs text-slate-500 dark:text-slate-300 bg-slate-50 dark:bg-[#061022] p-2.5 rounded-lg">
                        Note client : {order.notes}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 4: DEVIS & MESSAGES */}
          {tab === 'devis' && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#0B1B36] dark:text-white">
                Demandes de devis &amp; messages ({dashboard.quotes.length})
              </h2>
              {dashboard.quotes.length === 0 ? (
                <div className="bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                  Aucune demande reçue pour le moment.
                </div>
              ) : (
                dashboard.quotes.map((q) => (
                  <div
                    key={q.id}
                    className="bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl p-5 flex flex-col sm:flex-row justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                        {q.type.toUpperCase()} · {new Date(q.createdAt).toLocaleString('fr-FR')}
                      </p>
                      <h3 className="text-base font-semibold text-[#0B1B36] dark:text-white">
                        {q.subject || 'Demande client'} — {q.customerName}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 font-mono">
                        Tél : {q.customerPhone}{' '}
                        {q.projectLocation ? `· Lieu : ${q.projectLocation}` : ''}
                      </p>
                      {q.productName && (
                        <p className="text-xs font-medium text-[#A97E2E] dark:text-[#DFBD76]">
                          Produit concerné : {q.productName}
                        </p>
                      )}
                      <p className="text-sm text-slate-700 dark:text-slate-200 pt-1">{q.message}</p>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          handleQuoteStatus(q.id, q.status === 'traite' ? 'nouveau' : 'traite')
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          q.status === 'traite'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            : 'bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{q.status === 'traite' ? 'Traité' : 'Marquer traité'}</span>
                      </button>

                      <a
                        href={`tel:${q.customerPhone.replace(/\s+/g, '')}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#1E3A66] text-xs font-semibold text-[#0B1B36] dark:text-slate-200"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>Appeler</span>
                      </a>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 5: CATEGORIES, AFFICHES & GALERIE */}
          {tab === 'catalogue_galerie' && (
            <div className="space-y-10">
              {/* Categories */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleAddCategory}
                  className="lg:col-span-5 bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl p-6 space-y-3"
                >
                  <h2 className="font-display text-2xl font-semibold text-[#0B1B36] dark:text-white flex items-center gap-2">
                    <FolderPlus className="w-5 h-5 text-[#A97E2E] dark:text-[#DFBD76]" />
                    <span>Créer une catégorie</span>
                  </h2>
                  <input
                    type="text"
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="Nom (ex : Colles & Joints)"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg"
                  />
                  <input
                    type="text"
                    value={catSubtitle}
                    onChange={(e) => setCatSubtitle(e.target.value)}
                    placeholder="Sous-titre court"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg"
                  />
                  <textarea
                    rows={2}
                    value={catDescription}
                    onChange={(e) => setCatDescription(e.target.value)}
                    placeholder="Description"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg"
                  />
                  <button
                    type="submit"
                    style={{ backgroundColor: 'var(--codial-primary)' }}
                    className="px-4 py-2 rounded-lg text-white dark:text-[#061022] text-xs font-semibold cursor-pointer hover:opacity-90"
                  >
                    Ajouter la catégorie
                  </button>
                </form>

                <div className="lg:col-span-7 bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl p-6 space-y-3">
                  <h3 className="font-display text-xl font-semibold text-[#0B1B36] dark:text-white">
                    Catégories existantes ({dashboard.categories.length})
                  </h3>
                  <div className="space-y-2">
                    {dashboard.categories.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between p-3 rounded-lg border border-slate-100 dark:border-[#1E3A66] bg-slate-50 dark:bg-[#061022]"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#0B1B36] dark:text-white">
                            {c.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {c.subtitle}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(c.id)}
                          className="text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 p-2 rounded-lg cursor-pointer"
                          aria-label={`Supprimer ${c.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Affiches Publicitaires */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleAddPoster}
                  className="lg:col-span-5 bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl p-6 space-y-3"
                >
                  <h2 className="font-display text-2xl font-semibold text-[#0B1B36] dark:text-white flex items-center gap-2">
                    <Plus className="w-5 h-5 text-[#A97E2E] dark:text-[#DFBD76]" />
                    <span>Publier une affiche publicitaire</span>
                  </h2>
                  <input
                    type="text"
                    required
                    value={posterTitle}
                    onChange={(e) => setPosterTitle(e.target.value)}
                    placeholder="Titre de l'affiche *"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg"
                  />
                  <input
                    type="text"
                    value={posterSubtitle}
                    onChange={(e) => setPosterSubtitle(e.target.value)}
                    placeholder="Sous-titre / Détails"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={posterPriceLabel}
                      onChange={(e) => setPosterPriceLabel(e.target.value)}
                      placeholder="Prix (ex : 70 000 FCFA)"
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg"
                    />
                    <input
                      type="text"
                      value={posterBadge}
                      onChange={(e) => setPosterBadge(e.target.value)}
                      placeholder="Badge (ex : Livraison gratuite)"
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg"
                    />
                  </div>
                  <select
                    value={posterLinkedProdId}
                    onChange={(e) => setPosterLinkedProdId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-[#1E3A66] rounded-lg bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white"
                  >
                    <option value="">Produit lié (optionnel)</option>
                    {dashboard.products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#061022] hover:bg-slate-200 dark:hover:bg-[#13294E] border border-transparent dark:border-[#1E3A66] text-xs font-semibold text-[#0B1B36] dark:text-slate-200 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Importer visuel affiche</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file || !token) return;
                          try {
                            const url = await fileToBase64Upload(file, token);
                            setPosterImageUrl(url);
                            showToast('ok', 'Visuel affiche importé.');
                          } catch (err) {
                            showToast('err', err instanceof Error ? err.message : 'Erreur upload');
                          }
                        }}
                        className="hidden"
                      />
                    </label>
                    {posterImageUrl && (
                      <span className="text-xs text-emerald-700 dark:text-emerald-300 truncate">
                        Image prête
                      </span>
                    )}
                  </div>
                  <button
                    type="submit"
                    style={{ backgroundColor: 'var(--codial-primary)' }}
                    className="px-4 py-2 rounded-lg text-white dark:text-[#061022] text-xs font-semibold cursor-pointer hover:opacity-90"
                  >
                    Publier l’affiche
                  </button>
                </form>

                <div className="lg:col-span-7 bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl p-6 space-y-3">
                  <h3 className="font-display text-xl font-semibold text-[#0B1B36] dark:text-white">
                    Affiches actives ({dashboard.posters.length})
                  </h3>
                  {dashboard.posters.map((poster) => (
                    <div
                      key={poster.id}
                      className="flex items-center justify-between p-3 rounded-lg border border-slate-100 dark:border-[#1E3A66] bg-slate-50 dark:bg-[#061022]"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#0B1B36] dark:text-white">
                          {poster.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {poster.priceLabel} · {poster.badgeText}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeletePoster(poster.id)}
                        className="text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 p-2 rounded-lg cursor-pointer"
                        aria-label={`Supprimer ${poster.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Galerie */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleAddGalleryItem}
                  className="lg:col-span-5 bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl p-6 space-y-3"
                >
                  <h2 className="font-display text-2xl font-semibold text-[#0B1B36] dark:text-white">
                    Ajouter une photographie à la galerie
                  </h2>
                  <input
                    type="text"
                    required
                    value={galTitle}
                    onChange={(e) => setGalTitle(e.target.value)}
                    placeholder="Titre de la photo *"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg"
                  />
                  <select
                    value={galCategory}
                    onChange={(e) => setGalCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-[#1E3A66] rounded-lg bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white"
                  >
                    <option value="Carreaux brillants & muraux">Carreaux brillants &amp; muraux</option>
                    <option value="Salles de bain modernes">Salles de bain modernes</option>
                    <option value="WC et lavabos">WC et lavabos</option>
                    <option value="Portes">Portes</option>
                    <option value="Intérieurs de maisons">Intérieurs de maisons</option>
                    <option value="Showroom CODIAL SARL">Showroom CODIAL SARL</option>
                  </select>
                  <textarea
                    rows={2}
                    value={galDescription}
                    onChange={(e) => setGalDescription(e.target.value)}
                    placeholder="Description / dimensions..."
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg"
                  />
                  <div className="space-y-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#061022] hover:bg-slate-200 dark:hover:bg-[#13294E] border border-transparent dark:border-[#1E3A66] text-xs font-semibold text-[#0B1B36] dark:text-slate-200 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Importer photo réelle</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file || !token) return;
                          try {
                            const url = await fileToBase64Upload(file, token);
                            setGalImageUrl(url);
                            showToast('ok', 'Photo galerie importée.');
                          } catch (err) {
                            showToast('err', err instanceof Error ? err.message : 'Erreur upload');
                          }
                        }}
                        className="hidden"
                      />
                    </label>
                    <input
                      type="url"
                      required
                      value={galImageUrl}
                      onChange={(e) => setGalImageUrl(e.target.value)}
                      placeholder="URL photo (auto-remplie après import) *"
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs text-[#0B1B36] dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={galIsRealPhoto}
                      onChange={(e) => setGalIsRealPhoto(e.target.checked)}
                    />
                    <span>Photographie réelle CODIAL SARL (Facebook / showroom)</span>
                  </label>
                  <button
                    type="submit"
                    style={{ backgroundColor: 'var(--codial-primary)' }}
                    className="w-full py-2.5 rounded-lg text-white dark:text-[#061022] text-xs font-semibold cursor-pointer hover:opacity-90"
                  >
                    Publier dans la galerie
                  </button>
                </form>

                <div className="lg:col-span-7 bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl p-6 space-y-3">
                  <h3 className="font-display text-xl font-semibold text-[#0B1B36] dark:text-white">
                    Visuels de la galerie ({dashboard.gallery.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {dashboard.gallery.map((g) => (
                      <div
                        key={g.id}
                        className="border border-slate-200 dark:border-[#1E3A66] rounded-lg overflow-hidden bg-slate-50 dark:bg-[#061022] flex items-center justify-between gap-2 p-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={g.imageUrl}
                            alt={g.title}
                            className="w-14 h-14 object-cover rounded shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#0B1B36] dark:text-white truncate">
                              {g.title}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {g.isRealPhoto ? 'Photo réelle' : 'Illustration'}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteGalleryItem(g.id)}
                          className="p-2 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded cursor-pointer shrink-0"
                          aria-label={`Supprimer ${g.title}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: PARAMETRES & GOOGLE MAPS */}
          {tab === 'parametres' && settingsForm && (
            <form
              onSubmit={handleSaveSettings}
              className="bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl p-6 sm:p-8 space-y-6"
            >
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1B36] dark:text-white">
                Informations du site, logo &amp; localisation Google Maps
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                    Nom de l’entreprise
                  </label>
                  <input
                    type="text"
                    value={settingsForm.companyName}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, companyName: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                    Slogan officiel
                  </label>
                  <input
                    type="text"
                    value={settingsForm.slogan}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, slogan: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                    Texte de présentation
                  </label>
                  <textarea
                    rows={2}
                    value={settingsForm.welcomeText}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, welcomeText: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                    Téléphone 1
                  </label>
                  <input
                    type="text"
                    value={settingsForm.phone1}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, phone1: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                    Téléphone 2
                  </label>
                  <input
                    type="text"
                    value={settingsForm.phone2}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, phone2: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                    Bannière promotionnelle (haut de page)
                  </label>
                  <input
                    type="text"
                    value={settingsForm.promoBannerText}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, promoBannerText: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                    Afficher la bannière
                  </label>
                  <select
                    value={settingsForm.promoBannerActive}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, promoBannerActive: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-[#1E3A66] rounded-lg bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white"
                  >
                    <option value="1">Oui (active)</option>
                    <option value="0">Non (masquée)</option>
                  </select>
                </div>
              </div>

              {/* Logo & Hero Upload */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-[#1E3A66]">
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#0B1B36] dark:text-white">
                    Logo officiel CODIAL SARL (PNG/JPEG/WebP)
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#061022] hover:bg-slate-200 dark:hover:bg-[#13294E] border border-transparent dark:border-[#1E3A66] text-xs font-semibold text-[#0B1B36] dark:text-slate-200 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Importer le logo</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file || !token) return;
                          try {
                            const url = await fileToBase64Upload(file, token);
                            setSettingsForm({ ...settingsForm, logoUrl: url });
                            showToast('ok', 'Logo importé. Cliquez sur Enregistrer.');
                          } catch (err) {
                            showToast('err', err instanceof Error ? err.message : 'Erreur upload');
                          }
                        }}
                        className="hidden"
                      />
                    </label>
                    {settingsForm.logoUrl !== OFFICIAL_CODIAL_LOGO && (
                      <button
                        type="button"
                        onClick={() =>
                          setSettingsForm({ ...settingsForm, logoUrl: OFFICIAL_CODIAL_LOGO })
                        }
                        className="text-xs text-[#A97E2E] dark:text-[#DFBD76] underline cursor-pointer"
                      >
                        Rétablir le logo officiel
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#0B1B36] dark:text-white">
                    Image de bannière d’accueil
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#061022] hover:bg-slate-200 dark:hover:bg-[#13294E] border border-transparent dark:border-[#1E3A66] text-xs font-semibold text-[#0B1B36] dark:text-slate-200 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Remplacer la bannière</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file || !token) return;
                        try {
                          const url = await fileToBase64Upload(file, token);
                          setSettingsForm({ ...settingsForm, heroImageUrl: url });
                          showToast('ok', 'Bannière importée. Cliquez sur Enregistrer.');
                        } catch (err) {
                          showToast('err', err instanceof Error ? err.message : 'Erreur upload');
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Google Maps Exact Coordinates */}
              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-[#1E3A66]">
                <h3 className="text-sm font-semibold text-[#0B1B36] dark:text-white">
                  Configuration Google Maps (Adresse exacte confirmée à Sotuba)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div className="md:col-span-2">
                    <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                      Libellé adresse sur la carte
                    </label>
                    <input
                      type="text"
                      value={settingsForm.mapAddressLabel}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, mapAddressLabel: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                      Latitude
                    </label>
                    <input
                      type="text"
                      value={settingsForm.mapLat}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, mapLat: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                      Longitude
                    </label>
                    <input
                      type="text"
                      value={settingsForm.mapLng}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, mapLng: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg font-mono"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                style={{ backgroundColor: 'var(--codial-primary)' }}
                className="px-6 py-3 rounded-lg text-white dark:text-[#061022] text-sm font-semibold hover:opacity-90 cursor-pointer"
              >
                Enregistrer tous les paramètres
              </button>
            </form>
          )}

          {tab === 'parametres' && (
            <PasswordChangeCard
              token={token}
              onNewToken={setToken}
              onDone={(text) => showToast('ok', text)}
            />
          )}
        </>
      )}
    </div>
  );
};

const inputClass =
  'w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg focus:outline-none focus:border-[#C89D48]';

/** Formulaire « Identifiants de connexion » de l'onglet Paramètres : email et mot de passe. */
const PasswordChangeCard: React.FC<{
  token: string;
  onNewToken: (token: string) => void;
  onDone: (message: string) => void;
}> = ({ token, onNewToken, onDone }) => {
  const [email, setEmail] = useState('');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void fetch('/api/admin/account', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { email?: string } | null) => {
        if (data?.email) setEmail((prev) => prev || data.email!);
      })
      .catch(() => undefined);
    // On ne recharge qu'au montage : un nouveau jeton après enregistrement ne doit pas écraser la saisie.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (next !== confirm) {
      setError('Les deux nouveaux mots de passe ne correspondent pas.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/admin/credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ currentPassword: current, newEmail: email, newPassword: next }),
      });
      const data = (await res.json()) as { token?: string; email?: string; error?: string };
      if (!res.ok || !data.token) {
        setError(data.error ?? 'Impossible d’enregistrer les identifiants.');
        return;
      }
      onNewToken(data.token);
      if (data.email) setEmail(data.email);
      setCurrent('');
      setNext('');
      setConfirm('');
      onDone('Identifiants enregistrés. Les autres appareils connectés ont été déconnectés.');
    } catch {
      setError('Erreur réseau. Réessayez.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-6 bg-white dark:bg-[#0D1D3A] border border-slate-200 dark:border-[#1E3A66] rounded-xl p-6 sm:p-8 space-y-4 max-w-xl"
    >
      <h2 className="font-display text-2xl font-semibold text-[#0B1B36] dark:text-white">
        Identifiants de connexion
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Changez l’email et/ou le mot de passe qui donnent accès au tableau de bord. Laissez le
        nouveau mot de passe vide pour garder l’actuel.
      </p>
      <div>
        <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
          Email de connexion
        </label>
        <input
          type="email"
          required
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
          Nouveau mot de passe (au moins 10 caractères)
        </label>
        <input
          type="password"
          minLength={10}
          autoComplete="new-password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
          Confirmer le nouveau mot de passe
        </label>
        <input
          type="password"
          minLength={10}
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className={inputClass}
        />
      </div>
      <div className="pt-2 border-t border-slate-100 dark:border-[#1E3A66]">
        <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1 mt-2">
          Mot de passe actuel (obligatoire pour valider)
        </label>
        <input
          type="password"
          required
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          className={inputClass}
        />
      </div>
      {error && (
        <p className="text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg px-3 py-2">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={saving}
        style={{ backgroundColor: 'var(--codial-primary)' }}
        className="px-6 py-3 rounded-lg text-white dark:text-[#061022] text-sm font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
      >
        {saving ? 'Enregistrement...' : 'Enregistrer les identifiants'}
      </button>
    </form>
  );
};
