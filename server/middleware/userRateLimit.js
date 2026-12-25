export function createUserRateLimiter({ limit = 10, windowMs = 15 * 60 * 1000 } = {}) {
  const requestsByUser = new Map();
  let lastCleanupAt = 0;

  return function userRateLimit(req, res, next) {
    const now = Date.now();
    const key = req.user.id;
    let window = requestsByUser.get(key);
    if (!window || now - window.startedAt >= windowMs) {
      window = { startedAt: now, count: 0 };
    }

    if (window.count >= limit) {
      const retryAfterSeconds = Math.ceil((windowMs - (now - window.startedAt)) / 1000);
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return res.status(429).json({ error: 'Too many analysis requests. Please try again later.' });
    }

    window.count += 1;
    requestsByUser.set(key, window);
    if (requestsByUser.size > 10000 && now - lastCleanupAt >= windowMs) {
      lastCleanupAt = now;
      for (const [userId, entry] of requestsByUser) {
        if (now - entry.startedAt >= windowMs) requestsByUser.delete(userId);
      }
    }
    return next();
  };
}
