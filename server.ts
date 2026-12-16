import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import {
  db,
  getAdminStats,
  getOrders,
  getQuotes,
  getStorefrontData,
  updateSettings,
  uploadsDir,
} from './src/server/db.ts';
import type { AvailabilityStatus, OrderItem, OrderStatus, QuoteType } from './src/types.ts';

dotenv.config();

const PORT = 3000;
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80);
}

function isSafeImageUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.length > 1000) return false;
  if (
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/assets/')
  ) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeText(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function signSessionToken(): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      exp: expiresAt,
      ver: credentialVersion(),
      nonce: crypto.randomBytes(8).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

function verifySessionToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
      ver?: string;
    };
    // Un changement de mot de passe déconnecte toutes les anciennes sessions.
    return (
      decoded.role === 'admin' &&
      typeof decoded.exp === 'number' &&
      decoded.exp > Date.now() &&
      decoded.ver === credentialVersion()
    );
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization ?? '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentification administrateur requise.' });
    return;
  }
  const token = header.slice(7).trim();
  if (!verifySessionToken(token)) {
    res.status(401).json({ error: 'Session expirée ou invalide.' });
    return;
  }
  next();
}

function timingSafePasswordMatch(input: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

// ---- Identifiants administrateur (email + mot de passe) ----
// Règle : les identifiants changés depuis le tableau de bord (stockés dans la base, mot de passe
// haché) sont ceux qui comptent. ADMIN_EMAIL + ADMIN_PASSWORD servent au premier accès, et de
// secours : si on leur donne de NOUVELLES valeurs, ce sont elles qui reprennent la main (oubli).
type StoredCredential = {
  email: string;
  password_hash: string;
  salt: string;
  updated_at: string;
  env_fingerprint: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(val: unknown): string {
  return typeof val === 'string' ? val.trim().toLowerCase().slice(0, 120) : '';
}

function scryptHex(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function getEnvEmail(): string {
  return normalizeEmail(process.env.ADMIN_EMAIL ?? '');
}

function getEnvPassword(): string {
  return (process.env.ADMIN_PASSWORD ?? '').trim();
}

function getStoredCredential(): StoredCredential | undefined {
  return db
    .prepare(
      'SELECT email, password_hash, salt, updated_at, env_fingerprint FROM admin_credentials WHERE id = 1'
    )
    .get() as StoredCredential | undefined;
}

/** Empreinte de ADMIN_EMAIL + ADMIN_PASSWORD au moment où les identifiants de la base ont été enregistrés. */
function envFingerprint(salt: string): string {
  const pw = getEnvPassword();
  return pw ? scryptHex(`env:${getEnvEmail()}\n${pw}`, salt) : '';
}

/** Quels identifiants sont en vigueur : 'db', 'env' ou 'none'. */
function activeCredentialSource(): 'db' | 'env' | 'none' {
  const stored = getStoredCredential();
  const envComplete = getEnvPassword().length > 0 && getEnvEmail().length > 0;
  if (stored) {
    const envChanged = envComplete && envFingerprint(stored.salt) !== stored.env_fingerprint;
    return envChanged ? 'env' : 'db';
  }
  return envComplete ? 'env' : 'none';
}

/** Email administrateur en vigueur. Une base sans email (ancienne version) prend ADMIN_EMAIL. */
function activeAdminEmail(): string {
  const source = activeCredentialSource();
  if (source === 'db') return getStoredCredential()?.email || getEnvEmail();
  if (source === 'env') return getEnvEmail();
  return '';
}

function credentialVersion(): string {
  const source = activeCredentialSource();
  if (source === 'db') return `db:${getStoredCredential()?.updated_at ?? ''}`;
  if (source === 'env') {
    return `env:${crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(`${getEnvEmail()}\n${getEnvPassword()}`)
      .digest('hex')
      .slice(0, 16)}`;
  }
  return 'none';
}

function checkAdminPassword(input: string): boolean {
  const source = activeCredentialSource();
  if (source === 'env') return timingSafePasswordMatch(input, getEnvPassword());
  if (source === 'db') {
    const stored = getStoredCredential()!;
    const derived = Buffer.from(scryptHex(input, stored.salt), 'hex');
    const expected = Buffer.from(stored.password_hash, 'hex');
    return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
  }
  return false;
}

function checkAdminLogin(email: string, password: string): boolean {
  const expectedEmail = activeAdminEmail();
  // On vérifie toujours le mot de passe, même si l'email est faux (même durée de réponse).
  const passwordOk = checkAdminPassword(password);
  const emailOk = expectedEmail.length > 0 && timingSafePasswordMatch(email, expectedEmail);
  return passwordOk && emailOk;
}

function saveAdminCredentials(email: string, password: string): void {
  const salt = crypto.randomBytes(16).toString('hex');
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO admin_credentials (id, email, password_hash, salt, updated_at, env_fingerprint)
     VALUES (1, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET email = excluded.email, password_hash = excluded.password_hash,
       salt = excluded.salt, updated_at = excluded.updated_at, env_fingerprint = excluded.env_fingerprint`
  ).run(email, scryptHex(password, salt), salt, now, envFingerprint(salt));
}

// Limite les essais de mot de passe : 5 échecs par adresse IP toutes les 15 minutes.
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILURES = 5;
const loginFailures = new Map<string, { count: number; firstAt: number }>();

function loginBlockedFor(ip: string): number {
  const entry = loginFailures.get(ip);
  if (!entry) return 0;
  const elapsed = Date.now() - entry.firstAt;
  if (elapsed > LOGIN_WINDOW_MS) {
    loginFailures.delete(ip);
    return 0;
  }
  return entry.count >= LOGIN_MAX_FAILURES ? LOGIN_WINDOW_MS - elapsed : 0;
}

function recordLoginFailure(ip: string): void {
  const entry = loginFailures.get(ip);
  if (!entry || Date.now() - entry.firstAt > LOGIN_WINDOW_MS) {
    loginFailures.set(ip, { count: 1, firstAt: Date.now() });
  } else {
    entry.count += 1;
  }
}

async function startServer() {
  const app = express();
  // Le site est servi derrière un seul proxy (hébergeur) : on lit l'IP réelle du visiteur.
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(
    '/uploads',
    express.static(uploadsDir, {
      fallthrough: false,
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'public, max-age=86400');
      },
    })
  );

  // Public Storefront API
  app.get('/api/storefront', (_req, res) => {
    res.json(getStorefrontData(false));
  });

  app.post('/api/products/:id/view', (req, res) => {
    const id = sanitizeText(req.params.id, 120);
    if (!id) {
      res.status(400).json({ error: 'ID invalide.' });
      return;
    }
    db.prepare('UPDATE products SET views_count = views_count + 1 WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  app.post('/api/orders', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const customerName = sanitizeText(body.customerName, 120);
    const customerPhone = sanitizeText(body.customerPhone, 40);
    const customerEmail = sanitizeText(body.customerEmail, 120);
    const deliveryDistrict = sanitizeText(body.deliveryDistrict, 120);
    const deliveryAddress = sanitizeText(body.deliveryAddress, 300);
    const notes = sanitizeText(body.notes, 600);
    const channel = body.channel === 'whatsapp' ? 'whatsapp' : 'site';
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !customerPhone || !deliveryDistrict || !deliveryAddress) {
      res.status(400).json({
        error: 'Veuillez renseigner votre nom, téléphone, quartier et adresse de livraison.',
      });
      return;
    }
    if (rawItems.length === 0 || rawItems.length > 50) {
      res.status(400).json({ error: 'Votre panier est vide ou invalide.' });
      return;
    }

    const selectProduct = db.prepare('SELECT id, name, price_fcfa, dimensions FROM products WHERE id = ?');
    const verifiedItems: OrderItem[] = [];
    let hasUnpricedItem = false;
    let totalFcfa = 0;

    for (const raw of rawItems) {
      if (!raw || typeof raw !== 'object') continue;
      const itemObj = raw as Record<string, unknown>;
      const productId = sanitizeText(itemObj.productId, 120);
      const quantity = Math.max(1, Math.min(9999, Math.floor(Number(itemObj.quantity) || 1)));
      const dbProd = selectProduct.get(productId) as
        | { id: string; name: string; price_fcfa: number | null; dimensions: string }
        | undefined;
      if (!dbProd) {
        res.status(400).json({ error: `Produit introuvable : ${productId}` });
        return;
      }
      if (dbProd.price_fcfa === null || dbProd.price_fcfa === undefined) {
        hasUnpricedItem = true;
      } else {
        totalFcfa += dbProd.price_fcfa * quantity;
      }
      verifiedItems.push({
        productId: dbProd.id,
        productName: dbProd.name,
        quantity,
        unitPriceFcfa: dbProd.price_fcfa,
        dimensions: dbProd.dimensions || undefined,
      });
    }

    if (verifiedItems.length === 0) {
      res.status(400).json({ error: 'Aucun article valide dans la commande.' });
      return;
    }

    const id = crypto.randomUUID();
    const orderNumber = `COD-${new Date().getFullYear()}-${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;
    const now = new Date().toISOString();
    const computedTotal = hasUnpricedItem && totalFcfa === 0 ? null : totalFcfa;

    db.prepare(
      `INSERT INTO orders (
        id, order_number, customer_name, customer_phone, customer_email,
        delivery_district, delivery_address, notes, items_json, total_fcfa,
        channel, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'en_attente', ?, ?)`
    ).run(
      id,
      orderNumber,
      customerName,
      customerPhone,
      customerEmail,
      deliveryDistrict,
      deliveryAddress,
      notes,
      JSON.stringify(verifiedItems),
      computedTotal,
      channel,
      now,
      now
    );

    res.status(201).json({
      id,
      orderNumber,
      totalFcfa: computedTotal,
      items: verifiedItems,
      status: 'en_attente',
      createdAt: now,
    });
  });

  app.post('/api/quotes', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const customerName = sanitizeText(body.customerName, 120);
    const customerPhone = sanitizeText(body.customerPhone, 40);
    const customerEmail = sanitizeText(body.customerEmail, 120);
    const projectLocation = sanitizeText(body.projectLocation, 160);
    const productId = sanitizeText(body.productId, 120) || null;
    const productName = sanitizeText(body.productName, 160);
    const subject = sanitizeText(body.subject, 160);
    const message = sanitizeText(body.message, 2000);
    const allowedTypes = new Set<QuoteType>(['contact', 'devis', 'info_produit']);
    const type: QuoteType = allowedTypes.has(body.type as QuoteType)
      ? (body.type as QuoteType)
      : 'contact';

    if (!customerName || !customerPhone || !message) {
      res.status(400).json({
        error: 'Veuillez renseigner votre nom, numéro de téléphone et votre message.',
      });
      return;
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO quotes (
        id, customer_name, customer_phone, customer_email, project_location,
        product_id, product_name, subject, message, type, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'nouveau', ?)`
    ).run(
      id,
      customerName,
      customerPhone,
      customerEmail,
      projectLocation,
      productId,
      productName,
      subject,
      message,
      type,
      now
    );

    res.status(201).json({ id, status: 'nouveau', createdAt: now });
  });

  // Admin Auth Routes
  app.get('/api/admin/auth-status', (_req, res) => {
    const source = activeCredentialSource();
    const ready = activeAdminEmail().length > 0;
    res.json({
      configuredViaEnv: ready && source === 'env',
      hasClaimedPassword: ready && source === 'db',
    });
  });

  // La création des identifiants depuis le site est désactivée : sinon le premier visiteur
  // de /admin pourrait devenir administrateur. Ils se règlent avec ADMIN_EMAIL + ADMIN_PASSWORD.
  app.post('/api/admin/claim', (_req, res) => {
    res.status(403).json({
      error:
        'La création des identifiants depuis le site est désactivée. Définissez ADMIN_EMAIL et ADMIN_PASSWORD sur le serveur.',
    });
  });

  const tooManyAttempts = (ip: string, res: Response): boolean => {
    const waitMs = loginBlockedFor(ip);
    if (waitMs > 0) {
      res.status(429).json({
        error: `Trop d’essais. Réessayez dans ${Math.ceil(waitMs / 60000)} minute(s).`,
      });
      return true;
    }
    return false;
  };

  app.post('/api/admin/login', (req, res) => {
    const ip = req.ip ?? 'inconnu';
    if (tooManyAttempts(ip, res)) return;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const email = normalizeEmail(body.email);
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password) {
      res.status(400).json({ error: 'Email et mot de passe requis.' });
      return;
    }
    if (activeCredentialSource() === 'none' || !activeAdminEmail()) {
      res.status(403).json({
        error:
          'Aucun identifiant administrateur configuré. Définissez ADMIN_EMAIL et ADMIN_PASSWORD sur le serveur.',
      });
      return;
    }
    if (!checkAdminLogin(email, password)) {
      recordLoginFailure(ip);
      res.status(401).json({ error: 'Email ou mot de passe incorrect.' });
      return;
    }
    loginFailures.delete(ip);
    res.json(signSessionToken());
  });

  // Email actuel, pour pré-remplir le formulaire du tableau de bord.
  app.get('/api/admin/account', requireAdmin, (_req, res) => {
    res.json({ email: activeAdminEmail() });
  });

  // Changer l'email et/ou le mot de passe depuis le tableau de bord
  // (session admin + mot de passe actuel). Nouveau mot de passe vide = on garde l'actuel.
  const updateCredentials = (req: Request, res: Response) => {
    const ip = req.ip ?? 'inconnu';
    if (tooManyAttempts(ip, res)) return;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newEmail = body.newEmail === undefined ? activeAdminEmail() : normalizeEmail(body.newEmail);
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!checkAdminPassword(currentPassword)) {
      recordLoginFailure(ip);
      res.status(401).json({ error: 'Le mot de passe actuel est incorrect.' });
      return;
    }
    if (!EMAIL_RE.test(newEmail)) {
      res.status(400).json({ error: 'Adresse email invalide.' });
      return;
    }
    if (newPassword && (newPassword.length < 10 || newPassword.length > 128)) {
      res.status(400).json({
        error: 'Le nouveau mot de passe doit contenir entre 10 et 128 caractères.',
      });
      return;
    }
    if (newPassword && newPassword === currentPassword) {
      res.status(400).json({ error: 'Le nouveau mot de passe doit être différent de l’actuel.' });
      return;
    }
    if (!newPassword && newEmail === activeAdminEmail()) {
      res.status(400).json({ error: 'Aucun changement : modifiez l’email ou le mot de passe.' });
      return;
    }
    saveAdminCredentials(newEmail, newPassword || currentPassword);
    // Les autres sessions sont déconnectées ; on renvoie une nouvelle session pour celle-ci.
    res.json({ ...signSessionToken(), email: newEmail });
  };
  app.post('/api/admin/credentials', requireAdmin, updateCredentials);
  app.post('/api/admin/password', requireAdmin, updateCredentials);

  // Protected Admin Routes
  app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
    const storefront = getStorefrontData(true);
    res.json({
      ...storefront,
      orders: getOrders(),
      quotes: getQuotes(),
      stats: getAdminStats(),
    });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    if (body.heroImageUrl !== undefined && !isSafeImageUrl(body.heroImageUrl)) {
      res.status(400).json({ error: 'URL d’image bannière invalide.' });
      return;
    }
    if (body.logoUrl !== undefined && !isSafeImageUrl(body.logoUrl)) {
      res.status(400).json({ error: 'URL du logo invalide.' });
      return;
    }
    const updated = updateSettings(body as Record<string, string>);
    res.json({ settings: updated });
  });

  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const filename = sanitizeText(body.filename, 120) || 'photo';
    const mimeType = sanitizeText(body.mimeType, 60);
    const dataBase64 = typeof body.dataBase64 === 'string' ? body.dataBase64 : '';

    const extMap: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/jpg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
    };
    const ext = extMap[mimeType];
    if (!ext) {
      res.status(400).json({ error: 'Format accepté : JPEG, PNG ou WebP uniquement.' });
      return;
    }

    const cleanBase64 = dataBase64.replace(/^data:image\/[a-z+]+;base64,/i, '');
    const buffer = Buffer.from(cleanBase64, 'base64');
    if (buffer.length === 0 || buffer.length > 6 * 1024 * 1024) {
      res.status(400).json({ error: 'Taille d’image invalide (max 6 Mo).' });
      return;
    }

    const baseName = slugify(path.basename(filename, path.extname(filename))) || 'codial';
    const uniqueName = `${baseName}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}${ext}`;
    const targetPath = path.resolve(uploadsDir, uniqueName);
    if (!targetPath.startsWith(uploadsDir + path.sep)) {
      res.status(400).json({ error: 'Chemin de fichier invalide.' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({ url: `/uploads/${uniqueName}` });
  });

  // Categories CRUD
  app.post('/api/admin/categories', requireAdmin, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = sanitizeText(body.name, 100);
    if (!name) {
      res.status(400).json({ error: 'Le nom de la catégorie est requis.' });
      return;
    }
    const imageUrl = sanitizeText(body.imageUrl, 800);
    if (imageUrl && !isSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: 'URL d’image invalide.' });
      return;
    }
    const slug = `${slugify(name) || 'categorie'}-${crypto.randomBytes(2).toString('hex')}`;
    const id = slug;
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO categories (id, slug, name, subtitle, description, image_url, is_illustration, sort_order, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      slug,
      name,
      sanitizeText(body.subtitle, 160),
      sanitizeText(body.description, 1000),
      imageUrl,
      body.isIllustration === false ? 0 : 1,
      Number(body.sortOrder) || 10,
      body.isActive === false ? 0 : 1,
      now
    );
    res.status(201).json({ id, slug });
  });

  app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 120);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = sanitizeText(body.name, 100);
    const imageUrl = sanitizeText(body.imageUrl, 800);
    if (!name) {
      res.status(400).json({ error: 'Le nom est requis.' });
      return;
    }
    if (imageUrl && !isSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: 'URL d’image invalide.' });
      return;
    }
    db.prepare(
      `UPDATE categories SET name = ?, subtitle = ?, description = ?, image_url = ?, is_illustration = ?, sort_order = ?, is_active = ? WHERE id = ?`
    ).run(
      name,
      sanitizeText(body.subtitle, 160),
      sanitizeText(body.description, 1000),
      imageUrl,
      body.isIllustration ? 1 : 0,
      Number(body.sortOrder) || 0,
      body.isActive === false ? 0 : 1,
      id
    );
    res.json({ ok: true });
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 120);
    db.prepare('DELETE FROM categories WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  // Products CRUD
  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = sanitizeText(body.name, 160);
    const categoryId = sanitizeText(body.categoryId, 120);
    if (!name || !categoryId) {
      res.status(400).json({ error: 'Nom et catégorie du produit requis.' });
      return;
    }

    const rawImages = Array.isArray(body.images) ? body.images : [];
    const safeImages = rawImages
      .filter((u): u is string => typeof u === 'string' && u.trim().length > 0 && isSafeImageUrl(u))
      .slice(0, 12);

    const allowedStatus = new Set<AvailabilityStatus>([
      'disponible',
      'sur_commande',
      'sur_confirmation',
      'rupture',
    ]);
    const availability: AvailabilityStatus = allowedStatus.has(body.availability as AvailabilityStatus)
      ? (body.availability as AvailabilityStatus)
      : 'sur_confirmation';

    const priceFcfa =
      body.priceFcfa === null || body.priceFcfa === '' || body.priceFcfa === undefined
        ? null
        : Math.max(0, Math.round(Number(body.priceFcfa)));

    const stockQty =
      body.stockQty === null || body.stockQty === '' || body.stockQty === undefined
        ? null
        : Math.max(0, Math.round(Number(body.stockQty)));

    const id = crypto.randomUUID();
    const slug = `${slugify(name) || 'produit'}-${crypto.randomBytes(2).toString('hex')}`;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO products (
        id, category_id, name, slug, subcategory, description, dimensions, finish,
        color_pattern, price_fcfa, free_delivery_bamako, availability, stock_qty,
        is_popular, is_featured_offer, images_json, views_count, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
    ).run(
      id,
      categoryId,
      name,
      slug,
      sanitizeText(body.subcategory, 120),
      sanitizeText(body.description, 2000),
      sanitizeText(body.dimensions, 120),
      sanitizeText(body.finish, 120),
      sanitizeText(body.colorPattern, 120),
      Number.isFinite(priceFcfa) ? priceFcfa : null,
      body.freeDeliveryBamako ? 1 : 0,
      availability,
      Number.isFinite(stockQty) ? stockQty : null,
      body.isPopular ? 1 : 0,
      body.isFeaturedOffer ? 1 : 0,
      JSON.stringify(safeImages),
      now,
      now
    );

    res.status(201).json({ id, slug });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 120);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = sanitizeText(body.name, 160);
    const categoryId = sanitizeText(body.categoryId, 120);
    if (!name || !categoryId) {
      res.status(400).json({ error: 'Nom et catégorie requis.' });
      return;
    }

    const rawImages = Array.isArray(body.images) ? body.images : [];
    const safeImages = rawImages
      .filter((u): u is string => typeof u === 'string' && u.trim().length > 0 && isSafeImageUrl(u))
      .slice(0, 12);

    const allowedStatus = new Set<AvailabilityStatus>([
      'disponible',
      'sur_commande',
      'sur_confirmation',
      'rupture',
    ]);
    const availability: AvailabilityStatus = allowedStatus.has(body.availability as AvailabilityStatus)
      ? (body.availability as AvailabilityStatus)
      : 'sur_confirmation';

    const priceFcfa =
      body.priceFcfa === null || body.priceFcfa === '' || body.priceFcfa === undefined
        ? null
        : Math.max(0, Math.round(Number(body.priceFcfa)));

    const stockQty =
      body.stockQty === null || body.stockQty === '' || body.stockQty === undefined
        ? null
        : Math.max(0, Math.round(Number(body.stockQty)));

    db.prepare(
      `UPDATE products SET
        category_id = ?, name = ?, subcategory = ?, description = ?, dimensions = ?,
        finish = ?, color_pattern = ?, price_fcfa = ?, free_delivery_bamako = ?,
        availability = ?, stock_qty = ?, is_popular = ?, is_featured_offer = ?,
        images_json = ?, updated_at = ?
      WHERE id = ?`
    ).run(
      categoryId,
      name,
      sanitizeText(body.subcategory, 120),
      sanitizeText(body.description, 2000),
      sanitizeText(body.dimensions, 120),
      sanitizeText(body.finish, 120),
      sanitizeText(body.colorPattern, 120),
      Number.isFinite(priceFcfa) ? priceFcfa : null,
      body.freeDeliveryBamako ? 1 : 0,
      availability,
      Number.isFinite(stockQty) ? stockQty : null,
      body.isPopular ? 1 : 0,
      body.isFeaturedOffer ? 1 : 0,
      JSON.stringify(safeImages),
      new Date().toISOString(),
      id
    );
    res.json({ ok: true });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 120);
    db.prepare('DELETE FROM products WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  // Posters CRUD
  app.post('/api/admin/posters', requireAdmin, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const title = sanitizeText(body.title, 160);
    const imageUrl = sanitizeText(body.imageUrl, 800);
    if (!title) {
      res.status(400).json({ error: 'Titre de l’affiche requis.' });
      return;
    }
    if (imageUrl && !isSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: 'URL d’image invalide.' });
      return;
    }
    const id = crypto.randomUUID();
    db.prepare(
      `INSERT INTO posters (id, title, subtitle, badge_text, price_label, image_url, linked_product_id, is_active, sort_order, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      title,
      sanitizeText(body.subtitle, 240),
      sanitizeText(body.badgeText, 120),
      sanitizeText(body.priceLabel, 80),
      imageUrl,
      sanitizeText(body.linkedProductId, 120) || null,
      body.isActive === false ? 0 : 1,
      Number(body.sortOrder) || 1,
      new Date().toISOString()
    );
    res.status(201).json({ id });
  });

  app.put('/api/admin/posters/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 120);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const title = sanitizeText(body.title, 160);
    const imageUrl = sanitizeText(body.imageUrl, 800);
    if (!title) {
      res.status(400).json({ error: 'Titre requis.' });
      return;
    }
    if (imageUrl && !isSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: 'URL d’image invalide.' });
      return;
    }
    db.prepare(
      `UPDATE posters SET title = ?, subtitle = ?, badge_text = ?, price_label = ?, image_url = ?, linked_product_id = ?, is_active = ?, sort_order = ? WHERE id = ?`
    ).run(
      title,
      sanitizeText(body.subtitle, 240),
      sanitizeText(body.badgeText, 120),
      sanitizeText(body.priceLabel, 80),
      imageUrl,
      sanitizeText(body.linkedProductId, 120) || null,
      body.isActive === false ? 0 : 1,
      Number(body.sortOrder) || 1,
      id
    );
    res.json({ ok: true });
  });

  app.delete('/api/admin/posters/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 120);
    db.prepare('DELETE FROM posters WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  // Gallery CRUD
  app.post('/api/admin/gallery', requireAdmin, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const title = sanitizeText(body.title, 160);
    const imageUrl = sanitizeText(body.imageUrl, 800);
    if (!title || !imageUrl || !isSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: 'Titre et URL/fichier photo valides requis.' });
      return;
    }
    const id = crypto.randomUUID();
    db.prepare(
      `INSERT INTO gallery_items (id, title, category, description, image_url, is_real_photo, sort_order, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      title,
      sanitizeText(body.category, 100) || 'Showroom CODIAL SARL',
      sanitizeText(body.description, 500),
      imageUrl,
      body.isRealPhoto === false ? 0 : 1,
      Number(body.sortOrder) || 1,
      new Date().toISOString()
    );
    res.status(201).json({ id });
  });

  app.delete('/api/admin/gallery/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 120);
    db.prepare('DELETE FROM gallery_items WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  // Orders & Quotes status updates
  app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 120);
    const rawStatus = (req.body as Record<string, unknown>)?.status;
    const allowed = new Set<OrderStatus>(['en_attente', 'confirmee', 'livree', 'annulee']);
    if (typeof rawStatus !== 'string' || !allowed.has(rawStatus as OrderStatus)) {
      res.status(400).json({ error: 'Statut de commande invalide.' });
      return;
    }
    const status = rawStatus as OrderStatus;
    db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run(
      status,
      new Date().toISOString(),
      id
    );
    res.json({ ok: true });
  });

  app.patch('/api/admin/quotes/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 120);
    const status = (req.body as Record<string, unknown>)?.status === 'traite' ? 'traite' : 'nouveau';
    db.prepare('UPDATE quotes SET status = ? WHERE id = ?').run(status, id);
    res.json({ ok: true });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CODIAL SARL server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
