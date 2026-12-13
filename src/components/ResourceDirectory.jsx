import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { PhoneCall, ExternalLink, Search, ShieldCheck, Globe } from 'lucide-react';
import { fetchResources } from '../services/apiClient';

const CATEGORIES = [
  { id: 'all', label: 'All Verified', label_hi: 'सभी सत्यापित' },
  { id: 'flood', label: 'Flood / Disaster', label_hi: 'बाढ़ / आपदा' },
  { id: 'road_accident', label: 'Road Accident', label_hi: 'सड़क दुर्घटना' },
  { id: 'medical', label: 'Medical', label_hi: 'चिकित्सा' },
  { id: 'missing_person', label: 'Missing Person', label_hi: 'लापता व्यक्ति' },
  { id: 'food_shortage', label: 'Food & Relief', label_hi: 'राशन / राहत' },
  { id: 'public_safety', label: 'Public Safety', label_hi: 'जन सुरक्षा' },
];

export default function ResourceDirectory({ uiLang }) {
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchResources(category, query)
      .then((data) => {
        if (active) setResources(data.resources || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category, query]);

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
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified Official Registry — Zero Fabricated Numbers
            </div>
            <h1 className="mt-2 text-xl font-extrabold text-slate-900">
              {uiLang === 'hi'
                ? 'सत्यापित आपातकालीन हेल्पलाइन और राहत पोर्टल'
                : 'Verified Emergency Helplines & Official Relief Portals'}
            </h1>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={uiLang === 'hi' ? 'हेल्पलाइन या नंबर खोजें...' : 'Search 112, flood, child, NHAI...'}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 flex max-w-full gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <motion.button
              key={cat.id}
              whileTap={{ scale: 0.96 }}
              type="button"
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

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white p-5" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {resources.map((res, idx) => (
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
                <h3 className="mt-3 text-sm font-bold text-slate-900">
                  {uiLang === 'hi' ? res.name_hi : res.name}
                </h3>
                {uiLang === 'both' && (
                  <p className="mt-0.5 text-xs font-medium text-slate-600">{res.name_hi}</p>
                )}
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {uiLang === 'hi' ? res.description_hi : res.description}
                </p>
              </div>

              <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3">
                <p className="text-[11px] text-slate-500">{res.verificationNote}</p>
                <div className="flex flex-wrap gap-2">
                  {res.phone && (
                    <a
                      href={`tel:${res.phone}`}
                      className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-teal-700"
                    >
                      <PhoneCall className="h-3.5 w-3.5" />
                      Call {res.phone}
                    </a>
                  )}
                  {res.url && (
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      Portal <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
