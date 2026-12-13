import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Camera,
  ImagePlus,
  Mic,
  Square,
  Upload,
  MapPin,
  Sparkles,
  Trash2,
  X,
  Volume2,
  Eye,
  AlertCircle,
  Loader2,
  KeyRound,
} from 'lucide-react';
import { t } from '../i18n/translations';

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
const AUTO_COMPRESS_THRESHOLD = 1.5 * 1024 * 1024;
const MAX_IMAGE_DIM = 1920;
const DRAFT_STORAGE_KEY = 'sankatsetu_intake_draft_v1';

function loadDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : { text: '', locationHint: '' };
  } catch {
    return { text: '', locationHint: '' };
  }
}

async function optimizeImageFile(file) {
  if (!file || file.size <= AUTO_COMPRESS_THRESHOLD || file.type === 'image/gif') {
    return file;
  }
  return new Promise((resolve) => {
    const imgUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > MAX_IMAGE_DIM || height > MAX_IMAGE_DIM) {
          const scale = MAX_IMAGE_DIM / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(imgUrl);
          return resolve(file);
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(imgUrl);
            if (!blob || blob.size >= file.size) {
              return resolve(file);
            }
            const cleanName = (file.name || 'photo.jpg').replace(/\.[^.]+$/, '.jpg');
            return resolve(new File([blob], cleanName, { type: 'image/jpeg' }));
          },
          'image/jpeg',
          0.86
        );
      } catch {
        URL.revokeObjectURL(imgUrl);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(imgUrl);
      resolve(file);
    };
    img.src = imgUrl;
  });
}

