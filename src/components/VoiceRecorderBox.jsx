import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Mic, Square, Trash2, Upload, Volume2 } from 'lucide-react';
import { t } from '../i18n/translations';
import { MAX_UPLOAD_BYTES } from '../utils/imageOptimizer';

export default function VoiceRecorderBox({ uiLang, audioData, onChangeAudio, onError }) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioLevels, setAudioLevels] = useState([18, 28, 42, 24, 36, 20, 32, 16]);

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const rafRef = useRef(null);
  const audioCtxRef = useRef(null);
  const audioInputRef = useRef(null);
  const activeUrlRef = useRef(null);

  useEffect(() => {
    activeUrlRef.current = audioData?.url || null;
  }, [audioData]);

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

  useEffect(() => {
    return () => {
      stopRecordingTracks();
      if (activeUrlRef.current) {
        URL.revokeObjectURL(activeUrlRef.current);
      }
    };
  }, []);

  async function startRecording() {
    onError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      onError(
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
        if (activeUrlRef.current) URL.revokeObjectURL(activeUrlRef.current);
        onChangeAudio({ blob, url, name: `voice-note.${ext}`, durationSec });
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
      onError(err?.message || 'Microphone access denied.');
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
    onError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      onError('Audio file is too large. Maximum allowed size is 25 MB.');
      e.target.value = '';
      return;
    }
    if (activeUrlRef.current) URL.revokeObjectURL(activeUrlRef.current);
    onChangeAudio({
      blob: file,
      url: URL.createObjectURL(file),
      name: file.name,
      durationSec: null,
    });
    e.target.value = '';
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
          <Volume2 className="h-4 w-4 text-blue-600" aria-hidden="true" />
          {t(uiLang, 'voiceTitle')}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {!isRecording ? (
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              aria-pressed={false}
              onClick={startRecording}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-rose-700"
            >
              <Mic className="h-3.5 w-3.5" aria-hidden="true" />
              {t(uiLang, 'recordVoice')}
            </motion.button>
          ) : (
            <button
              type="button"
              aria-pressed={true}
              onClick={stopRecording}
              className="animate-pulse-ring inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-rose-700 px-3 py-1.5 text-xs font-bold text-white"
            >
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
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
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            {t(uiLang, 'uploadAudio')}
          </motion.button>
          <input
            ref={audioInputRef}
            type="file"
            accept="audio/*"
            aria-label="Upload emergency voice recording file"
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
            role="status"
            aria-live="polite"
            className="mt-3 flex h-10 items-center justify-center gap-1.5 overflow-hidden rounded-lg bg-rose-50 px-4"
          >
            {audioLevels.map((lvl, idx) => (
              <span
                key={idx}
                style={{ height: `${lvl}%` }}
                className="w-1.5 rounded-full bg-rose-500 transition-all duration-100"
                aria-hidden="true"
              />
            ))}
            <span className="ml-2 text-xs font-semibold text-rose-800">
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
            {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
            <audio
              src={audioData.url}
              controls
              aria-label="Recorded or uploaded voice message playback"
              className="h-8 w-full min-w-0 flex-1"
            />
            <button
              type="button"
              onClick={() => {
                URL.revokeObjectURL(audioData.url);
                onChangeAudio(null);
              }}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-rose-50 hover:text-rose-700"
              aria-label="Remove voice note"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
