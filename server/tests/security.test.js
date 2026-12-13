import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const TEST_STORE_FILE = path.join(os.tmpdir(), `sankatsetu-sec-test-${process.pid}.json`);
process.env.REPORTS_STORE_PATH = TEST_STORE_FILE;

const { createApp, isAllowedCorsOrigin } = await import('../index.js');
const { createRateLimiter } = await import('../utils/rateLimiter.js');
const { validateMediaSignature } = await import('../utils/mediaGuard.js');
const { CrisisAnalysisZod, resolveApiKey } = await import('../services/geminiService.js');
const { OFFLINE_DEMO_REPORT } = await import('../data/sampleScenarios.js');
const { deleteReport, getReportById, listReports, saveReport, updateReport } = await import('../storage/reportStore.js');
const { buildSmsHref, safeExternalUrl, safePhoneHref } = await import('../../src/utils/safeUrl.js');

after(async () => {
  await fs.unlink(TEST_STORE_FILE).catch(() => {});
});

function startSecurityTestServer() {
  const app = createApp();
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test('Helmet sets CSP, Permissions-Policy, frameguard, and referrer-policy headers', async () => {
  const { server, baseUrl } = await startSecurityTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const csp = res.headers.get('content-security-policy') || '';
    assert.match(csp, /default-src 'self'/);
    assert.match(csp, /object-src 'none'/);
    assert.match(csp, /form-action 'self'/);
    assert.match(csp, /frame-ancestors 'self'/);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.match(res.headers.get('permissions-policy') || '', /payment=\(\)/);
  } finally {
    server.close();
  }
});

test('CORS allowlist accepts localhost, RFC1918 LAN, and configured origins, and blocks untrusted hosts with 403', async () => {
  assert.equal(isAllowedCorsOrigin(undefined), true);
  assert.equal(isAllowedCorsOrigin('http://localhost:5173'), true);
  assert.equal(isAllowedCorsOrigin('http://127.0.0.1:3000'), true);
  assert.equal(isAllowedCorsOrigin('http://192.168.1.24:3000'), true);
  assert.equal(isAllowedCorsOrigin('http://10.0.0.15:3000'), true);
  assert.equal(isAllowedCorsOrigin('http://172.16.5.20:3000'), true);
  assert.equal(isAllowedCorsOrigin('http://172.32.5.20:3000'), false);
  assert.equal(isAllowedCorsOrigin('https://evil.onrender.com'), false);
  assert.equal(isAllowedCorsOrigin('https://evil-phishing.example'), false);
  assert.equal(isAllowedCorsOrigin('file://localhost'), false);

  const prevAllowed = process.env.ALLOWED_ORIGINS;
  process.env.ALLOWED_ORIGINS = 'https://sankatsetu.example.org';
  try {
    assert.equal(isAllowedCorsOrigin('https://sankatsetu.example.org'), true);
  } finally {
    if (prevAllowed !== undefined) process.env.ALLOWED_ORIGINS = prevAllowed;
    else delete process.env.ALLOWED_ORIGINS;
  }

  const { server, baseUrl } = await startSecurityTestServer();
  try {
    const blocked = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://evil-phishing.example' },
    });
    assert.equal(blocked.status, 403);
    assert.equal(blocked.headers.get('access-control-allow-origin'), null);

    const allowed = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    assert.equal(allowed.status, 200);
    assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  } finally {
    server.close();
  }
});

