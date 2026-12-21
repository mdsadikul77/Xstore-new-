import React from 'react';
import { useStore } from '../context/StoreContext';
import {
  Download,
  Globe,
  ArrowRight,
  Star,
  ExternalLink,
  Smartphone,
  ShieldCheck,
  TrendingUp,
  Clock,
  Heart,
} from 'lucide-react';
import { Footer } from '../components/Footer';
import { SmartImage } from '../components/MediaFallback';
import { AdPlacement } from '../components/AdPlacement';
import { HERO_SMARTPHONE_IMAGE } from '../data/defaults';
import { isSafeExternalUrl } from '../lib/firebase';

export const HomePage: React.FC = () => {
  const {
    apps,
    websites,
    categories,
    favorites,
    toggleFavorite,
    setCurrentPage,
    setSelectedCategoryFilter,
    recordWebsiteVisit,
    addRecentlyViewed,
  } = useStore();

  const publishedApps = apps.filter((a) => a.status === 'Published');
  const publishedWebsites = websites.filter((w) => w.status === 'Published');

  const featuredApps = publishedApps.filter((a) => a.featured).slice(0, 4);
  const displayApps = featuredApps.length > 0 ? featuredApps : publishedApps.slice(0, 4);

  const featuredWebsites = publishedWebsites.filter((w) => w.featured).slice(0, 4);
  const displayWebsites = featuredWebsites.length > 0 ? featuredWebsites : publishedWebsites.slice(0, 4);

  const popularApps = [...publishedApps]
    .sort((a, b) => b.downloadsCount - a.downloadsCount)
    .slice(0, 4);

  const recentlyUpdatedItems = [
    ...publishedApps.map((a) => ({
      id: a.id,
      kind: 'app' as const,
      name: a.name,
      sub: `v${a.version} · ${a.fileSize}`,
      date: a.lastUpdated || a.releaseDate,
      image: a.icon,
      note: a.changelog[0] || a.shortDescription,
    })),
    ...publishedWebsites.map((w) => ({
      id: w.id,
      kind: 'website' as const,
      name: w.name,
      sub: w.category,
      date: w.updatedDate || w.publishedDate,
      image: w.previewImage,
      note: w.shortDescription,
    })),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 4);

  const savedItems = [
    ...publishedApps
      .filter((a) => favorites.includes(a.id))
      .map((a) => ({ id: a.id, kind: 'app' as const, name: a.name, sub: `v${a.version} · ${a.fileSize}`, image: a.icon })),
    ...publishedWebsites
      .filter((w) => favorites.includes(w.id))
      .map((w) => ({ id: w.id, kind: 'website' as const, name: w.name, sub: w.category, image: w.previewImage })),
  ].slice(0, 4);

  return (
    <div className="min-h-screen bg-white dark:bg-[#07080D] text-slate-900 dark:text-slate-100 overflow-x-hidden">
      {/* Mobile-First 3D Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 dark:border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5 order-2 lg:order-1">
              <div className="text-xs font-medium text-violet-600 dark:text-violet-400 tracking-wide">
                Curated Android Releases · Browser-Native Web Tools
              </div>

              <h1
                className="font-display font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08]"
                style={{ fontSize: 'clamp(2.05rem, 5vw, 3.6rem)', textWrap: 'balance' }}
              >
                Your Personal{' '}
                <span className="text-violet-600 dark:text-violet-400">Digital World.</span>
              </h1>

              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
                Explore verified Android APK builds and emerald-grade web applications crafted for fast mobile performance, clean design, and direct downloads.
              </p>

              <div className="grid grid-cols-2 sm:flex sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setCurrentPage('apps')}
                  className="min-h-[46px] px-4 sm:px-6 py-3 rounded-2xl bg-violet-600 hover:bg-violet-500 active:scale-[0.98] text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all whitespace-nowrap shadow-sm"
                >
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>Explore Apps</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCurrentPage('websites')}
                  className="min-h-[46px] px-4 sm:px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all whitespace-nowrap shadow-sm"
                >
                  <Globe className="w-4 h-4 shrink-0" />
                  <span>Explore Websites</span>
                </button>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                  Verified APK Signatures
                </span>
                <span aria-hidden="true">·</span>
                <span>Direct High-Speed Links</span>
                <span aria-hidden="true">·</span>
                <span>Zero Account Required</span>
              </div>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2">
              <div className="relative rounded-3xl overflow-hidden border border-slate-200 dark:border-white/[0.08] bg-[#0B0D14] shadow-xl">
                <SmartImage
                  src={HERO_SMARTPHONE_IMAGE}
                  alt="X-STORE 3D flagship Android smartphone showcase"
                  variant="hero"
                  className="w-full h-56 sm:h-80 lg:h-[400px] object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#07080D]/80 to-transparent pointer-events-none" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 1: FEATURED APPS (Mobile 2-column grid) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-10 pb-6">
        <div className="flex items-end justify-between gap-4 mb-5 px-1 sm:px-0">
          <div>
            <span className="text-xs font-semibold text-violet-600 dark:text-violet-400 block mb-0.5">
              Android APK Store
            </span>
            <h2 className="font-display text-xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Featured Apps
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setCurrentPage('apps')}
            className="min-h-[40px] px-2 sm:px-3 text-xs sm:text-sm font-semibold text-violet-600 dark:text-violet-400 hover:text-violet-500 flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
          >
            <span>All Apps</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {displayApps.map((app) => (
            <article
              key={app.id}
              onClick={() => {
                addRecentlyViewed(app.id);
                setCurrentPage('app-detail', app.id);
              }}
              className="group cursor-pointer rounded-2xl p-3 sm:p-5 bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] hover:border-violet-500/50 transition-all duration-200 flex flex-col justify-between min-w-0"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2.5 sm:mb-3.5">
                  <SmartImage
                    src={app.icon}
                    alt={app.name}
                    variant="app"
                    className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl object-cover shrink-0 border border-slate-200 dark:border-white/10"
                  />
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="inline-flex items-center gap-0.5 text-[11px] sm:text-xs text-amber-500 font-semibold font-mono-num">
                      <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-amber-500" />
                      {app.rating.toFixed(1)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(app.id);
                      }}
                      aria-label="Save app"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 transition-colors"
                    >
                      <Heart className={`w-3.5 h-3.5 ${favorites.includes(app.id) ? 'text-rose-500 fill-rose-500' : ''}`} />
                    </button>
                  </div>
                </div>

                <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                  {app.name}
                </h3>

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
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num truncate">
                  {app.fileSize} · {app.downloadsCount.toLocaleString()} dl
                </span>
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
                  <span>Get APK</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <AdPlacement placement="homepage" />

      {/* SECTION 2: FEATURED WEBSITES (Mobile 2-column grid) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8">
        <div className="flex items-end justify-between gap-4 mb-5 px-1 sm:px-0">
          <div>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 block mb-0.5">
              Emerald Web Collection
            </span>
            <h2 className="font-display text-xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Featured Websites
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setCurrentPage('websites')}
            className="min-h-[40px] px-2 sm:px-3 text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
          >
            <span>All Websites</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
          {displayWebsites.map((web) => {
            const safeUrl = isSafeExternalUrl(web.liveUrl);
            const isLocalPreview = web.liveUrl.startsWith('/');
            return (
              <article
                key={web.id}
                onClick={() => {
                  addRecentlyViewed(web.id);
                  setCurrentPage('website-detail', web.id);
                }}
                className="group cursor-pointer rounded-2xl overflow-hidden bg-slate-50 dark:bg-[#0D1314] border border-slate-200 dark:border-emerald-500/20 hover:border-emerald-500/50 transition-all duration-200 flex flex-col justify-between min-w-0"
              >
                <div>
                  <div className="relative h-24 sm:h-44 overflow-hidden bg-[#0A1010]">
                    <SmartImage
                      src={web.previewImage}
                      alt={web.name}
                      variant="website"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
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
                    className="hidden sm:inline-flex min-h-[40px] px-3 py-2 rounded-xl bg-slate-200/70 dark:bg-white/[0.05] hover:bg-slate-200 dark:hover:bg-white/[0.1] text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors"
                  >
                    Preview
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
      </section>

      {/* SECTION 3: POPULAR DOWNLOADS (Mobile 2-column grid) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 border-t border-slate-200/70 dark:border-white/[0.05]">
        <div className="flex items-end justify-between gap-4 mb-5 px-1 sm:px-0">
          <div>
            <span className="text-xs font-semibold text-violet-600 dark:text-violet-400 flex items-center gap-1.5 mb-0.5">
              <TrendingUp className="w-3.5 h-3.5" />
              Most Downloaded
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Popular Releases
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCurrentPage('apps')}
            className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-violet-500"
          >
            View Top Charts
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {popularApps.map((app, index) => (
            <button
              key={app.id}
              type="button"
              onClick={() => {
                addRecentlyViewed(app.id);
                setCurrentPage('app-detail', app.id);
              }}
              className="text-left p-3 sm:p-4 rounded-2xl bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] hover:border-violet-500/40 transition-colors flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3.5 min-w-0"
            >
              <div className="flex items-center justify-between sm:justify-start gap-2.5">
                <span className="font-mono-num text-xs font-bold text-violet-600 dark:text-violet-400 w-5 shrink-0">
                  0{index + 1}
                </span>
                <SmartImage
                  src={app.icon}
                  alt={app.name}
                  variant="app"
                  className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-white/10"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">{app.name}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num truncate">
                  {app.downloadsCount.toLocaleString()} dl · {app.fileSize}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* SECTION 4: RECENTLY UPDATED (Mobile 2-column grid) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 border-t border-slate-200/70 dark:border-white/[0.05]">
        <div className="flex items-end justify-between gap-4 mb-5 px-1 sm:px-0">
          <div>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 mb-0.5">
              <Clock className="w-3.5 h-3.5" />
              Latest Changelog
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Recently Updated
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCurrentPage('updates')}
            className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-emerald-500"
          >
            All Updates
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {recentlyUpdatedItems.map((item) => (
            <button
              key={`${item.kind}-${item.id}`}
              type="button"
              onClick={() => {
                addRecentlyViewed(item.id);
                setCurrentPage(item.kind === 'app' ? 'app-detail' : 'website-detail', item.id);
              }}
              className="text-left p-3 sm:p-4 rounded-2xl bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] hover:border-violet-500/40 transition-colors space-y-2 min-w-0"
            >
              <div className="flex items-center gap-2.5">
                <SmartImage
                  src={item.image}
                  alt={item.name}
                  variant={item.kind === 'app' ? 'app' : 'website'}
                  className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">{item.name}</div>
                  <div className="text-[10px] sm:text-xs font-mono-num text-slate-400 truncate">{item.date}</div>
                </div>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                {item.note}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* SAVED FAVORITES QUICK SHORTCUT */}
      {savedItems.length > 0 && (
        <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 border-t border-slate-200/70 dark:border-white/[0.05]">
          <div className="flex items-end justify-between gap-4 mb-5 px-1 sm:px-0">
            <div>
              <span className="text-xs font-semibold text-rose-500 flex items-center gap-1.5 mb-0.5">
                <Heart className="w-3.5 h-3.5 fill-rose-500" />
                Bookmarked on This Device
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                Your Saved Items
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {savedItems.map((item) => (
              <button
                key={`fav-${item.kind}-${item.id}`}
                type="button"
                onClick={() => {
                  addRecentlyViewed(item.id);
                  setCurrentPage(item.kind === 'app' ? 'app-detail' : 'website-detail', item.id);
                }}
                className="text-left p-3 sm:p-4 rounded-2xl bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] hover:border-rose-500/40 transition-colors flex items-center gap-2.5 sm:gap-3 min-w-0"
              >
                <SmartImage
                  src={item.image}
                  alt={item.name}
                  variant={item.kind === 'app' ? 'app' : 'website'}
                  className="w-10 h-10 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">{item.name}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{item.sub}</div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* SECTION 5: Browse Categories */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 border-t border-slate-200/70 dark:border-white/[0.05]">
        <div className="flex items-end justify-between gap-4 mb-5 px-1 sm:px-0">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Browse by Category
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCurrentPage('categories')}
            className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            View all
          </button>
        </div>

        <div className="flex items-center gap-2.5 overflow-x-auto pb-2 scrollbar-none">
          {categories
            .filter((c) => c.active)
            .map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategoryFilter(cat.name);
                  setCurrentPage('apps');
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#0E111B] hover:bg-violet-600/10 dark:hover:bg-violet-600/20 border border-slate-200 dark:border-white/[0.08] hover:border-violet-500/40 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0 transition-colors"
              >
                {cat.name}
              </button>
            ))}
        </div>
      </section>

      {/* SECTION 6: About X-STORE */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8">
        <div className="rounded-3xl p-6 sm:p-10 bg-slate-50 dark:bg-[#0D101B] border border-slate-200 dark:border-white/[0.08] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="text-xs font-semibold text-violet-600 dark:text-violet-400">About X-STORE</span>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Direct, Verified Personal Software Releases
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Every Android APK and web utility inside X-STORE is curated personally for clean performance, transparent changelogs, and instant access without sign-up barriers.
            </p>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <button
              type="button"
              onClick={() => setCurrentPage('about')}
              className="flex-1 md:flex-initial min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-200/80 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/[0.12] text-slate-900 dark:text-white text-xs font-semibold whitespace-nowrap transition-colors"
            >
              Learn More
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage('contact')}
              className="flex-1 md:flex-initial min-h-[44px] px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold whitespace-nowrap transition-colors"
            >
              Contact Owner
            </button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};
