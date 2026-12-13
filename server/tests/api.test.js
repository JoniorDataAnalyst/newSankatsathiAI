import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../index.js';
import { matchVerifiedResources, VERIFIED_RESOURCES } from '../data/verifiedResources.js';
import { formatReportMarkdown, formatReportPlainText, saveReport, getReportByShareToken, listReports, deleteReport } from '../storage/reportStore.js';
import { OFFLINE_DEMO_REPORT } from '../data/sampleScenarios.js';
import { computeDispatchEstimates } from '../../src/utils/etaEstimator.js';
import { validateMediaSignature } from '../utils/mediaGuard.js';
import { extractGpsFromText, haversineKm } from '../services/geoService.js';

function startTestServer() {
  const app = createApp();
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${addr.port}`,
      });
    });
  });
}

test('GET /api/health returns ok and model metadata', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, 'ok');
    assert.ok(typeof data.geminiConfigured === 'boolean');
    assert.ok(data.model);
  } finally {
    server.close();
  }
});

test('GET /api/scenarios and /api/demo-preview return expected payloads', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const scRes = await fetch(`${baseUrl}/api/scenarios`);
    assert.equal(scRes.status, 200);
    const scData = await scRes.json();
    assert.ok(Array.isArray(scData.scenarios) && scData.scenarios.length >= 4);

    const demoRes = await fetch(`${baseUrl}/api/demo-preview`);
    assert.equal(demoRes.status, 200);
    const demoData = await demoRes.json();
    assert.equal(demoData.report.isOfflineDemo, true);
    assert.ok(demoData.report.resourceBundle.resources.length >= 1);
  } finally {
    server.close();
  }
});

test('GET /api/resources filters by category and search query', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/resources?category=flood&q=1070`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.resources.length, 1);
    assert.equal(data.resources[0].phone, '1070');
  } finally {
    server.close();
  }
});

test('POST /api/analyze rejects empty payload with 400', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const form = new FormData();
    form.append('text', '   ');
    const res = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      body: form,
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.ok(data.error);
  } finally {
    server.close();
  }
});

test('POST /api/analyze returns MISSING_API_KEY when no key provided', async () => {
  const prev = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  const { server, baseUrl } = await startTestServer();
  try {
    const form = new FormData();
    form.append('text', 'Children are stuck near the school, roads are blocked and water levels are rising.');
    const res = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      body: form,
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(data.code, 'MISSING_API_KEY');
  } finally {
    if (prev !== undefined) process.env.GEMINI_API_KEY = prev;
    server.close();
  }
});

test('POST /api/analyze allows >10MB (e.g. 11MB) and rejects >25MB with 413', async () => {
  const prev = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  const { server, baseUrl } = await startTestServer();
  try {
    // 11 MB image with valid JPEG magic bytes should pass Multer (25 MB cap) and reach MISSING_API_KEY check
    const buf11 = new Uint8Array(11 * 1024 * 1024);
    buf11[0] = 0xff;
    buf11[1] = 0xd8;
    buf11[2] = 0xff;
    buf11[3] = 0xe0;
    const form11 = new FormData();
    form11.append('images', new Blob([buf11], { type: 'image/jpeg' }), 'big-phone.jpg');
    const res11 = await fetch(`${baseUrl}/api/analyze`, { method: 'POST', body: form11 });
    assert.equal(res11.status, 400);
    const data11 = await res11.json();
    assert.equal(data11.code, 'MISSING_API_KEY');

    // Spoofed signature pretending to be JPEG should be rejected cleanly with 400
    const formBad = new FormData();
    formBad.append('images', new Blob(['NOT_A_JPEG_EXE'], { type: 'image/jpeg' }), 'spoof.jpg');
    const resBad = await fetch(`${baseUrl}/api/analyze`, { method: 'POST', body: formBad });
    assert.equal(resBad.status, 400);
    const dataBad = await resBad.json();
    assert.match(dataBad.error, /Invalid or corrupted image signature/i);

    // 26 MB image should be rejected cleanly with 413
    const form26 = new FormData();
    form26.append('images', new Blob([new Uint8Array(26 * 1024 * 1024)], { type: 'image/jpeg' }), 'huge.jpg');
    const res26 = await fetch(`${baseUrl}/api/analyze`, { method: 'POST', body: form26 });
    assert.equal(res26.status, 413);
    const data26 = await res26.json();
    assert.match(data26.error, /25 MB/);
  } finally {
    if (prev !== undefined) process.env.GEMINI_API_KEY = prev;
    server.close();
  }
});

