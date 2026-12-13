import 'dotenv/config';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { createApiRouter } from './routes/api.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PORT = Number(process.env.PORT || 3000);

function getLanUrls(port = PORT) {
  const urls = [`http://localhost:${port}`];
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const info of interfaces[name] || []) {
      if (info.family === 'IPv4' && !info.internal) {
        urls.push(`http://${info.address}:${port}`);
      }
    }
  }
  return urls;
}

function isPrivateLanIpv4(host) {
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  const match172 = host.match(/^172\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/);
  if (match172) {
    const second = Number(match172[1]);
    return second >= 16 && second <= 31;
  }
  return false;
}

export function isAllowedCorsOrigin(origin) {
  if (!origin) return true;
  const extraOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  if (extraOrigins.includes(origin)) return true;

  if (process.env.RENDER_EXTERNAL_URL) {
    try {
      if (new URL(process.env.RENDER_EXTERNAL_URL).origin === origin) {
        return true;
      }
    } catch {
      // ignore invalid env URL
    }
  }

  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1') return true;
    if (isPrivateLanIpv4(host)) return true;
  } catch {
    return false;
  }
  return false;
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:', 'blob:', 'https://*.tile.openstreetmap.org'],
          connectSrc: ["'self'", 'https://nominatim.openstreetmap.org', 'https://overpass-api.de'],
          mediaSrc: ["'self'", 'blob:'],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'self'"],
        },
      },
      crossOriginEmbedderPolicy: false,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    })
  );

  app.use((_req, res, next) => {
    res.setHeader(
      'Permissions-Policy',
      'camera=(self), microphone=(self), geolocation=(self), payment=(), usb=(), interest-cohort=()'
    );
    next();
  });

  app.use(
    cors({
      origin(origin, callback) {
        if (isAllowedCorsOrigin(origin)) {
          return callback(null, true);
        }
        const err = new Error('Origin not allowed by CORS policy');
        err.status = 403;
        return callback(err);
      },
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'x-workspace-id', 'x-gemini-api-key'],
    })
  );

  app.use(express.json({ limit: '256kb' }));

  app.use('/samples', express.static(path.join(PUBLIC_DIR, 'samples')));
  app.use(express.static(PUBLIC_DIR));

  app.use('/api', createApiRouter(() => getLanUrls(PORT)));

  if (fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get(/^(?!\/api|\/samples).*/, (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    const message = status >= 500 ? 'Internal server error' : err.message;
    res.status(status).json({ error: message });
  });

  return app;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const app = createApp();
  app.listen(PORT, '0.0.0.0', () => {
    const urls = getLanUrls(PORT);
    console.log('\n🚨 SankatSetu AI Server running!');
    urls.forEach((u, idx) => {
      console.log(idx === 0 ? `   Desktop: ${u}` : `   Mobile (Same Wi-Fi): ${u}`);
    });
    console.log(
      `   Gemini API Key: ${process.env.GEMINI_API_KEY ? 'Configured via .env ✅' : 'Not set in .env (can be entered in UI Settings) ⚠️'}\n`
    );
  });
}
