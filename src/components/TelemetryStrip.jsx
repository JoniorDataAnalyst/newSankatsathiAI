import React from 'react';
import { motion } from 'motion/react';
import { Activity, ShieldAlert, CheckSquare, Radio } from 'lucide-react';

export default function TelemetryStrip({ reports = [], currentReport, health, uiLang, onSelectActiveTab }) {
  const activeCount = reports.filter((r) => (r.status || 'active') === 'active').length;
  const dispatchedCount = reports.filter((r) => r.status === 'dispatched').length;
  const resolvedCount = reports.filter((r) => r.status === 'resolved').length;

  const urgencyScore = currentReport?.analysis?.urgency_score ?? null;
  const urgencyLevel = currentReport?.analysis?.urgency_level ?? 'STANDBY';

  const steps = currentReport?.analysis?.action_steps || [];
  const doneSteps = steps.filter((s) => s.completed).length;
  const totalSteps = steps.length;
  const completionPct = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;

  const urgencyBadgeCls =
    urgencyLevel === 'CRITICAL'
      ? 'bg-rose-100 text-rose-700'
      : urgencyLevel === 'HIGH'
      ? 'bg-amber-100 text-amber-800'
      : urgencyLevel === 'MEDIUM'
      ? 'bg-blue-100 text-blue-700'
      : urgencyLevel === 'LOW'
      ? 'bg-teal-100 text-teal-700'
      : 'bg-slate-100 text-slate-600';

  const cards = [
    {
      key: 'queue',
      onClick: () => onSelectActiveTab?.('history'),
      icon: Activity,
      iconBg: 'bg-blue-50 text-blue-600',
      label: uiLang === 'hi' ? 'सहेजी गई रिपोर्ट' : 'Incident Queue',
      value: reports.length,
      unit: uiLang === 'hi' ? 'कुल केस' : 'Saved',
      sub: `${activeCount} Active • ${dispatchedCount} Dispatched • ${resolvedCount} Done`,
      pulse: activeCount > 0,
    },
    {
      key: 'severity',
      icon: ShieldAlert,
      iconBg:
        urgencyLevel === 'CRITICAL'
          ? 'bg-rose-50 text-rose-600'
          : urgencyLevel === 'HIGH'
          ? 'bg-amber-50 text-amber-600'
          : 'bg-indigo-50 text-indigo-600',
      label: uiLang === 'hi' ? 'गंभीरता सूचकांक' : 'Active Severity',
      value: urgencyScore !== null ? urgencyScore : '--',
      unit: '/ 100',
      badge: urgencyLevel,
      badgeCls: urgencyBadgeCls,
      sub: currentReport
        ? currentReport.analysis?.category?.replace(/_/g, ' ').toUpperCase()
        : uiLang === 'hi'
        ? 'रिपोर्ट की प्रतीक्षा'
        : 'Awaiting intake report',
    },
    {
      key: 'checklist',
      icon: CheckSquare,
      iconBg: 'bg-teal-50 text-teal-600',
      label: uiLang === 'hi' ? 'कार्ययोजना प्रगति' : 'Action Readiness',
      value: totalSteps > 0 ? `${doneSteps}/${totalSteps}` : '0/0',
      unit: `${completionPct}%`,
      progress: completionPct,
      sub:
        totalSteps > 0
          ? uiLang === 'hi'
            ? 'चेकलिस्ट चरण पूर्ण'
            : 'Safety steps completed'
          : uiLang === 'hi'
          ? 'विश्लेषण के बाद सक्रिय'
          : 'Unlocks after triage',
    },
    {
      key: 'bridge',
      onClick: () => onSelectActiveTab?.('directory'),
      icon: Radio,
      iconBg: health?.geminiConfigured ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600',
      label: uiLang === 'hi' ? 'AI व हेल्पलाइन सेतु' : 'AI & Helpline Bridge',
      value: '15',
      unit: uiLang === 'hi' ? 'सत्यापित' : 'Verified Lines',
      sub: health?.geminiConfigured
        ? `${health?.model || 'gemini-2.5-flash'} • Online`
        : uiLang === 'hi'
        ? 'Demo + API Key तैयार'
        : 'Offline Demo + Key Ready',
      pulse: Boolean(health?.geminiConfigured),
    },
  ];

  return (
    <section
      aria-label="Dashboard Telemetry Overview"
      className="no-print mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4"
    >
      {cards.map((card, idx) => {
        const Icon = card.icon;
        const InteractiveTag = card.onClick ? motion.button : motion.div;
        return (
          <InteractiveTag
            key={card.key}
            type={card.onClick ? 'button' : undefined}
            onClick={card.onClick}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05, duration: 0.35, ease: 'easeOut' }}
            whileHover={{ y: -2 }}
            className={`min-w-0 rounded-2xl border border-slate-200/90 bg-white/95 p-3.5 text-left shadow-xs backdrop-blur-sm transition hover:border-blue-300/80 hover:shadow-md sm:p-4 ${
              card.onClick ? 'cursor-pointer' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {card.label}
              </span>
              <div className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${card.iconBg}`}>
                <Icon className="h-3.5 w-3.5" />
                {card.pulse && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                  </span>
                )}
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-baseline gap-1.5">
              <span className="font-mono-tech text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                {card.value}
              </span>
              <span className="text-[11px] font-semibold text-slate-400">{card.unit}</span>
              {card.badge && (
                <span className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-extrabold ${card.badgeCls}`}>
                  {card.badge}
                </span>
              )}
            </div>

            {typeof card.progress === 'number' ? (
              <div className="mt-2 space-y-1">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${card.progress}%` }}
                    transition={{ duration: 0.55, ease: 'easeOut' }}
                    className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-500"
                  />
                </div>
                <p className="truncate text-[10px] font-medium text-slate-500">{card.sub}</p>
              </div>
            ) : (
              <p className="mt-1.5 truncate text-[10px] font-medium text-slate-500 sm:text-[11px]">
                {card.sub}
              </p>
            )}
          </InteractiveTag>
        );
      })}
    </section>
  );
}
