import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, KeyRound, Smartphone, CheckCircle2, ExternalLink, ShieldCheck } from 'lucide-react';
import { getStoredSessionApiKey, setStoredSessionApiKey } from '../services/apiClient';

export default function SettingsModal({ isOpen, onClose, health, onKeyUpdated }) {
  const [apiKey, setApiKey] = useState(() => getStoredSessionApiKey());
  const [showOverride, setShowOverride] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setStoredSessionApiKey(apiKey);
    setSavedNotice(true);
    onKeyUpdated?.();
    setTimeout(() => {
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
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
                  <KeyRound className="h-4 w-4" />
                </div>
                <div>
                  <h2 id="settings-modal-title" className="text-base font-bold text-slate-900">
                    Gemini API & Mobile Access
                  </h2>
                  <p className="text-xs text-slate-500">
                    Model: <span className="font-mono-tech font-semibold">{health?.model || 'gemini-2.5-flash'}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                aria-label="Close settings"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5 p-5">
              {/* Server env status */}
              <div
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-xs ${
                  health?.serverKeyConfigured
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-amber-200 bg-amber-50 text-amber-950'
                }`}
              >
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">
                    {health?.serverKeyConfigured
                      ? 'Server Gemini AI is active for ALL visitors!'
                      : 'Backend .env GEMINI_API_KEY is not set yet.'}
                  </p>
                  <p className="mt-0.5 text-[11px] opacity-85">
                    {health?.serverKeyConfigured
                      ? 'Visitors do NOT need to enter any API key — all requests run safely through the backend.'
                      : 'Add GEMINI_API_KEY inside your server .env file so visitors never need a key, or paste a temporary key below for your own browser session.'}
                  </p>
                </div>
              </div>

              {/* Session BYOK Input (shown automatically if server .env is not set, or on optional toggle) */}
              {(!health?.serverKeyConfigured || showOverride) ? (
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="gemini-key-input" className="text-xs font-bold text-slate-700">
                      Session Gemini API Key {health?.serverKeyConfigured ? '(Optional Override)' : ''}
                    </label>
                    <a
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                    >
                      Get Free API Key <ExternalLink className="h-3 w-3" />
                    </a>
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
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    Your key stays in browser session memory and is forwarded only to the backend for Gemini calls.
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowOverride(true)}
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  Optional: Use a different personal Gemini API key for this session
                </button>
              )}

              {/* Mobile Phone Access Box */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <Smartphone className="h-4 w-4 text-blue-600" />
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
                    <p className="pt-1 text-[11px] text-slate-500">
                      Tip: Open this URL in your phone browser on the same Wi-Fi network. Note: Browsers allow live microphone recording on <code>localhost</code> or HTTPS; on HTTP LAN IP you can still upload voice notes &amp; camera photos seamlessly!
                    </p>
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">
                    Start the server with <code className="font-mono-tech">npm start</code> to view your local Wi-Fi phone URL.
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleClear}
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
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
                      <CheckCircle2 className="h-4 w-4" /> Saved!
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
