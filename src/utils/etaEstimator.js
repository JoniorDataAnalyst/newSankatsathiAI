/**
 * Context-aware planning ETA estimator for emergency responders.
 * Uses real OpenStreetMap nearest facility distances when geoBundle is resolved,
 * while strictly keeping CAD fleet tracking marked as inactive without authority permission.
 */

export function computeDispatchEstimates(
  analysis = {},
  locationHint = '',
  gpsCoords = null,
  geoBundle = null
) {
  const category = analysis.category || 'other';
  const urgency = analysis.urgency_level || 'MEDIUM';

  const combinedSignals = [
    ...(analysis.verified_facts || []),
    ...(analysis.unverified_inferences_and_risks || []),
    ...(analysis.extracted_entities?.immediate_hazards || []),
    ...(analysis.extracted_entities?.location_clues || []),
    analysis.executive_summary || '',
    locationHint || '',
  ]
    .join(' ')
    .toLowerCase();

  const hasSevereObstruction =
    /landslide|boulder|flood|water level|submerged|road.*block|highway.*jam|blocked|जाम|बाढ़|भूस्खलन|रास्ता बंद|कटा/.test(
      combinedSignals
    );
  const isHighwayOrMountain = /nh-|highway|toll|mountain|hill|ghat|राजमार्ग|हाईवे|पहाड़/.test(combinedSignals);

  let delayMin = 0;
  let delayMax = 0;
  const delayReasons = [];
  const delayReasonsHi = [];

  if (hasSevereObstruction) {
    delayMin += 8;
    delayMax += 22;
    delayReasons.push('Blocked/flooded/obstructed approach road detected');
    delayReasonsHi.push('सड़क बंद होने / जलभराव / मलबे के कारण देरी की संभावना');
  }
  if (isHighwayOrMountain) {
    delayMin += 5;
    delayMax += 15;
    delayReasons.push('Highway or remote mountain stretch distance factor');
    delayReasonsHi.push('हाईवे या दूरस्थ पहाड़ी मार्ग की दूरी का प्रभाव');
  }

  const urgencyPriorityBoost = urgency === 'CRITICAL' ? -2 : urgency === 'HIGH' ? 0 : 4;
  const nearest = geoBundle?.nearestByType || {};

  const computeWindow = (baseMin, baseMax, facility) => {
    if (facility && typeof facility.distanceKm === 'number') {
      // Real OSM distance-grounded calculation (22–38 km/h effective emergency corridor speed + dispatch prep)
      const speedFastKmh = hasSevereObstruction ? 22 : isHighwayOrMountain ? 40 : 34;
      const speedSlowKmh = hasSevereObstruction ? 12 : isHighwayOrMountain ? 24 : 20;
      const prepMin = 3;
      const travelMin = Math.round((facility.distanceKm / speedFastKmh) * 60) + prepMin;
      const travelMax =
        Math.round((facility.distanceKm / speedSlowKmh) * 60) + prepMin + (hasSevereObstruction ? 12 : 4);
      const min = Math.max(4, travelMin + urgencyPriorityBoost);
      const max = Math.max(min + 5, travelMax);
      return { min, max, grounded: true, facility };
    }

    const min = Math.max(5, baseMin + delayMin + urgencyPriorityBoost);
    const max = Math.max(min + 5, baseMax + delayMax + Math.max(0, urgencyPriorityBoost));
    return { min, max, grounded: false, facility: null };
  };

  const locQuery = (
    gpsCoords
      ? `${gpsCoords.lat},${gpsCoords.lng}`
      : geoBundle?.center
      ? `${geoBundle.center.lat},${geoBundle.center.lon}`
      : locationHint || ''
  ).trim();

  const mapsDirections = (placeType, facility) => {
    if (facility?.directionsUrl) return facility.directionsUrl;
    return locQuery
      ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
          `${placeType} near ${locQuery}`
        )}&destination=${encodeURIComponent(locQuery)}&travelmode=driving`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${placeType} near me`)}`;
  };

  const policeWin = computeWindow(8, 16, nearest.police);
  const ambWin = computeWindow(10, 20, nearest.hospital);
  const rescueWin = computeWindow(14, 28, nearest.fire || nearest.shelter);

  const units = [
    {
      id: 'police',
      service: 'Police Response (PCR / 112)',
      service_hi: 'पुलिस सहायता (PCR / 112)',
      number: '112',
      eta: policeWin,
      priority:
        category === 'public_safety' || category === 'road_accident' || category === 'missing_person'
          ? 'Primary'
          : 'Support',
      mapsUrl: mapsDirections('police station', nearest.police),
      accent: 'blue',
    },
    {
      id: 'ambulance',
      service: 'Emergency Ambulance (108)',
      service_hi: 'आपातकालीन एम्बुलेंस (108)',
      number: '108',
      eta: ambWin,
      priority:
        category === 'medical' || category === 'road_accident' || category === 'flood'
          ? 'Primary'
          : 'Standby',
      mapsUrl: mapsDirections('emergency hospital', nearest.hospital),
      accent: 'rose',
    },
    {
      id: 'rescue',
      service: category === 'flood' ? 'Disaster / SDRF Rescue (1077)' : 'Fire & Heavy Rescue (101)',
      service_hi: category === 'flood' ? 'आपदा / SDRF बचाव (1077)' : 'फायर एवं रेस्क्यू टीम (101)',
      number: category === 'flood' ? '1077' : '101',
      eta: rescueWin,
      priority:
        hasSevereObstruction || category === 'flood' || category === 'fire_hazard'
          ? 'Primary'
          : 'Standby',
      mapsUrl: mapsDirections('fire station', nearest.fire || nearest.shelter),
      accent: 'amber',
    },
  ];

  return {
    isLiveCadActive: false,
    isDistanceGrounded: Boolean(policeWin.grounded || ambWin.grounded || rescueWin.grounded),
    hasSevereObstruction,
    delayReasons,
    delayReasonsHi,
    units,
  };
}
