import React, { useState, useEffect, useMemo } from 'react';
import { Smartphone, Globe, Layers } from 'lucide-react';
import { normalizeImageUrl } from '../lib/firebase';

interface SmartImageProps {
  src?: string;
  alt: string;
  className?: string;
  variant?: 'app' | 'website' | 'hero';
  onLoadStatus?: (status: 'loading' | 'loaded' | 'error') => void;
}

export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  alt,
  className = '',
  variant = 'app',
  onLoadStatus,
}) => {
  const normalized = useMemo(() => normalizeImageUrl(src), [src]);
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setCandidateIdx(0);
    setFailed(!normalized.valid || normalized.candidates.length === 0);
    if (!normalized.valid || normalized.candidates.length === 0) {
      onLoadStatus?.('error');
    } else {
      onLoadStatus?.('loading');
    }
  }, [src, normalized.valid]);

  const currentSrc = normalized.candidates[candidateIdx];

  if (!currentSrc || failed) {
    const isWeb = variant === 'website';
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center select-none overflow-hidden ${
          isWeb
            ? 'bg-gradient-to-br from-emerald-950/90 via-[#0E1815] to-[#0A0D14] text-emerald-400'
            : 'bg-gradient-to-br from-violet-950/90 via-[#12101F] to-[#0A0D14] text-violet-400'
        } ${className}`}
      >
        {isWeb ? (
          <Globe className="w-7 h-7 opacity-80" />
        ) : variant === 'hero' ? (
          <Layers className="w-10 h-10 opacity-80" />
        ) : (
          <Smartphone className="w-7 h-7 opacity-80" />
        )}
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onLoad={() => onLoadStatus?.('loaded')}
      onError={() => {
        if (candidateIdx + 1 < normalized.candidates.length) {
          setCandidateIdx((prev) => prev + 1);
        } else {
          setFailed(true);
          onLoadStatus?.('error');
        }
      }}
      className={className}
    />
  );
};
