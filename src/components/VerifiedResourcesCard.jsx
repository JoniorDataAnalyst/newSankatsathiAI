import React from 'react';
import { motion } from 'motion/react';
import { ExternalLink, MapPin, PhoneCall, ShieldCheck } from 'lucide-react';
import { t } from '../i18n/translations';
import { safeExternalUrl, safePhoneHref } from '../utils/safeUrl';

export default function VerifiedResourcesCard({ resourceBundle, uiLang }) {
  const resources = resourceBundle?.resources || [];
  const localSearchLinks = resourceBundle?.localSearchLinks || [];

  return (
    <section
      aria-label="Verified Emergency Resources"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">
          {t(uiLang, 'verifiedResources')}
        </h3>
        <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-bold text-teal-800">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {t(uiLang, 'noFabricationBadge')}
        </span>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {resources.map((res) => {
          const telHref = safePhoneHref(res.phone);
          const webHref = safeExternalUrl(res.url);
          return (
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
                {telHref && (
                  <a
                    href={telHref}
                    className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-teal-800"
                  >
                    <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" /> Call {res.phone}
                  </a>
                )}
                {webHref && (
                  <a
                    href={webHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                  >
                    Portal <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {localSearchLinks.length > 0 && (
        <div className="mt-4 border-t border-slate-100 pt-3">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-600">
            {t(uiLang, 'nearbySearch')}
          </p>
          <div className="flex flex-wrap gap-2">
            {localSearchLinks.map((lnk) => {
              const mapHref = safeExternalUrl(lnk.mapsUrl);
              if (!mapHref) return null;
              return (
                <a
                  key={lnk.label}
                  href={mapHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:border-blue-300 hover:bg-blue-50"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {uiLang === 'hi' ? lnk.label_hi : lnk.label}
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] text-slate-600">
            {uiLang === 'hi'
              ? resourceBundle?.internationalNote_hi
              : resourceBundle?.internationalNote}
          </p>
        </div>
      )}
    </section>
  );
}
