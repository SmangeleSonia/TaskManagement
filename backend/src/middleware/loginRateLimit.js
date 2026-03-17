const WINDOW_MS = 60 * 1000;
const MAX_ATTEMPTS_PER_WINDOW = 20;

const ipAttemptBuckets = new Map();

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }

  return req.ip || req.socket?.remoteAddress || 'unknown';
}

export function loginRateLimit(req, res, next) {
  const now = Date.now();
  const ip = getClientIp(req);

  const current = ipAttemptBuckets.get(ip);
  if (!current || now - current.windowStart >= WINDOW_MS) {
    ipAttemptBuckets.set(ip, { windowStart: now, count: 1 });
    return next();
  }

  current.count += 1;

  if (current.count > MAX_ATTEMPTS_PER_WINDOW) {
    const retryAfter = Math.max(1, Math.ceil((WINDOW_MS - (now - current.windowStart)) / 1000));
    res.set('Retry-After', String(retryAfter));
    return res.status(429).json({ message: 'Too many login attempts. Please try again shortly.' });
  }

  return next();
}
