import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  AdminStats,
  AvailabilityStatus,
  Category,
  GalleryItem,
  Order,
  OrderItem,
  OrderStatus,
  Poster,
  Product,
  QuoteRequest,
  QuoteType,
  SiteSettings,
  StorefrontData,
} from '../types.ts';

const dataDir = path.resolve(process.cwd(), 'data');
export const uploadsDir = path.resolve(dataDir, 'uploads');
fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(uploadsDir, { recursive: true });

const dbPath = path.resolve(dataDir, 'codial.db');
export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    subtitle TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    is_illustration INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    category_id TEXT NOT NULL,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    subcategory TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    dimensions TEXT NOT NULL DEFAULT '',
    finish TEXT NOT NULL DEFAULT '',
    color_pattern TEXT NOT NULL DEFAULT '',
    price_fcfa INTEGER,
    free_delivery_bamako INTEGER NOT NULL DEFAULT 0,
    availability TEXT NOT NULL DEFAULT 'sur_confirmation',
    stock_qty INTEGER,
    is_popular INTEGER NOT NULL DEFAULT 0,
    is_featured_offer INTEGER NOT NULL DEFAULT 0,
    images_json TEXT NOT NULL DEFAULT '[]',
    views_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS posters (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    subtitle TEXT NOT NULL DEFAULT '',
    badge_text TEXT NOT NULL DEFAULT '',
    price_label TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    linked_product_id TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS gallery_items (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Showroom',
    description TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL,
    is_real_photo INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    order_number TEXT NOT NULL UNIQUE,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_email TEXT NOT NULL DEFAULT '',
    delivery_district TEXT NOT NULL,
    delivery_address TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    items_json TEXT NOT NULL,
    total_fcfa INTEGER,
    channel TEXT NOT NULL DEFAULT 'site',
    status TEXT NOT NULL DEFAULT 'en_attente',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS quotes (
    id TEXT PRIMARY KEY,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_email TEXT NOT NULL DEFAULT '',
    project_location TEXT NOT NULL DEFAULT '',
    product_id TEXT,
    product_name TEXT NOT NULL DEFAULT '',
    subject TEXT NOT NULL DEFAULT '',
    message TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'contact',
    status TEXT NOT NULL DEFAULT 'nouveau',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_credentials (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`);

// Colonnes ajoutées pour les identifiants admin modifiables (voir server.ts).
const adminCredentialColumns = db.prepare('PRAGMA table_info(admin_credentials)').all() as {
  name: string;
}[];
if (!adminCredentialColumns.some((c) => c.name === 'env_fingerprint')) {
  db.exec("ALTER TABLE admin_credentials ADD COLUMN env_fingerprint TEXT NOT NULL DEFAULT ''");
}
if (!adminCredentialColumns.some((c) => c.name === 'email')) {
  db.exec("ALTER TABLE admin_credentials ADD COLUMN email TEXT NOT NULL DEFAULT ''");
}

const DEFAULT_SETTINGS: SiteSettings = {
  companyName: 'CODIAL SARL',
  slogan: 'Construire, Rénover, Embellir',
  welcomeText:
    'Bienvenue chez CODIAL SARL, votre partenaire pour embellir vos espaces. Découvrez nos carreaux, sanitaires et portes pour vos projets de construction et de rénovation à Bamako.',
  location: 'Sotuba, Bamako, Mali',
  addressDetail: 'CODIAL SARL — Sotuba, Bamako, Mali',
  phone1: '+223 79 31 47 75',
  phone2: '+223 83 81 75 93',
  whatsapp1: '22379314775',
  whatsapp2: '22383817593',
  email: '',
  hours: 'Lun – Sam : 08h30 – 18h30',
  mapLat: '12.6606',
  mapLng: '-7.9163',
  mapZoom: '15',
  mapAddressLabel: 'Sotuba, Bamako, Mali',
  heroImageUrl: '/src/assets/images/hero_luxury_tiled_interior_1797350814085.jpg',
  logoUrl: '/assets/aistudio/file_000000007c088210a79c5937b52d5665_a321281c.png',
  facebookPageUrl: '',
  deliveryNote: 'Livraison gratuite à Bamako selon les offres présentées.',
  promoBannerText:
    'Offre Officielle CODIAL SARL : Pack Sanitaire WC + Lavabo à 70 000 FCFA — Livraison gratuite à Bamako',
  promoBannerActive: '1',
};

function seedInitialData() {
  const now = new Date().toISOString();

  const insertSetting = db.prepare(
    'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)'
  );
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    insertSetting.run(key, value);
  }
  db.prepare(
    "UPDATE settings SET value = ? WHERE key = 'logoUrl' AND (value = '' OR value IS NULL)"
  ).run(DEFAULT_SETTINGS.logoUrl);

  const catCount = db
    .prepare('SELECT COUNT(*) as count FROM categories')
    .get() as { count: number };

  if (catCount.count === 0) {
    const insertCat = db.prepare(`
      INSERT INTO categories (id, slug, name, subtitle, description, image_url, is_illustration, sort_order, is_active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);
    insertCat.run(
      'carreaux-faiences',
      'carreaux-faiences',
      'Carreaux & Faïences',
      'Sols, murs, brillants & mats',
      'Carreaux de sol et carreaux muraux en finitions brillantes ou mates. Formats disponibles selon arrivages : 30 × 30 cm, 40 × 40 cm, 60 × 60 cm, 60 × 120 cm, 30 × 45 cm, 20 × 30 cm et 30 × 60 cm.',
      '/src/assets/images/category_tiles_ambiance_1797350814499.jpg',
      1,
      1,
      now
    );
    insertCat.run(
      'sanitaires',
      'sanitaires',
      'Sanitaires',
      'WC, Lavabos, Douches & Packs',
      'Équipements sanitaires complets pour salles de bain modernes : WC, lavabos, packs sanitaires, douches, robinets et accessoires de salle de bain.',
      '/src/assets/images/category_sanitary_ambiance_1797350814988.jpg',
      1,
      2,
      now
    );
    insertCat.run(
      'portes',
      'portes',
      'Portes',
      'Entrée, intérieur & sécurité',
      'Portes d’entrée et portes intérieures sélectionnées pour la durabilité et l’élégance de vos projets de construction et rénovation à Bamako.',
      '/src/assets/images/category_doors_ambiance_1797350815576.jpg',
      1,
      3,
      now
    );
    insertCat.run(
      'autres-produits',
      'autres-produits',
      'Autres Produits',
      'Matériaux & équipements',
      'Catégorie dédiée aux autres matériaux, colles, joints et équipements complémentaires commercialisés par CODIAL SARL.',
      '/src/assets/images/autres_produits_materiaux_1797352159688.jpg',
      1,
      4,
      now
    );
  }

  db.prepare(
    "UPDATE categories SET image_url = ? WHERE id = 'autres-produits' AND (image_url = '' OR image_url IS NULL)"
  ).run('/src/assets/images/autres_produits_materiaux_1797352159688.jpg');

  const prodCount = db
    .prepare('SELECT COUNT(*) as count FROM products')
    .get() as { count: number };

  if (prodCount.count === 0) {
    const insertProd = db.prepare(`
      INSERT INTO products (
        id, category_id, name, slug, subcategory, description, dimensions, finish,
        color_pattern, price_fcfa, free_delivery_bamako, availability, stock_qty,
        is_popular, is_featured_offer, images_json, views_count, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
    `);
    insertProd.run(
      'pack-sanitaire-wc-lavabo',
      'sanitaires',
      'PACK SANITAIRE WC + LAVABO',
      'pack-sanitaire-wc-lavabo',
      'Packs sanitaires',
      'Ensemble sanitaire complet comprenant un WC et un lavabo. Offre officielle affichée par CODIAL SARL avec livraison gratuite à Bamako.',
      'Ensemble standard WC + Lavabo',
      'Céramique émaillée',
      'Blanc',
      70000,
      1,
      'disponible',
      null,
      1,
      1,
      JSON.stringify(['/src/assets/images/pack_sanitaire_wc_lavabo_1797352159225.jpg']),
      now,
      now
    );
  }

  db.prepare(
    "UPDATE products SET images_json = ? WHERE id = 'pack-sanitaire-wc-lavabo' AND (images_json = '[]' OR images_json = '' OR images_json IS NULL)"
  ).run(JSON.stringify(['/src/assets/images/pack_sanitaire_wc_lavabo_1797352159225.jpg']));

  const upsertRealTile = db.prepare(`
    INSERT OR IGNORE INTO products (
      id, category_id, name, slug, subcategory, description, dimensions, finish,
      color_pattern, price_fcfa, free_delivery_bamako, availability, stock_qty,
      is_popular, is_featured_offer, images_json, views_count, created_at, updated_at
    ) VALUES (?, 'carreaux-faiences', ?, ?, ?, ?, ?, ?, ?, NULL, 0, 'sur_confirmation', NULL, ?, 0, ?, 0, ?, ?)
  `);

  const realTileModels: Array<{
    id: string;
    name: string;
    subcategory: string;
    description: string;
    dimensions: string;
    finish: 'Mat' | 'Brillant';
    colorPattern: string;
    isPopular: number;
    images: [string, string];
  }> = [
    {
      id: 'carreau-60x60-mat-marbre-blanc-noir-or',
      name: 'Carreau 60×60 cm Mat — Marbre Blanc Veiné Noir & Or',
      subcategory: 'Carreaux de sol',
      description:
        'Carreau grand format 60 × 60 cm finition mate à effet marbre blanc veiné de noir et de subtiles touches dorées. Idéal pour salons et séjours contemporains. Tarif en FCFA et stock sur confirmation auprès de CODIAL SARL.',
      dimensions: '60 × 60 cm',
      finish: 'Mat',
      colorPattern: 'Blanc marbré, veines noires & or',
      isPopular: 1,
      images: [
        '/assets/codial_clean/01_carreau_60x60_mat_marbre_blanc_noir_salon.jpg',
        '/assets/codial_clean/01_carreau_60x60_mat_marbre_blanc_noir_tuile.jpg',
      ],
    },
    {
      id: 'carreau-60x60-mat-pierre-anthracite',
      name: 'Carreau 60×60 cm Mat — Effet Pierre Anthracite',
      subcategory: 'Carreaux de sol',
      description:
        'Carreau 60 × 60 cm finition mate aspect pierre gris anthracite nuancé, offrant un rendu minéral sobre et résistant à l’usure pour vos espaces intérieurs.',
      dimensions: '60 × 60 cm',
      finish: 'Mat',
      colorPattern: 'Gris anthracite effet pierre',
      isPopular: 0,
      images: [
        '/assets/codial_clean/02_carreau_60x60_mat_pierre_anthracite_salon.jpg',
        '/assets/codial_clean/02_carreau_60x60_mat_pierre_anthracite_tuile.jpg',
      ],
    },
    {
      id: 'carreau-60x60-mat-gris-perle',
      name: 'Carreau 60×60 cm Mat — Gris Perle Texture Douce',
      subcategory: 'Carreaux de sol',
      description:
        'Carreau de sol 60 × 60 cm finition mate gris perle minimaliste, parfait pour créer des surfaces lumineuses et épurées dans toute la maison.',
      dimensions: '60 × 60 cm',
      finish: 'Mat',
      colorPattern: 'Gris perle uni nuancé',
      isPopular: 0,
      images: [
        '/assets/codial_clean/03_carreau_60x60_mat_gris_perle_salon.jpg',
        '/assets/codial_clean/03_carreau_60x60_mat_gris_perle_tuile.jpg',
      ],
    },
    {
      id: 'carreau-60x60-brillant-onyx-creme',
      name: 'Carreau 60×60 cm Brillant — Onyx Crème & Veines Or',
      subcategory: 'Carreaux de sol',
      description:
        'Carreau 60 × 60 cm finition brillante effet onyx crème parcouru de fines veines dorées chaleureuses, reflétant élégamment la lumière naturelle.',
      dimensions: '60 × 60 cm',
      finish: 'Brillant',
      colorPattern: 'Crème onyx, veines dorées',
      isPopular: 0,
      images: [
        '/assets/codial_clean/04_carreau_60x60_brillant_onyx_creme_salon.jpg',
        '/assets/codial_clean/04_carreau_60x60_brillant_onyx_creme_tuile.jpg',
      ],
    },
    {
      id: 'carreau-60x60-brillant-marbre-ambre',
      name: 'Carreau 60×60 cm Brillant — Marbre Ambre & Bronze',
      subcategory: 'Carreaux de sol',
      description:
        'Carreau 60 × 60 cm finition brillante poli miroir à motif marbre ambre, beige et bronze pour des salons de réception prestigieux.',
      dimensions: '60 × 60 cm',
      finish: 'Brillant',
      colorPattern: 'Ambre, bronze & beige marbré',
      isPopular: 1,
      images: [
        '/assets/codial_clean/05_carreau_60x60_brillant_marbre_ambre_salon.jpg',
        '/assets/codial_clean/05_carreau_60x60_brillant_marbre_ambre_tuile.jpg',
      ],
    },
    {
      id: 'carreau-60x120-brillant-blanc-veine-noire',
      name: 'Carreau 60×120 cm Brillant — Marbre Blanc Veine Noire Verticale',
      subcategory: 'Carreaux de sol & Carreaux muraux',
      description:
        'Grand format 60 × 120 cm finition brillante haute brillance avec veines noires graphiques continues, adapté aussi bien au sol qu’aux murs d’accent.',
      dimensions: '60 × 120 cm',
      finish: 'Brillant',
      colorPattern: 'Blanc pur, veines noires linéaires',
      isPopular: 1,
      images: [
        '/assets/codial_clean/06_carreau_60x120_brillant_blanc_veine_noire_salon.jpg',
        '/assets/codial_clean/06_carreau_60x120_brillant_blanc_veine_noire_tuile.jpg',
      ],
    },
    {
      id: 'carreau-60x120-brillant-marbre-taupe',
      name: 'Carreau 60×120 cm Brillant — Travertin Marbré Taupe & Sable',
      subcategory: 'Carreaux de sol & Carreaux muraux',
      description:
        'Dalle grand format 60 × 120 cm brillante aux stries diagonales taupe, sable et gris doux, apportant chaleur et continuité architecturale au sol comme au mur.',
      dimensions: '60 × 120 cm',
      finish: 'Brillant',
      colorPattern: 'Taupe, sable & gris strié',
      isPopular: 1,
      images: [
        '/assets/codial_clean/07_carreau_60x120_brillant_marbre_taupe_salon.jpg',
        '/assets/codial_clean/07_carreau_60x120_brillant_marbre_taupe_tuile.jpg',
      ],
    },
    {
      id: 'carreau-60x120-brillant-blanc-veine-gris',
      name: 'Carreau 60×120 cm Brillant — Marbre Blanc Veiné Gris Doux',
      subcategory: 'Carreaux de sol & Carreaux muraux',
      description:
        'Carreau 60 × 120 cm brillant blanc cassé à fin veinage gris perle incliné, idéal pour agrandir visuellement les grands séjours et salles à manger.',
      dimensions: '60 × 120 cm',
      finish: 'Brillant',
      colorPattern: 'Blanc lumineux, veinage gris fin',
      isPopular: 0,
      images: [
        '/assets/codial_clean/08_carreau_60x120_brillant_blanc_veine_gris_salon.jpg',
        '/assets/codial_clean/08_carreau_60x120_brillant_blanc_veine_gris_tuile.jpg',
      ],
    },
    {
      id: 'carreau-60x120-brillant-calacatta-gris',
      name: 'Carreau 60×120 cm Brillant — Calacatta Blanc Veiné Gris',
      subcategory: 'Carreaux de sol',
      description:
        'Carreau 60 × 120 cm finition brillante inspiration Calacatta blanc pur avec larges veines grises délicates, parfait pour un intérieur moderne et raffiné.',
      dimensions: '60 × 120 cm',
      finish: 'Brillant',
      colorPattern: 'Calacatta blanc & gris',
      isPopular: 0,
      images: [
        '/assets/codial_clean/09_carreau_60x120_brillant_calacatta_gris_salon.jpg',
        '/assets/codial_clean/09_carreau_60x120_brillant_calacatta_gris_tuile.jpg',
      ],
    },
    {
      id: 'carreau-60x120-brillant-calacatta-eclat',
      name: 'Carreau 60×120 cm Brillant — Marbre Calacatta Réseau Gris',
      subcategory: 'Carreaux de sol & Carreaux muraux',
      description:
        'Grand format 60 × 120 cm brillant blanc éclatant traversé d’un réseau marbré gris structuré pour sols et murs panoramiques.',
      dimensions: '60 × 120 cm',
      finish: 'Brillant',
      colorPattern: 'Blanc éclatant, maillage gris',
      isPopular: 0,
      images: [
        '/assets/codial_clean/10_carreau_60x120_brillant_calacatta_eclat_salon.jpg',
        '/assets/codial_clean/10_carreau_60x120_brillant_calacatta_eclat_tuile.jpg',
      ],
    },
    {
      id: 'carreau-60x120-brillant-marbre-fumee',
      name: 'Carreau 60×120 cm Brillant — Marbre Fumée & Encre',
      subcategory: 'Carreaux de sol & Carreaux muraux',
      description:
        'Carreau 60 × 120 cm brillant effet marbre fumé et volutes d’encre grise sur fond ivoire clair, créant un décor spectaculaire au sol comme au mur.',
      dimensions: '60 × 120 cm',
      finish: 'Brillant',
      colorPattern: 'Ivoire clair, nuages gris fumée',
      isPopular: 0,
      images: [
        '/assets/codial_clean/11_carreau_60x120_brillant_marbre_fumee_salon.jpg',
        '/assets/codial_clean/11_carreau_60x120_brillant_marbre_fumee_tuile.jpg',
      ],
    },
    {
      id: 'carreau-60x120-mat-pierre-grise',
      name: 'Carreau 60×120 cm Mat — Pierre Grise Veinée',
      subcategory: 'Carreaux de sol & Carreaux muraux',
      description:
        'Carreau 60 × 120 cm finition mate effet pierre grise veinée de blanc, particulièrement adapté aux salles de bain modernes, douches à l’italienne et séjours.',
      dimensions: '60 × 120 cm',
      finish: 'Mat',
      colorPattern: 'Gris minéral veiné blanc',
      isPopular: 1,
      images: [
        '/assets/codial_clean/12_carreau_60x120_mat_pierre_grise_sdb.jpg',
        '/assets/codial_clean/12_carreau_60x120_mat_pierre_grise_tuile.jpg',
      ],
    },
  ];

  for (const tile of realTileModels) {
    upsertRealTile.run(
      tile.id,
      tile.name,
      tile.id,
      tile.subcategory,
      tile.description,
      tile.dimensions,
      tile.finish,
      tile.colorPattern,
      tile.isPopular,
      JSON.stringify(tile.images),
      now,
      now
    );
  }

  const posterCount = db
    .prepare('SELECT COUNT(*) as count FROM posters')
    .get() as { count: number };

  if (posterCount.count === 0) {
    db.prepare(`
      INSERT INTO posters (id, title, subtitle, badge_text, price_label, image_url, linked_product_id, is_active, sort_order, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1, ?)
    `).run(
      'poster-pack-sanitaire',
      'Pack Sanitaire WC + Lavabo',
      'Offre officielle CODIAL SARL — Sotuba, Bamako',
      'Livraison gratuite à Bamako',
      '70 000 FCFA',
      '/src/assets/images/pack_sanitaire_wc_lavabo_1797352159225.jpg',
      'pack-sanitaire-wc-lavabo',
      now
    );
  }

  db.prepare(
    "UPDATE posters SET image_url = ? WHERE id = 'poster-pack-sanitaire' AND (image_url = '' OR image_url IS NULL)"
  ).run('/src/assets/images/pack_sanitaire_wc_lavabo_1797352159225.jpg');

  const insertRealGallery = db.prepare(`
    INSERT OR IGNORE INTO gallery_items (id, title, category, description, image_url, is_real_photo, sort_order, created_at)
    VALUES (?, ?, ?, ?, ?, 1, ?, ?)
  `);

  const realGalleryPhotos: Array<{
    id: string;
    title: string;
    category: string;
    description: string;
    imageUrl: string;
    sortOrder: number;
  }> = [
    {
      id: 'real-gal-01-salon',
      title: 'Séjour carrelé 60×60 Mat — Marbre Blanc Veiné Noir & Or',
      category: 'Intérieurs de maisons',
      description: 'Photographie réelle CODIAL SARL — Pose en grand séjour lumineux (60 × 60 cm Mat).',
      imageUrl: '/assets/codial_clean/01_carreau_60x60_mat_marbre_blanc_noir_salon.jpg',
      sortOrder: 1,
    },
    {
      id: 'real-gal-01-tuile',
      title: 'Modèle 60×60 Mat — Marbre Blanc Veiné Noir & Or',
      category: 'Carreaux brillants & muraux',
      description: 'Photographie réelle CODIAL SARL — Vue détaillée du carreau 60 × 60 cm Mat.',
      imageUrl: '/assets/codial_clean/01_carreau_60x60_mat_marbre_blanc_noir_tuile.jpg',
      sortOrder: 2,
    },
    {
      id: 'real-gal-02-salon',
      title: 'Intérieur 60×60 Mat — Pierre Anthracite',
      category: 'Intérieurs de maisons',
      description: 'Photographie réelle CODIAL SARL — Sol en carreaux gris anthracite 60 × 60 cm Mat.',
      imageUrl: '/assets/codial_clean/02_carreau_60x60_mat_pierre_anthracite_salon.jpg',
      sortOrder: 3,
    },
    {
      id: 'real-gal-02-tuile',
      title: 'Modèle 60×60 Mat — Effet Pierre Anthracite',
      category: 'Carreaux brillants & muraux',
      description: 'Photographie réelle CODIAL SARL — Vue détaillée du carreau 60 × 60 cm Mat.',
      imageUrl: '/assets/codial_clean/02_carreau_60x60_mat_pierre_anthracite_tuile.jpg',
      sortOrder: 4,
    },
    {
      id: 'real-gal-03-salon',
      title: 'Salon moderne 60×60 Mat — Gris Perle',
      category: 'Intérieurs de maisons',
      description: 'Photographie réelle CODIAL SARL — Revêtement de sol 60 × 60 cm Gris Perle Mat.',
      imageUrl: '/assets/codial_clean/03_carreau_60x60_mat_gris_perle_salon.jpg',
      sortOrder: 5,
    },
    {
      id: 'real-gal-03-tuile',
      title: 'Modèle 60×60 Mat — Gris Perle',
      category: 'Carreaux brillants & muraux',
      description: 'Photographie réelle CODIAL SARL — Vue détaillée du carreau 60 × 60 cm Mat.',
      imageUrl: '/assets/codial_clean/03_carreau_60x60_mat_gris_perle_tuile.jpg',
      sortOrder: 6,
    },
    {
      id: 'real-gal-04-salon',
      title: 'Intérieur lumineux 60×60 Brillant — Onyx Crème & Or',
      category: 'Intérieurs de maisons',
      description: 'Photographie réelle CODIAL SARL — Sol brillant effet onyx crème et or.',
      imageUrl: '/assets/codial_clean/04_carreau_60x60_brillant_onyx_creme_salon.jpg',
      sortOrder: 7,
    },
    {
      id: 'real-gal-04-tuile',
      title: 'Modèle 60×60 Brillant — Onyx Crème & Veines Or',
      category: 'Carreaux brillants & muraux',
      description: 'Photographie réelle CODIAL SARL — Vue détaillée du carreau 60 × 60 cm Brillant.',
      imageUrl: '/assets/codial_clean/04_carreau_60x60_brillant_onyx_creme_tuile.jpg',
      sortOrder: 8,
    },
    {
      id: 'real-gal-05-salon',
      title: 'Grand salon 60×60 Brillant — Marbre Ambre & Bronze',
      category: 'Intérieurs de maisons',
      description: 'Photographie réelle CODIAL SARL — Sol poli effet marbre ambre et bronze.',
      imageUrl: '/assets/codial_clean/05_carreau_60x60_brillant_marbre_ambre_salon.jpg',
      sortOrder: 9,
    },
    {
      id: 'real-gal-05-tuile',
      title: 'Modèle 60×60 Brillant — Marbre Ambre & Bronze',
      category: 'Carreaux brillants & muraux',
      description: 'Photographie réelle CODIAL SARL — Vue détaillée du carreau 60 × 60 cm Brillant.',
      imageUrl: '/assets/codial_clean/05_carreau_60x60_brillant_marbre_ambre_tuile.jpg',
      sortOrder: 10,
    },
    {
      id: 'real-gal-06-salon',
      title: 'Salle à manger 60×120 Brillant — Marbre Blanc Veine Noire',
      category: 'Intérieurs de maisons',
      description: 'Photographie réelle CODIAL SARL — Dalles 60 × 120 cm posées au sol et au mur.',
      imageUrl: '/assets/codial_clean/06_carreau_60x120_brillant_blanc_veine_noire_salon.jpg',
      sortOrder: 11,
    },
    {
      id: 'real-gal-06-tuile',
      title: 'Modèle 60×120 Brillant — Marbre Blanc Veine Noire',
      category: 'Carreaux brillants & muraux',
      description: 'Photographie réelle CODIAL SARL — Présentation showroom grand format 60 × 120 cm.',
      imageUrl: '/assets/codial_clean/06_carreau_60x120_brillant_blanc_veine_noire_tuile.jpg',
      sortOrder: 12,
    },
    {
      id: 'real-gal-07-salon',
      title: 'Séjour contemporain 60×120 Brillant — Travertin Taupe & Sable',
      category: 'Intérieurs de maisons',
      description: 'Photographie réelle CODIAL SARL — Harmonie sol et mur en 60 × 120 cm Brillant.',
      imageUrl: '/assets/codial_clean/07_carreau_60x120_brillant_marbre_taupe_salon.jpg',
      sortOrder: 13,
    },
    {
      id: 'real-gal-07-tuile',
      title: 'Modèle 60×120 Brillant — Travertin Taupe & Sable',
      category: 'Carreaux brillants & muraux',
      description: 'Photographie réelle CODIAL SARL — Présentation showroom grand format 60 × 120 cm.',
      imageUrl: '/assets/codial_clean/07_carreau_60x120_brillant_marbre_taupe_tuile.jpg',
      sortOrder: 14,
    },
    {
      id: 'real-gal-08-salon',
      title: 'Salon clair 60×120 Brillant — Marbre Blanc Veiné Gris Doux',
      category: 'Intérieurs de maisons',
      description: 'Photographie réelle CODIAL SARL — Sol brillant grand format 60 × 120 cm.',
      imageUrl: '/assets/codial_clean/08_carreau_60x120_brillant_blanc_veine_gris_salon.jpg',
      sortOrder: 15,
    },
    {
      id: 'real-gal-08-tuile',
      title: 'Modèle 60×120 Brillant — Marbre Blanc Veiné Gris Doux',
      category: 'Carreaux brillants & muraux',
      description: 'Photographie réelle CODIAL SARL — Présentation showroom grand format 60 × 120 cm.',
      imageUrl: '/assets/codial_clean/08_carreau_60x120_brillant_blanc_veine_gris_tuile.jpg',
      sortOrder: 16,
    },
    {
      id: 'real-gal-09-salon',
      title: 'Salon prestigieux 60×120 Brillant — Calacatta Gris',
      category: 'Intérieurs de maisons',
      description: 'Photographie réelle CODIAL SARL — Carrelage effet Calacatta grand format.',
      imageUrl: '/assets/codial_clean/09_carreau_60x120_brillant_calacatta_gris_salon.jpg',
      sortOrder: 17,
    },
    {
      id: 'real-gal-09-tuile',
      title: 'Modèle 60×120 Brillant — Calacatta Blanc Veiné Gris',
      category: 'Carreaux brillants & muraux',
      description: 'Photographie réelle CODIAL SARL — Présentation showroom grand format 60 × 120 cm.',
      imageUrl: '/assets/codial_clean/09_carreau_60x120_brillant_calacatta_gris_tuile.jpg',
      sortOrder: 18,
    },
    {
      id: 'real-gal-10-salon',
      title: 'Espace repas 60×120 Brillant — Calacatta Réseau Gris',
      category: 'Intérieurs de maisons',
      description: 'Photographie réelle CODIAL SARL — Pose sol et mur grand format 60 × 120 cm.',
      imageUrl: '/assets/codial_clean/10_carreau_60x120_brillant_calacatta_eclat_salon.jpg',
      sortOrder: 19,
    },
    {
      id: 'real-gal-10-tuile',
      title: 'Modèle 60×120 Brillant — Calacatta Réseau Gris',
      category: 'Carreaux brillants & muraux',
      description: 'Photographie réelle CODIAL SARL — Présentation showroom grand format 60 × 120 cm.',
      imageUrl: '/assets/codial_clean/10_carreau_60x120_brillant_calacatta_eclat_tuile.jpg',
      sortOrder: 20,
    },
    {
      id: 'real-gal-11-salon',
      title: 'Intérieur panoramique 60×120 Brillant — Marbre Fumée & Encre',
      category: 'Intérieurs de maisons',
      description: 'Photographie réelle CODIAL SARL — Dalles 60 × 120 cm aspect marbre fumé.',
      imageUrl: '/assets/codial_clean/11_carreau_60x120_brillant_marbre_fumee_salon.jpg',
      sortOrder: 21,
    },
    {
      id: 'real-gal-11-tuile',
      title: 'Modèle 60×120 Brillant — Marbre Fumée & Encre',
      category: 'Carreaux brillants & muraux',
      description: 'Photographie réelle CODIAL SARL — Présentation showroom grand format 60 × 120 cm.',
      imageUrl: '/assets/codial_clean/11_carreau_60x120_brillant_marbre_fumee_tuile.jpg',
      sortOrder: 22,
    },
    {
      id: 'real-gal-12-sdb',
      title: 'Salle de bain moderne 60×120 Mat — Pierre Grise Veinée',
      category: 'Salles de bain modernes',
      description: 'Photographie réelle CODIAL SARL — Douche et murs en carreaux 60 × 120 cm Mat.',
      imageUrl: '/assets/codial_clean/12_carreau_60x120_mat_pierre_grise_sdb.jpg',
      sortOrder: 23,
    },
    {
      id: 'real-gal-12-tuile',
      title: 'Modèle 60×120 Mat — Pierre Grise Veinée',
      category: 'Carreaux brillants & muraux',
      description: 'Photographie réelle CODIAL SARL — Présentation showroom grand format 60 × 120 cm Mat.',
      imageUrl: '/assets/codial_clean/12_carreau_60x120_mat_pierre_grise_tuile.jpg',
      sortOrder: 24,
    },
  ];

  for (const item of realGalleryPhotos) {
    insertRealGallery.run(
      item.id,
      item.title,
      item.category,
      item.description,
      item.imageUrl,
      item.sortOrder,
      now
    );
  }

  const insertGallery = db.prepare(`
    INSERT OR IGNORE INTO gallery_items (id, title, category, description, image_url, is_real_photo, sort_order, created_at)
    VALUES (?, ?, ?, ?, ?, 0, ?, ?)
  `);
  insertGallery.run(
    'gal-ambiance-salon',
    'Intérieur moderne carrelé — Illustration d’ambiance',
    'Intérieurs de maisons',
    'Visuel d’illustration architecturale. Remplacez ce visuel par vos photographies réelles de produits publiées par CODIAL SARL depuis l’administration.',
    '/src/assets/images/hero_luxury_tiled_interior_1797350814085.jpg',
    1,
    now
  );
  insertGallery.run(
    'gal-ambiance-carreaux',
    'Présentation carreaux brillants & mats — Illustration',
    'Carreaux brillants & muraux',
    'Visuel d’illustration showroom. Ajoutez ici les photographies réelles de vos carreaux 30×30, 40×40, 60×60 et 60×120 cm.',
    '/src/assets/images/category_tiles_ambiance_1797350814499.jpg',
    2,
    now
  );
  insertGallery.run(
    'gal-ambiance-faiences-murales',
    'Carreaux muraux & revêtements — Illustration',
    'Carreaux brillants & muraux',
    'Visuel d’illustration des revêtements muraux et faïences (30×45, 20×30, 30×60 cm). Remplacez par les photos réelles CODIAL SARL.',
    '/src/assets/images/carreaux_muraux_faiences_1797352160869.jpg',
    3,
    now
  );
  insertGallery.run(
    'gal-ambiance-sanitaires',
    'Salle de bain moderne — Illustration d’ambiance',
    'Salles de bain modernes',
    'Visuel d’illustration architecturale. Remplacez par les photos réelles de vos WC, lavabos et packs sanitaires CODIAL SARL.',
    '/src/assets/images/category_sanitary_ambiance_1797350814988.jpg',
    4,
    now
  );
  insertGallery.run(
    'gal-ambiance-wc-lavabo',
    'Ensemble WC & Lavabo céramique — Illustration',
    'WC et lavabos',
    'Illustration représentative de l’offre Pack Sanitaire WC + Lavabo à 70 000 FCFA. Importez les photos réelles en stock depuis l’administration.',
    '/src/assets/images/pack_sanitaire_wc_lavabo_1797352159225.jpg',
    5,
    now
  );
  insertGallery.run(
    'gal-ambiance-douche-robinetterie',
    'Espace douche & robinetterie — Illustration',
    'Salles de bain modernes',
    'Illustration d’ensemble douche, mitigeur et revêtement mural. Personnalisable avec vos photos réelles CODIAL SARL.',
    '/src/assets/images/douche_robinetterie_luxe_1797352159760.jpg',
    6,
    now
  );
  insertGallery.run(
    'gal-ambiance-portes',
    'Porte architecturale contemporaine — Illustration',
    'Portes',
    'Visuel d’illustration. Importez les photographies réelles de vos portes disponibles en showroom à Sotuba.',
    '/src/assets/images/category_doors_ambiance_1797350815576.jpg',
    7,
    now
  );
  insertGallery.run(
    'gal-ambiance-materiaux',
    'Accessoires, profilés & équipements — Illustration',
    'Showroom CODIAL SARL',
    'Visuel d’illustration des matériaux complémentaires et finitions disponibles sur demande à Sotuba.',
    '/src/assets/images/autres_produits_materiaux_1797352159688.jpg',
    8,
    now
  );
}

seedInitialData();

export function getSettings(): SiteSettings {
  const rows = db.prepare('SELECT key, value FROM settings').all() as Array<{
    key: string;
    value: string;
  }>;
  const map: Record<string, string> = {};
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return { ...DEFAULT_SETTINGS, ...map } as SiteSettings;
}

export function updateSettings(partial: Partial<SiteSettings>): SiteSettings {
  const allowedKeys = new Set(Object.keys(DEFAULT_SETTINGS));
  const upsert = db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  );
  for (const [k, v] of Object.entries(partial)) {
    if (allowedKeys.has(k) && typeof v === 'string') {
      upsert.run(k, v.slice(0, 2000));
    }
  }
  return getSettings();
}

function mapCategory(row: Record<string, unknown>): Category {
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    subtitle: String(row.subtitle ?? ''),
    description: String(row.description ?? ''),
    imageUrl: String(row.image_url ?? ''),
    isIllustration: Boolean(row.is_illustration),
    sortOrder: Number(row.sort_order ?? 0),
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
  };
}

