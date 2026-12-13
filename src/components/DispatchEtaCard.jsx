import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Clock,
  Lock,
  Navigation,
  ShieldAlert,
  Radio,
  CheckCircle2,
  ExternalLink,
  Info,
  AlertTriangle,
} from 'lucide-react';
import { computeDispatchEstimates } from '../utils/etaEstimator';
import { safeExternalUrl } from '../utils/safeUrl';

export default function DispatchEtaCard({ analysis, locationHint, geoBundle, uiLang }) {
  const [gpsCoords, setGpsCoords] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('idle');
  const [showCadDetails, setShowCadDetails] = useState(false);

  const etaData = computeDispatchEstimates(analysis, locationHint, gpsCoords, geoBundle);

  function requestGpsPermission() {
    if (!navigator.geolocation) {
      setGpsStatus('denied');
      return;
    }
    setGpsStatus('requesting');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({
          lat: pos.coords.latitude.toFixed(5),
          lng: pos.coords.longitude.toFixed(5),
        });
        setGpsStatus('granted');
      },
      () => {
        setGpsStatus('denied');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  return (
    <section
      aria-label="Estimated Dispatch and Arrival Window"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900 sm:text-base">
              <Clock className="h-4 w-4 text-blue-600" aria-hidden="true" />
              {uiLang === 'hi'
                ? 'पुलिस, एम्बुलेंस व रेस्क्यू पहुँचने का अनुमानित समय (ETA)'
                : 'Estimated Dispatch & Arrival Window (ETA)'}
            </h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-900">
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
              {etaData.isDistanceGrounded
                ? uiLang === 'hi'
                  ? 'दूरी-आधारित अनुमान (लाइव CAD नहीं)'
                  : 'Distance-Grounded Estimate'
                : uiLang === 'hi'
                ? 'केवल अनुमान (लाइव CAD नहीं)'
                : 'Planning Estimate Only'}
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
            {uiLang === 'hi'
              ? 'यह स्थिति की गंभीरता और सड़क बाधा के आधार पर एक मोटा अंदाज़ा है। लाइव वाहन ट्रैकिंग आधिकारिक 112/ERSS अनुमति (Permission) मिलने पर सक्रिय होगी।'
              : 'Approximate planning window based on urgency & road obstructions. Live unit tracking activates only after official 112/ERSS dispatch API permission.'}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={requestGpsPermission}
            disabled={gpsStatus === 'requesting'}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              gpsStatus === 'granted'
                ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'bg-slate-900 text-white hover:bg-blue-700'
            }`}
          >
            {gpsStatus === 'granted' ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                GPS Route Active
              </>
            ) : gpsStatus === 'requesting' ? (
              'Requesting GPS...'
            ) : (
              <>
                <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                {uiLang === 'hi' ? 'GPS अनुमति दें (लाइव ट्रैफ़िक)' : 'Allow GPS (Live Traffic ETA)'}
              </>
            )}
          </motion.button>

          <button
            type="button"
            aria-expanded={showCadDetails}
            aria-controls="cad-permission-details"
            onClick={() => setShowCadDetails((v) => !v)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <Lock className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
            <span>{uiLang === 'hi' ? '112 लाइव API: अनुमति लंबित' : '112 CAD API: Locked'}</span>
            <Info className="h-3 w-3 text-slate-600" aria-hidden="true" />
          </button>
        </div>
      </div>

      {gpsStatus === 'granted' && gpsCoords && (
        <div
          role="status"
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[11px] text-emerald-900"
        >
          <span>
            <strong>Device GPS Locked:</strong>{' '}
            <code className="font-mono-tech">{gpsCoords.lat}, {gpsCoords.lng}</code> — &ldquo;Live Traffic Route&rdquo; buttons below now open real-time Maps driving times.
          </span>
        </div>
      )}
      {gpsStatus === 'denied' && (
        <div
          role="status"
          className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900"
        >
          Location permission denied or unavailable. Estimates continue using text/photo clues; allow browser GPS anytime for live Maps traffic routing.
        </div>
      )}

      <AnimatePresence>
        {showCadDetails && (
          <motion.div
            id="cad-permission-details"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-3 overflow-hidden"
          >
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-xs text-indigo-950">
              <div className="flex items-start gap-2">
                <Radio className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
                <div>
                  <p className="font-bold">
                    {uiLang === 'hi'
                      ? 'लाइव पुलिस / एम्बुलेंस ट्रैकिंग कैसे सक्रिय होगी?'
                      : 'How Live Police / Ambulance Tracking Activates After Authority Permission'}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed opacity-90">
                    {uiLang === 'hi'
                      ? 'सुरक्षा और गोपनीयता नियमों के कारण असली PCR वैन और 108 एम्बुलेंस की लाइव GPS लोकेशन केवल सरकारी 112 ERSS / State EMS Computer-Aided Dispatch (CAD) API अनुमति मिलने के बाद ही दिखती है। तब तक यह पैनल सटीक अनुमान और Google Maps लाइव ट्रैफ़िक रूट लिंक देता है — कोई नकली लोकेशन नहीं दिखाता।'
                      : 'Real-time PCR van and 108 ambulance GPS telemetry requires authorized integration with official 112 ERSS / State EMS Computer-Aided Dispatch (CAD) APIs. Until those authority permissions are connected, SankatSetu AI shows transparent planning windows and real Google Maps traffic routes rather than simulating fake live vehicles.'}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {etaData.delayReasons.length > 0 && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200/80 bg-rose-50/60 px-3 py-2 text-[11px] text-rose-900">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" aria-hidden="true" />
          <div>
            <strong>{uiLang === 'hi' ? 'अतिरिक्त देरी कारक:' : 'Route Delay Factors Included:'}</strong>{' '}
            {(uiLang === 'hi' ? etaData.delayReasonsHi : etaData.delayReasons).join(' • ')}
          </div>
        </div>
      )}

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {etaData.units.map((u) => {
          const ringCls =
            u.accent === 'rose'
              ? 'border-rose-200 bg-rose-50/40'
              : u.accent === 'amber'
              ? 'border-amber-200 bg-amber-50/40'
              : 'border-blue-200 bg-blue-50/40';
          const barCls =
            u.accent === 'rose'
              ? 'bg-rose-500'
              : u.accent === 'amber'
              ? 'bg-amber-500'
              : 'bg-blue-600';
          const safeMapUrl = safeExternalUrl(u.mapsUrl);

          return (
            <div key={u.id} className={`flex flex-col justify-between rounded-xl border p-3.5 ${ringCls}`}>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-white/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-700 ring-1 ring-slate-200">
                    {u.priority}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600">
                    <Lock className="h-2.5 w-2.5" aria-hidden="true" /> Est. Only
                  </span>
                </div>

                <h4 className="mt-2 text-xs font-extrabold text-slate-900">
                  {uiLang === 'hi' ? u.service_hi : u.service}
                </h4>

                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="font-mono-tech text-lg font-extrabold text-slate-900">
                    ~{u.eta.min}–{u.eta.max}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-600">
                    {uiLang === 'hi' ? 'मिनट (अनुमान)' : 'min (est.)'}
                  </span>
                </div>

                {u.eta.facility && (
                  <p className="mt-1 truncate text-[10px] font-semibold text-slate-600" title={u.eta.facility.name}>
                    Nearest: {u.eta.facility.name} ({u.eta.facility.distanceKm} km)
                  </p>
                )}

                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/80 ring-1 ring-slate-200/70">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(92, Math.max(25, 100 - u.eta.min * 1.5))}%` }}
                    transition={{ duration: 0.7, ease: 'easeOut' }}
                    className={`h-full rounded-full ${barCls} opacity-80`}
                  />
                </div>
              </div>

              {safeMapUrl && (
                <a
                  href={safeMapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="no-print mt-3 inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg border border-slate-300/80 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:border-blue-400 hover:text-blue-700"
                >
                  <Navigation className="h-3 w-3" aria-hidden="true" />
                  {gpsStatus === 'granted'
                    ? uiLang === 'hi'
                      ? 'लाइव ट्रैफ़िक रूट'
                      : 'Live Traffic Route'
                    : uiLang === 'hi'
                    ? 'Maps रूट जांचें'
                    : 'Check Maps Route'}
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
