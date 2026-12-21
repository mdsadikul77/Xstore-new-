/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { AppsPage } from './pages/AppsPage';
import { AppDetailPage } from './pages/AppDetailPage';
import { WebsitesPage } from './pages/WebsitesPage';
import { WebsiteDetailPage } from './pages/WebsiteDetailPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { SearchResultsPage } from './pages/SearchResultsPage';
import { UpdatesPage } from './pages/UpdatesPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { PrivacyPage, TermsPage, DisclaimerPage, NotFoundPage } from './pages/LegalPages';
import { AdminDashboard } from './pages/AdminDashboard';
import { CompareDrawer } from './components/CompareDrawer';

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#07080D] text-white flex flex-col items-center justify-center p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center font-display font-bold text-xl text-violet-400">
            X
          </div>
          <h1 className="font-display text-2xl font-bold">Something went wrong</h1>
          <p className="max-w-sm text-sm text-slate-400">
            An unexpected interruption occurred. Please reload the page to continue browsing X-STORE.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const MainRouter: React.FC = () => {
  const { currentPage, siteSettings, toastMessage } = useStore();

  if (siteSettings.maintenanceMode && currentPage !== 'admin-console') {
    return (
      <div className="min-h-screen bg-[#07080D] text-white flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center font-display font-bold text-xl text-violet-400">
          X
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">Maintenance Mode</h1>
        <p className="max-w-md text-slate-400 text-sm leading-relaxed">{siteSettings.maintenanceMessage}</p>
      </div>
    );
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'home': return <HomePage />;
      case 'apps': return <AppsPage />;
      case 'app-detail': return <AppDetailPage />;
      case 'websites': return <WebsitesPage />;
      case 'website-detail': return <WebsiteDetailPage />;
      case 'categories': return <CategoriesPage />;
      case 'search': return <SearchResultsPage />;
      case 'updates': return <UpdatesPage />;
      case 'about': return <AboutPage />;
      case 'contact': return <ContactPage />;
      case 'privacy': return <PrivacyPage />;
      case 'terms': return <TermsPage />;
      case 'disclaimer': return <DisclaimerPage />;
      case 'admin-console': return <AdminDashboard />;
      case 'not-found':
      default: return <NotFoundPage />;
    }
  };

  const isAdminConsole = currentPage === 'admin-console';

  return (
    <div className="min-h-screen bg-white dark:bg-[#07080D] text-slate-900 dark:text-white font-sans antialiased selection:bg-violet-600 selection:text-white">
      {!isAdminConsole && <Navbar />}
      {renderPage()}
      {!isAdminConsole && <CompareDrawer />}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[100] px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-[#131726] text-white border border-white/10 shadow-2xl text-xs font-medium flex items-center gap-2 pointer-events-none"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <MainRouter />
      </StoreProvider>
    </ErrorBoundary>
  );
}
