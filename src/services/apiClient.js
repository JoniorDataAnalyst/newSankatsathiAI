const SESSION_KEY_STORAGE = 'sankatsetu_gemini_api_key';
const WORKSPACE_ID_STORAGE = 'sankatsetu_workspace_id';

export function getWorkspaceId() {
  try {
    let existing = localStorage.getItem(WORKSPACE_ID_STORAGE);
    if (!existing || !/^[a-zA-Z0-9_-]{6,64}$/.test(existing)) {
      const rand =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID().replace(/-/g, '').slice(0, 18)
          : Math.random().toString(36).slice(2, 14) + Date.now().toString(36);
      existing = `ws_${rand}`;
      localStorage.setItem(WORKSPACE_ID_STORAGE, existing);
    }
    return existing;
  } catch {
    return 'ws_ephemeral';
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
    // ignore storage restriction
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

export async function createThumbnailDataUrl(file) {
  if (!file || !file.type?.startsWith('image/')) return null;
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxSide = 420;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          const s = maxSide / Math.max(width, height);
          width = Math.round(width * s);
          height = Math.round(height * s);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          return resolve(null);
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.68);
        URL.revokeObjectURL(url);
        resolve(dataUrl.length <= 85000 ? dataUrl : null);
      } catch {
        URL.revokeObjectURL(url);
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

export function getReportExportUrl(reportId, format = 'markdown') {
  const ws = encodeURIComponent(getWorkspaceId());
  return `/api/reports/${encodeURIComponent(reportId)}/export?format=${encodeURIComponent(format)}&workspaceId=${ws}`;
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

export async function fetchResources(category = 'all', q = '') {
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  if (q) params.set('q', q);
  const res = await fetch(`/api/resources?${params.toString()}`);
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
  const thumbs = [];
  for (const img of images) {
    form.append('images', img.file, img.name || 'update.jpg');
    const thumb = img.thumbDataUrl || (await createThumbnailDataUrl(img.file));
    if (thumb) thumbs.push(thumb);
  }
  if (thumbs.length) {
    form.append('evidenceThumbnails', JSON.stringify(thumbs));
  }
  if (audioBlob) {
    form.append('audio', audioBlob.blob || audioBlob, audioBlob.name || 'followup.webm');
  }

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
