import { describe, expect, it } from "vitest";

import {
  CompositeRateLimiter,
  TokenBucketRateLimiter,
} from "@/lib/rate-limiter";

function createFakeClock(start = 0) {
  let current = start;
  const sleeps: number[] = [];
  return {
    now: () => current,
    sleep: async (ms: number): Promise<void> => {
      sleeps.push(ms);
      current += ms;
    },
    advance: (ms: number) => {
      current += ms;
    },
    sleeps,
  };
}

describe("TokenBucketRateLimiter", () => {
  it("allows a full burst immediately", async () => {
    const clock = createFakeClock();
    const limiter = new TokenBucketRateLimiter({
      burst: 4,
      sustained: 500,
      sustainedIntervalMs: 3_600_000,
      now: clock.now,
      sleep: clock.sleep,
    });

    await Promise.all([
      limiter.acquire(),
      limiter.acquire(),
      limiter.acquire(),
      limiter.acquire(),
    ]);

    expect(clock.sleeps).toEqual([]);
  });

  it("waits for the sustained rate once the burst is exhausted", async () => {
    const clock = createFakeClock();
    const limiter = new TokenBucketRateLimiter({
      burst: 2,
      sustained: 2,
      sustainedIntervalMs: 1000,
      now: clock.now,
      sleep: clock.sleep,
    });

    await limiter.acquire();
    await limiter.acquire();
    await limiter.acquire();

    expect(clock.sleeps).toEqual([500]);
    expect(clock.now()).toBe(500);
  });

  it("serializes concurrent acquisitions in order", async () => {
    const clock = createFakeClock();
    const limiter = new TokenBucketRateLimiter({
      burst: 1,
      sustained: 1,
      sustainedIntervalMs: 1000,
      now: clock.now,
      sleep: clock.sleep,
    });

    await Promise.all([
      limiter.acquire(),
      limiter.acquire(),
      limiter.acquire(),
    ]);

    expect(clock.sleeps).toEqual([1000, 1000]);
    expect(clock.now()).toBe(2000);
  });

  it("refills up to the burst capacity and no further", async () => {
    const clock = createFakeClock();
    const limiter = new TokenBucketRateLimiter({
      burst: 2,
      sustained: 10,
      sustainedIntervalMs: 1000,
      now: clock.now,
      sleep: clock.sleep,
    });

    await limiter.acquire();
    await limiter.acquire();
    clock.advance(10_000);

    await limiter.acquire();
    await limiter.acquire();
    await limiter.acquire();

    expect(clock.sleeps).toEqual([100]);
  });

  it("validates its options", () => {
    expect(
      () =>
        new TokenBucketRateLimiter({
          burst: 0,
          sustained: 1,
          sustainedIntervalMs: 1000,
        }),
    ).toThrow(RangeError);
    expect(
      () =>
        new TokenBucketRateLimiter({
          burst: 1,
          sustained: 0,
          sustainedIntervalMs: 1000,
        }),
    ).toThrow(RangeError);
    expect(
      () =>
        new TokenBucketRateLimiter({
          burst: 1,
          sustained: 1,
          sustainedIntervalMs: 0,
        }),
    ).toThrow(RangeError);
  });
});

describe("CompositeRateLimiter", () => {
  it("requires at least one limiter", () => {
    expect(() => new CompositeRateLimiter([])).toThrow(RangeError);
  });

  it("waits for every wrapped limiter", async () => {
    const clock = createFakeClock();
    const burst = new TokenBucketRateLimiter({
      burst: 1,
      sustained: 1,
      sustainedIntervalMs: 250,
      now: clock.now,
      sleep: clock.sleep,
    });
    const hourly = new TokenBucketRateLimiter({
      burst: 1,
      sustained: 1,
      sustainedIntervalMs: 1000,
      now: clock.now,
      sleep: clock.sleep,
    });
    const limiter = new CompositeRateLimiter([burst, hourly]);

    await limiter.acquire();
    await limiter.acquire();

    expect(clock.now()).toBe(1000);
    expect(clock.sleeps.length).toBeGreaterThan(0);
  });
});
