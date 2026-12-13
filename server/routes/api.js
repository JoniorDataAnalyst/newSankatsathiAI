import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';
import {
  analyzeWithGemini,
  DEFAULT_GEMINI_MODEL,
  resolveApiKey,
} from '../services/geminiService.js';
import { resolveCrisisGeoContext } from '../services/geoService.js';
import { matchVerifiedResources, VERIFIED_RESOURCES } from '../data/verifiedResources.js';
import { OFFLINE_DEMO_REPORT, SAMPLE_SCENARIOS } from '../data/sampleScenarios.js';
import { validateMediaSignature } from '../utils/mediaGuard.js';
import { createRateLimiter } from '../utils/rateLimiter.js';
import {
  deleteReport,
  formatReportMarkdown,
  formatReportPlainText,
  generateReportId,
  generateShareToken,
  getReportById,
  getReportByShareToken,
  listReports,
  sanitizeReportForClient,
  saveReport,
  updateReport,
} from '../storage/reportStore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SAMPLES_DIR = path.resolve(__dirname, '../../public/samples');

const MAX_TEXT_CHARS = 8000;
const MAX_LOCATION_CHARS = 300;
const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;
const WORKSPACE_ID_RE = /^[a-zA-Z0-9_-]{12,64}$/;
const SAFE_PARAM_ID_RE = /^[a-zA-Z0-9_-]{6,64}$/;
const API_KEY_FORMAT_RE = /^[A-Za-z0-9._-]{16,128}$/;
const VALID_STATUSES = new Set(['active', 'dispatched', 'resolved']);
const VALID_EXPORT_FORMATS = new Set(['markdown', 'md', 'txt', 'json']);

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
]);
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/wave',
  'audio/x-wav',
  'audio/ogg',
  'audio/mp4',
  'audio/aac',
  'audio/x-m4a',
  'audio/m4a',
  'audio/flac',
]);

function normalizeMime(mime = '') {
  return String(mime).split(';')[0].trim().toLowerCase();
}

function sanitizeFilename(name = '', fallback = 'upload.bin') {
  const base = path.basename(String(name || fallback));
  const cleaned = Array.from(base)
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 32 && code !== 127 && !'<>:"/\\|?*'.includes(ch);
    })
    .join('')
    .trim()
    .slice(0, 100);
  return cleaned || fallback;
}

function getValidatedWorkspaceId(req) {
  const raw = typeof req.headers['x-workspace-id'] === 'string' ? req.headers['x-workspace-id'].trim() : '';
  return WORKSPACE_ID_RE.test(raw) ? raw : null;
}

function requireWorkspace(req, res, next) {
  const ws = getValidatedWorkspaceId(req);
  if (!ws) {
    return res.status(401).json({
      code: 'WORKSPACE_REQUIRED',
      error: 'Valid x-workspace-id header (12–64 alphanumeric chars) is required.',
    });
  }
  req.workspaceId = ws;
  return next();
}

function validateSafeParam(paramValue) {
  return typeof paramValue === 'string' && SAFE_PARAM_ID_RE.test(paramValue);
}

function sanitizeThumbnails(rawInput, sampleImageName) {
  const safe = [];
  if (sampleImageName) {
    const base = path.basename(sampleImageName);
    if (base === sampleImageName && /\.(png|jpe?g|webp)$/i.test(base)) {
      safe.push(`/samples/${base}`);
    }
  }
  if (!rawInput) return safe;
  try {
    const parsed = typeof rawInput === 'string' ? JSON.parse(rawInput) : rawInput;
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (
          typeof item === 'string' &&
          item.length <= 90000 &&
          /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(item)
        ) {
          safe.push(item);
        }
        if (safe.length >= 6) break;
      }
    }
  } catch {
    return safe;
  }
  return safe;
}

const aiRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 30,
  messagePrefix: 'Too many AI requests from this device',
});

const apiGeneralLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 180,
  messagePrefix: 'API rate limit reached',
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 5,
    fields: 12,
    fieldSize: 512 * 1024,
  },
});

const uploadFields = upload.fields([
  { name: 'images', maxCount: 4 },
  { name: 'audio', maxCount: 1 },
]);

