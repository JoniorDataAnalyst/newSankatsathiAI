import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Languages,
  Mic,
  PhoneCall,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { CrisisBridgeGraphic, MiniSignalWave, RadarBeaconGraphic } from './MotionGraphics';

const CAPABILITIES = [
  {
    icon: Camera,
    accent: 'bg-blue-50 text-blue-600 border-blue-200',
    title: 'Multimodal Smart Intake',
    title_hi: 'टेक्स्ट, आवाज़ और फ़ोटो इनपुट',
    desc: 'Accepts messy Hindi, Hinglish, or English text, live voice notes or audio files, Ctrl+V screenshots, and up to 4 photos (25 MB/file auto-optimized).',
    desc_hi: 'हिंदी, Hinglish या अंग्रेज़ी टेक्स्ट, लाइव वॉइस रिकॉर्डिंग/ऑडियो फ़ाइल और 4 फ़ोटो/स्क्रीनशॉट (25 MB तक ऑटो-ऑप्टिमाइज़)।',
  },
  {
    icon: Sparkles,
    accent: 'bg-indigo-50 text-indigo-600 border-indigo-200',
    title: 'Multi-Source Evidence Fusion',
    title_hi: 'साक्ष्य संकलन और विरोधाभास जाँच',
    desc: 'Fuses scattered witness texts, voice notes & follow-up photos into one corroborated timeline and flags conflicting claims automatically.',
    desc_hi: 'अलग-अलग गवाहों के संदेश, आवाज़ और फ़ोटो को जोड़कर विरोधाभास पकड़ता है और भरोसा स्कोर बताता है।',
  },
  {
    icon: ShieldCheck,
    accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    title: 'Live OpenStreetMap Facility Radar',
    title_hi: 'नज़दीकी अस्पताल, पुलिस और शेल्टर मैप',
    desc: 'Plots real nearby hospitals, police, fire stations & shelters on an interactive Leaflet map with exact km distance and distance-grounded ETA.',
    desc_hi: 'OpenStreetMap से असली नज़दीकी अस्पताल, पुलिस स्टेशन व शेल्टर की दूरी (km) मैप पर दिखाता है।',
  },
  {
    icon: ClipboardList,
    accent: 'bg-amber-50 text-amber-700 border-amber-200',
    title: 'Facts vs. AI Risk & Action Plan',
    title_hi: 'तथ्य बनाम अनुमान व चरणबद्ध योजना',
    desc: 'Separates confirmed facts from unverified risks, builds phase-ordered checklists, and provides 1-tap Hindi/English voice guidance.',
    desc_hi: 'तथ्यों व अनुमानों को अलग कर सुरक्षा चेकलिस्ट और 1-टैप हिंदी/अंग्रेज़ी वॉइस मार्गदर्शन देता है।',
  },
  {
    icon: PhoneCall,
    accent: 'bg-teal-50 text-teal-700 border-teal-200',
    title: 'Verified Helplines & Private Cases',
    title_hi: 'सत्यापित हेल्पलाइन व सुरक्षित केस शेयर',
    desc: 'Zero fabricated numbers (112, 108, 1070, 1077, 1098, 1033, 14416), session-isolated private reports, and explicit read-only Responder Links.',
    desc_hi: 'केवल सत्यापित सरकारी नंबर, प्राइवेट केस सुरक्षा और ज़रूरत पड़ने पर सुरक्षित शेयर लिंक।',
  },
  {
    icon: Languages,
    accent: 'bg-rose-50 text-rose-700 border-rose-200',
    title: 'Offline Resilience & 2G SMS SOS',
    title_hi: 'ऑफ़लाइन सुरक्षा और 2G SMS SOS',
    desc: 'Auto-saves drafts, caches verified helplines offline via PWA, and generates <160-char 2G SMS alerts alongside WhatsApp & Print/PDF SitReps.',
    desc_hi: 'इंटरनेट न होने पर भी ड्राफ्ट व हेल्पलाइन सुरक्षित रहती हैं और 1-क्लिक 2G SMS SOS व WhatsApp रिपोर्ट बनती है।',
  },
];

const WORKFLOW_STEPS = [
  {
    num: '01',
    icon: Upload,
    title: 'Capture Unstructured Info',
    title_hi: 'अव्यवस्थित जानकारी डालें',
    desc: 'Type or paste a message, record Hindi/English voice audio, or attach photos & screenshots.',
    desc_hi: 'टेक्स्ट लिखें, हिंदी/अंग्रेज़ी में वॉइस रिकॉर्ड करें या घटना की फ़ोटो अपलोड करें।',
  },
  {
    num: '02',
    icon: ShieldAlert,
    title: 'Gemini Structures & Verifies',
    title_hi: 'AI विश्लेषण और सत्यापन',
    desc: 'AI classifies urgency, extracts hazards/locations, and separates confirmed facts from assumptions.',
    desc_hi: 'Gemini गंभीरता मापता है, खतरे पहचानता है और तथ्यों व अनुमानों को अलग करता है।',
  },
  {
    num: '03',
    icon: Share2,
    title: 'Take Action & Connect Help',
    title_hi: 'कार्रवाई करें और मदद जोड़ें',
    desc: 'Follow the safety checklist, dial verified emergency lines in 1 tap, and share a crisp SitRep.',
    desc_hi: 'सुरक्षा कदम अपनाएं, 1 क्लिक में 112/1077 पर कॉल करें और SitRep साझा करें।',
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] } },
};

