export interface RateLimiter {
  acquire(): Promise<void>;
}

export class CompositeRateLimiter implements RateLimiter {
  private readonly limiters: readonly RateLimiter[];

  constructor(limiters: readonly RateLimiter[]) {
    if (limiters.length === 0) {
      throw new RangeError("limiters must not be empty");
    }
    this.limiters = limiters;
  }

  async acquire(): Promise<void> {
    await Promise.all(this.limiters.map((limiter) => limiter.acquire()));
  }
}

export interface TokenBucketRateLimiterOptions {
  burst: number;
  sustained: number;
  sustainedIntervalMs: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

export class TokenBucketRateLimiter implements RateLimiter {
  private readonly burst: number;
  private readonly ratePerMs: number;
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;
  private tokens: number;
  private lastRefillAt: number;
  private queue: Promise<void> = Promise.resolve();

  constructor(options: TokenBucketRateLimiterOptions) {
    const { burst, sustained, sustainedIntervalMs } = options;

    if (!Number.isInteger(burst) || burst <= 0) {
      throw new RangeError("burst must be a positive integer");
    }
    if (!Number.isFinite(sustained) || sustained <= 0) {
      throw new RangeError("sustained must be a finite number greater than 0");
    }
    if (!Number.isFinite(sustainedIntervalMs) || sustainedIntervalMs <= 0) {
      throw new RangeError(
        "sustainedIntervalMs must be a finite number greater than 0",
      );
    }

    this.burst = burst;
    this.ratePerMs = sustained / sustainedIntervalMs;
    this.now = options.now ?? Date.now;
    this.sleep = options.sleep ?? defaultSleep;
    this.tokens = burst;
    this.lastRefillAt = this.now();
  }

  acquire(): Promise<void> {
    const acquisition = this.queue.then(() => this.consume());
    this.queue = acquisition.then(
      () => undefined,
      () => undefined,
    );
    return acquisition;
  }

  private refill(): void {
    const currentTime = this.now();
    const elapsedMs = currentTime - this.lastRefillAt;
    if (elapsedMs <= 0) {
      return;
    }
    this.tokens = Math.min(
      this.burst,
      this.tokens + elapsedMs * this.ratePerMs,
    );
    this.lastRefillAt = currentTime;
  }

  private async consume(): Promise<void> {
    for (;;) {
      this.refill();
      if (this.tokens >= 1) {
        this.tokens -= 1;
        return;
      }
      const missingTokens = 1 - this.tokens;
      const waitMs = Math.max(1, Math.ceil(missingTokens / this.ratePerMs));
      await this.sleep(waitMs);
    }
  }
}
