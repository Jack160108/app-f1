import { describe, expect, it } from "vitest";

import { createHttpClient } from "@/lib/http";
import { createOpenF1Client } from "@/providers/openf1/client";

import {
  createFetchStub,
  createJsonResponse,
  loadFixture,
} from "../../helpers/http";

function createClient() {
  const stub = createFetchStub((url) => {
    if (url.includes("/sessions")) {
      return createJsonResponse(
        loadFixture("openf1", "sessions-2024-race.json"),
      );
    }
    if (url.includes("/drivers")) {
      return createJsonResponse(loadFixture("openf1", "drivers-9515.json"));
    }
    if (url.includes("/stints")) {
      return createJsonResponse(loadFixture("openf1", "stints-9515.json"));
    }
    if (url.includes("/pit")) {
      return createJsonResponse(loadFixture("openf1", "pit-9515.json"));
    }
    if (url.includes("/weather")) {
      return createJsonResponse(loadFixture("openf1", "weather-9515.json"));
    }
    if (url.includes("/race_control")) {
      return createJsonResponse(
        loadFixture("openf1", "race-control-9515.json"),
      );
    }
    if (url.includes("/team_radio")) {
      return createJsonResponse(loadFixture("openf1", "team-radio-9515.json"));
    }
    if (url.includes("/session_result")) {
      return createJsonResponse(
        loadFixture("openf1", "session-result-9515.json"),
      );
    }
    if (url.includes("/overtakes")) {
      return createJsonResponse(loadFixture("openf1", "overtakes-9515.json"));
    }
    return createJsonResponse({}, { status: 404 });
  });

  const client = createOpenF1Client({
    http: createHttpClient({ fetch: stub.fetch, maxRetries: 0 }),
    rateLimiter: { acquire: async () => undefined },
    accessToken: null,
    username: null,
    password: null,
  });

  return { client, calls: stub.calls };
}

describe("OpenF1 client", () => {
  it("requests sessions with the expected query", async () => {
    const { client, calls } = createClient();

    const sessions = await client.getSessions({
      year: 2024,
      sessionName: "Race",
    });

    expect(sessions).toHaveLength(24);
    expect(calls[0]?.url).toContain("/v1/sessions?");
    expect(calls[0]?.url).toContain("year=2024");
    expect(calls[0]?.url).toContain("session_name=Race");
    expect(calls[0]?.init?.headers).toMatchObject({
      "User-Agent": "PITWALL/0.1.0",
    });
  });

  it("parses drivers and stints for a session", async () => {
    const { client } = createClient();

    const [drivers, stints] = await Promise.all([
      client.getDrivers(9515),
      client.getStints(9515),
    ]);

    expect(drivers).toHaveLength(20);
    expect(drivers[0]?.driver_number).toBe(1);
    expect(stints.length).toBeGreaterThan(0);
    expect(stints[0]?.session_key).toBe(9515);
  });

  it("treats a 404 no-results response as an empty list", async () => {
    const stub = createFetchStub(() =>
      createJsonResponse({ detail: "No results found." }, { status: 404 }),
    );
    const client = createOpenF1Client({
      http: createHttpClient({ fetch: stub.fetch, maxRetries: 0 }),
      rateLimiter: { acquire: async () => undefined },
      accessToken: null,
      username: null,
      password: null,
    });

    await expect(client.getTeamRadio(11234)).resolves.toEqual([]);
  });

  it("rejects responses that do not match the schema", async () => {
    const stub = createFetchStub(() =>
      createJsonResponse([{ unexpected: true }]),
    );
    const client = createOpenF1Client({
      http: createHttpClient({ fetch: stub.fetch, maxRetries: 0 }),
      rateLimiter: { acquire: async () => undefined },
      accessToken: null,
      username: null,
      password: null,
    });

    await expect(client.getDrivers(1)).rejects.toThrow("OpenF1 response");
  });

  it("sends a bearer token when an access token is configured", async () => {
    const stub = createFetchStub(() =>
      createJsonResponse(loadFixture("openf1", "sessions-2024-race.json")),
    );
    const client = createOpenF1Client({
      http: createHttpClient({ fetch: stub.fetch, maxRetries: 0 }),
      rateLimiter: { acquire: async () => undefined },
      accessToken: "static-token",
      username: null,
      password: null,
    });

    await client.getSessions({ year: 2024, sessionName: "Race" });

    expect(stub.calls[0]?.init?.headers).toMatchObject({
      Authorization: "Bearer static-token",
    });
  });

  it("exchanges credentials for a token and refreshes it on 401", async () => {
    const sessions = loadFixture("openf1", "sessions-2024-race.json");
    let tokenCalls = 0;
    const stub = createFetchStub((url, init) => {
      if (url === "https://api.openf1.org/token") {
        tokenCalls += 1;
        const token = tokenCalls === 1 ? "stale-token" : "fresh-token";
        return createJsonResponse({
          access_token: token,
          expires_in: "3600",
          token_type: "bearer",
        });
      }

      const headers = init?.headers as Record<string, string> | undefined;
      if (headers?.Authorization === "Bearer stale-token") {
        return createJsonResponse(
          { detail: "Live F1 session in progress." },
          { status: 401 },
        );
      }
      return createJsonResponse(sessions);
    });

    const client = createOpenF1Client({
      http: createHttpClient({ fetch: stub.fetch, maxRetries: 0 }),
      rateLimiter: { acquire: async () => undefined },
      fetch: stub.fetch,
      accessToken: null,
      username: "user",
      password: "pass",
    });

    const result = await client.getSessions({
      year: 2024,
      sessionName: "Race",
    });

    expect(result).toHaveLength(24);
    expect(tokenCalls).toBe(2);

    const dataCalls = stub.calls.filter((call) =>
      call.url.includes("/v1/sessions"),
    );
    expect(dataCalls).toHaveLength(2);
    expect(dataCalls[0]?.init?.headers).toMatchObject({
      Authorization: "Bearer stale-token",
    });
    expect(dataCalls[1]?.init?.headers).toMatchObject({
      Authorization: "Bearer fresh-token",
    });

    expect(stub.calls[0]?.init?.method).toBe("POST");
    expect(String(stub.calls[0]?.init?.body)).toContain("username=user");
    expect(String(stub.calls[0]?.init?.body)).toContain("password=pass");
  });
});
