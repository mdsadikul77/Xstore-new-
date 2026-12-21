import React from 'react';
import { useStore } from '../context/StoreContext';
import { Github, Twitter, Disc as Discord, Send } from 'lucide-react';
import { AdPlacement } from './AdPlacement';
import { isSafeExternalUrl } from '../lib/firebase';
import { SmartImage } from './MediaFallback';

export const Footer: React.FC = () => {
  const { setCurrentPage, siteSettings } = useStore();
  const [logoLoadFailed, setLogoLoadFailed] = React.useState(false);
  const copyrightTapRef = React.useRef(0);
  const copyrightTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    setLogoLoadFailed(false);
  }, [siteSettings.logoUrl]);

  const handleCopyrightTap = () => {
    copyrightTapRef.current += 1;
    if (copyrightTimerRef.current) window.clearTimeout(copyrightTimerRef.current);
    if (copyrightTapRef.current >= 5) {
      copyrightTapRef.current = 0;
      setCurrentPage('admin-console');
      return;
    }
    copyrightTimerRef.current = window.setTimeout(() => {
      copyrightTapRef.current = 0;
    }, 2200);
  };

  const socialItems = [
    { href: siteSettings.socialLinks.github, label: 'GitHub', icon: Github },
    { href: siteSettings.socialLinks.twitter, label: 'Twitter', icon: Twitter },
    { href: siteSettings.socialLinks.discord, label: 'Discord', icon: Discord },
    { href: siteSettings.socialLinks.telegram, label: 'Telegram', icon: Send },
  ].filter((s) => isSafeExternalUrl(s.href));

  return (
    <>
      <AdPlacement placement="footer" />
      <footer className="bg-slate-50 dark:bg-[#07080D] border-t border-slate-200 dark:border-white/[0.07] text-slate-600 dark:text-slate-400 pt-12 pb-24 md:pb-12 px-4 sm:px-6 lg:px-8 mt-16">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-10 mb-10">
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setCurrentPage('home')}
              className="flex items-center gap-2.5 text-left"
            >
              {siteSettings.logoUrl && !logoLoadFailed && (
                <SmartImage
                  src={siteSettings.logoUrl}
                  alt={siteSettings.storeName || 'X-STORE'}
                  variant="app"
                  className="w-7 h-7 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-white/10"
                  onLoadStatus={(status) => {
                    if (status === 'error') setLogoLoadFailed(true);
                  }}
                />
              )}
              <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                {siteSettings.storeName || 'X-STORE'}
              </span>
            </button>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm leading-relaxed">
              {siteSettings.tagline} Curated Android applications and browser-native web tools built for clarity, speed, and everyday trust.
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              {socialItems.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.label}
                    className="w-10 h-10 rounded-xl bg-white dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.08] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-violet-500 dark:hover:text-white transition-colors"
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                );
              })}
            </div>
          </div>

          <div>
            <h4 className="text-slate-900 dark:text-white font-semibold mb-4 text-sm">Marketplace</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button type="button" onClick={() => setCurrentPage('apps')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  Android Apps
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setCurrentPage('websites')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  Websites & Tools
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setCurrentPage('categories')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  Categories
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setCurrentPage('updates')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  Release Updates
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-slate-900 dark:text-white font-semibold mb-4 text-sm">Information</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button type="button" onClick={() => setCurrentPage('about')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  About X-STORE
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setCurrentPage('contact')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  Contact
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setCurrentPage('privacy')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setCurrentPage('terms')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  Terms of Service
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setCurrentPage('disclaimer')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  APK Safety Disclaimer
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-8 border-t border-slate-200 dark:border-white/[0.07] flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p onClick={handleCopyrightTap} className="select-none cursor-default">
            © {new Date().getFullYear()} {siteSettings.storeName || 'X-STORE'}. All rights reserved.
          </p>
          <p>Verified direct releases for Android and Web</p>
        </div>
      </footer>
    </>
  );
};
