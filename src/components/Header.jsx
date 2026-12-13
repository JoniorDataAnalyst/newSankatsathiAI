import React from 'react';
import { motion } from 'motion/react';
import {
  ShieldAlert,
  LayoutDashboard,
  Radio,
  History,
  PhoneCall,
  KeyRound,
  CheckCircle2,
  Languages,
} from 'lucide-react';
import { t } from '../i18n/translations';

export default function Header({
  activeTab,
  setActiveTab,
  uiLang,
  setUiLang,
  geminiConfigured,
  reportCount,
  onOpenSettings,
}) {
  const navItems = [
    { id: 'dashboard', label: t(uiLang, 'navDashboard'), mobileLabel: t(uiLang, 'navDashboard'), icon: LayoutDashboard },
    { id: 'triage', label: t(uiLang, 'navIntake'), mobileLabel: uiLang === 'hi' ? 'ट्रायाज' : 'Triage', icon: Radio },
    { id: 'history', label: t(uiLang, 'navHistory'), mobileLabel: t(uiLang, 'navHistory'), icon: History, badge: reportCount },
    { id: 'directory', label: t(uiLang, 'navDirectory'), mobileLabel: t(uiLang, 'navDirectory'), icon: PhoneCall },
  ];

  function handleTabKeyDown(e, index) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const delta = e.key === 'ArrowRight' ? 1 : -1;
    const nextIdx = (index + delta + navItems.length) % navItems.length;
    setActiveTab(navItems[nextIdx].id);
  }

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-800/80 bg-[#0B1324]/95 text-white shadow-lg backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={() => setActiveTab('dashboard')}
          aria-label={`${t(uiLang, 'brandName')} — Go to Dashboard`}
          className="flex items-center gap-3 rounded-xl text-left focus-visible:ring-2 focus-visible:ring-blue-400"
        >
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 via-rose-600 to-amber-500 shadow-md shadow-rose-950/50">
            <ShieldAlert className="h-5 w-5 text-white" aria-hidden="true" />
            <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-300 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-[#0B1324]" />
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-extrabold tracking-tight sm:text-lg">
                {t(uiLang, 'brandName')}
              </span>
              <span className="hidden rounded-full border border-blue-400/30 bg-blue-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-blue-200 sm:inline-block">
                Command Deck
              </span>
            </div>
            <p className="text-[11px] text-slate-300 sm:text-xs">{t(uiLang, 'brandTag')}</p>
          </div>
        </motion.button>

        {/* Desktop Nav */}
        <nav className="hidden md:block" aria-label="Primary sections">
          <div
            className="flex items-center gap-1 rounded-xl bg-slate-900/90 p-1 ring-1 ring-white/10"
            role="tablist"
            aria-label="Primary sections"
          >
            {navItems.map((item, idx) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(item.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`relative flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active ? 'text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-blue-600 shadow-sm"
                    />
                  )}
                  <Icon className="relative z-10 h-4 w-4" aria-hidden="true" />
                  <span className="relative z-10">{item.label}</span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active ? 'bg-white/20 text-white' : 'bg-slate-700 text-slate-200'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <div
            className="flex items-center rounded-lg bg-slate-900/90 p-0.5 ring-1 ring-white/10"
            role="group"
            aria-label="Interface Language"
          >
            <Languages className="ml-2 mr-1 hidden h-3.5 w-3.5 text-slate-300 sm:block" aria-hidden="true" />
            {[
              { id: 'en', label: 'EN' },
              { id: 'hi', label: 'हिंदी' },
              { id: 'both', label: 'Both' },
            ].map((opt) => {
              const active = uiLang === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setUiLang(opt.id)}
                  className={`relative min-h-[32px] rounded-md px-2 py-1 text-xs font-semibold transition-colors ${
                    active ? 'text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="lang-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      className="absolute inset-0 rounded-md bg-slate-700 shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>

          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={onOpenSettings}
            aria-label={geminiConfigured ? 'Gemini API live — Open settings' : 'Connect Gemini API Key — Open settings'}
            className={`flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              geminiConfigured
                ? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                : 'border border-amber-400/40 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
            }`}
          >
            {geminiConfigured ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            ) : (
              <KeyRound className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {geminiConfigured ? t(uiLang, 'geminiReady') : t(uiLang, 'geminiNeeded')}
            </span>
          </motion.button>
        </div>
      </div>

      {/* Mobile Bottom-of-Header Tabs */}
      <nav
        className="border-t border-slate-800/80 bg-slate-950/60 md:hidden"
        aria-label="Mobile sections"
      >
        <div className="grid grid-cols-4" role="tablist" aria-label="Mobile sections">
          {navItems.map((item, idx) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(item.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`relative flex min-h-[44px] items-center justify-center gap-1 px-1.5 py-2 text-[11px] font-semibold transition ${
                  active ? 'bg-blue-500/15 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-nav-underline"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500"
                  />
                )}
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.mobileLabel || item.label}</span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="rounded-full bg-slate-800 px-1 text-[9px] text-slate-200">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
