import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { createFileCache, createMemoryCache } from "@/lib/cache";

function createFakeClock(start = 1_700_000_000_000) {
  let current = start;
  return {
    now: () => current,
    advance: (ms: number) => {
      current += ms;
    },
  };
}

describe("createMemoryCache", () => {
  it("misses before a value is stored and hits afterwards", async () => {
    const clock = createFakeClock();
    const cache = createMemoryCache({ now: clock.now });

    await expect(cache.get("key")).resolves.toEqual({ hit: false });

    await cache.set("key", { season: "2023" }, 1_000);

    await expect(cache.get("key")).resolves.toEqual({
      hit: true,
      value: { season: "2023" },
    });
  });

  it("expires entries when the TTL is reached", async () => {
    const clock = createFakeClock();
    const cache = createMemoryCache({ now: clock.now });

    await cache.set("key", "value", 1_000);

    clock.advance(999);
    await expect(cache.get("key")).resolves.toEqual({
      hit: true,
      value: "value",
    });

    clock.advance(1);
    await expect(cache.get("key")).resolves.toEqual({ hit: false });
  });

  it("extends the TTL when the same key is stored again", async () => {
    const clock = createFakeClock();
    const cache = createMemoryCache({ now: clock.now });

    await cache.set("key", "first", 1_000);
    clock.advance(900);
    await cache.set("key", "second", 1_000);
    clock.advance(900);

    await expect(cache.get("key")).resolves.toEqual({
      hit: true,
      value: "second",
    });
  });

  it("deletes and clears entries", async () => {
    const cache = createMemoryCache();

    await cache.set("a", 1, 1_000);
    await cache.set("b", 2, 1_000);
    await cache.delete("a");

    await expect(cache.get("a")).resolves.toEqual({ hit: false });
    await expect(cache.get("b")).resolves.toEqual({ hit: true, value: 2 });

    await cache.clear();
    await expect(cache.get("b")).resolves.toEqual({ hit: false });
  });

  it("evicts the oldest entry when maxEntries is exceeded", async () => {
    const cache = createMemoryCache({ maxEntries: 2 });

    await cache.set("a", 1, 1_000);
    await cache.set("b", 2, 1_000);
    await cache.set("c", 3, 1_000);

    await expect(cache.get("a")).resolves.toEqual({ hit: false });
    await expect(cache.get("b")).resolves.toEqual({ hit: true, value: 2 });
    await expect(cache.get("c")).resolves.toEqual({ hit: true, value: 3 });
  });

  it("rejects invalid keys, TTLs and maxEntries", async () => {
    expect(() => createMemoryCache({ maxEntries: 0 })).toThrow(RangeError);

    const cache = createMemoryCache();

    await expect(cache.get("")).rejects.toBeInstanceOf(RangeError);
    await expect(cache.set("", 1, 1_000)).rejects.toBeInstanceOf(RangeError);
    await expect(cache.set("key", 1, 0)).rejects.toBeInstanceOf(RangeError);
    await expect(
      cache.set("key", 1, Number.POSITIVE_INFINITY),
    ).rejects.toBeInstanceOf(RangeError);
    await expect(cache.delete("")).rejects.toBeInstanceOf(RangeError);
  });
});

describe("createFileCache", () => {
  const directories: string[] = [];

  async function createTempDirectory(): Promise<string> {
    const directory = await mkdtemp(join(tmpdir(), "pitwall-cache-"));
    directories.push(directory);
    return directory;
  }

  afterEach(async () => {
    await Promise.all(
      directories
        .splice(0)
        .map((directory) => rm(directory, { recursive: true, force: true })),
    );
  });

  it("persists entries across cache instances", async () => {
    const directory = await createTempDirectory();
    const clock = createFakeClock();
    const first = createFileCache({ directory, now: clock.now });

    await first.set("schedule:2023", { races: 22 }, 60_000);

    const second = createFileCache({ directory, now: clock.now });
    await expect(second.get("schedule:2023")).resolves.toEqual({
      hit: true,
      value: { races: 22 },
    });
  });

  it("expires persisted entries and removes their file", async () => {
    const directory = await createTempDirectory();
    const clock = createFakeClock();
    const cache = createFileCache({ directory, now: clock.now });

    await cache.set("key", "value", 1_000);

    clock.advance(1_000);
    await expect(cache.get("key")).resolves.toEqual({ hit: false });
    await expect(readdir(directory)).resolves.toEqual([]);
  });

  it("ignores corrupted cache files", async () => {
    const directory = await createTempDirectory();
    const cache = createFileCache({ directory });

    await cache.set("key", "value", 1_000);
    const files = await readdir(directory);
    expect(files).toHaveLength(1);
    const fileName = files[0];
    if (fileName === undefined) {
      throw new Error("expected a cache file");
    }

    await writeFile(join(directory, fileName), "{not valid json", "utf8");

    const restarted = createFileCache({ directory });
    await expect(restarted.get("key")).resolves.toEqual({ hit: false });
    await expect(readdir(directory)).resolves.toEqual([]);
  });

  it("hashes keys so they cannot escape the cache directory", async () => {
    const directory = await createTempDirectory();
    const cache = createFileCache({ directory });

    await cache.set("../../outside", "value", 1_000);

    const files = await readdir(directory);
    expect(files).toHaveLength(1);
    expect(files[0]).toMatch(/^[a-f0-9]{64}\.json$/);
    await expect(cache.get("../../outside")).resolves.toEqual({
      hit: true,
      value: "value",
    });
  });

  it("deletes files and clears the whole cache", async () => {
    const directory = await createTempDirectory();
    const cache = createFileCache({ directory });

    await cache.set("a", 1, 1_000);
    await cache.set("b", 2, 1_000);
    expect(await readdir(directory)).toHaveLength(2);

    await cache.delete("a");
    expect(await readdir(directory)).toHaveLength(1);

    await cache.clear();
    expect(await readdir(directory)).toHaveLength(0);
    await expect(cache.get("b")).resolves.toEqual({ hit: false });
  });

  it("rejects an empty directory", () => {
    expect(() => createFileCache({ directory: "  " })).toThrow(RangeError);
  });
});
