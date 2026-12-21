import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import type {
  AppItem,
  AppVersion,
  WebsiteItem,
  Category,
  Advertisement,
  MediaItem,
  SiteSettings,
  DownloadEvent,
  AdminActivityLog,
  ContactMessage,
} from '../src/types';
import {
  initialApps,
  initialWebsites,
  initialCategories,
  initialAdvertisements,
  initialSiteSettings,
  initialMedia,
} from '../src/data/defaults';

export interface AdminCredentialRecord {
  id: string;
  username: string;
  email: string;
  passwordSalt: string;
  passwordHash: string;
  updatedAt: string;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'xstore.db');
const sqlite = new DatabaseSync(DB_PATH);

sqlite.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS admin_credentials (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    password_salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS apps (
    id TEXT PRIMARY KEY,
    status TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS app_versions (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL,
    released_at TEXT NOT NULL,
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS websites (
    id TEXT PRIMARY KEY,
    status TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    sort_order INTEGER NOT NULL DEFAULT 0,
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS advertisements (
    id TEXT PRIMARY KEY,
    priority INTEGER NOT NULL DEFAULT 1,
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS media (
    id TEXT PRIMARY KEY,
    uploaded_at TEXT NOT NULL,
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS site_settings (
    id TEXT PRIMARY KEY,
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS download_events (
    id TEXT PRIMARY KEY,
    timestamp TEXT NOT NULL,
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS activity_logs (
    id TEXT PRIMARY KEY,
    timestamp TEXT NOT NULL,
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS contact_messages (
    id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    data TEXT NOT NULL
  );
`);

export function seedDatabaseIfEmpty(): void {
  const appsCount = (sqlite.prepare('SELECT COUNT(*) AS count FROM apps').get() as { count: number }).count;
  if (appsCount === 0) {
    const insertApp = sqlite.prepare('INSERT OR IGNORE INTO apps (id, status, sort_order, data) VALUES (?, ?, ?, ?)');
    const insertVer = sqlite.prepare('INSERT OR IGNORE INTO app_versions (id, app_id, released_at, data) VALUES (?, ?, ?, ?)');
    initialApps.forEach((app, idx) => {
      insertApp.run(app.id, app.status, idx, JSON.stringify(app));
      const ver: AppVersion = {
        id: `ver-init-${app.id}`,
        appId: app.id,
        version: app.version,
        changelog: app.changelog[0] || `Version ${app.version} released`,
        apkUrl: app.apkUrl,
        fileSize: app.fileSize,
        releasedAt: app.lastUpdated || app.releaseDate,
      };
      insertVer.run(ver.id, ver.appId, ver.releasedAt, JSON.stringify(ver));
    });
  }

  const websCount = (sqlite.prepare('SELECT COUNT(*) AS count FROM websites').get() as { count: number }).count;
  if (websCount === 0) {
    const insertWeb = sqlite.prepare('INSERT OR IGNORE INTO websites (id, status, sort_order, data) VALUES (?, ?, ?, ?)');
    initialWebsites.forEach((web, idx) => {
      insertWeb.run(web.id, web.status, idx, JSON.stringify(web));
    });
  }

  const catsCount = (sqlite.prepare('SELECT COUNT(*) AS count FROM categories').get() as { count: number }).count;
  if (catsCount === 0) {
    const insertCat = sqlite.prepare('INSERT OR IGNORE INTO categories (id, sort_order, data) VALUES (?, ?, ?)');
    initialCategories.forEach((cat) => {
      insertCat.run(cat.id, cat.order, JSON.stringify(cat));
    });
  }

  const adsCount = (sqlite.prepare('SELECT COUNT(*) AS count FROM advertisements').get() as { count: number }).count;
  if (adsCount === 0 && initialAdvertisements.length > 0) {
    const insertAd = sqlite.prepare('INSERT OR IGNORE INTO advertisements (id, priority, data) VALUES (?, ?, ?)');
    initialAdvertisements.forEach((ad) => {
      insertAd.run(ad.id, ad.priority, JSON.stringify(ad));
    });
  }

  const mediaCount = (sqlite.prepare('SELECT COUNT(*) AS count FROM media').get() as { count: number }).count;
  if (mediaCount === 0) {
    const insertMedia = sqlite.prepare('INSERT OR IGNORE INTO media (id, uploaded_at, data) VALUES (?, ?, ?)');
    initialMedia.forEach((m) => {
      insertMedia.run(m.id, m.uploadedAt, JSON.stringify(m));
    });
  }

  const settingsRow = sqlite.prepare('SELECT id FROM site_settings WHERE id = ?').get('public');
  if (!settingsRow) {
    sqlite.prepare('INSERT INTO site_settings (id, data) VALUES (?, ?)').run('public', JSON.stringify(initialSiteSettings));
  }
}

seedDatabaseIfEmpty();

// Admin Credentials Operations
export function getAdminCredential(): AdminCredentialRecord | null {
  const row = sqlite
    .prepare('SELECT id, username, email, password_salt, password_hash, updated_at FROM admin_credentials WHERE id = ?')
    .get('owner') as
    | {
        id: string;
        username: string;
        email: string;
        password_salt: string;
        password_hash: string;
        updated_at: string;
      }
    | undefined;
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    passwordSalt: row.password_salt,
    passwordHash: row.password_hash,
    updatedAt: row.updated_at,
  };
}

export function saveAdminCredential(record: AdminCredentialRecord): void {
  sqlite
    .prepare(
      `INSERT INTO admin_credentials (id, username, email, password_salt, password_hash, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         username = excluded.username,
         email = excluded.email,
         password_salt = excluded.password_salt,
         password_hash = excluded.password_hash,
         updated_at = excluded.updated_at`
    )
    .run(record.id, record.username, record.email, record.passwordSalt, record.passwordHash, record.updatedAt);
}

// Apps
export function listApps(onlyPublished = false): AppItem[] {
  const rows = onlyPublished
    ? (sqlite.prepare('SELECT data FROM apps WHERE status = ? ORDER BY sort_order ASC, rowid DESC').all('Published') as { data: string }[])
    : (sqlite.prepare('SELECT data FROM apps ORDER BY sort_order ASC, rowid DESC').all() as { data: string }[]);
  return rows.map((r) => JSON.parse(r.data) as AppItem);
}

export function getAppById(id: string): AppItem | null {
  const row = sqlite.prepare('SELECT data FROM apps WHERE id = ?').get(id) as { data: string } | undefined;
  return row ? (JSON.parse(row.data) as AppItem) : null;
}

export function upsertApp(app: AppItem, putFirst = true): void {
  const minRow = sqlite.prepare('SELECT COALESCE(MIN(sort_order), 0) AS minOrder FROM apps').get() as { minOrder: number };
  const existing = sqlite.prepare('SELECT sort_order FROM apps WHERE id = ?').get(app.id) as { sort_order: number } | undefined;
  const sortOrder = existing ? existing.sort_order : putFirst ? minRow.minOrder - 1 : 0;
  sqlite
    .prepare(
      `INSERT INTO apps (id, status, sort_order, data)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET status = excluded.status, data = excluded.data`
    )
    .run(app.id, app.status, sortOrder, JSON.stringify(app));
}

export function removeApp(id: string): void {
  sqlite.prepare('DELETE FROM apps WHERE id = ?').run(id);
  sqlite.prepare('DELETE FROM app_versions WHERE app_id = ?').run(id);
}

// App Versions
export function listAppVersions(): AppVersion[] {
  const rows = sqlite.prepare('SELECT data FROM app_versions ORDER BY released_at DESC, rowid DESC LIMIT 100').all() as { data: string }[];
  return rows.map((r) => JSON.parse(r.data) as AppVersion);
}

export function insertAppVersion(ver: AppVersion): void {
  sqlite
    .prepare(
      `INSERT INTO app_versions (id, app_id, released_at, data)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET data = excluded.data`
    )
    .run(ver.id, ver.appId, ver.releasedAt, JSON.stringify(ver));
}

// Websites
export function listWebsites(onlyPublished = false): WebsiteItem[] {
  const rows = onlyPublished
    ? (sqlite.prepare('SELECT data FROM websites WHERE status = ? ORDER BY sort_order ASC, rowid DESC').all('Published') as { data: string }[])
    : (sqlite.prepare('SELECT data FROM websites ORDER BY sort_order ASC, rowid DESC').all() as { data: string }[]);
  return rows.map((r) => JSON.parse(r.data) as WebsiteItem);
}

export function getWebsiteById(id: string): WebsiteItem | null {
  const row = sqlite.prepare('SELECT data FROM websites WHERE id = ?').get(id) as { data: string } | undefined;
  return row ? (JSON.parse(row.data) as WebsiteItem) : null;
}

export function upsertWebsite(web: WebsiteItem, putFirst = true): void {
  const minRow = sqlite.prepare('SELECT COALESCE(MIN(sort_order), 0) AS minOrder FROM websites').get() as { minOrder: number };
  const existing = sqlite.prepare('SELECT sort_order FROM websites WHERE id = ?').get(web.id) as { sort_order: number } | undefined;
  const sortOrder = existing ? existing.sort_order : putFirst ? minRow.minOrder - 1 : 0;
  sqlite
    .prepare(
      `INSERT INTO websites (id, status, sort_order, data)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET status = excluded.status, data = excluded.data`
    )
    .run(web.id, web.status, sortOrder, JSON.stringify(web));
}

export function removeWebsite(id: string): void {
  sqlite.prepare('DELETE FROM websites WHERE id = ?').run(id);
}

// Categories
export function listCategories(onlyActive = false): Category[] {
  const rows = sqlite.prepare('SELECT data FROM categories ORDER BY sort_order ASC, rowid ASC').all() as { data: string }[];
  const parsed = rows.map((r) => JSON.parse(r.data) as Category);
  return onlyActive ? parsed.filter((c) => c.active) : parsed;
}

export function upsertCategory(cat: Category): void {
  sqlite
    .prepare(
      `INSERT INTO categories (id, sort_order, data)
       VALUES (?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET sort_order = excluded.sort_order, data = excluded.data`
    )
    .run(cat.id, cat.order, JSON.stringify(cat));
}

export function removeCategory(id: string): void {
  sqlite.prepare('DELETE FROM categories WHERE id = ?').run(id);
}

// Advertisements
export function listAdvertisements(onlyEnabled = false): Advertisement[] {
  const rows = sqlite.prepare('SELECT data FROM advertisements ORDER BY priority ASC, rowid DESC').all() as { data: string }[];
  const parsed = rows.map((r) => JSON.parse(r.data) as Advertisement);
  return onlyEnabled ? parsed.filter((a) => a.enabled) : parsed;
}

export function upsertAdvertisement(ad: Advertisement): void {
  sqlite
    .prepare(
      `INSERT INTO advertisements (id, priority, data)
       VALUES (?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET priority = excluded.priority, data = excluded.data`
    )
    .run(ad.id, ad.priority, JSON.stringify(ad));
}

export function getAdvertisementById(id: string): Advertisement | null {
  const row = sqlite.prepare('SELECT data FROM advertisements WHERE id = ?').get(id) as { data: string } | undefined;
  return row ? (JSON.parse(row.data) as Advertisement) : null;
}

export function incrementAdClick(id: string): Advertisement | null {
  const existing = getAdvertisementById(id);
  if (!existing) return null;
  const updated: Advertisement = {
    ...existing,
    clicksCount: (existing.clicksCount || 0) + 1,
  };
  upsertAdvertisement(updated);
  return updated;
}

export function removeAdvertisement(id: string): void {
  sqlite.prepare('DELETE FROM advertisements WHERE id = ?').run(id);
}

// Media
export function listMedia(): MediaItem[] {
  const rows = sqlite.prepare('SELECT data FROM media ORDER BY uploaded_at DESC, rowid DESC').all() as { data: string }[];
  return rows.map((r) => JSON.parse(r.data) as MediaItem);
}

export function upsertMedia(item: MediaItem): void {
  sqlite
    .prepare(
      `INSERT INTO media (id, uploaded_at, data)
       VALUES (?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET data = excluded.data`
    )
    .run(item.id, item.uploadedAt, JSON.stringify(item));
}

export function removeMedia(id: string): MediaItem | null {
  const row = sqlite.prepare('SELECT data FROM media WHERE id = ?').get(id) as { data: string } | undefined;
  sqlite.prepare('DELETE FROM media WHERE id = ?').run(id);
  return row ? (JSON.parse(row.data) as MediaItem) : null;
}

// Settings
export function getSiteSettings(): SiteSettings {
  const row = sqlite.prepare('SELECT data FROM site_settings WHERE id = ?').get('public') as { data: string } | undefined;
  return row ? (JSON.parse(row.data) as SiteSettings) : initialSiteSettings;
}

export function saveSiteSettings(settings: SiteSettings): void {
  sqlite
    .prepare(
      `INSERT INTO site_settings (id, data)
       VALUES ('public', ?)
       ON CONFLICT(id) DO UPDATE SET data = excluded.data`
    )
    .run(JSON.stringify(settings));
}

// Events, Activity Logs, Contact Messages
export function listDownloadEvents(): DownloadEvent[] {
  const rows = sqlite.prepare('SELECT data FROM download_events ORDER BY timestamp DESC LIMIT 150').all() as { data: string }[];
  return rows.map((r) => JSON.parse(r.data) as DownloadEvent);
}

export function recordDownloadEvent(event: DownloadEvent): void {
  sqlite
    .prepare('INSERT OR IGNORE INTO download_events (id, timestamp, data) VALUES (?, ?, ?)')
    .run(event.id, event.timestamp, JSON.stringify(event));

  if (event.itemType === 'app') {
    const app = getAppById(event.itemId);
    if (app) {
      app.downloadsCount = (app.downloadsCount || 0) + 1;
      upsertApp(app, false);
    }
  } else if (event.itemType === 'website') {
    const web = getWebsiteById(event.itemId);
    if (web) {
      web.visitsCount = (web.visitsCount || 0) + 1;
      upsertWebsite(web, false);
    }
  }
}

export function listActivityLogs(): AdminActivityLog[] {
  const rows = sqlite.prepare('SELECT data FROM activity_logs ORDER BY timestamp DESC LIMIT 100').all() as { data: string }[];
  return rows.map((r) => JSON.parse(r.data) as AdminActivityLog);
}

export function insertActivityLog(log: AdminActivityLog): void {
  sqlite
    .prepare('INSERT OR IGNORE INTO activity_logs (id, timestamp, data) VALUES (?, ?, ?)')
    .run(log.id, log.timestamp, JSON.stringify(log));
}

export function listContactMessages(): ContactMessage[] {
  const rows = sqlite.prepare('SELECT data FROM contact_messages ORDER BY created_at DESC LIMIT 100').all() as { data: string }[];
  return rows.map((r) => JSON.parse(r.data) as ContactMessage);
}

export function insertContactMessage(msg: ContactMessage): void {
  sqlite
    .prepare('INSERT OR IGNORE INTO contact_messages (id, created_at, data) VALUES (?, ?, ?)')
    .run(msg.id, msg.createdAt, JSON.stringify(msg));
}

export function markContactMessageRead(id: string): boolean {
  const row = sqlite.prepare('SELECT data FROM contact_messages WHERE id = ?').get(id) as { data: string } | undefined;
  if (!row) return false;
  const parsed = JSON.parse(row.data) as ContactMessage;
  parsed.read = true;
  sqlite.prepare('UPDATE contact_messages SET data = ? WHERE id = ?').run(JSON.stringify(parsed), id);
  return true;
}

export function removeContactMessage(id: string): void {
  sqlite.prepare('DELETE FROM contact_messages WHERE id = ?').run(id);
}
