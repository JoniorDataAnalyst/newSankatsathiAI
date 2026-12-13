import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Trash2, ArrowUpRight, Clock, AlertTriangle, CheckCircle2, FileText, BarChart3 } from 'lucide-react';

const URGENCY_STYLES = {
  CRITICAL: 'bg-rose-100 text-rose-800 ring-rose-300',
  HIGH: 'bg-amber-100 text-amber-800 ring-amber-300',
  MEDIUM: 'bg-blue-100 text-blue-800 ring-blue-300',
  LOW: 'bg-teal-100 text-teal-800 ring-teal-300',
};

export default function ReportsHistory({ reports, uiLang, onSelectReport, onDeleteReport }) {
  if (!reports.length) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto max-w-3xl rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-xs"
      >
        <FileText className="mx-auto h-10 w-10 text-slate-300" />
        <h2 className="mt-3 text-base font-bold text-slate-800">
          {uiLang === 'hi' ? 'अभी कोई सहेजी गई रिपोर्ट नहीं है' : 'No Saved Crisis Reports Yet'}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {uiLang === 'hi'
            ? 'रिपोर्ट और विश्लेषण टैब में कोई स्थिति सबमिट करने पर वह यहाँ दिखाई देगी।'
            : 'Analyze an emergency situation in the Triage Studio to generate and save structured reports.'}
        </p>
      </motion.div>
    );
  }

  const categoryCounts = reports.reduce((acc, rep) => {
    const cat = rep.analysis?.category || 'other';
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {});
  const maxCatCount = Math.max(1, ...Object.values(categoryCounts));

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Analytics Breakdown Card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-blue-600" />
            <h1 className="text-base font-extrabold text-slate-900 sm:text-lg">
              {uiLang === 'hi' ? 'सहेजी गई स्थिति रिपोर्ट एवं विश्लेषण' : 'Saved Situation Reports & Incident Breakdown'}
            </h1>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
            {reports.length} {reports.length === 1 ? 'Report' : 'Reports'}
          </span>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(categoryCounts).map(([cat, count]) => (
            <div key={cat} className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-slate-600">
                <span>{cat.replace(/_/g, ' ')}</span>
                <span className="font-mono-tech text-slate-900">{count}</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.round((count / maxCatCount) * 100)}%` }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                  className="h-full rounded-full bg-blue-600"
                />
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      <div className="grid gap-3">
        <AnimatePresence>
          {reports.map((rep, idx) => {
            const a = rep.analysis || {};
            const doneSteps = (a.action_steps || []).filter((s) => s.completed).length;
            const totalSteps = (a.action_steps || []).length;
            return (
              <motion.div
                key={rep.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ delay: idx * 0.04, duration: 0.28 }}
                whileHover={{ y: -2 }}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-300 hover:shadow-md sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-tech rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                      {rep.id}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ring-1 ${
                        URGENCY_STYLES[a.urgency_level] || URGENCY_STYLES.MEDIUM
                      }`}
                    >
                      {a.urgency_level} • {a.urgency_score}/100
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-slate-700">
                      {rep.status === 'resolved' ? (
                        <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <AlertTriangle className="h-3 w-3 text-amber-600" />
                      )}
                      {rep.status || 'active'}
                    </span>
                  </div>

                  <h3 className="truncate text-sm font-bold text-slate-900">
                    {uiLang === 'hi' ? a.incident_title_hi || a.incident_title : a.incident_title}
                  </h3>
                  <p className="line-clamp-2 text-xs text-slate-600">
                    {uiLang === 'hi' ? a.executive_summary_hi || a.executive_summary : a.executive_summary}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {new Date(rep.createdAt).toLocaleString()}
                    </span>
                    <span>
                      Checklist: {doneSteps}/{totalSteps} done
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => onSelectReport(rep)}
                    className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 sm:flex-none"
                  >
                    Open <ArrowUpRight className="h-4 w-4" />
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    onClick={() => onDeleteReport(rep.id)}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    aria-label={`Delete report ${rep.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </motion.button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
