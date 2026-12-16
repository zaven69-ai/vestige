import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  chapters,
  hasBadge,
  collectedCount,
  LUGDUNUM,
} from "../src/data/adventures/lugdunum.ts";
import {
  activeChapter,
  checkAttempt,
  initializeMuseum,
  claimObject,
  type Attempt,
  type ClaimState,
  type Site,
} from "../src/lib/museum/rewards.ts";
import {
  initializeProgress,
  loadProgress,
  recordDiscovery,
  type ProgressDB,
} from "../src/lib/progress.ts";
import {
  advanceVisit,
  startVisit,
  restoreVisit,
} from "../src/lib/live/session.ts";
import { playableAsset } from "../src/lib/live/eligibility.ts";
import { arrivalTick } from "../src/lib/navigation/walking.ts";
import { playableAdventure, type Adventure } from "../src/lib/adventures.ts";
import type { LiveTour } from "../src/lib/live/types.ts";

const load = (file: string) =>
  JSON.parse(
    readFileSync(new URL("../src/data/" + file, import.meta.url), "utf8"),
  );
const catalogue: Site[] = [
  ...load("monuments.json"),
  ...load("imported-pois.json"),
];
const adventure: Adventure = load("adventures/lyon.json").find(
  (a: Adventure) => a.id === LUGDUNUM,
);
const stories = load("live/stories.json");
const tour: LiveTour = {
  id: adventure.id,
  title: adventure.title,
  subtitle: adventure.summary,
  presenceRequired: true,
  stops: adventure.steps.map((s) => ({
    ...s,
    sourceUrl: s.sources[0],
    storyId: "",
    history: { ...s, status: "documented" },
  })),
};
const now = 1_800_000_000_000;
const first = startVisit(tour, now - 30000);
function sample(i = 0) {
  const chapter = chapters[i];
  const site = catalogue.find((m) => m.id === chapter.poiId)!;
  const attempt: Attempt = {
    tour,
    session: { ...first, index: i },
    arrived: true,
    preview: false,
    chapterId: chapter.id,
    answer: chapter.correct,
  };
  const state: ClaimState = {
    now,
    simulation: false,
    foreground: true,
    fix: { ...tour.stops[i].approach, accuracy: 10, timestamp: now },
  };
  return { chapter, site, attempt, state };
}
function database(path = ":memory:") {
  const native = new DatabaseSync(path);
  const db: ProgressDB = {
    execAsync: async (sql) => {
      native.exec(sql);
    },
    runAsync: async (sql, ...args) => native.prepare(sql).run(...args),
    getAllAsync: async <T>(sql: string) => native.prepare(sql).all() as T[],
    withExclusiveTransactionAsync: async (body) => {
      native.exec("BEGIN IMMEDIATE");
      try {
        await body(db);
        native.exec("COMMIT");
      } catch (error) {
        native.exec("ROLLBACK");
        throw error;
      }
    },
  };
  return { db, native };
}
test("Lugdunum links all three published stops, original illustrations and sourced draft scripts only", () => {
  assert.equal(playableAdventure(adventure), true);
  assert.deepEqual(
    chapters.map((c) => c.poiId),
    adventure.steps.map((s) => s.poiId),
  );
  assert.deepEqual(
    chapters.map((c) => c.panel),
    [0, 1, 2],
  );
  assert.equal(new Set(chapters.map((c) => c.id)).size, 3);
  for (const [i, c] of chapters.entries()) {
    const { attempt, site, state } = sample(i);
    assert.ok(site && site.xp > 0);
    assert.equal(activeChapter(tour, attempt.session), c);
    assert.equal(checkAttempt(attempt, site, state), "valid");
    assert.equal(new Set(c.choices).size, 3);
    const script = stories.find((s: { poiId: string }) => s.poiId === c.poiId);
    assert.ok(script.sources.some((s: { url: string }) => s.url === c.source));
    assert.equal(script.status, "draft");
    assert.equal(playableAsset(script, {}), null);
  }
  for (const file of ["lugdunum.jpg", "fourviere.jpg", "accord.mp3"])
    assert.ok(
      readFileSync(new URL("../assets/museum/" + file, import.meta.url))
        .length > 5000,
    );
});
test("A single fix, a stale, mocked, fast, invalid or distant fix cannot pay out", () => {
  const { attempt, site, state } = sample();
  const target = tour.stops[0].approach;
  const a = arrivalTick(
    { since: null, firstFixAt: null },
    state.fix,
    target,
    now,
  );
  const b = arrivalTick(a.state, state.fix, target, now + 4000);
  assert.equal(b.arrived, false);
  assert.equal(
    checkAttempt({ ...attempt, arrived: b.arrived }, site, state),
    "gps",
  );
  const c = arrivalTick(
    b.state,
    { ...state.fix!, timestamp: now + 5000 },
    target,
    now + 5000,
  );
  assert.equal(c.arrived, true);
  for (const patch of [
    { accuracy: 26 },
    { accuracy: null },
    { timestamp: now - 15001 },
    { timestamp: now + 1 },
    { latitude: 91 },
    { longitude: NaN },
    { longitude: 4.83 },
    { speed: 12 },
    { speed: Infinity },
    { mocked: true },
  ]) {
    assert.equal(
      checkAttempt(attempt, site, {
        ...state,
        fix: { ...state.fix!, ...patch },
      }),
      "gps",
    );
  }
  assert.equal(checkAttempt(attempt, site, { ...state, fix: null }), "gps");
  assert.equal(checkAttempt(attempt, { ...site, latitude: 42 }, state), "gps");
});
test("Simulation, no foreground, a wrong answer, paused or skipped stop, community and forged IDs give nothing", async () => {
  const { attempt, site, state } = sample();
  const { native, db } = database();
  await initializeProgress(db, async () => null, catalogue);
  await initializeMuseum(db);
  for (const invalid of [
    { preview: true },
    { answer: -1 },
    { session: null },
    { session: { ...first, paused: true } },
    { session: { ...first, endedAt: now } },
    { session: advanceVisit(first, tour, "skipped", now) },
    { chapterId: "unknown" },
    { tour: { ...tour, id: "other" } },
    { tour: { ...tour, community: { author: "user" } } },
    { tour: { ...tour, stops: tour.stops.slice().reverse() } },
  ]) {
    assert.notEqual(
      (
        await claimObject(
          db,
          { ...attempt, ...invalid } as Attempt,
          site,
          () => state,
        )
      ).status,
      "ok",
    );
  }
  for (const patch of [{ simulation: true }, { foreground: false }]) {
    assert.equal(
      (await claimObject(db, attempt, site, () => ({ ...state, ...patch })))
        .status,
      "unavailable",
    );
  }
  assert.equal((await loadProgress(db)).xp, 0);
  assert.deepEqual(await initializeMuseum(db), []);
  native.close();
});
test("Walk, solve, resume, collect exactly the existing XP and retain objects and badge across an actual SQLite reopen", async () => {
  const dir = mkdtempSync(join(tmpdir(), "vestige-"));
  const file = join(dir, "test.db");
  try {
    let session = first,
      xp = 0;
    for (let i = 0; i < chapters.length; i++) {
      const { native, db } = database(file);
      await initializeProgress(db, async () => null, catalogue);
      const objects = await initializeMuseum(db);
      assert.equal(objects.length, i);
      const { attempt, site, state } = sample(i);
      attempt.session = restoreVisit(JSON.stringify(session), tour);
      const result = await claimObject(db, attempt, site, () => state);
      assert.equal(result.status, "ok");
      xp += site.xp;
      assert.equal(result.snapshot.gained, site.xp);
      assert.equal(result.snapshot.xp, xp);
      assert.equal(hasBadge(result.snapshot.objects), i === 2);
      const repeat = await claimObject(db, attempt, site, () => state);
      assert.equal(repeat.status, "ok");
      assert.equal(repeat.snapshot.gained, 0);
      assert.equal(repeat.snapshot.repeat, true);
      assert.equal(repeat.snapshot.objects.length, i + 1);
      session = advanceVisit(session, tour, "consulted", now + i);
      native.close();
    }
    const { db, native } = database(file);
    assert.equal(session.index, 3);
    assert.ok(session.endedAt);
    assert.equal((await loadProgress(db)).xp, 220);
    assert.equal(hasBadge(await initializeMuseum(db)), true);
    assert.deepEqual(
      native
        .prepare("PRAGMA table_info(museum_v1)")
        .all()
        .map((row) => row.name),
      ["object_id", "poi_id", "earned_at"],
    );
    native.close();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
test("Existing XP and timestamp survive museum upgrade and a missing exhibit never yields a badge", async () => {
  const { db, native } = database(),
    { site, attempt, state } = sample();
  await initializeProgress(db, async () => null, catalogue);
  await recordDiscovery(db, site.id, now - 5000, 17);
  assert.deepEqual(await initializeMuseum(db), []);
  const result = await claimObject(db, attempt, site, () => state);
  assert.equal(result.status, "ok");
  assert.equal(result.snapshot.gained, 0);
  assert.equal(result.snapshot.xp, 17);
  assert.equal(result.snapshot.journal[site.id], now - 5000);
  assert.equal(collectedCount([chapters[0].id, chapters[0].id, "fake"]), 1);
  assert.equal(hasBadge([chapters[0].id, chapters[1].id, "fake"]), false);
  native.close();
});
test("Switching to simulation or suspending during an award rolls the whole transaction back", async () => {
  const { db, native } = database(),
    { site, attempt, state } = sample();
  await initializeProgress(db, async () => null, catalogue);
  await initializeMuseum(db);
  for (const patch of [
    { simulation: true },
    { foreground: false },
    { fix: null },
  ]) {
    let reads = 0;
    const r = await claimObject(db, attempt, site, () =>
      ++reads === 3 ? { ...state, ...patch } : state,
    );
    assert.equal(r.status, "unavailable");
    assert.deepEqual(await loadProgress(db), { journal: {}, xp: 0 });
    assert.deepEqual(await initializeMuseum(db), []);
  }
  native.close();
});
test("A storage failure between XP and object insertion leaves no partial discovery", async () => {
  const { db, native } = database(),
    { site, attempt, state } = sample();
  await initializeProgress(db, async () => null, catalogue);
  await initializeMuseum(db);
  native.exec(
    "CREATE TRIGGER blocked BEFORE INSERT ON museum_v1 BEGIN SELECT RAISE(ABORT, 'storage failed'); END",
  );
  await assert.rejects(
    claimObject(db, attempt, site, () => state),
    /storage failed/,
  );
  assert.deepEqual(await loadProgress(db), { journal: {}, xp: 0 });
  assert.deepEqual(await initializeMuseum(db), []);
  native.close();
});

import {
  opening,
  quarterTurn,
  restored,
  type Tiles,
} from "../src/lib/museum/mosaic.ts";
test("Catia’s workshop is solvable by quarter turns and stays intact on double tap", () => {
  let puzzle: Tiles = opening;
  assert.equal(quarterTurn(puzzle, -1), puzzle);
  assert.equal(quarterTurn(puzzle, 4), puzzle);
  assert.equal(restored(puzzle), false);
  for (const index of [0, 0, 0, 1, 2, 2, 3, 3, 3])
    puzzle = quarterTurn(puzzle, index);
  assert.ok(restored(puzzle));
  assert.equal(quarterTurn(puzzle, 3), puzzle);
  assert.deepEqual(opening, [1, 3, 2, 1]);
});
