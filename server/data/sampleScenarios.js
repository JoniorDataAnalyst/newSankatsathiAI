/**
 * Built-in real-world test scenarios for instant testing with Gemini AI,
 * plus an explicitly labeled Offline Sample Preview so evaluators without an API key
 * can still inspect the UI structure without ever confusing static data for live AI.
 */

export const SAMPLE_SCENARIOS = [
  {
    id: 'flood-school',
    badge: 'Challenge Example • Flood',
    badge_hi: 'बाढ़ • स्कूल आपातकाल',
    title: 'Children stuck near flooded school',
    title_hi: 'बाढ़ग्रस्त स्कूल के पास फंसे बच्चे',
    text: 'Children are stuck near the school, roads are blocked and water levels are rising.',
    locationHint: 'Government Primary School, Low-lying Main Road',
    sampleImageUrl: '/samples/flooded-school-street.jpg',
    sampleImageName: 'flooded-school-street.jpg',
    category: 'flood',
  },
  {
    id: 'hindi-accident',
    badge: 'Hindi • Road Accident',
    badge_hi: 'हिंदी • सड़क दुर्घटना',
    title: 'Highway bus-car collision (Hindi)',
    title_hi: 'हाईवे पर बस-कार की टक्कर',
    text: 'NH-44 पर टोल प्लाज़ा से करीब 2 किमी पहले एक बस और कार की टक्कर हो गई है। कार में 2 लोग फंसे हैं, 4 यात्री घायल हैं और ट्रैफिक पूरी तरह रुक गया है। कृपया तुरंत एम्बुलेंस और रेस्क्यू भेजें।',
    locationHint: 'NH-44, 2 km before Toll Plaza',
    sampleImageUrl: '/samples/highway-accident-scene.jpg',
    sampleImageName: 'highway-accident-scene.jpg',
    category: 'road_accident',
  },
  {
    id: 'missing-elderly',
    badge: 'Bilingual • Missing Person',
    badge_hi: 'लापता व्यक्ति • दिल्ली',
    title: 'Missing elderly woman with dementia',
    title_hi: 'बुजुर्ग महिला गुमशुदा सूचना',
    text: 'मेरी 72 वर्षीय दादी आज सुबह 7:15 बजे से Laxmi Nagar Metro Gate 2 के पास से लापता हैं। उन्होंने नीली सूती साड़ी और सफेद स्वेटर पहना है। उन्हें memory loss (dementia) है और उनके पास फोन नहीं है।',
    locationHint: 'Laxmi Nagar Metro Station Gate 2, East Delhi',
    sampleImageUrl: null,
    sampleImageName: null,
    category: 'missing_person',
  },
  {
    id: 'food-medical-shortage',
    badge: 'Relief • Food & Insulin Shortage',
    badge_hi: 'राशन और दवा की कमी',
    title: '40 families cut off without water or insulin',
    title_hi: 'पानी, राशन और इंसुलिन की भारी कमी',
    text: '3 दिन से लगातार बारिश के कारण Ward 14 निचली बस्ती का रास्ता कट गया है। लगभग 40 परिवारों के पास पीने का साफ पानी और सूखा राशन खत्म हो गया है, कल रात से बिजली नहीं है और 2 बुजुर्गों को insulin की जरूरत है।',
    locationHint: 'Ward 14 Low-Lying Basti',
    sampleImageUrl: null,
    sampleImageName: null,
    category: 'food_shortage',
  },
];