test('Workspace auth requires valid x-workspace-id header and ignores query param leakage', async () => {
  const { server, baseUrl } = await startSecurityTestServer();
  try {
    const checks = [
      fetch(`${baseUrl}/api/reports`),
      fetch(`${baseUrl}/api/reports?workspaceId=ws_query_leak_1234`),
      fetch(`${baseUrl}/api/reports`, { headers: { 'x-workspace-id': 'short' } }),
      fetch(`${baseUrl}/api/reports/INC-123456`),
      fetch(`${baseUrl}/api/reports/INC-123456`, { method: 'PATCH' }),
      fetch(`${baseUrl}/api/reports/INC-123456`, { method: 'DELETE' }),
      fetch(`${baseUrl}/api/reports/INC-123456/export`),
      fetch(`${baseUrl}/api/analyze`, { method: 'POST', body: new FormData() }),
      fetch(`${baseUrl}/api/reports/INC-123456/clarify`, { method: 'POST', body: new FormData() }),
    ];

    const responses = await Promise.all(checks);
    for (const res of responses) {
      assert.equal(res.status, 401);
      const body = await res.json();
      assert.equal(body.code, 'WORKSPACE_REQUIRED');
    }
  } finally {
    server.close();
  }
});

test('reportStore fails closed when workspaceId is empty or missing', async () => {
  const id = `FAILCLOSE-${Date.now()}`;
  const ws = 'ws_fail_closed_owner_01';
  await saveReport({
    ...OFFLINE_DEMO_REPORT,
    id,
    workspaceId: ws,
    shareToken: `tok_${Date.now()}`,
    isOfflineDemo: false,
  });
  try {
    assert.deepEqual(await listReports(''), []);
    assert.equal(await getReportById(id, ''), null);
    assert.equal(await updateReport(id, (r) => r, ''), null);
    assert.equal(await deleteReport(id, ''), false);
  } finally {
    await deleteReport(id, ws).catch(() => {});
  }
});

test('Cross-workspace CRUD, export, parameter validation, and share token strip secrets', async () => {
  const ownerWs = 'ws_owner_alpha_001';
  const otherWs = 'ws_other_beta_002';
  const ownerHeaders = { 'x-workspace-id': ownerWs };
  const otherHeaders = { 'x-workspace-id': otherWs };
  const reportId = `SEC-TEST-${Date.now()}`;
  const shareToken = `shr_${Date.now()}_alpha`;

  await saveReport({
    ...OFFLINE_DEMO_REPORT,
    id: reportId,
    workspaceId: ownerWs,
    shareToken,
    status: 'active',
    isOfflineDemo: false,
  });

  const { server, baseUrl } = await startSecurityTestServer();
  try {
    assert.equal((await fetch(`${baseUrl}/api/reports/bad!id`, { headers: ownerHeaders })).status, 400);
    assert.equal((await fetch(`${baseUrl}/api/shared/bad!`)).status, 400);

    assert.equal((await fetch(`${baseUrl}/api/reports/${reportId}`, { headers: otherHeaders })).status, 404);
    assert.equal(
      (
        await fetch(`${baseUrl}/api/reports/${reportId}`, {
          method: 'PATCH',
          headers: { ...otherHeaders, 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'resolved' }),
        })
      ).status,
      404
    );
    assert.equal((await fetch(`${baseUrl}/api/reports/${reportId}/export`, { headers: otherHeaders })).status, 404);
    assert.equal(
      (await fetch(`${baseUrl}/api/reports/${reportId}`, { method: 'DELETE', headers: otherHeaders })).status,
      404
    );

    const listRes = await fetch(`${baseUrl}/api/reports`, { headers: ownerHeaders });
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    const found = listBody.reports.find((r) => r.id === reportId);
    assert.ok(found);
    assert.equal('workspaceId' in found, false);

    const patchRes = await fetch(`${baseUrl}/api/reports/${reportId}`, {
      method: 'PATCH',
      headers: { ...ownerHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'dispatched', toggleStepId: 'step-1' }),
    });
    assert.equal(patchRes.status, 200);
    const patchBody = await patchRes.json();
    assert.equal(patchBody.report.status, 'dispatched');
    assert.equal(patchBody.report.analysis.action_steps[0].completed, true);

    const mdRes = await fetch(`${baseUrl}/api/reports/${reportId}/export?format=markdown`, { headers: ownerHeaders });
    assert.equal(mdRes.status, 200);
    assert.match(mdRes.headers.get('content-type') || '', /text\/markdown/);

    const txtRes = await fetch(`${baseUrl}/api/reports/${reportId}/export?format=txt`, { headers: ownerHeaders });
    assert.equal(txtRes.status, 200);
    assert.match(txtRes.headers.get('content-type') || '', /text\/plain/);

    // Public read-only share endpoint strips both workspaceId and shareToken
    const shareRes = await fetch(`${baseUrl}/api/shared/${shareToken}`);
    assert.equal(shareRes.status, 200);
    const shareBody = await shareRes.json();
    assert.equal(shareBody.readOnly, true);
    assert.equal('workspaceId' in shareBody.report, false);
    assert.equal('shareToken' in shareBody.report, false);

    const delRes = await fetch(`${baseUrl}/api/reports/${reportId}`, { method: 'DELETE', headers: ownerHeaders });
    assert.equal(delRes.status, 200);
    assert.equal((await fetch(`${baseUrl}/api/reports/${reportId}`, { headers: ownerHeaders })).status, 404);
  } finally {
    await deleteReport(reportId, ownerWs).catch(() => {});
    server.close();
  }
});

