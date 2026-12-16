export type AvailabilityStatus =
  | 'disponible'
  | 'sur_commande'
  | 'sur_confirmation'
  | 'rupture';

export type OrderStatus = 'en_attente' | 'confirmee' | 'livree' | 'annulee';

export type QuoteType = 'contact' | 'devis' | 'info_produit';

export interface SiteSettings {
  companyName: string;
  slogan: string;
  welcomeText: string;
  location: string;
  addressDetail: string;
  phone1: string;
  phone2: string;
  whatsapp1: string;
  whatsapp2: string;
  email: string;
  hours: string;
  mapLat: string;
  mapLng: string;
  mapZoom: string;
  mapAddressLabel: string;
  heroImageUrl: string;
  logoUrl: string;
  facebookPageUrl: string;
  deliveryNote: string;
  promoBannerText: string;
  promoBannerActive: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  imageUrl: string;
  isIllustration: boolean;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
}

export interface Product {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  subcategory: string;
  description: string;
  dimensions: string;
  finish: string;
  colorPattern: string;
  priceFcfa: number | null;
  freeDeliveryBamako: boolean;
  availability: AvailabilityStatus;
  stockQty: number | null;
  isPopular: boolean;
  isFeaturedOffer: boolean;
  images: string[];
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Poster {
  id: string;
  title: string;
  subtitle: string;
  badgeText: string;
  priceLabel: string;
  imageUrl: string;
  linkedProductId: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  description: string;
  imageUrl: string;
  isRealPhoto: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPriceFcfa: number | null;
  dimensions?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  deliveryDistrict: string;
  deliveryAddress: string;
  notes: string;
  items: OrderItem[];
  totalFcfa: number | null;
  channel: 'site' | 'whatsapp';
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface QuoteRequest {
  id: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  projectLocation: string;
  productId: string | null;
  productName: string;
  subject: string;
  message: string;
  type: QuoteType;
  status: 'nouveau' | 'traite';
  createdAt: string;
}

export interface AdminStats {
  totalOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  availableProducts: number;
  totalProducts: number;
  totalQuotes: number;
  mostViewedProducts: Array<{
    id: string;
    name: string;
    viewsCount: number;
    categoryId: string;
  }>;
}

export interface StorefrontData {
  settings: SiteSettings;
  categories: Category[];
  products: Product[];
  posters: Poster[];
  gallery: GalleryItem[];
}
