import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { Search, Star, Download, Heart, Smartphone, Clock, GitCompareArrows, CheckCircle2 } from 'lucide-react';
import { Footer } from '../components/Footer';
import { SmartImage } from '../components/MediaFallback';
import { AdPlacement } from '../components/AdPlacement';

type SmartCollection = 'all' | 'top_rated' | 'lightweight' | 'featured' | 'downloaded' | 'saved';

function parseSizeInMb(sizeStr?: string): number | null {
  if (!sizeStr) return null;
  const match = sizeStr.trim().match(/([\d.]+)\s*(kb|mb|gb)/i);
  if (!match) return null;
  const value = parseFloat(match[1]);
  if (Number.isNaN(value)) return null;
  const unit = match[2].toLowerCase();
  if (unit === 'kb') return value / 1024;
  if (unit === 'gb') return value * 1024;
  return value;
}

export const AppsPage: React.FC = () => {
  const {
    apps,
    categories,
    selectedCategoryFilter,
    setSelectedCategoryFilter,
    setCurrentPage,
    favorites,
    toggleFavorite,
    recentlyViewed,
    addRecentlyViewed,
    downloadedAppIds,
    compareAppIds,
    toggleCompareApp,
  } = useStore();

  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'popular' | 'newest' | 'rating' | 'featured'>('popular');
  const [smartCollection, setSmartCollection] = useState<SmartCollection>('all');
  const [visibleCount, setVisibleCount] = useState(12);

  const publishedApps = apps.filter((a) => a.status === 'Published');
  const savedAppsCount = publishedApps.filter((a) => favorites.includes(a.id)).length;
  const downloadedCount = publishedApps.filter((a) => downloadedAppIds.includes(a.id)).length;
  const recentApps = recentlyViewed
    .map((id) => publishedApps.find((a) => a.id === id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a))
    .slice(0, 6);

  const filteredApps = publishedApps.filter((app) => {
    const matchesCat = selectedCategoryFilter === 'All' || app.category === selectedCategoryFilter;
    let matchesSmart = true;
    if (smartCollection === 'top_rated') matchesSmart = app.rating >= 4.5;
    else if (smartCollection === 'lightweight') {
      const mb = parseSizeInMb(app.fileSize);
      matchesSmart = mb !== null && mb < 30;
    } else if (smartCollection === 'featured') matchesSmart = Boolean(app.featured);
    else if (smartCollection === 'downloaded') matchesSmart = downloadedAppIds.includes(app.id);
    else if (smartCollection === 'saved') matchesSmart = favorites.includes(app.id);

    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      app.name.toLowerCase().includes(q) ||
      app.shortDescription.toLowerCase().includes(q) ||
      app.category.toLowerCase().includes(q);
    return matchesCat && matchesSmart && matchesSearch;
  });

  const sortedApps = [...filteredApps].sort((a, b) => {
    if (sortBy === 'featured') return Number(b.featured) - Number(a.featured);
    if (sortBy === 'popular') return b.downloadsCount - a.downloadsCount;
    if (sortBy === 'newest') return new Date(b.lastUpdated || b.releaseDate).getTime() - new Date(a.lastUpdated || a.releaseDate).getTime();
    if (sortBy === 'rating') return b.rating - a.rating;
    return 0;
  });

  const paginatedApps = sortedApps.slice(0, visibleCount);
  const hasActiveFilters = selectedCategoryFilter !== 'All' || smartCollection !== 'all' || search.trim() !== '';

  return (
    <div className="min-h-screen bg-white dark:bg-[#07080D] text-slate-900 dark:text-slate-100">
      <section className="border-b border-slate-200 dark:border-white/[0.06] py-8 sm:py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-2.5">
          <span className="text-xs font-semibold text-violet-600 dark:text-violet-400 block">
            Verified Android APK Releases
          </span>
          <h1 className="font-display text-2xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
            Android Applications
          </h1>
          <p className="text-xs sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl">
            Browse fast, clean Android applications and direct APK builds designed for everyday smartphones.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5">
        {/* Mobile-First Category Tabs & Search Toolbar */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedCategoryFilter('All')}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                selectedCategoryFilter === 'All'
                  ? 'bg-violet-600 text-white'
                  : 'bg-slate-100 dark:bg-[#0E111B] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/[0.08]'
              }`}
            >
              All ({publishedApps.length})
            </button>
            {categories
              .filter((c) => c.active)
              .map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryFilter(cat.name)}
                  className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    selectedCategoryFilter === cat.name
                      ? 'bg-violet-600 text-white'
                      : 'bg-slate-100 dark:bg-[#0E111B] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/[0.08]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <div className="relative flex-1 min-w-[160px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter apps..."
                className="w-full min-h-[42px] pl-9 pr-3 py-2 bg-slate-100 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-violet-500"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              aria-label="Sort applications"
              className="min-h-[42px] px-3 py-2 bg-slate-100 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
            >
              <option value="popular">Popular</option>
              <option value="featured">Featured</option>
              <option value="newest">Recently Updated</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>

        {/* Smart Discovery Collection Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {(
            [
              { id: 'all', label: 'All Builds' },
              { id: 'top_rated', label: 'Top Rated (4.5+)' },
              { id: 'lightweight', label: 'Lightweight (< 30 MB)' },
              { id: 'featured', label: 'Featured' },
              { id: 'downloaded', label: `Downloaded (${downloadedCount})` },
              { id: 'saved', label: `Saved (${savedAppsCount})` },
            ] as { id: SmartCollection; label: string }[]
          ).map((chip) => {
            const active = smartCollection === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setSmartCollection(chip.id)}
                className={`min-h-[34px] px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                  active
                    ? chip.id === 'saved'
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-500'
                      : chip.id === 'downloaded'
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                        : 'bg-violet-500/15 border-violet-500/40 text-violet-600 dark:text-violet-300'
                    : 'bg-transparent border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        <AdPlacement placement="apps_page" />

        {recentApps.length > 0 && !hasActiveFilters && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Clock className="w-3.5 h-3.5 text-violet-500" />
              <span>Recently Viewed</span>
            </div>
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1 scrollbar-none">
              {recentApps.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCurrentPage('app-detail', item.id)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] hover:border-violet-500/40 shrink-0 transition-colors"
                >
                  <SmartImage src={item.icon} alt={item.name} variant="app" className="w-7 h-7 rounded-lg object-cover" />
                  <span className="text-xs font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">{item.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {paginatedApps.length === 0 ? (
          <div className="text-center py-16 bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] rounded-2xl px-4">
            <Smartphone className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">No applications matched</h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Try clearing your filter or switching categories.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategoryFilter('All');
                  setSmartCollection('all');
                  setSearch('');
                }}
                className="mt-4 min-h-[40px] px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
              {paginatedApps.map((app) => (
                <article
                  key={app.id}
                  onClick={() => {
                    addRecentlyViewed(app.id);
                    setCurrentPage('app-detail', app.id);
                  }}
                  className="group cursor-pointer bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] hover:border-violet-500/50 rounded-2xl p-3 sm:p-5 transition-all duration-200 flex flex-col justify-between min-w-0"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2.5 sm:mb-3.5">
                      <SmartImage
                        src={app.icon}
                        alt={app.name}
                        variant="app"
                        className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl object-cover shrink-0 border border-slate-200 dark:border-white/10"
                      />
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCompareApp(app.id);
                          }}
                          aria-label={compareAppIds.includes(app.id) ? 'Remove from compare' : 'Add to compare'}
                          title={compareAppIds.includes(app.id) ? 'Remove from compare' : 'Compare app'}
                          className={`min-h-[32px] min-w-[32px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center rounded-xl transition-colors ${
                            compareAppIds.includes(app.id)
                              ? 'bg-violet-600/15 text-violet-500'
                              : 'text-slate-400 hover:text-violet-500'
                          }`}
                        >
                          <GitCompareArrows className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavorite(app.id);
                          }}
                          aria-label="Save to favorites"
                          className="min-h-[32px] min-w-[32px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-500 transition-colors"
                        >
                          <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${favorites.includes(app.id) ? 'text-rose-500 fill-rose-500' : ''}`} />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 min-w-0">
                      <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                        {app.name}
                      </h3>
                      {downloadedAppIds.includes(app.id) && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" aria-label="Downloaded" />
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      <span className="truncate">{app.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num shrink-0">v{app.version}</span>
                    </div>

                    <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed mt-2">
                      {app.shortDescription}
                    </p>
                  </div>

                  <div className="pt-3 mt-3 sm:mt-4 border-t border-slate-200/80 dark:border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                      <span className="inline-flex items-center gap-0.5 text-amber-500 font-semibold">
                        <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-amber-500" />
                        {app.rating.toFixed(1)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{app.fileSize}</span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        addRecentlyViewed(app.id);
                        setCurrentPage('app-detail', app.id);
                      }}
                      className="w-full sm:w-auto min-h-[38px] sm:min-h-[40px] px-3 sm:px-4 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>Download</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {sortedApps.length > visibleCount && (
              <div className="text-center pt-4">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + 12)}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-slate-100 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-violet-500/40 transition-colors"
                >
                  Load More Apps
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <Footer />
    </div>
  );
};
