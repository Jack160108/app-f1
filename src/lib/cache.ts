import { createHash, randomUUID } from "node:crypto";
import {
  mkdir,
  readFile,
  readdir,
  rename,
  unlink,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";

export type CacheLookup =
  { readonly hit: true; readonly value: unknown } | { readonly hit: false };

export interface Cache {
  get(key: string): Promise<CacheLookup>;
  set(key: string, value: unknown, ttlMs: number): Promise<void>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;
}

export interface MemoryCacheOptions {
  now?: () => number;
  maxEntries?: number;
}

export interface FileCacheOptions {
  directory: string;
  now?: () => number;
  maxEntries?: number;
}

const DEFAULT_MAX_ENTRIES = 1_000;
const CACHE_FILE_SUFFIX = ".json";

interface StoredEntry {
  value: unknown;
  expiresAt: number;
}

interface StoredFileEntry extends StoredEntry {
  key: string;
}

function assertKey(key: string): void {
  if (typeof key !== "string" || key.length === 0) {
    throw new RangeError("cache key must be a non-empty string");
  }
}

function assertTtl(ttlMs: number): void {
  if (!Number.isFinite(ttlMs) || ttlMs <= 0) {
    throw new RangeError("ttlMs must be a finite number greater than 0");
  }
}

function assertMaxEntries(maxEntries: number): void {
  if (!Number.isInteger(maxEntries) || maxEntries < 1) {
    throw new RangeError("maxEntries must be a positive integer");
  }
}

function isStoredFileEntry(value: unknown): value is StoredFileEntry {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.key === "string" &&
    typeof record.expiresAt === "number" &&
    Number.isFinite(record.expiresAt) &&
    "value" in record
  );
}

async function removeIfExists(filePath: string): Promise<void> {
  await unlink(filePath).catch(() => undefined);
}

export function createMemoryCache(options: MemoryCacheOptions = {}): Cache {
  const now = options.now ?? Date.now;
  const maxEntries = options.maxEntries ?? DEFAULT_MAX_ENTRIES;
  assertMaxEntries(maxEntries);

  const entries = new Map<string, StoredEntry>();

  function read(key: string): CacheLookup {
    const entry = entries.get(key);
    if (entry === undefined) {
      return { hit: false };
    }
    if (entry.expiresAt <= now()) {
      entries.delete(key);
      return { hit: false };
    }
    return { hit: true, value: entry.value };
  }

  return {
    async get(key) {
      assertKey(key);
      return read(key);
    },

    async set(key, value, ttlMs) {
      assertKey(key);
      assertTtl(ttlMs);
      entries.delete(key);
      entries.set(key, { value, expiresAt: now() + ttlMs });
      while (entries.size > maxEntries) {
        const oldestKey = entries.keys().next().value;
        if (oldestKey === undefined) {
          break;
        }
        entries.delete(oldestKey);
      }
    },

    async delete(key) {
      assertKey(key);
      entries.delete(key);
    },

    async clear() {
      entries.clear();
    },
  };
}

export function createFileCache(options: FileCacheOptions): Cache {
  const directory = options.directory.trim();
  if (directory.length === 0) {
    throw new RangeError("directory must be a non-empty string");
  }

  const now = options.now ?? Date.now;
  const memory = createMemoryCache({
    now,
    maxEntries: options.maxEntries,
  });
  const inFlightWrites = new Map<string, Promise<void>>();
  let directoryReady: Promise<void> | null = null;

  function filePathFor(key: string): string {
    const digest = createHash("sha256").update(key).digest("hex");
    return join(directory, `${digest}${CACHE_FILE_SUFFIX}`);
  }

  function ensureDirectory(): Promise<void> {
    if (directoryReady === null) {
      directoryReady = mkdir(directory, { recursive: true }).then(
        () => undefined,
        (error: unknown) => {
          directoryReady = null;
          throw error;
        },
      );
    }
    return directoryReady;
  }

  async function writeEntry(
    key: string,
    value: unknown,
    expiresAt: number,
  ): Promise<void> {
    await ensureDirectory();
    const filePath = filePathFor(key);
    const tempPath = `${filePath}.${randomUUID()}.tmp`;
    const entry: StoredFileEntry = { key, expiresAt, value };
    const serialized = JSON.stringify(entry);
    if (serialized === undefined) {
      throw new TypeError("cache value must be JSON-serializable");
    }
    try {
      await writeFile(tempPath, serialized, "utf8");
      await rename(tempPath, filePath);
    } catch (error) {
      await removeIfExists(tempPath);
      throw error;
    }
  }

  function queueWrite(
    key: string,
    value: unknown,
    expiresAt: number,
  ): Promise<void> {
    const previous = inFlightWrites.get(key) ?? Promise.resolve();
    const next = previous
      .catch(() => undefined)
      .then(() => writeEntry(key, value, expiresAt));
    inFlightWrites.set(key, next);
    return next.finally(() => {
      if (inFlightWrites.get(key) === next) {
        inFlightWrites.delete(key);
      }
    });
  }

  return {
    async get(key) {
      assertKey(key);
      const memoryLookup = await memory.get(key);
      if (memoryLookup.hit) {
        return memoryLookup;
      }

      const filePath = filePathFor(key);
      let contents: string;
      try {
        contents = await readFile(filePath, "utf8");
      } catch {
        return { hit: false };
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(contents) as unknown;
      } catch {
        await removeIfExists(filePath);
        return { hit: false };
      }

      if (!isStoredFileEntry(parsed) || parsed.key !== key) {
        await removeIfExists(filePath);
        return { hit: false };
      }

      const remainingTtlMs = parsed.expiresAt - now();
      if (remainingTtlMs <= 0) {
        await removeIfExists(filePath);
        return { hit: false };
      }

      await memory.set(key, parsed.value, remainingTtlMs);
      return { hit: true, value: parsed.value };
    },

    async set(key, value, ttlMs) {
      assertKey(key);
      assertTtl(ttlMs);
      const expiresAt = now() + ttlMs;
      await memory.set(key, value, ttlMs);
      await queueWrite(key, value, expiresAt);
    },

    async delete(key) {
      assertKey(key);
      await memory.delete(key);
      await removeIfExists(filePathFor(key));
    },

    async clear() {
      await memory.clear();
      let files: string[];
      try {
        files = await readdir(directory);
      } catch {
        return;
      }
      await Promise.all(
        files
          .filter((file) => file.endsWith(CACHE_FILE_SUFFIX))
          .map((file) => removeIfExists(join(directory, file))),
      );
    },
  };
}
