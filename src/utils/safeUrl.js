/**
 * Safe URL and URI builders to prevent javascript:/data: injection in dynamic links.
 */

export function safeExternalUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function safePhoneHref(phone) {
  if (typeof phone !== 'string') return null;
  const cleaned = phone.trim().replace(/[^0-9+*#-]/g, '');
  if (cleaned.length < 2 || cleaned.length > 20) return null;
  return `tel:${cleaned}`;
}

export function buildSmsHref(message) {
  const safeBody = String(message || '').slice(0, 160);
  return `sms:?body=${encodeURIComponent(safeBody)}`;
}
