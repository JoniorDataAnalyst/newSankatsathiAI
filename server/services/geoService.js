/**
 * Real-world geospatial resolver using OpenStreetMap Nominatim + Overpass API.
 * Strictly zero fabricated coordinates or fake facilities, with bounded TTL caching.
 */

const VAGUE_CLUE_PATTERNS = /^(near school|school|blocked.*road|low-lying.*|main road|unknown|na|none)$/i;
const GEO_CACHE = new Map();
const GEO_CACHE_TTL_MS = 10 * 60 * 1000;
const GEO_CACHE_MAX_ENTRIES = 100;

export function clearGeoCache() {
  GEO_CACHE.clear();
}

export function isValidCoordinatePair(lat, lon) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lon) <= 180
  );
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function extractGpsFromText(text = '') {
  const match = String(text).match(/(-?\d{1,2}\.\d{3,7})\s*,\s*(-?\d{1,3}\.\d{3,7})/);
  if (!match) return null;
  const lat = Number(match[1]);
  const lon = Number(match[2]);
  if (!isValidCoordinatePair(lat, lon)) {
    return null;
  }
  return { lat, lon, displayName: `GPS (${lat.toFixed(5)}, ${lon.toFixed(5)})`, source: 'gps' };
}

export async function geocodeLocation(locationHint = '', locationClues = [], fetchImpl = fetch) {
  const directGps = extractGpsFromText(locationHint);
  if (directGps) return directGps;

  const candidates = [locationHint, ...(locationClues || [])]
    .map((s) => String(s || '').trim().slice(0, 180))
    .filter((s) => s.length >= 3 && !VAGUE_CLUE_PATTERNS.test(s));

  if (!candidates.length) return null;

  for (const query of candidates.slice(0, 2)) {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}`;
      const res = await fetchImpl(url, {
        headers: { 'User-Agent': 'SankatSetuAI/1.0 (Crisis-Response-Prototype)' },
        signal: AbortSignal.timeout(4500),
      });
      if (!res.ok) continue;
      const items = await res.json();
      if (Array.isArray(items) && items.length > 0) {
        const top = items[0];
        const lat = Number(top.lat);
        const lon = Number(top.lon);
        if (isValidCoordinatePair(lat, lon)) {
          return {
            lat,
            lon,
            displayName: top.display_name || query,
            source: 'nominatim',
          };
        }
      }
    } catch {
      // Try next candidate or degrade gracefully
    }
  }

  return null;
}

function classifyOsmTag(tags = {}) {
  if (tags.amenity === 'hospital' || tags.amenity === 'clinic' || tags.healthcare === 'hospital') return 'hospital';
  if (tags.amenity === 'police') return 'police';
  if (tags.amenity === 'fire_station') return 'fire';
  if (tags.amenity === 'shelter' || tags.amenity === 'community_centre' || tags.social_facility === 'shelter') {
    return 'shelter';
  }
  return null;
}

export async function findNearbyOsmFacilities(lat, lon, radiusMeters = 12000, fetchImpl = fetch) {
  const safeLat = Number(lat);
  const safeLon = Number(lon);
  const safeRadius = Math.max(500, Math.min(25000, Math.round(Number(radiusMeters) || 12000)));
  if (!isValidCoordinatePair(safeLat, safeLon)) {
    return { status: 'invalid_coordinates', facilities: [], nearestByType: {} };
  }

  const query = `
[out:json][timeout:6];
(
  node["amenity"~"^(hospital|clinic|police|fire_station|community_centre|shelter)$"](around:${safeRadius},${safeLat},${safeLon});
  way["amenity"~"^(hospital|clinic|police|fire_station|community_centre|shelter)$"](around:${safeRadius},${safeLat},${safeLon});
);
out center 40;
`.trim();

  try {
    const res = await fetchImpl('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        'User-Agent': 'SankatSetuAI/1.0',
      },
      body: `data=${encodeURIComponent(query)}`,
      signal: AbortSignal.timeout(6500),
    });
    if (!res.ok) return { status: 'overpass_unavailable', facilities: [], nearestByType: {} };
    const data = await res.json();
    const elements = Array.isArray(data?.elements) ? data.elements : [];

    const seenNames = new Set();
    const facilities = [];

    for (const el of elements) {
      const type = classifyOsmTag(el.tags);
      if (!type) continue;
      const elLat = Number(el.lat ?? el.center?.lat);
      const elLon = Number(el.lon ?? el.center?.lon);
      if (!isValidCoordinatePair(elLat, elLon)) continue;

      const name = el.tags?.name || el.tags?.['name:en'] || el.tags?.['name:hi'] || `${type.toUpperCase()} Facility`;
      const dedupeKey = `${type}:${name.toLowerCase()}`;
      if (seenNames.has(dedupeKey)) continue;
      seenNames.add(dedupeKey);

      const distanceKm = haversineKm(safeLat, safeLon, elLat, elLon);
      facilities.push({
        id: `${el.type}-${el.id}`,
        type,
        name,
        lat: elLat,
        lon: elLon,
        distanceKm,
        phone: el.tags?.phone || el.tags?.['contact:phone'] || null,
        address: el.tags?.['addr:full'] || el.tags?.['addr:street'] || null,
        directionsUrl: `https://www.google.com/maps/dir/?api=1&origin=${safeLat},${safeLon}&destination=${elLat},${elLon}&travelmode=driving`,
      });
    }

    facilities.sort((a, b) => a.distanceKm - b.distanceKm);

    const nearestByType = {};
    for (const f of facilities) {
      if (!nearestByType[f.type]) {
        nearestByType[f.type] = f;
      }
    }

    return {
      status: facilities.length > 0 ? 'resolved' : 'none_found_nearby',
      facilities: facilities.slice(0, 12),
      nearestByType,
    };
  } catch {
    return { status: 'overpass_unavailable', facilities: [], nearestByType: {} };
  }
}

