import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { PhoneCall, ExternalLink, Search, ShieldCheck, Globe, WifiOff } from 'lucide-react';
import { fetchResources } from '../services/apiClient';
import { safeExternalUrl, safePhoneHref } from '../utils/safeUrl';
import { OFFLINE_VERIFIED_RESOURCES } from '../data/fallbackResources';

const CATEGORIES = [
  { id: 'all', label: 'All Verified', label_hi: 'सभी सत्यापित' },
  { id: 'flood', label: 'Flood / Disaster', label_hi: 'बाढ़ / आपदा' },
  { id: 'road_accident', label: 'Road Accident', label_hi: 'सड़क दुर्घटना' },
  { id: 'medical', label: 'Medical', label_hi: 'चिकित्सा' },
  { id: 'missing_person', label: 'Missing Person', label_hi: 'लापता व्यक्ति' },
  { id: 'food_shortage', label: 'Food & Relief', label_hi: 'राशन / राहत' },
  { id: 'public_safety', label: 'Public Safety', label_hi: 'जन सुरक्षा' },
];

function filterOfflineResources(category, q) {
  let list = OFFLINE_VERIFIED_RESOURCES;
  if (category && category !== 'all') {
    list = list.filter((r) => r.categories.includes(category));
  }
  const cleanQ = (q || '').trim().toLowerCase();
  if (cleanQ) {
    list = list.filter(
      (r) =>
        r.name.toLowerCase().includes(cleanQ) ||
        r.name_hi.toLowerCase().includes(cleanQ) ||
        r.description.toLowerCase().includes(cleanQ) ||
        (r.phone && r.phone.includes(cleanQ))
    );
  }
  return list;
}

export default function ResourceDirectory({ uiLang }) {
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [resources, setResources] = useState([]);
  const [loadedKey, setLoadedKey] = useState('');
  const [usingOfflineFallback, setUsingOfflineFallback] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 180);
    return () => clearTimeout(timer);
  }, [query]);

  const activeKey = `${category}::${debouncedQuery}`;
  const loading = loadedKey !== activeKey;

  useEffect(() => {
    const controller = new AbortController();
    const reqKey = `${category}::${debouncedQuery}`;
    fetchResources(category, debouncedQuery, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setResources(data.resources || []);
        setUsingOfflineFallback(false);
        setLoadedKey(reqKey);
      })
      .catch((err) => {
        if (controller.signal.aborted || err?.name === 'AbortError') return;
        setUsingOfflineFallback(true);
        setLoadedKey(reqKey);
      });
    return () => {
      controller.abort();
    };
  }, [category, debouncedQuery]);

  const displayedResources = useMemo(
    () => (usingOfflineFallback ? filterOfflineResources(category, debouncedQuery) : resources),
    [usingOfflineFallback, category, debouncedQuery, resources]
  );

  return (
    <div className="mx-auto min-w-0 max-w-6xl space-y-5">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Verified Official Registry — Zero Fabricated Numbers
            </div>
            <h1 className="mt-2 text-xl font-extrabold text-slate-900">
              {uiLang === 'hi'
                ? 'सत्यापित आपातकालीन हेल्पलाइन और राहत पोर्टल'
                : 'Verified Emergency Helplines & Official Relief Portals'}
            </h1>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search verified emergency helplines"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={uiLang === 'hi' ? 'हेल्पलाइन या नंबर खोजें...' : 'Search 112, flood, child, NHAI...'}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>

        <div
          role="group"
          aria-label="Filter helplines by emergency category"
          className="mt-4 flex max-w-full gap-2 overflow-x-auto pb-1"
        >
          {CATEGORIES.map((cat) => (
            <motion.button
              key={cat.id}
              whileTap={{ scale: 0.96 }}
              type="button"
              aria-pressed={category === cat.id}
              onClick={() => setCategory(cat.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                category === cat.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {uiLang === 'hi' ? cat.label_hi : cat.label}
            </motion.button>
          ))}
        </div>
      </motion.div>

      {usingOfflineFallback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-950"
        >
          <WifiOff className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          Showing built-in verified offline emergency helplines while backend connection is unavailable.
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading verified helplines">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white p-5" />
          ))}
        </div>
      ) : displayedResources.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
          {uiLang === 'hi'
            ? 'खोज के लिए कोई सत्यापित हेल्पलाइन नहीं मिली। फ़िल्टर बदलें या आपातकाल में 112 पर कॉल करें।'
            : 'No verified helplines matched that filter. Reset filters or dial 112 in immediate emergencies.'}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {displayedResources.map((res, idx) => {
            const telHref = safePhoneHref(res.phone);
            const webHref = safeExternalUrl(res.url);
            return (
              <motion.div
                key={res.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.03, 0.25), duration: 0.3 }}
                whileHover={{ y: -3 }}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                      {res.type.replace(/_/g, ' ')}
                    </span>
                    {res.phone && (
                      <span className="font-mono-tech rounded-lg bg-rose-50 px-2.5 py-1 text-sm font-extrabold text-rose-700 ring-1 ring-rose-200">
                        {res.phone}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-3 text-sm font-bold text-slate-900">
                    {uiLang === 'hi' ? res.name_hi : res.name}
                  </h2>
                  {uiLang === 'both' && (
                    <p className="mt-0.5 text-xs font-medium text-slate-600">{res.name_hi}</p>
                  )}
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {uiLang === 'hi' ? res.description_hi : res.description}
                  </p>
                </div>

                <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3">
                  <p className="text-[11px] text-slate-600">{res.verificationNote}</p>
                  <div className="flex flex-wrap gap-2">
                    {telHref && (
                      <a
                        href={telHref}
                        className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-teal-800"
                      >
                        <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                        Call {res.phone}
                      </a>
                    )}
                    {webHref && (
                      <a
                        href={webHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                      >
                        <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                        Portal <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
