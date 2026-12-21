import React, { useState } from 'react';
import { X, QrCode, Download, Share2, Check } from 'lucide-react';

interface QRCodeModalProps {
  url: string;
  title: string;
  onClose: () => void;
}

export const QRCodeModal: React.FC<QRCodeModalProps> = ({ url, title, onClose }) => {
  const [copied, setCopied] = useState(false);
  const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(url)}&color=07080d&bgcolor=ffffff`;

  const handleCopyLink = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2000);
        })
        .catch(() => {});
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm p-6 bg-white dark:bg-[#10131E] border border-slate-200 dark:border-white/10 rounded-3xl shadow-2xl text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-full bg-slate-100 dark:bg-white/[0.05]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-11 h-11 mx-auto mb-3 bg-violet-600/15 text-violet-500 rounded-xl flex items-center justify-center">
          <QrCode className="w-5 h-5" />
        </div>

        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">Scan QR Code</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 truncate">{title}</p>

        <div className="p-3 bg-white rounded-2xl inline-block mb-5 border border-slate-200">
          <img src={qrApiUrl} alt={`QR code for ${title}`} className="w-44 h-44 mx-auto object-contain" />
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleCopyLink}
            className="w-full min-h-[44px] px-4 bg-violet-600 hover:bg-violet-500 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 text-xs"
          >
            {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
            <span>{copied ? 'Link Copied!' : 'Copy Direct Link'}</span>
          </button>

          <a
            href={qrApiUrl}
            download="xstore-qr.png"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[44px] px-4 bg-slate-100 dark:bg-white/[0.05] text-slate-700 dark:text-slate-300 font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 text-xs border border-slate-200 dark:border-white/[0.08]"
          >
            <Download className="w-4 h-4" />
            <span>Download QR Image</span>
          </a>
        </div>
      </div>
    </div>
  );
};
