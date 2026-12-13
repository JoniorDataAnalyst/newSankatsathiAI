# 🚨 SankatSetu AI (संकटसेतु) — Crisis-to-Action Bridge

**SankatSetu AI** is a responsive, bilingual (**English + हिंदी / Hinglish**) Gemini-powered web application that converts messy, unstructured real-world emergency reports—text messages, live voice recordings, audio files, photos, and screenshots—into structured urgency assessments, verifiable safety action plans, verified helpline connections, and shareable Situation Reports (SitReps).

---

## ✨ Key Capabilities

1. **Multimodal Smart Intake (Mobile & Desktop)**
   - **Text & Hinglish/Hindi Input**: Paste messy WhatsApp forwards, SMS alerts, or witness notes in English, हिंदी (Devanagari), or Hinglish.
   - **Live Voice Recorder + Audio Upload**: Record live Hindi/English voice notes directly from the browser (`MediaRecorder` + real-time audio level meter) or upload `.mp3`, `.wav`, `.ogg`, `.m4a`, or `.webm` voice memos.
   - **Photos, Camera & Screenshot Paste**: Drag & drop scene images, paste screenshots directly with `Ctrl+V`, or tap **Camera** on mobile phones (`capture="environment"`), with client-side optimization and magic-byte verification.
   - **GPS Location Assist**: Optional one-tap device GPS coordinate attachment.

2. **Meaningful Gemini API Integration (`@google/genai`)**
   - Uses `gemini-2.5-flash` (with automatic fallback across `gemini-2.5-flash-lite` / `gemini-3.5-flash-lite` / `gemini-3.6-flash` on `429`/`503`) with multimodal `inlineData` + Gemini Files API (`> 10 MB`, with automatic temporary file cleanup) and **strict Structured JSON Output** (`responseMimeType: "application/json"` + `responseSchema`), validated server-side with **Zod v4**.
   - **Multi-Source Evidence Fusion & Contradiction Engine**: Merges scattered witness texts, photos, and voice notes into one corroborated `evidence_timeline`, tracks confidence (`1–100`), and flags conflicting claims across sources (`POST /api/reports/:id/clarify`).

3. **Live OpenStreetMap Geospatial Radar & Distance-Grounded Dispatch ETA**
   - Geocodes extracted locations/GPS via **OpenStreetMap Nominatim** and discovers real nearby **Hospitals, Police Stations, Fire Stations & Shelters** via **Overpass API** (with bounded TTL caching), rendered on an interactive **Leaflet** map with exact `km` distances.
   - Feeds real nearest-facility distances + roadblock/landslide delay heuristics into a transparent, permission-gated **Dispatch ETA Panel** (explicitly labeled as *Estimate Only* until official `112/ERSS CAD` authority permissions are enabled).

4. **Strict Fact vs. AI Inference Separation & Security Hardening**
   - **Reported / Observed Facts** vs. **AI Risk Inferences (`Unverified — Confirm Before Dispatch`)** vs. **Critical Info Missing**.
   - **Verified Emergency Registry Only**: `112`, `108`, `1070`, `1077`, `1078`, `1098`, `1033`, `101`, `100`, `181`, `14416`, NDMA SACHET, Khoya-Paya, Indian Red Cross, Goonj.
   - **Defense-in-Depth Security**: Helmet CSP + `Permissions-Policy`, strict CORS origin allowlist (blocking untrusted origins with `403`), fail-closed workspace isolation (`x-workspace-id` header required, never via query params), read-only Responder Share links (`/api/shared/:token`), sliding-window rate limiting with anti-spoofing IP checks, fail-closed magic-byte upload guard, XSS-safe DOM Leaflet popups, and safe `http(s):`/`tel:`/`sms:` URL validation.

5. **Survival UX, Accessibility & Offline PWA**
   - **1-Tap Calm Voice Guidance** (`SpeechSynthesis` in `hi-IN` / `en-IN`), **<160-char 2G SMS SOS** (`sms:?body=...`), WhatsApp, Print/PDF, `.MD`/`.TXT`/`.JSON` exports, `localStorage` draft auto-save, PWA Service Worker offline cache, and bundled offline helpline fallback.
   - **WCAG AA Accessibility**: Skip-to-content navigation, dynamic `<html lang>` switching, full keyboard focus-visible rings and modal focus trapping, ARIA tablists/checkboxes/live regions, high-contrast color tokens, and `prefers-reduced-motion` support.

6. **Responsive Desktop + Mobile Design**
   - Built with React 19, Vite 6 (split vendor chunks + lazy-loaded secondary views), Tailwind CSS v4, and Express bound to `0.0.0.0` so you can test simultaneously on your **desktop** (`http://localhost:3000`) and **phone over Wi-Fi** (`http://<your-lan-ip>:3000`).

---

## 🏗️ Tech Stack & Architecture

