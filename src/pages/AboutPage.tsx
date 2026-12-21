import React from 'react';
import { Footer } from '../components/Footer';
import { ShieldCheck, Zap, Smartphone } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-white dark:bg-[#07080D] text-slate-900 dark:text-slate-100">
      <section className="border-b border-slate-200 dark:border-white/[0.06] py-10 sm:py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-2">
          <span className="text-xs font-semibold text-violet-600 dark:text-violet-400 block">Your Personal Digital World</span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
            About X-STORE
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
            A curated personal digital marketplace for Android applications and modern web utilities.
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] rounded-3xl p-6 sm:p-10 space-y-6">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Built for Speed and Trust</h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            X-STORE brings together dedicated Android APK builds and browser-native web software in one focused marketplace. Every package is checked before release so visitors can download directly without login walls, pop-up clutter, or misleading redirects.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
            <div className="p-5 rounded-2xl bg-white dark:bg-[#121624] border border-slate-200 dark:border-white/[0.06] space-y-2">
              <ShieldCheck className="w-6 h-6 text-emerald-500" />
              <h3 className="font-semibold text-slate-900 dark:text-white text-sm">Verified Packages</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Curated releases with transparent changelogs and permission listings.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-[#121624] border border-slate-200 dark:border-white/[0.06] space-y-2">
              <Zap className="w-6 h-6 text-violet-500" />
              <h3 className="font-semibold text-slate-900 dark:text-white text-sm">Direct Downloads</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Fast, direct APK retrieval with zero intermediate ad walls.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-[#121624] border border-slate-200 dark:border-white/[0.06] space-y-2">
              <Smartphone className="w-6 h-6 text-violet-500" />
              <h3 className="font-semibold text-slate-900 dark:text-white text-sm">Mobile-First Design</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Engineered first for Android phones while scaling cleanly to desktop screens.
              </p>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};