test('Input length bounds, API key format validation, and sample path traversal guards work', async () => {
  const { server, baseUrl } = await startSecurityTestServer();
  const headers = { 'x-workspace-id': 'ws_bounds_tester_01' };
  try {
    const longTextForm = new FormData();
    longTextForm.append('text', 'A'.repeat(8001));
    assert.equal((await fetch(`${baseUrl}/api/analyze`, { method: 'POST', headers, body: longTextForm })).status, 400);

    const longLocForm = new FormData();
    longLocForm.append('text', 'Flood alert');
    longLocForm.append('locationHint', 'X'.repeat(301));
    assert.equal((await fetch(`${baseUrl}/api/analyze`, { method: 'POST', headers, body: longLocForm })).status, 400);

    const badKeyForm = new FormData();
    badKeyForm.append('text', 'Flood alert');
    const badKeyRes = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { ...headers, 'x-gemini-api-key': 'invalid key!@#$' },
      body: badKeyForm,
    });
    assert.equal(badKeyRes.status, 400);

    const traversalForm = new FormData();
    traversalForm.append('text', 'Inspect file');
    traversalForm.append('sampleImageName', '../../.env');
    assert.equal((await fetch(`${baseUrl}/api/analyze`, { method: 'POST', headers, body: traversalForm })).status, 400);

    const missingSampleForm = new FormData();
    missingSampleForm.append('text', 'Inspect file');
    missingSampleForm.append('sampleImageName', 'nonexistent.jpg');
    assert.equal((await fetch(`${baseUrl}/api/analyze`, { method: 'POST', headers, body: missingSampleForm })).status, 400);
  } finally {
    server.close();
  }
});

test('Sliding-window rate limiter enforces 429 Retry-After, prevents IP spoofing, and bounds memory', () => {
  const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 2, maxBuckets: 3 });
  const responses = [];

  function runReq(ip, cfHeader) {
    let passedNext = false;
    const statusObj = { statusCode: 200, headers: {}, body: null };
    const req = { headers: cfHeader ? { 'cf-connecting-ip': cfHeader } : {}, ip };
    const res = {
      setHeader(k, v) {
        statusObj.headers[k.toLowerCase()] = v;
      },
      status(code) {
        statusObj.statusCode = code;
        return res;
      },
      json(payload) {
        statusObj.body = payload;
        return res;
      },
    };
    limiter(req, res, () => {
      passedNext = true;
    });
    responses.push({ passedNext, ...statusObj });
  }

  runReq('10.0.0.1', '9.9.9.1');
  runReq('10.0.0.1', '9.9.9.2'); // spoofed cf-connecting-ip must NOT bypass rate limit
  runReq('10.0.0.1', '9.9.9.3');
  assert.equal(responses[0].passedNext, true);
  assert.equal(responses[1].passedNext, true);
  assert.equal(responses[2].passedNext, false);
  assert.equal(responses[2].statusCode, 429);
  assert.equal(responses[2].body.code, 'RATE_LIMIT_EXCEEDED');
  assert.ok(Number(responses[2].headers['retry-after']) >= 1);

  runReq('10.0.0.2');
  runReq('10.0.0.3');
  runReq('10.0.0.4');
  assert.equal(responses[5].passedNext, true);
});

