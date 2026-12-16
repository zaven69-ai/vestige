import { test } from "node:test";
import assert from "node:assert/strict";
import { avatarFacing } from "../src/lib/avatar.ts";
import type { Fix } from "../src/lib/game.ts";
import {
  catiaFrameMs,
  catiaNeedle,
  stableCatiaFacing,
  trackCatia,
  type CatiaTrack,
} from "../src/lib/avatars/catiaMotion.ts";

const fix = (
  seconds: number,
  meters: number,
  speed: number | null = 1.2,
): Fix =>
  Object.freeze({
    timestamp: 100_000 + seconds * 1000,
    latitude: 45.75 + meters / 111_195,
    longitude: 4.82,
    accuracy: 3,
    speed,
  });

function sample(previous: CatiaTrack | null, point: Fix) {
  return trackCatia(previous, point, point.timestamp);
}

test("short 1 Hz strides accumulate and jitter never resets the walking deadline", () => {
  const first = fix(0, 0);
  let motion = sample(null, first);
  for (const second of [1, 2]) {
    motion = sample(motion, fix(second, 1.2 * second));
    assert.equal(motion.anchor, first);
    assert.equal(motion.phase, "idle");
  }
  motion = sample(motion, fix(3, 3.6));
  assert.equal(motion.phase, "walk");
  const deadline = motion.until;
  for (let second = 4; second < 10; second++) {
    motion = sample(motion, fix(second, 3.5 + (second % 2)));
    assert.equal(motion.phase, "walk");
    assert.equal(motion.until, deadline);
  }
  assert.equal(sample(motion, fix(10, 4)).phase, "idle");
});

test("jumps, weak GPS, out-of-order and stopped samples cannot initiate a stride", () => {
  const still = sample(null, fix(0, 0));
  for (const bad of [
    fix(1, 85),
    fix(2, 4, 0),
    fix(2, 4, 11),
    fix(2, 4, NaN),
    fix(11, 12),
    fix(0, 4),
    fix(-1, 5),
    { ...fix(2, 4), mocked: true },
    { ...fix(2, 4), accuracy: NaN },
    { ...fix(2, 4), accuracy: 40 },
  ])
    assert.equal(sample(still, bad).phase, "idle");
  assert.equal(trackCatia(still, fix(3, 4), 150_000).phase, "idle");
  const walk = sample(still, fix(4, 5));
  assert.equal(sample(walk, fix(1, 4)), walk);
  assert.equal(sample(walk, fix(5, 5, 0)).phase, "idle");
});

test("an absent speed requires a displacement larger than the uncertainty", () => {
  const initial = sample(null, { ...fix(0, 0), accuracy: 7 });
  const uncertain = sample(initial, { ...fix(4, 5, null), accuracy: 7 });
  assert.equal(uncertain.phase, "idle");
  assert.equal(
    sample(uncertain, { ...fix(6, 8, null), accuracy: 7 }).phase,
    "walk",
  );
});

test("running stays stable near the 2.2 m/s transition and the frame rate stays bounded", () => {
  const initial = sample(null, fix(0, 0));
  const run = sample(initial, fix(2, 5, 2.5));
  const steady = sample(run, fix(4, 9, 2.1));
  assert.equal(steady.phase, "run");
  assert.equal(sample(steady, fix(7, 13, 1.5)).phase, "walk");
  assert.ok(catiaFrameMs("walk", 0.8) > catiaFrameMs("walk", 1.4));
  assert.ok(catiaFrameMs("run", 2.3) > catiaFrameMs("run", 3));
  assert.equal(catiaFrameMs("idle", 3), 500);
  for (const speed of [0.8, 1.3, 1.6, 2.5, 3.2, 4, 55, NaN, null]) {
    assert.ok(catiaFrameMs("walk", speed) >= 100);
    assert.ok(catiaFrameMs("run", speed) >= 100);
  }
});

test("the compass stays stable across sector boundaries and hides an unknown heading", () => {
  assert.equal(stableCatiaFacing("n", avatarFacing(24, 0), 24), "n");
  assert.equal(stableCatiaFacing("n", avatarFacing(29, 0), 29), "ne");
  assert.equal(stableCatiaFacing("n", avatarFacing(334, 0), 334), "n");
  assert.equal(stableCatiaFacing("n", avatarFacing(0, 29), -29), "nw");
  assert.equal(stableCatiaFacing("ne", "unknown"), "unknown");
  assert.equal(stableCatiaFacing("n", "s"), "s");
  assert.equal(catiaNeedle("unknown"), null);
  const points = new Set<string>();
  for (let bearing = 0; bearing < 360; bearing += 45) {
    const needle = catiaNeedle(avatarFacing(bearing, 0));
    assert.ok(needle);
    assert.ok(needle.left >= 0 && needle.left + 8 <= 96);
    assert.ok(needle.top >= 0 && needle.top + 8 <= 136);
    points.add(JSON.stringify(needle));
  }
  assert.equal(points.size, 8);
});
