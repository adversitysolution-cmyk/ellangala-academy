// Fixed windows are shared by requests in one server process.
export function rateLimit({ windowMs, max }) {
  const hits = new Map();
  let nextSweep = 0;
  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || 'anon';
    const now = Date.now();
    if (now >= nextSweep) {
      for (const [address, entry] of hits) {
        if (entry.resetAt <= now) hits.delete(address);
      }
      nextSweep = now + Math.min(windowMs, 60_000);
    }
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (entry.count >= max) {
      res.set('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
      return res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
    }
    entry.count++;
    next();
  };
}
