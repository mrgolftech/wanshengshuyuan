export class SlidingRateLimiter {
  private readonly store = new Map<string, number[]>();
  private lastCleanup = Date.now();

  constructor(private readonly windowMs: number, private readonly maxHits: number) {}

  private prune(now: number) {
    if (now - this.lastCleanup < 60_000) return;
    this.lastCleanup = now;
    const cutoff = now - this.windowMs;
    for (const [k, ts] of this.store) {
      const kept = ts.filter((t) => t > cutoff);
      kept.length ? this.store.set(k, kept) : this.store.delete(k);
    }
  }

  check(key: string) {
    const now = Date.now();
    this.prune(now);
    const ts = this.store.get(key)?.filter((t) => t > now - this.windowMs);
    if (!ts?.length) return { allowed: true, retryAfterSec: 0 };
    this.store.set(key, ts);
    if (ts.length >= this.maxHits) {
      return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((ts[0] + this.windowMs - now) / 1000)) };
    }
    return { allowed: true, retryAfterSec: 0 };
  }

  hit(key: string) {
    const st = this.check(key);
    if (!st.allowed) return st;
    const ts = this.store.get(key) || [];
    ts.push(Date.now());
    this.store.set(key, ts);
    return st;
  }

  reset(key: string) { this.store.delete(key); }
}

export const loginIpLimiter = new SlidingRateLimiter(15 * 60_000, 15);
export const loginAccountLimiter = new SlidingRateLimiter(15 * 60_000, 8);
export const registerIpLimiter = new SlidingRateLimiter(60 * 60_000, 10);
export const passwordChangeLimiter = new SlidingRateLimiter(15 * 60_000, 5);
export const reportBrokenDedupe = new SlidingRateLimiter(24 * 60 * 60_000, 1);
