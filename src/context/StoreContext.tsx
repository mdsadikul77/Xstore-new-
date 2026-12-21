import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  increment,
} from 'firebase/firestore';
import {
  auth,
  db,
  testConnection,
  normalizeImageUrl,
} from '../lib/firebase';
import {
  AppItem,
  AppVersion,
  WebsiteItem,
  Category,
  Advertisement,
  DownloadEvent,
  MediaItem,
  SiteSettings,
  CampaignStat,
  TrafficSourceStat,
  AdminActivityLog,
  ContactMessage,
} from '../types';
import {
  initialApps,
  initialWebsites,
  initialCategories,
  initialAdvertisements,
  initialCampaigns,
  initialTrafficSources,
  initialSiteSettings,
  initialMedia,
} from '../data/defaults';

export type PublicRoutePage =
  | 'home'
  | 'apps'
  | 'app-detail'
  | 'websites'
  | 'website-detail'
  | 'categories'
  | 'search'
  | 'updates'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'disclaimer'
  | 'admin-console'
  | 'not-found';

export interface AdminAuthStatus {
  setupRequired: boolean;
  hasEnvPassword: boolean;
  ownerEmail: string;
  usernameConfigured: boolean;
}

interface StoreContextType {
  apps: AppItem[];
  appVersions: AppVersion[];
  websites: WebsiteItem[];
  categories: Category[];
  advertisements: Advertisement[];
  campaigns: CampaignStat[];
  trafficSources: TrafficSourceStat[];
  siteSettings: SiteSettings;
  media: MediaItem[];
  downloadEvents: DownloadEvent[];
  activityLogs: AdminActivityLog[];
  contactMessages: ContactMessage[];
  loadingStore: boolean;
  isSeededInFirestore: boolean;

