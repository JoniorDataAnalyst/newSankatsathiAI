import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Copy,
  Check,
  Download,
  ExternalLink,
  HelpCircle,
  Link2,
  MapPin,
  MessageCircle,
  PhoneCall,
  Printer,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Users,
  Eye,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { t } from '../i18n/translations';
import { CrisisBridgeGraphic, LiveAnalysisPipeline, UrgencyGaugeRing } from './MotionGraphics';
import DispatchEtaCard from './DispatchEtaCard';
import CrisisMapCard from './CrisisMapCard';
import EvidenceFusionCard from './EvidenceFusionCard';
import { getReportExportUrl } from '../services/apiClient';

const URGENCY_THEME = {
  CRITICAL: {
    bar: 'bg-rose-600',
    badge: 'bg-rose-100 text-rose-900 ring-rose-300',
    border: 'border-rose-300',
    soft: 'bg-rose-50/70',
  },
  HIGH: {
    bar: 'bg-amber-500',
    badge: 'bg-amber-100 text-amber-900 ring-amber-300',
    border: 'border-amber-300',
    soft: 'bg-amber-50/70',
  },
  MEDIUM: {
    bar: 'bg-blue-600',
    badge: 'bg-blue-100 text-blue-900 ring-blue-300',
    border: 'border-blue-300',
    soft: 'bg-blue-50/70',
  },
  LOW: {
    bar: 'bg-teal-600',
    badge: 'bg-teal-100 text-teal-900 ring-teal-300',
    border: 'border-teal-300',
    soft: 'bg-teal-50/70',
  },
};

const PHASE_META = {
  immediate: { label: 'Immediate (0–5 Min)', label_hi: 'तुरंत (0–5 मिनट)', cls: 'bg-rose-100 text-rose-800' },
  short_term: { label: 'Short-Term (15–60 Min)', label_hi: 'अगले 15–60 मिनट', cls: 'bg-amber-100 text-amber-800' },
  coordination: { label: 'Coordination', label_hi: 'समन्वय एवं रिपोर्ट', cls: 'bg-blue-100 text-blue-800' },
};

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] } },
};

