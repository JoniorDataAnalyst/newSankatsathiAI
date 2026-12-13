/**
 * Curated registry of REAL, verified emergency helplines & official relief portals.
 * Never fabricate local phone numbers, NGOs, or unverified shelter addresses.
 */

export const VERIFIED_RESOURCES = [
  {
    id: '112_national_emergency',
    name: '112 — National Emergency Response (ERSS)',
    name_hi: '112 — राष्ट्रीय आपातकालीन सेवा (पुलिस, दमकल, एम्बुलेंस)',
    phone: '112',
    url: 'https://112.gov.in/',
    type: 'emergency_line',
    categories: ['general', 'flood', 'road_accident', 'medical', 'public_safety', 'fire_hazard', 'missing_person'],
    description: 'Single pan-India toll-free emergency number connecting Police, Fire, and Ambulance dispatchers.',
    description_hi: 'पूरे भारत में पुलिस, फायर ब्रिगेड और एम्बुलेंस के लिए एकीकृत टोल-फ्री आपातकालीन नंबर।',
    verificationNote: 'Official Government of India ERSS helpline (112.gov.in). Also functions as emergency number across EU.',
  },
  {
    id: '108_ambulance',
    name: '108 — Emergency Medical & Trauma Ambulance',
    name_hi: '108 — आपातकालीन एम्बुलेंस और चिकित्सा सहायता',
    phone: '108',
    url: null,
    type: 'emergency_line',
    categories: ['medical', 'road_accident', 'flood', 'fire_hazard', 'public_safety'],
    description: '24/7 emergency ambulance and pre-hospital trauma response across most Indian states.',
    description_hi: 'दुर्घटना, गंभीर बीमारी और आपातकालीन चिकित्सा सहायता के लिए 24x7 एम्बुलेंस सेवा।',
    verificationNote: 'Official state-operated Emergency Medical Response service across India.',
  },
  {
    id: '1070_state_disaster',
    name: '1070 — State Disaster Control Room (SDMA)',
    name_hi: '1070 — राज्य आपदा नियंत्रण कक्ष',
    phone: '1070',
    url: 'https://ndma.gov.in/',
    type: 'disaster_control',
    categories: ['flood', 'fire_hazard', 'food_shortage', 'general'],
    description: 'State-level Emergency Operations Centre for floods, cyclones, rescue coordination, and relief camps.',
    description_hi: 'बाढ़, भूस्खलन, चक्रवात और राहत शिविर समन्वय के लिए राज्य आपदा नियंत्रण कक्ष।',
    verificationNote: 'Official NDMA / State Disaster Management Authority control line (ndma.gov.in).',
  },
  {
    id: '1077_district_disaster',
    name: '1077 — District Emergency Operations Centre (DEOC)',
    name_hi: '1077 — जिला आपदा नियंत्रण कक्ष',
    phone: '1077',
    url: 'https://ndma.gov.in/',
    type: 'disaster_control',
    categories: ['flood', 'food_shortage', 'general', 'public_safety'],
    description: 'District Magistrate / Collector emergency desk for local flood evacuation, shelters, and ration relief.',
    description_hi: 'जिला स्तर पर बचाव, आश्रय (शेल्टर) और राशन सहायता के लिए जिला आपदा कक्ष।',
    verificationNote: 'Official Indian district emergency helpline operated via District Collectorate.',
  },
  {
    id: '1078_ndma_helpline',
    name: '1078 — NDMA Disaster Helpline',
    name_hi: '1078 — राष्ट्रीय आपदा प्रबंधन प्राधिकरण (NDMA) हेल्पलाइन',
    phone: '1078',
    url: 'https://ndma.gov.in/',
    type: 'disaster_control',
    categories: ['flood', 'fire_hazard', 'general'],
    description: 'National Disaster Management Authority toll-free helpline for disaster updates and coordination.',
    description_hi: 'आपदा संबंधी जानकारी और सहायता समन्वय के लिए NDMA टोल-फ्री हेल्पलाइन।',
    verificationNote: 'Official NDMA toll-free helpline.',
  },
  {
    id: '1098_childline',
    name: '1098 — Childline India (24x7 Child Protection)',
    name_hi: '1098 — चाइल्डलाइन इंडिया (संकट में बच्चों की मदद)',
    phone: '1098',
    url: 'https://www.childlineindia.org/',
    type: 'emergency_line',
    categories: ['missing_person', 'flood', 'food_shortage', 'public_safety', 'medical'],
    description: '24/7 toll-free national helpline for children in distress, stranded minors, or missing children.',
    description_hi: 'संकट में फंसे, लापता या सहायता के ज़रूरतमंद बच्चों के लिए 24x7 टोल-फ्री हेल्पलाइन।',
    verificationNote: 'Official Ministry of Women & Child Development Childline helpline.',
  },
  {
    id: '1033_nhai_highway',
    name: '1033 — NHAI National Highway Emergency',
    name_hi: '1033 — राष्ट्रीय राजमार्ग (हाईवे) दुर्घटना हेल्पलाइन',
    phone: '1033',
    url: 'https://nhai.gov.in/',
    type: 'emergency_line',
    categories: ['road_accident'],
    description: 'Toll-free National Highways Authority of India helpline for road accidents, ambulances, and crane rescue.',
    description_hi: 'राष्ट्रीय राजमार्गों पर सड़क दुर्घटना, एम्बुलेंस और क्रेन सहायता के लिए टोल-फ्री नंबर।',
    verificationNote: 'Official NHAI highway emergency helpline.',
  },
  {
    id: '101_fire_rescue',
    name: '101 — Fire & Rescue Services',
    name_hi: '101 — अग्निशमन एवं बचाव सेवा (फायर ब्रिगेड)',
    phone: '101',
    url: null,
    type: 'emergency_line',
    categories: ['fire_hazard', 'road_accident', 'flood'],
    description: 'Direct Fire Brigade and structural/water rescue helpline.',
    description_hi: 'आग लगने, इमारत में फंसने या बचाव कार्य के लिए फायर ब्रिगेड हेल्पलाइन।',
    verificationNote: 'Official national fire emergency number in India.',
  },
  {
    id: '100_police',
    name: '100 — Police Control Room',
    name_hi: '100 — पुलिस नियंत्रण कक्ष',
    phone: '100',
    url: null,
    type: 'emergency_line',
    categories: ['public_safety', 'missing_person', 'road_accident'],
    description: 'Direct Police emergency line (also unified under 112).',
    description_hi: 'सीधी पुलिस सहायता के लिए नियंत्रण कक्ष (112 से भी जुड़ा है)।',
    verificationNote: 'Official Indian police emergency number.',
  },
  {
    id: '181_women_helpline',
    name: '181 — Women Helpline (24x7 Safety & Rescue)',
    name_hi: '181 — महिला हेल्पलाइन (24x7 सुरक्षा और सहायता)',
    phone: '181',
    url: null,
    type: 'emergency_line',
    categories: ['public_safety', 'missing_person'],
    description: '24/7 toll-free helpline for women facing safety threats, violence, or needing immediate shelter.',
    description_hi: 'महिला सुरक्षा, संकट या आश्रय सहायता के लिए 24x7 टोल-फ्री हेल्पलाइन।',
    verificationNote: 'Official Government of India Women Helpline.',
  },
  {
    id: '14416_tele_manas',
    name: '14416 — Tele-MANAS Mental Health & Crisis Support',
    name_hi: '14416 — टेली-मानस मानसिक स्वास्थ्य एवं संकट सहायता',
    phone: '14416',
    url: 'https://telemanas.mohfw.gov.in/',
    type: 'emergency_line',
    categories: ['medical', 'public_safety'],
    description: '24/7 free, confidential mental health & trauma counseling by Ministry of Health (Alt: 1800-891-4416).',
    description_hi: 'स्वास्थ्य मंत्रालय की 24x7 निःशुल्क मानसिक स्वास्थ्य और ट्रॉमा काउंसलिंग सेवा।',
    verificationNote: 'Official MoHFW Tele-MANAS helpline.',
  },
  {
    id: 'sachet_ndma_portal',
    name: 'NDMA SACHET — Official Disaster Early Warning Portal',
    name_hi: 'NDMA सचेत — आधिकारिक आपदा चेतावनी पोर्टल',
    phone: null,
    url: 'https://sachet.ndma.gov.in/',
    type: 'portal',
    categories: ['flood', 'fire_hazard', 'general'],
    description: 'Real-time geo-targeted flood, cyclone, heavy rain, and IMD warnings from NDMA.',
    description_hi: 'बाढ़, भारी बारिश और मौसम चेतावनी के लिए भारत सरकार का आधिकारिक पोर्टल।',
    verificationNote: 'Official Government of India NDMA SACHET portal.',
  },
  {
    id: 'khoyapaya_portal',
    name: 'Khoya-Paya — National Missing Child Citizen Portal',
    name_hi: 'खोया-पाया — लापता बच्चों की सूचना हेतु राष्ट्रीय पोर्टल',
    phone: null,
    url: 'https://khoyapaya.gov.in/',
    type: 'portal',
    categories: ['missing_person'],
    description: 'Official Ministry of Women & Child Development portal to report or search missing and found children.',
    description_hi: 'लापता या मिले हुए बच्चों की जानकारी दर्ज करने और खोजने का आधिकारिक सरकारी पोर्टल।',
    verificationNote: 'Official Government of India Khoya-Paya portal.',
  },
  {
    id: 'indian_red_cross',
    name: 'Indian Red Cross Society — Relief & Blood Services',
    name_hi: 'भारतीय रेड क्रॉस सोसाइटी — राहत एवं रक्त सहायता',
    phone: null,
    url: 'https://www.indianredcross.org/',
    type: 'ngo_relief',
    categories: ['flood', 'medical', 'food_shortage'],
    description: 'Official national relief society providing disaster shelters, medical camps, and blood banks via state branches.',
    description_hi: 'आपदा राहत शिविर, चिकित्सा सहायता और रक्त बैंक सेवाओं के लिए राष्ट्रीय संस्था।',
    verificationNote: 'Verified official portal (check state/district branch directory on website).',
  },
  {
    id: 'goonj_relief',
    name: 'Goonj — Rahat Disaster & Ration Relief',
    name_hi: 'गूंज (Goonj) — राहत सामग्री एवं सामुदायिक सहायता',
    phone: null,
    url: 'https://goonj.org/',
    type: 'ngo_relief',
    categories: ['flood', 'food_shortage'],
    description: 'Verified Indian NGO coordinating emergency ration kits, hygiene supplies, and post-disaster rehabilitation.',
    description_hi: 'बाढ़ और आपदा के समय राशन, कपड़े और राहत सामग्री पहुँचाने वाली प्रमाणित संस्था।',
    verificationNote: 'Verified NGO official website (goonj.org).',
  },
];

