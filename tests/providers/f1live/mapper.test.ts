import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  applyFeedTopic,
  createLiveFeedState,
  isSessionLive,
  toLiveSession,
  toLiveSnapshot,
} from "@/providers/f1live/mapper";
import {
  parseFeedMessage,
  type FeedMessage,
} from "@/providers/f1live/schemas";

import { loadFixture } from "../../helpers/http";

function loadSubscribeSnapshot(): Record<string, unknown> {
  return loadFixture("f1-live", "imola-2024-subscribe.json") as Record<
    string,
    unknown
  >;
}

function loadLiveMessages(): Array<{ topic: string; data: unknown }> {
  const file = join(
    process.cwd(),
    "tests",
    "fixtures",
    "f1-live",
    "imola-2024-live.jsonl",
  );
  return readFileSync(file, "utf8")
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => parseFeedMessage(JSON.parse(line)))
    .filter((message): message is FeedMessage => message !== null);
}

describe("F1 live mapper", () => {
  it("maps the subscription snapshot to a live snapshot", () => {
    const state = createLiveFeedState();
    for (const [topic, data] of Object.entries(loadSubscribeSnapshot())) {
      applyFeedTopic(state, topic, data);
    }

    const snapshot = toLiveSnapshot(state);
    expect(snapshot).not.toBeNull();
    if (!snapshot) {
      throw new Error("snapshot missing");
    }

    expect(snapshot.session.sessionKey).toBe(9515);
    expect(snapshot.session.meetingName).toBe("Emilia Romagna Grand Prix");
    expect(snapshot.session.year).toBe(2024);
    expect(snapshot.session.isLive).toBe(false);
    expect(snapshot.positions).toHaveLength(20);

    const leader = snapshot.positions[0];
    expect(leader.position).toBe(1);
    expect(leader.code).toBe("VER");
    expect(leader.name).toBe("Max VERSTAPPEN");
    expect(leader.team).toBe("Red Bull Racing");
    expect(leader.teamColour).toBe("3671C6");
    expect(leader.gridPosition).toBe(1);
    expect(leader.stopped).toBe(false);
    expect(leader.overallFastest).toBe(false);

    expect(snapshot.weather?.airTemperature).toBe(25.2);
    expect(snapshot.weather?.rainfall).toBe(false);
    expect(snapshot.trackStatus).toEqual({
      status: "1",
      message: "AllClear",
    });
    expect(snapshot.messages.length).toBeGreaterThan(0);
    expect(snapshot.flags).toContain("AllClear");
    expect(snapshot.topThree).toHaveLength(3);
    expect(snapshot.topThree[0]).toMatchObject({
      position: 1,
      code: "VER",
      name: "Max VERSTAPPEN",
      team: "Red Bull Racing",
    });
  });

  it("merges incremental live updates", () => {
    const state = createLiveFeedState();
    for (const [topic, data] of Object.entries(loadSubscribeSnapshot())) {
      applyFeedTopic(state, topic, data);
    }
    for (const message of loadLiveMessages()) {
      applyFeedTopic(state, message.topic, message.data);
    }

    const snapshot = toLiveSnapshot(state);
    expect(snapshot).not.toBeNull();
    if (!snapshot) {
      throw new Error("snapshot missing");
    }

    expect(snapshot.currentLap).toBe(63);
    expect(snapshot.totalLaps).toBe(63);
    expect(snapshot.remaining).toBeTruthy();
    expect(snapshot.positions.length).toBeGreaterThan(0);

    const leader = snapshot.positions[0];
    expect(leader.laps).toBeGreaterThan(0);
    expect(leader.bestLap).not.toBeNull();
    expect(leader.lastLap).not.toBeNull();
    expect(leader.tyre).toBeTruthy();
    expect(snapshot.messages.length).toBeGreaterThan(0);
    expect(snapshot.lastUpdate).toBeTruthy();
  });

  it("treats a completed session as not live", () => {
    const state = createLiveFeedState();
    applyFeedTopic(state, "SessionInfo", loadSubscribeSnapshot().SessionInfo);
    applyFeedTopic(state, "SessionStatus", { Status: "Finalised" });

    expect(isSessionLive(state.sessionInfo, state.sessionStatus)).toBe(false);
    expect(toLiveSession(state)?.status).toBe("completed");
  });

  it("marks a session inside the time window as live", () => {
    const start = "2026-12-06T14:00:00";
    const end = "2026-12-06T16:00:00";
    const state = createLiveFeedState();
    applyFeedTopic(state, "SessionInfo", {
      Meeting: { Key: 1, Name: "Test Grand Prix" },
      Key: 2,
      Type: "Race",
      Name: "Race",
      StartDate: start,
      EndDate: end,
      GmtOffset: "00:00:00",
    });
    applyFeedTopic(state, "SessionStatus", { Status: "Started" });

    expect(
      isSessionLive(
        state.sessionInfo,
        state.sessionStatus,
        Date.parse("2026-12-06T15:00:00Z"),
      ),
    ).toBe(true);
  });
});
