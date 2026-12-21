import React, { useState } from 'react';
import { Footer } from '../components/Footer';
import { Send, CheckCircle2, AlertCircle, Mail, Copy, Check } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const ContactPage: React.FC = () => {
  const { submitContactMessage, siteSettings, showToast } = useStore();
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', message: '' });

  const supportEmail = siteSettings.contactEmail || 'support@xstore.app';

  const handleCopyEmail = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(supportEmail)
        .then(() => {
          setCopiedEmail(true);
          showToast('Support email copied.');
          window.setTimeout(() => setCopiedEmail(false), 2000);
        })
        .catch(() => {});
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.name.trim().length < 2 || form.message.trim().length < 5) {
      setError('Please enter your name and a message of at least 5 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await submitContactMessage(form.name, form.email, form.message);
      setSent(true);
      setForm({ name: '', email: '', message: '' });
    } catch {
      setError('Unable to send message right now. Please try again shortly.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#07080D] text-slate-900 dark:text-slate-100">
      <section className="border-b border-slate-200 dark:border-white/[0.06] py-10 sm:py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-semibold text-violet-600 dark:text-violet-400 block">Support</span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
            Contact Us
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Have feedback, bug reports, or questions about an application? Send a message below.
          </p>
        </div>
      </section>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-5">
        <div className="bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-violet-600/15 text-violet-500 flex items-center justify-center shrink-0">
              <Mail className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Direct Support Email</div>
              <a
                href={`mailto:${supportEmail}`}
                className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white hover:text-violet-500 truncate block"
              >
                {supportEmail}
              </a>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopyEmail}
            className="min-h-[38px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#07080D] border border-slate-200 dark:border-white/[0.08] text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-violet-500/40 flex items-center justify-center gap-1.5 shrink-0 transition-colors"
          >
            {copiedEmail ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedEmail ? 'Copied' : 'Copy Email'}</span>
          </button>
        </div>

        {sent ? (
          <div className="bg-slate-50 dark:bg-[#0E111B] border border-emerald-500/40 rounded-3xl p-8 sm:p-10 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Message Sent</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Thank you for reaching out. Your message has been received.
            </p>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="min-h-[44px] px-6 py-2.5 bg-violet-600 text-white rounded-xl text-sm font-semibold"
            >
              Send Another Message
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="bg-slate-50 dark:bg-[#0E111B] border border-slate-200 dark:border-white/[0.08] rounded-3xl p-6 sm:p-8 space-y-5"
          >
            {error && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Your Name</label>
              <input
                type="text"
                required
                maxLength={100}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Alex Rivera"
                className="w-full min-h-[46px] px-4 py-2.5 bg-white dark:bg-[#07080D] border border-slate-200 dark:border-white/[0.08] rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Email Address</label>
              <input
                type="email"
                required
                maxLength={200}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full min-h-[46px] px-4 py-2.5 bg-white dark:bg-[#07080D] border border-slate-200 dark:border-white/[0.08] rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Message</label>
              <textarea
                rows={5}
                required
                maxLength={2000}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Write your question or feedback..."
                className="w-full px-4 py-3 bg-white dark:bg-[#07080D] border border-slate-200 dark:border-white/[0.08] rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] py-3 bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white font-semibold rounded-2xl transition-colors flex items-center justify-center gap-2 text-sm"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Sending...' : 'Send Message'}</span>
            </button>
          </form>
        )}
      </div>

      <Footer />
    </div>
  );
};
