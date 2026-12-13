import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Mic, Image as ImageIcon, FileText, Sparkles, ShieldCheck, CheckCircle2, PhoneCall } from 'lucide-react';

export function UrgencyGaugeRing({ score = 0, level = 'MEDIUM', size = 72 }) {
  const strokeWidth = 6;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));

  const colorMap = {
    CRITICAL: { stroke: '#E11D48', track: '#FFE4E6', text: 'text-rose-700' },
    HIGH: { stroke: '#D97706', track: '#FEF3C7', text: 'text-amber-700' },
    MEDIUM: { stroke: '#2563EB', track: '#DBEAFE', text: 'text-blue-700' },
    LOW: { stroke: '#0D9488', track: '#CCFBF1', text: 'text-teal-700' },
  };
  const palette = colorMap[level] || colorMap.MEDIUM;

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      aria-label={`Urgency score ${clamped} out of 100 (${level})`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={palette.track}
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={palette.stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference - (clamped / 100) * circumference }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`font-mono-tech text-sm font-extrabold leading-none ${palette.text}`}>
          {clamped}
        </span>
        <span className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-600">
          /100
        </span>
      </div>
    </div>
  );
}

export function MiniSignalWave({ color = '#3B82F6' }) {
  const heights = [35, 75, 50, 95, 60, 85, 40];
  return (
    <div className="inline-flex h-5 items-end gap-0.5" aria-hidden="true">
      {heights.map((h, i) => (
        <motion.span
          key={i}
          animate={{ height: [`${Math.max(20, h - 30)}%`, `${h}%`, `${Math.max(25, h - 35)}%`] }}
          transition={{
            duration: 1.1 + i * 0.12,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: i * 0.08,
          }}
          style={{ backgroundColor: color }}
          className="w-1 rounded-full opacity-85"
        />
      ))}
    </div>
  );
}

