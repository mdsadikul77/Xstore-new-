import React from 'react';
import { useStore } from '../context/StoreContext';
import { Footer } from '../components/Footer';
import { Zap, Cpu, Wrench, PlayCircle, BookOpen, Camera, Layers, Gamepad2, Box, Smartphone, Globe } from 'lucide-react';

const iconMap: Record<string, any> = { Zap, Cpu, Wrench, PlayCircle, BookOpen, Camera, Layers, Gamepad2, Box };

export const CategoriesPage: React.FC = () => {
  const { categories, setCurrentPage, setSelectedCategoryFilter, apps, websites } = useStore();

  return (
    <div className="min-h-screen bg-white dark:bg-[#07080D] text-slate-900 dark:text-slate-100">
      <section className="border-b border-slate-200 dark:border-white/[0.06] py-8 sm:py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-2">
          <span className="text-xs font-semibold text-violet-600 dark:text-violet-400 block">Directory</span>
          <h1 className="font-display text-2xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
            Categories
          </h1>
          <p className="text-xs sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl">
            Explore Android apps and web tools organized by discipline.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
          {categories
            .filter((c) => c.active)
            .map((cat) => {
              const IconComp = iconMap[cat.icon] || Box;
              const appsCount = apps.filter((a) => a.status === 'Published' && a.category === cat.name).length;
              const websCount = websites.filter((w) => w.status === 'Published' && w.category === cat.name).length;

              return (
                <div
                  key={cat.id}
                  className="bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] hover:border-violet-500/40 rounded-2xl p-3.5 sm:p-6 transition-all flex flex-col justify-between gap-4 min-w-0"
                >
                  <div className="space-y-2.5">
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-violet-600/15 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                      <IconComp className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-sm sm:text-lg font-semibold text-slate-900 dark:text-white truncate">
                        {cat.name}
                      </h3>
                      <span className="text-[11px] sm:text-xs text-slate-400 font-mono-num">
                        {appsCount} apps · {websCount} web
                      </span>
                    </div>
                    <p className="text-[11px] sm:text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {cat.description}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/80 dark:border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategoryFilter(cat.name);
                        setCurrentPage('apps');
                      }}
                      className="min-h-[36px] px-2 py-1.5 rounded-xl bg-violet-600/10 hover:bg-violet-600 hover:text-white text-violet-600 dark:text-violet-400 text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
                    >
                      <Smartphone className="w-3.5 h-3.5 shrink-0" />
                      <span>Apps</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategoryFilter(cat.name);
                        setCurrentPage('websites');
                      }}
                      className="min-h-[36px] px-2 py-1.5 rounded-xl bg-emerald-600/10 hover:bg-emerald-600 hover:text-white text-emerald-600 dark:text-emerald-400 text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
                    >
                      <Globe className="w-3.5 h-3.5 shrink-0" />
                      <span>Web</span>
                    </button>
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      <Footer />
    </div>
  );
};