test('matchVerifiedResources always includes 112 and safe map links', () => {
  const bundle = matchVerifiedResources(['1098_childline'], 'flood', 'Patna School');
  assert.equal(bundle.resources[0].phone, '112');
  assert.ok(bundle.resources.some((r) => r.phone === '1098'));
  assert.ok(bundle.localSearchLinks.every((l) => l.mapsUrl.startsWith('https://www.google.com/maps/search/')));
  assert.ok(VERIFIED_RESOURCES.every((r) => r.verificationNote));
});

test('Report export helpers format Markdown and plain text cleanly', () => {
  const sample = {
    ...OFFLINE_DEMO_REPORT,
    resourceBundle: matchVerifiedResources(['112_national_emergency'], 'flood', 'School'),
  };
  const md = formatReportMarkdown(sample);
  const txt = formatReportPlainText(sample);
  assert.match(md, /Crisis Situation Report/);
  assert.match(md, /AI Risk Inferences/);
  assert.match(txt, /SANKATSETU AI SITREP/);
});

test('computeDispatchEstimates adds delay for blocked/landslide roads and grounds in OSM distance', () => {
  const clearEta = computeDispatchEstimates({
    category: 'medical',
    urgency_level: 'HIGH',
    verified_facts: ['Patient fainted inside home'],
  });
  const blockedEta = computeDispatchEstimates({
    category: 'flood',
    urgency_level: 'CRITICAL',
    verified_facts: ['Severe landslide and roads are blocked by boulders'],
  });
  assert.equal(clearEta.isLiveCadActive, false);
  assert.equal(blockedEta.isLiveCadActive, false);
  assert.equal(blockedEta.hasSevereObstruction, true);
  assert.ok(blockedEta.units[0].eta.max > clearEta.units[0].eta.max);

  const geoEta = computeDispatchEstimates(
    { category: 'medical', urgency_level: 'HIGH', verified_facts: [] },
    'Chikhaldara',
    null,
    {
      nearestByType: {
        hospital: { name: 'Rural Hospital', distanceKm: 4.5, directionsUrl: 'https://maps.google.com' },
      },
    }
  );
  assert.equal(geoEta.isDistanceGrounded, true);
  assert.equal(geoEta.units[1].eta.facility.name, 'Rural Hospital');
});

test('Media signature guard, GPS parser, Haversine, and workspace isolation behave cleanly', async () => {
  assert.equal(validateMediaSignature(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d]), 'image/png'), true);
  assert.equal(validateMediaSignature(Buffer.from('fake-script'), 'image/png'), false);

  const gps = extractGpsFromText('Near bridge (GPS: 21.40120, 77.32100)');
  assert.ok(gps && Math.abs(gps.lat - 21.4012) < 0.0001);
  assert.ok(haversineKm(21.4012, 77.321, 21.4112, 77.331) > 1);

  const testId = `TEST-WS-${Date.now()}`;
  const shareTok = `tok_${Date.now()}`;
  await saveReport({
    ...OFFLINE_DEMO_REPORT,
    id: testId,
    workspaceId: 'ws_alpha_test',
    shareToken: shareTok,
    isOfflineDemo: false,
  });
  try {
    const alphaList = await listReports('ws_alpha_test');
    const betaList = await listReports('ws_beta_test');
    assert.ok(alphaList.some((r) => r.id === testId));
    assert.equal(betaList.some((r) => r.id === testId), false);
    const shared = await getReportByShareToken(shareTok);
    assert.equal(shared.id, testId);
  } finally {
    await deleteReport(testId, 'ws_alpha_test');
  }
});
