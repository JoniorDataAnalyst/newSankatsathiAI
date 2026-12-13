import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Navigation, ExternalLink, Compass, AlertCircle } from 'lucide-react';
import { safeExternalUrl } from '../utils/safeUrl';

const TYPE_META = {
  hospital: { label: 'Hospitals', label_hi: 'अस्पताल', color: '#E11D48', badge: 'bg-rose-100 text-rose-800' },
  police: { label: 'Police', label_hi: 'पुलिस', color: '#2563EB', badge: 'bg-blue-100 text-blue-800' },
  fire: { label: 'Fire & Rescue', label_hi: 'दमकल', color: '#D97706', badge: 'bg-amber-100 text-amber-800' },
  shelter: { label: 'Shelters', label_hi: 'आश्रय', color: '#0D9488', badge: 'bg-teal-100 text-teal-800' },
};

function buildSafePopupElement(titleText, subtitleText, linkUrl = null) {
  const wrapper = document.createElement('div');
  wrapper.style.fontSize = '12px';
  wrapper.style.lineHeight = '1.4';

  const strong = document.createElement('strong');
  strong.textContent = titleText;
  wrapper.appendChild(strong);

  wrapper.appendChild(document.createElement('br'));

  const subSpan = document.createElement('span');
  subSpan.textContent = subtitleText;
  wrapper.appendChild(subSpan);

  const safeHref = safeExternalUrl(linkUrl);
  if (safeHref) {
    wrapper.appendChild(document.createElement('br'));
    const anchor = document.createElement('a');
    anchor.href = safeHref;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.style.color = '#2563EB';
    anchor.style.fontWeight = '600';
    anchor.textContent = 'Open Directions ↗';
    wrapper.appendChild(anchor);
  }

  return wrapper;
}

export default function CrisisMapCard({ geoBundle, uiLang, onAddLocationGps }) {
  const [filter, setFilter] = useState('all');
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);

  const center = geoBundle?.center;
  const filteredFacilities = useMemo(() => {
    const list = geoBundle?.facilities || [];
    return filter === 'all' ? list : list.filter((f) => f.type === filter);
  }, [geoBundle?.facilities, filter]);
  const facilities = geoBundle?.facilities || [];

  useEffect(() => {
    if (!center || !mapContainerRef.current) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(mapContainerRef.current, {
      center: [center.lat, center.lon],
      zoom: 13,
      scrollWheelZoom: false,
    });
    mapInstanceRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const incidentCircle = L.circleMarker([center.lat, center.lon], {
      radius: 11,
      color: '#9F1239',
      weight: 3,
      fillColor: '#E11D48',
      fillOpacity: 0.9,
    }).addTo(map);

    const centerLabel = center.displayName || `${center.lat}, ${center.lon}`;
    incidentCircle.bindPopup(buildSafePopupElement('Incident Location', centerLabel));

    const bounds = L.latLngBounds([[center.lat, center.lon]]);

    for (const fac of filteredFacilities.slice(0, 10)) {
      const meta = TYPE_META[fac.type] || TYPE_META.shelter;
      const marker = L.circleMarker([fac.lat, fac.lon], {
        radius: 8,
        color: '#FFFFFF',
        weight: 2,
        fillColor: meta.color,
        fillOpacity: 0.92,
      }).addTo(map);

      marker.bindPopup(
        buildSafePopupElement(
          fac.name || meta.label,
          `${meta.label} • ${fac.distanceKm} km away`,
          fac.directionsUrl
        )
      );
      bounds.extend([fac.lat, fac.lon]);
    }

    if (filteredFacilities.length > 0) {
      map.fitBounds(bounds.pad(0.22), { maxZoom: 14 });
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [center, filteredFacilities]);

  if (!center) {
    return (
      <section
        aria-label="Nearby Emergency Facilities Map Placeholder"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                {uiLang === 'hi' ? 'लाइव नज़दीकी सुविधा मानचित्र (OpenStreetMap)' : 'Live Nearby Facility Map (OpenStreetMap)'}
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">
                {geoBundle?.note ||
                  'Provide a city/town name or attach GPS to automatically map real nearby hospitals, police stations, and shelters.'}
              </p>
            </div>
          </div>

          {onAddLocationGps && (
            <button
              type="button"
              onClick={onAddLocationGps}
              className="no-print inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700"
            >
              <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
              {uiLang === 'hi' ? 'GPS से नज़दीकी मदद खोजें' : 'Use My GPS to Map Facilities'}
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Live Nearby Emergency Facilities Map"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900 sm:text-base">
              <MapPin className="h-4 w-4 text-rose-600" aria-hidden="true" />
              {uiLang === 'hi' ? 'नज़दीकी सत्यापित सुविधाएं (OpenStreetMap)' : 'Live Nearby Emergency Facilities (OpenStreetMap)'}
            </h3>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
              {facilities.length} Real Locations Mapped
            </span>
          </div>
          <p className="mt-1 line-clamp-1 text-[11px] text-slate-600">
            Center: {center.displayName} ({center.lat.toFixed(4)}, {center.lon.toFixed(4)})
          </p>
        </div>

        <div className="no-print flex flex-wrap gap-1.5" role="group" aria-label="Filter mapped facilities">
          <button
            type="button"
            aria-pressed={filter === 'all'}
            onClick={() => setFilter('all')}
            className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
              filter === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All ({facilities.length})
          </button>
          {Object.entries(TYPE_META).map(([key, meta]) => {
            const count = facilities.filter((f) => f.type === key).length;
            if (!count) return null;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                  filter === key ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {uiLang === 'hi' ? meta.label_hi : meta.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Leaflet Map Container */}
      <div
        ref={mapContainerRef}
        role="region"
        aria-label="Interactive OpenStreetMap showing incident and nearby hospitals or police stations"
        className="mt-3 h-56 w-full overflow-hidden rounded-xl border border-slate-200 sm:h-64"
        style={{ zIndex: 1 }}
      />

      {filteredFacilities.length > 0 ? (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {filteredFacilities.slice(0, 6).map((fac) => {
            const meta = TYPE_META[fac.type] || TYPE_META.shelter;
            const safeDir = safeExternalUrl(fac.directionsUrl);
            return (
              <div
                key={fac.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${meta.badge}`}>
                      {meta.label}
                    </span>
                    <span className="font-mono-tech text-[11px] font-bold text-slate-700">
                      {fac.distanceKm} km
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs font-bold text-slate-900">{fac.name}</p>
                </div>
                {safeDir && (
                  <a
                    href={safeDir}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="no-print inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-blue-700 hover:border-blue-400 hover:bg-blue-50"
                  >
                    Route <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <span>{geoBundle?.note || 'No mapped facilities in this filter within 12 km.'}</span>
        </div>
      )}
    </section>
  );
}
