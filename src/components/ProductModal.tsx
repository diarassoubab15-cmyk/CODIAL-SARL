import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Info,
  MessageCircle,
  Minus,
  Plus,
  Send,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import type { Category, Product, SiteSettings } from '../types';
import {
  buildProductWhatsAppMessage,
  buildWhatsAppUrl,
  formatFcfa,
  getAvailabilityClasses,
  getAvailabilityLabel,
} from '../utils/format';
import { ArchitecturalProductFallback } from './BrandMark';

interface ProductModalProps {
  product: Product | null;
  category?: Category;
  settings: SiteSettings;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  category,
  settings,
  onClose,
  onAddToCart,
}) => {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [showInquiryForm, setShowInquiryForm] = useState(false);
  const [inqName, setInqName] = useState('');
  const [inqPhone, setInqPhone] = useState('');
  const [inqLocation, setInqLocation] = useState('');
  const [inqMessage, setInqMessage] = useState('');
  const [inqSending, setInqSending] = useState(false);
  const [inqFeedback, setInqFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!product) return;
    setActiveImageIndex(0);
    setQuantity(1);
    setShowInquiryForm(false);
    setInqFeedback(null);
    setInqMessage(`Bonjour, je souhaite obtenir plus d’informations sur : ${product.name}.`);

    void fetch(`/api/products/${encodeURIComponent(product.id)}/view`, {
      method: 'POST',
    }).catch(() => undefined);
  }, [product?.id]);

  if (!product) return null;

  const hasImages = product.images.length > 0;
  const activeImg = hasImages ? product.images[activeImageIndex] ?? product.images[0] : null;
  const priceLabel = formatFcfa(product.priceFcfa);
  const waMsg = buildProductWhatsAppMessage(product, quantity);
  const waHref1 = buildWhatsAppUrl(settings.whatsapp1, waMsg);
  const waHref2 = buildWhatsAppUrl(settings.whatsapp2, waMsg);

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInqSending(true);
    setInqFeedback(null);
    try {
      const res = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: inqName,
          customerPhone: inqPhone,
          projectLocation: inqLocation,
          productId: product.id,
          productName: product.name,
          subject: `Renseignement produit : ${product.name}`,
          message: inqMessage,
          type: 'info_produit',
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setInqFeedback({ type: 'err', text: data.error ?? 'Envoi impossible.' });
      } else {
        setInqFeedback({
          type: 'ok',
          text: 'Votre demande a été transmise à CODIAL SARL. Nous vous contacterons rapidement.',
        });
        setInqName('');
        setInqPhone('');
        setInqLocation('');
      }
    } catch {
      setInqFeedback({ type: 'err', text: 'Erreur réseau lors de l’envoi.' });
    } finally {
      setInqSending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#061022]/70 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
    >
      <div className="relative w-full max-w-5xl bg-white dark:bg-[#0D1D3A] rounded-2xl shadow-2xl border border-slate-200 dark:border-[#1E3A66] overflow-hidden my-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer la fiche produit"
          className="absolute top-4 right-4 z-10 inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/95 dark:bg-[#0B1B36] border border-slate-200 dark:border-[#1E3A66] text-[#0B1B36] dark:text-white hover:bg-slate-100 dark:hover:bg-[#13294E] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left: Sticky Photo Gallery */}
          <div className="lg:col-span-6 bg-slate-50 dark:bg-[#061022]/70 p-5 sm:p-6 flex flex-col gap-3">
            <div className="aspect-[4/3] w-full rounded-xl overflow-hidden border border-slate-200 dark:border-[#1E3A66] bg-[#0B1B36]">
              {activeImg ? (
                <img
                  src={activeImg}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <ArchitecturalProductFallback
                  title={product.name}
                  subtitle={product.subcategory || category?.name}
                  priceLabel={priceLabel}
                />
              )}
            </div>

            {activeImg && activeImg.startsWith('/src/assets/images/') && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Visuel d’illustration — demandez les photographies réelles du stock actuel à
                Sotuba via WhatsApp.
              </p>
            )}

            {product.images.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {product.images.map((url, idx) => (
                  <button
                    key={`${url}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    className={`w-16 h-16 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                      idx === activeImageIndex ? 'border-[#C89D48]' : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={url}
                      alt={`${product.name} vue ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Contiguous Purchase & Information Module */}
          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6 max-h-[85vh] overflow-y-auto">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{category?.name ?? 'Produit CODIAL SARL'}</span>
                {product.subcategory && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{product.subcategory}</span>
                  </>
                )}
              </div>

              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B1B36] dark:text-white leading-tight">
                {product.name}
              </h2>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <span className="font-mono text-2xl font-bold text-[#0B1B36] dark:text-[#DFBD76] tabular-nums">
                  {priceLabel}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium ${getAvailabilityClasses(
                    product.availability
                  )}`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{getAvailabilityLabel(product.availability)}</span>
                </span>
              </div>

              {product.freeDeliveryBamako && (
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#F7EFDC] dark:bg-[#C89D48]/15 border border-[#C89D48]/35 text-xs font-semibold text-[#0B1B36] dark:text-[#F0D79A]">
                  <Truck className="w-4 h-4 text-[#A97E2E] dark:text-[#DFBD76] shrink-0" />
                  <span>Livraison gratuite à Bamako selon l’offre présentée</span>
                </div>
              )}

              {product.description && (
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {product.description}
                </p>
              )}

              {/* Technical Characteristics */}
              <dl className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-[#1E3A66] text-sm">
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Dimensions</dt>
                  <dd className="font-medium text-[#0B1B36] dark:text-slate-100 mt-0.5 font-mono">
                    {product.dimensions || 'À confirmer en showroom'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Finition</dt>
                  <dd className="font-medium text-[#0B1B36] dark:text-slate-100 mt-0.5">
                    {product.finish || 'Standard'}
                  </dd>
                </div>
                {product.colorPattern && (
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Couleur / Motif</dt>
                    <dd className="font-medium text-[#0B1B36] dark:text-slate-100 mt-0.5">
                      {product.colorPattern}
                    </dd>
                  </div>
                )}
                {product.stockQty !== null && (
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Quantité en stock</dt>
                    <dd className="font-medium text-[#0B1B36] dark:text-slate-100 mt-0.5 tabular-nums">
                      {product.stockQty} unité{product.stockQty > 1 ? 's' : ''}
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            {/* Order & WhatsApp Actions */}
            <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-[#1E3A66]">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center border border-slate-200 dark:border-[#1E3A66] rounded-lg bg-white dark:bg-[#061022]">
                  <button
                    type="button"
                    aria-label="Diminuer la quantité"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-10 h-11 inline-flex items-center justify-center text-[#0B1B36] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#13294E] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center font-mono text-sm font-semibold text-[#0B1B36] dark:text-white tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Augmenter la quantité"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="w-10 h-11 inline-flex items-center justify-center text-[#0B1B36] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#13294E] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(product, quantity);
                    onClose();
                  }}
                  disabled={product.availability === 'rupture'}
                  style={{ backgroundColor: 'var(--codial-primary)' }}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-white dark:text-[#061022] text-sm font-semibold hover:opacity-90 disabled:opacity-45 cursor-pointer transition-opacity"
                >
                  <ShoppingBag className="w-4 h-4 text-[#DFBD76] dark:text-[#061022]" />
                  <span>Commander</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href={waHref1}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp ({settings.phone1})</span>
                </a>
                <a
                  href={waHref2}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp ({settings.phone2})</span>
                </a>
              </div>

              <button
                type="button"
                onClick={() => setShowInquiryForm((v) => !v)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-[#1E3A66] text-[#0B1B36] dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-[#13294E] transition-colors cursor-pointer"
              >
                <Info className="w-4 h-4 text-[#A97E2E] dark:text-[#DFBD76]" />
                <span>Demander des informations</span>
              </button>

              {showInquiryForm && (
                <form
                  onSubmit={handleInquirySubmit}
                  className="mt-3 p-4 rounded-xl bg-slate-50 dark:bg-[#061022] border border-slate-200 dark:border-[#1E3A66] space-y-3"
                >
                  <p className="text-xs font-semibold text-[#0B1B36] dark:text-white">
                    Demande de renseignements — {product.name}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      value={inqName}
                      onChange={(e) => setInqName(e.target.value)}
                      placeholder="Votre nom complet *"
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0D1D3A] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg focus:outline-none focus:border-[#C89D48]"
                    />
                    <input
                      type="tel"
                      required
                      value={inqPhone}
                      onChange={(e) => setInqPhone(e.target.value)}
                      placeholder="Téléphone (+223...) *"
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0D1D3A] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg focus:outline-none focus:border-[#C89D48]"
                    />
                  </div>
                  <input
                    type="text"
                    value={inqLocation}
                    onChange={(e) => setInqLocation(e.target.value)}
                    placeholder="Quartier / Ville (ex : Sotuba, Bamako)"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0D1D3A] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg focus:outline-none focus:border-[#C89D48]"
                  />
                  <textarea
                    rows={3}
                    required
                    value={inqMessage}
                    onChange={(e) => setInqMessage(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0D1D3A] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg focus:outline-none focus:border-[#C89D48]"
                  />
                  {inqFeedback && (
                    <p
                      className={`text-xs font-medium ${
                        inqFeedback.type === 'ok'
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {inqFeedback.text}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={inqSending}
                    style={{ backgroundColor: 'var(--codial-primary)' }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white dark:text-[#061022] text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5 text-[#DFBD76] dark:text-[#061022]" />
                    <span>{inqSending ? 'Envoi...' : 'Envoyer la demande'}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
