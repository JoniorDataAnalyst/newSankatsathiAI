import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, KeyRound, Smartphone, CheckCircle2, ExternalLink, ShieldCheck } from 'lucide-react';
import { getStoredSessionApiKey, setStoredSessionApiKey } from '../services/apiClient';
import { safeExternalUrl } from '../utils/safeUrl';

export default function SettingsModal({ isOpen, onClose, health, onKeyUpdated }) {
  const [apiKey, setApiKey] = useState(() => getStoredSessionApiKey());
  const [showOverride, setShowOverride] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const modalRef = useRef(null);
  const closeBtnRef = useRef(null);
  const previousFocusRef = useRef(null);
  const saveTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement;
    closeBtnRef.current?.focus();

    const handleKeyDown = (ev) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        onClose();
        return;
      }
      if (ev.key === 'Tab' && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (ev.shiftKey && document.activeElement === first) {
          ev.preventDefault();
          last.focus();
        } else if (!ev.shiftKey && document.activeElement === last) {
          ev.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  const handleSave = (e) => {
    e.preventDefault();
    setStoredSessionApiKey(apiKey);
    setSavedNotice(true);
    onKeyUpdated?.();
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      setSavedNotice(false);
      onClose();
    }, 550);
  };

  const handleClear = () => {
    setApiKey('');
    setStoredSessionApiKey('');
    onKeyUpdated?.();
  };

  const lanUrls = (health?.urls || []).filter((u) => !u.includes('localhost'));
  const aiStudioHref = safeExternalUrl('https://aistudio.google.com/apikey');

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-modal-title"
        >
          <button
            type="button"
            aria-label="Close settings overlay"
            onClick={onClose}
            tabIndex={-1}
            className="absolute inset-0 cursor-default bg-transparent"
          />
          <motion.div
            ref={modalRef}
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 id="settings-modal-title" className="text-base font-bold text-slate-900">
                    Gemini API &amp; Mobile Access
                  </h2>
                  <p className="text-xs text-slate-600">
                    Model: <span className="font-mono-tech font-semibold">{health?.model || 'gemini-2.5-flash'}</span>
                  </p>
                </div>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                aria-label="Close settings"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5 p-5">
              <div
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-xs ${
                  health?.serverKeyConfigured
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-amber-200 bg-amber-50 text-amber-950'
                }`}
              >
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    {health?.serverKeyConfigured
                      ? 'Server Gemini AI is active for ALL visitors!'
                      : 'Backend .env GEMINI_API_KEY is not set yet.'}
                  </p>
                  <p className="mt-0.5 text-[11px] opacity-90">
                    {health?.serverKeyConfigured
                      ? 'Visitors do NOT need to enter any API key — all requests run safely through the backend.'
                      : 'Add GEMINI_API_KEY inside your server .env file so visitors never need a key, or paste a temporary key below for your own browser session.'}
                  </p>
                </div>
              </div>

              {!health?.serverKeyConfigured || showOverride ? (
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="gemini-key-input" className="text-xs font-bold text-slate-800">
                      Session Gemini API Key {health?.serverKeyConfigured ? '(Optional Override)' : ''}
                    </label>
                    {aiStudioHref && (
                      <a
                        href={aiStudioHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                      >
                        Get Free API Key <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  <input
                    id="gemini-key-input"
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="AIzaSy..."
                    autoComplete="off"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono-tech text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                  <p className="mt-1.5 text-[11px] text-slate-600">
                    Your key stays in browser session memory and is forwarded only to the backend for Gemini calls.
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowOverride(true)}
                  className="text-xs font-semibold text-blue-700 hover:underline"
                >
                  Optional: Use a different personal Gemini API key for this session
                </button>
              )}

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <Smartphone className="h-4 w-4 text-blue-600" aria-hidden="true" />
                  <span>Open on Mobile Phone (Same Wi-Fi)</span>
                </div>
                {lanUrls.length > 0 ? (
                  <div className="mt-2 space-y-1">
                    {lanUrls.map((url) => (
                      <code
                        key={url}
                        className="block rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono-tech text-xs font-semibold text-blue-700"
                      >
                        {url}
                      </code>
                    ))}
                    <p className="pt-1 text-[11px] text-slate-600">
                      Open this URL in your phone browser on the same Wi-Fi network. Audio upload &amp; camera photos work directly; live browser mic recording works on localhost or HTTPS.
                    </p>
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-slate-600">
                    Start the server with <code className="font-mono-tech">npm start</code> to view your local Wi-Fi phone URL.
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleClear}
                  className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Clear Session Key
                </button>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700"
                >
                  {savedNotice ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Saved!
                    </>
                  ) : (
                    'Save & Close'
                  )}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
