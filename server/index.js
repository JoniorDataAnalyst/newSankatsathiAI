import 'dotenv/config';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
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

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(cors());
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '2mb' }));

  // Serve sample scenario images & PWA static assets
  app.use('/samples', express.static(path.join(PUBLIC_DIR, 'samples')));
  app.use(express.static(PUBLIC_DIR));

  // API routes
  app.use('/api', createApiRouter(() => getLanUrls(PORT)));

  // Serve built React SPA in production
  if (fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get(/^(?!\/api|\/samples).*/, (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  return app;
}

// Only start HTTP listener when executed directly (not when imported by tests)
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