- **Frontend**: React 19, Vite 6, Tailwind CSS v4, Motion, Leaflet, Lucide Icons
- **Backend**: Node.js (`>=20`) + Express (`0.0.0.0:3000`), Helmet v9, Multer v2.5, Zod v4
- **AI Engine**: Official `@google/genai` SDK (`gemini-2.5-flash` multimodal + structured JSON schema)
- **Storage**: Atomic JSON report store (`server/data/reports.json`, excluded from git)
- **Quality & Testing**: ESLint + `eslint-plugin-react-hooks` + `eslint-plugin-jsx-a11y`, Node built-in test runner (`node --test`)

```
newSankatsathiAI/
├── Dockerfile & render.yaml       # Production container & Render Blueprint
├── eslint.config.js               # Code quality, hooks & jsx-a11y lint rules
├── public/
│   ├── manifest.webmanifest       # PWA manifest
│   ├── sw.js                      # Offline survival Service Worker
│   └── samples/                   # Built-in realistic scenario photos
├── server/
│   ├── data/
│   │   ├── verifiedResources.js   # Curated official helplines & portals (no fake contacts)
│   │   └── sampleScenarios.js     # Test scenarios + explicitly labeled offline preview
│   ├── routes/api.js              # Hardened REST API (/analyze, /clarify, /reports, /shared, /resources, /health)
│   ├── services/
│   │   ├── geminiService.js       # @google/genai multimodal, prompt-injection defense & Zod enforcement
│   │   └── geoService.js          # OpenStreetMap Nominatim + Overpass radar with TTL cache
│   ├── storage/reportStore.js     # Fail-closed workspace persistence + Markdown/TXT export
│   ├── utils/
│   │   ├── mediaGuard.js          # Fail-closed magic-byte upload verification
│   │   └── rateLimiter.js         # Bounded sliding-window rate limiter
│   ├── tests/                     # API, security, services & frontend test suites
│   └── index.js                   # Express server, Helmet CSP, CORS allowlist & SPA host
└── src/
    ├── components/                # Header, TelemetryStrip, DashboardOverview, IntakePanel, VoiceRecorderBox,
    │                              # SituationRoom, EvidenceFusionCard, CrisisMapCard, DispatchEtaCard,
    │                              # VerifiedResourcesCard, SitRepShareCard, ReportsHistory, ResourceDirectory, SettingsModal
    ├── data/fallbackResources.js  # Bundled offline helpline fallback
    ├── i18n/translations.js       # Bilingual English + Hindi UI copy
    ├── services/apiClient.js      # Frontend API client
    ├── utils/                     # etaEstimator, imageOptimizer, safeUrl, urgencyTheme
    └── App.jsx
```

---

## 🚀 Quick Start (Local Desktop & Mobile Phone)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Gemini API Key
Copy `.env.example` to `.env` and add your Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey):
```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
PORT=3000
```
*(Alternatively, you can start the app without editing `.env` and enter a session-only Gemini API key inside the app's top-right **Connect API Key** settings modal, or inspect the UI via the **Preview Offline Sample Walkthrough** button.)*

### 3. Build & Run (Production Unified Server — Recommended for Desktop + Phone)
```bash
npm run build
npm start
```
On startup, the server prints both your **Desktop URL** (`http://localhost:3000`) and your **Mobile Wi-Fi URL** (`http://<LAN-IP>:3000`). Open the Mobile URL on your phone connected to the same Wi-Fi network!

### 4. Development Mode (Hot Reload)
```bash
npm run dev
```
- Frontend Vite dev server: `http://localhost:5173`
- Backend Express API: `http://localhost:3000`

### 5. Run Linter & Automated Tests
```bash
npm run lint
npm test
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Server health, Gemini key status, verified resource count, LAN access URLs |
| `GET` | `/api/scenarios` | Built-in multimodal emergency test scenarios |
| `GET` | `/api/demo-preview` | Explicitly marked offline sample preview report |
| `GET` | `/api/resources` | Searchable verified emergency helplines & portals |
| `GET` | `/api/shared/:token` | Read-only shared Responder SitRep endpoint |
| `POST` | `/api/analyze` | Multipart multimodal crisis analysis via Gemini AI (`x-workspace-id` required) |
| `POST` | `/api/reports/:id/clarify` | Follow-up evidence fusion & re-triage via Gemini AI (`x-workspace-id` required) |
| `GET` | `/api/reports` | List workspace-isolated Situation Reports (`x-workspace-id` required) |
| `GET` | `/api/reports/:id` | Fetch single workspace report (`x-workspace-id` required) |
| `PATCH` | `/api/reports/:id` | Update dispatch status or toggle action checklist steps (`x-workspace-id` required) |
| `DELETE` | `/api/reports/:id` | Delete workspace report (`x-workspace-id` required) |
| `GET` | `/api/reports/:id/export` | Download report as `.md`, `.txt`, or `.json` (`x-workspace-id` required) |

---

## ⚠️ Safety & Responsible AI Note

SankatSetu AI is an emergency triage & coordination assistant, not a replacement for professional first responders. It explicitly separates observed facts from AI risk inferences and never generates unverified emergency phone numbers. **In any life-threatening emergency, always dial `112` (India) or your local emergency dispatch number directly.**