function mapProduct(row: Record<string, unknown>): Product {
  let images: string[] = [];
  try {
    const parsed = JSON.parse(String(row.images_json ?? '[]'));
    if (Array.isArray(parsed)) {
      images = parsed.filter((u): u is string => typeof u === 'string');
    }
  } catch {
    images = [];
  }
  return {
    id: String(row.id),
    categoryId: String(row.category_id),
    name: String(row.name),
    slug: String(row.slug),
    subcategory: String(row.subcategory ?? ''),
    description: String(row.description ?? ''),
    dimensions: String(row.dimensions ?? ''),
    finish: String(row.finish ?? ''),
    colorPattern: String(row.color_pattern ?? ''),
    priceFcfa:
      row.price_fcfa === null || row.price_fcfa === undefined
        ? null
        : Number(row.price_fcfa),
    freeDeliveryBamako: Boolean(row.free_delivery_bamako),
    availability: String(row.availability ?? 'sur_confirmation') as AvailabilityStatus,
    stockQty:
      row.stock_qty === null || row.stock_qty === undefined
        ? null
        : Number(row.stock_qty),
    isPopular: Boolean(row.is_popular),
    isFeaturedOffer: Boolean(row.is_featured_offer),
    images,
    viewsCount: Number(row.views_count ?? 0),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapPoster(row: Record<string, unknown>): Poster {
  return {
    id: String(row.id),
    title: String(row.title),
    subtitle: String(row.subtitle ?? ''),
    badgeText: String(row.badge_text ?? ''),
    priceLabel: String(row.price_label ?? ''),
    imageUrl: String(row.image_url ?? ''),
    linkedProductId: row.linked_product_id ? String(row.linked_product_id) : null,
    isActive: Boolean(row.is_active),
    sortOrder: Number(row.sort_order ?? 0),
    createdAt: String(row.created_at),
  };
}

function mapGalleryItem(row: Record<string, unknown>): GalleryItem {
  return {
    id: String(row.id),
    title: String(row.title),
    category: String(row.category ?? ''),
    description: String(row.description ?? ''),
    imageUrl: String(row.image_url),
    isRealPhoto: Boolean(row.is_real_photo),
    sortOrder: Number(row.sort_order ?? 0),
    createdAt: String(row.created_at),
  };
}

function mapOrder(row: Record<string, unknown>): Order {
  let items: OrderItem[] = [];
  try {
    const parsed = JSON.parse(String(row.items_json ?? '[]'));
    if (Array.isArray(parsed)) items = parsed;
  } catch {
    items = [];
  }
  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    customerName: String(row.customer_name),
    customerPhone: String(row.customer_phone),
    customerEmail: String(row.customer_email ?? ''),
    deliveryDistrict: String(row.delivery_district),
    deliveryAddress: String(row.delivery_address),
    notes: String(row.notes ?? ''),
    items,
    totalFcfa:
      row.total_fcfa === null || row.total_fcfa === undefined
        ? null
        : Number(row.total_fcfa),
    channel: (row.channel === 'whatsapp' ? 'whatsapp' : 'site') as 'site' | 'whatsapp',
    status: String(row.status ?? 'en_attente') as OrderStatus,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapQuote(row: Record<string, unknown>): QuoteRequest {
  return {
    id: String(row.id),
    customerName: String(row.customer_name),
    customerPhone: String(row.customer_phone),
    customerEmail: String(row.customer_email ?? ''),
    projectLocation: String(row.project_location ?? ''),
    productId: row.product_id ? String(row.product_id) : null,
    productName: String(row.product_name ?? ''),
    subject: String(row.subject ?? ''),
    message: String(row.message),
    type: String(row.type ?? 'contact') as QuoteType,
    status: row.status === 'traite' ? 'traite' : 'nouveau',
    createdAt: String(row.created_at),
  };
}

export function getStorefrontData(includeInactive = false): StorefrontData {
  const settings = getSettings();
  const categories = (
    db
      .prepare(
        includeInactive
          ? 'SELECT * FROM categories ORDER BY sort_order ASC, created_at ASC'
          : 'SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order ASC, created_at ASC'
      )
      .all() as Array<Record<string, unknown>>
  ).map(mapCategory);

  const products = (
    db
      .prepare('SELECT * FROM products ORDER BY is_featured_offer DESC, is_popular DESC, created_at DESC')
      .all() as Array<Record<string, unknown>>
  ).map(mapProduct);

  const posters = (
    db
      .prepare(
        includeInactive
          ? 'SELECT * FROM posters ORDER BY sort_order ASC, created_at DESC'
          : 'SELECT * FROM posters WHERE is_active = 1 ORDER BY sort_order ASC, created_at DESC'
      )
      .all() as Array<Record<string, unknown>>
  ).map(mapPoster);

  const gallery = (
    db
      .prepare('SELECT * FROM gallery_items ORDER BY is_real_photo DESC, sort_order ASC, created_at DESC')
      .all() as Array<Record<string, unknown>>
  ).map(mapGalleryItem);

  return { settings, categories, products, posters, gallery };
}

export function getOrders(): Order[] {
  return (
    db
      .prepare('SELECT * FROM orders ORDER BY created_at DESC')
      .all() as Array<Record<string, unknown>>
  ).map(mapOrder);
}

export function getQuotes(): QuoteRequest[] {
  return (
    db
      .prepare('SELECT * FROM quotes ORDER BY created_at DESC')
      .all() as Array<Record<string, unknown>>
  ).map(mapQuote);
}

export function getAdminStats(): AdminStats {
  const orderTotals = db
    .prepare(
      `SELECT
        COUNT(*) as totalOrders,
        SUM(CASE WHEN status = 'en_attente' THEN 1 ELSE 0 END) as pendingOrders,
        SUM(CASE WHEN status = 'confirmee' THEN 1 ELSE 0 END) as confirmedOrders
      FROM orders`
    )
    .get() as {
    totalOrders: number;
    pendingOrders: number | null;
    confirmedOrders: number | null;
  };

  const productTotals = db
    .prepare(
      `SELECT
        COUNT(*) as totalProducts,
        SUM(CASE WHEN availability = 'disponible' THEN 1 ELSE 0 END) as availableProducts
      FROM products`
    )
    .get() as { totalProducts: number; availableProducts: number | null };

  const quoteTotals = db
    .prepare('SELECT COUNT(*) as totalQuotes FROM quotes')
    .get() as { totalQuotes: number };

  const mostViewed = db
    .prepare(
      'SELECT id, name, views_count as viewsCount, category_id as categoryId FROM products ORDER BY views_count DESC, created_at DESC LIMIT 5'
    )
    .all() as Array<{
    id: string;
    name: string;
    viewsCount: number;
    categoryId: string;
  }>;

  return {
    totalOrders: Number(orderTotals.totalOrders ?? 0),
    pendingOrders: Number(orderTotals.pendingOrders ?? 0),
    confirmedOrders: Number(orderTotals.confirmedOrders ?? 0),
    availableProducts: Number(productTotals.availableProducts ?? 0),
    totalProducts: Number(productTotals.totalProducts ?? 0),
    totalQuotes: Number(quoteTotals.totalQuotes ?? 0),
    mostViewedProducts: mostViewed,
  };
}
