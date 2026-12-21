import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import {
  Search,
  Sun,
  Moon,
  Laptop,
  X,
  Home,
  Smartphone,
  Globe,
  Menu,
  Grid,
  Layers,
  Info,
  Mail,
  Trash2,
} from 'lucide-react';
import { SmartImage } from './MediaFallback';

export const Navbar: React.FC = () => {
  const {
    currentPage,
    setCurrentPage,
    siteSettings,
    theme,
    setTheme,
    apps,
    websites,
    searchQuery,
    setSearchQuery,
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
  } = useStore();

  const [showSearchSheet, setShowSearchSheet] = useState(false);
  const [showMoreSheet, setShowMoreSheet] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [logoLoadFailed, setLogoLoadFailed] = useState(false);
  const tapCountRef = React.useRef(0);
  const tapTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    setLogoLoadFailed(false);
  }, [siteSettings.logoUrl]);

  React.useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'x') {
        e.preventDefault();
        setCurrentPage('admin-console');
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [setCurrentPage]);

  const handleBrandTap = () => {
    tapCountRef.current += 1;
    if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      setCurrentPage('admin-console');
      return;
    }
    tapTimerRef.current = window.setTimeout(() => {
      tapCountRef.current = 0;
    }, 2000);
    setCurrentPage('home');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = localSearch.trim();
    if (!q) return;
    addRecentSearch(q);
    setSearchQuery(q);
    setCurrentPage('search');
    setShowSearchSheet(false);
  };

  const triggerSuggestion = (term: string) => {
    addRecentSearch(term);
    setSearchQuery(term);
    setLocalSearch(term);
    setCurrentPage('search');
    setShowSearchSheet(false);
  };

  const cycleTheme = () => {
    if (theme === 'dark') setTheme('light');
    else if (theme === 'light') setTheme('system');
    else setTheme('dark');
  };

  const publishedApps = apps.filter((a) => a.status === 'Published');
  const publishedWebsites = websites.filter((w) => w.status === 'Published');
  const dynamicPopularQueries = [
    ...publishedApps.slice(0, 2).map((a) => a.name),
    ...publishedWebsites.slice(0, 2).map((w) => w.name),
  ];

  const liveSuggestions = localSearch.trim()
    ? [
        ...publishedApps
          .filter((a) => a.name.toLowerCase().includes(localSearch.toLowerCase()))
          .slice(0, 3)
          .map((a) => ({ id: a.id, label: a.name, sub: `${a.category} · App`, type: 'app' as const })),
        ...publishedWebsites
          .filter((w) => w.name.toLowerCase().includes(localSearch.toLowerCase()))
          .slice(0, 3)
          .map((w) => ({ id: w.id, label: w.name, sub: `${w.category} · Website`, type: 'website' as const })),
      ]
    : [];

  return (
    <>
      {siteSettings.announcementActive && siteSettings.announcementText && !announcementDismissed && (
        <div className="relative bg-violet-600/10 dark:bg-violet-950/60 border-b border-violet-500/20 text-violet-900 dark:text-violet-200 text-xs py-2 pl-4 pr-10 text-center font-medium">
          <span>{siteSettings.announcementText}</span>
          <button
            type="button"
            onClick={() => setAnnouncementDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg hover:bg-violet-500/15 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Navigation Bar (56px compact mobile-first height) */}
      <header className="sticky top-0 z-40 h-14 bg-white/85 dark:bg-[#07080D]/85 backdrop-blur-xl border-b border-slate-200/80 dark:border-white/[0.07]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={handleBrandTap}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-lg"
          >
            {siteSettings.logoUrl && !logoLoadFailed ? (
              <SmartImage
                src={siteSettings.logoUrl}
                alt={siteSettings.storeName || 'X-STORE'}
                variant="app"
                className="w-7 h-7 rounded-lg object-cover shrink-0 border border-white/10"
                onLoadStatus={(status) => {
                  if (status === 'error') setLogoLoadFailed(true);
                }}
              />
            ) : (
              <svg
                viewBox="0 0 32 32"
                className="w-7 h-7 shrink-0"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="xstoreMark" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#8B5CF6" />
                    <stop offset="100%" stopColor="#10B981" />
                  </linearGradient>
                </defs>
                <rect width="32" height="32" rx="8" fill="#121420" />
                <path
                  d="M9 9L16 16M23 9L9 23M16 16L23 23"
                  stroke="url(#xstoreMark)"
                  strokeWidth="2.75"
                  strokeLinecap="round"
                />
              </svg>
            )}
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
              {siteSettings.storeName || 'X-STORE'}
            </span>
          </button>

          {/* Zone 2: Desktop Single-Line Navigation Links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-medium">
            {[
              { id: 'home', label: 'Home' },
              { id: 'apps', label: 'Apps' },
              { id: 'websites', label: 'Websites' },
              { id: 'categories', label: 'Categories' },
              { id: 'updates', label: 'Updates' },
            ].map((item) => {
              const active =
                currentPage === item.id ||
                (item.id === 'apps' && currentPage === 'app-detail') ||
                (item.id === 'websites' && currentPage === 'website-detail');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCurrentPage(item.id as any)}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? 'border-violet-500 text-slate-900 dark:text-white'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Search & Theme Control */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowSearchSheet(true)}
              aria-label="Search marketplace"
              className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.05] hover:bg-slate-200 dark:hover:bg-white/[0.09] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 text-xs font-medium flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <Search className="w-4 h-4 text-violet-500 shrink-0" />
              <span className="hidden sm:inline">Search</span>
            </button>

            <button
              type="button"
              onClick={cycleTheme}
              aria-label={`Theme: ${theme}`}
              title={`Theme: ${theme}`}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-slate-100 dark:bg-white/[0.05] hover:bg-slate-200 dark:hover:bg-white/[0.09] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 transition-colors"
            >
              {theme === 'dark' ? (
                <Moon className="w-4 h-4 text-violet-400" />
              ) : theme === 'light' ? (
                <Sun className="w-4 h-4 text-amber-500" />
              ) : (
                <Laptop className="w-4 h-4 text-emerald-400" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar (Thumb Zone: 56px height, total sticky <= 15% viewport) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-15 bg-white/90 dark:bg-[#090B12]/92 backdrop-blur-xl border-t border-slate-200 dark:border-white/[0.08] grid grid-cols-5 items-center"
      >
        <button
          type="button"
          onClick={() => setCurrentPage('home')}
          className={`flex flex-col items-center justify-center h-full min-h-[44px] ${
            currentPage === 'home' ? 'text-violet-600 dark:text-violet-400' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-medium mt-0.5 whitespace-nowrap">Home</span>
        </button>

        <button
          type="button"
          onClick={() => setCurrentPage('apps')}
          className={`flex flex-col items-center justify-center h-full min-h-[44px] ${
            currentPage === 'apps' || currentPage === 'app-detail'
              ? 'text-violet-600 dark:text-violet-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Smartphone className="w-5 h-5" />
          <span className="text-[10px] font-medium mt-0.5 whitespace-nowrap">Apps</span>
        </button>

        <button
          type="button"
          onClick={() => setCurrentPage('websites')}
          className={`flex flex-col items-center justify-center h-full min-h-[44px] ${
            currentPage === 'websites' || currentPage === 'website-detail'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Globe className="w-5 h-5" />
          <span className="text-[10px] font-medium mt-0.5 whitespace-nowrap">Websites</span>
        </button>

        <button
          type="button"
          onClick={() => setShowSearchSheet(true)}
          className={`flex flex-col items-center justify-center h-full min-h-[44px] ${
            currentPage === 'search' ? 'text-violet-600 dark:text-violet-400' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Search className="w-5 h-5" />
          <span className="text-[10px] font-medium mt-0.5 whitespace-nowrap">Search</span>
        </button>

        <button
          type="button"
          onClick={() => setShowMoreSheet(true)}
          className={`flex flex-col items-center justify-center h-full min-h-[44px] ${
            showMoreSheet ? 'text-violet-600 dark:text-violet-400' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] font-medium mt-0.5 whitespace-nowrap">More</span>
        </button>
      </nav>

      {/* Mobile More Bottom Sheet */}
      {showMoreSheet && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end md:hidden"
          onClick={() => setShowMoreSheet(false)}
        >
          <div
            className="w-full bg-white dark:bg-[#10131E] border-t border-slate-200 dark:border-white/10 rounded-t-3xl p-6 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-slate-300 dark:bg-white/20 rounded-full mx-auto mb-4" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white px-2 pb-1">Explore X-STORE</h3>
            {[
              { id: 'categories', label: 'Categories', icon: Grid },
              { id: 'updates', label: 'Release Updates', icon: Layers },
              { id: 'about', label: 'About X-STORE', icon: Info },
              { id: 'contact', label: 'Contact', icon: Mail },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setCurrentPage(item.id as any);
                    setShowMoreSheet(false);
                  }}
                  className="w-full min-h-[48px] px-4 rounded-2xl bg-slate-100 dark:bg-white/[0.04] hover:bg-slate-200 dark:hover:bg-white/[0.08] text-slate-900 dark:text-white text-sm font-medium flex items-center gap-3 transition-colors"
                >
                  <Icon className="w-4 h-4 text-violet-500" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Global Search Overlay */}
      {showSearchSheet && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setShowSearchSheet(false)}
        >
          <div
            className="w-full max-w-xl bg-white dark:bg-[#10131E] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <form onSubmit={handleSearchSubmit} className="flex items-center px-4 border-b border-slate-200 dark:border-white/10">
              <Search className="w-5 h-5 text-violet-500 mr-3 shrink-0" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search apps, websites, or categories..."
                autoFocus
                className="w-full py-4 bg-transparent text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none text-sm sm:text-base"
              />
              {localSearch && (
                <button
                  type="button"
                  onClick={() => setLocalSearch('')}
                  aria-label="Clear search"
                  className="p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowSearchSheet(false)}
                className="ml-1 px-2.5 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                Close
              </button>
            </form>

            <div className="p-4 max-h-96 overflow-y-auto space-y-5">
              {liveSuggestions.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400 px-2">Matching Results</div>
                  {liveSuggestions.map((s) => (
                    <button
                      key={`${s.type}-${s.id}`}
                      type="button"
                      onClick={() => {
                        setCurrentPage(s.type === 'app' ? 'app-detail' : 'website-detail', s.id);
                        setShowSearchSheet(false);
                      }}
                      className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/[0.05] flex items-center justify-between transition-colors"
                    >
                      <span className="text-sm font-medium text-slate-900 dark:text-white">{s.label}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{s.sub}</span>
                    </button>
                  ))}
                </div>
              )}

              {recentSearches.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Recent Searches</span>
                    <button
                      type="button"
                      onClick={clearRecentSearches}
                      className="text-xs text-slate-400 hover:text-rose-400 flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" /> Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => triggerSuggestion(term)}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-white/[0.05] text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-violet-500 transition-colors"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {dynamicPopularQueries.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block px-1">Popular Queries</span>
                  <div className="flex flex-wrap gap-2">
                    {dynamicPopularQueries.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => triggerSuggestion(term)}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-white/[0.05] hover:bg-violet-500/15 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