export default function IntakePanel({
  uiLang,
  scenarios,
  preloadedScenario,
  onClearPreloaded,
  onAnalyze,
  onLoadOfflineDemo,
  loading,
  error,
  geminiConfigured,
  onOpenSettings,
}) {
  const [text, setText] = useState(() => loadDraft().text || '');
  const [locationHint, setLocationHint] = useState(() => loadDraft().locationHint || '');

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ text, locationHint }));
    } catch {
      // ignore storage quota errors
    }
  }, [text, locationHint]);
  const [outputLanguage, setOutputLanguage] = useState('both');
  const [images, setImages] = useState([]);
  const [sampleImage, setSampleImage] = useState(null); // { url, name }
  const [audioData, setAudioData] = useState(null); // { blob, url, name, durationSec }
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioLevels, setAudioLevels] = useState([18, 28, 42, 24, 36, 20, 32, 16]);
  const [localError, setLocalError] = useState('');
  const [dragOver, setDragOver] = useState(false);

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const rafRef = useRef(null);
  const audioCtxRef = useRef(null);
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const audioInputRef = useRef(null);

  useEffect(() => {
    return () => {
      stopRecordingTracks();
      images.forEach((img) => URL.revokeObjectURL(img.previewUrl));
      if (audioData?.url) URL.revokeObjectURL(audioData.url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stopRecordingTracks() {
    if (timerRef.current) clearInterval(timerRef.current);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
  }

  async function addImageFiles(fileList) {
    setLocalError('');
    const incoming = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (!incoming.length) return;

    const processed = [];
    for (const rawFile of incoming.slice(0, 4)) {
      const optimized = await optimizeImageFile(rawFile);
      if (optimized.size > MAX_UPLOAD_BYTES) {
        setLocalError(
          `"${rawFile.name}" is still over 25 MB even after optimization. Please choose a smaller file.`
        );
        continue;
      }
      processed.push(optimized);
    }

    if (!processed.length) return;
    setImages((prev) => {
      const remaining = Math.max(0, 4 - prev.length);
      const added = processed.slice(0, remaining).map((file) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        name: file.name || 'screenshot.jpg',
        previewUrl: URL.createObjectURL(file),
      }));
      return [...prev, ...added];
    });
  }

  function removeImage(id) {
    setImages((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  }

  async function startRecording() {
    setLocalError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setLocalError(
        'Live microphone recording requires HTTPS or localhost in this browser. You can still upload an audio file!'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);

      const chunks = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const startedAt = Date.now();
      recorder.onstop = () => {
        const mimeType = recorder.mimeType || chosenMime || 'audio/webm';
        const ext = mimeType.includes('mp4') ? 'm4a' : mimeType.includes('ogg') ? 'ogg' : 'webm';
        const blob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        const durationSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
        setAudioData((prev) => {
          if (prev?.url) URL.revokeObjectURL(prev.url);
          return { blob, url, name: `voice-note.${ext}`, durationSec };
        });
        stopRecordingTracks();
        setIsRecording(false);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);
      setRecordSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 32;
        source.connect(analyser);
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteFrequencyData(dataArray);
          const bars = Array.from({ length: 8 }, (_, idx) => {
            const val = dataArray[idx] || 10;
            return Math.max(14, Math.min(100, Math.round((val / 255) * 100)));
          });
          setAudioLevels(bars);
          rafRef.current = requestAnimationFrame(tick);
        };
        tick();
      }
    } catch (err) {
      setLocalError(err.message || 'Microphone access denied.');
      stopRecordingTracks();
      setIsRecording(false);
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  }

  function handleAudioUpload(e) {
    setLocalError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      setLocalError('Audio file is too large. Maximum allowed size is 25 MB.');
      e.target.value = '';
      return;
    }
    if (audioData?.url) URL.revokeObjectURL(audioData.url);
    setAudioData({
      blob: file,
      url: URL.createObjectURL(file),
      name: file.name,
      durationSec: null,
    });
    e.target.value = '';
  }

  function handlePaste(e) {
    const items = e.clipboardData?.items;
    if (!items) return;
    const pastedImages = [];
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) pastedImages.push(file);
      }
    }
    if (pastedImages.length) {
      addImageFiles(pastedImages);
    }
  }

  function applyScenario(sc) {
    setLocalError('');
    setText(sc.text);
    setLocationHint(sc.locationHint || '');
    if (sc.sampleImageUrl && sc.sampleImageName) {
      setSampleImage({ url: sc.sampleImageUrl, name: sc.sampleImageName });
    } else {
      setSampleImage(null);
    }
  }

  useEffect(() => {
    if (preloadedScenario) {
      applyScenario(preloadedScenario);
      onClearPreloaded?.();
    }
  }, [preloadedScenario, onClearPreloaded]);

  function detectGps() {
    setLocalError('');
    if (!navigator.geolocation) {
      setLocalError('Geolocation is not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(5);
        const lng = pos.coords.longitude.toFixed(5);
        setLocationHint((prev) => (prev ? `${prev} (GPS: ${lat}, ${lng})` : `GPS: ${lat}, ${lng}`));
      },
      () => {
        setLocalError('Could not retrieve GPS location. Please type a nearby landmark instead.');
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  }

  function handleSubmit(e) {
    e.preventDefault();
    setLocalError('');
    if (!text.trim() && images.length === 0 && !audioData && !sampleImage) {
      setLocalError('Add a description, photo/screenshot, or voice note before analyzing.');
      return;
    }
    onAnalyze({
      text: text.trim(),
      locationHint: locationHint.trim(),
      outputLanguage,
      images,
      audioBlob: audioData,
      sampleImageName: sampleImage?.name || '',
    });
  }

  const displayError = localError || error;

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      onPaste={handlePaste}
      className="no-print min-w-0 w-full max-w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-sm backdrop-blur-sm sm:p-6"
    >
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
            {t(uiLang, 'intakeTitle')}
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
            {t(uiLang, 'intakeSubtitle')}
          </p>
        </div>
        <span className="hidden rounded-lg bg-blue-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-700 sm:inline-block">
          Multimodal Input
        </span>
      </div>

      {/* Quick Realistic Scenario Chips */}
      {scenarios.length > 0 && (
        <div className="mb-4 min-w-0">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {t(uiLang, 'quickSamples')}
            </span>
          </div>
          <div className="flex w-full max-w-full gap-2 overflow-x-auto pb-1">
            {scenarios.map((sc) => (
              <motion.button
                key={sc.id}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => applyScenario(sc)}
                className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left transition hover:border-blue-300 hover:bg-blue-50/70"
              >
                <span className="block text-[10px] font-bold uppercase tracking-wider text-blue-700">
                  {uiLang === 'hi' ? sc.badge_hi : sc.badge}
                </span>
                <span className="mt-0.5 block text-xs font-semibold text-slate-800">
                  {uiLang === 'hi' ? sc.title_hi : sc.title}
                </span>
              </motion.button>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Text Input */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="crisis-text" className="text-xs font-bold text-slate-700">
              {t(uiLang, 'describeLabel')}
            </label>
            {text && (
              <button
                type="button"
                onClick={() => setText('')}
                className="text-[11px] font-semibold text-slate-400 hover:text-slate-700"
              >
                Clear
              </button>
            )}
          </div>
          <textarea
            id="crisis-text"
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t(uiLang, 'describePlaceholder')}
            className="w-full resize-y rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        {/* Location Clue */}
        <div>
          <label htmlFor="location-hint" className="mb-1.5 block text-xs font-bold text-slate-700">
            {t(uiLang, 'locationLabel')}
          </label>
          <div className="flex min-w-0 gap-2">
            <div className="relative min-w-0 flex-1">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="location-hint"
                type="text"
                value={locationHint}
                onChange={(e) => setLocationHint(e.target.value)}
                placeholder={t(uiLang, 'locationPlaceholder')}
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50/50 pl-9 pr-3 text-sm text-slate-900 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={detectGps}
              className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              title="Use current device GPS coordinates"
            >
              <MapPin className="h-3.5 w-3.5 text-blue-600" />
              <span className="hidden sm:inline">{t(uiLang, 'useGps')}</span>
            </motion.button>
          </div>
        </div>

        {/* Multimodal Voice Recorder + Audio Upload */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Volume2 className="h-4 w-4 text-blue-600" />
              {t(uiLang, 'voiceTitle')}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {!isRecording ? (
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={startRecording}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-rose-700"
                >
                  <Mic className="h-3.5 w-3.5" />
                  {t(uiLang, 'recordVoice')}
                </motion.button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="animate-pulse-ring inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-rose-700 px-3 py-1.5 text-xs font-bold text-white"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  {t(uiLang, 'stopRecording')} ({String(Math.floor(recordSeconds / 60)).padStart(2, '0')}:
                  {String(recordSeconds % 60).padStart(2, '0')})
                </button>
              )}

              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => audioInputRef.current?.click()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Upload className="h-3.5 w-3.5" />
                {t(uiLang, 'uploadAudio')}
              </motion.button>
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/*"
                onChange={handleAudioUpload}
                className="hidden"
              />
            </div>
          </div>

          <AnimatePresence>
            {isRecording && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-3 flex h-10 items-center justify-center gap-1.5 overflow-hidden rounded-lg bg-rose-50 px-4"
              >
                {audioLevels.map((lvl, idx) => (
                  <span
                    key={idx}
                    style={{ height: `${lvl}%` }}
                    className="w-1.5 rounded-full bg-rose-500 transition-all duration-100"
                  />
                ))}
                <span className="ml-2 text-xs font-semibold text-rose-700">
                  Listening (Hindi / English)...
                </span>
              </motion.div>
            )}

            {audioData && !isRecording && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="mt-3 flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-2"
              >
                <audio src={audioData.url} controls className="h-8 w-full min-w-0 flex-1" />
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(audioData.url);
                    setAudioData(null);
                  }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  aria-label="Remove voice note"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Photos & Screenshots Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            addImageFiles(e.dataTransfer.files);
          }}
          className={`rounded-xl border-2 border-dashed p-3.5 transition ${
            dragOver ? 'scale-[1.01] border-blue-500 bg-blue-50/70' : 'border-slate-300 bg-slate-50/50'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <ImagePlus className="h-4 w-4 text-blue-600" />
              {t(uiLang, 'photosTitle')}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Camera className="h-3.5 w-3.5" />
                {t(uiLang, 'takePhoto')}
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Upload className="h-3.5 w-3.5" />
                {t(uiLang, 'chooseFiles')}
              </motion.button>
            </div>
          </div>

          <p className="mt-1.5 text-[11px] text-slate-500">{t(uiLang, 'dropzoneHint')}</p>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif"
            multiple
            onChange={(e) => {
              addImageFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => {
              addImageFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />

          <AnimatePresence>
            {(images.length > 0 || sampleImage) && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4"
              >
                {sampleImage && (
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.85, opacity: 0 }}
                    className="group relative overflow-hidden rounded-lg border border-blue-200 bg-white shadow-xs"
                  >
                    <img
                      src={sampleImage.url}
                      alt="Sample emergency scene"
                      className="h-20 w-full object-cover"
                    />
                    <span className="absolute bottom-1 left-1 rounded bg-slate-900/75 px-1.5 py-0.5 text-[9px] font-bold text-white">
                      SAMPLE
                    </span>
                    <button
                      type="button"
                      onClick={() => setSampleImage(null)}
                      className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/75 text-white hover:bg-rose-600"
                      aria-label="Remove sample image"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </motion.div>
                )}
                {images.map((img) => (
                  <motion.div
                    key={img.id}
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.85, opacity: 0 }}
                    className="group relative overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs"
                  >
                    <img
                      src={img.previewUrl}
                      alt={img.name}
                      className="h-20 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(img.id)}
                      className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/75 text-white hover:bg-rose-600"
                      aria-label={`Remove ${img.name}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Output Language Preference */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-700">{t(uiLang, 'outputLangLabel')}</span>
          <div className="flex rounded-xl bg-slate-100 p-1">
            {[
              { id: 'both', label: 'EN + हिंदी' },
              { id: 'en', label: 'English' },
              { id: 'hi', label: 'हिंदी' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setOutputLanguage(opt.id)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  outputLanguage === opt.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Error / Missing Key Banner */}
        <AnimatePresence>
          {displayError && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <div className="flex-1">
                  <p className="font-semibold">{displayError}</p>
                  {!geminiConfigured && (
                    <button
                      type="button"
                      onClick={onOpenSettings}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-blue-700"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      Enter Gemini API Key
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Primary Analyze CTA */}
        <div className="space-y-2 pt-1">
          <motion.button
            whileHover={{ scale: loading ? 1 : 1.01 }}
            whileTap={{ scale: loading ? 1 : 0.985 }}
            type="submit"
            disabled={loading}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 px-5 py-3 text-sm font-extrabold text-white shadow-md shadow-blue-600/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {t(uiLang, 'analyzingBtn')}
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                {t(uiLang, 'analyzeBtn')}
              </>
            )}
          </motion.button>

          {!geminiConfigured && (
            <motion.button
              whileHover={{ scale: 1.005 }}
              whileTap={{ scale: 0.985 }}
              type="button"
              onClick={onLoadOfflineDemo}
              disabled={loading}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:border-amber-300 hover:bg-amber-50/40"
            >
              <Eye className="h-4 w-4 text-amber-600" />
              {t(uiLang, 'previewDemoBtn')}
            </motion.button>
          )}
        </div>
      </form>
    </motion.section>
  );
}