export default function SituationRoom({
  report,
  readOnly = false,
  loading,
  uiLang,
  onToggleStep,
  onStatusChange,
  onClarify,
  clarifying,
  onOpenSettings,
}) {
  const [shareTab, setShareTab] = useState('en');
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [report?.id]);

  if (loading) {
    return <LiveAnalysisPipeline uiLang={uiLang} />;
  }

  if (!report) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex min-h-[440px] flex-col items-center justify-center rounded-2xl border border-slate-200/90 bg-white/90 p-6 text-center shadow-sm backdrop-blur-sm sm:p-8"
      >
        <CrisisBridgeGraphic uiLang={uiLang} />
        <h2 className="mt-4 text-lg font-extrabold text-slate-900 sm:text-xl">{t(uiLang, 'emptyTitle')}</h2>
        <p className="mt-2 max-w-lg text-xs leading-relaxed text-slate-500 sm:text-sm">
          {t(uiLang, 'emptyDesc')}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2 text-[11px] font-semibold text-slate-600">
          <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1">
            Hindi + English + Hinglish
          </span>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1">
            OpenStreetMap Facility Radar
          </span>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1">
            Multi-Source Evidence Fusion
          </span>
        </div>
      </motion.section>
    );
  }

  const a = report.analysis;
  const theme = URGENCY_THEME[a.urgency_level] || URGENCY_THEME.MEDIUM;
  const resources = report.resourceBundle?.resources || [];
  const localSearchLinks = report.resourceBundle?.localSearchLinks || [];

  const shareText =
    shareTab === 'hi'
      ? a.dispatch_summary_hi
      : shareTab === 'both'
      ? `${a.dispatch_summary_en}\n\n[हिंदी]\n${a.dispatch_summary_hi}`
      : a.dispatch_summary_en;

  // Compact <160 char 2G SMS SOS payload when mobile data fails
  const smsLoc = (report.inputSummary?.locationHint || (a.extracted_entities?.location_clues || [])[0] || 'Loc pending').slice(0, 48);
  const smsText = `SOS ${a.urgency_level}: ${a.category.toUpperCase()} near ${smsLoc}. ${(a.incident_title || '').slice(0, 65)}`.slice(0, 158);

  const responderShareUrl =
    report.shareToken && typeof window !== 'undefined'
      ? `${window.location.origin}/?share=${encodeURIComponent(report.shareToken)}`
      : null;

  function toggleVoiceGuidance() {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const useHindi = uiLang === 'hi';
    const topSteps = (a.action_steps || [])
      .slice(0, 3)
      .map((s, i) => (useHindi ? `चरण ${i + 1}: ${s.title_hi}` : `Step ${i + 1}: ${s.title}. ${s.detail}`))
      .join('. ');

    const speechText = useHindi
      ? `गंभीरता ${a.urgency_level}. ${a.incident_title_hi}. ${topSteps}. आपातकाल में तुरंत 112 पर कॉल करें।`
      : `Urgency ${a.urgency_level}, score ${a.urgency_score} out of 100. ${a.incident_title}. ${topSteps}. Always call 112 in immediate danger.`;

    const utter = new SpeechSynthesisUtterance(speechText);
    utter.lang = useHindi ? 'hi-IN' : 'en-IN';
    utter.rate = 0.96;
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.cancel();
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard fallback failure
    }
  }

  async function handleCopyShareLink() {
    if (!responderShareUrl) return;
    try {
      await navigator.clipboard.writeText(responderShareUrl);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      // ignore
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
        // dismissed
      }
    } else {
      handleCopy();
    }
  }

  function mapWithMyGps() {
    if (!navigator.geolocation || readOnly || report.isOfflineDemo) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const gpsStr = `GPS: ${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`;
      onClarify(report.id, {
        text: `Updated exact GPS location for nearest facility mapping: ${gpsStr}`,
        locationHint: gpsStr,
      });
    });
  }

  return (
    <motion.div
      key={report.id}
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="print-full space-y-4"
    >
      {/* Shared Read-Only Banner */}
      {readOnly && (
        <motion.div
          variants={cardVariants}
          className="no-print flex items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 p-3.5 text-xs text-indigo-950"
        >
          <span>
            <strong>Shared Responder View (Read-Only):</strong> You are viewing a specific incident shared via secure link.
          </span>
        </motion.div>
      )}

      {/* Offline Demo Warning Banner */}
      {report.isOfflineDemo && (
        <motion.div
          variants={cardVariants}
          className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 shadow-xs"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-bold">OFFLINE SAMPLE PREVIEW — Not Live Gemini Output</p>
              <p className="mt-0.5 opacity-90">
                Connect your Gemini API key to analyze custom photos, voice notes, and live emergencies.
              </p>
            </div>
          </div>
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={onOpenSettings}
            className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700"
          >
            Connect Gemini API Key
          </motion.button>
        </motion.div>
      )}

      {/* Urgency Hero Card with Radial Gauge & Voice Readout */}
      <motion.section
        variants={cardVariants}
        className={`overflow-hidden rounded-2xl border ${theme.border} bg-white shadow-sm`}
      >
        <div className={`h-1.5 w-full ${theme.bar}`} />
        <div className="p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-tech rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                {report.id}
              </span>
              <span className={`rounded-full px-3 py-1 text-xs font-extrabold ring-1 ${theme.badge}`}>
                {a.urgency_level} • {a.urgency_score}/100
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold uppercase text-slate-700">
                {a.category.replace(/_/g, ' ')}
              </span>
              <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700">
                Lang: {a.detected_language.toUpperCase()}
              </span>
            </div>

            <div className="no-print flex flex-wrap items-center gap-2">
              {/* 1-Tap Calm Voice Readout */}
              {typeof window !== 'undefined' && 'speechSynthesis' in window && (
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  type="button"
                  onClick={toggleVoiceGuidance}
                  className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-xl px-3 py-1 text-[11px] font-bold transition ${
                    isSpeaking
                      ? 'bg-rose-600 text-white'
                      : 'border border-slate-200 bg-slate-100 text-slate-800 hover:bg-blue-50 hover:text-blue-700'
                  }`}
                >
                  {isSpeaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  {isSpeaking
                    ? uiLang === 'hi'
                      ? 'आवाज़ रोकें'
                      : 'Stop Audio'
                    : uiLang === 'hi'
                    ? 'योजना सुनें'
                    : 'Listen Steps'}
                </motion.button>
              )}

              {!report.isOfflineDemo && !readOnly && (
                <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
                  {['active', 'dispatched', 'resolved'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onStatusChange(report.id, st)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize transition ${
                        report.status === st
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Title + Animated Radial Gauge */}
          <div className="mt-4 flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-extrabold leading-snug text-slate-900 sm:text-xl">
                {uiLang === 'hi' ? a.incident_title_hi : a.incident_title}
              </h2>
              {uiLang === 'both' && a.incident_title_hi && (
                <p className="mt-1 text-sm font-semibold text-slate-600">{a.incident_title_hi}</p>
              )}
            </div>
            <UrgencyGaugeRing score={a.urgency_score} level={a.urgency_level} size={70} />
          </div>

          <div className={`mt-3 rounded-xl border border-slate-200/80 ${theme.soft} p-3.5 text-sm leading-relaxed text-slate-800`}>
            <p>{uiLang === 'hi' ? a.executive_summary_hi : a.executive_summary}</p>
            {uiLang === 'both' && a.executive_summary_hi && (
              <p className="mt-2 border-t border-slate-200/70 pt-2 text-xs text-slate-700">
                {a.executive_summary_hi}
              </p>
            )}
            <p className="mt-2 text-xs font-semibold text-slate-600">
              Why {a.urgency_level}: {uiLang === 'hi' ? a.urgency_reasoning_hi : a.urgency_reasoning}
            </p>
          </div>

          {/* Entities Grid */}
          <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-blue-600" /> Location Clues
              </span>
              <p className="mt-1 text-xs font-semibold text-slate-800">
                {(a.extracted_entities?.location_clues || []).join(', ') || 'Needs confirmation'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <Users className="h-3.5 w-3.5 text-teal-600" /> People & Vulnerable
              </span>
              <p className="mt-1 text-xs font-semibold text-slate-800">
                {a.extracted_entities?.people_affected}
              </p>
              {a.extracted_entities?.vulnerable_groups?.length > 0 && (
                <p className="mt-0.5 text-[11px] font-medium text-rose-700">
                  Priority: {a.extracted_entities.vulnerable_groups.join(', ')}
                </p>
              )}
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <ShieldAlert className="h-3.5 w-3.5 text-amber-600" /> Hazards
              </span>
              <p className="mt-1 text-xs font-semibold text-slate-800">
                {(a.extracted_entities?.immediate_hazards || []).join(', ') || 'Assess on site'}
              </p>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Multimodal Evidence Breakdown */}
      {(a.audio_transcript || (a.visual_observations && a.visual_observations.length > 0)) && (
        <motion.section
          variants={cardVariants}
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
        >
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Multimodal Evidence Extracted by Gemini
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {a.audio_transcript && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900">
                  <Volume2 className="h-4 w-4" /> Voice Transcript
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-800">“{a.audio_transcript}”</p>
                {a.audio_translation_en && (
                  <p className="mt-1.5 border-t border-indigo-200/70 pt-1.5 text-[11px] text-indigo-900">
                    <strong>Meaning:</strong> {a.audio_translation_en}
                  </p>
                )}
              </div>
            )}
            {a.visual_observations?.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:col-span-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Eye className="h-4 w-4 text-blue-600" /> Visual Observations (Images/Screenshots)
                </div>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-700">
                  {a.visual_observations.map((obs, i) => (
                    <li key={i}>{obs}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </motion.section>
      )}

      {/* Epistemic Safety Guardrail */}
      <motion.section variants={cardVariants} className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-800">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            {t(uiLang, 'verifiedFacts')}
          </div>
          <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-700">
            {(a.verified_facts || []).map((fact, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                <span>{fact}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-800">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            {t(uiLang, 'aiInferences')}
          </div>
          <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-700">
            {(a.unverified_inferences_and_risks || []).map((risk, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                <span>{risk}</span>
              </li>
            ))}
          </ul>

          {a.information_gaps?.length > 0 && (
            <div className="mt-3 border-t border-amber-100 pt-2.5">
              <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                <HelpCircle className="h-3.5 w-3.5 text-amber-600" />
                {t(uiLang, 'infoGaps')}
              </span>
              <ul className="mt-1 space-y-1 text-[11px] text-slate-600">
                {a.information_gaps.map((g, i) => (
                  <li key={i}>• {g}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </motion.section>

      {/* Multi-Source Evidence Fusion & Contradiction Engine */}
      <motion.div variants={cardVariants}>
        <EvidenceFusionCard
          report={report}
          uiLang={uiLang}
          onClarify={readOnly ? () => {} : onClarify}
          clarifying={clarifying}
        />
      </motion.div>

      {/* Live OpenStreetMap Crisis Map & Nearby Facilities */}
      <motion.div variants={cardVariants}>
        <CrisisMapCard
          geoBundle={report.geoBundle}
          uiLang={uiLang}
          onAddLocationGps={!readOnly && !report.isOfflineDemo ? mapWithMyGps : null}
        />
      </motion.div>

      {/* Step-by-Step Interactive Action Planner */}
      <motion.section
        variants={cardVariants}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">
            {t(uiLang, 'actionPlanner')}
          </h3>
          <span className="font-mono-tech text-xs font-semibold text-slate-500">
            {(a.action_steps || []).filter((s) => s.completed).length}/{(a.action_steps || []).length} done
          </span>
        </div>

        <div className="mt-3 space-y-2.5">
          {(a.action_steps || []).map((step) => {
            const pm = PHASE_META[step.phase] || PHASE_META.immediate;
            const disabledToggle = report.isOfflineDemo || readOnly;
            return (
              <motion.button
                key={step.id}
                whileTap={{ scale: disabledToggle ? 1 : 0.99 }}
                type="button"
                disabled={disabledToggle}
                onClick={() => onToggleStep(report.id, step.id)}
                className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                  step.completed
                    ? 'border-emerald-200 bg-emerald-50/50 opacity-80'
                    : 'border-slate-200 bg-slate-50/50 hover:border-blue-300 hover:bg-white'
                }`}
              >
                <span className="mt-0.5 shrink-0 text-slate-400">
                  {step.completed ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  ) : (
                    <Circle className="h-5 w-5 text-slate-400" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${pm.cls}`}>
                      {uiLang === 'hi' ? pm.label_hi : pm.label}
                    </span>
                    <span
                      className={`text-xs font-bold sm:text-sm ${
                        step.completed ? 'line-through text-slate-500' : 'text-slate-900'
                      }`}
                    >
                      {uiLang === 'hi' ? step.title_hi : step.title}
                    </span>
                  </div>
                  {uiLang === 'both' && step.title_hi && (
                    <p className="mt-0.5 text-xs font-semibold text-slate-600">{step.title_hi}</p>
                  )}
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {uiLang === 'hi' ? step.detail_hi : step.detail}
                  </p>
                  {uiLang === 'both' && step.detail_hi && (
                    <p className="mt-1 text-[11px] text-slate-500">{step.detail_hi}</p>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Do Not Do Safety Warnings */}
        {a.do_not_do?.length > 0 && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50/80 p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-rose-800">
              <ShieldAlert className="h-4 w-4" />
              {t(uiLang, 'doNotDo')}
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-rose-950">
              {a.do_not_do.map((warn, i) => (
                <li key={i}>
                  <span className="font-medium">• {uiLang === 'hi' ? warn.text_hi : warn.text}</span>
                  {uiLang === 'both' && warn.text_hi && (
                    <span className="mt-0.5 block pl-3 text-[11px] text-rose-800">{warn.text_hi}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </motion.section>

      {/* Dispatch & Arrival Window Estimates (Distance-Grounded & Permission-Gated) */}
      <motion.div variants={cardVariants}>
        <DispatchEtaCard
          analysis={a}
          locationHint={report.inputSummary?.locationHint || (a.extracted_entities?.location_clues || []).join(', ')}
          geoBundle={report.geoBundle}
          uiLang={uiLang}
        />
      </motion.div>

      {/* Verified Resource Connections */}
      <motion.section
        variants={cardVariants}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">
            {t(uiLang, 'verifiedResources')}
          </h3>
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-bold text-teal-800">
            <ShieldCheck className="h-3.5 w-3.5" />
            {t(uiLang, 'noFabricationBadge')}
          </span>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {resources.map((res) => (
            <motion.div
              key={res.id}
              whileHover={{ y: -2 }}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 transition hover:border-teal-300 hover:bg-white"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-xs font-bold text-slate-900">
                    {uiLang === 'hi' ? res.name_hi : res.name}
                  </h4>
                  {res.phone && (
                    <span className="font-mono-tech shrink-0 rounded-md bg-rose-100 px-2 py-0.5 text-xs font-extrabold text-rose-800">
                      {res.phone}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                  {uiLang === 'hi' ? res.description_hi : res.description}
                </p>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {res.phone && (
                  <a
                    href={`tel:${res.phone}`}
                    className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-teal-700"
                  >
                    <PhoneCall className="h-3.5 w-3.5" /> Call {res.phone}
                  </a>
                )}
                {res.url && (
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                  >
                    Portal <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Safe Nearby Facility Search Links */}
        {localSearchLinks.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-3">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {t(uiLang, 'nearbySearch')}
            </p>
            <div className="flex flex-wrap gap-2">
              {localSearchLinks.map((lnk) => (
                <a
                  key={lnk.label}
                  href={lnk.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:border-blue-300 hover:bg-blue-50"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  {uiLang === 'hi' ? lnk.label_hi : lnk.label}
                  <ExternalLink className="h-3 w-3" />
                </a>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              {uiLang === 'hi'
                ? report.resourceBundle?.internationalNote_hi
                : report.resourceBundle?.internationalNote}
            </p>
          </div>
        )}
      </motion.section>

      {/* Smart Shareable SitRep Box + 2G SMS Fallback + Responder Share Link */}
      <motion.section
        variants={cardVariants}
        className="rounded-2xl border border-slate-200 bg-slate-900 p-4 text-white shadow-sm sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold">{t(uiLang, 'shareTitle')}</h3>
          <div className="no-print flex rounded-lg bg-slate-800 p-0.5 text-[11px] font-semibold">
            {[
              { id: 'en', label: 'English' },
              { id: 'hi', label: 'हिंदी' },
              { id: 'both', label: 'Both' },
            ].map((tb) => (
              <button
                key={tb.id}
                type="button"
                onClick={() => setShareTab(tb.id)}
                className={`rounded-md px-2.5 py-1 transition ${
                  shareTab === tb.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {tb.label}
              </button>
            ))}
          </div>
        </div>

        <pre className="mt-3 whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 font-sans text-xs leading-relaxed text-slate-200">
          {shareText}
        </pre>

        <div className="no-print mt-3 flex flex-wrap gap-2">
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-slate-900 hover:bg-slate-100"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? t(uiLang, 'copiedBtn') : t(uiLang, 'copyBtn')}
          </motion.button>

          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
          >
            <Share2 className="h-3.5 w-3.5" />
            {t(uiLang, 'whatsappBtn')}
          </a>

          {/* 1-Tap Compressed 2G SMS Fallback */}
          <a
            href={`sms:?body=${encodeURIComponent(smsText)}`}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
            title="Works on weak 2G signal without mobile data"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            2G SMS SOS
          </a>

          {responderShareUrl && !readOnly && (
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-400/50 bg-indigo-600/30 px-3.5 py-2 text-xs font-bold text-indigo-100 hover:bg-indigo-600/50"
            >
              {linkCopied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Link2 className="h-3.5 w-3.5" />}
              {linkCopied ? 'Case Link Copied!' : 'Responder Link'}
            </motion.button>
          )}

          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={handleNativeShare}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700"
          >
            <Share2 className="h-3.5 w-3.5" />
            {t(uiLang, 'shareNativeBtn')}
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700"
          >
            <Printer className="h-3.5 w-3.5" />
            {t(uiLang, 'printBtn')}
          </motion.button>

          {!report.isOfflineDemo && !readOnly && (
            <a
              href={getReportExportUrl(report.id, 'markdown')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              .MD Report
            </a>
          )}
        </div>
      </motion.section>
    </motion.div>
  );
}
