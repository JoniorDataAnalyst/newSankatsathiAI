/**
 * Bounded in-memory sliding-window rate limiter with expired-bucket pruning
 * and anti-spoofing IP resolution to prevent memory exhaustion and limit bypass.
 */

export function resolveClientIp(req) {
  if (process.env.TRUST_CF_CONNECTING_IP === 'true' && typeof req.headers?.['cf-connecting-ip'] === 'string') {
    const cfIp = req.headers['cf-connecting-ip'].trim();
    if (cfIp) return cfIp;
  }
  return String(req.ip || 'local');
}

export function createRateLimiter({
  windowMs,
  maxRequests,
  maxBuckets = 2000,
  messagePrefix = 'Too many requests',
}) {
  const buckets = new Map();

  function pruneBuckets(now) {
    const cutoff = now - windowMs;
    for (const [key, timestamps] of buckets.entries()) {
      const fresh = timestamps.filter((ts) => ts > cutoff);
      if (fresh.length === 0) {
        buckets.delete(key);
      } else {
        buckets.set(key, fresh);
      }
    }
    while (buckets.size >= maxBuckets) {
      const oldestKey = buckets.keys().next().value;
      if (!oldestKey) break;
      buckets.delete(oldestKey);
    }
  }

  return function rateLimitMiddleware(req, res, next) {
    const ip = resolveClientIp(req);
    const now = Date.now();
    const cutoff = now - windowMs;

    const existing = buckets.get(ip);
    const activeTimestamps = existing ? existing.filter((ts) => ts > cutoff) : [];

    if (activeTimestamps.length >= maxRequests) {
      const oldestActive = activeTimestamps[0];
      const retrySec = Math.max(1, Math.ceil((oldestActive + windowMs - now) / 1000));
      buckets.set(ip, activeTimestamps);
      res.setHeader('Retry-After', String(retrySec));
      return res.status(429).json({
        code: 'RATE_LIMIT_EXCEEDED',
        error: `${messagePrefix}. Please wait ${retrySec}s before trying again.`,
      });
    }

    if (!existing && buckets.size >= maxBuckets) {
      pruneBuckets(now);
    }

    activeTimestamps.push(now);
    buckets.set(ip, activeTimestamps);
    return next();
  };
}
