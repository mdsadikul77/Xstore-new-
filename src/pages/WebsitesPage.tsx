import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { Globe, Search, ExternalLink, Heart } from 'lucide-react';
import { Footer } from '../components/Footer';
import { SmartImage } from '../components/MediaFallback';
import { AdPlacement } from '../components/AdPlacement';
import { isSafeExternalUrl } from '../lib/firebase';

export const WebsitesPage: React.FC = () => {
  const {
    websites,
    categories,
    selectedCategoryFilter,
    setSelectedCategoryFilter,
    favorites,
    toggleFavorite,
    setCurrentPage,
    recordWebsiteVisit,
    addRecentlyViewed,
  } = useStore();

  const [search, setSearch] = useState<string>('');
  const [sortBy, setSortBy] = useState<'popular' | 'newest' | 'featured'>('popular');
  const [onlyFavorites, setOnlyFavorites] = useState<boolean>(false);

  const publishedWebsites = websites.filter((w) => w.status === 'Published');
  const savedWebsitesCount = publishedWebsites.filter((w) => favorites.includes(w.id)).length;

  const filteredWebsites = publishedWebsites
    .filter((web) => {
      const matchesCat = selectedCategoryFilter === 'All' || web.category === selectedCategoryFilter;
      const matchesFav = !onlyFavorites || favorites.includes(web.id);
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        web.name.toLowerCase().includes(q) ||
        web.shortDescription.toLowerCase().includes(q) ||
        web.category.toLowerCase().includes(q);
      return matchesCat && matchesFav && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'featured') return Number(b.featured) - Number(a.featured);
      if (sortBy === 'newest') return new Date(b.updatedDate || b.publishedDate).getTime() - new Date(a.updatedDate || a.publishedDate).getTime();
      return b.visitsCount - a.visitsCount;
    });

  return (
    <div className="min-h-screen bg-white dark:bg-[#07080D] text-slate-900 dark:text-slate-100">
      <section className="border-b border-slate-200 dark:border-white/[0.06] py-8 sm:py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-2.5">
          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 block">
            Emerald Web Collection
          </span>
          <h1 className="font-display text-2xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
            Websites & Web Tools
          </h1>
          <p className="text-xs sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl">
            Launch browser-native dashboards, design workspaces, and interactive digital utilities directly from any device.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedCategoryFilter('All')}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                selectedCategoryFilter === 'All'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-[#0D1314] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/[0.08]'
              }`}
            >
              All ({publishedWebsites.length})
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
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-[#0D1314] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/[0.08]'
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
                placeholder="Filter websites..."
                className="w-full min-h-[42px] pl-9 pr-3 py-2 bg-slate-100 dark:bg-[#0D1314] border border-slate-200 dark:border-white/[0.08] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <button
              type="button"
              onClick={() => setOnlyFavorites((v) => !v)}
              className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border whitespace-nowrap shrink-0 transition-colors ${
                onlyFavorites
                  ? 'bg-rose-500/15 border-rose-500/40 text-rose-500'
                  : 'bg-slate-100 dark:bg-[#0D1314] border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-rose-500' : ''}`} />
              <span>Saved ({savedWebsitesCount})</span>
            </button>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              aria-label="Sort websites"
              className="min-h-[42px] px-3 py-2 bg-slate-100 dark:bg-[#0D1314] border border-slate-200 dark:border-white/[0.08] rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="popular">Popular</option>
              <option value="featured">Featured</option>
              <option value="newest">Recently Updated</option>
            </select>
          </div>
        </div>

        <AdPlacement placement="websites_page" />

        {filteredWebsites.length === 0 ? (
          <div className="text-center py-16 bg-slate-50 dark:bg-[#0D1314] border border-slate-200 dark:border-white/[0.08] rounded-2xl px-4">
            <Globe className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">No websites found</h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Try adjusting your search or category filter.
            </p>
            {(selectedCategoryFilter !== 'All' || onlyFavorites || search.trim() !== '') && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategoryFilter('All');
                  setOnlyFavorites(false);
                  setSearch('');
                }}
                className="mt-4 min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6">
            {filteredWebsites.map((web) => {
              const safeUrl = isSafeExternalUrl(web.liveUrl);
              const isLocalPreview = web.liveUrl.startsWith('/');
              return (
                <article
                  key={web.id}
                  onClick={() => {
                    addRecentlyViewed(web.id);
                    setCurrentPage('website-detail', web.id);
                  }}
                  className="group cursor-pointer bg-slate-50 dark:bg-[#0D1314] border border-slate-200 dark:border-emerald-500/20 hover:border-emerald-500/50 rounded-2xl overflow-hidden transition-all duration-200 flex flex-col justify-between min-w-0"
                >
                  <div>
                    <div className="relative h-24 sm:h-44 overflow-hidden bg-[#0A1010]">
                      <SmartImage
                        src={web.previewImage}
                        alt={web.name}
                        variant="website"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(web.id);
                        }}
                        aria-label="Save website"
                        className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/55 backdrop-blur-md flex items-center justify-center text-white/80 hover:text-rose-400 transition-colors"
                      >
                        <Heart className={`w-3.5 h-3.5 ${favorites.includes(web.id) ? 'text-rose-500 fill-rose-500' : ''}`} />
                      </button>
                    </div>
                    <div className="p-3 sm:p-5 space-y-1.5 sm:space-y-2">
                      <div className="flex items-center gap-1.5 text-[10px] sm:text-xs text-emerald-600 dark:text-emerald-400 font-medium truncate">
                        <span className="truncate">{web.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num text-slate-500 dark:text-slate-400 shrink-0">
                          {web.visitsCount.toLocaleString()}
                        </span>
                      </div>
                      <h3 className="font-display text-sm sm:text-lg font-semibold text-slate-900 dark:text-white truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                        {web.name}
                      </h3>
                      <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {web.shortDescription}
                      </p>
                      {web.technologies.length > 0 && (
                        <div className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400 pt-1 truncate">
                          {web.technologies.slice(0, 3).join(' · ')}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-3 pb-3 pt-2.5 sm:px-5 sm:pb-5 sm:pt-4 border-t border-slate-200/80 dark:border-white/[0.06] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        addRecentlyViewed(web.id);
                        setCurrentPage('website-detail', web.id);
                      }}
                      className="hidden sm:inline-flex min-h-[40px] px-3 py-2 rounded-xl bg-slate-200/70 dark:bg-white/[0.05] text-slate-800 dark:text-slate-200 text-xs font-semibold"
                    >
                      Details
                    </button>

                    {safeUrl ? (
                      <a
                        href={web.liveUrl}
                        target={isLocalPreview ? undefined : '_blank'}
                        rel={isLocalPreview ? undefined : 'noopener noreferrer'}
                        onClick={(e) => {
                          e.stopPropagation();
                          recordWebsiteVisit(web.id, web.name);
                        }}
                        className="w-full sm:w-auto min-h-[38px] sm:min-h-[40px] px-3 sm:px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                      >
                        <span>Visit Web</span>
                        <ExternalLink className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                      </a>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
};
