import React from 'react';
import { useStore } from '../context/StoreContext';
import { Footer } from '../components/Footer';
import { Search, Download, ExternalLink, X } from 'lucide-react';
import { SmartImage } from '../components/MediaFallback';

export const SearchResultsPage: React.FC = () => {
  const {
    apps,
    websites,
    searchQuery,
    setSearchQuery,
    setCurrentPage,
  } = useStore();

  const query = searchQuery.trim().toLowerCase();

  const matchedApps = apps.filter(
    (a) =>
      a.status === 'Published' &&
      (!query ||
        a.name.toLowerCase().includes(query) ||
        a.shortDescription.toLowerCase().includes(query) ||
        a.category.toLowerCase().includes(query))
  );

  const matchedWebsites = websites.filter(
    (w) =>
      w.status === 'Published' &&
      (!query ||
        w.name.toLowerCase().includes(query) ||
        w.shortDescription.toLowerCase().includes(query) ||
        w.category.toLowerCase().includes(query))
  );

  return (
    <div className="min-h-screen bg-white dark:bg-[#07080D] text-slate-900 dark:text-slate-100">
      <section className="border-b border-slate-200 dark:border-white/[0.06] py-8 sm:py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto space-y-4">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Search Marketplace
          </h1>
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search apps, websites, or categories..."
              className="w-full min-h-[46px] pl-10 pr-10 py-2.5 bg-slate-100 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-10">
        {matchedApps.length === 0 && matchedWebsites.length === 0 ? (
          <div className="text-center py-16 bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] rounded-2xl">
            <Search className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">No results found</h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Try a different keyword or browse Apps and Websites directly.
            </p>
          </div>
        ) : (
          <>
            {matchedApps.length > 0 && (
              <section className="space-y-4">
                <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  Android Apps ({matchedApps.length})
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                  {matchedApps.map((app) => (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => setCurrentPage('app-detail', app.id)}
                      className="text-left bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] hover:border-violet-500/40 rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 transition-colors min-w-0"
                    >
                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                        <SmartImage src={app.icon} alt={app.name} variant="app" className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl object-cover shrink-0" />
                        <div className="min-w-0">
                          <h3 className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-white truncate">{app.name}</h3>
                          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-mono-num truncate">
                            {app.category} · v{app.version}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-violet-600 dark:text-violet-400 shrink-0">
                        <Download className="w-3.5 h-3.5" />
                        <span className="sm:hidden">Open</span>
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {matchedWebsites.length > 0 && (
              <section className="space-y-4">
                <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  Websites ({matchedWebsites.length})
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                  {matchedWebsites.map((web) => (
                    <button
                      key={web.id}
                      type="button"
                      onClick={() => setCurrentPage('website-detail', web.id)}
                      className="text-left bg-slate-50 dark:bg-[#0D1314] border border-slate-200 dark:border-emerald-500/20 hover:border-emerald-500/40 rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 transition-colors min-w-0"
                    >
                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                        <SmartImage src={web.previewImage} alt={web.name} variant="website" className="w-11 h-10 sm:w-14 sm:h-12 rounded-xl object-cover shrink-0" />
                        <div className="min-w-0">
                          <h3 className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-white truncate">{web.name}</h3>
                          <p className="text-[11px] sm:text-xs text-emerald-600 dark:text-emerald-400 truncate">{web.category}</p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span className="sm:hidden">Preview</span>
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>

      <Footer />
    </div>
  );
};
