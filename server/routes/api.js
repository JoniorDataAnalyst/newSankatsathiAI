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
import {
  deleteReport,
  formatReportMarkdown,
  formatReportPlainText,
  generateReportId,
  generateShareToken,
  getReportById,
  getReportByShareToken,
  listReports,
  saveReport,
  updateReport,
} from '../storage/reportStore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SAMPLES_DIR = path.resolve(__dirname, '../../public/samples');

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
  return mime.split(';')[0].trim().toLowerCase();
}

function resolveWorkspaceId(req) {
  const fromHeader = typeof req.headers['x-workspace-id'] === 'string' ? req.headers['x-workspace-id'].trim() : '';
  const fromQuery = typeof req.query?.workspaceId === 'string' ? req.query.workspaceId.trim() : '';
  const raw = fromHeader || fromQuery;
  return /^[a-zA-Z0-9_-]{6,64}$/.test(raw) ? raw : 'default';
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
    // ignore invalid thumbnail metadata
  }
  return safe;
}

// Lightweight per-IP rate limiter to protect the server's free-tier Gemini quota when shared publicly
const aiRateBuckets = new Map();
const AI_WINDOW_MS = 15 * 60 * 1000;
const AI_MAX_REQUESTS = 30;

function aiRateLimit(req, res, next) {
  const ip = req.headers['cf-connecting-ip'] || req.ip || 'local';
  const now = Date.now();
  const bucket = aiRateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    aiRateBuckets.set(ip, { count: 1, resetAt: now + AI_WINDOW_MS });
    return next();
  }
  if (bucket.count >= AI_MAX_REQUESTS) {
    const retrySec = Math.ceil((bucket.resetAt - now) / 1000);
    return res.status(429).json({
      error: `Too many AI requests from this device. Please wait ${retrySec}s before trying again.`,
    });
  }
  bucket.count += 1;
  return next();
}

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB max per media file

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 5,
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
    if (!ALLOWED_IMAGE_MIMES.has(mime)) {
      const err = new Error(`Unsupported image format (${mime}). Use JPEG, PNG, WebP, or HEIC.`);
      err.status = 400;
      throw err;
    }
    if (!validateMediaSignature(img.buffer, mime)) {
      const err = new Error(`Invalid or corrupted image signature for "${img.originalname}".`);
      err.status = 400;
      throw err;
    }
    files.push({
      kind: 'image',
      originalname: img.originalname,
      mimetype: mime,
      size: img.size,
      buffer: img.buffer,
    });
  }

  for (const aud of rawAudio) {
    let mime = normalizeMime(aud.mimetype);
    if (mime === 'video/webm') mime = 'audio/webm';
    if (!ALLOWED_AUDIO_MIMES.has(mime)) {
      const err = new Error(`Unsupported audio format (${mime}). Use WebM, MP3, WAV, OGG, or M4A.`);
      err.status = 400;
      throw err;
    }
    const normalizedAudioMime = mime === 'audio/x-m4a' || mime === 'audio/m4a' ? 'audio/mp4' : mime;
    if (!validateMediaSignature(aud.buffer, normalizedAudioMime)) {
      const err = new Error(`Invalid or corrupted audio signature for "${aud.originalname}".`);
      err.status = 400;
      throw err;
    }
    files.push({
      kind: 'audio',
      originalname: aud.originalname,
      mimetype: normalizedAudioMime,
      size: aud.size,
      buffer: aud.buffer,
    });
  }

  // Allow referencing one of our built-in sample scenario images safely by filename only
  const sampleImageName = typeof req.body?.sampleImageName === 'string' ? req.body.sampleImageName.trim() : '';
  if (sampleImageName) {
    const safeName = path.basename(sampleImageName);
    if (safeName !== sampleImageName || !/\.(png|jpe?g|webp)$/i.test(safeName)) {
      const err = new Error('Invalid sample image reference.');
      err.status = 400;
      throw err;
    }
    const targetPath = path.join(SAMPLES_DIR, safeName);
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
      // Sample file missing; skip gracefully
    }
  }

  return files;
}

function sanitizeReportForClient(report) {
  if (!report) return null;
  const { workspaceId: _ws, ...rest } = report;
  return rest;
}

