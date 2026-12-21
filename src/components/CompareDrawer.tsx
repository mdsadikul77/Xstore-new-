import React, { useState } from 'react';
import { GitCompareArrows, X, Star, Download } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SmartImage } from './MediaFallback';
import { detectDownloadSourceLabel } from '../lib/firebase';

export const CompareDrawer: React.FC = () => {
  const { apps, compareAppIds, toggleCompareApp, clearCompareApps, setCurrentPage, currentPage } = useStore();
  const [modalOpen, setModalOpen] = useState(false);

  if (currentPage === 'admin-console' || compareAppIds.length === 0) return null;

  const selectedApps = compareAppIds
    .map((id) => apps.find((a) => a.id === id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  if (selectedApps.length === 0) return null;

  const rows = [
    { label: 'Version', render: (a: typeof selectedApps[0]) => `v${a.version}` },
    { label: 'Category', render: (a: typeof selectedApps[0]) => a.category },
    { label: 'File Size', render: (a: typeof selectedApps[0]) => a.fileSize },
    { label: 'Downloads', render: (a: typeof selectedApps[0]) => a.downloadsCount.toLocaleString() },
    { label: 'Min Android', render: (a: typeof selectedApps[0]) => a.minAndroid },
    { label: 'Architecture', render: (a: typeof selectedApps[0]) => a.compatibility },
    { label: 'Source', render: (a: typeof selectedApps[0]) => detectDownloadSourceLabel(a.apkUrl) },
    { label: 'Updated', render: (a: typeof selectedApps[0]) => a.lastUpdated },
  ];

  return (
    <>
      {/* Floating compare tray placed cleanly above mobile bottom bar */}
      <div className="fixed bottom-16 md:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-24px)] max-w-md bg-slate-900/95 dark:bg-[#101320]/95 backdrop-blur-xl border border-violet-500/40 rounded-2xl shadow-2xl p-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex -space-x-2 shrink-0">
            {selectedApps.map((a) => (
              <SmartImage
                key={a.id}
                src={a.icon}
                alt={a.name}
                variant="app"
                className="w-8 h-8 rounded-lg object-cover border-2 border-[#101320]"
              />
            ))}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white truncate">
              Compare ({selectedApps.length}/2)
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              {selectedApps.length < 2 ? 'Tap compare on 1 more app' : selectedApps.map((a) => a.name).join(' vs ')}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={selectedApps.length < 2}
            onClick={() => setModalOpen(true)}
            className="min-h-[34px] px-3 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white text-[11px] font-semibold flex items-center gap-1 transition-colors"
          >
            <GitCompareArrows className="w-3.5 h-3.5" />
            <span>Compare</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setModalOpen(false);
              clearCompareApps();
            }}
            aria-label="Clear comparison"
            className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 flex items-center justify-center"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {modalOpen && selectedApps.length === 2 && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-xl bg-white dark:bg-[#0D101B] border border-slate-200 dark:border-white/10 rounded-3xl overflow-hidden shadow-2xl max-h-[88vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GitCompareArrows className="w-4 h-4 text-violet-500" />
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Side-by-Side Comparison
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close comparison"
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-white/[0.06] flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {selectedApps.map((app) => (
                  <div
                    key={app.id}
                    className="p-3 rounded-2xl bg-slate-50 dark:bg-[#07080D] border border-slate-200 dark:border-white/[0.08] text-center space-y-2 relative"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        toggleCompareApp(app.id);
                        setModalOpen(false);
                      }}
                      aria-label={`Remove ${app.name}`}
                      className="absolute top-2 right-2 w-6 h-6 rounded-full bg-slate-200 dark:bg-white/10 text-slate-500 hover:text-rose-500 flex items-center justify-center"
                    >
                      <X className="w-3 h-3" />
                    </button>
                    <SmartImage
                      src={app.icon}
                      alt={app.name}
                      variant="app"
                      className="w-12 h-12 rounded-xl object-cover mx-auto"
                    />
                    <div className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                      {app.name}
                    </div>
                    <div className="inline-flex items-center gap-1 text-xs text-amber-500 font-semibold font-mono-num">
                      <Star className="w-3.5 h-3.5 fill-amber-500" />
                      {app.rating.toFixed(1)}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setModalOpen(false);
                        setCurrentPage('app-detail', app.id);
                      }}
                      className="w-full min-h-[36px] px-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Get APK</span>
                    </button>
                  </div>
                ))}
              </div>

              <div className="divide-y divide-slate-200 dark:divide-white/[0.07] rounded-2xl border border-slate-200 dark:border-white/[0.08] overflow-hidden">
                {rows.map((row) => (
                  <div key={row.label} className="grid grid-cols-3 text-xs">
                    <div className="px-3 py-2.5 bg-slate-100/80 dark:bg-white/[0.03] font-medium text-slate-500 dark:text-slate-400">
                      {row.label}
                    </div>
                    <div className="px-3 py-2.5 text-center font-mono-num font-semibold text-slate-900 dark:text-white truncate">
                      {row.render(selectedApps[0])}
                    </div>
                    <div className="px-3 py-2.5 text-center font-mono-num font-semibold text-slate-900 dark:text-white truncate border-l border-slate-200 dark:border-white/[0.06]">
                      {row.render(selectedApps[1])}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
