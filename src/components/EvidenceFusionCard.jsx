import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertOctagon,
  CheckCircle2,
  FileText,
  HelpCircle,
  ImagePlus,
  Layers,
  Loader2,
  Mic,
  Send,
  Upload,
  X,
} from 'lucide-react';
import { MAX_UPLOAD_BYTES, optimizeImageFile } from '../utils/imageOptimizer';

const STATUS_BADGE = {
  confirmed: 'bg-emerald-100 text-emerald-800 ring-emerald-300',
  uncorroborated: 'bg-amber-100 text-amber-800 ring-amber-300',
  conflicting: 'bg-rose-100 text-rose-800 ring-rose-300',
};

const MODALITY_ICON = {
  text: FileText,
  image: ImagePlus,
  audio: Mic,
  followup: Layers,
};

export default function EvidenceFusionCard({
  report,
  uiLang,
  onClarify,
  clarifying,
  readOnly = false,
}) {
  const [followUpText, setFollowUpText] = useState('');
  const [extraImages, setExtraImages] = useState([]);
  const [extraAudio, setExtraAudio] = useState(null);
  const [uploadError, setUploadError] = useState('');

  const imgInputRef = useRef(null);
  const audInputRef = useRef(null);
  const followUpInputRef = useRef(null);
  const previewUrlsRef = useRef([]);

  useEffect(() => {
    previewUrlsRef.current = extraImages.map((im) => im.previewUrl);
  }, [extraImages]);

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const a = report.analysis || {};
  const confidence = a.confidence_score ?? 70;
  const timeline = a.evidence_timeline || [];
  const contradictions = a.contradictions_detected || [];
  const previews = report.evidencePreviews || [];

  async function handleAddImages(e) {
    setUploadError('');
    const incoming = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    e.target.value = '';
    if (!incoming.length) return;

    const processed = [];
    for (const rawFile of incoming.slice(0, 3)) {
      const optimized = await optimizeImageFile(rawFile);
      if (optimized.size > MAX_UPLOAD_BYTES) {
        setUploadError(`"${rawFile.name}" exceeds the 25 MB limit.`);
        continue;
      }
      processed.push(optimized);
    }

    if (!processed.length) return;
    setExtraImages((prev) => [
      ...prev,
      ...processed.slice(0, Math.max(0, 3 - prev.length)).map((file) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        file,
        name: file.name,
        previewUrl: URL.createObjectURL(file),
      })),
    ]);
  }

  function handleAddAudio(e) {
    setUploadError('');
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError('Audio file exceeds the 25 MB limit.');
      return;
    }
    setExtraAudio({ blob: file, name: file.name });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setUploadError('');
    if (clarifying || (!followUpText.trim() && extraImages.length === 0 && !extraAudio)) return;
    const ok = await onClarify(report.id, {
      text: followUpText.trim(),
      images: extraImages,
      audioBlob: extraAudio,
    });
    if (ok !== false) {
      setFollowUpText('');
      extraImages.forEach((im) => URL.revokeObjectURL(im.previewUrl));
      setExtraImages([]);
      setExtraAudio(null);
    }
  }

  return (
    <section
      aria-label="Multi-Source Evidence Fusion and Contradiction Check"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 sm:text-base">
            <Layers className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            {uiLang === 'hi'
              ? 'बिखरे साक्ष्य संकलन एवं विरोधाभास जाँच'
              : 'Multi-Source Evidence Fusion & Contradiction Check'}
          </h3>
          <p className="mt-0.5 text-[11px] text-slate-600">
            {uiLang === 'hi'
              ? 'अतिरिक्त फ़ोटो, वॉइस नोट या संदेश जोड़कर एक ही रिपोर्ट में मिलाएं।'
              : 'Combine scattered witness messages, photos, and audio clips into one corroborated timeline.'}
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5">
          <span className="text-[11px] font-bold text-indigo-900">Confidence</span>
          <span className="font-mono-tech text-sm font-extrabold text-indigo-700">{confidence}%</span>
        </div>
      </div>

      {contradictions.length > 0 && (
        <div role="alert" className="mt-3 rounded-xl border border-rose-300 bg-rose-50 p-3.5 text-xs text-rose-950">
          <div className="flex items-center gap-1.5 font-extrabold text-rose-800">
            <AlertOctagon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {uiLang === 'hi'
              ? 'साक्ष्यों में विरोधाभास मिला — पुष्टि करें!'
              : 'Conflicting Claims Detected Across Sources — Verify!'}
          </div>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[11px]">
            {contradictions.map((c, idx) => (
              <li key={idx}>{c}</li>
            ))}
          </ul>
        </div>
      )}

      {previews.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
            Attached Visual Evidence ({previews.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {previews.map((src, i) => (
              <img
                key={i}
                src={src}
                alt={`Attached evidence ${i + 1}`}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="h-16 w-20 rounded-lg border border-slate-200 object-cover shadow-2xs"
              />
            ))}
          </div>
        </div>
      )}

      {timeline.length > 0 && (
        <div className="mt-3 space-y-2">
          {timeline.map((ev, idx) => {
            const Icon = MODALITY_ICON[ev.modality] || FileText;
            const badgeCls = STATUS_BADGE[ev.corroboration_status] || STATUS_BADGE.uncorroborated;
            return (
              <div
                key={idx}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 text-xs"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-slate-700 ring-1 ring-slate-200">
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900">{ev.source_label}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">{ev.key_claim}</p>
                  </div>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ring-1 ${badgeCls}`}>
                  {ev.corroboration_status === 'confirmed' && <CheckCircle2 className="mr-0.5 inline h-2.5 w-2.5" aria-hidden="true" />}
                  {ev.corroboration_status === 'uncorroborated' && <HelpCircle className="mr-0.5 inline h-2.5 w-2.5" aria-hidden="true" />}
                  {ev.corroboration_status}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {!report.isOfflineDemo && !readOnly && (
        <div className="no-print mt-4 border-t border-slate-100 pt-3.5">
          {a.follow_up_questions?.length > 0 && (
            <div className="mb-2.5 flex flex-wrap gap-1.5">
              {a.follow_up_questions.map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setFollowUpText((prev) => (prev ? `${prev} ` : '') + `Re "${q}": `);
                    followUpInputRef.current?.focus();
                  }}
                  className="rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 py-1 text-left text-[11px] font-medium text-blue-900 hover:bg-blue-100"
                >
                  + {q}
                </button>
              ))}
            </div>
          )}

          {uploadError && (
            <p role="alert" className="mb-2 text-xs font-semibold text-rose-700">
              {uploadError}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-2.5">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                ref={followUpInputRef}
                type="text"
                maxLength={8000}
                aria-label="Add follow-up witness message or clarification"
                value={followUpText}
                onChange={(e) => setFollowUpText(e.target.value)}
                placeholder={
                  uiLang === 'hi'
                    ? 'कोई नया संदेश, गवाह की बात या सुधार जोड़ें...'
                    : 'Fuse new witness message, WhatsApp update, or answer missing info...'
                }
                className="min-h-[42px] flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => imgInputRef.current?.click()}
                  aria-label="Attach extra photo or screenshot"
                  className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  title="Attach extra photo or screenshot"
                >
                  <ImagePlus className="h-4 w-4 text-blue-600" aria-hidden="true" />
                  <span className="hidden sm:inline">Photo</span>
                </button>
                <button
                  type="button"
                  onClick={() => audInputRef.current?.click()}
                  aria-label="Attach extra voice note or audio file"
                  className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  title="Attach extra voice note"
                >
                  <Upload className="h-4 w-4 text-rose-600" aria-hidden="true" />
                  <span className="hidden sm:inline">Audio</span>
                </button>

                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="submit"
                  disabled={clarifying || (!followUpText.trim() && extraImages.length === 0 && !extraAudio)}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50 sm:flex-none"
                >
                  {clarifying ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
                  {uiLang === 'hi' ? 'साक्ष्य मिलाएं' : 'Fuse Evidence'}
                </motion.button>
              </div>
            </div>

            <input
              ref={imgInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
              multiple
              aria-label="Select additional emergency photos"
              onChange={handleAddImages}
              className="hidden"
            />
            <input
              ref={audInputRef}
              type="file"
              accept="audio/*"
              aria-label="Select additional emergency voice recording"
              onChange={handleAddAudio}
              className="hidden"
            />

            {(extraImages.length > 0 || extraAudio) && (
              <div className="flex flex-wrap items-center gap-2">
                {extraImages.map((im) => (
                  <span
                    key={im.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-900"
                  >
                    {im.name}
                    <button
                      type="button"
                      aria-label={`Remove ${im.name}`}
                      onClick={() => {
                        URL.revokeObjectURL(im.previewUrl);
                        setExtraImages((p) => p.filter((x) => x.id !== im.id));
                      }}
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
                {extraAudio && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-900">
                    {extraAudio.name}
                    <button
                      type="button"
                      aria-label={`Remove ${extraAudio.name}`}
                      onClick={() => setExtraAudio(null)}
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                )}
              </div>
            )}
          </form>
        </div>
      )}
    </section>
  );
}
