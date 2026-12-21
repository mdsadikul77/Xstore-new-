import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
    return false;
  }
}

export function normalizeDownloadUrl(rawUrl: string): { url: string; isGoogleDrive: boolean; valid: boolean } {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return { url: '', isGoogleDrive: false, valid: false };

  // Allow relative local upload or package paths
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/api/packages/')) {
    return { url: trimmed, isGoogleDrive: false, valid: true };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { url: '', isGoogleDrive: false, valid: false };
    }

    // Normalize Google Drive share URLs (/file/d/ID/view, /open?id=ID, /uc?id=ID) into direct download links
    if (parsed.hostname.includes('drive.google.com') || parsed.hostname.includes('docs.google.com')) {
      const fileMatch = parsed.pathname.match(/\/(?:file\/d|d)\/([a-zA-Z0-9_-]+)/);
      const idParam = parsed.searchParams.get('id');
      const fileId = fileMatch?.[1] || idParam;
      if (fileId) {
        return {
          url: `https://drive.google.com/uc?export=download&confirm=t&id=${encodeURIComponent(fileId)}`,
          isGoogleDrive: true,
          valid: true,
        };
      }
      return { url: parsed.toString(), isGoogleDrive: true, valid: true };
    }

    // Normalize Dropbox share URLs (?dl=0 -> ?dl=1) into direct download links
    if (parsed.hostname.includes('dropbox.com')) {
      parsed.searchParams.set('dl', '1');
      return { url: parsed.toString(), isGoogleDrive: false, valid: true };
    }

    return { url: parsed.toString(), isGoogleDrive: false, valid: true };
  } catch {
    return { url: '', isGoogleDrive: false, valid: false };
  }
}

export type ImageLinkSource = 'google_drive' | 'dropbox' | 'github' | 'external' | 'local' | 'invalid';

export interface NormalizedImageResult {
  url: string;
  candidates: string[];
  source: ImageLinkSource;
  valid: boolean;
  fileId?: string;
}

export function extractGoogleDriveFileId(parsed: URL): string | null {
  const host = parsed.hostname.toLowerCase();
  if (
    !host.includes('drive.google.com') &&
    !host.includes('docs.google.com') &&
    !host.includes('lh3.googleusercontent.com')
  ) {
    return null;
  }

  // Matches /file/d/FILE_ID, /d/FILE_ID, /thumbnail?id=FILE_ID, /uc?id=FILE_ID, /open?id=FILE_ID
  const pathMatch = parsed.pathname.match(/\/(?:file\/d|d)\/([a-zA-Z0-9_-]{10,})/);
  if (pathMatch?.[1]) return pathMatch[1];

  const idParam = parsed.searchParams.get('id');
  if (idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam)) return idParam;

  return null;
}

export function normalizeImageUrl(rawUrl?: string): NormalizedImageResult {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return { url: '', candidates: [], source: 'invalid', valid: false };
  }

  // Allow safe relative static paths (e.g. bundled starter assets)
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return { url: trimmed, candidates: [trimmed], source: 'local', valid: true };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { url: '', candidates: [], source: 'invalid', valid: false };
    }

    const host = parsed.hostname.toLowerCase();

    // 1. Google Drive / Google Photos direct embed normalization with multi-step fallback
    const driveId = extractGoogleDriveFileId(parsed);
    if (driveId) {
      const thumbUrl = `https://drive.google.com/thumbnail?id=${encodeURIComponent(driveId)}&sz=w1600`;
      const lh3Url = `https://lh3.googleusercontent.com/d/${encodeURIComponent(driveId)}=w1600`;
      const ucViewUrl = `https://drive.google.com/uc?export=view&id=${encodeURIComponent(driveId)}`;
      return {
        url: thumbUrl,
        candidates: [thumbUrl, lh3Url, ucViewUrl],
        source: 'google_drive',
        valid: true,
        fileId: driveId,
      };
    }

    // 2. Dropbox share link -> raw image stream
    if (host.includes('dropbox.com')) {
      const dropboxUrl = new URL(parsed.toString());
      dropboxUrl.searchParams.delete('dl');
      dropboxUrl.searchParams.set('raw', '1');
      const finalUrl = dropboxUrl.toString();
      return {
        url: finalUrl,
        candidates: [finalUrl, parsed.toString()],
        source: 'dropbox',
        valid: true,
      };
    }

    // 3. GitHub blob URL -> raw.githubusercontent.com
    if (host === 'github.com' && parsed.pathname.includes('/blob/')) {
      const rawPath = parsed.pathname.replace('/blob/', '/');
      const rawUrl = `https://raw.githubusercontent.com${rawPath}`;
      return {
        url: rawUrl,
        candidates: [rawUrl],
        source: 'github',
        valid: true,
      };
    }

    // 4. Generic third-party HTTPS/HTTP image link (Imgur, Postimages, Cloudinary, CDN, etc.)
    const directUrl = parsed.toString();
    return {
      url: directUrl,
      candidates: [directUrl],
      source: 'external',
      valid: true,
    };
  } catch {
    return { url: '', candidates: [], source: 'invalid', valid: false };
  }
}

export function detectDownloadSourceLabel(rawUrl?: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return 'Direct Link';
  if (trimmed.startsWith('/api/packages/') || trimmed.startsWith('/uploads/')) return 'X-STORE Direct';
  try {
    const host = new URL(trimmed).hostname.toLowerCase();
    if (host.includes('drive.google.com') || host.includes('docs.google.com')) return 'Google Drive';
    if (host.includes('dropbox.com')) return 'Dropbox';
    if (host.includes('mediafire.com')) return 'MediaFire';
    if (host.includes('github.com') || host.includes('githubusercontent.com')) return 'GitHub Release';
    if (host.includes('mega.nz')) return 'MEGA';
    return 'Direct Link';
  } catch {
    return 'Direct Link';
  }
}

export function isSafeExternalUrl(rawUrl: string): boolean {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
