import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DATA_DIR = path.resolve(__dirname, '../data');
const DEFAULT_REPORTS_FILE = path.join(DEFAULT_DATA_DIR, 'reports.json');

let writeQueue = Promise.resolve();

function getReportsFilePath() {
  return process.env.REPORTS_STORE_PATH
    ? path.resolve(process.env.REPORTS_STORE_PATH)
    : DEFAULT_REPORTS_FILE;
}

async function ensureStore() {
  const filePath = getReportsFilePath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  try {
    await fs.access(filePath);
  } catch {
    await fs.writeFile(filePath, '[]', 'utf8');
  }
  return filePath;
}

async function readAllRaw() {
  const filePath = await ensureStore();
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeAllRaw(reports) {
  const filePath = await ensureStore();
  const tmpFile = `${filePath}.${process.pid}.${crypto.randomUUID()}.tmp`;
  try {
    await fs.writeFile(tmpFile, JSON.stringify(reports, null, 2), 'utf8');
    await fs.rename(tmpFile, filePath);
  } catch (err) {
    await fs.unlink(tmpFile).catch(() => {});
    throw err;
  }
}

function enqueueWrite(fn) {
  writeQueue = writeQueue.then(fn, fn);
  return writeQueue;
}

export function generateReportId() {
  const short = crypto.randomBytes(3).toString('hex').toUpperCase();
  const dateTag = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return `SS-${dateTag}-${short}`;
}

export function generateShareToken() {
  return crypto.randomBytes(16).toString('base64url');
}

export function sanitizeReportForClient(report, { stripShareToken = false } = {}) {
  if (!report) return null;
  const { workspaceId: _ws, shareToken, ...rest } = report;
  return stripShareToken ? rest : { ...rest, ...(shareToken ? { shareToken } : {}) };
}

export async function listReports(workspaceId) {
  if (!workspaceId || typeof workspaceId !== 'string') return [];
  const all = await readAllRaw();
  const scoped = all.filter((r) => r.workspaceId === workspaceId);
  return scoped.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function getReportById(id, workspaceId) {
  if (!id || !workspaceId || typeof workspaceId !== 'string') return null;
  const all = await readAllRaw();
  const found = all.find((r) => r.id === id && r.workspaceId === workspaceId);
  return found || null;
}

export async function getReportByShareToken(token) {
  if (!token || typeof token !== 'string') return null;
  const all = await readAllRaw();
  return all.find((r) => r.shareToken && r.shareToken === token) || null;
}

export async function saveReport(report) {
  if (!report?.id || !report?.workspaceId) {
    throw new Error('Cannot save report without valid id and workspaceId.');
  }
  return enqueueWrite(async () => {
    const all = await readAllRaw();
    const updated = [report, ...all.filter((r) => r.id !== report.id)].slice(0, 100);
    await writeAllRaw(updated);
    return report;
  });
}

export async function updateReport(id, mutator, workspaceId) {
  if (!id || !workspaceId || typeof workspaceId !== 'string') return null;
  return enqueueWrite(async () => {
    const all = await readAllRaw();
    const index = all.findIndex((r) => r.id === id && r.workspaceId === workspaceId);
    if (index === -1) return null;
    const next = mutator(all[index]);
    all[index] = next;
    await writeAllRaw(all);
    return next;
  });
}

export async function deleteReport(id, workspaceId) {
  if (!id || !workspaceId || typeof workspaceId !== 'string') return false;
  return enqueueWrite(async () => {
    const all = await readAllRaw();
    const filtered = all.filter((r) => !(r.id === id && r.workspaceId === workspaceId));
    if (filtered.length === all.length) return false;
    await writeAllRaw(filtered);
    return true;
  });
}

export function formatReportMarkdown(report) {
  const a = report.analysis;
  const resources = report.resourceBundle?.resources || [];
  const lines = [
    `# Crisis Situation Report (${report.id})`,
    `- **Generated:** ${new Date(report.createdAt).toLocaleString()}`,
    `- **Urgency:** ${a.urgency_level} (${a.urgency_score}/100)`,
    `- **Evidence Confidence:** ${a.confidence_score ?? 75}/100`,
    `- **Category:** ${a.category.replace(/_/g, ' ').toUpperCase()}`,
    `- **Status:** ${(report.status || 'active').toUpperCase()}`,
    report.isOfflineDemo
      ? `- **Mode:** OFFLINE SAMPLE PREVIEW (Not Live Gemini Output)`
      : `- **AI Model:** ${report.modelUsed || 'Gemini'}`,
    '',
    `## ${a.incident_title}`,
    `**हिंदी:** ${a.incident_title_hi}`,
    '',
    `### Executive Summary`,
    a.executive_summary,
    '',
    `> **हिंदी सारांश:** ${a.executive_summary_hi}`,
    '',
    `### Reported / Observed Facts`,
    ...(a.verified_facts || []).map((f) => `- ${f}`),
    '',
    `### AI Risk Inferences (Verify Before Dispatch)`,
    ...(a.unverified_inferences_and_risks || []).map((f) => `- [UNVERIFIED] ${f}`),
    '',
    `### Critical Missing Information`,
    ...(a.information_gaps || []).map((g) => `- [ ] ${g}`),
    '',
    `### Immediate & Short-Term Action Plan`,
    ...(a.action_steps || []).map(
      (s, i) =>
        `${i + 1}. [${s.completed ? 'x' : ' '}] **(${s.phase.toUpperCase()}) ${s.title}** — ${s.detail}\n   - हिंदी: ${s.title_hi} — ${s.detail_hi}`
    ),
    '',
    `### Safety Warnings (Do Not Do)`,
    ...(a.do_not_do || []).map((w) => `- ⚠️ ${w.text} (${w.text_hi})`),
    '',
    `### Verified Emergency Contacts`,
    ...resources.map(
      (r) => `- **${r.name}**${r.phone ? ` — Call: \`${r.phone}\`` : ''}${r.url ? ` — Portal: ${r.url}` : ''}`
    ),
    '',
    `### Ready-to-Share Dispatch Messages`,
    `- **English:** ${a.dispatch_summary_en}`,
    `- **Hindi:** ${a.dispatch_summary_hi}`,
  ];
  return lines.join('\n');
}

export function formatReportPlainText(report) {
  const a = report.analysis;
  const resources = report.resourceBundle?.resources || [];
  return [
    `SANKATSETU AI SITREP [${report.id}]`,
    `URGENCY: ${a.urgency_level} (${a.urgency_score}/100) | CONFIDENCE: ${a.confidence_score ?? 75}/100 | CATEGORY: ${a.category.toUpperCase()}`,
    `TITLE: ${a.incident_title}`,
    `HINDI: ${a.incident_title_hi}`,
    '',
    `SUMMARY: ${a.executive_summary}`,
    `LOCATION CLUES: ${(a.extracted_entities?.location_clues || []).join(', ') || 'Needs confirmation'}`,
    `PEOPLE AFFECTED: ${a.extracted_entities?.people_affected || 'Unconfirmed'}`,
    '',
    'VERIFIED HELPLINES:',
    ...resources.filter((r) => r.phone).map((r) => `- ${r.name}: ${r.phone}`),
    '',
    `DISPATCH (EN): ${a.dispatch_summary_en}`,
    `DISPATCH (HI): ${a.dispatch_summary_hi}`,
  ].join('\n');
}
