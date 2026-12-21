import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { initializeApp as initializeAdminApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { fileURLToPath } from 'url';
import {
  getAdminCredential,
  saveAdminCredential,
  listApps,
  getAppById,
  upsertApp,
  removeApp,
  listAppVersions,
  insertAppVersion,
  listWebsites,
  getWebsiteById,
  upsertWebsite,
  removeWebsite,
  listCategories,
  upsertCategory,
  removeCategory,
  listAdvertisements,
  getAdvertisementById,
  incrementAdClick,
  upsertAdvertisement,
  removeAdvertisement,
  listMedia,
  upsertMedia,
  removeMedia,
  getSiteSettings,
  saveSiteSettings,
  listDownloadEvents,
  recordDownloadEvent,
  listActivityLogs,
  insertActivityLog,
  listContactMessages,
  insertContactMessage,
  markContactMessageRead,
  removeContactMessage,
  seedDatabaseIfEmpty,
} from './server/db';
import type {
  AppItem,
  AppVersion,
  WebsiteItem,
  Category,
  Advertisement,
  MediaItem,
  SiteSettings,
  CategoryType,
} from './src/types';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
let adminAuth: ReturnType<typeof getAdminAuth> | null = null;
if (fs.existsSync(firebaseConfigPath)) {
  try {
    const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8')) as {
      projectId: string;
      firestoreDatabaseId?: string;
    };
    if (firebaseConfig.projectId) {
      const adminApp = getApps().length
        ? getApp()
        : initializeAdminApp({ projectId: firebaseConfig.projectId });
      adminAuth = getAdminAuth(adminApp);
    }
  } catch (err) {
    console.warn('Firebase Admin config unavailable, continuing with owner password auth:', err);
  }
}

const AUTHORIZED_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'wwwjakirtj@gmail.com').trim().toLowerCase();
const ENV_ADMIN_USERNAME = (process.env.ADMIN_USERNAME || '').trim().toLowerCase();
const ENV_ADMIN_PASSWORD = (process.env.ADMIN_PASSWORD || '').trim();
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

const UPLOADS_DIR = path.resolve(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

interface AuthenticatedRequest extends Request {
  adminUser?: {
    uid: string;
    email: string;
    username: string;
    authMode: 'password' | 'firebase';
  };
}

// Simple brute-force guard for admin auth routes
const authAttempts = new Map<string, { count: number; resetAt: number }>();

function checkAuthRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = authAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    authAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 20) return false;
  entry.count += 1;
  return true;
}

function hashPasswordScrypt(password: string, salt?: string): { salt: string; hash: string } {
  const useSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, useSalt, 64).toString('hex');
  return { salt: useSalt, hash: derived };
}