export const SERVICE_KEY_ENUM = VERIFIED_RESOURCES.map((r) => r.id);

export function matchVerifiedResources(recommendedKeys = [], category = 'general', locationQuery = '') {
  const byId = new Map(VERIFIED_RESOURCES.map((r) => [r.id, r]));
  const selected = [];
  const seen = new Set();

  // Always prioritize 112 first for critical/general emergency access
  if (byId.has('112_national_emergency')) {
    selected.push(byId.get('112_national_emergency'));
    seen.add('112_national_emergency');
  }

  for (const key of recommendedKeys || []) {
    if (byId.has(key) && !seen.has(key)) {
      selected.push(byId.get(key));
      seen.add(key);
    }
  }

  // Ensure category-relevant official resources are also surfaced
  for (const item of VERIFIED_RESOURCES) {
    if (!seen.has(item.id) && item.categories.includes(category)) {
      selected.push(item);
      seen.add(item.id);
    }
    if (selected.length >= 6) break;
  }

  // Generate safe, non-fabricated local map search links if a location clue exists
  const cleanLoc = (locationQuery || '').trim();
  const suffix = cleanLoc ? ` near ${cleanLoc}` : ' near me';
  const localSearchLinks = [
    {
      label: 'Find Nearby Hospitals',
      label_hi: 'नज़दीकी अस्पताल खोजें',
      query: `emergency hospital${suffix}`,
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`hospital${suffix}`)}`,
    },
    {
      label: 'Find Nearby Police Station',
      label_hi: 'नज़दीकी पुलिस स्टेशन खोजें',
      query: `police station${suffix}`,
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`police station${suffix}`)}`,
    },
    {
      label: 'Find Relief Shelter / Community Hall',
      label_hi: 'नज़दीकी राहत शिविर / शेल्टर खोजें',
      query: `relief shelter community center${suffix}`,
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`relief shelter OR community center${suffix}`)}`,
    },
  ];

  return {
    resources: selected,
    localSearchLinks,
    internationalNote:
      'Outside India? Use 112 (EU/Global GSM), 911 (US/Canada), 999 (UK), or 000 (Australia). Local shelter/hospital addresses must be verified with authorities.',
    internationalNote_hi:
      'भारत से बाहर होने पर 112 (EU), 911 (US/कनाडा), 999 (UK) या 000 (ऑस्ट्रेलिया) का उपयोग करें। स्थानीय पता केवल आधिकारिक स्रोत से सत्यापित करें।',
  };
}
