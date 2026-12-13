import { createThumbnailDataUrl } from '../utils/imageOptimizer';

const SESSION_KEY_STORAGE = 'sankatsetu_gemini_api_key';
const WORKSPACE_ID_STORAGE = 'sankatsetu_workspace_id';

export function getWorkspaceId() {
  try {
    let existing = localStorage.getItem(WORKSPACE_ID_STORAGE);
    if (!existing || !/^[a-zA-Z0-9_-]{12,64}$/.test(existing)) {
      const rand =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID().replace(/-/g, '').slice(0, 20)
          : `${Math.random().toString(36).slice(2, 12)}${Date.now().toString(36)}`;
      existing = `ws_${rand}`;
      localStorage.setItem(WORKSPACE_ID_STORAGE, existing);
    }
    return existing;
  } catch {
    return `ws_${Date.now().toString(36)}_session`;
  }
}

export function getStoredSessionApiKey() {
  try {
    return sessionStorage.getItem(SESSION_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function setStoredSessionApiKey(key) {
  try {
    if (key && key.trim()) {
      sessionStorage.setItem(SESSION_KEY_STORAGE, key.trim());
    } else {
      sessionStorage.removeItem(SESSION_KEY_STORAGE);
    }
  } catch {
    // SessionStorage unavailable under strict privacy mode
  }
}

function baseHeaders(extra = {}) {
  const headers = {
    'x-workspace-id': getWorkspaceId(),
    ...extra,
  };
  const key = getStoredSessionApiKey();
  if (key) headers['x-gemini-api-key'] = key;
  return headers;
}

async function handleJson(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.code = data.code;
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function downloadReportFile(reportId, format = 'markdown') {
  const url = `/api/reports/${encodeURIComponent(reportId)}/export?format=${encodeURIComponent(format)}`;
  const res = await fetch(url, { headers: baseHeaders() });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Export failed (${res.status})`);
  }
  const blob = await res.blob();
  const ext = format === 'json' ? 'json' : format === 'txt' ? 'txt' : 'md';
  const objUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objUrl;
  anchor.download = `${reportId}.${ext}`;
  try {
    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    URL.revokeObjectURL(objUrl);
  }
}

export async function fetchHealth() {
  const res = await fetch('/api/health', { headers: baseHeaders() });
  return handleJson(res);
}

export async function fetchScenarios() {
  const res = await fetch('/api/scenarios');
  return handleJson(res);
}

export async function fetchDemoPreview() {
  const res = await fetch('/api/demo-preview');
  return handleJson(res);
}

export async function fetchResources(category = 'all', q = '', signal = undefined) {
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  if (q) params.set('q', q);
  const res = await fetch(`/api/resources?${params.toString()}`, { signal });
  return handleJson(res);
}

export async function fetchReports() {
  const res = await fetch('/api/reports', { headers: baseHeaders() });
  return handleJson(res);
}

export async function fetchSharedReport(token) {
  const res = await fetch(`/api/shared/${encodeURIComponent(token)}`);
  return handleJson(res);
}

async function appendMultimodalForm(form, { images = [], audioBlob = null }) {
  const thumbs = [];
  for (const img of images) {
    form.append('images', img.file, img.name || 'image.jpg');
    const thumb = img.thumbDataUrl || (await createThumbnailDataUrl(img.file));
    if (thumb) thumbs.push(thumb);
  }
  if (thumbs.length) {
    form.append('evidenceThumbnails', JSON.stringify(thumbs));
  }
  if (audioBlob) {
    const fileName = audioBlob.name || 'voice-note.webm';
    form.append('audio', audioBlob.blob || audioBlob, fileName);
  }
}

export async function analyzeReport({
  text,
  locationHint,
  outputLanguage,
  images = [],
  audioBlob = null,
  sampleImageName = '',
}) {
  const form = new FormData();
  form.append('text', text || '');
  form.append('locationHint', locationHint || '');
  form.append('outputLanguage', outputLanguage || 'both');
  if (sampleImageName) {
    form.append('sampleImageName', sampleImageName);
  }
  await appendMultimodalForm(form, { images, audioBlob });

  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: baseHeaders(),
    body: form,
  });
  return handleJson(res);
}

export async function clarifyReport(
  id,
  { text, locationHint, outputLanguage, images = [], audioBlob = null }
) {
  const form = new FormData();
  form.append('text', text || '');
  if (locationHint) form.append('locationHint', locationHint);
  if (outputLanguage) form.append('outputLanguage', outputLanguage);
  await appendMultimodalForm(form, { images, audioBlob });

  const res = await fetch(`/api/reports/${encodeURIComponent(id)}/clarify`, {
    method: 'POST',
    headers: baseHeaders(),
    body: form,
  });
  return handleJson(res);
}

export async function patchReport(id, payload) {
  const res = await fetch(`/api/reports/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: baseHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}

export async function removeReport(id) {
  const res = await fetch(`/api/reports/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: baseHeaders(),
  });
  return handleJson(res);
}