test('mediaGuard validates all supported media signatures and fails closed on unknown formats', () => {
  assert.equal(validateMediaSignature(Buffer.from([0xff, 0xd8, 0xff, 0xe0]), 'image/jpeg'), true);
  assert.equal(validateMediaSignature(Buffer.from([0x89, 0x50, 0x4e, 0x47]), 'image/png'), true);
  assert.equal(validateMediaSignature(Buffer.from('GIF89a'), 'image/gif'), true);
  assert.equal(validateMediaSignature(Buffer.from('RIFF1234WEBP'), 'image/webp'), true);
  assert.equal(validateMediaSignature(Buffer.from('0000ftypheic'), 'image/heic'), true);
  assert.equal(validateMediaSignature(Buffer.from('RIFF1234WAVE'), 'audio/wav'), true);
  assert.equal(validateMediaSignature(Buffer.from('OggS1234'), 'audio/ogg'), true);
  assert.equal(validateMediaSignature(Buffer.from('fLaC1234'), 'audio/flac'), true);
  assert.equal(validateMediaSignature(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), 'audio/webm'), true);
  assert.equal(validateMediaSignature(Buffer.from('0000ftypmp42'), 'audio/mp4'), true);
  assert.equal(validateMediaSignature(Buffer.from('ID3\x03\x00'), 'audio/mpeg'), true);
  assert.equal(validateMediaSignature(Buffer.from([0xff, 0xf1, 0x50, 0x80]), 'audio/aac'), true);

  // Fail closed on SVG/HTML/EXE or unknown mimetypes
  assert.equal(validateMediaSignature(Buffer.from('<svg></svg>'), 'image/svg+xml'), false);
  assert.equal(validateMediaSignature(Buffer.from('MZ\x90\x00'), 'application/x-msdownload'), false);
  assert.equal(validateMediaSignature(Buffer.from('ab'), 'image/png'), false);
});

test('Safe URL helpers, resolveApiKey precedence, and CrisisAnalysisZod schema behave safely', () => {
  assert.equal(safeExternalUrl('https://ndma.gov.in/'), 'https://ndma.gov.in/');
  assert.equal(safeExternalUrl('http://localhost:3000/samples/test.jpg'), 'http://localhost:3000/samples/test.jpg');
  assert.equal(safeExternalUrl('javascript:alert(1)'), null);
  assert.equal(safeExternalUrl('vbscript:msgbox(1)'), null);
  assert.equal(safeExternalUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(safePhoneHref('112'), 'tel:112');
  assert.equal(safePhoneHref('javascript:alert(1)'), null);
  assert.equal(safePhoneHref('abc'), null);
  assert.match(buildSmsHref('SOS flood help'), /^sms:\?body=SOS%20flood%20help$/);

  const prev = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'env_key_123456789012';
  try {
    assert.equal(resolveApiKey('header_key_1234567890'), 'header_key_1234567890');
    assert.equal(resolveApiKey(''), 'env_key_123456789012');
  } finally {
    if (prev !== undefined) process.env.GEMINI_API_KEY = prev;
    else delete process.env.GEMINI_API_KEY;
  }

  const parsed = CrisisAnalysisZod.parse(OFFLINE_DEMO_REPORT.analysis);
  assert.equal(parsed.urgency_level, 'CRITICAL');
  assert.throws(() =>
    CrisisAnalysisZod.parse({
      ...OFFLINE_DEMO_REPORT.analysis,
      urgency_score: 150,
    })
  );
});
