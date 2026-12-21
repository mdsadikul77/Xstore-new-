import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import {
  Download,
  Star,
  ShieldCheck,
  Share2,
  QrCode,
  Heart,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Calendar,
  HardDrive,
  Smartphone,
  User,
  History,
  Maximize2,
  X,
  Copy,
  HelpCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GitCompareArrows,
  Link2,
} from 'lucide-react';
import { Footer } from '../components/Footer';
import { QRCodeModal } from '../components/QRCodeModal';
import { SmartImage } from '../components/MediaFallback';
import { AdPlacement } from '../components/AdPlacement';
import { normalizeDownloadUrl, detectDownloadSourceLabel } from '../lib/firebase';

export const AppDetailPage: React.FC = () => {
  const {
    apps,
    appVersions,
    selectedAppId,
    setCurrentPage,
    recordDownload,
    favorites,
    toggleFavorite,
    addRecentlyViewed,
    showToast,
    compareAppIds,
    toggleCompareApp,
  } = useStore();

  const app = selectedAppId ? apps.find((a) => a.id === selectedAppId) : apps[0];

  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloadStarted, setDownloadStarted] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [activeImage, setActiveImage] = useState<string>('');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  useEffect(() => {
    if (app) {
      addRecentlyViewed(app.id);
      setActiveImage(app.screenshots[0] || app.icon || '');
      setDownloadError(null);
      setDownloadStarted(false);
      setDownloadProgress(0);
      setLightboxOpen(false);
    }
  }, [app?.id]);

  if (!app) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#07080D] flex items-center justify-center p-6 text-center">
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Application not found</h2>
          <button
            type="button"
            onClick={() => setCurrentPage('apps')}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold"
          >
            Back to Apps
          </button>
        </div>
      </div>
    );
  }

  const versionHistory = appVersions.filter((v) => v.appId === app.id);
  const relatedApps = apps
    .filter((a) => a.status === 'Published' && a.id !== app.id)
    .sort((a, b) => Number(b.category === app.category) - Number(a.category))
    .slice(0, 4);

  const triggerPackageDownload = (rawPackageUrl: string, versionLabel: string) => {
    setDownloadError(null);
    setDownloadStarted(false);

    const normalized = normalizeDownloadUrl(rawPackageUrl);
    if (!normalized.valid) {
      setDownloadError('Download package URL is missing or invalid. Please check back later.');
      return;
    }

    setDownloading(true);
    setDownloadProgress(65);

    const isLocalAsset = normalized.url.startsWith('/uploads/') || normalized.url.startsWith('/api/packages/');
    const isDirectFileDownload =
      isLocalAsset ||
      normalized.isGoogleDrive ||
      normalized.url.includes('dl=1') ||
      normalized.url.toLowerCase().endsWith('.apk');

    // Trigger download synchronously on user gesture so Android/iOS browsers never block it
    const anchor = document.createElement('a');
    anchor.href = normalized.url;
    anchor.rel = 'noopener noreferrer';
    if (isDirectFileDownload) {
      anchor.download = `${app.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-v${versionLabel}.apk`;
    } else {
      anchor.target = '_blank';
    }
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);

    setDownloadProgress(100);
    setDownloading(false);
    setDownloadStarted(true);

    // Record analytics asynchronously without blocking mobile download gesture
    void recordDownload(
      app.id,
      app.name,
      'app',
      versionLabel,
      normalized.isGoogleDrive ? 'Google Drive' : app.downloadType
    );
  };

  const handleShare = () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      navigator.share({ title: app.name, text: app.shortDescription, url: shareUrl }).catch(() => {});
    } else if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareUrl).catch(() => {});
      showToast('App link copied to clipboard.');
    }
  };

  const handleCopyDirectApkLink = () => {
    const normalized = normalizeDownloadUrl(app.apkUrl);
    const linkToCopy = normalized.valid ? normalized.url : window.location.href;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(linkToCopy).catch(() => {});
      showToast('Direct APK link copied to clipboard.');
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#07080D] text-slate-900 dark:text-slate-100">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <button
          type="button"
          onClick={() => setCurrentPage('apps')}
          className="min-h-[42px] inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Apps</span>
        </button>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
        {/* Main Header Module */}
        <section className="bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] rounded-3xl p-5 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4 sm:gap-5">
            <SmartImage
              src={app.icon}
              alt={app.name}
              variant="app"
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover shrink-0 border border-slate-200 dark:border-white/10"
            />
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="text-violet-600 dark:text-violet-400 font-semibold">{app.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">v{app.version}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-amber-500 font-semibold font-mono-num">
                  <Star className="w-3.5 h-3.5 fill-amber-500" />
                  {app.rating.toFixed(1)}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                {app.name}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">{app.tagline}</p>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 pt-0.5">
                <User className="w-3.5 h-3.5 text-violet-500" />
                <span>{app.developer || 'X-STORE Studio'}</span>
              </div>
            </div>
          </div>

          <div className="w-full md:w-64 space-y-2.5">
            <button
              type="button"
              onClick={() => triggerPackageDownload(app.apkUrl, app.version)}
              disabled={downloading}
              className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>{downloading ? `Preparing (${downloadProgress}%)` : `Download APK (${app.fileSize})`}</span>
            </button>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => toggleFavorite(app.id)}
                className={`flex-1 min-h-[42px] px-2.5 sm:px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                  favorites.includes(app.id)
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-500'
                    : 'bg-white dark:bg-[#131724] border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${favorites.includes(app.id) ? 'fill-rose-500' : ''}`} />
                <span>Save</span>
              </button>
              <button
                type="button"
                onClick={() => toggleCompareApp(app.id)}
                aria-label="Compare application"
                title={compareAppIds.includes(app.id) ? 'Remove from compare' : 'Add to compare'}
                className={`min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border transition-colors ${
                  compareAppIds.includes(app.id)
                    ? 'bg-violet-600/15 border-violet-500/40 text-violet-500'
                    : 'bg-white dark:bg-[#131724] border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:text-violet-500'
                }`}
              >
                <GitCompareArrows className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleCopyDirectApkLink}
                aria-label="Copy direct APK link"
                title="Copy direct APK link"
                className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-white dark:bg-[#131724] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:text-violet-500 transition-colors"
              >
                <Copy className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleShare}
                aria-label="Share application"
                className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-white dark:bg-[#131724] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:text-violet-500 transition-colors"
              >
                <Share2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowQR(true)}
                aria-label="Show QR code"
                className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-white dark:bg-[#131724] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:text-violet-500 transition-colors"
              >
                <QrCode className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Quick Specs Strip (Mobile-First Clarity) */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Version', value: `v${app.version}` },
            { label: 'Package Size', value: app.fileSize },
            { label: 'Downloads', value: app.downloadsCount.toLocaleString() },
            { label: 'Requires', value: app.minAndroid },
          ].map((stat) => (
            <div
              key={stat.label}
              className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08]"
            >
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{stat.label}</div>
              <div className="font-mono-num text-sm font-semibold text-slate-900 dark:text-white mt-0.5 truncate">
                {stat.value}
              </div>
            </div>
          ))}
        </section>

        {/* Progress / Error / Success Feedback */}
        {downloading && (
          <div className="p-4 bg-violet-500/10 border border-violet-500/30 rounded-2xl space-y-2">
            <div className="flex justify-between text-xs font-medium text-violet-600 dark:text-violet-300">
              <span>Verifying package & starting download...</span>
              <span className="font-mono-num">{downloadProgress}%</span>
            </div>
            <div className="w-full h-1.5 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden">
              <div className="h-full bg-violet-500 transition-all duration-200" style={{ width: `${downloadProgress}%` }} />
            </div>
          </div>
        )}

        {downloadError && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-start gap-3 text-xs sm:text-sm text-rose-600 dark:text-rose-300">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{downloadError}</span>
          </div>
        )}

        {downloadStarted && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex items-start gap-3 text-xs sm:text-sm text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <span>Download initiated. Check your browser downloads folder to install the APK package.</span>
          </div>
        )}

        {/* APK Safety Notice & Collapsible Install Guide */}
        <div className="space-y-3">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] flex items-start gap-3 text-xs text-slate-600 dark:text-slate-400">
            <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-slate-900 dark:text-white block mb-0.5">APK Safety Notice</span>
              Always install Android APK packages only from trusted sources. Confirm your Android security prompt when installing outside standard app stores.
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowInstallGuide((prev) => !prev)}
              aria-expanded={showInstallGuide}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left text-xs font-semibold text-slate-900 dark:text-white hover:bg-slate-100/70 dark:hover:bg-white/[0.03] transition-colors"
            >
              <span className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-violet-500 shrink-0" />
                How to Install APK on Android
              </span>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                  showInstallGuide ? 'rotate-180' : ''
                }`}
              />
            </button>
            {showInstallGuide && (
              <div className="px-4 pb-4 pt-1 border-t border-slate-200/80 dark:border-white/[0.06] text-xs text-slate-600 dark:text-slate-400 space-y-2">
                <p>
                  <span className="font-semibold text-slate-900 dark:text-white">1. Download the Package:</span> Tap{' '}
                  <span className="text-violet-500 font-medium">Download APK</span> above and wait for your browser download to finish.
                </p>
                <p>
                  <span className="font-semibold text-slate-900 dark:text-white">2. Open the APK File:</span> Tap the completed download notification or open your Android <span className="font-medium text-slate-800 dark:text-slate-200">Files / Downloads</span> folder.
                </p>
                <p>
                  <span className="font-semibold text-slate-900 dark:text-white">3. Allow &amp; Install:</span> If Android asks for permission to install unknown apps from your browser, enable it once and tap <span className="font-medium text-slate-800 dark:text-slate-200">Install</span>.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Screenshots */}
        {app.screenshots.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Previews</h2>
            <div className="bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] rounded-3xl p-4 sm:p-6 space-y-4">
              <div className="relative rounded-2xl overflow-hidden bg-[#07080D] h-56 sm:h-88 flex items-center justify-center group">
                <SmartImage src={activeImage} alt={app.name} variant="hero" className="max-h-full max-w-full object-contain" />
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label="Expand screenshot"
                  className="absolute bottom-3 right-3 p-2.5 rounded-xl bg-black/60 hover:bg-black/80 text-white backdrop-blur-md transition-colors"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              </div>
              {app.screenshots.length > 1 && (
                <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-none">
                  {app.screenshots.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveImage(img)}
                      className={`w-24 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                        activeImage === img ? 'border-violet-500' : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                    >
                      <SmartImage src={img} alt={`Screenshot ${idx + 1}`} variant="hero" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        <AdPlacement placement="app_detail" />

        {/* Overview & Technical Specs */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <section className="bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] rounded-3xl p-6 sm:p-8 space-y-3">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">About this app</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {app.fullDescription}
              </p>
            </section>

            <section className="bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] rounded-3xl p-6 sm:p-8 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <History className="w-4 h-4 text-violet-500" />
                <span>Release Notes & Version History</span>
              </h2>
              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {app.changelog.map((line, i) => (
                  <li key={i} className="leading-relaxed">
                    {line}
                  </li>
                ))}
                {versionHistory.map((ver) => (
                  <li key={ver.id} className="pt-3 border-t border-slate-200 dark:border-white/[0.06] flex items-center justify-between gap-4">
                    <div>
                      <span className="font-mono-num font-semibold text-slate-900 dark:text-white">v{ver.version}</span>
                      <span className="text-slate-400 mx-2">·</span>
                      <span className="text-slate-400">{ver.releasedAt}</span>
                      <p className="text-slate-600 dark:text-slate-400 mt-0.5">{ver.changelog}</p>
                    </div>
                    {ver.apkUrl && (
                      <button
                        type="button"
                        onClick={() => triggerPackageDownload(ver.apkUrl, ver.version)}
                        className="px-3 py-1.5 rounded-lg bg-violet-600/15 text-violet-500 text-xs font-semibold shrink-0"
                      >
                        Get v{ver.version}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <aside className="space-y-6">
            <div className="bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] rounded-3xl p-6 space-y-3">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">Specifications</h3>
              <dl className="divide-y divide-slate-200 dark:divide-white/[0.06] text-xs">
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-slate-500 flex items-center gap-1.5">
                    <HardDrive className="w-3.5 h-3.5 text-violet-500" /> File Size
                  </dt>
                  <dd className="font-mono-num font-semibold text-slate-900 dark:text-white">{app.fileSize}</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-slate-500 flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-violet-500" /> Android
                  </dt>
                  <dd className="font-semibold text-slate-900 dark:text-white">{app.minAndroid}</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-slate-500 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-violet-500" /> Architecture
                  </dt>
                  <dd className="font-semibold text-slate-900 dark:text-white text-right">{app.compatibility}</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-slate-500 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-violet-500" /> Updated
                  </dt>
                  <dd className="font-mono-num font-semibold text-slate-900 dark:text-white">{app.lastUpdated}</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-slate-500 flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5 text-violet-500" /> Source
                  </dt>
                  <dd className="font-semibold text-violet-600 dark:text-violet-400">
                    {detectDownloadSourceLabel(app.apkUrl)}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-slate-500 flex items-center gap-1.5">
                    <Download className="w-3.5 h-3.5 text-violet-500" /> Downloads
                  </dt>
                  <dd className="font-mono-num font-semibold text-slate-900 dark:text-white">
                    {app.downloadsCount.toLocaleString()}
                  </dd>
                </div>
              </dl>
            </div>

            {app.permissions.length > 0 && (
              <div className="bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] rounded-3xl p-6 space-y-3">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">Permissions</h3>
                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                  {app.permissions.map((perm, idx) => (
                    <li key={idx}>• {perm}</li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>

        {/* Related Apps (2-col on mobile) */}
        {relatedApps.length > 0 && (
          <section className="space-y-4 pt-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Related Applications</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              {relatedApps.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => setCurrentPage('app-detail', rel.id)}
                  className="text-left p-3 sm:p-4 rounded-2xl bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] hover:border-violet-500/40 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3 transition-colors min-w-0"
                >
                  <SmartImage src={rel.icon} alt={rel.name} variant="app" className="w-11 h-11 rounded-xl object-cover shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">{rel.name}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num truncate">
                      v{rel.version} · {rel.fileSize}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close preview"
            className="absolute top-4 right-4 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white z-10"
          >
            <X className="w-5 h-5" />
          </button>
          {app.screenshots.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous screenshot"
                onClick={(e) => {
                  e.stopPropagation();
                  const idx = app.screenshots.indexOf(activeImage);
                  const prevIdx = idx <= 0 ? app.screenshots.length - 1 : idx - 1;
                  setActiveImage(app.screenshots[prevIdx]);
                }}
                className="absolute left-3 sm:left-6 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white z-10"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Next screenshot"
                onClick={(e) => {
                  e.stopPropagation();
                  const idx = app.screenshots.indexOf(activeImage);
                  const nextIdx = (idx + 1) % app.screenshots.length;
                  setActiveImage(app.screenshots[nextIdx]);
                }}
                className="absolute right-3 sm:right-6 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white z-10"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
          <div className="flex flex-col items-center gap-3 max-w-full" onClick={(e) => e.stopPropagation()}>
            <SmartImage
              src={activeImage}
              alt={app.name}
              variant="hero"
              className="max-h-[82vh] max-w-full rounded-2xl object-contain"
            />
            {app.screenshots.length > 1 && (
              <span className="text-xs font-mono-num text-white/75">
                {Math.max(1, app.screenshots.indexOf(activeImage) + 1)} / {app.screenshots.length}
              </span>
            )}
          </div>
        </div>
      )}

      {showQR && <QRCodeModal url={window.location.href} title={app.name} onClose={() => setShowQR(false)} />}
      <Footer />
    </div>
  );
};
