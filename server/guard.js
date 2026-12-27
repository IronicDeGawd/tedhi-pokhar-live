// Requests only from the game's own address, and a cap on answers per player.

// Behind a proxy, set TRUST_PROXY=1 so the player's address and https come from X-Forwarded-*.
// PUBLIC_ORIGIN (e.g. https://game.example) overrides the address check when the proxy rewrites Host.
const trustProxy = () => process.env.TRUST_PROXY === '1';

export function ownOrigin(req) {
  if (process.env.PUBLIC_ORIGIN) return process.env.PUBLIC_ORIGIN.replace(/\/$/, '');
  const proto = (trustProxy() && req.headers['x-forwarded-proto']?.split(',')[0].trim()) || 'http';
  const host = (trustProxy() && req.headers['x-forwarded-host']?.split(',')[0].trim()) || req.headers.host;
  return `${proto}://${host}`;
}

// Browsers send Origin on every POST. Referer is the fallback; neither present means not the game.
export function fromGame(req) {
  const own = ownOrigin(req), origin = req.headers.origin;
  if (origin) return origin === own;
  try { return new URL(req.headers.referer).origin === own; } catch { return false; }
}

export function playerOf(req) {
  // The proxy appends the address it saw, so the last entry is the one a player cannot fake.
  const fwd = trustProxy() && req.headers['x-forwarded-for']?.split(',').at(-1).trim();
  return fwd || req.socket.remoteAddress || 'unknown';
}

// At most `max` hits per player in `windowMs`.
export function limiter(max = 20, windowMs = 10 * 60_000, now = () => Date.now()) {
  const hits = new Map();
  return player => {
    const t = now(), recent = (hits.get(player) || []).filter(h => t - h < windowMs);
    if (recent.length >= max) { hits.set(player, recent); return false; }
    recent.push(t); hits.set(player, recent);
    if (hits.size > 10_000) for (const [p, h] of hits) if (!h.some(x => t - x < windowMs)) hits.delete(p);
    return true;
  };
}