export const OFFLINE_DEMO_REPORT = {
  id: 'DEMO-PREVIEW-001',
  isOfflineDemo: true,
  createdAt: new Date().toISOString(),
  status: 'active',
  inputSummary: {
    text: 'Children are stuck near the school, roads are blocked and water levels are rising.',
    locationHint: 'Government Primary School, Low-lying Main Road',
    imageCount: 1,
    hasAudio: false,
    outputLanguage: 'both',
  },
  analysis: {
    incident_title: 'Children Stranded Near Flooded School with Rising Water',
    incident_title_hi: 'बाढ़ग्रस्त स्कूल के पास फंसे बच्चे — बढ़ता जलस्तर',
    category: 'flood',
    detected_language: 'en',
    urgency_level: 'CRITICAL',
    urgency_score: 94,
    confidence_score: 76,
    urgency_reasoning:
      'Minors are directly exposed to rising floodwater and blocked access routes create severe drowning, electrocution, and delayed-rescue risks.',
    urgency_reasoning_hi:
      'बच्चे बढ़ते बाढ़ के पानी के पास फंसे हैं और रास्ते बंद होने से डूबने, करंट लगने और बचाव में देरी का गंभीर खतरा है।',
    executive_summary:
      'Active urban/street flooding incident involving children stranded near a school with impassable approach roads and rising water levels. Immediate 112/SDRF/DDMA water-rescue coordination and vertical evacuation to higher floors are critical.',
    executive_summary_hi:
      'स्कूल के पास जलभराव और रास्ते बंद होने से बच्चे फंसे हुए हैं तथा पानी लगातार बढ़ रहा है। 112 और आपदा नियंत्रण कक्ष (1070/1077) के माध्यम से तुरंत नाव/रेस्क्यू टीम की आवश्यकता है।',
    audio_transcript: null,
    audio_translation_en: null,
    visual_observations: [
      'Sample scene shows submerged street surface reaching lower vehicle wheels and school boundary area.',
      'Standing/flowing murky floodwater obscures road curbs, manholes, and potential electrical hazards.',
    ],
    verified_facts: [
      'Reporter states children are stranded near the school.',
      'Reporter states surrounding access roads are blocked.',
      'Reporter states water levels are actively rising.',
    ],
    unverified_inferences_and_risks: [
      'Exact number and ages of children inside/outside the school are NOT yet confirmed.',
      'Risk of hidden open drains, submerged potholes, or live downed power lines in murky water (inferred hazard — treat as lethal until verified).',
      'Current floor elevation and safe roof/upper-floor availability at the school are unconfirmed.',
    ],
    information_gaps: [
      'Exact school name, ward/district, and GPS coordinates or nearby landmark.',
      'Approximate headcount of children/staff and whether anyone is injured or trapped at ground level.',
      'Current water depth (knee/waist/chest level) and whether electricity supply is cut off.',
    ],
    extracted_entities: {
      location_clues: ['Near school', 'Blocked approach roads', 'Low-lying street'],
      people_affected: 'Children (exact count unconfirmed) + possible school staff/passersby',
      vulnerable_groups: ['Children / minors'],
      immediate_hazards: ['Rising floodwater', 'Blocked evacuation routes', 'Potential electrical/drain hazards'],
    },
    action_steps: [
      {
        id: 'step-1',
        phase: 'immediate',
        title: 'Call 112 & District Disaster Control (1077) Now',
        title_hi: 'तुरंत 112 और जिला आपदा कक्ष (1077) पर कॉल करें',
        detail:
          'Report "children stranded in rising floodwater near school", share exact landmark/PIN code, and request water rescue boat / NDRF-SDRF dispatch.',
        detail_hi:
          'स्पष्ट बताएं कि "स्कूल के पास बढ़ते पानी में बच्चे फंसे हैं", सटीक लोकेशन/पिनकोड दें और रेस्क्यू बोट या SDRF टीम भेजने को कहें।',
        completed: false,
      },
      {
        id: 'step-2',
        phase: 'immediate',
        title: 'Move Children to Upper Floors / Elevated Roof',
        title_hi: 'बच्चों को तुरंत ऊपरी मंजिल या ऊँचे सुरक्षित स्थान पर ले जाएं',
        detail:
          'Keep all children away from ground-floor floodwater, switch off main electrical breakers if safe and dry, and conduct an immediate headcount.',
        detail_hi:
          'सभी बच्चों को नीचे के पानी से दूर ऊपरी मंजिल पर रखें, सूखे हाथों से मुख्य बिजली सप्लाई बंद करवाएं और बच्चों की गिनती नोट करें।',
        completed: false,
      },
      {
        id: 'step-3',
        phase: 'short_term',
        title: 'Contact School Principal & Childline (1098)',
        title_hi: 'स्कूल प्रशासन और चाइल्डलाइन (1098) से संपर्क करें',
        detail:
          'Establish one calm adult point-of-contact inside the building, preserve phone battery (enable Low Power Mode), and keep children warm and hydrated.',
        detail_hi:
          'अंदर मौजूद किसी शिक्षक/ज़िम्मेदार व्यक्ति से संपर्क बनाए रखें, फोन की बैटरी बचाएं और बच्चों के लिए पीने का साफ पानी सुरक्षित रखें।',
        completed: false,
      },
      {
        id: 'step-4',
        phase: 'coordination',
        title: 'Share GPS Pin & Safe Alternate Approach Route',
        title_hi: 'लाइव GPS लोकेशन और सुरक्षित वैकल्पिक रास्ता साझा करें',
        detail:
          'Send the structured SitRep below via WhatsApp/SMS to local emergency responders and parent groups so rescuers know which roads are impassable.',
        detail_hi:
          'नीचे दी गई रिपोर्ट WhatsApp/SMS से प्रशासन और अभिभावकों को भेजें ताकि बचाव दल को बंद रास्तों की सही जानकारी मिल सके।',
        completed: false,
      },
    ],
    do_not_do: [
      {
        text: 'Do NOT let children or untrained adults wade or drive through moving/murky floodwater (15 cm of moving water can knock a person down; open drains and live wires may be hidden).',
        text_hi: 'बच्चों या किसी भी व्यक्ति को बहते या गंदे बाढ़ के पानी में पैदल या गाड़ी से न जाने दें — खुले मैनहोल या करंट का खतरा हो सकता है।',
      },
      {
        text: 'Do NOT touch wet electrical switches, poles, or submerged appliances.',
        text_hi: 'गीले बिजली के स्विच, खंभों या पानी में डूबे उपकरणों को बिल्कुल न छुएं।',
      },
    ],
    follow_up_questions: [
      'What is the exact name of the school, city/district, and nearest main landmark?',
      'Roughly how many children and adults are present, and are they safely on an upper floor?',
      'Is electricity still running in the building or nearby poles?',
    ],
    evidence_timeline: [
      {
        source_label: 'Citizen Text Message',
        modality: 'text',
        key_claim: 'Children stuck near school; roads blocked and water rising.',
        corroboration_status: 'confirmed',
      },
      {
        source_label: 'Attached Street Photo',
        modality: 'image',
        key_claim: 'Knee-deep muddy rainwater, yellow school gate sign, and traffic cones blocking road.',
        corroboration_status: 'confirmed',
      },
    ],
    contradictions_detected: [],
    recommended_service_keys: [
      '112_national_emergency',
      '1077_district_disaster',
      '1070_state_disaster',
      '1098_childline',
      '108_ambulance',
      'sachet_ndma_portal',
    ],
    dispatch_summary_en:
      'CRITICAL FLOOD ALERT: Children stranded near school; approach roads blocked and water rising. Immediate water rescue needed. Exact school landmark & headcount being verified. Do not attempt unassisted wading.',
    dispatch_summary_hi:
      'अति-आवश्यक बाढ़ सूचना: स्कूल के पास बढ़ते पानी में बच्चे फंसे हैं और रास्ते बंद हैं। तुरंत 112 / SDRF रेस्क्यू टीम की आवश्यकता है। सटीक लोकेशन और बच्चों की संख्या सत्यापित की जा रही है।',
  },
};
