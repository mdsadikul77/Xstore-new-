import React, { useState, useMemo } from 'react';
import { Link2, CheckCircle2, AlertCircle, Plus, X, Image as ImageIcon, Loader2 } from 'lucide-react';
import { normalizeImageUrl, type ImageLinkSource } from '../lib/firebase';
import { SmartImage } from './MediaFallback';
import type { MediaItem } from '../types';

function sourceLabel(source: ImageLinkSource): string {
  switch (source) {
    case 'google_drive':
      return 'Google Drive Link Ready';
    case 'dropbox':
      return 'Dropbox Direct Image Ready';
    case 'github':
      return 'GitHub Raw Image Ready';
    case 'external':
      return 'External Image Link';
    case 'local':
      return 'Local Asset Path';
    default:
      return 'Invalid URL';
  }
}

interface ImageLinkFieldProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  variant?: 'app' | 'website';
  accent?: 'violet' | 'emerald' | 'gold';
  hint?: string;
  mediaLibrary?: MediaItem[];
}

export const ImageLinkField: React.FC<ImageLinkFieldProps> = ({
  label,
  value,
  onChange,
  placeholder = 'Paste Google Drive, Dropbox, Imgur, or direct image link...',
  variant = 'app',
  accent = 'violet',
  hint = 'Only image links are saved (zero server storage). For Google Drive: set file access to "Anyone with the link → Viewer".',
  mediaLibrary = [],
}) => {
  const [loadStatus, setLoadStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const [showPicker, setShowPicker] = useState(false);

  const normalized = useMemo(() => normalizeImageUrl(value), [value]);
  const imageItems = mediaLibrary.filter((m) => m.type === 'image');

  const borderFocus =
    accent === 'emerald'
      ? 'focus:border-emerald-500'
      : accent === 'gold'
      ? 'focus:border-[#D4B59E]'
      : 'focus:border-violet-500';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-medium text-slate-300">{label}</label>
        {imageItems.length > 0 && (
          <button
            type="button"
            onClick={() => setShowPicker((p) => !p)}
            className="text-[11px] font-medium text-[#D4B59E] hover:text-white transition-colors"
          >
            {showPicker ? 'Close Library' : 'Pick from Media Links'}
          </button>
        )}
      </div>

      <div className="flex items-start gap-3">
        <div
          className={`shrink-0 rounded-xl overflow-hidden border border-white/10 bg-[#07080C] relative ${
            variant === 'app' ? 'w-14 h-14' : 'w-20 h-14'
          }`}
        >
          {value.trim() && normalized.valid ? (
            <SmartImage
              src={value}
              alt={label}
              variant={variant}
              className="w-full h-full object-cover"
              onLoadStatus={setLoadStatus}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-500">
              <ImageIcon className="w-5 h-5 opacity-60" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="relative">
            <Link2 className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              className={`w-full pl-9 pr-8 py-2.5 bg-[#07080C] border border-white/10 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none ${borderFocus}`}
            />
            {value && (
              <button
                type="button"
                onClick={() => onChange('')}
                aria-label="Clear image URL"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {value.trim() ? (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
              {!normalized.valid ? (
                <span className="text-rose-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  Enter a valid https:// Google Drive or image link.
                </span>
              ) : (
                <>
                  <span className="text-emerald-400 flex items-center gap-1 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    {sourceLabel(normalized.source)}
                  </span>
                  {loadStatus === 'loading' && (
                    <span className="text-slate-400 flex items-center gap-1">
                      <Loader2 className="w-3 h-3 animate-spin" /> Loading preview...
                    </span>
                  )}
                  {loadStatus === 'error' && (
                    <span className="text-amber-400">
                      Preview blocked — check if link is public / direct image.
                    </span>
                  )}
                </>
              )}
            </div>
          ) : (
            <p className="text-[11px] text-slate-500 leading-relaxed">{hint}</p>
          )}
        </div>
      </div>

      {showPicker && imageItems.length > 0 && (
        <div className="p-3 rounded-xl bg-[#07080C] border border-white/10 grid grid-cols-3 sm:grid-cols-5 gap-2 max-h-48 overflow-y-auto">
          {imageItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onChange(item.url);
                setShowPicker(false);
              }}
              className="group rounded-lg overflow-hidden border border-white/10 hover:border-[#D4B59E] text-left transition-colors"
              title={item.name}
            >
              <SmartImage src={item.url} alt={item.name} variant={variant} className="w-full h-14 object-cover" />
              <div className="px-1.5 py-1 text-[10px] text-slate-300 truncate bg-[#101219]">{item.name}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

interface ScreenshotsLinkFieldProps {
  label: string;
  valueText: string;
  onChangeText: (nextText: string) => void;
  variant?: 'app' | 'website';
}

export const ScreenshotsLinkField: React.FC<ScreenshotsLinkFieldProps> = ({
  label,
  valueText,
  onChangeText,
  variant = 'app',
}) => {
  const [singleLink, setSingleLink] = useState('');

  const urls = valueText
    .split(/\n|,/)
    .map((s) => s.trim())
    .filter(Boolean);

  const handleAddSingle = () => {
    const trimmed = singleLink.trim();
    if (!trimmed) return;
    const next = [...urls, trimmed];
    onChangeText(next.join('\n'));
    setSingleLink('');
  };

  const handleRemove = (idx: number) => {
    const next = urls.filter((_, i) => i !== idx);
    onChangeText(next.join('\n'));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <label className="block text-xs font-medium text-slate-300">
          {label} ({urls.length})
        </label>
        <span className="text-[11px] text-slate-500">
          Google Drive, Dropbox, GitHub & third-party image links supported
        </span>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={singleLink}
          onChange={(e) => setSingleLink(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddSingle();
            }
          }}
          placeholder="Paste a Google Drive or image link and click + Add..."
          className="flex-1 px-3.5 py-2.5 bg-[#07080C] border border-white/10 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500"
        />
        <button
          type="button"
          onClick={handleAddSingle}
          className="px-4 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </div>

      <textarea
        rows={2}
        value={valueText}
        onChange={(e) => onChangeText(e.target.value)}
        placeholder="Or paste multiple image links here (one URL per line)..."
        className="w-full px-3.5 py-2.5 bg-[#07080C] border border-white/10 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-violet-500"
      />

      {urls.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
          {urls.map((url, idx) => {
            const norm = normalizeImageUrl(url);
            return (
              <div
                key={`${url}-${idx}`}
                className="relative rounded-xl overflow-hidden border border-white/10 bg-[#07080C] group"
              >
                <SmartImage
                  src={url}
                  alt={`Screenshot ${idx + 1}`}
                  variant={variant}
                  className="w-full h-20 object-cover"
                />
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  aria-label="Remove screenshot"
                  className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/75 hover:bg-rose-600 text-white flex items-center justify-center transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
                <div className="px-1.5 py-1 text-[10px] truncate bg-[#101219] text-slate-300">
                  {norm.source === 'google_drive'
                    ? 'Drive'
                    : norm.source === 'dropbox'
                    ? 'Dropbox'
                    : norm.source === 'github'
                    ? 'GitHub'
                    : norm.valid
                    ? 'Link'
                    : 'Invalid'}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