function handleUpload(req, res, next) {
  uploadFields(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
          error: 'File is too large. Maximum allowed size is 25 MB per image or audio file.',
        });
      }
      return res.status(400).json({ error: `Upload error: ${err.message}` });
    }
    if (err) {
      return res.status(400).json({ error: err.message || 'Invalid file upload' });
    }
    return next();
  });
}

async function collectValidatedMedia(req) {
  const files = [];
  const rawImages = req.files?.images || [];
  const rawAudio = req.files?.audio || [];

  for (const img of rawImages) {
    const mime = normalizeMime(img.mimetype);
    const safeName = sanitizeFilename(img.originalname, 'image.jpg');
    if (!ALLOWED_IMAGE_MIMES.has(mime)) {
      const err = new Error(`Unsupported image format (${mime}). Use JPEG, PNG, WebP, or HEIC.`);
      err.status = 400;
      throw err;
    }
    if (!validateMediaSignature(img.buffer, mime)) {
      const err = new Error(`Invalid or corrupted image signature for "${safeName}".`);
      err.status = 400;
      throw err;
    }
    files.push({
      kind: 'image',
      originalname: safeName,
      mimetype: mime,
      size: img.size,
      buffer: img.buffer,
    });
  }

  for (const aud of rawAudio) {
    let mime = normalizeMime(aud.mimetype);
    const safeName = sanitizeFilename(aud.originalname, 'audio.webm');
    if (mime === 'video/webm') mime = 'audio/webm';
    if (!ALLOWED_AUDIO_MIMES.has(mime)) {
      const err = new Error(`Unsupported audio format (${mime}). Use WebM, MP3, WAV, OGG, or M4A.`);
      err.status = 400;
      throw err;
    }
    const normalizedAudioMime = mime === 'audio/x-m4a' || mime === 'audio/m4a' ? 'audio/mp4' : mime;
    if (!validateMediaSignature(aud.buffer, normalizedAudioMime)) {
      const err = new Error(`Invalid or corrupted audio signature for "${safeName}".`);
      err.status = 400;
      throw err;
    }
    files.push({
      kind: 'audio',
      originalname: safeName,
      mimetype: normalizedAudioMime,
      size: aud.size,
      buffer: aud.buffer,
    });
  }

  const sampleImageName = typeof req.body?.sampleImageName === 'string' ? req.body.sampleImageName.trim() : '';
  if (sampleImageName) {
    const safeName = path.basename(sampleImageName);
    if (safeName !== sampleImageName || !/^[a-zA-Z0-9._-]+\.(png|jpe?g|webp)$/i.test(safeName)) {
      const err = new Error('Invalid sample image reference.');
      err.status = 400;
      throw err;
    }
    const targetPath = path.resolve(SAMPLES_DIR, safeName);
    if (!targetPath.startsWith(`${SAMPLES_DIR}${path.sep}`)) {
      const err = new Error('Invalid sample image path.');
      err.status = 400;
      throw err;
    }
    try {
      const buffer = await fs.readFile(targetPath);
      const ext = path.extname(safeName).toLowerCase();
      const mimetype = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
      files.push({
        kind: 'image',
        originalname: safeName,
        mimetype,
        size: buffer.length,
        buffer,
      });
    } catch {
      const err = new Error('Referenced sample image was not found.');
      err.status = 400;
      throw err;
    }
  }

  return files;
}

function parseValidatedInputs(req, fallbackLocation = '', fallbackLang = 'both') {
  const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  const rawLocation = typeof req.body?.locationHint === 'string' ? req.body.locationHint.trim() : '';

  if (rawText.length > MAX_TEXT_CHARS) {
    const err = new Error(`Description is too long (max ${MAX_TEXT_CHARS} characters).`);
    err.status = 400;
    throw err;
  }
  if (rawLocation.length > MAX_LOCATION_CHARS) {
    const err = new Error(`Location clue is too long (max ${MAX_LOCATION_CHARS} characters).`);
    err.status = 400;
    throw err;
  }

  const outputLanguage = ['en', 'hi', 'both'].includes(req.body?.outputLanguage)
    ? req.body.outputLanguage
    : fallbackLang;

  return {
    text: rawText,
    locationHint: rawLocation || fallbackLocation,
    outputLanguage,
  };
}

