import React, { Suspense, lazy, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Eye,
  HelpCircle,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { t } from '../i18n/translations';
import { PHASE_META, URGENCY_THEME } from '../utils/urgencyTheme';
import { CrisisBridgeGraphic, LiveAnalysisPipeline, UrgencyGaugeRing } from './MotionGraphics';
import DispatchEtaCard from './DispatchEtaCard';
import EvidenceFusionCard from './EvidenceFusionCard';
import VerifiedResourcesCard from './VerifiedResourcesCard';
import SitRepShareCard from './SitRepShareCard';

const CrisisMapCard = lazy(() => import('./CrisisMapCard'));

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
        <p className="mt-2 max-w-lg text-xs leading-relaxed text-slate-600 sm:text-sm">
          {t(uiLang, 'emptyDesc')}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2 text-[11px] font-semibold text-slate-700">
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
      {readOnly && (
        <motion.div
          variants={cardVariants}
          role="status"
          className="no-print flex items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 p-3.5 text-xs text-indigo-950"
        >
          <span>
            <strong>Shared Responder View (Read-Only):</strong> You are viewing a specific incident shared via secure link.
          </span>
        </motion.div>
      )}

      {report.isOfflineDemo && (
        <motion.div
          variants={cardVariants}
          role="status"
          className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 shadow-xs"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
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

      {/* Urgency Hero Card */}
      <motion.section
        variants={cardVariants}
        aria-label="Crisis Urgency Summary"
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
              {typeof window !== 'undefined' && 'speechSynthesis' in window && (
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  type="button"
                  aria-pressed={isSpeaking}
                  onClick={toggleVoiceGuidance}
                  className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-xl px-3 py-1 text-[11px] font-bold transition ${
                    isSpeaking
                      ? 'bg-rose-600 text-white'
                      : 'border border-slate-200 bg-slate-100 text-slate-800 hover:bg-blue-50 hover:text-blue-700'
                  }`}
                >
                  {isSpeaking ? (
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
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
                <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1" role="group" aria-label="Incident status">
                  {['active', 'dispatched', 'resolved'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      aria-pressed={report.status === st}
                      onClick={() => onStatusChange(report.id, st)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize transition ${
                        report.status === st
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-extrabold leading-snug text-slate-900 sm:text-xl">
                {uiLang === 'hi' ? a.incident_title_hi : a.incident_title}
              </h2>
              {uiLang === 'both' && a.incident_title_hi && (
                <p className="mt-1 text-sm font-semibold text-slate-700">{a.incident_title_hi}</p>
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
            <p className="mt-2 text-xs font-semibold text-slate-700">
              Why {a.urgency_level}: {uiLang === 'hi' ? a.urgency_reasoning_hi : a.urgency_reasoning}
            </p>
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <MapPin className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" /> Location Clues
              </span>
              <p className="mt-1 text-xs font-semibold text-slate-900">
                {(a.extracted_entities?.location_clues || []).join(', ') || 'Needs confirmation'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <Users className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" /> People &amp; Vulnerable
              </span>
              <p className="mt-1 text-xs font-semibold text-slate-900">
                {a.extracted_entities?.people_affected}
              </p>
              {a.extracted_entities?.vulnerable_groups?.length > 0 && (
                <p className="mt-0.5 text-[11px] font-medium text-rose-700">
                  Priority: {a.extracted_entities.vulnerable_groups.join(', ')}
                </p>
              )}
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <ShieldAlert className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" /> Hazards
              </span>
              <p className="mt-1 text-xs font-semibold text-slate-900">
                {(a.extracted_entities?.immediate_hazards || []).join(', ') || 'Assess on site'}
              </p>
            </div>
          </div>
        </div>
      </motion.section>

      {(a.audio_transcript || (a.visual_observations && a.visual_observations.length > 0)) && (
        <motion.section
          variants={cardVariants}
          aria-label="Multimodal Evidence Extracted"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
        >
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
            Multimodal Evidence Extracted by Gemini
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {a.audio_transcript && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900">
                  <Volume2 className="h-4 w-4" aria-hidden="true" /> Voice Transcript
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-800">&ldquo;{a.audio_transcript}&rdquo;</p>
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
                  <Eye className="h-4 w-4 text-blue-600" aria-hidden="true" /> Visual Observations (Images/Screenshots)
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
            <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            {t(uiLang, 'verifiedFacts')}
          </div>
          <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-700">
            {(a.verified_facts || []).map((fact, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
                <span>{fact}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-800">
            <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
            {t(uiLang, 'aiInferences')}
          </div>
          <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-700">
            {(a.unverified_inferences_and_risks || []).map((risk, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden="true" />
                <span>{risk}</span>
              </li>
            ))}
          </ul>

          {a.information_gaps?.length > 0 && (
            <div className="mt-3 border-t border-amber-100 pt-2.5">
              <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                <HelpCircle className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                {t(uiLang, 'infoGaps')}
              </span>
              <ul className="mt-1 space-y-1 text-[11px] text-slate-700">
                {a.information_gaps.map((g, i) => (
                  <li key={i}>• {g}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </motion.section>

      <motion.div variants={cardVariants}>
        <EvidenceFusionCard
          report={report}
          uiLang={uiLang}
          readOnly={readOnly}
          onClarify={readOnly ? async () => false : onClarify}
          clarifying={clarifying}
        />
      </motion.div>

      <motion.div variants={cardVariants}>
        <Suspense
          fallback={
            <div className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-4" aria-busy="true" />
          }
        >
          <CrisisMapCard
            geoBundle={report.geoBundle}
            uiLang={uiLang}
            onAddLocationGps={!readOnly && !report.isOfflineDemo ? mapWithMyGps : null}
          />
        </Suspense>
      </motion.div>

      {/* Step-by-Step Interactive Action Planner */}
      <motion.section
        variants={cardVariants}
        aria-label="Action Planner Checklist"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">
            {t(uiLang, 'actionPlanner')}
          </h3>
          <span className="font-mono-tech text-xs font-semibold text-slate-600">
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
                role="checkbox"
                aria-checked={Boolean(step.completed)}
                disabled={disabledToggle}
                onClick={() => onToggleStep(report.id, step.id)}
                className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                  step.completed
                    ? 'border-emerald-200 bg-emerald-50/50 opacity-85'
                    : 'border-slate-200 bg-slate-50/50 hover:border-blue-300 hover:bg-white'
                }`}
              >
                <span className="mt-0.5 shrink-0 text-slate-500">
                  {step.completed ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <Circle className="h-5 w-5 text-slate-500" aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${pm.cls}`}>
                      {uiLang === 'hi' ? pm.label_hi : pm.label}
                    </span>
                    <span
                      className={`text-xs font-bold sm:text-sm ${
                        step.completed ? 'line-through text-slate-600' : 'text-slate-900'
                      }`}
                    >
                      {uiLang === 'hi' ? step.title_hi : step.title}
                    </span>
                  </div>
                  {uiLang === 'both' && step.title_hi && (
                    <p className="mt-0.5 text-xs font-semibold text-slate-700">{step.title_hi}</p>
                  )}
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">
                    {uiLang === 'hi' ? step.detail_hi : step.detail}
                  </p>
                  {uiLang === 'both' && step.detail_hi && (
                    <p className="mt-1 text-[11px] text-slate-600">{step.detail_hi}</p>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>

        {a.do_not_do?.length > 0 && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50/80 p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-rose-800">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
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

      <motion.div variants={cardVariants}>
        <DispatchEtaCard
          analysis={a}
          locationHint={report.inputSummary?.locationHint || (a.extracted_entities?.location_clues || []).join(', ')}
          geoBundle={report.geoBundle}
          uiLang={uiLang}
        />
      </motion.div>

      <motion.div variants={cardVariants}>
        <VerifiedResourcesCard resourceBundle={report.resourceBundle} uiLang={uiLang} />
      </motion.div>

      <motion.div variants={cardVariants}>
        <SitRepShareCard report={report} uiLang={uiLang} readOnly={readOnly} />
      </motion.div>
    </motion.div>
  );
}
