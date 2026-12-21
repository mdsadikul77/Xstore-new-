import React from 'react';
import { useStore } from '../context/StoreContext';
import { Advertisement } from '../types';
import { isSafeExternalUrl } from '../lib/firebase';
import { ExternalLink } from 'lucide-react';
import { SmartImage } from './MediaFallback';

interface AdPlacementProps {
  placement: Advertisement['placement'];
}

export const AdPlacement: React.FC<AdPlacementProps> = ({ placement }) => {
  const { advertisements, recordAdClick } = useStore();
  const today = new Date().toISOString().split('T')[0];

  const activeAds = advertisements
    .filter((ad) => {
      if (!ad.enabled || ad.placement !== placement) return false;
      if (ad.startDate && ad.startDate > today) return false;
      if (ad.endDate && ad.endDate < today) return false;
      return isSafeExternalUrl(ad.destinationUrl);
    })
    .sort((a, b) => a.priority - b.priority);

  if (activeAds.length === 0) return null;

  const ad = activeAds[0];
  const label = ad.ctaLabel?.trim() || 'Featured Partner';

  return (
    <section aria-label="Sponsored placement" className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 my-6">
      <a
        href={ad.destinationUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => recordAdClick(ad.id)}
        className="group block rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0E1018] hover:border-violet-500/40 transition-colors"
      >
        {ad.bannerImage ? (
          <div className="relative h-28 sm:h-36 w-full overflow-hidden">
            <SmartImage
              src={ad.bannerImage}
              alt={ad.title}
              variant="website"
              className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent flex items-end justify-between p-4">
              <div className="min-w-0 pr-3">
                <span className="text-[11px] font-medium text-slate-300 block">{label}</span>
                <span className="text-sm sm:text-base font-semibold text-white truncate block">{ad.title}</span>
              </div>
              <ExternalLink className="w-4 h-4 text-white/80 shrink-0" />
            </div>
          </div>
        ) : (
          <div className="p-4 flex items-center justify-between gap-4">
            <div className="min-w-0 pr-3">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block">{label}</span>
              <span className="text-sm font-semibold text-slate-900 dark:text-white truncate block">{ad.title}</span>
            </div>
            <ExternalLink className="w-4 h-4 text-violet-500 shrink-0" />
          </div>
        )}
      </a>
    </section>
  );
};