async function executeTriagePipeline({
  req,
  text,
  locationHint,
  outputLanguage,
  mediaFiles,
  followUpContext = null,
}) {
  const headerKey = typeof req.headers['x-gemini-api-key'] === 'string' ? req.headers['x-gemini-api-key'].trim() : '';
  if (headerKey && !API_KEY_FORMAT_RE.test(headerKey)) {
    const err = new Error('Provided API key format looks invalid.');
    err.status = 400;
    throw err;
  }

  const apiKey = resolveApiKey(headerKey);
  if (!apiKey) {
    const err = new Error(
      'Gemini API key is not configured yet. Add GEMINI_API_KEY to .env or paste your Gemini API key in Settings.'
    );
    err.code = 'MISSING_API_KEY';
    err.status = 400;
    throw err;
  }

  const { analysis, modelUsed } = await analyzeWithGemini({
    text,
    locationHint,
    outputLanguage,
    files: mediaFiles,
    followUpContext,
    apiKey,
  });

  const locationQuery = locationHint || (analysis.extracted_entities?.location_clues || []).join(', ');
  const [resourceBundle, geoBundle] = await Promise.all([
    Promise.resolve(matchVerifiedResources(analysis.recommended_service_keys, analysis.category, locationQuery)),
    resolveCrisisGeoContext(locationHint, analysis.extracted_entities?.location_clues || []),
  ]);

  return { analysis, modelUsed, resourceBundle, geoBundle };
}

function sendSafeError(res, err, fallbackCode, fallbackMessage) {
  const status = err.status || (err.code === 'MISSING_API_KEY' ? 400 : 502);
  const safeMessage =
    status >= 500 && !err.isPublic ? fallbackMessage : err.message || fallbackMessage;
  return res.status(status).json({
    code: err.code || fallbackCode,
    error: safeMessage,
  });
}

