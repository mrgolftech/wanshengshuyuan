interface Bucket {
  timestamps: number[];
}

export class SlidingRateLimiter {
  private readonly store = new Map<string, Bucket>();
  private readonly windowMs: number;
  private readonly maxHits: number;
  private lastCleanup = Date.now();

  constructor(windowMs: number, maxHits: number) {
    this.windowMs = windowMs;
    this.maxHits = maxHits;
  }

  private prune(now: number): void {
    if (now - this.lastCleanup < 60_000) return;
    this.lastCleanup = now;
    const cutoff = now - this.windowMs;
    for (const [k, b] of this.store.entries()) {
      b.timestamps = b.timestamps.filter((t) => t > cutoff);
      if (b.timestamps.length === 0) this.store.delete(k);
    }
  }

  check(key: string): { allowed: boolean; retryAfterSec: number } {
    const now = Date.now();
    this.prune(now);
    const cutoff = now - this.windowMs;
    const bucket = this.store.get(key);
    if (!bucket) return { allowed: true, retryAfterSec: 0 };
    bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);
    if (bucket.timestamps.length >= this.maxHits) {
      const oldest = bucket.timestamps[0];
      const retryAfterSec = Math.max(1, Math.ceil((oldest + this.windowMs - now) / 1000));
      return { allowed: false, retryAfterSec };
    }
    return { allowed: true, retryAfterSec: 0 };
  }

  hit(key: string): { allowed: boolean; retryAfterSec: number } {
    const status = this.check(key);
    if (!status.allowed) return status;
    const now = Date.now();
    const bucket = this.store.get(key) || { timestamps: [] };
    bucket.timestamps.push(now);
    this.store.set(key, bucket);
    return { allowed: true, retryAfterSec: 0 };
  }

  reset(key: string): void {
    this.store.delete(key);
  }
}

export const loginIpLimiter = new SlidingRateLimiter(15 * 60 * 1000, 15);
export const loginAccountLimiter = new SlidingRateLimiter(15 * 60 * 1000, 8);
export const registerIpLimiter = new SlidingRateLimiter(60 * 60 * 1000, 10);
export const passwordChangeLimiter = new SlidingRateLimiter(15 * 60 * 1000, 5);
export const reportBrokenDedupe = new SlidingRateLimiter(24 * 60 * 60 * 1000, 1);