export function createApiRouter(getNetworkUrls) {
  const router = express.Router();

  router.get('/health', (req, res) => {
    const hasServerKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());
    const hasHeaderKey = Boolean(req.headers['x-gemini-api-key'] && String(req.headers['x-gemini-api-key']).trim());
    res.json({
      status: 'ok',
      geminiConfigured: hasServerKey || hasHeaderKey,
      serverKeyConfigured: hasServerKey,
      model: DEFAULT_GEMINI_MODEL,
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
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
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

  // Read-only shared Responder link endpoint (only returns the specific report matching shareToken)
  router.get('/shared/:token', async (req, res) => {
    const report = await getReportByShareToken(req.params.token);
    if (!report) return res.status(404).json({ error: 'Shared incident link is invalid or expired.' });
    return res.json({ report: sanitizeReportForClient(report), readOnly: true });
  });

  router.post('/analyze', aiRateLimit, handleUpload, async (req, res) => {
    try {
      const workspaceId = resolveWorkspaceId(req);
      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const locationHint = typeof req.body?.locationHint === 'string' ? req.body.locationHint.trim() : '';
      const outputLanguage = ['en', 'hi', 'both'].includes(req.body?.outputLanguage)
        ? req.body.outputLanguage
        : 'both';

      const mediaFiles = await collectValidatedMedia(req);

      if (!text && mediaFiles.length === 0) {
        return res.status(400).json({
          error: 'Please enter a situation description, upload an image/screenshot, or record a voice message.',
        });
      }

      const apiKey = resolveApiKey(req.headers['x-gemini-api-key']);
      if (!apiKey) {
        return res.status(400).json({
          code: 'MISSING_API_KEY',
          error:
            'Gemini API key is not configured yet. Add GEMINI_API_KEY to .env or paste your Gemini API key in Settings.',
        });
      }

      const { analysis, modelUsed } = await analyzeWithGemini({
        text,
        locationHint,
        outputLanguage,
        files: mediaFiles,
        apiKey,
      });

      const locationQuery = locationHint || (analysis.extracted_entities?.location_clues || []).join(', ');
      const [resourceBundle, geoBundle] = await Promise.all([
        Promise.resolve(matchVerifiedResources(analysis.recommended_service_keys, analysis.category, locationQuery)),
        resolveCrisisGeoContext(locationHint, analysis.extracted_entities?.location_clues || []),
      ]);

      const evidencePreviews = sanitizeThumbnails(req.body?.evidenceThumbnails, req.body?.sampleImageName);

      const report = {
        id: generateReportId(),
        workspaceId,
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
      const status = err.status || (err.code === 'MISSING_API_KEY' ? 400 : 502);
      const message = err.message || 'Failed to analyze crisis report.';
      return res.status(status).json({
        code: err.code || 'ANALYSIS_ERROR',
        error: message,
      });
    }
  });

  router.post('/reports/:id/clarify', aiRateLimit, handleUpload, async (req, res) => {
    try {
      const workspaceId = resolveWorkspaceId(req);
      const existing = await getReportById(req.params.id, workspaceId);
      if (!existing) {
        return res.status(404).json({ error: 'Report not found in your workspace.' });
      }
      if (existing.isOfflineDemo) {
        return res.status(400).json({
          error: 'Offline sample preview cannot be refined live. Run a live analysis with a Gemini API key first.',
        });
      }

      const followUpText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const locationHint =
        typeof req.body?.locationHint === 'string' && req.body.locationHint.trim()
          ? req.body.locationHint.trim()
          : existing.inputSummary?.locationHint || '';
      const outputLanguage = ['en', 'hi', 'both'].includes(req.body?.outputLanguage)
        ? req.body.outputLanguage
        : existing.inputSummary?.outputLanguage || 'both';

      const mediaFiles = await collectValidatedMedia(req);
      if (!followUpText && mediaFiles.length === 0) {
        return res.status(400).json({ error: 'Provide follow-up text, image, or audio to update the report.' });
      }

      const apiKey = resolveApiKey(req.headers['x-gemini-api-key']);
      const { analysis, modelUsed } = await analyzeWithGemini({
        text: followUpText,
        locationHint,
        outputLanguage,
        files: mediaFiles,
        followUpContext: {
          originalReportText: existing.inputSummary?.text,
          previousEvidenceTimeline: existing.analysis?.evidence_timeline || [],
          previousAnalysis: existing.analysis,
        },
        apiKey,
      });

      const locationQuery = locationHint || (analysis.extracted_entities?.location_clues || []).join(', ');
      const [resourceBundle, geoBundle] = await Promise.all([
        Promise.resolve(matchVerifiedResources(analysis.recommended_service_keys, analysis.category, locationQuery)),
        resolveCrisisGeoContext(locationHint, analysis.extracted_entities?.location_clues || []),
      ]);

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
        workspaceId
      );

      return res.json({ report: sanitizeReportForClient(updated) });
    } catch (err) {
      const status = err.status || 502;
      return res.status(status).json({
        code: err.code || 'CLARIFY_ERROR',
        error: err.message || 'Failed to refine crisis report.',
      });
    }
  });

  router.get('/reports', async (req, res) => {
    const workspaceId = resolveWorkspaceId(req);
    const reports = await listReports(workspaceId);
    res.json({ reports: reports.map(sanitizeReportForClient) });
  });

  router.get('/reports/:id', async (req, res) => {
    const workspaceId = resolveWorkspaceId(req);
    const report = await getReportById(req.params.id, workspaceId);
    if (!report) return res.status(404).json({ error: 'Report not found.' });
    return res.json({ report: sanitizeReportForClient(report) });
  });

  router.patch('/reports/:id', async (req, res) => {
    const workspaceId = resolveWorkspaceId(req);
    const { status, toggleStepId } = req.body || {};
    const validStatuses = new Set(['active', 'dispatched', 'resolved']);

    const updated = await updateReport(
      req.params.id,
      (prev) => {
        const next = { ...prev, updatedAt: new Date().toISOString() };
        if (status && validStatuses.has(status)) {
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
      workspaceId
    );

    if (!updated) return res.status(404).json({ error: 'Report not found.' });
    return res.json({ report: sanitizeReportForClient(updated) });
  });

  router.delete('/reports/:id', async (req, res) => {
    const workspaceId = resolveWorkspaceId(req);
    const removed = await deleteReport(req.params.id, workspaceId);
    if (!removed) return res.status(404).json({ error: 'Report not found.' });
    return res.json({ deleted: true, id: req.params.id });
  });

  router.get('/reports/:id/export', async (req, res) => {
    const workspaceId = resolveWorkspaceId(req);
    const report = await getReportById(req.params.id, workspaceId);
    if (!report) return res.status(404).json({ error: 'Report not found.' });
    const format = req.query.format || 'markdown';

    if (format === 'json') {
      res.setHeader('Content-Disposition', `attachment; filename="${report.id}.json"`);
      return res.json(sanitizeReportForClient(report));
    }
    if (format === 'txt') {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${report.id}.txt"`);
      return res.send(formatReportPlainText(report));
    }
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${report.id}.md"`);
    return res.send(formatReportMarkdown(report));
  });

  return router;
}