  currentPage: PublicRoutePage;
  setCurrentPage: (page: PublicRoutePage, itemId?: string | null) => void;
  selectedAppId: string | null;
  setSelectedAppId: (id: string | null) => void;
  selectedWebsiteId: string | null;
  setSelectedWebsiteId: (id: string | null) => void;
  selectedCategoryFilter: string;
  setSelectedCategoryFilter: (cat: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  recentSearches: string[];
  addRecentSearch: (q: string) => void;
  clearRecentSearches: () => void;

  theme: 'dark' | 'light' | 'system';
  setTheme: (t: 'dark' | 'light' | 'system') => void;

  // Owner-only Admin Auth & Server Verification (Username/Email + Password only)
  authReady: boolean;
  authStatus: AdminAuthStatus | null;
  isAdminAuthorized: boolean;
  adminAuthError: string | null;
  clearAdminAuthError: () => void;
  adminUser: { uid: string; email: string; name: string; username?: string } | null;
  claimOwnerAccount: (username: string, email: string, password: string) => Promise<boolean>;
  signInOwnerWithPassword: (identifier: string, password: string) => Promise<boolean>;
  updateOwnerCredentials: (username: string, currentPassword: string, newPassword: string) => Promise<boolean>;
  logoutAdmin: () => Promise<void>;
  getAdminIdToken: () => Promise<string | null>;

  // Visitor local preferences
  favorites: string[];
  toggleFavorite: (id: string) => void;
  recentlyViewed: string[];
  addRecentlyViewed: (id: string) => void;
  downloadedAppIds: string[];
  compareAppIds: string[];
  toggleCompareApp: (id: string) => void;
  clearCompareApps: () => void;

  // Admin Mutations (Persistent Server DB + Firestore Sync)
  seedInitialCatalogToFirestore: () => Promise<void>;
  publishApp: (app: Omit<AppItem, 'id' | 'downloadsCount' | 'rating' | 'reviewsCount'>) => Promise<void>;
  updateApp: (id: string, updates: Partial<AppItem>, newVersionNote?: string) => Promise<void>;
  deleteApp: (id: string) => Promise<void>;

  publishWebsite: (web: Omit<WebsiteItem, 'id' | 'visitsCount'>) => Promise<void>;
  updateWebsite: (id: string, updates: Partial<WebsiteItem>) => Promise<void>;
  deleteWebsite: (id: string) => Promise<void>;

  saveCategory: (cat: Category) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;

  saveAdvertisement: (ad: Advertisement) => Promise<void>;
  deleteAdvertisement: (id: string) => Promise<void>;

  addMediaUrl: (item: Omit<MediaItem, 'id' | 'uploadedAt'>) => Promise<void>;
  deleteMedia: (id: string) => Promise<void>;

  saveSettings: (newSettings: SiteSettings) => Promise<void>;

  // Public interactions
  recordDownload: (itemId: string, itemName: string, itemType: 'app' | 'website', version: string, source?: string) => Promise<void>;
  recordWebsiteVisit: (websiteId: string, websiteName: string) => Promise<void>;
  recordAdClick: (adId: string) => void;
  submitContactMessage: (name: string, email: string, message: string) => Promise<void>;
  markMessageRead: (id: string) => Promise<void>;
  deleteContactMessage: (id: string) => Promise<void>;

  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const PRIVATE_ADMIN_PATH = '/x-console';

function parseLocationToRoute(): { page: PublicRoutePage; appId: string | null; webId: string | null } {
  const pathname = window.location.pathname;
  if (pathname === PRIVATE_ADMIN_PATH) {
    return { page: 'admin-console', appId: null, webId: null };
  }
  if (pathname === '/' || pathname === '') return { page: 'home', appId: null, webId: null };
  if (pathname === '/apps') return { page: 'apps', appId: null, webId: null };
  if (pathname.startsWith('/apps/')) {
    return { page: 'app-detail', appId: pathname.replace('/apps/', ''), webId: null };
  }
  if (pathname === '/websites') return { page: 'websites', appId: null, webId: null };
  if (pathname.startsWith('/websites/')) {
    return { page: 'website-detail', appId: null, webId: pathname.replace('/websites/', '') };
  }
  if (pathname === '/categories') return { page: 'categories', appId: null, webId: null };
  if (pathname === '/search') return { page: 'search', appId: null, webId: null };
  if (pathname === '/updates') return { page: 'updates', appId: null, webId: null };
  if (pathname === '/about') return { page: 'about', appId: null, webId: null };
  if (pathname === '/contact') return { page: 'contact', appId: null, webId: null };
  if (pathname === '/privacy') return { page: 'privacy', appId: null, webId: null };
  if (pathname === '/terms') return { page: 'terms', appId: null, webId: null };
  if (pathname === '/disclaimer') return { page: 'disclaimer', appId: null, webId: null };
  return { page: 'not-found', appId: null, webId: null };
}

function mergeById<T extends { id: string }>(primary: T[], extra: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of primary) map.set(item.id, item);
  for (const item of extra) map.set(item.id, item);
  return Array.from(map.values());
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialRoute = parseLocationToRoute();

  const [apps, setApps] = useState<AppItem[]>(initialApps);
  const [appVersions, setAppVersions] = useState<AppVersion[]>([]);
  const [websites, setWebsites] = useState<WebsiteItem[]>(initialWebsites);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [advertisements, setAdvertisements] = useState<Advertisement[]>(initialAdvertisements);
  const [campaigns] = useState<CampaignStat[]>(initialCampaigns);
  const [trafficSources] = useState<TrafficSourceStat[]>(initialTrafficSources);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(initialSiteSettings);
  const [media, setMedia] = useState<MediaItem[]>(initialMedia);
  const [downloadEvents, setDownloadEvents] = useState<DownloadEvent[]>([]);
  const [activityLogs, setActivityLogs] = useState<AdminActivityLog[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);

  const [loadingStore, setLoadingStore] = useState<boolean>(true);
  const [isSeededInFirestore, setIsSeededInFirestore] = useState<boolean>(false);
  const firestoreAppIdsRef = useRef<Set<string>>(new Set());
  const firestoreWebIdsRef = useRef<Set<string>>(new Set());
  const sessionRecordedEventsRef = useRef<Set<string>>(new Set());
  const adminTokenRef = useRef<string | null>(null);

  const [currentPage, setCurrentPageState] = useState<PublicRoutePage>(initialRoute.page);
  const [selectedAppId, setSelectedAppId] = useState<string | null>(initialRoute.appId);
  const [selectedWebsiteId, setSelectedWebsiteId] = useState<string | null>(initialRoute.webId);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('xstore_recent_searches');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [theme, setThemeState] = useState<'dark' | 'light' | 'system'>(() => {
    try {
      const saved = localStorage.getItem('xstore_theme');
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    } catch {
      // ignore
    }
    return 'dark';
  });

  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [isAdminAuthorized, setIsAdminAuthorized] = useState<boolean>(false);
  const [adminAuthError, setAdminAuthError] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<{ uid: string; email: string; name: string; username?: string } | null>(null);

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('xstore_favorites');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('xstore_recent');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [downloadedAppIds, setDownloadedAppIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('xstore_downloads');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [compareAppIds, setCompareAppIds] = useState<string[]>([]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const clearAdminAuthError = useCallback(() => setAdminAuthError(null), []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3800);
  }, []);

  // Apply theme to document root
  useEffect(() => {
    const root = document.documentElement;
    const applyDark = (dark: boolean) => {
      if (dark) root.classList.add('dark');
      else root.classList.remove('dark');
    };
    if (theme === 'dark') {
      applyDark(true);
    } else if (theme === 'light') {
      applyDark(false);
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      applyDark(prefersDark);
    }
    try {
      localStorage.setItem('xstore_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const setTheme = (t: 'dark' | 'light' | 'system') => setThemeState(t);

  // Sync dynamic document SEO title & meta description
  useEffect(() => {
    const baseTitle = siteSettings.seoDefaults?.title || `${siteSettings.storeName || 'X-STORE'} — ${siteSettings.tagline}`;
    const baseDesc = siteSettings.seoDefaults?.description || 'Curated Android applications and web projects designed for mobile and desktop.';
    let title = baseTitle;
    let desc = baseDesc;

    if (currentPage === 'apps') {
      title = `Android Apps — ${siteSettings.storeName || 'X-STORE'}`;
    } else if (currentPage === 'websites') {
      title = `Websites & Tools — ${siteSettings.storeName || 'X-STORE'}`;
    } else if (currentPage === 'categories') {
      title = `Categories — ${siteSettings.storeName || 'X-STORE'}`;
    } else if (currentPage === 'updates') {
      title = `Release Updates — ${siteSettings.storeName || 'X-STORE'}`;
    } else if (currentPage === 'about') {
      title = `About — ${siteSettings.storeName || 'X-STORE'}`;
    } else if (currentPage === 'contact') {
      title = `Contact — ${siteSettings.storeName || 'X-STORE'}`;
    } else if (currentPage === 'app-detail' && selectedAppId) {
      const app = apps.find((a) => a.id === selectedAppId);
      if (app) {
        title = app.seoTitle || `${app.name} APK v${app.version} — ${siteSettings.storeName || 'X-STORE'}`;
        desc = app.seoDescription || app.shortDescription;
      }
    } else if (currentPage === 'website-detail' && selectedWebsiteId) {
      const web = websites.find((w) => w.id === selectedWebsiteId);
      if (web) {
        title = web.seoTitle || `${web.name} — ${siteSettings.storeName || 'X-STORE'}`;
        desc = web.seoDescription || web.shortDescription;
      }
    } else if (currentPage === 'admin-console') {
      title = 'Console — X-STORE';
    }

    document.title = title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', desc);

    // Sync custom favicon from Store Settings (supports Google Drive / third-party image links)
    const favNorm = normalizeImageUrl(siteSettings.faviconUrl);
    if (favNorm.valid && favNorm.url) {
      let link = document.querySelector('link[rel="icon"]') as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = favNorm.url;
    }
  }, [currentPage, selectedAppId, selectedWebsiteId, apps, websites, siteSettings]);

  // Sync browser history
  useEffect(() => {
    const onPopState = () => {
      const parsed = parseLocationToRoute();
      setCurrentPageState(parsed.page);
      setSelectedAppId(parsed.appId);
      setSelectedWebsiteId(parsed.webId);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const setCurrentPage = useCallback((page: PublicRoutePage, itemId?: string | null) => {
    setCurrentPageState(page);
    let urlPath = '/';
    if (page === 'admin-console') urlPath = PRIVATE_ADMIN_PATH;
    else if (page === 'apps') urlPath = '/apps';
    else if (page === 'app-detail') {
      const targetId = itemId || selectedAppId || '';
      if (itemId) setSelectedAppId(itemId);
      urlPath = targetId ? `/apps/${targetId}` : '/apps';
    } else if (page === 'websites') urlPath = '/websites';
    else if (page === 'website-detail') {
      const targetId = itemId || selectedWebsiteId || '';
      if (itemId) setSelectedWebsiteId(itemId);
      urlPath = targetId ? `/websites/${targetId}` : '/websites';
    } else if (page === 'categories') urlPath = '/categories';
    else if (page === 'search') urlPath = '/search';
    else if (page === 'updates') urlPath = '/updates';
    else if (page === 'about') urlPath = '/about';
    else if (page === 'contact') urlPath = '/contact';
    else if (page === 'privacy') urlPath = '/privacy';
    else if (page === 'terms') urlPath = '/terms';
    else if (page === 'disclaimer') urlPath = '/disclaimer';

    if (window.location.pathname !== urlPath) {
      window.history.pushState({}, '', urlPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [selectedAppId, selectedWebsiteId]);

  const getAdminIdToken = useCallback(async (): Promise<string | null> => {
    if (adminTokenRef.current) return adminTokenRef.current;
    if (auth.currentUser) {
      try {
        return await auth.currentUser.getIdToken();
      } catch {
        return null;
      }
    }
    return null;
  }, []);

  const adminFetch = useCallback(
    async <T,>(url: string, options: RequestInit = {}): Promise<T> => {
      const token = await getAdminIdToken();
      if (!token) {
        throw new Error('Admin session expired. Please sign in again.');
      }
      const headers = new Headers(options.headers || {});
      headers.set('Authorization', `Bearer ${token}`);
      if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      const res = await fetch(url, { ...options, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
      }
      return data as T;
    },
    [getAdminIdToken]
  );

  const loadPublicData = useCallback(async () => {
    setLoadingStore(true);
    try {
      // Load from SQLite persistent backend first
      const serverCatalogPromise = fetch('/api/store/catalog')
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);

      // Load Firestore in parallel (non-blocking)
      const firestorePromise = (async () => {
        await testConnection().catch(() => false);
        const [appsSnap, websSnap, catsSnap, adsSnap, settingsSnap, versionsSnap] = await Promise.all([
          getDocs(query(collection(db, 'apps'), where('status', '==', 'Published'), limit(50))).catch(() => null),
          getDocs(query(collection(db, 'websites'), where('status', '==', 'Published'), limit(50))).catch(() => null),
          getDocs(query(collection(db, 'categories'), where('active', '==', true), limit(30))).catch(() => null),
          getDocs(query(collection(db, 'advertisements'), where('enabled', '==', true), limit(20))).catch(() => null),
          getDoc(doc(db, 'site_settings', 'public')).catch(() => null),
          getDocs(query(collection(db, 'app_versions'), limit(50))).catch(() => null),
        ]);
        return { appsSnap, websSnap, catsSnap, adsSnap, settingsSnap, versionsSnap };
      })();

      const [serverCatalog, fbData] = await Promise.all([serverCatalogPromise, firestorePromise]);

      let nextApps = (serverCatalog?.apps as AppItem[]) || initialApps;
      let nextVersions = (serverCatalog?.appVersions as AppVersion[]) || [];
      let nextWebs = (serverCatalog?.websites as WebsiteItem[]) || initialWebsites;
      let nextCats = (serverCatalog?.categories as Category[]) || initialCategories;
      let nextAds = (serverCatalog?.advertisements as Advertisement[]) || initialAdvertisements;
      let nextSettings = (serverCatalog?.siteSettings as SiteSettings) || initialSiteSettings;

      if (fbData.appsSnap && !fbData.appsSnap.empty) {
        const fbApps = fbData.appsSnap.docs.map((d) => d.data() as AppItem);
        firestoreAppIdsRef.current = new Set(fbApps.map((a) => a.id));
        nextApps = mergeById(nextApps, fbApps);
        setIsSeededInFirestore(true);
      }
      if (fbData.websSnap && !fbData.websSnap.empty) {
        const fbWebs = fbData.websSnap.docs.map((d) => d.data() as WebsiteItem);
        firestoreWebIdsRef.current = new Set(fbWebs.map((w) => w.id));
        nextWebs = mergeById(nextWebs, fbWebs);
      }
      if (fbData.catsSnap && !fbData.catsSnap.empty) {
        const fbCats = fbData.catsSnap.docs.map((d) => d.data() as Category);
        nextCats = mergeById(nextCats, fbCats).sort((a, b) => a.order - b.order);
      }
      if (fbData.adsSnap && !fbData.adsSnap.empty) {
        const fbAds = fbData.adsSnap.docs.map((d) => d.data() as Advertisement);
        nextAds = mergeById(nextAds, fbAds).sort((a, b) => a.priority - b.priority);
      }
      if (fbData.settingsSnap && fbData.settingsSnap.exists()) {
        nextSettings = { ...nextSettings, ...(fbData.settingsSnap.data() as SiteSettings) };
      }
      if (fbData.versionsSnap && !fbData.versionsSnap.empty) {
        const fbVers = fbData.versionsSnap.docs.map((d) => d.data() as AppVersion);
        nextVersions = mergeById(nextVersions, fbVers);
      }

      setApps(nextApps);
      setAppVersions(nextVersions);
      setWebsites(nextWebs);
      setCategories(nextCats);
      setAdvertisements(nextAds);
      setSiteSettings(nextSettings);
    } catch {
      // Fall back gracefully to initial showcase
    } finally {
      setLoadingStore(false);
    }
  }, []);

  const loadAdminPrivateData = useCallback(
    async (explicitToken?: string) => {
      try {
        const token = explicitToken || (await getAdminIdToken());
        if (!token) return;
        const res = await fetch('/api/admin/dashboard-data', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          apps?: AppItem[];
          appVersions?: AppVersion[];
          websites?: WebsiteItem[];
          categories?: Category[];
          advertisements?: Advertisement[];
          media?: MediaItem[];
          siteSettings?: SiteSettings;
          downloadEvents?: DownloadEvent[];
          activityLogs?: AdminActivityLog[];
          contactMessages?: ContactMessage[];
        };
        if (data.apps) setApps(data.apps);
        if (data.appVersions) setAppVersions(data.appVersions);
        if (data.websites) setWebsites(data.websites);
        if (data.categories) setCategories(data.categories);
        if (data.advertisements) setAdvertisements(data.advertisements);
        if (data.media) setMedia(data.media);
        if (data.siteSettings) setSiteSettings(data.siteSettings);
        if (data.downloadEvents) setDownloadEvents(data.downloadEvents);
        if (data.activityLogs) setActivityLogs(data.activityLogs);
        if (data.contactMessages) setContactMessages(data.contactMessages);
      } catch (err) {
        console.error('Admin data load error:', err);
      }
    },
    [getAdminIdToken]
  );

  const refreshAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/auth-status');
      if (res.ok) {
        const data = (await res.json()) as AdminAuthStatus;
        setAuthStatus(data);
      }
    } catch {
      // ignore
    } finally {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    loadPublicData();
    refreshAuthStatus();
  }, [loadPublicData, refreshAuthStatus]);

  // Also observe Firebase Auth if already signed in
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser: FirebaseUser | null) => {
      if (!fbUser || adminTokenRef.current) return;
      try {
        const token = await fbUser.getIdToken();
        const res = await fetch('/api/admin/verify', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          setIsAdminAuthorized(true);
          setAdminUser({
            uid: fbUser.uid,
            email: fbUser.email || '',
            name: fbUser.displayName || 'X-STORE Owner',
          });
          await loadAdminPrivateData(token);
        }
      } catch {
        // ignore
      }
    });
    return unsubscribe;
  }, [loadAdminPrivateData]);

  const claimOwnerAccount = async (username: string, email: string, password: string): Promise<boolean> => {
    setAdminAuthError(null);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        setAdminAuthError(data.error || 'Could not create owner credentials.');
        return false;
      }
      adminTokenRef.current = data.token;
      setIsAdminAuthorized(true);
      setAdminUser(data.user);
      setAuthStatus((prev) => (prev ? { ...prev, setupRequired: false, usernameConfigured: true } : prev));
      await loadAdminPrivateData(data.token);
      showToast('Owner credentials created & signed in.');
      return true;
    } catch (error) {
      setAdminAuthError(error instanceof Error ? error.message : 'Setup failed');
      return false;
    }
  };

  const signInOwnerWithPassword = async (identifier: string, password: string): Promise<boolean> => {
    setAdminAuthError(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        setAdminAuthError(data.error || 'Invalid username/email or password.');
        return false;
      }
      adminTokenRef.current = data.token;
      setIsAdminAuthorized(true);
      setAdminUser(data.user);

      // Non-blocking optional Firebase Auth sync if email/password provider happens to match
      if (data.user?.email) {
        signInWithEmailAndPassword(auth, data.user.email, password).catch(() => {});
      }

      await loadAdminPrivateData(data.token);
      showToast('Signed in to X-STORE Console.');
      return true;
    } catch (error) {
      setAdminAuthError(error instanceof Error ? error.message : 'Sign-in failed');
      return false;
    }
  };

  const updateOwnerCredentials = async (
    username: string,
    currentPassword: string,
    newPassword: string
  ): Promise<boolean> => {
    try {
      const data = await adminFetch<{
        updated: boolean;
        token: string;
        user: { uid: string; email: string; name: string; username?: string };
      }>('/api/admin/change-password', {
        method: 'POST',
        body: JSON.stringify({ username, currentPassword, newPassword }),
      });
      if (data.token) {
        adminTokenRef.current = data.token;
      }
      if (data.user) {
        setAdminUser(data.user);
      }
      await loadAdminPrivateData(data.token);
      showToast('Owner login credentials updated.');
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to update password');
      return false;
    }
  };

  const logoutAdmin = async () => {
    adminTokenRef.current = null;
    await signOut(auth).catch(() => {});
    setIsAdminAuthorized(false);
    setAdminUser(null);
    setCurrentPage('home');
    showToast('Signed out securely.');
  };

  // Visitor preferences
  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem('xstore_favorites', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const addRecentlyViewed = (id: string) => {
    setRecentlyViewed((prev) => {
      const next = [id, ...prev.filter((item) => item !== id)].slice(0, 10);
      try {
        localStorage.setItem('xstore_recent', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const addRecentSearch = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setRecentSearches((prev) => {
      const next = [trimmed, ...prev.filter((item) => item.toLowerCase() !== trimmed.toLowerCase())].slice(0, 6);
      try {
        localStorage.setItem('xstore_recent_searches', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem('xstore_recent_searches');
    } catch {
      // ignore
    }
  };

  const toggleCompareApp = (id: string) => {
    setCompareAppIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((x) => x !== id);
      }
      if (prev.length >= 2) {
        showToast('Comparing the latest 2 selected apps.');
        return [prev[1], id];
      }
      const next = [...prev, id];
      if (next.length === 1) {
        showToast('Select 1 more app to compare side-by-side.');
      }
      return next;
    });
  };

  const clearCompareApps = () => setCompareAppIds([]);

  // Non-blocking Firestore sync helper (active only when verified Firebase session is present)
  const syncDocToFirestoreIfVerified = async (pathSegments: [string, string], data: unknown) => {
    if (!auth.currentUser?.emailVerified) return;
    try {
      await setDoc(doc(db, pathSegments[0], pathSegments[1]), data as Record<string, unknown>);
    } catch {
      // Non-fatal: server SQLite DB remains authoritative
    }
  };

  const deleteDocFromFirestoreIfVerified = async (pathSegments: [string, string]) => {
    if (!auth.currentUser?.emailVerified) return;
    try {
      await deleteDoc(doc(db, pathSegments[0], pathSegments[1]));
    } catch {
      // ignore
    }
  };

  const seedInitialCatalogToFirestore = async () => {
    if (!isAdminAuthorized) throw new Error('Unauthorized');
    await adminFetch('/api/admin/seed', { method: 'POST' });

    if (auth.currentUser?.emailVerified) {
      for (const cat of categories) {
        await syncDocToFirestoreIfVerified(['categories', cat.id], cat);
      }
      for (const app of apps) {
        await syncDocToFirestoreIfVerified(['apps', app.id], app);
        firestoreAppIdsRef.current.add(app.id);
      }
      for (const web of websites) {
        await syncDocToFirestoreIfVerified(['websites', web.id], web);
        firestoreWebIdsRef.current.add(web.id);
      }
      await syncDocToFirestoreIfVerified(['site_settings', 'public'], siteSettings);
      for (const m of media) {
        await syncDocToFirestoreIfVerified(['media', m.id], m);
      }
      setIsSeededInFirestore(true);
    }

    await loadAdminPrivateData();
    showToast('Database catalog synced & verified.');
  };

  // App CRUD
  const publishApp = async (appData: Omit<AppItem, 'id' | 'downloadsCount' | 'rating' | 'reviewsCount'>) => {
    if (!isAdminAuthorized) throw new Error('Unauthorized');
    const res = await adminFetch<{ app: AppItem; version: AppVersion }>('/api/admin/apps', {
      method: 'POST',
      body: JSON.stringify(appData),
    });
    setApps((prev) => [res.app, ...prev.filter((a) => a.id !== res.app.id)]);
    if (res.version) {
      setAppVersions((prev) => [res.version, ...prev]);
      await syncDocToFirestoreIfVerified(['app_versions', res.version.id], res.version);
    }
    await syncDocToFirestoreIfVerified(['apps', res.app.id], res.app);
    await loadAdminPrivateData();
    showToast(`Published ${res.app.name}`);
  };

  const updateApp = async (id: string, updates: Partial<AppItem>, newVersionNote?: string) => {
    if (!isAdminAuthorized) throw new Error('Unauthorized');
    const res = await adminFetch<{ app: AppItem; version: AppVersion | null }>(`/api/admin/apps/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify({ ...updates, newVersionNote }),
    });
    setApps((prev) => prev.map((a) => (a.id === id ? res.app : a)));
    if (res.version) {
      setAppVersions((prev) => [res.version!, ...prev]);
      await syncDocToFirestoreIfVerified(['app_versions', res.version.id], res.version);
    }
    await syncDocToFirestoreIfVerified(['apps', id], res.app);
    await loadAdminPrivateData();
    showToast(`Updated ${res.app.name}`);
  };

  const deleteApp = async (id: string) => {
    if (!isAdminAuthorized) throw new Error('Unauthorized');
    await adminFetch(`/api/admin/apps/${encodeURIComponent(id)}`, { method: 'DELETE' });
    await deleteDocFromFirestoreIfVerified(['apps', id]);
    firestoreAppIdsRef.current.delete(id);
    setApps((prev) => prev.filter((a) => a.id !== id));
    await loadAdminPrivateData();
    showToast('Application removed.');
  };

  // Website CRUD
  const publishWebsite = async (webData: Omit<WebsiteItem, 'id' | 'visitsCount'>) => {
    if (!isAdminAuthorized) throw new Error('Unauthorized');
    const res = await adminFetch<{ website: WebsiteItem }>('/api/admin/websites', {
      method: 'POST',
      body: JSON.stringify(webData),
    });
    setWebsites((prev) => [res.website, ...prev.filter((w) => w.id !== res.website.id)]);
    await syncDocToFirestoreIfVerified(['websites', res.website.id], res.website);
    await loadAdminPrivateData();
    showToast(`Published ${res.website.name}`);
  };

  const updateWebsite = async (id: string, updates: Partial<WebsiteItem>) => {
    if (!isAdminAuthorized) throw new Error('Unauthorized');
    const res = await adminFetch<{ website: WebsiteItem }>(`/api/admin/websites/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    setWebsites((prev) => prev.map((w) => (w.id === id ? res.website : w)));
    await syncDocToFirestoreIfVerified(['websites', id], res.website);
    await loadAdminPrivateData();
    showToast(`Updated ${res.website.name}`);
  };

  const deleteWebsite = async (id: string) => {
    if (!isAdminAuthorized) throw new Error('Unauthorized');
    await adminFetch(`/api/admin/websites/${encodeURIComponent(id)}`, { method: 'DELETE' });
    await deleteDocFromFirestoreIfVerified(['websites', id]);
    firestoreWebIdsRef.current.delete(id);
    setWebsites((prev) => prev.filter((w) => w.id !== id));
    await loadAdminPrivateData();
    showToast('Website removed.');
  };

  const saveCategory = async (cat: Category) => {
    if (!isAdminAuthorized) throw new Error('Unauthorized');
    const res = await adminFetch<{ category: Category }>('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify(cat),
    });
    setCategories((prev) => {
      const exists = prev.some((c) => c.id === res.category.id);
      const updated = exists
        ? prev.map((c) => (c.id === res.category.id ? res.category : c))
        : [...prev, res.category];
      return updated.sort((a, b) => a.order - b.order);
    });
    await syncDocToFirestoreIfVerified(['categories', res.category.id], res.category);
    showToast(`Saved category: ${res.category.name}`);
  };

  const deleteCategory = async (id: string) => {
    if (!isAdminAuthorized) throw new Error('Unauthorized');
    await adminFetch(`/api/admin/categories/${encodeURIComponent(id)}`, { method: 'DELETE' });
    await deleteDocFromFirestoreIfVerified(['categories', id]);
    setCategories((prev) => prev.filter((c) => c.id !== id));
    showToast('Category deleted.');
  };

  const saveAdvertisement = async (ad: Advertisement) => {
    if (!isAdminAuthorized) throw new Error('Unauthorized');
    const res = await adminFetch<{ advertisement: Advertisement }>('/api/admin/advertisements', {
      method: 'POST',
      body: JSON.stringify(ad),
    });
    setAdvertisements((prev) => {
      const exists = prev.some((a) => a.id === res.advertisement.id);
      return exists
        ? prev.map((a) => (a.id === res.advertisement.id ? res.advertisement : a))
        : [...prev, res.advertisement];
    });
    await syncDocToFirestoreIfVerified(['advertisements', res.advertisement.id], res.advertisement);
    showToast('Advertisement updated.');
  };

  const deleteAdvertisement = async (id: string) => {
    if (!isAdminAuthorized) throw new Error('Unauthorized');
    await adminFetch(`/api/admin/advertisements/${encodeURIComponent(id)}`, { method: 'DELETE' });
    await deleteDocFromFirestoreIfVerified(['advertisements', id]);
    setAdvertisements((prev) => prev.filter((a) => a.id !== id));
    showToast('Advertisement removed.');
  };

  const addMediaUrl = async (item: Omit<MediaItem, 'id' | 'uploadedAt'>) => {
    if (!isAdminAuthorized) throw new Error('Unauthorized');
    const res = await adminFetch<{ media: MediaItem }>('/api/admin/media', {
      method: 'POST',
      body: JSON.stringify(item),
    });
    setMedia((prev) => [res.media, ...prev]);
    await syncDocToFirestoreIfVerified(['media', res.media.id], res.media);
    showToast('Media item added.');
  };

  const deleteMedia = async (id: string) => {
    if (!isAdminAuthorized) throw new Error('Unauthorized');
    await adminFetch(`/api/admin/media/${encodeURIComponent(id)}`, { method: 'DELETE' });
    await deleteDocFromFirestoreIfVerified(['media', id]);
    setMedia((prev) => prev.filter((m) => m.id !== id));
    showToast('Media item removed.');
  };

  const saveSettings = async (newSettings: SiteSettings) => {
    if (!isAdminAuthorized) throw new Error('Unauthorized');
    const res = await adminFetch<{ settings: SiteSettings }>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(newSettings),
    });
    setSiteSettings(res.settings);
    await syncDocToFirestoreIfVerified(['site_settings', 'public'], res.settings);
    showToast('Settings saved.');
  };

  // Public interactions
  const recordDownload = async (
    itemId: string,
    itemName: string,
    itemType: 'app' | 'website',
    version: string,
    source = 'Direct'
  ) => {
    const dedupeKey = `${itemType}-${itemId}`;
    if (sessionRecordedEventsRef.current.has(dedupeKey)) return;
    sessionRecordedEventsRef.current.add(dedupeKey);

    const event: DownloadEvent = {
      id: `evt-${Date.now()}`,
      itemId,
      itemName,
      itemType,
      timestamp: new Date().toISOString(),
      version: version || '1.0',
      source,
    };

    setApps((prev) => prev.map((a) => (a.id === itemId ? { ...a, downloadsCount: a.downloadsCount + 1 } : a)));
    setDownloadEvents((prev) => [event, ...prev]);
    if (itemType === 'app') {
      setDownloadedAppIds((prev) => {
        const next = [itemId, ...prev.filter((id) => id !== itemId)].slice(0, 20);
        try {
          localStorage.setItem('xstore_downloads', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    }

    fetch('/api/store/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId, itemName, itemType, version, source }),
    }).catch(() => {});

    if (firestoreAppIdsRef.current.has(itemId)) {
      Promise.all([
        updateDoc(doc(db, 'apps', itemId), { downloadsCount: increment(1) }),
        setDoc(doc(db, 'download_events', event.id), event),
      ]).catch(() => {});
    }
  };

  const recordWebsiteVisit = async (websiteId: string, websiteName: string) => {
    const dedupeKey = `website-${websiteId}`;
    if (sessionRecordedEventsRef.current.has(dedupeKey)) return;
    sessionRecordedEventsRef.current.add(dedupeKey);

    const event: DownloadEvent = {
      id: `evt-${Date.now()}`,
      itemId: websiteId,
      itemName: websiteName,
      itemType: 'website',
      timestamp: new Date().toISOString(),
      version: 'web',
      source: 'External Visit',
    };

    setWebsites((prev) => prev.map((w) => (w.id === websiteId ? { ...w, visitsCount: w.visitsCount + 1 } : w)));
    setDownloadEvents((prev) => [event, ...prev]);

    fetch('/api/store/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId: websiteId, itemName: websiteName, itemType: 'website', version: 'web', source: 'External Visit' }),
    }).catch(() => {});

    if (firestoreWebIdsRef.current.has(websiteId)) {
      Promise.all([
        updateDoc(doc(db, 'websites', websiteId), { visitsCount: increment(1) }),
        setDoc(doc(db, 'download_events', event.id), event),
      ]).catch(() => {});
    }
  };

  const recordAdClick = (adId: string) => {
    setAdvertisements((prev) =>
      prev.map((ad) => (ad.id === adId ? { ...ad, clicksCount: (ad.clicksCount || 0) + 1 } : ad))
    );
    fetch(`/api/store/ad-click/${encodeURIComponent(adId)}`, { method: 'POST' }).catch(() => {});
  };

  const submitContactMessage = async (name: string, email: string, message: string) => {
    const res = await fetch('/api/store/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, message }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error((data as { error?: string }).error || 'Unable to send message');
    }
    const id = (data as { id?: string }).id || `msg-${Date.now()}`;
    setDoc(doc(db, 'contact_messages', id), {
      id,
      name: name.trim().slice(0, 100),
      email: email.trim().slice(0, 200),
      message: message.trim().slice(0, 2000),
      createdAt: new Date().toISOString(),
      read: false,
    }).catch(() => {});
    showToast('Message delivered.');
  };

  const markMessageRead = async (id: string) => {
    if (!isAdminAuthorized) throw new Error('Unauthorized');
    await adminFetch(`/api/admin/messages/${encodeURIComponent(id)}/read`, { method: 'PATCH' });
    setContactMessages((prev) => prev.map((m) => (m.id === id ? { ...m, read: true } : m)));
  };

  const deleteContactMessage = async (id: string) => {
    if (!isAdminAuthorized) throw new Error('Unauthorized');
    await adminFetch(`/api/admin/messages/${encodeURIComponent(id)}`, { method: 'DELETE' });
    await deleteDocFromFirestoreIfVerified(['contact_messages', id]);
    setContactMessages((prev) => prev.filter((m) => m.id !== id));
    showToast('Message deleted.');
  };

  return (
    <StoreContext.Provider
      value={{
        apps,
        appVersions,
        websites,
        categories,
        advertisements,
        campaigns,
        trafficSources,
        siteSettings,
        media,
        downloadEvents,
        activityLogs,
        contactMessages,
        loadingStore,
        isSeededInFirestore,
        currentPage,
        setCurrentPage,
        selectedAppId,
        setSelectedAppId,
        selectedWebsiteId,
        setSelectedWebsiteId,
        selectedCategoryFilter,
        setSelectedCategoryFilter,
        searchQuery,
        setSearchQuery,
        recentSearches,
        addRecentSearch,
        clearRecentSearches,
        theme,
        setTheme,
        authReady,
        authStatus,
        isAdminAuthorized,
        adminAuthError,
        clearAdminAuthError,
        adminUser,
        claimOwnerAccount,
        signInOwnerWithPassword,
        updateOwnerCredentials,
        logoutAdmin,
        getAdminIdToken,
        favorites,
        toggleFavorite,
        recentlyViewed,
        addRecentlyViewed,
        downloadedAppIds,
        compareAppIds,
        toggleCompareApp,
        clearCompareApps,
        seedInitialCatalogToFirestore,
        publishApp,
        updateApp,
        deleteApp,
        publishWebsite,
        updateWebsite,
        deleteWebsite,
        saveCategory,
        deleteCategory,
        saveAdvertisement,
        deleteAdvertisement,
        addMediaUrl,
        deleteMedia,
        saveSettings,
        recordDownload,
        recordWebsiteVisit,
        recordAdClick,
        submitContactMessage,
        markMessageRead,
        deleteContactMessage,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used within StoreProvider');
  return context;
};