export function RadarBeaconGraphic({ size = 120 }) {
  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }} aria-hidden="true">
      <motion.div
        animate={{ scale: [0.85, 1.35], opacity: [0.55, 0] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut' }}
        className="absolute inset-2 rounded-full border border-teal-400/60"
      />
      <motion.div
        animate={{ scale: [0.85, 1.25], opacity: [0.45, 0] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut', delay: 1.2 }}
        className="absolute inset-2 rounded-full border border-blue-400/60"
      />
      <motion.svg
        viewBox="0 0 100 100"
        className="h-full w-full"
        animate={{ rotate: 360 }}
        transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
      >
        <defs>
          <linearGradient id="radarSweep" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(56, 189, 248, 0.55)" />
            <stop offset="100%" stopColor="rgba(56, 189, 248, 0)" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(148, 163, 184, 0.2)" strokeWidth="1" />
        <circle cx="50" cy="50" r="28" fill="none" stroke="rgba(148, 163, 184, 0.25)" strokeDasharray="3 3" strokeWidth="1" />
        <path d="M50 50 L50 6 A44 44 0 0 1 88 28 Z" fill="url(#radarSweep)" />
      </motion.svg>
    </div>
  );
}

export function CrisisBridgeGraphic({ uiLang }) {
  const inputs = [
    { icon: FileText, label: uiLang === 'hi' ? 'टेक्स्ट / SMS' : 'Text / SMS', color: 'text-blue-700 bg-blue-50 border-blue-200' },
    { icon: Mic, label: uiLang === 'hi' ? 'वॉइस नोट' : 'Voice (HI/EN)', color: 'text-rose-700 bg-rose-50 border-rose-200' },
    { icon: ImageIcon, label: uiLang === 'hi' ? 'फ़ोटो / स्नैप' : 'Scene Photo', color: 'text-amber-700 bg-amber-50 border-amber-200' },
  ];

  const outputs = [
    { icon: ShieldCheck, label: uiLang === 'hi' ? 'तथ्य बनाम रिस्क' : 'Fact vs Risk', color: 'text-emerald-800 bg-emerald-50 border-emerald-200' },
    { icon: CheckCircle2, label: uiLang === 'hi' ? 'कार्ययोजना' : 'Action Plan', color: 'text-indigo-800 bg-indigo-50 border-indigo-200' },
    { icon: PhoneCall, label: uiLang === 'hi' ? '112 हेल्पलाइन' : '112 Helplines', color: 'text-teal-800 bg-teal-50 border-teal-200' },
  ];

  return (
    <div className="relative mx-auto w-full max-w-xl py-2">
      <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-3">
        <div className="space-y-2">
          {inputs.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.08, duration: 0.45 }}
                whileHover={{ x: 3 }}
                className={`flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-bold shadow-2xs ${item.color}`}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </span>
                <motion.span
                  animate={{ opacity: [0.3, 1, 0.3], scale: [0.85, 1.15, 0.85] }}
                  transition={{ duration: 1.8, repeat: Infinity, delay: idx * 0.4 }}
                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-current"
                  aria-hidden="true"
                />
              </motion.div>
            );
          })}
        </div>

        <div className="relative flex flex-col items-center justify-center py-2">
          <svg
            className="pointer-events-none absolute inset-0 hidden h-full w-full sm:block"
            viewBox="0 0 220 140"
            fill="none"
            aria-hidden="true"
          >
            <motion.path
              d="M 4 28 C 48 28, 56 70, 90 70"
              stroke="#60A5FA"
              strokeWidth="2"
              strokeDasharray="5 5"
              animate={{ strokeDashoffset: [20, 0] }}
              transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
            />
            <motion.path
              d="M 4 70 L 90 70"
              stroke="#FB7185"
              strokeWidth="2"
              strokeDasharray="5 5"
              animate={{ strokeDashoffset: [20, 0] }}
              transition={{ duration: 1.0, repeat: Infinity, ease: 'linear' }}
            />
            <motion.path
              d="M 4 112 C 48 112, 56 70, 90 70"
              stroke="#F59E0B"
              strokeWidth="2"
              strokeDasharray="5 5"
              animate={{ strokeDashoffset: [20, 0] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
            />
            <motion.path
              d="M 130 70 C 164 70, 172 28, 216 28"
              stroke="#10B981"
              strokeWidth="2"
              strokeDasharray="5 5"
              animate={{ strokeDashoffset: [20, 0] }}
              transition={{ duration: 1.1, repeat: Infinity, ease: 'linear' }}
            />
            <motion.path
              d="M 130 70 L 216 70"
              stroke="#6366F1"
              strokeWidth="2"
              strokeDasharray="5 5"
              animate={{ strokeDashoffset: [20, 0] }}
              transition={{ duration: 1.3, repeat: Infinity, ease: 'linear' }}
            />
            <motion.path
              d="M 130 70 C 164 70, 172 112, 216 112"
              stroke="#14B8A6"
              strokeWidth="2"
              strokeDasharray="5 5"
              animate={{ strokeDashoffset: [20, 0] }}
              transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
            />
            <motion.circle
              r="3.5"
              fill="#2563EB"
              animate={{ cx: [8, 110, 212], cy: [70, 70, 70], opacity: [0, 1, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            />
          </svg>

          <div className="relative flex h-24 w-24 items-center justify-center">
            <motion.div
              animate={{ scale: [1, 1.28, 1], opacity: [0.45, 0.08, 0.45] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-0 rounded-full border-2 border-blue-400/60 bg-blue-500/10"
            />
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-1.5 rounded-full border border-dashed border-indigo-400/80"
            />
            <motion.div
              animate={{ rotate: -360 }}
              transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-3.5 rounded-full border border-dotted border-teal-400/70"
            />
            <motion.div
              whileHover={{ scale: 1.08 }}
              className="relative z-10 flex h-14 w-14 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-lg shadow-blue-600/30"
            >
              <Sparkles className="h-5 w-5" aria-hidden="true" />
              <span className="mt-0.5 text-[9px] font-extrabold tracking-wider">GEMINI</span>
            </motion.div>
          </div>
          <span className="mt-1 rounded-full bg-slate-900 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
            Multimodal Triage
          </span>
        </div>

        <div className="space-y-2">
          {outputs.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 + idx * 0.08, duration: 0.45 }}
                whileHover={{ x: -3 }}
                className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-bold shadow-2xs ${item.color}`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="whitespace-nowrap">{item.label}</span>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const PIPELINE_STAGES = [
  { id: 'ingest', label: 'Reading text, voice recording & scene photos', label_hi: 'टेक्स्ट, आवाज़ और फ़ोटो का विश्लेषण' },
  { id: 'urgency', label: 'Scoring urgency & extracting location clues', label_hi: 'गंभीरता और स्थान संकेतों की पहचान' },
  { id: 'guardrail', label: 'Separating verified facts from AI risk inferences', label_hi: 'सत्यापित तथ्यों व अनुमानों का वर्गीकरण' },
  { id: 'bridge', label: 'Building bilingual action plan & matching 112/NDMA resources', label_hi: 'द्विभाषी योजना और सत्यापित हेल्पलाइन मिलान' },
];

export function LiveAnalysisPipeline({ uiLang }) {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev < PIPELINE_STAGES.length - 1 ? prev + 1 : prev));
    }, 1100);
    return () => clearInterval(timer);
  }, []);

  return (
    <motion.section
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      role="status"
      aria-live="polite"
      className="relative overflow-hidden rounded-2xl border border-blue-200 bg-white p-6 shadow-md sm:p-8"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 overflow-hidden bg-blue-100" aria-hidden="true">
        <div className="animate-shimmer h-full w-1/2 bg-gradient-to-r from-transparent via-blue-600 to-transparent" />
      </div>

      <div className="flex flex-col items-center text-center">
        <div className="relative flex h-20 w-20 items-center justify-center" aria-hidden="true">
          <motion.div
            animate={{ scale: [1, 1.35], opacity: [0.6, 0] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
            className="absolute inset-0 rounded-full border-2 border-blue-500"
          />
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-1 rounded-full border-2 border-dashed border-indigo-400"
          />
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg">
            <Sparkles className="h-6 w-6" />
          </div>
        </div>

        <h2 className="mt-4 text-base font-extrabold text-slate-900 sm:text-lg">
          {uiLang === 'hi' ? 'Gemini AI स्थिति का विश्लेषण कर रहा है...' : 'Gemini AI is Triaging Multimodal Evidence...'}
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          {uiLang === 'hi'
            ? 'तथ्य, जोखिम, चरणबद्ध योजना और सत्यापित हेल्पलाइन तैयार हो रही हैं।'
            : 'Extracting verified facts, classifying urgency, and matching official emergency resources.'}
        </p>
      </div>

      <div className="mx-auto mt-6 max-w-md space-y-2.5">
        {PIPELINE_STAGES.map((stage, idx) => {
          const done = idx < activeIdx;
          const active = idx === activeIdx;
          return (
            <motion.div
              key={stage.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.08 }}
              className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                done
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                  : active
                  ? 'border-blue-300 bg-blue-50 text-blue-950 shadow-xs'
                  : 'border-slate-200 bg-slate-50/60 text-slate-600'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold ${
                  done
                    ? 'bg-emerald-600 text-white'
                    : active
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {done ? '✓' : idx + 1}
              </span>
              <span className="flex-1">{uiLang === 'hi' ? stage.label_hi : stage.label}</span>
              {active && (
                <span className="h-2 w-2 animate-ping rounded-full bg-blue-600" aria-hidden="true" />
              )}
            </motion.div>
          );
        })}
      </div>
    </motion.section>
  );
}
