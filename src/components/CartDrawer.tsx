import React, { useState } from 'react';
import {
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type { Product, SiteSettings } from '../types';
import {
  buildCartWhatsAppMessage,
  buildWhatsAppUrl,
  formatFcfa,
} from '../utils/format';

export interface CartItem {
  product: Product;
  quantity: number;
}

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  settings: SiteSettings;
  onClose: () => void;
  onUpdateQty: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
}

const BAMAKO_DISTRICTS = [
  'Sotuba',
  'ACI 2000',
  'Hamdallaye',
  'Badalabougou',
  'Magnambougou',
  'Hippodrome',
  'Kalaban-Coro',
  'Sébénikoro',
  'Baco-Djicoroni',
  'Lafiabougou',
  'Autre quartier à Bamako / Hors Bamako',
];

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  settings,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [deliveryDistrict, setDeliveryDistrict] = useState('Sotuba');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string;
    totalFcfa: number | null;
    summaryItems: CartItem[];
    customer: { name: string; phone: string; district: string; address: string };
  } | null>(null);

  if (!open) return null;

  let totalFcfa = 0;
  let hasUnpriced = false;
  for (const item of items) {
    if (item.product.priceFcfa === null) {
      hasUnpriced = true;
    } else {
      totalFcfa += item.product.priceFcfa * item.quantity;
    }
  }

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          deliveryDistrict,
          deliveryAddress,
          notes,
          channel: 'site',
          items: items.map((i) => ({
            productId: i.product.id,
            quantity: i.quantity,
          })),
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        orderNumber?: string;
        totalFcfa?: number | null;
      };
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Impossible d’enregistrer la commande.');
      } else {
        setConfirmedOrder({
          orderNumber: data.orderNumber ?? 'COD-OK',
          totalFcfa: data.totalFcfa ?? null,
          summaryItems: [...items],
          customer: {
            name: customerName,
            phone: customerPhone,
            district: deliveryDistrict,
            address: deliveryAddress,
          },
        });
        onClearCart();
        setCustomerName('');
        setCustomerPhone('');
        setCustomerEmail('');
        setDeliveryAddress('');
        setNotes('');
      }
    } catch {
      setErrorMsg('Erreur réseau. Veuillez réessayer ou commander sur WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  };

  const directWaUrl = buildWhatsAppUrl(
    settings.whatsapp1,
    buildCartWhatsAppMessage(items, {
      name: customerName || undefined,
      phone: customerPhone || undefined,
      district: deliveryDistrict || undefined,
      address: deliveryAddress || undefined,
    })
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Panier et commande CODIAL SARL"
      className="fixed inset-0 z-50 flex justify-end bg-[#061022]/60 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg bg-white dark:bg-[#0D1D3A] h-full flex flex-col shadow-2xl border-l border-slate-200 dark:border-[#1E3A66]">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-[#1E3A66] flex items-center justify-between bg-[#0B1B36] text-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#DFBD76]" />
            <h2 className="font-display text-2xl font-semibold">Votre Panier</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmedOrder(null);
              onClose();
            }}
            aria-label="Fermer le panier"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {confirmedOrder ? (
            <div className="p-6 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-mono text-emerald-800 dark:text-emerald-300">
                    Référence : {confirmedOrder.orderNumber}
                  </p>
                  <h3 className="font-display text-2xl font-semibold text-[#0B1B36] dark:text-white mt-0.5">
                    Commande envoyée avec succès
                  </h3>
                  <p className="text-sm text-slate-700 dark:text-slate-200 mt-1">
                    Merci {confirmedOrder.customer.name}. L’équipe CODIAL SARL a bien reçu votre
                    commande pour {confirmedOrder.customer.district} et vous contactera au{' '}
                    <span className="font-mono">{confirmedOrder.customer.phone}</span>.
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-emerald-200 dark:border-emerald-800 space-y-1.5 text-sm">
                {confirmedOrder.summaryItems.map(({ product, quantity }) => (
                  <div key={product.id} className="flex justify-between">
                    <span className="text-slate-700 dark:text-slate-200">
                      {product.name} × {quantity}
                    </span>
                    <span className="font-mono font-semibold text-[#0B1B36] dark:text-white tabular-nums">
                      {product.priceFcfa !== null
                        ? formatFcfa(product.priceFcfa * quantity)
                        : 'Sur devis'}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between pt-2 border-t border-emerald-200 dark:border-emerald-800 font-semibold text-[#0B1B36] dark:text-white">
                  <span>Total affiché</span>
                  <span className="font-mono text-[#0B1B36] dark:text-[#DFBD76] tabular-nums">
                    {confirmedOrder.totalFcfa !== null
                      ? formatFcfa(confirmedOrder.totalFcfa)
                      : 'À confirmer'}
                  </span>
                </div>
              </div>

              <a
                href={buildWhatsAppUrl(
                  settings.whatsapp1,
                  buildCartWhatsAppMessage(confirmedOrder.summaryItems, {
                    ...confirmedOrder.customer,
                    orderNumber: confirmedOrder.orderNumber,
                  })
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Confirmer aussi sur WhatsApp</span>
              </a>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="font-display text-2xl text-[#0B1B36] dark:text-white">
                Votre panier est vide
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                Parcourez le catalogue CODIAL SARL pour sélectionner vos carreaux, sanitaires ou
                portes.
              </p>
            </div>
          ) : (
            <>
              {/* Itemized List */}
              <div className="space-y-3">
                {items.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-[#1E3A66] bg-slate-50/70 dark:bg-[#061022]/60 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#0B1B36] dark:text-white">
                        {product.name}
                      </p>
                      {product.dimensions && (
                        <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                          {product.dimensions}
                        </p>
                      )}
                      <p className="font-mono text-sm font-semibold text-[#A97E2E] dark:text-[#DFBD76] mt-1 tabular-nums">
                        {product.priceFcfa !== null
                          ? formatFcfa(product.priceFcfa * quantity)
                          : 'Tarif sur demande'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="inline-flex items-center border border-slate-200 dark:border-[#1E3A66] bg-white dark:bg-[#0D1D3A] rounded-lg">
                        <button
                          type="button"
                          aria-label="Réduire"
                          onClick={() => onUpdateQty(product.id, Math.max(1, quantity - 1))}
                          className="w-8 h-8 inline-flex items-center justify-center text-[#0B1B36] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#13294E] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center font-mono text-xs font-semibold text-[#0B1B36] dark:text-white tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Augmenter"
                          onClick={() => onUpdateQty(product.id, quantity + 1)}
                          className="w-8 h-8 inline-flex items-center justify-center text-[#0B1B36] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#13294E] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        aria-label={`Retirer ${product.name}`}
                        onClick={() => onRemoveItem(product.id)}
                        className="w-8 h-8 inline-flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Total */}
              <div className="p-4 rounded-xl bg-[#0B1B36] border border-[#1E3A66] text-white flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-300">Montant total estimé</p>
                  {hasUnpriced && (
                    <p className="text-[11px] text-[#DFBD76]">
                      Inclut un ou plusieurs articles à chiffrer sur devis
                    </p>
                  )}
                </div>
                <p className="font-mono text-xl font-bold text-[#DFBD76] tabular-nums">
                  {hasUnpriced && totalFcfa === 0 ? 'Sur devis' : formatFcfa(totalFcfa)}
                </p>
              </div>

              {/* Delivery & Contact Form */}
              <form onSubmit={handleSubmitOrder} className="space-y-3.5 pt-2">
                <h3 className="text-sm font-semibold text-[#0B1B36] dark:text-white">
                  Vos coordonnées &amp; livraison à Bamako
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                      Nom complet *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Ex : Moussa Traoré"
                      className="w-full px-3 py-2.5 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg focus:outline-none focus:border-[#C89D48]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                      Téléphone *
                    </label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Ex : +223 70 00 00 00"
                      className="w-full px-3 py-2.5 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg focus:outline-none focus:border-[#C89D48]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                    Quartier de livraison *
                  </label>
                  <select
                    value={deliveryDistrict}
                    onChange={(e) => setDeliveryDistrict(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-slate-200 dark:border-[#1E3A66] rounded-lg bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white focus:outline-none focus:border-[#C89D48]"
                  >
                    {BAMAKO_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                    Adresse ou repère précis *
                  </label>
                  <input
                    type="text"
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Rue, porte ou point de repère pour la livraison"
                    className="w-full px-3 py-2.5 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg focus:outline-none focus:border-[#C89D48]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                    Précisions (optionnel)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Disponibilité souhaitée, étage, question..."
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#061022] text-[#0B1B36] dark:text-white border border-slate-200 dark:border-[#1E3A66] rounded-lg focus:outline-none focus:border-[#C89D48]"
                  />
                </div>

                {errorMsg && (
                  <p className="text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg px-3 py-2">
                    {errorMsg}
                  </p>
                )}

                <div className="space-y-2.5 pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    style={{ backgroundColor: 'var(--codial-primary)' }}
                    className="w-full py-3 px-5 rounded-lg text-white dark:text-[#061022] text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
                  >
                    {submitting ? 'Envoi en cours...' : 'Envoyer la commande'}
                  </button>

                  <a
                    href={directWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Commander directement sur WhatsApp</span>
                  </a>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
