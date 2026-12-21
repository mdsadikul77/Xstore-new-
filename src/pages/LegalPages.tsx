import React from 'react';
import { Footer } from '../components/Footer';
import { useStore } from '../context/StoreContext';

export const PrivacyPage: React.FC = () => (
  <div className="min-h-screen bg-white dark:bg-[#07080D] text-slate-900 dark:text-slate-100">
    <section className="border-b border-slate-200 dark:border-white/[0.06] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="font-display text-3xl sm:text-4xl font-bold">Privacy Policy</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Updated December 2026</p>
      </div>
    </section>
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6 text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
      <h2 className="text-lg font-bold text-slate-900 dark:text-white">1. Minimal Data Collection</h2>
      <p>X-STORE does not require visitor accounts or personal tracking profiles. Anonymous download and website visit counts are recorded solely to reflect release popularity.</p>
      <h2 className="text-lg font-bold text-slate-900 dark:text-white">2. Local Browser Storage</h2>
      <p>Saved favorites, theme preferences, and recent search queries are stored locally in your browser.</p>
    </div>
    <Footer />
  </div>
);

export const TermsPage: React.FC = () => (
  <div className="min-h-screen bg-white dark:bg-[#07080D] text-slate-900 dark:text-slate-100">
    <section className="border-b border-slate-200 dark:border-white/[0.06] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="font-display text-3xl sm:text-4xl font-bold">Terms of Service</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">X-STORE Usage Guidelines</p>
      </div>
    </section>
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6 text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
      <h2 className="text-lg font-bold text-slate-900 dark:text-white">1. Acceptable Use</h2>
      <p>All applications and web utilities provided on X-STORE are offered for personal or authorized use under their respective licenses.</p>
      <h2 className="text-lg font-bold text-slate-900 dark:text-white">2. Availability</h2>
      <p>We strive to keep all downloads and web links accessible and accurate at all times.</p>
    </div>
    <Footer />
  </div>
);

export const DisclaimerPage: React.FC = () => (
  <div className="min-h-screen bg-white dark:bg-[#07080D] text-slate-900 dark:text-slate-100">
    <section className="border-b border-slate-200 dark:border-white/[0.06] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="font-display text-3xl sm:text-4xl font-bold">APK Safety Disclaimer</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Important Notice for Android Users</p>
      </div>
    </section>
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6 text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
      <h2 className="text-lg font-bold text-slate-900 dark:text-white">Android Sideloading Guidance</h2>
      <p>Only install APK packages downloaded directly from trusted sources. Review requested device permissions carefully before confirming installation on your smartphone.</p>
    </div>
    <Footer />
  </div>
);

export const NotFoundPage: React.FC = () => {
  const { setCurrentPage } = useStore();
  return (
    <div className="min-h-screen bg-white dark:bg-[#07080D] text-slate-900 dark:text-white flex flex-col items-center justify-center p-6 text-center">
      <div className="font-display text-6xl font-bold text-violet-500 mb-3">404</div>
      <h1 className="font-display text-2xl font-bold mb-2">Page Not Found</h1>
      <p className="text-slate-500 dark:text-slate-400 text-sm mb-8 max-w-sm">
        The requested page could not be located on X-STORE.
      </p>
      <button
        type="button"
        onClick={() => setCurrentPage('home')}
        className="min-h-[44px] px-6 py-2.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-sm font-semibold transition-colors"
      >
        Return Home
      </button>
    </div>
  );
};