export default function DashboardOverview({
  uiLang,
  scenarios = [],
  reports = [],
  onStartTriage,
  onLaunchScenario,
  onOpenDirectory,
  onOpenReport,
}) {
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* 1. Welcome Hero Card */}
      <motion.section
        variants={itemVariants}
        className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-[#0B1324] via-[#101C36] to-[#0F2438] p-5 text-white shadow-xl sm:p-8"
      >
        {/* Ambient radial accents + spinning radar beacon */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-teal-500/15 blur-3xl" />
        <div className="pointer-events-none absolute right-6 top-6 opacity-40">
          <RadarBeaconGraphic size={110} />
        </div>

        <div className="relative z-10 grid items-center gap-8 lg:grid-cols-12">
          <div className="min-w-0 space-y-4 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-200">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              {uiLang === 'hi'
                ? 'स्वागत है • संकटसेतु AI कमांड डैशबोर्ड'
                : 'Welcome • Gemini-Powered Civic Crisis Command Center'}
            </div>

            <h1 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl lg:text-4xl">
              {uiLang === 'hi'
                ? 'अव्यवस्थित आपातकालीन सूचना को तुरंत सटीक कार्रवाई में बदलें।'
                : 'Turn Messy Crisis Reports into Clear, Verified Action.'}
            </h1>

            <p className="max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
              {uiLang === 'hi'
                ? 'संकटसेतु AI बाढ़, सड़क दुर्घटना, मेडिकल इमरजेंसी, लापता व्यक्ति और राशन संकट के दौरान बिखरे टेक्स्ट, वॉइस नोट्स और फ़ोटो को समझकर गंभीरता स्कोर, चरणबद्ध सुरक्षा योजना और सत्यापित हेल्पलाइन प्रदान करता है।'
                : 'During floods, road accidents, medical emergencies, missing persons, or supply shortages, critical details arrive scattered across voice notes, photos, and messages. SankatSetu AI acts as a smart bridge between people in distress and verified help.'}
            </p>

            {uiLang === 'both' && (
              <p className="text-xs font-medium text-blue-200/90">
                बाढ़, दुर्घटना या किसी भी संकट में टेक्स्ट, आवाज़ और फ़ोटो से तुरंत सहायता योजना और सत्यापित हेल्पलाइन पाएं।
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={onStartTriage}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-5 py-2.5 text-sm font-extrabold text-white shadow-lg shadow-blue-900/40 transition hover:brightness-110"
              >
                <Sparkles className="h-4 w-4" />
                {uiLang === 'hi' ? 'ट्रायाज स्टूडियो खोलें' : 'Open Triage Studio'}
                <ArrowRight className="h-4 w-4" />
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={onOpenDirectory}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/20 sm:text-sm"
              >
                <PhoneCall className="h-4 w-4 text-teal-300" />
                {uiLang === 'hi' ? 'सत्यापित हेल्पलाइन देखें' : 'Browse Verified Helplines'}
              </motion.button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-[11px] font-medium text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                No Visitor API Key Needed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mic className="h-3.5 w-3.5 text-rose-400" />
                Hindi + English + Hinglish
                <MiniSignalWave color="#FB7185" />
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-blue-300" />
                25 MB Multimodal Uploads
              </span>
            </div>
          </div>

          {/* Embedded animated pipeline card */}
          <div className="min-w-0 rounded-2xl border border-white/15 bg-white/95 p-4 text-slate-900 shadow-lg lg:col-span-5">
            <p className="mb-1 text-center text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              Live AI Pipeline Architecture
            </p>
            <CrisisBridgeGraphic uiLang={uiLang} />
          </div>
        </div>
      </motion.section>

      {/* 2. Capabilities Bento Grid ("What This Website Can Do") */}
      <motion.section variants={itemVariants} className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700">
              {uiLang === 'hi' ? 'मुख्य क्षमताएं' : 'Core Capabilities'}
            </span>
            <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
              {uiLang === 'hi' ? 'यह वेबसाइट क्या-क्या कर सकती है' : 'What SankatSetu AI Is Built To Do'}
            </h2>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((cap, idx) => {
            const Icon = cap.icon;
            return (
              <motion.div
                key={cap.title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 + idx * 0.04, duration: 0.3 }}
                whileHover={{ y: -3 }}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs transition hover:border-blue-300 hover:shadow-md"
              >
                <div>
                  <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${cap.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-3.5 text-sm font-extrabold text-slate-900">
                    {uiLang === 'hi' ? cap.title_hi : cap.title}
                  </h3>
                  {uiLang === 'both' && (
                    <p className="mt-0.5 text-xs font-semibold text-slate-500">{cap.title_hi}</p>
                  )}
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {uiLang === 'hi' ? cap.desc_hi : cap.desc}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.section>

      {/* 3. How It Works (3-Step Flow) */}
      <motion.section
        variants={itemVariants}
        className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm sm:p-6"
      >
        <div className="mb-4">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700">
            {uiLang === 'hi' ? 'कैसे काम करता है' : 'How It Works'}
          </span>
          <h2 className="text-lg font-extrabold text-slate-900">
            {uiLang === 'hi' ? 'केवल 3 आसान चरणों में सहायता' : 'From Chaos to Action in 3 Simple Steps'}
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {WORKFLOW_STEPS.map((st, idx) => {
            const Icon = st.icon;
            return (
              <motion.div
                key={st.num}
                whileHover={{ y: -3 }}
                className="relative rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 transition hover:border-blue-300 hover:bg-white hover:shadow-sm"
              >
                {idx < WORKFLOW_STEPS.length - 1 && (
                  <svg
                    className="pointer-events-none absolute -right-5 top-1/2 z-10 hidden h-6 w-6 -translate-y-1/2 text-blue-500 md:block"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <motion.path
                      d="M4 12 H19 M14 7 L19 12 L14 17"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      animate={{ x: [0, 3, 0], opacity: [0.55, 1, 0.55] }}
                      transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut', delay: idx * 0.35 }}
                    />
                  </svg>
                )}
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-extrabold text-white">
                    STEP {st.num}
                  </span>
                  <motion.div
                    animate={{ y: [0, -2, 0] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut', delay: idx * 0.3 }}
                  >
                    <Icon className="h-5 w-5 text-blue-600" />
                  </motion.div>
                </div>
                <h3 className="mt-3 text-sm font-bold text-slate-900">
                  {uiLang === 'hi' ? st.title_hi : st.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {uiLang === 'hi' ? st.desc_hi : st.desc}
                </p>
              </motion.div>
            );
          })}
        </div>
      </motion.section>

      {/* 4. Quick Launch Scenarios & Recent Reports */}
      <motion.section variants={itemVariants} className="grid gap-5 lg:grid-cols-12">
        {/* Sample Scenarios Quick Launcher */}
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                {uiLang === 'hi' ? 'लाइव उदाहरण आज़माएं (1-Click Launch)' : 'Try Real-World Scenarios in 1 Click'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {uiLang === 'hi'
                  ? 'किसी भी उदाहरण को चुनकर सीधे ट्रायाज स्टूडियो में चलाएं।'
                  : 'Select a real-world emergency preset to open and analyze it in Triage Studio.'}
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {scenarios.map((sc) => (
              <motion.button
                key={sc.id}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => onLaunchScenario(sc)}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-left transition hover:border-blue-400 hover:bg-blue-50/50"
              >
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">
                    {uiLang === 'hi' ? sc.badge_hi : sc.badge}
                  </span>
                  <h3 className="mt-1 text-xs font-bold text-slate-900 sm:text-sm">
                    {uiLang === 'hi' ? sc.title_hi : sc.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-600">{sc.text}</p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-blue-700">
                  Launch in Studio <ArrowRight className="h-3 w-3" />
                </span>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Recent Incidents Feed */}
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-slate-900">
              {uiLang === 'hi' ? 'हाल ही की रिपोर्ट्स' : 'Recent Triaged Cases'}
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
              {reports.length} Total
            </span>
          </div>

          {reports.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-6 text-center">
              <p className="text-xs font-semibold text-slate-700">
                {uiLang === 'hi' ? 'अभी तक कोई लाइव केस दर्ज नहीं हुआ है' : 'No live reports triaged yet'}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Click any scenario on the left or open Triage Studio to analyze your first report.
              </p>
            </div>
          ) : (
            <div className="mt-3 space-y-2.5">
              {reports.slice(0, 3).map((rep) => {
                const a = rep.analysis || {};
                const badgeCls =
                  a.urgency_level === 'CRITICAL'
                    ? 'bg-rose-100 text-rose-800'
                    : a.urgency_level === 'HIGH'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-blue-100 text-blue-800';
                return (
                  <motion.button
                    key={rep.id}
                    whileHover={{ x: 2 }}
                    type="button"
                    onClick={() => onOpenReport(rep)}
                    className="flex w-full items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-left transition hover:border-blue-300 hover:bg-white"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${badgeCls}`}>
                          {a.urgency_level} • {a.urgency_score}
                        </span>
                        <span className="font-mono-tech text-[10px] text-slate-500">{rep.id}</span>
                      </div>
                      <p className="mt-1 truncate text-xs font-bold text-slate-900">
                        {uiLang === 'hi' ? a.incident_title_hi || a.incident_title : a.incident_title}
                      </p>
                      <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-slate-500">
                        <Clock className="h-3 w-3" />
                        {new Date(rep.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                  </motion.button>
                );
              })}
            </div>
          )}
        </div>
      </motion.section>
    </motion.div>
  );
}