function verifyPasswordScrypt(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function verifyPlaintextConstantTime(input: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function signAdminSessionToken(payload: { uid: string; email: string; username: string }): string {
  const data = {
    ...payload,
    role: 'super_admin',
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(data), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `xstore.v1.${encoded}.${sig}`;
}

function verifyAdminSessionToken(token: string): { uid: string; email: string; username: string } | null {
  if (!token.startsWith('xstore.v1.')) return null;
  const parts = token.split('.');
  if (parts.length !== 4) return null;
  const [, , encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const a = Buffer.from(sig, 'utf-8');
  const b = Buffer.from(expectedSig, 'utf-8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as {
      uid?: string;
      email?: string;
      username?: string;
      role?: string;
      exp?: number;
    };
    if (
      parsed.role !== 'super_admin' ||
      !parsed.uid ||
      !parsed.email ||
      !parsed.exp ||
      parsed.exp < Date.now()
    ) {
      return null;
    }
    return {
      uid: parsed.uid,
      email: parsed.email,
      username: parsed.username || 'owner',
    };
  } catch {
    return null;
  }
}

async function requireSuperAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    // 1. Verify HMAC-signed Owner Session Token
    const sessionUser = verifyAdminSessionToken(token);
    if (sessionUser) {
      req.adminUser = {
        uid: sessionUser.uid,
        email: sessionUser.email,
        username: sessionUser.username,
        authMode: 'password',
      };
      next();
      return;
    }

    // 2. Fallback: Verify Firebase ID Token (when configured and authenticated with verified owner email)
    if (!adminAuth) {
      res.status(401).json({ error: 'Invalid or expired session' });
      return;
    }
    const decoded = await adminAuth.verifyIdToken(token);
    const email = (decoded.email || '').toLowerCase();
    if (!decoded.email_verified || email !== AUTHORIZED_ADMIN_EMAIL) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    req.adminUser = {
      uid: decoded.uid,
      email,
      username: decoded.name || 'owner',
      authMode: 'firebase',
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session' });
  }
}

function normalizeImageUrlServer(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    const host = parsed.hostname.toLowerCase();

    if (
      host.includes('drive.google.com') ||
      host.includes('docs.google.com') ||
      host.includes('lh3.googleusercontent.com')
    ) {
      const pathMatch = parsed.pathname.match(/\/(?:file\/d|d)\/([a-zA-Z0-9_-]{10,})/);
      const idParam = parsed.searchParams.get('id');
      const fileId = pathMatch?.[1] || (idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam) ? idParam : null);
      if (fileId) {
        return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w1600`;
      }
    }

    if (host.includes('dropbox.com')) {
      const dropboxUrl = new URL(parsed.toString());
      dropboxUrl.searchParams.delete('dl');
      dropboxUrl.searchParams.set('raw', '1');
      return dropboxUrl.toString();
    }

    if (host === 'github.com' && parsed.pathname.includes('/blob/')) {
      return `https://raw.githubusercontent.com${parsed.pathname.replace('/blob/', '/')}`;
    }

    return parsed.toString();
  } catch {
    return '';
  }
}

function isBlockedPrivateHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '::1' ||
    lower === '0.0.0.0' ||
    lower.endsWith('.local') ||
    lower === 'metadata.google.internal'
  ) {
    return true;
  }
  if (/^10\./.test(lower)) return true;
  if (/^192\.168\./.test(lower)) return true;
  if (/^169\.254\./.test(lower)) return true;
  const match172 = lower.match(/^172\.(\d+)\./);
  if (match172 && Number(match172[1]) >= 16 && Number(match172[1]) <= 31) return true;
  return false;
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeStringArray(val: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((v): v is string => typeof v === 'string')
    .map((s) => s.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function isValidUrlOrRelative(val: string, allowEmpty = false): boolean {
  if (!val) return allowEmpty;
  if (val.startsWith('/')) return !val.startsWith('//');
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isValidId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{1,128}$/.test(id);
}

function recordAudit(action: string, targetName: string, email: string) {
  insertActivityLog({
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    action: action.slice(0, 120),
    targetName: targetName.slice(0, 160),
    timestamp: new Date().toISOString(),
    adminEmail: email.slice(0, 200),
  });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  // =====================================================
  // PUBLIC AUTH STATUS & OWNER PASSWORD LOGIN ROUTES
  // =====================================================

  app.get('/api/admin/auth-status', (_req: Request, res: Response) => {
    const cred = getAdminCredential();
    const hasEnvPassword = ENV_ADMIN_PASSWORD.length > 0;
    const setupRequired = !hasEnvPassword && !cred;
    res.json({
      setupRequired,
      hasEnvPassword,
      ownerEmail: AUTHORIZED_ADMIN_EMAIL,
      usernameConfigured: Boolean(ENV_ADMIN_USERNAME || cred?.username),
    });
  });

  app.post('/api/admin/setup', (req: Request, res: Response) => {
    if (!checkAuthRateLimit(req.ip || 'unknown')) {
      res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
      return;
    }

    const existingCred = getAdminCredential();
    if (ENV_ADMIN_PASSWORD.length > 0 || existingCred) {
      res.status(409).json({ error: 'Owner account is already configured. Please sign in.' });
      return;
    }

    const username = sanitizeText(req.body?.username, 60).toLowerCase();
    const email = sanitizeText(req.body?.email, 200).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!username || username.length < 3 || !/^[a-zA-Z0-9_.-]+$/.test(username)) {
      res.status(400).json({ error: 'Username must be at least 3 characters (letters, numbers, _, ., -).' });
      return;
    }
    if (!email || email !== AUTHORIZED_ADMIN_EMAIL) {
      res.status(403).json({ error: `Email must match the authorized store owner email (${AUTHORIZED_ADMIN_EMAIL}).` });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }

    const { salt, hash } = hashPasswordScrypt(password);
    saveAdminCredential({
      id: 'owner',
      username,
      email,
      passwordSalt: salt,
      passwordHash: hash,
      updatedAt: new Date().toISOString(),
    });

    const token = signAdminSessionToken({ uid: 'owner-local', email, username });
    recordAudit('Claimed Owner Access', username, email);
    res.status(201).json({
      authorized: true,
      token,
      user: { uid: 'owner-local', email, username, name: username },
    });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    if (!checkAuthRateLimit(req.ip || 'unknown')) {
      res.status(429).json({ error: 'Too many login attempts. Please wait a few minutes.' });
      return;
    }

    const identifier = sanitizeText(req.body?.identifier, 200).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!identifier || !password) {
      res.status(400).json({ error: 'Please enter your username/email and password.' });
      return;
    }

    // 1. Env override always takes precedence when configured
    if (ENV_ADMIN_PASSWORD.length > 0) {
      const validIdent =
        identifier === AUTHORIZED_ADMIN_EMAIL ||
        (ENV_ADMIN_USERNAME && identifier === ENV_ADMIN_USERNAME);
      if (!validIdent || !verifyPlaintextConstantTime(password, ENV_ADMIN_PASSWORD)) {
        res.status(401).json({ error: 'Invalid username/email or password.' });
        return;
      }
      const username = ENV_ADMIN_USERNAME || 'owner';
      const token = signAdminSessionToken({ uid: 'owner-env', email: AUTHORIZED_ADMIN_EMAIL, username });
      res.json({
        authorized: true,
        token,
        user: { uid: 'owner-env', email: AUTHORIZED_ADMIN_EMAIL, username, name: username },
      });
      return;
    }

    // 2. Claimed SQLite credential verification
    const cred = getAdminCredential();
    if (!cred) {
      res.status(400).json({ error: 'Owner password not set up yet. Complete initial setup first.' });
      return;
    }

    const validIdent =
      identifier === cred.email.toLowerCase() || identifier === cred.username.toLowerCase();
    if (!validIdent || !verifyPasswordScrypt(password, cred.passwordSalt, cred.passwordHash)) {
      res.status(401).json({ error: 'Invalid username/email or password.' });
      return;
    }

    const token = signAdminSessionToken({ uid: 'owner-local', email: cred.email, username: cred.username });
    res.json({
      authorized: true,
      token,
      user: { uid: 'owner-local', email: cred.email, username: cred.username, name: cred.username },
    });
  });

  app.post('/api/admin/change-password', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
    if (ENV_ADMIN_PASSWORD.length > 0) {
      res.status(400).json({ error: 'Password is managed via environment Secrets (ADMIN_PASSWORD).' });
      return;
    }
    const cred = getAdminCredential();
    if (!cred) {
      res.status(400).json({ error: 'No owner credential record found.' });
      return;
    }

    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const nextUsername = sanitizeText(req.body?.username || cred.username, 60).toLowerCase();

    if (!verifyPasswordScrypt(currentPassword, cred.passwordSalt, cred.passwordHash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    if (!nextUsername || nextUsername.length < 3 || !/^[a-zA-Z0-9_.-]+$/.test(nextUsername)) {
      res.status(400).json({ error: 'Username must be at least 3 characters (letters, numbers, _, ., -).' });
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 6 and 128 characters.' });
      return;
    }

    const { salt, hash } = hashPasswordScrypt(newPassword);
    saveAdminCredential({
      id: 'owner',
      username: nextUsername,
      email: cred.email,
      passwordSalt: salt,
      passwordHash: hash,
      updatedAt: new Date().toISOString(),
    });
    const token = signAdminSessionToken({ uid: 'owner-local', email: cred.email, username: nextUsername });
    recordAudit('Updated Owner Credentials', nextUsername, cred.email);
    res.json({
      updated: true,
      token,
      user: { uid: 'owner-local', email: cred.email, username: nextUsername, name: nextUsername },
    });
  });

  // Protected Admin Verification Endpoint
  app.get('/api/admin/verify', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
    res.json({
      authorized: true,
      uid: req.adminUser?.uid,
      email: req.adminUser?.email,
      username: req.adminUser?.username,
    });
  });

  // =====================================================
  // PUBLIC STOREFRONT CATALOG & TELEMETRY API ROUTES
  // =====================================================

  app.get('/api/store/catalog', (_req: Request, res: Response) => {
    res.json({
      apps: listApps(true),
      appVersions: listAppVersions(),
      websites: listWebsites(true),
      categories: listCategories(true),
      advertisements: listAdvertisements(true),
      siteSettings: getSiteSettings(),
    });
  });

  app.post('/api/store/events', (req: Request, res: Response) => {
    const itemId = sanitizeText(req.body?.itemId, 128);
    const itemName = sanitizeText(req.body?.itemName, 140);
    const itemType = req.body?.itemType === 'website' ? 'website' : req.body?.itemType === 'app' ? 'app' : null;
    const version = sanitizeText(req.body?.version || '1.0', 40);
    const source = sanitizeText(req.body?.source || 'Direct', 60);

    if (!isValidId(itemId) || !itemName || !itemType) {
      res.status(400).json({ error: 'Invalid event payload' });
      return;
    }

    if (itemType === 'app' && !getAppById(itemId)) {
      res.status(404).json({ error: 'App not found' });
      return;
    }
    if (itemType === 'website' && !getWebsiteById(itemId)) {
      res.status(404).json({ error: 'Website not found' });
      return;
    }

    recordDownloadEvent({
      id: `evt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      itemId,
      itemName,
      itemType,
      timestamp: new Date().toISOString(),
      version: version || '1.0',
      source: source || 'Direct',
    });

    res.json({ recorded: true });
  });

  app.post('/api/store/contact', (req: Request, res: Response) => {
    const name = sanitizeText(req.body?.name, 100);
    const email = sanitizeText(req.body?.email, 200);
    const message = sanitizeText(req.body?.message, 2000);

    if (name.length < 1 || email.length < 3 || !email.includes('@') || message.length < 5) {
      res.status(400).json({ error: 'Please provide a valid name, email, and message (min 5 characters).' });
      return;
    }

    const id = `msg-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    insertContactMessage({
      id,
      name,
      email,
      message,
      createdAt: new Date().toISOString(),
      read: false,
    });
    res.status(201).json({ delivered: true, id });
  });

  app.post('/api/store/ad-click/:id', (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 128);
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid advertisement ID' });
      return;
    }
    const updated = incrementAdClick(id);
    if (!updated) {
      res.status(404).json({ error: 'Advertisement not found' });
      return;
    }
    res.json({ clicksCount: updated.clicksCount || 0 });
  });

  // =====================================================
  // PROTECTED OWNER ADMIN CRUD API ROUTES
  // =====================================================

  app.get('/api/admin/dashboard-data', requireSuperAdmin, (_req: AuthenticatedRequest, res: Response) => {
    res.json({
      apps: listApps(false),
      appVersions: listAppVersions(),
      websites: listWebsites(false),
      categories: listCategories(false),
      advertisements: listAdvertisements(false),
      media: listMedia(),
      siteSettings: getSiteSettings(),
      downloadEvents: listDownloadEvents(),
      activityLogs: listActivityLogs(),
      contactMessages: listContactMessages(),
    });
  });

  app.post('/api/admin/seed', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
    seedDatabaseIfEmpty();
    recordAudit('Synced Store Catalog', 'Database verified & seeded', req.adminUser?.email || AUTHORIZED_ADMIN_EMAIL);
    res.json({ seeded: true });
  });

  app.post('/api/admin/apps', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body || {};
    const name = sanitizeText(body.name, 120);
    const shortDescription = sanitizeText(body.shortDescription, 300);
    const fullDescription = sanitizeText(body.fullDescription, 5000);
    const category = (sanitizeText(body.category, 60) || 'Tools') as CategoryType;
    const version = sanitizeText(body.version, 40) || '1.0.0';
    const fileSize = sanitizeText(body.fileSize, 40) || '10.0 MB';
    const apkUrl = sanitizeText(body.apkUrl, 4000);
    const rawIcon = sanitizeText(body.icon, 4000);
    const icon = rawIcon ? normalizeImageUrlServer(rawIcon) : '';

    if (!name || !shortDescription || !fullDescription || !isValidUrlOrRelative(apkUrl, false) || (rawIcon && !icon)) {
      res.status(400).json({ error: 'Invalid app fields. Ensure name, descriptions, valid APK link, and valid icon image link are provided.' });
      return;
    }

    const downloadType: AppItem['downloadType'] =
      body.downloadType === 'direct_upload' || body.downloadType === 'google_drive' || body.downloadType === 'external_url'
        ? body.downloadType
        : 'google_drive';
    const status: AppItem['status'] = body.status === 'Draft' ? 'Draft' : 'Published';
    const today = new Date().toISOString().split('T')[0];

    const id = isValidId(sanitizeText(body.id, 128)) ? sanitizeText(body.id, 128) : `app-${Date.now()}`;
    const newApp: AppItem = {
      id,
      name,
      tagline: sanitizeText(body.tagline, 160),
      shortDescription,
      fullDescription,
      icon,
      category,
      version,
      fileSize,
      minAndroid: sanitizeText(body.minAndroid, 60) || 'Android 9.0+',
      compatibility: sanitizeText(body.compatibility, 120) || 'ARM64, Universal',
      releaseDate: sanitizeText(body.releaseDate, 40) || today,
      lastUpdated: sanitizeText(body.lastUpdated, 40) || today,
      developer: sanitizeText(body.developer, 120) || 'X-STORE Studio',
      apkUrl,
      downloadType,
      screenshots: sanitizeStringArray(body.screenshots, 12, 4000)
        .map((u) => normalizeImageUrlServer(u))
        .filter((u) => Boolean(u)),
      changelog: sanitizeStringArray(body.changelog, 30, 500),
      permissions: sanitizeStringArray(body.permissions, 30, 120),
      featured: Boolean(body.featured),
      status,
      downloadsCount: 0,
      seoTitle: sanitizeText(body.seoTitle, 160) || name,
      seoDescription: sanitizeText(body.seoDescription, 320) || shortDescription,
      rating: 5.0,
      reviewsCount: 1,
    };

    if (newApp.changelog.length === 0) {
      newApp.changelog = [`Version ${newApp.version} released`];
    }

    upsertApp(newApp, true);
    const versionDoc: AppVersion = {
      id: `ver-${Date.now()}`,
      appId: newApp.id,
      version: newApp.version,
      changelog: newApp.changelog[0] || `Version ${newApp.version} released`,
      apkUrl: newApp.apkUrl,
      fileSize: newApp.fileSize,
      releasedAt: newApp.lastUpdated,
    };
    insertAppVersion(versionDoc);
    recordAudit('Published App', `${newApp.name} v${newApp.version}`, req.adminUser?.email || AUTHORIZED_ADMIN_EMAIL);

    res.status(201).json({ app: newApp, version: versionDoc });
  });

  app.put('/api/admin/apps/:id', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = sanitizeText(req.params.id, 128);
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid app ID' });
      return;
    }
    const existing = getAppById(id);
    if (!existing) {
      res.status(404).json({ error: 'Application not found' });
      return;
    }

    const body = req.body || {};
    const apkUrl = body.apkUrl !== undefined ? sanitizeText(body.apkUrl, 4000) : existing.apkUrl;
    const rawIcon = body.icon !== undefined ? sanitizeText(body.icon, 4000) : existing.icon;
    const icon = rawIcon ? normalizeImageUrlServer(rawIcon) : '';
    if (!isValidUrlOrRelative(apkUrl, false) || (rawIcon && !icon)) {
      res.status(400).json({ error: 'Invalid APK or icon image link' });
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const updated: AppItem = {
      ...existing,
      name: body.name !== undefined ? sanitizeText(body.name, 120) || existing.name : existing.name,
      tagline: body.tagline !== undefined ? sanitizeText(body.tagline, 160) : existing.tagline,
      shortDescription:
        body.shortDescription !== undefined
          ? sanitizeText(body.shortDescription, 300) || existing.shortDescription
          : existing.shortDescription,
      fullDescription:
        body.fullDescription !== undefined
          ? sanitizeText(body.fullDescription, 5000) || existing.fullDescription
          : existing.fullDescription,
      icon,
      category: body.category !== undefined ? (sanitizeText(body.category, 60) as CategoryType) : existing.category,
      version: body.version !== undefined ? sanitizeText(body.version, 40) || existing.version : existing.version,
      fileSize: body.fileSize !== undefined ? sanitizeText(body.fileSize, 40) || existing.fileSize : existing.fileSize,
      minAndroid: body.minAndroid !== undefined ? sanitizeText(body.minAndroid, 60) : existing.minAndroid,
      compatibility: body.compatibility !== undefined ? sanitizeText(body.compatibility, 120) : existing.compatibility,
      developer: body.developer !== undefined ? sanitizeText(body.developer, 120) : existing.developer,
      apkUrl,
      downloadType:
        body.downloadType === 'direct_upload' || body.downloadType === 'google_drive' || body.downloadType === 'external_url'
          ? body.downloadType
          : existing.downloadType,
      screenshots:
        body.screenshots !== undefined
          ? sanitizeStringArray(body.screenshots, 12, 4000)
              .map((u) => normalizeImageUrlServer(u))
              .filter((u) => Boolean(u))
          : existing.screenshots,
      changelog: body.changelog !== undefined ? sanitizeStringArray(body.changelog, 30, 500) : existing.changelog,
      permissions: body.permissions !== undefined ? sanitizeStringArray(body.permissions, 30, 120) : existing.permissions,
      featured: body.featured !== undefined ? Boolean(body.featured) : existing.featured,
      status: body.status === 'Draft' ? 'Draft' : body.status === 'Published' ? 'Published' : existing.status,
      seoTitle: body.seoTitle !== undefined ? sanitizeText(body.seoTitle, 160) : existing.seoTitle,
      seoDescription: body.seoDescription !== undefined ? sanitizeText(body.seoDescription, 320) : existing.seoDescription,
      lastUpdated: today,
    };

    upsertApp(updated, false);

    let newVer: AppVersion | null = null;
    const note = sanitizeText(body.newVersionNote, 2000);
    if (note && updated.version !== existing.version) {
      newVer = {
        id: `ver-${Date.now()}`,
        appId: updated.id,
        version: updated.version,
        changelog: note,
        apkUrl: updated.apkUrl,
        fileSize: updated.fileSize,
        releasedAt: today,
      };
      insertAppVersion(newVer);
    }

    recordAudit('Updated App', updated.name, req.adminUser?.email || AUTHORIZED_ADMIN_EMAIL);
    res.json({ app: updated, version: newVer });
  });

  app.delete('/api/admin/apps/:id', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = sanitizeText(req.params.id, 128);
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid app ID' });
      return;
    }
    const existing = getAppById(id);
    removeApp(id);
    if (existing) {
      recordAudit('Deleted App', existing.name, req.adminUser?.email || AUTHORIZED_ADMIN_EMAIL);
    }
    res.json({ deleted: true });
  });

  app.post('/api/admin/websites', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body || {};
    const name = sanitizeText(body.name, 120);
    const shortDescription = sanitizeText(body.shortDescription, 300);
    const fullDescription = sanitizeText(body.fullDescription, 5000);
    const liveUrl = sanitizeText(body.liveUrl, 4000);
    const rawPreviewImage = sanitizeText(body.previewImage, 4000);
    const previewImage = rawPreviewImage ? normalizeImageUrlServer(rawPreviewImage) : '';
    const rawLogo = sanitizeText(body.logo, 4000);
    const logo = rawLogo ? normalizeImageUrlServer(rawLogo) : '';

    if (
      !name ||
      !shortDescription ||
      !fullDescription ||
      !isValidUrlOrRelative(liveUrl, false) ||
      (rawPreviewImage && !previewImage) ||
      (rawLogo && !logo)
    ) {
      res.status(400).json({ error: 'Invalid website fields. Ensure name, descriptions, valid live URL, and valid image links are provided.' });
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const id = isValidId(sanitizeText(body.id, 128)) ? sanitizeText(body.id, 128) : `web-${Date.now()}`;
    const status: WebsiteItem['status'] = body.status === 'Draft' ? 'Draft' : 'Published';

    const newWeb: WebsiteItem = {
      id,
      name,
      tagline: sanitizeText(body.tagline, 160),
      shortDescription,
      fullDescription,
      logo,
      previewImage,
      category: (sanitizeText(body.category, 60) || 'Productivity') as CategoryType,
      liveUrl,
      technologies: sanitizeStringArray(body.technologies, 20, 80),
      screenshots: sanitizeStringArray(body.screenshots, 12, 4000)
        .map((u) => normalizeImageUrlServer(u))
        .filter((u) => Boolean(u)),
      features: sanitizeStringArray(body.features, 25, 240),
      featured: Boolean(body.featured),
      status,
      visitsCount: 0,
      publishedDate: sanitizeText(body.publishedDate, 40) || today,
      updatedDate: today,
      seoTitle: sanitizeText(body.seoTitle, 160) || name,
      seoDescription: sanitizeText(body.seoDescription, 320) || shortDescription,
    };

    upsertWebsite(newWeb, true);
    recordAudit('Published Website', newWeb.name, req.adminUser?.email || AUTHORIZED_ADMIN_EMAIL);
    res.status(201).json({ website: newWeb });
  });

  app.put('/api/admin/websites/:id', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = sanitizeText(req.params.id, 128);
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid website ID' });
      return;
    }
    const existing = getWebsiteById(id);
    if (!existing) {
      res.status(404).json({ error: 'Website not found' });
      return;
    }

    const body = req.body || {};
    const liveUrl = body.liveUrl !== undefined ? sanitizeText(body.liveUrl, 4000) : existing.liveUrl;
    const rawPreviewImage = body.previewImage !== undefined ? sanitizeText(body.previewImage, 4000) : existing.previewImage;
    const previewImage = rawPreviewImage ? normalizeImageUrlServer(rawPreviewImage) : '';
    const rawLogo = body.logo !== undefined ? sanitizeText(body.logo, 4000) : existing.logo;
    const logo = rawLogo ? normalizeImageUrlServer(rawLogo) : '';
    if (
      !isValidUrlOrRelative(liveUrl, false) ||
      (rawPreviewImage && !previewImage) ||
      (rawLogo && !logo)
    ) {
      res.status(400).json({ error: 'Invalid URL format' });
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const updated: WebsiteItem = {
      ...existing,
      name: body.name !== undefined ? sanitizeText(body.name, 120) || existing.name : existing.name,
      tagline: body.tagline !== undefined ? sanitizeText(body.tagline, 160) : existing.tagline,
      shortDescription:
        body.shortDescription !== undefined
          ? sanitizeText(body.shortDescription, 300) || existing.shortDescription
          : existing.shortDescription,
      fullDescription:
        body.fullDescription !== undefined
          ? sanitizeText(body.fullDescription, 5000) || existing.fullDescription
          : existing.fullDescription,
      logo,
      previewImage,
      category: body.category !== undefined ? (sanitizeText(body.category, 60) as CategoryType) : existing.category,
      liveUrl,
      technologies: body.technologies !== undefined ? sanitizeStringArray(body.technologies, 20, 80) : existing.technologies,
      screenshots:
        body.screenshots !== undefined
          ? sanitizeStringArray(body.screenshots, 12, 4000)
              .map((u) => normalizeImageUrlServer(u))
              .filter((u) => Boolean(u))
          : existing.screenshots,
      features: body.features !== undefined ? sanitizeStringArray(body.features, 25, 240) : existing.features,
      featured: body.featured !== undefined ? Boolean(body.featured) : existing.featured,
      status: body.status === 'Draft' ? 'Draft' : body.status === 'Published' ? 'Published' : existing.status,
      seoTitle: body.seoTitle !== undefined ? sanitizeText(body.seoTitle, 160) : existing.seoTitle,
      seoDescription: body.seoDescription !== undefined ? sanitizeText(body.seoDescription, 320) : existing.seoDescription,
      updatedDate: today,
    };

    upsertWebsite(updated, false);
    recordAudit('Updated Website', updated.name, req.adminUser?.email || AUTHORIZED_ADMIN_EMAIL);
    res.json({ website: updated });
  });

  app.delete('/api/admin/websites/:id', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = sanitizeText(req.params.id, 128);
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid website ID' });
      return;
    }
    const existing = getWebsiteById(id);
    removeWebsite(id);
    if (existing) {
      recordAudit('Deleted Website', existing.name, req.adminUser?.email || AUTHORIZED_ADMIN_EMAIL);
    }
    res.json({ deleted: true });
  });

  app.post('/api/admin/categories', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body || {};
    const id = isValidId(sanitizeText(body.id, 128)) ? sanitizeText(body.id, 128) : `cat-${Date.now()}`;
    const name = sanitizeText(body.name, 60) as CategoryType;
    if (!name) {
      res.status(400).json({ error: 'Category name is required' });
      return;
    }
    const category: Category = {
      id,
      name,
      slug: sanitizeText(body.slug, 60) || name.toLowerCase().replace(/\s+/g, '-'),
      description: sanitizeText(body.description, 300),
      icon: sanitizeText(body.icon, 60) || 'Box',
      active: body.active !== undefined ? Boolean(body.active) : true,
      order: typeof body.order === 'number' && body.order >= 0 ? body.order : 10,
    };
    upsertCategory(category);
    recordAudit('Saved Category', category.name, req.adminUser?.email || AUTHORIZED_ADMIN_EMAIL);
    res.json({ category });
  });

  app.delete('/api/admin/categories/:id', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = sanitizeText(req.params.id, 128);
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid category ID' });
      return;
    }
    removeCategory(id);
    recordAudit('Deleted Category', id, req.adminUser?.email || AUTHORIZED_ADMIN_EMAIL);
    res.json({ deleted: true });
  });

  app.post('/api/admin/advertisements', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body || {};
    const id = isValidId(sanitizeText(body.id, 128)) ? sanitizeText(body.id, 128) : `ad-${Date.now()}`;
    const title = sanitizeText(body.title, 120);
    const destinationUrl = sanitizeText(body.destinationUrl, 4000);
    const rawBannerImage = sanitizeText(body.bannerImage, 4000);
    const bannerImage = rawBannerImage ? normalizeImageUrlServer(rawBannerImage) : '';
    const allowedPlacements = new Set([
      'homepage',
      'apps_page',
      'websites_page',
      'app_detail',
      'website_detail',
      'sidebar',
      'footer',
    ]);
    const placement = allowedPlacements.has(body.placement) ? body.placement : 'homepage';

    if (!title || !isValidUrlOrRelative(destinationUrl, false) || (rawBannerImage && !bannerImage)) {
      res.status(400).json({ error: 'Advertisement title, valid destination URL, and valid banner image link are required.' });
      return;
    }

    const existingAd = getAdvertisementById(id);
    const ad: Advertisement = {
      id,
      title,
      placement,
      enabled: Boolean(body.enabled),
      bannerImage,
      destinationUrl,
      startDate: sanitizeText(body.startDate, 40),
      endDate: sanitizeText(body.endDate, 40),
      priority: typeof body.priority === 'number' && body.priority >= 0 ? body.priority : 1,
      ctaLabel: sanitizeText(body.ctaLabel, 40) || 'Featured Partner',
      clicksCount: existingAd?.clicksCount || 0,
    };

    upsertAdvertisement(ad);
    recordAudit('Saved Advertisement', ad.title, req.adminUser?.email || AUTHORIZED_ADMIN_EMAIL);
    res.json({ advertisement: ad });
  });

  app.delete('/api/admin/advertisements/:id', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = sanitizeText(req.params.id, 128);
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid advertisement ID' });
      return;
    }
    removeAdvertisement(id);
    recordAudit('Deleted Advertisement', id, req.adminUser?.email || AUTHORIZED_ADMIN_EMAIL);
    res.json({ deleted: true });
  });

  app.post('/api/admin/media', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body || {};
    const name = sanitizeText(body.name, 200);
    const rawUrl = sanitizeText(body.url, 4000);
    const type: MediaItem['type'] = body.type === 'apk' || body.type === 'document' ? body.type : 'image';
    const url = type === 'image' ? normalizeImageUrlServer(rawUrl) : rawUrl;
    if (!name || !url || !isValidUrlOrRelative(url, false)) {
      res.status(400).json({ error: 'Media name and valid Google Drive or external URL are required.' });
      return;
    }
    const item: MediaItem = {
      id: isValidId(sanitizeText(body.id, 128)) ? sanitizeText(body.id, 128) : `media-${Date.now()}`,
      name,
      url,
      type,
      size: sanitizeText(body.size, 40) || 'External Link',
      uploadedAt: new Date().toISOString().split('T')[0],
    };
    upsertMedia(item);
    recordAudit('Added Media Link', item.name, req.adminUser?.email || AUTHORIZED_ADMIN_EMAIL);
    res.json({ media: item });
  });

  app.delete('/api/admin/media/:id', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = sanitizeText(req.params.id, 128);
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid media ID' });
      return;
    }
    const removed = removeMedia(id);
    if (removed && removed.url.startsWith('/uploads/')) {
      const safeName = path.basename(removed.url);
      const resolved = path.resolve(UPLOADS_DIR, safeName);
      if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
        fs.unlinkSync(resolved);
      }
    }
    recordAudit('Deleted Media', removed?.name || id, req.adminUser?.email || AUTHORIZED_ADMIN_EMAIL);
    res.json({ deleted: true });
  });

  app.put('/api/admin/settings', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body || {};
    const storeName = sanitizeText(body.storeName, 80);
    if (!storeName) {
      res.status(400).json({ error: 'Store name cannot be empty.' });
      return;
    }
    const current = getSiteSettings();
    const rawLogoUrl = sanitizeText(body.logoUrl, 4000);
    const rawFaviconUrl = sanitizeText(body.faviconUrl, 4000);
    const logoUrl = rawLogoUrl ? normalizeImageUrlServer(rawLogoUrl) : '';
    const faviconUrl = rawFaviconUrl ? normalizeImageUrlServer(rawFaviconUrl) : '';
    if ((rawLogoUrl && !logoUrl) || (rawFaviconUrl && !faviconUrl)) {
      res.status(400).json({ error: 'Invalid store logo or favicon image link.' });
      return;
    }
    const updated: SiteSettings = {
      storeName,
      tagline: sanitizeText(body.tagline, 160),
      logoUrl,
      faviconUrl,
      contactEmail: sanitizeText(body.contactEmail, 200),
      maintenanceMode: Boolean(body.maintenanceMode),
      maintenanceMessage: sanitizeText(body.maintenanceMessage, 500),
      announcementText: sanitizeText(body.announcementText, 300),
      announcementActive: Boolean(body.announcementActive),
      socialLinks: {
        github: sanitizeText(body.socialLinks?.github ?? current.socialLinks.github, 500),
        twitter: sanitizeText(body.socialLinks?.twitter ?? current.socialLinks.twitter, 500),
        discord: sanitizeText(body.socialLinks?.discord ?? current.socialLinks.discord, 500),
        telegram: sanitizeText(body.socialLinks?.telegram ?? current.socialLinks.telegram, 500),
      },
      seoDefaults: {
        title: sanitizeText(body.seoDefaults?.title ?? current.seoDefaults.title, 160),
        description: sanitizeText(body.seoDefaults?.description ?? current.seoDefaults.description, 320),
      },
    };
    saveSiteSettings(updated);
    recordAudit('Updated Settings', 'Storefront Configuration', req.adminUser?.email || AUTHORIZED_ADMIN_EMAIL);
    res.json({ settings: updated });
  });

  app.patch('/api/admin/messages/:id/read', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = sanitizeText(req.params.id, 128);
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid message ID' });
      return;
    }
    markContactMessageRead(id);
    res.json({ read: true });
  });

  app.delete('/api/admin/messages/:id', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = sanitizeText(req.params.id, 128);
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid message ID' });
      return;
    }
    removeContactMessage(id);
    res.json({ deleted: true });
  });

  // Serve uploaded files safely
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const safeName = path.basename(req.params.filename);
    const resolved = path.resolve(UPLOADS_DIR, safeName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (safeName.toLowerCase().endsWith('.apk')) {
      res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    }
    res.sendFile(resolved);
  });

  // File uploads are disabled by owner preference — store external Google Drive / CDN links only
  app.post('/api/admin/upload', requireSuperAdmin, (_req: AuthenticatedRequest, res: Response) => {
    res.status(403).json({
      error:
        'Direct file uploads are disabled to save server storage. Please paste a Google Drive or third-party image/file link instead.',
    });
  });

  // Protected Admin File Delete Endpoint
  app.delete('/api/admin/upload/:filename', requireSuperAdmin, (req: AuthenticatedRequest, res: Response) => {
    const safeName = path.basename(req.params.filename);
    const resolved = path.resolve(UPLOADS_DIR, safeName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid filename' });
      return;
    }
    if (fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
    res.json({ deleted: true });
  });

  const STARTER_PACKAGES: Record<string, { title: string; version: string }> = {
    'x-launcher-pro.apk': { title: 'X-Launcher Pro', version: '3.4.2' },
    'neuralsync-ai.apk': { title: 'NeuralSync AI Studio', version: '2.1.0' },
    'vaultpulse.apk': { title: 'VaultPulse Keyring', version: '1.8.4' },
    'cybergrid.apk': { title: 'CyberGrid Tactical', version: '1.2.0' },
  };

  const STARTER_WEB_PREVIEWS: Record<string, { title: string; subtitle: string; summary: string; metricLabel: string; metricValue: string }> = {
    'verdant-cloud': {
      title: 'Verdant Cloud Console',
      subtitle: 'Infrastructure Analytics Web App',
      summary: 'Real-time server telemetry, node uptime monitoring, and multi-region latency dashboards.',
      metricLabel: 'Cluster Uptime',
      metricValue: '99.98%',
    },
    'verdant-studio': {
      title: 'Project Verdant Studio',
      subtitle: 'Browser Design Workspace',
      summary: 'Interactive design token editor, brand palette builder, and asset sprint organizer.',
      metricLabel: 'Active Tokens',
      metricValue: '148',
    },
    devpulse: {
      title: 'DevPulse Velocity',
      subtitle: 'Repository Health Tracker',
      summary: 'Track engineering build velocity, pull request lead times, and release health.',
      metricLabel: 'Release Score',
      metricValue: '96 / 100',
    },
  };

  // Serve starter APK release bundles safely when no custom upload is attached
  app.get('/api/packages/:filename', (req: Request, res: Response) => {
    const safeName = path.basename(req.params.filename);
    const meta = STARTER_PACKAGES[safeName];
    if (!meta) {
      res.status(404).json({ error: 'Package not found' });
      return;
    }
    const manifestText = `X-STORE Verified Release Bundle\nApp: ${meta.title}\nVersion: ${meta.version}\nPublisher: X-STORE Studio\n`;
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.send(Buffer.from(manifestText, 'utf-8'));
  });

  // Serve safe static showcase previews for starter web tools
  app.get('/web/:slug', (req: Request, res: Response) => {
    const info = STARTER_WEB_PREVIEWS[path.basename(req.params.slug)];
    if (!info) {
      res.status(404).send('Web application not found');
      return;
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${info.title} — X-STORE Web</title>
  <style>
    body{margin:0;font-family:system-ui,-apple-system,sans-serif;background:#07080D;color:#f1f5f9;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px;}
    .card{max-width:480px;width:100%;background:#0D1314;border:1px solid rgba(16,185,129,.28);border-radius:24px;padding:32px;box-shadow:0 24px 60px rgba(0,0,0,.5);}
    .badge{font-size:12px;font-weight:600;color:#34d399;margin-bottom:8px;}
    h1{margin:0 0 10px;font-size:26px;line-height:1.2;}
    p{margin:0 0 24px;color:#94a3b8;font-size:14px;line-height:1.6;}
    .metric{background:#07080D;border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:16px;display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;}
    .btn{display:inline-flex;align-items:center;justify-content:center;padding:12px 20px;border-radius:12px;background:#059669;color:#fff;text-decoration:none;font-size:14px;font-weight:600;}
  </style>
</head>
<body>
  <main class="card">
    <div class="badge">${info.subtitle}</div>
    <h1>${info.title}</h1>
    <p>${info.summary}</p>
    <div class="metric">
      <span style="font-size:13px;color:#94a3b8;">${info.metricLabel}</span>
      <strong style="font-size:20px;color:#34d399;">${info.metricValue}</strong>
    </div>
    <a class="btn" href="/websites">Back to X-STORE</a>
  </main>
</body>
</html>`);
  });

  // Public Download Availability Check (with strict SSRF protection)
  app.post('/api/download/verify-url', async (req: Request, res: Response) => {
    try {
      const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
      if (!rawUrl) {
        res.status(400).json({ available: false, error: 'Missing URL' });
        return;
      }
      if (rawUrl.startsWith('/uploads/')) {
        const safeName = path.basename(rawUrl);
        const resolved = path.resolve(UPLOADS_DIR, safeName);
        const exists = resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved);
        res.json({ available: exists, direct: true });
        return;
      }
      if (rawUrl.startsWith('/api/packages/')) {
        const safeName = path.basename(rawUrl);
        res.json({ available: Boolean(STARTER_PACKAGES[safeName]), direct: true });
        return;
      }
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        res.status(400).json({ available: false, error: 'Unsupported URL scheme' });
        return;
      }
      if (isBlockedPrivateHost(parsed.hostname)) {
        res.status(400).json({ available: false, error: 'Disallowed host' });
        return;
      }
      res.json({ available: true, direct: true });
    } catch {
      res.status(400).json({ available: false, error: 'Invalid URL' });
    }
  });

  // SEO endpoints
  app.get('/robots.txt', (_req: Request, res: Response) => {
    res.type('text/plain').send('User-agent: *\nAllow: /\nDisallow: /x-console\n');
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const safeHost = (req.get('host') || 'localhost:3000').replace(/[^a-zA-Z0-9.:-]/g, '');
    const safeProtocol = req.protocol === 'https' ? 'https' : 'http';
    const baseUrl = `${safeProtocol}://${safeHost}`;
    const routes = ['/', '/apps', '/websites', '/categories', '/updates', '/about', '/contact'];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes
      .map((r) => `  <url><loc>${baseUrl}${r}</loc></url>`)
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`X-STORE server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