export function createApiRouter(getNetworkUrls) {
  const router = express.Router();
  router.use(apiGeneralLimit);

  router.get('/health', (req, res) => {
    const hasServerKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());
    const hasHeaderKey = Boolean(req.headers['x-gemini-api-key'] && String(req.headers['x-gemini-api-key']).trim());
    res.json({
      status: 'ok',
      geminiConfigured: hasServerKey || hasHeaderKey,
      serverKeyConfigured: hasServerKey,
      model: DEFAULT_GEMINI_MODEL,
      verifiedResourcesCount: VERIFIED_RESOURCES.length,
      urls: getNetworkUrls ? getNetworkUrls() : [],
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/scenarios', (_req, res) => {
    res.json({ scenarios: SAMPLE_SCENARIOS });
  });

  router.get('/demo-preview', (_req, res) => {
    const a = OFFLINE_DEMO_REPORT.analysis;
    const resourceBundle = matchVerifiedResources(
      a.recommended_service_keys,
      a.category,
      OFFLINE_DEMO_REPORT.inputSummary.locationHint
    );
    res.json({
      report: {
        ...OFFLINE_DEMO_REPORT,
        evidencePreviews: ['/samples/flooded-school-street.jpg'],
        geoBundle: {
          status: 'location_ambiguous',
          center: null,
          facilities: [],
          nearestByType: {},
          note: 'Offline demo preview uses sample location clues. Enter a city/landmark or enable GPS for live OpenStreetMap facility mapping.',
        },
        createdAt: new Date().toISOString(),
        resourceBundle,
      },
    });
  });

  router.get('/resources', (req, res) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim().toLowerCase() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase().slice(0, 80) : '';
    let results = VERIFIED_RESOURCES;
    if (category && category !== 'all') {
      results = results.filter((r) => r.categories.includes(category));
    }
    if (q) {
      results = results.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.name_hi.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          (r.phone && r.phone.includes(q))
      );
    }
    res.json({ resources: results });
  });

  router.get('/shared/:token', async (req, res) => {
    if (!validateSafeParam(req.params.token)) {
      return res.status(400).json({ error: 'Invalid share token.' });
    }
    const report = await getReportByShareToken(req.params.token);
    if (!report) return res.status(404).json({ error: 'Shared incident link is invalid or expired.' });
    return res.json({
      report: sanitizeReportForClient(report, { stripShareToken: true }),
      readOnly: true,
    });
  });

  router.post('/analyze', aiRateLimit, requireWorkspace, handleUpload, async (req, res) => {
    try {
      const { text, locationHint, outputLanguage } = parseValidatedInputs(req);
      const mediaFiles = await collectValidatedMedia(req);

      if (!text && mediaFiles.length === 0) {
        return res.status(400).json({
          error: 'Please enter a situation description, upload an image/screenshot, or record a voice message.',
        });
      }

      const { analysis, modelUsed, resourceBundle, geoBundle } = await executeTriagePipeline({
        req,
        text,
        locationHint,
        outputLanguage,
        mediaFiles,
      });

      const evidencePreviews = sanitizeThumbnails(req.body?.evidenceThumbnails, req.body?.sampleImageName);
      const report = {
        id: generateReportId(),
        workspaceId: req.workspaceId,
        shareToken: generateShareToken(),
        isOfflineDemo: false,
        modelUsed,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        status: 'active',
        inputSummary: {
          text,
          locationHint,
          imageCount: mediaFiles.filter((f) => f.kind === 'image').length,
          hasAudio: mediaFiles.some((f) => f.kind === 'audio'),
          mediaNames: mediaFiles.map((f) => f.originalname),
          outputLanguage,
        },
        evidencePreviews,
        analysis,
        resourceBundle,
        geoBundle,
        history: [
          {
            timestamp: new Date().toISOString(),
            type: 'initial_triage',
            note: text || 'Multimodal evidence analyzed by Gemini.',
            mediaCount: mediaFiles.length,
          },
        ],
      };

      await saveReport(report);
      return res.status(201).json({ report: sanitizeReportForClient(report) });
    } catch (err) {
      return sendSafeError(res, err, 'ANALYSIS_ERROR', 'Failed to analyze crisis report.');
    }
  });

  router.post('/reports/:id/clarify', aiRateLimit, requireWorkspace, handleUpload, async (req, res) => {
    try {
      if (!validateSafeParam(req.params.id)) {
        return res.status(400).json({ error: 'Invalid report ID.' });
      }
      const existing = await getReportById(req.params.id, req.workspaceId);
      if (!existing) {
        return res.status(404).json({ error: 'Report not found in your workspace.' });
      }
      if (existing.isOfflineDemo) {
        return res.status(400).json({
          error: 'Offline sample preview cannot be refined live. Run a live analysis with a Gemini API key first.',
        });
      }

      const { text: followUpText, locationHint, outputLanguage } = parseValidatedInputs(
        req,
        existing.inputSummary?.locationHint || '',
        existing.inputSummary?.outputLanguage || 'both'
      );
      const mediaFiles = await collectValidatedMedia(req);

      if (!followUpText && mediaFiles.length === 0) {
        return res.status(400).json({ error: 'Provide follow-up text, image, or audio to update the report.' });
      }

      const { analysis, modelUsed, resourceBundle, geoBundle } = await executeTriagePipeline({
        req,
        text: followUpText,
        locationHint,
        outputLanguage,
        mediaFiles,
        followUpContext: {
          originalReportText: existing.inputSummary?.text,
          previousEvidenceTimeline: existing.analysis?.evidence_timeline || [],
          previousAnalysis: existing.analysis,
        },
      });

      const newPreviews = sanitizeThumbnails(req.body?.evidenceThumbnails, req.body?.sampleImageName);
      const updated = await updateReport(
        existing.id,
        (prev) => ({
          ...prev,
          modelUsed,
          updatedAt: new Date().toISOString(),
          inputSummary: {
            ...prev.inputSummary,
            locationHint,
            imageCount: (prev.inputSummary?.imageCount || 0) + mediaFiles.filter((f) => f.kind === 'image').length,
            hasAudio: Boolean(prev.inputSummary?.hasAudio || mediaFiles.some((f) => f.kind === 'audio')),
          },
          evidencePreviews: [...(prev.evidencePreviews || []), ...newPreviews].slice(0, 6),
          analysis,
          resourceBundle,
          geoBundle,
          history: [
            ...(prev.history || []),
            {
              timestamp: new Date().toISOString(),
              type: 'evidence_fused',
              note: followUpText || 'Additional media evidence fused by Gemini.',
              mediaCount: mediaFiles.length,
            },
          ],
        }),
        req.workspaceId
      );

      return res.json({ report: sanitizeReportForClient(updated) });
    } catch (err) {
      return sendSafeError(res, err, 'CLARIFY_ERROR', 'Failed to refine crisis report.');
    }
  });

  router.get('/reports', requireWorkspace, async (req, res) => {
    const reports = await listReports(req.workspaceId);
    res.json({ reports: reports.map((r) => sanitizeReportForClient(r)) });
  });

  router.get('/reports/:id', requireWorkspace, async (req, res) => {
    if (!validateSafeParam(req.params.id)) return res.status(400).json({ error: 'Invalid report ID.' });
    const report = await getReportById(req.params.id, req.workspaceId);
    if (!report) return res.status(404).json({ error: 'Report not found.' });
    return res.json({ report: sanitizeReportForClient(report) });
  });

  router.patch('/reports/:id', requireWorkspace, async (req, res) => {
    if (!validateSafeParam(req.params.id)) return res.status(400).json({ error: 'Invalid report ID.' });
    const { status, toggleStepId } = req.body || {};

    if (status !== undefined && (typeof status !== 'string' || !VALID_STATUSES.has(status))) {
      return res.status(400).json({ error: 'Invalid status. Expected active, dispatched, or resolved.' });
    }
    if (toggleStepId !== undefined && (typeof toggleStepId !== 'string' || !toggleStepId.trim() || toggleStepId.length > 64)) {
      return res.status(400).json({ error: 'Invalid toggleStepId.' });
    }
    if (status === undefined && toggleStepId === undefined) {
      return res.status(400).json({ error: 'Provide status or toggleStepId to update.' });
    }

    const updated = await updateReport(
      req.params.id,
      (prev) => {
        const next = { ...prev, updatedAt: new Date().toISOString() };
        if (status) {
          next.status = status;
        }
        if (toggleStepId && Array.isArray(prev.analysis?.action_steps)) {
          next.analysis = {
            ...prev.analysis,
            action_steps: prev.analysis.action_steps.map((step) =>
              step.id === toggleStepId ? { ...step, completed: !step.completed } : step
            ),
          };
        }
        return next;
      },
      req.workspaceId
    );

    if (!updated) return res.status(404).json({ error: 'Report not found.' });
    return res.json({ report: sanitizeReportForClient(updated) });
  });

  router.delete('/reports/:id', requireWorkspace, async (req, res) => {
    if (!validateSafeParam(req.params.id)) return res.status(400).json({ error: 'Invalid report ID.' });
    const removed = await deleteReport(req.params.id, req.workspaceId);
    if (!removed) return res.status(404).json({ error: 'Report not found.' });
    return res.json({ deleted: true, id: req.params.id });
  });

  router.get('/reports/:id/export', requireWorkspace, async (req, res) => {
    if (!validateSafeParam(req.params.id)) return res.status(400).json({ error: 'Invalid report ID.' });
    const format = typeof req.query.format === 'string' ? req.query.format.trim().toLowerCase() : 'markdown';
    if (!VALID_EXPORT_FORMATS.has(format)) {
      return res.status(400).json({ error: 'Invalid export format. Use markdown, txt, or json.' });
    }

    const report = await getReportById(req.params.id, req.workspaceId);
    if (!report) return res.status(404).json({ error: 'Report not found.' });
    const safeFileId = sanitizeFilename(report.id, 'report');

    if (format === 'json') {
      res.setHeader('Content-Disposition', `attachment; filename="${safeFileId}.json"`);
      return res.json(sanitizeReportForClient(report));
    }
    if (format === 'txt') {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${safeFileId}.txt"`);
      return res.send(formatReportPlainText(report));
    }
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFileId}.md"`);
    return res.send(formatReportMarkdown(report));
  });

  return router;
}
