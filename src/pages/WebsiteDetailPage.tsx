import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import {
  ExternalLink,
  ArrowLeft,
  Calendar,
  Eye,
  CheckCircle2,
  Share2,
  QrCode,
  Heart,
  Maximize2,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Footer } from '../components/Footer';
import { QRCodeModal } from '../components/QRCodeModal';
import { SmartImage } from '../components/MediaFallback';
import { AdPlacement } from '../components/AdPlacement';
import { isSafeExternalUrl } from '../lib/firebase';

export const WebsiteDetailPage: React.FC = () => {
  const {
    websites,
    selectedWebsiteId,
    favorites,
    toggleFavorite,
    setCurrentPage,
    recordWebsiteVisit,
    addRecentlyViewed,
    showToast,
  } = useStore();

  const website = selectedWebsiteId ? websites.find((w) => w.id === selectedWebsiteId) : websites[0];
  const [showQR, setShowQR] = useState(false);
  const [activeImage, setActiveImage] = useState<string>('');
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (website) {
      addRecentlyViewed(website.id);
      setActiveImage(website.previewImage || website.screenshots[0] || '');
      setLightboxOpen(false);
    }
  }, [website?.id]);

  if (!website) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#07080D] flex items-center justify-center p-6 text-center">
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Website not found</h2>
          <button
            type="button"
            onClick={() => setCurrentPage('websites')}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold"
          >
            Back to Websites
          </button>
        </div>
      </div>
    );
  }

  const safeUrl = isSafeExternalUrl(website.liveUrl);
  const isLocalPreview = website.liveUrl.startsWith('/');
  const resolvedQrUrl = isLocalPreview ? `${window.location.origin}${website.liveUrl}` : website.liveUrl;
  const relatedWebsites = websites
    .filter((w) => w.status === 'Published' && w.id !== website.id)
    .slice(0, 4);

  const handleShare = () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      navigator.share({ title: website.name, text: website.shortDescription, url: shareUrl }).catch(() => {});
    } else {
      navigator.clipboard.writeText(shareUrl);
      showToast('Website link copied to clipboard.');
    }
  };

  const galleryImages = Array.from(
    new Set([website.previewImage, ...website.screenshots].filter((u): u is string => Boolean(u && u.trim())))
  );

  return (
    <div className="min-h-screen bg-white dark:bg-[#07080D] text-slate-900 dark:text-slate-100">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <button
          type="button"
          onClick={() => setCurrentPage('websites')}
          className="min-h-[42px] inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#0D1314] border border-slate-200 dark:border-white/[0.08] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Websites</span>
        </button>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8">
        <section className="bg-slate-50 dark:bg-[#0D1314] border border-slate-200 dark:border-emerald-500/20 rounded-3xl p-5 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            {website.logo && (
              <SmartImage
                src={website.logo}
                alt={`${website.name} logo`}
                variant="website"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover shrink-0 border border-slate-200 dark:border-white/10"
              />
            )}
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                <span>{website.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5" /> {website.visitsCount.toLocaleString()} visits
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                {website.name}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">{website.tagline}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            {safeUrl ? (
              <a
                href={website.liveUrl}
                target={isLocalPreview ? undefined : '_blank'}
                rel={isLocalPreview ? undefined : 'noopener noreferrer'}
                onClick={() => recordWebsiteVisit(website.id, website.name)}
                className="flex-1 md:flex-initial min-h-[48px] px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
              >
                <span>Visit Website</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            ) : null}

            <button
              type="button"
              onClick={() => toggleFavorite(website.id)}
              aria-label="Save website"
              className={`min-h-[48px] min-w-[48px] flex items-center justify-center rounded-2xl border transition-colors ${
                favorites.includes(website.id)
                  ? 'bg-rose-500/15 border-rose-500/40 text-rose-500'
                  : 'bg-white dark:bg-[#12191A] border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300'
              }`}
            >
              <Heart className={`w-4 h-4 ${favorites.includes(website.id) ? 'fill-rose-500' : ''}`} />
            </button>

            <button
              type="button"
              onClick={handleShare}
              aria-label="Share website"
              className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-2xl bg-white dark:bg-[#12191A] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowQR(true)}
              aria-label="Show QR code"
              className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-2xl bg-white dark:bg-[#12191A] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300"
            >
              <QrCode className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Preview Stage */}
        <section className="bg-slate-50 dark:bg-[#0D1314] border border-slate-200 dark:border-white/[0.08] rounded-3xl p-4 sm:p-6 space-y-4">
          <div className="relative rounded-2xl overflow-hidden bg-[#07080D] h-56 sm:h-96 flex items-center justify-center group">
            <SmartImage
              src={activeImage || website.previewImage}
              alt={website.name}
              variant="website"
              className="w-full h-full object-cover"
            />
            {galleryImages.length > 0 && (
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label="Expand preview"
                className="absolute bottom-3 right-3 p-2.5 rounded-xl bg-black/60 hover:bg-black/80 text-white backdrop-blur-md transition-colors"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            )}
          </div>
          {galleryImages.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-none">
              {galleryImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImage(img)}
                  className={`w-28 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                    (activeImage || website.previewImage) === img
                      ? 'border-emerald-500'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <SmartImage src={img} alt={`Preview ${idx + 1}`} variant="website" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </section>

        <AdPlacement placement="website_detail" />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <section className="bg-slate-50 dark:bg-[#0D1314] border border-slate-200 dark:border-white/[0.08] rounded-3xl p-6 sm:p-8 space-y-3">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">About this project</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {website.fullDescription}
              </p>
            </section>

            {website.features.length > 0 && (
              <section className="bg-slate-50 dark:bg-[#0D1314] border border-slate-200 dark:border-white/[0.08] rounded-3xl p-6 sm:p-8 space-y-4">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Highlights</h2>
                <ul className="space-y-2.5">
                  {website.features.map((feat, idx) => (
                    <li key={idx} className="flex items-center gap-2.5 text-sm text-slate-600 dark:text-slate-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <aside className="space-y-6">
            <div className="bg-slate-50 dark:bg-[#0D1314] border border-slate-200 dark:border-white/[0.08] rounded-3xl p-6 space-y-3">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">Timeline</h3>
              <dl className="divide-y divide-slate-200 dark:divide-white/[0.06] text-xs">
                <div className="py-2.5 flex items-center justify-between">
                  <dt className="text-slate-500 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-emerald-500" /> Published
                  </dt>
                  <dd className="font-mono-num font-semibold text-slate-900 dark:text-white">{website.publishedDate}</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <dt className="text-slate-500 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-emerald-500" /> Updated
                  </dt>
                  <dd className="font-mono-num font-semibold text-slate-900 dark:text-white">{website.updatedDate}</dd>
                </div>
              </dl>
            </div>

            {website.technologies.length > 0 && (
              <div className="bg-slate-50 dark:bg-[#0D1314] border border-slate-200 dark:border-white/[0.08] rounded-3xl p-6 space-y-3">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">Stack</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {website.technologies.join(' · ')}
                </p>
              </div>
            )}
          </aside>
        </div>

        {relatedWebsites.length > 0 && (
          <section className="space-y-4 pt-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">More Websites</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              {relatedWebsites.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => setCurrentPage('website-detail', rel.id)}
                  className="text-left p-3 sm:p-4 rounded-2xl bg-slate-50 dark:bg-[#0D1314] border border-slate-200 dark:border-white/[0.08] hover:border-emerald-500/40 space-y-2 transition-colors min-w-0"
                >
                  <SmartImage src={rel.previewImage} alt={rel.name} variant="website" className="w-full h-20 sm:h-24 rounded-xl object-cover" />
                  <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">{rel.name}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{rel.category}</div>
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
          {galleryImages.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous preview"
                onClick={(e) => {
                  e.stopPropagation();
                  const current = activeImage || website.previewImage;
                  const idx = galleryImages.indexOf(current);
                  const prevIdx = idx <= 0 ? galleryImages.length - 1 : idx - 1;
                  setActiveImage(galleryImages[prevIdx]);
                }}
                className="absolute left-3 sm:left-6 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white z-10"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Next preview"
                onClick={(e) => {
                  e.stopPropagation();
                  const current = activeImage || website.previewImage;
                  const idx = galleryImages.indexOf(current);
                  const nextIdx = (idx + 1) % galleryImages.length;
                  setActiveImage(galleryImages[nextIdx]);
                }}
                className="absolute right-3 sm:right-6 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white z-10"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
          <div className="flex flex-col items-center gap-3 max-w-full" onClick={(e) => e.stopPropagation()}>
            <SmartImage
              src={activeImage || website.previewImage}
              alt={website.name}
              variant="website"
              className="max-h-[82vh] max-w-full rounded-2xl object-contain"
            />
            {galleryImages.length > 1 && (
              <span className="text-xs font-mono-num text-white/75">
                {Math.max(1, galleryImages.indexOf(activeImage || website.previewImage) + 1)} / {galleryImages.length}
              </span>
            )}
          </div>
        </div>
      )}

      {showQR && safeUrl && (
        <QRCodeModal url={resolvedQrUrl} title={website.name} onClose={() => setShowQR(false)} />
      )}
      <Footer />
    </div>
  );
};
