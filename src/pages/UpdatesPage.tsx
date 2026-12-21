import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { Footer } from '../components/Footer';
import { Calendar } from 'lucide-react';
import { SmartImage } from '../components/MediaFallback';

export const UpdatesPage: React.FC = () => {
  const { apps, websites, setCurrentPage } = useStore();
  const [filterType, setFilterType] = useState<'all' | 'apps' | 'websites'>('all');

  const publishedApps = [...apps]
    .filter((a) => a.status === 'Published')
    .sort((a, b) => new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime());

  const publishedWebsites = [...websites]
    .filter((w) => w.status === 'Published')
    .sort((a, b) => new Date(b.updatedDate).getTime() - new Date(a.updatedDate).getTime());

  const showApps = filterType === 'all' || filterType === 'apps';
  const showWebs = filterType === 'all' || filterType === 'websites';

  return (
    <div className="min-h-screen bg-white dark:bg-[#07080D] text-slate-900 dark:text-slate-100">
      <section className="border-b border-slate-200 dark:border-white/[0.06] py-10 sm:py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-2">
          <span className="text-xs font-semibold text-violet-600 dark:text-violet-400 block">Release Feed</span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
            Recently Updated
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Track the latest APK releases, improvements, and web updates.
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {(
            [
              { id: 'all', label: `All (${publishedApps.length + publishedWebsites.length})` },
              { id: 'apps', label: `Apps (${publishedApps.length})` },
              { id: 'websites', label: `Websites (${publishedWebsites.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              className={`min-h-[38px] px-4 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                filterType === tab.id
                  ? tab.id === 'websites'
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-violet-600 border-violet-600 text-white'
                  : 'bg-slate-100 dark:bg-[#0E111B] border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {showApps &&
          publishedApps.map((app) => (
            <article
              key={app.id}
              className="bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] rounded-2xl p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <SmartImage src={app.icon} alt={app.name} variant="app" className="w-12 h-12 rounded-xl object-cover shrink-0" />
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">{app.name}</h2>
                    <p className="text-xs text-violet-600 dark:text-violet-400 font-mono-num">
                      v{app.version} · {app.fileSize}
                    </p>
                  </div>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 font-mono-num">
                  <Calendar className="w-3.5 h-3.5 text-violet-500" />
                  <span>{app.lastUpdated}</span>
                </div>
              </div>

              <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 border-t border-slate-200 dark:border-white/[0.06] pt-3">
                {app.changelog.map((c, idx) => (
                  <li key={idx}>• {c}</li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => setCurrentPage('app-detail', app.id)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors"
              >
                View Release
              </button>
            </article>
          ))}

        {showWebs &&
          publishedWebsites.map((web) => (
            <article
              key={web.id}
              className="bg-slate-50 dark:bg-[#0D1314] border border-slate-200 dark:border-emerald-500/20 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                <SmartImage
                  src={web.previewImage || web.logo}
                  alt={web.name}
                  variant="website"
                  className="w-20 h-14 sm:w-24 sm:h-16 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-white/10"
                />
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white truncate">{web.name}</h2>
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-0.5 font-mono-num">
                    Web Release · Updated {web.updatedDate}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">{web.shortDescription}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCurrentPage('website-detail', web.id)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                Open Preview
              </button>
            </article>
          ))}

        {((showApps && publishedApps.length === 0 && !showWebs) ||
          (showWebs && publishedWebsites.length === 0 && !showApps) ||
          (publishedApps.length === 0 && publishedWebsites.length === 0)) && (
          <div className="text-center py-14 bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] rounded-2xl text-sm text-slate-500">
            No release updates published yet.
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
};
