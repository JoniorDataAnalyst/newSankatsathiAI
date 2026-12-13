import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Copy, Download, Link2, MessageCircle, Printer, Share2 } from 'lucide-react';
import { t } from '../i18n/translations';
import { downloadReportFile } from '../services/apiClient';
import { buildSmsHref, safeExternalUrl } from '../utils/safeUrl';

export default function SitRepShareCard({ report, uiLang, readOnly = false }) {
  const [shareTab, setShareTab] = useState('en');
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [exportErr, setExportErr] = useState('');

  const copyTimerRef = useRef(null);
  const linkTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (linkTimerRef.current) clearTimeout(linkTimerRef.current);
    };
  }, []);

  const a = report.analysis;
  const shareText =
    shareTab === 'hi'
      ? a.dispatch_summary_hi
      : shareTab === 'both'
      ? `${a.dispatch_summary_en}\n\n[हिंदी]\n${a.dispatch_summary_hi}`
      : a.dispatch_summary_en;

  const smsLoc = (
    report.inputSummary?.locationHint ||
    (a.extracted_entities?.location_clues || [])[0] ||
    'Loc pending'
  ).slice(0, 48);
  const smsHref = buildSmsHref(
    `SOS ${a.urgency_level}: ${a.category.toUpperCase()} near ${smsLoc}. ${(a.incident_title || '').slice(0, 65)}`
  );

  const responderShareUrl =
    report.shareToken && typeof window !== 'undefined'
      ? safeExternalUrl(`${window.location.origin}/?share=${encodeURIComponent(report.shareToken)}`)
      : null;

  const whatsappHref = safeExternalUrl(`https://wa.me/?text=${encodeURIComponent(shareText)}`);

  async function handleCopy() {
    setExportErr('');
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      setExportErr('Clipboard permission denied in this browser.');
    }
  }

  async function handleCopyShareLink() {
    if (!responderShareUrl) return;
    setExportErr('');
    try {
      await navigator.clipboard.writeText(responderShareUrl);
      setLinkCopied(true);
      if (linkTimerRef.current) clearTimeout(linkTimerRef.current);
      linkTimerRef.current = setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      setExportErr('Could not copy responder share link.');
    }
  }

  async function handleNativeShare() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Emergency SitRep: ${a.incident_title}`,
          text: shareText,
          ...(responderShareUrl ? { url: responderShareUrl } : {}),
        });
      } catch {
        // User dismissed share sheet
      }
    } else {
      handleCopy();
    }
  }

  async function handleDownload(format) {
    setExportErr('');
    try {
      await downloadReportFile(report.id, format);
    } catch (err) {
      setExportErr(err?.message || 'Failed to download report.');
    }
  }

  return (
    <section
      aria-label="Shareable Situation Report"
      className="rounded-2xl border border-slate-200 bg-slate-900 p-4 text-white shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold">{t(uiLang, 'shareTitle')}</h3>
        <div
          className="no-print flex rounded-lg bg-slate-800 p-0.5 text-[11px] font-semibold"
          role="tablist"
          aria-label="SitRep Dispatch Language"
        >
          {[
            { id: 'en', label: 'English' },
            { id: 'hi', label: 'हिंदी' },
            { id: 'both', label: 'Both' },
          ].map((tb) => {
            const active = shareTab === tb.id;
            return (
              <button
                key={tb.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setShareTab(tb.id)}
                className={`rounded-md px-2.5 py-1 transition ${
                  active ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {tb.label}
              </button>
            );
          })}
        </div>
      </div>

      <pre className="mt-3 whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 font-sans text-xs leading-relaxed text-slate-200">
        {shareText}
      </pre>

      {exportErr && (
        <p role="alert" className="mt-2 text-xs font-semibold text-rose-300">
          {exportErr}
        </p>
      )}

      <div className="no-print mt-3 flex flex-wrap gap-2" aria-live="polite">
        <motion.button
          whileTap={{ scale: 0.96 }}
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-slate-900 hover:bg-slate-100"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {copied ? t(uiLang, 'copiedBtn') : t(uiLang, 'copyBtn')}
        </motion.button>

        {whatsappHref && (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-800"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            {t(uiLang, 'whatsappBtn')}
          </a>
        )}

        <a
          href={smsHref}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
          title="Works on weak 2G signal without mobile data"
        >
          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
          2G SMS SOS
        </a>

        {responderShareUrl && !readOnly && (
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-400/50 bg-indigo-600/30 px-3.5 py-2 text-xs font-bold text-indigo-100 hover:bg-indigo-600/50"
          >
            {linkCopied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            ) : (
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {linkCopied ? 'Case Link Copied!' : 'Responder Link'}
          </motion.button>
        )}

        <motion.button
          whileTap={{ scale: 0.96 }}
          type="button"
          onClick={handleNativeShare}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700"
        >
          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
          {t(uiLang, 'shareNativeBtn')}
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.96 }}
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700"
        >
          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          {t(uiLang, 'printBtn')}
        </motion.button>

        {!report.isOfflineDemo && !readOnly && (
          <>
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => handleDownload('markdown')}
              aria-label="Download Situation Report as Markdown (.md)"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              .MD
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => handleDownload('txt')}
              aria-label="Download Situation Report as Plain Text (.txt)"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              .TXT
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => handleDownload('json')}
              aria-label="Download Situation Report as JSON (.json)"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              .JSON
            </motion.button>
          </>
        )}
      </div>
    </section>
  );
}
