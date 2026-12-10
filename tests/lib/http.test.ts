import { describe, expect, it, vi } from "vitest";

import { HttpError, createHttpClient } from "@/lib/http";

import { createFetchStub, createJsonResponse } from "../helpers/http";

function createSleepSpy() {
  const delays: number[] = [];
  const sleep = (ms: number): Promise<void> => {
    delays.push(ms);
    return Promise.resolve();
  };
  return { delays, sleep };
}

describe("createHttpClient", () => {
  it("returns parsed JSON and sends the configured headers", async () => {
    const stub = createFetchStub(() => createJsonResponse({ hello: "world" }));
    const client = createHttpClient({ fetch: stub.fetch });

    const result = await client.getJson("https://example.com/data", {
      headers: { Accept: "application/json" },
    });

    expect(result).toEqual({ hello: "world" });
    expect(stub.calls).toHaveLength(1);
    expect(stub.calls[0]?.url).toBe("https://example.com/data");
    expect(stub.calls[0]?.init?.method).toBe("GET");
    expect(stub.calls[0]?.init?.headers).toEqual({
      Accept: "application/json",
    });
  });

  it("retries on 5xx with exponential backoff and then succeeds", async () => {
    const stub = createFetchStub((_url, _init, callIndex) =>
      callIndex === 0
        ? createJsonResponse({ error: true }, { status: 500 })
        : createJsonResponse({ ok: true }),
    );
    const { delays, sleep } = createSleepSpy();
    const client = createHttpClient({
      fetch: stub.fetch,
      sleep,
      random: () => 0,
      maxRetries: 2,
    });

    const result = await client.getJson("https://example.com/data");

    expect(result).toEqual({ ok: true });
    expect(stub.calls).toHaveLength(2);
    expect(delays).toEqual([500]);
  });

  it("retries on 429 and honors Retry-After seconds", async () => {
    const stub = createFetchStub((_url, _init, callIndex) =>
      callIndex === 0
        ? createJsonResponse(
            { error: true },
            { status: 429, headers: { "Retry-After": "2" } },
          )
        : createJsonResponse({ ok: true }),
    );
    const { delays, sleep } = createSleepSpy();
    const client = createHttpClient({
      fetch: stub.fetch,
      sleep,
      random: () => 0,
      maxRetries: 1,
    });

    const result = await client.getJson("https://example.com/data");

    expect(result).toEqual({ ok: true });
    expect(stub.calls).toHaveLength(2);
    expect(delays).toEqual([2000]);
  });

  it("retries on 429 and honors a retry_after value in the JSON body", async () => {
    const stub = createFetchStub((_url, _init, callIndex) =>
      callIndex === 0
        ? createJsonResponse(
            { error_code: 1015, retry_after: 3 },
            { status: 429 },
          )
        : createJsonResponse({ ok: true }),
    );
    const { delays, sleep } = createSleepSpy();
    const client = createHttpClient({
      fetch: stub.fetch,
      sleep,
      random: () => 0,
      maxRetries: 1,
    });

    const result = await client.getJson("https://example.com/data");

    expect(result).toEqual({ ok: true });
    expect(stub.calls).toHaveLength(2);
    expect(delays).toEqual([3000]);
  });

  it("does not retry non-retryable HTTP errors", async () => {
    const stub = createFetchStub(() =>
      createJsonResponse({ message: "missing" }, { status: 404 }),
    );
    const { delays, sleep } = createSleepSpy();
    const client = createHttpClient({
      fetch: stub.fetch,
      sleep,
      maxRetries: 3,
    });

    const error = await client
      .getJson("https://example.com/data")
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(HttpError);
    expect((error as HttpError).kind).toBe("http");
    expect((error as HttpError).status).toBe(404);
    expect((error as HttpError).body).toContain("missing");
    expect(stub.calls).toHaveLength(1);
    expect(delays).toEqual([]);
  });

  it("retries network errors and throws a typed error when retries are exhausted", async () => {
    const stub = createFetchStub(() =>
      Promise.reject(new Error("connection reset")),
    );
    const { delays, sleep } = createSleepSpy();
    const client = createHttpClient({
      fetch: stub.fetch,
      sleep,
      random: () => 0,
      maxRetries: 2,
    });

    const error = await client
      .getJson("https://example.com/data")
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(HttpError);
    expect((error as HttpError).kind).toBe("network");
    expect(stub.calls).toHaveLength(3);
    expect(delays).toEqual([500, 1000]);
  });

  it("throws a typed timeout error", async () => {
    const stub = createFetchStub(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new Error("aborted"));
          });
        }),
    );
    const client = createHttpClient({
      fetch: stub.fetch,
      timeoutMs: 5,
      maxRetries: 0,
    });

    const error = await client
      .getJson("https://example.com/slow")
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(HttpError);
    expect((error as HttpError).kind).toBe("timeout");
    expect(stub.calls).toHaveLength(1);
  });

  it("throws a parse error on malformed JSON without retrying", async () => {
    const stub = createFetchStub(
      () =>
        ({
          ok: true,
          status: 200,
          headers: { get: () => null },
          json: async () => {
            throw new SyntaxError("unexpected token");
          },
          text: async () => "<html>",
        }) as unknown as Response,
    );
    const { delays, sleep } = createSleepSpy();
    const client = createHttpClient({
      fetch: stub.fetch,
      sleep,
      maxRetries: 3,
    });

    const error = await client
      .getJson("https://example.com/data")
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(HttpError);
    expect((error as HttpError).kind).toBe("parse");
    expect(stub.calls).toHaveLength(1);
    expect(delays).toEqual([]);
  });

  it("runs the beforeRequest hook before every attempt", async () => {
    const stub = createFetchStub((_url, _init, callIndex) =>
      callIndex === 0
        ? createJsonResponse({}, { status: 503 })
        : createJsonResponse({ ok: true }),
    );
    const { sleep } = createSleepSpy();
    const beforeRequest = vi.fn(() => Promise.resolve());
    const client = createHttpClient({
      fetch: stub.fetch,
      sleep,
      random: () => 0,
      maxRetries: 1,
    });

    await client.getJson("https://example.com/data", { beforeRequest });

    expect(beforeRequest).toHaveBeenCalledTimes(2);
  });

  it("validates its options", () => {
    expect(() => createHttpClient({ timeoutMs: 0 })).toThrow(RangeError);
    expect(() => createHttpClient({ maxRetries: -1 })).toThrow(RangeError);
    expect(() => createHttpClient({ baseDelayMs: -1 })).toThrow(RangeError);
  });
});