async function findNearbyNominatimFallback(lat, lon, radiusKm = 20, fetchImpl = fetch) {
  const safeLat = Number(lat);
  const safeLon = Number(lon);
  if (!isValidCoordinatePair(safeLat, safeLon)) {
    return { status: 'invalid_coordinates', facilities: [], nearestByType: {} };
  }

  const delta = radiusKm / 111;
  const viewbox = `${(safeLon - delta).toFixed(4)},${(safeLat + delta).toFixed(4)},${(safeLon + delta).toFixed(4)},${(safeLat - delta).toFixed(4)}`;
  const queries = [
    { type: 'hospital', term: 'hospital' },
    { type: 'police', term: 'police station' },
    { type: 'fire', term: 'fire station' },
  ];

  const facilities = [];
  const seen = new Set();

  await Promise.all(
    queries.map(async ({ type, term }) => {
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=4&bounded=1&viewbox=${viewbox}&q=${encodeURIComponent(term)}`;
        const res = await fetchImpl(url, {
          headers: { 'User-Agent': 'SankatSetuAI/1.0 (Crisis-Response-Prototype)' },
          signal: AbortSignal.timeout(4500),
        });
        if (!res.ok) return;
        const items = await res.json();
        if (!Array.isArray(items)) return;
        for (const item of items) {
          const elLat = Number(item.lat);
          const elLon = Number(item.lon);
          if (!isValidCoordinatePair(elLat, elLon)) continue;
          const name = String(item.display_name || term).split(',')[0].trim();
          const key = `${type}:${name.toLowerCase()}`;
          if (seen.has(key)) continue;
          seen.add(key);
          facilities.push({
            id: `nom-${item.place_id}`,
            type,
            name,
            lat: elLat,
            lon: elLon,
            distanceKm: haversineKm(safeLat, safeLon, elLat, elLon),
            phone: null,
            address: item.display_name || null,
            directionsUrl: `https://www.google.com/maps/dir/?api=1&origin=${safeLat},${safeLon}&destination=${elLat},${elLon}&travelmode=driving`,
          });
        }
      } catch {
        // ignore single category failure
      }
    })
  );

  facilities.sort((a, b) => a.distanceKm - b.distanceKm);
  const nearestByType = {};
  for (const f of facilities) {
    if (!nearestByType[f.type]) nearestByType[f.type] = f;
  }

  return {
    status: facilities.length > 0 ? 'resolved' : 'none_found_nearby',
    facilities: facilities.slice(0, 12),
    nearestByType,
  };
}

export async function resolveCrisisGeoContext(locationHint = '', locationClues = [], fetchImpl = fetch) {
  const cacheKey = `${String(locationHint).trim().toLowerCase()}|${(locationClues || [])
    .slice(0, 3)
    .map((c) => String(c).trim().toLowerCase())
    .join('|')}`;
  const now = Date.now();
  const cached = GEO_CACHE.get(cacheKey);
  if (cached && now < cached.expiresAt) {
    return cached.value;
  }

  const center = await geocodeLocation(locationHint, locationClues, fetchImpl);
  if (!center) {
    return {
      status: 'location_ambiguous',
      center: null,
      facilities: [],
      nearestByType: {},
      note: 'Provide a city/landmark or enable GPS to map real nearby hospitals, police, and shelters.',
    };
  }

  let nearby = await findNearbyOsmFacilities(center.lat, center.lon, 12000, fetchImpl);
  if (nearby.facilities.length === 0) {
    nearby = await findNearbyNominatimFallback(center.lat, center.lon, 25, fetchImpl);
  }
  const result = {
    status: nearby.status,
    center,
    facilities: nearby.facilities,
    nearestByType: nearby.nearestByType,
    note:
      nearby.facilities.length > 0
        ? `Mapped ${nearby.facilities.length} real OpenStreetMap emergency facilities nearby.`
        : 'Location mapped; nearby OpenStreetMap facility records are sparse or temporarily unavailable.',
  };

  if (GEO_CACHE.size >= GEO_CACHE_MAX_ENTRIES) {
    const oldestKey = GEO_CACHE.keys().next().value;
    if (oldestKey !== undefined) GEO_CACHE.delete(oldestKey);
  }
  GEO_CACHE.set(cacheKey, { value: result, expiresAt: now + GEO_CACHE_TTL_MS });
  return result;
}
