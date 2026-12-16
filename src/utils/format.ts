import type { AvailabilityStatus, OrderItem, Product } from '../types';

export function formatFcfa(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return 'Tarif sur demande';
  }
  return `${new Intl.NumberFormat('fr-FR').format(amount)} FCFA`;
}

export function getAvailabilityLabel(status: AvailabilityStatus): string {
  switch (status) {
    case 'disponible':
      return 'Disponible';
    case 'sur_commande':
      return 'Sur commande';
    case 'rupture':
      return 'Momentanément indisponible';
    case 'sur_confirmation':
    default:
      return 'Disponibilité à confirmer';
  }
}

export function getAvailabilityClasses(status: AvailabilityStatus): string {
  switch (status) {
    case 'disponible':
      return 'text-emerald-800 bg-emerald-50 border-emerald-200';
    case 'sur_commande':
      return 'text-amber-900 bg-amber-50 border-amber-200';
    case 'rupture':
      return 'text-rose-900 bg-rose-50 border-rose-200';
    case 'sur_confirmation':
    default:
      return 'text-[#0B1B36] bg-slate-100 border-slate-200';
  }
}

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const clean = phoneDigits.replace(/[^0-9]/g, '') || '22379314775';
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

export function buildProductWhatsAppMessage(product: Product, quantity = 1): string {
  const priceText =
    product.priceFcfa !== null
      ? `${formatFcfa(product.priceFcfa)} (Total estimé : ${formatFcfa(product.priceFcfa * quantity)})`
      : 'Tarif à confirmer';
  const lines = [
    `Bonjour CODIAL SARL,`,
    `Je souhaite commander / obtenir des renseignements sur ce produit :`,
    `• Produit : ${product.name}`,
    `• Quantité : ${quantity}`,
    `• Prix affiché : ${priceText}`,
  ];
  if (product.dimensions) {
    lines.push(`• Dimensions : ${product.dimensions}`);
  }
  if (product.freeDeliveryBamako) {
    lines.push(`• Offre : Livraison gratuite à Bamako`);
  }
  return lines.join('\n');
}

export function buildCartWhatsAppMessage(
  items: Array<{ product: Product; quantity: number }>,
  customer?: { name?: string; phone?: string; district?: string; address?: string; orderNumber?: string }
): string {
  let total = 0;
  let hasUnpriced = false;
  const itemLines = items.map(({ product, quantity }) => {
    if (product.priceFcfa !== null) {
      total += product.priceFcfa * quantity;
      return `- ${product.name} × ${quantity} : ${formatFcfa(product.priceFcfa * quantity)}`;
    }
    hasUnpriced = true;
    return `- ${product.name} × ${quantity} : Tarif sur demande`;
  });

  const lines = [
    `Bonjour CODIAL SARL,`,
    customer?.orderNumber
      ? `Voici ma commande enregistrée sur le site (${customer.orderNumber}) :`
      : `Je souhaite passer commande depuis votre site web :`,
    ...itemLines,
    hasUnpriced && total === 0
      ? `Total : À confirmer selon devis`
      : `Total affiché : ${formatFcfa(total)}${hasUnpriced ? ' (+ articles sur devis)' : ''}`,
  ];

  if (customer?.name) lines.push(`Client : ${customer.name}`);
  if (customer?.phone) lines.push(`Téléphone : ${customer.phone}`);
  if (customer?.district || customer?.address) {
    lines.push(`Livraison : ${[customer.district, customer.address].filter(Boolean).join(' — ')}`);
  }
  return lines.join('\n');
}

export function computeOrderSummary(items: OrderItem[]): { total: number | null; hasUnpriced: boolean } {
  let total = 0;
  let hasUnpriced = false;
  for (const item of items) {
    if (item.unitPriceFcfa === null || item.unitPriceFcfa === undefined) {
      hasUnpriced = true;
    } else {
      total += item.unitPriceFcfa * item.quantity;
    }
  }
  if (hasUnpriced && total === 0) return { total: null, hasUnpriced: true };
  return { total, hasUnpriced };
}
